import { describe, expect, it } from "vitest";
import { chapters, pullOf } from "../src/components/layout-engine/choose";
import type { AnyBlock } from "../src/lib/content/types";

const h = (text: string, level: 2 | 3 | 4 = 2): AnyBlock => ({ type: "heading", id: text, level, text });
const p = (text: string): AnyBlock => ({ type: "paragraph", id: text, text });
const LONG = "Encuentro dedicado a las nuevas propuestas de la música electrónica.";

describe("un registro largo se diagrama por capítulos", () => {
  it("un capítulo por cada título de nivel 2, con la apertura aparte", () => {
    const body = [p("apertura"), h("Febrero"), h("20 de febrero", 4), p("a"), h("Abril"), p("b"), h("Mayo"), p("c")];
    const parts = chapters(body);
    expect(parts.map((part) => part.blocks.length)).toEqual([1, 3, 2, 2]);
    expect(parts.map((part) => part.start)).toEqual([0, 1, 4, 6]); // el lugar de cada bloque en el texto entero: es su ruta de edición
    expect(parts.flatMap((part) => part.blocks)).toEqual(body); // nada se pierde ni cambia de orden
  });

  it("los títulos menores no abren capítulo", () => {
    const body = [h("Febrero"), h("20 de febrero", 4), h("24 de febrero", 4), h("Abril"), h("Mayo")];
    expect(chapters(body)).toHaveLength(3);
  });

  it("con pocos títulos, el texto queda entero", () => {
    const body = [p("uno"), h("Inauguración"), p("dos"), h("El díptico"), p("tres")];
    expect(chapters(body)).toEqual([{ start: 0, blocks: body }]);
  });
});

describe("la cita destacada de un pliego", () => {
  it("el primer pliego no lleva", () => {
    expect(pullOf([p(LONG)], 0)).toBeNull();
  });

  it("un pliego de texto corrido la toma de su primera frase", () => {
    expect(pullOf([p(LONG), p("otra cosa")], 1)).toBe(LONG);
  });

  it("un pliego que empieza con un título no lleva: ya tiene encabezado", () => {
    expect(pullOf([h("20 de febrero · Hidden Talents Showcase", 4), p(LONG)], 1)).toBeNull();
  });
});
