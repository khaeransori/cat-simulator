// Ayam Goreng Mas Pur: the cat can walk (real input, no teleport inside the route) out of the
// kompleks gate, across the main road, into Gang B, through the front door into the restaurant,
// and from Gang A through the lorong to the kitchen back door. It can't wander off the area.
import { start, check, OUT } from './lib.mjs';

const h = await start();
await h.play();
const p = h.page;
await h.ev(() => { const c = window.__cat; c.save.settings.weather = 'cerah'; c.timeScale = 3; });
// game-time wait
const gw = async (sec) => { const t0 = await h.ev(() => window.__cat.time); await p.waitForFunction(([t0, s]) => window.__cat.time - t0 >= s, [t0, sec], { timeout: 120000 }); };
/** steer to (x,z) with real keys: set the camera yaw toward the target and hold W */
async function walkTo(x, z, maxSec = 25, tol = 0.6) {
  const t0 = await h.ev(() => window.__cat.time);
  await p.keyboard.down('KeyW');
  let pos;
  for (;;) {
    pos = await h.ev(([x, z]) => {
      const c = window.__cat, b = c.cat.body;
      const yaw = Math.atan2(x - b.x, z - b.z);
      c.camRig.yaw = yaw; // forward = (sin yaw, cos yaw)
      return { x: b.x, y: b.y, z: b.z, t: c.time, d: Math.hypot(x - b.x, z - b.z) };
    }, [x, z]);
    if (pos.d < tol || pos.t - t0 > maxSec) break;
    await p.waitForTimeout(60);
  }
  await p.keyboard.up('KeyW');
  return pos;
}
// which camRig.yaw sign moves the cat forward? probe once
await h.tp(60, 0.2, 0, Math.PI / 2);
let r = await walkTo(62, 0, 4, 0.5);
if (r.d > 1.5) {
  console.log('probe: flipping yaw convention', r);
}
check('probe walk east inside the gate road', r.d < 1.5, JSON.stringify(r));

// out of the gate, to the main road zebra, across, south along the east sidewalk, into Gang B
const route = [[66, 0], [72, 0], [79.9, 0.5], [86, 0.5], [90.6, 2], [90.6, 30], [90.6, 55.5], [100, 55.5], [116, 55.5], [116, 51.2], [116, 47.8]];
let ok = true;
for (const [x, z] of route) {
  r = await walkTo(x, z, 30);
  if (r.d > 1.0) { ok = false; console.log('stuck before', x, z, r); break; }
}
check('walk gate → main road → Gang B → inside the restaurant', ok, JSON.stringify(r));
const zone = await h.ev(() => { const b = window.__cat.cat.body; return window.__cat.day.zoneAt(b.x, b.y, b.z); });
check('zone inside = maspur', zone === 'maspur', zone);
await h.shot('maspur-walk-inside');

// Gang A → lorong → back door → kitchen
await h.tp(95, 0.2, 15.5, Math.PI / 2);
ok = true;
for (const [x, z] of [[114.75, 15.5], [114.75, 20.5], [114.75, 33.0], [114.75, 35.4], [112, 37.8]]) {
  r = await walkTo(x, z, 30);
  if (r.d > 1.0) { ok = false; console.log('stuck before', x, z, r); break; }
}
check('walk Gang A → lorong → back door → kitchen', ok, JSON.stringify(r));
const z2 = await h.ev(() => { const b = window.__cat.cat.body; return window.__cat.day.zoneAt(b.x, b.y, b.z); });
check('zone kitchen = dapur', z2 === 'dapur', z2);
await h.shot('maspur-walk-kitchen');

// Kos stairs: from the yard up to the selasar without jumping
await h.tp(110.5, 0.2, 21.0, 0);
ok = true;
for (const [x, z] of [[112.0, 22.05], [106.5, 22.05], [104.9, 22.3], [104.9, 23.2], [108.0, 23.2]]) {
  r = await walkTo(x, z, 25, 0.45);
  if (r.d > 0.9) { ok = false; console.log('stuck before', x, z, r); break; }
}
check('walk up the kos stairs to the selasar', ok && r.y > 3.3, JSON.stringify(r));

// bounds: can't leave north along the main road, nor south past Gang B, nor east
for (const [sx, sz, tx, tz, lab] of [[90.6, 0, 90.6, -20, 'north along the main road'], [90.6, 56, 90.6, 75, 'south past Gang B'], [130, 15.5, 150, 15.5, 'east end of Gang A'], [84, 20, 84, 70, 'south on the main road']]) {
  await h.tp(sx, 0.2, sz, 0);
  r = await walkTo(tx, tz, 10);
  check('blocked: ' + lab, r.d > 3, JSON.stringify(r));
}
await h.close();
