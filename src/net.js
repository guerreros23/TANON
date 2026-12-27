// Mesa (tele) y mandos (móviles). Primero intentan hablar directamente (PeerJS); si la red no deja, van por un servidor intermedio.
import Peer from 'peerjs';
import { BROKERS, mqtt, secrets } from './relay.js';
const PRE = 'tanon-es-';
const opts = () => (window.VB_PEER ? Object.assign({ debug: 0 }, window.VB_PEER) : { debug: 0 });
export const newCode = () => { const A = 'BCDFGHJKLMNPRSTVXZ'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; };

export function openTable(code, h) { // h: status(k), msg(conn,msg), gone(conn)
  let peer = null, dead = false, tries = 0, sp = 'wait'; const conns = [], links = [];
  const relayUp = () => links.some(l => l.up()), tell = () => { if (!dead) h.status(sp === 'ok' || relayUp() ? 'ok' : sp); };
  const got = (c, m) => { c.seen = Date.now(); if (!m || typeof m !== 'object') return; if (m.t === 'ping') return put(c, { t: 'pong' }); h.msg(c, m); };
  const put = (c, m) => { if (c.relay) c.relay(m); else { try { if (c.open) c.send(m); } catch (e) {} } };
  const add = c => { c.seen = Date.now(); conns.push(c); c.bye = () => { const i = conns.indexOf(c); if (i >= 0) { conns.splice(i, 1); h.gone(c); } }; };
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
      const run = () => {
        if (dead) return;
        l = mqtt(url, base + '/mesa', {
          open: () => { wait = 3000; tell(); },
          close: () => { const i = links.indexOf(l); if (i >= 0) links.splice(i, 1); tell(); if (!dead) { setTimeout(run, wait); wait = Math.min(60000, wait * 2); } },
          msg: b => { inn = inn.then(async () => {
            let m; try { m = await K.open(b); } catch (e) { return; } if (!m || !m.f || dead) return; const id = String(m.f).slice(0, 60);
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
  let peer = null, conn = null, via = null, dead = false, last = Date.now(), gen = 0, wait = 1000, K = null, timer = 0, rt = 0; let links = [], me = '', inn = Promise.resolve(), out = Promise.resolve();
  secrets(code).then(k => { K = k; }).catch(() => {});
  const got = (w, m) => { // el primer camino que responde se queda
    if (dead || !m) return; if (!via) { via = w; h.via && h.via(w === 'peer' ? 'peer' : 'relay'); if (w === 'peer') stopRelay(); else { stopPeer(); links.slice().forEach(l => { if (l !== w) { l.close(); links.splice(links.indexOf(l), 1); } }); } }
    if (via !== w) return; last = Date.now(); wait = 1000; h.status('ok'); if (m.t !== 'pong') h.msg(m);
  };
  const stopPeer = () => { gen++; clearTimeout(timer); try { if (peer) peer.destroy(); } catch (e) {} peer = conn = null; };
  const stopRelay = () => { clearTimeout(rt); links.forEach(l => l.close()); links = []; };
  const goPeer = () => {
    const my = ++gen; try { if (peer) peer.destroy(); } catch (e) {} conn = null;
    try { peer = new Peer(opts()); } catch (e) { return; }
    const retry = () => { if (my !== gen || dead || via) return; clearTimeout(timer); timer = setTimeout(() => { if (!dead && !via) goPeer(); }, wait); wait = Math.min(6000, wait * 1.5); };
    peer.on('open', () => { if (my !== gen) return; conn = peer.connect(PRE + code, { reliable: true }); conn.on('open', () => { if (my === gen) conn.send(hello()); }); conn.on('data', m => { if (my === gen) got('peer', m); }); conn.on('close', () => { if (my !== gen) return; if (via === 'peer') restart(); else retry(); }); });
    peer.on('error', e => { if (my !== gen) return; if (e.type === 'peer-unavailable' && !via) h.status('nocode'); if (via === 'peer') return; retry(); });
  };
  const goRelay = () => {
    if (dead || via) return; if (!K) { rt = setTimeout(goRelay, 300); return; } const base = 'tanon/' + K.id; me = hello().id;
    BROKERS().forEach(url => {
      const l = mqtt(url, base + '/' + me, { open: () => { const hi = () => { if (dead || (via && via !== l) || !l.up() || links.indexOf(l) < 0) return; if (!via) { say(l, hello()); setTimeout(hi, 2500); } }; hi(); }, close: () => { const i = links.indexOf(l); if (i >= 0) links.splice(i, 1); if (via === l) restart(); else if (!links.length && !via && !dead) { clearTimeout(rt); rt = setTimeout(goRelay, 4000); } }, msg: b => { inn = inn.then(async () => { got(l, await K.open(b)); }).catch(() => {}); } });
      links.push(l);
    });
  };
  const say = (l, m) => { out = out.then(async () => { l.send('tanon/' + K.id + '/mesa', await K.lock({ f: me, m })); }).catch(() => {}); };
  const restart = () => { if (dead) return; const was = via; via = null; last = Date.now(); h.status('wait'); stopPeer(); stopRelay(); goPeer(); rt = setTimeout(goRelay, was && was !== 'peer' ? 0 : 3500); };
  const send = m => { if (via === 'peer') { if (conn && conn.open) { conn.send(m); return true; } return false; } if (via && via.up()) { say(via, m); return true; } return false; };
  goPeer(); rt = setTimeout(goRelay, 3500);
  const iv = setInterval(() => { if (dead) return; if (via) { send({ t: 'ping' }); if (Date.now() - last > 13000) restart(); } }, 4000);
  const vis = () => { if (!document.hidden && !dead && via && Date.now() - last > 6000) restart(); };
  document.addEventListener('visibilitychange', vis);
  return { send, close: () => { dead = true; clearInterval(iv); stopRelay(); stopPeer(); document.removeEventListener('visibilitychange', vis); }, via: () => (via === 'peer' ? 'peer' : via ? 'relay' : null) };
}
