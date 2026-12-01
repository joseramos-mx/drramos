/**
 * WhatsApp Cloud API de Meta (directo, sin intermediarios). SÓLO SERVIDOR:
 * importar únicamente desde route handlers y server actions.
 *
 * Variables de entorno (nunca NEXT_PUBLIC_):
 *   WHATSAPP_TOKEN            token de usuario del sistema (permiso whatsapp_business_messaging)
 *   WHATSAPP_PHONE_NUMBER_ID  id del número del consultorio en WhatsApp Manager
 *   META_GRAPH_VERSION        opcional, default v23.0
 */

import { normalizarTelefono } from "@/lib/telefono";

const VENTANA_MS = 24 * 60 * 60 * 1000;

export function whatsappConfigurado() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/**
 * Regla de Meta: texto libre sólo dentro de las 24 h siguientes al
 * último mensaje del paciente. Fuera de eso, sólo plantillas aprobadas.
 */
export function ventanaAbierta(ultimoMensajePaciente, ahora = Date.now()) {
  if (!ultimoMensajePaciente) return false;
  return ahora - new Date(ultimoMensajePaciente).getTime() < VENTANA_MS;
}

/**
 * Marca el mensaje del paciente como leído (palomitas azules) y le muestra
 * "escribiendo…" mientras el asistente prepara la respuesta (Meta lo quita al
 * contestar o a los 25 s). Si falla, no pasa nada.
 */
export async function mostrarEscribiendo(waId) {
  if (!whatsappConfigurado() || !waId) return;
  const version = process.env.META_GRAPH_VERSION || "v23.0";
  try {
    await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: waId, typing_indicator: { type: "text" } }),
      cache: "no-store",
    });
  } catch {
    // sólo es cortesía visual
  }
}

/** Manda un texto. Devuelve { ok, wa_id } o { error }. */
export async function enviarTexto(telefono, texto) {
  if (!whatsappConfigurado()) return { error: "WhatsApp todavía no está conectado." };
  const to = normalizarTelefono(telefono);
  const body = String(texto || "").trim();
  if (!to) return { error: "Teléfono inválido." };
  if (!body) return { error: "Escribe un mensaje." };
  if (body.length > 4096) return { error: "El mensaje es demasiado largo." };

  const version = process.env.META_GRAPH_VERSION || "v23.0";
  try {
    const res = await fetch(
      `https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "text",
          text: { body, preview_url: false },
        }),
        cache: "no-store",
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      console.error("[whatsapp] envío", json.error?.code, json.error?.message);
      // 131047: fuera de la ventana de 24 h
      if (json.error?.code === 131047) return { error: "Pasaron más de 24 h: sólo se puede mandar una plantilla aprobada." };
      return { error: "WhatsApp no aceptó el mensaje. Intenta de nuevo." };
    }
    return { ok: true, wa_id: json.messages?.[0]?.id || null, to };
  } catch (e) {
    console.error("[whatsapp] envío", e);
    return { error: "No se pudo contactar a WhatsApp." };
  }
}

const graphUrl = (ruta) => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || "v23.0"}/${ruta}`;
const auth = () => ({ Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` });

/**
 * Baja un archivo (foto, audio, documento) que mandó el paciente.
 * Meta da primero una URL temporal y luego el archivo con el mismo token.
 * Devuelve { buffer, mime } o null.
 */
export async function bajarMedia(mediaId) {
  if (!whatsappConfigurado() || !mediaId) return null;
  try {
    const info = await fetch(graphUrl(mediaId), { headers: auth(), cache: "no-store" }).then((r) => r.json());
    if (!info?.url) return null;
    const res = await fetch(info.url, { headers: auth(), cache: "no-store" });
    if (!res.ok) return null;
    return { buffer: Buffer.from(await res.arrayBuffer()), mime: info.mime_type || res.headers.get("content-type") };
  } catch (e) {
    console.error("[whatsapp] bajar media", mediaId, e?.message || e);
    return null;
  }
}

/** Sube una imagen a Meta para poder mandarla. Devuelve el id o null. */
async function subirMedia(buffer, mime) {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", mime);
  form.append("file", new Blob([buffer], { type: mime }), "foto.jpg");
  const res = await fetch(graphUrl(`${process.env.WHATSAPP_PHONE_NUMBER_ID}/media`), {
    method: "POST",
    headers: auth(),
    body: form,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.id) {
    console.error("[whatsapp] subir media", json.error?.code, json.error?.message);
    return null;
  }
  return json.id;
}

/** Manda una foto (con texto opcional). Devuelve { ok, wa_id, media_id } o { error }. */
export async function enviarImagen(telefono, buffer, mime, pie) {
  if (!whatsappConfigurado()) return { error: "WhatsApp todavía no está conectado." };
  const to = normalizarTelefono(telefono);
  if (!to) return { error: "Teléfono inválido." };
  const mediaId = await subirMedia(buffer, mime);
  if (!mediaId) return { error: "No se pudo subir la foto. Intenta de nuevo." };

  const image = { id: mediaId };
  if (pie?.trim()) image.caption = pie.trim().slice(0, 1024);
  try {
    const res = await fetch(graphUrl(`${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`), {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "image", image }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      console.error("[whatsapp] envío foto", json.error?.code, json.error?.message);
      if (json.error?.code === 131047) return { error: "Pasaron más de 24 h: sólo se puede mandar una plantilla aprobada." };
      return { error: "WhatsApp no aceptó la foto. Intenta de nuevo." };
    }
    return { ok: true, wa_id: json.messages?.[0]?.id || null, media_id: mediaId, to };
  } catch (e) {
    console.error("[whatsapp] envío foto", e);
    return { error: "No se pudo contactar a WhatsApp." };
  }
}

/**
 * Manda una plantilla aprobada en WhatsApp Manager (la única forma de
 * escribirle a alguien que no ha escrito, o pasadas 24 h). `params` son
 * los {{1}}, {{2}}… del cuerpo, en orden. Devuelve { ok, wa_id } o { error }.
 */
export async function enviarPlantilla(telefono, nombre, params = [], idioma = "es_MX", { botones = [], imagen = null } = {}) {
  if (!whatsappConfigurado()) return { error: "WhatsApp todavía no está conectado." };
  const to = normalizarTelefono(telefono);
  if (!to) return { error: "Teléfono inválido." };
  const template = { name: nombre, language: { code: idioma } };
  // Encabezado con foto (la plantilla debe estar dada de alta con encabezado de tipo Imagen)
  if (imagen) template.components = [{ type: "header", parameters: [{ type: "image", image: { link: imagen } }] }];
  if (params.length) {
    template.components = template.components || [];
    template.components.push({ type: "body", parameters: params.map((t) => ({ type: "text", text: String(t).replace(/\s+/g, " ").trim().slice(0, 600) })) });
  }
  // Botones de respuesta rápida: lo que regresa el webhook al tocarlos (p. ej. "cita|cambiar|<id>")
  botones.forEach((payload, i) => {
    template.components = template.components || [];
    template.components.push({ type: "button", sub_type: "quick_reply", index: String(i), parameters: [{ type: "payload", payload }] });
  });
  try {
    const res = await fetch(graphUrl(`${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`), {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "template", template }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      console.error("[whatsapp] plantilla", nombre, json.error?.code, json.error?.message);
      // 132001: no existe / no aprobada · 131042: falta método de pago
      if (json.error?.code === 132001) return { error: "Ese mensaje todavía no está aprobado por WhatsApp." };
      if (json.error?.code === 131042) return { error: "Falta agregar el método de pago en WhatsApp Manager." };
      return { error: "WhatsApp no aceptó el mensaje. Intenta de nuevo." };
    }
    return { ok: true, wa_id: json.messages?.[0]?.id || null, to };
  } catch (e) {
    console.error("[whatsapp] plantilla", e);
    return { error: "No se pudo contactar a WhatsApp." };
  }
}

/**
 * Manda un video o documento que ya está en el almacén: WhatsApp lo baja
 * del `link` (link firmado temporal). Así el archivo no pasa por la
 * función de Vercel (límite ~4 MB). Devuelve { ok, wa_id } o { error }.
 */
export async function enviarArchivo(telefono, tipo, link, { pie, nombre, voz = false } = {}) {
  if (!whatsappConfigurado()) return { error: "WhatsApp todavía no está conectado." };
  if (!["video", "document", "audio"].includes(tipo)) return { error: "Tipo de archivo no permitido." };
  const to = normalizarTelefono(telefono);
  if (!to) return { error: "Teléfono inválido." };
  const media = { link };
  if (pie?.trim() && tipo !== "audio") media.caption = pie.trim().slice(0, 1024);
  // OGG/Opus con voice=true llega como nota de voz (con onda), no como archivo
  if (voz) media.voice = true;
  if (tipo === "document" && nombre) media.filename = String(nombre).slice(0, 120);
  try {
    const res = await fetch(graphUrl(`${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`), {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: tipo, [tipo]: media }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    // Si esta versión de la API no conoce "voice", se reintenta como audio normal
    if (voz && json.error?.code === 100) return enviarArchivo(telefono, tipo, link, { pie, nombre, voz: false });
    if (!res.ok || json.error) {
      console.error("[whatsapp] envío archivo", json.error?.code, json.error?.message);
      if (json.error?.code === 131047) return { error: "Pasaron más de 24 h: sólo se puede mandar una plantilla aprobada." };
      return { error: "WhatsApp no aceptó el archivo. Revisa que no pese demasiado e intenta de nuevo." };
    }
    return { ok: true, wa_id: json.messages?.[0]?.id || null, to };
  } catch (e) {
    console.error("[whatsapp] envío archivo", e);
    return { error: "No se pudo contactar a WhatsApp." };
  }
}

/** Manda un mensaje interactivo (botones o lista). Sólo dentro de la ventana de 24 h. */
async function enviarInteractivo(telefono, interactive) {
  if (!whatsappConfigurado()) return { error: "WhatsApp todavía no está conectado." };
  const to = normalizarTelefono(telefono);
  if (!to) return { error: "Teléfono inválido." };
  try {
    const res = await fetch(graphUrl(`${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`), {
      method: "POST",
      headers: { ...auth(), "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "interactive", interactive }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      console.error("[whatsapp] interactivo", json.error?.code, json.error?.message);
      return { error: "WhatsApp no aceptó el mensaje." };
    }
    return { ok: true, wa_id: json.messages?.[0]?.id || null, to };
  } catch (e) {
    console.error("[whatsapp] interactivo", e);
    return { error: "No se pudo contactar a WhatsApp." };
  }
}

/**
 * Hasta 3 botones: [{ id, titulo }] (título máx. 20 letras). `imagen`: link
 * público (https) de una foto que va arriba del texto, como encabezado.
 */
export function enviarBotones(telefono, cuerpo, botones, { imagen = null } = {}) {
  return enviarInteractivo(telefono, {
    type: "button",
    ...(imagen ? { header: { type: "image", image: { link: imagen } } } : {}),
    body: { text: String(cuerpo).slice(0, 1024) },
    action: { buttons: botones.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id.slice(0, 256), title: b.titulo.slice(0, 20) } })) },
  });
}

/** Lista para elegir (hasta 10 filas): [{ id, titulo, descripcion? }]. `boton` = texto del botón que la abre. */
export function enviarLista(telefono, cuerpo, boton, filas, tituloSeccion = "Opciones") {
  return enviarInteractivo(telefono, {
    type: "list",
    body: { text: String(cuerpo).slice(0, 1024) },
    action: {
      button: boton.slice(0, 20),
      sections: [
        {
          title: tituloSeccion.slice(0, 24),
          rows: filas.slice(0, 10).map((f) => ({
            id: f.id.slice(0, 200),
            title: f.titulo.slice(0, 24),
            ...(f.descripcion ? { description: f.descripcion.slice(0, 72) } : {}),
          })),
        },
      ],
    },
  });
}
