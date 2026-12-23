"""Färbt die Rohbilder von pferd.c ein und legt je Pferd 16 Bilder auf einen Bogen (4x4, Bild 15 steht).
python3 farbe.py <ordner mit 0.roh..15.roh> <ziel> <breite> <hoehe> <faktor>"""
import sys
import numpy as np
from PIL import Image
roh, ziel, B, H, F = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:6])
hexe = lambda h: (np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255) ** 2.2
# Fell, Beine, Haar, Trikot, zweite Trikotfarbe, Blesse
PFERDE = [('#8a4a22', '#23100a', '#160a07', '#f0182e', '#ffffff', 1), ('#43281a', '#1a0e09', '#0d0705', '#1f62ff', '#ffffff', 0), ('#b3702f', '#c79a62', '#f3e4c6', '#ffbe1a', '#16130c', 1),
          ('#2a2a31', '#121216', '#0a0a0d', '#f1f1f6', '#101014', 0), ('#cfa468', '#e0c396', '#fff3da', '#ff4fb4', '#ffffff', 1), ('#a7abb5', '#565a66', '#d9dce4', '#14b956', '#ffe04a', 0)]
bilder = [np.fromfile(f'{roh}/{i}.roh', np.float32).reshape(H, B, 6) for i in (range(16) if len(sys.argv) < 7 else [int(sys.argv[6])] * 1)]
for nr, (fell, bein, haar, seide, zwei, blesse) in enumerate(PFERDE):
    fell, bein, haar, seide, zwei = map(hexe, (fell, bein, haar, seide, zwei)); zellen = []
    for a in bilder:
        m, li, gl, ka, x, y = (a[..., i] for i in range(6)); da = m > 0; farbe = np.zeros((H, B, 3)); glanz = np.zeros((H, B))
        def setz(i, f, g): farbe[m == i + 1] = f if np.ndim(f) == 1 else f[m == i + 1]; glanz[m == i + 1] = g
        u = np.clip((0.78 - y) / 0.34, 0, 1)[..., None]; f = fell * (1 - u) + bein * u; f = f * (0.8 + 0.34 * np.clip((y - 0.7) / 0.8, 0, 1))[..., None]
        if nr == 5: # Apfelschimmel
            s = np.sin(x * 31 + np.sin(y * 23) * 1.7) * np.sin(y * 34 + np.sin(x * 19) * 1.9); f = f * (1 + 0.24 * np.clip(s, -0.3, 1) * (1 - u[..., 0]))[..., None]
        setz(0, f, 0.42 if nr != 4 else 0.3); setz(1, haar, 0.35); setz(2, hexe('#17130f'), 0.3)
        st = (np.floor((x * 0.9 + y * 0.45) * 9) % 2 == 0)[..., None]; setz(3, np.where(st, seide, seide * 0.86 + zwei * 0.14) if nr % 2 else np.where((np.abs((x * 0.4 - y * 0.9 + 9) % 0.27 - 0.135) < 0.03)[..., None], zwei, seide), 0.5)
        setz(4, hexe('#f3f1ea'), 0.15); setz(5, hexe('#0d0d10'), 0.9); setz(6, hexe('#c98a66'), 0.2); setz(7, seide, 0.12); setz(8, hexe('#2a140b'), 0.6); setz(9, hexe('#050304'), 2.2); setz(10, hexe('#d9c08a') if nr in (1, 3) else hexe('#3a1d10'), 0.5)
        c = farbe * li[..., None] * np.array([1.06, 1.0, 0.92]) + (glanz * gl)[..., None] * np.array([1, .95, .86]) * 0.55 + (ka * da)[..., None] * (np.array([.5, .6, 1.0]) * 0.32 * (0.25 + farbe))
        c = np.concatenate([c * da[..., None], da[..., None].astype(float)], 2).reshape(H // F, F, B // F, F, 4).mean((1, 3)); al = c[..., 3:]; c = np.clip(c[..., :3] / np.maximum(al, 1e-4), 0, 9); c = c * (1 + c * 0.12) / (1 + c * 0.35)
        zellen.append(np.concatenate([np.clip(c * 1.12, 0, 1) ** (1 / 2.2), al], 2))
    h, b = zellen[0].shape[:2]; n = 4 if len(zellen) > 1 else 1; bogen = np.zeros((h * n, b * n, 4))
    for i, z in enumerate(zellen): bogen[i // n * h:(i // n + 1) * h, i % n * b:(i % n + 1) * b] = z
    Image.fromarray((bogen * 255 + 0.5).astype(np.uint8)).save(f'{ziel}/pferd-{nr}.webp', quality=86, method=6)
