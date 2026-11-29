import type { ImageAsset } from "@/lib/content/types";

/** Medidas de una imagen; sin datos, las de un cuadro vertical típico (4:5). */
export const sizeOf = (image: ImageAsset) => ({ w: image.width ?? 1200, h: image.height ?? 1500 });

/**
 * Proporción CSS del MARCO de una imagen: «ancho / alto».
 * Una foto de baja resolución va en un marco 4:5 (la obra entera al 72 %, sobre su copia desenfocada);
 * las demás, con su propia proporción.
 */
export const ratioOf = (image: ImageAsset) => {
  if (image.lowRes) return "4 / 5";
  const { w, h } = sizeOf(image);
  return `${w} / ${h}`;
};
