"use client";
import { useEffect, useRef } from "react";

/**
 * Profundidad al hacer scroll: cada capa con data-capa="fuerza" se mueve fuerza × scroll.
 * Negativa = sube más rápido que la página (el doctor); positiva = se queda atrás (fondo, palabra).
 * El movimiento va en transform sobre capas propias (no repinta) y se amortigua por tiempo, no por
 * cuadro, para que se sienta igual a 60 o 120 Hz.
 * En celulares modestos (4 GB o menos, 4 núcleos o menos, ahorro de datos) ni arranca, y si en
 * cualquier equipo los cuadros salen lentos se apaga sola: la página queda fija y completa.
 * Con "reducir movimiento" no hace nada. `forzar` (?mov=1) es sólo para revisarla en esos equipos:
 * además desliza la rueda del mouse, porque ahí el navegador la mueve a brincos.
 */
const SUAVE = 170; // ms que tarda en alcanzar al scroll; más alto = más flotado

function equipoModesto() {
  const n = navigator;
  return (n.deviceMemory && n.deviceMemory <= 4) || (n.hardwareConcurrency && n.hardwareConcurrency <= 4) || n.connection?.saveData === true;
}

export default function Profundidad({ forzar = false }) {
  const marca = useRef(null);
  useEffect(() => {
    const sec = marca.current?.closest("section");
    if (!sec) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!forzar && (reducir || equipoModesto())) return;

    const capas = [...sec.querySelectorAll("[data-capa]")].map((el) => [el, Number(el.dataset.capa)]);
    capas.forEach(([el]) => { el.style.willChange = "transform"; });
    let alto = sec.offsetHeight;
    let y = Math.min(window.scrollY, alto), raf = 0, antes = 0;
    let cuadros = 0, lentos = 0, apagada = false;
    const pintar = () => capas.forEach(([el, f]) => { el.style.transform = `translate3d(0,${(y * f).toFixed(2)}px,0)`; });
    const paso = (t) => {
      const dt = antes ? Math.min(t - antes, 50) : 16;
      // Vigila la fluidez: si más de 1 de cada 4 cuadros baja de ~35 por segundo, se apaga
      if (antes && ++cuadros && t - antes > 28) lentos++;
      if (cuadros >= 40) {
        if (lentos > 10) return apagar();
        cuadros = lentos = 0;
      }
      antes = t;
      const meta = Math.min(Math.max(window.scrollY, 0), alto);
      y += (meta - y) * (1 - Math.exp(-dt / SUAVE));
      if (Math.abs(meta - y) < 0.1) y = meta;
      pintar();
      raf = y === meta ? 0 : requestAnimationFrame(paso);
      if (!raf) antes = 0;
    };
    const apagar = () => {
      apagada = true;
      raf = 0;
      capas.forEach(([el]) => { el.style.transition = "transform .4s ease-out"; el.style.transform = "none"; el.style.willChange = ""; });
    };
    const pedir = () => { if (!raf && !apagada) raf = requestAnimationFrame(paso); };
    const medir = () => { alto = sec.offsetHeight; pedir(); };
    pintar();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", medir);

    // Sólo revisión: imita el deslizamiento normal de la rueda
    let destino = 0, medio = 0, pos = 0, rafR = 0, antesR = 0;
    const rodar = (t) => {
      const dt = antesR ? Math.min(t - antesR, 50) : 16;
      antesR = t;
      const k = 1 - Math.exp(-dt / 75);
      medio += (destino - medio) * k; // dos pasos: arranca y frena suave
      pos += (medio - pos) * k;
      if (Math.abs(destino - pos) < 0.5 && Math.abs(destino - medio) < 0.5) pos = destino;
      window.scrollTo({ top: pos, behavior: "instant" });
      rafR = pos === destino ? 0 : requestAnimationFrame(rodar);
      if (!rafR) antesR = 0;
    };
    const rueda = (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      if (!rafR) destino = medio = pos = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      destino = Math.min(Math.max(destino + e.deltaY * (e.deltaMode === 1 ? 33 : 1), 0), max);
      if (!rafR) rafR = requestAnimationFrame(rodar);
    };
    if (reducir) window.addEventListener("wheel", rueda, { passive: false });

    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", medir);
      window.removeEventListener("wheel", rueda);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(rafR);
    };
  }, [forzar]);
  return <span ref={marca} hidden />;
}
