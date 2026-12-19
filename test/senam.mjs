// Weekly drop "Senam Pagi di Taman": Bu Ratna (instructor) + Bu Wati + Pak Harto do morning exercise
// on the park lawn (moves loop, music), the cat joins on the yellow mat (3x Senam → headband + coins,
// sticker after 3 days), two mischiefs (unplug the speaker, push the gym ball) with reactions, the
// class ends mid-day and they walk out of the park, rain/night: no class, new-day reset, old saves.
import { start, check } from './lib.mjs';
const h = await start();
try { await h.play(); } catch (e) { await h.dialogs(); await h.page.waitForFunction(() => window.__cat.mode === 'play', null, { timeout: 30000 }); }
await h.ev(() => (window.__cat.timeScale = 3));
const gw = async (sec) => {
  const t0 = await h.ev(() => window.__cat.time);
  for (let i = 0; i < 800; i++) { await h.wait(150); if ((await h.ev(() => window.__cat.time)) - t0 >= sec) return; }
};
const rate = await h.ev(async () => { const t0 = window.__cat.time, w0 = performance.now(); await new Promise((r) => setTimeout(r, 1000)); return (window.__cat.time - t0) / ((performance.now() - w0) / 1000); });
console.log('game-s per wall-s', rate.toFixed(2));
for (let i = 0; i < 6; i++) { await h.dialogs(10); await h.wait(300); if (!(await h.ev(() => window.__cat.dialogOpen))) break; }
// a sunny day, long enough that the class does not end during the test
await h.ev(() => { const C = window.__cat; C.weather = 'cerah'; C.day.weather = 'cerah'; C.weatherSys.apply('cerah'); C.day.timeLeft = C.day.len; C.senam.reset(); C.day.timeLeft = 1e6; C.day.len = 1e6; });
const tpWait = async (x, y, z, yaw, id) => {
  await h.tp(x, y, z, yaw, 100);
  await h.page.waitForFunction((id) => window.__cat.interact.current?.id === id, id, { timeout: 8000 }).catch(() => {});
  return h.ev(() => window.__cat.interact.current?.id);
};
const shotAt = async (name, x, y, z, yaw, pitch, dist) => {
  await h.ev(([x, y, z, yaw, pitch, dist]) => { const C = window.__cat, b = C.cat.body; b.x = x; b.y = y; b.z = z; b.vx = b.vz = 0; C.cat.yaw = yaw; C.cat.setState('free'); C.camRig.yaw = yaw; C.camRig.pitch = pitch; C.camRig.dist = dist; C.camRig.snap(C.cat); }, [x, y, z, yaw, pitch, dist]);
  await h.wait(900);
  await h.shot(name);
};

const info = await h.ev(() => { const C = window.__cat; const n = ['ratna', 'wati', 'harto'].map((k) => C.npcs.find((x) => x.name === k)); return { has: n.every(Boolean), active: n.map((x) => x?.active).join(), save: JSON.stringify(C.save.senam), m: ['salon', 'bola_senam'].map((id) => !!C.interact.list.find((i) => i.id === id)).join(), gear: C.senam.gear.visible, on: C.senam.classOn() }; });
check('Bu Ratna, Bu Wati, Pak Harto in the park', info.has && info.active === 'true,true,true', JSON.stringify(info));
check('class is on, gear set up', info.on && info.gear, JSON.stringify(info));
check('save has senam key', info.save === '{"met":false,"got":false,"n":0}', info.save);
check('speaker + gym ball mischief exist', info.m === 'true,true', info.m);

// they really exercise: arm poses change with the moves, music notes play
const moves = await h.page.evaluate(async () => {
  const C = window.__cat, S = C.senam; const seen = new Set(); const arms = new Set();
  const t0 = C.time;
  while (C.time - t0 < 6) { await new Promise((r) => setTimeout(r, 100)); seen.add(S.move); arms.add(S.wati.model.armL.rotation.x.toFixed(1) + '/' + S.ratna.model.armR.rotation.z.toFixed(1)); }
  return { moves: [...seen].sort().join(), arms: arms.size, notes: S.noteI };
});
check('all 4 moves in the loop', moves.moves === '0,1,2,3', JSON.stringify(moves));
check('arms move with the music', moves.arms >= 4, JSON.stringify(moves));
await h.tp(-3, 0, 29.5, Math.PI, 100);
const n0 = await h.ev(() => window.__cat.senam.noteI);
await gw(2);
check('music plays near the speaker', (await h.ev(() => window.__cat.senam.noteI)) > n0);

// photo: the class seen from the cat's mat side
await h.page.waitForFunction(() => window.__cat.senam.move === 0, null, { timeout: 20000 }).catch(() => {});
await shotAt('senam-kelas', -3, 0, 30.2, Math.PI, 0.2, 5.5);
await h.page.waitForFunction(() => window.__cat.senam.move === 1, null, { timeout: 20000 }).catch(() => {});
await shotAt('senam-samping', 1.8, 0, 26.2, -Math.PI * 0.62, 0.25, 6.5);

// talk to Bu Ratna
await h.ev(() => { const C = window.__cat; C.cat.lastMischiefT = -999; C.npcs.forEach((n) => (n.cooldown = 0)); });
const near = await tpWait(-3, 0, 25.9, Math.PI, 'ratna');
check('talk to Bu Ratna offered', near === 'ratna', String(near));
await h.key('KeyE', 600);
const dlg = await h.ev(() => document.getElementById('dlgWho').textContent + ' | ' + document.getElementById('dlgTxt').textContent);
await h.shot('senam-talk');
await h.dialogs(6);
check('dialog with Bu Ratna', dlg.includes('Bu Ratna'), dlg);
check('met + talked', await h.ev(() => window.__cat.senam.talked && window.__cat.save.senam.met));

// exercise on the yellow mat with the real action button
const c0 = await h.ev(() => window.__cat.save.coins);
for (let i = 0; i < 3; i++) {
  const id = await tpWait(-3, 0, 27.5, Math.PI, 'senam');
  check('Senam offered (' + (i + 1) + ')', id === 'senam', String(id));
  await h.key('KeyE', 200);
  if (i === 1) { await gw(0.15); await h.ev(() => { const C = window.__cat; C.camRig.yaw = Math.PI * 0.85; C.camRig.pitch = 0.2; C.camRig.dist = 3.2; C.camRig.snap(C.cat); }); await h.wait(150); await h.shot('senam-kucing-lompat'); }
  await h.page.waitForFunction(() => window.__cat.cat.state === 'free', null, { timeout: 15000 }).catch(() => {});
  await gw(0.4);
}
check('3 moves done', (await h.ev(() => window.__cat.senam.moves)) === 3);
await h.page.waitForFunction(() => window.__cat.dialogOpen, null, { timeout: 15000 }).catch(() => {});
const dlg2 = await h.ev(() => document.getElementById('dlgTxt').textContent);
await h.dialogs(6);
await h.wait(500);
const rew = await h.ev(() => { const C = window.__cat; return { owned: !!C.save.owned['head:ikatKepala'], n: C.save.senam.n, got: C.save.senam.got, coins: C.save.coins }; });
check('praise dialog', dlg2.length > 5, dlg2);
check('reward: Ikat kepala senam + coins', rew.owned && rew.got && rew.n === 1 && rew.coins >= c0 + 15, JSON.stringify(rew));
check('no more Senam today', (await h.ev(() => window.__cat.interact.current?.id || '')) !== 'senam');
await h.page.waitForFunction(() => document.getElementById('banner')?.hidden !== false || getComputedStyle(document.getElementById('banner')).opacity === '0', null, { timeout: 15000 }).catch(() => {});
await h.ev(() => { const C = window.__cat; C.save.look.head = 'ikatKepala'; C.cat.model.setLook(C.save.look); });
await shotAt('senam-ikat-kepala', -3, 0, 27.0, Math.PI, 0.12, 2.2);
check('cat wears the headband', await h.ev(() => window.__cat.cat.model.headAcc.children.length >= 7));

// mischief: unplug the speaker → music stops, Bu Ratna reacts, plugs it back later
await h.ev(() => { const C = window.__cat; C.cat.lastMischiefT = -999; C.npcs.forEach((n) => (n.cooldown = 0)); });
const ns = await tpWait(-5.1, 0, 25.3, Math.PI, 'salon');
check('unplug offered', ns === 'salon', String(ns));
await h.key('KeyE', 200);
let st = '';
for (let i = 0; i < 20 && !['alert', 'chase', 'giveup'].includes(st); i++) { st = await h.ev(() => window.__cat.senam.ratna.state); if (!['alert', 'chase', 'giveup'].includes(st)) await h.wait(150); }
check('unplug: mischief counted', (await h.done()).includes('salon'));
check('unplug: music off', await h.ev(() => window.__cat.senam.musicOff > 0));
check('unplug: Bu Ratna reacts', ['alert', 'chase', 'giveup'].includes(st), st);
await h.ev(() => { const C = window.__cat; C.camRig.yaw = Math.PI * 0.8; C.camRig.pitch = 0.3; C.camRig.dist = 4; C.camRig.snap(C.cat); });
await h.wait(300);
await h.shot('senam-salon');
await h.tp(-25, 0, 35, 0, 100);
await gw(8);
check('speaker plugged back in', await h.ev(() => window.__cat.senam.musicOff <= 0));

// mischief: push the gym ball → rolls, Pak Harto reacts, ball comes back
await gw(3);
await h.ev(() => { const C = window.__cat; C.cat.lastMischiefT = -999; C.npcs.forEach((n) => { n.cooldown = 0; if (n.state !== 'patrol' && ['ratna', 'wati', 'harto'].includes(n.name)) { n.state = 'patrol'; n.body.x = n.home.x; n.body.z = n.home.z; } }); });
const nb = await tpWait(-0.4, 0, 25.3, Math.PI, 'bola_senam');
check('push ball offered', nb === 'bola_senam', String(nb));
const b0 = await h.ev(() => [window.__cat.senam.ball.position.x, window.__cat.senam.ball.position.z]);
await h.key('KeyE', 200);
await gw(1.2);
const b1 = await h.ev(() => ({ p: [window.__cat.senam.ball.position.x, window.__cat.senam.ball.position.z], s: window.__cat.senam.harto.state }));
check('ball: mischief counted', (await h.done()).includes('bola_senam'));
check('ball rolls away', Math.hypot(b1.p[0] - b0[0], b1.p[1] - b0[1]) > 0.8, JSON.stringify(b1));
check('ball: Pak Harto reacts', ['alert', 'chase', 'giveup', 'return'].includes(b1.s), b1.s);
await h.tp(-25, 0, 35, 0, 100);
await gw(7);
check('ball is back', await h.ev(() => window.__cat.senam.ball.position.distanceTo({ x: -0.4, y: 0, z: 24.5 }) < 0.01 || (window.__cat.senam.ballT <= 0 && Math.hypot(window.__cat.senam.ball.position.x + 0.4, window.__cat.senam.ball.position.z - 24.5) < 0.01)));

// the class ends: they walk out of the park and are gone
const leave = await h.page.evaluate(async () => {
  const C = window.__cat, S = C.senam;
  C.npcs.forEach((n) => (n.cooldown = 30));
  C.day.len = 300; C.day.timeLeft = 300 * (1 - 0.56);
  const t0 = C.time; let maxZ = 0, minX = 0, leaving = false;
  while (C.time - t0 < 70 && !S.left) {
    await new Promise((r) => setTimeout(r, 150));
    C.day.timeLeft = 300 * (1 - 0.56);
    leaving = leaving || S.leaving;
    minX = Math.min(minX, S.ratna.body.x);
  }
  return { leaving, left: S.left, active: S.people.map((p) => p.active).join(), gear: S.gear.visible, minX, t: C.time - t0, on: S.classOn() };
});
check('class ends and they walk home', leave.leaving && leave.left && leave.active === 'false,false,false' && leave.minX < -20, JSON.stringify(leave));
check('gear packed up', !leave.gear && !leave.on, JSON.stringify(leave));
check('no Senam / mischief after class', await h.ev(() => { const C = window.__cat; return ['senam', 'salon', 'bola_senam', 'ratna'].every((id) => !C.interact.list.find((i) => i.id === id).enabled()); }));

// rain + night: no class
const wx = await h.page.evaluate(async () => {
  const C = window.__cat, out = {};
  for (const w of ['hujan', 'malam']) {
    C.weather = w; C.day.weather = w; C.day.resetWorld(); C.weatherSys.apply(w);
    const t0 = C.time; while (C.time - t0 < 0.5) await new Promise((r) => setTimeout(r, 100));
    out[w] = { active: C.senam.people.some((p) => p.active), gear: C.senam.gear.visible };
  }
  C.weather = 'cerah'; C.day.weather = 'cerah'; C.day.resetWorld(); C.weatherSys.apply('cerah'); C.day.timeLeft = 1e6; C.day.len = 1e6;
  return out;
});
check('rain: no class', !wx.hujan.active && !wx.hujan.gear, JSON.stringify(wx));
check('night: no class', !wx.malam.active && !wx.malam.gear, JSON.stringify(wx));
const nday = await h.ev(() => { const S = window.__cat.senam; return { talked: S.talked, moves: S.moves, rewarded: S.rewarded, left: S.left, on: S.classOn(), active: S.people.map((p) => p.active).join() }; });
check('new sunny day: class back, task reset', !nday.talked && nday.moves === 0 && !nday.rewarded && !nday.left && nday.on && nday.active === 'true,true,true', JSON.stringify(nday));

// 3rd day: +5 and the sticker Kucing Sehat
await h.ev(() => { const C = window.__cat; C.save.senam.n = 2; C.cat.lastMischiefT = -999; C.npcs.forEach((n) => (n.cooldown = 30)); });
const c1 = await h.ev(() => window.__cat.save.coins);
for (let i = 0; i < 3; i++) {
  await tpWait(-3, 0, 27.5, Math.PI, 'senam');
  await h.key('KeyE', 200);
  await h.page.waitForFunction(() => window.__cat.cat.state === 'free', null, { timeout: 15000 }).catch(() => {});
  await gw(0.4);
}
await h.page.waitForFunction(() => window.__cat.dialogOpen, null, { timeout: 15000 }).catch(() => {});
await h.dialogs(6);
await h.wait(800);
const st3 = await h.ev(() => { const C = window.__cat; return { n: C.save.senam.n, coins: C.save.coins, badge: !!C.save.album.badges.senam3 }; });
check('3rd day: +5 coins and sticker Kucing Sehat', st3.n === 3 && st3.coins >= c1 + 5 && st3.badge, JSON.stringify(st3));

// old save without the key loads
await h.ev(() => { const raw = JSON.parse(localStorage.getItem('cat-sim-sebelum-mama-pulang-v1')); delete raw.senam; localStorage.setItem('cat-sim-sebelum-mama-pulang-v1', JSON.stringify(raw)); });
await h.page.reload();
await h.page.waitForFunction(() => !!window.__cat?.ui, null, { timeout: 60000 });
const ms = await h.ev(() => JSON.stringify(window.__cat.save.senam));
check('old save loads with senam defaults', ms === '{"met":false,"got":false,"n":0}', ms);
check('no page errors', h.errs.length === 0, h.errs.slice(0, 3).join(' | '));
await h.close();
