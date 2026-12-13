/**
 * Lo que comparten los lienzos del capítulo del incendio (el fuego y el Ave Fénix): un triángulo que cubre el
 * lienzo y un shader de fragmentos que lo pinta entero (WebGL 1, sin dependencias).
 * Se pintan sobre negro y la página los mezcla en «screen»: solo suman luz a lo que tienen debajo.
 */
const VERTEX = "attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }";

/** Ruido para los shaders: `hash`, `noise` y `fbm` (ruido en capas; `OCTAVES` lo define quien lo usa). */
export const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, weight = 0.5;
  for (int octave = 0; octave < OCTAVES; octave++) { sum += weight * noise(p); p = p * 2.03 + vec2(1.7, 9.2); weight *= 0.5; }
  return sum;
}`;

export interface Quad {
  gl: WebGLRenderingContext;
  uniform(name: string): WebGLUniformLocation | null;
  /** Pinta el lienzo entero con los uniformes que estén puestos (`size` lo pone el propio lienzo). */
  draw(): void;
  dispose(): void;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/**
 * Prepara un lienzo para pintarlo con `fragment` (que recibe `uniform vec2 size`, el tamaño en píxeles).
 * `pixels` dice cuántos píxeles de lienzo por cada píxel de pantalla. Devuelve null si no hay WebGL.
 */
export function createQuad(canvas: HTMLCanvasElement, fragment: string, pixels: () => number): Quad | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  const vertexShader = gl && compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragmentShader = gl && compile(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl?.createProgram();
  if (!gl || !vertexShader || !fragmentShader || !program) return null;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, "size");

  const fit = () => {
    const scale = pixels();
    canvas.width = Math.max(2, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const resizes = new ResizeObserver(fit);
  resizes.observe(canvas);
  fit();

  return {
    gl,
    uniform: (name) => gl.getUniformLocation(program, name),
    draw() {
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      resizes.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
