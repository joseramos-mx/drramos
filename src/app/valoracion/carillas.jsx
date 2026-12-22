"use client";
import { useState } from "react";
import { ArrowsInLineVerticalIcon, ArrowsOutLineVerticalIcon } from "@phosphor-icons/react/dist/ssr";

/**
 * Cómo se colocan las carillas: los dientes arriba, las láminas flotando abajo, y un botón las pone en su
 * lugar, del centro hacia afuera. Hermana de implante.jsx (también se anima con "reducir movimiento": es corta y
 * sólo ocurre si la persona toca el botón). Sólo mueve y desvanece, para que no se trabe en celulares modestos.
 * Imagen ilustrativa hecha con IA, no es el caso de un paciente.
 * Recortes y medidas: creativos/landing-valoracion/carillas/recortar_carillas.py
 */
// Lugar de cada carilla sobre su diente, en % de la escena
const CARILLAS = [
  { n: 1, x: 0.27, y: 40.71, w: 7.58, h: 43.46 },
  { n: 2, x: 7.13, y: 35.67, w: 11.19, h: 54.36 },
  { n: 3, x: 18.19, y: 40.14, w: 13.33, h: 51.49 },
  { n: 4, x: 30.85, y: 39.45, w: 19.04, h: 58.03 },
  { n: 5, x: 49.84, y: 38.65, w: 19.04, h: 58.94 },
  { n: 6, x: 68.44, y: 39.56, w: 13.33, h: 52.06 },
  { n: 7, x: 81.41, y: 35.32, w: 11.37, h: 54.93 },
  { n: 8, x: 91.93, y: 39.68, w: 7.85, h: 44.61 },
];
const BAJA = 80; // cuánto flotan debajo de los dientes, en % de la escena

export default function Carillas() {
  const [puestas, setPuestas] = useState(false);
  const Icono = puestas ? ArrowsOutLineVerticalIcon : ArrowsInLineVerticalIcon;
  const suave = "transition-[transform,opacity] ease-[cubic-bezier(.45,0,.15,1)]";
  const letrero = `transition-opacity duration-500 ${puestas ? "opacity-0" : "opacity-100 delay-[1900ms]"}`;
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <div className="relative">
        {/* Nombre de los dientes; al terminar, aquí mismo sale la frase final */}
        <div className="relative">
          <p className={`text-center ${letrero}`} aria-hidden={puestas}>
            <span className="block text-[21px] font-bold leading-tight text-white md:text-[26px]">Su diente</span>
            <span className="mt-0.5 block text-[17px] leading-[1.3] text-white/85 md:text-[19px]">Se queda debajo</span>
          </p>
          <p
            aria-live="polite"
            className={`absolute inset-x-0 top-0 text-balance text-center text-[22px] font-bold leading-tight text-white transition-opacity duration-500 md:text-[28px] ${puestas ? "opacity-100 delay-[3300ms]" : "opacity-0"}`}
          >
            {puestas ? "Otra forma y otro color, sobre sus propios dientes." : ""}
          </p>
        </div>

        <div className="relative -mx-[6%] mt-1" style={{ aspectRatio: "2243 / 1620" }}>
          {/* Al terminar, la sonrisa completa baja al centro y crece un poco */}
          <div
            className={`absolute inset-x-0 top-0 ${suave} duration-[1200ms]`}
            style={{ aspectRatio: "2243 / 872", transform: puestas ? "translateY(38%) scale(1.04)" : "none", transitionDelay: puestas ? "2900ms" : "0ms" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/valoracion/carillas/dientes.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full" />
            {CARILLAS.map(({ n, x, y, w, h }) => {
              const lado = n - 4.5; // negativo: izquierda · positivo: derecha
              const turno = Math.floor(Math.abs(lado)); // 0 las del centro, 3 las de la orilla
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={n}
                  src={`/valoracion/carillas/c${n}.webp`}
                  alt=""
                  loading="lazy"
                  className={`absolute max-w-none ${suave} duration-[1100ms]`}
                  style={{
                    left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`,
                    transform: puestas
                      ? "perspective(700px) translateY(0) rotateX(0deg) rotateY(0deg) scale(1)"
                      : `perspective(700px) translateY(${((BAJA / h) * 100).toFixed(1)}%) rotateX(-22deg) rotateY(${(lado * -7).toFixed(1)}deg) scale(.9)`,
                    transitionDelay: `${puestas ? 250 + turno * 480 : 500 + (3 - turno) * 220}ms`,
                  }}
                />
              );
            })}
          </div>
        </div>

        <p className={`mt-2 text-center ${letrero}`} aria-hidden={puestas}>
          <span className="block text-[21px] font-bold leading-tight text-white md:text-[26px]">Carillas</span>
          <span className="mt-0.5 block text-balance text-[17px] leading-[1.3] text-white/85 md:text-[19px]">Láminas delgadas de porcelana, hechas a su medida</span>
        </p>
      </div>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={() => setPuestas(!puestas)}
          className="inline-flex min-h-[60px] items-center justify-center gap-2.5 whitespace-nowrap border-2 border-white/70 px-7 text-[19px] font-semibold text-white transition-colors duration-300 hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <Icono size={24} weight="bold" aria-hidden />
          {puestas ? "Ver sin carillas" : "Ver cómo se colocan"}
        </button>
      </div>
    </div>
  );
}
