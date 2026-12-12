/**
 * "Mi cita" por WhatsApp: el paciente confirma, cambia o cancela su cita
 * tocando botones y listas, sin que nadie escriba. SÓLO SERVIDOR.
 *
 * Cada botón lleva un id "cita|<acción>|<idCita>|<dato>". El id llega del
 * celular del paciente, así que TODO se vuelve a revisar aquí: que la cita
 * sea de ese teléfono, que sea futura y no cancelada, que el horario siga libre.
 *
 *   confirmar → anota que confirmó
 *   menu      → botones Cambiar / Cancelar / Hablar con la Dra. Gaby
 *   cambiar   → lista de días con lugar → dia → lista de horas → hora → cita movida
 *   proponer  → (cuando el paciente ESCRIBE día y hora) "¿La cambio al …?" con botón → hora
 *   cancelar  → "¿Seguro?" → cancelar_si → cita cancelada (se queda en la agenda
 *               marcada como cancelada para que cuente en Resultados; el horario se libera)
 *   hablar    → pasa el chat a la Dra. Gaby
 *   reagendar → (de una cita pasada/cancelada: faltó o la canceló el consultorio) rdia → rhora → cita NUEVA
 *   nueva     → "Agendar mi cita" del seguimiento después de su consulta: igual que reagendar
 *   mas / rmas→ "Ver más días" de la lista de días (dato = desde qué fecha seguir)
 *   presupuesto_si / _duda / _no → respuestas al seguimiento de un presupuesto
 *   duda      → "Tengo una duda": menú "¿Qué le gustaría saber?" (ya no pasa directo a la Dra. Gaby)
 *   no_interesa → "No me interesa" (seguimiento de anuncio): ya no se le escribe
 *
 * Duración: cada cita conserva el espacio que la Dra. Gaby le apartó en la
 * agenda (fin − inicio): una cirugía de 3 h sólo ve huecos donde caben 3 h.
 * Los tratamientos sólo se mueven a la misma fecha o después (el trabajo de
 * laboratorio puede no estar listo antes); para adelantarlos, la Dra. Gaby.
 * Cada cita se puede mover sola hasta MAX_CAMBIOS veces; después, la Dra. Gaby.
 * Lo que el paciente escribe ("¿me la pasa al lunes a las 5?") lo traduce el
 * asistente a estas mismas acciones (botonDeAccion).
 */

import { enviarBotones, enviarLista, enviarTexto } from "@/lib/whatsapp";
import { avisar } from "@/lib/mensajes-servidor";
import { diasCerrados, disponibilidad, pasarAHumano, textoAlPasar } from "@/lib/asistente";
import { textosEfectivos } from "@/lib/asistente/respuestas";
import { atenderMenu } from "@/lib/menu";
import { SLOT_MIN, abiertoAhora, esFechaValida, formatFechaLarga, formatHora, hoyDurango, isoDesde, minutosDelDia, sumarDias } from "@/app/agenda/lib";
import { primerNombre as nombreParaSaludo } from "@/lib/nombre-paciente";
import { modoDe } from "@/lib/asistente/modo";

const MAX_CAMBIOS = 2;
const PRIMEROS_DIAS = 2; // la primera lista de días es corta
const MAS_DIAS = 5; // cada "Ver más días"
const DIAS_MAX = 30; // hasta dónde se busca lugar
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Botones del recordatorio (en el mismo orden que en WhatsApp Manager). */
/** Botones de las plantillas del sistema, en el mismo orden que en WhatsApp Manager. */
export const BOTONES_PLANTILLA = {
  recordatorio_cita: ["confirmar", "cambiar", "cancelar"],
  cita_agendada: ["confirmar", "cambiar", "cancelar"],
  cita_reagendar: ["cambiar", "hablar"],
  cita_cancelada: ["reagendar", "hablar"],
  cita_falto: ["reagendar", "hablar"],
  seguimiento_presupuesto: ["presupuesto_si", "presupuesto_duda", "presupuesto_no"],
  seguimiento_presupuesto_v2: ["presupuesto_si", "presupuesto_duda", "presupuesto_no"],
  seguimiento_presupuesto_30: ["presupuesto_si", "presupuesto_duda", "presupuesto_no"],
  seguimiento_consulta_cita: ["confirmar", "cambiar", "duda"],
  // Sólo la versión nueva (PLANTILLAS_V2) tiene botones; la vieja no lleva ninguno
  seguimiento_consulta: ["nueva", "duda"],
};
const TITULOS = {
  confirmar: ["Confirmo mi cita"],
  cambiar: ["Cambiar mi cita", "Elegir otro horario"],
  cancelar: ["Cancelar mi cita"],
  // "Hablar con alguien": botones de la app (máx. 20 letras) · "…asistente (del doctor)": botones de las plantillas
  // (se aceptan los títulos viejos y los nuevos: Meta tarda en aprobar las plantillas editadas)
  hablar: ["Hablar con alguien", "Hablar con la asistente del doctor", "Hablar con la asistente", "Hablar con Dra. Gaby"],
  presupuesto_si: ["Quiero agendar", "Quiero empezar", "Quiero mi cita"],
  presupuesto_duda: ["Tengo una duda"],
  presupuesto_no: ["Ya no, gracias"],
  nueva: ["Agendar mi cita"],
  no_interesa: ["No me interesa"],
};

export const idBoton = (accion, citaId, dato = "") => `cita|${accion}|${citaId || ""}|${dato}`;

/** Lo que decidió el asistente con lo que escribió el paciente → el mismo id que un botón. */
export function botonDeAccion({ accion, fecha = "", hora = "" }, citaId) {
  const h = String(hora).replace(/^0(\d):/, "$1:");
  switch (accion) {
    case "confirmar":
    case "cambiar":
    case "cancelar":
    case "menu":
      return idBoton(accion, citaId);
    case "ver_horarios_del_dia":
      return idBoton("dia", citaId, fecha);
    case "proponer_horario":
      return fecha && h ? idBoton("proponer", citaId, `${fecha}T${h}`) : idBoton("dia", citaId, fecha);
    default:
      return idBoton("menu", citaId);
  }
}

const fechaDe = (iso) => hoyDurango(new Date(iso));
/** Minutos que la Dra. Gaby le apartó a la cita en la agenda. */
const duracionDe = (cita) => Math.max(SLOT_MIN, Math.round((new Date(cita.fin) - new Date(cita.inicio)) / 60000) || SLOT_MIN);
/** Primer día al que se puede mover: tratamientos, no antes de su fecha original. */
const desdeCuando = (cita) => (cita.tipo === "valoracion" ? hoyDurango() : [hoyDurango(), fechaDe(cita.inicio)].sort().at(-1));
const libresPara = (admin, cita, fecha) => disponibilidad(admin, fecha, { duracion: duracionDe(cita), ignorar: cita.id });
/** "10:00" o "10:00 a 13:00" si la cita es larga. */
const rango = (hora, duracion) => {
  if (duracion <= SLOT_MIN) return hora;
  const [h, m] = hora.split(":").map(Number);
  return `${hora} a ${formatHora(h * 60 + m + duracion)}`;
};
const cuando = (iso) => `${formatFechaLarga(fechaDe(iso))} a las ${formatHora(minutosDelDia(iso))}`;
/** "2026-10-28" → "Miércoles 28 oct" (cabe en una fila de lista). */
function diaCorto(fecha) {
  const d = new Date(`${fecha}T12:00:00Z`);
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
}

/** Lee "cita|accion|id|dato". Los botones de plantilla sin payload traen el título: se reconoce también. */
export function leerBoton(texto) {
  const t = String(texto || "");
  if (t.startsWith("cita|")) {
    const [, accion, citaId, dato] = t.split("|");
    return { accion, citaId: citaId || null, dato: dato || "" };
  }
  const accion = Object.keys(TITULOS).find((k) => TITULOS[k].some((x) => x.toLowerCase() === t.trim().toLowerCase()));
  return accion ? { accion, citaId: null, dato: "" } : null;
}

async function guardarSalida(admin, telefono, pacienteId, envio, texto) {
  if (envio?.error) return;
  await admin.from("whatsapp_mensajes").upsert(
    {
      wa_id: envio.wa_id || `micita-${Date.now()}`,
      telefono,
      direccion: "salida",
      via: "recordatorio", // automático (no es el robot ni ella)
      tipo: "text",
      texto,
      enviado_en: new Date().toISOString(),
      paciente_id: pacienteId,
    },
    { onConflict: "wa_id", ignoreDuplicates: true }
  );
}

async function decir(admin, telefono, pacienteId, texto) {
  await guardarSalida(admin, telefono, pacienteId, await enviarTexto(telefono, texto), texto);
}

/** Todos los registros del paciente con ese teléfono (puede estar dos veces: por el chat y por la agenda). */
const idsDe = (paciente) => paciente.ids?.length ? paciente.ids : [paciente.id];

/** La cita a la que se refiere el botón, si es de este paciente (cualquiera de sus registros), futura y no cancelada. Sin id: su próxima cita. */
async function citaDel(admin, paciente, citaId) {
  let q = admin
    .from("citas")
    .select("id, paciente_id, inicio, fin, tipo, estado, notas, cambios_paciente")
    .in("paciente_id", idsDe(paciente))
    .gte("inicio", new Date().toISOString())
    .neq("estado", "cancelada")
    .order("inicio")
    .limit(1);
  if (citaId) q = q.eq("id", citaId);
  const { data } = await q.maybeSingle();
  return data || null;
}

const anotar = (notas, texto) => [notas, texto].filter(Boolean).join(" · ").slice(0, 1000);

/**
 * El aviso por bloqueo quedó resuelto (tocó un botón, se movió/canceló la cita, el chat
 * pasó a la Dra. Gaby o ella ya le escribió): ya no hay que llamarle. Un mensaje
 * cualquiera ("ok", un sticker) NO lo resuelve.
 */
export const yaRespondio = (admin, pacienteId) =>
  admin.from("citas").update({ aviso_bloqueo_en: null }).in("paciente_id", [].concat(pacienteId)).not("aviso_bloqueo_en", "is", null);

/** Primer nombre del paciente para saludar ("" si sólo tenemos el nombre automático "WhatsApp …"). */
const primerNombre = (p) => nombreParaSaludo(p?.nombre);

/**
 * Botones para una cita (los manda también el asistente cuando el paciente pregunta por su cita
 * o escribe "Hola" teniendo cita próxima). Confirmo · Cambiar · Cancelar; "Hablar con alguien"
 * va en los menús siguientes y el paciente siempre puede escribir.
 */
export async function enviarMenuCita(admin, telefono, paciente, cita, { saludar = true } = {}) {
  const nombre = primerNombre(paciente);
  const saludo = saludar ? `Hola${nombre ? ` ${nombre}` : ""}, s` : "S";
  const texto = `${saludo}u cita es el ${cuando(cita.inicio)}. ¿Qué desea hacer?`;
  const envio = await enviarBotones(telefono, texto, [
    { id: idBoton("confirmar", cita.id), titulo: "Confirmo mi cita" },
    { id: idBoton("cambiar", cita.id), titulo: "Cambiar mi cita" },
    { id: idBoton("cancelar", cita.id), titulo: "Cancelar mi cita" },
  ]);
  await guardarSalida(admin, telefono, paciente.id, envio, `${texto}\n[Botones: Confirmo mi cita · Cambiar mi cita · Cancelar mi cita]`);
  return envio;
}

const libresDe = (r) => (Array.isArray(r.horarios_libres) ? r.horarios_libres : []);
const nLibres = (n) => `${n} horario${n === 1 ? "" : "s"} libre${n === 1 ? "" : "s"}`;

/**
 * Lista de días con lugar para la duración de `cita`. `accionDia`: "dia" (mover) o "rdia" (cita nueva).
 * `base`: primer día que se puede ofrecer. Se busca hasta DIAS_MAX días después de `base`.
 *   Primera lista: "Otra hora el mismo día" (sólo al MOVER y si ese día queda otro horario
 *   libre) + los 2 días siguientes con lugar + "Ver más días" + "Hablar con alguien".
 *   "Ver más días" (`desdeFecha`): los 5 días siguientes con lugar + "Ver más días" (si hay más).
 * Devuelve false si no hay ningún lugar.
 */
async function enviarDias(admin, telefono, paciente, cita, accionDia, texto, base, { desdeFecha = null } = {}) {
  const moviendo = accionDia === "dia";
  const mismoDia = moviendo ? fechaDe(cita.inicio) : null;
  const limite = sumarDias(base, DIAS_MAX);
  const cuantos = desdeFecha ? MAS_DIAS : PRIMEROS_DIAS;
  const filas = [];
  if (moviendo && !desdeFecha && mismoDia >= base) {
    const actual = formatHora(minutosDelDia(cita.inicio));
    const n = libresDe(await libresPara(admin, cita, mismoDia)).filter((h) => h !== actual).length;
    if (n) filas.push({ id: idBoton("dia", cita.id, mismoDia), titulo: "Otra hora el mismo día", descripcion: nLibres(n) });
  }
  const dias = [];
  let siguiente = null;
  for (let f = desdeFecha && desdeFecha > base ? desdeFecha : base; f <= limite; f = sumarDias(f, 1)) {
    if (f === mismoDia) continue; // ese día va en "Otra hora el mismo día"
    const n = libresDe(await libresPara(admin, cita, f)).length;
    if (!n) continue;
    if (dias.length === cuantos) {
      siguiente = f; // hay más: "Ver más días" sigue desde aquí
      break;
    }
    dias.push({ id: idBoton(accionDia, cita.id, f), titulo: diaCorto(f), descripcion: nLibres(n) });
  }
  if (!filas.length && !dias.length) return false;
  filas.push(...dias);
  if (siguiente) filas.push({ id: idBoton(moviendo ? "mas" : "rmas", cita.id, siguiente), titulo: "Ver más días", descripcion: "Otros días con lugar" });
  filas.push({ id: idBoton("hablar", cita.id), titulo: "Hablar con alguien", descripcion: "Si ningún día le acomoda" });
  const envio = await enviarLista(telefono, texto, "Ver días", filas, "Días con lugar");
  await guardarSalida(admin, telefono, paciente.id, envio, `${texto}\n[Lista de días]`);
  return true;
}

/** Lista de horas libres de un día (máx. 10, repartidas). `accionHora`: "hora" (mover) o "rhora" (cita nueva). */
async function enviarHoras(admin, telefono, paciente, cita, fecha, accionHora) {
  const r = await libresPara(admin, cita, fecha);
  const libres = Array.isArray(r.horarios_libres) ? r.horarios_libres : [];
  if (!libres.length) return false;
  const horas = libres.length <= 10 ? libres : Array.from({ length: 10 }, (_, i) => libres[Math.round((i * (libres.length - 1)) / 9)]);
  const texto = `Horarios libres el ${formatFechaLarga(fecha)}. Toque el que le acomode:`;
  const envio = await enviarLista(
    telefono,
    texto,
    "Ver horarios",
    horas.map((h) => ({ id: idBoton(accionHora, cita.id, `${fecha}T${h}`), titulo: rango(h, duracionDe(cita)), descripcion: diaCorto(fecha) })),
    "Horarios"
  );
  await guardarSalida(admin, telefono, paciente.id, envio, `${texto}\n[Lista de horarios]`);
  return true;
}

/**
 * Botones que salen de una cita PASADA o CANCELADA: faltó ("No vino"), el
 * consultorio la canceló por un bloqueo, o el seguimiento de un presupuesto.
 *   reagendar → rdia → rhora: se crea una cita NUEVA (mismo tipo y duración)
 *   presupuesto_si / presupuesto_duda → a la Dra. Gaby · presupuesto_no → ya no se le escribe de eso
 */
async function atenderCitaAnterior(admin, telefono, paciente, nombre, b) {
  const { data: previa } = await admin
    .from("citas")
    .select("id, inicio, fin, tipo, dentista, estado, notas")
    .eq("id", b.citaId || "")
    .in("paciente_id", idsDe(paciente))
    .maybeSingle();
  if (!previa) {
    // Botones de una plantilla sin cita (p. ej. "Ya no, gracias" de la invitación a agendar)
    if (b.accion === "presupuesto_no") await decir(admin, telefono, paciente.id, "Entendido, gracias por avisarnos. Aquí estamos cuando guste 😊");
    else if (b.accion === "presupuesto_si") await pasar(admin, telefono, paciente, "Quiere agendar", "¡Con gusto! La asistente del Dr. Felipe le escribe en un momento para agendar 😊");
    else if (b.accion === "nueva") await pasar(admin, telefono, paciente, "Quiere agendar su siguiente cita");
    else await decir(admin, telefono, paciente.id, "No encontré esa cita. Si quiere agendar, con gusto le ayudo por aquí 😊");
    return true;
  }

  if (b.accion.startsWith("presupuesto_")) {
    await admin.from("citas").update({ seguimiento_cerrado: true }).eq("id", previa.id);
    if (b.accion === "presupuesto_si") {
      await pasar(admin, telefono, paciente, "Quiere agendar su tratamiento (seguimiento de presupuesto)", "¡Con gusto! La asistente del Dr. Felipe le escribe en un momento para agendar su tratamiento 😊");
    } else if (b.accion === "presupuesto_duda") {
      await pasar(admin, telefono, paciente, "Tiene una duda sobre su plan de tratamiento (seguimiento de presupuesto)");
    } else {
      await decir(admin, telefono, paciente.id, "Entendido, gracias por avisarnos. Aquí estamos cuando guste 😊");
    }
    return true;
  }

  // Reagendar: sólo si ya no tiene otra cita próxima
  const proxima = await citaDel(admin, paciente, null);
  if (proxima) {
    await enviarMenuCita(admin, telefono, paciente, proxima, { saludar: false });
    return true;
  }
  // Faltó, se canceló, o ya vino (seguimiento después de su consulta: "Agendar mi cita")
  if (!["no_asistio", "cancelada", "asistio"].includes(previa.estado)) {
    await pasar(admin, telefono, paciente, "Quiere reagendar su cita");
    return true;
  }
  const desde = hoyDurango();

  if (b.accion === "reagendar" || b.accion === "nueva") {
    const pregunta = b.accion === "nueva" ? "¿Para qué día le agendamos su siguiente cita?" : "¿Para qué día le agendamos su nueva cita?";
    const ok = await enviarDias(admin, telefono, paciente, previa, "rdia", pregunta, desde);
    if (!ok) await pasar(admin, telefono, paciente, "Quiere agendar y no hay lugar en el próximo mes");
    return true;
  }
  if (b.accion === "rmas") {
    if (!esFechaValida(b.dato)) return atenderBotonCita(admin, telefono, idBoton("reagendar", previa.id));
    const ok = await enviarDias(admin, telefono, paciente, previa, "rdia", "Más días con lugar. ¿Cuál le acomoda?", desde, { desdeFecha: b.dato });
    if (!ok) await pasar(admin, telefono, paciente, "Quiere agendar y ya no hay más días con lugar en el próximo mes");
    return true;
  }
  if (b.accion === "rdia") {
    if (!esFechaValida(b.dato) || b.dato < desde) return atenderBotonCita(admin, telefono, idBoton("reagendar", previa.id));
    if (!(await enviarHoras(admin, telefono, paciente, previa, b.dato, "rhora"))) {
      await decir(admin, telefono, paciente.id, "Ese día ya se llenó 🙏");
      return atenderBotonCita(admin, telefono, idBoton("reagendar", previa.id));
    }
    return true;
  }
  // rhora: crear la cita nueva
  const [fecha, hora] = b.dato.split("T");
  const [h, m] = String(hora || "").split(":").map(Number);
  if (!esFechaValida(fecha) || !Number.isFinite(h) || fecha < desde) return atenderBotonCita(admin, telefono, idBoton("reagendar", previa.id));
  const inicioMin = h * 60 + (m || 0);
  const r = await libresPara(admin, previa, fecha);
  if (!Array.isArray(r.horarios_libres) || !r.horarios_libres.includes(formatHora(inicioMin))) {
    await decir(admin, telefono, paciente.id, "Ese horario se acaba de ocupar 🙏 Le muestro los que siguen libres:");
    return atenderBotonCita(admin, telefono, idBoton("rdia", previa.id, fecha));
  }
  const nuevoInicio = isoDesde(fecha, inicioMin);
  const { error } = await admin.from("citas").insert({
    paciente_id: paciente.id,
    dentista: previa.dentista,
    tipo: previa.tipo,
    inicio: nuevoInicio,
    fin: isoDesde(fecha, inicioMin + duracionDe(previa)),
    estado: "agendada",
    notas: `Reagendada por el paciente por WhatsApp (la anterior era el ${cuando(previa.inicio)})`,
    // Si es para mañana, esta confirmación ya hace de recordatorio
    recordatorio_enviado_en: fecha <= sumarDias(hoyDurango(), 1) ? new Date().toISOString() : null,
  });
  if (error) {
    await pasar(admin, telefono, paciente, "Quiso reagendar su cita y no se pudo guardar");
    return true;
  }
  await yaRespondio(admin, idsDe(paciente));
  await decir(admin, telefono, paciente.id, `¡Listo! ✅ Su nueva cita quedó el ${cuando(nuevoInicio)}. Le esperamos en Prol. Gómez Palacio 501 Pte., Zona Centro.`);
  await avisar(admin, { titulo: `📅 ${nombre} reagendó su cita`, cuerpo: `${diaCorto(fecha)}, ${formatHora(inicioMin)}`, url: `/agenda?fecha=${fecha}` });
  return true;
}

async function pasar(admin, telefono, paciente, motivo, texto) {
  await yaRespondio(admin, idsDe(paciente));
  await pasarAHumano(admin, paciente, telefono, { motivo, urgente: false });
  const { data: editadas } = await admin.from("asistente_respuestas").select("*");
  await decir(admin, telefono, paciente.id, texto || textoAlPasar(textosEfectivos(editadas || []), {}, new Date(), await diasCerrados(admin)));
}

const HUMANO_HORAS = 8; // igual que en el asistente: si ella escribió/tomó el chat, es suyo 8 h

/**
 * ¿Los botones hacen el flujo completo (días, horas, cancelar)? Con el asistente en "Contesta solo".
 * Regla de Jesús (2026-11-21): "tomar el chat" sólo decide quién CONVERSA (robot o ella); los botones
 * de cita funcionan igual aunque ella lo haya tomado, por si olvida devolverlo.
 */
async function contestaSolo(admin, telefono) {
  const { data: config } = await admin.from("asistente_config").select("modo").eq("id", 1).maybeSingle();
  return (await modoDe(admin, config?.modo, telefono)) === "automatico";
}

/** Sin contestar: deja anotado lo que el paciente eligió (ella decide qué hacer). */
async function anotarSinContestar(admin, paciente, b) {
  if (b.accion.startsWith("presupuesto_") && b.citaId) {
    await admin.from("citas").update({ seguimiento_cerrado: true }).eq("id", b.citaId).in("paciente_id", idsDe(paciente));
    return;
  }
  const textos = { confirmar: "Confirmó por WhatsApp", cambiar: "Pidió cambiar su cita por WhatsApp", cancelar: "Pidió cancelar su cita por WhatsApp" };
  if (!textos[b.accion]) return;
  const cita = await citaDel(admin, paciente, b.citaId);
  if (cita) await admin.from("citas").update({ notas: anotar(cita.notas, textos[b.accion]) }).eq("id", cita.id);
}

/**
 * Con el asistente sin "Contesta solo" (o si ella lleva el chat): el paciente SIEMPRE recibe
 * una respuesta corta y amable, pero los cambios los hace ella. Confirmar → "¡Gracias, le
 * esperamos…!"; "Ya no, gracias" → se agradece; lo demás (cambiar, cancelar, dudas) → "la
 * asistente le escribe en un momento" (o "mañana a partir de las 10:00" si está cerrado) y a
 * ella le llega el chat como "Para ti".
 */
async function contestarLoBasico(admin, telefono, paciente, nombre, b) {
  await anotarSinContestar(admin, paciente, b);

  if (b.accion === "confirmar") {
    const cita = await citaDel(admin, paciente, b.citaId);
    if (cita) {
      await yaRespondio(admin, idsDe(paciente));
      await decir(admin, telefono, paciente.id, `¡Gracias por confirmar! Le esperamos el ${cuando(cita.inicio)} 😊`);
      return true;
    }
  }
  if (b.accion === "presupuesto_no") {
    await decir(admin, telefono, paciente.id, "Entendido, gracias por avisarnos. Aquí estamos cuando guste 😊");
    return true;
  }

  const abierto = abiertoAhora(new Date(), await diasCerrados(admin));
  const frases = {
    cambiar: ["Quiere cambiar su cita", "Con gusto le ayudamos a cambiar su cita. La asistente del Dr. Felipe le escribe en un momento para buscarle otro horario 😊"],
    reagendar: ["Quiere otro horario", "Con gusto le buscamos otro horario. La asistente del Dr. Felipe le escribe en un momento 😊"],
    cancelar: ["Quiere cancelar su cita", "Entendido. La asistente del Dr. Felipe le escribe en un momento para confirmar la cancelación."],
    presupuesto_si: ["Quiere agendar su tratamiento (seguimiento de presupuesto)", "¡Con gusto! La asistente del Dr. Felipe le escribe en un momento para agendar su tratamiento 😊"],
    presupuesto_duda: ["Tiene una duda sobre su plan de tratamiento", null],
    duda: ["Tiene una duda", null],
    nueva: ["Quiere agendar su siguiente cita", "Con gusto le buscamos un horario. La asistente del Dr. Felipe le escribe en un momento 😊"],
    confirmar: ["Quiso confirmar, pero no encontré su cita", "¡Gracias! La asistente del Dr. Felipe revisa su cita y le escribe en un momento 😊"],
  };
  const [motivo, texto] = frases[b.accion] || [`Tocó "${TITULOS[b.accion]?.[0] || "una opción de su cita"}"`, null];
  // pasar(): el chat queda con ella ("Para ti"), le suena el aviso y el paciente recibe la frase
  // (con el consultorio cerrado, la aprobada "le escribe mañana a partir de las 10:00")
  await pasar(admin, telefono, paciente, `${motivo} (${nombre})`, abierto ? texto : null);
  return true;
}

/**
 * Atiende el toque de un botón/opción de "Mi cita". Devuelve true si era
 * de "Mi cita" (y ya se contestó); false si no, para que siga el flujo normal.
 */
export async function atenderBotonCita(admin, telefono, respuesta) {
  const b = leerBoton(respuesta);
  if (!b) return false;
  // El mismo teléfono puede estar en dos registros (el que creó el chat y el de la agenda):
  // se buscan las citas en todos y se usa el registro dueño de la cita del botón.
  const { data: registros } = await admin
    .from("pacientes")
    .select("id, nombre, etiquetas, atiende, atiende_desde")
    .eq("whatsapp", telefono)
    .order("created_at");
  if (!registros?.length) return false;
  const ids = registros.map((r) => r.id);
  let dueno = null;
  if (b.citaId) {
    const { data: c } = await admin.from("citas").select("paciente_id").eq("id", b.citaId).in("paciente_id", ids).maybeSingle();
    dueno = c && registros.find((r) => r.id === c.paciente_id);
  }
  const base = dueno || registros.find((r) => r.nombre && !/^WhatsApp /.test(r.nombre)) || registros[0];
  const paciente = { ...base, ids, etiquetas: [...new Set(registros.flatMap((r) => r.etiquetas || []))] };
  const nombre = paciente.nombre && !/^WhatsApp /.test(paciente.nombre) ? paciente.nombre : "Paciente";

  // "No me interesa" (seguimiento de un anuncio): ya no le llega nada automático. Igual en cualquier modo.
  if (b.accion === "no_interesa") {
    for (const r of registros) {
      await admin.from("pacientes").update({ etiquetas: [...new Set([...(r.etiquetas || []), "no_contactar"])] }).eq("id", r.id);
    }
    await decir(admin, telefono, paciente.id, "Entendido, gracias por avisarnos. Aquí estamos cuando guste 😊");
    return true;
  }

  // Si ella lleva el chat o el asistente no está en "Contesta solo", el sistema NO le contesta
  // al paciente: sólo anota lo que tocó y le avisa a ella para que conteste con sus palabras.
  if (!(await contestaSolo(admin, telefono))) {
    return contestarLoBasico(admin, telefono, paciente, nombre, b);
  }

  if (b.accion === "hablar") {
    await yaRespondio(admin, idsDe(paciente));
    await pasar(admin, telefono, paciente, "Pidió hablar con usted (desde los botones de su cita)");
    return true;
  }

  // "Tengo una duda": se le muestra el menú "¿Qué le gustaría saber?" (Ubicación y horario ·
  // Tratamientos · Hablar con alguien) en vez de pasarlo directo a la Dra. Gaby
  if (b.accion === "duda" || b.accion === "presupuesto_duda") {
    if (b.accion === "presupuesto_duda" && b.citaId) {
      await admin.from("citas").update({ seguimiento_cerrado: true }).eq("id", b.citaId).in("paciente_id", idsDe(paciente));
    }
    await yaRespondio(admin, idsDe(paciente));
    if (!(await atenderMenu(admin, telefono, paciente.id, "opciones"))) await pasar(admin, telefono, paciente, "Tiene una duda");
    return true;
  }

  if (["reagendar", "nueva", "rdia", "rmas", "rhora", "presupuesto_si", "presupuesto_no"].includes(b.accion)) {
    return atenderCitaAnterior(admin, telefono, paciente, nombre, b);
  }

  const cita = await citaDel(admin, paciente, b.citaId);
  if (!cita) {
    await decir(admin, telefono, paciente.id, "No encontré una cita próxima a su nombre. Si quiere agendar una valoración, con gusto le ayudo por aquí 😊");
    return true;
  }

  switch (b.accion) {
    case "confirmar": {
      await admin.from("citas").update({ notas: anotar(cita.notas, "Confirmó por WhatsApp") }).eq("id", cita.id);
      await decir(admin, telefono, paciente.id, `¡Gracias por confirmar! Le esperamos el ${cuando(cita.inicio)} 😊`);
      return true;
    }

    case "menu":
      await enviarMenuCita(admin, telefono, paciente, cita);
      return true;

    case "cambiar": {
      if ((cita.cambios_paciente || 0) >= MAX_CAMBIOS) {
        await pasar(admin, telefono, paciente, `Quiere mover otra vez su cita (ya la movió ${MAX_CAMBIOS} veces)`);
        return true;
      }
      const dur = duracionDe(cita);
      const texto = `Su cita es el ${cuando(cita.inicio)}${dur > SLOT_MIN ? ` (dura ${dur >= 60 ? `${dur / 60} h` : `${dur} min`})` : ""}. ¿Para qué día la cambiamos?`;
      if (!(await enviarDias(admin, telefono, paciente, cita, "dia", texto, desdeCuando(cita)))) {
        await pasar(admin, telefono, paciente, "Quiere cambiar su cita y no hay lugar en el próximo mes");
      }
      return true;
    }

    case "mas": {
      if ((cita.cambios_paciente || 0) >= MAX_CAMBIOS) {
        await pasar(admin, telefono, paciente, `Quiere mover otra vez su cita (ya la movió ${MAX_CAMBIOS} veces)`);
        return true;
      }
      if (!esFechaValida(b.dato)) return atenderBotonCita(admin, telefono, idBoton("cambiar", cita.id));
      if (!(await enviarDias(admin, telefono, paciente, cita, "dia", "Más días con lugar. ¿Cuál le acomoda?", desdeCuando(cita), { desdeFecha: b.dato }))) {
        await pasar(admin, telefono, paciente, "Quiere cambiar su cita y ya no hay más días con lugar en el próximo mes");
      }
      return true;
    }

    case "dia": {
      if (!esFechaValida(b.dato)) return atenderBotonCita(admin, telefono, idBoton("cambiar", cita.id));
      if (b.dato < desdeCuando(cita)) {
        await pasar(admin, telefono, paciente, `Quiere adelantar su cita de tratamiento al ${formatFechaLarga(b.dato)}`, "Para adelantar una cita de tratamiento, la asistente del Dr. Felipe revisa que su trabajo esté listo y le escribe en un momento 🙏");
        return true;
      }
      if (!(await enviarHoras(admin, telefono, paciente, cita, b.dato, "hora"))) {
        await decir(admin, telefono, paciente.id, "Ese día ya se llenó 🙏");
        return atenderBotonCita(admin, telefono, idBoton("cambiar", cita.id));
      }
      return true;
    }

    case "proponer": {
      const [fecha, hora] = b.dato.split("T");
      if (!esFechaValida(fecha) || !/^\d{1,2}:\d{2}$/.test(hora || "")) return atenderBotonCita(admin, telefono, idBoton("cambiar", cita.id));
      if (fecha < desdeCuando(cita)) return atenderBotonCita(admin, telefono, idBoton("dia", cita.id, fecha));
      const r = await libresPara(admin, cita, fecha);
      if (!Array.isArray(r.horarios_libres) || !r.horarios_libres.includes(hora)) {
        await decir(admin, telefono, paciente.id, `El ${formatFechaLarga(fecha)} a las ${hora} no tengo lugar${duracionDe(cita) > SLOT_MIN ? " para todo el tiempo de su cita" : ""} 🙏`);
        return atenderBotonCita(admin, telefono, Array.isArray(r.horarios_libres) ? idBoton("dia", cita.id, fecha) : idBoton("cambiar", cita.id));
      }
      const texto = `¿Le cambio su cita al ${formatFechaLarga(fecha)}, ${rango(hora, duracionDe(cita))}?`;
      const envio = await enviarBotones(telefono, texto, [
        { id: idBoton("hora", cita.id, b.dato), titulo: "Sí, cambiarla" },
        { id: idBoton("dia", cita.id, fecha), titulo: "Otra hora ese día" },
        { id: idBoton("cambiar", cita.id), titulo: "Otro día" },
      ]);
      await guardarSalida(admin, telefono, paciente.id, envio, `${texto}\n[Botones: Sí, cambiarla · Otra hora ese día · Otro día]`);
      return true;
    }

    case "hora": {
      const [fecha, hora] = b.dato.split("T");
      const [h, m] = String(hora || "").split(":").map(Number);
      if (!esFechaValida(fecha) || !Number.isFinite(h)) return true;
      if (fecha < desdeCuando(cita)) return atenderBotonCita(admin, telefono, idBoton("dia", cita.id, fecha));
      const inicioMin = h * 60 + (m || 0);
      const nuevoInicio = isoDesde(fecha, inicioMin);
      if (new Date(nuevoInicio).getTime() === new Date(cita.inicio).getTime()) {
        await decir(admin, telefono, paciente.id, `Su cita ya está el ${cuando(cita.inicio)} ✅`);
        return true;
      }
      if ((cita.cambios_paciente || 0) >= MAX_CAMBIOS) {
        await pasar(admin, telefono, paciente, `Quiere mover otra vez su cita (ya la movió ${MAX_CAMBIOS} veces)`);
        return true;
      }
      const r = await libresPara(admin, cita, fecha);
      if (!Array.isArray(r.horarios_libres) || !r.horarios_libres.includes(formatHora(inicioMin))) {
        await decir(admin, telefono, paciente.id, "Ese horario se acaba de ocupar 🙏 Le muestro los que siguen libres:");
        return atenderBotonCita(admin, telefono, idBoton("dia", cita.id, fecha));
      }
      const antes = cuando(cita.inicio);
      const { error } = await admin
        .from("citas")
        .update({
          inicio: nuevoInicio,
          fin: isoDesde(fecha, inicioMin + duracionDe(cita)),
          cambios_paciente: (cita.cambios_paciente || 0) + 1,
          recordatorio_enviado_en: null,
          aviso_bloqueo_en: null,
          notas: anotar(cita.notas, `El paciente la cambió por WhatsApp (antes: ${antes})`),
        })
        .eq("id", cita.id);
      if (error) {
        await pasar(admin, telefono, paciente, "Quiso cambiar su cita y no se pudo guardar");
        return true;
      }
      await decir(admin, telefono, paciente.id, `¡Listo! ✅ Su cita quedó el ${cuando(nuevoInicio)}. Le esperamos en Prol. Gómez Palacio 501 Pte., Zona Centro.`);
      await avisar(admin, { titulo: `📅 ${nombre} cambió su cita`, cuerpo: `Ahora: ${diaCorto(fecha)}, ${formatHora(inicioMin)}`, url: `/agenda?fecha=${fecha}` });
      return true;
    }

    case "cancelar": {
      const texto = `¿Seguro que quiere cancelar su cita del ${cuando(cita.inicio)}?`;
      const envio = await enviarBotones(telefono, texto, [
        { id: idBoton("cancelar_si", cita.id), titulo: "Sí, cancelar" },
        { id: idBoton("cambiar", cita.id), titulo: "Mejor cambiarla" },
        { id: idBoton("conservar", cita.id), titulo: "No, la conservo" },
      ]);
      await guardarSalida(admin, telefono, paciente.id, envio, `${texto}\n[Botones: Sí, cancelar · No, la conservo]`);
      return true;
    }

    case "cancelar_si": {
      await admin.from("citas").update({ estado: "cancelada", aviso_bloqueo_en: null, notas: anotar(cita.notas, "El paciente la canceló por WhatsApp") }).eq("id", cita.id);
      await decir(admin, telefono, paciente.id, "Su cita quedó cancelada. Cuando guste agendar de nuevo, aquí estamos 😊");
      await avisar(admin, { titulo: `❌ ${nombre} canceló su cita`, cuerpo: `Era el ${diaCorto(fechaDe(cita.inicio))}, ${formatHora(minutosDelDia(cita.inicio))}`, url: `/agenda?fecha=${fechaDe(cita.inicio)}` });
      return true;
    }

    case "conservar":
      await decir(admin, telefono, paciente.id, `Perfecto, su cita sigue el ${cuando(cita.inicio)} 😊`);
      return true;

    default:
      return false;
  }
}
