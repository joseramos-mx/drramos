import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { PERIODOS, calcularResultados, rangoPeriodo } from "./stats";
import ResultadosVista from "./resultados-vista";
import { kpisAnuncios, leerAnunciosMeta, leerPorAnuncioMeta, tablaPorAnuncio } from "./meta-ads";
import { gastoPorCanal, mesDe, tablaFuentes } from "./fuentes";
import { embudoWhatsapp, sinContestar, tiemposRespuesta } from "./stats-whatsapp";
import { resultadosPruebaPrecio } from "@/lib/prueba-precio";
import { leerTodo } from "@/lib/leer-todo";
import { faltaColumna } from "@/lib/decision";
import { ANUNCIOS } from "@/lib/anuncios";

export const dynamic = "force-dynamic";

/**
 * Resultados del consultorio a partir de la agenda: embudo, dinero,
 * origen de los pacientes, tratamientos y listas de acción. La Dra.
 * Gaby no captura nada aquí; todo sale del cierre de cada cita.
 */
export default async function ResultadosPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const periodo = PERIODOS.some((p) => p.value === sp.periodo) ? sp.periodo : "mes";

  const supabase = createClient(await cookies());
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/crm/login?from=/crm/resultados");

  // Volumen de un consultorio: se leen todas las citas y se calcula aquí.
  const CAMPOS =
    "id, inicio, fin, tipo, estado, cotizado, cotizado_monto, realizado, pagado_monto, cierre_completo, paciente:pacientes(id, nombre, whatsapp, origen, anuncio_id, anuncio_titulo)";
  const leerCitas = (campos) => supabase.from("citas").select(campos).order("inicio", { ascending: false });
  let { data: citas, error } = await leerCitas(`${CAMPOS}, decision`);
  // Migración de "decision" sin correr todavía
  if (error && faltaColumna(error, "decision")) ({ data: citas, error } = await leerCitas(CAMPOS));

  const rango = rangoPeriodo(periodo);
  const r = calcularResultados(citas || [], rango);

  // Anuncios de Meta cruzados con los pacientes que llegaron por anuncio
  const meta = await leerAnunciosMeta(rango);
  // Por anuncio: los pacientes guardan el id del anuncio que tocaron
  const deAnuncio = (citas || [])
    .filter((c) => c.paciente?.anuncio_id)
    .map((c) => ({ ...c, paciente: { ...c.paciente, origen: c.paciente.anuncio_id } }));
  // Nombre del anuncio: clave de anuncios.js (A1, N1…) + título que mandó Meta
  const titulos = Object.fromEntries(
    deAnuncio
      .map((c) => {
        const id = c.paciente.anuncio_id;
        const clave = ANUNCIOS[String(id)]?.clave;
        const titulo = c.paciente.anuncio_titulo;
        return [id, clave && titulo ? `${clave} · ${titulo}` : clave || titulo];
      })
      .filter(([, t]) => t)
  );
  const porAnuncio = tablaPorAnuncio(
    meta.conectado && !meta.error ? await leerPorAnuncioMeta(rango) : [],
    calcularResultados(deAnuncio, rango).porOrigen,
    titulos
  );
  const anuncios =
    meta.conectado && !meta.error
      ? { ...meta, porAnuncio, kpis: kpisAnuncios(meta, r.porOrigen.find((o) => o.origen === "anuncio")) }
      : meta;

  // Todas las fuentes: gasto (Meta automático + manual del resto) contra pacientes
  const [{ data: fuentes }, { data: gastos }] = await Promise.all([
    supabase.from("fuentes").select("id, codigo, nombre, canal, de_pago, mensaje").eq("activa", true).order("created_at"),
    supabase.from("fuente_gastos").select("fuente_id, mes, monto"),
  ]);
  const gastos_ = gastoPorCanal({
    fuentes,
    gastos,
    rango,
    gastoMeta: meta.conectado && !meta.error ? meta.gasto : null,
  });
  // WhatsApp: quién escribió, en cuánto se le contestó y a quién no
  const hace30 = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const desdeMensajes = rango.desde && rango.desde < hace30 ? rango.desde : rango.desde ? hace30 : null;
  // De 1,000 en 1,000 (tope de Supabase), de lo nuevo a lo viejo
  const qMensajes = leerTodo((a, b) => {
    let q = supabase
      .from("whatsapp_mensajes")
      .select("telefono, direccion, enviado_en, texto, paciente:pacientes(id, nombre, whatsapp)")
      .order("enviado_en", { ascending: false });
    if (desdeMensajes) q = q.gte("enviado_en", desdeMensajes);
    return q.range(a, b);
  });
  const [{ data: contactos }, { data: mensajesWa }] = await Promise.all([
    supabase.from("pacientes").select("id, origen, whatsapp, primer_mensaje_en").not("primer_mensaje_en", "is", null),
    qMensajes,
  ]);
  const wa = {
    embudo: embudoWhatsapp(contactos, citas, rango),
    tiempos: tiemposRespuesta(mensajesWa, rango),
    sinContestar: sinContestar((mensajesWa || []).filter((m) => m.enviado_en >= hace30)),
    // Prueba de precio: todos los pacientes desde que empezó (no depende del periodo elegido)
    pruebaPrecio: resultadosPruebaPrecio(contactos, citas),
  };

  const filasFuentes = tablaFuentes(r.porOrigen, gastos_, wa.embudo.porOrigen);

  // Estado de la conexión de WhatsApp (para confirmar que llegan mensajes)
  const { data: ultimoWa, count: totalWa } = await supabase
    .from("whatsapp_mensajes")
    .select("enviado_en", { count: "exact" })
    .order("enviado_en", { ascending: false })
    .limit(1);
  const whatsapp = { total: totalWa || 0, ultimo: ultimoWa?.[0]?.enviado_en || null };

  const mes = mesDe(new Date().toISOString());
  const gastoMes = Object.fromEntries((gastos || []).filter((g) => g.mes === mes).map((g) => [g.fuente_id, Number(g.monto)]));

  return (
    <ResultadosVista
      r={r}
      anuncios={anuncios}
      porAnuncio={porAnuncio}
      filasFuentes={filasFuentes}
      fuentes={fuentes || []}
      gastoMes={gastoMes}
      mes={mes}
      whatsapp={whatsapp}
      wa={wa}
      periodo={periodo}
      email={user.email}
      error={error}
    />
  );
}
