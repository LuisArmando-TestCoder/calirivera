import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PHOENIX_ART, phoenixArtFor } from "../src/components/bio/phoenix-art";
import { beatAt, fireLevel, RISE_LEAD, riseLevel } from "../src/lib/motion/beats";

describe("escenas por tiempos", () => {
  // tres tiempos, cada uno a una pantalla (800 px) del anterior; el centro de la pantalla está en 400
  const at = (scrolled: number) => beatAt([400 - scrolled, 1200 - scrolled, 2000 - scrolled], 400);

  it("vale 0 hasta que el primer tiempo llega al centro", () => {
    expect(at(-300)).toBe(0);
    expect(at(0)).toBe(0);
  });

  it("avanza parejo entre un tiempo y el siguiente", () => {
    expect(at(400)).toBeCloseTo(0.5);
    expect(at(800)).toBeCloseTo(1);
    expect(at(1400)).toBeCloseTo(1.75);
  });

  it("se queda en el último", () => {
    expect(at(1600)).toBe(2);
    expect(at(5000)).toBe(2);
  });

  it("no depende de que los tiempos midan lo mismo", () => {
    expect(beatAt([-100, 100, 2100], 400)).toBeCloseTo(1.15); // un párrafo largo solo estira su tramo
  });

  it("sin tiempos no se rompe", () => {
    expect(beatAt([], 400)).toBe(0);
  });
});

describe("el fuego de 2017", () => {
  it("no arde en la fecha ni cuando se abre el fénix", () => {
    expect(fireLevel(0)).toEqual({ flames: 0, sparks: 0 });
    expect(fireLevel(4)).toEqual({ flames: 0, sparks: 0 });
  });

  it("arde entero con el párrafo del incendio", () => {
    expect(fireLevel(1)).toEqual({ flames: 1, sparks: 1 });
  });

  it("con la pérdida quedan las brasas, casi sin llama", () => {
    const { flames, sparks } = fireLevel(2.2);
    expect(flames).toBeLessThan(0.15);
    expect(sparks).toBe(1);
  });
});

describe("el Ave Fénix nace con el último párrafo y termina sola", () => {
  it("nada antes, a medio nacer mientras pasa el último párrafo, entera en la pantalla siguiente", () => {
    expect(riseLevel(0, 3)).toBe(0);
    expect(riseLevel(3 - RISE_LEAD, 3)).toBe(0);
    expect(riseLevel(3, 3)).toBeCloseTo(RISE_LEAD);
    expect(riseLevel(4, 3)).toBe(1);
    expect(riseLevel(9, 3)).toBe(1);
  });

  it("la hoja de estilos hace la misma cuenta que el lienzo", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/components/bio/FireChapter.module.scss"), "utf8");
    expect(css).toContain(`--rise: clamp(0, calc(var(--beat) - var(--beats) + ${RISE_LEAD}), 1);`);
  });
});

describe("la imagen del Ave Fénix", () => {
  it("cada tamaño existe en el sitio, de menor a mayor", () => {
    const widths = PHOENIX_ART.map((art) => art.width);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    for (const art of PHOENIX_ART) expect(existsSync(path.resolve(__dirname, "../public" + art.src)), art.src).toBe(true);
  });

  it("se elige la más chica que alcanza, y la más grande si ninguna alcanza", () => {
    expect(phoenixArtFor(780)).toBe(PHOENIX_ART[0].src);
    expect(phoenixArtFor(1400)).toBe(PHOENIX_ART[1].src);
    expect(phoenixArtFor(4000)).toBe(PHOENIX_ART[1].src);
  });
});
