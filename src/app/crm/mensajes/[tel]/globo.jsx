import { CheckIcon, ChecksIcon, ClipboardTextIcon, FileTextIcon, PhoneIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { telefonoBonito } from "@/lib/telefono";
import { horaDe, resumenDe, separarBotones } from "../lib";

/**
 * Un mensaje del chat. Fotos, audios, videos y documentos se abren con
 * /crm/mensajes/archivo/[id] (link firmado al bucket privado).
 */
export default function Globo({ m, archivoUrl, cita = null, telefono = "" }) {
  if (m.tipo === "formulario") return <TarjetaFormulario telefono={telefono || m.telefono} m={m} />;
  const mio = m.direccion === "salida";
  // Quién lo mandó: ella (app/api), el asistente virtual (robot) o un mensaje automático (recordatorio,
  // plantillas de cita, botones). Cada uno con su color para que nunca se confundan.
  const quien = !mio ? "paciente" : m.via === "asistente" ? "robot" : m.via === "recordatorio" ? "auto" : "ella";
  const fondo = { paciente: "rounded-bl-md bg-white", ella: "rounded-br-md bg-[#efe3cc]", robot: "rounded-br-md bg-[#dcebdc]", auto: "rounded-br-md bg-[#dfe6f0]" }[quien];
  const url = archivoUrl || `/crm/mensajes/archivo/${m.id}`;
  const tieneArchivo = Boolean(m.media_id || m.media_ruta || archivoUrl);
  // "[Botones: A · B]" al final del texto → botoncitos, como los ve el paciente
  const { texto, botones } = separarBotones(m.texto);

  return (
    <li className={`flex ${mio ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-[20px] p-1 shadow-[0_1px_1px_rgba(28,26,23,0.08)] sm:max-w-[75%] ${fondo}`}
      >
        {cita && (
          // A qué mensaje contesta (como en WhatsApp: una cajita arriba con el mensaje citado)
          <div className="mx-1 mt-1 rounded-[14px] border-l-4 border-[#b89968] bg-[#1c1a17]/[0.05] px-3 py-1.5">
            <p className="text-[13px] font-semibold text-[#8a6d3f]">
              {cita.perdido ? "Contestó a un mensaje anterior" : cita.direccion === "salida" ? "Contestó a tu mensaje" : "Contestó a su mensaje"}
            </p>
            {!cita.perdido && <p className="line-clamp-2 text-[15px] leading-snug text-[#5b544a]">{separarBotones(resumenDe(cita)).texto}</p>}
          </div>
        )}
        {tieneArchivo && (m.tipo === "image" || m.tipo === "sticker") && (
          <a href={url} target="_blank" rel="noopener" className="block overflow-hidden rounded-[18px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="Foto" className="max-h-[340px] w-auto max-w-full object-contain" />
          </a>
        )}
        {tieneArchivo && m.tipo === "audio" && <audio controls preload="none" src={url} className="w-[270px] max-w-full" />}
        {tieneArchivo && m.tipo === "video" && <video controls preload="none" src={url} className="max-h-[340px] max-w-full rounded-[18px]" />}
        {tieneArchivo && m.tipo === "document" && (
          <a href={url} target="_blank" rel="noopener" className="flex h-14 items-center gap-2 rounded-[18px] bg-[#f5f1ea] px-4 text-[17px] font-semibold text-[#1c1a17]">
            <FileTextIcon size={26} /> Abrir documento
          </a>
        )}
        {texto ? (
          <p className="whitespace-pre-wrap break-words px-3 pt-1.5 text-[17px] leading-[1.4] text-[#1c1a17]">{texto}</p>
        ) : (
          !tieneArchivo && (
            <p className="px-3 pt-1.5 text-[16px] italic text-[#5b544a]">
              Este mensaje no se puede ver aquí. Pídele al paciente que lo mande como texto o foto.
            </p>
          )
        )}
        {botones.length > 0 && (
          <div className="mt-1.5 flex flex-col gap-1 px-1" aria-label="Botones que le aparecen al paciente">
            {botones.map((b) => (
              <span key={b} className="flex h-10 items-center justify-center rounded-[14px] bg-white/70 px-3 text-center text-[16px] font-semibold text-[#8a6d3f]">
                {b}
              </span>
            ))}
          </div>
        )}
        <p className="px-3 pb-0.5 pt-1 text-right text-[13px] tabular-nums text-[#8b8478]">
          {horaDe(m.enviado_en)}
          {quien === "ella" && (m.via === "app" ? " · tú, desde el celular" : " · tú")}
          {quien === "robot" && " · asistente virtual"}
          {quien === "auto" && " · mensaje automático"}
          {mio && <Estado estado={m.estado} />}
        </p>
        {mio && m.estado === "failed" && (
          <p className="mx-1 mb-1 flex items-start gap-2 rounded-[14px] bg-[#fbe9e7] px-3 py-2 text-[15px] leading-snug text-[#8a2a1c]">
            <WarningCircleIcon size={20} weight="fill" className="mt-0.5 shrink-0" />
            <span>
              <span className="block font-semibold">No le llegó.</span>
              {m.estado_error || "Meta no lo entregó."}
            </span>
          </p>
        )}
      </div>
    </li>
  );
}

/** Palomitas como en WhatsApp: una = enviado, dos = le llegó, dos doradas = lo leyó. */
function Estado({ estado }) {
  if (estado === "sent") return <CheckIcon size={15} weight="bold" className="ml-1 inline align-[-2px]" aria-label="Enviado" />;
  if (estado === "delivered") return <ChecksIcon size={15} weight="bold" className="ml-1 inline align-[-2px]" aria-label="Le llegó" />;
  if (estado === "read") return <ChecksIcon size={15} weight="bold" className="ml-1 inline align-[-2px] text-[#b89968]" aria-label="Lo leyó" />;
  return null;
}

/** Llenó el formulario de la página: una tarjeta al centro (no es un mensaje de nadie). */
// El teléfono es el del chat (los mensajes no lo traen): si se corrigió el número, ya es el bueno
function TarjetaFormulario({ m, telefono }) {
  return (
    <li className="flex justify-center">
      <div className="w-full max-w-[92%] rounded-[20px] border border-[#b89968]/50 bg-[#f5f1ea] px-4 py-3 sm:max-w-[80%]">
        <p className="flex items-center gap-2 text-[16px] font-semibold text-[#8a6d3f]">
          <ClipboardTextIcon size={20} weight="duotone" aria-hidden />
          Llenó el formulario de la página · {horaDe(m.enviado_en)}
        </p>
        <p className="mt-1 whitespace-pre-line text-[17px] leading-snug text-[#1c1a17]">{m.texto}</p>
        <p className="mt-2 text-[14px] leading-snug text-[#7a7368]">
          {/Apartó su cita/.test(m.texto || "")
            ? "Ya quedó en la agenda y se le mandó el aviso por WhatsApp."
            : "Todavía no le ha escrito por WhatsApp. Puede llamarle, o escribirle con una plantilla (por ejemplo, la invitación a su valoración)."}
        </p>
        <a
          href={`tel:+${telefono}`}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#b89968] px-5 py-2.5 text-[17px] font-semibold text-white"
        >
          <PhoneIcon size={20} weight="fill" aria-hidden />
          Llamar al {telefonoBonito(telefono)}
        </a>
      </div>
    </li>
  );
}
