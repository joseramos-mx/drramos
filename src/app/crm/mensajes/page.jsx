import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { leerTodo } from "@/lib/leer-todo";
import { BarraInferior, BarraSuperior } from "./encabezado";
import AlInstante from "./al-instante";
import { buscar, conversaciones } from "./lib";
import Buscador from "./buscador";
import NuevoChat from "./nuevo-chat";
import Resultados from "./resultados";
import Avisos from "./avisos";
import { nombreGenerico } from "@/lib/nombre-paciente";
import Lista, { filtrar, filtrosDe } from "./lista";

export const dynamic = "force-dynamic";

/**
 * Bandeja de WhatsApp del consultorio: una fila por paciente, primero
 * las que esperan respuesta. Se actualiza sola cada 15 s. Filtros por
 * "sin contestar" y por etiqueta (?f=).
 */
export default async function MensajesPage({ searchParams }) {
  const { f, q } = await searchParams;
  const supabase = createClient(await cookies());
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/crm/login?from=/crm/mensajes");

  const desde = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString();
  // Con el estado (¿llegó?); si la migración aún no corre, sin él
  // De 1,000 en 1,000 (tope de Supabase); antes se quedaba con los 1,000 más viejos y no salían los chats nuevos
  const leer = (campos) =>
    leerTodo((a, b) => supabase.from("whatsapp_mensajes").select(campos).gte("enviado_en", desde).order("enviado_en", { ascending: false }).range(a, b), 10000);
  const base = "telefono, direccion, via, enviado_en, texto, tipo, paciente:pacientes(*)";
  let { data: mensajes, error } = await leer(`${base}, estado`);
  if (error) ({ data: mensajes, error } = await leer(base));

  const todas = conversaciones(mensajes || []);
  // Chats con nombre de WhatsApp (emojis, "joseanguloinsunsa"…): si en la Agenda ya tiene su nombre
  // real en otra ficha con el mismo número, se muestra ése
  const sinNombre = todas.filter((c) => nombreGenerico(c.nombre)).map((c) => c.telefono);
  if (sinNombre.length) {
    const { data: fichas } = await supabase.from("pacientes").select("whatsapp, nombre").in("whatsapp", sinNombre.slice(0, 500));
    const reales = new Map();
    for (const p of fichas || []) if (!nombreGenerico(p.nombre) && !reales.has(p.whatsapp)) reales.set(p.whatsapp, p.nombre);
    for (const c of todas) if (reales.has(c.telefono) && nombreGenerico(c.nombre)) c.nombre = reales.get(c.telefono);
  }
  const lista = filtrar(todas, f);
  const busqueda = q?.trim() ? buscar(todas, mensajes || [], q) : null;

  return (
    <main className="mx-auto w-full max-w-[720px] pb-28">
      <AlInstante respaldo={20} />
      <BarraSuperior titulo="Mensajes" />
      <Buscador inicial={q || ""} />
      <Avisos compacto />

      {error && (
        <p role="alert" className="mx-5 mb-3 rounded-2xl bg-[#fde2e2] p-4 text-[17px] text-[#9b2424]">
          No pudimos cargar los mensajes. Cierra y vuelve a abrir la app; si sigue, avísale a Jesús.
        </p>
      )}

      {busqueda ? (
        <Resultados q={q} chats={busqueda.chats} hits={busqueda.hits} base="/crm/mensajes" />
      ) : (
        <Lista lista={lista} filtros={filtrosDe(todas)} f={f} base="/crm/mensajes" />
      )}
      <NuevoChat />
      <BarraInferior activo="mensajes" />
    </main>
  );
}
