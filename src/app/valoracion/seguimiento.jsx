"use client";
import { useEffect } from "react";
import { etiquetar, medir } from "@/lib/medir";

const SECCIONES = { trabajo: "Vio los casos", implante: "Vio el implante", carillas: "Vio las carillas", doctor: "Vio al doctor", ubicacion: "Vio la ubicacion" };

/** Hasta dónde bajó y qué tocó cada visita (los pasos del formulario se miden en formulario.jsx). */
export default function Seguimiento({ tema }) {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    etiquetar("pagina", tema);
    etiquetar("llego_de", ["gclid", "gbraid", "wbraid"].some((k) => q.get(k)) ? "anuncio de Google" : "otro");

    const ojo = new IntersectionObserver(
      (cambios) => {
        for (const c of cambios) {
          if (!c.isIntersecting) continue;
          medir(SECCIONES[c.target.id]);
          ojo.unobserve(c.target);
        }
      },
      { rootMargin: "0px 0px -45% 0px" }
    );
    for (const id of Object.keys(SECCIONES)) {
      const s = document.getElementById(id);
      if (s) ojo.observe(s);
    }

    const alTocar = (e) => {
      const a = e.target?.closest?.("a[href], button");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (href.includes("wa.me/")) medir("Toco WhatsApp");
      else if (href.startsWith("tel:")) medir("Toco Llamar");
      else if (href.includes("g.page") || href.includes("google.com/maps")) medir("Toco Google Maps");
      else if (href === "#agendar") medir("Toco un boton Agendar");
      else if (a.closest("#implante") && a.tagName === "BUTTON") medir("Armo el implante");
      else if (a.closest("#carillas") && a.tagName === "BUTTON") medir("Coloco las carillas");
    };
    const alMover = (e) => {
      if (e.target?.type === "range") medir("Movio un antes y despues");
    };
    document.addEventListener("click", alTocar, true);
    document.addEventListener("input", alMover, true);
    return () => {
      ojo.disconnect();
      document.removeEventListener("click", alTocar, true);
      document.removeEventListener("input", alMover, true);
    };
  }, [tema]);
  return null;
}
