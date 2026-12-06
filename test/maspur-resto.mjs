// Ayam Goreng Mas Pur restaurant (game/maspur/resto.ts): Mas Pur + the cook + customers + ojol live,
// a customer sits down, the cook takes the trash out to the lorong and back, every restaurant mischief
// (tp + E), Mas Pur chases and shoos the cat out, customerCat()/serveCat() for the shop, first meeting,
// night shift. Screenshots in test/shots/maspur-resto-*.png (look at them).
import { start, check } from './lib.mjs';

const h = await start({ viewport: { width: 1280, height: 720 } });
await h.play();
const p = h.page;
await h.ev(() => { const c = window.__cat; c.day.timeLeft = 1e6; c.save.settings.weather = 'cerah'; c.timeScale = 3; });
// game-time helpers
const gw = async (sec) => { const t0 = await h.ev(() => window.__cat.time); await p.waitForFunction(([t0, s]) => window.__cat.time - t0 >= s, [t0, sec], { timeout: 240000 }); };
/** wait until fn(window.__cat) is true or `sec` game seconds passed; returns the last value */
async function until(fnSrc, sec, arg = null) {
  const t0 = await h.ev(() => window.__cat.time);
  await p.waitForFunction(([src, t0, sec, arg]) => { const C = window.__cat; return new Function('C', 'arg', 'return (' + src + ')')(C, arg) || C.time - t0 > sec; }, [fnSrc, t0, sec, arg], { timeout: 300000, polling: 200 }).catch(() => {});
  return h.ev(([src, arg]) => new Function('C', 'arg', 'return (' + src + ')')(window.__cat, arg), [fnSrc, arg]);
}
const F = 0.15;

// ---------- the cast exists + is active on a sunny day ----------
let info = await h.ev(() => {
  const C = window.__cat, R = C.resto;
  return { names: C.npcs.map((n) => n.name), mp: R.masPur.h.active, kk: R.koki.h.active, seated: R.cust.filter((c) => c.st === 'eat').length };
});
check('Mas Pur, koki, 7 pelanggan + ojol are NPCs', ['maspur', 'koki', 'mp_c1', 'mp_c7', 'mp_ojol'].every((n) => info.names.includes(n)), info.names.filter((n) => /maspur|koki|mp_/.test(n)).join(','));
check('Mas Pur + koki active (cerah)', info.mp && info.kk);

// ---------- go there: people move (game time), customers come in ----------
await h.tp(116, 0.2, 53.2, Math.PI);
await h.ev(() => { const R = window.__cat.resto; R.seatChance = 1; R.spawnT = 0.2; });
await gw(1);
info = await h.ev(() => window.__cat.resto.cust.filter((c) => c.st === 'eat').map((c) => +c.h.body.y.toFixed(3)));
check('a few customers already eating at the start of the day', info.length >= 2, JSON.stringify(info));
check('seated customers sit at seat height (F + 0.47)', info.every((y) => Math.abs(y - (F + 0.47)) < 0.02), JSON.stringify(info));
// a new customer walks in, queues, pays, sits down
const seated0 = await h.ev(() => window.__cat.resto.stats.seated);
const sit = await until('C.resto.stats.seated > arg', 90, seated0);
const sitInfo = await h.ev(() => { const R = window.__cat.resto; const c = R.cust.filter((c) => c.st === 'eat').pop(); return { seated: R.stats.seated, y: c?.h.body.y, seatVis: c?.seat?.visible, meal: c?.meal?.visible, cust: R.customers.length }; });
check('a walking customer queues, pays and sits down', !!sit, JSON.stringify(sitInfo));
check('...seated pose proxy + meal on the table', sitInfo.seatVis && sitInfo.meal && Math.abs(sitInfo.y - (F + 0.47)) < 0.02);
check('ctx.resto.customers lists seated people (traktir)', sitInfo.cust >= 1, String(sitInfo.cust));
await h.ev(() => (window.__cat.resto.seatChance = 0.62));

// ---------- screenshots: dining with customers, the counter ----------
await h.tp(110.2, F, 45.2, Math.PI * 0.85);
await h.ev(() => window.__cat.resto.customerCat(15));
await gw(1.2);
await h.shot('maspur-resto-1-dining');
const roof = await h.ev(() => { const R = window.__cat.resto; return { hidden: R.roofHidden, roofVis: R.roofParts.map((o) => o.visible), camY: window.__cat.camera.position.y }; });
check('inside: roof + plafon hidden for the camera', roof.hidden && roof.roofVis.every((v) => !v), JSON.stringify(roof));
await h.tp(116.6, F, 43.6, Math.PI);
await gw(1.2);
await h.shot('maspur-resto-2-counter');

// ---------- the cook: trash run to the lorong bin and back ----------
const tr = await h.ev(() => { const R = window.__cat.resto; R.koki.trashT = 0; return R.stats.trashRuns; });
await h.tp(114.75, 0.06, 26.5, Math.PI);
const out = await until('C.resto.koki.h.body.z < 23.5', 60);
const kOut = await h.ev(() => { const k = window.__cat.resto.koki; return { runs: window.__cat.resto.stats.trashRuns, x: k.h.body.x, z: k.h.body.z, mode: k.mode }; });
check('cook walks out the back door to the lorong bin', !!out && kOut.runs >= Math.max(1, tr) && kOut.mode === 'trash', JSON.stringify(kOut));
await gw(1);
await h.shot('maspur-resto-3-cook-lorong');
const back = await until("C.resto.koki.mode === 'work' && Math.hypot(C.resto.koki.h.body.x - 108.5, C.resto.koki.h.body.z - 35.8) < 0.6", 60);
check('...and back to the fryer', !!back, JSON.stringify(await h.ev(() => { const k = window.__cat.resto.koki; return [k.mode, k.h.body.x.toFixed(2), k.h.body.z.toFixed(2)]; })));
await h.tp(112.3, F, 38.2, -Math.PI * 0.75);
await h.ev(() => window.__cat.resto.customerCat(6));
await gw(1.5);
await h.shot('maspur-resto-4-kitchen');

// ---------- the counter is reachable: the cat jumps from the floor onto the kerupuk tin, then the counter top ----------
await h.ev(() => window.__cat.resto.customerCat(60));
await h.tp(118.65, F, 41.4, Math.PI);
// counter z 39.4..40.4 (top 1.06), tin in front z 40.46..40.82 (top 0.66). Walk at half speed, jump twice;
// game-time waits (the wall-clock rate varies a lot under load), and let go of W once on the counter top
// so the cat doesn't walk off the back into the kitchen.
await h.ev(() => { const c = window.__cat; c.camRig.yaw = Math.PI; });
let top = 0;
for (let i = 0; i < 3; i++) {
  await p.waitForFunction(() => window.__cat.cat.body.onGround, null, { timeout: 20000 }).catch(() => {});
  if (await h.ev(() => window.__cat.cat.body.y > 1.0)) break;
  await h.page.keyboard.down('KeyW');
  await h.page.keyboard.press('Space');
  const t0 = await h.ev(() => window.__cat.time);
  await p.waitForFunction((t0) => window.__cat.cat.body.y > 1.0 || window.__cat.time - t0 > 0.45, t0, { timeout: 30000, polling: 'raf' }).catch(() => {});
  await h.page.keyboard.up('KeyW');
  top = Math.max(top, await h.ev(() => window.__cat.cat.body.y));
}
await p.waitForFunction(() => window.__cat.cat.body.onGround, null, { timeout: 20000 }).catch(() => {});
const onTop = await h.ev(() => { const b = window.__cat.cat.body; return { y: b.y, z: b.z }; });
check('jump: floor → tin → counter top (1.06)', Math.abs(onTop.y - 1.06) < 0.05, JSON.stringify(onTop));

// ---------- every restaurant mischief via tp + E ----------
async function mis(id, x, y, z, yaw, after = null, extraSec = 4) {
  await h.ev(() => window.__cat.resto.customerCat(60));
  const cur = await h.tp(x, y, z, yaw, 400);
  const t0 = await h.ev(() => window.__cat.time);
  await h.key('KeyE', 100);
  await p.waitForFunction(([id, t0, s]) => window.__cat.day.doneToday.has(id) || window.__cat.time > t0 + s, [id, t0, extraSec], { timeout: 120000 }).catch(() => {});
  const ok = (await h.done()).includes(id);
  check('mischief ' + id, ok, `nearest=${cur}`);
  if (after) await after();
  return ok;
}
// cakar_kursi: a free chair
const ch = await h.ev(() => { const R = window.__cat.resto; for (let k = 0; k < 40; k++) if (!R.used.has(k)) { const tb = window.__cat.world.maspur.tables[Math.floor(k / 4)]; const c = tb.chairs[k % 4]; const sx = c.x + (c.x > tb.x ? 0.62 : -0.62); return { x: sx, z: c.z, yaw: c.x > tb.x ? -Math.PI / 2 : Math.PI / 2 }; } });
await mis('cakar_kursi', ch.x, F, ch.z, ch.yaw);
// curi_ayam: on the counter top in front of the tray; eat it (hearts)
const stolen0 = await h.ev(() => window.__cat.save.maspur.stolen);
await mis('curi_ayam', 118.0, 1.06, 40.3, Math.PI, async () => {
  const c = await h.ev(() => window.__cat.cat.carrying?.id);
  check('...carrying ayam', c === 'ayam', String(c));
  await h.shot('maspur-resto-5-curi-ayam');
  await h.key('KeyE', 300);
  const ate = await until('!C.cat.carrying && C.cat.state === "free"', 4);
  check('...eat it (edible)', !!ate);
});
const sv = await h.ev(() => window.__cat.save.maspur);
check('save.maspur.stolen++, stolenDays/lastStealDay set', sv.stolen === stolen0 + 1 && sv.stolenDays >= 1 && sv.lastStealDay === (await h.ev(() => window.__cat.save.day)), JSON.stringify(sv));
// ayam_dapur: from the stool next to the cooling tray
await mis('ayam_dapur', 112.0, 0.65, 37.45, Math.PI, async () => {
  const c = await h.ev(() => window.__cat.cat.carrying?.id);
  check('...carrying ayam (kitchen)', c === 'ayam', String(c));
  await h.key('KeyE', 300);
  await until('!C.cat.carrying', 4);
});
// sambal: next to the table's east end
await mis('sambal', 107.55, F, 47.26, -Math.PI / 2, async () => {
  await gw(1.2);
  const s = await h.ev(() => { const s = window.__cat.resto.sambal[0]; return { down: s.down, y: s.obj.position.y, splat: s.splat.visible }; });
  check('...bottle on the floor + red splat', s.down && s.y < 0.3 && s.splat, JSON.stringify(s));
  await h.shot('maspur-resto-6-sambal');
});
// minta_ayam: next to a seated customer (they share for sure in the test)
const beg = await h.ev(() => { const R = window.__cat.resto; R.begChance = 1; let c = R.cust.find((c) => c.st === 'eat'); if (!c) { c = R.seatNow(); } c.eatT = 60; c.begCd = 0; const tb = window.__cat.world.maspur.tables[c.chair.t]; const sx = c.chair.x + (c.chair.x > tb.x ? 0.6 : -0.6); return { x: sx, z: c.chair.z, yaw: c.chair.x > tb.x ? -Math.PI / 2 : Math.PI / 2 }; });
await mis('minta_ayam', beg.x, F, beg.z, beg.yaw, async () => {
  const c = await h.ev(() => window.__cat.cat.carrying?.id);
  check('...got a piece (carrying ayam)', c === 'ayam', String(c));
  await h.key('KeyE', 300);
  await until('!C.cat.carrying', 4);
}, 5);
// tong_lorong
await mis('tong_lorong', 114.45, 0.06, 21.6, -Math.PI / 2, async () => {
  await gw(1.2);
  const b = await h.ev(() => { const R = window.__cat.resto; return { down: R.binDown > 0, rz: R.bin.rotation.z, bone: R.bone.visible, trash: R.trash.visible }; });
  check('...bin tipped, trash + fish bone out', b.down && Math.abs(b.rz) > 1.2 && b.bone && b.trash, JSON.stringify(b));
  await h.tp(114.8, 0.06, 24.6, Math.PI, 900);
  await h.shot('maspur-resto-7-bin');
  const cur = await h.tp(114.95, 0.06, 21.1, 0.3, 500);
  await h.key('KeyE', 300);
  const ate = await until('!C.resto.bone.visible', 4);
  check('...eat the fish bone', !!ate, String(cur));
});

// ---------- Mas Pur sees the cat inside → chase → shoo out to the terrace ----------
await h.ev(() => { const R = window.__cat.resto; R.custUntil = 0; R.masPur.cool = 0; R.backToPost(R.masPur); });
await until("C.resto.masPur.mode === 'work'", 20);
const shoo0 = await h.ev(() => window.__cat.save.maspur.shooed);
await h.tp(115.2, F, 44.6, 0);
const chased = await until("C.resto.masPur.mode === 'chase' || C.resto.masPur.mode === 'alert'", 6);
check('Mas Pur sees the cat in the dining room and chases', !!chased, await h.ev(() => window.__cat.resto.masPur.mode));
await gw(1.5);
await h.shot('maspur-resto-8-chase');
const shooed = await until('C.save.maspur.shooed > arg', 25, shoo0);
await gw(0.5);
const af = await h.ev(() => { const C = window.__cat, b = C.cat.body, r = C.world.maspur.rects.resto; return { x: b.x, z: b.z, inside: b.x > r.x0 && b.x < r.x1 && b.z > r.z0 && b.z < r.z1, shooed: C.save.maspur.shooed, cool: C.resto.masPur.cool }; });
check('...caught: cat shooed out to the terrace (outside rects.resto), shooed++', !!shooed && !af.inside && af.z > 50, JSON.stringify(af));
check('...~8 s cooldown', af.cool > 5);
await h.shot('maspur-resto-9-teras');

// ---------- customerCat() suppresses the chase; serveCat() serves and calls done ----------
await h.ev(() => { const R = window.__cat.resto; R.masPur.cool = 0; R.backToPost(R.masPur); });
await until("C.resto.masPur.mode === 'work'", 20);
await h.ev(() => window.__cat.resto.customerCat(20));
await h.tp(115.2, F, 44.6, 0);
await gw(3);
let m = await h.ev(() => window.__cat.resto.masPur.mode);
check('customerCat(): no chase while buying', m !== 'chase' && m !== 'alert', m);
await h.tp(114.6, F, 41.2, Math.PI);
check('masPurNear() at the counter front', await h.ev(() => window.__cat.resto.masPurNear()));
await h.ev(() => { window.__served = 0; window.__cat.resto.serveCat('paket', () => window.__served++); });
await gw(1.3);
await h.shot('maspur-resto-10-serve');
const served = await until('window.__served > 0', 8);
check('serveCat() → plate → eat → done()', !!served && (await h.ev(() => !window.__cat.resto.plate)));

// ---------- first meeting at the counter front ----------
await until("C.resto.masPur.mode === 'work'", 20);
await h.ev(() => { window.__cat.save.maspur.met = false; });
const cur = await h.tp(114.6, F, 41.3, Math.PI, 600);
await h.key('KeyE', 600);
const dlg = await h.ev(() => document.querySelector('#dlgTxt')?.textContent || '');
await h.shot('maspur-resto-11-meet');
await h.dialogs(4);
check('first meeting dialog with Mas Pur (sets met)', cur === 'maspur_talk' && (await h.ev(() => window.__cat.save.maspur.met)), `${cur} | ${dlg.slice(0, 40)}`);

// ---------- performance: far away, people freeze ----------
await h.tp(40, 0.2, 0, 0);
await gw(0.5);
const f0 = await h.ev(() => window.__cat.resto.cust.map((c) => [c.h.body.x, c.h.body.z]));
await gw(4);
const f1 = await h.ev(() => window.__cat.resto.cust.map((c) => [c.h.body.x, c.h.body.z]));
check('far from the restaurant: NPC logic frozen', f0.every((a, i) => Math.hypot(a[0] - f1[i][0], a[1] - f1[i][1]) < 0.05) && !(await h.ev(() => window.__cat.resto.near)), JSON.stringify(f0.map((a, i) => [a, f1[i]]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) >= 0.05)));

// ---------- rain: customers with umbrellas outside ----------
await h.ev(() => { const C = window.__cat; C.day.weather = 'hujan'; C.day.resetWorld(); C.weatherSys.apply('hujan'); C.resto.spawnT = 0.1; });
await h.tp(116, 0.2, 53.2, Math.PI);
const umb = await until("C.resto.cust.some((c) => (c.st === 'arrive' || c.st === 'exit' || c.st === 'takeaway') && c.h.body.z > 50.5 && c.h.model.umbrella?.visible)", 30);
check('rain: arriving customers carry umbrellas', !!umb);
check('rain: Mas Pur + koki without umbrellas', await h.ev(() => !window.__cat.resto.masPur.h.model.umbrella?.visible && !window.__cat.resto.koki.h.model.umbrella?.visible));

// ---------- night: Mas Pur + cook still working, fewer customers ----------
await h.ev(() => { const C = window.__cat; C.day.weather = 'malam'; C.day.resetWorld(); C.weatherSys.apply('malam'); });
await h.tp(116.6, F, 44.2, Math.PI);
await h.ev(() => window.__cat.resto.customerCat(30));
await gw(1.5);
const nt = await h.ev(() => { const R = window.__cat.resto; return { mp: R.masPur.h.active && R.masPur.h.model.root.visible, kk: R.koki.h.active, seated: R.cust.filter((c) => c.st === 'eat').length }; });
check('night: Mas Pur + koki active', nt.mp && nt.kk, JSON.stringify(nt));
check('night: fewer customers', nt.seated <= 1, String(nt.seated));
await h.shot('maspur-resto-12-night');
const ntr = await h.ev(() => { const R = window.__cat.resto; R.koki.trashT = 0; return R.stats.trashRuns; });
const nOut = await until('C.resto.stats.trashRuns > arg && C.resto.koki.h.body.z < 33', 40, ntr);
check('night: the cook still takes the trash out', !!nOut);
// night mischief still works (sambal reset by resetWorld)
await mis('sambal', 107.55, F, 47.26, -Math.PI / 2);

await h.close();
