import { agendarValoracion, disponibilidad } from "@/lib/asistente";
import { mandarPlantillaCita } from "@/lib/avisos-cita";
import { fuenteDeGoogle, formularioAMensajes, textoFormulario } from "@/lib/formulario-a-mensajes";
import { avisar, supabaseServicio } from "@/lib/mensajes-servidor";
import { demasiados, deOtraPagina } from "@/lib/freno";
import { limpiarNombre } from "@/lib/nombre-paciente";
import { normalizarTelefono } from "@/lib/telefono";
import { festivosOficiales, hoyDurango, isoDesde, rangoDelDia, SLOT_MIN, sumarDias } from "@/app/agenda/lib";
import { after } from "next/server";

/**
 * El paciente aparta su valoración desde /valoracion (Jesús, 2026-12-21).
 *   GET  → próximos días con lugar y sus horas libres (nunca datos de otros pacientes).
 *   POST { eventId, fecha, hora } → aparta la cita. El nombre y el WhatsApp salen del formulario que
 *          acaba de llenar (tabla leads, por su event_id), no de esta llamada.
 * Usa las mismas reglas del asistente de WhatsApp: valoraciones de 30 min, sin comida, sin bloqueos,
 * sin horas ocupadas y una cita próxima por paciente. Además no ofrece festivos oficiales.
 */
export const dynamic = "force-dynamic";

const DIAS_VER = 6; // días con lugar que se muestran
const DIAS_MAX = 21; // hasta dónde se busca
const MAX_WEB_DIA = 15; // freno contra abusos: después de esto se guardan los datos y la Dra. Gaby agenda
const MINUTOS_FORMULARIO = 120;
const NOTA = "Agendada por el paciente en la página";

const configurado = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const enPruebas = () => process.env.NODE_ENV !== "production" && !configurado();
const json = (cuerpo, status = 200) => Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });

/** Agenda vacía para revisar la página en la computadora, sin base de datos. */
const AGENDA_VACIA = {
  from: () => {
    const q = new Proxy({}, { get: (_, k) => (k === "then" ? (r) => r({ data: [], error: null }) : () => q) });
    return q;
  },
};

const esFestivo = (fecha) => festivosOficiales(Number(fecha.slice(0, 4))).some((f) => f.fecha === fecha);

export async function GET(request) {
  if (demasiados(request, "horarios", { max: 60 })) return json({ dias: [] }, 429);
  if (!configurado() && !enPruebas()) return json({ dias: [] });
  try {
    const admin = enPruebas() ? AGENDA_VACIA : supabaseServicio();
    const hoy = hoyDurango();
    const fechas = Array.from({ length: DIAS_MAX }, (_, i) => sumarDias(hoy, i)).filter((f) => !esFestivo(f));
    const dias = [];
    // De 7 en 7: casi siempre basta con la primera semana
    for (let i = 0; i < fechas.length && dias.length < DIAS_VER; i += 7) {
      const semana = await Promise.all(fechas.slice(i, i + 7).map((f) => disponibilidad(admin, f)));
      for (const d of semana) if (Array.isArray(d.horarios_libres)) dias.push({ fecha: d.fecha, horas: d.horarios_libres });
    }
    return json({ dias: dias.slice(0, DIAS_VER) });
  } catch (err) {
    console.error("[cita] horarios", err?.message || err);
    return json({ dias: [] });
  }
}

export async function POST(request) {
  if (deOtraPagina(request)) return json({ ok: false, error: "datos" }, 403);
  if (demasiados(request, "cita")) return json({ ok: false, error: "escribir" }, 429);
  const cuerpo = await request.json().catch(() => null);
  const { eventId, fecha, hora } = cuerpo || {};
  if (typeof eventId !== "string" || !eventId || eventId.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(fecha || "") || !/^\d{1,2}:[03]0$/.test(hora || "")) {
    return json({ ok: false, error: "datos" }, 400);
  }
  if (fecha > sumarDias(hoyDurango(), DIAS_MAX) || esFestivo(fecha)) return json({ ok: false, error: "ocupado" }, 409);
  if (enPruebas()) return json({ ok: true, prueba: true });
  if (!configurado()) return json({ ok: false, error: "escribir" }, 503);

  try {
    const admin = supabaseServicio();
    const { data: lead } = await admin
      .from("leads")
      .select("id, nombre, whatsapp, track, motivo, plan, referer, evento, created_at")
      .eq("event_id", eventId)
      .eq("evento", "Valoracion")
      .gte("created_at", new Date(Date.now() - MINUTOS_FORMULARIO * 60000).toISOString())
      .order("created_at")
      .limit(1)
      .maybeSingle();
    const telefono = normalizarTelefono(lead?.whatsapp);
    if (!lead || !telefono) return json({ ok: false, error: "escribir" }, 404);
    lead.nombre = limpiarNombre(lead.nombre);

    const { count } = await admin
      .from("citas")
      .select("id", { count: "exact", head: true })
      .like("notas", `${NOTA}%`)
      .gte("created_at", rangoDelDia(hoyDurango()).desde);
    if (count >= MAX_WEB_DIA) return json({ ok: false, error: "escribir" }, 429);

    await formularioAMensajes(admin, lead); // crea la ficha y la tarjeta si todavía no están
    const { data: fichas } = await admin.from("pacientes").select("id, nombre, whatsapp, origen, etiquetas").eq("whatsapp", telefono).order("created_at");
    if (!fichas?.length) return json({ ok: false, error: "escribir" }, 500);
    const ids = fichas.map((f) => f.id);

    // Una cita próxima por NÚMERO. No se le dice por qué: quien teclea un número ajeno no debe
    // enterarse de que esa persona es paciente. La Dra. Gaby ve la tarjeta y le escribe.
    const { data: proxima } = await admin.from("citas").select("id, inicio, notas, created_at").in("paciente_id", ids).gte("inicio", new Date().toISOString()).neq("estado", "cancelada").limit(1);
    // Reintento: la cita sí quedó, pero con mala señal no alcanzó a enterarse
    const [yh, ym] = hora.split(":").map(Number);
    const ya = proxima?.[0];
    if (ya && String(ya.notas || "").startsWith(NOTA) && new Date(ya.created_at) >= new Date(lead.created_at) && +new Date(ya.inicio) === +new Date(isoDesde(fecha, yh * 60 + ym))) {
      return json({ ok: true });
    }
    if (proxima?.length) return json({ ok: false, error: "escribir" }, 409);

    const google = await fuenteDeGoogle(admin, lead);
    const busca = textoFormulario(lead).split("\n")[0];
    const r = await agendarValoracion(admin, { ...fichas[0], ids }, {
      fecha,
      hora,
      nombre_completo: lead.nombre,
      notas: `${NOTA}${google ? " (Google Ads)" : ""}. ${busca}`,
    });
    if (!r.ok) return json({ ok: false, error: r.horarios_libres ? "ocupado" : "escribir" }, 409);

    // Dos personas tocaron la misma hora al mismo tiempo: se queda la primera
    const [h, m] = hora.split(":").map(Number);
    const inicio = isoDesde(fecha, h * 60 + m);
    const fin = isoDesde(fecha, h * 60 + m + SLOT_MIN);
    const { data: juntas } = await admin
      .from("citas")
      .select("id, inicio, notas, paciente_id, paciente:pacientes(id, nombre, whatsapp, etiquetas)")
      .lt("inicio", fin)
      .gt("fin", inicio)
      .neq("estado", "cancelada")
      .order("created_at")
      .order("id");
    const mia = (juntas || []).find((c) => c.paciente_id === r.pacienteId);
    if (!mia) return json({ ok: false, error: "escribir" }, 500);
    if (juntas[0].id !== mia.id) {
      await admin.from("citas").delete().eq("id", mia.id);
      return json({ ok: false, error: "ocupado" }, 409);
    }

    // La misma persona mandó dos veces a la vez: se queda una
    const repetidas = juntas.filter((c) => c.paciente_id === r.pacienteId && c.id !== mia.id && String(c.notas || "").startsWith(NOTA)).map((c) => c.id);
    if (repetidas.length) await admin.from("citas").delete().in("id", repetidas);

    after(async () => {
      try {
        await admin.from("whatsapp_mensajes").update({ texto: `${textoFormulario(lead)}\nApartó su cita: ${r.dia}, ${r.hora}` }).eq("wa_id", `form-${lead.id}`);
        const aviso = await mandarPlantillaCita(admin, mia, "cita_agendada");
        if (aviso.error) console.error("[cita] WhatsApp", aviso.error);
        await avisar(admin, { titulo: lead.nombre, cuerpo: `Apartó su valoración en la página: ${r.dia}, ${r.hora}`, telefono });
      } catch (err) {
        console.error("[cita] avisos", err?.message || err);
      }
    });
    return json({ ok: true });
  } catch (err) {
    console.error("[cita]", err?.message || err);
    return json({ ok: false, error: "escribir" }, 500);
  }
}
