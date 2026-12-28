# Efectos hechos a partir de las muestras (dragón, cañonazo, espadas, oveja, trueno, mecha, fuego, aplausos y papel).
# Uso: python3 efectos.py, después de muestras.py
import os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from muestras import carga, BAJ, SAL, SR, ID, ME
R = np.random.default_rng(7)
T = lambda s: np.arange(int(s * SR)) / SR
def fil(x, k, f, n=2): return sosfilt(butter(n, np.array(f) / (SR / 2), k, output='sos'), x)
def reso(x, f, q): # resonancia de dos polos (formante); f puede cambiar con el tiempo
    f = np.broadcast_to(np.asarray(f, float), x.shape); r = np.exp(-np.pi * f / q / SR); a1 = 2 * r * np.cos(2 * np.pi * f / SR); a2 = -r * r; g = (1 - r * r) * .5; y = np.zeros(len(x)); y1 = y2 = 0.
    for i in range(len(x)): y0 = g[i] * x[i] + a1[i] * y1 + a2[i] * y2; y[i] = y0; y2 = y1; y1 = y0
    return y
def vel(x, r, n): # lee x a velocidad variable, en bucle si hace falta
    p = np.cumsum(np.broadcast_to(r, n)) % (len(x) - 2); i = p.astype(int); f = p - i; return x[i] * (1 - f) + x[i + 1] * f
def lento(n, hz): z = np.interp(np.arange(n), np.arange(0, n + SR / hz * 2, SR / hz), R.normal(size=int(np.ceil((n + SR / hz * 2) / (SR / hz)))))[:n]; return z / np.abs(z).max()
def sala(x, s=.9, m=.3, lp=3500): n = int(s * 1.2 * SR); h = fil(R.normal(size=n) * np.exp(-6.9 * np.arange(n) / SR / s), 'low', lp); h /= np.sqrt((h ** 2).sum()); return np.concatenate([x, np.zeros(n)]) + m * fftconvolve(np.concatenate([x, np.zeros(n)]), h)[:len(x) + n]
def env(t, a, d, s=1): return np.clip(t / a, 0, 1) * np.exp(-np.clip(t - s, 0, None) / d)
def pon(k, x, dur, cola=.25, q=6, pico=.9):
    x = x[:int(dur * SR)].copy(); x -= x.mean(); c = int(cola * SR); x[-c:] *= np.cos(np.linspace(0, np.pi / 2, c)) ** 2; x *= pico / np.abs(x).max(); out = os.path.join(SAL, k + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'libmp3lame', '-q:a', str(q), '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', out], input=x.astype(np.float32).tobytes(), check=True); print(f'{k:9s} {len(x) / SR:4.2f}s {os.path.getsize(out) / 1024:5.1f} KB'); np.save(os.path.join(BAJ, 'fx_' + k + '.npy'), x)
# Dragón: un trombón muy grave, áspero, con garganta (tres resonancias que se van cerrando) y mucho aire
buz = np.load(os.path.join(BAJ, 'rugido2.npy')); buz = buz[int(.25 * SR):int(2.2 * SR)]; t = T(2.0); n = len(t)
alt = np.interp(t, [0, .22, .6, 1.3, 2], [.50, .92, .84, .62, .40]) * (1 + .03 * lento(n, 24)); a = vel(buz / np.abs(buz).max(), alt, n) + .8 * vel(buz / np.abs(buz).max(), alt * 1.507, n)
gar = 1 + .75 * np.sign(np.sin(2 * np.pi * np.cumsum(31 + 6 * lento(n, 9)) / SR)) * (.6 + .4 * lento(n, 30)); a = np.tanh(a * 3.2) * gar; r = fil(R.normal(size=n), 'band', [180, 3200]) * gar * .5; m = a + r; ab = np.interp(t, [0, .25, .7, 2], [.75, 1.25, 1.0, .62])
y = 1.0 * reso(m, 340 * ab, 4) + 1.0 * reso(m, 820 * ab, 5) + .55 * reso(m, 1650 * ab, 6) + .22 * reso(m, 2900 * ab, 7) + .35 * fil(a, 'low', 160); y *= np.interp(t, [0, .10, .28, .75, 1.35, 2], [0, .55, 1, .85, .42, 0]); pon('rugido', np.tanh(sala(y / np.abs(y).max(), 1.1, .35) * 1.6), 2.7, .8, 5)
# Cañonazo: el bombo grande más lento, un soplido de pólvora que se apaga y un golpe muy grave
bom = carga(ME + 'Bass Drum 1/BDrumNew_hit_v7_rr1_Sum.wav'); bom = bom[int(np.argmax(np.abs(bom) > .02 * np.abs(bom).max())):]; t = T(2.0); n = len(t); b = vel(bom, .78, n); b /= np.abs(b).max(); w = R.normal(size=n); pol = np.zeros(n)
for f0, d, g in [(5200, .035, .9), (1900, .10, .9), (700, .22, 1.0), (260, .45, 1.1)]: z = fil(w, 'low', f0); pol += g * z / z.std() * .3 * np.exp(-t / d)
sub = np.sin(2 * np.pi * np.cumsum(34 + 62 * np.exp(-t / .07)) / SR) * np.exp(-t / .28); cr = (R.random(n) < 14 / SR) * R.normal(size=n); cr = fil(np.convolve(cr, np.exp(-np.arange(300) / 60))[:n], 'high', 900) * np.exp(-t / .5) * 2.0; pon('canon', np.tanh(sala(1.0 * b + .85 * pol + .9 * sub + .3 * cr, 1.3, .4, 1800) * 1.5), 2.6, 1.0, 5)
# Espadas: el yunque agudo y corto con parciales de hoja y el roce del filo
yun = carga(ID + 'Anvil/Anvil_Hit2_v3_rr1_Mid.wav'); yun = yun[int(np.argmax(np.abs(yun) > .03 * np.abs(yun).max())):]
for k, v, base in [('espada1', 1.55, 2150), ('espada2', 1.9, 2700), ('espada3', 1.32, 1830)]:
    t = T(.8); n = len(t); y = vel(yun, v, n); y = y / np.abs(y).max() * np.exp(-t / .13); p = np.zeros(n)
    for j, q in enumerate([1, 1.47, 2.09, 2.56, 3.18, 3.93, 4.7]): p += np.sin(2 * np.pi * base * q * (1 + R.normal() * .012) * t + R.random() * 6) * np.exp(-t / (.26 / (1 + .35 * j))) / (1 + .45 * j)
    ro = fil(R.normal(size=n), 'band', [3000, 9500]) * (np.exp(-t / .012) + .22 * np.exp(-((t - .05) / .035) ** 2)); pon(k, sala(.75 * y + .20 * p + .5 * ro, .5, .12, 6000), .8, .35)
# Oveja: voz nasal que tiembla
for k, f0, d in [('oveja1', 262, .85), ('oveja2', 222, .7)]:
    t = T(d); n = len(t); tr = np.sin(2 * np.pi * 9.5 * t - .8); f = f0 * np.interp(t, [0, .08, .5, d], [.92, 1.04, 1.0, .9]) * (1 + .035 * tr); ph = np.cumsum(f) / SR; g = 2 * (ph % 1) - 1; g = np.diff(np.concatenate([[0], np.where(ph % 1 < .62, np.sin(np.pi * (ph % 1) / .62) ** 2, 0)])) * 9 + .02 * R.normal(size=n) + .06 * g
    y = reso(g, 690, 7) + .9 * reso(g, 1780, 10) + .55 * reso(g, 2650, 11) + .2 * reso(g, 3700, 10) + .10 * reso(g, 270, 4); y *= (1 + .55 * tr) * np.interp(t, [0, .05, .12, d * .6, d], [0, .8, 1, .8, 0]); pon(k, sala(y / np.abs(y).max(), .35, .10), d + .25, .2)
# Trueno
t = T(3.0); n = len(t); w = R.normal(size=n); g = np.zeros(n)
for a, d, h in [(0, .05, 1), (.09, .09, .8), (.23, .25, 1), (.55, .5, .8), (1.15, .7, .55)]: g += h * np.where(t > a, np.clip((t - a) / .015, 0, 1) * np.exp(-(t - a) / d), 0)
g *= .65 + .5 * lento(n, 17); z = fil(w, 'low', 190, 2); z2 = fil(w, 'band', [180, 1400]); pon('trueno', np.tanh(sala(z / z.std() * .5 * g + z2 / z2.std() * .26 * g * np.exp(-t / .8), 1.8, .35, 900) * 1.4), 3.0, 1.2)
# Mecha y fuego: siseo y chasquidos
for k, d, hz, lp in [('mecha', 1.0, 90, 2600), ('fuego', 1.6, 26, 500)]:
    t = T(d); n = len(t); w = R.normal(size=n); s = fil(w, 'high', lp) * (.5 + .3 * lento(n, 30)) if k == 'mecha' else fil(w, 'band', [120, 900]) * (.6 + .5 * lento(n, 11)) * 3.2; c = (R.random(n) < hz / SR) * R.exponential(size=n) * np.sign(R.normal(size=n)); c = fil(np.convolve(c, np.exp(-np.arange(500) / R.integers(30, 70)))[:n], 'high', 1200); y = np.tanh(s * .35 + c * (1.1 if k == 'mecha' else .55)); pon(k, y * np.interp(t, [0, .06, d - .2, d], [0, 1, 1, .2]) * (np.linspace(.5, 1.2, n) if k == 'mecha' else 1), d, .12 if k == 'mecha' else .5)
# Aplausos de una sala con poca gente, y vítores no: solo palmas
cl = [carga(ID + f'Claps/{x}.wav') for x in ('Clap_rr1', 'Clap_rr2', 'Clap_rr3', 'Clap_rr4', 'Clap_rr5', 'Clap_rr6')]; cl = [c[int(np.argmax(np.abs(c) > .05 * np.abs(c).max())):][:int(.25 * SR)] / np.abs(c).max() for c in cl]; y = np.zeros(int(3.4 * SR))
for g in range(9):
    p, per, v, vol = R.random() * .25, .19 + R.random() * .10, .82 + R.random() * .4, .4 + .6 * R.random()
    while p < 2.7: c = cl[R.integers(6)]; c = vel(c, v * (1 + R.normal() * .02), int(.2 * SR / v)); i = int(p * SR); y[i:i + len(c)] += c * vol * (.8 + .4 * R.random()) * np.exp(-np.arange(len(c)) / 2600); p += per * (1 + R.normal() * .09)
pon('aplauso', np.tanh(sala(y / np.abs(y).max() * 1.6 * np.interp(np.arange(len(y)) / SR, [0, .2, 1.4, 2.8], [.4, 1, .85, .12]), .7, .22, 5000)), 3.0, .6)
# Papel de una carta
t = T(.34); n = len(t); w = R.normal(size=n); pon('papel', fil(w, 'band', [1500, 8000]) * (np.exp(-((t - .09) / .045) ** 2) + .55 * np.exp(-((t - .21) / .035) ** 2)) * (.7 + .5 * lento(n, 90)), .34, .08)
print('total', sum(os.path.getsize(os.path.join(SAL, f)) for f in os.listdir(SAL)) // 1024, 'KB')
