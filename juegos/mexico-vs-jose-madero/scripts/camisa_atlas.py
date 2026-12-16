#!/usr/bin/env python3
"""Atlas de la Camisa de fuerza (Padre Nuestro): tira nb3 sobre magenta -> camisa-atlas.js.
Frames: walk0-3 (tumbo), grab0 (captura), ko0 (aturdida sentada). Altura destino 46 px."""
import base64, io, json
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
img = Image.open(ROOT/"art/source/psalmos/camisa-nb3.png").convert("RGB")
a = np.asarray(img).astype(np.int16)
key = np.minimum(a[...,0], a[...,2]) - a[...,1]
alpha = np.where(key < 70, 255, 0).astype(np.uint8)  # fondo magenta con ruido: umbral duro
rgba = np.dstack([a.astype(np.uint8), alpha]); rgba[alpha==0]=0
im = Image.fromarray(rgba, "RGBA")
# La tira trae 6 frames en sextos iguales (el pelo se solapa entre celdas).
groups = [(round(i*im.width/6), round((i+1)*im.width/6)) for i in range(6)]
names = ["walk0","walk1","walk2","walk3","grab0","ko0"]
frames, boxes = {}, []
for (x0,x1), name in zip(groups, names):
    crop = im.crop((x0,0,x1,im.height))
    bb = crop.getbbox(); crop = crop.crop(bb)
    h = 46 if name != "ko0" else 34
    w = max(1, round(crop.width*h/crop.height))
    crop = crop.resize((w,h), Image.NEAREST)
    boxes.append((name,crop))
W = sum(c.width for _,c in boxes) + 2*len(boxes); H = max(c.height for _,c in boxes)
sheet = Image.new("RGBA",(W,H),(0,0,0,0)); x=0
for name,c in boxes:
    y = H-c.height
    sheet.paste(c,(x,y),c)
    frames[name]={"x":x,"y":y,"w":c.width,"h":c.height,"ax":c.width//2,"ay":c.height}
    x += c.width+2
meta={"frames":frames,"anims":{"walk":["walk0","walk1","walk2","walk3"],"grab":["grab0"],"ko":["ko0"]}}
buf=io.BytesIO(); sheet.save(buf,"PNG",optimize=True)
b64=base64.b64encode(buf.getvalue()).decode()
out=("// Camisa de fuerza «Padre Nuestro» (nb3, art/source/psalmos/camisa-nb3.png,\n"
     "// scripts/camisa_atlas.py): tumbo x4, captura y aturdida.\n"
     f"export const CAMISA_META = {json.dumps(meta)};\n"
     f"export const CAMISA_PNG = 'data:image/png;base64,{b64}';\n")
(ROOT/"src/data/camisa-atlas.js").write_text(out)
print("sheet",sheet.size,"bytes",len(buf.getvalue()))
