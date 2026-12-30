import { describe, expect, it } from "vitest";
import { ratioOf } from "../src/components/media/ratio";
import type { ImageAsset } from "../src/lib/content/types";

const image = (width: number, height: number, lowRes = false) => ({ src: "/x.jpg", alt: "", width, height, lowRes }) as ImageAsset;

describe("el marco de una imagen", () => {
  it("una foto con buena resolución lleva su propia proporción", () => {
    expect(ratioOf(image(1600, 1220))).toBe("1600 / 1220");
  });

  it("una de baja resolución va en un marco fijo que sigue su orientación: una obra ancha no queda diminuta en un marco alto", () => {
    expect(ratioOf(image(480, 640, true))).toBe("4 / 5");
    expect(ratioOf(image(729, 537, true))).toBe("5 / 4");
    expect(ratioOf(image(600, 600, true))).toBe("4 / 5");
  });
});
