/**
 * Nombres de pacientes. El mismo número puede ser de una familia (la hija agenda para ella y
 * para su mamá): cada persona tiene su ficha con el mismo WhatsApp y NO se deben juntar.
 */

const normal = (t) =>
  String(t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Nombre escrito en un formulario PÚBLICO: sólo letras. Ese nombre sale en el WhatsApp del consultorio
 * ("Hola, Ana…") hacia el número que hayan tecleado: sin esto, alguien podría mandar enlaces o anuncios
 * a terceros a nombre del doctor. El punto lleva espacio ("Ma. Elena") para que "sitio.com" no sea enlace.
 */
export const limpiarNombre = (nombre) =>
  String(nombre || "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}.'’ -]+/gu, " ")
    .replace(/\.+/g, ". ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

/** ¿Trae al menos dos letras seguidas? */
export const nombreEscrito = (nombre) => /\p{L}{2,}/u.test(limpiarNombre(nombre));

/** Nombre que no es de una persona: vacío, "WhatsApp 618…" o un usuario de WhatsApp ("joseanguloinsunsa", "ana_87"). */
export function nombreGenerico(nombre) {
  const n = String(nombre || "").trim();
  if (!n || /^WhatsApp /.test(n)) return true;
  if (/\s/.test(n)) return /\d/.test(n) && !/[a-záéíóúñ]{3,}\s+[a-záéíóúñ]{3,}/i.test(n);
  return /\d|_|\./.test(n) || n.length >= 12 || n === n.toLowerCase();
}

/** Primer nombre para saludar, o "" si el nombre no sirve para eso. */
export function primerNombre(nombre) {
  return nombreGenerico(nombre) ? "" : nombreDePila(nombre);
}

/**
 * Nombre de pila de un nombre que dio la persona. Con abreviatura no se saluda "Ma.":
 * "Ma. del Pilar Deras" → "María del Pilar"; "J. Jesús Soto" → "Jesús"; "Fco. Javier" → "Javier".
 */
export function nombreDePila(nombre) {
  const partes = String(nombre || "").trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return "";
  const bonito = (p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
  if (/^(ma\.?|m[aª]\.|mª)$/i.test(partes[0]) && partes[1]) {
    const nexos = [];
    let i = 1;
    while (i < partes.length - 1 && /^(de|del|la|las|los)$/i.test(partes[i])) nexos.push(partes[i++].toLowerCase());
    return ["María", ...nexos, bonito(partes[i])].join(" ");
  }
  const abreviado = /^(\p{L}|\p{L}{1,4}\.)$/u.test(partes[0]);
  return bonito(abreviado && partes[1] ? partes[1] : partes[0]);
}

/** ¿Las dos fichas son de la misma persona? (una sin nombre real, o los mismos dos primeros nombres) */
export function mismaPersona(a, b) {
  if (nombreGenerico(a) || nombreGenerico(b)) return true;
  const x = normal(a).split(" ");
  const y = normal(b).split(" ");
  if (x[0] !== y[0]) return false;
  return !x[1] || !y[1] || x[1] === y[1];
}
