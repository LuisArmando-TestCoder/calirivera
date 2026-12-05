#!/usr/bin/env python3
"""Telas del sitio: hornea, a partir del mapa de normales de una tela real, la trama que aparece bajo la luz.

Los fondos café ([data-cloth="ink"]) y los de oro ([data-cloth="gold"]) son lisos; la tela solo se deja ver
donde pasa la luz del puntero (ver globals.scss y ClothLight). El relieve no está dibujado a mano: sale del mapa
de normales de una popelina de algodón fotografiada (Poly Haven, licencia CC0). Acá se lo ilumina una vez,
desde arriba a la izquierda, y se guarda un mosaico por fondo: sobre cada color liso, un tono claro donde el
hilo mira a la luz y uno oscuro donde le da la espalda. El navegador solo repite una imagen chica (opaca: así
se comprime como una foto y pesa una fracción de lo que pesaría con transparencia).

Para que el texto se siga leyendo, en cada fondo se cuida el tono que le quita contraste al texto: sobre el
café, el claro (el texto es claro); sobre el oro, el oscuro (el texto es oscuro). Su promedio en cualquier
ventana del tamaño de un trazo de letra no pasa del presupuesto de esa tela. Lo que quedó se anota en el
manifiesto y lo vigila web/tests/palette.test.ts.

Uso:  python3 -I tools/cloth-textures.py [--cache DIR]
      (baja el mapa a DIR si no está; por defecto tools/.cache/normals, que no se versiona)
"""
import argparse
import json
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/public/textures"
MANIFEST = ROOT / "web/src/lib/motion/cloth-textures.json"
SOURCE = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{id}/{id}_nor_gl_1k.jpg"
PAGE = "https://polyhaven.com/a/{id}"

# La trama del sitio y la textura de Poly Haven de la que sale.
# Se probaron también dos jacquard bordados y un piqué; la que gustó fue la popelina.
WEAVE = "poplin"
TEXTURE = "stretch_poplin"

INK = (38, 26, 14)  # --c-tinta
GOLD = (199, 160, 77)  # --c-ocre
BRONZE = (118, 84, 18)  # --c-bronce
LIT_INK = (112, 86, 52)  # el café con luz: algodón tibio, no metal
LIT_GOLD = (224, 192, 116)  # el oro con luz
DEEP_INK = (14, 9, 4)  # más oscuro que --c-tinta


@dataclass(frozen=True)
class Cloth:
    """La trama sobre un fondo: con qué colores se pinta y qué tono hay que cuidar para que el texto se lea."""

    name: str  # el mosaico queda en cloth-<name>.webp
    base: tuple[int, int, int]  # el color liso de la superficie
    light: tuple[int, int, int]  # el hilo que mira a la luz
    shade: tuple[int, int, int]  # el hilo que le da la espalda
    guarded: str  # "light" o "shade": el tono que le quita contraste al texto de esa superficie
    budget: float  # promedio máximo de ese tono en una ventana de WINDOW px
    sharpness: float  # 1: la luz se reparte pareja; más alto, se concentra en los hilos que más la miran


# La luz es mate, como la de una lámpara sobre una tela: se reparte por todo el hilo que mira hacia ella y
# queda dentro de la trama. (Antes era un brillo de oro concentrado en pocos hilos, y se veía metálico.)
CLOTHS = (
    # sobre el café se cuida cuánta luz hay junta: ahí hay texto claro y texto de oro
    Cloth(WEAVE, base=INK, light=LIT_INK, shade=DEEP_INK, guarded="light", budget=0.3, sharpness=1.15),
    # sobre el oro se cuida la sombra: ahí hay texto oscuro
    Cloth(f"{WEAVE}-gold", base=GOLD, light=LIT_GOLD, shade=BRONZE, guarded="shade", budget=0.07, sharpness=1.15),
)

TILE_WIDTH = 512
LIGHT = np.array([-1.0, 1.0, 0.9])  # desde arriba a la izquierda (en GL, +y es arriba)
RELIEF = 1.1  # pendiente a la que se lleva el relieve más marcado (es un mapa muy suave)
LIGHT_PEAK = 0.85  # opacidad máxima de un hilo claro
SHADE_PEAK = 0.5
WINDOW = 13
QUALITY = 60  # es tela: el ruido de la compresión se pierde en la trama


def unit(v: np.ndarray) -> np.ndarray:
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def fetch(texture: str, cache: Path) -> Path:
    path = cache / f"{texture}.jpg"
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(SOURCE.format(id=texture), timeout=90) as response:
            path.write_bytes(response.read())
    return path


def normals(path: Path) -> np.ndarray:
    """El mapa, al tamaño del mosaico, con el relieve llevado a una pendiente pareja entre telas."""
    image = Image.open(path).convert("RGB")
    height = round(image.height * TILE_WIDTH / image.width)
    rgb = np.asarray(image.resize((TILE_WIDTH, height), Image.LANCZOS), dtype=np.float64) / 255
    n = unit(rgb * 2 - 1)
    slope = n[..., :2] / np.maximum(n[..., 2:3], 1e-3)
    slope -= slope.mean(axis=(0, 1))  # sin inclinación general: solo el relieve
    gain = RELIEF / max(np.percentile(np.abs(slope), 99.5), 1e-6)
    return unit(np.dstack([slope * gain, np.ones(slope.shape[:2])]))


def box_mean(values: np.ndarray, size: int) -> np.ndarray:
    """Promedio en una ventana cuadrada, dando la vuelta en los bordes (el mosaico se repite)."""
    out = values
    for axis in (0, 1):
        out = sum(np.roll(out, shift, axis=axis) for shift in range(-(size // 2), size // 2 + 1)) / size
    return out


def lighting(n: np.ndarray) -> dict[str, np.ndarray]:
    """Cuánto mira a la luz y cuánto le da la espalda cada punto de la trama (0 a 1)."""
    light = unit(LIGHT)
    relief = n @ light - light[2]  # 0 en la tela plana; es luz difusa: sin reflejo especular
    return {
        "light": np.clip(relief * 2.2, 0, 1),
        "shade": np.clip(-relief * 1.5, 0, 1) * SHADE_PEAK,
    }


def paint(tones: dict[str, np.ndarray], cloth: Cloth) -> tuple[np.ndarray, dict]:
    """La trama pintada sobre el color liso de una superficie, y cuánto quedó del tono que se cuida."""
    tones = {"light": tones["light"] ** cloth.sharpness * LIGHT_PEAK, "shade": tones["shade"]}
    # el presupuesto de legibilidad: si en algún lugar hay demasiado de ese tono junto, se lo baja entero
    local = box_mean(tones[cloth.guarded], WINDOW).max()
    tones[cloth.guarded] = tones[cloth.guarded] * min(1.0, cloth.budget / max(local, 1e-9))
    base, light, shade = (np.array(colour, dtype=np.float64) for colour in (cloth.base, cloth.light, cloth.shade))
    shaded = base + (shade - base) * tones["shade"][..., None]
    painted = shaded + (light - shaded) * tones["light"][..., None]
    guarded = tones[cloth.guarded]
    measured = {"guarded": cloth.guarded, "guardedLocal": round(float(box_mean(guarded, WINDOW).max()), 4), "guardedPeak": round(float(guarded.max()), 4)}
    return painted.round().clip(0, 255).astype(np.uint8), measured


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--cache", type=Path, default=ROOT / "tools/.cache/normals")
    cache = parser.parse_args().cache
    OUT.mkdir(parents=True, exist_ok=True)
    tones = lighting(normals(fetch(TEXTURE, cache)))
    manifest = {"license": "CC0 1.0 (Poly Haven)", "source": PAGE.format(id=TEXTURE), "window": WINDOW, "cloths": {}}
    for cloth in CLOTHS:
        painted, measured = paint(tones, cloth)
        target = OUT / f"cloth-{cloth.name}.webp"
        Image.fromarray(painted, "RGB").save(target, "WEBP", quality=QUALITY, method=6)
        manifest["cloths"][cloth.name] = {
            "file": f"/textures/{target.name}", "width": painted.shape[1], "height": painted.shape[0], "bytes": target.stat().st_size,
            "budget": cloth.budget, "thread": list(getattr(cloth, cloth.guarded)), **measured,
        }
        print(cloth.name, painted.shape[1], "x", painted.shape[0], target.stat().st_size, "bytes", measured)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
