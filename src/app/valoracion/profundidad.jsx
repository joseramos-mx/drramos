"use client";
import { useEffect, useRef } from "react";

/**
 * Profundidad al hacer scroll: pone en la sección --sy (scroll en px, suavizado). Cada capa lo usa con
 * distinta fuerza: el doctor sube más rápido que la página y el fondo se queda atrás.
 * Con "reducir movimiento" no hace nada (salvo `forzar`, para revisarla).
 */
export default function Profundidad({ forzar = false }) {
  const marca = useRef(null);
  useEffect(() => {
    const sec = marca.current?.closest("section");
    if (!sec) return;
    if (!forzar && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let y = window.scrollY, raf = 0;
    const meta = () => Math.min(window.scrollY, sec.offsetHeight);
    const paso = () => {
      const d = meta() - y;
      y = Math.abs(d) < 0.3 ? meta() : y + d * 0.14;
      sec.style.setProperty("--sy", `${y.toFixed(1)}px`);
      raf = y === meta() ? 0 : requestAnimationFrame(paso);
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(paso); };
    pedir();
    window.addEventListener("scroll", pedir, { passive: true });
    return () => {
      window.removeEventListener("scroll", pedir);
      cancelAnimationFrame(raf);
    };
  }, [forzar]);
  return <span ref={marca} hidden />;
}
