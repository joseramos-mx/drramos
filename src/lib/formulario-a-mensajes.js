/**
 * Formularios de las páginas (/diseno-sonrisa y /valoracion) → bandeja de Mensajes.
 *
 * Quien llena el formulario deja nombre y WhatsApp, pero NO le escribió al
 * consultorio: antes sólo quedaba en "Leads" y la Dra. Gaby no lo veía.
 * Ahora cada formulario aparece en Mensajes como un chat pendiente, con lo que
 * contestó (qué busca, motivo, si quiere su plan), y le suena el aviso.
 *
 * - Se guarda como una tarjeta (tipo "formulario", dirección "salida", via
 *   "historial") para NO abrir la ventana de 24 h: el paciente no ha escrito,
 *   así que el primer mensaje tiene que ser una plantilla (Meta no deja texto libre).
 * - Cuenta como "falta contestar" hasta que ella le escriba o toque "Ya quedó".
 * - Un formulario = una tarjeta (wa_id "form-<id del lead>"): repetirlo no la duplica.
 * - Crea o encuentra la ficha del paciente por su número (origen "formulario").
 */
import { normalizarTelefono } from "@/lib/telefono";
import { LABELS } from "@/app/crm/lib";

const TRACK = {
  full_mouth: "Reconstrucción (le faltan dientes o se le mueven)",
  estetica: "Estética (mejorar su sonrisa)",
  // Formulario corto de /valoracion (anuncios de Google)
  implantes: "Implantes (le falta uno o más dientes)",
  coronas: "Coronas o prótesis",
  general: "Una valoración o revisión",
};

/** Si llenó el formulario viniendo de un anuncio de Google (la dirección trae gclid), su fuente es GA1. */
export async function fuenteDeGoogle(admin, lead) {
  if (!/[?&](gclid|gbraid|wbraid)=/.test(String(lead.referer || ""))) return null;
  const { data } = await admin.from("fuentes").select("id, canal").eq("codigo", "GA1").maybeSingle();
  return data || null;
}

/** Texto de la tarjeta, con las respuestas del formulario en palabras. */
export function textoFormulario(lead) {
  const lineas = [`Busca: ${TRACK[lead.track] || lead.track || "n/d"}`];
  if (lead.motivo) lineas.push(`Motivo: ${LABELS.motivo[lead.motivo] || lead.motivo}`);
  if (lead.plan) lineas.push(`Quiere: ${LABELS.plan[lead.plan] || lead.plan}`);
  return lineas.join("\n");
}

const esPrueba = (lead) => /^prueba\b/i.test(String(lead.nombre || "").trim());

/**
 * Pasa un lead (fila de la tabla leads) a Mensajes. Devuelve el teléfono si
 * creó la tarjeta, o null si ya estaba (o si es de prueba / sin número).
 */
export async function formularioAMensajes(admin, lead) {
  if (!lead?.id || esPrueba(lead)) return null;
  const telefono = normalizarTelefono(lead.whatsapp);
  if (!telefono || telefono.length < 11) return null;

  // Ficha del paciente: la que ya tenga ese número, o una nueva
  const { data: existente } = await admin
    .from("pacientes")
    .select("id, origen, lead_id")
    .eq("whatsapp", telefono)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  const google = await fuenteDeGoogle(admin, lead);
  let pacienteId = existente?.id || null;
  if (existente) {
    const cambios = {};
    if (!existente.origen) {
      cambios.origen = google?.canal || "formulario";
      if (google) cambios.fuente_id = google.id;
    }
    if (!existente.lead_id) cambios.lead_id = lead.id;
    if (Object.keys(cambios).length) {
      const { error } = await admin.from("pacientes").update(cambios).eq("id", existente.id);
      // Si ese lead ya estaba ligado a otra ficha (índice único), se deja como está
      if (error && cambios.lead_id) {
        delete cambios.lead_id;
        if (Object.keys(cambios).length) await admin.from("pacientes").update(cambios).eq("id", existente.id);
      }
    }
  } else {
    const { data: nuevo, error } = await admin
      .from("pacientes")
      .insert({ nombre: String(lead.nombre || "").trim().slice(0, 120) || `WhatsApp ${telefono.slice(-10)}`, whatsapp: telefono, origen: google?.canal || "formulario", fuente_id: google?.id || null, lead_id: lead.id })
      .select("id")
      .single();
    if (error) console.error("[formulario] ficha", error.message);
    pacienteId = nuevo?.id || null;
  }

  const { data: guardada, error } = await admin
    .from("whatsapp_mensajes")
    .upsert(
      {
        wa_id: `form-${lead.id}`,
        telefono,
        direccion: "salida",
        via: "historial",
        tipo: "formulario",
        texto: textoFormulario(lead),
        enviado_en: lead.created_at || new Date().toISOString(),
        paciente_id: pacienteId,
      },
      { onConflict: "wa_id", ignoreDuplicates: true }
    )
    .select("id");
  if (error) {
    console.error("[formulario] tarjeta", error.message);
    return null;
  }
  return guardada?.length ? telefono : null;
}

/** Los formularios de los últimos `dias` que todavía no están en Mensajes (los pasa todos). */
export async function formulariosPendientes(admin, dias = 14) {
  const desde = new Date(Date.now() - dias * 86400000).toISOString();
  const { data: leads } = await admin
    .from("leads")
    .select("id, nombre, whatsapp, track, motivo, plan, referer, created_at")
    .gte("created_at", desde)
    .order("created_at");
  let nuevos = 0;
  for (const lead of leads || []) {
    if (await formularioAMensajes(admin, lead).catch(() => null)) nuevos++;
  }
  return nuevos;
}
