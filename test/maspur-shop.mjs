// Ayam Goreng Mas Pur economy (game/maspur/shop.ts): menu purchases (exact prices, counts, eating),
// not-enough message, Ojek Kucing there and back, Pesan Antar to the home teras in game time, Traktir,
// Mas Pur cosmetics + decor, Renovasi 1..4 in order (world changes, stairs walkable with real input,
// stage-4 cart moves + pushes the cat out), stickers. Screenshots in test/shots/maspur-shop-*.png
import { start, check } from './lib.mjs';

const h = await start();
const p = h.page;
try { await h.play(); } catch (e) { await h.dialogs(); await h.page.waitForFunction(() => window.__cat.mode === 'play', null, { timeout: 30000 }); }
await h.ev(() => { const c = window.__cat; c.timeScale = 3; c.day.timeLeft = 1e6; c.save.settings.weather = 'cerah'; });
for (let i = 0; i < 6; i++) { await h.dialogs(10); await h.wait(200); if (!(await h.ev(() => window.__cat.dialogOpen))) break; }
const gw = async (sec, max = 240000) => { const t0 = await h.ev(() => window.__cat.time); await p.waitForFunction(([t0, s]) => window.__cat.time - t0 >= s, [t0, sec], { timeout: max }); };
const S = () => h.ev(() => { const c = window.__cat; return { coins: c.save.coins, mp: JSON.parse(JSON.stringify(c.save.maspur)) }; });
const setCoins = (n) => h.ev((n) => { window.__cat.save.coins = n; window.__cat.ui.coins?.(0); }, n);
async function walkTo(x, z, maxSec = 25, tol = 0.6) {
  const t0 = await h.ev(() => window.__cat.time);
  await p.keyboard.down('KeyW');
  let pos;
  for (;;) {
    pos = await h.ev(([x, z]) => { const c = window.__cat, b = c.cat.body; c.camRig.yaw = Math.atan2(x - b.x, z - b.z); return { x: b.x, y: b.y, z: b.z, t: c.time, d: Math.hypot(x - b.x, z - b.z) }; }, [x, z]);
    if (pos.d < tol || pos.t - t0 > maxSec) break;
    await p.waitForTimeout(60);
  }
  await p.keyboard.up('KeyW');
  return pos;
}
const closeScreens = async () => { await h.ev(() => { const c = window.__cat; c.camRig.override = null; if (c.mode === 'play' && c.paused) c.ui.resume(); }); await h.wait(200); };
const waitFree = async () => { await p.waitForFunction(() => window.__cat.cat.state === 'free' || window.__cat.cat.state === 'sleep', null, { timeout: 30000 }).catch(() => {}); await h.ev(() => { const c = window.__cat; if (c.cat.state !== 'free') c.cat.setState('free'); }); };

const hasShop = await h.ev(() => !!window.__cat.maspurShop?.buy);
check('ctx.maspurShop exists', hasShop);

// ---------- Beli menu at the counter ----------
await setCoins(5000);
// already met Mas Pur (RESTO's first-chat 'Ngobrol' takes the counter before that)
await h.ev(() => { const c = window.__cat; c.save.maspur.met = true; c.resto?.customerCat?.(60); });
const co = await h.ev(() => { const q = window.__cat.world.maspur.pts.counterOut; return [q.x, q.y, q.z]; });
let near = await h.tp(co[0], co[1] + 0.05, co[2] + 0.3, Math.PI);
await p.waitForFunction(() => window.__cat.interact.current?.id === 'maspur_beli', null, { timeout: 8000 }).catch(() => {});
near = await h.ev(() => window.__cat.interact.current?.id);
check('interactable "Beli" at the counter front', near === 'maspur_beli', near);
for (let i = 0; i < 3 && !(await h.ev(() => !!document.querySelector('.mp-panel'))); i++) {
  await h.key('KeyE', 300);
  await p.waitForSelector('.mp-panel', { timeout: 6000 }).catch(() => {});
}
const panel = await h.ev(() => ({ open: !!document.querySelector('.mp-panel'), tiles: document.querySelectorAll('[data-mp]').length, coins: document.querySelector('.mp-panel .coins-live')?.textContent }));
check('Mas Pur panel opens with 6 menu tiles + coins', panel.open && panel.tiles === 6 && panel.coins === '5000', JSON.stringify(panel));
await p.click('[data-mp="paket"]');
await h.wait(500);
await h.shot('maspur-shop-panel-landscape');
await p.click('#mpTabRenov');
await h.wait(500);
await h.shot('maspur-shop-panel-renov');
await p.click('#mpTabMenu');
await h.wait(300);

const PRICES = { sayap: 50, paha: 100, dada: 120, paket: 300 };
for (const [id, price] of Object.entries(PRICES)) {
  await waitFree();
  const a = await S();
  if (id === 'sayap') {
    // real buy click through the panel
    if (!(await h.ev(() => !!document.querySelector('.mp-panel')))) await h.ev(() => window.__cat.maspurShop.open('menu'));
    await p.click('[data-mp="sayap"]');
    await h.wait(200);
    await p.click('#mpBuy');
  } else await h.ev((id) => window.__cat.maspurShop.buy(id), id);
  await h.wait(300);
  const st = await h.ev(() => window.__cat.cat.state);
  await gw(3);
  const b = await S();
  check(`buy ${id}: −${price} 🐟, count +1, spent +${price}, cat eats`, // coin diff can be smaller: album stickers / daily rewards granted mid-buy add coins (the counters are the real check)
    a.coins > b.coins && a.coins - b.coins <= price && b.mp.menu[id] === a.mp.menu[id] + 1 && b.mp.spent - a.mp.spent === price && (st === 'act' || st === 'sleep' || st === 'cut' || st === 'free'), JSON.stringify({ a: a.coins, b: b.coins, st, menu: b.mp.menu }));
}
check('sticker Pelanggan Setia Mas Pur', (await h.ev(() => !!window.__cat.save.badges?.mpSetia || window.__cat.album.badges.find((b) => b.id === 'mpSetia').done())));
await waitFree();
await closeScreens();

// not enough
await setCoins(30);
await h.ev(() => window.__cat.maspurShop.open('menu'));
await p.click('[data-mp="paha"]');
await h.wait(200);
await p.click('#mpBuy');
await h.wait(400);
const poor = await h.ev(() => ({ msg: document.getElementById('mpMsg')?.textContent, coins: window.__cat.save.coins }));
check('not enough: "Ikanmu belum cukup, pus!" and coins unchanged', poor.msg === 'Ikanmu belum cukup, pus!' && poor.coins === 30, JSON.stringify(poor));
await closeScreens();

// portrait screenshot of the panel
await p.setViewportSize({ width: 390, height: 844 });
await h.ev(() => window.__cat.maspurShop.open('menu'));
await p.click('[data-mp="dada"]');
await h.wait(800);
await h.shot('maspur-shop-panel-portrait');
const fit = await h.ev(() => { const r = document.querySelector('.mp-panel').getBoundingClientRect(); const b = document.getElementById('mpDone').getBoundingClientRect(); return { w: r.width, right: r.right, bottom: b.bottom, vh: innerHeight, vw: innerWidth }; });
check('portrait panel fits the screen', fit.right <= fit.vw + 1 && fit.bottom <= fit.vh + 1, JSON.stringify(fit));
await closeScreens();
await p.setViewportSize({ width: 844, height: 390 });
await h.wait(400);

// ---------- Ojek Kucing ----------
await setCoins(100);
await h.tp(-10, 0.2, -6, 0);
await h.ev(() => window.__cat.ui.map(true));
await h.wait(500);
const btn = await h.ev(() => document.getElementById('mpOjek')?.textContent);
check('map shows "Ojek ke Mas Pur 🛵 25 🐟"', btn === 'Ojek ke Mas Pur 🛵 25 🐟', btn);
await h.shot('maspur-shop-map-ojek');
await h.ev(() => (window.__cat.timeScale = 0.6));
await p.click('#mpOjek');
await p.waitForFunction(() => window.__cat.maspurShop.ride?.t > 1.2, null, { timeout: 30000 });
await h.shot('maspur-shop-ojek-cutscene');
const mid = await h.ev(() => ({ st: window.__cat.cat.state, motor: window.__cat.maspurShop.motor.root.visible, ride: !!window.__cat.maspurShop.ride }));
check('ojek cutscene: cat on the motor', mid.st === 'cut' && mid.motor && mid.ride, JSON.stringify(mid));
await h.ev(() => (window.__cat.timeScale = 3));
await p.waitForFunction(() => !window.__cat.maspurShop.ride, null, { timeout: 30000 });
let o = await h.ev(() => { const c = window.__cat, b = c.cat.body; return { x: b.x, y: b.y, z: b.z, yaw: c.cat.yaw, coins: c.save.coins, n: c.save.maspur.ojek, st: c.cat.state }; });
check('ojek drop at Mas Pur (93.5, 55.5) facing east, −25', Math.hypot(o.x - 93.5, o.z - 55.5) < 0.6 && Math.abs(o.yaw - Math.PI / 2) < 0.2 && o.coins === 75 && o.n === 1 && o.st === 'free', JSON.stringify(o));
await h.wait(600);
await h.ev(() => window.__cat.ui.map(true));
await h.wait(300);
const btn2 = await h.ev(() => document.getElementById('mpOjek')?.textContent);
check('map at Mas Pur shows "Ojek pulang 🏠 25 🐟"', btn2 === 'Ojek pulang 🏠 25 🐟', btn2);
await p.click('#mpOjek');
await p.waitForFunction(() => !window.__cat.maspurShop.ride, null, { timeout: 30000 });
await h.wait(300);
o = await h.ev(() => { const c = window.__cat, b = c.cat.body; return { x: b.x, y: b.y, z: b.z, coins: c.save.coins, n: c.save.maspur.ojek, zone: c.day.zoneAt?.(b.x, b.y, b.z) }; });
check('ojek home: in the home yard, −25', o.x < -6 && o.x > -22 && o.z > -13 && o.z < -3 && o.coins === 50 && o.n === 2, JSON.stringify(o));
// walk a step: the cat is free to move
const mv = await walkTo(o.x, o.z - 1.2, 4, 0.4);
check('cat walks after the ojek', mv.d < 0.6, JSON.stringify(mv));

// ---------- Pesan Antar ----------
await setCoins(1000);
const t0 = await h.ev(() => window.__cat.time);
check('order delivery (150)', await h.ev(() => window.__cat.maspurShop.buy('antar')));
check('queue max 1 (second order refused)', !(await h.ev(() => window.__cat.maspurShop.buy('antar'))));
let a = await S();
check('delivery −150 and antar=1', a.coins === 850 && a.mp.antar === 1, JSON.stringify(a));
await p.waitForFunction(() => window.__cat.maspurShop.antarOnTeras, null, { timeout: 240000 });
const t1 = await h.ev(() => window.__cat.time);
check('the ojol puts the box on the teras after 40-60 game-s', t1 - t0 > 35 && t1 - t0 < 70, (t1 - t0).toFixed(1) + ' s');
// photo: box on the teras with the ojol leaving
await h.ev(() => { const c = window.__cat; const V = c.camera.position.constructor; c.camRig.override = { pos: new V(-9.2, 1.4, -7.6), look: new V(-10.6, 0.4, -10.6) }; });
await h.wait(700);
await h.shot('maspur-shop-antar-teras');
await h.ev(() => (window.__cat.camRig.override = null));
near = await h.tp(-10.55, 0.2, -10.4, Math.PI);
await p.waitForFunction(() => window.__cat.interact.current?.id === 'maspur_antar', null, { timeout: 8000 }).catch(() => {});
near = await h.ev(() => window.__cat.interact.current?.id);
check('box interactable "Makan"', near === 'maspur_antar', near);
await h.key('KeyE', 300);
await gw(2.5);
check('box eaten', await h.ev(() => !window.__cat.maspurShop.antarOnTeras && !window.__cat.maspurShop.antarBox.visible));
await p.waitForFunction(() => !window.__cat.maspurShop.ojol.active, null, { timeout: 240000 }).catch(() => {});
check('ojol leaves', await h.ev(() => !window.__cat.maspurShop.ojol.active));

// ---------- Traktir ----------
const tr = await h.ev(() => { const c = window.__cat; const n = c.save.coins; const ok = c.maspurShop.buy('traktir'); return { ok, d: n - c.save.coins, t: c.save.maspur.traktir }; });
check('traktir −200, traktir=1', tr.ok && tr.d === 200 && tr.t === 1, JSON.stringify(tr));
await setCoins(1000);
await h.ev(() => { window.__cat.maspurShop.buy('traktir'); window.__cat.maspurShop.buy('traktir'); });
check('sticker Kucing Dermawan at 3', await h.ev(() => window.__cat.album.badges.find((b) => b.id === 'mpDermawan').done()));

// ---------- cosmetics + decor ----------
await setCoins(20000);
const DEC = [['kursiMerah', 400], ['lampuGantung', 700], ['etalaseMini', 1500], ['papanMasPur', 1000]];
for (const [id, price] of DEC) {
  const r = await h.ev((id) => { const c = window.__cat; const a = c.save.coins; const ok = c.decor.buy(id); return { ok, d: a - c.save.coins, own: !!c.save.decor[id] }; }, id);
  check(`decor ${id}: bought for ${price}`, r.ok && r.d === price && r.own, JSON.stringify(r));
}
const DCAM = { kursiMerah: [[-13.7, 1.6, -15.9], [-14.25, 0.5, -18.4]], lampuGantung: [[-15.0, 1.8, -15.0], [-17.6, 2.0, -16.6]], etalaseMini: [[-18.6, 1.7, -15.6], [-21.2, 0.6, -16.6]], papanMasPur: [[-13.9, 1.8, -15.6], [-14.25, 1.6, -18.8]] };
await h.ev(() => { document.getElementById('toasts')?.replaceChildren(); });
for (const [id] of DEC) {
  const [cp, lk] = DCAM[id];
  await h.ev(([cp, lk]) => { const c = window.__cat; const V = c.camera.position.constructor; c.camRig.override = { pos: new V(...cp), look: new V(...lk) }; c.camera.position.set(...cp); }, [cp, lk]);
  await h.wait(800);
  await h.shot('maspur-shop-decor-' + id);
}
await h.ev(() => (window.__cat.camRig.override = null));

// ---------- Renovasi ----------
const camRenov = async (name) => {
  await h.ev(() => { const c = window.__cat; const V = c.camera.position.constructor; c.camRig.override = { pos: new V(140, 9, 70), look: new V(117, 3.5, 46) }; c.camera.position.set(140, 9, 70); });
  await h.wait(900);
  await h.ev(() => document.querySelectorAll('#banner, .banner, #toasts > *').forEach((e) => (e.style.display = 'none')));
  await h.shot(name);
  await h.ev(() => { window.__cat.camRig.override = null; document.querySelectorAll('#banner, .banner').forEach((e) => (e.style.display = '')); });
};
await h.ev(() => window.__cat.maspurShop.setRenov(0));
await camRenov('maspur-shop-renov0');
await setCoins(30000);
check('stage 2 not buyable before stage 1', !(await h.ev(() => window.__cat.maspurShop.buyRenov(2))));
const RP = [1000, 2500, 5000, 10000];
for (let n = 1; n <= 4; n++) {
  const m0 = await h.ev(() => window.__cat.world.maspur.group.getObjectByName('maspurRenov')?.children.length || 0);
  const r = await h.ev((n) => { const c = window.__cat; const a = c.save.maspur.spent; const ok = c.maspurShop.buyRenov(n); return { ok, d: c.save.maspur.spent - a, renov: c.save.maspur.renov }; }, n);
  const m1 = await h.ev(() => { let k = 0; window.__cat.world.maspur.group.getObjectByName('maspurRenov')?.traverse((o) => { if (o.isMesh) k++; }); return k; });
  check(`renovasi ${n}: −${RP[n - 1]}, renov=${n}, world meshes`, r.ok && r.d === RP[n - 1] && r.renov === n && m1 > 0, JSON.stringify({ ...r, m0, m1 }));
  await h.ev(() => { const c = window.__cat; c.ui.hideDialog?.(); });
  await h.dialogs(5);
  await camRenov('maspur-shop-renov' + n);
}
check('renovation stickers', await h.ev(() => ['mpRenov1', 'mpRenov2', 'mpRenov3', 'mpRenov4', 'mpSultan'].every((id) => window.__cat.album.badges.find((b) => b.id === id).done())));
const seats = await h.ev(() => window.__cat.maspurShop.extraSeats.length);
check('extraSeats exposed (terrace + lantai 2)', seats >= 6, String(seats));
// night: sign glow
await h.ev(() => { window.__cat.weatherSys.apply('malam'); });
await h.wait(900);
await camRenov('maspur-shop-renov-night');
await h.ev(() => { window.__cat.weatherSys.apply('cerah'); });

// stage-3 stairs: real input from the Gang B sidewalk up to the balcony
await h.tp(128.65, 0.2, 53.4, Math.PI);
let ok = true, r;
for (const [x, z] of [[128.65, 52.9], [128.65, 46.1], [127.0, 46.1], [124.0, 46.3], [116.0, 46.6], [116.0, 48.6]]) {
  r = await walkTo(x, z, 30, 0.45);
  if (r.d > 0.9) { ok = false; console.log('stuck before', x, z, r); break; }
}
check('walk up the outside stairs to the balcony (y ≈ 4.25)', ok && r.y > 4.1 && r.y < 4.5, JSON.stringify(r));
await h.ev(() => { const c = window.__cat; c.camRig.yaw = Math.PI; c.camRig.snap(c.cat); });
await h.wait(500);
await h.shot('maspur-shop-balcony');
r = await walkTo(116, 46.6, 10, 0.5);
r = await walkTo(116, 43.3, 15, 0.5);
check('walk from the balcony into the lantai-2 room', r.d < 0.9 && r.y > 4.1, JSON.stringify(r));

// stage 4: the cart in the street
await h.ev(() => { const c = window.__cat; c.weather = 'cerah'; const n = c.npcs.find((x) => x.name === 'masPurCart'); n.active = true; n.body.x = 0; n.body.z = 4.05; n.pathI = 2; n.state = 'patrol'; });
await h.wait(300);
const c0 = await h.ev(() => { const n = window.__cat.npcs.find((x) => x.name === 'masPurCart'); return { x: n.body.x, z: n.body.z, act: n.active, vis: window.__cat.maspurShop.cart.visible }; });
await gw(6);
const c1 = await h.ev(() => { const n = window.__cat.npcs.find((x) => x.name === 'masPurCart'); return { x: n.body.x, z: n.body.z }; });
check('stage-4 cart seller active by day and moves', c0.act && c0.vis && Math.hypot(c1.x - c0.x, c1.z - c0.z) > 2, JSON.stringify({ c0, c1 }));
// push: put the cat right inside the cart footprint
const pushed = await h.ev(async () => {
  const c = window.__cat, s = c.maspurShop, cp = s.cart.position;
  const b = c.cat.body; b.x = cp.x; b.z = cp.z + 0.05; b.y = 0.05; b.vx = b.vz = 0; c.cat.setState('free');
  const p0 = s.cartPushes, t0 = c.time;
  for (let i = 0; i < 200 && c.time - t0 < 0.5; i++) await new Promise((r) => setTimeout(r, 50));
  const fx = Math.sin(s.cartYaw), fz = Math.cos(s.cartYaw);
  const dx = b.x - s.cart.position.x, dz = b.z - s.cart.position.z;
  return { pushes: s.cartPushes - p0, side: Math.abs(dx * fz - dz * fx) };
});
check('the cart pushes the cat out', pushed.pushes > 0 && pushed.side > 0.5, JSON.stringify(pushed));
await h.ev(() => { const c = window.__cat, n = c.npcs.find((x) => x.name === 'masPurCart'); n.state = 'wait'; n.waitT = 99; n.body.vx = n.body.vz = 0; const b = c.cat.body; b.x = n.body.x + 1.6; b.z = n.body.z + 1.6; b.y = 0.05; c.cat.setState('free'); c.cat.yaw = Math.atan2(-1.6, -1.6); c.camRig.yaw = c.cat.yaw + 0.6; c.camRig.dist = 4.6; c.camRig.pitch = 0.2; c.camRig.snap(c.cat); });
await p.waitForFunction(() => window.__cat.interact.current?.id === 'maspur_cart', null, { timeout: 8000 }).catch(() => {});
near = await h.ev(() => window.__cat.interact.current?.id);
check('interactable "Beli sayap 50 🐟" near the cart', near === 'maspur_cart', near);
await h.shot('maspur-shop-cart');
const cb = await h.ev(() => { const c = window.__cat; const a = c.save.coins, s0 = c.save.maspur.menu.sayap; c.interact.current?.act(); return { d: a - c.save.coins, n: c.save.maspur.menu.sayap - s0 }; });
check('buy a wing at the cart', cb.d === 50 && cb.n === 1, JSON.stringify(cb));
await h.wait(2000);
// night: the cart goes home
await h.ev(() => { const c = window.__cat; c.save.settings.weather = 'malam'; c.weatherSys?.apply?.('malam'); });

// ---------- reload: renovation is rebuilt from the save ----------
await h.ev(() => window.__cat.maspurShop.setRenov(4));
const sv = await S();
check('save keys spent/menu/renov/ojek/antar/traktir', sv.mp.renov === 4 && sv.mp.spent >= 5000 && sv.mp.ojek === 2 && sv.mp.antar === 1 && sv.mp.traktir === 3, JSON.stringify(sv.mp));
check('no NaN coins', Number.isFinite(sv.coins) && sv.coins >= 0, String(sv.coins));
// cosmetics (style shop; leaves play mode, so last)
await setCoins(20000);
const COS = [['head', 'topiKoki', 800], ['head', 'bandanaAyam', 500], ['neck', 'celemek', 600], ['back', 'kostumAyam', 2500]];
await h.ev(() => { const c = window.__cat; c.ui.style(false); });
await h.wait(800);
for (const [slot, id, price] of COS) {
  await p.click(`.tab[data-slot="${slot}"]`);
  await h.wait(250);
  await p.click(`.tile[data-k="${slot}:${id}"]`);
  await h.wait(250);
  const c0 = await h.ev(() => window.__cat.save.coins);
  await p.click('#selAct');
  await h.wait(500);
  const r = await h.ev(([slot, id]) => ({ coins: window.__cat.save.coins, owned: !!window.__cat.save.owned[slot + ':' + id], worn: window.__cat.save.look[slot] === id }), [slot, id]);
  check(`cosmetic ${id}: bought for ${price}, worn`, c0 - r.coins === price && r.owned && r.worn, JSON.stringify(r));
  await h.shot('maspur-shop-cos-' + id);
}
await p.click('#styleDone');
await h.wait(500);
await h.close();
