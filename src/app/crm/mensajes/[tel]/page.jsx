import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { normalizarTelefono } from "@/lib/telefono";
import { ventanaAbierta, whatsappConfigurado } from "@/lib/whatsapp";
import AlInstante from "../al-instante";
import Cabecera from "./cabecera";
import Chat from "./chat";
import Responder from "./responder";
import { plantillasV2 } from "../plantillas";
import QuienAtiende from "./quien-atiende";
import { modoDe } from "@/lib/asistente/modo";
import YaQuedo from "./ya-quedo";
import { mismaPersona, nombreGenerico } from "@/lib/nombre-paciente";
import { esperaRespuesta } from "../lib";

export const dynamic = "force-dynamic";

const CAMPOS = "id, wa_id, direccion, via, enviado_en, texto, tipo, media_id, media_ruta";

/** Mensajes del chat con su estado (¿llegó?). Si la migración del estado aún no corre, sin él. */
async function leerMensajes(supabase, telefono) {
  const q = (campos) => supabase.from("whatsapp_mensajes").select(campos).eq("telefono", telefono).order("enviado_en").limit(500);
  // Lo más nuevo primero; si alguna migración aún no corre, se pide sin esas columnas
  for (const extra of [", estado, estado_error, responde_a", ", estado, estado_error", ""]) {
    const r = await q(CAMPOS + extra);
    if (!r.error || !extra) return r;
  }
}

export default async function ConversacionPage({ params }) {
  const { tel } = await params;
  const telefono = normalizarTelefono(tel);

  const supabase = createClient(await cookies());
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/crm/login?from=/crm/mensajes/${telefono}`);

  const [{ data: mensajes }, { data: fichas }, { data: config }, { data: borrador }] = await Promise.all([
    leerMensajes(supabase, telefono),
    supabase.from("pacientes").select("*").eq("whatsapp", telefono).order("created_at").limit(5),
    supabase.from("asistente_config").select("modo").eq("id", 1).maybeSingle(),
    supabase
      .from("asistente_borradores")
      .select("id, texto")
      .eq("telefono", telefono)
      .eq("estado", "pendiente")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  // El mismo número puede estar en dos fichas (chat y agenda): se usa la primera y se ofrece juntarlas
  const paciente = fichas?.[0] || null;
  // (otra persona con el mismo número, p. ej. la mamá que agendó su hija, no cuenta como repetida)
  const real = (fichas || []).find((f) => !nombreGenerico(f.nombre));
  const repetidas = (fichas || []).filter((f) => !real || mismaPersona(f.nombre, real.nombre)).length;
  const ultimaEntrada = [...(mensajes || [])].reverse().find((m) => m.direccion === "entrada")?.enviado_en;
  const abierta = ventanaAbierta(ultimaEntrada);
  // Si la ficha del chat trae el nombre de WhatsApp (emojis…) y otra ficha suya ya tiene el real, se usa el real
  const nombre = (nombreGenerico(paciente?.nombre) && real ? real.nombre : paciente?.nombre) || `WhatsApp ${telefono.slice(-10)}`;
  // Los teléfonos de prueba (ASISTENTE_TELEFONOS_PRUEBA) se ven como "Contesta solo": así sale "Devolver al asistente"
  const modo = await modoDe(supabase, config?.modo, telefono);
  // Lo lleva ella si lo tomó (o le pasaron el caso) hace menos de 8 h
  // Cualquier ficha con ese número cuenta (si está repetido, ella pudo tomarlo en otra)
  const tomas = (fichas || []).filter((f) => f.atiende === "humano" && f.atiende_desde && Date.now() - new Date(f.atiende_desde).getTime() < 8 * 3600 * 1000);
  const atiende = tomas.length ? "humano" : "asistente";
  const atiendeDesde = tomas.map((f) => f.atiende_desde).sort().at(-1) || null;
  const esperando = esperaRespuesta(mensajes?.at(-1), atiende === "humano", paciente?.chat_listo_en);

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-[720px] flex-col bg-[#f5f1ea]">
      <AlInstante telefono={telefono} respaldo={15} />
      {/* Cabecera y "quién contesta" fijas arriba: el botón Devolver no se pierde en chats largos */}
      <div className="sticky top-0 z-10">
        <Cabecera
          nombre={nombre}
          telefono={telefono}
          origen={paciente?.origen}
          etiquetas={paciente?.etiquetas || []}
          pacienteId={paciente?.id}
          repetidas={repetidas}
          volver="/crm/mensajes"
          agendarHref={paciente ? `/agenda?paciente=${paciente.id}` : null}
        />
        {paciente && <QuienAtiende key={`${atiende}-${modo}`} pacienteId={paciente.id} atiende={atiende} desde={atiendeDesde} modo={modo} general={config?.modo || "apagado"} />}
      </div>
      <div className="flex flex-1 flex-col px-3">
        <Chat mensajes={mensajes || []} telefono={telefono} />
      </div>
      <div className="sticky bottom-0 border-t border-[#1c1a17]/[0.08] bg-white px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5">
        {paciente && esperando && <YaQuedo key={mensajes.at(-1).id} pacienteId={paciente.id} />}
        <Responder
          telefono={telefono}
          abierta={abierta}
          conectado={whatsappConfigurado()}
          nombre={nombre}
          sinMensajes={!mensajes?.length}
          borrador={borrador}
          plantillasV2={plantillasV2()}
        />
      </div>
    </main>
  );
}
