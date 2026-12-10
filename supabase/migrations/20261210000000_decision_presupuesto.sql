-- Qué decidió el paciente con su presupuesto, sin anotar montos (correr después de 20261126000000_seguimiento_anuncios.sql).
-- La Dra. Gaby lo marca al cerrar la cita: aceptó · lo va a pensar · no le interesó.
--  * "Lo va a pensar" activa el seguimiento de presupuestos (aunque no haya monto) y, a los 2 días,
--    un pendiente en su libreta "Llamar a …" (lo crea /api/resumen-manana; llamar_creado_en evita repetirlo).
--  * Resultados cuenta "Iniciaron tratamiento" con lo que se hizo en la cita (no necesita montos).

alter table public.citas add column if not exists decision text;
alter table public.citas drop constraint if exists citas_decision_check;
alter table public.citas add constraint citas_decision_check
  check (decision is null or decision in ('acepto', 'pensara', 'no_interesa'));
alter table public.citas add column if not exists llamar_creado_en timestamptz;
