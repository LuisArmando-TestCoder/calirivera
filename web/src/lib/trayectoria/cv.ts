/** El currículum como documento: en qué orden van sus partes. */
import type { AnyBlock } from "@/lib/content/types";

/** Un apartado del currículum resumido: su título y lo que sigue hasta el título siguiente. */
export interface Part {
  /** Dónde empieza en la lista de bloques (para editar cada bloque en su lugar). */
  start: number;
  blocks: AnyBlock[];
}

/** Corta una lista de bloques en apartados: cada uno empieza en un título. Lo que venga antes del primero es un apartado sin título. */
export function partsOf(blocks: AnyBlock[]): Part[] {
  const parts: Part[] = [];
  blocks.forEach((block, i) => {
    if (block.type === "heading" || parts.length === 0) parts.push({ start: i, blocks: [] });
    parts[parts.length - 1].blocks.push(block);
  });
  return parts;
}

/** Cuántos apartados abren el documento (perfil y formación) antes de las exposiciones; el resto va después. */
export const OPENING_PARTS = 2;

/** «30 de diciembre de 2026», en la hora de Costa Rica: la fecha con que se firma el documento. */
export function signedOn(iso: string): string {
  return new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Costa_Rica" }).format(new Date(iso));
}
