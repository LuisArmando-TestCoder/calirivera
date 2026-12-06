/**
 * Dónde va el lienzo de los títulos. Mide lo que la pantalla, pero no tiene por qué estar justo sobre ella: si
 * el título que se toca asoma a medias (la página se recargó a mitad de camino, y la parte de arriba quedó
 * fuera), el lienzo se corre lo justo para que entre entero. Así la copia nunca nace cortada, y al desplazar la
 * página no aparece un título por la mitad.
 */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Aire alrededor del título dentro del lienzo: las letras vuelan un poco más allá de su caja. */
export const MARGIN = 24;

/** Cuánto correr, en un eje, un lienzo de `size` px que empieza en 0 para que entre el tramo [start, end]. */
function shiftFor(start: number, end: number, size: number): number {
  if (end - start + 2 * MARGIN > size) return 0; // no entra de ninguna manera: se queda sobre la pantalla
  if (start - MARGIN < 0) return start - MARGIN;
  if (end + MARGIN > size) return end + MARGIN - size;
  return 0;
}

/** Cuánto correr el lienzo (del tamaño de la pantalla, en coordenadas de la pantalla) para que el título entre entero. */
export function frameShift(view: { width: number; height: number }, title: Box): { x: number; y: number } {
  return {
    x: shiftFor(title.left, title.left + title.width, view.width),
    y: shiftFor(title.top, title.top + title.height, view.height),
  };
}

/** ¿El título entra entero en el lienzo? Si no, su copia nació cortada. */
export function whole(title: Box, frame: Box, slack = 1): boolean {
  return (
    title.left >= frame.left - slack &&
    title.top >= frame.top - slack &&
    title.left + title.width <= frame.left + frame.width + slack &&
    title.top + title.height <= frame.top + frame.height + slack
  );
}
