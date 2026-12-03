import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clothFor, lightAt } from "../src/lib/motion/cloth";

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

describe("qué superficies llevan tela de oro", () => {
  it("el tono oro de las secciones y de los estandartes; los demás, no", () => {
    expect(clothFor("clay")).toBe("gold");
    expect(clothFor("ocre")).toBe("gold");
    expect([clothFor("ink"), clothFor("wine"), clothFor("paper"), clothFor(undefined)]).toEqual([undefined, undefined, undefined, undefined]);
  });

  // Cada lugar que pinta con el tono oro tiene que marcarse: sin la marca queda en oro liso y sin luz.
  it.each([
    "components/layout-engine/SectionRenderer.tsx",
    "components/program/ProgramPage.tsx",
    "components/art/CollectionBanner.tsx",
    "app/taller-del-artista/page.tsx",
  ])("%s marca sus superficies de oro", (file) => {
    expect(readFileSync(path.resolve(__dirname, "../src", file), "utf8")).toContain("data-cloth=");
  });
});
