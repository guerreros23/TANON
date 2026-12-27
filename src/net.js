// Mesa (tele) y mandos (móviles). Primero intentan hablar directamente (PeerJS); si la red no deja, van por un servidor intermedio.
import Peer from 'peerjs';
import { BROKERS, mqtt, secrets } from './relay.js';
const PRE = 'tanon-es-';
const opts = () => (window.VB_PEER ? Object.assign({ debug: 0 }, window.VB_PEER) : { debug: 0 });
export const newCode = () => { const A = 'BCDFGHJKLMNPRSTVXZ'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; };

export function openTable(code, h) { // h: status(k), msg(conn,msg), gone(conn), info(), rival(m), cede(), force
  let peer = null, dead = false, tries = 0, sp = 'wait'; const conns = [], links = [];
  const relayUp = () => links.some(l => l.up()), tell = () => { if (!dead) h.status(sp === 'ok' || relayUp() ? 'ok' : sp); };
  const got = (c, m) => { c.seen = Date.now(); if (!m || typeof m !== 'object') return; if (m.t === 'ping') return put(c, { t: c.uid ? 'pong' : 'quien' }); h.msg(c, m); }; // si la tele se recargó, no conoce a ese móvil y le pide que se presente
  const put = (c, m) => { if (c.relay) c.relay(m); else { try { if (c.open) c.send(m); } catch (e) {} } };
  const add = c => { c.seen = Date.now(); conns.push(c); c.bye = () => { const i = conns.indexOf(c); if (i >= 0) { conns.splice(i, 1); h.gone(c); } }; };
  // Dos pantallas con el mismo código se avisan por el servidor intermedio: manda la que ya tiene gente o partida
  const tid = '@' + Math.random().toString(36).slice(2, 12), born = Date.now(), asked = {}; let until = 0;
  const other = (say, m, id) => {
    if (!m) return; const age = Date.now() - born;
    if (m.t === 'quien') say(Object.assign({ t: 'yo', age }, h.info()));
    if (m.t === 'yo' && Date.now() < until) { if (m.n || m.r) { until = 0; h.rival(m); } else if (Math.abs(age - m.age) < 1500 ? tid > id : age < m.age) say({ t: 'cede' }); else h.cede(); } // entre dos vacías se queda la recién abierta; lo decide quien pregunta
    if (m.t === 'cede') h.cede();
  };
  const boot = () => {
    if (dead) return;
    try { peer = new Peer(PRE + code, opts()); } catch (e) { sp = 'nortc'; return tell(); }
    peer.on('open', () => { tries = 0; sp = 'ok'; tell(); });
    peer.on('connection', c => { add(c); c.on('data', m => got(c, m)); c.on('close', () => c.bye()); c.on('error', () => c.bye()); });
    peer.on('disconnected', () => { if (!dead && !peer.destroyed) { sp = 'wait'; tell(); setTimeout(() => { try { if (!dead && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 2500); } });
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { tries++; sp = tries > 30 ? 'taken' : 'wait'; tell(); try { peer.destroy(); } catch (x) {} if (tries <= 30) setTimeout(boot, 2500); }
      else if (e.type === 'browser-incompatible') { sp = 'nortc'; tell(); }
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].indexOf(e.type) >= 0) { sp = 'off'; tell(); try { peer.destroy(); } catch (x) {} setTimeout(boot, 4000); }
    });
  };
  boot();
  secrets(code).then(K => {
    if (!K) return; const base = 'tanon/' + K.id;
    BROKERS().forEach((url, bi) => {
      let l = null, wait = 3000, out = Promise.resolve(), inn = Promise.resolve(); const mine = {}; // en fila, para que nada llegue desordenado
      const shout = m => { out = out.then(async () => { const y = await K.lock({ f: tid, m }); l.send(base + '/mesa', y); }).catch(() => {}); };
      const run = () => {
        if (dead) return;
        l = mqtt(url, base + '/mesa', {
          open: () => { wait = 3000; tell(); if (!asked[bi]) { asked[bi] = 1; until = Math.max(until, Date.now() + 8000); shout({ t: h.force ? 'cede' : 'quien' }); } },
          close: () => { const i = links.indexOf(l); if (i >= 0) links.splice(i, 1); tell(); if (!dead) { setTimeout(run, wait); wait = Math.min(60000, wait * 2); } },
          msg: b => { inn = inn.then(async () => {
            let m; try { m = await K.open(b); } catch (e) { return; } if (!m || !m.f || dead) return; const id = String(m.f).slice(0, 60); if (id[0] === '@') { if (id !== tid) other(shout, m.m, id); return; }
            let c = mine[id]; if (!c || conns.indexOf(c) < 0) { c = mine[id] = { relay: x => { const t = JSON.parse(JSON.stringify(x)); out = out.then(async () => { const y = await K.lock(t); l.send(base + '/' + id, y); }).catch(() => {}); } }; add(c); }
            got(c, m.m);
          }).catch(() => {}); },
        }); links.push(l);
      }; run();
    });
  }).catch(() => {});
  const iv = setInterval(() => conns.slice().forEach(c => { if (Date.now() - c.seen > 16000) { if (!c.relay) { try { c.close(); } catch (e) {} } c.bye(); } }), 3000);
  return { send: put, close: () => { dead = true; clearInterval(iv); links.slice().forEach(l => l.close()); try { peer.destroy(); } catch (e) {} } };
}

export function joinTable(code, hello, h) { // h: status(k), msg(m)
  let peer = null, conn = null, via = null, dead = false, last = Date.now(), gen = 0, wait = 1000, K = null, timer = 0, rt = 0, st = 0, up = 0, lost = 0; let links = [], me = '', inn = Promise.resolve(), out = Promise.resolve();
  secrets(code).then(k => { K = k; }).catch(() => {});
  const want = () => !dead && (!via || (via !== 'peer' && Date.now() < up)); // aún interesa la línea directa
  const got = (w, m) => { // se entra por el primer camino que responde; si es el servidor, se cambia a la línea directa en cuanto funcione
    if (dead || !m) return;
    if (!via) { via = w; h.via && h.via(w === 'peer' ? 'peer' : 'relay'); if (w === 'peer') stopRelay(); else { links.slice().forEach(l => { if (l !== w) { l.close(); links.splice(links.indexOf(l), 1); } }); if (lost) stopPeer(); else { up = Date.now() + 12000; setTimeout(() => { if (!dead && via && via !== 'peer') stopPeer(); }, 12500); } } }
    else if (w === 'peer' && via !== 'peer') { via = w; h.via && h.via('peer'); stopRelay(); }
    if (via !== w) return; last = Date.now(); wait = 1000; h.status('ok'); if (m.t === 'quien') send(hello()); else if (m.t !== 'pong') h.msg(m);
  };
  const stopPeer = () => { gen++; clearTimeout(timer); try { if (peer) peer.destroy(); } catch (e) {} peer = conn = null; };
  const stopRelay = () => { clearTimeout(rt); links.forEach(l => l.close()); links = []; };
  const goPeer = () => {
    const my = ++gen; try { if (peer) peer.destroy(); } catch (e) {} conn = null;
    try { peer = new Peer(opts()); } catch (e) { return; }
    const again = fn => { if (my !== gen || !want()) return; clearTimeout(timer); timer = setTimeout(() => { if (want() && my === gen) fn(); }, wait); wait = Math.min(6000, wait * 1.5); }, retry = () => again(goPeer);
    const dial = () => { // la misma línea sirve para volver a llamar mientras la mesa no esté abierta
      try { if (conn) conn.close(); } catch (e) {} if (!peer || peer.destroyed || peer.disconnected) return goPeer();
      const c = conn = peer.connect(PRE + code, { reliable: true }); c.on('open', () => { if (my === gen && c === conn) c.send(hello()); }); c.on('data', m => { if (my === gen && c === conn) got('peer', m); }); c.on('close', () => { if (my !== gen || c !== conn) return; if (via === 'peer') restart(); else retry(); });
    };
    peer.on('open', () => { if (my === gen) dial(); });
    peer.on('error', e => { if (my !== gen) return; if (via === 'peer') return; if (e.type === 'peer-unavailable') { if (!via) h.status('nocode'); return again(dial); } retry(); });
  };
  const goRelay = () => {
    if (dead || via) return; if (!K) { rt = setTimeout(goRelay, 300); return; } const base = 'tanon/' + K.id; me = hello().id;
    BROKERS().forEach(url => {
      const l = mqtt(url, base + '/' + me, { open: () => { let d = 2500; const hi = () => { if (dead || (via && via !== l) || !l.up() || links.indexOf(l) < 0) return; if (!via) { say(l, hello()); setTimeout(hi, d); d = Math.min(6000, d * 1.2); } }; hi(); }, close: () => { const i = links.indexOf(l); if (i >= 0) links.splice(i, 1); if (via === l) restart(); else if (!links.length && !via && !dead) { clearTimeout(rt); rt = setTimeout(goRelay, 4000); } }, msg: b => { inn = inn.then(async () => { got(l, await K.open(b)); }).catch(() => {}); } });
      links.push(l);
    });
  };
  const say = (l, m) => { out = out.then(async () => { l.send('tanon/' + K.id + '/mesa', await K.lock({ f: me, m })); }).catch(() => {}); };
  const slow = () => { clearTimeout(st); st = setTimeout(() => { if (!dead && !via) h.status('nocode'); }, 14000); }; // nadie contesta: lo normal es que la mesa no esté abierta
  const restart = () => { if (dead) return; const was = via; if (was === 'peer') lost++; via = null; up = 0; last = Date.now(); h.status('wait'); slow(); stopPeer(); stopRelay(); goPeer(); rt = setTimeout(goRelay, was && was !== 'peer' ? 0 : 3500); };
  const send = m => { if (via === 'peer') { if (conn && conn.open) { conn.send(m); return true; } return false; } if (via && via.up()) { say(via, m); return true; } return false; };
  slow(); goPeer(); rt = setTimeout(goRelay, 3500);
  const iv = setInterval(() => { if (dead) return; if (via) { send({ t: 'ping' }); if (Date.now() - last > 13000) restart(); } }, 4000);
  const vis = () => { if (!document.hidden && !dead && via && Date.now() - last > 6000) restart(); };
  document.addEventListener('visibilitychange', vis);
  return { send, close: () => { dead = true; clearInterval(iv); clearTimeout(st); stopRelay(); stopPeer(); document.removeEventListener('visibilitychange', vis); }, via: () => (via === 'peer' ? 'peer' : via ? 'relay' : null) };
}
