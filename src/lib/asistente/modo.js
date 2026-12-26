import { ANUNCIOS } from "@/lib/anuncios";
import { normalizarTelefono } from "@/lib/telefono";
import { leTocaAlRobot, primeraRespuesta } from "./primera";

/**
 * Teléfonos de prueba (variable ASISTENTE_TELEFONOS_PRUEBA, separados por coma,
 * p. ej. "6181234567,6187654321"): a esos números el asistente les contesta como en
 * "Contesta solo" aunque en Ajustes esté apagado. A todos los demás, lo que diga Ajustes.
 * Sirve para probar el robot con WhatsApp real sin tocar a los pacientes.
 */
const PRUEBA = new Set(
  String(process.env.ASISTENTE_TELEFONOS_PRUEBA || "")
    .split(",")
    .map((t) => normalizarTelefono(t.trim()))
    .filter((t) => t && t.length === 12)
);

export const esTelefonoDePrueba = (telefono) => PRUEBA.has(normalizarTelefono(telefono));

/** Modo para este teléfono: "automatico" si es de prueba; si no, el de Ajustes. */
export const modoPara = (modoGeneral, telefono) => (esTelefonoDePrueba(telefono) ? "automatico" : modoGeneral || "apagado");

/**
 * Robot sólo para algunos anuncios (variable ASISTENTE_ANUNCIOS, claves de anuncios.js o ids de
 * Meta separados por coma, p. ej. "A1,A2,A3"). Vacía = como siempre: el modo de Ajustes es para todos.
 * Con valor: el modo de Ajustes aplica SÓLO a quien llegó de esos anuncios; a los demás (otros
 * anuncios, pacientes de siempre, quien no vino de un anuncio) los contesta la Dra. Gaby.
 */
const ELEGIDOS = String(process.env.ASISTENTE_ANUNCIOS || "")
  .split(",")
  .map((x) => x.trim().toUpperCase())
  .filter(Boolean);

/** Claves o ids elegidos ([] = el robot es para todos); se muestran en Ajustes. */
export const anunciosDelRobot = () => [...ELEGIDOS];

const elegido = (id) => ELEGIDOS.includes(String(id)) || ELEGIDOS.includes(ANUNCIOS[String(id)]?.clave);

/**
 * Modo para este teléfono tomando en cuenta de qué anuncio llegó. Si tocó varios anuncios, TODOS
 * deben ser elegidos: quien también tocó uno que no lo es, es de la Dra. Gaby. Si la base falla, no
 * contesta el robot.
 *
 * `alContestar` (al recibir un mensaje): con ASISTENTE_PRIMERA_RESPUESTA=1, a quien llegó de un anuncio
 * que no es del robot éste le da la primera respuesta y le aparta la cita (ver primera.js).
 */
export async function modoDe(db, modoGeneral, telefono, { alContestar = false } = {}) {
  const modo = modoPara(modoGeneral, telefono);
  if (modo === "apagado" || !ELEGIDOS.length || esTelefonoDePrueba(telefono)) return modo;
  const [fichas, toques] = await Promise.all([
    db.from("pacientes").select("anuncio_id").eq("whatsapp", telefono).not("anuncio_id", "is", null),
    // pacientes.anuncio_id guarda sólo el PRIMER anuncio; los demás están en sus mensajes
    db.from("whatsapp_mensajes").select("referencia").eq("telefono", telefono).eq("direccion", "entrada").not("referencia", "is", null),
  ]);
  if (fichas.error || toques.error) return "apagado";
  const ids = [
    ...(fichas.data || []).map((f) => f.anuncio_id),
    ...(toques.data || []).filter((t) => t.referencia?.source_type === "ad" && t.referencia.source_id).map((t) => t.referencia.source_id),
  ];
  if (!ids.length) return "apagado";
  if (ids.every(elegido)) return modo;
  if (!alContestar || modo !== "automatico" || !primeraRespuesta()) return "apagado";
  const chat = await db
    .from("whatsapp_mensajes")
    .select("direccion, via, tipo, texto")
    .eq("telefono", telefono)
    .order("enviado_en", { ascending: false })
    .limit(200);
  if (chat.error) return "apagado";
  return leTocaAlRobot((chat.data || []).reverse()) ? modo : "apagado";
}
