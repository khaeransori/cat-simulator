// Kos Putri + Gudang Beras (game/maspur/kosgudang.ts): the residents (Mbak Ayu, Mbak Dewi) and the gudang
// worker (Mas Joko) exist and walk their routes (game time), every mischief via teleport + E (kasur_kos,
// gitar, kosmetik, karung, tikus_gudang), the mouse flees and is touched, the room-16 box hides the cat,
// boneka hug + teras chair, the cat walks up the kos stairs with real input, and a night variant.
import { start, check } from './lib.mjs';

const h = await start({ viewport: { width: 1000, height: 560 } });
try { await h.play(); } catch { await h.dialogs(4); }
const p = h.page;
// any game dialog (quest / reward popups) pauses the world: close it before every teleport
{ const tp0 = h.tp.bind(h); h.tp = async (...a) => { await h.dialogs(4); return tp0(...a); }; }
await h.ev(() => { const c = window.__cat; c.save.settings.weather = 'cerah'; c.timeScale = 3; c.day.timeLeft = 1e6; c.day.weather = 'cerah'; c.day.resetWorld(); c.weatherSys.apply('cerah'); c.day.timeLeft = 1e6; });
const gw = async (sec) => { const t0 = await h.ev(() => window.__cat.time); await p.waitForFunction(([t0, s]) => window.__cat.time - t0 >= s, [t0, sec], { timeout: 180000 }); };
/** wait (game time) until fn() is truthy, up to maxSec; returns the last value */
async function until(fn, maxSec, arg) {
  const t0 = await h.ev(() => window.__cat.time);
  for (;;) {
    const v = await h.ev(fn, arg);
    const t = await h.ev(() => window.__cat.time);
    if (v || t - t0 > maxSec) return v;
    await p.waitForTimeout(250);
  }
}
async function walkTo(x, z, maxSec = 25, tol = 0.6) {
  const t0 = await h.ev(() => window.__cat.time);
  await p.keyboard.down('KeyW');
  let pos;
  for (;;) {
    pos = await h.ev(([x, z]) => {
      const c = window.__cat, b = c.cat.body;
      c.camRig.yaw = Math.atan2(x - b.x, z - b.z);
      return { x: b.x, y: b.y, z: b.z, t: c.time, d: Math.hypot(x - b.x, z - b.z) };
    }, [x, z]);
    if (pos.d < tol || pos.t - t0 > maxSec) break;
    await p.waitForTimeout(60);
  }
  await p.keyboard.up('KeyW');
  return pos;
}
/** press E held across real game frames (a short real-time tap can fall between frames under load) */
async function pressE(after = 0.4) {
  await p.keyboard.down('KeyE'); await gw(0.1); await p.keyboard.up('KeyE'); await gw(after);
}
/** teleport, then wait in GAME time (frames really ran) before reading the nearest interactable */
async function tp(x, y, z, yaw, sec = 0.35) {
  await h.tp(x, y, z, yaw, 0);
  await gw(sec);
  await h.ev(([x, y, z]) => { const b = window.__cat.cat.body; if (Math.hypot(b.x - x, b.z - z) > 0.3) { b.x = x; b.y = y; b.z = z; } }, [x, y, z]);
  await gw(0.1);
  return h.ev(() => window.__cat.interact.current?.id);
}
const cam = (pos, look) => h.ev(([pp, l]) => { const c = window.__cat; const V = c.camera.position.constructor; c.camRig.override = { pos: new V(...pp), look: new V(...l) }; c.camera.position.set(...pp); }, [pos, look]);
const camOff = () => h.ev(() => (window.__cat.camRig.override = null));
const wake = () => h.ev(() => { const c = window.__cat.cat; c.setState('free'); });

// ---------- people ----------
const ppl = await h.ev(() => {
  const c = window.__cat;
  return ['ayu', 'dewi', 'joko'].map((n) => { const x = c.npcs.find((h) => h.name === n); return x && { n, active: x.active, o: x.model.o }; });
});
check('3 people built (Mbak Ayu, Mbak Dewi, Mas Joko) and out in the day', ppl.every((x) => x && x.active), JSON.stringify(ppl.map((x) => x && [x.n, x.active])));
const ayuO = ppl[0].o, dewiO = ppl[1].o;
check('Mbak Ayu: kerudung + long sleeves + long bottom', ['pashmina', 'bergo'].includes(ayuO.head) && ayuO.long && ayuO.bottom !== 'pendek');
check('Mbak Dewi: no hijab, still long sleeves + long bottom', !['pashmina', 'bergo', 'kerudungAnak'].includes(dewiO.head) && dewiO.long && dewiO.bottom !== 'pendek');

// park the cat in the yard (near, so everyone is drawn) and let them walk their routes
await tp(108.5, 0.1, 16.5);
const t0 = await h.ev(() => window.__cat.time);
const seen = await until(() => {
  const K = window.__cat.kosgudang;
  const ok = K.ayu.seen.has('sit') && K.ayu.seen.has('jemur') && K.ayu.seen.has('room11') && K.dewi.seen.has('lean') && K.dewi.seen.has('room16') && K.joko.seen.has('pick') && K.joko.seen.has('drop') && K.loaded >= 1;
  return ok && { ayu: [...K.ayu.seen], dewi: [...K.dewi.seen], joko: [...K.joko.seen], loaded: K.loaded };
}, 220);
const tNow = await h.ev(() => window.__cat.time);
const st = seen || await h.ev(() => { const K = window.__cat.kosgudang; return { ayu: [...K.ayu.seen], dewi: [...K.dewi.seen], joko: [...K.joko.seen], loaded: K.loaded }; });
check('residents + worker reach all their spots (teras chair, jemuran, room 11, railing, room 16, sack pick-up, pickup)', !!seen, JSON.stringify(st) + ` in ${(tNow - t0).toFixed(0)} s`);
const floors = await h.ev(() => { const K = window.__cat.kosgudang; return { ayu: K.ayu.h.body.y, dewi: K.dewi.h.body.y }; });
check('Ayu stays downstairs, Dewi upstairs', floors.ayu < 1 && floors.dewi > 3, JSON.stringify(floors));

// teras shot: Ayu on the chair, Dewi on the railing
await h.ev(() => {
  const K = window.__cat.kosgudang;
  const put = (a, i) => { const s = a.stops[i]; a.h.pathI = i; a.h.body.x = s.p.x; a.h.body.y = s.p.y; a.h.body.z = s.p.z; a.h.state = 'wait'; a.h.stateT = 0; a.h.waitT = 60; a.arrivedI = -1; a.h.resetNav(); };
  put(K.ayu, 2); put(K.dewi, 2);
});
await gw(1.5);
const sitting = await h.ev(() => { const K = window.__cat.kosgudang; return { ayu: K.ayu.act, dewi: K.dewi.act, phone: K.phones[0].visible }; });
check('Ayu sits on the teras chair with her phone, Dewi leans on the railing', sitting.ayu === 'sit' && sitting.phone && sitting.dewi === 'lean', JSON.stringify(sitting));
await cam([114.6, 3.4, 17.6], [110.4, 2.2, 23.2]);
await gw(0.6);
await h.shot('kosgudang-teras');
await camOff();
// meow near Ayu: "Pus, sini, pus!"
await tp(111.0, 0.3, 22.4);
const pus0 = await h.ev(() => window.__cat.kosgudang.stats.pus);
await p.keyboard.down('KeyM'); await gw(0.1); await p.keyboard.up('KeyM');
const pus1 = await until((p0) => window.__cat.kosgudang.stats.pus > p0 && window.__cat.kosgudang.stats.pus, 3, pus0);
check('meow near a resident → "Pus, sini, pus!"', pus1 > pus0);

// ---------- mischief, every one via teleport + E ----------
async function doE(label, id, mis, [x, y, z, yaw]) {
  const cur = await tp(x, y, z, yaw);
  await pressE(0.3);
  const ok = await until((m) => window.__cat.day.doneToday.has(m), 6, mis);
  check(`${label}: E on "${id}" → ${mis}`, cur === id && !!ok, `current=${cur}`);
}
// gitar (room 15), Dewi on the railing upstairs reacts
const g0 = await h.ev(() => window.__cat.kosgudang.stats.gitarReact);
await doE('gitar', 'gitar', 'gitar', [109.0, 3.5, 25.5, 2.6]);
await h.ev(() => { const c = window.__cat, b = c.cat.body; b.x = 108.0; b.z = 27.4; c.cat.yaw = 2.6; });
await cam([108.7, 4.7, 26.7], [109.45, 3.75, 24.8]);
await gw(0.3);
await h.shot('kosgudang-gitar');
await camOff();
await gw(1.2);
const g1 = await h.ev(() => ({ r: window.__cat.kosgudang.stats.gitarReact, n: window.__cat.save.kosgudang.gitar }));
check('gitar: resident says "Wah, kucing pintar main gitar!" + save.kosgudang.gitar++', g1.r > g0 && g1.n >= 1, JSON.stringify(g1));
// boneka hug (non-mischief)
let bon = await tp(108.6, 3.5, 28.5, -0.55);
if (bon !== 'boneka') { console.log('boneka retry', JSON.stringify(await h.ev(() => ({ st: window.__cat.cat.state, b: window.__cat.cat.body, mode: window.__cat.mode, dlg: window.__cat.dialogOpen })))); await gw(1); bon = await tp(108.6, 3.5, 28.5, -0.55); }
await pressE(0.3);
check('boneka kucing in room 15: hug interaction', bon === 'boneka', String(bon));
await gw(1);
// kosmetik (room 16)
await h.ev(() => { const K = window.__cat.kosgudang; const a = K.dewi; a.h.body.x = 110.2; a.h.body.z = 23.08; });
await doE('kosmetik', 'kosmetik', 'kosmetik', [110.85, 3.5, 29.9, 0]);
await gw(1.6);
const cos = await h.ev(() => window.__cat.kosgudang.cosm.map((c) => [c.o.position.y.toFixed(2), c.down]));
check('kosmetik: bottles fell to the floor', cos.every(([y, d]) => d && +y < 3.6), JSON.stringify(cos));
await cam([111.9, 4.9, 27.0], [110.8, 3.6, 30.2]);
await gw(0.3);
await h.shot('kosgudang-kosmetik');
await camOff();
const shoo16 = await until(() => { const b = window.__cat.cat.body; return b.z < 24.2 && b.y > 3; }, 10);
check('Dewi shoos the cat gently out of room 16 (no chase)', !!shoo16 && (await h.ev(() => window.__cat.kosgudang.dewi.h.state !== 'chase')));
// kasur_kos: nap on the room 13 bed while Ayu is in her room → nap counted, "Iiih kucing! Kasurku!", out of the room
await h.ev(() => { const a = window.__cat.kosgudang.ayu; const s = a.stops[0]; a.h.pathI = 0; a.h.body.x = s.p.x; a.h.body.y = s.p.y; a.h.body.z = s.p.z; a.h.state = 'wait'; a.h.waitT = 30; a.h.stateT = 0; a.h.resetNav(); });
const nap0 = await h.ev(() => ({ ...window.__cat.save.kosgudang }));
const sh0 = await h.ev(() => window.__cat.kosgudang.stats.shoos);
await doE('kasur_kos (room 13)', 'kasur_k13', 'kasur_kos', [111.6, 0.3, 28.5, 0.2]);
const nap1 = await h.ev(() => ({ ...window.__cat.save.kosgudang }));
check('kasur_kos: save.kosgudang.nap++ and napDays counted once per day', nap1.nap === nap0.nap + 1 && nap1.napDays === nap0.napDays + 1 && nap1.lastNapDay > 0, JSON.stringify(nap1));
const out13 = await until(() => { const b = window.__cat.cat.body; return b.z < 24.2 && window.__cat.cat.state !== 'sleep'; }, 12);
const sh1 = await h.ev(() => window.__cat.kosgudang.stats.shoos);
check('Ayu: "Iiih kucing! Kasurku!" + gentle shoo out of room 13', !!out13 && sh1 > sh0);
// the other beds are nap spots too (all four open rooms)
for (const [id, pos] of [['kasur_k11', [105.4, 0.3, 28.5, -0.2]], ['kasur_k15', [107.6, 3.5, 28.5, 0]], ['kasur_k16', [111.6, 3.5, 28.5, 0.2]]]) {
  const cur = await tp(...pos);
  check(`nap spot ${id} reachable`, cur === id, String(cur));
}
// karung (gudang), Joko grumbles
await h.ev(() => { const a = window.__cat.kosgudang.joko; const s = a.stops[0]; a.h.pathI = 0; a.h.body.x = s.p.x; a.h.body.y = s.p.y; a.h.body.z = s.p.z; a.h.state = 'wait'; a.h.waitT = 20; a.h.stateT = 0; a.h.yaw = -1.6; a.h.resetNav(); });
const kg0 = await h.ev(() => window.__cat.kosgudang.stats.karungGrumble);
await doE('karung', 'karung', 'karung', [119.1, 0.12, 22.8, 0]);
await gw(0.8);
const kg = await h.ev(() => ({ g: window.__cat.kosgudang.stats.karungGrumble, rice: window.__cat.kosgudang.rice.visible, st: window.__cat.kosgudang.joko.h.state }));
check('karung: rice spills (pile visible) + Joko grumbles', kg.rice && kg.g > kg0, JSON.stringify(kg));
await wake();
await h.ev(() => { const j = window.__cat.kosgudang.joko.h; j.state = 'wait'; j.cooldown = 30; j.pathI = 6; j.body.x = 114.75; j.body.z = 20.6; j.resetNav(); });
await tp(121.5, 0.12, 20.5, 0);
await cam([121.2, 2.4, 21.2], [119.6, 0.4, 24.0]);
await gw(0.8);
await h.shot('kosgudang-karung');
await camOff();
// tikus_gudang: the mouse flees (cat ~2 m), then a touch → squeak + escape into a hole
await gw(3);
const m0 = await h.ev(() => { const m = window.__cat.kosgudang.mice[0]; m.state = 'roam'; m.queue.length = 0; m.flees = 0; m.maxSpeed = 0; return { x: m.x, z: m.z, st: m.state }; });
await h.tp(m0.x + 1.9, 0.12, m0.z, -Math.PI / 2, 0);
const fl = await until(() => { const m = window.__cat.kosgudang.mice[0]; m.maxSpeed = Math.max(m.maxSpeed, m.speed); return m.flees > 0 && { st: 'flee', n: m.flees, sp: m.maxSpeed }; }, 3);
await gw(0.6);
const m1 = await h.ev(() => { const m = window.__cat.kosgudang.mice[0], b = window.__cat.cat.body; return { d: Math.hypot(m.x - b.x, m.z - b.z), st: m.state }; });
check('mouse flees fast when the cat is near', fl && fl.sp > 3 && m1.d > 1.9, JSON.stringify({ fl, m1 }));
// pounce with E (interactable 'tikus' within 1.6 m) — freeze it a moment so the test can line up
const touched = [];
for (let i = 0; i < 10 && (await h.ev(() => window.__cat.save.kosgudang.mice)) < 5; i++) {
  await tp(108.5, 0.1, 16.5, 0); // away, so it dares to come out
  await h.ev(() => { const m = window.__cat.kosgudang.mice[0]; if (m.state === 'gone') m.t = 0; });
  await until(() => window.__cat.kosgudang.mice[0].state !== 'gone' && window.__cat.kosgudang.mice[0].state !== 'escape', 8);
  await gw(0.5);
  if (i === 0) {
    // the E path: stand 1.2 m away, the interactable 'tikus' pounces
    const cur = await h.ev(() => {
      const c = window.__cat, m = c.kosgudang.mice[0], b = c.cat.body;
      b.x = m.x + 1.2; b.z = m.z; b.y = m.y; c.cat.yaw = -Math.PI / 2; c.cat.setState('free');
      c.interact.update(0);
      const cur = c.interact.current?.id;
      if (cur === 'tikus') c.interact.current.act();
      return cur;
    });
    check('E on the mouse within reach → pounce', cur === 'tikus', String(cur));
  } else await h.ev(() => { const c = window.__cat, m = c.kosgudang.mice[0], b = c.cat.body; b.x = m.x + 0.2; b.z = m.z; b.y = m.y; c.cat.setState('free'); });
  await gw(0.3);
  touched.push(await h.ev(() => window.__cat.kosgudang.mice[0].state));
  if (i === 0) {
    await tp(122.0, 0.12, 27.6, Math.PI / 2);
    await cam([121.0, 2.2, 24.2], [122.5, 0.3, 28.5]);
    await gw(0.2);
    await h.shot('kosgudang-tikus');
    await camOff();
  }
  await until(() => window.__cat.kosgudang.mice[0].state === 'gone', 6);
}
const mice = await h.ev(() => ({ n: window.__cat.save.kosgudang.mice, done: window.__cat.day.doneToday.has('tikus_gudang'), badge: window.__cat.save.badges ? null : null }));
check('mouse touched 5x (squeak + into a hole), save.kosgudang.mice = 5, tikus_gudang done', mice.n >= 5 && mice.done && touched.filter((s) => s === 'escape' || s === 'gone').length >= 5, JSON.stringify({ mice, touched }));
// back after ~30 s
await tp(108.5, 0.1, 16.5, 0);
const back = await until(() => window.__cat.kosgudang.mice[0].state !== 'gone', 40);
check('the mouse comes back out after ~30 s', !!back);
// gudang shot with Joko + the mouse
await h.ev(() => { const K = window.__cat.kosgudang, a = K.joko; a.h.pathI = 2; a.h.body.x = 122.4; a.h.body.z = 26.3; a.h.yaw = -Math.PI / 2; a.h.state = 'patrol'; a.h.cooldown = 30; a.h.model.setMouth('smile'); K.carrying = true; a.h.resetNav(); const m = K.mice[0]; m.state = 'pause'; m.t = 99; m.x = 123.6; m.z = 26.1; });
await tp(122.3, 0.12, 21.6, 0);
await cam([118.6, 2.2, 23.6], [121.6, 0.7, 26.2]);
await gw(0.5);
await h.shot('kosgudang-gudang');
await camOff();
const jw = await h.ev(() => ({ pose: window.__cat.kosgudang.joko.h.walkPose, sack: window.__cat.kosgudang.sackObj.visible }));
check('Joko carries a sack (walkPose carry)', jw.pose === 'carry' && jw.sack, JSON.stringify(jw));

// ---------- album stickers ----------
const alb = await h.ev(() => { const c = window.__cat; c.save.kosgudang.napDays = 3; c.album.check(); return { b: c.save.badges || c.save.album || null, keys: Object.keys(c.save).filter((k) => /badge|album|sticker/i.test(k)) }; });
const badges = await h.ev(() => { const c = window.__cat; const s = JSON.stringify(c.save); return ['anakKos', 'pemburuTikus'].map((id) => s.includes('"' + id + '"')); });
check('stickers Anak Kos + Pemburu Tikus earned', badges.every(Boolean), JSON.stringify({ badges, keys: alb.keys }));

// ---------- hideout: the box in room 16 ----------
await gw(3);
await h.dialogs();
const hb = await tp(111.35, 3.5, 27.3, Math.PI / 2);
await pressE(0.6);
const hid = await h.ev(() => { const c = window.__cat, b = c.cat.body; const j = c.npcs.find((n) => n.name === 'joko'); const d = c.kosgudang.dewi.h; return { hidden: c.catHidden(), see: [j, d].map((n) => n.canSee(b.x, b.y, b.z)), st: c.cat.state }; });
check('room 16 box: hide → ctx.catHidden() and canSee false', hb === 'kardus_kos' && hid.hidden && hid.see.every((s) => !s), JSON.stringify({ hb, hid }));
await wake();
// teras chair (non-mischief)
await h.ev(() => { const a = window.__cat.kosgudang.ayu; a.h.pathI = 0; a.h.body.x = 111.3; a.h.body.y = 0.3; a.h.body.z = 26.6; a.h.state = 'wait'; a.h.waitT = 30; a.arrivedI = -1; a.act = ''; });
await gw(0.3);
await h.dialogs();
const ch = await tp(112.0, 0.3, 22.75, 0);
await pressE(0.6);
if ((await h.ev(() => window.__cat.cat.state)) !== 'ride') {
  console.log('chair retry', JSON.stringify(await h.ev(() => ({ st: window.__cat.cat.state, cur: window.__cat.interact.current?.id, dlg: window.__cat.dialogOpen, paused: window.__cat.paused, mode: window.__cat.mode }))));
  await h.dialogs(); await tp(112.0, 0.3, 22.75, 0); await pressE(0.6);
}
const sit = await h.ev(() => ({ s: window.__cat.cat.state, k: window.__cat.kosgudang.catSitting, y: window.__cat.cat.body.y }));
check('teras plastic chair: sit', ch === 'kursi_teras' && sit.s === 'ride' && sit.k, JSON.stringify({ ch, sit }));
await p.keyboard.down('KeyW'); await gw(0.4); await p.keyboard.up('KeyW');
check('moving gets up from the chair', (await h.ev(() => window.__cat.cat.state)) !== 'ride');

// ---------- the cat walks up the kos stairs (real input) to the rooms ----------
await h.dialogs();
await tp(110.5, 0.1, 21.0);
console.log('before stairs', JSON.stringify(await h.ev(() => ({ st: window.__cat.cat.state, dlg: window.__cat.dialogOpen, paused: window.__cat.paused, mode: window.__cat.mode }))));
let ok = true, r;
for (const [x, z] of [[112.0, 22.05], [106.5, 22.05], [104.9, 22.3], [104.9, 23.2], [108.5, 23.3], [108.5, 25.5]]) {
  r = await walkTo(x, z, 25, 0.45);
  if (r.d > 0.9) { ok = false; console.log('stuck before', x, z, r, await h.ev(() => { const c = window.__cat; return JSON.stringify({ st: c.cat.state, keys: [...c.input?.keys ?? []], mx: c.input?.mx, ov: !!c.camRig.override, cut: c.cutFreeze, og: c.cat.body.onGround, dlg: c.dialogOpen, paused: c.paused, mode: c.mode, carrying: c.cat.carrying }); })); break; }
}
check('cat walks up the kos stairs, along the selasar into room 15', ok && r.y > 3.3, JSON.stringify(r));

// ---------- night ----------
await h.ev(() => { const c = window.__cat; c.day.weather = 'malam'; c.day.resetWorld(); c.weatherSys.apply('malam'); c.day.timeLeft = 1e6; });
await gw(1);
const nt = await h.ev(() => {
  const c = window.__cat, K = c.kosgudang;
  const inRoom = (a, r) => { const R = { '13': [110.08, 112.52], '15': [107.28, 109.72] }[r]; const b = a.h.body; return b.x > R[0] && b.x < R[1] && b.z > 24.18 && b.z < 30.82; };
  return { joko: K.joko.h.active, ayu: K.ayu.h.active && inRoom(K.ayu, '13'), dewi: K.dewi.h.active && inRoom(K.dewi, '15'), glow: K.nightGlow.visible, mouse2: K.mice[1].enabled, pickup: K.pickup.root.visible };
});
check('night: Joko off, Ayu + Dewi inside their rooms, room lights on, 2nd mouse in the lorong, no pickup', !nt.joko && nt.ayu && nt.dewi && nt.glow && nt.mouse2 && !nt.pickup, JSON.stringify(nt));
await gw(25);
const nt2 = await h.ev(() => { const K = window.__cat.kosgudang; return [K.ayu.h.body.z, K.dewi.h.body.z].every((z) => z > 24.18); });
check('night: they stay inside', nt2);
await tp(108.5, 0.1, 17.0, 0);
await cam([108.0, 3.0, 15.5], [109.5, 2.4, 25.0]);
await gw(0.6);
await h.shot('kosgudang-night');
await camOff();
// night mischief still works (no worker): karung, kasur_kos, tikus
await doE('night karung', 'karung', 'karung', [119.1, 0.12, 22.8, 0]);
await wake();
await doE('night kasur_kos', 'kasur_k15', 'kasur_kos', [107.6, 3.5, 28.5, 0]);
await wake();
await h.ev(() => { const c = window.__cat, m = c.kosgudang.mice[0], b = c.cat.body; m.state = 'roam'; b.x = m.x + 0.2; b.z = m.z; b.y = m.y; c.cat.setState('free'); });
const ntk = await until(() => window.__cat.day.doneToday.has('tikus_gudang'), 3);
check('night: tikus_gudang still doable', !!ntk);
// rain: everyone works without umbrellas under the roofs, Ayu skips the jemuran
await h.ev(() => { const c = window.__cat; c.day.weather = 'hujan'; c.day.resetWorld(); c.weatherSys.apply('hujan'); });
await gw(0.5);
const rn = await h.ev(() => { const K = window.__cat.kosgudang; return { joko: K.joko.h.active, jemur: K.ayu.stops.some((s) => s.act === 'jemur') }; });
check('rain: Joko works, Ayu skips the jemuran', rn.joko && !rn.jemur, JSON.stringify(rn));
await h.close();
