#!/usr/bin/env python3
"""Paneles de cutscene Psalmos (s1-s4) compuestos con el fondo catedral nb3 y sprites del atlas.
Salida: art/source/escenas/s{1..4}-psalmos.png a 320x150 (luego import_scene.py los mete a scenes-art.js)."""
import base64, io, json, os, re
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = os.path.expanduser('~/workspace/colores-ruidosos/repo/juegos/mexico-vs-jose-madero')
os.chdir(ROOT)
W, H = 320, 150
fondo = Image.open('art/source/psalmos/fondo-catedral-nb3.png').convert('RGB')

def atlas(path, meta_name, png_name):
    s = open(path).read()
    meta = json.loads(re.search(meta_name + r' = (\{.*?\});', s, re.S).group(1))
    b64 = re.search(png_name + r" = 'data:image/png;base64,([^']+)'", s).group(1)
    img = Image.open(io.BytesIO(base64.b64decode(b64))).convert('RGBA')
    return meta, img

PM, PIMG = atlas('src/data/psalmos-atlas.js', 'PSALMOS_META', 'PSALMOS_PNG')
CM, CIMG = atlas('src/data/costumes-atlas.js', 'COSTUMES_META', 'COSTUMES_PNG')

def frame(meta, img, group, name, scale=2, flip=False, alpha=255, tint=None):
    f = meta[group]['frames'][name] if group else meta['frames'][name]
    sp = img.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    if flip: sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
    sp = sp.resize((sp.width * scale, sp.height * scale), Image.NEAREST)
    if tint:  # silueta de color (sombra en el suelo)
        solid = Image.new('RGBA', sp.size, tint + (255,))
        solid.putalpha(sp.split()[3]); sp = solid
    if alpha < 255:
        a = sp.split()[3].point(lambda v: v * alpha // 255); sp.putalpha(a)
    return sp

def pepe(name='psalmos_idle', **kw): return frame(CM, CIMG, None, name, **kw)
def sombra(name='idle0', **kw): return frame(PM, PIMG, 'sombra', name, **kw)
def jefe(name='encoge1', **kw): return frame(PM, PIMG, 'jefe', name, **kw)
def prop(name, **kw): return frame(PM, PIMG, 'props', name, **kw)

def base(cx, bright=1.0, dark_edges=0.55):
    """Recorte del fondo centrado en cx (0-1) a proporción 320x150."""
    ch = round(fondo.width * H / W)
    top = max(0, (fondo.height - ch) // 2 - 60)
    left = int(cx * fondo.width - fondo.width / 2 * (W / W))
    # recorte ancho completo, desplazado según cx recortando una ventana
    win_w = int(ch * W / H)
    left = max(0, min(fondo.width - win_w, int(cx * fondo.width - win_w / 2)))
    im = fondo.crop((left, top, left + win_w, top + ch)).resize((W, H), Image.LANCZOS)
    if bright != 1.0: im = ImageEnhance.Brightness(im).enhance(bright)
    # viñeta
    vig = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(vig); d.ellipse((-70, -50, W + 70, H + 60), fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(30))
    black = Image.new('RGB', (W, H), (2, 2, 10))
    im = Image.composite(im, Image.blend(im, black, dark_edges), vig)
    return im.convert('RGBA')

def paste(im, sp, cx, suelo):
    im.alpha_composite(sp, (int(cx - sp.width / 2), int(suelo - sp.height)))

def sombra_suelo(im, cx, suelo, largo=70, alpha=150):
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    d.ellipse((cx - largo / 2, suelo - 5, cx + largo / 2, suelo + 5), fill=(4, 4, 18, alpha))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)))

SUELO = 142
panels = {}

# s1 · La nave en penumbra: Pepe entra chiquito entre bancos y cirios, vidrieras al fondo.
im = base(0.5, bright=0.82)
sombra_suelo(im, 86, SUELO, 46)
paste(im, pepe('psalmos_idle', scale=2), 86, SUELO)
panels['s1'] = im

# s2 · La sombra se despega: haz cian, Pepe mira, su sombra ya camina a su lado.
im = base(0.30, bright=0.95)
sombra_suelo(im, 128, SUELO, 90)
paste(im, pepe('psalmos_idle', scale=2), 122, SUELO)
paste(im, sombra('run1', scale=2, alpha=235), 176, SUELO)
panels['s2'] = im

# s3 · Outro: La Sombra encogiéndose dentro del haz ámbar de la vidriera.
im = base(0.74, bright=1.02)
sombra_suelo(im, 96, SUELO, 52)
paste(im, pepe('psalmos_idle', scale=2), 96, SUELO)
paste(im, jefe('encoge2', scale=1, alpha=240), 228, 132)
panels['s3'] = im

# s4 · Outro: Pepe con su sombra de vuelta a los pies y la pieza Vidriera brillando.
im = base(0.5, bright=1.12, dark_edges=0.35)
sombra_suelo(im, 160, SUELO, 96, alpha=170)
paste(im, sombra('idle0', scale=2, alpha=215), 212, SUELO)
paste(im, pepe('psalmos_idle', scale=2), 128, SUELO)
pieza = prop('pieza', scale=2)
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow); gd.ellipse((160 - 30, 2, 160 + 30, 58), fill=(255, 207, 122, 90))
im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10)))
paste(im, pieza, 160, 58)
panels['s4'] = im

os.makedirs('art/source/escenas', exist_ok=True)
for k, im in panels.items():
    im.convert('RGB').save(f'art/source/escenas/{k}-psalmos.png')
    print(k, 'ok')

# Hoja de contacto para Edgar (x3, con franja de texto simulada)
sheet = Image.new('RGB', (W * 2 + 12, (H + 34) * 2 + 12), (12, 8, 18))
for i, k in enumerate(['s1', 's2', 's3', 's4']):
    x, y = 4 + (i % 2) * (W + 4), 4 + (i // 2) * (H + 38)
    sheet.paste(panels[k].convert('RGB'), (x, y))
sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
out = os.path.expanduser('~/workspace/colores-ruidosos/psalmos/cutscenes-psalmos.png')
sheet.save(out); print(out)
