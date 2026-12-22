"use client";
import { useEffect, useId, useRef, useState } from "react";
import { CalendarCheckIcon, CheckCircleIcon, CreditCardIcon, PhoneIcon, WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { waConsultorio } from "@/lib/consultorio";
import { nombreEscrito } from "@/lib/nombre-paciente";
import { telefonoBonito, telefonoValido } from "@/lib/telefono";
import { medir } from "@/lib/medir";
import { formatFechaLarga, hoyDurango, sumarDias } from "@/app/agenda/lib";

/**
 * El paciente aparta su valoración aquí mismo (Jesús, 2026-12-21; el formulario a la vista es idea de
 * gabrielaestrada.mx): 1) nombre y WhatsApp → /api/lead, sus datos quedan guardados aunque no termine;
 * 2) elige día y hora libres → /api/cita, entra a la agenda y le llega su aviso por WhatsApp.
 * En implantes y coronas no se pregunta qué busca, porque ya lo dice el anuncio. Cada paso se
 * anota en Clarity (medir) para ver dónde se queda la gente; al apartar, Meta sólo recibe "CitaApartada", sin datos.
 */
const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const ETIQUETA = process.env.NEXT_PUBLIC_GOOGLE_ADS_FORMULARIO || "g5H6CNPV09EdEJmDgqtF"; // conversión "Formulario enviado" (no es secreta)

const OPCIONES = [
  ["general", "Una revisión"],
  ["implantes", "Me falta uno o más dientes"],
  ["coronas", "Coronas o prótesis"],
  ["estetica", "Mejorar mi sonrisa"],
];

const CAMPO = "block px-4 pb-1.5 pt-2 text-left focus-within:bg-[#e9f0fc]";
const ETIQUETA_CAMPO = "block text-[15px] font-semibold leading-tight text-[#3d4654]";
const ENTRADA = "block h-[32px] w-full bg-transparent text-[20px] font-medium text-[#0b0d12] outline-none";
const BOTON =
  "min-h-[62px] w-full bg-[#173f85] px-4 text-[20px] font-semibold leading-tight text-white transition-colors duration-300 hover:bg-[#1f4f9f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:bg-[#c9ced8] disabled:text-[#5a6270]";

const minutos = (h) => Number(h.split(":")[0]) * 60 + Number(h.split(":")[1]);
/** "16:30" → "4:30 pm" */
const hora12 = (h) => `${((Number(h.split(":")[0]) + 11) % 12) + 1}:${h.split(":")[1]} ${minutos(h) < 720 ? "am" : "pm"}`;

function diaCorto(fecha) {
  const hoy = hoyDurango();
  const d = new Date(`${fecha}T12:00:00Z`);
  const f = (o) => d.toLocaleDateString("es-MX", { ...o, timeZone: "UTC" }).replace(".", "");
  const arriba = fecha === hoy ? "Hoy" : fecha === sumarDias(hoy, 1) ? "Mañana" : f({ weekday: "long" });
  return [arriba.charAt(0).toUpperCase() + arriba.slice(1), `${d.getUTCDate()} ${f({ month: "short" })}`];
}

/** fetch que se rinde a los 25 s: con mala señal el botón no se queda esperando para siempre. */
async function pedir(url, opciones) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 25000);
  try {
    return await fetch(url, { ...opciones, signal: corte.signal });
  } finally {
    clearTimeout(reloj);
  }
}

async function pedirDias() {
  try {
    const res = await pedir("/api/cita", { cache: "no-store" });
    return (await res.json()).dias || [];
  } catch {
    return [];
  }
}

/** Lo que de verdad está escrito en el formulario (con señal lenta se puede llenar antes de que la página esté lista). */
const leer = (f) => ({ nombre: f.elements.namedItem("name").value, whatsapp: f.elements.namedItem("tel").value, busca: f.elements.namedItem("busca")?.value, sitio: f.elements.namedItem("sitio").value });

export default function Formulario({ tema, wa, tel }) {
  const id = useId();
  const caja = useRef(null);
  const formulario = useRef(null);
  const [paso, setPaso] = useState("datos"); // datos | horas | lista (cita apartada) | gracias (le escribimos)
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [datos, setDatos] = useState({ nombre: "", whatsapp: "", busca: tema, sitio: "" });
  const [dias, setDias] = useState([]);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const enCurso = useRef(false); // dos toques seguidos = un solo envío (el estado "ocupado" llega tarde)
  const eventId = useRef(null); // el mismo si reintenta con los mismos datos
  const enviado = useRef("");
  const poner = (k) => (e) => {
    setError("");
    medir("1 Empezo a llenar");
    setDatos((d) => ({ ...d, [k]: e.target.value }));
  };

  // Lo escrito (o el toque a "Agendar") antes de que la página estuviera lista no se pierde. Ver ESPERA en page.jsx.
  useEffect(() => {
    const f = formulario.current;
    if (!f) return;
    const v = leer(f);
    if (v.nombre || v.whatsapp) setDatos((d) => ({ ...d, ...v, busca: v.busca || d.busca }));
    window.__valoracionLista = true;
    if (window.__valoracionToque === f) {
      window.__valoracionToque = null;
      f.removeAttribute("aria-busy");
      f.requestSubmit();
    }
  }, []);

  // Al cambiar de paso, que lo nuevo quede a la vista
  useEffect(() => {
    if (paso === "datos") return;
    const y = caja.current?.getBoundingClientRect().top;
    if (y < 80 || y > window.innerHeight * 0.45) window.scrollBy({ top: y - 90, behavior: "smooth" });
  }, [paso]);

  async function enviarDatos(e) {
    e.preventDefault();
    if (enCurso.current) return;
    const escrito = leer(e.currentTarget);
    const nombre = escrito.nombre.trim();
    if (!nombreEscrito(nombre)) {
      medir("Falto el nombre");
      return setError("Escriba su nombre, por favor.");
    }
    if (!telefonoValido(escrito.whatsapp)) {
      medir("WhatsApp mal escrito");
      return setError("Revise su WhatsApp: deben ser 10 números.");
    }
    setError("");
    enCurso.current = true;
    setOcupado(true);
    // Con mala señal el primer envío pudo llegar sin que se enterara. Si ahora cambió un dato es un formulario
    // nuevo: con el mismo número de envío la cita se iría al teléfono equivocado.
    const busca = escrito.busca || datos.busca;
    const llave = [nombre, escrito.whatsapp.trim(), busca].join("|");
    if (enviado.current !== llave) eventId.current = null;
    enviado.current = llave;
    eventId.current ||= crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      const res = await pedir("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: eventId.current,
          evento: "Valoracion",
          track: busca,
          nombre,
          whatsapp: escrito.whatsapp.trim(),
          answers: {},
          sitio: escrito.sitio,
        }),
      });
      if (!res.ok) throw new Error(`status_${res.status}`);
      if (ADS_ID && ETIQUETA) window.gtag?.("event", "conversion", { send_to: `${ADS_ID}/${ETIQUETA}` });
      medir("2 Envio sus datos");
      setDatos((d) => ({ ...d, nombre, whatsapp: escrito.whatsapp.trim(), busca })); // lo que se envió, aunque siguiera escribiendo
      const libres = await pedirDias();
      if (!libres.length) medir("No habia horarios");
      setDias(libres);
      setFecha(libres[0]?.fecha || "");
      setPaso(libres.length ? "horas" : "gracias");
    } catch (err) {
      console.error("[valoracion] formulario", err);
      medir("Fallo el envio");
      setError("No se pudo enviar. Intente otra vez o escríbanos por WhatsApp.");
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  // Número mal escrito: vuelve al primer paso con lo que ya había puesto (formulario nuevo, para que cuente el corregido)
  function corregir() {
    medir("Corrigio sus datos");
    eventId.current = null;
    setHora("");
    setError("");
    setPaso("datos");
  }

  async function apartar() {
    if (enCurso.current || !hora) return;
    setError("");
    enCurso.current = true;
    setOcupado(true);
    try {
      const res = await pedir("/api/cita", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: eventId.current, fecha, hora }),
      });
      const r = await res.json().catch(() => ({}));
      if (r.ok) {
        medir("4 Aparto su cita");
        window.fbq?.("trackCustom", "CitaApartada");
        return setPaso("lista");
      }
      medir(r.error === "ocupado" ? "La hora se ocupo" : "No se pudo apartar");
      if (r.error !== "ocupado") return setPaso("gracias");
      const libres = await pedirDias();
      if (!libres.length) return setPaso("gracias");
      setDias(libres);
      if (!libres.some((d) => d.fecha === fecha)) setFecha(libres[0].fecha);
      setHora("");
      setError("Esa hora se acaba de ocupar. Elija otra, por favor.");
    } catch {
      setError("No hay conexión. Intente otra vez.");
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  const aviso = error && (
    <p role="alert" className="px-4 py-2.5 text-center text-[17px] font-semibold leading-snug text-[#b3261e]">{error}</p>
  );
  const nombre = datos.nombre.trim().split(/\s+/)[0];

  if (paso === "horas") {
    const horas = dias.find((d) => d.fecha === fecha)?.horas || [];
    const grupos = [
      ["En la mañana", horas.filter((h) => minutos(h) < 840)],
      ["En la tarde", horas.filter((h) => minutos(h) >= 840)],
    ].filter(([, hs]) => hs.length);
    const opcion = (activa) =>
      `min-h-[50px] border text-center font-semibold leading-tight transition-colors ${
        activa ? "border-[#173f85] bg-[#173f85] text-white" : "border-[#c5cbd6] bg-white text-[#0b0d12] hover:border-[#173f85]"
      }`;
    return (
      <div ref={caja} className="w-full scroll-mt-24 bg-white text-[#0b0d12]" role="group" aria-label="Elija el día y la hora">
        <div className="px-4 pb-4 pt-4">
          <p className="text-center text-[23px] font-bold leading-tight">¿Cuándo le queda mejor?</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {dias.map((d) => {
              const [a, b] = diaCorto(d.fecha);
              return (
                <button
                  key={d.fecha}
                  type="button"
                  aria-pressed={d.fecha === fecha}
                  onClick={() => {
                    setFecha(d.fecha);
                    setHora("");
                    setError("");
                  }}
                  className={`${opcion(d.fecha === fecha)} py-1.5`}
                >
                  <span className="block text-[17px]">{a}</span>
                  <span className="block text-[15px] font-medium">{b}</span>
                </button>
              );
            })}
          </div>
          {grupos.map(([titulo, hs]) => (
            <div key={titulo} className="mt-3.5">
              <p className="text-[16px] font-semibold text-[#3d4654]">{titulo}</p>
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {hs.map((h) => (
                  <button key={h} type="button" aria-label={hora12(h)} aria-pressed={h === hora} onClick={() => { setHora(h); setError(""); medir("3 Eligio una hora"); }} className={`${opcion(h === hora)} !min-h-[46px] text-[18px]`}>
                    {hora12(h).slice(0, -3)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="mt-4 text-center text-[16px] leading-snug text-[#3d4654]" data-clarity-mask="true">
            Le avisamos al <b className="whitespace-nowrap">{telefonoBonito(datos.whatsapp)}</b>
            <button type="button" onClick={corregir} className="ml-1 min-h-[40px] px-2 font-semibold text-[#173f85] underline underline-offset-4">Corregir</button>
          </p>
          <p className="text-center text-[16px] leading-snug text-[#3d4654]">
            ¿Prefiere otro día?
            <a href={waConsultorio(wa)} className="ml-1 inline-flex min-h-[40px] items-center px-2 font-semibold text-[#173f85] underline underline-offset-4">Escríbanos</a>
          </p>
        </div>
        {aviso}
        <button type="button" onClick={apartar} disabled={!hora || ocupado} className={BOTON}>
          {ocupado ? "Apartando…" : hora ? `Apartar ${diaCorto(fecha).join(" ").toLowerCase()}, ${hora12(hora)}` : "Elija una hora"}
        </button>
      </div>
    );
  }

  if (paso === "lista" || paso === "gracias") {
    const lista = paso === "lista";
    const Icono = lista ? CalendarCheckIcon : CheckCircleIcon;
    return (
      <div ref={caja} className="w-full scroll-mt-24 bg-white px-5 py-7 text-center text-[#0b0d12]" role="status" data-clarity-mask="true">
        <Icono size={54} weight="duotone" className="mx-auto text-[#173f85]" aria-hidden />
        <p className="mt-2 text-balance text-[26px] font-bold leading-tight">
          {lista ? `Listo, ${nombre}. Su cita quedó apartada.` : `Gracias, ${nombre}. Ya tenemos sus datos.`}
        </p>
        {lista ? (
          <>
            <p className="mt-3 text-[22px] font-bold leading-snug text-[#173f85]">
              <span className="inline-block first-letter:uppercase">{formatFechaLarga(fecha)}</span>
              <br />
              {hora12(hora)}
            </p>
            <p className="mt-3 text-[18px] leading-[1.45] text-[#3d4654]">
              Prol. Gómez Palacio 501 Pte., Zona Centro, Durango. Le mandamos los datos por WhatsApp al {telefonoBonito(datos.whatsapp)}.
            </p>
          </>
        ) : (
          <p className="mt-3 text-[18px] leading-[1.45] text-[#3d4654]">
            Le escribimos al {telefonoBonito(datos.whatsapp)} para acordar el día y la hora de su cita.
          </p>
        )}
        <a href={waConsultorio(wa)} className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 text-[18px] font-semibold text-[#173f85] underline underline-offset-4">
          <WhatsappLogoIcon size={22} weight="bold" aria-hidden />
          ¿Alguna duda? Escríbanos
        </a>
      </div>
    );
  }

  return (
    <div ref={caja} className="w-full">
      {/* Una sola pieza blanca: los campos pegados al botón, sin cuadros alrededor */}
      <form ref={formulario} onSubmit={enviarDatos} method="post" noValidate data-clarity-mask="true" className="divide-y divide-[#d5dae3] bg-white aria-busy:animate-pulse">
        <label className={CAMPO} htmlFor={`${id}n`}>
          <span className={ETIQUETA_CAMPO}>Nombre</span>
          <input id={`${id}n`} name="name" autoComplete="name" maxLength={100} value={datos.nombre} onChange={poner("nombre")} className={ENTRADA} />
        </label>
        <label className={CAMPO} htmlFor={`${id}w`}>
          <span className={ETIQUETA_CAMPO}>WhatsApp</span>
          <input id={`${id}w`} name="tel" type="tel" inputMode="tel" autoComplete="tel" maxLength={22} value={datos.whatsapp} onChange={poner("whatsapp")} className={ENTRADA} />
        </label>
        {tema === "general" && (
          <label className={CAMPO} htmlFor={`${id}b`}>
            <span className={ETIQUETA_CAMPO}>¿Qué necesita?</span>
            <select id={`${id}b`} name="busca" value={datos.busca} onChange={poner("busca")} className={`${ENTRADA} -ml-1`}>
              {OPCIONES.map(([v, t]) => (
                <option key={v} value={v}>{t}</option>
              ))}
            </select>
          </label>
        )}
        {/* Trampa para robots: una persona no lo ve ni lo llena */}
        <input type="text" name="sitio" tabIndex={-1} autoComplete="off" aria-hidden value={datos.sitio} onChange={poner("sitio")} className="absolute -left-[9999px] h-px w-px" />
        {aviso}
        <button type="submit" disabled={ocupado} className={BOTON}>
          {ocupado ? "Buscando horarios…" : "Agendar mi valoración"}
        </button>
      </form>
      <p className="mt-4 flex items-center justify-center gap-2.5 text-left leading-tight">
        <CreditCardIcon size={30} weight="duotone" className="shrink-0 text-[#e0ab4a]" aria-hidden />
        <span>
          <span className="block text-[19px] font-bold text-[#e0ab4a]">6 meses sin intereses</span>
          <span className="block text-[15px] font-medium text-white/90">con tarjetas participantes</span>
        </span>
      </p>
      <p className="mt-2 flex justify-center gap-8 text-[17px] font-medium text-white">
        <a href={waConsultorio(wa)} className="inline-flex min-h-[46px] items-center gap-2 hover:underline">
          <WhatsappLogoIcon size={21} weight="bold" aria-hidden /> WhatsApp
        </a>
        <a href={tel} className="inline-flex min-h-[46px] items-center gap-2 hover:underline">
          <PhoneIcon size={21} weight="bold" aria-hidden /> Llamar
        </a>
      </p>
      <p className="mt-1 text-balance text-center text-[14px] leading-snug text-white/70">
        Al agendar acepta el{" "}
        <a href="/privacidad" target="_blank" rel="noopener" className="underline underline-offset-2">aviso de privacidad</a> y que le escribamos.
      </p>
    </div>
  );
}

/** Barra fija del celular: se esconde mientras un formulario está a la vista (serían dos botones iguales). */
export function BarraFija({ children }) {
  const [oculta, setOculta] = useState(true);
  useEffect(() => {
    const vistos = new Set();
    const ojo = new IntersectionObserver(
      (cambios) => {
        for (const c of cambios) if (c.isIntersecting) vistos.add(c.target); else vistos.delete(c.target);
        setOculta(vistos.size > 0);
      },
      { rootMargin: "-68px 0px -20% 0px" }
    );
    document.querySelectorAll("[data-agendar]").forEach((f) => ojo.observe(f));
    return () => ojo.disconnect();
  }, []);
  return (
    <div
      inert={oculta}
      className={`fixed inset-x-0 bottom-0 z-50 transition-transform duration-300 md:hidden ${oculta ? "translate-y-full" : ""}`}
    >
      {children}
    </div>
  );
}
