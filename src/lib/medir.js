/**
 * Anota un paso en Microsoft Clarity para saber dónde se queda la gente (Jesús, 2026-12-21).
 * En Clarity → Filtros → "Eventos inteligentes" se ven las grabaciones y mapas de quienes hicieron cada paso.
 * Cada evento cuenta una vez por visita a la página. NUNCA pasar aquí nombre, teléfono ni respuestas.
 */
const hechos = new Set();

export function medir(evento) {
  if (typeof window === "undefined" || hechos.has(evento)) return;
  hechos.add(evento);
  try {
    window.clarity?.("event", evento);
  } catch {
    // La medición nunca estorba al paciente
  }
}

/** Etiqueta para filtrar las visitas (p. ej. página = implantes). */
export function etiquetar(nombre, valor) {
  try {
    window.clarity?.("set", nombre, valor);
  } catch {
    // igual
  }
}
