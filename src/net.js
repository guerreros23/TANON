// Mesa (tele) y mandos (móviles) hablando directamente entre sí con PeerJS.
import Peer from 'peerjs';
const PRE = 'tanon-es-';
const opts = () => (window.VB_PEER ? Object.assign({ debug: 0 }, window.VB_PEER) : { debug: 0 });
export const newCode = () => { const A = 'BCDFGHJKLMNPRSTVXZ'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; };

export function openTable(code, h) { // h: status(k), hello(conn,msg), msg(conn,msg), gone(conn)
  let peer = null, dead = false, tries = 0; const conns = [];
  const boot = () => {
    if (dead) return;
    peer = new Peer(PRE + code, opts());
    peer.on('open', () => { tries = 0; h.status('ok'); });
    peer.on('connection', c => {
      c.seen = Date.now(); conns.push(c);
      c.on('data', m => { c.seen = Date.now(); if (!m || typeof m !== 'object') return; if (m.t === 'ping') { try { c.send({ t: 'pong' }); } catch (e) {} return; } h.msg(c, m); });
      const bye = () => { const i = conns.indexOf(c); if (i >= 0) { conns.splice(i, 1); h.gone(c); } };
      c.on('close', bye); c.on('error', bye); c.bye = bye;
    });
    peer.on('disconnected', () => { if (!dead && !peer.destroyed) { h.status('wait'); setTimeout(() => { try { if (!dead && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 2500); } });
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { tries++; h.status(tries > 30 ? 'taken' : 'wait'); try { peer.destroy(); } catch (x) {} if (tries <= 30) setTimeout(boot, 2500); }
      else if (e.type === 'browser-incompatible') h.status('nortc');
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].indexOf(e.type) >= 0) { h.status('off'); try { peer.destroy(); } catch (x) {} setTimeout(boot, 4000); }
    });
  };
  boot();
  const iv = setInterval(() => conns.slice().forEach(c => { if (Date.now() - c.seen > 14000) { try { c.close(); } catch (e) {} c.bye(); } }), 3000);
  return { send: (c, m) => { try { if (c.open) c.send(m); } catch (e) {} }, close: () => { dead = true; clearInterval(iv); try { peer.destroy(); } catch (e) {} } };
}

export function joinTable(code, hello, h) { // h: status(k), msg(m)
  let peer = null, conn = null, dead = false, last = 0, timer = null, gen = 0, wait = 1000;
  const again = why => { if (dead) return; h.status(why || 'wait'); clearTimeout(timer); timer = setTimeout(boot, wait); wait = Math.min(6000, wait * 1.5); };
  function boot() {
    if (dead) return; const my = ++gen; clearTimeout(timer);
    try { if (peer) peer.destroy(); } catch (e) {}
    conn = null; last = Date.now();
    peer = new Peer(opts());
    peer.on('open', () => {
      if (my !== gen) return;
      conn = peer.connect(PRE + code, { reliable: true }); last = Date.now();
      conn.on('open', () => { if (my !== gen) return; wait = 1000; last = Date.now(); h.status('ok'); conn.send(hello()); });
      conn.on('data', m => { last = Date.now(); if (my === gen && m && m.t !== 'pong') h.msg(m); });
      conn.on('close', () => { if (my === gen) again(); });
    });
    peer.on('error', e => { if (my !== gen) return; again(e.type === 'peer-unavailable' ? 'nocode' : e.type === 'browser-incompatible' ? 'nortc' : 'wait'); });
  }
  boot();
  const iv = setInterval(() => { if (dead) return; if (conn && conn.open) { try { conn.send({ t: 'ping' }); } catch (e) {} } if (Date.now() - last > 11000) { gen++; again(); last = Date.now(); } }, 3500);
  const vis = () => { if (!document.hidden && !dead && Date.now() - last > 5000) { wait = 300; gen++; again(); last = Date.now(); } };
  document.addEventListener('visibilitychange', vis);
  return { send: m => { if (conn && conn.open) { conn.send(m); return true; } return false; }, close: () => { dead = true; gen++; clearInterval(iv); clearTimeout(timer); document.removeEventListener('visibilitychange', vis); try { peer.destroy(); } catch (e) {} } };
}
