"use client";
import { useState } from "react";
import { ArrowsInLineVerticalIcon, ArrowsOutLineVerticalIcon } from "@phosphor-icons/react/dist/ssr";

/**
 * Las piezas de un implante, separadas y con su nombre; un botón las arma (la imagen de los WhatsApps,
 * hecha página). Al armarse, el frente de la encía se vuelve translúcido para ver el implante en el hueso.
 * Se anima aunque el equipo pida "reducir movimiento": es corto y sólo ocurre si la persona toca el botón.
 * Imagen ilustrativa hecha con IA, no es el caso de un paciente.
 * Recortes y medidas: creativos/landing-valoracion/implante/recortar_implante.py
 */
const X = 900, Y = 130, ANCHO = 600, ALTO = 1530; // recuadro de la imagen original donde caben todas las piezas
const pct = (v, total) => `${((v / total) * 100).toFixed(3)}%`;

// x, y, w, h: lugar en la imagen original · baja: cuánto baja al armarse · turno: orden en que se mueve
const PIEZAS = [
  { n: "encia", x: 931, y: 1100, w: 538, h: 548, baja: 0, turno: 0 },
  { n: "implante", x: 1108, y: 798, w: 184, h: 375, baja: 400, turno: 0 },
  { n: "pilar", x: 1114, y: 505, w: 174, h: 268, baja: 530, turno: 1 },
  { n: "encia-frente", x: 931, y: 1226, w: 538, h: 422, baja: 0, turno: 3 },
  { n: "corona", x: 1045, y: 150, w: 312, h: 316, baja: 826, turno: 2 },
];
// y: altura del letrero · desde: orilla derecha de la pieza, donde empieza la línea
const NOMBRES = [
  { num: 3, y: 315, desde: 1350, t: "Corona", d: "El diente que se ve" },
  { num: 2, y: 650, desde: 1290, t: "Pilar", d: "Une la corona con el implante" },
  { num: 1, y: 985, desde: 1278, t: "Implante", d: "La raíz nueva, de titanio" },
  { y: 1430, desde: 1470, t: "Hueso", d: "Sostiene al implante" },
];

export default function Implante() {
  const [armado, setArmado] = useState(false);
  const Icono = armado ? ArrowsOutLineVerticalIcon : ArrowsInLineVerticalIcon;
  const suave = "transition-[transform,opacity] duration-[1500ms] ease-[cubic-bezier(.5,0,.2,1)]";
  return (
    <div className="mx-auto w-full max-w-[620px]">
      <div className="relative h-[500px] [--m:0%] md:h-[560px] md:[--m:4%]">
        {/* Para quedar al centro exacto en cualquier ancho: la capa avanza medio recuadro y la imagen regresa media imagen */}
        <div className={`absolute inset-0 ${suave}`} style={{ transform: armado ? "translateX(calc(50% - var(--m)))" : "none" }}>
        <div
          className={`absolute left-[var(--m)] top-0 h-full ${suave}`}
          style={{ aspectRatio: `${ANCHO} / ${ALTO}`, transform: armado ? "translateX(-50%)" : "none" }}
        >
        {/* Crece hasta el final, con la corona ya abajo (si crece antes, las piezas se enciman al texto) */}
        <div
          className={`absolute inset-0 origin-bottom ${suave}`}
          style={{ transform: armado ? "translateY(-10%) scale(1.3)" : "none", transitionDelay: armado ? "4300ms" : "0ms" }}
        >
          {/* Luz suave detrás para que el metal se despegue del negro */}
          <div aria-hidden className="absolute -inset-x-[45%] inset-y-0 bg-[radial-gradient(ellipse_50%_46%_at_50%_55%,rgba(150,165,190,0.20),transparent)]" />
          {PIEZAS.map(({ n, x, y, w, h, baja, turno }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={n}
              src={`/valoracion/implante/${n}.webp`}
              alt=""
              loading="lazy"
              className={`absolute max-w-none ${suave}`}
              style={{
                left: pct(x - X, ANCHO), top: pct(y - Y, ALTO), width: pct(w, ANCHO), height: pct(h, ALTO),
                transform: armado && baja ? `translateY(${pct(baja, h)})` : "none",
                opacity: armado && n === "encia-frente" ? 0.4 : 1,
                transitionDelay: `${armado ? 700 + turno * 1250 : 900 + Math.max(0, 2 - turno) * 500}ms`,
              }}
            />
          ))}
        </div>
        </div>
        </div>

        {/* Nombre de cada pieza, a su altura */}
        <ul className={`transition-opacity duration-500 ${armado ? "opacity-0" : "opacity-100 delay-[3200ms]"}`} aria-hidden={armado}>
          {NOMBRES.map(({ num, y, desde, t, d }) => (
            <li
              key={t}
              className="absolute right-0 flex -translate-y-1/2 items-center gap-2.5 max-[359px]:gap-1.5 [--e:calc(500px/1530)] md:gap-3 md:[--e:calc(560px/1530)]"
              style={{ top: pct(y - Y, ALTO), left: `calc(var(--m) + ${desde - X} * var(--e) + 4px)` }}
            >
              <span aria-hidden className="h-px min-w-[10px] flex-1 bg-[#e0ab4a]/70" />
              <span className={`shrink-0 ${num ? "w-[138px] md:w-[270px]" : "w-[124px] max-[359px]:w-[84px] max-[359px]:text-pretty md:w-[190px]"}`}>
                <span className="block text-[21px] font-bold leading-tight text-white md:text-[26px]">
                  {num && <span className="mr-2 text-[#e0ab4a]">{num}</span>}
                  {t}
                </span>
                <span className="mt-0.5 block text-balance text-[17px] leading-[1.3] text-white/85 md:text-[19px]">{d}</span>
              </span>
            </li>
          ))}
        </ul>
        <p
          aria-live="polite"
          className={`absolute inset-x-0 top-[13%] text-balance text-center text-[22px] font-bold leading-tight text-white transition-opacity duration-500 md:text-[28px] ${armado ? "opacity-100 delay-[5400ms]" : "opacity-0"}`}
        >
          {armado ? "Un diente fijo, para comer y sonreír con seguridad." : ""}
        </p>
      </div>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={() => setArmado(!armado)}
          className="inline-flex min-h-[60px] items-center justify-center gap-2.5 whitespace-nowrap border-2 border-white/70 px-7 text-[19px] font-semibold text-white transition-colors duration-300 hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <Icono size={24} weight="bold" aria-hidden />
          {armado ? "Ver las piezas" : "Ver cómo se arma"}
        </button>
      </div>
    </div>
  );
}
