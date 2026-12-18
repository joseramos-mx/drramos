"use client";

import { useEffect, useState } from "react";

/**
 * Capa con movimiento de la portada: la fresadora de estudio trabajando (~280 KB).
 * La foto del fondo ya trae la fresadora quieta en el mismo lugar, así que si la
 * conexión es lenta o el celular tiene "ahorro de datos", no se pierde nada:
 * simplemente no se mueve. El video se pide después de que la página terminó de cargar.
 */
export default function VideoFresado({ className = "" }) {
  const [usar, setUsar] = useState(false);

  useEffect(() => {
    const con = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (con?.saveData === true) return;
    if (con?.effectiveType && /2g|3g/.test(con.effectiveType)) return;
    const arrancar = () => setUsar(true);
    if (document.readyState === "complete") arrancar();
    else window.addEventListener("load", arrancar, { once: true });
    return () => window.removeEventListener("load", arrancar);
  }, []);

  if (!usar) return null;
  return (
    <video
      className={className}
      src="/valoracion/fresadora-mov.mp4"
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      aria-hidden="true"
    />
  );
}
