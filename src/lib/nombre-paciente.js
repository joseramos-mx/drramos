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

/** Nombre que no es de una persona: vacío, "WhatsApp 618…" o un usuario de WhatsApp ("joseanguloinsunsa", "ana_87"). */
export function nombreGenerico(nombre) {
  const n = String(nombre || "").trim();
  if (!n || /^WhatsApp /.test(n)) return true;
  if (/\s/.test(n)) return /\d/.test(n) && !/[a-záéíóúñ]{3,}\s+[a-záéíóúñ]{3,}/i.test(n);
  return /\d|_|\./.test(n) || n.length >= 12 || n === n.toLowerCase();
}

/** Primer nombre para saludar, o "" si el nombre no sirve para eso. */
export function primerNombre(nombre) {
  if (nombreGenerico(nombre)) return "";
  const p = String(nombre).trim().split(/\s+/)[0];
  return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
}

/** ¿Las dos fichas son de la misma persona? (una sin nombre real, o los mismos dos primeros nombres) */
export function mismaPersona(a, b) {
  if (nombreGenerico(a) || nombreGenerico(b)) return true;
  const x = normal(a).split(" ");
  const y = normal(b).split(" ");
  if (x[0] !== y[0]) return false;
  return !x[1] || !y[1] || x[1] === y[1];
}
