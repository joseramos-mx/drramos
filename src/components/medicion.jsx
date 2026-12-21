import Script from "next/script";

/**
 * Píxel de Meta (sólo PageView) + Microsoft Clarity (mapas de calor y grabaciones).
 * Mismos IDs que /diseno-sonrisa. Se usa en las páginas a donde llegan los anuncios
 * ("/" y "/valoracion") para ver qué hace la gente y dónde se va.
 * Nunca en /crm ni en /agenda. Sólo mide en el dominio real: las pruebas en la computadora y las
 * vistas previas de Vercel no ensucian los datos.
 */
const META_PIXEL_ID = "27631678653096946";
const CLARITY_ID = "x1emcppog2";

const SOLO_EN_VIVO = "if(/(^|\\.)drfelipedejesusramos\\.com$/.test(location.hostname)){";

// Los archivos se bajan hasta que la página terminó de cargar (celulares lentos o con mala señal).
// Lo que pase antes se guarda en la fila de cada uno y se manda en cuanto llegan: no se pierde nada.
const AL_TERMINAR = "var alTerminar=function(f){document.readyState==='complete'?setTimeout(f,0):addEventListener('load',function(){setTimeout(f,0)})};";

export default function Medicion() {
  return (
    <>
      <Script
        id="meta-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `${SOLO_EN_VIVO}${AL_TERMINAR}
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
alTerminar(function(){s.parentNode.insertBefore(t,s)})}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');}
          `,
        }}
      />
      <Script
        id="ms-clarity"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `${SOLO_EN_VIVO}${AL_TERMINAR}
(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];alTerminar(function(){y.parentNode.insertBefore(t,y)});
})(window, document, "clarity", "script", "${CLARITY_ID}");}
          `,
        }}
      />
    </>
  );
}
