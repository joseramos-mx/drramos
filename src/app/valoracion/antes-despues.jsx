"use client";
import Image from "next/image";
import { useState } from "react";
import { ArrowsHorizontalIcon } from "@phosphor-icons/react/dist/ssr";

/**
 * Antes y después que se desliza con el dedo, el mouse o las flechas del teclado (es un control de
 * rango invisible encima, así funciona en cualquier celular y no estorba al bajar la página).
 * Las dos fotos ya vienen alineadas: creativos/landing-valoracion/casos/armar_casos.py
 */
export default function AntesDespues({ caso, ancho, alto, titulo, sizes }) {
  const [p, setP] = useState(50);
  const foto = "absolute inset-0 h-full w-full select-none object-cover";
  const letrero = "pointer-events-none absolute top-3 rounded-full px-3 py-1 text-[15px] font-semibold text-white md:top-4 md:text-[16px]";
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#0d0e11] ring-1 ring-white/10 focus-within:ring-2 focus-within:ring-white/70" style={{ aspectRatio: `${ancho} / ${alto}` }}>
      <Image src={`/valoracion/caso-${caso}-despues.webp`} alt={`${titulo}: después`} width={ancho} height={alto} sizes={sizes} draggable={false} className={foto} />
      <Image src={`/valoracion/caso-${caso}-antes.webp`} alt={`${titulo}: antes`} width={ancho} height={alto} sizes={sizes} draggable={false} className={foto} style={{ clipPath: `inset(0 ${100 - p}% 0 0)` }} />
      <span className={`${letrero} left-3 bg-black/65 md:left-4 ${p < 18 ? "opacity-0" : ""}`}>Antes</span>
      <span className={`${letrero} right-3 bg-[#173f85] md:right-4 ${p > 82 ? "opacity-0" : ""}`}>Después</span>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white" style={{ left: `${p}%` }}>
        <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#173f85] shadow-lg">
          <ArrowsHorizontalIcon size={24} weight="bold" />
        </span>
      </span>
      <input
        type="range" min="0" max="100" step="0.5" value={p}
        onChange={(e) => setP(Number(e.target.value))}
        aria-label={`${titulo}: deslice para comparar antes y después`}
        className="absolute inset-0 m-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
      />
    </div>
  );
}
