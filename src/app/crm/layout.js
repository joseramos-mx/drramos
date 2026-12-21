import { albert, cormorant } from "@/letras";

export const metadata = {
  title: { absolute: "CRM | Dr. Felipe Ramos" },
  description: "Gestión interna de leads.",
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  // Se instala como app "Mensajes" en el celular y el iPad del consultorio
  manifest: "/mensajes.webmanifest",
  appleWebApp: { capable: true, title: "Mensajes", statusBarStyle: "black" },
  icons: { apple: "/fav/apple-touch-icon.png" },
};

export const viewport = { themeColor: "#000000" };

export default function CrmLayout({ children }) {
  return (
    <div
      className={`${cormorant.variable} ${albert.variable} min-h-screen bg-[#000000] text-[#f5f1ea] antialiased font-[family-name:var(--font-albert)]`}
    >
      {children}
    </div>
  );
}
