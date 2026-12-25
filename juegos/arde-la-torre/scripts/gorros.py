#!/usr/bin/env python3
"""Anclajes fijos de los gorros de Navidad (F26/F27): genera src/data/gorros.js.

Por cada personaje se toma la cabeza de su pose de reposo (idle0, punto fijado a mano en HEAD) y se busca
en cada fotograma la zona que más se le parece. El resultado se congela en una tabla [dx, dy, ancho]
por personaje y pose (relativo al punto del suelo del fotograma); FIX corrige a mano las poses en que la
búsqueda falla y NONE quita el gorro (cabeza tapada o fuera de cuadro). El juego solo lee la tabla.

Uso: python3 scripts/gorros.py   (después: npm run build)
"""
import base64, io, json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TYPES = ['antonio', 'pepe', 'dani', 'jota', 'becario', 'comercial', 'guardia', 'contable', 'ejecutiva',
         'jefeSeguridad', 'recepcionista', 'director', 'presidente', 'manager']
SKIP = {'portrait'}
# Cabeza en idle0: (x del centro, y de lo alto del pelo, ancho de la cabeza), en píxeles del fotograma.
HEAD = {}
# Correcciones a mano: tipo → pose → (dx, dy) relativo al punto del suelo.
FIX = {
    'antonio': {'throw1': (2.5, -69), 'rise0': (20, -51), 'hymn0': (-3, -72), 'hymn3': (1, -71), 'hurt': (-16, -79)},
    'pepe': {'throw0': (2, -63), 'hurt': (-22, -73), 'rise0': (13, -53), 'sp2': (1, -64), 'sp3': (3, -63)},
    'dani': {'throw0': (-1, -70), 'throw1': (-9, -55), 'hurt': (-12, -81), 'sp2': (-3, -64), 'sp3': (4, -70),
             'sup0': (-15, -57), 'sup1': (-12, -56), 'sup2': (-16, -61), 'sup3': (-19, -60), 'rise0': (21, -52),
             'rise1': (13, -55), 'kneel': (18, -46)},
    'jota': {'rise0': (15, -40)},
    'manager': {'throw0': (15, -69), 'atk': (15, -58)},
    'guardia': {'hurt': (-26, -72), 'atk': (21, -67)},
}
# Poses sin gorro (Dani girando en el aire).
NONE = {'dani': {'dj0', 'dj1'}}


def load(t):
    s = (ROOT / f'src/data/atlas-{t}.js').read_text()
    png = re.search(r"PNG = 'data:image/png;base64,([^']+)'", s).group(1)
    frames = json.loads(re.search(r'FRAMES = (\{.*?\});', s, re.S).group(1))
    return Image.open(io.BytesIO(base64.b64decode(png))).convert('RGBA'), frames


def crop(im, fr):
    x, y, w, h, ox, oy = fr
    return np.asarray(im.crop((x, y, x + w, y + h))).astype(np.float32), ox, oy


def auto_head(a):
    """Cabeza en reposo: primera fila opaca y, 4 filas más abajo, el tramo opaco continuo bajo ese punto."""
    al = a[:, :, 3] > 128
    top = int(np.argmax(al.any(axis=1)))
    xt = float(np.where(al[top])[0].mean())
    row = al[top + 4]
    x0 = x1 = int(round(xt))
    while x0 > 0 and row[x0 - 1]: x0 -= 1
    while x1 < len(row) - 1 and row[x1 + 1]: x1 += 1
    return ((x0 + x1) / 2, top, x1 - x0 + 1)


def template(a, hx, hy, hw):
    x0, x1 = int(round(hx - hw / 2 - 2)), int(round(hx + hw / 2 + 2))
    return a[hy:hy + 13, max(0, x0):x1], hx - max(0, x0)


def match(fa, tpl):
    th, tw = tpl.shape[:2]
    H, W = fa.shape[:2]
    pad = np.zeros((H + 2 * th, W + 2 * tw, 4), np.float32); pad[th:th + H, tw:tw + W] = fa
    ta = tpl[:, :, 3:] / 255
    best, bp = None, None
    for y in range(0, H + th):
        for x in range(0, W + tw):
            win = pad[y:y + th, x:x + tw]
            wa = win[:, :, 3:] / 255
            # solo cuentan los píxeles de la cabeza: así un brazo o una guitarra encima no la «empujan» hacia abajo
            d = (np.abs(win[:, :, :3] - tpl[:, :, :3]) * ta * wa).sum() / 255 + (ta * (1 - wa)).sum() * 1.6 + ((1 - ta) * wa)[:3].sum() * 0.4
            if best is None or d < best: best, bp = d, (x - tw, y - th)
    return bp, best


def main():
    out = {}
    for t in TYPES:
        im, frames = load(t)
        a0, ox0, oy0 = crop(im, frames['idle0'])
        hx, hy, hw = HEAD.get(t) or auto_head(a0)
        tpl, cx = template(a0, hx, hy, hw)
        tab = {}
        for n, fr in frames.items():
            if n in SKIP: continue
            if n in NONE.get(t, ()): tab[n] = None; continue
            if n in FIX.get(t, {}):
                dx, dy = FIX[t][n]; tab[n] = [dx, dy, hw]; continue
            fa, ox, oy = crop(im, fr)
            (mx, my), _ = match(fa, tpl)
            tab[n] = [round(mx + cx - ox, 1), int(my - oy), hw]
        out[t] = tab
        print(t, 'idle0 cabeza', (hx, hy, hw), file=sys.stderr)
    js = ('// Generado por scripts/gorros.py: punto fijo del gorro de Navidad por personaje y pose (F26/F27).\n'
          '// [dx, dy, ancho de la cabeza] desde el punto del suelo del fotograma (mirando a la derecha); null = sin gorro.\n'
          'export const GORROS = ' + json.dumps(out, separators=(',', ':')) + ';\n')
    (ROOT / 'src/data/gorros.js').write_text(js)


if __name__ == '__main__':
    main()
