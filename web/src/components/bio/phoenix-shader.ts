/**
 * El Ave Fénix, viva: la ilustración (phoenix-art.ts) pintada por un shader que la hace nacer y arder.
 *   · nace del pecho hacia afuera, con un frente que arde mientras avanza (`rise`: 0 → 1)
 *   · bate apenas las alas, mece la cola y tiembla como el aire sobre una brasa
 *   · el plumaje titila y suelta chispas
 * Como el fuego, se pinta sobre negro y la página la mezcla en «screen».
 */
import { createQuad, NOISE } from "./quad";

const FRAGMENT = `
precision mediump float;
#define OCTAVES 4
uniform vec2 size;
uniform float time;
uniform float rise;      // 0–1: cuánto ha nacido
uniform sampler2D bird;
${NOISE}

const vec2 HEART = vec2(0.5, 0.535);  // el pecho, en la imagen (y hacia arriba)

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 fromHeart = uv - HEART;
  float reach = length(fromHeart);

  // de dónde se lee la imagen: las alas suben y bajan (más cuanto más lejos del cuerpo), la cola se mece
  // y todo tiembla un poco, como visto a través de aire caliente
  float wings = smoothstep(0.05, 0.46, abs(fromHeart.x)) * smoothstep(-0.2, 0.02, fromHeart.y);
  float stroke = sin(time * 1.2) + 0.25 * sin(time * 2.4 + 0.6);
  vec2 at = uv;
  at.y -= stroke * 0.03 * wings * abs(fromHeart.x) * 2.0;
  at.x += stroke * 0.007 * wings * sign(fromHeart.x);
  float tail = smoothstep(0.44, 0.08, uv.y);
  at.x += sin(time * 0.9 + uv.y * 8.0) * 0.007 * tail;
  vec2 shimmer = vec2(fbm(uv * 5.0 - vec2(0.0, time * 0.55)), fbm(uv * 5.0 + vec2(7.3, -time * 0.5))) - 0.5;
  at += shimmer * (0.003 + 0.013 * smoothstep(0.08, 0.5, reach));
  vec3 color = texture2D(bird, at).rgb;
  float light = max(color.r, max(color.g, color.b));

  // nace: un frente que sale del pecho, de borde irregular, y deja el ave encendida a su paso
  float front = rise * 1.3 - (reach * 1.5 + (fbm(uv * 7.0 + 3.0) - 0.5) * 0.4);
  float born = smoothstep(0.0, 0.07, front);
  float burning = born * (1.0 - smoothstep(0.05, 0.22, front)) * (1.0 - smoothstep(0.85, 1.0, rise));
  color = color * born + vec3(1.0, 0.5, 0.12) * burning * (0.25 + 1.7 * light);

  // el plumaje titila (brasas que suben por dentro) y el pecho late
  color *= 0.86 + 0.3 * fbm(uv * vec2(17.0, 9.0) - vec2(0.0, time * 1.3));
  color *= 1.0 + 0.09 * sin(time * 1.7) * smoothstep(0.26, 0.0, reach);

  // chispas: se desprenden del ave y suben; más cerca de ella, más
  vec2 p = vec2(uv.x * size.x / size.y, uv.y);
  for (int layer = 0; layer < 2; layer++) {
    float depth = float(layer) + 1.0;
    vec2 grid = vec2(p.x * 15.0 * depth + sin(time * 0.6 + uv.y * 5.0 + depth) * 0.35, p.y * 9.0 * depth - time * (0.5 + 0.35 * depth));
    vec2 cell = floor(grid);
    float pick = hash(cell + depth * 17.0);
    vec2 spot = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
    float dot = smoothstep(0.07, 0.0, length(fract(grid) - 0.5 - spot));
    float near = smoothstep(0.62, 0.18, reach) * smoothstep(0.15, 0.4, uv.y);
    color += vec3(1.0, 0.6, 0.2) * dot * step(0.86, pick) * near * (0.5 + 0.5 * sin(time * 6.0 + pick * 40.0)) * smoothstep(0.35, 1.0, rise);
  }

  // el lienzo se apaga antes de sus bordes: lo que el temblor empuje hacia afuera no deja un corte
  float inside = smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x) * smoothstep(0.0, 0.04, uv.y) * smoothstep(1.0, 0.96, uv.y);
  gl_FragColor = vec4(color * inside, 1.0);
}`;

const MAX_PIXELS = 1400; // de lado: más no se nota y a una gráfica modesta le cuesta

export interface Phoenix {
  /** Enciende o pausa el dibujo (pausado no gasta nada). */
  run(on: boolean): void;
  dispose(): void;
}

/**
 * Prepara el ave en un lienzo; `level` dice en cada cuadro cuánto ha nacido (0–1) y `art`, qué imagen cargar
 * para un lienzo de tantos píxeles. `onAlive` avisa cuando ya pintó el primer cuadro con la imagen.
 * Devuelve null si no hay WebGL.
 */
export function createPhoenix(canvas: HTMLCanvasElement, level: () => number, art: (pixels: number) => string, onAlive: () => void): Phoenix | null {
  const quad = createQuad(canvas, FRAGMENT, () => Math.min(devicePixelRatio, 2, MAX_PIXELS / Math.max(1, canvas.clientWidth)));
  if (!quad) return null;
  const { gl } = quad;
  const [time, rise] = ["time", "rise"].map(quad.uniform);

  let ready = false;
  const image = new Image();
  image.decoding = "async";
  image.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    // la imagen no es potencia de dos: sin mipmaps y sin repetirse
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true;
  };
  image.src = art(canvas.width);

  let frame = 0;
  let dark = false; // ya se pintó el negro: no hace falta volver a dibujar hasta que empiece a nacer
  let alive = false;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (!ready) return;
    const born = level();
    const out = born < 0.002;
    if (out && dark) return;
    dark = out;
    gl.uniform1f(time, now / 1000);
    gl.uniform1f(rise, born);
    quad.draw();
    if (!alive) onAlive();
    alive = true;
  };

  return {
    run(on) {
      cancelAnimationFrame(frame);
      dark = false;
      if (on) frame = requestAnimationFrame(draw);
    },
    dispose() {
      cancelAnimationFrame(frame);
      image.onload = null;
      quad.dispose();
    },
  };
}
