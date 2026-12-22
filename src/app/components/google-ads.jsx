"use client";

import { useEffect } from "react";
import Script from "next/script";

/**
 * Mide en Google Ads los toques a los botones de WhatsApp y de Llamar.
 * - Sólo se usa en "/" y "/valoracion" (a donde llegan los anuncios). Nunca en /crm, /agenda ni en el formulario.
 * - Sin NEXT_PUBLIC_GOOGLE_ADS_ID no carga nada.
 * - No manda nombre, teléfono ni el texto del mensaje, y no arma públicos de remarketing.
 * - Si la visita viene de un anuncio de Google, el mensaje termina en "(ref GA1)" para que el CRM
 *   sepa de dónde llegó el paciente.
 */
const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID; // AW-XXXXXXXXXX
const ETIQUETA = process.env.NEXT_PUBLIC_GOOGLE_ADS_WHATSAPP; // etiqueta de la conversión
const ETIQUETA_LLAMADA = process.env.NEXT_PUBLIC_GOOGLE_ADS_LLAMADA || "vKitCNbV09EdEJmDgqtF"; // conversión "Clic a Llamar" (no es secreta)
const CODIGO = "GA1";
const CLAVE = "vino_de_google_ads";
const TEXTO = "Hola, quiero agendar mi valoración con el Dr. Felipe Ramos";

function vinoDeGoogleAds() {
  const q = new URLSearchParams(window.location.search);
  const si = ["gclid", "gbraid", "wbraid"].some((k) => q.get(k));
  try {
    if (si) sessionStorage.setItem(CLAVE, "1");
    return si || sessionStorage.getItem(CLAVE) === "1";
  } catch {
    return si;
  }
}

function conCodigo(href) {
  const u = new URL(href);
  const texto = u.searchParams.get("text") || TEXTO;
  if (/\(ref\s/i.test(texto)) return href;
  return `${u.origin}${u.pathname}?text=${encodeURIComponent(`${texto} (ref ${CODIGO})`)}`;
}

export default function GoogleAds() {
  useEffect(() => {
    if (!ADS_ID) return;
    const deAnuncio = vinoDeGoogleAds();
    let ultimo = 0;
    let ultimaLlamada = 0;
    const alTocar = (e) => {
      const tel = e.target?.closest?.('a[href^="tel:"]');
      if (tel) {
        const ahora = Date.now();
        if (!ETIQUETA_LLAMADA || ahora - ultimaLlamada < 2000) return;
        ultimaLlamada = ahora;
        window.gtag?.("event", "conversion", { send_to: `${ADS_ID}/${ETIQUETA_LLAMADA}` });
        return;
      }
      const a = e.target?.closest?.('a[href*="//wa.me/"], a[href*="api.whatsapp.com/"]');
      if (!a) return;
      if (deAnuncio) a.href = conCodigo(a.href);
      const ahora = Date.now();
      if (!ETIQUETA || ahora - ultimo < 2000) return; // un doble toque cuenta una vez
      ultimo = ahora;
      window.gtag?.("event", "conversion", { send_to: `${ADS_ID}/${ETIQUETA}` });
    };
    document.addEventListener("click", alTocar, true);
    return () => document.removeEventListener("click", alTocar, true);
  }, []);

  if (!ADS_ID) return null;
  return (
    <>
      {/* La fila de eventos existe desde el principio; el archivo pesado se baja cuando la página ya cargó */}
      <Script id="google-ads-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments);};
gtag('js',new Date());gtag('set','allow_ad_personalization_signals',false);
gtag('config','${ADS_ID}',{allow_enhanced_conversions:false});`}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ADS_ID}`} strategy="lazyOnload" />
    </>
  );
}
