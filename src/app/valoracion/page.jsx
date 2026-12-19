import Image from "next/image";
import Link from "next/link";
import Profundidad from "./profundidad";
import {
  WhatsappLogoIcon,
  PhoneIcon,
  MapPinIcon,
  ClockIcon,
  CarIcon,
  BookOpenIcon,
  GraduationCapIcon,
  MicrophoneStageIcon,
  StarIcon,
  CreditCardIcon,
} from "@phosphor-icons/react/dist/ssr";
import { WHATSAPP_CONSULTORIO, waConsultorio } from "@/lib/consultorio";

/**
 * Página de los anuncios de Google. Cada grupo manda su tema:
 *   /valoracion?tema=implantes · /valoracion?tema=coronas · /valoracion (general)
 * Dirección de Jesús (2026-12-18), con sus referencias (página "estoicismo" y God of War):
 * el doctor recortado al centro y alrededor su trabajo (fresadora, consultorio, escáner,
 * sonrisas) oscurecido; palabra clave gigante detrás; secciones tipo collage con recortes
 * que salen del marco; una sola tipografía; "Agendar" siempre a la vista; letra grande.
 * Colores: azul (el del uniforme) manda en fondo y botones; dorado sólo en acentos: números,
 * iconos, etiquetas y "6 meses sin intereses".
 * Reglas: sin precios de tratamientos, sin promesas ni plazos, nunca "especialista", cédula al pie.
 */

const TEMAS = {
  implantes: {
    clave: "Implantes",
    titulo: "Implantes dentales en Durango",
    wa: "Hola, me interesan los implantes y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  coronas: {
    clave: "Coronas",
    titulo: "Coronas y prótesis dentales en Durango",
    wa: "Hola, me interesan las coronas o prótesis y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  general: {
    clave: "Dentista",
    titulo: "Dentista en Durango",
    wa: "Hola, quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
};

const MAPA = "https://g.page/r/Cetfn6-lbzR1EBM";
const TEL = `tel:+${WHATSAPP_CONSULTORIO}`;
const TEL_TEXTO = WHATSAPP_CONSULTORIO.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
const ORO = "text-[#e0ab4a]"; // sólo acentos
const CLARO = "text-[#8fb7ff]"; // palabras destacadas en títulos

const LOGROS = [
  { Icon: StarIcon, titulo: "30+ años", texto: "atendiendo pacientes en Durango" },
  { Icon: BookOpenIcon, titulo: "Autor", texto: "del libro El Arte de Hacer Dientes" },
  { Icon: GraduationCapIcon, titulo: "Fundador", texto: "de la licenciatura en Odontología de la UNES" },
  { Icon: MicrophoneStageIcon, titulo: "Conferencista", texto: "en México y en el extranjero" },
];

function BotonAgendar({ wa, chico = false }) {
  return (
    <a
      href={waConsultorio(wa)}
      className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap bg-[#1f5bc4] font-semibold text-white transition-colors duration-300 hover:bg-[#2c6ee0] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
        chico ? "min-h-[46px] px-5 text-[16px]" : "min-h-[64px] px-7 text-[20px]"
      }`}
    >
      <WhatsappLogoIcon size={chico ? 20 : 25} weight="bold" aria-hidden />
      Agendar mi valoración
    </a>
  );
}

/** Botón y facilidad de pago como una sola pieza, del mismo tamaño (Jesús: el pago es la barrera principal). */
function AgendarConPagos({ wa }) {
  return (
    <div className="inline-grid w-full max-w-[380px] border border-[#1f5bc4]">
      <BotonAgendar wa={wa} />
      <div className="hidden min-h-[64px] items-center justify-center gap-3 bg-[#0a1630]/90 md:flex px-5 py-2.5 text-left">
        <CreditCardIcon size={32} weight="duotone" className={`shrink-0 ${ORO}`} aria-hidden />
        <p className="leading-tight">
          <span className={`block text-[20px] font-bold ${ORO}`}>6 meses sin intereses</span>
          <span className="block text-[16px] font-medium text-white/90">con tarjetas participantes</span>
        </p>
      </div>
    </div>
  );
}

function BotonLlamar() {
  return (
    <a
      href={TEL}
      className="inline-flex min-h-[64px] items-center justify-center gap-2.5 whitespace-nowrap border-2 border-white/70 px-7 text-[19px] font-medium text-white transition-colors duration-300 hover:border-[#8fb7ff] hover:text-[#8fb7ff]"
    >
      <PhoneIcon size={22} weight="bold" aria-hidden />
      Llamar {TEL_TEXTO}
    </a>
  );
}

function Etiqueta({ children, className = "" }) {
  return <p className={`text-[15px] font-semibold uppercase tracking-[0.14em] ${ORO} ${className}`}>{children}</p>;
}

function Titulo({ children, className = "" }) {
  return (
    <h2 className={`text-balance text-[clamp(34px,4.6vw,60px)] font-bold leading-[1.05] tracking-[-0.02em] text-white ${className}`}>
      {children}
    </h2>
  );
}

export default async function ValoracionPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const tema = TEMAS[sp.tema] || TEMAS.general;
  const ver = sp.mov === "1"; // sólo para revisar la animación en equipos con "reducir movimiento"

  return (
    <div className="overflow-x-clip pb-[122px] md:pb-0">

      {/* ── Encabezado fijo: "Agendar" siempre a la vista ── */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#040916]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-[1320px] items-center justify-between gap-4 px-5 md:px-10">
          <p className="whitespace-nowrap text-[19px] font-bold tracking-[-0.01em] text-white">
            Dr. Felipe Ramos <span className={`font-medium ${CLARO}`}>· Odontología</span>
          </p>
          <nav aria-label="Secciones" className="hidden items-center gap-6 whitespace-nowrap text-[16px] font-medium text-white/85 xl:flex">
            <a href="#trabajo" className="hover:text-white">Así trabajamos</a>
            <a href="#doctor" className="hover:text-white">El doctor</a>
            <a href="#ubicacion" className="hover:text-white">Ubicación</a>
          </nav>
          <div className="hidden items-center gap-5 md:flex">
            <a href={TEL} className="inline-flex items-center gap-2 whitespace-nowrap text-[16px] font-medium text-white/90 hover:text-[#8fb7ff]">
              <PhoneIcon size={18} weight="bold" aria-hidden />
              {TEL_TEXTO}
            </a>
            <BotonAgendar wa={tema.wa} chico />
          </div>
        </div>
      </header>

      {/* ── 1. Portada: el doctor al centro, su trabajo alrededor ── */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[68px] md:min-h-[860px]">
        <Profundidad forzar={ver} />
        {/* Fondo tenue: humo con el trabajo del doctor apenas asomado. La intensidad se ajusta con la opacidad. */}
        <div aria-hidden className="absolute inset-0 -z-20 overflow-hidden">
          <div data-capa="0.4" className="absolute inset-0">
            <picture>
              <source media="(min-width: 768px)" srcSet="/valoracion/hero-fondo.jpg" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/valoracion/hero-fondo-cel.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-top" fetchPriority="high" />
            </picture>
          </div>
        </div>

        {/* Sombra a la izquierda y abajo para que el texto se lea */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#040916_26%,rgba(4,9,22,0.75)_40%,transparent_58%)] md:bg-[radial-gradient(ellipse_55%_60%_at_0%_100%,rgba(4,9,22,0.9),transparent),linear-gradient(to_top,#040916,transparent_45%)]" />

        {/* Palabra clave gigante detrás del doctor */}
        <p
          aria-hidden
          data-capa="0.2"
          className="pointer-events-none absolute inset-x-0 top-[84px] -z-20 select-none md:-z-10 text-center font-extrabold uppercase leading-none tracking-[-0.03em] text-[clamp(64px,16vw,230px)] bg-gradient-to-b from-[#cfe0ff]/75 via-[#6d9bea]/35 to-[#1f5bc4]/0 bg-clip-text text-transparent md:top-[90px]"
        >
          {tema.clave}
        </p>

        {/* El doctor */}
        <div className="pointer-events-none absolute bottom-[15%] left-1/2 -z-20 h-[70%] w-auto -translate-x-1/2 md:bottom-0 md:-z-10 md:h-[86%]">
          <div data-capa="-0.2" className="h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/valoracion/doctor-uniforme.webp"
            alt="Dr. Felipe de Jesús Ramos Sotelo"
            className="h-full w-auto max-w-none [mask-image:linear-gradient(to_bottom,#000_62%,transparent_92%)]"
            fetchPriority="high"
          />
          </div>
        </div>

        {/* Texto y botón */}
        <div className="relative mx-auto mt-auto grid w-full max-w-[1320px] grid-cols-1 items-end gap-6 px-5 pb-[146px] md:grid-cols-[minmax(0,420px)_1fr_minmax(0,300px)] md:px-10 md:pb-16">
          <div className="min-w-0 text-center md:text-left">
            <h1 className="text-balance text-[clamp(34px,4vw,50px)] font-bold leading-[1.05] tracking-[-0.02em] text-white">
              {tema.titulo}
            </h1>
            <p className="mt-3 text-[19px] font-medium leading-[1.5] text-white/90">
              Con el <span className="font-bold text-white">Dr. Felipe Ramos</span>. Más de 30 años diseñando y fabricando dientes aquí mismo.
            </p>
            {/* En celular va en la barra fija de abajo */}
            <div className="mt-6 hidden md:block">
              <AgendarConPagos wa={tema.wa} />
            </div>
          </div>
          <div className="hidden md:block" />
          <ul className="hidden min-w-0 space-y-3 md:block">
            {[
              ["5.0", "en Google"],
              ["30+", "años de experiencia"],
              ["Laboratorio", "propio en Durango"],
            ].map(([a, b]) => (
              <li key={a} className="border-l border-[#e0ab4a] px-4 py-1">
                <p className="text-[24px] font-bold leading-none text-white">{a}</p>
                <p className="mt-1 text-[16px] font-medium text-white/80">{b}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── 2. Así trabajamos: collage con piezas que salen del marco ── */}
      <section id="trabajo" className="relative scroll-mt-20 px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1200px]">
          <Etiqueta className="text-center">Así trabajamos</Etiqueta>
          <Titulo className="mt-3 text-center">
            Todo se hace aquí, <span className={CLARO}>con tecnología digital</span>
          </Titulo>

          <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
            {/* 01 escaneo */}
            <article className="relative min-h-[360px] min-w-0 overflow-hidden border border-white/10 bg-[#081022] md:col-span-7 md:min-h-[440px]">
              <Image src="/valoracion/escaneo.jpg" alt="" fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover object-[70%_center] opacity-80" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#040916] via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7">
                <p className={`text-[40px] font-extrabold leading-none ${ORO}`}>01</p>
                <h3 className="mt-2 text-[28px] font-bold text-white">Escaneo 3D</h3>
                <p className="mt-1 text-[18px] text-white/85">Una copia exacta de sus dientes, sin pastas.</p>
              </div>
            </article>

            {/* 02 diseño */}
            <article className="relative min-h-[360px] min-w-0 overflow-hidden border border-white/10 bg-[#081022] md:col-span-5 md:min-h-[440px]">
              <Image src="/valoracion/diseno.jpg" alt="" fill sizes="(min-width: 768px) 42vw, 100vw" className="object-cover opacity-70" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#040916] via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7">
                <p className={`text-[40px] font-extrabold leading-none ${ORO}`}>02</p>
                <h3 className="mt-2 text-[28px] font-bold text-white">Diseño en computadora</h3>
                <p className="mt-1 text-[18px] text-white/85">Su pieza se diseña a su medida.</p>
              </div>
            </article>

            {/* 03 fresadora recortada que sale del marco */}
            <article className="relative mt-24 min-h-[360px] min-w-0 border border-[#1f5bc4]/60 bg-gradient-to-br from-[#12306b] to-[#060b18] md:col-span-5 md:mt-28 md:min-h-[420px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/valoracion/fresadora-recorte.webp"
                alt="Fresadora del laboratorio"
                loading="lazy"
                className="absolute -top-24 left-1/2 h-[118%] w-auto max-w-none -translate-x-1/2 drop-shadow-[0_30px_40px_rgba(0,0,0,0.8)] md:-top-28"
              />
              <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#040916] to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7">
                <p className={`text-[40px] font-extrabold leading-none ${ORO}`}>03</p>
                <h3 className="mt-2 text-[28px] font-bold text-white">Laboratorio propio</h3>
                <p className="mt-1 text-[18px] text-white/85">Su pieza se talla aquí, en Durango.</p>
              </div>
            </article>

            {/* 04 resultado */}
            <article className="relative min-h-[360px] min-w-0 overflow-hidden border border-white/10 bg-[#081022] md:col-span-7 md:mt-28 md:min-h-[420px]">
              <Image src="/photos/Imagen12.jpg" alt="" fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover opacity-75" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#040916] via-black/40 to-black/10" />
              <div className="absolute inset-x-0 bottom-0 p-7">
                <p className={`text-[40px] font-extrabold leading-none ${ORO}`}>04</p>
                <h3 className="mt-2 text-[28px] font-bold text-white">Ajuste en el momento</h3>
                <p className="mt-1 text-[18px] text-white/85">El doctor revisa y afina cada detalle con usted.</p>
              </div>
            </article>
          </div>

          <div className="mt-12 flex justify-center">
            <AgendarConPagos wa={tema.wa} />
          </div>
        </div>
      </section>

      {/* ── 3. El doctor: recorte grande con su libro ── */}
      <section id="doctor" className="relative isolate scroll-mt-20 overflow-hidden border-t border-white/[0.08]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_60%,rgba(31,91,196,0.28),transparent_55%)]" />
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-end gap-6 md:grid-cols-2">
          <div className="relative order-2 mx-auto w-full max-w-[640px] md:order-1">
            <Image
              src="/valoracion/doctor-libro.jpg"
              alt="El Dr. Felipe Ramos junto a su libro El Arte de Hacer Dientes"
              width={1400}
              height={1097}
              sizes="(min-width: 768px) 60vw, 100vw"
              className="h-auto w-full mix-blend-lighten [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_74%,transparent),linear-gradient(to_bottom,transparent,#000_16%,#000_76%,transparent)]"
            />
          </div>
          <div className="order-1 min-w-0 px-5 pt-20 md:order-2 md:px-10 md:py-28">
            <Etiqueta>El doctor</Etiqueta>
            <Titulo className="mt-3">
              Dr. Felipe de Jesús <span className={CLARO}>Ramos Sotelo</span>
            </Titulo>
            <p className="mt-4 text-[19px] leading-[1.55] text-white/85">Cirujano Dentista (UJED) · Cédula Profesional 2867590</p>
            <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {LOGROS.map(({ Icon, titulo, texto }) => (
                <li key={titulo} className="flex gap-4 border border-white/10 bg-white/[0.03] p-5">
                  <Icon size={32} weight="duotone" className={`shrink-0 ${ORO}`} aria-hidden />
                  <div className="min-w-0">
                    <p className="text-[20px] font-bold text-white">{titulo}</p>
                    <p className="text-[17px] leading-snug text-white/85">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── 4. Cierre con ubicación ── */}
      <section id="ubicacion" className="relative isolate scroll-mt-20 overflow-hidden border-t border-white/[0.08] px-5 py-24 md:px-10 md:py-32">
        <Image src="/valoracion/consultorio.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover opacity-30" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#040916] via-[#040916]/70 to-[#040916]" />
        <div className="mx-auto max-w-[960px] text-center">
          <Titulo>
            Agende su <span className={CLARO}>valoración</span>
          </Titulo>
          <p className="mx-auto mt-4 max-w-[620px] text-[20px] leading-[1.55] text-white/90">
            El doctor revisa su boca con escáner 3D y radiografía digital, y le explica en pantalla qué opciones tiene.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:items-start">
            <AgendarConPagos wa={tema.wa} />
            <BotonLlamar />
          </div>
          <div className="mt-14 grid grid-cols-1 gap-6 text-left text-[18px] leading-[1.5] text-white sm:grid-cols-3">
            <p className="flex gap-3">
              <MapPinIcon size={26} weight="duotone" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
              <span>
                Prol. Gómez Palacio 501 Pte., Zona Centro
                <br />
                <a href={MAPA} target="_blank" rel="noopener noreferrer" className={`font-semibold underline underline-offset-4 ${CLARO}`}>
                  Ver en Google Maps
                </a>
              </span>
            </p>
            <p className="flex gap-3">
              <ClockIcon size={26} weight="duotone" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
              <span>
                Lun a Vie: 10 a 2 y 4 a 8
                <br />
                Sábado: 10 a 2
              </span>
            </p>
            <p className="flex gap-3">
              <CarIcon size={26} weight="duotone" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
              <span>
                Estacionamiento gratis
                <br />
                <span className="text-white/80">Edificio de Central Médica Santa Ana</span>
              </span>
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.08]">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-4 px-5 py-10 text-[16px] leading-[1.6] text-white/80 md:flex-row md:items-center md:justify-between md:px-10">
          <p>Dr. Felipe de Jesús Ramos Sotelo · Cirujano Dentista (UJED) · Cédula Profesional 2867590</p>
          <div className="flex gap-6 underline underline-offset-4">
            <Link href="/aviso-legal" className="hover:text-white">Aviso legal</Link>
            <Link href="/privacidad" className="hover:text-white">Privacidad</Link>
          </div>
        </div>
      </footer>

      {/* ── Barra fija en celular: siempre "Agendar" ── */}
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-[1fr_auto] border-t border-[#1f5bc4] bg-[#0a1630] pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="col-span-2 flex min-h-[56px] items-center justify-center gap-3 px-3 py-2 leading-tight">
          <CreditCardIcon size={30} weight="duotone" className={`shrink-0 ${ORO}`} aria-hidden />
          <p>
            <span className={`block text-[19px] font-bold ${ORO}`}>6 meses sin intereses</span>
            <span className="block text-[15px] font-medium text-white/90">con tarjetas participantes</span>
          </p>
        </div>
        <a
          href={waConsultorio(tema.wa)}
          className="flex min-h-[64px] items-center justify-center gap-2 whitespace-nowrap bg-[#1f5bc4] px-1 text-[18px] font-semibold text-white"
        >
          <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
          Agendar mi valoración
        </a>
        <a href={TEL} aria-label={`Llamar al ${TEL_TEXTO}`} className="flex min-h-[64px] items-center justify-center gap-2 px-5 text-[18px] font-medium text-white">
          <PhoneIcon size={24} weight="bold" aria-hidden />
          Llamar
        </a>
      </div>
    </div>
  );
}
