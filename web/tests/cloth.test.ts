import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clothFor, inView, lightIn } from "../src/lib/motion/cloth";
import textures from "../src/lib/motion/cloth-textures.json";

describe("la luz de las telas sigue al puntero", () => {
  it("cae bajo el puntero, medida desde la esquina de cada tela", () => {
    expect(lightIn({ x: 640, y: 300 }, { x: 40, y: 120 })).toEqual({ x: "600px", y: "180px" });
  });

  it("vale también fuera de la tela: la luz puede asomar desde un costado", () => {
    expect(lightIn({ x: 10, y: 10 }, { x: 200, y: 400 })).toEqual({ x: "-190px", y: "-390px" });
  });

  it("solo se tocan las telas que están a la vista", () => {
    expect(inView({ top: 100, bottom: 500 }, 800)).toBe(true);
    expect(inView({ top: -900, bottom: -10 }, 800)).toBe(false);
    expect(inView({ top: 820, bottom: 1400 }, 800)).toBe(false);
  });
});

// La trama no está siempre a la vista, ni en el café ni en el oro: sin luz (--light-on en 0, su valor inicial)
// el fondo es liso.
describe("las telas solo se ven con la luz", () => {
  const tokens = readFileSync(path.resolve(__dirname, "../src/styles/_tokens.scss"), "utf8");
  const globals = readFileSync(path.resolve(__dirname, "../src/styles/globals.scss"), "utf8");
  const cloth = tokens.slice(tokens.indexOf("@mixin cloth"), tokens.indexOf("$bp-s"));

  it("la luz arranca apagada", () => {
    expect(globals).toMatch(/@property --light-on \{[^}]*initial-value: 0;/);
  });

  it("el color liso que tapa la trama es opaco con la luz apagada y termina opaco lejos de ella", () => {
    expect(cloth).toContain("calc(1 - var(--light-on))");
    expect(cloth).toMatch(/#\{\$colour\}\s*\),\s*url\("\/textures\/cloth-/);
  });

  it("el café y el oro usan ese mismo mecanismo, cada uno con su mosaico de la misma trama", () => {
    expect(globals).toMatch(/\[data-cloth="ink"\] \{ @include cloth\(var\(--c-tinta\), \$weave\); \}/);
    expect(globals).toMatch(/\[data-cloth="gold"\] \{ @include cloth\(var\(--c-ocre\), "#\{\$weave\}-gold"\); \}/);
  });
});

describe("qué superficies llevan tela", () => {
  it("oro para el tono oro, café para el tono oscuro (en secciones y en estandartes); los demás, ninguna", () => {
    expect([clothFor("clay"), clothFor("ocre")]).toEqual(["gold", "gold"]);
    expect([clothFor("ink"), clothFor("tinta")]).toEqual(["ink", "ink"]);
    expect([clothFor("wine"), clothFor("paper"), clothFor("hilo"), clothFor(undefined)]).toEqual([undefined, undefined, undefined, undefined]);
  });

  // Cada lugar que pinta un fondo de oro o café tiene que marcarse: sin la marca queda liso y sin luz.
  it.each([
    "components/layout-engine/SectionRenderer.tsx",
    "components/program/ProgramPage.tsx",
    "components/art/CollectionBanner.tsx",
    "components/hero/Banners.tsx",
    "components/videoteca/Videoteca.tsx",
    "components/videoteca/VideotecaTeaser.tsx",
    "components/menu/CartaWheel.tsx",
    "components/memoria/MemoriaTeaser.tsx",
    "components/site/Footer.tsx",
    "components/site/Header.tsx",
    "app/page.tsx",
    "app/taller-del-artista/page.tsx",
    "app/trayectoria-and-entrevistas/page.tsx",
    "app/puntos-de-vista/page.tsx",
  ])("%s marca sus superficies de tela", (file) => {
    expect(readFileSync(path.resolve(__dirname, "../src", file), "utf8")).toContain("data-cloth=");
  });

  it("la trama que usa el sitio es la que se horneó, y su mosaico existe", () => {
    const tokens = readFileSync(path.resolve(__dirname, "../src/styles/_tokens.scss"), "utf8");
    const used = tokens.match(/\$weave: "(\w+)";/)?.[1];
    expect(Object.keys(textures.cloths)).toEqual([used, `${used}-gold`]);
    for (const { file } of Object.values(textures.cloths)) expect(existsSync(path.resolve(__dirname, "../public", `.${file}`))).toBe(true);
  });

  it("nadie elige otra trama: todas las superficies café llevan la misma tela", () => {
    const sources = readdirSync(path.resolve(__dirname, "../src"), { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".tsx"));
    const choosing = sources.filter((file) => readFileSync(path.resolve(__dirname, "../src", file), "utf8").includes("data-weave"));
    expect(choosing).toEqual([]);
  });
});
