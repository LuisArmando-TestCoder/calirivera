#!/usr/bin/env python3
"""Telas café: hornea, a partir de mapas de normales de telas reales, las texturas que dejan ver el oro.

Los fondos café del sitio ([data-cloth="ink"], ver globals.scss) son tela de algodón con bordados, que solo
se deja ver donde pasa la luz del puntero. El relieve no está dibujado a mano: sale de mapas de normales de telas fotografiadas (Poly Haven, licencia CC0).
Acá se los ilumina una vez, desde arriba a la izquierda, y se guarda el resultado como un mosaico sobre el café
del sitio: oro donde el hilo mira a la luz, sombra donde le da la espalda. El navegador solo repite una imagen
chica (opaca: así se comprime como una foto y pesa una fracción de lo que pesaría con transparencia).

Para que el texto se siga leyendo, el oro tiene un presupuesto: su promedio en cualquier ventana del tamaño de
un trazo de letra no pasa de LOCAL_BUDGET. Lo que quedó se anota en el manifiesto y lo vigila
web/tests/palette.test.ts.

Uso:  python3 -I tools/cloth-textures.py [--cache DIR]
      (baja los mapas a DIR si no están; por defecto tools/.cache/normals, que no se versiona)
"""
import argparse
import json
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/public/textures"
MANIFEST = ROOT / "web/src/lib/motion/cloth-textures.json"
SOURCE = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{id}/{id}_nor_gl_1k.jpg"
PAGE = "https://polyhaven.com/a/{id}"

# nombre de la trama en el sitio → textura de Poly Haven
WEAVES = {
    "floral": "floral_jacquard",  # bordado de flores
    "quatrefoil": "quatrefoil_jacquard_fabric",  # bordado de cuatro hojas
    "poplin": "stretch_poplin",  # algodón de trama apretada
    "waffle": "waffle_pique_cotton",  # algodón en piqué
}

TILE_WIDTH = 512
INK = np.array([38, 26, 14], dtype=np.float64)  # --c-tinta: el café de fondo
GOLD = np.array([199, 160, 77], dtype=np.float64)  # --c-ocre
SHADOW = np.array([14, 9, 4], dtype=np.float64)  # más oscuro que --c-tinta
LIGHT = np.array([-1.0, 1.0, 0.9])  # desde arriba a la izquierda (en GL, +y es arriba)
RELIEF = 1.1  # pendiente a la que se lleva el relieve más marcado de cada tela (son mapas muy suaves)
PEAK = 0.95  # opacidad máxima de un hilo de oro: pocos hilos, pero que brillen
SHARPNESS = 5.0  # cuánto se concentra el oro en los hilos que más miran a la luz
LOCAL_BUDGET = 0.075  # promedio máximo de oro en una ventana de WINDOW px
WINDOW = 13
SHADOW_MAX = 0.5
QUALITY = 68  # es tela: el ruido de la compresión se pierde en la trama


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


def bake(n: np.ndarray) -> tuple[np.ndarray, dict]:
    """La tela iluminada, sobre el café del sitio, y cuánto oro quedó."""
    light = unit(LIGHT)
    half = unit(light + np.array([0.0, 0.0, 1.0]))
    relief = n @ light - light[2]  # 0 en la tela plana
    glint = np.clip(n @ half, 0, 1) ** 28
    gold = np.clip(np.clip(relief, 0, None) * 1.7 + glint * 0.6, 0, 1) ** SHARPNESS * PEAK
    shadow = np.clip(-relief * 1.5, 0, 1) * SHADOW_MAX
    # el presupuesto de legibilidad: si en algún lugar hay demasiado oro junto, se baja todo el oro
    local = box_mean(gold, WINDOW).max()
    gold *= min(1.0, LOCAL_BUDGET / max(local, 1e-9))
    shaded = INK + (SHADOW - INK) * shadow[..., None]
    cloth = shaded + (GOLD - shaded) * gold[..., None]
    measured = {"goldPeak": round(float(gold.max()), 4), "goldLocal": round(float(box_mean(gold, WINDOW).max()), 4)}
    return cloth.round().clip(0, 255).astype(np.uint8), measured


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--cache", type=Path, default=ROOT / "tools/.cache/normals")
    cache = parser.parse_args().cache
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"license": "CC0 1.0 (Poly Haven)", "localBudget": LOCAL_BUDGET, "window": WINDOW, "weaves": {}}
    for weave, texture in WEAVES.items():
        cloth, measured = bake(normals(fetch(texture, cache)))
        target = OUT / f"cloth-{weave}.webp"
        Image.fromarray(cloth, "RGB").save(target, "WEBP", quality=QUALITY, method=6)
        manifest["weaves"][weave] = {
            "file": f"/textures/{target.name}", "width": cloth.shape[1], "height": cloth.shape[0], "bytes": target.stat().st_size,
            "source": PAGE.format(id=texture), **measured,
        }
        print(weave, cloth.shape[1], "x", cloth.shape[0], target.stat().st_size, "bytes", measured)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
