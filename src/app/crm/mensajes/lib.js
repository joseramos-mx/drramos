/** Helpers de la bandeja de Mensajes (sin dependencias del servidor). */

/** Etiquetas del chat (un toque). El id se guarda en pacientes.etiquetas. */
export const ETIQUETAS = [
  { id: "valoracion", label: "Quiere valoración" },
  { id: "presupuesto", label: "Presupuesto" },
  { id: "seguimiento", label: "Seguimiento" },
  { id: "urgencia", label: "Urgencia" },
  { id: "paciente", label: "Ya es paciente" },
  // Pidió que ya no le escriban: no le llegan recordatorios, seguimientos ni avisos automáticos
  { id: "no_contactar", label: "No escribirle" },
];

export const etiquetaLabel = (id) => ETIQUETAS.find((e) => e.id === id)?.label || id;

/**
 * Falta contestar: el último mensaje es del paciente, o el asistente le pasó
 * el caso a ella. Si ella tocó "Ya quedó" después de ese mensaje, ya no.
 */
export function esperaRespuesta(ultimo, paraElla, listoEn) {
  if (!ultimo) return false;
  // También si lo último que se le mandó NO le llegó: hay que llamarle o corregir el número
  const noLlego = ultimo.direccion === "salida" && ultimo.estado === "failed";
  // Llenó el formulario de la página y nadie le ha escrito todavía
  const formulario = ultimo.tipo === "formulario";
  const pendiente = ultimo.direccion === "entrada" || noLlego || formulario || Boolean(paraElla && ultimo.via === "asistente");
  return pendiente && !(listoEn && new Date(listoEn).getTime() >= new Date(ultimo.enviado_en).getTime());
}

/** Una fila por teléfono con su último mensaje; primero las que esperan respuesta. */
export function conversaciones(mensajes) {
  const g = new Map();
  for (const m of mensajes) {
    const c = g.get(m.telefono) || { telefono: m.telefono, nombre: null, ultimo: null, etiquetas: [] };
    c.ultimo = m; // vienen ordenados por hora
    if (m.paciente?.nombre) c.nombre = m.paciente.nombre;
    if (m.paciente?.etiquetas) c.etiquetas = m.paciente.etiquetas;
    if (m.paciente) c.paraElla = m.paciente.atiende === "humano" && m.paciente.atiende_desde && Date.now() - new Date(m.paciente.atiende_desde).getTime() < 8 * 3600 * 1000;
    if (m.paciente) c.listoEn = m.paciente.chat_listo_en || null;
    g.set(m.telefono, c);
  }
  return [...g.values()]
    .map((c) => ({
      ...c,
      nombre: c.nombre || `WhatsApp ${c.telefono.slice(-10)}`,
      esperando: esperaRespuesta(c.ultimo, c.paraElla, c.listoEn),
    }))
    .sort((a, b) => {
      if (a.esperando !== b.esperando) return a.esperando ? -1 : 1;
      return a.ultimo.enviado_en < b.ultimo.enviado_en ? 1 : -1;
    });
}

/** "10:42" si es de hoy, "ayer", o "17 oct". Hora de Durango. */
export function horaCorta(iso) {
  const d = new Date(iso);
  const opts = { timeZone: "America/Mexico_City" };
  const dia = (x) => x.toLocaleDateString("es-MX", opts);
  const hoy = new Date();
  if (dia(d) === dia(hoy)) return d.toLocaleTimeString("es-MX", { ...opts, hour: "numeric", minute: "2-digit" });
  const ayer = new Date(hoy.getTime() - 86400000);
  if (dia(d) === dia(ayer)) return "ayer";
  return d.toLocaleDateString("es-MX", { ...opts, day: "numeric", month: "short" });
}

/** Encabezado de día en el chat: "Hoy", "Ayer" o "lunes 13 de octubre". */
export function diaDe(iso) {
  const opts = { timeZone: "America/Mexico_City" };
  const dia = (x) => x.toLocaleDateString("es-MX", opts);
  const d = new Date(iso);
  const hoy = new Date();
  if (dia(d) === dia(hoy)) return "Hoy";
  if (dia(d) === dia(new Date(hoy.getTime() - 86400000))) return "Ayer";
  return d.toLocaleDateString("es-MX", { ...opts, weekday: "long", day: "numeric", month: "long" });
}

/** Hora exacta para cada globo del chat. */
export function horaDe(iso) {
  return new Date(iso).toLocaleTimeString("es-MX", { timeZone: "America/Mexico_City", hour: "numeric", minute: "2-digit" });
}

/**
 * Los mensajes con botones se guardan con una marca al final ("[Botones: A · B]",
 * "[Lista de días]"). Aquí se separa para mostrar los botones como botoncitos.
 */
export function separarBotones(texto) {
  const t = String(texto || "");
  const m = t.match(/\n?\[(Botones: ([^\]]+)|Lista de días|Lista de horarios)\]\s*$/);
  if (!m) return { texto: t, botones: [] };
  const botones = m[2] ? m[2].split(" · ").map((x) => x.trim()).filter(Boolean) : [m[1] === "Lista de días" ? "Ver días disponibles" : "Ver horarios"];
  return { texto: t.slice(0, m.index).trimEnd(), botones };
}

/** Texto de la lista cuando el último mensaje no es texto. */
export function resumenDe(m) {
  if (m.texto) return separarBotones(m.texto).texto || m.texto;
  const t = { image: "Foto", audio: "Nota de voz", video: "Video", document: "Documento", sticker: "Sticker", location: "Ubicación" };
  return t[m.tipo] || "Archivo";
}

/** Para buscar sin que importen acentos ni mayúsculas ("Lopez" encuentra "López"). */
export function sinAcentos(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/**
 * Búsqueda como en WhatsApp: chats cuyo nombre o teléfono coincide, y
 * mensajes que contienen la palabra (los más recientes primero).
 */
export function buscar(todas, mensajes, q) {
  const t = sinAcentos(q).trim();
  if (!t) return { chats: [], hits: [] };
  const digitos = t.replace(/\D/g, "");
  const chats = todas.filter(
    (c) => sinAcentos(c.nombre).includes(t) || (digitos.length >= 3 && c.telefono.includes(digitos))
  );
  const nombres = Object.fromEntries(todas.map((c) => [c.telefono, c.nombre]));
  const hits = mensajes
    .filter((m) => m.texto && sinAcentos(m.texto).includes(t))
    .sort((a, b) => (a.enviado_en < b.enviado_en ? 1 : -1))
    .slice(0, 40)
    .map((m) => ({ ...m, nombre: nombres[m.telefono] || `WhatsApp ${m.telefono.slice(-10)}` }));
  return { chats, hits };
}

/** Pedacito del mensaje alrededor de la palabra buscada. */
export function fragmento(texto, q, ancho = 70) {
  const i = sinAcentos(texto).indexOf(sinAcentos(q).trim());
  if (i < 0) return { antes: texto.slice(0, ancho), igual: "", despues: "" };
  const largo = q.trim().length;
  const ini = Math.max(0, i - 25);
  return {
    antes: (ini > 0 ? "…" : "") + texto.slice(ini, i),
    igual: texto.slice(i, i + largo),
    despues: texto.slice(i + largo, i + largo + ancho),
  };
}
