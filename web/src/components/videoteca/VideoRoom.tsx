"use client";
import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type StageVideo, twoDigits } from "@/lib/video/library";
import { PLATFORM_LABEL, PLATFORM_ORIGINS } from "@/lib/video/source";
import { bestPoster, type LoadedPoster, warmUp } from "./poster";
import type { Projector } from "./projector";
import s from "./videoteca.module.scss";

/** poster: la carátula con su botón · loading: el reproductor está llegando · playing: ya se ve. */
type Mode = "poster" | "loading" | "playing";

/** Si el reproductor no avisa que cargó, igual se lo muestra al cabo de este tiempo (ms). */
const LOADING_LIMIT = 7000;

const editing = () => document.documentElement.classList.contains("cms-editing");

// el video pedido en la dirección (/videoteca#id)
const subscribeToHash = (onChange: () => void) => {
  addEventListener("hashchange", onChange);
  return () => removeEventListener("hashchange", onChange);
};
const readHash = () => decodeURIComponent(location.hash.slice(1));
const noHash = () => "";

/** ¿Conviene encender la GPU? Mismo criterio que el resto del sitio: ni equipos justos ni quien pidió menos movimiento. */
function gpuWelcome() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = (nav.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency ?? 8) <= 2 || nav.connection?.saveData === true;
  return !weak && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * La sala de la Videoteca: la pantalla (pegada a la vista mientras se recorre el programa) y el comportamiento
 * de la lista, que llega ya dibujada desde el servidor como enlaces comunes. Ningún reproductor se carga hasta
 * que alguien elige un video: hasta entonces todo es una carátula.
 */
export function VideoRoom({ videos, children }: { videos: StageVideo[]; children: ReactNode }) {
  // lo que se eligió acá manda; si no se eligió nada, el video de la dirección; si no, el primero
  const [chosen, setChosen] = useState<string | null>(null);
  const linked = useSyncExternalStore(subscribeToHash, readHash, noHash);
  const wanted = chosen ?? linked;
  const current = Math.max(0, videos.findIndex((item) => item.id === wanted));
  const video = videos.at(current);

  const [mode, setMode] = useState<Mode>("poster");
  const [poster, setPoster] = useState<{ id: string; loaded: LoadedPoster | null } | null>(null);
  const [gpu, setGpu] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const projector = useRef<Projector | null>(null);

  const choose = useCallback(
    (index: number, play: boolean) => {
      const next = videos.at(index);
      if (!next) return;
      setChosen(next.id);
      setMode(play ? "loading" : "poster");
      history.replaceState(null, "", `#${encodeURIComponent(next.id)}`);
    },
    [videos],
  );

  // si la dirección cambia a otro video (atrás, adelante, un enlace), esa pasa a mandar
  useEffect(() => {
    const follow = () => {
      setChosen(null);
      setMode("poster");
    };
    return subscribeToHash(follow);
  }, []);

  // ---------- la lista: elegir reproduce; acercarse va abriendo la conexión ----------
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const indexOf = (target: EventTarget | null) => {
      const row = target instanceof Element ? target.closest<HTMLElement>("[data-video]") : null;
      return row ? videos.findIndex((item) => item.id === row.dataset.video) : -1;
    };
    const onClick = (event: MouseEvent) => {
      const index = indexOf(event.target);
      // con el editor abierto los textos se tocan para escribir; con Ctrl o ⌘ el enlace se abre en su plataforma
      if (index < 0 || editing() || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      choose(index, true);
    };
    const onNear = (event: Event) => {
      const index = indexOf(event.target);
      if (index >= 0) warmUp(PLATFORM_ORIGINS[videos[index].platform]);
    };
    el.addEventListener("click", onClick);
    el.addEventListener("pointerover", onNear, { passive: true });
    el.addEventListener("focusin", onNear);
    return () => {
      el.removeEventListener("click", onClick);
      el.removeEventListener("pointerover", onNear);
      el.removeEventListener("focusin", onNear);
    };
  }, [videos, choose]);

  // el renglón del video en pantalla queda marcado en el programa
  useEffect(() => {
    for (const row of list.current?.querySelectorAll<HTMLElement>("[data-video]") ?? []) {
      if (row.dataset.video === video?.id) row.setAttribute("aria-current", "true");
      else row.removeAttribute("aria-current");
    }
  }, [video]);

  // ---------- la carátula: la mejor que exista ----------
  useEffect(() => {
    if (!video) return;
    let cancelled = false;
    void bestPoster(video.posters).then((loaded) => {
      if (!cancelled) setPoster({ id: video.id, loaded });
    });
    return () => {
      cancelled = true;
    };
  }, [video]);

  // ---------- el proyector (GPU): se enciende una vez, si el equipo lo banca ----------
  useEffect(() => {
    const el = canvas.current;
    if (!el || !gpuWelcome()) return;
    let cancelled = false;
    void import("./projector").then(({ createProjector }) => {
      if (cancelled) return;
      projector.current = createProjector(el);
      setGpu(!!projector.current);
    });
    return () => {
      cancelled = true;
      projector.current?.destroy();
      projector.current = null;
    };
  }, []);

  // cada carátula que llega entra quemando lo que había (la primera, al rescoldo del arranque)
  useEffect(() => {
    if (gpu && poster) projector.current?.show(poster.loaded?.shareable ? poster.loaded.image : null);
  }, [gpu, poster]);

  useEffect(() => {
    projector.current?.heat(mode === "loading");
    projector.current?.rest(mode === "playing");
  }, [mode, gpu]);

  // ---------- mientras un video suena ----------
  useEffect(() => {
    if (mode === "poster") return;
    // la música de fondo cede el paso
    dispatchEvent(new CustomEvent("cr:video", { detail: true }));
    const stop = () => setMode("poster");
    const onHidden = () => document.hidden && stop();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && stop();
    document.addEventListener("visibilitychange", onHidden);
    addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      removeEventListener("keydown", onKey);
      dispatchEvent(new CustomEvent("cr:video", { detail: false }));
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "loading") return;
    const giveUp = setTimeout(() => setMode("playing"), LOADING_LIMIT);
    return () => clearTimeout(giveUp);
  }, [mode, current]);

  if (!video) return <div ref={list}>{children}</div>;

  const onLight = (event: ReactPointerEvent) => {
    const box = screen.current?.getBoundingClientRect();
    if (!box || event.pointerType === "touch") return;
    projector.current?.light({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
  };
  const warm = () => warmUp(PLATFORM_ORIGINS[video.platform]);
  const step = (by: number) => choose((current + by + videos.length) % videos.length, mode !== "poster");
  // mientras llega la carátula del video nuevo se sigue viendo la anterior: nada parpadea
  const onScreen = poster?.loaded ?? null;
  const posterState = !poster ? "pending" : onScreen ? "ready" : "none";

  return (
    <div className={s.body}>
      <section className={s.stage} aria-label="Pantalla" data-mode={mode} data-gpu={gpu ? "" : undefined} data-fx="off">
        <div
          ref={screen}
          className={s.screen}
          data-poster={posterState}
          data-shareable={onScreen?.shareable ? "" : undefined}
          onPointerMove={onLight}
          onPointerLeave={() => projector.current?.light(null)}
          onPointerEnter={warm}
        >
          {/* sin carátula (o mientras llega la primera), el título hace de carátula */}
          <p className={s.marquee} aria-hidden>
            {video.title}
          </p>
          {onScreen && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={onScreen.url} className={s.poster} src={onScreen.url} crossOrigin={onScreen.shareable ? "anonymous" : undefined} alt="" decoding="async" />
          )}
          <canvas ref={canvas} className={s.canvas} aria-hidden />
          {mode !== "poster" && (
            <iframe
              key={video.id}
              className={s.player}
              src={video.embed}
              title={video.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
              allowFullScreen
              onLoad={() => setMode((now) => (now === "loading" ? "playing" : now))}
            />
          )}
          {mode === "poster" && (
            <button type="button" className={s.play} onClick={() => setMode("loading")} onFocus={warm} aria-label={`Reproducir: ${video.title}`}>
              <span className={s.playDisc} aria-hidden>
                <svg viewBox="0 0 24 24"><path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
              </span>
            </button>
          )}
          {mode === "loading" && (
            <div className={s.loader} role="status">
              <svg className={s.reel} viewBox="0 0 64 64" width="64" height="64" aria-hidden>
                <circle cx="32" cy="32" r="28" pathLength="100" />
              </svg>
              <span className={s.loaderText}>Encendiendo el proyector…</span>
            </div>
          )}
        </div>

        <div className={s.caption}>
          <p className={s.count}>
            <span className={s.countNow}>{twoDigits(current + 1)}</span> / {twoDigits(videos.length)}
          </p>
          <h2 className={s.now}>{video.title}</h2>
          <div className={s.controls}>
            <button type="button" className={s.step} onClick={() => step(-1)} aria-label="Video anterior">←</button>
            <button type="button" className={s.step} onClick={() => step(1)} aria-label="Video siguiente">→</button>
            {mode !== "poster" && (
              <button type="button" className={s.textButton} onClick={() => setMode("poster")}>Detener</button>
            )}
            <a className={s.textButton} href={video.watch} target="_blank" rel="noopener">
              Ver en {PLATFORM_LABEL[video.platform]} <span aria-hidden>↗</span>
              <span className="visually-hidden"> (se abre en otra pestaña)</span>
            </a>
          </div>
        </div>
      </section>

      <div ref={list} className={s.programme}>
        {children}
      </div>
    </div>
  );
}
