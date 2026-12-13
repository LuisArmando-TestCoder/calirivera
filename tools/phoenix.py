"""
El Ave Fénix del capítulo del incendio (biografía): un ave de frente, alas en alto, hecha pluma por pluma.

Cada pluma es su raquis y sus barbas, pintadas sobre una sombra propia para que tape a la de abajo, como en un
ala de verdad; el color es temperatura: blanco-oro en el pecho y las cobertoras, brasa en las remeras, carmín en
las puntas. Al final, un resplandor (la imagen desenfocada, sumada). Las chispas las pone la página, que se mueven.
Sale sobre negro puro: en la página se mezcla en «screen», así solo suma luz a la ceniza.

    python3 tools/phoenix.py legacy/assets/bio/ave-fenix.png

Necesita cairocffi, numpy y opencv. El resultado pasa después por tools/optimize-media.mjs.
"""
import math
import random
import sys

import cairocffi as cairo
import cv2
import numpy as np

SIZE = 2048
# del dibujo (unidades propias, y hacia arriba, origen en el pecho) al lienzo
SCALE = 0.80
ORIGIN = (SIZE / 2, SIZE * 0.512)

# temperatura → color: de ceniza roja a blanco de oro
HEAT = [
    (0.00, (0.16, 0.01, 0.01)),
    (0.25, (0.58, 0.04, 0.02)),
    (0.50, (0.96, 0.27, 0.04)),
    (0.72, (1.00, 0.60, 0.12)),
    (0.90, (1.00, 0.85, 0.44)),
    (1.00, (1.00, 0.97, 0.84)),
]


def heat(h):
    h = min(1.0, max(0.0, h))
    for (h0, c0), (h1, c1) in zip(HEAT, HEAT[1:]):
        if h <= h1:
            t = (h - h0) / (h1 - h0)
            return tuple(a + (b - a) * t for a, b in zip(c0, c1))
    return HEAT[-1][1]


def lerp_keys(keys, s):
    """Valor en s de una curva dada por puntos (s, valor), suavizada entre uno y otro."""
    if s <= keys[0][0]:
        return keys[0][1]
    for (s0, v0), (s1, v1) in zip(keys, keys[1:]):
        if s <= s1:
            t = (s - s0) / (s1 - s0)
            t = t * t * (3 - 2 * t)
            return v0 + (v1 - v0) * t
    return keys[-1][1]


def bezier(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def bezier_angle(p0, p1, p2, p3, t):
    a, b = bezier(p0, p1, p2, p3, max(0, t - 0.01)), bezier(p0, p1, p2, p3, min(1, t + 0.01))
    return math.atan2(b[1] - a[1], b[0] - a[0])


def feather(ctx, rng, base, angle, length, width, *, bend=0.0, hot=0.8, cold=0.3, sparse=0.0, shadow=0.9, lit=1.0):
    """
    Una pluma: desde `base`, hacia `angle` (radianes), de largo `length` y ancho `width` en lo más ancho.
    `bend` la curva hacia la punta; `hot`→`cold` es la temperatura de la base a la punta; `sparse` (0–1) deja
    huecos entre barbas (plumas de adorno); `shadow` es cuánto tapa a lo que tiene debajo.
    Devuelve los puntos del raquis (x, y, ángulo).
    """
    n = max(10, int(length / 3.0))
    spine = []
    x, y = base
    for i in range(n + 1):
        t = i / n
        a = angle + bend * t * t
        spine.append((x, y, a))
        x += (length / n) * math.cos(a)
        y += (length / n) * math.sin(a)

    def half(t):
        return width * 0.5 * math.sin(math.pi * t**0.6) ** 0.7 * (1 - 0.3 * t**3)

    def edge(i, side):
        px, py, a = spine[i]
        w = half(i / n)
        # la barba sale hacia el costado y se echa hacia la punta
        return (px - side * math.sin(a) * w + math.cos(a) * w * 0.85, py + side * math.cos(a) * w + math.sin(a) * w * 0.85)

    # la sombra propia: la silueta de la pluma, casi opaca
    ctx.new_path()
    ctx.move_to(*spine[0][:2])
    for i in range(1, n + 1):
        ctx.line_to(*edge(i, 1))
    for i in range(n, 0, -1):
        ctx.line_to(*edge(i, -1))
    ctx.close_path()
    tip = spine[-1]
    under = cairo.LinearGradient(base[0], base[1], tip[0], tip[1])
    for stop in (0.0, 0.5, 1.0):
        r, g, b = heat(hot + (cold - hot) * stop)
        under.add_color_stop_rgba(stop, r * 0.26, g * 0.22, b * 0.2, shadow)
    ctx.set_source(under)
    ctx.fill()

    # las barbas, por tramos del mismo color; cada tanto el estandarte se abre (un hueco)
    start = max(1, int(n * 0.05))
    band = 6
    for side in (1, -1):
        gap = 0
        shade = lit if side == 1 else lit * 0.74
        for b0 in range(start, n, band):
            ctx.new_path()
            for i in range(b0, min(n, b0 + band)):
                if gap > 0:
                    gap -= 1
                    continue
                if rng.random() < 0.035 + sparse * 0.5:
                    gap = rng.randint(1, 3 + int(sparse * 6))
                    continue
                px, py, a = spine[i]
                ex, ey = edge(i, side)
                w = half(i / n)
                ctx.move_to(px, py)
                ctx.curve_to(px - side * math.sin(a) * w * 0.5, py + side * math.cos(a) * w * 0.5, ex - math.cos(a) * w * 0.2, ey - math.sin(a) * w * 0.2, ex, ey)
            t = (b0 + band / 2) / n
            r, g, b = heat(hot + (cold - hot) * t + rng.uniform(-0.04, 0.04))
            ctx.set_source_rgba(r * shade, g * shade, b * shade, 0.78)
            ctx.set_line_width(1.25)
            ctx.stroke()
        # junto al raquis arde más
        for b0 in range(start, n, band):
            ctx.new_path()
            for i in range(b0, min(n, b0 + band), 2):
                px, py, a = spine[i]
                w = half(i / n) * 0.42
                ctx.move_to(px, py)
                ctx.line_to(px - side * math.sin(a) * w + math.cos(a) * w * 0.8, py + side * math.cos(a) * w + math.sin(a) * w * 0.8)
            t = (b0 + band / 2) / n
            r, g, b = heat(hot + (cold - hot) * t + 0.16)
            ctx.set_source_rgba(r * shade, g * shade, b * shade, 0.45)
            ctx.set_line_width(1.0)
            ctx.stroke()

    # el raquis: grueso y claro en la base, un hilo en la punta
    for i in range(0, n - 1, 3):
        t = i / n
        r, g, b = heat(min(1.0, hot + (cold - hot) * t + 0.3))
        ctx.set_source_rgba(r, g, b, 0.9)
        ctx.set_line_width(max(0.5, width * 0.035 * (1 - t) + 0.5))
        ctx.move_to(*spine[i][:2])
        ctx.line_to(*spine[min(n, i + 3)][:2])
        ctx.stroke()
    return spine


# ---------- el ala (la derecha; la izquierda es su espejo) ----------
ARM = ((58, 150), (190, 372), (430, 470), (632, 690))
# hacia dónde apunta cada pluma según dónde nace en el brazo (0 = hombro, 1 = punta), en grados
# la última sigue la línea del brazo: ninguna pluma asoma por encima del borde de ataque
WING_ANGLE = [(0.0, -86), (0.28, -64), (0.52, -34), (0.72, -2), (0.88, 28), (1.0, 49)]
WING_LENGTH = [(0.0, 290), (0.28, 400), (0.52, 480), (0.78, 590), (1.0, 640)]


def wing(ctx, rng):
    arm = lambda s: bezier(*ARM, s)
    direction = lambda s: math.radians(lerp_keys(WING_ANGLE, s))
    reach = lambda s: lerp_keys(WING_LENGTH, s)

    # remeras: del cuerpo hacia la punta, cada una monta sobre la anterior
    count = 31
    for k in range(count):
        s = 0.03 + 0.97 * k / (count - 1)
        primary = s > 0.62
        feather(
            ctx, rng, arm(s), direction(s) + rng.uniform(-0.02, 0.02), reach(s) * rng.uniform(0.96, 1.03),
            68 if primary else 84,
            bend=0.16 if primary else -0.1,
            hot=0.74, cold=0.2 if primary else 0.26,
        )
    # cobertoras: cuatro hileras, cada una más corta, más densa y más caliente que la de abajo
    for share, number, hot, cold in ((0.47, 38, 0.80, 0.46), (0.31, 50, 0.86, 0.58), (0.18, 62, 0.92, 0.70), (0.09, 78, 0.99, 0.82)):
        for k in range(number):
            s = min(1.0, max(0.0, (k + rng.uniform(-0.25, 0.25)) / (number - 1)))
            length = reach(s) * share * rng.uniform(0.9, 1.08)
            feather(ctx, rng, arm(s), direction(s) + rng.uniform(-0.05, 0.05), length, max(16, length * 0.44), bend=-0.06, hot=hot, cold=cold)
    # el borde de ataque: el hueso del ala, al rojo blanco
    ctx.new_path()
    ctx.move_to(*ARM[0])
    ctx.curve_to(*ARM[1], *ARM[2], *ARM[3])
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for width, alpha, h in ((16, 0.35, 0.8), (7, 0.6, 0.95), (2.5, 0.9, 1.0)):
        ctx.set_source_rgba(*heat(h), alpha)
        ctx.set_line_width(width)
        ctx.stroke_preserve()
    ctx.new_path()


# ---------- la cola ----------
TAIL = (0, -118)


def eye_spot(ctx, x, y, a, size):
    """El ojo de una pluma de adorno: una brasa en forma de lágrima, con su centro encendido."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    for reach, girth, h, alpha in ((1.0, 0.56, 0.74, 0.95), (0.84, 0.44, 0.24, 0.96), (0.5, 0.26, 0.6, 0.95), (0.26, 0.13, 1.0, 1.0)):
        # lágrima: redonda hacia la punta de la pluma, afinada hacia el raquis
        ctx.new_path()
        ctx.move_to(-size * reach * 1.25, 0)
        ctx.curve_to(-size * reach * 0.3, size * girth * 1.25, size * reach, size * girth, size * reach, 0)
        ctx.curve_to(size * reach, -size * girth, -size * reach * 0.3, -size * girth * 1.25, -size * reach * 1.25, 0)
        ctx.set_source_rgba(*heat(h), alpha)
        ctx.fill()
    ctx.restore()


def tail(ctx, rng):
    # hilos sueltos: lo más liviano de la cola
    for _ in range(110):
        offset = rng.uniform(-50, 50)
        a = math.radians(-90 + offset)
        length = rng.uniform(380, 1000)
        sway = -offset * 0.012 + rng.uniform(-0.3, 0.3)
        x, y = TAIL
        ctx.new_path()
        ctx.move_to(x, y)
        for i in range(1, 41):
            t = i / 40
            x += (length / 40) * math.cos(a + sway * t * t)
            y += (length / 40) * math.sin(a + sway * t * t)
            ctx.line_to(x, y)
        ctx.set_source_rgba(*heat(rng.uniform(0.35, 0.72)), 0.26)
        ctx.set_line_width(rng.uniform(0.8, 1.8))
        ctx.stroke()
    # cintas: salen en abanico y caen, como el agua de una fuente; cada una termina en su ojo. Las de afuera primero.
    ribbons = [(offset * side, length) for offset, length in ((44, 610), (31, 760), (19.5, 880), (9, 965)) for side in (-1, 1)] + [(0, 1000)]
    for offset, length in ribbons:
        spine = feather(ctx, rng, TAIL, math.radians(-90 + offset), length, 74, bend=-math.radians(offset) * 0.5, hot=0.74, cold=0.4, sparse=0.2, shadow=0.8)
        x, y, a = spine[int(len(spine) * 0.93)]
        eye_spot(ctx, x, y, a, 40)
    # cobertoras de la cola: un abanico que tapa el nacimiento de las cintas
    # (largos desparejos: que no dibujen un borde redondo)
    for k in range(23):
        offset = -58 + 116 * k / 22
        feather(ctx, rng, TAIL, math.radians(-90 + offset), rng.uniform(250, 430) - abs(offset) * 1.5, 72, bend=-offset * 0.005, hot=0.84, cold=0.36)


# ---------- el cuerpo, el cuello y la cabeza ----------
NECK = ((0, 205), (-44, 330), (-8, 436), (46, 492))
HEAD = (62, 508)
# el torso: qué tan ancho es a cada altura (el pecho, arriba, es lo más ancho)
TORSO = [(-150, 0.34), (-60, 0.7), (40, 0.94), (115, 1.0), (185, 0.8), (240, 0.46)]
CHEST = 120


def body(ctx, rng):
    for row, y in enumerate(range(-150, 245, 19)):
        spread = CHEST * lerp_keys(TORSO, y)
        number = max(2, int(spread * 2 / 23))
        for k in range(number + 1):
            x = -spread + 2 * spread * (k + 0.5 * (row % 2)) / (number + 1) + rng.uniform(-4, 4)
            if abs(x) > spread:
                continue
            # el pecho es lo más caliente del ave; hacia los costados y el vientre, brasa
            hot = 1.0 - 0.3 * (abs(x) / CHEST) ** 1.5 - 0.16 * (1 - (y + 150) / 395)
            feather(ctx, rng, (x, y + 34), math.radians(-90 + x * 0.26 + rng.uniform(-5, 5)), rng.uniform(56, 68), 40, hot=hot, cold=hot - 0.2, lit=1.0 if x > -24 else 0.88)


def neck(ctx, rng):
    steps = 30
    for k in range(steps):
        t = k / (steps - 1)
        cx, cy = bezier(*NECK, t)
        along = bezier_angle(*NECK, t)
        width = 108 - 58 * t
        number = max(3, round(width / 15))
        for j in range(number):
            across = ((j + 0.5 * (k % 2) + rng.uniform(-0.2, 0.2)) / number - 0.5) * width
            x = cx - math.sin(along) * across
            y = cy + math.cos(along) * across
            hot = 0.99 - 0.16 * (abs(across) / width * 2) ** 2
            feather(ctx, rng, (x, y), along + math.pi + across * 0.01 + rng.uniform(-0.12, 0.12), rng.uniform(34, 44) - 8 * t, 22 - 5 * t, hot=hot, cold=hot - 0.18)


def head(ctx, rng):
    hx, hy = HEAD
    # la cresta: plumas finas echadas hacia atrás; cada una se abre en la punta, como una llama chica
    for k in range(8):
        a = math.radians(96 + k * 10)
        length = 190 + 34 * (3.5 - abs(k - 3.5)) + rng.uniform(-12, 12)
        spine = feather(ctx, rng, (hx - 14, hy + 30), a, length, 13, bend=0.85, hot=0.9, cold=0.56, sparse=0.34, shadow=0.5)
        x, y, tip = spine[-4]
        feather(ctx, rng, (x, y), tip, 34, 19, hot=0.98, cold=0.7, shadow=0.7)
    # el pico: curvo, de rapaz
    ctx.new_path()
    ctx.move_to(hx + 30, hy + 22)
    ctx.curve_to(hx + 74, hy + 28, hx + 112, hy + 12, hx + 124, hy - 26)
    ctx.curve_to(hx + 108, hy - 10, hx + 78, hy - 14, hx + 30, hy - 20)
    ctx.close_path()
    beak = cairo.LinearGradient(hx + 30, hy, hx + 124, hy - 12)
    beak.add_color_stop_rgb(0, *heat(0.98))
    beak.add_color_stop_rgb(1, *heat(0.68))
    ctx.set_source(beak)
    ctx.fill()
    ctx.move_to(hx + 34, hy - 3)
    ctx.curve_to(hx + 66, hy - 2, hx + 94, hy - 6, hx + 112, hy - 13)
    ctx.set_source_rgba(0.2, 0.03, 0.01, 0.85)
    ctx.set_line_width(2.0)
    ctx.stroke()
    # la cabeza: plumitas cortas desde la cara hacia la nuca
    for k in range(90):
        a = rng.uniform(0, 2 * math.pi)
        r = 46 * math.sqrt(rng.random())
        x, y = hx + r * math.cos(a) * 1.05, hy + r * math.sin(a) * 0.88
        feather(ctx, rng, (x + 10, y), math.radians(180 + rng.uniform(-30, 30)), 32, 16, hot=0.99, cold=0.82)
    # el ojo, bajo su ceja
    ex, ey = hx + 16, hy + 8
    for radius, color in ((14, heat(1.0)), (11, (0.05, 0.01, 0.0)), (6.4, heat(0.6))):
        ctx.arc(ex, ey, radius, 0, 2 * math.pi)
        ctx.set_source_rgb(*color)
        ctx.fill()
    ctx.arc(ex, ey, 3.6, 0, 2 * math.pi)
    ctx.set_source_rgb(0, 0, 0)
    ctx.fill()
    ctx.arc(ex + 3.6, ey + 3.8, 2.0, 0, 2 * math.pi)
    ctx.set_source_rgb(1, 1, 1)
    ctx.fill()
    ctx.move_to(ex - 20, ey + 13)
    ctx.curve_to(ex - 6, ey + 21, ex + 10, ey + 19, ex + 22, ey + 11)
    ctx.set_source_rgba(0.22, 0.04, 0.01, 0.8)
    ctx.set_line_width(3.2)
    ctx.stroke()


# ---------- la luz ----------
def ember_heart(ctx):
    """El corazón del ave: el pecho suma luz propia, como una brasa a la que le soplan."""
    light = cairo.RadialGradient(0, 95, 0, 0, 95, 210)
    light.add_color_stop_rgba(0.0, 1.0, 0.9, 0.62, 0.5)
    light.add_color_stop_rgba(0.45, 1.0, 0.55, 0.14, 0.2)
    light.add_color_stop_rgba(1.0, 1.0, 0.3, 0.05, 0.0)
    ctx.set_operator(cairo.OPERATOR_ADD)
    ctx.set_source(light)
    ctx.paint()
    ctx.set_operator(cairo.OPERATOR_OVER)


def glow(image):
    """El resplandor: la propia imagen, desenfocada a dos anchos y sumada. Lo ancho se hace a un cuarto de tamaño."""
    small = cv2.resize(image, (SIZE // 4, SIZE // 4), interpolation=cv2.INTER_AREA)
    near = cv2.resize(cv2.GaussianBlur(small, (0, 0), 5), (SIZE, SIZE), interpolation=cv2.INTER_LINEAR)
    far = cv2.resize(cv2.GaussianBlur(small, (0, 0), 26), (SIZE, SIZE), interpolation=cv2.INTER_LINEAR)
    out = cv2.addWeighted(image, 1.0, near, 0.42, 0)
    return cv2.addWeighted(out, 1.0, far, 0.5, 0)


def main(out):
    rng = random.Random(1969)  # el año en que nació Cali: la misma ave en cada corrida
    surface = cairo.ImageSurface(cairo.FORMAT_RGB24, SIZE, SIZE)
    ctx = cairo.Context(surface)
    ctx.set_source_rgb(0, 0, 0)
    ctx.paint()
    ctx.translate(*ORIGIN)
    ctx.scale(SCALE, -SCALE)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)

    tail(ctx, rng)
    for side in (-1, 1):
        ctx.save()
        ctx.scale(side, 1)
        wing(ctx, rng)
        ctx.restore()
    body(ctx, rng)
    neck(ctx, rng)
    head(ctx, rng)
    ember_heart(ctx)

    surface.flush()
    pixels = np.frombuffer(surface.get_data(), np.uint8).reshape(SIZE, SIZE, 4)[:, :, :3].copy()  # BGR
    cv2.imwrite(out, glow(pixels))


if __name__ == "__main__":
    main(sys.argv[1])
