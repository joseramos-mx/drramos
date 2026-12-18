import Image from "next/image";
import Link from "next/link";
import {
  WhatsappLogoIcon,
  PhoneIcon,
  BookOpenIcon,
  GraduationCapIcon,
  MicrophoneStageIcon,
  StarIcon,
  MapPinIcon,
  ClockIcon,
} from "@phosphor-icons/react/dist/ssr";
import { WHATSAPP_CONSULTORIO, waConsultorio } from "@/lib/consultorio";

/**
 * Página de los anuncios de Google. Cada grupo manda su tema:
 *   /valoracion?tema=implantes · /valoracion?tema=coronas · /valoracion (general)
 * Dirección (Jesús, 2026-12-18): mostrar, no contar. Oscuro con acentos dorados,
 * primero la fresadora trabajando, después la trayectoria del doctor en tarjetas con foto.
 * Letra grande y gruesa (pacientes mayores). Reglas: sin precios de tratamientos,
 * sin promesas de resultados ni plazos, nunca "especialista", nombre + cédula al pie.
 */

const TEXTO_BASE = "Hola, quiero agendar mi valoración con el Dr. Felipe Ramos";

const TEMAS = {
  implantes: {
    titulo: "Implantes dentales",
    wa: "Hola, me interesan los implantes y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  coronas: {
    titulo: "Coronas y prótesis",
    wa: "Hola, me interesan las coronas o prótesis y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  general: {
    titulo: "Odontología de precisión",
    wa: TEXTO_BASE,
  },
};

const MAPA = "https://g.page/r/Cetfn6-lbzR1EBM";
const TEL = `tel:+${WHATSAPP_CONSULTORIO}`;
const TEL_TEXTO = WHATSAPP_CONSULTORIO.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");

const ORO = "text-[#d4b483]";

const PROCESO = [
  { n: "01", titulo: "Escaneo 3D", nota: "Sin pastas", img: "/valoracion/escaneo.jpg", pos: "object-[70%_center]" },
  { n: "02", titulo: "Diseño digital", nota: "En computadora", img: "/valoracion/diseno.jpg", pos: "object-center" },
  { n: "03", titulo: "Hecho aquí", nota: "Laboratorio propio", img: "/valoracion/impresion.jpg", pos: "object-center" },
];

const LOGROS = [
  { Icon: BookOpenIcon, titulo: "Autor", texto: "El Arte de Hacer Dientes" },
  { Icon: GraduationCapIcon, titulo: "Fundador", texto: "Odontología en la UNES" },
  { Icon: MicrophoneStageIcon, titulo: "Conferencista", texto: "Nacional e internacional" },
  { Icon: StarIcon, titulo: "5.0 en Google", texto: "Opiniones de pacientes" },
];

const EQUIPO = [
  { nombre: "Escáner TRIOS 5", img: "/valoracion/escaneo.jpg", pos: "object-[70%_center]" },
  { nombre: "Diseño exocad", img: "/valoracion/diseno.jpg", pos: "object-center" },
  { nombre: "Fresadora", img: "/valoracion/fresadora.jpg", pos: "object-center" },
  { nombre: "Impresión 3D", img: "/valoracion/impresion.jpg", pos: "object-center" },
];

const SONRISAS = [1, 2, 3, 4, 5, 6].map((i) => `/valoracion/sonrisa${i}.jpg`);

function Botones({ wa, centrado = false }) {
  return (
    <div className={`flex flex-wrap gap-3 ${centrado ? "justify-center" : ""}`}>
      <a
        href={waConsultorio(wa)}
        className="inline-flex min-h-[60px] items-center gap-3 bg-[#d4b483] px-7 py-4 text-[18px] font-semibold text-black transition-colors duration-300 hover:bg-[#e6c99a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
        Escribir por WhatsApp
      </a>
      <a
        href={TEL}
        className="inline-flex min-h-[60px] items-center gap-3 border-2 border-white/70 px-7 py-4 text-[18px] font-medium text-white transition-colors duration-300 hover:border-[#d4b483] hover:text-[#d4b483] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4b483]"
      >
        <PhoneIcon size={22} weight="bold" aria-hidden />
        Llamar {TEL_TEXTO}
      </a>
    </div>
  );
}

function Titulo({ eyebrow, children }) {
  return (
    <div className="mb-12 text-center">
      <p className={`mb-4 text-[15px] font-medium uppercase tracking-[0.18em] ${ORO}`}>{eyebrow}</p>
      <h2 className="text-balance text-[clamp(34px,5vw,64px)] font-normal leading-[1.08] text-white">{children}</h2>
      <div aria-hidden className="mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-[#d4b483] to-transparent" />
    </div>
  );
}

export default async function ValoracionPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const tema = TEMAS[sp.tema] || TEMAS.general;

  return (
    <div className="overflow-x-clip pb-24 md:pb-0">
      {/* ── 1. Entrada: la fresadora trabajando, con sonrisas de fondo ── */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
        {/* Sonrisas de fondo, apagadas */}
        <div aria-hidden className="absolute inset-0 -z-20 grid grid-cols-3 gap-2 opacity-60 md:grid-cols-6">
          {SONRISAS.map((src, i) => (
            <div key={src} className={`relative h-full ${i > 2 ? "hidden md:block" : ""}`}>
              <Image src={src} alt="" fill loading="eager" sizes="(min-width: 768px) 17vw, 33vw" className="object-cover" />
            </div>
          ))}
        </div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.45)_0%,rgba(0,0,0,0.8)_60%,#000_90%)]"
        />

        {/* Encabezado */}
        <header className="relative z-10 mx-auto flex w-full max-w-[1280px] items-center justify-between px-6 py-5 md:px-12">
          <p className="font-[family-name:var(--font-cormorant)] text-[26px] font-medium italic text-white">
            Dr. Felipe Ramos
          </p>
          <a href={TEL} className="hidden items-center gap-2 text-[17px] text-white/90 hover:text-[#d4b483] sm:inline-flex">
            <PhoneIcon size={18} weight="bold" aria-hidden />
            {TEL_TEXTO}
          </a>
        </header>

        {/* Palabra gigante detrás (estilo estatua) */}
        <p
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[14%] -z-10 select-none text-center font-[family-name:var(--font-cormorant)] font-medium uppercase leading-none tracking-[0.04em] text-transparent [-webkit-text-stroke:1px_rgba(212,180,131,0.35)] text-[clamp(64px,17vw,250px)]"
        >
          Precisión
        </p>

        {/* La fresadora, sin fondo: se funde con el negro */}
        <div className="relative z-0 mx-auto mt-2 w-[min(88vw,520px)] flex-1">
          <div className="relative mx-auto aspect-[576/760] w-full [mask-image:radial-gradient(ellipse_at_center,#000_45%,transparent_72%)]">
            <video
              className="h-full w-full object-cover"
              src="/valoracion/fresado.mp4"
              poster="/valoracion/fresado.jpg"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="Fresadora del consultorio tallando una pieza dental en un bloque de zirconia"
            />
          </div>
        </div>

        {/* Mensaje corto */}
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 pb-12 text-center md:px-12 md:pb-16">
          <p className={`mb-3 text-[15px] font-medium uppercase tracking-[0.18em] ${ORO}`}>Durango, Dgo.</p>
          <h1 className="text-balance text-[clamp(40px,6.5vw,88px)] font-normal leading-[1.02] text-white">
            {tema.titulo}
          </h1>
          <p className="mx-auto mt-4 max-w-[560px] text-[20px] leading-[1.5] text-white/90">
            Diseñados y fabricados aquí, por el{" "}
            <span className={ORO}>Dr. Felipe Ramos</span>.
          </p>
          <div className="mt-8">
            <Botones wa={tema.wa} centrado />
          </div>
          <p className="mt-4 text-[16px] text-white/75">
            La valoración tiene costo · 6 meses sin intereses con tarjetas participantes
          </p>
        </div>
      </section>

      {/* ── 2. Así trabajamos: tres paneles ── */}
      <section className="relative px-6 py-24 md:px-12 md:py-32">
        <Titulo eyebrow="Así trabajamos">
          Todo el proceso, <span className={ORO}>en un solo lugar</span>
        </Titulo>
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-5 md:grid-cols-3">
          {PROCESO.map((p) => (
            <article
              key={p.n}
              className="group relative aspect-[4/3] min-w-0 md:aspect-[4/5] overflow-hidden border border-white/10 transition-colors duration-500 hover:border-[#d4b483]/70"
            >
              <Image
                src={p.img}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className={`object-cover ${p.pos} transition-transform duration-700 group-hover:scale-105`}
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7">
                <p className={`text-[44px] font-semibold leading-none ${ORO}`}>{p.n}</p>
                <h3 className="mt-3 text-[28px] font-semibold text-white">{p.titulo}</h3>
                <p className="mt-1 text-[18px] text-white/85">{p.nota}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 3. El doctor ── */}
      <section className="relative isolate overflow-hidden border-y border-white/[0.08] py-24 md:py-32">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_50%,rgba(212,180,131,0.12),transparent_60%)]"
        />
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-12 px-6 md:grid-cols-2 md:gap-16 md:px-12">
          <div className="relative mx-auto aspect-[955/1600] w-full max-w-[420px] [mask-image:linear-gradient(to_bottom,#000_70%,transparent),linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)] [mask-composite:intersect]">
            <Image
              src="/valoracion/doctor.jpg"
              alt="El Dr. Felipe Ramos atendiendo a un paciente en su consultorio"
              fill
              sizes="(min-width: 768px) 420px, 90vw"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 text-center md:text-left">
            <p className={`text-[15px] font-medium uppercase tracking-[0.18em] ${ORO}`}>El doctor</p>
            <p className="mt-4 flex items-baseline justify-center gap-3 md:justify-start">
              <span className={`font-[family-name:var(--font-cormorant)] text-[clamp(96px,14vw,168px)] font-medium leading-none ${ORO}`}>
                30+
              </span>
              <span className="text-[24px] leading-tight text-white">
                años
                <br />
                en Durango
              </span>
            </p>
            <h2 className="mt-4 text-[clamp(28px,3.6vw,44px)] font-normal leading-[1.15] text-white">
              Dr. Felipe de Jesús Ramos Sotelo
            </h2>
            <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {LOGROS.map(({ Icon, titulo, texto }) => (
                <li
                  key={titulo}
                  className="flex items-center gap-4 border border-white/10 bg-white/[0.03] p-5 text-left transition-colors duration-300 hover:border-[#d4b483]/60"
                >
                  <Icon size={36} weight="light" className={`shrink-0 ${ORO}`} aria-hidden />
                  <div className="min-w-0">
                    <p className="text-[19px] font-semibold text-white">{titulo}</p>
                    <p className="text-[17px] text-white/85">{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── 4. Tecnología ── */}
      <section className="px-6 py-24 md:px-12 md:py-32">
        <Titulo eyebrow="Tecnología">
          Equipo de <span className={ORO}>primer nivel</span>
        </Titulo>
        <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-4 md:grid-cols-4">
          {EQUIPO.map((e) => (
            <figure
              key={e.nombre}
              className="group relative aspect-square min-w-0 overflow-hidden border border-white/10 transition-colors duration-500 hover:border-[#d4b483]/70"
            >
              <Image
                src={e.img}
                alt=""
                fill
                sizes="(min-width: 768px) 25vw, 50vw"
                className={`object-cover ${e.pos} transition-transform duration-700 group-hover:scale-105`}
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-4 text-[18px] font-semibold text-white md:text-[20px]">
                <span aria-hidden className="mb-2 block h-px w-8 bg-[#d4b483]" />
                {e.nombre}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── 5. Dónde estamos ── */}
      <section className="border-t border-white/[0.08] px-6 py-24 md:px-12">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 md:grid-cols-2">
          <div className="relative aspect-[4/3] w-full min-w-0 overflow-hidden border border-white/10">
            <Image
              src="/valoracion/consultorio.jpg"
              alt="Recepción del consultorio"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 space-y-6">
            <p className={`text-[15px] font-medium uppercase tracking-[0.18em] ${ORO}`}>Dónde estamos</p>
            <p className="flex gap-4 text-[20px] leading-[1.5] text-white">
              <MapPinIcon size={28} weight="light" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
              <span>
                Prol. Gómez Palacio 501 Pte., Zona Centro.
                <br />
                <span className="text-white/80">Edificio de Central Médica Santa Ana · Estacionamiento gratis</span>
              </span>
            </p>
            <p className="flex gap-4 text-[20px] leading-[1.5] text-white">
              <ClockIcon size={28} weight="light" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
              <span>
                Lun a Vie: 10 a 2 y 4 a 8
                <br />
                Sábado: 10 a 2
              </span>
            </p>
            <a
              href={MAPA}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-block text-[19px] font-semibold underline underline-offset-4 ${ORO}`}
            >
              Ver en Google Maps
            </a>
          </div>
        </div>
      </section>

      {/* ── 6. Cierre ── */}
      <section className="relative isolate overflow-hidden border-t border-white/[0.08] px-6 py-28 text-center md:py-36">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(212,180,131,0.14),transparent_65%)]"
        />
        <h2 className="text-balance text-[clamp(36px,5.5vw,72px)] font-normal leading-[1.05] text-white">
          ¿Agendamos su <span className={ORO}>valoración</span>?
        </h2>
        <div className="mt-10">
          <Botones wa={tema.wa} centrado />
        </div>
      </section>

      <footer className="border-t border-white/[0.08]">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-6 py-10 text-[16px] leading-[1.6] text-white/80 md:flex-row md:items-center md:justify-between md:px-12">
          <p>Dr. Felipe de Jesús Ramos Sotelo · Cirujano Dentista (UJED) · Cédula Profesional 2867590</p>
          <div className="flex gap-6 underline underline-offset-4">
            <Link href="/aviso-legal" className="hover:text-white">
              Aviso legal
            </Link>
            <Link href="/privacidad" className="hover:text-white">
              Privacidad
            </Link>
          </div>
        </div>
      </footer>

      {/* Barra fija en celular */}
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 border-t border-white/[0.1] bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <a
          href={waConsultorio(tema.wa)}
          className="flex min-h-[62px] items-center justify-center gap-2 bg-[#d4b483] text-[18px] font-semibold text-black"
        >
          <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
          WhatsApp
        </a>
        <a href={TEL} className="flex min-h-[62px] items-center justify-center gap-2 text-[18px] font-medium text-white">
          <PhoneIcon size={22} weight="bold" aria-hidden />
          Llamar
        </a>
      </div>
    </div>
  );
}
