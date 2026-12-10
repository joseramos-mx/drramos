import { avisar, supabaseServicio } from "@/lib/mensajes-servidor";
import { diasCerrados } from "@/lib/asistente";
import { normalizarTelefono } from "@/lib/telefono";
import { formatFechaLarga, formatHora, horarioDelDia, hoyDurango, minutosDelDia, proximaApertura, rangoDelDia, sumarDias } from "@/app/agenda/lib";

export const dynamic = "force-dynamic";

/**
 * Citas de mañana que NO confirmaron (Vercel Cron 23:00 UTC = 17:00 Durango, 6 h después del
 * recordatorio de las 11:00). Se le deja a la Dra. Gaby un pendiente en su libreta para llamarles:
 *  - recibió el recordatorio y no tocó "Confirmo mi cita" ni escribió nada,
 *  - el recordatorio no le llegó (número mal o sin WhatsApp),
 *  - no tiene WhatsApp en su ficha.
 * Si escribió algo después del recordatorio, no se le pone: ella ve el chat.
 * Sólo corre con "Recordar la cita un día antes" prendido. Una vez por cita y día.
 */
export async function GET(req) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  const admin = supabaseServicio();
  const { data: config } = await admin.from("asistente_config").select("recordatorios").eq("id", 1).maybeSingle();
  if (config?.recordatorios === false) return Response.json({ omitido: "recordatorios apagados en Ajustes" });

  const ahora = new Date();
  const hoy = hoyDurango(ahora);
  const manana = sumarDias(hoy, 1);
  const { desde, hasta } = rangoDelDia(manana);
  const { data: citas, error } = await admin
    .from("citas")
    .select("id, inicio, notas, recordatorio_enviado_en, recordatorio_error, paciente_id, paciente:pacientes(nombre, whatsapp)")
    .gte("inicio", desde)
    .lt("inicio", hasta)
    .eq("estado", "agendada")
    .order("inicio");
  if (error) return Response.json({ error: "No se pudo leer la agenda" }, { status: 500 });

  // Libreta de hoy si el consultorio sigue abierto; si no, la del día en que abre (antes de la cita)
  const cerrados = await diasCerrados(admin);
  const h = horarioDelDia(hoy);
  const abiertoHoy = h && !cerrados.has(hoy) && minutosDelDia(ahora.toISOString()) < h.cierra;
  const fecha = abiertoHoy ? hoy : proximaApertura(ahora, cerrados).fecha;
  const { data: yaPuestos } = await admin.from("pendientes").select("texto").eq("fecha", fecha);
  const existentes = (yaPuestos || []).map((p) => p.texto);

  const vistos = new Set();
  let n = 0;
  for (const c of citas || []) {
    if (vistos.has(c.paciente_id)) continue; // una por paciente (su primera cita del día)
    vistos.add(c.paciente_id);
    if (/Confirmó por WhatsApp/i.test(c.notas || "")) continue;

    const tel = normalizarTelefono(c.paciente?.whatsapp);
    let motivo;
    if (!tel) motivo = "no tiene WhatsApp; confírmale";
    else if (c.recordatorio_error || !c.recordatorio_enviado_en) motivo = "no le llegó el recordatorio (revisa su número); confírmale";
    else {
      const { count: escribio } = await admin
        .from("whatsapp_mensajes")
        .select("id", { count: "exact", head: true })
        .eq("telefono", tel)
        .eq("direccion", "entrada")
        .gt("enviado_en", c.recordatorio_enviado_en);
      if (escribio) continue;
      motivo = "no ha confirmado";
    }

    const nombre = c.paciente?.nombre || "paciente";
    const diez = String(tel || c.paciente?.whatsapp || "").replace(/\D/g, "").slice(-10);
    const telTexto = diez.length === 10 ? ` (${diez.slice(0, 3)} ${diez.slice(3, 6)} ${diez.slice(6)})` : "";
    const dia = fecha === hoy ? "de mañana" : `del ${formatFechaLarga(manana).replace(",", "")}`;
    const texto = `Llamar a ${nombre}${telTexto}: ${motivo} su cita ${dia} a las ${formatHora(minutosDelDia(c.inicio))}.`;
    if (existentes.includes(texto)) continue;
    await admin.from("pendientes").insert({ fecha, texto });
    n++;
  }

  if (n && abiertoHoy) {
    await avisar(admin, {
      titulo: `${n} paciente${n === 1 ? "" : "s"} sin confirmar su cita de mañana`,
      cuerpo: "Te los dejé en los pendientes del día para llamarles.",
      url: "/agenda",
      siempre: true,
    });
  }
  return Response.json({ fecha, sinConfirmar: n });
}
