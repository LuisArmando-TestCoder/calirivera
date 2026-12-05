import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * La identidad es oro y blanco, sin azul. Dos cosas se comprueban solas:
 *  · que cada pareja de texto y fondo de la paleta se lea (WCAG AA);
 *  · que nadie vuelva a meter un azul, ni por nombre ni por matiz, en los estilos del sitio.
 */
const SRC = join(__dirname, "..", "src");
const tokens = readFileSync(join(SRC, "styles", "_tokens.scss"), "utf8");

type Oklch = [lightness: number, chroma: number, hue: number];

function token(name: string): Oklch {
  const found = tokens.match(new RegExp(`--c-${name}: oklch\\(([\\d.]+)% ([\\d.]+) ([\\d.]+)\\)`));
  if (!found) throw new Error(`No está el color --c-${name}`);
  return [Number(found[1]) / 100, Number(found[2]), Number(found[3])];
}

/** Luminancia relativa (WCAG) de un color oklch. */
function luminance([l, c, h]: Oklch): number {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const red = clamp(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short);
  const green = clamp(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short);
  const blue = clamp(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(text: string, background: string): number {
  const [lighter, darker] = [luminance(token(text)), luminance(token(background))].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

function stylesheets(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "cms" ? [] : stylesheets(path); // el editor tiene su propia paleta
    return entry.name.endsWith(".scss") ? [path] : [];
  });
}

/** Un color con cierta opacidad sobre otro, en luminancia (suficiente para capas casi transparentes). */
const over = (top: number, alpha: number, bottom: number) => top * alpha + bottom * (1 - alpha);
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// Las telas (mixin cloth) dejan ver su trama bajo la luz del puntero. La trama cambia el fondo sobre el que hay
// texto: sobre el café lo aclara (y ahí hay texto claro y texto de oro); sobre el oro lo oscurece (y ahí hay
// texto oscuro). Lo que se vigila es cuánto de ese tono hay junto, en una ventana del tamaño de un trazo de
// letra: tools/cloth-textures.py lo mide al hornear y anota en el manifiesto cuánto es y de qué color.
describe("telas: el texto se lee bajo la luz", () => {
  type Rgb = [number, number, number];
  const manifest = JSON.parse(readFileSync(join(SRC, "lib", "motion", "cloth-textures.json"), "utf8")) as {
    cloths: Record<string, { guarded: "light" | "shade"; guardedLocal: number; budget: number; thread: Rgb; bytes: number }>;
  };
  /** Luminancia relativa (WCAG) de un color sRGB de 0 a 255. */
  const luminanceOfRgb = (rgb: Rgb) => {
    const [r, g, b] = rgb.map((channel) => channel / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const mutedOf = (tone: string): Oklch => {
    const found = tokens.match(new RegExp(`\\$name == ${tone} \\{[^}]*--c-muted: oklch\\(([\\d.]+)% ([\\d.]+) ([\\d.]+)\\)`));
    if (!found) throw new Error(`No encontré el texto secundario del tono ${tone}`);
    return [Number(found[1]) / 100, Number(found[2]), Number(found[3])];
  };
  // de cada fondo: su color liso y los textos que lleva encima
  const SURFACE = {
    light: { base: token("tinta"), texts: [token("hilo"), mutedOf("ink"), token("ocre")] },
    shade: { base: token("ocre"), texts: [token("tinta"), mutedOf("clay")] },
  };

  it("hay una tela para el café y otra para el oro", () => {
    expect(Object.values(manifest.cloths).map((cloth) => cloth.guarded).sort()).toEqual(["light", "shade"]);
  });

  it.each(Object.entries(manifest.cloths))("%s: todo su texto cumple WCAG AA donde la trama más lo complica", (_, cloth) => {
    const { base, texts } = SURFACE[cloth.guarded];
    const worst = over(luminanceOfRgb(cloth.thread), cloth.guardedLocal, luminance(base));
    expect(cloth.guardedLocal).toBeLessThanOrEqual(cloth.budget);
    for (const text of texts) expect(ratio(luminance(text), worst)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(manifest.cloths))("%s: el mosaico es liviano", (_, cloth) => {
    expect(cloth.bytes).toBeLessThan(60_000);
  });
});

describe("paleta: oro y blanco", () => {
  it.each([
    ["tinta", "papel"], // texto
    ["tinta", "hilo"], // texto sobre tarjetas
    ["sepia", "papel"], // texto secundario
    ["bronce", "papel"], // enlaces y rótulos
    ["bronce", "hilo"],
    ["hilo", "tinta"], // texto sobre los fondos oscuros
    ["ocre", "tinta"], // oro sobre oscuro
    ["tinta", "ocre"], // texto sobre tela de oro
    ["hilo", "vino"], // texto sobre tela de vino
    ["ocre", "vino"],
  ])("%s se lee sobre %s", (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  it("no queda ningún azul en los estilos del sitio", () => {
    const blueHue = /oklch\([\d.]+% [\d.]+ (2[2-9]\d)\b/; // matices 220–299
    const offenders = stylesheets(SRC).filter((path) => {
      const css = readFileSync(path, "utf8");
      return /--c-(azul|anil)\b/.test(css) || blueHue.test(css);
    });
    expect(offenders).toEqual([]);
  });

  // Mezclar con «transparent» en oklch pierde el matiz y el color vira a rosado: se escribe oklch(from … l c h / alfa).
  it("ningún color se vuelve translúcido mezclándolo con transparent en oklch", () => {
    const offenders = stylesheets(SRC).filter((path) => /color-mix\(in oklch,[^;]*transparent/.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });
});
