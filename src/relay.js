// Camino de reserva: cliente MQTT mínimo sobre WebSocket, para móviles que no pueden hablar directamente con la tele.
// Usa servidores públicos gratuitos (el usuario "public" es el de acceso libre del propio servicio). Lo que viaja va cifrado con una clave sacada del código de la mesa.
import { gcm } from '@noble/ciphers/aes.js';
import { sha256 } from '@noble/hashes/sha2.js';
export const BROKERS = () => window.VB_RELAYS || ['wss://public:public@public.cloud.shiftr.io/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); };
function packet(type, head, body) {
  let n = head.length + (body ? body.length : 0); const len = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
  const o = new Uint8Array(1 + len.length + head.length + (body ? body.length : 0)); o[0] = type; o.set(len, 1); o.set(head, 1 + len.length); if (body) o.set(body, 1 + len.length + head.length); return o;
}
export async function secrets(code) {
  // Sin https el navegador no presta su cifrado. Se hace el mismo con una librería, y los dos se entienden
  const S = window.crypto && window.crypto.subtle, txt = t => enc.encode('tanon|' + t + '|' + code), h = async t => (S ? new Uint8Array(await S.digest('SHA-256', txt(t))) : sha256(txt(t)));
  const id = Array.from((await h('sala')).slice(0, 9)).map(b => b.toString(16).padStart(2, '0')).join(''), raw = await h('clave'), key = S && await S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const shut = async (iv, b) => (S ? new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, b)) : gcm(raw, iv).encrypt(b)), unshut = async (iv, b) => (S ? new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv }, key, b)) : gcm(raw, iv).decrypt(b));
  return { id, async lock(m) { const iv = window.crypto.getRandomValues(new Uint8Array(12)), c = await shut(iv, enc.encode(JSON.stringify(m))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; },
    async open(b) { return JSON.parse(dec.decode(await unshut(b.slice(0, 12), b.slice(12)))); } };
}
// Conexión con un servidor. on: { open(), msg(bytes), close() }
export function mqtt(url, topic, on) {
  const au = url.match(/\/\/([^:@/]+):([^@/]+)@/), addr = au ? url.replace(au[1] + ':' + au[2] + '@', '') : url;
  let ws, up = false, dead = false, buf = new Uint8Array(0), iv = 0, tm = 0;
  const end = () => { if (dead) return; dead = true; clearInterval(iv); clearTimeout(tm); try { ws.close(); } catch (e) {} on.close(); };
  try { ws = new WebSocket(addr, 'mqtt'); } catch (e) { setTimeout(end, 0); return { send() {}, close() {}, up: () => false }; }
  ws.binaryType = 'arraybuffer'; tm = setTimeout(() => { if (!up) end(); }, 9000);
  const put = p => { if (ws.readyState === 1) ws.send(p); };
  ws.onopen = () => put(packet(0x10, str('MQTT').concat([4, au ? 0xC2 : 2, 0, 60], str('tn' + Math.random().toString(36).slice(2, 14)), au ? str(au[1]).concat(str(au[2])) : [])));
  ws.onclose = end; ws.onerror = end;
  ws.onmessage = e => {
    const a = new Uint8Array(e.data), j = new Uint8Array(buf.length + a.length); j.set(buf); j.set(a, buf.length); buf = j;
    for (;;) {
      if (buf.length < 2) return; let n = 0, m = 1, i = 1, d; do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * m; m *= 128; } while (d & 128);
      if (buf.length < i + n) return; const t = buf[0] >> 4, q = (buf[0] >> 1) & 3, p = buf.slice(i, i + n); buf = buf.slice(i + n);
      if (t === 2) { if (p[1]) return end(); put(packet(0x82, [0, 1].concat(str(topic), [0]))); }
      if (t === 9) { up = true; clearTimeout(tm); iv = setInterval(() => put(new Uint8Array([0xC0, 0])), 25000); on.open(); }
      if (t === 3) on.msg(p.slice(2 + (p[0] << 8 | p[1]) + (q ? 2 : 0)));
    }
  };
  return { send: (tp, bytes) => { if (up) put(packet(0x30, str(tp), bytes)); }, close: () => { dead = true; clearInterval(iv); clearTimeout(tm); try { ws.close(); } catch (e) {} }, up: () => up && !dead };
}
