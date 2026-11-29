import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "../src");

const tsxFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(full);
    return e.name.endsWith(".tsx") ? [full] : [];
  });

/** Rutas del CMS que apuntan a una obra: la portada de una colección y las fotos de una obra. */
const ARTWORK_PATH = /path=\{?[`"][^`"]*(#cover|artworks\/|#images)/;

// Nació de un error real: las portadas de las colecciones con `cover` cortaban arriba y abajo (la firma incluida).
describe("obras de arte", () => {
  it("una obra nunca se recorta: <ArtImage> de una obra no lleva fit=\"cover\"", () => {
    const bad = tsxFiles(SRC).flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .map((line, i) => ({ line, n: i + 1 }))
        .filter(({ line }) => line.includes("<ArtImage") && line.includes('fit="cover"') && ARTWORK_PATH.test(line))
        .map(({ n }) => `${path.relative(SRC, file)}:${n}`),
    );
    expect(bad, "Una obra se ve entera: usar contain y darle al recuadro su proporción (ratioOf).").toEqual([]);
  });
});
