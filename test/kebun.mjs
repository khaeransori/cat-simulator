// Weekly drop "Kebun Taman Pak Slamet": Pak Slamet the park gardener (route + chores: water, refill,
// sweep), the grasshopper task (talk → shoo 3 → report → jasmine garland + coins, sticker after 3
// days), the two new park mischiefs (bite the hose, jump into the leaf pile; he reacts and sweeps the
// pile up again), rain/night behaviour, new-day reset and old saves.
import { start, check } from './lib.mjs';
const h = await start();
try { await h.play(); } catch (e) { await h.dialogs(); await h.page.waitForFunction(() => window.__cat.mode === 'play', null, { timeout: 30000 }); }
await h.ev(() => (window.__cat.timeScale = 3));
const gw = async (sec) => {
  const t0 = await h.ev(() => window.__cat.time);
  for (let i = 0; i < 600; i++) { await h.wait(150); if ((await h.ev(() => window.__cat.time)) - t0 >= sec) return; }
};
const rate = await h.ev(async () => { const t0 = window.__cat.time, w0 = performance.now(); await new Promise((r) => setTimeout(r, 1000)); return (window.__cat.time - t0) / ((performance.now() - w0) / 1000); });
console.log('game-s per wall-s', rate.toFixed(2));
for (let i = 0; i < 6; i++) { await h.dialogs(10); await h.wait(300); if (!(await h.ev(() => window.__cat.dialogOpen))) break; }
await h.ev(() => { window.__cat.day.timeLeft = 1e6; });
const tpWait = async (x, y, z, yaw, id) => {
  await h.tp(x, y, z, yaw, 100);
  await h.page.waitForFunction((id) => window.__cat.interact.current?.id === id, id, { timeout: 8000 }).catch(() => {});
  return h.ev(() => window.__cat.interact.current?.id);
};

const info = await h.ev(() => { const C = window.__cat; const k = C.npcs.find((n) => n.name === 'slamet'); return { has: !!k, active: k?.active, save: JSON.stringify(C.save.kebun), m: ['selang', 'daun'].map((id) => !!C.interact.list.find((i) => i.id === id)).join(), bugs: C.kebun.bugs.filter((b) => b.g.visible).length }; });
check('Pak Slamet is in the park', info.has && info.active, JSON.stringify(info));
check('save has kebun key', info.save === '{"met":false,"got":false,"n":0}', info.save);
check('hose + leaf pile mischief exist', info.m === 'true,true', info.m);
check('3 grasshoppers out today', info.bugs === 3, String(info.bugs));

// he walks his loop and does each chore
await h.tp(-25, 0, 35, 0, 100);
const seen = await h.page.evaluate(async () => {
  const C = window.__cat, K = C.kebun, k = K.npc;
  k.reset();
  const out = new Set(); let dist = 0; let last = [k.body.x, k.body.z]; let water = false; let drops = false;
  const t0 = C.time;
  while (C.time - t0 < 70 && out.size < 3) {
    await new Promise((r) => setTimeout(r, 120));
    if (K.doing) out.add(K.doing);
    if (K.doing === 'water') { water = true; drops = drops || Math.abs(K.gembor.rotation.x - 0.5) < 0.01; }
    dist += Math.hypot(k.body.x - last[0], k.body.z - last[1]); last = [k.body.x, k.body.z];
  }
  return { chores: [...out].sort().join(','), dist, water, drops, t: C.time - t0 };
});
check('Pak Slamet walks his loop', seen.dist > 10, JSON.stringify(seen));
check('he waters, refills and sweeps', seen.chores === 'refill,sweep,water', JSON.stringify(seen));
check('the gembor tips while watering', seen.drops, JSON.stringify(seen));

const shotAt = async (name, x, y, z, yaw, pitch, dist) => {
  await h.ev(([x, y, z, yaw, pitch, dist]) => { const C = window.__cat, b = C.cat.body; b.x = x; b.y = y; b.z = z; b.vx = b.vz = 0; C.cat.yaw = yaw; C.cat.setState('free'); C.camRig.yaw = yaw; C.camRig.pitch = pitch; C.camRig.dist = dist; C.camRig.snap(C.cat); }, [x, y, z, yaw, pitch, dist]);
  await h.wait(900);
  await h.shot(name);
};
// photo: watering at the flower bed
await h.ev(() => { const k = window.__cat.kebun.npc; k.reset(); k.body.x = -3.5; k.body.z = 13.2; k.pathI = 0; k.state = 'wait'; k.stateT = 0; k.waitT = 60; });
await gw(1.5);
await shotAt('kebun-siram', -1.6, 0, 15.6, Math.PI * 0.8, 0.22, 4.2);
await shotAt('kebun-taman', 2.5, 0, 16.5, Math.PI * 0.95, 0.42, 8.5);

// talk: the grasshopper task
await h.ev(() => { const C = window.__cat; C.forceBugSpots = [0, 1, 3]; C.kebun.reset(); C.npcs.forEach((n) => (n.cooldown = 0)); const k = C.kebun.npc; k.body.x = -3.5; k.body.z = 13.2; k.pathI = 0; k.state = 'wait'; k.stateT = 1; k.waitT = 60; });
const near = await tpWait(-3.5, 0, 14.6, Math.PI, 'slamet');
check('talk to Pak Slamet offered', near === 'slamet', String(near));
await h.key('KeyE', 600);
const dlg = await h.ev(() => document.getElementById('dlgWho').textContent + ' | ' + document.getElementById('dlgTxt').textContent);
await h.shot('kebun-talk');
await h.dialogs(6);
check('dialog with Pak Slamet', dlg.includes('Pak Slamet'), dlg);
check('met + talked', await h.ev(() => window.__cat.kebun.talked && window.__cat.save.kebun.met));

// shoo the 3 grasshoppers with the real action button
await h.ev(() => window.__cat.kebun.bugs.forEach((b) => { b.hopT = 999; b.hop = 0; b.pos.copy(b.home); b.g.position.copy(b.home); }));
await shotAt('kebun-belalang', 0.6, 0, 13.9, Math.PI, 0.2, 2.6);
for (let i = 0; i < 3; i++) {
  const p = await h.ev((i) => { const b = window.__cat.kebun.bugs[i]; return [b.pos.x, b.pos.z]; }, i);
  const id = await tpWait(p[0], 0, p[1] + 0.6, Math.PI, 'belalang' + i);
  check('grasshopper ' + (i + 1) + ' offered', id === 'belalang' + i, String(id));
  await h.key('KeyE', 300);
  await gw(0.8);
}
const sh = await h.ev(() => ({ n: window.__cat.kebun.shooed, ready: window.__cat.kebun.ready(), states: window.__cat.kebun.bugs.map((b) => b.state).join() }));
check('3 grasshoppers shooed, report ready', sh.n === 3 && sh.ready, JSON.stringify(sh));
await gw(2.5);
check('grasshoppers flew away', await h.ev(() => window.__cat.kebun.bugs.every((b) => b.state === 'gone' && !b.g.visible)));

// report: jasmine garland + coins
await h.ev(() => { const C = window.__cat; C.cat.lastMischiefT = -999; const k = C.kebun.npc; k.body.x = -3.5; k.body.z = 13.2; k.pathI = 0; k.state = 'wait'; k.stateT = 1; k.waitT = 60; k.cooldown = 30; });
const near2 = await tpWait(-3.5, 0, 14.6, Math.PI, 'slamet');
const lab = await h.ev(() => window.__cat.interact.current?.label?.());
check('report offered', near2 === 'slamet' && lab === 'a_report', near2 + ':' + lab);
const c0 = await h.ev(() => window.__cat.save.coins);
await h.key('KeyE', 600);
await h.dialogs(6);
await h.wait(500);
const rew = await h.ev(() => { const C = window.__cat; return { owned: !!C.save.owned['neck:melati'], n: C.save.kebun.n, got: C.save.kebun.got, coins: C.save.coins }; });
check('reward: Kalung melati + coins', rew.owned && rew.got && rew.n === 1 && rew.coins >= c0 + 15, JSON.stringify(rew));
check('no second talk prompt today', (await h.ev(() => window.__cat.interact.current?.id || '')) !== 'slamet');
await h.page.waitForFunction(() => document.getElementById('banner')?.hidden !== false || getComputedStyle(document.getElementById('banner')).opacity === '0', null, { timeout: 15000 }).catch(() => {});
await h.ev(() => { const C = window.__cat; C.save.look.neck = 'melati'; C.cat.model.setLook(C.save.look); });
await shotAt('kebun-cat-melati', -2, 0, 15.5, Math.PI, 0.12, 2.4);
check('cat wears the jasmine garland', await h.ev(() => window.__cat.cat.model.neckAcc.children.length >= 9));

// mischief: bite the hose (he is close at the tap → reacts)
await h.ev(() => { const C = window.__cat; C.npcs.forEach((n) => (n.cooldown = 0)); const k = C.kebun.npc; k.body.x = 6.5; k.body.z = 7.1; k.pathI = 2; k.state = 'wait'; k.stateT = 1; k.waitT = 60; });
const nh = await tpWait(5.15, 0, 9.7, Math.PI, 'selang');
check('hose mischief offered', nh === 'selang', String(nh));
await h.key('KeyE', 200);
let s = '';
for (let i = 0; i < 20 && !['alert', 'chase', 'giveup'].includes(s); i++) { s = await h.ev(() => window.__cat.kebun.npc.state); if (!['alert', 'chase', 'giveup'].includes(s)) await h.wait(150); }
check('hose: mischief counted', (await h.done()).includes('selang'));
check('hose: water sprays', await h.ev(() => window.__cat.kebun.spray.visible));
check('hose: Pak Slamet reacts', ['alert', 'chase', 'giveup'].includes(s), s);
await h.ev(() => { const C = window.__cat, b = C.cat.body; C.camRig.yaw = Math.PI * 0.85; C.camRig.pitch = 0.3; C.camRig.dist = 5; C.camRig.snap(C.cat); });
await h.wait(300);
await h.shot('kebun-selang');

// mischief: jump into the leaf pile, then he sweeps it back up
await gw(4);
await h.ev(() => { const C = window.__cat; C.cat.lastMischiefT = -999; const k = C.kebun.npc; k.reset(); k.body.x = -3.5; k.body.z = 13.2; k.pathI = 0; k.state = 'wait'; k.stateT = 1; k.waitT = 60; k.cooldown = 30; });
const nd = await tpWait(8.0, 0, 11.7, Math.PI, 'daun');
check('leaf pile mischief offered', nd === 'daun', String(nd));
await h.key('KeyE', 300);
check('leaf pile: counted + scattered', (await h.done()).includes('daun') && (await h.ev(() => window.__cat.kebun.pileOff && window.__cat.kebun.scattered.visible)));
await gw(0.6);
await h.ev(() => { const C = window.__cat; C.camRig.yaw = Math.PI * 0.8; C.camRig.pitch = 0.35; C.camRig.dist = 4.5; C.camRig.snap(C.cat); });
await h.wait(300);
await h.shot('kebun-daun');
check('leaf pile: no second jump while scattered', (await h.ev(() => window.__cat.interact.current?.id || '')) !== 'daun');
await h.tp(-25, 0, 35, 0, 100);
await h.ev(() => { const C = window.__cat; const k = C.kebun.npc; k.cooldown = 0; k.body.x = 7.1; k.body.z = 13.5; k.pathI = 3; k.state = 'wait'; k.stateT = 0; k.waitT = 1; });
await gw(9);
const sw = await h.ev(() => ({ off: window.__cat.kebun.pileOff, swept: window.__cat.kebun.swept }));
check('Pak Slamet sweeps the pile back up', !sw.off && sw.swept >= 1, JSON.stringify(sw));

// rain: no watering, umbrella; night: home and no grasshoppers
const rain = await h.page.evaluate(async () => {
  const C = window.__cat; C.weatherSys.apply('hujan');
  const K = C.kebun, k = K.npc; k.body.x = -3.5; k.body.z = 13.2; k.pathI = 0; k.state = 'wait'; k.stateT = 0; k.waitT = 0;
  const t0 = C.time; while (C.time - t0 < 1) await new Promise((r) => setTimeout(r, 100));
  const r = { active: k.active, doing: K.doing, umb: !!k.model.umbrella?.visible };
  C.weatherSys.apply('cerah'); return r;
});
check('rain: out with an umbrella, no watering', rain.active && rain.doing === '' && rain.umb, JSON.stringify(rain));
const night = await h.page.evaluate(async () => {
  const C = window.__cat; C.weather = 'malam'; C.day.weather = 'malam'; C.day.resetWorld(); C.weatherSys.apply('malam');
  const t0 = C.time; while (C.time - t0 < 0.5) await new Promise((r) => setTimeout(r, 100));
  const r = { active: C.kebun.npc.active, bugs: C.kebun.bugs.some((b) => b.g.visible) };
  C.weather = 'cerah'; C.day.weather = 'cerah'; C.weatherSys.apply('cerah'); return r;
});
check('night: Pak Slamet at home, no grasshoppers', !night.active && !night.bugs, JSON.stringify(night));

// new day: everything back
const nday = await h.ev(() => { const C = window.__cat; C.day.resetWorld(); const K = C.kebun; return { talked: K.talked, rewarded: K.rewarded, shooed: K.shooed, pile: K.pile.visible, bugs: K.bugs.filter((b) => b.state === 'idle').length, active: K.npc.active }; });
check('new day resets the garden', !nday.talked && !nday.rewarded && nday.shooed === 0 && nday.pile && nday.bugs === 3 && nday.active, JSON.stringify(nday));

// 3rd day: sticker, coins only (bugs shooed before talking count too)
await h.ev(() => { const C = window.__cat; C.save.kebun.n = 2; C.kebun.shooed = 3; C.kebun.talked = true; C.cat.lastMischiefT = -999; const k = C.kebun.npc; k.body.x = -3.5; k.body.z = 13.2; k.pathI = 0; k.state = 'wait'; k.stateT = 1; k.waitT = 60; k.cooldown = 30; });
const n3 = await tpWait(-3.5, 0, 14.6, Math.PI, 'slamet');
check('report offered on day 3', n3 === 'slamet', String(n3));
const c1 = await h.ev(() => window.__cat.save.coins);
await h.key('KeyE', 600);
await h.dialogs(6);
await h.wait(800);
const st3 = await h.ev(() => { const C = window.__cat; return { n: C.save.kebun.n, coins: C.save.coins, badge: !!C.save.album.badges.kebun3 }; });
check('3rd day: +5 coins and sticker Penjaga Kebun', st3.n === 3 && st3.coins >= c1 + 5 && st3.badge, JSON.stringify(st3));

// old save without the key loads
await h.ev(() => { const raw = JSON.parse(localStorage.getItem('cat-sim-sebelum-mama-pulang-v1')); delete raw.kebun; localStorage.setItem('cat-sim-sebelum-mama-pulang-v1', JSON.stringify(raw)); });
await h.page.reload();
await h.page.waitForFunction(() => !!window.__cat?.ui, null, { timeout: 60000 });
const ms = await h.ev(() => JSON.stringify(window.__cat.save.kebun));
check('old save loads with kebun defaults', ms === '{"met":false,"got":false,"n":0}', ms);
check('no page errors', h.errs.length === 0, h.errs.slice(0, 3).join(' | '));
await h.close();
