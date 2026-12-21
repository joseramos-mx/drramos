/** Letras generales del sitio. Ver ./index.js */
import localFont from "next/font/local";

export const geistSans = localFont({
  variable: "--font-geist-sans",
  src: [{ path: "./geist.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
  preload: false, // se baja sólo donde se usa
});

export const geistMono = localFont({
  variable: "--font-geist-mono",
  src: [{ path: "./geist-mono.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
  preload: false, // se baja sólo donde se usa
});
