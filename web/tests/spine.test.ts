import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { COVER_LAYOUTS, coverLayoutOf, coverTexture, hash, heightFor, pitchOf, spineOf } from "../src/lib/books/spine";

const svgOf = (texture: string) => decodeURIComponent(texture.slice('url("data:image/svg+xml,'.length, -2));
const grainOf = (texture: string) => svgOf(texture).match(/baseFrequency="([\d.]+) ([\d.]+)"/)!.slice(1).map(Number);

describe("los lomos de la biblioteca", () => {
  it("el mismo catálogo es siempre el mismo libro", () => {
    expect(spineOf("plegaria", 3)).toEqual(spineOf("plegaria", 3));
    expect(hash("plegaria")).toBe(hash("plegaria"));
  });

  it("el alto y el grosor salen del catálogo, no de su lugar en el estante", () => {
    const here = spineOf("plegaria", 0);
    const there = spineOf("plegaria", 7);
    expect([there.height, there.thickness]).toEqual([here.height, here.thickness]);
  });

  it("los tamaños quedan dentro de lo que el estante aguanta", () => {
    for (const id of ["prayer-flags", "identidad", "alquimia", "elementos", "corpus-christi", "plegaria", "revelaciones", "biomaster", "geometria-del-silencio"]) {
      const { height, thickness } = spineOf(id, 0);
      expect(height).toBeGreaterThanOrEqual(68);
      expect(height).toBeLessThanOrEqual(98);
      expect(thickness).toBeGreaterThanOrEqual(0.82);
      expect(thickness).toBeLessThanOrEqual(1.32);
    }
  });

  it("las tapas se alternan a lo largo del estante", () => {
    expect([0, 1, 2, 3, 4].map((position) => spineOf("x", position).cover)).toEqual(["ink", "wine", "gold", "paper", "ink"]);
  });
});

describe("la textura procedural de la tapa", () => {
  const size = { height: 80, thickness: 1 };

  it("es un SVG con ruido, listo para usar como fondo en CSS", () => {
    const texture = coverTexture("wine", size, 42);
    expect(texture.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(svgOf(texture)).toContain("<feTurbulence");
    expect(svgOf(texture)).toContain('stitchTiles="stitch"'); // se repite sin costuras
  });

  it("cambia con el color de la tapa: cada uno es otro material", () => {
    const textures = (["ink", "wine", "gold", "paper"] as const).map((cover) => coverTexture(cover, size, 42));
    expect(new Set(textures).size).toBe(4);
    expect(svgOf(textures[0])).toContain("<feComposite"); // la tela es un tejido: ruido cruzado
    expect(svgOf(textures[1])).not.toContain("<feComposite"); // el cuero, no
  });

  it("aclara las tapas oscuras y oscurece las claras", () => {
    const veil = (cover: "ink" | "paper") => svgOf(coverTexture(cover, size, 42)).match(/values="0 0 0 0 (\d)/)![1];
    expect(veil("ink")).toBe("1");
    expect(veil("paper")).toBe("0");
  });

  it("cambia con el tamaño: más grueso, grano más grande; más alto, más detalle", () => {
    const thin = grainOf(coverTexture("wine", { height: 80, thickness: 0.85 }, 42));
    const thick = grainOf(coverTexture("wine", { height: 80, thickness: 1.3 }, 42));
    expect(thick[0]).toBeLessThan(thin[0]);
    const octaves = (height: number) => Number(svgOf(coverTexture("wine", { height, thickness: 1 }, 42)).match(/numOctaves="(\d)"/)![1]);
    expect(octaves(95)).toBeGreaterThan(octaves(70));
  });

  it("cada libro tiene su propia semilla: no hay dos tapas iguales", () => {
    expect(coverTexture("ink", size, 1)).not.toBe(coverTexture("ink", size, 2));
  });
});

describe("cómo suena un libro al sacarlo", () => {
  it("más grave cuanto más grande", () => {
    const small = pitchOf({ height: 68, thickness: 0.82 });
    const large = pitchOf({ height: 98, thickness: 1.32 });
    expect(small).toBeGreaterThan(1);
    expect(large).toBeLessThan(1);
    expect(pitchOf({ height: 83, thickness: 1.07 })).toBeGreaterThan(large);
  });

  it("cada libro lleva su tono", () => {
    const { height, thickness, pitch } = spineOf("plegaria", 0);
    expect(pitch).toBe(pitchOf({ height, thickness }));
  });
});

describe("la tapa: cómo se componen el título, el autor, el año y la editorial", () => {
  const shelf = Array.from({ length: 16 }, (_, position) => spineOf(`libro-${position}`, position));

  it("dos libros vecinos nunca repiten la composición", () => {
    shelf.slice(1).forEach((book, i) => expect(book.layout, `lugares ${i} y ${i + 1}`).not.toBe(shelf[i].layout));
  });

  it("se ven todas, desde los primeros libros", () => {
    expect(new Set(shelf.slice(0, COVER_LAYOUTS.length).map((book) => book.layout)).size).toBe(COVER_LAYOUTS.length);
  });

  it("un mismo color de tapa no cae siempre con la misma composición", () => {
    const ink = shelf.filter((book) => book.cover === "ink").map((book) => book.layout);
    expect(new Set(ink).size).toBeGreaterThan(1);
  });

  it("cada composición tiene su estilo (sin él, la tapa saldría sin componer)", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/components/books/books.module.scss"), "utf8");
    for (const layout of COVER_LAYOUTS) expect(css, layout).toContain(`&[data-layout="${layout}"]`);
    expect(COVER_LAYOUTS).toContain(coverLayoutOf(0));
  });
});

describe("el título entra entero a lo largo del lomo", () => {
  it("un libro nunca es más bajo de lo que pide su título", () => {
    const title = "Sincretismo religioso";
    for (let position = 0; position < 12; position++) expect(spineOf(`libro-${position}`, position, title).height).toBeGreaterThanOrEqual(heightFor(title));
  });

  it("un título corto no cambia el alto del libro", () => {
    expect(spineOf("plegaria", 0, "Plegaria").height).toBe(spineOf("plegaria", 0).height);
  });

  it("ningún libro pasa del más alto del estante", () => {
    expect(heightFor("x".repeat(80))).toBe(98);
  });
});

describe("un libro al que le dicen cuánto mide", () => {
  it("toma el grosor pedido y lo demás sale del libro, como siempre", () => {
    const own = spineOf("trayectoria-2001", 3, "2001");
    const set = spineOf("trayectoria-2001", 3, "2001", 1.87);
    expect(set.thickness).toBe(1.87);
    expect({ cover: set.cover, height: set.height, layout: set.layout }).toEqual({ cover: own.cover, height: own.height, layout: own.layout });
  });

  it("el tono no se sale del rango de los libros de siempre, por más grueso o fino que sea", () => {
    const pitches = [0.4, 0.75, 1.3, 1.87, 3].map((thickness) => spineOf("x", 0, "x", thickness).pitch);
    for (const pitch of pitches) {
      expect(pitch).toBeGreaterThanOrEqual(0.84);
      expect(pitch).toBeLessThanOrEqual(1.14);
    }
  });
});
