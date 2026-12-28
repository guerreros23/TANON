# Prepara las muestras de los instrumentos y golpes del juego: baja las grabaciones, las recorta, las afina y las comprime.
# Son de Versilian Studios (VCSL y VSCO 2 Community Edition), de dominio público (CC0): https://github.com/sgossner/VCSL
# Uso: python3 muestras.py   ->  ../sonidos/*.mp3 y ../sonidos/notas.json
import json, os, subprocess, sys, urllib.parse
import numpy as np
V = 'https://raw.githubusercontent.com/sgossner/VCSL/master/'; O = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'
AQUI = os.path.dirname(os.path.abspath(__file__)); BAJ = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'tanon-muestras'); SAL = os.path.join(AQUI, '..', 'sonidos'); SR = 44100
CC, ZI, ED, ID, ME = [V + x for x in ('Chordophones/Composite Chordophones/', 'Chordophones/Zithers/', 'Aerophones/Edge-blown Aerophones/', 'Idiophones/Struck Idiophones/', 'Membranophones/Struck Membranophones/')]
L = []
def ins(k, base, notas, dur, umbral=.03, cola=.35, q=6): # instrumento afinado: una muestra cada pocas notas
    for n in notas: L.append(dict(k=k + '_' + n.replace('#', 's'), url=base.replace('@', n), dur=dur, umbral=umbral, cola=cola, tono=n, q=q))
def gol(k, url, dur, umbral=.03, cola=.12, q=6, **o): L.append(dict(k=k, url=url, dur=dur, umbral=umbral, cola=cola, tono=None, q=q, **o)) # golpe suelto
ins('arpa', CC + 'Folk Harp/EWHarp_Normal_@_v2_RR1.wav', ['D1', 'G#1', 'C2', 'E2', 'G#2', 'C3', 'E3', 'G#3', 'C4', 'E4'], 2.6, cola=1.1)
ins('flauta', ED + 'Baroque Tenor Recorder/Sustain/TenRecorder_Sus_@_rr1_Main.wav', ['D3', 'F#3', 'A#3', 'D4', 'F#4', 'G#4'], 2.6, umbral=.25)
ins('pito', ED + 'Baroque Alto Recorder/Sustain/AltRecorder_Sus_@_rr1_Main.wav', ['F3', 'A#3', 'D4', 'F#4', 'A#4', 'D5'], 1.0, umbral=.14, cola=.2)
ins('laud', CC + 'Strumstick/Finger/Strumstick_Finger_Str@.wav', ['1_Main_D2_vl2_rr1', '1_Main_G2_vl2_rr1', '2_Main_B2_vl2_rr1', '3_Main_E3_vl2_rr1', '3_Main_A3_vl2_rr1', '3_Main_D4_vl2_rr1', '3_Main_F#4_vl2_rr1'], 1.5, cola=.8)
ins('chelo', O + 'Strings/Cello Section/susvib/susvib_@_v1_1.wav', ['D2', 'G1', 'A2'], 4.2, umbral=.2, cola=1.0)
ins('golpe', O + 'Strings/Cello Section/spic/spic_@_v2_RR1.wav', ['D2', 'A2', 'F2', 'C3'], .55, umbral=.05, cola=.2)
ins('trompa', O + 'Brass/F Horn/sus/MOHorn_sus_@_v3_1.wav', ['D2', 'A2', 'C3'], 2.0, umbral=.1, cola=.5)
ins('clarin', O + 'Brass/Trumpet/sus/Sum_SHTrumpet_sus_@_v3_rr1.wav', ['A#3', 'D4', 'F4', 'A4'], 1.7, umbral=.1, cola=.5)
F = ME + 'Frame Drum/HDrum'
gol('marco', F + 'L_Hit_v2_rr1_Sum.wav', 1.1, cola=.6); gol('marco2', F + 'L_Hit_v3_rr1_Sum.wav', 1.1, cola=.6); gol('sordo', F + 'L_HitMuted_v2_rr1_Sum.wav', .4); gol('pande', F + 'S_Hit_v2_rr1_Sum.wav', .6, cola=.3); gol('mano', F + 'S_Hand_v1_rr1_Sum.wav', .5, cola=.3)
gol('sonaja', ID + 'Tambourine 1/Tamb1_Hit_v1_rr1_Mid.wav', .45, cola=.25); gol('sonaja2', ID + 'Tambourine 1/Tamb1_Shake_rr1_Mid.wav', .3); gol('palmas', ID + 'Claps/Clap_rr1.wav', .3); gol('palmas2', ID + 'Claps/Clap_rr3.wav', .3)
gol('bombo', ME + 'Bass Drum 1/BDrumNew_hit_v5_rr1_Sum.wav', 1.5, cola=.8); gol('bombo2', ME + 'Bass Drum 1/BDrumNew_hit_v7_rr1_Sum.wav', 2.2, cola=1.2)
C = ME + 'Snare Drum, Rope Tension/Low/RopeSnare_low_sn_Main_'; gol('caja', C + 'vl2_rr1.wav', .45, cola=.25); gol('caja2', C + 'vl3_rr1.wav', .5, cola=.3)
gol('redoble', ME + 'Timpani 1/Roll/Timpani3_Roll_v5_rr1_Sum.wav', 2.6, cola=.5); gol('timbal', ME + 'Timpani 1/Hit/Timpani2_Hit_v4_rr1_Sum.wav', 1.8, cola=1.0, afina=1)
gol('plato', ID + 'Suspended Cymbal 1/susCymb1_hit_f1.wav', 2.2, cola=1.6, q=6); gol('platos', ID + 'Clash Cymbals 1/cymbal_crash1_short1.wav', .8, cola=.4); gol('sube', ID + 'Suspended Cymbal 1/susCymb1_cresc_1.5s.wav', 2.6, cola=.9, umbral=.01, q=7)
gol('yunque', ID + 'Anvil/Anvil_Hit1_v2_rr1_Mid.wav', .9, cola=.6); gol('yunque2', ID + 'Anvil/Anvil_Hit2_v3_rr1_Mid.wav', .9, cola=.6)
gol('magia', ID + 'Bell Tree/Stroke/BellTree_Stroke_3_Mid.wav', 2.2, cola=1.2); gol('brillo', ID + 'Mark Trees/Legacy/windchimes_fastAsc1.wav', 2.2, cola=1.1)
gol('campana', ID + 'Hand Bells, Nepalese/HB_1.wav', 2.6, cola=1.8); gol('gong', ID + 'Gong 1/gong_mf.wav', 3.2, cola=2.2); gol('crotalo', ID + 'Finger Cymbals/Fing_Cymb.wav', 1.0, cola=.8)
W = ID + 'Woodblock/wood_click'; gol('taco1', W + '_f_rr1.wav', .16, cola=.1); gol('taco2', W + '_mp.wav', .16, cola=.1); gol('taco3', W + '2_mp.wav', .16, cola=.1); gol('taco4', W + '3_vl2.wav', .16, cola=.1)
gol('rugido1', O + 'Brass/OldTrombone/Fall/Trombone_Fall_D2_1.wav', 3.0, crudo=1); gol('rugido2', O + 'Brass/OldTrombone/Buzz/Trombone_Buzz_F1_v2_1.wav', 3.0, crudo=1)
NOTA = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def carga(url):
    f = os.path.join(BAJ, urllib.parse.quote(url.split('.com/')[1], safe='')); os.makedirs(BAJ, exist_ok=True)
    if not os.path.exists(f): subprocess.run(['curl', '-sSf', '--retry', '3', '-o', f + '.p', 'https://' + urllib.parse.quote(url[8:])], check=True); os.rename(f + '.p', f)
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout, np.float32).astype(np.float64)
def tono(x, cerca=None): # frecuencia por autocorrelación, en semitonos (69 = 440 Hz)
    a = x[int(.12 * SR):int(1.1 * SR)]; a = a - a.mean(); n = 1 << int(np.ceil(np.log2(len(a) * 2))); S = np.abs(np.fft.rfft(a * np.hanning(len(a)), n)) ** 2; r = np.fft.irfft(S); r /= r[0]; lo, hi = int(SR / 1600), int(SR / 45)
    if cerca: f = 440 * 2 ** ((cerca - 69) / 12); lo, hi = int(SR / f / 1.06), int(SR / f * 1.06) + 2
    i = lo + int(np.argmax(r[lo:hi])); y0, y1, y2 = r[i - 1], r[i], r[i + 1]; p = i + .5 * (y0 - y2) / (y0 - 2 * y1 + y2); return 69 + 12 * np.log2(SR / p / 440), y1
if __name__ == '__main__':
    os.makedirs(SAL, exist_ok=True); [os.remove(os.path.join(SAL, f)) for f in os.listdir(SAL) if f.endswith('.mp3')]; meta = {}; peso = 0
    for m in L:
        x = carga(m['url']); x = x - x.mean(); pk = np.abs(x).max(); env = np.convolve(np.abs(x), np.ones(132) / 132, 'same'); i = int(np.argmax(env > m['umbral'] * env.max())); i = max(0, i - int(.004 * SR)); x = x[i:i + int(m['dur'] * SR)].copy(); f = int(.003 * SR); x[:f] *= np.linspace(0, 1, f); c = min(len(x), int(m['cola'] * SR)); x[-c:] *= np.cos(np.linspace(0, np.pi / 2, c)) ** 2
        t = None
        if m.get('crudo'): np.save(os.path.join(BAJ, m['k'] + '.npy'), x); print(m['k'], len(x) / SR, 'crudo', tono(x)); continue
        if m['tono']:
            n = m['tono'].split('_')[2] if '_' in m['tono'] else m['tono']; esp = 12 * (int(n[-1]) + 2) + NOTA[n[:-1]]; t, cl = tono(x, esp); k = m['k'].split('_')[0]; m['k'] = k + str(esp); v = np.sqrt((x[:int(.6 * SR)] ** 2).mean()); x *= .16 / v
        elif m.get('afina'): t, cl = tono(x); esp = t
        if np.abs(x).max() > .95 or not m['tono']: x *= .9 / np.abs(x).max()
        out = os.path.join(SAL, m['k'] + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-c:a', 'libmp3lame', '-q:a', str(m['q']), '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', out], input=x.astype(np.float32).tobytes(), check=True); b = os.path.getsize(out); peso += b
        if t is not None: meta[m['k']] = round(float(t), 2)
        print(f"{m['k']:10s} {len(x) / SR:4.2f}s {b / 1024:5.1f} KB", f"tono {t:6.2f} (esperado {esp:.2f}, claridad {cl:.2f})" if t is not None else '', f"pico {np.abs(x).max():.2f}")
    json.dump(meta, open(os.path.join(SAL, 'notas.json'), 'w'), separators=(',', ':')); print('total', peso // 1024, 'KB', len(meta), 'afinadas')
