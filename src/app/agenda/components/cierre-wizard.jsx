"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import { cerrarCitaAction, marcarVinoAction } from "../actions";
import { TRATAMIENTOS, formatMoney, labelDe } from "../lib";
import { DECISIONES, textoDecision } from "@/lib/decision";

/**
 * Cierre de la cita, una pregunta por pantalla (mismo patrón que el
 * formulario de 3 preguntas de /diseno-sonrisa): barra de avance,
 * opciones grandes, avanza solo al tocar, "Anterior" para regresar y
 * un resumen final antes de guardar.
 */

const EASE = [0.22, 0.61, 0.36, 1];

// Lo más común primero; el resto aparece con "Otro tratamiento…"
const PRINCIPALES = ["carillas", "implantes", "coronas", "protesis", "diseno_sonrisa"];
const OTROS = TRATAMIENTOS.filter((t) => !PRINCIPALES.includes(t.value));
const opcion = (v) => ({ value: v, label: labelDe(TRATAMIENTOS, v) });
const nombres = (lista) => lista.map((v) => labelDe(TRATAMIENTOS, v)).join(" + ");
const sinEspeciales = (lista) => lista.filter((v) => v !== NADA && v !== SOLO_VALORACION);

const SOLO_VALORACION = "__solo_valoracion";
const NADA = "__nada";

// Orden de pasos según las respuestas (si no vino, va directo al resumen)
function listaPasos(r) {
  if (r.estado !== "asistio") return ["estado", "resumen"];
  // Con algo cotizado: monto (opcional) y qué decidió el paciente (sin montos)
  const conMonto = sinEspeciales(r.cotizado).length ? ["cotizadoMonto", "decision"] : [];
  return ["estado", "cotizado", ...conMonto, "realizado", "pagadoMonto", "resumen"];
}

export default function CierreWizard({ cita, onDone }) {
  const [state, formAction] = useActionState(cerrarCitaAction, null);
  const [pending, startTransition] = useTransition();

  const yaCerrada = cita.estado !== "agendada";
  // Vino con la palomita rápida pero falta contestar lo demás
  const soloPalomita = cita.estado === "asistio" && !cita.cierre_completo;
  const completa = yaCerrada && !soloPalomita;
  const esValoracion = cita.tipo === "valoracion";
  // cotizado y realizado son listas: puede haber varios trabajos en la misma cita
  const [r, setR] = useState({
    estado: yaCerrada ? cita.estado : "",
    cotizado: cita.cotizado?.length ? cita.cotizado : completa && cita.estado === "asistio" ? [NADA] : [],
    cotizadoMonto: montoInicial(cita.cotizado_monto),
    realizado: cita.realizado?.length ? cita.realizado : completa && cita.estado === "asistio" ? [SOLO_VALORACION] : [],
    pagadoMonto: montoInicial(cita.pagado_monto),
    decision: cita.decision || "",
  });
  const [paso, setPaso] = useState(soloPalomita ? "cotizado" : completa ? "resumen" : "estado");
  // Si no vino: mandarle mensaje con botones para elegir otro horario
  const [avisarFalto, setAvisarFalto] = useState(true);
  const [marcando, startMarcar] = useTransition();
  const [errorMarcar, setErrorMarcar] = useState(null);

  function soloMarcarVino() {
    setErrorMarcar(null);
    startMarcar(async () => {
      const res = await marcarVinoAction(cita.id);
      if (res?.error) setErrorMarcar(res.error);
      else onDone();
    });
  }
  const [historial, setHistorial] = useState([]);

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const nombre = (cita.paciente?.nombre || "").split(/\s+/)[0] || "el paciente";
  const vino = r.estado === "asistio";

  const pasos = listaPasos(r);
  // Antes de contestar "¿vino?" se cuenta el camino largo ("sí vino"), no "1 de 1"
  const totalPasos = listaPasos(r.estado ? r : { ...r, estado: "asistio" }).length - 1;
  const idx = Math.max(0, pasos.indexOf(paso));
  const progreso = ((idx + 1) / pasos.length) * 100;

  function ir(siguiente) {
    setHistorial((h) => [...h, paso]);
    setPaso(siguiente);
  }
  function avanzar(cambios) {
    const nuevo = { ...r, ...cambios };
    setR(nuevo);
    const lista = listaPasos(nuevo);
    const sig = lista[lista.indexOf(paso) + 1] || "resumen";
    setTimeout(() => ir(sig), 220);
  }
  function anterior() {
    setHistorial((h) => {
      const copia = [...h];
      const prev = copia.pop();
      if (prev) setPaso(prev);
      return copia;
    });
  }

  function guardar() {
    const fd = new FormData();
    fd.set("id", cita.id);
    fd.set("estado", r.estado);
    if (r.estado === "no_asistio" && avisarFalto) fd.set("avisar_falto", "1");
    if (vino) {
      const cotizado = sinEspeciales(r.cotizado);
      for (const t of cotizado) fd.append("cotizado", t);
      if (r.cotizadoMonto && cotizado.length) fd.set("cotizado_monto", r.cotizadoMonto);
      if (r.decision && cotizado.length) fd.set("decision", r.decision);
      for (const t of sinEspeciales(r.realizado)) fd.append("realizado", t);
      if (r.pagadoMonto) fd.set("pagado_monto", r.pagadoMonto);
    }
    startTransition(() => formAction(fd));
  }

  return (
    <div className="border-t border-[#1c1a17]/[0.06] pt-6">
      {/* Barra de avance */}
      <div className="h-[2px] w-full bg-[#1c1a17]/[0.08]">
        <motion.div
          animate={{ width: `${progreso}%` }}
          transition={{ duration: 0.5, ease: EASE }}
          className="h-full bg-[#b89968]"
        />
      </div>
      <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.24em] text-[#8a6d3f]">
        {paso === "resumen" ? "Revisa y guarda" : `Paso ${idx + 1} de ${totalPasos}`}
      </p>

      <AnimatePresence mode="wait">
        <motion.div
          key={paso}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="mt-4"
        >
          {paso === "estado" && (
            <Pregunta titulo={`¿Vino ${nombre} a su cita?`}>
              <Opciones
                valor={r.estado}
                opciones={[
                  { value: "asistio", label: "Sí, vino" },
                  { value: "no_asistio", label: "No vino" },
                  { value: "cancelada", label: "Canceló" },
                ]}
                onElegir={(v) => avanzar({ estado: v })}
              />
              {/* Como la palomita de la libreta: marcar y contestar lo demás después */}
              <button
                type="button"
                onClick={soloMarcarVino}
                disabled={marcando}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 border border-dashed border-[#1f8a5b]/60 px-5 text-[15px] text-[#1c1a17] transition-colors hover:bg-[#1f8a5b]/[0.08] disabled:opacity-60"
              >
                <CheckIcon size={18} weight="bold" className="text-[#1f8a5b]" />
                {marcando ? "Marcando..." : "Sólo marcar que vino (lo demás después)"}
              </button>
              {errorMarcar && <p role="alert" className="mt-2 text-[13px] text-[#c0392b]">{errorMarcar}</p>}
            </Pregunta>
          )}

          {paso === "cotizado" && (
            <Pregunta
              titulo={esValoracion ? "¿De qué fue la valoración?" : "¿Se le valoró o cotizó algo?"}
              ayuda="Puedes marcar varios."
            >
              <OpcionesTratamiento
                valores={r.cotizado}
                prefijo={esValoracion ? "Valoración de " : ""}
                especial={{ value: NADA, label: esValoracion ? "Nada en especial (revisión general)" : "Nada nuevo" }}
                onCambiar={(v) => setR({ ...r, cotizado: v })}
                onSiguiente={() => avanzar({})}
              />
            </Pregunta>
          )}

          {paso === "cotizadoMonto" && (
            <Pregunta titulo={
                r.cotizado.length > 1
                  ? `¿De cuánto fue el presupuesto en total? (${nombres(r.cotizado)})`
                  : `¿De cuánto fue el presupuesto de ${nombres(sinEspeciales(r.cotizado)).toLowerCase()}?`
              }>
              <Monto
                valor={r.cotizadoMonto}
                onCambiar={(v) => setR({ ...r, cotizadoMonto: v })}
                onSiguiente={() => avanzar({})}
                alternativa={{ label: "Prefiero no anotarlo", onClick: () => avanzar({ cotizadoMonto: "" }) }}
              />
            </Pregunta>
          )}

          {paso === "decision" && (
            <Pregunta
              titulo={`¿Qué decidió ${nombre} con su plan?`}
              ayuda={'Si "lo va a pensar", te dejo en la libreta llamarle en 2 días.'}
            >
              <Opciones valor={r.decision} opciones={DECISIONES} onElegir={(v) => avanzar({ decision: v })} />
            </Pregunta>
          )}

          {paso === "realizado" && (
            <Pregunta titulo="¿Qué se le hizo hoy?" ayuda="Puedes marcar varios trabajos.">
              <OpcionesTratamiento
                valores={r.realizado}
                especial={{ value: SOLO_VALORACION, label: textoSoloValoracion(r) }}
                // Atajo: se hizo lo mismo que se cotizó
                atajo={
                  sinEspeciales(r.cotizado).length
                    ? { label: `Lo mismo que se cotizó (${nombres(r.cotizado)})`, onClick: () => avanzar({ realizado: r.cotizado }) }
                    : null
                }
                onCambiar={(v) => setR({ ...r, realizado: v })}
                onSiguiente={() => avanzar({})}
              />
            </Pregunta>
          )}

          {paso === "pagadoMonto" && (
            <Pregunta titulo="¿Cuánto pagó hoy?">
              <Monto
                valor={r.pagadoMonto}
                onCambiar={(v) => setR({ ...r, pagadoMonto: v })}
                onSiguiente={() => avanzar({})}
                alternativa={{ label: "No pagó nada hoy", onClick: () => avanzar({ pagadoMonto: "" }) }}
              />
            </Pregunta>
          )}

          {paso === "resumen" && (
            <Resumen r={r} esValoracion={esValoracion} vino={vino} irA={ir} onGuardar={guardar} pending={pending} error={state?.error} avisarFalto={avisarFalto} setAvisarFalto={setAvisarFalto} />
          )}
        </motion.div>
      </AnimatePresence>

      {historial.length > 0 && paso !== "estado" && (
        <button
          type="button"
          onClick={anterior}
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-[12px] font-medium uppercase tracking-[0.18em] text-[#5b544a] transition-colors hover:text-[#1c1a17]"
        >
          <ArrowLeftIcon size={14} weight="regular" />
          Anterior
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  Piezas
// ─────────────────────────────────────────────────────────────
/** "Sólo la valoración (Implantes + Coronas)": deja claro de qué fue aunque no se hiciera el trabajo. */
function textoSoloValoracion(r) {
  const t = sinEspeciales(r.cotizado);
  return t.length ? `Sólo la valoración (${nombres(t)})` : "Sólo la valoración";
}

function Pregunta({ titulo, ayuda, children }) {
  return (
    <>
      <h3 className="tracking-tight text-[clamp(24px,3vw,30px)] font-bold leading-[1.2] text-[#1c1a17]">
        {titulo}
      </h3>
      {ayuda && <p className="mt-2 text-[16px] text-[#5b544a]">{ayuda}</p>}
      <div className="mt-6">{children}</div>
    </>
  );
}

function Opciones({ valor, opciones, onElegir }) {
  return (
    <div className="space-y-3">
      {opciones.map((o) => {
        const sel = valor === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onElegir(o.value)}
            className={`group flex min-h-[60px] w-full items-center justify-between gap-4 border px-5 py-4 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b89968] ${
              sel ? "border-[#b89968] bg-[#b89968]/[0.12]" : "border-[#1c1a17]/[0.18] hover:border-[#1c1a17]/40 hover:bg-[#1c1a17]/[0.03]"
            }`}
          >
            <span className="text-[17px] font-normal text-[#1c1a17]">
              {o.label}
            </span>
            <span
              aria-hidden
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                sel ? "border-[#b89968] bg-[#b89968]" : "border-[#1c1a17]/30 group-hover:border-[#1c1a17]/50"
              }`}
            >
              {sel && <CheckIcon size={12} weight="bold" className="text-[#1c1a17]" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Lista para marcar uno o varios. La opción especial ("nada", "sólo la valoración") quita las demás. */
function OpcionesTratamiento({ valores, especial, atajo = null, prefijo = "", onCambiar, onSiguiente }) {
  const [verOtros, setVerOtros] = useState(OTROS.some((o) => valores.includes(o.value)));
  const lista = [...PRINCIPALES.map(opcion), ...(verOtros ? OTROS : [])];
  const minusc = (t) => (t === "PLU" ? t : t.toLowerCase());
  const marcados = sinEspeciales(valores);

  function alternar(v) {
    onCambiar(marcados.includes(v) ? marcados.filter((x) => x !== v) : [...marcados, v]);
  }

  return (
    <>
      <div className="space-y-3">
        {atajo && <Casilla label={atajo.label} onClick={atajo.onClick} sinMarca />}
        <Casilla label={especial.label} marcada={valores.includes(especial.value)} onClick={() => onCambiar([especial.value])} />
        {lista.map((o) => (
          <Casilla
            key={o.value}
            label={prefijo ? `${prefijo}${minusc(o.label)}` : o.label}
            marcada={marcados.includes(o.value)}
            onClick={() => alternar(o.value)}
          />
        ))}
      </div>
      {!verOtros && (
        <button
          type="button"
          onClick={() => setVerOtros(true)}
          className="mt-4 inline-flex min-h-[44px] items-center text-[13px] font-medium uppercase tracking-[0.14em] text-[#8a6d3f] underline-offset-4 hover:underline"
        >
          Otro tratamiento…
        </button>
      )}
      <div className="sticky -bottom-5 mt-5 bg-white pb-5 pt-3 md:-bottom-8 md:pb-8">
        <button
          type="button"
          disabled={!valores.length}
          onClick={onSiguiente}
          className="inline-flex min-h-[56px] w-full items-center justify-between gap-3 rounded-full bg-[#1c1a17] px-7 py-4 text-[15px] font-medium text-white transition-colors hover:bg-[#3d372f] disabled:opacity-40"
        >
          {marcados.length > 1 ? `Siguiente (${marcados.length} marcados)` : "Siguiente"} <ArrowRightIcon size={18} weight="regular" />
        </button>
      </div>
    </>
  );
}

function Casilla({ label, marcada = false, sinMarca = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={sinMarca ? undefined : marcada}
      className={`flex min-h-[60px] w-full items-center justify-between gap-4 border px-5 py-4 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b89968] ${
        marcada ? "border-[#b89968] bg-[#b89968]/[0.12]" : "border-[#1c1a17]/[0.18] hover:border-[#1c1a17]/40 hover:bg-[#1c1a17]/[0.03]"
      }`}
    >
      <span className="text-[17px] font-normal text-[#1c1a17]">{label}</span>
      {sinMarca ? (
        <ArrowRightIcon size={18} className="shrink-0 text-[#8a6d3f]" />
      ) : (
        <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${marcada ? "border-[#b89968] bg-[#b89968]" : "border-[#1c1a17]/30"}`}>
          {marcada && <CheckIcon size={14} weight="bold" className="text-[#1c1a17]" />}
        </span>
      )}
    </button>
  );
}

function Monto({ valor, onCambiar, onSiguiente, alternativa }) {
  return (
    <div>
      <div className="flex items-center gap-3 rounded-2xl border-2 border-transparent bg-[#f2efe9] px-5 focus-within:border-[#b89968]">
        <span className="tracking-tight text-[28px] text-[#5b544a]">$</span>
        <input
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          aria-label="Monto en pesos"
          placeholder="0"
          value={valor}
          onChange={(e) => onCambiar(e.target.value.replace(/[^\d]/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && valor && onSiguiente()}
          className="min-h-[64px] w-full bg-transparent tracking-tight text-[32px] text-[#1c1a17] placeholder:text-[#8b8478] focus:outline-none"
        />
      </div>
      {valor && (
        <p className="mt-2 text-[14px] text-[#5b544a]">{formatMoney(valor)}</p>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={!valor}
          onClick={onSiguiente}
          className="inline-flex min-h-[56px] rounded-full items-center justify-between gap-3 bg-[#1c1a17] px-7 py-4 text-[15px] font-medium text-white transition-colors hover:bg-[#3d372f] disabled:opacity-40 sm:min-w-[200px]"
        >
          Siguiente <ArrowRightIcon size={18} weight="regular" />
        </button>
        <button
          type="button"
          onClick={alternativa.onClick}
          className="inline-flex min-h-[56px] rounded-full items-center justify-center border border-[#1c1a17]/[0.18] px-6 text-[15px] text-[#3d372f] transition-colors hover:border-[#1c1a17]/40"
        >
          {alternativa.label}
        </button>
      </div>
    </div>
  );
}

function Resumen({ r, esValoracion, vino, irA, onGuardar, pending, error, avisarFalto, setAvisarFalto }) {
  const filas = [
    { paso: "estado", pregunta: "¿Vino?", respuesta: { asistio: "Sí, vino", no_asistio: "No vino", cancelada: "Canceló" }[r.estado] },
    ...(vino
      ? [
          { paso: "cotizado", pregunta: esValoracion ? "Valoración de" : "Cotizado", respuesta: sinEspeciales(r.cotizado).length ? nombres(r.cotizado) : "Nada en especial" },
          ...(sinEspeciales(r.cotizado).length
            ? [
                { paso: "cotizadoMonto", pregunta: "Presupuesto", respuesta: r.cotizadoMonto ? formatMoney(r.cotizadoMonto) : "Sin anotar" },
                { paso: "decision", pregunta: "Decidió", respuesta: textoDecision(r.decision) },
              ]
            : []),
          { paso: "realizado", pregunta: "Se hizo hoy", respuesta: sinEspeciales(r.realizado).length ? nombres(r.realizado) : textoSoloValoracion(r) },
          { paso: "pagadoMonto", pregunta: "Pagó hoy", respuesta: r.pagadoMonto ? formatMoney(r.pagadoMonto) : "Nada" },
        ]
      : []),
  ];

  return (
    <>
      <h3 className="tracking-tight text-[clamp(24px,3vw,30px)] font-bold leading-[1.2] text-[#1c1a17]">
        ¿Todo bien?
      </h3>
      <ul className="mt-5 border border-[#1c1a17]/[0.1]">
        {filas.map((f) => (
          <li key={f.paso}>
            <button
              type="button"
              onClick={() => irA(f.paso)}
              className="flex min-h-[56px] w-full items-center justify-between gap-4 border-b border-[#1c1a17]/[0.06] px-5 py-3 text-left last:border-0 hover:bg-[#1c1a17]/[0.03]"
            >
              <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-[#5b544a]">
                {f.pregunta}
              </span>
              <span className="text-[16px] text-[#1c1a17]">
                {f.respuesta} <span className="ml-2 text-[12px] text-[#8a6d3f]">Cambiar</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {r.estado === "no_asistio" && (
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl bg-[#f2efe9] p-4">
          <input type="checkbox" checked={avisarFalto} onChange={(e) => setAvisarFalto(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-[#b89968]" />
          <span>
            <span className="block text-[17px] font-semibold text-[#1c1a17]">Mandarle mensaje para reagendar</span>
            <span className="block text-[14px] leading-snug text-[#7a7368]">
              Le llega por WhatsApp &quot;notamos que no pudo venir&quot; con botones para elegir otro horario o hablar contigo.
            </span>
          </span>
        </label>
      )}
      <button
        type="button"
        onClick={onGuardar}
        disabled={pending}
        className="mt-6 inline-flex min-h-[56px] rounded-full w-full items-center justify-between gap-3 bg-[#1c1a17] px-7 py-4 text-[15px] font-medium text-white transition-colors hover:bg-[#3d372f] disabled:opacity-60"
      >
        {pending ? "Guardando..." : "Guardar"}
        {!pending && <CheckIcon size={18} weight="bold" />}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-[14px] text-[#c0392b]">
          {error}
        </p>
      )}
    </>
  );
}

function montoInicial(n) {
  return n === null || n === undefined ? "" : String(Math.round(Number(n)));
}
