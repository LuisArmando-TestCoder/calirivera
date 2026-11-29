/**
 * Marcos «sueltos»: los que no viajan con la página al desplazarla.
 *
 * La capa GPU mide cada foto una sola vez y después solo resta el scroll: alcanza para todo lo que se mueve
 * junto con la página. Un marco dentro de algo pegado (`position: sticky`), fijo, o de una caja con scroll
 * propio no cumple eso: la página avanza y él se queda (o se mueve sin que la página avance), y la foto
 * dibujada se le despega. A esos hay que medirlos en cada cuadro.
 */

/** Lo que hace falta saber de un elemento para decidirlo (lo da getComputedStyle). */
export interface Hold {
  position: string;
  overflowX: string;
  overflowY: string;
}

const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";

/** ¿Este elemento saca a sus descendientes del viaje con la página? */
export const holds = ({ position, overflowX, overflowY }: Hold) =>
  position === "sticky" || position === "fixed" || scrolls(overflowX) || scrolls(overflowY);

interface Node<T> {
  parentElement: T | null;
}

/**
 * ¿El marco está suelto? Sube por sus ancestros hasta `top` (sin incluirlo) buscando uno que lo retenga.
 * `known` recuerda lo ya decidido: con cientos de fotos en la misma página, cada ancestro se consulta una vez.
 */
export function isLoose<T extends Node<T>>(frame: T, top: T | null, styleOf: (el: T) => Hold, known = new Map<T, boolean>()): boolean {
  const path: T[] = [];
  let loose = false;
  for (let el: T | null = frame; el && el !== top; el = el.parentElement) {
    const seen = known.get(el);
    if (seen !== undefined) {
      loose = seen;
      break;
    }
    path.push(el);
    if (holds(styleOf(el))) {
      loose = true;
      break;
    }
  }
  // todo lo recorrido queda por debajo de lo que decidió la respuesta: comparte el resultado
  for (const el of path) known.set(el, loose);
  return loose;
}
