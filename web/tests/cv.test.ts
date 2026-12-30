import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { AnyBlock } from "../src/lib/content/types";
import { OPENING_PARTS, partsOf, signedOn } from "../src/lib/trayectoria/cv";

const heading = (text: string) => ({ type: "heading", level: 3, text }) as AnyBlock;
const paragraph = (text: string) => ({ type: "paragraph", text }) as AnyBlock;

describe("el currículum como documento", () => {
  it("cada apartado empieza en su título y recuerda dónde está, para editarlo en su lugar", () => {
    const parts = partsOf([heading("Perfil"), paragraph("a"), heading("Formación"), paragraph("b"), paragraph("c")]);
    expect(parts.map((part) => [part.start, part.blocks.length])).toEqual([[0, 2], [2, 3]]);
  });

  it("lo que viene antes del primer título es un apartado sin título", () => {
    expect(partsOf([paragraph("suelto"), heading("Perfil")]).map((part) => part.start)).toEqual([0, 1]);
    expect(partsOf([])).toEqual([]);
  });

  it("se firma con la fecha de Costa Rica, no con la del servidor", () => {
    expect(signedOn("2026-12-30T03:45:00Z")).toBe("29 de diciembre de 2026");
    expect(signedOn("2026-12-30T19:30:00Z")).toBe("30 de diciembre de 2026");
  });
});

describe("el currículum publicado", () => {
  const page = JSON.parse(readFileSync(path.resolve(__dirname, "../../content/pages/trayectoria-and-entrevistas.json"), "utf8")) as {
    sections: { id: string; blocks: (AnyBlock & { items?: { label: string; href: string }[] })[] }[];
  };

  it("el currículum resumido tiene con qué abrir el documento (perfil y formación) y con qué cerrarlo", () => {
    const summary = page.sections.find((section) => section.id === "semblanza");
    expect(partsOf(summary?.blocks ?? []).length).toBeGreaterThan(OPENING_PARTS);
  });

  it("el currículum en español es la página que se arma sola, no un archivo que queda atrasado", () => {
    const links = page.sections.find((section) => section.id === "curriculum")?.blocks.flatMap((block) => block.items ?? []) ?? [];
    expect(links.find((link) => /espa[ñn]ol/i.test(link.label))?.href).toBe("/curriculum");
  });

  it("la página se imprime como documento: sin el encabezado ni el pie del sitio, y con sus títulos", () => {
    const source = readFileSync(path.resolve(__dirname, "../src/app/curriculum/page.tsx"), "utf8");
    expect(source).toContain('data-print="document"');
    expect(source).toContain('data-fx="off"');
    expect(readFileSync(path.resolve(__dirname, "../src/styles/globals.scss"), "utf8")).toMatch(/html:has\(\[data-print="document"\]\)/);
  });
});
