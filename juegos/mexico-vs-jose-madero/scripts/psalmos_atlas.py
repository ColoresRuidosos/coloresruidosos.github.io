#!/usr/bin/env python3
"""v12 fase 2 · Atlas nb3 del Mundo 4 «Psalmos».

Fuentes en art/source/psalmos/ (hojas generadas sobre magenta #FF00FF):
  enemigos-nb3.png        Chambelán (vals/giro) + Codependientes (walk/furia/ko)
  traje-nb3.png           Pepe con el traje azul (idle/run×4/jump/throw)
  sombra-jefe-nb3.png     La Sombra jefe (float/picado/expuesta/encoge)
  catedral-props-nb3.png  vidriera, columna, reja, candelabro, banco, piedra,
                          placa, figura fetal, pieza Vidriera, cirios
  fondo-catedral-nb3.png  fondo lejano de la catedral (sin magenta)

La sombra suelta se deriva de las poses del atlas de Pepe (silueta + ojos
blancos): es literalmente su sombra, así copia sus poses exactas.

Salida: src/data/psalmos-atlas.js (PSALMOS_META anidado por personaje +
PSALMOS_PNG) y los fotogramas psalmos_* añadidos a costumes-atlas.js.
Uso: python3 scripts/psalmos_atlas.py
"""
import base64
import io
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art" / "source" / "psalmos"
DATA = ROOT / "src" / "data"


# ── Extracción sobre magenta ────────────────────────────────────────────────
def magenta_alpha(img: Image.Image) -> Image.Image:
    """RGBA con el magenta convertido en transparencia y flecos limpiados."""
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    key = np.minimum(r, b) - g  # alto solo en magenta/rosa de fleco
    alpha = np.clip(255 - np.maximum(0, key - 25) * 4, 0, 255).astype(np.uint8)
    rgb = a.copy()
    # Despill: en píxeles semitransparentes, recorta el exceso magenta.
    spill = (alpha > 0) & (alpha < 255)
    excess = np.maximum(0, np.minimum(r, b) - g)
    rgb[..., 0] = np.where(spill, r - excess // 2, r)
    rgb[..., 2] = np.where(spill, b - excess // 2, b)
    out = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), alpha])
    out[alpha == 0] = 0  # RGB a cero: sin halo magenta al escalar
    return Image.fromarray(out, "RGBA")


def _label(mask: np.ndarray):
    """Etiqueta componentes conexas por tramos (sin dependencias extra)."""
    parent = []

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    runs = []  # (y, x0, x1, id)
    prev = []
    for y in range(mask.shape[0]):
        row = np.flatnonzero(np.diff(np.concatenate(([0], mask[y].view(np.int8), [0]))))
        cur = []
        for x0, x1 in zip(row[::2], row[1::2]):
            rid = len(parent)
            parent.append(rid)
            runs.append((y, int(x0), int(x1), rid))
            cur.append((int(x0), int(x1), rid))
        for x0, x1, rid in cur:
            for px0, px1, prid in prev:
                if px0 <= x1 and x0 <= px1:  # solape con 1 px de margen (8-conexo)
                    a, b = find(rid), find(prid)
                    if a != b:
                        parent[b] = a
        prev = cur
    labels = np.zeros(mask.shape, dtype=np.int32)
    for y, x0, x1, rid in runs:
        labels[y, x0:x1] = find(rid) + 1
    return labels


def _split_valley(frame: Image.Image):
    """Parte una figura doble que se toca en un punto (cadena, mano, pañuelo)
    por la columna menos ocupada de la zona central."""
    mask = np.asarray(frame)[..., 3] > 40
    col = mask.sum(axis=0)
    lo, hi = int(frame.width * 0.32), int(frame.width * 0.68)
    cut = lo + int(np.argmin(col[lo:hi]))
    return frame.crop((0, 0, cut, frame.height)), frame.crop((cut, 0, frame.width, frame.height))


def segments(img: Image.Image, counts):
    """Recorta la hoja en filas de figuras: componentes conexas agrupadas por
    filas; si dos figuras se tocan, se parten por el valle de la máscara.
    counts = figuras esperadas por fila."""
    rgba = magenta_alpha(img)
    mask = np.asarray(rgba)[..., 3] > 40
    labels = _label(mask)
    comps = []
    ys_all, xs_all = np.nonzero(labels)
    lids = labels[ys_all, xs_all]
    order = np.argsort(lids, kind="stable")
    lids, ys_all, xs_all = lids[order], ys_all[order], xs_all[order]
    bounds = np.flatnonzero(np.diff(np.concatenate(([0], lids, [lids.max() + 1]))))
    for start, end in zip(bounds[:-1], bounds[1:]):
        if end - start < 1500:  # letras Z, destellos, motas
            continue
        lid = lids[start]
        ys, xs = ys_all[start:end], xs_all[start:end]
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        crop = np.asarray(rgba.crop((x0, y0, x1, y1))).copy()
        crop[labels[y0:y1, x0:x1] != lid] = 0
        comps.append((y0 + y1, x0, Image.fromarray(crop, "RGBA")))
    # Filas: cortes por los mayores saltos del centro vertical.
    comps.sort(key=lambda c: c[0])
    if len(counts) > 1:
        gaps = sorted(range(len(comps) - 1),
                      key=lambda i: comps[i + 1][0] - comps[i][0], reverse=True)
        cuts = sorted(gaps[:len(counts) - 1])
        rows, start = [], 0
        for cut in cuts + [len(comps) - 1]:
            rows.append(comps[start:cut + 1])
            start = cut + 1
    else:
        rows = [comps]
    out = []
    for row, want in zip(rows, counts):
        frames = [im for _, _, im in sorted(row, key=lambda c: c[1])]
        while len(frames) < want:  # figuras que se tocan: partir la más ancha
            i = max(range(len(frames)), key=lambda k: frames[k].width)
            a, b = _split_valley(frames[i])
            frames[i:i + 1] = [a, b]
        assert len(frames) == want, f"{len(frames)} figuras, esperaba {want}"
        out.append(frames)
    return out


def scale_h(frame: Image.Image, factor: float) -> Image.Image:
    w = max(1, round(frame.width * factor))
    h = max(1, round(frame.height * factor))
    out = frame.resize((w, h), Image.LANCZOS)
    a = np.asarray(out).copy()
    a[a[..., 3] < 110] = 0
    a[..., 3] = np.where(a[..., 3] > 0, 255, 0)
    # Último despill a tamaño de juego: nada de rosa de fleco.
    r, g, b = (a[..., i].astype(np.int16) for i in range(3))
    fringe = (np.minimum(r, b) - g > 45) & (a[..., 3] > 0)
    a[..., 0] = np.where(fringe, np.minimum(r, g + 30), r)
    a[..., 2] = np.where(fringe, np.minimum(b, g + 45), b)
    out = Image.fromarray(a, "RGBA")
    bbox = out.getbbox()
    return out.crop(bbox) if bbox else out


def scale_to(frame: Image.Image, w: int, h: int) -> Image.Image:
    return _scale_exact(frame, w, h)


def _scale_exact(frame: Image.Image, w: int, h: int) -> Image.Image:
    out = frame.resize((w, h), Image.LANCZOS)
    a = np.asarray(out).copy()
    a[a[..., 3] < 110] = 0
    a[..., 3] = np.where(a[..., 3] > 0, 255, 0)
    r, g, b = (a[..., i].astype(np.int16) for i in range(3))
    fringe = (np.minimum(r, b) - g > 45) & (a[..., 3] > 0)
    a[..., 0] = np.where(fringe, np.minimum(r, g + 30), r)
    a[..., 2] = np.where(fringe, np.minimum(b, g + 45), b)
    return Image.fromarray(a, "RGBA")


def recolor_gold_to_blue(frame: Image.Image) -> Image.Image:
    """El ko de los Codependientes salió con charreteras de Chambelán: fuera."""
    a = np.asarray(frame).copy()
    r, g, b = (a[..., i].astype(np.int16) for i in range(3))
    gold = (r > 140) & (g > 90) & (b < 110) & (a[..., 3] > 0)
    a[..., 0] = np.where(gold, 42, r)
    a[..., 1] = np.where(gold, 90, g)
    a[..., 2] = np.where(gold, 168, b)
    return Image.fromarray(a, "RGBA")


# ── Sombra suelta derivada de Pepe ──────────────────────────────────────────
def load_atlas(name: str):
    s = (DATA / name).read_text()
    meta = json.loads(re.search(r"META = (\{.*\});", s).group(1))
    png = re.search(r"PNG = ['\"](data:image/png;base64,[^'\"]+)['\"]", s).group(1)
    img = Image.open(io.BytesIO(base64.b64decode(png.split(",", 1)[1]))).convert("RGBA")
    return meta, img


def shadow_frame(pepe: Image.Image, f: dict) -> Image.Image:
    fr = pepe.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]))
    a = np.asarray(fr).copy()
    opaque = a[..., 3] > 40
    out = np.zeros_like(a)
    out[opaque] = (22, 34, 66, 255)  # tinta azul oscura, legible en la penumbra
    # Forma interior: donde Pepe lleva claro (camisa, piel) la sombra aclara un tono.
    lum = a[..., 0].astype(np.int16) + a[..., 1] + a[..., 2]
    out[opaque & (lum > 480)] = (38, 56, 98, 255)
    # Luz de borde azul en el contorno superior/izquierdo.
    edge = opaque.copy()
    edge[1:, :] &= ~opaque[:-1, :]
    edge[:, 1:] |= opaque[:, 1:] & ~opaque[:, :-1]
    out[edge] = (96, 144, 214, 255)
    # Ojos blancos donde Pepe tiene el ojo: píxel oscuro rodeado de piel.
    r, g, b = (a[..., i].astype(np.int16) for i in range(3))
    skin = (r > 170) & (g > 110) & (g < 200) & (b < 170) & opaque
    dark = (r + g + b < 220) & opaque
    eye = None
    for y in range(5, min(14, fr.height)):
        for x in range(fr.width - 1, int(fr.width * 0.35), -1):
            if dark[y, x] and skin[y, max(0, x - 2)] and (skin[y, min(fr.width - 1, x + 2)] or x > fr.width - 4):
                eye = (x, y)
                break
        if eye:
            break
    if eye:
        ex, ey = eye
        # Dos ojos blancos: el principal 2×3 y el lejano 1×2, como en la fase 1.
        for dx, dy in ((0, 0), (-1, 0), (0, 1), (-1, 1), (0, 2), (-1, 2), (-5, 0), (-5, 1)):
            if 0 <= ex + dx < fr.width and 0 <= ey + dy < fr.height and opaque[ey + dy, ex + dx]:
                out[ey + dy, ex + dx] = (255, 255, 255, 255)
    return Image.fromarray(out, "RGBA")


# ── Empaquetado ─────────────────────────────────────────────────────────────
def pack(groups: dict) -> tuple[Image.Image, dict]:
    """groups: {id: [(nombre, imagen, ax_frac)], ...} → hoja + META anidado."""
    rows = []
    for gid, frames in groups.items():
        rows.append((gid, frames))
    width = max(sum(im.width + 2 for _, im, _ in frames) for _, frames in rows)
    height = sum(max(im.height for _, im, _ in frames) + 2 for _, frames in rows)
    sheet = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    meta, y = {}, 0
    for gid, frames in rows:
        x, row_h = 0, max(im.height for _, im, _ in frames)
        fmeta = {}
        for name, im, ax_frac in frames:
            fy = y + row_h - im.height
            sheet.alpha_composite(im, (x, fy))
            fmeta[name] = {"x": x, "y": fy, "w": im.width, "h": im.height,
                           "ax": round(im.width * ax_frac), "ay": im.height}
            x += im.width + 2
        meta[gid] = {"frames": fmeta}
        y += row_h + 2
    return sheet, meta


def png_data(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def main():
    # 1 · Sombra suelta (derivada) ───────────────────────────────────────────
    pepe_meta, pepe_img = load_atlas("pepe-atlas.js")
    sombra, sombra_ax = [], {}
    for anim, keys in (("idle", ["idle0", "idle2"]),
                       ("run", [f"run{i}" for i in range(8)]),
                       ("jump", ["jump0", "jump1"])):
        for i, k in enumerate(keys):
            f = pepe_meta["frames"][k]
            sombra.append((f"{anim}{i}", shadow_frame(pepe_img, f), f["ax"] / f["w"]))

    # 2 · Enemigos ───────────────────────────────────────────────────────────
    rows = segments(Image.open(SRC / "enemigos-nb3.png"), counts=[7, 4, 4])
    chamb_src = rows[0]
    factor = 46 / chamb_src[0].height
    chamb = [(f"vals{n}", scale_h(chamb_src[i], factor), 0.40) for n, i in enumerate((0, 4, 2, 1))]
    chamb += [(f"giro{i}", scale_h(chamb_src[5 + i], factor), 0.5) for i in range(2)]
    # El ko del Chambelán es la figura sentada mareada de la fila 3 (con
    # charreteras y todo); se recorta de la escena ko de los Codependientes.
    ko_scene = rows[2][2]
    ko_man, _ = _split_valley(ko_scene)  # el sentado con charreteras
    chamb.append(("ko0", scale_h(ko_man, factor), 0.5))

    codep_src = rows[1]
    factor_c = 44 / codep_src[0].height
    # La pareja generada viene junta (52×44); se abre a ~64 de ancho para que
    # la cadena se lea y ocupen su sitio como enemigo doble.
    wide = lambda f: _scale_exact(scale_h(f, factor_c),
                                  round(scale_h(f, factor_c).width * 1.23),
                                  scale_h(f, factor_c).height)
    codep = [(f"walk{i}", wide(codep_src[i]), 0.5) for i in range(4)]
    codep += [(f"furia{i}", wide(rows[2][i]), 0.5) for i in range(2)]
    ko_pair = recolor_gold_to_blue(ko_scene)
    codep.append(("ko0", wide(ko_pair), 0.5))
    lying = recolor_gold_to_blue(rows[2][3])
    codep.append(("ko1", wide(lying), 0.5))

    # 3 · La Sombra jefe ─────────────────────────────────────────────────────
    jrows = segments(Image.open(SRC / "sombra-jefe-nb3.png"), counts=[4, 4, 4])
    jefe_src = [f for row in jrows for f in row]
    factor_j = 80 / np.median([f.height for f in jefe_src[:4]])

    def decyan(frame):
        a = np.asarray(frame).copy()
        r, g, b = (a[..., i].astype(np.int16) for i in range(3))
        cyan = (b > 150) & (g > 110) & (r < 90) & (a[..., 3] > 0)
        a[..., 0] = np.where(cyan, 52, r)
        a[..., 1] = np.where(cyan, 104, g)
        a[..., 2] = np.where(cyan, 178, b)
        return Image.fromarray(a, "RGBA")

    jefe_src = [decyan(f) for f in jefe_src]
    # float/picado/expuesta encajan en una caja de 84 px (la capa y el gorro
    # cambian el alto total según la pose); encoge conserva la escala común
    # para que se vea menguar de verdad.
    fit = lambda f: scale_h(f, 84 / max(f.width, f.height))
    jefe = [(f"float{i}", fit(jefe_src[i]), 0.5) for i in range(4)]
    jefe += [(f"picado{i}", fit(jefe_src[4 + i]), 0.5) for i in range(2)]
    jefe += [(f"expuesta{i}", fit(jefe_src[6 + i]), 0.5) for i in range(2)]
    jefe += [(f"encoge{i}", scale_h(jefe_src[8 + i], factor_j), 0.5) for i in range(4)]

    # 4 · Props de catedral ──────────────────────────────────────────────────
    prows = segments(Image.open(SRC / "catedral-props-nb3.png"), counts=[4, 6])
    vidriera, columna, reja, candelabro = prows[0]
    banco, piedra, placa, fetal, pieza, cirios = prows[1]
    # Candelabro: fuera la cadena larga, queda el aro con velas (gancho).
    candelabro = candelabro.crop((0, int(candelabro.height * 0.42),
                                  candelabro.width, candelabro.height))
    props = [
        ("vidriera", scale_to(vidriera, 32, 64), 0.5),
        ("columna", scale_to(columna, 24, 96), 0.5),
        ("reja", scale_to(reja, 16, 48), 0.5),
        ("candelabro", scale_to(candelabro, 32, 28), 0.5),
        ("banco", scale_to(banco, 48, 24), 0.5),
        ("piedra", scale_to(piedra, 16, 16), 0.5),
        ("placa", scale_to(placa, 16, 8), 0.5),
        ("fetal", scale_to(fetal, 40, 24), 0.5),
        ("pieza", scale_to(pieza, 16, 16), 0.5),
        ("cirios", scale_to(cirios, 20, 24), 0.5),
    ]

    # 5 · Fondo lejano ───────────────────────────────────────────────────────
    fondo = Image.open(SRC / "fondo-catedral-nb3.png").convert("RGB")
    fondo = fondo.resize((640, round(fondo.height * 640 / fondo.width)), Image.LANCZOS)
    if fondo.height > 224:
        top = (fondo.height - 224) // 2
        fondo = fondo.crop((0, top, 640, top + 224))
    else:
        fondo = fondo.resize((640, 224), Image.LANCZOS)
    fondo = fondo.point(lambda v: int(v * 0.88))  # un punto más oscuro: legibilidad
    fondo = fondo.quantize(colors=96, method=Image.MEDIANCUT).convert("RGBA")
    props.append(("fondo", fondo, 0.5))

    sheet, meta = pack({"sombra": sombra, "chambelan": chamb,
                        "codependientes": codep, "jefe": jefe, "props": props})
    anims = {
        "sombra": {"idle": ["idle0", "idle1"], "run": [f"run{i}" for i in range(8)],
                   "jump": ["jump0", "jump1"]},
        "chambelan": {"vals": [f"vals{i}" for i in range(4)],
                      "giro": ["giro0", "giro1"], "ko": ["ko0"]},
        "codependientes": {"walk": [f"walk{i}" for i in range(4)],
                           "furia": ["furia0", "furia1"], "ko": ["ko0", "ko1"]},
        "jefe": {"float": [f"float{i}" for i in range(4)],
                 "picado": ["picado0", "picado1"],
                 "expuesta": ["expuesta0", "expuesta1"],
                 "encoge": [f"encoge{i}" for i in range(4)]},
        "props": {},
    }
    for gid, a in anims.items():
        meta[gid]["anims"] = a
    header = ("// v12 fase 2 · Arte nb3 del Mundo 4 «Psalmos» (art/source/psalmos/, "
              "scripts/psalmos_atlas.py).\n"
              "// sombra: silueta derivada de las poses de Pepe + ojos blancos. "
              "chambelan/codependientes/jefe/props: hojas nb3 sobre magenta.\n")
    # Paleta de 256: el fondo y los personajes comparten hoja sin inflar el HTML.
    sheet_q = sheet.quantize(colors=256, method=Image.FASTOCTREE)
    (DATA / "psalmos-atlas.js").write_text(
        header
        + f"export const PSALMOS_META = {json.dumps(meta)};\n"
        + f"export const PSALMOS_PNG = '{png_data(sheet_q)}';\n")
    print("psalmos-atlas", sheet.size,
          {g: len(m["frames"]) for g, m in meta.items()})

    # 6 · Traje azul en costumes-atlas ───────────────────────────────────────
    trows = segments(Image.open(SRC / "traje-nb3.png"), counts=[7])
    traje_src = trows[0]
    factor_t = 48 / traje_src[0].height
    traje = [("psalmos_idle", scale_h(traje_src[0], factor_t), 0.45)]
    traje += [(f"psalmos_run{i}", scale_h(traje_src[1 + i], factor_t), 0.45)
              for i in range(4)]
    traje.append(("psalmos_jump", scale_h(traje_src[5], factor_t), 0.45))
    traje.append(("psalmos_throw", scale_h(traje_src[6], factor_t), 0.45))

    cmeta, cimg = load_atlas("costumes-atlas.js")
    frames = {k: v for k, v in cmeta["frames"].items()
              if not k.startswith("psalmos_")}
    base_w = max(f["x"] + f["w"] for f in frames.values()) + 2
    height = max(cimg.height, max(im.height for _, im, _ in traje))
    width = base_w + sum(im.width + 2 for _, im, _ in traje)
    sheet_c = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    sheet_c.alpha_composite(cimg.crop((0, 0, base_w - 2, cimg.height)), (0, 0))
    x = base_w
    for name, im, ax_frac in traje:
        fy = height - im.height
        sheet_c.alpha_composite(im, (x, fy))
        frames[name] = {"x": x, "y": fy, "w": im.width, "h": im.height,
                        "ax": round(im.width * ax_frac), "ay": im.height}
        x += im.width + 2
    frames["psalmos_run"] = dict(frames["psalmos_run1"])  # pose suelta (galería)
    header_c = ("// Trajes de Pepe: hoja original (scripts/slice_costumes.py) + "
                "traje azul de Psalmos nb3 (scripts/psalmos_atlas.py) — no editar a mano.\n")
    (DATA / "costumes-atlas.js").write_text(
        header_c
        + f"export const COSTUMES_META = {json.dumps({'frames': frames})};\n"
        + f"export const COSTUMES_PNG = '{png_data(sheet_c)}';\n")
    print("costumes-atlas", sheet_c.size, len(frames), "frames")


if __name__ == "__main__":
    main()
