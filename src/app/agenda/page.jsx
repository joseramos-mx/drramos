import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import AgendaDia from "./components/agenda-dia";
import AgendaSemana, { lunesDe } from "./components/agenda-semana";
import Reloj from "./components/reloj";
import BotonesDia from "./components/botones-dia";
import { BarraInferior } from "../crm/mensajes/encabezado";
import {
  CITA_SELECT,
  bloqueosDelDia,
  esFechaValida,
  formatFechaLarga,
  hoyDurango,
  rangoDelDia,
  sumarDias,
} from "./lib";

export const dynamic = "force-dynamic";

export default async function AgendaPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const hoy = hoyDurango();
  const fecha = esFechaValida(sp.fecha) ? sp.fecha : hoy;
  const semana = sp.vista === "semana";
  const lunes = lunesDe(fecha);
  const hora = /^\d{1,4}$/.test(String(sp.hora || "")) ? Number(sp.hora) : null;
  const abrirCita = typeof sp.cita === "string" && /^[0-9a-f-]{36}$/i.test(sp.cita) ? sp.cita : null;

  const supabase = createClient(await cookies());
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/crm/login?from=/agenda");

  // Día: sus citas. Semana: de lunes a sábado (y los bloqueos de esos días)
  const desde = rangoDelDia(semana ? lunes : fecha).desde;
  const hasta = rangoDelDia(semana ? sumarDias(lunes, 5) : fecha).hasta;
  // Puntos del calendario del mes: cuántas citas hay cada día
  const primero = `${fecha.slice(0, 7)}-01`;
  const sigMes = new Date(`${primero}T00:00:00Z`);
  sigMes.setUTCMonth(sigMes.getUTCMonth() + 1);
  const finMes = sumarDias(sigMes.toISOString().slice(0, 10), -1);
  const BLOQUEO = "id, desde_fecha, hasta_fecha, desde_min, hasta_min, motivo, evento, nota";

  // Todo se pide al mismo tiempo (antes iba una consulta tras otra y la pantalla tardaba)
  const [
    { data: citas, error },
    { data: preseleccion },
    { data: pendientes },
    { data: delMes },
    // Días u horas sin consulta: los del mes (calendario y este día) y los que vienen (para quitarlos)
    { data: bloqueosMes },
    { data: proximos },
  ] = await Promise.all([
    supabase.from("citas").select(CITA_SELECT).gte("inicio", desde).lt("inicio", hasta).order("inicio"),
    // Viene de "Agendar" en Mensajes: el paciente ya va elegido
    sp.paciente
      ? supabase.from("pacientes").select("id, nombre, whatsapp").eq("id", String(sp.paciente)).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("pendientes").select("id, texto, hecho").eq("fecha", fecha).order("created_at"),
    supabase
      .from("citas")
      .select("inicio")
      .gte("inicio", rangoDelDia(primero).desde)
      .lt("inicio", rangoDelDia(sigMes.toISOString().slice(0, 10)).desde)
      .neq("estado", "cancelada"),
    // Del mes (calendario) y de la semana completa aunque cruce de mes
    supabase
      .from("bloqueos")
      .select(BLOQUEO)
      .lte("desde_fecha", finMes > sumarDias(lunes, 5) ? finMes : sumarDias(lunes, 5))
      .gte("hasta_fecha", primero < lunes ? primero : lunes),
    supabase.from("bloqueos").select(BLOQUEO).gte("hasta_fecha", hoy).order("desde_fecha").limit(40),
  ]);

  // Qué decidió cada paciente con su presupuesto (aparte: antes de la migración la columna no existe)
  if (citas?.length) {
    const { data: decisiones } = await supabase.from("citas").select("id, decision").in("id", citas.map((c) => c.id));
    const porId = new Map((decisiones || []).map((d) => [d.id, d.decision]));
    for (const c of citas) c.decision = porId.get(c.id) || null;
  }

  const extra = preseleccion ? `&paciente=${preseleccion.id}` : "";
  const conteo = {};
  for (const c of delMes || []) {
    const dia = hoyDurango(new Date(c.inicio));
    conteo[dia] = (conteo[dia] || 0) + 1;
  }

  const bloqueados = [];
  for (let f = primero; f <= finMes; f = sumarDias(f, 1)) {
    if (bloqueosDelDia(bloqueosMes, f).some((b) => b.todoElDia)) bloqueados.push(f);
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pb-28 pt-6 sm:px-6">
      <header className="pb-2">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[30px] font-bold tracking-tight text-[#1c1a17]">Agenda</h1>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <Reloj />
            </div>
            <BotonesDia fecha={fecha} hoy={hoy} pendientes={pendientes || []} conteo={conteo} extra={extra} bloqueados={bloqueados} proximos={proximos || []} />
          </div>
        </div>
        <p className="text-[18px] font-semibold text-[#5b544a] first-letter:uppercase">
            {semana ? (
              `Semana del ${formatFechaLarga(lunes)} al ${formatFechaLarga(sumarDias(lunes, 5))}`
            ) : (
              <>
                {formatFechaLarga(fecha)}
                {fecha === hoy && <span className="text-[#8a6d3f]"> · hoy</span>}
              </>
            )}
          </p>
      </header>

      {/* Día o semana completa */}
      <div className="mt-3 inline-flex rounded-full bg-[#f2efe9] p-1" role="tablist" aria-label="Ver por día o por semana">
        <Link
          href={`/agenda?fecha=${fecha}${extra}`}
          role="tab"
          aria-selected={!semana}
          className={`inline-flex h-10 items-center rounded-full px-5 text-[16px] font-semibold ${!semana ? "bg-white text-[#1c1a17] shadow-sm" : "text-[#7a7368]"}`}
        >
          Día
        </Link>
        <Link
          href={`/agenda?vista=semana&fecha=${fecha}${extra}`}
          role="tab"
          aria-selected={semana}
          className={`inline-flex h-10 items-center rounded-full px-5 text-[16px] font-semibold ${semana ? "bg-white text-[#1c1a17] shadow-sm" : "text-[#7a7368]"}`}
        >
          Semana
        </Link>
      </div>

      {semana ? (
        <nav className="mt-3 flex gap-2" aria-label="Cambiar de semana">
          <NavBtn href={`/agenda?vista=semana&fecha=${sumarDias(lunes, -7)}${extra}`} label="‹ Anterior" />
          <NavBtn href={`/agenda?vista=semana&fecha=${hoy}${extra}`} label="Esta semana" activo={lunesDe(hoy) === lunes} />
          <NavBtn href={`/agenda?vista=semana&fecha=${sumarDias(lunes, 7)}${extra}`} label="Siguiente ›" />
        </nav>
      ) : (
        <nav className="mt-3 flex gap-2" aria-label="Cambiar de día">
          <NavBtn href={`/agenda?fecha=${sumarDias(fecha, -1)}${extra}`} label="‹ Ayer" />
          <NavBtn href={`/agenda?fecha=${hoy}${extra}`} label="Hoy" activo={fecha === hoy} />
          <NavBtn href={`/agenda?fecha=${sumarDias(fecha, 1)}${extra}`} label="Mañana ›" />
        </nav>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 border border-[#c0392b]/30 bg-[#c0392b]/[0.06] p-4 text-[13px] font-normal text-[#9b2424]"
        >
          No pudimos cargar la agenda. Recarga la página; si sigue, avisa a
          quien administra el sistema.
        </div>
      )}

      {preseleccion && (
        <p className="mt-4 rounded-2xl bg-[#fbf3e3] px-5 py-4 text-[17px] text-[#1c1a17]">
          Toca un hueco para agendar a <strong className="font-bold">{preseleccion.nombre}</strong>.
          <Link href={`/agenda?fecha=${fecha}`} className="ml-3 text-[15px] font-semibold text-[#8a6d3f] underline underline-offset-4">
            Cancelar
          </Link>
        </p>
      )}

      {semana ? (
        <AgendaSemana lunes={lunes} citas={citas || []} bloqueos={bloqueosMes || []} extra={extra} />
      ) : (
        <AgendaDia
          key={`${fecha}-${hora ?? ""}-${abrirCita ?? ""}`}
          fecha={fecha}
          citas={citas || []}
          pendientes={null}
          preseleccion={preseleccion}
          ajustarAlto="auto"
          bloqueos={bloqueosDelDia(bloqueosMes, fecha)}
          abrirHora={hora}
          abrirCita={abrirCita}
        />
      )}
      <BarraInferior activo="agenda" />
    </main>
  );
}

function NavBtn({ href, label, activo = false }) {
  return (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={`inline-flex h-12 flex-1 items-center justify-center rounded-full text-[16px] font-semibold sm:flex-none sm:px-6 ${
        activo ? "bg-[#1c1a17] text-white" : "border-2 border-[#1c1a17]/10 bg-white text-[#3d372f]"
      }`}
    >
      {label}
    </Link>
  );
}
