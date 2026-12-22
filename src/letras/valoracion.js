import localFont from "next/font/local";

/** /valoracion usa títulos más gruesos (hasta 800); el archivo es el mismo.
 * Va aparte de ./index.js para que el celular no baje letras que esta página no usa. */
export const albertGruesa = localFont({
  variable: "--font-albert",
  src: [{ path: "./albert-sans.woff2", weight: "400 800", style: "normal" }],
  display: "swap",
});
