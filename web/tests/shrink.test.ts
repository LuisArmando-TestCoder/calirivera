import { describe, expect, it } from "vitest";
import { fitsIn, FLOOR, shrunk } from "../src/components/fx/shrink";

describe("achicar un título para que su palabra más larga entre", () => {
  it("si entra con holgura, no se toca", () => {
    expect(shrunk(48, 300, 299)).toBe(48);
    expect(shrunk(48, 300, 120)).toBe(48);
  });

  it("si entra justo o se pasa por menos de un píxel, se achica igual (el navegador ya la partía)", () => {
    expect(fitsIn(268, 268)).toBe(false);
    expect(fitsIn(268, 268.4)).toBe(false);
    expect(fitsIn(268, 267.4)).toBe(true);
    expect(shrunk(41.57, 268, 268.6)).toBeLessThan(41.57);
  });

  it("si no entra, se achica en proporción, con un pelo de margen", () => {
    const next = shrunk(60, 300, 400);
    expect(next).toBeLessThan(60 * (300 / 400));
    expect(next).toBeGreaterThan(60 * (300 / 400) * 0.97);
  });

  it("nunca baja del piso de una sola vez", () => {
    expect(shrunk(60, 100, 1000)).toBe(60 * FLOOR);
  });
});
