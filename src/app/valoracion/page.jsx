import Image from "next/image";
import Link from "next/link";
import AntesDespues from "./antes-despues";
import Formulario, { BarraFija } from "./formulario";
import Implante from "./implante";
import Carillas from "./carillas";
import Profundidad from "./profundidad";
import Seguimiento from "./seguimiento";
import {
  CalendarCheckIcon,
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
import { WHATSAPP_CONSULTORIO } from "@/lib/consultorio";

/**
 * Página de los anuncios de Google. Cada grupo manda su tema:
 *   /valoracion?tema=implantes · /valoracion?tema=coronas · ?tema=carillas · /valoracion (general)
 * Dirección de Jesús (2026-12-18), con sus referencias (página "estoicismo" y God of War):
 * el doctor recortado al centro y alrededor su trabajo (fresadora, consultorio, escáner,
 * sonrisas) oscurecido; palabra clave gigante detrás; secciones tipo collage con recortes
 * que salen del marco; una sola tipografía; "Agendar" siempre a la vista; letra grande.
 * Colores: base negra y blanca; azul oscuro (el del uniforme) SÓLO en botones y recuadro de pagos;
 * dorado sólo en acentos: números, iconos, etiquetas y "6 meses sin intereses".
 * Reglas: sin precios de tratamientos, sin promesas ni plazos, nunca "especialista", cédula al pie.
 */

const TEMAS = {
  implantes: {
    clave: ["Implantes", "dentales"],
    titulo: "Implantes dentales en Durango",
    wa: "Hola, me interesan los implantes y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  coronas: {
    clave: ["Coronas", "dentales"],
    titulo: "Coronas y prótesis dentales en Durango",
    wa: "Hola, me interesan las coronas o prótesis y quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
  carillas: {
    clave: ["Carillas", "dentales"],
    titulo: "Carillas y diseño de sonrisa en Durango",
    wa: "Hola, me interesan las carillas o el diseño de sonrisa y quiero agendar mi valoración con el Dr. Felipe Ramos",
    busca: "estetica", // así se llama en el CRM
  },
  general: {
    clave: ["Dentista"],
    titulo: "Dentista en Durango",
    wa: "Hola, quiero agendar mi valoración con el Dr. Felipe Ramos",
  },
};

const MAPA = "https://g.page/r/Cetfn6-lbzR1EBM";
const MAPA_EMBEBIDO = "https://www.google.com/maps?cid=8445497958633267179&hl=es-419&z=17&output=embed"; // misma ficha
const TEL = `tel:+${WHATSAPP_CONSULTORIO}`;
const TEL_TEXTO = WHATSAPP_CONSULTORIO.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
const ORO = "text-[#e0ab4a]"; // sólo acentos

const LOGROS = [
  { Icon: StarIcon, titulo: "30+ años", texto: "atendiendo pacientes en Durango" },
  { Icon: BookOpenIcon, titulo: "Autor", texto: "del libro El Arte de Hacer Dientes" },
  { Icon: GraduationCapIcon, titulo: "Fundador", texto: "de la licenciatura en Odontología de la UNES" },
  { Icon: MicrophoneStageIcon, titulo: "Conferencista", texto: "en México y en el extranjero" },
];

// Casos reales, pareja confirmada por Jesús (2026-12-21). El doctor debe confirmar qué se hizo en cada uno.
const CASOS = {
  b: { ancho: 1200, alto: 546, titulo: "Dientes desgastados y separados", texto: "Carillas de porcelana para recuperar forma, tamaño y color." },
  d: { ancho: 1200, alto: 546, titulo: "Dientes manchados y disparejos", texto: "Diseño de sonrisa: primero en la computadora, después en su boca." },
  e: { ancho: 1100, alto: 500, titulo: "Coronas viejas y un hueco", texto: "Dientes nuevos, parejos y del mismo color." },
  h: { ancho: 600, alto: 900, titulo: "Una sonrisa pensada para su cara", texto: "Carillas dentales diseñadas a la medida de la paciente: forma, tamaño y color." },
};

const PASOS = [
  ["Escaneo 3D", "Una copia exacta de sus dientes, sin pastas."],
  ["Diseño en computadora", "Su pieza se diseña a su medida."],
  ["Laboratorio propio", "Su pieza se talla aquí, en Durango."],
  ["Ajuste en el momento", "El doctor revisa y afina cada detalle con usted."],
];

function BotonAgendar({ chico = false }) {
  return (
    <a
      href="#agendar"
      className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap bg-[#173f85] font-semibold text-white transition-colors duration-300 hover:bg-[#1f4f9f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
        chico ? "min-h-[46px] px-5 text-[16px]" : "min-h-[64px] px-7 text-[20px]"
      }`}
    >
      <CalendarCheckIcon size={chico ? 20 : 25} weight="bold" aria-hidden />
      Agendar mi valoración
    </a>
  );
}

/** Botón y facilidad de pago como una sola pieza, del mismo tamaño (Jesús: el pago es la barrera principal). */
function AgendarConPagos() {
  return (
    <div className="inline-grid w-full max-w-[380px] border border-[#173f85]">
      <BotonAgendar />
      <div className="hidden min-h-[64px] items-center justify-center gap-3 bg-[#0b1426]/90 md:flex px-5 py-2.5 text-left">
        <CreditCardIcon size={32} weight="duotone" className={`shrink-0 ${ORO}`} aria-hidden />
        <p className="leading-tight">
          <span className={`block text-[20px] font-bold ${ORO}`}>6 meses sin intereses</span>
          <span className="block text-[16px] font-medium text-white/90">con tarjetas participantes</span>
        </p>
      </div>
    </div>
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

function Pie({ titulo, texto, grande = false }) {
  return (
    <figcaption className="mt-5 text-center md:text-left">
      <p className={`font-bold leading-tight text-white ${grande ? "text-[28px] md:text-[34px]" : "text-[25px]"}`}>{titulo}</p>
      <p className="mt-1 text-[19px] leading-[1.5] text-white/85">{texto}</p>
    </figcaption>
  );
}

// Con señal lenta la página se ve antes de estar lista. Si tocan "Agendar" en ese momento, se guarda el toque
// y formulario.jsx lo envía al terminar de cargar (antes se recargaba y se perdía lo escrito).
const ESPERA = `addEventListener("submit",function(e){if(!window.__valoracionLista){e.preventDefault();window.__valoracionToque=e.target;e.target.setAttribute("aria-busy","true")}},true)`;

const temaDe = (sp) => (Object.hasOwn(TEMAS, sp?.tema || "") ? sp.tema : "general");

export async function generateMetadata({ searchParams }) {
  return { title: { absolute: `${TEMAS[temaDe(await searchParams)].titulo} | Dr. Felipe Ramos` } };
}

export default async function ValoracionPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const clave = temaDe(sp);
  const tema = TEMAS[clave];
  const principal = sp.tema === "coronas" ? "e" : "b"; // el caso grande va con lo que buscó
  const ver = sp.mov === "1"; // sólo para revisar la animación en equipos con "reducir movimiento"

  return (
    <div className="overflow-x-clip pb-[122px] md:pb-0">
      <script dangerouslySetInnerHTML={{ __html: ESPERA }} />

      {/* ── Encabezado fijo: "Agendar" siempre a la vista ── */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#050506]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-[1320px] items-center justify-between gap-4 px-5 md:px-10">
          <p className="whitespace-nowrap text-[19px] font-bold tracking-[-0.01em] text-white">
            Dr. Felipe Ramos <span className="font-medium text-white/70">· Odontología</span>
          </p>
          <nav aria-label="Secciones" className="hidden items-center gap-6 whitespace-nowrap text-[16px] font-medium text-white/85 xl:flex">
            <a href="#trabajo" className="hover:text-white">Trabajos</a>
            <a href="#doctor" className="hover:text-white">El doctor</a>
            <a href="#ubicacion" className="hover:text-white">Ubicación</a>
          </nav>
          <div className="hidden items-center gap-5 md:flex">
            <a href={TEL} className="inline-flex items-center gap-2 whitespace-nowrap text-[16px] font-medium text-white/90 hover:text-white">
              <PhoneIcon size={18} weight="bold" aria-hidden />
              {TEL_TEXTO}
            </a>
            <BotonAgendar chico />
          </div>
        </div>
      </header>

      {/* ── 1. Portada: el doctor al centro, su trabajo alrededor ── */}
      <Seguimiento tema={clave} />
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[330px] md:pt-[440px] lg:min-h-[max(100svh,700px)] lg:pt-[68px]">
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
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,#050506_30%,rgba(5,5,6,0.75)_52%,transparent_72%)] lg:bg-[radial-gradient(ellipse_55%_60%_at_0%_100%,rgba(5,5,6,0.9),transparent),linear-gradient(to_top,#050506,transparent_45%)]" />

        {/* Palabra clave gigante detrás del doctor. Con dos palabras ("Implantes dentales") van en dos
            renglones; el tamaño también depende del alto para que los hombros no tapen el segundo. */}
        <p
          aria-hidden
          data-capa="0.2"
          className={`pointer-events-none absolute inset-x-0 -z-20 flex select-none flex-col items-center text-center font-extrabold uppercase leading-[0.92] tracking-[-0.03em] lg:-z-10 ${
            tema.clave.length > 1
              ? "top-[80px] text-[clamp(44px,14.4vw,96px)] md:text-[min(13vw,20svh,176px)]"
              : "top-[84px] text-[clamp(64px,16vw,230px)] md:top-[90px]"
          }`}
        >
          {tema.clave.map((palabra) => (
            <span
              key={palabra}
              className="bg-gradient-to-b from-white/70 via-white/30 to-white/0 bg-clip-text pr-[0.04em] text-transparent"
            >
              {palabra}
            </span>
          ))}
        </p>

        {/* El doctor */}
        <div className="pointer-events-none absolute left-1/2 top-[104px] -z-20 h-[540px] w-auto -translate-x-1/2 md:h-[640px] lg:bottom-0 lg:top-auto lg:-z-10 lg:h-[86%]">
          <div data-capa="-0.2" className="h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/valoracion/doctor-uniforme.webp"
            srcSet="/valoracion/doctor-uniforme-cel.webp 830w, /valoracion/doctor-uniforme.webp 1200w"
            sizes="(min-width: 768px) 600px, 415px"
            width={1200}
            height={1562}
            alt="Dr. Felipe de Jesús Ramos Sotelo"
            className="h-full w-auto max-w-none [mask-image:linear-gradient(to_bottom,#000_62%,transparent_92%)]"
            fetchPriority="high"
          />
          </div>
        </div>

        {/* Texto y botón */}
        <div className="relative mx-auto mt-auto grid w-full max-w-[1320px] grid-cols-1 items-end gap-5 px-4 pb-10 md:px-10 lg:grid-cols-[minmax(0,400px)_1fr_minmax(0,380px)] lg:gap-6 lg:pb-14">
          <div className="min-w-0 text-center lg:text-left">
            {/* En celular el título ya es la palabra gigante: aquí sólo una línea, para no repetirlo */}
            <h1 className="sr-only text-balance text-[clamp(31px,3.6vw,46px)] font-bold leading-[1.05] tracking-[-0.02em] text-white lg:not-sr-only">
              {tema.titulo}
            </h1>
            <p className="mt-3 hidden text-[19px] font-medium leading-[1.5] text-white/90 lg:block">
              Con el <span className="font-bold text-white">Dr. Felipe Ramos</span>. Más de 30 años diseñando y fabricando dientes aquí mismo.
            </p>
            <p className="text-[19px] font-semibold leading-snug text-white lg:hidden">En Durango · 30+ años · 5.0 en Google</p>
            <ul className="mt-7 hidden gap-6 lg:flex">
              {[
                ["5.0", "en Google"],
                ["30+", "años de experiencia"],
                ["Propio", "laboratorio"],
              ].map(([a, b]) => (
                <li key={a} className="border-l border-[#e0ab4a] pl-3">
                  <p className="text-[24px] font-bold leading-none text-white">{a}</p>
                  <p className="mt-1 text-[16px] font-medium leading-tight text-white/80">{b}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden lg:block" />
          {/* El formulario, a la vista desde que abre */}
          <div data-agendar id="agendar" className="mx-auto w-full min-w-0 max-w-[460px] scroll-mt-24">
            <Formulario tema={tema.busca || clave} wa={tema.wa} tel={TEL} />
          </div>
        </div>
      </section>

      {/* ── 2. Casos reales: antes y después que se desliza ── */}
      <section id="trabajo" className="relative scroll-mt-20 px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1200px]">
          <Etiqueta className="text-center">Casos reales del doctor</Etiqueta>
          <Titulo className="mt-3 text-center">Mire el cambio</Titulo>
          <p className="mt-3 text-center text-[19px] text-white/85">Deslice cada foto para ver el antes y el después.</p>

          <figure className="mx-auto mt-10 max-w-[1000px]">
            <AntesDespues caso={principal} {...CASOS[principal]} sizes="(min-width: 1080px) 1000px, 100vw" />
            <Pie {...CASOS[principal]} grande />
          </figure>

          <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-12 md:mt-20 md:grid-cols-2">
            {["b", "d", "e"].filter((c) => c !== principal).map((c) => (
              <figure key={c} className="min-w-0">
                <AntesDespues caso={c} {...CASOS[c]} sizes="(min-width: 768px) 580px, 100vw" />
                <Pie {...CASOS[c]} />
              </figure>
            ))}
          </div>

          <figure className="mx-auto mt-14 grid max-w-[1000px] grid-cols-1 items-center gap-8 md:mt-20 md:grid-cols-[minmax(0,420px)_1fr] md:gap-16">
            <div className="mx-auto w-full max-w-[420px]">
              <AntesDespues caso="h" {...CASOS.h} sizes="420px" />
            </div>
            <figcaption className="min-w-0 text-center md:text-left">
              <p className="text-balance text-[30px] font-bold leading-tight text-white md:text-[40px]">{CASOS.h.titulo}</p>
              <p className="mt-3 text-[19px] leading-[1.5] text-white/85">{CASOS.h.texto}</p>
              <div className="mt-8 flex justify-center md:justify-start">
                <AgendarConPagos />
              </div>
            </figcaption>
          </figure>
          <p className="mt-12 text-center text-[16px] text-white/70">Pacientes reales del Dr. Felipe Ramos. Cada caso es distinto y el resultado depende de su valoración.</p>

          {/* Cómo se hace: cuatro pasos, sin fotos */}
          <ol className="mt-20 grid grid-cols-1 gap-x-8 gap-y-7 border-t border-white/10 pt-12 sm:grid-cols-2 lg:grid-cols-4">
            {PASOS.map(([t, d], i) => (
              <li key={t} className="flex min-w-0 gap-4 lg:block">
                <p className={`w-[44px] shrink-0 text-[34px] font-extrabold leading-none ${ORO}`}>0{i + 1}</p>
                <div className="min-w-0 lg:mt-3">
                  <h3 className="text-[22px] font-bold leading-tight text-white">{t}</h3>
                  <p className="mt-1 text-[18px] leading-[1.45] text-white/85">{d}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-14 flex justify-center">
            <AgendarConPagos />
          </div>
        </div>
      </section>

      {/* ── Sólo implantes: qué es y cómo se arma. Va después de los casos (Jesús, 2026-12-21: impactan más). ── */}
      {sp.tema === "implantes" && (
        <section id="implante" className="relative scroll-mt-20 border-t border-white/[0.08] px-5 py-20 md:px-10 md:py-28">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
            <div className="min-w-0 text-center lg:text-left">
              <Etiqueta>Cómo funciona</Etiqueta>
              <Titulo className="mt-3">Un diente nuevo, con su propia raíz</Titulo>
              <p className="mt-4 text-[20px] leading-[1.5] text-white/85">
                Un implante reemplaza el diente que le falta, desde la raíz. Son tres piezas, y se colocan en este orden:
                el implante, el pilar y la corona.
              </p>
              <p className="mt-4 hidden text-[20px] leading-[1.5] text-white/85 lg:block">
                En su valoración, el doctor le dice si es candidato.
              </p>
              <div className="mt-8 hidden lg:block">
                <AgendarConPagos />
              </div>
            </div>
            <div className="min-w-0">
              <Implante />
              <p className="mt-5 text-center text-[20px] leading-[1.5] text-white/85 lg:hidden">
                En su valoración, el doctor le dice si es candidato.
              </p>
              <p className="mt-3 text-center text-[15px] text-white/60">Imagen ilustrativa.</p>
            </div>
          </div>
        </section>
      )}

      {/* ── Sólo carillas: qué son y cómo se colocan. Mismo lugar que la sección del implante. ── */}
      {sp.tema === "carillas" && (
        <section id="carillas" className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.08] px-5 py-20 md:px-10 md:py-28">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
            <div className="min-w-0 text-center lg:text-left">
              <Etiqueta>Cómo funciona</Etiqueta>
              <Titulo className="mt-3">Una lámina delgada que cambia su sonrisa</Titulo>
              <p className="mt-4 text-[20px] leading-[1.5] text-white/85">
                Una carilla se pega al frente de su diente y le da otra forma, otro tamaño y otro color. El doctor las
                diseña en computadora y las fabrica en su propio laboratorio.
              </p>
              <p className="mt-4 hidden text-[20px] leading-[1.5] text-white/85 lg:block">
                En su valoración, el doctor le dice si son para usted.
              </p>
              <div className="mt-8 hidden lg:block">
                <AgendarConPagos />
              </div>
            </div>
            <div className="min-w-0">
              <Carillas />
              <p className="mt-5 text-center text-[20px] leading-[1.5] text-white/85 lg:hidden">
                En su valoración, el doctor le dice si son para usted.
              </p>
              <p className="mt-3 text-center text-[15px] text-white/60">Imagen ilustrativa.</p>
            </div>
          </div>
        </section>
      )}

      {/* ── 3. El doctor: recorte grande con su libro ── */}
      <section id="doctor" className="relative isolate scroll-mt-20 overflow-hidden border-t border-white/[0.08]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_30%_60%,rgba(255,255,255,0.05),transparent_55%)]" />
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
              Dr. Felipe de Jesús Ramos Sotelo
            </Titulo>
            <p className="mt-4 text-[19px] leading-[1.55] text-white/85">Cirujano Dentista (UJED) · Cédula Profesional 2867590</p>
            <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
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
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#050506] via-[#050506]/70 to-[#050506]" />
        <div className="mx-auto max-w-[960px] text-center">
          <Titulo>
            Le esperamos en el consultorio
          </Titulo>
          <p className="mx-auto mt-4 max-w-[620px] text-[20px] leading-[1.55] text-white/90">
            El doctor revisa su boca con escáner 3D y radiografía digital, y le explica en pantalla qué opciones tiene.
          </p>
          <div data-agendar className="mx-auto mt-8 w-full max-w-[460px]">
            <Formulario tema={tema.busca || clave} wa={tema.wa} tel={TEL} />
          </div>
          {/* Mapa con la ficha del consultorio; sólo se descarga al acercarse */}
          <iframe
            title="Mapa: consultorio del Dr. Felipe Ramos"
            src={MAPA_EMBEBIDO}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="mt-14 block h-[340px] w-full border-0 bg-[#14161b] md:h-[420px]"
          />
          <div className="mt-8 grid grid-cols-1 gap-6 text-left text-[18px] leading-[1.5] text-white sm:grid-cols-3">
            <p className="flex gap-3">
              <MapPinIcon size={26} weight="duotone" className={`mt-0.5 shrink-0 ${ORO}`} aria-hidden />
              <span>
                Prol. Gómez Palacio 501 Pte., Zona Centro
                <br />
                <a href={MAPA} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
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

      {/* ── Barra fija en celular: "Agendar" en cuanto el formulario sale de la vista ── */}
      <BarraFija>
      <div className="grid grid-cols-[1fr_auto] border-t border-[#173f85] bg-[#0b1426] pb-[env(safe-area-inset-bottom)]">
        <div className="col-span-2 flex min-h-[56px] items-center justify-center gap-3 px-3 py-2 leading-tight">
          <CreditCardIcon size={30} weight="duotone" className={`shrink-0 ${ORO}`} aria-hidden />
          <p>
            <span className={`block text-[19px] font-bold ${ORO}`}>6 meses sin intereses</span>
            <span className="block text-[15px] font-medium text-white/90">con tarjetas participantes</span>
          </p>
        </div>
        <a
          href="#agendar"
          className="flex min-h-[64px] items-center justify-center gap-2 whitespace-nowrap bg-[#173f85] px-1 text-[18px] font-semibold text-white max-[359px]:gap-1.5 max-[359px]:px-2 max-[359px]:text-[16px]"
        >
          <CalendarCheckIcon size={24} weight="bold" aria-hidden />
          Agendar mi valoración
        </a>
        <a href={TEL} aria-label={`Llamar al ${TEL_TEXTO}`} className="flex min-h-[64px] items-center justify-center gap-2 px-5 text-[18px] font-medium text-white max-[359px]:gap-1.5 max-[359px]:px-3 max-[359px]:text-[16px]">
          <PhoneIcon size={24} weight="bold" aria-hidden />
          Llamar
        </a>
      </div>
      </BarraFija>
    </div>
  );
}
