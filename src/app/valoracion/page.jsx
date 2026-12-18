import Image from "next/image";
import Link from "next/link";
import { WhatsappLogoIcon, PhoneIcon, MapPinIcon, ClockIcon, CarIcon } from "@phosphor-icons/react/dist/ssr";
import { WHATSAPP_CONSULTORIO, waConsultorio } from "@/lib/consultorio";
import VideoFresado from "./video-fresado";
import Trayectoria from "./trayectoria";

/**
 * Página de los anuncios de Google. Cada grupo manda su tema:
 *   /valoracion?tema=implantes · /valoracion?tema=coronas · /valoracion (general)
 * Acomodo tomado de las referencias de Jesús (2026-12-18): encabezado con botón fijo,
 * palabra gigante detrás de la fresadora, columnas a los lados, piezas sobre un arco,
 * pestañas de trayectoria con foto dorada y foto grande del doctor con el cierre.
 * Letra grande (pacientes mayores) y "Agendar" siempre a la vista.
 * Reglas: sin precios de tratamientos, sin promesas ni plazos, nunca "especialista", cédula al pie.
 */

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
    titulo: "Su sonrisa, hecha aquí",
    wa: "Hola, quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
};

const MAPA = "https://g.page/r/Cetfn6-lbzR1EBM";
const TEL = `tel:+${WHATSAPP_CONSULTORIO}`;
const TEL_TEXTO = WHATSAPP_CONSULTORIO.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
const ORO = "text-[#d4b483]";

const PASOS = [
  { n: "01", nombre: "Escaneo 3D", img: "/valoracion/escaneo.jpg", pos: "object-[70%_center]" },
  { n: "02", nombre: "Diseño", img: "/valoracion/diseno.jpg", pos: "object-center" },
  { n: "03", nombre: "Laboratorio", img: "/valoracion/impresion.jpg", pos: "object-center" },
];

const EQUIPO = [
  { nombre: "Escáner TRIOS 5", nota: "Sin pastas", img: "/valoracion/trios.jpg" },
  { nombre: "Fresadora", nota: "Talla su pieza", img: "/valoracion/fresadora.jpg" },
  { nombre: "Impresión 3D", nota: "Modelos exactos", img: "/valoracion/impresion.jpg" },
];

function BotonAgendar({ wa, grande = false, className = "" }) {
  return (
    <a
      href={waConsultorio(wa)}
      className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap bg-[#d4b483] font-semibold text-black transition-colors duration-300 hover:bg-[#e6c99a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
        grande ? "min-h-[60px] px-7 text-[19px]" : "min-h-[46px] px-5 text-[16px]"
      } ${className}`}
    >
      <WhatsappLogoIcon size={grande ? 24 : 20} weight="bold" aria-hidden />
      Agendar mi valoración
    </a>
  );
}

function BotonLlamar({ className = "" }) {
  return (
    <a
      href={TEL}
      className={`inline-flex min-h-[60px] items-center justify-center gap-2.5 whitespace-nowrap border-2 border-white/70 px-7 text-[19px] font-medium text-white transition-colors duration-300 hover:border-[#d4b483] hover:text-[#d4b483] ${className}`}
    >
      <PhoneIcon size={22} weight="bold" aria-hidden />
      Llamar {TEL_TEXTO}
    </a>
  );
}

function Etiqueta({ children, className = "" }) {
  return <p className={`text-[15px] font-semibold uppercase tracking-[0.16em] ${ORO} ${className}`}>{children}</p>;
}

export default async function ValoracionPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const tema = TEMAS[sp.tema] || TEMAS.general;

  return (
    <div className="overflow-x-clip pb-[72px] md:pb-0">
      {/* ── Encabezado fijo: "Agendar" siempre a la vista ── */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-black/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-[1320px] items-center justify-between gap-4 px-5 md:px-10">
          <p className="font-[family-name:var(--font-cormorant)] text-[25px] font-semibold italic text-white">Dr. Felipe Ramos</p>
          <nav aria-label="Secciones" className="hidden items-center gap-8 text-[16px] text-white/85 lg:flex">
            <a href="#proceso" className="hover:text-white">Proceso</a>
            <a href="#tecnologia" className="hover:text-white">Tecnología</a>
            <a href="#doctor" className="hover:text-white">El doctor</a>
            <a href="#ubicacion" className="hover:text-white">Ubicación</a>
          </nav>
          <div className="flex items-center gap-4">
            <a href={TEL} className="hidden items-center gap-2 text-[16px] text-white/90 hover:text-[#d4b483] md:inline-flex">
              <PhoneIcon size={18} weight="bold" aria-hidden />
              {TEL_TEXTO}
            </a>
            <span className="hidden md:block">
              <BotonAgendar wa={tema.wa} />
            </span>
          </div>
        </div>
      </header>

      {/* ── 1. Portada: palabra gigante detrás de la fresadora ── */}
      <section className="relative isolate overflow-hidden pt-[68px]">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(ellipse_at_50%_35%,rgba(212,180,131,0.16),transparent_60%)]" />

        {/* Rótulos verticales (como la referencia) */}
        <p aria-hidden className="absolute left-5 top-1/2 hidden -translate-y-1/2 -rotate-90 text-[14px] font-semibold uppercase tracking-[0.2em] text-white/50 xl:block">
          Durango, Dgo.
        </p>
        <p aria-hidden className="absolute right-5 top-1/2 hidden -translate-y-1/2 rotate-90 text-[14px] font-semibold uppercase tracking-[0.2em] text-white/50 xl:block">
          Odontología digital
        </p>

        <div className="relative mx-auto max-w-[1320px] px-5 md:px-10">
          <Etiqueta className="pt-6 text-center md:pt-10">Diseñado y fabricado en Durango</Etiqueta>

          {/* Palabra gigante, sólida y legible */}
          <h2
            aria-hidden
            className="mt-2 select-none text-center font-[family-name:var(--font-cormorant)] font-bold uppercase leading-[0.85] tracking-[0.02em] text-[clamp(58px,15vw,230px)] bg-gradient-to-b from-[#fbf6ec] via-[#d9c29a] to-[#8a6d43] bg-clip-text text-transparent"
          >
            Precisión
          </h2>

          {/* Fresadora delante de la palabra */}
          <div className="relative z-10 mx-auto -mt-[7vw] w-[min(78vw,440px)] md:-mt-[5.5vw]">
            <VideoFresado className="aspect-[9/10] w-full [mask-image:radial-gradient(ellipse_at_center,#000_48%,transparent_71%)]" />
          </div>

          {/* Tres columnas: texto + botón · (fresadora arriba) · pasos */}
          <div className="relative z-20 -mt-[18%] grid grid-cols-1 items-end gap-8 pb-14 md:-mt-[22%] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:pb-20 lg:-mt-[26%]">
            <div className="min-w-0 text-center md:max-w-[400px] md:text-left">
              <h1 className="text-[clamp(36px,4.6vw,54px)] font-semibold leading-[1.05] text-white">{tema.titulo}</h1>
              <p className="mt-3 text-[19px] leading-[1.5] text-white/90">
                Con el <span className={`font-semibold ${ORO}`}>Dr. Felipe Ramos</span>, 30+ años de experiencia.
              </p>
              <div className="mt-6 flex justify-center md:justify-start">
                <BotonAgendar wa={tema.wa} grande />
              </div>
              <p className="mt-3 text-[16px] text-white/75">La valoración tiene costo · 6 MSI con tarjetas participantes</p>
            </div>

            <div id="proceso" className="min-w-0 scroll-mt-24 md:justify-self-end">
              <Etiqueta className="mb-3 text-center md:text-right">Así trabajamos</Etiqueta>
              <ul className="grid grid-cols-3 gap-3">
                {PASOS.map((p) => (
                  <li key={p.n} className="min-w-0 overflow-hidden border border-white/15 bg-black/60">
                    <div className="relative aspect-[3/4] w-full md:w-[120px]">
                      <Image src={p.img} alt="" fill sizes="(min-width: 768px) 120px, 30vw" className={`object-cover ${p.pos}`} />
                    </div>
                    <p className="px-2 py-2 text-center text-[15px] font-semibold leading-tight text-white">
                      <span className={`block ${ORO}`}>{p.n}</span>
                      {p.nombre}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Tecnología: piezas sobre un arco ── */}
      <section id="tecnologia" className="relative scroll-mt-20 overflow-hidden py-20 md:py-28">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <Etiqueta className="text-center">Tecnología</Etiqueta>
          <h2 className="mt-3 text-center font-[family-name:var(--font-cormorant)] text-[clamp(40px,5.5vw,72px)] font-semibold leading-[1.05] text-white">
            Equipo de <span className={ORO}>primer nivel</span>
          </h2>

          <div className="relative mt-14">
            {/* el arco */}
            <div aria-hidden className="absolute inset-x-[-10%] top-[38%] h-[60%] rounded-[50%] border-t border-[#d4b483]/40" />
            <ul className="relative grid grid-cols-3 items-end gap-3 md:gap-10">
              {EQUIPO.map((e, i) => (
                <li key={e.nombre} className={`min-w-0 text-center ${i === 1 ? "" : "translate-y-6 md:translate-y-12"}`}>
                  <div className={`relative mx-auto aspect-square w-full [mask-image:radial-gradient(circle_at_center,#000_50%,transparent_70%)] ${i === 1 ? "max-w-[300px]" : "max-w-[240px]"}`}>
                    <Image src={e.img} alt="" fill sizes="(min-width: 768px) 300px, 33vw" className="object-cover" />
                  </div>
                  <p className="mt-2 text-[17px] font-semibold text-white md:text-[22px]">{e.nombre}</p>
                  <p className={`text-[15px] font-medium md:text-[17px] ${ORO}`}>{e.nota}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── 3. Trayectoria: pestañas con foto dorada ── */}
      <section id="doctor" className="scroll-mt-20 border-t border-white/[0.08] px-5 py-20 md:px-10 md:py-28">
        <h2 className="text-center font-[family-name:var(--font-cormorant)] text-[clamp(40px,5.5vw,72px)] font-semibold leading-[1.05] text-white">
          Su <span className={ORO}>trayectoria</span>
        </h2>
        <div className="mt-10">
          <Trayectoria />
        </div>
      </section>

      {/* ── 4. Foto grande del doctor + cierre ── */}
      <section className="relative isolate overflow-hidden border-t border-white/[0.08]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center md:grid-cols-2">
          <div className="relative aspect-[4/5] w-full min-w-0 md:aspect-auto md:h-[720px] [mask-image:linear-gradient(to_right,#000_60%,transparent),linear-gradient(to_bottom,transparent,#000_15%,#000_80%,transparent)] [mask-composite:intersect]">
            <Image
              src="/valoracion/escaneo.jpg"
              alt="El Dr. Felipe Ramos revisando el escaneo 3D de un paciente"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-[75%_center]"
            />
          </div>
          <div className="relative z-10 min-w-0 px-5 pb-20 text-center md:px-10 md:py-20 md:text-right">
            <h2 className="font-[family-name:var(--font-cormorant)] text-[clamp(44px,6vw,80px)] font-semibold leading-[1.02] text-white">
              Su caso,
              <br />
              <span className={ORO}>en buenas manos</span>
            </h2>
            <p className="mt-6 text-[20px] leading-[1.55] text-white/90 md:ml-auto md:max-w-[460px]">
              En su valoración el doctor revisa su boca con escáner 3D y radiografía digital, y le explica en pantalla qué opciones tiene.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 md:items-end">
              <BotonAgendar wa={tema.wa} grande />
              <BotonLlamar />
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Ubicación ── */}
      <section id="ubicacion" className="scroll-mt-20 border-t border-white/[0.08] px-5 py-16 md:px-10">
        <div className="mx-auto grid max-w-[1100px] grid-cols-1 gap-8 text-[19px] leading-[1.5] text-white sm:grid-cols-3">
          <p className="flex gap-3">
            <MapPinIcon size={28} weight="light" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
            <span>
              Prol. Gómez Palacio 501 Pte., Zona Centro
              <br />
              <a href={MAPA} target="_blank" rel="noopener noreferrer" className={`font-semibold underline underline-offset-4 ${ORO}`}>
                Ver en Google Maps
              </a>
            </span>
          </p>
          <p className="flex gap-3">
            <ClockIcon size={28} weight="light" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
            <span>
              Lun a Vie: 10 a 2 y 4 a 8
              <br />
              Sábado: 10 a 2
            </span>
          </p>
          <p className="flex gap-3">
            <CarIcon size={28} weight="light" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
            <span>
              Estacionamiento gratis
              <br />
              <span className="text-white/80">Edificio de Central Médica Santa Ana</span>
            </span>
          </p>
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
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-[1fr_auto] border-t border-white/[0.1] bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <a
          href={waConsultorio(tema.wa)}
          className="flex min-h-[64px] items-center justify-center gap-2 bg-[#d4b483] text-[19px] font-semibold text-black"
        >
          <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
          Agendar mi valoración
        </a>
        <a href={TEL} aria-label={`Llamar al ${TEL_TEXTO}`} className="flex min-h-[64px] items-center justify-center gap-2 px-6 text-[18px] font-medium text-white">
          <PhoneIcon size={24} weight="bold" aria-hidden />
          Llamar
        </a>
      </div>
    </div>
  );
}
