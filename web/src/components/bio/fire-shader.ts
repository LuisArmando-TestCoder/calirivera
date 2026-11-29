/**
 * Fuego para el capítulo del incendio: un triángulo que cubre el lienzo y un shader (WebGL 1, sin dependencias).
 * Las llamas son ruido que sube, torcido por otro ruido (la turbulencia) y recortado por la altura;
 * encima van las chispas. El lienzo se pinta sobre negro y se mezcla en «screen»: solo suma luz a la foto.
 */
const VERTEX = "attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }";

const FRAGMENT = `
precision mediump float;
uniform vec2 size;
uniform float time;
uniform float flames; // 0–1: cuánto suben las llamas
uniform float sparks; // 0–1: cuántas chispas quedan en el aire

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, weight = 0.5;
  for (int octave = 0; octave < 5; octave++) { sum += weight * noise(p); p = p * 2.03 + vec2(1.7, 9.2); weight *= 0.5; }
  return sum;
}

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

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/** Prepara el fuego en un lienzo; `level` dice en cada cuadro cuánto arde. Devuelve null si no hay WebGL. */
export function createFlames(canvas: HTMLCanvasElement, level: () => { flames: number; sparks: number }): Flames | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  const vertex = gl && compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl?.createProgram();
  if (!gl || !vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [size, time, flames, sparks] = ["size", "time", "flames", "sparks"].map(uniform);

  const fit = () => {
    const pixels = Math.min(devicePixelRatio, 1.5) * SCALE;
    canvas.width = Math.max(2, Math.round(canvas.clientWidth * pixels));
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * pixels));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const resizes = new ResizeObserver(fit);
  resizes.observe(canvas);
  fit();

  let frame = 0;
  let dark = false; // ya se pintó el negro: no hace falta volver a dibujar hasta que arda otra vez
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const burning = level();
    const out = burning.flames < 0.002 && burning.sparks < 0.002;
    if (out && dark) return;
    dark = out;
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, now / 1000);
    gl.uniform1f(flames, burning.flames);
    gl.uniform1f(sparks, burning.sparks);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    run(on) {
      cancelAnimationFrame(frame);
      dark = false;
      if (on) frame = requestAnimationFrame(draw);
    },
    dispose() {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
