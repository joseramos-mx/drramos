import Link from "next/link";
import { WhatsappLogoIcon } from "@phosphor-icons/react/dist/ssr";
import SignOutButton from "../components/sign-out-button";
import NavCrm from "../components/nav-crm";
import { buildWhatsappLink } from "../lib";
import { TRATAMIENTOS, formatMoney, labelDe } from "../../agenda/lib";
import { PERIODOS, porcentaje } from "./stats";
import { labelCanal } from "./fuentes";
import FuentesAdmin from "./fuentes-admin";


/** Lo que se dibuja en /crm/resultados (sin consultas a la base). */
export default function ResultadosVista({ r, anuncios, porAnuncio = [], filasFuentes = [], fuentes = [], gastoMes = {}, mes, whatsapp, wa, periodo, email, error }) {
  return (
    <main className="mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8 md:py-12">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="font-[family-name:var(--font-albert)] text-[11px] font-medium uppercase tracking-[0.24em] text-[#b89968]">
            Gestión interna
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-cormorant)] text-[clamp(28px,4vw,40px)] font-light leading-[1.1] text-[#f5f1ea]">
            Resultados del consultorio.
          </h1>
          <NavCrm activo="resultados" />
        </div>
        <SignOutButton email={email} />
      </header>

      <nav className="mt-8 flex flex-wrap gap-2" aria-label="Periodo">
        {PERIODOS.map((p) => (
          <Link
            key={p.value}
            href={`/crm/resultados?periodo=${p.value}`}
            className={`inline-flex min-h-[40px] items-center border px-4 py-1.5 font-[family-name:var(--font-albert)] text-[13px] tracking-[0.02em] transition-colors ${
              periodo === p.value
                ? "border-[#b89968] bg-[#b89968] font-medium text-[#000000]"
                : "border-white/[0.22] text-white/85 hover:border-white/45"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <EstadoWhatsapp whatsapp={whatsapp} />

      {error && (
        <div role="alert" className="mt-8 border border-[#ff7a7a]/30 bg-[#ff7a7a]/[0.06] p-4 font-[family-name:var(--font-albert)] text-[14px] text-[#ffb1b1]">
          No pudimos cargar las citas. Recarga la página; si sigue, avisa a quien administra el sistema.
        </div>
      )}

      {/* Dinero */}
      <section className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Cobrado" value={formatMoney(r.cobrado)} highlight />
        <Stat label="Presupuestado" value={formatMoney(r.presupuestado)} />
        <Stat label="Pago promedio por paciente" value={formatMoney(r.ticketPromedio)} />
      </section>

      {/* Embudo */}
      <Seccion titulo="Embudo de pacientes">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Paso label="Agendaron" valor={r.embudo.agendaron} />
          <Paso label="Vinieron" valor={r.embudo.vinieron} tasa={porcentaje(r.embudo.vinieron, r.embudo.agendaron)} />
          <Paso label="Con presupuesto" valor={r.embudo.conPresupuesto} tasa={porcentaje(r.embudo.conPresupuesto, r.embudo.vinieron)} />
          <Paso label="Iniciaron tratamiento" valor={r.embudo.iniciaron} tasa={porcentaje(r.embudo.iniciaron, r.embudo.vinieron)} />
          <Paso label="Pagaron" valor={r.embudo.pagaron} tasa={porcentaje(r.embudo.pagaron, r.embudo.vinieron)} />
        </div>
        <p className="mt-3 font-[family-name:var(--font-albert)] text-[13px] text-white/70">
          {r.citasTotal} citas en el periodo · {r.noVino} no vinieron · {r.cancelo} cancelaron
          {r.loPiensan ? ` · ${r.loPiensan} lo están pensando` : ""}
        </p>
        <p className="mt-1 font-[family-name:var(--font-albert)] text-[13px] text-white/65">
          &quot;Iniciaron tratamiento&quot; = se le hizo algún trabajo en la cita (no cuenta sólo la valoración). No necesita montos.
        </p>
      </Seccion>

      {/* WhatsApp: desde el primer mensaje */}
      <SeccionWhatsapp wa={wa} />

      {/* Todas las fuentes, comparadas igual */}
      <Seccion
        titulo="Fuentes de pacientes"
        sub="Todas las fuentes con la misma regla: lo que costaron contra lo que regresó. Arriba, las que más dinero traen."
      >
        <Tabla
          vacio="Todavía no hay pacientes ni gasto en este periodo."
          columnas={["Fuente", "Gasto", "Escribieron", "% agendó", "Pacientes", "Iniciaron", "Costo por paciente que inició", "Pagaron", "Cobrado", "Retorno"]}
          filas={filasFuentes.map((f) => [
            labelCanal(f.origen),
            f.gasto == null ? "Gratis" : formatMoney(f.gasto),
            f.escribieron || "—",
            f.agendoDeWhatsapp == null ? "—" : `${Math.round(f.agendoDeWhatsapp * 100)}%`,
            f.pacientes,
            f.iniciaron || 0,
            f.gasto == null ? "—" : f.costoIniciado == null ? "Nadie aún" : formatMoney(f.costoIniciado),
            f.pagaron,
            formatMoney(f.cobrado),
            f.retorno == null ? "—" : `${f.retorno.toFixed(1)}×`,
          ])}
        />
        <p className="mt-3 font-[family-name:var(--font-albert)] text-[13px] text-white/65">
          &quot;Costo por paciente que inició&quot; = gasto ÷ pacientes que iniciaron tratamiento: la medida principal, porque no necesita montos. &quot;Pagaron&quot; = pagó un tratamiento o anticipo (sólo la valoración no cuenta). Retorno = cobrado ÷ gasto. 3× significa que por cada $1 regresaron $3. El gasto de Meta llega solo; el de las
          demás fuentes de paga se anota abajo cada mes.
        </p>
      </Seccion>

      {/* Detalle de Meta */}
      <SeccionAnuncios anuncios={anuncios} />
      {(!anuncios?.conectado || anuncios?.error) && porAnuncio.length > 0 && (
        <Seccion titulo="Pacientes por anuncio" sub="Quién llegó tocando cada anuncio y cuántos iniciaron tratamiento (sin el gasto, porque Meta no está conectado).">
          <Tabla
            vacio="Todavía no hay pacientes que hayan llegado tocando un anuncio."
            columnas={["Anuncio", "Pacientes", "Vinieron", "Iniciaron"]}
            filas={porAnuncio.map((a) => [a.nombre, a.pacientes, a.vinieron, a.iniciaron || 0])}
          />
        </Seccion>
      )}

      {/* Por tratamiento */}
      <Seccion titulo="Tratamientos">
        <Tabla
          vacio="Todavía no hay valoraciones ni presupuestos en este periodo."
          columnas={["Tratamiento", "Valorados", "Cotizados", "Presupuestado", "Realizados"]}
          filas={r.porTratamiento.map((t) => [
            nombreTratamientos(t.tratamiento),
            t.valorados || "—",
            t.cotizados,
            formatMoney(t.presupuestado),
            t.realizados,
          ])}
        />
      </Seccion>

      {/* Acción */}
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <Seccion titulo={`Presupuestos sin pagar (${r.porPensar.length})`} sub="Pacientes a los que vale la pena dar seguimiento." sinMargen>
          <ListaPacientes
            vacio="Nadie pendiente."
            items={r.porPensar.slice(0, 30).map((v) => ({
              key: `${v.paciente?.id}-${v.tratamiento}`,
              paciente: v.paciente,
              detalle: `${nombreTratamientos(v.tratamiento)} · ${formatMoney(v.monto)}`,
              fecha: v.fecha,
            }))}
          />
        </Seccion>

        <Seccion titulo={`Citas sin cerrar (${r.sinCerrar.length})`} sub="Ya pasaron y nadie marcó cómo le fue al paciente." sinMargen>
          <ListaPacientes
            vacio="Todas las citas están cerradas."
            items={r.sinCerrar.slice(0, 30).map((c) => ({
              key: c.id,
              paciente: c.paciente,
              detalle: "Abrir en la agenda",
              fecha: c.inicio,
              href: `/agenda?fecha=${fechaDurango(c.inicio)}`,
            }))}
          />
        </Seccion>
      </div>

      <Seccion
        titulo="Links de WhatsApp por fuente"
        sub="Cada fuente tiene su link con código. Pégalo donde corresponda (Google, Instagram, anuncios…) y el sistema sabrá de dónde llegó cada paciente."
      >
        <FuentesAdmin
          fuentes={fuentes}
          gastoMes={gastoMes}
          mes={mes}
          mesLabel={mes ? new Date(`${mes}T12:00:00Z`).toLocaleDateString("es-MX", { month: "long", timeZone: "UTC" }) : ""}
          metaConectado={!!anuncios?.conectado && !anuncios?.error}
        />
      </Seccion>
    </main>
  );
}

// ─────────────────────────────────────────────────────────────
//  WhatsApp: embudo desde el primer mensaje y atención
// ─────────────────────────────────────────────────────────────
function SeccionWhatsapp({ wa }) {
  if (!wa) return null;
  const e = wa.embudo;
  const t = wa.tiempos;
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");
  const tiempo = (min) =>
    min == null ? "—" : min < 60 ? `${Math.round(min)} min` : min < 60 * 24 ? `${(min / 60).toFixed(1)} h` : `${(min / 1440).toFixed(1)} días`;

  return (
    <Seccion
      titulo="WhatsApp: del primer mensaje al pago"
      sub="Gente que escribió por primera vez en el periodo, cuántos terminaron agendando, y qué tan rápido se les contesta."
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Paso label="Escribieron" valor={e.total} />
        <Paso label="Agendaron" valor={e.agendaron} tasa={pct(e.agendaron, e.total)} />
        <Paso label="Vinieron" valor={e.vinieron} tasa={pct(e.vinieron, e.agendaron)} />
        <Paso label="Pagaron" valor={e.pagaron} tasa={pct(e.pagaron, e.vinieron)} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Kpi label="Tiempo típico de respuesta" valor={tiempo(t.medianaMin)} sub={t.contestadas ? `${t.contestadas} respuestas medidas` : ""} />
        <Kpi label="Contestados en menos de 1 h" valor={t.enUnaHora == null ? "—" : `${Math.round(t.enUnaHora * 100)}%`} />
        <Kpi label="Sin contestar ahora" valor={wa.sinContestar.length} destacado={wa.sinContestar.length > 0} />
      </div>

      {wa.pruebaPrecio && <PruebaPrecio prueba={wa.pruebaPrecio} pct={pct} />}

      {wa.sinContestar.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 font-[family-name:var(--font-albert)] text-[13px] text-white/70">
            Conversaciones donde lo último es un mensaje del paciente (de los últimos 30 días). Los “gracias 👍” no cuentan.
          </p>
          <ListaPacientes
            vacio=""
            items={wa.sinContestar.slice(0, 20).map((c) => ({
              key: c.telefono,
              paciente: c.paciente || { nombre: `WhatsApp ${c.telefono.slice(-10)}`, whatsapp: c.telefono },
              detalle: c.texto ? `“${c.texto.slice(0, 60)}${c.texto.length > 60 ? "…" : ""}”` : "Mensaje sin texto",
              fecha: c.desde,
            }))}
          />
        </div>
      )}
    </Seccion>
  );
}

/**
 * Prueba del costo de la valoración: a la mitad de los pacientes nuevos se les dice
 * el costo en el primer mensaje y a la otra mitad sólo si preguntan.
 */
function PruebaPrecio({ prueba, pct }) {
  const filas = [
    ["Se les dice el costo de entrada", prueba.grupos.dice],
    ["Sólo si preguntan", prueba.grupos.pregunta],
  ];
  const fecha = new Date(`${prueba.desde}T12:00:00Z`).toLocaleDateString("es-MX", { day: "numeric", month: "long" });
  return (
    <div className="mt-5">
      <p className="mb-2 font-[family-name:var(--font-albert)] text-[13px] text-white/70">
        Prueba del costo de la valoración (pacientes nuevos desde el {fecha}). Gana el grupo con más “Pagaron”; esperar a tener al menos 30 por grupo.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] font-[family-name:var(--font-albert)] text-[14px] text-white/90">
          <thead>
            <tr className="text-left text-[12px] uppercase tracking-[0.12em] text-white/50">
              <th className="py-2 pr-3 font-normal">Grupo</th>
              <th className="py-2 pr-3 font-normal">Escribieron</th>
              <th className="py-2 pr-3 font-normal">Agendaron</th>
              <th className="py-2 pr-3 font-normal">Vinieron</th>
              <th className="py-2 font-normal">Pagaron</th>
            </tr>
          </thead>
          <tbody>
            {filas.map(([nombre, g]) => (
              <tr key={nombre} className="border-t border-white/10">
                <td className="py-2 pr-3">{nombre}</td>
                <td className="py-2 pr-3 tabular-nums">{g.escribieron}</td>
                <td className="py-2 pr-3 tabular-nums">{g.agendaron} <span className="text-white/50">({pct(g.agendaron, g.escribieron)})</span></td>
                <td className="py-2 pr-3 tabular-nums">{g.vinieron} <span className="text-white/50">({pct(g.vinieron, g.escribieron)})</span></td>
                <td className="py-2 tabular-nums">{g.pagaron} <span className="text-white/50">({pct(g.pagaron, g.escribieron)})</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  WhatsApp: ¿están llegando los mensajes?
// ─────────────────────────────────────────────────────────────
function EstadoWhatsapp({ whatsapp }) {
  if (!whatsapp) return null;
  const conectado = whatsapp.total > 0;
  const hace = whatsapp.ultimo ? haceCuanto(whatsapp.ultimo) : null;
  return (
    <p className="mt-6 inline-flex items-center gap-2.5 border border-white/[0.1] px-4 py-2 font-[family-name:var(--font-albert)] text-[13px] text-white/85">
      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${conectado ? "bg-[#34d399]" : "bg-white/30"}`} />
      {conectado
        ? `WhatsApp conectado · ${whatsapp.total.toLocaleString("es-MX")} mensajes · último ${hace}`
        : "WhatsApp todavía no conectado"}
    </p>
  );
}

function haceCuanto(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
}

// ─────────────────────────────────────────────────────────────
//  Anuncios de Meta
// ─────────────────────────────────────────────────────────────
const pesos2 = (n) =>
  n == null ? "—" : Number(n).toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 });
const pesos = (n) => (n == null ? "—" : formatMoney(n));

function SeccionAnuncios({ anuncios }) {
  if (!anuncios || !anuncios.conectado) {
    return (
      <Seccion titulo="Detalle de anuncios de Meta" sub="Gasto de Facebook e Instagram cruzado con los pacientes que llegan por anuncio.">
        <p className="border border-[#b89968]/40 bg-[#b89968]/[0.06] p-5 font-[family-name:var(--font-albert)] text-[14px] leading-[1.6] text-white/85">
          Los anuncios todavía no están conectados. Para verlos aquí hay que agregar en Vercel las variables
          <code className="mx-1 text-[#f5f1ea]">META_ADS_ACCESS_TOKEN</code> (sólo lectura, ads_read) y
          <code className="mx-1 text-[#f5f1ea]">META_AD_ACCOUNT_ID</code>.
        </p>
      </Seccion>
    );
  }
  if (anuncios.error) {
    return (
      <Seccion titulo="Detalle de anuncios de Meta">
        <p role="alert" className="border border-[#ff7a7a]/30 bg-[#ff7a7a]/[0.06] p-5 font-[family-name:var(--font-albert)] text-[14px] text-[#ffb1b1]">
          {anuncios.error}
        </p>
      </Seccion>
    );
  }

  const k = anuncios.kpis;
  return (
    <Seccion titulo="Detalle de anuncios de Meta" sub="Lo que se gastó contra lo que regresó, con los pacientes que la agenda marca como &quot;Anuncio&quot;.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Gasto" valor={pesos(k.gasto)} />
        <Kpi label="Conversaciones" valor={k.conversaciones} sub={`${pesos2(k.costoConversacion)} c/u`} />
        <Kpi label="Pacientes por anuncio" valor={k.pacientes} sub={`${pesos(k.costoPaciente)} c/u`} />
        <Kpi label="Iniciaron tratamiento" valor={k.iniciaron} sub={`${pesos(k.costoIniciado)} c/u`} destacado />
        <Kpi
          label="Retorno"
          valor={k.retorno == null ? "—" : `${k.retorno.toFixed(1)}×`}
          sub={k.retorno == null ? "" : `$${k.retorno.toFixed(2)} por cada $1`}
          destacado
        />
      </div>

      <div className="mt-4">
        <Tabla
          vacio="Sin gasto en anuncios en este periodo."
          columnas={["Campaña", "Gasto", "Conversaciones", "Costo por conversación"]}
          filas={anuncios.campanas.map((c) => [
            c.nombre,
            pesos(c.gasto),
            c.conversaciones,
            pesos2(c.conversaciones ? c.gasto / c.conversaciones : null),
          ])}
        />
      </div>
      <div className="mt-6">
        <p className="mb-2 font-[family-name:var(--font-albert)] text-[14px] font-semibold text-white">Por anuncio: quién trajo pacientes que iniciaron tratamiento</p>
        <Tabla
          vacio="Todavía no hay pacientes que hayan llegado tocando un anuncio."
          columnas={["Anuncio", "Gasto", "Conversaciones", "Pacientes", "Iniciaron", "Costo por paciente que inició", "Pagaron", "Cobrado", "Retorno"]}
          filas={(anuncios.porAnuncio || []).map((a) => [
            a.nombre,
            pesos(a.gasto),
            a.conversaciones,
            a.pacientes,
            a.iniciaron || 0,
            pesos(a.costoIniciado),
            a.pagaron,
            pesos(a.cobrado),
            a.retorno == null ? "—" : `${a.retorno.toFixed(1)}×`,
          ])}
        />
      </div>
      <p className="mt-3 font-[family-name:var(--font-albert)] text-[13px] text-white/65">
        Cada paciente que toca un anuncio de &quot;Enviar mensaje por WhatsApp&quot; queda ligado a ese anuncio automáticamente
        (no hay que capturar nada). Así se ve cuál conviene subirle presupuesto y cuál apagar.
      </p>
    </Seccion>
  );
}

function Kpi({ label, valor, sub, destacado }) {
  return (
    <div className={`border p-4 ${destacado ? "border-[#b89968]/60 bg-[#b89968]/[0.08]" : "border-white/[0.1] bg-white/[0.02]"}`}>
      <p className="break-all font-[family-name:var(--font-cormorant)] text-[clamp(28px,3vw,38px)] font-light leading-none text-[#f5f1ea]">
        {valor}
      </p>
      <p className="mt-2 font-[family-name:var(--font-albert)] text-[11px] font-medium uppercase tracking-[0.14em] text-white/70">
        {label}
      </p>
      {sub && <p className="mt-1 font-[family-name:var(--font-albert)] text-[13px] text-[#b89968]">{sub}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  Piezas (mismo estilo que /crm)
// ─────────────────────────────────────────────────────────────
function Seccion({ titulo, sub, children, sinMargen }) {
  return (
    <section className={sinMargen ? "" : "mt-12"}>
      <h2 className="font-[family-name:var(--font-cormorant)] text-[clamp(22px,2.6vw,28px)] font-normal text-[#f5f1ea]">
        {titulo}
      </h2>
      {sub && <p className="mt-1 font-[family-name:var(--font-albert)] text-[13px] text-white/65">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div className={`border p-5 ${highlight ? "border-[#b89968]/60 bg-[#b89968]/[0.08]" : "border-white/[0.1] bg-white/[0.02]"}`}>
      <p className="break-all font-[family-name:var(--font-cormorant)] text-[clamp(30px,3.4vw,42px)] font-light leading-none text-[#f5f1ea]">
        {value}
      </p>
      <p className="mt-2 font-[family-name:var(--font-albert)] text-[11px] font-medium uppercase tracking-[0.16em] text-white/70">
        {label}
      </p>
    </div>
  );
}

function Paso({ label, valor, tasa }) {
  return (
    <div className="border border-white/[0.1] bg-white/[0.02] p-4">
      <p className="font-[family-name:var(--font-cormorant)] text-[40px] font-light leading-none text-[#f5f1ea]">{valor}</p>
      <p className="mt-2 font-[family-name:var(--font-albert)] text-[11px] font-medium uppercase tracking-[0.16em] text-white/70">
        {label}
      </p>
      {tasa && (
        <p className="mt-1 font-[family-name:var(--font-albert)] text-[13px] text-[#b89968]">{tasa} del paso anterior</p>
      )}
    </div>
  );
}

/** "coronas+implantes" → "Coronas + Implantes" */
const nombreTratamientos = (t) => t.split("+").map((x) => labelDe(TRATAMIENTOS, x)).join(" + ");

function Tabla({ columnas, filas, vacio }) {
  if (filas.length === 0) {
    return <p className="border border-white/[0.08] p-6 font-[family-name:var(--font-albert)] text-[14px] text-white/65">{vacio}</p>;
  }
  return (
    <div className="overflow-x-auto border border-white/[0.1]">
      <table className="w-full min-w-[560px] font-[family-name:var(--font-albert)] text-[14px]">
        <thead>
          <tr className="border-b border-white/[0.1] text-left">
            {columnas.map((c, i) => (
              <th key={c} className={`px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/65 ${i ? "text-right" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, n) => (
            <tr key={n} className="border-b border-white/[0.05] last:border-0">
              {f.map((v, i) => (
                <td key={i} className={`px-4 py-3 tabular-nums ${i ? "text-right text-white/85" : "text-[#f5f1ea]"}`}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListaPacientes({ items, vacio }) {
  if (items.length === 0) {
    return <p className="border border-white/[0.08] p-6 font-[family-name:var(--font-albert)] text-[14px] text-white/65">{vacio}</p>;
  }
  return (
    <ul className="border border-white/[0.1]">
      {items.map((it) => {
        const wa = it.paciente?.whatsapp ? buildWhatsappLink(it.paciente) : null;
        return (
          <li key={it.key} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.05] px-4 py-3 last:border-0">
            <div className="min-w-0">
              <p className="truncate font-[family-name:var(--font-albert)] text-[15px] font-medium text-[#f5f1ea]">
                {it.paciente?.nombre || "Sin nombre"}
              </p>
              <p className="font-[family-name:var(--font-albert)] text-[13px] text-white/70">
                {it.href ? (
                  <Link href={it.href} className="text-[#b89968] underline-offset-4 hover:underline">{it.detalle}</Link>
                ) : (
                  it.detalle
                )}{" "}
                · {fechaCorta(it.fecha)}
              </p>
            </div>
            {wa && (
              <a
                href={wa}
                rel="noopener"
                aria-label={`WhatsApp a ${it.paciente.nombre}`}
                className="inline-flex min-h-[40px] items-center gap-2 border border-white/[0.22] px-3 font-[family-name:var(--font-albert)] text-[13px] text-white/85 hover:border-[#b89968] hover:text-[#f5f1ea]"
              >
                <WhatsappLogoIcon size={16} weight="regular" /> WhatsApp
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function fechaDurango(iso) {
  return new Date(new Date(iso).getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10);
}

function fechaCorta(iso) {
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", timeZone: "America/Mexico_City" });
}
