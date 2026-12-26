/**
 * Primera respuesta con horarios (variable ASISTENTE_PRIMERA_RESPUESTA=1; vacía = todo como antes).
 *
 * De 208 personas que escribieron por anuncio en diciembre de 2026, 119 siguieron platicando y sólo 12
 * agendaron; a la mayoría nunca se le ofreció una hora. Con esto prendido:
 *   1. El robot da la PRIMERA respuesta a quien llega de cualquier anuncio (también los que no están
 *      en ASISTENTE_ANUNCIOS) y ahí mismo ofrece dos horarios libres de la agenda, con botón.
 *   2. En los anuncios que NO están en ASISTENTE_ANUNCIOS, después sólo sigue si tocan un botón o
 *      van a apartar su cita. Cualquier otra cosa que escriban es de la Dra. Gaby, y en cuanto ella
 *      escribe en el chat, el robot ya no contesta ahí.
 *   3. Si preguntan el precio de un tratamiento, se explica de qué depende (sin dar precio), se recuerdan
 *      los meses sin intereses y se ofrecen dos horarios. Si insisten, el chat es de la Dra. Gaby.
 * No cambia Ajustes: con el asistente en "Apagado" tampoco da la primera respuesta.
 */
import { formatFechaLarga, hoyDurango, sumarDias } from "@/app/agenda/lib";
import { esSoloCortesia } from "./cortesia";
import { sinPregunta } from "./respuestas";

export const primeraRespuesta = () => process.env.ASISTENTE_PRIMERA_RESPUESTA === "1";

const DIAS_A_BUSCAR = 13; // dentro de las "Próximas fechas" que ve el modelo
const aMinutos = (hora) => {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + (m || 0);
};
const cercaDe = (horas, meta) => [...horas].sort((a, b) => Math.abs(aMinutos(a) - meta) - Math.abs(aMinutos(b) - meta))[0];

/** "2026-12-28", "11:00" → "Lunes 28, 11:00" (título del botón, máx. 20 letras). */
export function tituloHorario(fecha, hora) {
  const [dia, numero] = formatFechaLarga(fecha).replace(",", "").split(" ");
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${numero}, ${hora}`;
}

/** "Lunes 28, 11:00" → { fecha, hora } entre los próximos días, o null. */
export function leerHorario(texto, hoy = hoyDurango()) {
  const t = String(texto || "").trim();
  const hora = t.match(/^[a-záéíóú]+ \d{1,2}, (\d{1,2}:\d{2})$/i)?.[1];
  if (!hora) return null;
  for (let i = 0; i <= DIAS_A_BUSCAR; i++) {
    const fecha = sumarDias(hoy, i);
    if (tituloHorario(fecha, hora).toLowerCase() === t.toLowerCase()) return { fecha, hora };
  }
  return null;
}

/**
 * Dos horarios libres de verdad en días distintos: uno en la mañana y otro en la tarde (muchos sólo
 * pueden al salir de trabajar). Si no hay de los dos, los que haya. `libresDe(fecha)` → ["10:00", …].
 */
export async function dosHorarios(libresDe, hoy = hoyDurango()) {
  const dias = [];
  for (let i = 1; i <= DIAS_A_BUSCAR && dias.length < 6; i++) {
    const fecha = sumarDias(hoy, i);
    const horas = await libresDe(fecha);
    if (!horas.length) continue;
    dias.push({ fecha, manana: horas.filter((h) => aMinutos(h) < 14 * 60), tarde: horas.filter((h) => aMinutos(h) >= 16 * 60), horas });
    // Con uno de mañana y otro de tarde en días distintos ya no se busca más
    if (dias.some((a) => a.manana.length && dias.some((b) => b !== a && b.tarde.length))) break;
  }
  if (!dias.length) return [];
  const manana = dias.find((d) => d.manana.length);
  const tarde = dias.find((d) => d !== manana && d.tarde.length);
  const elegidos = [];
  if (manana) elegidos.push({ fecha: manana.fecha, hora: cercaDe(manana.manana, 11 * 60) });
  if (tarde) elegidos.push({ fecha: tarde.fecha, hora: cercaDe(tarde.tarde, 17 * 60) });
  for (const d of dias) {
    if (elegidos.length >= 2) break;
    if (!elegidos.some((e) => e.fecha === d.fecha)) elegidos.push({ fecha: d.fecha, hora: d.horas[0] });
  }
  // Sólo un día con lugar: la segunda opción es ese mismo día, lo más separada posible
  if (elegidos.length === 1) {
    const otra = dias[0].horas.at(-1);
    if (otra !== elegidos[0].hora) elegidos.push({ fecha: dias[0].fecha, hora: otra });
  }
  return elegidos.sort((a, b) => `${a.fecha}${a.hora.padStart(5, "0")}`.localeCompare(`${b.fecha}${b.hora.padStart(5, "0")}`));
}

/** Respuestas a las que sí se les agrega la oferta (información); a "no hacemos brackets", despedidas o urgencias no. */
const CON_OFERTA = (id) =>
  id.startsWith("info_") ||
  [
    "saludo", "mas_informacion", "ubicacion", "horario", "estacionamiento", "pagos", "sobre_doctor", "tecnologia", "precio_tratamiento",
    "precio_valoracion", "valoracion_que_es", "que_llevar", "duele", "cuanto_tarda", "otros_tratamientos", "invitar_valoracion",
  ].includes(id);

export const llevaOferta = (d) => d?.tipo === "aprobada" && d.ids?.length > 0 && d.ids.every(CON_OFERTA);

/**
 * "¿Cuánto cuesta una corona?": en vez de "se cotiza a su medida. ¿Le agendo?" va la explicación
 * (precio_explicado) con las formas de pago. `yaVaPagos`: el mensaje ya trae los meses sin intereses.
 */
export function explicarPrecio(texto, textos, yaVaPagos = false) {
  const nuevo = [textos.precio_explicado, yaVaPagos || texto.includes(sinPregunta(textos.pagos)) ? "" : sinPregunta(textos.pagos)].filter(Boolean).join("\n\n");
  return texto.replace(sinPregunta(textos.precio_tratamiento), () => nuevo);
}

/** La frase con los dos horarios (respuesta aprobada primera_oferta), o null si no hay lugar. */
export function textoOferta(horarios, textos) {
  if (!horarios.length || !textos.primera_oferta) return null;
  return textos.primera_oferta.replaceAll("{horarios}", horarios.map((h) => `*${formatFechaLarga(h.fecha).replace(",", "")} a las ${h.hora}*`).join(" o el "));
}

/** Quita la pregunta del final ("¿Le agendo?", "¿Cuál le acomoda?"): la única pregunta es la de la oferta. */
export const sinPreguntaFinal = (t) => sinPregunta(t).replace(/\s*¿[^¿?]*\?\s*$/, "").trim();

const TITULOS_MENU = new Set(
  [
    "agendar valoración", "costo de la consulta", "más opciones", "ubicación y horario", "tratamientos", "hablar con alguien", "entre semana", "sábado",
    "otro día u hora", "facebook o instagram", "google", "recomendación", "carillas", "blanqueamiento", "diseño de sonrisa", "implantes", "coronas",
    "prótesis", "rehabilitación oral", "limpieza y revisión", "otro tratamiento",
  ]
);
const DE_CITA = /\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|agendar?|ag[eé]nd\w+|apart[ae]\w*)\b|\b\d{1,2}:\d{2}\b|\ba las? \d/i;
const ACEPTA = /^(s[ií]|claro|ok|okay|est[aá] bien|por favor|me interesa|de acuerdo|perfecto)\b/i;

const DE_PRECIO = /(preci|cost|cu[aá]nto|presupuesto|cotiz|m[aá]s o menos|aproximad)/i;

/**
 * En un anuncio que lleva la Dra. Gaby, ¿le toca al robot contestar esto? `mensajes` = el chat del más
 * viejo al más nuevo. Sí: nadie le ha contestado, tocó un botón, o está apartando su cita con el robot o es la
 * primera vez que pregunta un precio (si insiste, es de la Dra. Gaby).
 */
export function leTocaAlRobot(mensajes) {
  const salidas = mensajes.filter((m) => m.direccion === "salida");
  if (!salidas.length) return true;
  if (salidas.some((m) => !["asistente", "recordatorio"].includes(m.via))) return false; // ella ya escribió aquí
  const ultima = salidas.at(-1);
  if (ultima.via !== "asistente") return false;
  const nuevos = mensajes.slice(mensajes.lastIndexOf(ultima) + 1).filter((m) => m.direccion === "entrada");
  if (/su nombre/i.test(ultima.texto || "") && nuevos.some((m) => m.tipo === "text" || !m.tipo)) return true;
  const pregunto = /¿Le (aparto|agendo)/i.test(ultima.texto || "");
  const yaPregunto = mensajes
    .slice(0, mensajes.lastIndexOf(ultima))
    .some((m) => m.direccion === "entrada" && DE_PRECIO.test(m.texto || "") && !TITULOS_MENU.has(String(m.texto).trim().toLowerCase()));
  if (!yaPregunto && nuevos.some((m) => DE_PRECIO.test(m.texto || ""))) return true;
  return nuevos.some((m) => {
    const t = String(m.texto || "").trim();
    return TITULOS_MENU.has(t.toLowerCase()) || DE_CITA.test(t) || esSoloCortesia(t) || (pregunto && t.length <= 40 && ACEPTA.test(t));
  });
}

/** Horas libres de un día como lista ([] si está cerrado). `disponibilidad` llega del motor (evita import circular). */
export const lectorDeLibres = (disponibilidad, admin) => async (fecha) => {
  const r = await disponibilidad(admin, fecha);
  return Array.isArray(r?.horarios_libres) ? r.horarios_libres : [];
};
