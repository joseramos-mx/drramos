import { Cormorant_Garamond, Albert_Sans } from "next/font/google";
import Medicion from "@/components/medicion";
import GoogleAds from "../components/google-ads";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

const albert = Albert_Sans({
  variable: "--font-albert",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500"],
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
 * Mismo estilo que /diseno-sonrisa (negro, crema #f5f1ea, dorado #b89968,
 * Cormorant + Albert Sans). Mide con Píxel + Clarity y con la conversión de Google Ads.
 */
export default function ValoracionLayout({ children }) {
  return (
    <div
      className={`${cormorant.variable} ${albert.variable} min-h-screen bg-[#000000] text-[#f5f1ea] antialiased font-[family-name:var(--font-albert)]`}
    >
      <Medicion />
      <GoogleAds />
      {children}
    </div>
  );
}
