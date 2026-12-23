# Zajszűrés laponként, szegélykiterjesztés, négyzetgyökös 8 bites kódolás
import sys, json, io, base64, numpy as np
from PIL import Image
d, W, H, ki = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
R = np.fromfile(d + '/ki.bin', np.float32).reshape(H, W, 4)
out = np.zeros((2, H, W), np.float32)
def szur(a, erő, kör):
    p = np.pad(a, 1, mode='edge')   # kiugró pontok: 3×3 medián
    a = np.median([p[i:i+a.shape[0], j:j+a.shape[1]] for i in range(3) for j in range(3)], axis=0)
    for k in range(kör):
        L = 1 << k; p = np.pad(a, 2 * L, mode='edge'); s = np.zeros_like(a); w = np.zeros_like(a)
        for i, gi in zip(range(-2, 3), (1, 4, 6, 4, 1)):
            for j, gj in zip(range(-2, 3), (1, 4, 6, 4, 1)):
                q = p[2*L+i*L:2*L+i*L+a.shape[0], 2*L+j*L:2*L+j*L+a.shape[1]]
                g = gi * gj * np.exp(-((q - a) / (erő * np.maximum(a, q) + .02)) ** 2); s += g * q; w += g
        a = s / w
    return a
def nagyit(a, h, w):
    y = np.linspace(0, a.shape[0] - 1, h); x = np.linspace(0, a.shape[1] - 1, w)
    i = np.minimum(y.astype(int), a.shape[0] - 2); j = np.minimum(x.astype(int), a.shape[1] - 2)
    v = (y - i)[:, None]; u = (x - j)[None]
    return (a[i][:, j] * (1-v) + a[i+1][:, j] * v) * (1-u) + (a[i][:, j+1] * (1-v) + a[i+1][:, j+1] * v) * u
for x, y, w, h, k in json.load(open(d + '/k.json')):
    c = R[y:y+h, x:x+w]
    if k: A = np.full((h, w), 2.3, np.float32); S = np.full((h, w), .22, np.float32)   # semleges fény
    else:
        f = c[:max(2, (h+1)//2), :max(2, (w+1)//2)]
        A = nagyit(szur(f[..., 2], .22, 3), h, w); S = c[..., 1] + nagyit(szur(f[..., 3], .28, 3), h, w)
    for n, m in enumerate((A, S)):
        out[n, y-2:y+h+2, x-2:x+w+2] = np.pad(m, 2, mode='edge')
r = {'w': W, 'h': H}
rng = np.random.default_rng(1)
for n, nev in enumerate(('altalanos', 'spot')):
    v = out[n]; nz = v[v > 0]; mx = float(np.percentile(nz, 99.9)); print(nev, 'max', mx, 'medián', float(np.median(nz)))
    e = np.sqrt(np.clip(v / mx, 0, 1)) * 255 + rng.random(v.shape) - .5
    b = io.BytesIO(); Image.fromarray(np.clip(np.round(e), 0, 255).astype(np.uint8)).convert('RGB').save(b, 'WEBP', quality=90, method=6)
    r[nev] = {'max': mx, 'kep': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()}; print(len(b.getvalue()) // 1024, 'KB')
    Image.fromarray(np.clip(np.round(e), 0, 255).astype(np.uint8)).save(f'{d}/{nev}.png')
json.dump(r, open(ki, 'w'))
