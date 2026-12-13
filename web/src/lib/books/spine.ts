/**
 * Los lomos de la biblioteca de catálogos.
 *
 * Cada catálogo es un libro en el estante. Su tamaño (alto y grosor) y su encuadernación salen del propio
 * catálogo, así que el mismo libro se ve siempre igual; y la textura de la tapa es procedural: se genera acá,
 * como un SVG con ruido, a partir del material de la tapa (que depende de su color) y del tamaño del libro.
 */

/** La tapa: su color decide el material con que está encuadernado. */
export type Cover = "ink" | "wine" | "gold" | "paper";

/** El orden en que se alternan las tapas a lo largo del estante. */
const COVERS: Cover[] = ["ink", "wine", "gold", "paper"];

/**
 * Cómo se compone la tapa (lo que se ve al sacar el libro): título, autor, año y editorial.
 *  · classic: centrada, dentro de un recuadro estampado; el autor arriba, el pie de imprenta abajo
 *  · plate:   una cartela de papel pegada, con el título y el autor; el resto estampado al pie
 *  · band:    una faja del color del estampado cruza la tapa con el título
 *  · foot:    moderna: todo a la izquierda, el título grande abajo y el pie de imprenta arriba
 */
export const COVER_LAYOUTS = ["classic", "plate", "band", "foot"] as const;
export type CoverLayout = (typeof COVER_LAYOUTS)[number];
/**
 * La composición de la tapa según el lugar del libro en el estante. Las composiciones se turnan, así dos
 * vecinos nunca la repiten; y en cada vuelta el turno se corre uno, así un mismo color de tapa (que también
 * va por turnos) no cae siempre con la misma composición.
 */
export function coverLayoutOf(position: number): CoverLayout {
  const round = Math.floor(position / COVER_LAYOUTS.length);
  return COVER_LAYOUTS[(position + round) % COVER_LAYOUTS.length];
}

export interface Spine {
  cover: Cover;
  /** Alto, en porcentaje del alto del estante. */
  height: number;
  /** Grosor, como factor del ancho base de un lomo. */
  thickness: number;
  /** La textura de la tapa, lista para usar como imagen de fondo en CSS. */
  texture: string;
  /** Con qué tono suena al sacarlo del estante: más grave cuanto más grande es el libro. */
  pitch: number;
  /** Cómo se compone la tapa. */
  layout: CoverLayout;
}

interface Material {
  /** Tamaño del grano: frecuencia del ruido a lo ancho y a lo alto (más alto, más fino). */
  grain: [number, number];
  /** Tejido: el mismo ruido cruzado en las dos direcciones, como urdimbre y trama. */
  woven: boolean;
  /** Cuántas capas de detalle tiene el ruido. */
  detail: number;
  /** El grano aclara (hilos sobre una tapa oscura) u oscurece (poros y fibras sobre una tapa clara). */
  tint: "light" | "dark";
  /** Qué tanto se nota (0 a 1). */
  strength: number;
}

const MATERIALS: Record<Cover, Material> = {
  ink: { grain: [0.62, 0.045], woven: true, detail: 2, tint: "light", strength: 0.2 }, // tela de encuadernar
  wine: { grain: [0.05, 0.05], woven: false, detail: 4, tint: "dark", strength: 0.5 }, // cuero
  gold: { grain: [0.018, 0.55], woven: false, detail: 2, tint: "dark", strength: 0.17 }, // seda: fibras a lo ancho
  paper: { grain: [0.85, 0.85], woven: false, detail: 1, tint: "dark", strength: 0.075 }, // papel verjurado
};

const HEIGHT = { min: 68, range: 31 };
const THICKNESS = { min: 0.82, range: 0.5 };
const TILE = 180;

/** Un número estable a partir de un texto (FNV-1a): el mismo catálogo da siempre el mismo libro. */
export function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * La textura de una tapa: ruido fractal convertido en un velo claro u oscuro que se apoya sobre el color.
 * Depende del material y del tamaño: un libro más grueso lleva un grano más grande, uno más alto más detalle,
 * y cada libro tiene su propia semilla, así que no hay dos tapas iguales.
 */
export function coverTexture(cover: Cover, size: { height: number; thickness: number }, seed: number): string {
  const material = MATERIALS[cover];
  const scale = 1 / (0.75 + 0.5 * size.thickness); // más grueso → grano más grande
  const [across, along] = material.grain.map((frequency) => round(frequency * scale));
  const detail = material.detail + (size.height > 85 ? 1 : 0);
  const noise = (frequency: string, offset: number, result: string) =>
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${detail}" seed="${(seed + offset) % 997}" stitchTiles="stitch" result="${result}"/>`;
  const weave = material.woven
    ? `${noise(`${across} ${along}`, 0, "warp")}${noise(`${along} ${across}`, 1, "weft")}<feComposite in="warp" in2="weft" operator="arithmetic" k2="0.5" k3="0.5"/>`
    : noise(`${across} ${along}`, 0, "grain");
  const tone = material.tint === "light" ? 1 : 0;
  // el canal rojo del ruido pasa a ser la opacidad de un color liso (blanco o negro)
  const veil = `<feColorMatrix type="matrix" values="0 0 0 0 ${tone} 0 0 0 0 ${tone} 0 0 0 0 ${tone} ${round(material.strength * 3)} 0 0 0 ${round(-material.strength * 1.1)}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}"><filter id="t" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${weave}${veil}</filter><rect width="100%" height="100%" filter="url(#t)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** El tono de un libro: el más chico suena un poco más agudo que lo normal (1); el más grande, más grave. */
export function pitchOf(size: { height: number; thickness: number }): number {
  const tall = (size.height - HEIGHT.min) / (HEIGHT.range - 1);
  const thick = (size.thickness - THICKNESS.min) / THICKNESS.range;
  // un libro más grueso o más fino que los de siempre no pasa del tono del más grande ni del más chico
  return round(1.14 - 0.3 * (0.5 * tall + 0.5 * Math.min(1, Math.max(0, thick))));
}

/**
 * Lo más bajo que puede ser un libro para que su título entre entero a lo largo del lomo. La letra del lomo
 * se mide contra el alto del estante (ver .spineTitle), así que la cuenta vale en cualquier pantalla: cada letra
 * ocupa ~2,6 % del estante, y el año con sus filetes, ~30 %.
 */
export function heightFor(title: string): number {
  const tallest = HEIGHT.min + HEIGHT.range - 1;
  return Math.min(tallest, Math.ceil([...title].length * 2.6 + 30));
}

/**
 * El libro de un catálogo, según quién es, en qué lugar del estante quedó y cuánto mide su título.
 * El grosor sale del propio libro, salvo que quien lo pone en el estante quiera que diga algo (`thickness`):
 * en la trayectoria, por ejemplo, un año es más grueso cuantas más exposiciones tuvo.
 */
export function spineOf(id: string, position: number, title = "", thickness?: number): Spine {
  const seed = hash(id);
  const cover = COVERS[position % COVERS.length];
  const height = Math.max(HEIGHT.min + (seed % HEIGHT.range), heightFor(title));
  const size = { height, thickness: round(thickness ?? THICKNESS.min + (((seed >>> 8) % 100) / 100) * THICKNESS.range) };
  return { cover, ...size, texture: coverTexture(cover, size, seed), pitch: pitchOf(size), layout: coverLayoutOf(position) };
}

/** La madera del estante: el mismo ruido, estirado a lo largo como la veta. */
export const WOOD_GRAIN = (() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="48"><filter id="w" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.42" numOctaves="3" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -0.5"/></filter><rect width="100%" height="100%" filter="url(#w)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
})();
