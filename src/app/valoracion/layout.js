import { Albert_Sans } from "next/font/google";
import Medicion from "@/components/medicion";
import GoogleAds from "../components/google-ads";

// Una sola tipografía en toda la página (Jesús, 2026-12-18: mezclar se veía sucio).
const albert = Albert_Sans({
  variable: "--font-albert",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata = {
  title: { absolute: "Valoración dental en Durango | Dr. Felipe Ramos" },
  description:
    "Implantes, coronas y prótesis en Durango con el Dr. Felipe Ramos. Escáner 3D, laboratorio propio y más de 30 años de experiencia. Agende su valoración por WhatsApp.",
  // Página sólo para anuncios: que Google no la muestre como resultado normal.
  robots: { index: false, follow: true },
};

/**
 * /valoracion — página para los anuncios de Google Búsqueda.
 * Base negra, botones azul oscuro y dorado sólo en acentos, una sola tipografía (Albert Sans).
 * Mide con Píxel + Clarity y con la conversión de Google Ads.
 */
export default function ValoracionLayout({ children }) {
  return (
    <div
      className={`${albert.variable} min-h-screen bg-[#050506] text-[#f5f5f5] antialiased font-[family-name:var(--font-albert)]`}
    >
      <Medicion />
      <GoogleAds />
      {children}
    </div>
  );
}
