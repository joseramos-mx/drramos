import { avisar, supabaseServicio } from "@/lib/mensajes-servidor";
import { diasCerrados } from "@/lib/asistente";
import { formulariosPendientes } from "@/lib/formulario-a-mensajes";
import { DESCANSO, TRATAMIENTOS, horarioDelDia, hoyDurango, isoDesde, labelDe, proximaApertura, rangoDelDia, sumarDias, textoLlamar } from "@/app/agenda/lib";
import { faltaColumna } from "@/lib/decision";

export const dynamic = "force-dynamic";

/** Horas que se le dan al paciente para responder a un aviso por bloqueo antes de recordarle a la Dra. Gaby (10: lo avisado antes de las 23:00 se recuerda a las 9:00). */
const HORAS_PARA_RESPONDER = 10;

/**
 * Resumen de la mañana para la Dra. Gaby (de 21:00 a 8:00 su celular no
 * suena). Lo llama Vercel Cron a las 9:00 de Durango (vercel.json) con
 * `Authorization: Bearer CRON_SECRET`.
 *  1. Quién escribió en la noche y cuántas eran urgencias.
 *  2. Pacientes avisados por un bloqueo que no respondieron: se le deja un
 *     pendiente en su libreta ("Llamar a …") para el día en que abre.
 *  3. Valoraciones marcadas "Lo va a pensar" hace 2 días: pendiente para llamarles.
 * Los avisos no llevan contenido (se ven con el celular bloqueado).
 */
export async function GET(req) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  const admin = supabaseServicio();
  const hoy = hoyDurango();

  // 0. Formularios de la página que no hayan llegado a Mensajes (respaldo; normalmente llegan al momento)
  await formulariosPendientes(admin).catch((e) => console.error("[resumen] formularios", e?.message || e));

  // 1. La noche
  const { data: filas } = await admin
    .from("whatsapp_mensajes")
    .select("telefono")
    .eq("direccion", "entrada")
    .gte("enviado_en", isoDesde(sumarDias(hoy, -1), DESCANSO.desde))
    .lt("enviado_en", isoDesde(hoy, DESCANSO.hasta));
  const telefonos = [...new Set((filas || []).map((f) => f.telefono))];
  let urgencias = 0;
  if (telefonos.length) {
    const { data: pacientes } = await admin.from("pacientes").select("etiquetas").in("whatsapp", telefonos);
    urgencias = (pacientes || []).filter((p) => (p.etiquetas || []).includes("urgencia")).length;
  }

  // 2. Avisados por un bloqueo que no hicieron nada
  const cerrados = await diasCerrados(admin);
  const abreHoy = Boolean(horarioDelDia(hoy)) && !cerrados.has(hoy);
  const fechaLibreta = abreHoy ? hoy : proximaApertura(new Date(), cerrados).fecha;
  const { data: sinRespuesta } = await admin
    .from("citas")
    .select("id, inicio, estado, aviso_bloqueo_en, paciente_id, paciente:pacientes(nombre, whatsapp)")
    .not("aviso_bloqueo_en", "is", null)
    .is("aviso_recordado_en", null)
    .lte("aviso_bloqueo_en", new Date(Date.now() - HORAS_PARA_RESPONDER * 3600 * 1000).toISOString());
  let porLlamar = 0;
  for (const c of sinRespuesta || []) {
    // Cancelada por el consultorio: si ya tiene otra cita (la agendó ella o el paciente), ya quedó
    if (c.estado === "cancelada") {
      const { count } = await admin
        .from("citas")
        .select("id", { count: "exact", head: true })
        .eq("paciente_id", c.paciente_id)
        .neq("estado", "cancelada")
        .gt("created_at", c.aviso_bloqueo_en);
      if (count) {
        await admin.from("citas").update({ aviso_bloqueo_en: null }).eq("id", c.id);
        continue;
      }
    }
    // ¿Escribió algo después del aviso (un "ok", una pregunta) sin que se resolviera? Se le dice a la Dra. Gaby que revise el chat
    const { count: escribio } = await admin
      .from("whatsapp_mensajes")
      .select("id", { count: "exact", head: true })
      .eq("paciente_id", c.paciente_id)
      .eq("direccion", "entrada")
      .gt("enviado_en", c.aviso_bloqueo_en);
    await admin.from("pendientes").insert({
      fecha: fechaLibreta,
      texto: textoLlamar({ nombre: c.paciente?.nombre, whatsapp: c.paciente?.whatsapp, inicio: c.inicio, cancelada: c.estado === "cancelada", escribio: Boolean(escribio) }),
    });
    await admin.from("citas").update({ aviso_recordado_en: new Date().toISOString() }).eq("id", c.id);
    porLlamar++;
  }

  // 3. "Lo va a pensar" hace 2 días: pendiente en la libreta para llamarle
  const porPensar = await llamarPorPensar(admin, hoy, fechaLibreta).catch((e) => {
    console.error("[resumen] por pensar", e?.message || e);
    return 0;
  });

  if (telefonos.length) {
    const n = telefonos.length;
    await avisar(admin, {
      titulo: `🌅 Anoche escribieron ${n} paciente${n === 1 ? "" : "s"}`,
      cuerpo: urgencias ? `${urgencias} marcada${urgencias === 1 ? "" : "s"} como urgencia. Revisa Pendientes.` : "Revisa Pendientes para ver a quién falta contestar.",
      url: "/crm/mensajes",
      siempre: true,
    });
  }
  if (porLlamar && abreHoy) {
    await avisar(admin, {
      titulo: `📞 ${porLlamar} paciente${porLlamar === 1 ? "" : "s"} no respondi${porLlamar === 1 ? "ó" : "eron"} al cambio de cita`,
      cuerpo: "Te los dejé en los pendientes del día para llamarles.",
      url: "/agenda",
      siempre: true,
    });
  }
  return Response.json({ escribieron: telefonos.length, urgencias, porLlamar, porPensar, fechaLibreta });
}

/** Días después de la valoración en que se le recuerda llamar a quien "lo va a pensar". */
const DIAS_PARA_LLAMAR = 2;

/**
 * Valoraciones marcadas "Lo va a pensar" de hace 2 días o más (máx. 7, por si el consultorio cerró)
 * sin tratamiento hecho ni otra cita después: "Llamar a Ana (618 123 4567): lo iba a pensar (Implantes)".
 * Una vez por cita (citas.llamar_creado_en). Sin la migración de "decision" no hace nada.
 */
async function llamarPorPensar(admin, hoy, fechaLibreta) {
  const { data: citas, error } = await admin
    .from("citas")
    .select("id, inicio, cotizado, realizado, paciente_id, paciente:pacientes(nombre, whatsapp)")
    .eq("estado", "asistio")
    .eq("decision", "pensara")
    .is("llamar_creado_en", null)
    .gte("inicio", rangoDelDia(sumarDias(hoy, -7)).desde)
    .lt("inicio", rangoDelDia(sumarDias(hoy, -DIAS_PARA_LLAMAR)).hasta);
  if (error) {
    if (faltaColumna(error, "decision") || faltaColumna(error, "llamar_creado_en")) return 0;
    throw error;
  }
  let n = 0;
  for (const c of citas || []) {
    const marcar = () => admin.from("citas").update({ llamar_creado_en: new Date().toISOString() }).eq("id", c.id);
    const { count } = await admin
      .from("citas")
      .select("id", { count: "exact", head: true })
      .eq("paciente_id", c.paciente_id)
      .neq("estado", "cancelada")
      .gt("inicio", c.inicio);
    if (count || c.realizado?.length) {
      await marcar(); // ya regresó o agendó: no hace falta llamar
      continue;
    }
    const tel = String(c.paciente?.whatsapp || "").replace(/\D/g, "").slice(-10);
    const telTexto = tel.length === 10 ? ` (${tel.slice(0, 3)} ${tel.slice(3, 6)} ${tel.slice(6)})` : "";
    const que = (c.cotizado || []).map((t) => labelDe(TRATAMIENTOS, t)).join(" + ");
    await admin.from("pendientes").insert({
      fecha: fechaLibreta,
      texto: `Llamar a ${c.paciente?.nombre || "paciente"}${telTexto}: lo iba a pensar${que ? ` (${que})` : ""}. ¿Le quedó alguna duda de su plan?`,
    });
    await marcar();
    n++;
  }
  return n;
}
