"use client";

import Image from "next/image";
import { useState } from "react";

const PESTANAS = [
  {
    id: "experiencia",
    tab: "30 años",
    titulo: "Más de 30 años en Durango",
    texto: "Cirujano Dentista egresado de la UJED. Tres décadas devolviendo dientes y sonrisas a pacientes de Durango y de fuera.",
    dato: "30+",
    datoNota: "años de experiencia",
  },
  {
    id: "autor",
    tab: "Autor",
    titulo: "El Arte de Hacer Dientes",
    texto: "Escribió el libro donde explica cómo se diseña y se fabrica un diente para que se vea y funcione como natural.",
    dato: "Libro",
    datoNota: "de su autoría",
  },
  {
    id: "fundador",
    tab: "Fundador",
    titulo: "Fundador de una carrera",
    texto: "Fundó la licenciatura en Médico Cirujano Odontólogo de la UNES, donde se forman nuevos dentistas.",
    dato: "UNES",
    datoNota: "Licenciatura en Odontología",
  },
  {
    id: "conferencista",
    tab: "Conferencista",
    titulo: "Enseña a otros dentistas",
    texto: "Da conferencias en México y en el extranjero sobre odontología digital y rehabilitación.",
    dato: "MX + intl.",
    datoNota: "conferencias",
  },
];

export default function Trayectoria() {
  const [activa, setActiva] = useState(PESTANAS[0].id);
  const p = PESTANAS.find((x) => x.id === activa);

  return (
    <div>
      {/* Pestañas */}
      <div role="tablist" aria-label="Trayectoria del Dr. Felipe Ramos" className="mx-auto flex max-w-[900px] flex-wrap justify-center gap-x-2 gap-y-2 border-b border-white/15">
        {PESTANAS.map((x) => {
          const sel = x.id === activa;
          return (
            <button
              key={x.id}
              role="tab"
              type="button"
              aria-selected={sel}
              aria-controls="panel-trayectoria"
              onClick={() => setActiva(x.id)}
              className={`-mb-px min-h-[52px] border-b-2 px-4 text-[18px] font-semibold transition-colors duration-300 ${
                sel ? "border-[#d4b483] text-white" : "border-transparent text-white/60 hover:text-white"
              }`}
            >
              {x.tab}
            </button>
          );
        })}
      </div>

      {/* Panel: texto · foto dorada · dato */}
      <div id="panel-trayectoria" role="tabpanel" className="mx-auto mt-12 grid max-w-[1200px] grid-cols-1 items-center gap-10 md:grid-cols-[1fr_minmax(0,360px)_1fr]">
        <div className="order-2 min-w-0 text-center md:order-1 md:text-left">
          <h3 className="font-[family-name:var(--font-cormorant)] text-[clamp(30px,3.4vw,42px)] font-semibold leading-[1.1] text-white">
            {p.titulo}
          </h3>
          <p className="mt-4 text-[19px] leading-[1.6] text-white/90">{p.texto}</p>
        </div>

        <div className="relative order-1 mx-auto aspect-[3/4] w-[min(70vw,360px)] md:order-2 [mask-image:radial-gradient(ellipse_at_center,#000_55%,transparent_75%)]">
          <Image
            src="/valoracion/doctor-oro.jpg"
            alt="El Dr. Felipe Ramos atendiendo a un paciente"
            fill
            sizes="360px"
            className="object-cover"
          />
        </div>

        <div className="order-3 min-w-0 text-center md:text-right">
          <p className="font-[family-name:var(--font-cormorant)] text-[clamp(56px,7vw,96px)] font-semibold leading-none text-[#d4b483]">
            {p.dato}
          </p>
          <p className="mt-2 text-[18px] font-medium text-white/85">{p.datoNota}</p>
        </div>
      </div>
    </div>
  );
}
