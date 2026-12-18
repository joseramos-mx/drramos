"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Video de la fresadora que no estorba la carga:
 * - Primero se ve la foto fija (pesa ~25 KB), así la página abre rápido aunque la señal sea mala.
 * - El video (~850 KB) sólo se pide si el celular no tiene "ahorro de datos", la conexión es 4G o mejor
 *   y la persona no pidió menos movimiento. Si no, se queda la foto.
 */
export default function VideoFresado({ className = "" }) {
  const ref = useRef(null);
  const [usarVideo, setUsarVideo] = useState(false);

  useEffect(() => {
    const con = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const ahorro = con?.saveData === true;
    const lenta = con?.effectiveType && /(^|-)2g|3g/.test(con.effectiveType);
    const sinMovimiento = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (ahorro || lenta || sinMovimiento) return;
    // Espera a que la página termine de cargar para no competir con lo importante.
    const arrancar = () => setUsarVideo(true);
    if (document.readyState === "complete") arrancar();
    else window.addEventListener("load", arrancar, { once: true });
    return () => window.removeEventListener("load", arrancar);
  }, []);

  useEffect(() => {
    if (usarVideo) ref.current?.play?.().catch(() => {});
  }, [usarVideo]);

  return (
    <div className={`relative ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/valoracion/fresado.jpg"
        alt="Fresadora del consultorio tallando una pieza dental en un bloque de zirconia"
        className="absolute inset-0 h-full w-full object-cover"
        fetchPriority="high"
        decoding="async"
      />
      {usarVideo && (
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          src="/valoracion/fresado.mp4"
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
