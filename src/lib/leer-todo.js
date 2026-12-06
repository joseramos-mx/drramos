/**
 * Supabase entrega como máximo 1,000 filas por consulta. Esto pide de
 * 1,000 en 1,000, de lo más NUEVO a lo más viejo (si se llega al tope,
 * lo que queda fuera es lo viejo), y lo regresa de lo viejo a lo nuevo.
 *
 * consulta(desde, hasta) debe armar la consulta completa cada vez, ya
 * ordenada de lo más nuevo a lo más viejo, y terminar en .range(desde, hasta).
 */
const PAGINA = 1000;

export async function leerTodo(consulta, tope = 20000) {
  const filas = [];
  for (let desde = 0; desde < tope; desde += PAGINA) {
    const { data, error } = await consulta(desde, Math.min(desde + PAGINA, tope) - 1);
    if (error) return { data: filas.length ? filas.reverse() : null, error };
    filas.push(...(data || []));
    if (!data || data.length < PAGINA) break;
  }
  return { data: filas.reverse(), error: null };
}
