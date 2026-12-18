import Image from "next/image";
import Link from "next/link";
import {
  WhatsappLogoIcon,
  PhoneIcon,
  CertificateIcon,
  FactoryIcon,
  ScanIcon,
  MapPinIcon,
  ClockIcon,
  CarIcon,
} from "@phosphor-icons/react/dist/ssr";
import { WHATSAPP_CONSULTORIO, waConsultorio } from "@/lib/consultorio";

/**
 * Página de los anuncios de Google. Cada grupo de anuncios manda su tema:
 *   /valoracion?tema=implantes · /valoracion?tema=coronas · /valoracion (general)
 * Reglas: sin precios de tratamientos, sin promesas de resultados ni de plazos,
 * nunca "especialista", nombre + cédula al pie.
 */

const TEXTO_BASE = "Hola, quiero agendar mi valoración con el Dr. Felipe Ramos";

const TEMAS = {
  implantes: {
    titulo: "Implantes dentales",
    sub: "¿Le falta uno o más dientes? El Dr. Felipe Ramos revisa su caso con escáner 3D y radiografía digital, y le explica en pantalla qué opciones tiene.",
    wa: "Hola, me interesan los implantes y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  coronas: {
    titulo: "Coronas y prótesis",
    sub: "Coronas, puentes y prótesis diseñadas en computadora y fabricadas en nuestro propio laboratorio, a la medida de su boca.",
    wa: "Hola, me interesan las coronas o prótesis y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  general: {
    titulo: "Su dentista",
    sub: "Implantes, coronas, carillas y prótesis con el Dr. Felipe Ramos: más de 30 años de experiencia, escáner 3D y laboratorio propio.",
    wa: TEXTO_BASE,
  },
};

const MAPA = "https://g.page/r/Cetfn6-lbzR1EBM";
const TEL = `tel:+${WHATSAPP_CONSULTORIO}`;
const TEL_TEXTO = WHATSAPP_CONSULTORIO.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");

const PASOS = [
  {
    n: "01",
    titulo: "Escaneo 3D, sin pastas",
    texto: "Con el escáner TRIOS 5 se toma una copia exacta de sus dientes en minutos.",
  },
  {
    n: "02",
    titulo: "Radiografía digital y revisión",
    texto: "El doctor le muestra en pantalla cómo está su boca y qué opciones tiene.",
  },
  {
    n: "03",
    titulo: "Su plan por escrito",
    texto: "Sale con su plan y presupuesto a su medida. Puede pagar a 6 meses sin intereses con tarjetas participantes.",
  },
];

const RAZONES = [
  {
    Icon: CertificateIcon,
    titulo: "Más de 30 años",
    texto: "Autor del libro El Arte de Hacer Dientes y fundador de la licenciatura en Médico Cirujano Odontólogo de la UNES.",
  },
  {
    Icon: FactoryIcon,
    titulo: "Laboratorio propio",
    texto: "Sus coronas y prótesis se diseñan y fabrican aquí mismo: más precisión y menos vueltas.",
  },
  {
    Icon: ScanIcon,
    titulo: "Flujo 100% digital",
    texto: "Escáner TRIOS 5, diseño en computadora con exocad, fresadora e impresión 3D.",
  },
];

const ETIQUETA = "mb-5 text-[11px] font-light uppercase tracking-[0.28em] text-[#b89968]";

function Botones({ wa, centrado = false }) {
  return (
    <div className={`flex flex-wrap gap-3 ${centrado ? "justify-center" : ""}`}>
      <a
        href={waConsultorio(wa)}
        className="inline-flex min-h-[56px] items-center gap-3 bg-[#f5f1ea] px-7 py-4 text-[15px] font-medium tracking-[0.02em] text-black transition-colors duration-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b89968]"
      >
        <WhatsappLogoIcon size={22} weight="light" aria-hidden />
        Escribir por WhatsApp
      </a>
      <a
        href={TEL}
        className="inline-flex min-h-[56px] items-center gap-3 border border-white/25 px-7 py-4 text-[15px] font-light tracking-[0.02em] text-[#f5f1ea] transition-colors duration-300 hover:border-[#b89968] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b89968]"
      >
        <PhoneIcon size={20} weight="light" aria-hidden />
        Llamar {TEL_TEXTO}
      </a>
    </div>
  );
}

function Lineas() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-6 hidden w-px bg-white/[0.08] sm:block md:left-10" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-6 hidden w-px bg-white/[0.08] sm:block md:right-10" />
    </>
  );
}

export default async function ValoracionPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const tema = TEMAS[sp.tema] || TEMAS.general;

  return (
    <div className="pb-24 md:pb-0">
      {/* Encabezado sin menú: nada que lo saque de la página */}
      <header className="relative border-b border-white/[0.08]">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-8 py-5 md:px-12">
          <p className="font-[family-name:var(--font-cormorant)] text-[22px] font-light italic text-[#f5f1ea]">
            Dr. Felipe Ramos
          </p>
          <a
            href={TEL}
            className="hidden items-center gap-2 text-[13px] font-light tracking-[0.04em] text-white/70 transition-colors hover:text-[#f5f1ea] sm:inline-flex"
          >
            <PhoneIcon size={16} weight="light" aria-hidden />
            {TEL_TEXTO}
          </a>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <Lineas />
          <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-12 px-8 py-16 md:grid-cols-[1.05fr_0.95fr] md:gap-16 md:px-12 md:py-24">
            <div className="min-w-0">
              <p className={ETIQUETA}>Cirujano Dentista · Durango, Dgo.</p>
              <h1 className="text-balance font-light leading-[1.02] tracking-[-0.012em] text-[clamp(40px,6.4vw,84px)] text-[#f5f1ea]">
                {tema.titulo}
                <br />
                <em className="font-[family-name:var(--font-cormorant)] font-light italic text-[#b89968]">
                  en Durango
                </em>
              </h1>
              <p className="mt-8 max-w-[520px] text-[16px] font-light leading-[1.7] text-white/70">{tema.sub}</p>
              <div className="mt-10">
                <Botones wa={tema.wa} />
              </div>
              <p className="mt-5 text-[13px] font-light text-white/50">
                La valoración tiene costo · 6 meses sin intereses con tarjetas participantes
              </p>
            </div>

            <div className="relative aspect-[4/3] w-full max-w-full overflow-hidden border border-white/[0.08]">
              <Image
                src="/images/docscanner.jpg"
                alt="El Dr. Felipe Ramos escaneando los dientes de una paciente con el escáner intraoral 3D"
                fill
                priority
                sizes="(min-width: 768px) 45vw, 100vw"
                className="object-cover object-[70%_center]"
              />
            </div>
          </div>

          {/* Franja de confianza */}
          <div className="relative mx-auto w-full max-w-[1280px] px-8 pb-16 md:px-12">
            <ul className="flex flex-col gap-y-2 border-t border-white/[0.1] pt-8 text-[12px] font-light tracking-[0.04em] text-white/60 md:flex-row md:flex-wrap md:items-center md:gap-y-0">
              <li>30+ años en Durango</li>
              <li aria-hidden className="hidden text-[#b89968] md:mx-4 md:inline">·</li>
              <li>
                Autor de{" "}
                <em className="font-[family-name:var(--font-cormorant)] text-[14px] italic text-white/80">
                  El Arte de Hacer Dientes
                </em>
              </li>
              <li aria-hidden className="hidden text-[#b89968] md:mx-4 md:inline">·</li>
              <li>Fundador de Odontología en la UNES</li>
              <li aria-hidden className="hidden text-[#b89968] md:mx-4 md:inline">·</li>
              <li>5.0 ★ en Google</li>
            </ul>
          </div>
        </section>

        {/* Su primera cita */}
        <section className="relative isolate border-t border-white/[0.08]">
          <Lineas />
          <div className="relative mx-auto w-full max-w-[1280px] px-8 py-20 md:px-12 md:py-28">
            <p className={ETIQUETA}>Su primera cita</p>
            <h2 className="max-w-[720px] text-balance text-[clamp(30px,4vw,52px)] font-light leading-[1.1] text-[#f5f1ea]">
              Una valoración para entender{" "}
              <em className="font-[family-name:var(--font-cormorant)] italic">su caso</em>
            </h2>
            <ol className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
              {PASOS.map((p) => (
                <li key={p.n} className="min-w-0 border-t border-white/[0.12] pt-6">
                  <span className="font-[family-name:var(--font-cormorant)] text-[44px] font-light leading-none text-[#b89968]">
                    {p.n}
                  </span>
                  <h3 className="mt-4 text-[18px] font-normal text-[#f5f1ea]">{p.titulo}</h3>
                  <p className="mt-3 text-[15px] font-light leading-[1.7] text-white/65">{p.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Por qué */}
        <section className="relative isolate border-t border-white/[0.08]">
          <Lineas />
          <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-14 px-8 py-20 md:grid-cols-[0.9fr_1.1fr] md:gap-20 md:px-12 md:py-28">
            <div className="relative aspect-[3/4] w-full max-w-full overflow-hidden border border-white/[0.08] md:max-w-[440px]">
              <Image
                src="/images/fresadora.jpeg"
                alt="Fresadora del laboratorio propio del consultorio"
                fill
                sizes="(min-width: 768px) 35vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className={ETIQUETA}>Por qué con el Dr. Felipe</p>
              <h2 className="text-balance text-[clamp(30px,4vw,52px)] font-light leading-[1.1] text-[#f5f1ea]">
                Experiencia, tecnología y{" "}
                <em className="font-[family-name:var(--font-cormorant)] italic">laboratorio propio</em>
              </h2>
              <ul className="mt-12 flex flex-col gap-10">
                {RAZONES.map(({ Icon, titulo, texto }) => (
                  <li key={titulo} className="flex gap-5">
                    <Icon size={30} weight="thin" className="mt-1 shrink-0 text-[#b89968]" aria-hidden />
                    <div className="min-w-0">
                      <h3 className="text-[18px] font-normal text-[#f5f1ea]">{titulo}</h3>
                      <p className="mt-2 text-[15px] font-light leading-[1.7] text-white/65">{texto}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Ubicación y horario */}
        <section className="relative isolate border-t border-white/[0.08]">
          <Lineas />
          <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-10 px-8 py-20 md:grid-cols-3 md:px-12">
            <div>
              <p className={ETIQUETA}>Ubicación</p>
              <p className="flex gap-3 text-[15px] font-light leading-[1.7] text-white/75">
                <MapPinIcon size={20} weight="light" className="mt-0.5 shrink-0 text-[#b89968]" aria-hidden />
                <span>
                  Prol. Gómez Palacio 501 Pte., Zona Centro, Durango. Dentro del edificio de Central Médica Santa Ana.
                </span>
              </p>
              <a
                href={MAPA}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block text-[13px] font-light tracking-[0.04em] text-[#b89968] underline-offset-4 hover:underline"
              >
                Ver en Google Maps
              </a>
            </div>
            <div>
              <p className={ETIQUETA}>Horario</p>
              <p className="flex gap-3 text-[15px] font-light leading-[1.7] text-white/75">
                <ClockIcon size={20} weight="light" className="mt-0.5 shrink-0 text-[#b89968]" aria-hidden />
                <span>
                  Lunes a viernes: 10:00 a 14:00 y 16:00 a 20:00
                  <br />
                  Sábado: 10:00 a 14:00
                </span>
              </p>
            </div>
            <div>
              <p className={ETIQUETA}>Llegar</p>
              <p className="flex gap-3 text-[15px] font-light leading-[1.7] text-white/75">
                <CarIcon size={20} weight="light" className="mt-0.5 shrink-0 text-[#b89968]" aria-hidden />
                <span>Estacionamiento gratuito. Atendemos a partir de 18 años.</span>
              </p>
            </div>
          </div>
        </section>

        {/* Cierre */}
        <section className="relative isolate border-t border-white/[0.08]">
          <Lineas />
          <div className="relative mx-auto w-full max-w-[1280px] px-8 py-24 text-center md:px-12 md:py-32">
            <h2 className="text-balance text-[clamp(32px,4.6vw,60px)] font-light leading-[1.08] text-[#f5f1ea]">
              ¿Agendamos su{" "}
              <em className="font-[family-name:var(--font-cormorant)] italic text-[#b89968]">valoración</em>?
            </h2>
            <p className="mx-auto mt-6 max-w-[460px] text-[15px] font-light leading-[1.7] text-white/65">
              Escríbanos qué le gustaría resolver y le apartamos un horario.
            </p>
            <div className="mt-10">
              <Botones wa={tema.wa} centrado />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.08]">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-4 px-8 py-10 text-[12px] font-light leading-[1.7] text-white/50 md:flex-row md:items-center md:justify-between md:px-12">
          <p>
            Dr. Felipe de Jesús Ramos Sotelo · Cirujano Dentista (UJED) · Cédula Profesional 2867590
          </p>
          <div className="flex gap-6 uppercase tracking-[0.16em]">
            <Link href="/aviso-legal" className="hover:text-[#f5f1ea]">
              Aviso legal
            </Link>
            <Link href="/privacidad" className="hover:text-[#f5f1ea]">
              Privacidad
            </Link>
          </div>
        </div>
      </footer>

      {/* Barra fija en celular */}
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 border-t border-white/[0.1] bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <a
          href={waConsultorio(tema.wa)}
          className="flex min-h-[60px] items-center justify-center gap-2 bg-[#f5f1ea] text-[15px] font-medium text-black"
        >
          <WhatsappLogoIcon size={22} weight="light" aria-hidden />
          WhatsApp
        </a>
        <a href={TEL} className="flex min-h-[60px] items-center justify-center gap-2 text-[15px] font-light text-[#f5f1ea]">
          <PhoneIcon size={20} weight="light" aria-hidden />
          Llamar
        </a>
      </div>
    </div>
  );
}
