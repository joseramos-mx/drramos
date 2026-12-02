/**
 * ¿Pagó un TRATAMIENTO (o dejó anticipo)? Los $500 de la valoración, sin ningún
 * trabajo hecho, son dinero cobrado pero NO quieren decir que aceptó el tratamiento.
 * cita: { estado?, tipo, realizado, pagado_monto }
 */
export const COSTO_VALORACION = 500;

export function pagoTratamiento(cita) {
  const pagado = Number(cita?.pagado_monto) || 0;
  if (pagado <= 0) return false;
  return !(cita.tipo === "valoracion" && !cita.realizado?.length && pagado <= COSTO_VALORACION);
}
