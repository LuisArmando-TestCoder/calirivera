"use client";
import { useEffect, useRef } from "react";
import { fireLevel } from "@/lib/motion/beats";
import { createFlames, type Flames as Fire } from "./fire-shader";

/**
 * El lienzo del fuego. Arde según el --beat de la escena que lo contiene ([data-beats]) y solo dibuja
 * mientras esa escena está cerca de la pantalla. Con movimiento reducido o sin WebGL no hace nada
 * (el lienzo queda sin `data-live` y la escena muestra sus brasas de CSS).
 */
export function Flames({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const scene = canvas?.closest<HTMLElement>("[data-beats]");
    if (!canvas || !scene || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let fire: Fire | null = null;
    const level = () => fireLevel(Number(scene.style.getPropertyValue("--beat")) || 0);
    const nearby = new IntersectionObserver(
      ([entry]) => {
        fire ??= entry.isIntersecting ? createFlames(canvas, level) : null;
        if (!fire) return;
        canvas.dataset.live = "";
        fire.run(entry.isIntersecting);
      },
      { rootMargin: "50% 0px" },
    );
    nearby.observe(scene);
    return () => {
      nearby.disconnect();
      fire?.dispose();
      delete canvas.dataset.live;
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
