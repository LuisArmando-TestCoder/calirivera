/**
 * Lienzo anclado al documento, para pantallas táctiles.
 *
 * En un teléfono el scroll lo mueve el compositor del navegador sin esperar al JavaScript. Un lienzo fijo que
 * resta `scrollY` en cada cuadro va siempre uno o más cuadros atrás: mientras el dedo arrastra, las fotos
 * dibujadas se despegan de su lugar y solo vuelven a calzar cuando el scroll termina.
 *
 * No hay forma de enterarse antes del scroll, así que se da vuelta el problema: el lienzo deja de estar fijo.
 * Se apoya en el documento, a la altura para la que se dibujó, y mide más que la pantalla. Entre un cuadro
 * y el siguiente el navegador lo arrastra junto con la página, igual que al resto del contenido: lo dibujado
 * nunca se separa de su marco. El margen de arriba y de abajo cubre lo que el scroll se adelanta.
 */

/** Cuánto sobresale el lienzo por arriba y por abajo, en pantallas. */
export const OVERSCAN = 0.35;

export interface Anchor {
  /** dónde va el borde de arriba del lienzo, en coordenadas del documento */
  top: number;
  /** cuánto queda ese borde por encima de la pantalla: lo que hay que sumar a una posición de pantalla para dibujarla */
  shift: number;
  /** alto visible de la capa: se recorta para no pasar del final de la página (si no, la página crecería) */
  height: number;
}

export function anchorAt(scrollY: number, overscan: number, canvasHeight: number, pageBottom: number): Anchor {
  const top = Math.max(0, scrollY - overscan);
  return { top, shift: scrollY - top, height: Math.max(0, Math.min(canvasHeight, pageBottom - top)) };
}
