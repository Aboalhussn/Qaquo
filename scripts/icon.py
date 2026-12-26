# The app's icon from the owner's picture, untouched: only the blue and the red go on past its edges. python3 icon.py picture.png <repo>
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
src, repo = sys.argv[1], sys.argv[2]; im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.float32); S = 1254
V = 1330; L = round(V * 108 / 72); cx, cy = 636, 492  # V: picture pixels in the 72dp one sees; L: the whole 108dp layer; the middle of what one sees
x0, y0 = cx - L // 2, cy - L // 2; ys, xs = np.mgrid[0:L, 0:L]; xs = xs + x0; ys = ys + y0
SL = 0.4167; up = np.maximum(0, -ys); r = 3; sx = np.where(ys < 0, xs - SL * (up + r), xs); sy = np.where(ys < 0, r, ys)  # above the picture everything goes on along the white line
blur = np.asarray(im.filter(ImageFilter.GaussianBlur(7))).astype(np.float32)
out_side = (sx < 0) | (sx > S - 1) | (sy > S - 1); X = np.clip(np.round(sx), 0, S - 1).astype(int); Y = np.clip(np.round(sy), 0, S - 1).astype(int); full = np.where((out_side)[..., None], blur[Y, X], a[Y, X])
soft = (ys < 0)[..., None]; g = np.asarray(Image.fromarray(full.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32); full = np.where(soft, g, full)
layer = Image.fromarray(np.clip(full, 0, 255).astype(np.uint8)); layer.save('layer.png'); m = (L - V) // 2; seen = layer.crop((m, m, m + V, m + V)); seen.save('seen.png')
# one colour: the dark shapes of both heads (hair, brows, beard, moustache), the band and the scarf's checks
f = a / 255; lum = f @ [0.3, 0.59, 0.11]; mx, mn = f.max(2), f.min(2); sat = (mx - mn) / (mx + 1e-6); red = (f[..., 0] > 0.55) & (f[..., 1] < 0.3) & (sat > 0.6)
yy, xx = np.mgrid[0:S, 0:S]; dark = (lum < 0.30) & (f[..., 2] < 0.42) & ~((sat > 0.75) & (f[..., 0] > 0.45)); scarf = red & (yy > 640) & (xx < 1010) & (xx > 40) & (yy < 1254); band = red & (yy > 140) & (yy < 400) & (xx > 735) & (xx < 1205) & (yy > 0.0) & ((yy > 225) | (xx < 945))
band &= ~((xx > 945) & (yy < 228 + (xx - 945) * 0.12)); mono = (dark | scarf | band).astype(np.uint8) * 255
M = Image.fromarray(mono).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(1.5)); A = Image.new('L', (L, L), 0); A.paste(M, (-x0, -y0)); W = Image.new('RGBA', (L, L), (255, 255, 255, 0)); W.putalpha(A); W.save('mono.png')
def shape(img, n, kind):
    k = img.resize((n * 4, n * 4), Image.LANCZOS).convert('RGBA'); q = Image.new('L', k.size, 0); d = ImageDraw.Draw(q); d.ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255) if kind == 'o' else d.rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), n * 4 * (0.24 if kind == 'r' else 0.42), fill=255); k.putalpha(q); return k.resize((n, n), Image.LANCZOS)
if os.path.isdir(repo):
    R = repo + '/android/res'
    for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
        os.makedirs(f'{R}/mipmap-{d}', exist_ok=True); n = int(108 * k); layer.resize((n, n), Image.LANCZOS).save(f'{R}/mipmap-{d}/ic_launcher_picture.webp', quality=92, method=6); W.resize((n, n), Image.LANCZOS).save(f'{R}/mipmap-{d}/ic_launcher_mono.webp', lossless=True)
    P = repo + '/public'; os.makedirs(P, exist_ok=True)
    seen.resize((180, 180), Image.LANCZOS).save(P + '/icon-180.png', optimize=True); shape(seen, 48, 'r').save(P + '/icon-48.png', optimize=True)
    for n in (192, 512): seen.resize((n, n), Image.LANCZOS).save(f'{P}/icon-{n}.webp', quality=90, method=6)
# a look at a home screen: a phone of 1080 pixels, icons as large as they really are there
H = Image.new('RGB', (1080, 900)); hd = ImageDraw.Draw(H)
for y in range(900): hd.line((0, y, 1080, y), fill=(24 + y // 30, 34 + y // 22, 58 + y // 12))
for i, k in enumerate('orq'): H.paste(q := shape(seen, 300, k), (45 + i * 345, 60), q)
for i, k in enumerate('orq'): H.paste(q := shape(seen, 168, k), (70 + i * 250, 520), q)
t = Image.new('RGBA', (V, V), (205, 222, 255, 255)); mk = A.crop((m, m, m + V, m + V)); t.paste((32, 58, 120, 255), (0, 0, V, V), mk); H.paste(q := shape(t, 168, 'o'), (820, 520), q); H.save('home.png')
