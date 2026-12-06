/** Hasta cuánto se achica un título de una vez: 45 % de su tamaño (más allá, ya parte la palabra el CSS). */
export const FLOOR = 0.45;
/** Un pelo de más al achicar, por el redondeo de subpíxeles. */
const MARGIN = 0.985;

/** Holgura mínima, en px, entre una palabra y su caja: por debajo de esto el navegador puede partirla igual. */
const SLACK = 0.5;

/** ¿Una palabra de `content` px entra con holgura en una caja de `box` px? */
export const fitsIn = (box: number, content: number): boolean => content <= box - SLACK;

/** El tamaño de letra con el que un contenido de `content` px de ancho entra en una caja de `box` px. */
export function shrunk(size: number, box: number, content: number): number {
  if (fitsIn(box, content)) return size;
  return Math.max(size * FLOOR, size * (box / content) * MARGIN);
}
