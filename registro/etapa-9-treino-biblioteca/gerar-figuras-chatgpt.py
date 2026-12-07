# Gera as figuras do Treino a partir de figuras-chatgpt/ (07/12/2026).
# Recorta a margem branca, centraliza num quadrado com folga pequena e salva dois tamanhos:
#   public/exercicios/p/<nome>.webp  figurinha (160 px)
#   public/exercicios/g/<nome>.webp  ficha (720 px)
# Uso: python3 gerar-figuras-chatgpt.py            (todas)
#      python3 gerar-figuras-chatgpt.py voador     (só as indicadas, sem regravar as outras)
import sys
from pathlib import Path
from PIL import Image, ImageChops
SRC = Path(__file__).parent / 'figuras-chatgpt'
OUT = Path(__file__).parents[2] / 'raiz-react-source' / 'public' / 'exercicios'
SIZES = {'p': (160, 80), 'g': (720, 82)}
only = set(sys.argv[1:])
for f in sorted(SRC.glob('*.webp')):
    if only and f.stem not in only:
        continue
    im = Image.open(f).convert('RGB')
    mask = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L').point(lambda v: 255 if v > 24 else 0)
    box = mask.getbbox()
    crop = im.crop(box)
    side = int(max(crop.size) * 1.06)
    sq = Image.new('RGB', (side, side), 'white')
    sq.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
    for k, (px, q) in SIZES.items():
        small = sq.resize((px, px), Image.LANCZOS)
        # Quase branco vira branco puro, para o fundo sumir certinho no cartão (claro e escuro)
        lum = small.convert('L').point(lambda v: 255 if v >= 238 else 0)
        small.paste((255, 255, 255), mask=lum)
        small.save(OUT / k / f.name, 'WEBP', quality=q, method=6)
print('ok')
