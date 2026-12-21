"use client";
import { useEffect, useId, useRef, useState } from "react";
import { CheckCircleIcon, CreditCardIcon, PhoneIcon, WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { waConsultorio } from "@/lib/consultorio";
import { telefonoBonito, telefonoValido } from "@/lib/telefono";

/**
 * Formulario a la vista desde que abre la página (Jesús, 2026-12-21; idea de gabrielaestrada.mx):
 * quien llega buscando cita sólo deja nombre y WhatsApp. En implantes y coronas no se pregunta qué
 * busca, porque ya lo dice el anuncio. Va a /api/lead → Leads y Mensajes. No manda nada a Meta.
 */
const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
const ETIQUETA = process.env.NEXT_PUBLIC_GOOGLE_ADS_FORMULARIO; // opcional: conversión "Formulario enviado"

const OPCIONES = [
  ["general", "Una revisión"],
  ["implantes", "Me falta uno o más dientes"],
  ["coronas", "Coronas o prótesis"],
  ["estetica", "Mejorar mi sonrisa"],
];

const CAMPO =
  "block bg-white px-4 pb-1.5 pt-2 text-left ring-inset focus-within:ring-[3px] focus-within:ring-[#5b8be0]";
const ETIQUETA_CAMPO = "block text-[15px] font-semibold leading-tight text-[#3d4654]";
const ENTRADA = "block h-[32px] w-full bg-transparent text-[20px] font-medium text-[#0b0d12] outline-none";

export default function Formulario({ tema, wa, tel }) {
  const id = useId();
  const [estado, setEstado] = useState("listo"); // listo | enviando | enviado
  const [error, setError] = useState("");
  const [datos, setDatos] = useState({ nombre: "", whatsapp: "", busca: tema, sitio: "" });
  const eventId = useRef(null); // el mismo si reintenta
  const poner = (k) => (e) => {
    setError("");
    setDatos((d) => ({ ...d, [k]: e.target.value }));
  };

  async function enviar(e) {
    e.preventDefault();
    if (estado !== "listo") return;
    const nombre = datos.nombre.trim();
    if (nombre.length < 2) return setError("Escriba su nombre, por favor.");
    if (!telefonoValido(datos.whatsapp)) return setError("Revise su WhatsApp: deben ser 10 números.");
    setError("");
    setEstado("enviando");
    eventId.current ||= crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: eventId.current,
          evento: "Valoracion",
          track: datos.busca,
          nombre,
          whatsapp: datos.whatsapp.trim(),
          answers: {},
          sitio: datos.sitio,
        }),
      });
      if (!res.ok) throw new Error(`status_${res.status}`);
      if (ADS_ID && ETIQUETA) window.gtag?.("event", "conversion", { send_to: `${ADS_ID}/${ETIQUETA}` });
      setEstado("enviado");
    } catch (err) {
      console.error("[valoracion] formulario", err);
      setEstado("listo");
      setError("No se pudo enviar. Intente otra vez o escríbanos por WhatsApp.");
    }
  }

  const pagos = (
    <div className="flex items-center justify-center gap-3 border-t border-white/10 px-4 py-2.5 text-left leading-tight">
      <CreditCardIcon size={30} weight="duotone" className="shrink-0 text-[#e0ab4a]" aria-hidden />
      <p>
        <span className="block text-[19px] font-bold text-[#e0ab4a]">6 meses sin intereses</span>
        <span className="block text-[15px] font-medium text-white/90">con tarjetas participantes</span>
      </p>
    </div>
  );
  const marco = "w-full border border-white/20 bg-[#08090c]/90";

  if (estado === "enviado") {
    return (
      <div className={marco} role="status" data-clarity-mask="true">
        <div className="px-5 py-7 text-center">
          <CheckCircleIcon size={52} weight="duotone" className="mx-auto text-[#e0ab4a]" aria-hidden />
          <p className="mt-3 text-balance text-[26px] font-bold leading-tight text-white">
            Gracias, {datos.nombre.trim().split(/\s+/)[0]}. Ya tenemos sus datos.
          </p>
          <p className="mt-3 text-[18px] leading-[1.5] text-white/90">
            Le escribimos al {telefonoBonito(datos.whatsapp)} para acordar el día y la hora. Atendemos de lunes a viernes de 10 a 2 y
            de 4 a 8, y sábado de 10 a 2.
          </p>
          <a
            href={waConsultorio(wa)}
            className="mt-5 inline-flex min-h-[56px] items-center justify-center gap-2.5 border-2 border-white/70 px-6 text-[18px] font-semibold text-white hover:bg-white/10"
          >
            <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
            Prefiero escribirles ya
          </a>
        </div>
        {pagos}
      </div>
    );
  }

  return (
    <div className={marco}>
      <form onSubmit={enviar} noValidate data-clarity-mask="true" className="grid gap-2.5 p-4 md:p-5">
        <p className="text-center text-[21px] font-bold leading-tight text-white md:text-[24px]">Agende su valoración</p>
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
            <select id={`${id}b`} value={datos.busca} onChange={poner("busca")} className={`${ENTRADA} -ml-1`}>
              {OPCIONES.map(([v, t]) => (
                <option key={v} value={v}>{t}</option>
              ))}
            </select>
          </label>
        )}
        {/* Trampa para robots: una persona no lo ve ni lo llena */}
        <input type="text" name="sitio" tabIndex={-1} autoComplete="off" aria-hidden value={datos.sitio} onChange={poner("sitio")} className="absolute -left-[9999px] h-px w-px" />
        {error && (
          <p role="alert" className="text-center text-[17px] font-semibold leading-snug text-[#ffb4a8]">{error}</p>
        )}
        <button
          type="submit"
          disabled={estado === "enviando"}
          className="min-h-[60px] bg-[#173f85] px-4 text-[20px] font-semibold text-white transition-colors duration-300 hover:bg-[#1f4f9f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-70"
        >
          {estado === "enviando" ? "Enviando…" : "Agendar mi valoración"}
        </button>
        <p className="text-center text-[14px] leading-snug text-white/75">
          Al enviar acepta el{" "}
          <a href="/privacidad" target="_blank" rel="noopener" className="underline underline-offset-2">aviso de privacidad</a> y que le escribamos.
        </p>
      </form>
      {pagos}
      <div className="grid grid-cols-2 border-t border-white/10 text-[17px] font-medium text-white">
        <a href={waConsultorio(wa)} className="flex min-h-[52px] items-center justify-center gap-2 hover:bg-white/10">
          <WhatsappLogoIcon size={21} weight="bold" aria-hidden /> WhatsApp
        </a>
        <a href={tel} className="flex min-h-[52px] items-center justify-center gap-2 border-l border-white/10 hover:bg-white/10">
          <PhoneIcon size={21} weight="bold" aria-hidden /> Llamar
        </a>
      </div>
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
    // Se observa el contenedor: el formulario cambia por el "Gracias" al enviarse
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
