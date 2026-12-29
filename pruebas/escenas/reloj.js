// Se mete en la página antes que el juego. El tiempo deja de correr solo: avanza cuando se lo piden, cuadro a cuadro.
// Así un vídeo sale fluido aunque el ordenador sea lento, y dos grabaciones de la misma escena son iguales. El sonido se graba aparte, sin tocarlo de verdad.
(() => {
  if (window.__v) return; const RT = { st: setTimeout.bind(window), mc: () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }) };
  let t = 0, id = 1, tm = [], rf = [], semilla = 12345; const D0 = 1767225600000, V = window.__v = { get t() { return t; }, errores: [], quieto: false };
  Math.random = () => { semilla = (semilla + 0x6D2B79F5) | 0; let z = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; V.semilla = n => { semilla = n; };
  window.addEventListener('error', e => V.errores.push(String(e.message))); window.addEventListener('unhandledrejection', e => V.errores.push('promesa: ' + (e.reason && e.reason.message || e.reason)));
  const cw = console.warn.bind(console); console.warn = (...a) => { V.errores.push(a.map(x => (x && x.message) || String(x)).join(' ')); cw(...a); };
  performance.now = () => t; const RD = Date; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(D0 + t); } static now() { return D0 + t; } };
  window.setTimeout = (f, ms, ...a) => { tm.push({ id: ++id, en: t + Math.max(0, +ms || 0), f, a, n: id }); return id; }; window.setInterval = (f, ms, ...a) => { tm.push({ id: ++id, en: t + Math.max(4, +ms || 0), cada: Math.max(4, +ms || 0), f, a, n: id }); return id; };
  window.clearTimeout = window.clearInterval = i => { tm = tm.filter(q => q.id !== i); }; window.requestIdleCallback = f => window.setTimeout(() => f({ timeRemaining: () => 20, didTimeout: false }), 1);
  window.requestAnimationFrame = f => { rf.push({ id: ++id, f }); return id; }; window.cancelAnimationFrame = i => { rf = rf.filter(q => q.id !== i); };
  let vivas = []; const nace = new WeakMap(), hecha = new WeakSet(), an = Element.prototype.animate; Element.prototype.animate = function (...a) { const x = an.apply(this, a), o = a[1] || 0; if (!document.getAnimations) { x.__fin = typeof o === 'number' ? o : (o.delay || 0) + (o.duration || 0) * (o.iterations || 1) + (o.endDelay || 0); vivas.push(x); } try { x.pause(); x.currentTime = 0; } catch (e) {} nace.set(x, t); return x; };
  const anima = () => // en Chromium 63 no se pueden listar las animaciones: se apuntan al nacer
    { (document.getAnimations ? document.getAnimations() : (vivas = vivas.filter(a => !hecha.has(a) && a.playState !== 'idle'))).forEach(a => { if (hecha.has(a)) return; if (!nace.has(a)) { nace.set(a, t); try { a.pause(); } catch (e) {} } const k = t - nace.get(a), fin = a.__fin !== undefined ? a.__fin : a.effect ? a.effect.getComputedTiming().endTime : 0; if (k >= fin) { hecha.add(a); try { a.finish(); } catch (e) {} const f = a.onfinish; if (f) { a.onfinish = null; f.call(a); } } else a.currentTime = k; }); };
  const corre = q => { try { q.f(...(q.a || [])); } catch (e) { V.errores.push(String(e.stack || e)); } };
  V.paso = async ms => { // avanza el tiempo: primero lo que tocaba a cada hora y luego un cuadro
    const hasta = t + ms; for (let n = 0; n < 5000; n++) { let q = null; tm.forEach(x => { if (x.en <= hasta && (!q || x.en < q.en || (x.en === q.en && x.n < q.n))) q = x; }); if (!q) break; t = Math.max(t, q.en); if (q.cada) { q.en += q.cada; q.n = ++id; } else tm = tm.filter(x => x !== q); corre(q); await RT.mc(); }
    t = hasta; anima(); await RT.mc(); const l = rf; rf = []; l.forEach(q => { try { q.f(t); } catch (e) { V.errores.push(String(e.stack || e)); } }); await RT.mc(); anima();
  };
  V.sigue = async (ms, real) => { for (let i = 0; i < ms; i += 32) { await V.paso(32); if (real) await new Promise(r => RT.st(r, real)); } }; // real: deja además un respiro de verdad, para que se abran las imágenes
  V.hasta = async (fn, max) => { for (let i = 0; i < (max || 60000); i += 32) { if (fn()) return true; await V.paso(32); if (i % 160 === 0) await new Promise(r => RT.st(r, 4)); } return false; };
  const OAC = window.OfflineAudioContext; let ac = null, t0 = 0; window.AudioContext = function () { const c = ac = new OAC(2, 44100 * (window.__segundos || 100), 44100); t0 = t; Object.defineProperty(c, 'currentTime', { get: () => (t - t0) / 1000 }); Object.defineProperty(c, 'state', { get: () => 'running' }); c.resume = c.suspend = () => Promise.resolve(); return c; };
  V.sonido = async (a, b) => { // lo que ha sonado entre dos momentos, en wav
    if (!ac) return ''; delete ac.currentTime; const r = await ac.startRendering(), i0 = Math.max(0, Math.round((a - t0) * 44.1)), n = Math.round((b - a) * 44.1), L = r.getChannelData(0), R = r.getChannelData(1), o = new DataView(new ArrayBuffer(44 + n * 4)), w = (p, s) => { for (let i = 0; i < 4; i++) o.setUint8(p + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); o.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 2, true); o.setUint32(24, 44100, true); o.setUint32(28, 176400, true); o.setUint16(32, 4, true); o.setUint16(34, 16, true); w(36, 'data'); o.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) [L, R].forEach((x, k) => o.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, x[i0 + i] || 0)) * 32767, true)); const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s);
  };
})();
