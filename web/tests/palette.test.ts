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

// La tela de oro (mixin gold-cloth) reemplaza al oro liso: su punto más oscuro tiene que leerse igual de bien.
describe("tela de oro", () => {
  const lifts = tokens.match(/\$cloth-lift: \(([^)]+)\)/)?.[1].split(",").map(Number) ?? [];
  const thread = Number(tokens.match(/\$cloth-thread: ([\d.]+)/)?.[1]);
  const [l, c, h] = token("ocre");
  // el peor caso: la parada menos clara del paño, bajo dos hilos oscuros cruzados y sin nada de brillo
  const darkest = over(luminance(token("tinta")), thread, over(luminance(token("tinta")), thread, luminance([l + Math.min(...lifts), c, h])));

  it("el paño nunca es más oscuro que el oro de la paleta", () => {
    expect(lifts.length).toBe(3);
    expect(Math.min(...lifts)).toBeGreaterThan(0);
    expect(darkest).toBeGreaterThanOrEqual(luminance(token("ocre")));
  });

  it("el texto y el texto secundario se leen sobre el punto más oscuro (WCAG AA)", () => {
    const muted = tokens.match(/\$name == clay \{[^}]*--c-muted: oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/);
    expect(muted).not.toBeNull();
    expect(ratio(luminance(token("tinta")), darkest)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(luminance([Number(muted![1]) / 100, Number(muted![2]), Number(muted![3])]), darkest)).toBeGreaterThanOrEqual(4.5);
  });
});

// La tela café (mixin ink-cloth) deja ver el oro entre los hilos. El oro aclara el fondo, y sobre ese fondo hay
// texto claro y texto de oro: lo que se vigila es cuánto oro hay junto, en una ventana del tamaño de un trazo
// de letra (lo mide tools/cloth-textures.py al hornear cada trama y lo anota en el manifiesto).
describe("tela café", () => {
  const manifest = JSON.parse(readFileSync(join(SRC, "lib", "motion", "cloth-textures.json"), "utf8")) as {
    weaves: Record<string, { goldLocal: number; goldPeak: number; bytes: number }>;
  };
  const mutedOnInk = tokens.match(/\$name == ink \{[^}]*--c-muted: oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/);

  it.each(Object.entries(manifest.weaves))("%s: el texto claro, el secundario y el de oro se leen donde más oro hay (WCAG AA)", (_, weave) => {
    const brightest = over(luminance(token("ocre")), weave.goldLocal, luminance(token("tinta")));
    expect(mutedOnInk).not.toBeNull();
    const muted: Oklch = [Number(mutedOnInk![1]) / 100, Number(mutedOnInk![2]), Number(mutedOnInk![3])];
    for (const text of [luminance(token("hilo")), luminance(muted), luminance(token("ocre"))]) expect(ratio(text, brightest)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(manifest.weaves))("%s: el mosaico es liviano", (_, weave) => {
    expect(weave.bytes).toBeLessThan(60_000);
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
