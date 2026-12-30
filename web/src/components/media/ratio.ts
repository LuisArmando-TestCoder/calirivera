import type { ImageAsset } from "@/lib/content/types";

/** Medidas de una imagen; sin datos, las de un cuadro vertical típico (4:5). */
export const sizeOf = (image: ImageAsset) => ({ w: image.width ?? 1200, h: image.height ?? 1500 });

/**
 * Proporción CSS del MARCO de una imagen: «ancho / alto».
 * Una foto de baja resolución va en un marco fijo (la obra entera al 72 %, sobre su copia desenfocada): 4:5 si
 * es vertical y 5:4 si es apaisada, para que una obra ancha no quede diminuta dentro de un marco alto.
 * Las demás, con su propia proporción.
 */
export const ratioOf = (image: ImageAsset) => {
  const { w, h } = sizeOf(image);
  if (image.lowRes) return w > h ? "5 / 4" : "4 / 5";
  return `${w} / ${h}`;
};
