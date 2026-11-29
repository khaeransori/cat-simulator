// Weekly drop "Ronda Malam & Nasi Goreng": Pos Ronda (kentongan + bale nap), Pak Hansip (nights only,
// route, torch beam, telling-off in the beam, box hideout not seen, sneak-behind "ninja", spare torch
// quest + head lamp), Pak Darto the nasi goreng seller (nights only, pushes his cart to the Warung, cooks,
// omelette for the cat, kerupuk mischief, the cart is solid), day: both gone, stickers, old saves load.
import { start, check } from './lib.mjs';
const h = await start();
try { await h.play(); } catch (e) { await h.dialogs(); await h.page.waitForFunction(() => window.__cat.mode === 'play', null, { timeout: 30000 }); }
await h.ev(() => { window.__cat.timeScale = 3; window.__cat.day.timeLeft = 1e6; });
const gw = async (sec) => {
  const t0 = await h.ev(() => window.__cat.time);
  for (let i = 0; i < 800; i++) { await h.wait(150); if ((await h.ev(() => window.__cat.time)) - t0 >= sec) return; }
};
const rate = await h.ev(async () => { const t0 = window.__cat.time, w0 = performance.now(); await new Promise((r) => setTimeout(r, 1000)); return (window.__cat.time - t0) / ((performance.now() - w0) / 1000); });
console.log('game-s per wall-s', rate.toFixed(2));
for (let i = 0; i < 6; i++) { await h.dialogs(10); await h.wait(300); if (!(await h.ev(() => window.__cat.dialogOpen))) break; }
const cam = async (name, pos, look, wait = 900) => {
  await h.ev(([p, l]) => { const c = window.__cat; const V = c.camera.position.constructor; c.camRig.override = { pos: new V(...p), look: new V(...l) }; c.camera.position.set(...p); }, [pos, look]);
  await h.wait(wait);
  await h.shot(name);
  await h.ev(() => (window.__cat.camRig.override = null));
};
const N = (n) => `window.__cat.npcs.find((x) => x.name === '${n}')`;

// ---- day: neither is out ----
const day = await h.ev(() => { const C = window.__cat; C.weatherSys.apply('cerah'); const a = C.npcs.find((n) => n.name === 'hansip'), b = C.npcs.find((n) => n.name === 'darto'); return { a: a.active, b: b.active, cart: C.nasgor.cart.visible, zone: C.day.zoneAt(-42, 0, 8) }; });
await gw(0.3);
const day2 = await h.ev(() => ({ cart: window.__cat.nasgor.cart.visible, beam: window.__cat.ronda.beam.visible }));
check('day: Pak Hansip + Pak Darto not out, cart + beam hidden', !day.a && !day.b && !day2.cart && !day2.beam, JSON.stringify([day, day2]));
check('Pos Ronda area', day.zone === 'ronda', day.zone);
// the hut by day
await h.tp(-44.8, 0, 4.2, 0, 200);
await cam('ronda-pos-day', [-45.6, 2.1, 3.0], [-42.4, 1.0, 7.6]);

// ---- night ----
await h.ev(() => { const C = window.__cat; C.day.weather = 'malam'; C.day.resetWorld(); C.weatherSys.apply('malam'); C.ronda.reset(); });
await gw(0.3);
const nt = await h.ev(() => { const C = window.__cat; const a = C.npcs.find((n) => n.name === 'hansip'), b = C.npcs.find((n) => n.name === 'darto'); return { a: a.active, b: b.active, beam: C.ronda.beam.visible, cart: C.nasgor.cart.visible, senter: C.ronda.senter.visible }; });
check('night: both out, beam + cart + spare torch shown', nt.a && nt.b && nt.beam && nt.cart && nt.senter, JSON.stringify(nt));
await h.ev(() => { const C = window.__cat; C.cat.body.x = -44.8; C.cat.body.z = 4.2; });
await cam('ronda-pos-night', [-45.6, 2.1, 3.0], [-42.4, 1.0, 7.6]);

// Pak Hansip close-up with his beam
const hansipShot = async (name) => {
  await h.ev(() => {
    const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip');
    d.state = 'wait'; d.stateT = 0; d.waitT = 999; d.body.vx = d.body.vz = 0; d.body.x = -32; d.body.z = 4.3; d.yaw = Math.PI / 2;
    const b = C.cat.body; b.x = -34; b.z = 1.2; b.vx = b.vz = 0;
  });
  await h.wait(400);
  await cam(name, [-31.0, 1.9, 0.4], [-31.4, 0.8, 4.3]);
};
await hansipShot('ronda-hansip');
const near = await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip'); const b = C.cat.body; b.x = d.body.x - 1.2; b.z = d.body.z; b.y = 0.15; C.cat.yaw = Math.PI / 2; C.cat.setState('free'); return new Promise((r) => setTimeout(() => r(C.interact.current?.id), 500)); });
check('talk to Pak Hansip offered', near === 'hansip', String(near));
await h.key('KeyE', 600);
const dlg = await h.ev(() => document.getElementById('dlgWho').textContent + ' | ' + document.getElementById('dlgTxt').textContent);
await h.dialogs(6);
check('dialog with Pak Hansip', dlg.includes('Pak Hansip'), dlg);
check('met', await h.ev(() => window.__cat.save.ronda.met && window.__cat.ronda.talked));

// caught in the torch beam (friendly telling-off, no chase)
const beam = await h.ev(async () => {
  const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip'), R = C.ronda;
  d.state = 'wait'; d.stateT = 0; d.waitT = 999; d.cooldown = 99; d.yaw = Math.PI / 2;
  R.scoldCd = 0; R.inBeamT = 0;
  const t0 = C.time; while (C.time - t0 < 0.3) await new Promise((r) => setTimeout(r, 30));
  const b = C.cat.body; b.x = R.spot.x; b.z = R.spot.z; b.y = R.spot.y; b.vx = b.vz = 0;
  const s0 = R.scolded;
  const t1 = C.time; while (C.time - t1 < 0.4) { b.x = R.spot.x; b.z = R.spot.z; await new Promise((r) => setTimeout(r, 30)); }
  return { got: R.scolded - s0, st: d.state };
});
check('cat in the beam gets told off (no chase)', beam.got === 1 && beam.st !== 'chase' && beam.st !== 'alert', JSON.stringify(beam));
await h.wait(300);
await cam('ronda-beam', [-28.4, 2.2, 1.0], [-30.6, 0.3, 4.3]);
// hidden in a box: not caught even in the beam
const hid = await h.ev(async () => {
  const C = window.__cat, R = C.ronda;
  const save = C.catHidden; C.catHidden = () => true;
  R.scoldCd = 0;
  const s0 = R.scolded;
  const t1 = C.time; while (C.time - t1 < 0.4) { const b = C.cat.body; b.x = R.spot.x; b.z = R.spot.z; await new Promise((r) => setTimeout(r, 30)); }
  C.catHidden = save;
  return R.scolded - s0;
});
check('hidden cat is not caught in the beam', hid === 0, String(hid));
// sneaking right up behind him = ninja
const nj = await h.ev(async () => {
  const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip'), R = C.ronda;
  R.inBeamT = 0; R.ninjaToday = false;
  const n0 = C.save.ronda.ninja;
  d.yaw = Math.PI / 2; // facing +x: behind him is -x
  const t1 = C.time; while (C.time - t1 < 0.4) { const b = C.cat.body; b.x = d.body.x - 1.0; b.z = d.body.z; b.y = d.body.y; d.yaw = Math.PI / 2; await new Promise((r) => setTimeout(r, 30)); }
  return { d: C.save.ronda.ninja - n0, today: R.ninjaToday };
});
check('sneak behind him = ninja (once a night)', nj.d === 1 && nj.today, JSON.stringify(nj));

// he walks his route by himself
await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip'); d.reset(); });
await h.tp(-60, 0, 20, 0, 100);
const p0 = await h.ev(() => { const d = window.__cat.npcs.find((n) => n.name === 'hansip'); return [d.body.x, d.body.z]; });
let maxI = 0, st;
for (let i = 0; i < 14; i++) {
  await gw(5);
  st = await h.ev(() => { const d = window.__cat.npcs.find((n) => n.name === 'hansip'); return { i: d.pathI, x: d.body.x, z: d.body.z, s: d.state }; });
  maxI = Math.max(maxI, st.i);
  if (st.x > -21 && st.z < 0) break;
}
check('Pak Hansip walks his route across the street', Math.hypot(st.x - p0[0], st.z - p0[1]) > 15 && st.z < 0, JSON.stringify([p0, st, maxI]));

// spare torch quest
for (const spot of [0, 1, 2]) {
  const pos = await h.ev((i) => { const C = window.__cat; C.forceSenterSpot = i; C.ronda.reset(); const p = C.ronda.senterPos(); return [p.x, p.y, p.z]; }, spot);
  const at = await h.tp(pos[0], pos[1] + 0.1, pos[2] - 0.6, 0, 500);
  check('spare torch spot ' + spot + ' reachable + Ambil offered', at === 'senter_ambil', String(at));
}
await h.ev(() => { const C = window.__cat; C.forceSenterSpot = 0; C.ronda.reset(); });
await h.tp(-35.5, 0, 12.9, 0, 300);
await cam('ronda-senter-spot', [-34.2, 1.5, 11.0], [-35.5, 0.1, 13.5]);
await h.tp(-35.5, 0, 12.9, 0, 400);
await h.key('KeyE', 500);
check('cat carries the torch', await h.ev(() => window.__cat.cat.carrying?.id === 'senter'));
// put it down: goes back
await h.key('KeyE', 500);
const back = await h.ev(() => { const C = window.__cat; const p = C.ronda.senter.position, s = C.ronda.senterPos(); return !C.cat.carrying && C.ronda.senter.parent === C.scene && Math.hypot(p.x - s.x, p.z - s.z) < 0.01; });
check('dropped torch goes back to its spot', back);
await h.tp(-35.5, 0, 12.9, 0, 400);
await h.key('KeyE', 400);
// bring it to him
const c0 = await h.ev(() => window.__cat.save.coins);
await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip'); d.state = 'wait'; d.stateT = 0; d.waitT = 999; d.body.x = -38; d.body.z = 4.3; d.yaw = 0; const b = C.cat.body; b.x = -38; b.z = 5.5; b.y = 0; C.cat.yaw = Math.PI; });
await h.wait(500);
const give = await h.ev(() => window.__cat.interact.current?.id + '/' + (typeof window.__cat.interact.current?.label === 'function' ? window.__cat.interact.current.label() : ''));
check('Kasih offered to Pak Hansip', give === 'hansip/a_give', give);
await h.key('KeyE', 600);
await h.dialogs(6);
await h.wait(500);
const rw = await h.ev(() => ({ n: window.__cat.save.ronda.n, got: window.__cat.save.ronda.got, lamp: !!window.__cat.save.owned['head:senterKepala'], ret: window.__cat.ronda.returned }));
const c1 = await h.ev(() => window.__cat.save.coins);
check('torch returned: head lamp + 15 coins', rw.n === 1 && rw.got && rw.lamp && rw.ret && c1 - c0 >= 15, JSON.stringify({ ...rw, d: c1 - c0 }));
// wear the head lamp: lights the ground at night
await h.ev(() => { const C = window.__cat; C.save.look.head = 'senterKepala'; C.cat.model.setLook(C.save.look); });
await h.tp(-20, 0, 12, Math.PI * 0.75, 100);
await gw(0.4);
check('head lamp lights the ground at night', await h.ev(() => window.__cat.ronda.catPool.visible));
await h.ev(() => { const c = window.__cat; c.camRig.yaw = Math.PI * 0.75 + Math.PI; c.camRig.pitch = 0.25; c.camRig.dist = 3.0; c.camRig.snap(c.cat); });
await h.wait(800);
await h.shot('ronda-headlamp');

// ---- Pos Ronda mischief ----
await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'hansip'); d.reset(); });
// the cat walks onto the bale over the front step (no jump needed)
await h.ev(() => { const C = window.__cat, b = C.cat.body; C.cat.setState('free'); b.x = -42.4; b.z = 4.3; b.y = 0.2; b.vx = b.vz = 0; C.cat.yaw = 0; C.camRig.yaw = 0; });
await h.wait(300);
await h.page.keyboard.down('KeyW'); await h.wait(2200); await h.page.keyboard.up('KeyW');
const wb = await h.ev(() => { const b = window.__cat.cat.body; return [+b.y.toFixed(2), +b.z.toFixed(2)]; });
check('cat walks up the step onto the bale (no jump)', wb[0] > 0.45 && wb[1] > 6.6, JSON.stringify(wb));
// and walks off the open side end (from the middle of the bale)
await h.ev(() => { const C = window.__cat, b = C.cat.body; b.x = -42.6; b.z = 7.5; b.y = 0.5; b.vx = b.vz = 0; C.cat.yaw = -Math.PI / 2; C.camRig.yaw = -Math.PI / 2; });
await h.wait(200);
await h.page.keyboard.down('KeyW'); await h.wait(2200); await h.page.keyboard.up('KeyW');
const ws = await h.ev(() => { const b = window.__cat.cat.body; return [+b.x.toFixed(2), +b.y.toFixed(2)]; });
check('cat walks off the bale through the open side', ws[0] < -44.6 && ws[1] < 0.1, JSON.stringify(ws));
const k0 = await h.tp(-41.15, 0, 5.75, 0, 500);
check('kentongan offered', k0 === 'kentongan', String(k0));
await h.key('KeyE', 200);
await h.page.waitForFunction(() => window.__cat.day.doneToday.has('kentongan'), null, { timeout: 30000 }).catch(() => {});
check('bang the kentongan (mischief)', await h.ev(() => window.__cat.day.doneToday.has('kentongan') && window.__cat.ronda.kentSwing > 0));
await gw(2.5);
const n0 = await h.tp(-42.9, 0, 6.0, 0, 500);
check('nap on the bale offered', n0 === 'tidur_ronda', String(n0));
await h.key('KeyE', 200);
await h.page.waitForFunction(() => window.__cat.day.doneToday.has('tidur_ronda'), null, { timeout: 30000 }).catch(() => {});
check('nap in the pos ronda (mischief)', await h.ev(() => window.__cat.day.doneToday.has('tidur_ronda') && window.__cat.cat.state === 'sleep'));
await cam('ronda-nap', [-41.0, 1.6, 4.6], [-42.9, 0.6, 7.5]);
await h.ev(() => window.__cat.cat.setState('free'));

// ---- Pak Darto ----
await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'darto'); d.reset(); C.nasgor.reset(); });
await h.tp(-60, 0, 20, 0, 100);
let ck = null;
for (let i = 0; i < 20; i++) {
  await gw(5);
  ck = await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'darto'); return { x: d.body.x, i: d.pathI, s: d.state, cook: C.nasgor.cooking }; });
  if (ck.cook) break;
}
check('Pak Darto pushes his cart to the Warung and cooks', ck.cook && Math.abs(ck.x + 56) < 0.8, JSON.stringify(ck));
const cart = await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'darto'); const p = C.nasgor.cart.position; return { dx: p.x - d.body.x, dz: p.z - d.body.z, yaw: C.nasgor.cartYaw }; });
check('the cart is in front of him (heading east)', cart.dx > 1.0 && Math.abs(cart.dz) < 0.2, JSON.stringify(cart));
await h.ev(() => { const C = window.__cat; C.cat.body.x = -53; C.cat.body.z = -1.5; });
await cam('nasgor-cooking', [-52.6, 2.0, -1.0], [-55.0, 0.9, -4.1]);
await cam('nasgor-cart-side', [-54.2, 1.6, -1.6], [-54.6, 1.0, -4.1]);
// the cart is solid
const solid = await h.ev(async () => {
  const C = window.__cat, b = C.cat.body, p = C.nasgor.cart.position;
  b.x = p.x; b.z = p.z; b.y = 0; b.vx = b.vz = 0;
  const t0 = C.time; while (C.time - t0 < 0.15) await new Promise((r) => setTimeout(r, 20));
  return Math.abs(b.z - p.z);
});
check('the cat is pushed out of the cart', solid > 0.55, solid.toFixed(2));
// talk + beg
await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'darto'); const b = C.cat.body; b.x = d.body.x; b.z = d.body.z + 1.3; b.y = 0.15; C.cat.yaw = Math.PI; C.cat.setState('free'); });
await h.wait(500);
const nd = await h.ev(() => window.__cat.interact.current?.id);
check('talk to Pak Darto offered', nd === 'darto', String(nd));
await h.key('KeyE', 600);
const dlg2 = await h.ev(() => document.getElementById('dlgWho').textContent + ' | ' + document.getElementById('dlgTxt').textContent);
await h.dialogs(6);
check('dialog with Pak Darto', dlg2.includes('Pak Darto'), dlg2);
await h.wait(500);
const lb = await h.ev(() => { const c = window.__cat.interact.current; return c?.id + '/' + (typeof c?.label === 'function' ? c.label() : c?.label); });
check('while cooking: Minta (beg) offered', lb === 'darto/a_beg', lb);
await h.key('KeyE', 600);
await h.dialogs(6);
await h.wait(400);
const tel = await h.ev(() => ({ carry: window.__cat.cat.carrying?.id, n: window.__cat.save.nasgor.n, gave: window.__cat.nasgor.gave }));
check('he gives the cat some omelette (once a night)', tel.carry === 'telur' && tel.n === 1 && tel.gave, JSON.stringify(tel));
await h.ev(() => { const c = window.__cat; c.camRig.yaw = Math.PI * 0.15; c.camRig.pitch = 0.2; c.camRig.dist = 2.6; c.camRig.snap(c.cat); });
await h.wait(500);
await h.shot('nasgor-telur');
await h.key('KeyE', 1600); // eat it
check('eats the omelette', await h.ev(() => !window.__cat.cat.carrying));
await h.wait(400);
check('no second omelette tonight', await h.ev(() => window.__cat.interact.current?.id !== 'darto'));
// kerupuk mischief
const jar = await h.ev(() => { const C = window.__cat, v = new C.camera.position.constructor(); C.nasgor.jar.getWorldPosition(v); return [v.x, v.z]; });
const kr = await h.tp(jar[0], 0.1, jar[1] + 0.75, Math.PI, 500);
check('steal a kerupuk offered (from the ground next to the cart)', kr === 'kerupuk_nasgor', String(kr) + ' ' + JSON.stringify(jar));
await h.key('KeyE', 500);
const ks = await h.ev(() => ({ c: window.__cat.cat.carrying?.id, done: window.__cat.day.doneToday.has('kerupuk_nasgor') }));
check('kerupuk stolen (mischief)', ks.c === 'kerupuk_nasgor' && ks.done, JSON.stringify(ks));
await h.key('KeyE', 1600);
await gw(2.6);
check('he puts a new kerupuk on the jar', await h.ev(() => window.__cat.nasgor.chip.parent === window.__cat.nasgor.jar));
// after cooking he goes on to the park corner
await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'darto'); d.stateT = 999; });
await h.tp(-60, 0, 20, 0, 100);
await gw(8);
const on = await h.ev(() => { const C = window.__cat, d = C.npcs.find((n) => n.name === 'darto'); return { x: d.body.x, cook: C.nasgor.cooking, i: d.pathI }; });
check('after cooking he pushes on east', on.x > -54 && !on.cook, JSON.stringify(on));

// stickers
await h.ev(() => { const C = window.__cat; C.save.ronda.ninja = 3; C.save.nasgor.n = 3; C.album.check(); });
await h.wait(800);
const bd = await h.ev(() => ({ a: !!window.__cat.save.album.badges.ninja3, b: !!window.__cat.save.album.badges.nasgor3 }));
check('stickers Ninja Malam + Pelanggan Setia', bd.a && bd.b, JSON.stringify(bd));
// new night resets
const rs = await h.ev(() => { const C = window.__cat; C.day.resetWorld(); C.weatherSys.apply('malam'); return { ret: C.ronda.returned, nj: C.ronda.ninjaToday, gave: C.nasgor.gave, cook: C.nasgor.cooking, kent: C.ronda.kentSwing }; });
check('new night resets torch, ninja, omelette', !rs.ret && !rs.nj && !rs.gave && !rs.cook && rs.kent === 0, JSON.stringify(rs));
// mischief book lists the new area; quests never ask for the night-only cracker
check('default language Indonesian', (await h.ev(() => window.__cat.save.settings.lang)) === 'id');
// an old save without 'ronda'/'nasgor' still loads
await h.ev(() => { const k = 'cat-sim-sebelum-mama-pulang-v1'; const s = JSON.parse(localStorage.getItem(k)); delete s.ronda; delete s.nasgor; localStorage.setItem(k, JSON.stringify(s)); });
await h.page.reload();
await h.page.waitForFunction(() => !!window.__cat?.ui, null, { timeout: 60000 });
const old = await h.ev(() => JSON.stringify([window.__cat.save.ronda, window.__cat.save.nasgor]));
check('old save loads with ronda/nasgor defaults', old === '[{"met":false,"got":false,"n":0,"ninja":0},{"met":false,"n":0}]', old);
check('no page errors', h.errs.length === 0, h.errs.slice(0, 3).join(' | '));
await h.close();
