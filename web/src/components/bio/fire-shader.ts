/**
 * Fuego para el capítulo del incendio: un shader que pinta el lienzo entero (quad.ts).
 * Las llamas son ruido que sube, torcido por otro ruido (la turbulencia) y recortado por la altura;
 * encima van las chispas. El lienzo se pinta sobre negro y se mezcla en «screen»: solo suma luz a la foto.
 */
import { createQuad, NOISE } from "./quad";

const FRAGMENT = `
precision mediump float;
#define OCTAVES 5
uniform vec2 size;
uniform float time;
uniform float flames; // 0–1: cuánto suben las llamas
uniform float sparks; // 0–1: cuántas chispas quedan en el aire
${NOISE}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = vec2(uv.x * size.x / size.y, uv.y);

  // llamas: cada columna sube hasta una altura distinta, que además respira
  vec2 turbulence = vec2(fbm(p * 2.0 - vec2(0.0, time * 0.9)), fbm(p * 2.0 + vec2(5.2, -time * 1.1))) - 0.5;
  float tongues = fbm(vec2(p.x * 2.6, p.y * 1.5 - time * 1.6) + turbulence * 0.9);
  float reach = flames * (0.45 + 0.75 * fbm(vec2(p.x * 0.9, time * 0.18)));
  float fire = clamp((1.0 - uv.y / max(reach, 0.001)) * 0.8 + (tongues - 0.5) * 1.7, 0.0, 1.0) * smoothstep(0.0, 0.12, flames);
  vec3 color = vec3(1.4 * fire, 1.25 * fire * fire * fire, 0.8 * pow(fire, 7.0)); // rojo → naranja → amarillo, casi sin blanco
  color += vec3(0.9, 0.22, 0.04) * flames * pow(1.0 - uv.y, 4.0) * 0.45;   // el resplandor del suelo

  // chispas: dos capas de puntos que suben a distinta velocidad, se mecen y titilan
  for (int layer = 0; layer < 2; layer++) {
    float depth = float(layer) + 1.0;
    vec2 grid = vec2(p.x * 13.0 * depth + sin(time * 0.6 + uv.y * 5.0 + depth) * 0.35, p.y * 7.0 * depth - time * (0.7 + 0.45 * depth));
    vec2 cell = floor(grid);
    float pick = hash(cell + depth * 17.0);
    vec2 spot = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
    float dot = smoothstep(0.075, 0.0, length(fract(grid) - 0.5 - spot));
    float alive = step(1.0 - 0.16 * sparks, pick) * (1.0 - smoothstep(0.35, 1.0, uv.y));
    color += vec3(1.0, 0.55, 0.16) * dot * alive * (0.55 + 0.45 * sin(time * 6.0 + pick * 40.0)) * sparks;
  }
  gl_FragColor = vec4(color, 1.0);
}`;

const SCALE = 0.6; // el fuego es difuso: con menos píxeles se ve igual y cuesta la tercera parte

export interface Flames {
  /** Enciende o pausa el dibujo (pausado no gasta nada). */
  run(on: boolean): void;
  dispose(): void;
}

/** Prepara el fuego en un lienzo; `level` dice en cada cuadro cuánto arde. Devuelve null si no hay WebGL. */
export function createFlames(canvas: HTMLCanvasElement, level: () => { flames: number; sparks: number }): Flames | null {
  const quad = createQuad(canvas, FRAGMENT, () => Math.min(devicePixelRatio, 1.5) * SCALE);
  if (!quad) return null;
  const { gl } = quad;
  const [time, flames, sparks] = ["time", "flames", "sparks"].map(quad.uniform);

  let frame = 0;
  let dark = false; // ya se pintó el negro: no hace falta volver a dibujar hasta que arda otra vez
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const burning = level();
    const out = burning.flames < 0.002 && burning.sparks < 0.002;
    if (out && dark) return;
    dark = out;
    gl.uniform1f(time, now / 1000);
    gl.uniform1f(flames, burning.flames);
    gl.uniform1f(sparks, burning.sparks);
    quad.draw();
  };

  return {
    run(on) {
      cancelAnimationFrame(frame);
      dark = false;
      if (on) frame = requestAnimationFrame(draw);
    },
    dispose() {
      cancelAnimationFrame(frame);
      quad.dispose();
    },
  };
}
