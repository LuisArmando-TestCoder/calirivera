/**
 * Escenas por tiempos: un fondo fijo que cambia mientras el texto corre por encima.
 * Cada bloque de texto es un «tiempo»; el fondo no sigue el scroll en bruto sino qué tiempo está pasando
 * por el centro de la pantalla, así un párrafo más largo o una pantalla más baja no lo desacomodan.
 */

/**
 * Qué tiempo está en el centro de la pantalla: 0 mientras el primero no llega, k cuando el tiempo k lo cruza,
 * y valores intermedios entre uno y el siguiente. Nunca pasa del último.
 * @param centers centro vertical de cada tiempo, en el orden del documento
 * @param middle  centro de la pantalla, en la misma referencia
 */
export function beatAt(centers: number[], middle: number): number {
  const last = centers.length - 1;
  if (last < 0 || middle <= centers[0]) return 0;
  for (let k = 0; k < last; k++) {
    const span = centers[k + 1] - centers[k];
    if (middle < centers[k + 1]) return span > 0 ? k + (middle - centers[k]) / span : k;
  }
  return last;
}

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * El fuego del capítulo de 2017 según el tiempo: nada en la fecha (0), llamas altas con el párrafo del incendio (1),
 * solo brasas con el de la pérdida (2) y ceniza quieta cuando se abre el fénix (3 en adelante).
 */
export function fireLevel(beat: number): { flames: number; sparks: number } {
  return {
    flames: smooth(0.15, 1, beat) * (1 - smooth(1.45, 2.4, beat)),
    sparks: smooth(0.3, 1, beat) * (1 - smooth(2.5, 3.4, beat)),
  };
}

/** Cuánto antes de quedarse sola empieza a nacer el Ave Fénix, en tiempos: con el último párrafo todavía en pantalla. */
export const RISE_LEAD = 0.25;

/**
 * Cuánto ha nacido el Ave Fénix (0–1) en una escena de `beats` párrafos: empieza con el último y termina
 * en la pantalla siguiente, donde queda sola. Es la misma cuenta que hace la hoja de estilos (--rise).
 */
export function riseLevel(beat: number, beats: number): number {
  return Math.min(1, Math.max(0, beat - beats + RISE_LEAD));
}
