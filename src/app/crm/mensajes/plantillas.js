/**
 * Mensajes aprobados (plantillas) para escribirle a un paciente que no ha
 * escrito o que lleva más de 24 h sin escribir. El `nombre` y el `texto`
 * deben ser IDÉNTICOS a los que se den de alta en WhatsApp Manager
 * (categoría Utilidad, idioma Español (MEX)). Ver estrategia/conexion-whatsapp.md.
 * Nunca precios ni promesas: es publicidad de salud.
 *
 * Versión 2 (textos más cortos, 2026-11-26): `textoV2` / `botonesV2` son los textos
 * editados en WhatsApp Manager. Mientras Meta no los apruebe se sigue mandando lo de
 * siempre; con PLANTILLAS_V2=1 en Vercel se usan los nuevos (y las plantillas nuevas
 * seguimiento_presupuesto_v2, seguimiento_presupuesto_30, seguimiento_consulta_cita y
 * seguimiento_anuncio). Ver estrategia/pr-imagenes-y-ventas.md.
 */

/** ¿Ya están aprobadas en Meta las plantillas nuevas? (variable PLANTILLAS_V2=1, sólo servidor) */
export const plantillasV2 = () => process.env.PLANTILLAS_V2 === "1";

/** La plantilla con el texto y los botones que valen hoy (los nuevos si `v2`). */
export function vigente(p, v2 = plantillasV2()) {
  if (!p || !v2) return p;
  return { ...p, nombre: p.nombreV2 || p.nombre, titulo: p.tituloV2 || p.titulo, texto: p.textoV2 || p.texto, botones: p.botonesV2 || p.botones, campos: p.camposV2 || p.campos };
}

/** Las plantillas que la Dra. Gaby puede elegir hoy (las `soloV2` sólo con PLANTILLAS_V2=1). */
export const plantillasAMano = (v2 = plantillasV2()) => PLANTILLAS.filter((p) => v2 || !p.soloV2).map((p) => vigente(p, v2));

export const PLANTILLAS = [
  {
    nombre: "contacto_consultorio",
    titulo: "Saludo para iniciar",
    texto:
      "Hola {{1}}, le escribimos del consultorio del Dr. Felipe de Jesús Ramos Sotelo. Quedamos atentos a lo que necesite; puede responder este mensaje para agendar o resolver sus dudas.",
    // V2 (2026-12-01): invita a agendar con lo que distingue al doctor. Plantilla NUEVA en Meta
    // (Marketing) para no dejar a la Dra. Gaby sin la vieja mientras la revisan.
    nombreV2: "invitacion_valoracion",
    tituloV2: "Invitar a agendar",
    textoV2:
      "Hola {{1}}, le escribe la asistente del Dr. Felipe Ramos 😊\n\nSi ha pensado en mejorar su sonrisa, así trabaja el doctor:\n• Escanea sus dientes en 3D, *sin pastas*\n• Diseña y fabrica su trabajo aquí mismo, en su propio laboratorio\n• Le da un presupuesto claro, con *6 meses sin intereses*\n\nMás de 30 años de experiencia cuidando cada detalle. ¿Le apartamos una valoración?",
    botonesV2: ["Agendar valoración", "Tengo una duda", "Ya no, gracias"],
    campos: ["Nombre del paciente"],
  },
  {
    // Para quien llenó el formulario de la página y todavía no ha escrito (Marketing, 2026-12-09).
    // "Prefiero que me llamen" le llega a la Dra. Gaby como mensaje del paciente.
    nombre: "formulario_valoracion",
    soloV2: true,
    titulo: "Llenó el formulario de la página",
    texto:
      "Hola {{1}}, gracias por llenar el formulario en nuestra página 😊\n\nEl Dr. Felipe de Jesús Ramos Sotelo, cirujano dentista en Durango, te ofrece más de 30 años de experiencia en *odontología estética, diseño de sonrisa, prótesis dental y rehabilitación con implantes*. ¡Tu sonrisa merece ser tratada como obra de arte!\n\n🎓 Fundador de la licenciatura en Médico Cirujano Odontólogo de la UNES\n📚 Autor del libro *El Arte de Hacer Dientes*\n🦷 Escáner 3D sin pastas y laboratorio propio\n\nEl primer paso es tu valoración: el doctor revisa tu caso y te da un presupuesto claro, con *6 meses sin intereses*. ¿Te apartamos un horario?\n\nCédula profesional 2867590",
    botones: ["Agendar valoración", "Tengo una duda", "Prefiero que me llamen"],
    campos: ["Nombre del paciente"],
  },
  {
    // Sólo con PLANTILLAS_V2=1 (plantilla nueva). La Dra. Gaby escribe el aviso con sus palabras.
    nombre: "aviso_consultorio",
    soloV2: true,
    titulo: "Aviso (trabajo listo, cambio, documento…)",
    texto:
      "Hola {{1}}, le escribe la asistente del Dr. Felipe Ramos con un aviso:\n\n{{2}}\n\nSi tiene alguna duda, responda este mensaje.",
    campos: ["Nombre del paciente", "El aviso, con sus palabras"],
    // El aviso puede ser largo: caja grande (WhatsApp no deja renglones aparte dentro del dato)
    largos: [1],
  },
  {
    nombre: "recordatorio_cita",
    titulo: "Recordatorio de cita",
    texto:
      "Hola {{1}}, le recordamos su cita de *mañana* con el Dr. Felipe Ramos.\n\nDía: *{{2}}*\nHora: *{{3}}*\nLugar: Prol. Gómez Palacio 501 Pte., Zona Centro\n\n¿Nos confirma su asistencia? Toque un botón o responda este mensaje.",
    textoV2:
      "Hola {{1}}, le recordamos su cita de *mañana* con el Dr. Felipe Ramos.\n\nDía: *{{2}}*\nHora: *{{3}}*\nLugar: Prol. Gómez Palacio 501 Pte., Zona Centro\n\n¿Nos confirma su asistencia? Toque un botón o responda este mensaje.",
    campos: ["Nombre del paciente", "Día (ej. jueves 23 de octubre)", "Hora (ej. 10:30)"],
    // Respuestas rápidas, en este orden, idénticas en WhatsApp Manager
    botones: ["Confirmo mi cita", "Cambiar mi cita", "Cancelar mi cita"],
  },
  {
    nombre: "seguimiento_consulta",
    titulo: "Seguimiento",
    texto:
      "Hola {{1}}, ¿cómo se ha sentido después de su consulta con el Dr. Felipe? 😊 Si tiene cualquier duda o molestia, aquí estamos; puede responder este mensaje y con gusto le atendemos.",
    // V2: para quien NO tiene cita próxima. Si la tiene, el sistema manda seguimiento_consulta_cita (con su fecha)
    textoV2:
      "Hola {{1}}, ¿cómo se ha sentido después de su consulta con el Dr. Felipe? 😊 Para continuar con su tratamiento, le apartamos su siguiente cita. Elija un horario aquí abajo 👇",
    botonesV2: ["Agendar mi cita", "Tengo una duda"],
    campos: ["Nombre del paciente"],
  },
];

/**
 * Plantillas que manda SÓLO el sistema (al bloquear un horario con citas).
 * También se dan de alta en WhatsApp Manager, con sus botones de respuesta rápida.
 */
export const PLANTILLAS_SISTEMA = [
  {
    nombre: "cita_reagendar",
    titulo: "Pedir que cambie su cita (bloqueo)",
    texto:
      "Hola {{1}}, le escribimos del consultorio del Dr. Felipe de Jesús Ramos Sotelo. Por un imprevisto no podremos atenderle el {{2}} a las {{3}}; le ofrecemos una disculpa. Toque un botón para elegir otro horario o hablar con la asistente del Dr. Felipe.",
    textoV2:
      "Hola {{1}}, el Dr. Felipe no podrá atenderle el *{{2}}* a las *{{3}}*. Una disculpa. ¿Le cambiamos su cita? Elija otro horario aquí abajo 👇",
    campos: ["Nombre del paciente", "Día", "Hora"],
    botones: ["Elegir otro horario", "Hablar con la asistente del doctor"],
    botonesV2: ["Elegir otro horario", "Hablar con la asistente"],
  },
  {
    nombre: "cita_cancelada",
    titulo: "Avisar que se canceló su cita (bloqueo)",
    texto:
      "Hola {{1}}, le escribimos del consultorio del Dr. Felipe de Jesús Ramos Sotelo. Por un imprevisto tuvimos que cancelar su cita del {{2}} a las {{3}}; le ofrecemos una disculpa. Toque un botón para elegir otro horario o hablar con la asistente del Dr. Felipe.",
    textoV2:
      "Hola {{1}}, tuvimos que cancelar su cita del *{{2}}* a las *{{3}}*. Una disculpa. Elija un nuevo horario aquí abajo y se lo apartamos de inmediato 👇",
    campos: ["Nombre del paciente", "Día", "Hora"],
    botones: ["Elegir otro horario", "Hablar con la asistente del doctor"],
    botonesV2: ["Elegir otro horario", "Hablar con la asistente"],
  },
  {
    nombre: "cita_agendada",
    titulo: "Confirmación al agendar (la Dra. Gaby en la agenda)",
    texto:
      "Hola {{1}}, ¡su cita quedó agendada! ✅\n\nDía: *{{2}}*\nHora: *{{3}}*\nLugar: Prol. Gómez Palacio 501 Pte., Zona Centro\n\nLe atiende el Dr. Felipe Ramos. Si necesita cambiarla, toque un botón.",
    textoV2:
      "Hola {{1}}, ¡su cita quedó agendada! ✅\n\nDía: *{{2}}*\nHora: *{{3}}*\nLugar: Prol. Gómez Palacio 501 Pte., Zona Centro\n\nLe atiende el Dr. Felipe Ramos. Si necesita cambiarla, toque un botón.",
    campos: ["Nombre del paciente", "Día", "Hora"],
    botones: ["Confirmo mi cita", "Cambiar mi cita", "Cancelar mi cita"],
  },
  {
    nombre: "cita_falto",
    titulo: "Cuando no vino a su cita",
    texto:
      "Hola {{1}}, le escribimos del consultorio del Dr. Felipe de Jesús Ramos Sotelo. Notamos que no pudo venir a su cita del {{2}} a las {{3}}. Si gusta, toque un botón para elegir otro horario o hablar con la asistente del Dr. Felipe.",
    textoV2:
      "Hola {{1}}, le extrañamos en su cita del *{{2}}* a las *{{3}}*. ¿Le apartamos otro horario? Elija uno aquí abajo 👇",
    campos: ["Nombre del paciente", "Día", "Hora"],
    botones: ["Elegir otro horario", "Hablar con la asistente del doctor"],
    botonesV2: ["Elegir otro horario", "Hablar con la asistente"],
  },
  {
    nombre: "resena_google",
    titulo: "Pedir opinión en Google (al terminar su tratamiento)",
    texto:
      "Hola {{1}}, gracias por su confianza en el consultorio del Dr. Felipe de Jesús Ramos Sotelo. Si quedó contento con su atención, nos ayudaría mucho que compartiera su opinión en Google: {{2}} ¡Muchas gracias!",
    campos: ["Nombre del paciente", "Link para dejar la opinión"],
    botones: [],
    // V2 (2026-12-01): plantilla NUEVA resena_google_v2, sin link en el texto; botón "Dejar mi opinión
    // en Google" (URL fija en WhatsApp Manager)
    nombreV2: "resena_google_v2",
    textoV2:
      "Hola {{1}}, fue un gusto atenderle 😊\n\nEl Dr. Felipe diseñó y fabricó su trabajo pieza por pieza, en su propio laboratorio. Muchas personas en Durango no se animan a arreglar su sonrisa por miedo o desconfianza; *su experiencia les puede ayudar a decidirse.*\n\n¿Nos regala un minuto para contarla en Google? Toque el botón de abajo. ¡Mil gracias!",
    camposV2: ["Nombre del paciente"],
    botonesV2: ["Dejar mi opinión en Google"],
  },
  {
    nombre: "seguimiento_presupuesto",
    titulo: "Seguimiento del plan de tratamiento (3 días y 1 mes después)",
    texto:
      "Hola {{1}}, le escribimos del consultorio del Dr. Felipe de Jesús Ramos Sotelo. ¿Pudo revisar el plan de tratamiento que le preparamos en su cita del {{2}}? Si tiene dudas o quiere agendar, con gusto le ayudamos.",
    campos: ["Nombre del paciente", "Día de la valoración"],
    botones: ["Quiero agendar", "Tengo una duda", "Ya no, gracias"],
  },
  // ── Plantillas NUEVAS (sólo con PLANTILLAS_V2=1, cuando Meta las apruebe) ──
  {
    nombre: "seguimiento_presupuesto_v2",
    titulo: "Seguimiento del plan de tratamiento (3 días después)",
    texto:
      "Hola {{1}}, ¿pudo revisar su plan de tratamiento? Con el Dr. Felipe su trabajo se *diseña y se fabrica aquí mismo*, en su laboratorio propio, a su medida y con *6 meses sin intereses*. ¿Le apartamos su cita para empezar?",
    campos: ["Nombre del paciente"],
    botones: ["Quiero empezar", "Tengo una duda", "Ya no, gracias"],
  },
  {
    nombre: "seguimiento_presupuesto_30",
    titulo: "Seguimiento del plan de tratamiento (1 mes después)",
    texto:
      "Hola {{1}}, sabemos que decidirse por un tratamiento no es fácil. Por si le ayuda: • *6 meses sin intereses* y, en muchos casos, el tratamiento se puede hacer *por etapas* • Todo se diseña y se fabrica aquí mismo, en el laboratorio del Dr. Felipe • Más de *30 años de experiencia* cuidando cada detalle. Si tiene alguna duda, con gusto se la resolvemos por aquí. ¿Le apartamos su cita para empezar?",
    campos: ["Nombre del paciente"],
    botones: ["Quiero empezar", "Tengo una duda", "Ya no, gracias"],
  },
  {
    nombre: "seguimiento_consulta_cita",
    titulo: "Seguimiento después de su consulta (tiene cita próxima)",
    texto:
      "Hola {{1}}, ¿cómo se ha sentido después de su consulta con el Dr. Felipe? 😊 Le esperamos en su próxima cita el *{{2}}* a las *{{3}}*. Si tiene alguna duda o molestia, aquí estamos.",
    campos: ["Nombre del paciente", "Día", "Hora"],
    botones: ["Confirmo mi cita", "Cambiar mi cita", "Tengo una duda"],
  },
  {
    nombre: "seguimiento_anuncio",
    titulo: "Seguimiento a quien llegó de un anuncio y no agendó (día 3)",
    // Encabezado: IMAGEN (la de su anuncio A1-A4, la pone el sistema)
    imagen: true,
    texto:
      "Hola {{1}}, gracias por escribirnos. Sabemos que decidir sobre su sonrisa no es fácil. En su valoración, el Dr. Felipe: • Escanea sus dientes en 3D, *sin pastas* • Le explica sus opciones con calma • Le da un presupuesto claro, con *6 meses sin intereses*. Más de 30 años de experiencia y laboratorio propio. ¿Le apartamos un lugar esta semana?",
    campos: ["Nombre del paciente"],
    botones: ["Agendar valoración", "Tengo una duda", "No me interesa"],
  },
];

/** Texto final con los {{n}} reemplazados (para guardarlo y mostrarlo en el chat). */
export function rellenar(texto, valores) {
  return texto.replace(/\{\{(\d+)\}\}/g, (_, n) => valores[Number(n) - 1] || `{{${n}}}`);
}
