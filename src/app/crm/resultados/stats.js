/**
 * Cálculos de /crm/resultados a partir de las citas de la agenda.
 * Funciones puras (sin Supabase) para poder probarlas con datos falsos.
 *
 * Reglas de suma (acordadas con el dueño):
 *  - Dinero que entró = SÓLO `pagado_monto`. Nunca cotizado + pagado.
 *  - "Pagaron" = pagó un tratamiento o anticipo; sólo los $500 de la valoración no cuenta.
 *  - "Iniciaron tratamiento" = se le hizo algún trabajo (o pagó tratamiento). No necesita montos:
 *    la Dra. Gaby prefiere no anotar cuánto se cobra, así que ésta es la medida principal.
 *  - Presupuesto = la cotización MÁS RECIENTE por paciente y
 *    tratamiento, no la suma de todas las citas: en tratamientos de
 *    varias citas la cotización se puede repetir.
 */

import { pagoTratamiento } from "../../../lib/pago";

const DIA = 24 * 60 * 60 * 1000;

export const PERIODOS = [
  { value: "mes", label: "Este mes" },
  { value: "mes_pasado", label: "Mes pasado" },
  { value: "90d", label: "Últimos 90 días" },
  { value: "todo", label: "Todo" },
];

/** Rango [desde, hasta) del periodo en hora de Durango (UTC-6). */
export function rangoPeriodo(periodo, now = new Date()) {
  const local = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const iso = (yy, mm) => new Date(Date.UTC(yy, mm, 1, 6)).toISOString();
  if (periodo === "mes_pasado") return { desde: iso(y, m - 1), hasta: iso(y, m) };
  if (periodo === "90d") return { desde: new Date(now.getTime() - 90 * DIA).toISOString(), hasta: null };
  if (periodo === "todo") return { desde: null, hasta: null };
  return { desde: iso(y, m), hasta: null };
}

function enRango(iso, { desde, hasta }) {
  if (desde && iso < desde) return false;
  if (hasta && iso >= hasta) return false;
  return true;
}

const num = (x) => Number(x) || 0;

/** ¿En esta cita se le hizo algún trabajo o pagó un tratamiento? (sin importar montos) */
export function inicioTratamiento(c) {
  return c.estado === "asistio" && (Boolean(c.realizado?.length) || pagoTratamiento(c));
}

/**
 * Presupuesto vigente: por cada paciente y tratamiento, el monto de su
 * cotización más reciente. Un presupuesto de varios trabajos ("coronas+implantes")
 * se cuenta una sola vez y reemplaza a los anteriores de esos mismos trabajos.
 * Devuelve [{paciente, tratamiento, tratamientos, monto, fecha}].
 */
export function cotizacionesVigentes(citas) {
  const porPaciente = new Map();
  for (const c of [...citas].sort((a, b) => (a.inicio < b.inicio ? -1 : 1))) {
    if (c.estado !== "asistio" || !(num(c.cotizado_monto) > 0)) continue;
    const trats = c.cotizado?.length ? [...new Set(c.cotizado)].sort() : ["otro"];
    const pid = c.paciente?.id;
    const previas = porPaciente.get(pid) || [];
    // Repitió parte de un presupuesto más grande (ya está contado ahí)
    if (previas.some((p) => trats.length < p.tratamientos.length && trats.every((t) => p.tratamientos.includes(t)))) continue;
    porPaciente.set(pid, [
      ...previas.filter((p) => !p.tratamientos.some((t) => trats.includes(t))),
      { paciente: c.paciente, tratamiento: trats.join("+"), tratamientos: trats, monto: num(c.cotizado_monto), fecha: c.inicio },
    ]);
  }
  return [...porPaciente.values()].flat();
}

/**
 * @param citas  todas las citas (con `paciente` embebido)
 * @param rango  { desde, hasta } del periodo
 * @param ahora  ISO de "ahora" para detectar citas sin cerrar
 */
export function calcularResultados(citas, rango, ahora = new Date().toISOString()) {
  const delPeriodo = citas.filter((c) => enRango(c.inicio, rango));

  // ── Embudo por paciente ──────────────────────────────────────
  const agendaron = new Set();
  const vinieron = new Set();
  const conPresupuesto = new Set();
  const pagaron = new Set();
  const iniciaron = new Set();
  // Última decisión de cada paciente en el periodo ("Lo va a pensar", etc.)
  const ultimaDecision = new Map();
  let citasTotal = 0;
  let noVino = 0;
  let cancelo = 0;
  let cobrado = 0;
  let cobradoTratamiento = 0;

  for (const c of delPeriodo) {
    const pid = c.paciente?.id;
    citasTotal++;
    agendaron.add(pid);
    if (c.estado === "no_asistio") noVino++;
    if (c.estado === "cancelada") cancelo++;
    if (c.estado !== "asistio") continue;
    vinieron.add(pid);
    if (num(c.cotizado_monto) > 0 || c.decision) conPresupuesto.add(pid);
    if (inicioTratamiento(c)) iniciaron.add(pid);
    if (c.decision) {
      const previa = ultimaDecision.get(pid);
      if (!previa || previa.inicio < c.inicio) ultimaDecision.set(pid, { inicio: c.inicio, decision: c.decision });
    }
    if (num(c.pagado_monto) > 0) {
      cobrado += num(c.pagado_monto);
      if (pagoTratamiento(c)) {
        pagaron.add(pid);
        cobradoTratamiento += num(c.pagado_monto);
      }
    }
  }

  const vigentesPeriodo = cotizacionesVigentes(delPeriodo);
  const presupuestado = vigentesPeriodo.reduce((s, v) => s + v.monto, 0);

  // ── Por origen (pacientes del periodo) ───────────────────────
  const porOrigen = {};
  const fila = (o) => (porOrigen[o] ??= { pacientes: new Set(), vinieron: new Set(), iniciaron: new Set(), pagaron: new Set(), cobrado: 0, presupuestado: 0 });
  for (const c of delPeriodo) {
    const f = fila(c.paciente?.origen || "sin_dato");
    f.pacientes.add(c.paciente?.id);
    if (c.estado === "asistio") f.vinieron.add(c.paciente?.id);
    if (inicioTratamiento(c)) f.iniciaron.add(c.paciente?.id);
    if (num(c.pagado_monto) > 0 && c.estado === "asistio") {
      if (pagoTratamiento(c)) f.pagaron.add(c.paciente?.id);
      f.cobrado += num(c.pagado_monto);
    }
  }
  for (const v of vigentesPeriodo) fila(v.paciente?.origen || "sin_dato").presupuestado += v.monto;

  // ── Por tratamiento ──────────────────────────────────────────
  const porTratamiento = {};
  const ft = (t) => (porTratamiento[t] ??= { valorados: new Set(), cotizados: 0, presupuestado: 0, realizados: 0 });
  for (const v of vigentesPeriodo) {
    ft(v.tratamiento).cotizados++;
    ft(v.tratamiento).presupuestado += v.monto;
  }
  for (const c of delPeriodo) {
    if (c.estado !== "asistio") continue;
    for (const t of c.cotizado || []) ft(t).valorados.add(c.paciente?.id);
    for (const t of c.realizado || []) ft(t).realizados++;
  }

  // ── Listas de acción (sin importar el periodo) ───────────────
  // Citas que ya pasaron y nadie cerró, o que sólo tienen la palomita
  // rápida de "vino" sin cotizado/pagado: datos que faltan.
  const sinCerrar = citas
    .filter(
      (c) =>
        (c.estado === "agendada" && c.fin < ahora) ||
        (c.estado === "asistio" && c.cierre_completo === false)
    )
    .sort((a, b) => (a.inicio < b.inicio ? 1 : -1));

  // Presupuestos que nunca se pagaron: seguimiento.
  const pagoAlgunaVez = new Set(
    citas.filter((c) => c.estado === "asistio" && pagoTratamiento(c)).map((c) => c.paciente?.id)
  );
  const porPensar = cotizacionesVigentes(citas)
    .filter((v) => !pagoAlgunaVez.has(v.paciente?.id))
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

  return {
    citasTotal,
    noVino,
    cancelo,
    embudo: {
      agendaron: agendaron.size,
      vinieron: vinieron.size,
      conPresupuesto: conPresupuesto.size,
      iniciaron: iniciaron.size,
      pagaron: pagaron.size,
    },
    // Pacientes cuya última decisión fue "Lo va a pensar" y no han iniciado
    loPiensan: [...ultimaDecision.entries()].filter(([pid, d]) => d.decision === "pensara" && !iniciaron.has(pid)).length,
    cobrado,
    presupuestado,
    ticketPromedio: pagaron.size ? cobradoTratamiento / pagaron.size : 0,
    porOrigen: Object.entries(porOrigen)
      .map(([origen, f]) => ({
        origen,
        pacientes: f.pacientes.size,
        vinieron: f.vinieron.size,
        iniciaron: f.iniciaron.size,
        pagaron: f.pagaron.size,
        cobrado: f.cobrado,
        presupuestado: f.presupuestado,
      }))
      .sort((a, b) => b.iniciaron - a.iniciaron || b.cobrado - a.cobrado || b.pacientes - a.pacientes),
    porTratamiento: Object.entries(porTratamiento)
      .map(([tratamiento, f]) => ({ tratamiento, ...f, valorados: f.valorados.size }))
      .sort((a, b) => b.presupuestado - a.presupuestado || b.valorados - a.valorados),
    sinCerrar,
    porPensar,
  };
}

export function porcentaje(parte, total) {
  if (!total) return "—";
  return `${Math.round((parte / total) * 100)}%`;
}
