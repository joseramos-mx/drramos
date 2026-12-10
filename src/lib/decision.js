/**
 * Qué decidió el paciente con su presupuesto (citas.decision), sin montos:
 * la Dra. Gaby prefiere no anotar cuánto se cotiza o se cobra.
 * Antes de correr la migración 20261210000000 la columna no existe: quien la lea o escriba
 * debe usar `faltaColumna` para reintentar sin ella y no romper la agenda.
 */
export const DECISIONES = [
  { value: "acepto", label: "Aceptó (empezó hoy o ya agendó)" },
  { value: "pensara", label: "Lo va a pensar" },
  { value: "no_interesa", label: "No le interesó" },
];

export const DECISION_OK = new Set(DECISIONES.map((d) => d.value));

export function textoDecision(v) {
  return DECISIONES.find((d) => d.value === v)?.label || "Sin marcar";
}

/** ¿El error de Supabase es porque todavía no existe la columna (migración sin correr)? */
export function faltaColumna(error, columna) {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" || String(error.message || "").includes(columna);
}
