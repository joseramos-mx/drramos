import crypto from "node:crypto";
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { demasiados, deOtraPagina } from "@/lib/freno";
import { formularioAMensajes } from "@/lib/formulario-a-mensajes";
import { avisar, supabaseServicio } from "@/lib/mensajes-servidor";
import { limpiarNombre, nombreEscrito } from "@/lib/nombre-paciente";
import { telefonoValido } from "@/lib/telefono";

/**
 * POST /api/lead
 *
 * 1. Persiste el lead en Supabase (tabla public.leads). Sin persistencia
 *    no disparamos pixel: en producción devolvemos 502.
 * 2. Dispara el mismo evento neutral (LeadCualificado) a la Conversions
 *    API de Meta, usando el mismo event_id que el cliente para
 *    deduplicar contra el Pixel browser side. El estado de salud
 *    (track, dientes, motivo, plan) NO se envía a Meta, queda solo en
 *    Supabase.
 * 3. Devuelve la configuración del pixel para que el cliente dispare
 *    fbq con exactamente los mismos parámetros y eventID.
 *
 * Variables de entorno:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   META_PIXEL_ID
 *   META_CAPI_ACCESS_TOKEN
 *   META_TEST_EVENT_CODE (opcional)
 */

const META_GRAPH_VERSION = "v22.0";

// ─────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────
function sha256(value) {
  if (!value) return undefined;
  return crypto
    .createHash("sha256")
    .update(String(value).trim().toLowerCase())
    .digest("hex");
}

function normalizePhone(raw) {
  let d = String(raw || "").replace(/\D+/g, "");
  if (d.length === 10) d = "52" + d;
  return d;
}

function firstName(fullName) {
  if (!fullName) return "";
  return String(fullName).trim().split(/\s+/)[0] || "";
}

// Mapeo del evento interno al evento neutral que va a Meta.
// Sin pistas de padecimiento (HIPAA, política de Meta). Solo value
// y currency como custom_data para optimización de ad spend.
// Valores acordados con negocio para el ticket promedio de cada track.
function toMetaEvent(evento) {
  const value = evento === "LeadReconstruccion" ? 100000 : 50000;
  return { name: "LeadCualificado", value, currency: "MXN" };
}

// ─────────────────────────────────────────────────────────────
//  Supabase
// ─────────────────────────────────────────────────────────────
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function persistToSupabase(lead) {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, skipped: "supabase_unconfigured" };

  const { error } = await supabase.from("leads").insert({
    event_id: lead.eventId,
    evento: lead.evento,
    track: lead.track,
    nombre: lead.nombre,
    whatsapp: lead.whatsapp,
    dientes: lead.answers?.dientes ?? null,
    motivo: lead.answers?.motivo ?? null,
    plan: lead.answers?.plan ?? null,
    fbp: lead.fbp ?? null,
    fbc: lead.fbc ?? null,
    ua: lead.ua ?? null,
    referer: lead.referer ?? null,
  });

  if (error) throw new Error(`supabase: ${error.message}`);
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────
//  Meta Conversions API
// ─────────────────────────────────────────────────────────────
async function sendToMetaCAPI({ lead, meta, request }) {
  const pixelId = process.env.META_PIXEL_ID;
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!pixelId || !token) {
    return { ok: false, skipped: "capi_unconfigured" };
  }

  const headers = request.headers;
  const eventSourceUrl =
    headers.get("referer") ||
    headers.get("origin") ||
    "https://www.drfelipedejesusramos.com/diseno-sonrisa";

  const userAgent = headers.get("user-agent") || "";
  const forwardedFor = headers.get("x-forwarded-for") || "";
  const clientIp = forwardedFor.split(",")[0].trim();

  const phone = normalizePhone(lead.whatsapp);
  const fn = firstName(lead.nombre);

  const event = {
    event_name: meta.name,
    event_time: Math.floor(Date.now() / 1000),
    event_id: lead.eventId,
    action_source: "website",
    event_source_url: eventSourceUrl,
    user_data: {
      ph: phone ? [sha256(phone)] : undefined,
      fn: fn ? [sha256(fn)] : undefined,
      client_user_agent: userAgent || undefined,
      client_ip_address: clientIp || undefined,
      fbp: lead.fbp || undefined,
      fbc: lead.fbc || undefined,
    },
    custom_data: {
      value: meta.value,
      currency: meta.currency,
    },
  };

  event.user_data = Object.fromEntries(
    Object.entries(event.user_data).filter(([, v]) => v !== undefined)
  );

  const body = { data: [event], access_token: token };
  // Solo enviar test_event_code si está definido Y no vacío.
  // En producción esta variable debe estar vacía para que los eventos
  // se contabilicen como reales, no de prueba.
  const testCode = (process.env.META_TEST_EVENT_CODE || "").trim();
  if (testCode) {
    body.test_event_code = testCode;
  }

  const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${pixelId}/events`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "<no body>");
    console.error(
      "[capi] error",
      JSON.stringify({
        status: res.status,
        statusText: res.statusText,
        url,
        eventName: meta.name,
        eventId: lead.eventId,
        evento: lead.evento,
        track: lead.track,
        testEventCode: testCode || null,
        response: text,
      })
    );
    return { ok: false, status: res.status, error: text };
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // CAPI suele devolver { events_received, messages, fbtrace_id }.
    // Si no parsea, no es crítico: el 200 es suficiente.
  }
  return { ok: true, response: json };
}

// ─────────────────────────────────────────────────────────────
//  Handler
// ─────────────────────────────────────────────────────────────
export async function POST(request) {
  if (deOtraPagina(request)) return Response.json({ ok: false, error: "origin" }, { status: 403 });
  if (demasiados(request, "lead")) return Response.json({ ok: false, error: "too_many" }, { status: 429 });

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const { eventId, evento, track, nombre, whatsapp, answers, fbp, fbc } =
    payload || {};

  // Trampa para robots (campo que una persona no ve): se responde "ok" sin guardar nada.
  if (payload?.sitio) return Response.json({ ok: true });

  if (!eventId || !evento || !track || !nombre || !whatsapp || !answers) {
    return Response.json({ ok: false, error: "missing_fields" }, { status: 400 });
  }
  if (typeof eventId !== "string" || eventId.length > 100 || String(nombre).length > 300 || JSON.stringify(answers).length > 2000 || !nombreEscrito(nombre)) {
    return Response.json({ ok: false, error: "invalid_fields" }, { status: 400 });
  }
  // "Valoracion" = formulario corto de /valoracion (anuncios de Google): sin preguntas y sin evento a Meta.
  const deValoracion = evento === "Valoracion";
  if (deValoracion && (!["implantes", "coronas", "estetica", "general"].includes(track) || !telefonoValido(whatsapp))) {
    return Response.json({ ok: false, error: "invalid_fields" }, { status: 400 });
  }
  if (!deValoracion && evento !== "LeadReconstruccion" && evento !== "LeadDisenoSonrisa") {
    return Response.json({ ok: false, error: "invalid_event" }, { status: 400 });
  }

  const lead = {
    eventId,
    evento,
    track,
    nombre: limpiarNombre(nombre),
    whatsapp: String(whatsapp).trim().slice(0, 40),
    answers,
    fbp,
    fbc,
    receivedAt: new Date().toISOString(),
    ua: request.headers.get("user-agent") || "",
    referer: request.headers.get("referer") || "",
  };

  // 1) Persistir en Supabase (único destino).
  let persisted = false;
  try {
    const supa = await persistToSupabase(lead);
    if (supa.ok) persisted = true;
  } catch (err) {
    console.error("[lead] persistencia falló", err);
    // En dev devolvemos el detalle al cliente para debug rápido.
    // En producción solo el código genérico.
    const body =
      process.env.NODE_ENV === "production"
        ? { ok: false, error: "persistence_failed" }
        : { ok: false, error: "persistence_failed", detail: String(err?.message || err) };
    return Response.json(body, { status: 502 });
  }

  if (!persisted) {
    if (process.env.NODE_ENV === "production") {
      return Response.json({ ok: false, error: "no_persistence" }, { status: 502 });
    }
    console.log("[lead] dev, sin destino persistente:", lead);
  }

  // 2) Meta CAPI con evento neutral.
  const meta = toMetaEvent(lead.evento);
  const capi = deValoracion
    ? { ok: false, skipped: "valoracion" }
    : await sendToMetaCAPI({ lead, meta, request }).catch((err) => {
        console.error("[capi] excepción", err);
        return { ok: false, error: String(err) };
      });

  // 2b) A la bandeja de Mensajes de la Dra. Gaby (sin frenar la respuesta al paciente)
  if (persisted && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    after(async () => {
      try {
        const admin = supabaseServicio();
        const { data: fila } = await admin
          .from("leads")
          .select("id, nombre, whatsapp, track, motivo, plan, referer, created_at")
          .eq("event_id", lead.eventId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        const telefono = fila && (await formularioAMensajes(admin, fila));
        if (telefono) await avisar(admin, { titulo: fila.nombre || "Formulario de la página", cuerpo: "Llenó el formulario de la página", telefono });
      } catch (err) {
        console.error("[lead] a Mensajes", err?.message || err);
      }
    });
  }

  if (deValoracion) return Response.json({ ok: true, persisted });

  // 3) Devolver config para que el cliente dispare fbq con mismos params.
  return Response.json({
    ok: true,
    persisted,
    capi,
    pixel: {
      eventName: meta.name,
      eventId: lead.eventId,
      value: meta.value,
      currency: meta.currency,
    },
  });
}
