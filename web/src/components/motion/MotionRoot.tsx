"use client";
/**
 * Un solo loop de animación: Lenis (scroll suave) + GSAP ScrollTrigger en el ticker de GSAP.
 * Lee atributos declarativos del DOM, así los componentes de servidor no cargan JS:
 *   (las líneas que suben desde una máscara viven en <RevealLines>, un componente cliente)
 *   data-reveal="fade"    → aparece al entrar
 *   data-parallax="0.15"  → desplazamiento vertical relativo al scroll (solo imágenes/fondos)
 *   data-skew             → se inclina con la velocidad del scroll (los estandartes)
 *   data-beats            → escena por tiempos: expone --beat según qué hijo [data-beat] pasa por el centro de la pantalla
 *   data-pin-track        → pista horizontal fijada con sticky (desktop; requiere un hijo [data-pin-frame]); en móvil es scroll nativo con snap
 * Con prefers-reduced-motion no se inicia nada: todo queda en su estado final.
 */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { beatAt } from "@/lib/motion/beats";

export function MotionRoot() {
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.classList.add("js");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || pathname.startsWith("/admin")) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    // Arranca después del load y en un momento ocioso: con streaming/PPR algunas secciones
    // se hidratan tarde, y nada debe tocar el DOM antes de que React termine
    // (si no, hay desajuste de hidratación). También protege el LCP y el INP.
    const init = async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import("lenis"),
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const touch = matchMedia("(pointer: coarse)").matches;
      const lenis = touch ? null : new Lenis({ duration: 1.15, smoothWheel: true });
      (window as unknown as { __lenis?: unknown }).__lenis = lenis ?? undefined; // RouteEffects la frena al navegar
      const raf = (t: number) => lenis?.raf(t * 1000);
      if (lenis) {
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);
      }

      // Velocidad del scroll → una sola variable CSS que leen los estandartes
      const root = document.documentElement;
      const setVel = gsap.quickTo(root, "--velocity", { duration: 0.6, ease: "power3" });
      const onVel = (v: number) => setVel(Math.max(-1, Math.min(1, v / 40)));
      lenis?.on("scroll", (l: { velocity: number }) => onVel(l.velocity));
      let lastY = scrollY;
      const onNative = () => { onVel((scrollY - lastY) * 0.6); lastY = scrollY; };
      if (!lenis) addEventListener("scroll", onNative, { passive: true });

      const ctx = gsap.context(() => {
        const mm = gsap.matchMedia();

        ScrollTrigger.batch('[data-reveal="fade"]', {
          start: "top 90%",
          once: true,
          onEnter: (els) => gsap.to(els, { opacity: 1, translate: "0 0", duration: 0.9, ease: "expo.out", stagger: 0.06 }),
        });

        document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
          const amt = parseFloat(el.dataset.parallax || "0.15");
          gsap.fromTo(el, { yPercent: -amt * 50 }, {
            yPercent: amt * 50, ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
          });
        });

        // Pista horizontal: la sección se alarga y su frame interno queda fijo con position: sticky.
        // NO usar pin de ScrollTrigger: envuelve la sección en un .pin-spacer que React no conoce,
        // y al navegar React falla con "removeChild … not a child of this node".
        mm.add("(min-width: 60em)", () => {
          const undo: (() => void)[] = [];
          document.querySelectorAll<HTMLElement>("[data-pin-track]").forEach((wrap) => {
            const frame = wrap.querySelector<HTMLElement>("[data-pin-frame]");
            const track = wrap.querySelector<HTMLElement>("[data-track], [data-cms-kind='list']");
            if (!frame || !track) return;
            const dist = () => Math.max(0, track.scrollWidth - frame.clientWidth);
            if (dist() < 40) return;
            wrap.dataset.pinned = "";
            const size = () => {
              const cs = getComputedStyle(wrap);
              const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
              wrap.style.height = `${frame.offsetHeight + pad + dist()}px`;
            };
            size();
            ScrollTrigger.addEventListener("refreshInit", size);
            gsap.to(track, {
              x: () => -dist(),
              ease: "none",
              scrollTrigger: { trigger: wrap, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
            });
            undo.push(() => {
              ScrollTrigger.removeEventListener("refreshInit", size);
              delete wrap.dataset.pinned;
              wrap.style.height = "";
            });
          });
          return () => undo.forEach((f) => f());
        });

        // Escenas por tiempos (el incendio de 2017): --beat dice qué [data-beat] cruza el centro de la pantalla
        document.querySelectorAll<HTMLElement>("[data-beats]").forEach((scene) => {
          const marks = [...scene.querySelectorAll<HTMLElement>("[data-beat]")];
          const update = () => {
            const centers = marks.map((mark) => {
              const box = mark.getBoundingClientRect();
              return box.top + box.height / 2;
            });
            scene.style.setProperty("--beat", beatAt(centers, innerHeight / 2).toFixed(3));
          };
          ScrollTrigger.create({ trigger: scene, start: "top bottom", end: "bottom top", onUpdate: update, onRefresh: update });
        });
      });

      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      cleanup = () => {
        ctx.revert();
        if (lenis) { gsap.ticker.remove(raf); lenis.destroy(); delete (window as unknown as { __lenis?: unknown }).__lenis; }
        removeEventListener("scroll", onNative);
      };
    };

    const idle = (cb: () => void) =>
      "requestIdleCallback" in window ? requestIdleCallback(cb, { timeout: 1200 }) : setTimeout(cb, 200);
    const start = () => idle(() => { if (!cancelled) void init(); });
    if (document.readyState === "complete") start();
    else addEventListener("load", start, { once: true });

    return () => { cancelled = true; removeEventListener("load", start); cleanup?.(); };
  }, [pathname]);

  return null;
}
