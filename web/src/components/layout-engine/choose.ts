import type { AnyBlock as Block, LayoutPreset, Section } from "@/lib/content/types";

/** Largo total del texto corrido de una lista de bloques. */
export function textLength(blocks: Block[]): number {
  return blocks.reduce((n, b) => n + (b.type === "paragraph" || b.type === "quote" ? b.text.length : 0), 0);
}

/**
 * Motor procedural: elige la diagramación de una sección según su contenido.
 * Reglas (en orden):
 *  - poema → poem-center
 *  - galería grande (≥ 6) → horizontal-track si son apaisadas, si no gallery-masonry
 *  - videos → horizontal-track
 *  - una frase corta (< 220 caracteres) sin imágenes → kinetic-statement
 *  - imagen + texto largo (> 450) o varias imágenes → split-sticky; una imagen + texto corto → fullbleed-image
 *    (salvo que la imagen sea de baja resolución: entonces split-sticky, que la muestra chica)
 *  - texto largo → editorial-columns
 */
export function chooseLayout(section: Section): Exclude<LayoutPreset, "auto"> {
  if (section.layout && section.layout !== "auto") return section.layout;
  const b = section.blocks as Block[];
  const has = (t: Block["type"]) => b.some((x) => x.type === t);
  const images = b.flatMap((x) => (x.type === "image" ? [x.image] : x.type === "gallery" ? x.images : []));
  const len = textLength(b);

  if (has("poem")) return "poem-center";
  const gallery = b.find((x) => x.type === "gallery");
  if (gallery && gallery.type === "gallery" && gallery.images.length >= 6) {
    const landscape = gallery.images.filter((i) => (i.width ?? 1) > (i.height ?? 1)).length;
    return landscape > gallery.images.length / 2 ? "horizontal-track" : "gallery-masonry";
  }
  if (b.filter((x) => x.type === "video").length > 1) return "horizontal-track";
  if (!images.length && len > 0 && len < 220 && !has("links") && !has("timeline")) return "kinetic-statement";
  if (images.length) {
    if (len > 450 || images.length > 1 || images.some((i) => i.lowRes)) return "split-sticky";
    return "fullbleed-image";
  }
  return "editorial-columns";
}

/**
 * Diagramación reactiva de texto largo: agrupa párrafos en «pliegos» de ~1200 caracteres.
 * Cada pliego después del primero abre con una cita destacada tomada de su propia primera
 * frase (no se inventa texto; la cita es decorativa y se oculta a lectores de pantalla).
 */
export function segment(blocks: Block[], target = 1200): Block[][] {
  const out: Block[][] = [];
  let cur: Block[] = [];
  let n = 0;
  for (const b of blocks) {
    const l = b.type === "paragraph" ? b.text.length : 200;
    if (b.type === "heading" && cur.length) { out.push(cur); cur = []; n = 0; }
    cur.push(b);
    n += l;
    if (n >= target && b.type === "paragraph") { out.push(cur); cur = []; n = 0; }
  }
  if (cur.length) out.push(cur);
  return out;
}

/**
 * La cita destacada de un pliego: la primera frase de su primer párrafo. El primer pliego no lleva (abre la
 * sección), y tampoco el que empieza con un título: ya tiene su propio encabezado, y la cita repetiría debajo
 * lo que se lee enseguida (en un registro por fechas, una cita por cada fecha).
 */
export function pullOf(fold: Block[], index: number): string | null {
  if (index === 0 || fold[0]?.type === "heading") return null;
  const first = fold.find((b) => b.type === "paragraph");
  return first && first.type === "paragraph" ? firstSentence(first.text) : null;
}

/** Un tramo de un texto largo: sus bloques y el lugar del primero dentro del texto entero. */
export interface Chapter<T> {
  start: number;
  blocks: T[];
}

/**
 * Parte un texto en capítulos, uno por cada título de nivel 2, cuando tiene varios (un registro por meses,
 * una memoria por años). Cada capítulo se diagrama como una sección propia, con su título de cabeza. Lo que va
 * antes del primer título es la apertura. Con pocos títulos el texto queda entero, como una sola sección.
 */
export function chapters<T extends { type: string; level?: number }>(blocks: T[], min = 3): Chapter<T>[] {
  const opens = (b: T) => b.type === "heading" && (b.level ?? 2) === 2;
  if (blocks.filter(opens).length < min) return [{ start: 0, blocks }];
  const out: Chapter<T>[] = [];
  blocks.forEach((block, i) => {
    if (!out.length || opens(block)) out.push({ start: i, blocks: [] });
    out[out.length - 1].blocks.push(block);
  });
  return out;
}

export function firstSentence(t: string, max = 160): string | null {
  const m = t.match(/^(.{40,}?[.!?])(\s|$)/);
  const s = m ? m[1] : null;
  return s && s.length <= max ? s : null;
}
