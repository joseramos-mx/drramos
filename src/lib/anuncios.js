/**
 * Anuncios de Meta (campaña 2026-11 A1-A4 y campañas NUEVO de 2026-12) → qué se le contesta al
 * paciente que llegó de cada uno. El id llega en el `referral` del primer
 * mensaje (pacientes.anuncio_id, lo guarda /api/whatsapp).
 *   respuesta → respuesta aprobada (editable en "Mis respuestas") que va en el
 *               primer mensaje cuando sólo pide información
 *   imagen    → foto de public/whatsapp/ que va arriba (primer mensaje y la
 *               plantilla seguimiento_anuncio del día 3)
 * Anuncio nuevo: agregar su id aquí con su respuesta e imagen.
 */
import { imagenWhatsapp } from "@/lib/consultorio";

export const ANUNCIOS = {
  "120252378909490062": { clave: "A1", respuesta: "anuncio_a1", imagen: "A1-valoracion.jpg" },
  "120252378910830062": { clave: "A2", respuesta: "anuncio_a2", imagen: "A2-escaner.jpg" },
  "120252378911410062": { clave: "A3", respuesta: "anuncio_a3", imagen: "A3-paso-a-paso.jpg" },
  "120252378912690062": { clave: "A4", respuesta: "anuncio_a4", imagen: "A4-doctor.jpg" },
  // v2 de A1 y A3 (2026-11-27): mismos carruseles, con el link al número nuevo 618 568 0916
  "120252459543580062": { clave: "A1", respuesta: "anuncio_a1", imagen: "A1-valoracion.jpg" },
  // A1 v2 en su propio conjunto (2026-12-02)
  "120252552688520062": { clave: "A1", respuesta: "anuncio_a1", imagen: "A1-valoracion.jpg" },
  "120252459543680062": { clave: "A3", respuesta: "anuncio_a3", imagen: "A3-paso-a-paso.jpg" },
  // Campañas NUEVO (2026-12-03). Sin respuesta automática: las contesta la Dra. Gaby a mano.
  // La clave sirve para ASISTENTE_ANUNCIOS (p. ej. agregar N1) y la imagen para el seguimiento del día 3.
  // NUEVO 3 (carillas) va al formulario de la página, no a WhatsApp: no trae referral.
  "120252574252500062": { clave: "N1", respuesta: null, imagen: "01-implante.jpg" }, // Implantes Durango, 1-A
  "120252574252510062": { clave: "N1", respuesta: null, imagen: "01-implante.jpg" }, // Implantes Durango, 1-B
  "120252574252650062": { clave: "N2", respuesta: null, imagen: "01-implante.jpg" }, // Ranchos, 2-A
  "120252574252640062": { clave: "N2", respuesta: null, imagen: "01-implante.jpg" }, // Ranchos, 2-B
  "120252571534950062": { clave: "N4", respuesta: null, imagen: "A4-doctor.jpg" }, // Paisanos EE.UU., 4-A
  "120252571535050062": { clave: "N4", respuesta: null, imagen: "A4-doctor.jpg" }, // Paisanos EE.UU., 4-B
  // NUEVO 5 Ranchos v2 (2026-12-12)
  "120252707130360062": { clave: "N5", respuesta: "anuncio_a1", imagen: "A4-doctor.jpg" }, // 5-A video
  "120252707130430062": { clave: "N5", respuesta: "anuncio_a1", imagen: "A4-doctor.jpg" }, // 5-B foto del doctor
};

/** { clave, respuesta, imagen (link público) } del anuncio, o null si no es uno de la campaña. */
export function anuncioDe(anuncioId) {
  const a = ANUNCIOS[String(anuncioId || "")];
  return a ? { ...a, imagen: imagenWhatsapp(a.imagen) } : null;
}
