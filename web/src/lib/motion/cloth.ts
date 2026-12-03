/**
 * La luz de las telas sigue al puntero. Cada tela la recibe en sus propias coordenadas (desde su esquina de
 * arriba a la izquierda), así cae justo bajo el puntero sin importar dónde esté la tela ni si está inclinada
 * o desplazada.
 */
export interface Light {
  x: string;
  y: string;
}

interface Point {
  x: number;
  y: number;
}

/** Dónde cae la luz dentro de una tela, dado el puntero y la esquina de la tela (ambos en la ventana). */
export const lightIn = (pointer: Point, clothCorner: Point): Light => ({
  x: `${Math.round(pointer.x - clothCorner.x)}px`,
  y: `${Math.round(pointer.y - clothCorner.y)}px`,
});

/** ¿La tela está a la vista? Las que no, no hace falta tocarlas. */
export const inView = (box: { top: number; bottom: number }, viewportHeight: number) => box.bottom > 0 && box.top < viewportHeight;

/** gold: paño de oro · ink: algodón café con bordados que dejan ver el oro. */
export type Cloth = "gold" | "ink";

/** Las tramas de la tela café. Cada una sale de una tela real (ver tools/cloth-textures.py). */
export type Weave = "floral" | "quatrefoil" | "poplin" | "waffle";

const CLOTH_BY_TONE: Record<string, Cloth> = { clay: "gold", ocre: "gold", ink: "ink", tinta: "ink" };

/** Qué tela lleva una superficie según su tono (los nombres de las secciones y los de los estandartes). */
export const clothFor = (tone?: string): Cloth | undefined => (tone ? CLOTH_BY_TONE[tone] : undefined);
