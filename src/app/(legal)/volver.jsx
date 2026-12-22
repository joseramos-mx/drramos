"use client";

/** Regresa a la página de donde vino el paciente (o a la principal, si llegó directo). */
export default function Volver({ children, className }) {
  const regresar = (e) => {
    let previa = null;
    try {
      const r = new URL(document.referrer);
      if (r.origin === window.location.origin) previa = r.href;
    } catch {
      // llegó directo
    }
    if (window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    } else if (previa) {
      e.preventDefault();
      window.location.href = previa;
    }
  };
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <a href="/" onClick={regresar} className={className}>{children}</a>;
}
