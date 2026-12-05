// Weekly drop "Mancing di Sungai": the new river fishing spot (5 river fish), Pak Karyo the river
// angler (route, fishing at his spot, talk → wish fish → catch it at the river → show it → caping +
// sticker), cheering on river catches, the bait-tin mischief (he reacts), night = he stays home,
// new day resets, old saves load.
import { start, check } from './lib.mjs';
const h = await start();
try { await h.play(); } catch (e) { await h.dialogs(); await h.page.waitForFunction(() => window.__cat.mode === 'play', null, { timeout: 30000 }); }
await h.ev(() => (window.__cat.timeScale = 3));
const gw = async (sec) => {
  const t0 = await h.ev(() => window.__cat.time);
  for (let i = 0; i < 400; i++) { await h.wait(150); if ((await h.ev(() => window.__cat.time)) - t0 >= sec) return; }
};
const rate = await h.ev(async () => { const t0 = window.__cat.time, w0 = performance.now(); await new Promise((r) => setTimeout(r, 1000)); return (window.__cat.time - t0) / ((performance.now() - w0) / 1000); });
console.log('game-s per wall-s', rate.toFixed(2));
for (let i = 0; i < 6; i++) { await h.dialogs(10); await h.wait(300); if (!(await h.ev(() => window.__cat.dialogOpen))) break; }

const info = await h.ev(() => { const C = window.__cat; const k = C.npcs.find((n) => n.name === 'karyo'); return { has: !!k, save: JSON.stringify(C.save.karyo), active: k?.active, spot: !!window.__catDev.SPOTS.find((s) => s.id === 'sungai'), fish: Object.values(window.__catDev.FBY).filter((f) => f.spot === 'sungai').map((f) => f.id).join(',') }; });
check('Pak Karyo is in the world', info.has && info.active, JSON.stringify(info));
check('save has karyo key', info.save === '{"met":false,"got":false,"n":0}', info.save);
check('river spot + 5 river fish', info.spot && info.fish.split(',').length === 5, info.fish);

// he walks his route and goes back to fishing
await h.tp(-25, 0, 35, 0, 100);
const p0 = await h.ev(() => { const k = window.__cat.npcs.find((n) => n.name === 'karyo'); k.state = 'patrol'; k.pathI = 2; return [k.body.x, k.body.z]; });
await gw(10);
const p1 = await h.ev(() => { const k = window.__cat.npcs.find((n) => n.name === 'karyo'); return [k.body.x, k.body.z, k.pathI, k.state]; });
check('Pak Karyo walks the river bank', Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 3, JSON.stringify([p0, p1]));
// put him at his spot: he fishes (rod + float in the water)
await h.ev(() => { const k = window.__cat.npcs.find((n) => n.name === 'karyo'); k.reset(); k.pathI = 0; k.state = 'wait'; k.stateT = 0; k.waitT = 2; });
await gw(1.5);
const fish = await h.ev(() => { const K = window.__cat.karyo; const k = K.npc; return { fishing: K.fishing, float: K.float.visible, wait: k.waitT, x: k.body.x, z: k.body.z }; });
check('he fishes at his spot (float in the water)', fish.fishing && fish.float && fish.wait > 20, JSON.stringify(fish));

const shotAt = async (name, x, y, z, yaw, pitch, dist) => {
  await h.ev(([x, y, z, yaw, pitch, dist]) => { const C = window.__cat, b = C.cat.body; b.x = x; b.y = y; b.z = z; b.vx = b.vz = 0; C.cat.yaw = yaw; C.cat.setState('free'); C.camRig.yaw = yaw; C.camRig.pitch = pitch; C.camRig.dist = dist; C.camRig.snap(C.cat); }, [x, y, z, yaw, pitch, dist]);
  await h.wait(900);
  await h.shot(name);
};
await shotAt('karyo-fishing', 16.2, 0, 46.6, Math.PI * 0.82, 0.25, 4.5);
await shotAt('karyo-river', 14.5, 0, 45.2, Math.PI * 0.95, 0.4, 7.5);

// talk: he wishes for a fish
await h.ev(() => { const C = window.__cat; C.forceKaryoFish = 'gabus'; C.karyo.reset(); C.npcs.forEach((n) => (n.cooldown = 0)); });
const near = await h.tp(17.6, 0, 47.6, 0, 500);
check('talk to Pak Karyo offered', near === 'karyo', String(near));
await h.key('KeyE', 600);
const dlg = await h.ev(() => document.getElementById('dlgWho').textContent + ' | ' + document.getElementById('dlgTxt').textContent);
await h.shot('karyo-talk');
await h.dialogs(6);
check('dialog with Pak Karyo', dlg.includes('Pak Karyo'), dlg);
check('met + talked + wish = gabus', await h.ev(() => window.__cat.karyo.talked && window.__cat.save.karyo.met && window.__cat.karyo.want === 'gabus'));

// fish at the river spot (real minigame), force the bite to be his fish
await h.dialogs();
const nearF = await h.tp(12, 0.3, 50.3, 0, 500);
check('river fishing spot offered', nearF === 'fishing_sungai', String(nearF));
await h.key('KeyE', 400);
const st = await h.ev(() => ({ a: window.__cat.fishing.active, s: window.__cat.fishing.spot.id }));
check('fishing starts at the river', st.a && st.s === 'sungai', JSON.stringify(st));
await h.ev(() => { const f = window.__cat.fishing; f.pickFish = () => window.__catDev.FBY.gabus; f.t = 0; f.waitFor = 0.05; });
await h.page.waitForFunction(() => window.__cat.fishing.phase === 'bite', null, { timeout: 15000 });
await h.ev(() => (window.__cat.fishing.t = -30));
await h.key('KeyE', 100);
await h.page.waitForFunction(() => window.__cat.fishing.phase === 'reel', null, { timeout: 15000 });
await h.ev(() => { const f = window.__cat.fishing; f.speed = 0; f.marker = f.zoneC; });
await h.wait(100);
const cheers0 = await h.ev(() => window.__cat.karyo.cheers);
await h.key('KeyE', 500);
await h.shot('karyo-catch');
const got = await h.ev(() => ({ n: window.__cat.save.fish.gabus || 0, caught: window.__cat.karyo.caught, cheers: window.__cat.karyo.cheers }));
check('caught gabus at the river', got.n === 1 && got.caught, JSON.stringify(got));
check('Pak Karyo cheers the catch', got.cheers === cheers0 + 1, JSON.stringify(got));
await h.ev(() => (window.__cat.fishing.exitReq = true));
await h.wait(500);
await h.ev(() => delete window.__cat.fishing.pickFish);

// show it to him: caping + coins
await h.ev(() => { const k = window.__cat.karyo.npc; k.state = 'wait'; k.stateT = 0; k.waitT = 30; k.cooldown = 0; });
const near2 = await h.tp(17.6, 0, 47.6, 0, 600);
const lab = await h.ev(() => window.__cat.interact.current?.label?.());
check('show offered', near2 === 'karyo' && lab === 'a_show', near2 + ':' + lab);
const c0 = await h.ev(() => window.__cat.save.coins);
await h.key('KeyE', 600);
await h.dialogs(6);
await h.wait(500);
const rew = await h.ev(() => { const C = window.__cat; return { owned: !!C.save.owned['head:caping'], n: C.save.karyo.n, got: C.save.karyo.got, coins: C.save.coins, shown: C.karyo.shown }; });
check('reward: Caping + coins', rew.owned && rew.got && rew.n === 1 && rew.coins >= c0 + 15 && rew.shown, JSON.stringify(rew));
check('no second talk prompt today', (await h.ev(() => window.__cat.interact.current?.id || '')) !== 'karyo');

// wear the caping
await h.page.waitForFunction(() => document.getElementById('banner')?.hidden !== false || getComputedStyle(document.getElementById('banner')).opacity === '0', null, { timeout: 15000 }).catch(() => {});
await h.ev(() => { const C = window.__cat; C.save.look.head = 'caping'; C.cat.model.setLook(C.save.look); });
await shotAt('karyo-cat-caping', 15, 0, 46, Math.PI, 0.18, 3.0);
check('cat wears the caping', await h.ev(() => window.__cat.cat.model.headAcc.children.length >= 3));

// bait tin mischief: he reacts
await h.ev(() => { const C = window.__cat; C.npcs.forEach((n) => (n.cooldown = 0)); const k = C.karyo.npc; k.state = 'wait'; k.stateT = 0; k.waitT = 30; });
const near3 = await h.tp(16.75, 0, 48.15, 0, 500);
check('bait tin mischief offered', near3 === 'umpan', String(near3));
await h.key('KeyE', 200);
let s = '';
for (let i = 0; i < 20 && !['alert', 'chase', 'giveup'].includes(s); i++) { s = await h.ev(() => window.__cat.karyo.npc.state); if (!['alert', 'chase', 'giveup'].includes(s)) await h.wait(150); }
check('bait tin: mischief counted', (await h.done()).includes('umpan'));
check('bait tin: Pak Karyo reacts', ['alert', 'chase', 'giveup'].includes(s), s);
await h.shot('karyo-umpan');

// any river catch near him: a bottle => "keep the river clean"
await h.ev(() => { const C = window.__cat; C.karyo.cheerCd = 0; C.fishing.caught(window.__catDev.FBY.botol, 20); });
check('bottle catch makes him talk', await h.ev(() => window.__cat.karyo.cheers >= 2));

// night: home; new day: new wish, tin upright
const night = await h.ev(() => { const C = window.__cat; C.weatherSys.apply('malam'); const a = C.karyo.npc.active; C.weatherSys.apply('cerah'); return a; });
check('night: Pak Karyo not out', night === false);
const nd = await h.ev(() => { const C = window.__cat; C.forceKaryoFish = 'wader'; C.day.resetWorld(); const K = C.karyo; return { want: K.want, talked: K.talked, caught: K.caught, shown: K.shown, tin: K.tin.rotation.z, active: K.npc.active }; });
check('new day resets Pak Karyo', nd.want === 'wader' && !nd.talked && !nd.caught && !nd.shown && nd.tin === 0 && nd.active, JSON.stringify(nd));
// a different fish does not count
await h.ev(() => { const C = window.__cat; C.karyo.talked = true; C.cat.body.x = 12; C.cat.body.z = 50.3; C.fishing.caught(window.__catDev.FBY.gabus, 30); });
check('other fish does not fulfil the wish', await h.ev(() => !window.__cat.karyo.caught));
// sticker after 3 shown days, second reward is coins only
await h.ev(() => { const C = window.__cat; C.save.karyo.n = 2; C.fishing.caught(window.__catDev.FBY.wader, 9); });
await h.ev(() => { const C = window.__cat; C.cat.lastMischiefT = -999; const k = C.karyo.npc; k.state = 'wait'; k.stateT = 0; k.waitT = 30; k.cooldown = 30; k.body.x = 17.6; k.body.z = 49.05; });
const near5 = await h.tp(17.6, 0, 47.6, 0, 600);
check('show offered on day 3', near5 === 'karyo', String(near5));
const c1 = await h.ev(() => window.__cat.save.coins);
await h.key('KeyE', 600);
await h.dialogs(6);
await h.wait(800);
const st3 = await h.ev(() => { const C = window.__cat; return { n: C.save.karyo.n, coins: C.save.coins, badge: !!C.save.album.badges.karyo3 }; });
check('3rd day: +5 coins and sticker Juara Sungai', st3.n === 3 && st3.coins >= c1 + 5 && st3.badge, JSON.stringify(st3));

// old save without the key loads
const mig = await h.ev(() => { const raw = JSON.parse(localStorage.getItem('cat-sim-sebelum-mama-pulang-v1')); delete raw.karyo; localStorage.setItem('cat-sim-sebelum-mama-pulang-v1', JSON.stringify(raw)); return true; });
await h.page.reload();
await h.page.waitForFunction(() => !!window.__cat?.ui, null, { timeout: 60000 });
const ms = await h.ev(() => JSON.stringify(window.__cat.save.karyo));
check('old save loads with karyo defaults', mig && ms === '{"met":false,"got":false,"n":0}', ms);
check('no page errors', h.errs.length === 0, h.errs.slice(0, 3).join(' | '));
await h.close();
