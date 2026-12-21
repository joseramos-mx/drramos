/**
 * Freno sencillo contra quien mande muchos formularios seguidos (robots, bromas).
 * Vive en la memoria del servidor: no es una muralla, pero corta las ráfagas. El tope es amplio
 * porque en los celulares varias personas comparten la misma dirección de internet.
 */
const visitas = new Map();

export function demasiados(request, clave, { max = 20, minutos = 10 } = {}) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  if (!ip) return false;
  const ahora = Date.now();
  if (visitas.size > 5000) visitas.clear();
  const llave = `${clave}|${ip}`;
  const recientes = (visitas.get(llave) || []).filter((t) => ahora - t < minutos * 60000);
  recientes.push(ahora);
  visitas.set(llave, recientes.slice(-(max + 1)));
  return recientes.length > max;
}

/** ¿Lo manda nuestra propia página? Otra web no puede llenar formularios a nombre del visitante. */
export const deOtraPagina = (request) => request.headers.get("sec-fetch-site") === "cross-site";
