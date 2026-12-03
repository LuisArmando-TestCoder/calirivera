import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clothFor, lightAt } from "../src/lib/motion/cloth";
import textures from "../src/lib/motion/cloth-textures.json";

describe("la luz de las telas sigue al puntero", () => {
  it("el lugar del puntero en la ventana es el lugar del brillo en la tela", () => {
    expect(lightAt(320, 200, 1280, 800)).toEqual({ x: "25%", y: "25%" });
    expect(lightAt(1280, 0, 1280, 800)).toEqual({ x: "100%", y: "0%" });
  });

  it("no se sale de la tela aunque el puntero salga de la ventana", () => {
    expect(lightAt(-40, 2000, 1280, 800)).toEqual({ x: "0%", y: "100%" });
  });

  it("redondea a décimas: no hace falta más para un brillo", () => {
    expect(lightAt(1, 1, 3, 3)).toEqual({ x: "33.3%", y: "33.3%" });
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

  it("cada trama que se pide existe: tiene su mosaico y su tamaño", () => {
    const tokens = readFileSync(path.resolve(__dirname, "../src/styles/_tokens.scss"), "utf8");
    const sized = [...(tokens.match(/\$weaves: \(([^)]+)\)/)?.[1] ?? "").matchAll(/(\w+):/g)].map((found) => found[1]).sort();
    expect(sized).toEqual(Object.keys(textures.weaves).sort());
    for (const { file } of Object.values(textures.weaves)) expect(existsSync(path.resolve(__dirname, "../public", `.${file}`))).toBe(true);
  });
});
