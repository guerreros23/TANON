// Sonidos sintetizados y vibración.
let ac = null; export const snd = { on: true };
try { snd.on = localStorage.getItem('vb-son') !== '0'; } catch (e) {}
export function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
function tone(f, t, d, type, v, f2) { const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v || .15, a + .015); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g); g.connect(ac.destination); o.start(a); o.stop(a + d + .05); }
function noise(t, d, v, fq) { const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fq || 900; g.gain.value = v || .2; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(ac.currentTime + t); }
const S = {
  dice: () => { for (let i = 0; i < 6; i++) noise(i * .07, .05, .35, 1500 + i * 200); },
  build: () => { noise(0, .08, .5, 600); tone(180, 0, .15, 'square', .06); noise(.16, .08, .5, 700); },
  turn: () => { tone(392, 0, .18, 'triangle', .16); tone(523, .16, .3, 'triangle', .16); },
  combat: () => { for (let i = 0; i < 4; i++) { noise(i * .19, .12, .5, 3200); tone(900 + i * 120, i * .19, .1, 'square', .04); } },
  win: () => [392, 494, 587, 784, 587, 784].forEach((f, i) => tone(f, i * .16, .4, 'triangle', .18)),
  dragon: () => { tone(120, 0, .9, 'sawtooth', .16, 45); noise(.1, .8, .4, 300); },
  event: () => { tone(220, 0, 1.2, 'sine', .2); tone(330, .05, 1.1, 'sine', .1); },
  coin: () => { tone(988, 0, .09, 'square', .05); tone(1319, .08, .2, 'square', .05); },
  tap: () => { noise(0, .03, .16, 2200); },
  bad: () => tone(200, 0, .2, 'sawtooth', .07, 120),
  fuse: () => { for (let i = 0; i < 9; i++) noise(i * .1, .11, .1 + i * .008, 5200 + (i % 3) * 500); },
  boom: () => { noise(0, .9, 1.1, 90); noise(0, .35, .8, 420); noise(0, .12, .5, 1800); tone(110, 0, .7, 'sine', .55, 32); },
  whistle: () => tone(1500, .05, .9, 'sine', .045, 520),
  thud: () => { noise(0, .3, .7, 160); tone(90, 0, .25, 'sine', .3, 40); },
};
export function play(k) { if (!snd.on || !ac || !S[k]) return; try { S[k](); } catch (e) {} }
export function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
let lock = null; export async function awake() { try { if (navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && window.VB_AWAKE) awake(); });
