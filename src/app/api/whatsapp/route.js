import { after } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { parsearWebhook } from "./parsear";
import { codigoEnMensaje } from "../../crm/resultados/fuentes";
import { bajarMedia } from "@/lib/whatsapp";
import { avisarMensajeNuevo, guardarMedia, supabaseServicio } from "@/lib/mensajes-servidor";
import { atenderConAsistente } from "@/lib/asistente";
import { modoDe } from "@/lib/asistente/modo";
import { atenderBotonCita, leerBoton } from "@/lib/mi-cita";
import { atenderMenu, hayAlgoSinContestar, leerMenu, seContestaSola } from "@/lib/menu";

/**
 * Buzón de WhatsApp: recibe los webhooks de la Cloud API de Meta
 * (número del consultorio, directo con Meta). Guarda cada mensaje, crea
 * al paciente la primera vez que escribe y detecta de qué fuente llegó
 * ("(ref G1)" o el click del anuncio). Si trae foto/audio la baja de
 * Meta al bucket privado. Si el asistente virtual está prendido y el chat
 * no lo lleva la Dra. Gaby, él contesta (después de responder a Meta,
 * con after()); si no, se avisa (web push) a los aparatos del consultorio.
 *
 * Seguridad (variables de entorno del servidor):
 *   META_APP_SECRET            con él se valida la firma X-Hub-Signature-256
 *                              que Meta pone en cada POST (recomendado)
 *   WHATSAPP_WEBHOOK_SECRET    "Verify token" que se escribe en Meta al
 *                              registrar el webhook; también sirve como
 *                              ?token= si algún día se usa un proveedor
 *   SUPABASE_SERVICE_ROLE_KEY  sólo aquí, nunca en el navegador
 *   WHATSAPP_GUARDAR_CRUDO     "0" para dejar de guardar el payload crudo
 *
 * Siempre responde 200 a lo autorizado (aunque algo falle por dentro)
 * para que el proveedor no reintente en bucle; los errores se registran.
 */

export const dynamic = "force-dynamic";
// El asistente corre después de contestar a Meta (espera + Claude)
export const maxDuration = 120;

function iguales(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

/** Secreto válido: ?token= o hub.verify_token (mínimo 24 caracteres). */
function tokenValido(valor) {
  const esperado = process.env.WHATSAPP_WEBHOOK_SECRET || "";
  return esperado.length >= 24 && iguales(esperado, valor);
}

/**
 * POST auténtico: con META_APP_SECRET se exige la firma de Meta sobre el
 * cuerpo crudo; sin él (proveedor intermedio) se acepta el ?token=.
 */
function postAutorizado(request, crudo) {
  const appSecret = process.env.META_APP_SECRET;
  if (appSecret) {
    const firma = request.headers.get("x-hub-signature-256") || "";
    const esperada = "sha256=" + createHmac("sha256", appSecret).update(crudo).digest("hex");
    return iguales(esperada, firma);
  }
  return tokenValido(new URL(request.url).searchParams.get("token"));
}

// Verificación de Meta al registrar el webhook (Verify token)
export async function GET(request) {
  const u = new URL(request.url);
  if (u.searchParams.get("hub.mode") === "subscribe" && tokenValido(u.searchParams.get("hub.verify_token"))) {
    return new Response(u.searchParams.get("hub.challenge") || "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request) {
  const crudo = await request.text();
  if (!postAutorizado(request, crudo)) return new Response("Forbidden", { status: 403 });

  let body;
  try {
    body = JSON.parse(crudo);
  } catch {
    return Response.json({ ok: false, error: "json" }, { status: 400 });
  }

  const supabase = supabaseServicio();
  const { campos, mensajes, estados } = parsearWebhook(body);
  await guardarEstados(supabase, estados);

  if (process.env.WHATSAPP_GUARDAR_CRUDO !== "0") {
    await supabase.from("whatsapp_eventos").insert({ campo: campos.join(",") || null, payload: body });
  }

  let guardados = 0;
  const nuevosPorTel = new Map(); // telefono → { pacienteId, waId } del último mensaje del paciente
  const botonesCita = []; // toques de botones de "Mi cita" (cambiar/cancelar/confirmar)
  for (const m of mensajes) {
    try {
      const pacienteId = await pacienteDe(supabase, m);
      const fila = {
          wa_id: m.wa_id,
          telefono: m.telefono,
          direccion: m.direccion,
          via: m.via,
          tipo: m.tipo,
          texto: m.texto,
          enviado_en: m.enviado_en,
          paciente_id: pacienteId,
          ctwa_clid: m.ctwa_clid,
          referencia: m.referencia,
          media_id: m.media_id,
          media_mime: m.media_mime,
          ...(m.responde_a ? { responde_a: m.responde_a } : {}),
      };
      const guardar = (f) => supabase.from("whatsapp_mensajes").upsert(f, { onConflict: "wa_id", ignoreDuplicates: true }).select("id");
      let { data: nuevos, error } = await guardar(fila);
      // Si la migración de responde_a aún no corre, se guarda sin ese dato (nunca se pierde el mensaje)
      if (error && fila.responde_a && /responde_a/.test(error.message || "")) {
        const { responde_a: _omitido, ...sinCita } = fila;
        ({ data: nuevos, error } = await guardar(sinCita));
      }
      if (error) throw error;
      if (!nuevos?.length) continue; // Meta reintentó un mensaje que ya teníamos
      guardados++;

      if (m.media_id) {
        const archivo = await bajarMedia(m.media_id);
        const ruta = archivo && (await guardarMedia(supabase, m.telefono, m.wa_id, archivo.buffer, archivo.mime));
        if (ruta) await supabase.from("whatsapp_mensajes").update({ media_ruta: ruta }).eq("id", nuevos[0].id);
      }
      if (m.via === "paciente" && leerBoton(m.respuesta)) {
        // Tocó un botón de "Mi cita": se resuelve sin el asistente (un texto en el mismo lote sí lo contesta el asistente)
        botonesCita.push({ telefono: m.telefono, respuesta: m.respuesta });
      } else if (m.via === "paciente") {
        // Un toque del menú ("Ver opciones") de información se contesta sin el asistente (si contesta solo)
        const opcion = leerMenu(m.respuesta);
        nuevosPorTel.set(m.telefono, { pacienteId, waId: m.wa_id, menu: opcion && seContestaSola(opcion) ? opcion : null });
      }
    } catch (e) {
      console.error("[whatsapp] mensaje", m.wa_id, e?.message || e);
    }
  }

  for (const { telefono, respuesta } of botonesCita) {
    after(() => atenderBotonCita(supabaseServicio(), telefono, respuesta).catch((e) => console.error("[mi-cita]", e)));
  }

  const modo = await modoAsistente(supabase);
  for (const [telefono, { pacienteId, waId, menu }] of nuevosPorTel) {
    try {
      const { data: p } = pacienteId
        ? await supabase.from("pacientes").select("nombre, atiende, atiende_desde").eq("id", pacienteId).maybeSingle()
        : { data: null };
      const loLlevaElla =
        p?.atiende === "humano" && p.atiende_desde && Date.now() - new Date(p.atiende_desde).getTime() < 8 * 3600 * 1000;
      // Teléfonos de prueba: siempre "Contesta solo". Con ASISTENTE_ANUNCIOS: sólo quien llegó de esos anuncios
      const modoTel = process.env.ANTHROPIC_API_KEY ? await modoDe(supabase, modo, telefono, { alContestar: true }) : modo;
      if (menu && modoTel === "automatico" && !loLlevaElla) {
        after(async () => {
          const admin = supabaseServicio();
          try {
            // Si antes tocó o escribió otra cosa que sigue sin respuesta, el asistente contesta todo junto
            if (await hayAlgoSinContestar(admin, telefono, waId)) await atenderConAsistente(admin, telefono, waId);
            else await atenderMenu(admin, telefono, pacienteId, menu);
          } catch (e) {
            console.error("[menu]", e);
          }
        });
      } else if (modoTel !== "apagado" && !loLlevaElla) {
        // Contesta el asistente; a la Dra. Gaby sólo le llega lo que él le pase
        after(() => atenderConAsistente(supabaseServicio(), telefono, waId).catch((e) => console.error("[asistente]", e)));
      } else {
        await avisarMensajeNuevo(supabase, { nombre: p?.nombre, telefono });
      }
    } catch (e) {
      console.error("[whatsapp] aviso", telefono, e?.message || e);
    }
  }

  return Response.json({ ok: true, recibidos: mensajes.length, guardados });
}

/**
 * ¿Le llegó? Meta avisa sent → delivered → read (a veces en desorden) o
 * failed con el motivo. Nunca se baja de estado (un "delivered" tardío no
 * borra un "read"); "failed" siempre se guarda para que se vea en el chat.
 */
async function guardarEstados(supabase, estados) {
  const antes = { sent: [], delivered: ["sent"], read: ["sent", "delivered"] };
  for (const e of estados || []) {
    try {
      let q = supabase
        .from("whatsapp_mensajes")
        .update({ estado: e.estado, estado_en: e.en, estado_error: e.error })
        .eq("wa_id", e.wa_id)
        .eq("direccion", "salida");
      if (e.estado !== "failed") {
        const previos = antes[e.estado];
        q = q.or(previos.length ? `estado.is.null,estado.in.(${previos.join(",")})` : "estado.is.null");
      }
      const { error } = await q;
      if (error) throw error;
    } catch (err) {
      console.error("[whatsapp] estado", e.wa_id, err?.message || err);
    }
  }
}

/**
 * Encuentra o crea al paciente por su teléfono. La fuente se fija con el
 * primer mensaje del paciente: código "(ref XX)" del link, o el click del
 * anuncio. Si el paciente ya tenía fuente, no se cambia.
 */
async function pacienteDe(supabase, m) {
  const { data: existente } = await supabase
    .from("pacientes")
    .select("id, origen, whatsapp_ctwa_clid, primer_mensaje_en, anuncio_id")
    .eq("whatsapp", m.telefono)
    .order("created_at")
    .limit(1)
    .maybeSingle();

  const fuente = m.direccion === "entrada" ? await fuenteDe(supabase, m) : null;
  const anuncio = m.direccion === "entrada" ? anuncioDe(m) : null;

  if (existente) {
    const cambios = {};
    if (!existente.origen && fuente?.origen) {
      cambios.origen = fuente.origen;
      cambios.fuente_id = fuente.fuente_id;
    }
    if (!existente.whatsapp_ctwa_clid && m.ctwa_clid) cambios.whatsapp_ctwa_clid = m.ctwa_clid;
    if (!existente.anuncio_id && anuncio) Object.assign(cambios, anuncio);
    if (m.direccion === "entrada" && (!existente.primer_mensaje_en || m.enviado_en < existente.primer_mensaje_en)) {
      cambios.primer_mensaje_en = m.enviado_en;
    }
    if (Object.keys(cambios).length) await supabase.from("pacientes").update(cambios).eq("id", existente.id);
    return existente.id;
  }

  // Sólo se crea paciente por quien escribe (no por mensajes que salen)
  if (m.direccion !== "entrada") return null;

  const { data: nuevo, error } = await supabase
    .from("pacientes")
    .insert({
      nombre: m.nombre_contacto || `WhatsApp ${m.telefono.slice(-10)}`,
      whatsapp: m.telefono,
      origen: fuente?.origen || null,
      fuente_id: fuente?.fuente_id || null,
      whatsapp_ctwa_clid: m.ctwa_clid,
      primer_mensaje_en: m.enviado_en,
      ...(anuncio || {}),
    })
    .select("id")
    .single();
  if (error) throw error;
  return nuevo.id;
}

/** Anuncio de Meta que tocó (referral de click-to-WhatsApp): { anuncio_id, anuncio_titulo } o null. */
function anuncioDe(m) {
  const r = m.referencia;
  if (!r || r.source_type !== "ad" || !r.source_id) return null;
  return { anuncio_id: String(r.source_id).slice(0, 40), anuncio_titulo: String(r.headline || r.body || "").slice(0, 120) || null };
}

async function fuenteDe(supabase, m) {
  const codigo = codigoEnMensaje(m.texto);
  if (codigo) {
    const { data: f } = await supabase.from("fuentes").select("id, canal").eq("codigo", codigo).maybeSingle();
    if (f) return { origen: f.canal, fuente_id: f.id };
  }
  if (m.ctwa_clid || m.referencia?.source_type === "ad") return { origen: "anuncio", fuente_id: null };
  return null;
}

/** Modo del asistente; "apagado" si no hay llave de Claude o falta la tabla. */
async function modoAsistente(supabase) {
  if (!process.env.ANTHROPIC_API_KEY) return "apagado";
  const { data } = await supabase.from("asistente_config").select("modo").eq("id", 1).maybeSingle();
  return data?.modo || "apagado";
}
