"""Reforça o traço das figuras antigas do Treino (cinza fino) para o peso das novas (preto).

Uso, na raiz do repositório: python3 registro/etapa-9-treino-biblioteca/reforcar-tracos.py
Precisa de pillow, numpy e opencv-python-headless. Rodar de novo não muda as já reforçadas.
Depois de rodar, troque FIG_CACHE em public/sw.js para os aparelhos baixarem as novas.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

BASE = Path('raiz-react-source/public/exercicios')


def escuro(img):
    """Parte da figurinha de 160 px com traço realmente escuro, em %."""
    a = np.asarray(img.convert('RGB')).astype(int)
    return (((a.mean(2) < 90) & (a.max(2) - a.min(2) < 40)).mean()) * 100


def reforcar(img):
    a = np.asarray(img.convert('RGB'))
    a = cv2.erode(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    f = a.astype(np.float32)
    cinza = np.clip((f.mean(2) - 120) / (244 - 120), 0, 1) * 255
    cor = np.clip((f.max(2) - f.min(2) - 25) / 40, 0, 1)[..., None]  # o vermelho fica como está
    return Image.fromarray(np.clip(f * cor + cinza[..., None] * (1 - cor), 0, 255).astype(np.uint8))


feitas = []
for p in sorted((BASE / 'p').glob('*.webp')):
    if escuro(Image.open(p)) >= 1:
        continue
    g = BASE / 'g' / p.name
    nova = reforcar(Image.open(g))
    nova.save(g, quality=82, method=6)
    nova.resize((160, 160), Image.LANCZOS).save(p, quality=85, method=6)
    feitas.append(p.stem)
print(len(feitas), ' '.join(feitas))
