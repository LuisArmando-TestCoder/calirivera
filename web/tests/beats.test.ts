import { describe, expect, it } from "vitest";
import { beatAt, fireLevel } from "../src/lib/motion/beats";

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
