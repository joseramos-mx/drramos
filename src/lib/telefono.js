/**
 * Teléfonos en un solo formato para que el mismo paciente no quede dos veces.
 *
 * México: 52 + 10 dígitos. WhatsApp los manda como "5216181234567" o
 * "526181234567"; en la agenda se escriben como "618 123 4567".
 *
 * Extranjeros (paisanos en EE.UU., etc.): se guardan con SU código de país,
 * tal como los manda WhatsApp ("17143191473"). Antes se les ponía 52 a los
 * últimos 10 dígitos y los mensajes salían a un número de México que no
 * existe (Meta respondía 131026, "no tiene WhatsApp").
 */
export function normalizarTelefono(raw) {
  const d = String(raw || "").replace(/\D+/g, "").replace(/^00/, "");
  if (d.length < 10) return d || null;
  // 10 dígitos sin código de país: número de México escrito a mano
  if (d.length === 10) return "52" + d;
  // México con o sin el 1 de celular
  if (d.length === 12 && d.startsWith("52")) return d;
  if (d.length === 13 && d.startsWith("521")) return "52" + d.slice(3);
  // EE.UU. y Canadá: 1 + 10 dígitos
  if (d.length === 11 && d.startsWith("1")) return d;
  // Otro país (ya trae su código): tal cual, hasta 15 dígitos
  if (d.length <= 15 && !d.startsWith("52")) return d;
  // Cualquier otra cosa rara: como antes
  return "52" + d.slice(-10);
}

/** ¿Se le puede mandar WhatsApp? México (10 dígitos o con 52) o extranjero con su código (1 714 …). */
export function telefonoValido(raw) {
  const t = normalizarTelefono(raw);
  if (!t) return false;
  if (t.startsWith("52")) return t.length === 12;
  return t.length >= 11 && t.length <= 15;
}

/** Para mostrar: México "618 123 4567"; extranjero "+1 714 319 1473". */
export function telefonoBonito(raw) {
  const t = normalizarTelefono(raw) || "";
  if (t.length === 12 && t.startsWith("52")) return `${t.slice(2, 5)} ${t.slice(5, 8)} ${t.slice(8)}`;
  if (t.length === 11 && t.startsWith("1")) return `+1 ${t.slice(1, 4)} ${t.slice(4, 7)} ${t.slice(7)}`;
  return t ? `+${t}` : "";
}

/** Últimos 10 dígitos: la llave para buscar al paciente. */
export function diezDigitos(raw) {
  const d = String(raw || "").replace(/\D+/g, "");
  return d.length >= 10 ? d.slice(-10) : null;
}
