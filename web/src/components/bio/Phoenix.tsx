"use client";
import { useEffect, useRef } from "react";
import { riseLevel } from "@/lib/motion/beats";
import { phoenixArtFor } from "./phoenix-art";
import { createPhoenix, type Phoenix as Bird } from "./phoenix-shader";

/**
 * El lienzo del Ave Fénix. Nace según el --beat de la escena que lo contiene ([data-beats], con sus --beats)
 * y solo dibuja mientras esa escena está cerca de la pantalla. Con movimiento reducido o sin WebGL no hace nada:
 * el lienzo queda sin `data-live` y la escena muestra la imagen quieta que tiene al lado.
 */
export function Phoenix({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const scene = canvas?.closest<HTMLElement>("[data-beats]");
    if (!canvas || !scene || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let bird: Bird | null = null;
    const read = (name: string) => Number(scene.style.getPropertyValue(name)) || 0;
    const level = () => riseLevel(read("--beat"), read("--beats"));
    const alive = () => {
      canvas.dataset.live = "";
    };
    const nearby = new IntersectionObserver(
      ([entry]) => {
        bird ??= entry.isIntersecting ? createPhoenix(canvas, level, phoenixArtFor, alive) : null;
        bird?.run(entry.isIntersecting);
      },
      { rootMargin: "50% 0px" },
    );
    nearby.observe(scene);
    return () => {
      nearby.disconnect();
      bird?.dispose();
      delete canvas.dataset.live;
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
