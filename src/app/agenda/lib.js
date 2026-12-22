/**
 * Helpers compartidos de la agenda. Sin dependencias del servidor:
 * lo usan tanto server components como componentes del cliente.
 */

// Durango no tiene horario de verano desde 2022: siempre UTC-6.
export const TZ_OFFSET = "-06:00";
const TZ_OFFSET_MIN = -6 * 60;

export const CITA_SELECT =
  "id, dentista, inicio, fin, tipo, estado, cotizado, cotizado_monto, realizado, pagado_monto, notas, cierre_completo, aviso_bloqueo_en, paciente:pacientes(id, nombre, whatsapp, origen)";

// Columnas de la agenda. Para sumar un dentista, agregarlo aquí.
// Hoy sólo atiende el Dr. Felipe (la Dra. Gaby lleva la agenda, no tiene
// pacientes propios). Para sumar a otro dentista, agregarlo aquí y la
// agenda muestra su columna y el selector "Con".
export const DENTISTAS = [
  { value: "felipe", label: "Dr. Felipe" },
];

export const TIPOS = [
  { value: "valoracion",  label: "Valoración" },
  { value: "tratamiento", label: "Tratamiento" },
  { value: "revision",    label: "Revisión" },
  { value: "cirugia",     label: "Cirugía" },
  { value: "urgencia",    label: "Urgencia" },
];

export const DURACIONES = [
  { value: "30",  label: "30 min" },
  { value: "60",  label: "1 h" },
  { value: "90",  label: "1 h 30" },
  { value: "120", label: "2 h" },
  { value: "180", label: "3 h" },
];

export const ESTADOS_CITA = [
  { value: "asistio",    label: "Se presentó" },
  { value: "no_asistio", label: "No vino" },
  { value: "cancelada",  label: "Canceló" },
];

export const TRATAMIENTOS = [
  { value: "carillas",       label: "Carillas" },
  { value: "diseno_sonrisa", label: "Diseño de sonrisa" },
  { value: "implantes",      label: "Implantes" },
  { value: "coronas",        label: "Coronas" },
  { value: "protesis",       label: "Prótesis" },
  { value: "rehabilitacion", label: "Rehabilitación" },
  { value: "blanqueamiento", label: "Blanqueamiento" },
  { value: "limpieza",       label: "Limpieza" },
  { value: "resina",         label: "Resina" },
  { value: "plu",            label: "PLU" },
  { value: "urgencia",       label: "Urgencia" },
  { value: "otro",           label: "Otro" },
];

// Deben coincidir con el CHECK de pacientes.origen
export const ORIGENES = [
  { value: "anuncio",       label: "Anuncio" },
  { value: "recomendacion", label: "Recomendación" },
  { value: "facebook",      label: "Facebook" },
  { value: "instagram",     label: "Instagram" },
  { value: "google",        label: "Google" },
  { value: "ya_paciente",   label: "Ya era paciente" },
  { value: "doctoralia",    label: "Doctoralia" },
  { value: "web",           label: "Página web" },
  { value: "otro",          label: "Otro" },
];

// Colores de las citas: una sola fuente para las fichas y la leyenda.
// Fondos sólidos + barra a la izquierda. Paleta de /diseno-sonrisa.
export const TONOS = {
  agendada: { label: "Agendada",          bg: "#fbf3e3", barra: "#b89968" },
  asistio:  { label: "Vino",              bg: "#e6f4ec", barra: "#1f8a5b" },
  urgencia: { label: "Urgencia",          bg: "#fdeaea", barra: "#c0392b" },
  apagada:  { label: "No vino / canceló", bg: "#f2efe9", barra: "#cfc8bc" },
};

export function tonoDeCita(cita) {
  if (cita.estado === "cancelada" || cita.estado === "no_asistio") return "apagada";
  if (cita.estado === "asistio") return "asistio";
  if (cita.tipo === "urgencia") return "urgencia";
  return "agendada";
}

/**
 * Cerrado a mediodía / comida del doctor (2 a 4 p.m.; Dra. Gaby, 2026-12-07). El asistente y los botones de "Mi cita"
 * NUNCA ofrecen este horario; la Dra. Gaby sí puede agendar ahí a mano
 * (pacientes de tratamiento que ella decida).
 */
export const COMIDA = { desde: 14 * 60, hasta: 16 * 60 };

/** Horas en que no le suena el celular a la Dra. Gaby (21:00 a 8:00); a las 9 le llega un resumen. */
export const DESCANSO = { desde: 21 * 60, hasta: 8 * 60 };

const minutosAhora = (now = new Date()) => {
  const local = new Date(now.getTime() + TZ_OFFSET_MIN * 60000);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
};

/**
 * Bloqueos (tabla `bloqueos`) que tocan un día → [{ id, desde, hasta, motivo, evento, todoElDia }]
 * en minutos. Un bloqueo de todo el día cubre el horario completo.
 */
export function bloqueosDelDia(bloqueos, fecha) {
  const h = horarioDelDia(fecha) || { abre: 10 * 60, cierra: 14 * 60 };
  const delDia = (bloqueos || [])
    .filter((b) => b.desde_fecha <= fecha && b.hasta_fecha >= fecha)
    .map((b) => {
      const todoElDia = b.desde_min == null;
      return { id: b.id, motivo: b.motivo, nota: b.nota || null, evento: Boolean(b.evento), todoElDia, desde: todoElDia ? h.abre : b.desde_min, hasta: todoElDia ? h.cierra : b.hasta_min };
    });
  // Festivo oficial: cerrado solo, sin que nadie lo capture. `fijo` = no se puede quitar
  const festivo = festivoDe(fecha);
  if (festivo && !delDia.some((b) => b.todoElDia)) {
    delDia.unshift({ id: `festivo-${fecha}`, motivo: festivo, nota: null, evento: false, fijo: true, todoElDia: true, desde: h.abre, hasta: h.cierra });
  }
  return delDia;
}

/** Nombre del festivo oficial de esa fecha ("Navidad") o null. Ese día sólo la Dra. Gaby puede agendar a mano. */
export function festivoDe(fecha) {
  return festivosOficiales(Number(fecha.slice(0, 4))).find((f) => f.fecha === fecha)?.motivo || null;
}

/** Días festivos oficiales de México (Ley Federal del Trabajo) de un año → [{ fecha, motivo }]. */
export function festivosOficiales(anio) {
  const enesimoLunes = (mes, n) => {
    const d = new Date(Date.UTC(anio, mes - 1, 1));
    const primerLunes = 1 + ((8 - d.getUTCDay()) % 7);
    return `${anio}-${String(mes).padStart(2, "0")}-${String(primerLunes + 7 * (n - 1)).padStart(2, "0")}`;
  };
  return [
    { fecha: `${anio}-01-01`, motivo: "Año Nuevo" },
    { fecha: enesimoLunes(2, 1), motivo: "Día de la Constitución" },
    { fecha: enesimoLunes(3, 3), motivo: "Natalicio de Benito Juárez" },
    { fecha: `${anio}-05-01`, motivo: "Día del Trabajo" },
    { fecha: `${anio}-09-16`, motivo: "Día de la Independencia" },
    { fecha: enesimoLunes(11, 3), motivo: "Día de la Revolución" },
    { fecha: `${anio}-12-25`, motivo: "Navidad" },
  ];
}

/** ¿El consultorio está abierto en este momento? `cerrados`: fechas bloqueadas todo el día. */
export function abiertoAhora(now = new Date(), cerrados = new Set()) {
  if (cerrados.has(hoyDurango(now))) return false;
  const h = horarioDelDia(hoyDurango(now));
  const m = minutosAhora(now);
  return Boolean(h && m >= h.abre && m < h.cierra);
}

export function enDescanso(now = new Date()) {
  const m = minutosAhora(now);
  return m >= DESCANSO.desde || m < DESCANSO.hasta;
}

/** Cuándo vuelve a abrir: { fecha, texto: "hoy" | "mañana" | "el lunes" | "el lunes, 3 de noviembre", hora: "9:00" }. */
export function proximaApertura(now = new Date(), cerrados = new Set()) {
  const hoy = hoyDurango(now);
  for (let i = 0; i < 60; i++) {
    const fecha = sumarDias(hoy, i);
    const h = horarioDelDia(fecha);
    if (!h || cerrados.has(fecha) || (i === 0 && minutosAhora(now) >= h.abre)) continue;
    const dia = new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-MX", { weekday: "long", timeZone: "UTC" });
    const texto = i === 0 ? "hoy" : i === 1 ? "mañana" : i < 7 ? `el ${dia}` : `el ${formatFechaLarga(fecha)}`;
    return { fecha, texto, hora: formatHora(h.abre) };
  }
  return { fecha: sumarDias(hoy, 1), texto: "mañana", hora: "10:00" };
}

// Horario real (Dra. Gaby, 2026-12-07): L-V 10-14 y 16-20 (la pausa es COMIDA), sáb 10-14, dom cerrado.
export function horarioDelDia(fecha) {
  const dow = diaSemana(fecha);
  if (dow === 0) return null;
  if (dow === 6) return { abre: 10 * 60, cierra: 14 * 60 };
  return { abre: 10 * 60, cierra: 20 * 60 };
}

export const SLOT_MIN = 30;

export function labelDe(lista, value) {
  return lista.find((x) => x.value === value)?.label || value;
}

/** "YYYY-MM-DD" de hoy en Durango. */
export function hoyDurango(now = new Date()) {
  const local = new Date(now.getTime() + TZ_OFFSET_MIN * 60000);
  return local.toISOString().slice(0, 10);
}

export function esFechaValida(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime());
}

export function sumarDias(fecha, n) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diaSemana(fecha) {
  return new Date(`${fecha}T00:00:00Z`).getUTCDay();
}

/** Rango [inicio, fin) del día en Durango, como ISO para consultar. */
export function rangoDelDia(fecha) {
  return {
    desde: new Date(`${fecha}T00:00:00${TZ_OFFSET}`).toISOString(),
    hasta: new Date(`${sumarDias(fecha, 1)}T00:00:00${TZ_OFFSET}`).toISOString(),
  };
}

/** Minutos desde medianoche (Durango) de un instante ISO. */
export function minutosDelDia(iso) {
  const d = new Date(iso);
  const local = new Date(d.getTime() + TZ_OFFSET_MIN * 60000);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}

/** ISO de una fecha + minutos desde medianoche en Durango. */
export function isoDesde(fecha, minutos) {
  const hh = String(Math.floor(minutos / 60)).padStart(2, "0");
  const mm = String(minutos % 60).padStart(2, "0");
  return new Date(`${fecha}T${hh}:${mm}:00${TZ_OFFSET}`).toISOString();
}

export function formatHora(minutos) {
  const h = Math.floor(minutos / 60);
  const m = String(minutos % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function formatFechaLarga(fecha) {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function formatMoney(n) {
  if (n === null || n === undefined || n === "") return "";
  return Number(n).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  });
}

/**
 * Acomodo tipo Google Calendar para las citas de UNA columna: las que
 * se enciman se reparten el ancho en carriles. Un grupo es una cadena
 * de citas que se tocan entre sí; dentro del grupo cada cita toma el
 * primer carril libre. Devuelve { [id]: { carril, carriles } }.
 */
export function carrilesColumna(citas) {
  const orden = [...citas].sort(
    (a, b) => new Date(a.inicio) - new Date(b.inicio) || new Date(b.fin) - new Date(a.fin)
  );
  const out = {};
  let grupo = [];
  let finGrupo = -Infinity;
  let finesCarril = [];

  const cerrarGrupo = () => {
    for (const id of grupo) out[id].carriles = finesCarril.length;
    grupo = [];
    finesCarril = [];
  };

  for (const c of orden) {
    const ini = new Date(c.inicio).getTime();
    const fin = new Date(c.fin).getTime();
    if (ini >= finGrupo) cerrarGrupo();

    let carril = finesCarril.findIndex((f) => f <= ini);
    if (carril === -1) {
      carril = finesCarril.length;
      finesCarril.push(fin);
    } else {
      finesCarril[carril] = fin;
    }
    out[c.id] = { carril, carriles: 1 };
    grupo.push(c.id);
    finGrupo = Math.max(finGrupo, fin);
  }
  cerrarGrupo();
  return out;
}

/** Citas que se enciman con otra del mismo dentista (se pintan en rojo). */
export function idsEncimados(citas) {
  const out = new Set();
  const activas = citas.filter((c) => c.estado !== "cancelada");
  for (let i = 0; i < activas.length; i++) {
    for (let j = i + 1; j < activas.length; j++) {
      const a = activas[i];
      const b = activas[j];
      if (a.dentista !== b.dentista) continue;
      if (new Date(a.inicio) < new Date(b.fin) && new Date(b.inicio) < new Date(a.fin)) {
        out.add(a.id);
        out.add(b.id);
      }
    }
  }
  return out;
}

/**
 * Pendiente para la libreta cuando un paciente avisado por un bloqueo no respondió
 * (o no tiene WhatsApp): "Llamar a Ana Ruiz (618 123 4567): no eligió otro horario…".
 */
export function textoLlamar({ nombre, whatsapp, inicio, cancelada = false, sinWhatsapp = false, escribio = false }) {
  const tel = String(whatsapp || "").replace(/\D/g, "").slice(-10);
  const telTexto = tel.length === 10 ? ` (${tel.slice(0, 3)} ${tel.slice(3, 6)} ${tel.slice(6)})` : "";
  const cuando = `${formatFechaLarga(hoyDurango(new Date(inicio)))}, ${formatHora(minutosDelDia(inicio))}`;
  const que = sinWhatsapp
    ? cancelada
      ? `se canceló su cita del ${cuando} y no tiene WhatsApp; ofrécele otro horario`
      : `su cita del ${cuando} quedó en horario bloqueado y no tiene WhatsApp; cámbiala`
    : escribio
      ? cancelada
        ? `se le canceló su cita del ${cuando}; escribió pero no eligió otro horario, revisa su chat y confírmale`
        : `su cita del ${cuando} quedó en horario bloqueado; escribió pero no eligió otro horario, revisa su chat y confírmale`
      : cancelada
        ? `se le canceló su cita del ${cuando} y no ha respondido; ofrécele otro horario`
        : `no eligió otro horario para su cita del ${cuando}; confírmale el cambio o la cancelación`;
  return `Llamar a ${nombre || "paciente"}${telTexto}: ${que}`.slice(0, 300);
}
