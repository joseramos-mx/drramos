/**
 * Letras de la página guardadas en el proyecto (licencia OFL, libres). Antes se bajaban de Google en
 * cada publicación y a veces la compilación fallaba en Vercel ("next/font/google queries have exactly
 * one entry"). No volver a usar next/font/google.
 */
import localFont from "next/font/local";

export const cormorant = localFont({
  variable: "--font-cormorant",
  src: [
    { path: "./cormorant-garamond.woff2", weight: "300 500", style: "normal" },
    { path: "./cormorant-garamond-italic.woff2", weight: "300 500", style: "italic" },
  ],
  adjustFontFallback: "Times New Roman",
  display: "swap",
});

export const albert = localFont({
  variable: "--font-albert",
  src: [{ path: "./albert-sans.woff2", weight: "200 600", style: "normal" }],
  display: "swap",
});

/** /valoracion usa títulos más gruesos (hasta 800); el archivo es el mismo. */
export const albertGruesa = localFont({
  variable: "--font-albert",
  src: [{ path: "./albert-sans.woff2", weight: "400 800", style: "normal" }],
  display: "swap",
});
