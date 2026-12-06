import { describe, expect, it } from "vitest";
import { FLOOR, shrunk } from "../src/components/fx/shrink";

describe("achicar un título para que su palabra más larga entre", () => {
  it("si entra, no se toca", () => {
    expect(shrunk(48, 300, 300)).toBe(48);
    expect(shrunk(48, 300, 120)).toBe(48);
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
