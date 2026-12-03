/**
 * La luz de las telas de oro sigue al puntero: dónde está el puntero dentro de la ventana (en porcentaje) es
 * dónde cae el brillo dentro de cada tela. Así todas las telas de la página se mueven juntas, como paños que
 * reciben la misma luz, y no hace falta medir ninguna.
 */
export interface Light {
  x: string;
  y: string;
}

const percent = (part: number, whole: number) => `${Math.round(Math.min(1, Math.max(0, part / Math.max(1, whole))) * 1000) / 10}%`;

export const lightAt = (pointerX: number, pointerY: number, viewportWidth: number, viewportHeight: number): Light => ({
  x: percent(pointerX, viewportWidth),
  y: percent(pointerY, viewportHeight),
});

/** gold: paño de oro · ink: algodón café con bordados que dejan ver el oro. */
export type Cloth = "gold" | "ink";

/** Las tramas de la tela café. Cada una sale de una tela real (ver tools/cloth-textures.py). */
export type Weave = "floral" | "quatrefoil" | "poplin" | "waffle";

const CLOTH_BY_TONE: Record<string, Cloth> = { clay: "gold", ocre: "gold", ink: "ink", tinta: "ink" };

/** Qué tela lleva una superficie según su tono (los nombres de las secciones y los de los estandartes). */
export const clothFor = (tone?: string): Cloth | undefined => (tone ? CLOTH_BY_TONE[tone] : undefined);
