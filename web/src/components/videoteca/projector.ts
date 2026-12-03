/**
 * El «proyector» de la Videoteca: la carátula del video elegido, pintada por la GPU (WebGL 1, sin dependencias).
 *
 * Toma las ideas de la capa de Memoria (la foto que renace de la ceniza, el calor del puntero) y las lleva a una
 * sola pantalla: al cambiar de video la carátula vieja se quema hacia la nueva por un borde de brasa; el puntero
 * es la luz del proyector; y mientras el reproductor carga, la pantalla toma calor desde abajo.
 * Solo dibuja cuando algo cambia: quieto, no gasta ni un cuadro.
 */
const VERTEX = "attribute vec2 corner; void main() { gl_Position = vec4(corner, 0.0, 1.0); }";

const FRAGMENT = `
precision mediump float;
uniform sampler2D before, after;
uniform vec2 size;
uniform vec2 beforeFit, afterFit; // cuánto se recorta cada carátula para llenar la pantalla
uniform float hasBefore, hasAfter; // 0: sin carátula, se pinta un campo de brasas
uniform float burn;                // 0 → 1: la carátula nueva se abre paso
uniform float heat;                // 0 → 1: el reproductor está cargando
uniform float time, seed;
uniform vec3 light;                // el puntero (x, y) y cuánto alumbra

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, weight = 0.5;
  for (int octave = 0; octave < 4; octave++) { sum += weight * noise(p); p = p * 2.03 + vec2(1.7, 9.2); weight *= 0.5; }
  return sum;
}

// sin carátula: tinta con un rescoldo que respira
vec3 embers(vec2 uv, vec2 p, float shift) {
  float glow = fbm(p * 1.6 + vec2(shift, time * 0.05 + shift));
  vec3 ink = vec3(0.105, 0.070, 0.040);
  return ink + vec3(0.62, 0.36, 0.10) * pow(glow, 2.6) * (1.25 - uv.y) + vec3(0.36, 0.06, 0.05) * pow(1.0 - uv.y, 3.0) * 0.5;
}
vec3 poster(sampler2D image, vec2 fit, float has, vec2 uv, vec2 p, float shift) {
  vec2 at = (uv - 0.5) * fit + 0.5;
  return mix(embers(uv, p, shift), texture2D(image, vec2(at.x, 1.0 - at.y)).rgb, has);
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = vec2(uv.x * size.x / size.y, uv.y);

  vec3 old = poster(before, beforeFit, hasBefore, uv, p, 0.0);
  vec3 next = poster(after, afterFit, hasAfter, uv, p, 4.7);

  // la quema: un frente de ruido que avanza; detrás queda la carátula nueva
  float grainOfPaper = fbm(p * 3.2 + seed) * 0.75 + (1.0 - uv.y) * 0.25;
  float front = burn * 1.5 - 0.25;
  float through = smoothstep(front - 0.02, front, grainOfPaper);
  vec3 color = mix(next, old, through);
  float lit = step(0.001, burn) * step(burn, 0.999);
  float edge = (1.0 - smoothstep(0.0, 0.07, abs(grainOfPaper - front))) * lit;
  float scorch = (1.0 - smoothstep(0.0, 0.2, grainOfPaper - front)) * through * lit;
  color *= 1.0 - 0.75 * scorch;                                           // el papel se tuesta antes de arder
  color += vec3(1.25, 0.52, 0.10) * edge + vec3(1.0, 0.85, 0.45) * edge * edge * 0.6; // la brasa del borde

  // el calor de la espera sube desde abajo
  float rise = fbm(vec2(p.x * 2.2, p.y * 1.4 - time * 0.7));
  color += vec3(0.95, 0.38, 0.08) * heat * pow(1.0 - uv.y, 2.2) * (0.35 + 0.9 * rise) * (0.75 + 0.25 * sin(time * 2.4));

  // la luz del proyector sigue al puntero
  vec2 toLight = (uv - light.xy) * vec2(size.x / size.y, 1.0);
  color += color * vec3(1.0, 0.86, 0.6) * light.z * exp(-dot(toLight, toLight) * 5.0) * 0.55;

  // sala oscura: viñeta y grano de película
  vec2 centred = uv - 0.5;
  color *= 1.0 - dot(centred, centred) * 0.55;
  color += (hash(gl_FragCoord.xy + fract(time) * 91.7) - 0.5) * 0.035;
  gl_FragColor = vec4(color, 1.0);
}`;

/** Cuánto dura la quema entre dos carátulas (ms). */
const BURN_MS = 1100;
/** Tope de densidad: más allá no se nota y cuesta el doble. */
const MAX_DENSITY = 1.75;
/** El rescoldo de una pantalla sin carátula respira despacio: no hace falta dibujarlo a 60 cuadros. */
const EMBERS_EVERY_MS = 90;

export type PosterImage = HTMLImageElement | ImageBitmap;

export interface Projector {
  /** Cambia la carátula (null: el video no tiene): la nueva entra quemando a la anterior. */
  show(image: PosterImage | null): void;
  /** El puntero sobre la pantalla, en fracción del ancho y el alto; null cuando sale. */
  light(at: { x: number; y: number } | null): void;
  /** El reproductor está cargando. */
  heat(on: boolean): void;
  /** El reproductor ya tapa la pantalla: no hay nada que dibujar hasta que se lo cierre. */
  rest(on: boolean): void;
  destroy(): void;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Recorte tipo «cover»: qué parte de la textura entra en una pantalla de otra proporción. */
export function coverFit(imageWidth: number, imageHeight: number, screenWidth: number, screenHeight: number): [number, number] {
  const image = imageWidth / Math.max(1, imageHeight);
  const screen = screenWidth / Math.max(1, screenHeight);
  return image > screen ? [screen / image, 1] : [1, image / screen];
}

/** Devuelve null si el navegador no da WebGL: quien llama se queda con la imagen común. */
export function createProjector(canvas: HTMLCanvasElement): Projector | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // un triángulo que cubre todo el lienzo
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const at = {
    size: uniform("size"), burn: uniform("burn"), heat: uniform("heat"), time: uniform("time"), seed: uniform("seed"), light: uniform("light"),
    beforeFit: uniform("beforeFit"), afterFit: uniform("afterFit"), hasBefore: uniform("hasBefore"), hasAfter: uniform("hasAfter"),
  };
  gl.uniform1i(uniform("before"), 0);
  gl.uniform1i(uniform("after"), 1);

  type Slot = { texture: WebGLTexture; width: number; height: number; has: boolean };
  const slot = (): Slot => {
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const)
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    return { texture, width: 1, height: 1, has: false };
  };
  let before = slot();
  let after = slot();

  const state = { burn: 1, burnFrom: 0, heat: 0, heatTarget: 0, light: 0, lightTarget: 0, x: 0.5, y: 0.5, seed: 0 };
  let frame = 0;
  let wait = 0;
  let last = 0;
  let alive = true;
  let resting = false;

  const resize = () => {
    const density = Math.min(devicePixelRatio || 1, MAX_DENSITY);
    const width = Math.max(1, Math.round(canvas.clientWidth * density));
    const height = Math.max(1, Math.round(canvas.clientHeight * density));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  };

  const bind = (unit: number, { texture }: Slot) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };

  const draw = (now: number) => {
    frame = 0;
    if (!alive || resting) return;
    const dt = Math.min(64, now - (last || now));
    last = now;
    if (state.burn < 1) state.burn = Math.min(1, (now - state.burnFrom) / BURN_MS);
    // el calor y la luz llegan y se van de a poco
    const ease = 1 - Math.exp(-dt / 180);
    state.heat += (state.heatTarget - state.heat) * ease;
    state.light += (state.lightTarget - state.light) * ease;

    resize();
    bind(0, before);
    bind(1, after);
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform2f(at.beforeFit, ...coverFit(before.width, before.height, canvas.width, canvas.height));
    gl.uniform2f(at.afterFit, ...coverFit(after.width, after.height, canvas.width, canvas.height));
    gl.uniform1f(at.hasBefore, before.has ? 1 : 0);
    gl.uniform1f(at.hasAfter, after.has ? 1 : 0);
    gl.uniform1f(at.burn, easeInOut(state.burn));
    gl.uniform1f(at.heat, state.heat);
    gl.uniform1f(at.time, now / 1000);
    gl.uniform1f(at.seed, state.seed);
    gl.uniform3f(at.light, state.x, 1 - state.y, state.light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const settling = Math.abs(state.heatTarget - state.heat) > 0.004 || Math.abs(state.lightTarget - state.light) > 0.004;
    if (state.burn < 1 || settling || state.heatTarget > 0) request();
    // sin carátula hay un rescoldo que respira, despacio; con carátula y todo quieto no hay nada que redibujar
    else if (!after.has) wait = window.setTimeout(request, EMBERS_EVERY_MS);
    else last = 0;
  };
  const request = () => {
    clearTimeout(wait);
    if (alive && !frame) frame = requestAnimationFrame(draw);
  };

  // el rescoldo del arranque: la pantalla nunca está en negro mientras llega la primera carátula
  request();
  const onResize = new ResizeObserver(request);
  onResize.observe(canvas);
  const onLost = (event: Event) => event.preventDefault();
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    show(image) {
      [before, after] = [after, before];
      after.has = !!image;
      if (image) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, after.texture);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        } catch {
          // la imagen no se dejó usar como textura: el lienzo se retira y queda la carátula común (ver el SCSS)
          canvas.dataset.failed = "";
          return;
        }
        after.width = image.width;
        after.height = image.height;
      }
      state.seed = Math.random() * 40;
      state.burn = 0;
      state.burnFrom = performance.now();
      request();
    },
    light(point) {
      state.lightTarget = point ? 1 : 0;
      if (point) [state.x, state.y] = [point.x, point.y];
      request();
    },
    heat(on) {
      state.heatTarget = on ? 1 : 0;
      request();
    },
    rest(on) {
      resting = on;
      if (!on) request();
    },
    destroy() {
      alive = false;
      clearTimeout(wait);
      cancelAnimationFrame(frame);
      onResize.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
