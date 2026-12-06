// Renovasi Restoran Mas Pur: the 4 stages the cat pays for (game/maspur/shop.ts sells them).
// Each stage adds merged geometry + colliders on top of the approved base build (world/maspur/build.ts),
// built from the save at startup and rebuilt when a stage is bought. Nothing of the base is removed
// (only the big roof sign is lifted onto the new floor at stage 3).
//  1) cat baru: richer facade colours (overlay panels) + the roof sign gets a glowing frame + bulbs (night)
//  2) teras outdoor on the Gang B sidewalk: 3 tables with big red-yellow umbrellas, chairs, string lights
//  3) lantai 2 on the roof (floor y 4.25): glass dining room + balcony facing Gang B (railing), an outside
//     staircase on the east side (steps 0.17 m, ONE collider per step from the ground)
//  4) waralaba: "Cabang Baru!" banner (the gerobak itself lives in shop.ts)
import * as THREE from 'three';
import { ctx } from '../../ctx';
import { B, MAT, SIGN_MAT, shade } from '../../world/houses/builder';
import type { AABB } from '../../world/builder';

const RED = 0xd32f2f, YEL = 0xffc107, RED2 = 0xb71c1c, CREAM = 0xfff3d6;
const BASIC = new THREE.MeshBasicMaterial({ vertexColors: true });
const GLASS = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false });

/** lantai 2 geometry (shared with the test) */
export const L2 = { y: 4.25, top: 7.3, x0: 104.2, x1: 127.8, z0: 37.6, zg: 45.5, zb: 50.05 };
/** staircase on the east side: climbs north (−z) from the Gang B sidewalk to the balcony end */
export const STAIRS = { x0: 128.05, x1: 129.25, rise: 0.17, run: 0.22 };

function canvasPlane(w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, basic = false) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.round((px * h) / w);
  const g = c.getContext('2d')!;
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = basic ? new THREE.MeshBasicMaterial({ map: t, transparent: true }) : new THREE.MeshLambertMaterial({ map: t, transparent: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
const font = (g: CanvasRenderingContext2D, px: number, w = 'bold') => {
  g.font = `${w} ${px}px DejaVu Sans, Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
};

/** plastic chair, seat 0.45 above y0, sitter faces local +z (backrest at −z) */
function chair(b: B, c = RED) {
  b.bx(0.44, 0.05, 0.44, 0, 0.42, 0, c, { bev: 0.015 });
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.bx(0.04, 0.42, 0.04, dx, 0, dz, shade(c, 0.85), { wob: 0 });
  b.bx(0.44, 0.42, 0.04, 0, 0.47, -0.21, c, { bev: 0.015 });
  b.col(-0.22, 0.22, 0, 0.47, -0.22, 0.22, false);
}
/** table top 0.77 above y0, centre at the local origin */
function table(b: B, w = 1.2, d = 0.8, top = 0xe9dfc9) {
  b.bx(w, 0.05, d, 0, 0.72, 0, 0xb07a45, { bev: 0.02 });
  b.bx(w - 0.04, 0.012, d - 0.04, 0, 0.77, 0, top, { wob: 0 });
  for (const [dx, dz] of [[-w / 2 + 0.08, -d / 2 + 0.08], [w / 2 - 0.08, -d / 2 + 0.08], [-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08]]) b.bx(0.06, 0.72, 0.06, dx, 0, dz, 0x6d4528, { wob: 0 });
  b.cyl(0.05, 0.05, 0.12, -0.2, 0.78, 0, 0xc62828, 6);
  b.cyl(0.045, 0.045, 0.16, -0.05, 0.78, 0, 0x3e2723, 6);
  b.bx(0.14, 0.08, 0.1, 0.14, 0.78, 0, 0xfafafa);
  b.col(-w / 2, w / 2, 0, 0.77, -d / 2, d / 2, false);
}
/** a drumstick on a plate (tables look served) */
function plate(b: B, x: number, y: number, z: number) {
  b.cyl(0.13, 0.11, 0.02, x, y, z, 0xffffff, 10);
  b.geo(new THREE.IcosahedronGeometry(0.06, 0), 0xc77a24, x, y + 0.06, z, { wob: 0.12 }, [1.35, 0.75, 1]);
  b.cyl(0.015, 0.015, 0.08, x - 0.09, y + 0.03, z, 0xf4ecd8, 5, { rz: Math.PI / 2 });
}

export interface RenovOut {
  group: THREE.Group;
  cols: AABB[];
  seats: { x: number; y: number; z: number; yaw: number }[];
  anim: ((dt: number, t: number) => void)[];
}

/** build the world changes for renovation level n (1..4), everything at once */
export function buildRenov(n: number): RenovOut {
  const group = new THREE.Group();
  group.name = 'maspurRenov';
  const cols: AABB[] = [];
  const seats: RenovOut['seats'] = [];
  const anim: RenovOut['anim'] = [];
  const b = new B(); // lambert, vertex colours
  const gl = new B(); // glass
  const lit = new B(); // unlit bulbs / neon
  const R = ctx.world.maspur;
  const F = R.F;
  const night = () => ctx.weather === 'malam';

  // ======== 1) cat baru + papan nama menyala ========
  if (n >= 1) {
    // front header band over the shopfront (z 50) + yellow stripe
    b.span(104, 128, 3.02, 4.0, 50.0, 50.035, RED, { wob: 0.01 });
    b.span(104, 128, 3.42, 3.56, 50.035, 50.05, YEL, { wob: 0 });
    // front pillars: yellow with a red skirt
    for (const [a, c] of [[104, 105], [127, 128]]) {
      b.span(a, c, 0.55, 3.02, 50.0, 50.035, YEL, { wob: 0.01 });
      b.span(a, c, 0.15, 0.55, 50.0, 50.035, RED, { wob: 0 });
    }
    // roof parapet front: yellow over the red strip
    b.span(103.85, 128.15, 4.45, 4.8, 50.15, 50.185, YEL, { wob: 0 });
    // side walls outside: warm yellow, red skirt + red top band (east wall faces the new stairs)
    for (const [x0, x1] of [[103.965, 104.0], [128.0, 128.035]]) {
      b.span(x0, x1, 0.9, 3.6, 34, 50, 0xffe082, { wob: 0.01 });
      b.span(x0, x1, 0.15, 0.9, 34, 50, RED, { wob: 0 });
      b.span(x0, x1, 3.6, 4.0, 34, 50, RED, { wob: 0 });
    }
    // scalloped valance along the awning's outer edge
    for (let i = 0, x = 104.2; x < 127.8; x += 0.4, i++) b.span(x, x + 0.4, 2.98, 3.18, 51.43, 51.46, i % 2 ? RED : YEL, { wob: 0 });
    // glowing frame + bulbs around the big roof sign (child of the sign: follows it to the new floor)
    const sign = R.signs.getObjectByName('restoBigSign') as THREE.Mesh | undefined;
    if (sign) {
      const fr = new B(), on = new B(), off = new B();
      fr.span(-7.15, 7.15, 0.98, 1.1, -0.04, 0.03, YEL, { wob: 0 });
      fr.span(-7.15, 7.15, -1.1, -0.98, -0.04, 0.03, YEL, { wob: 0 });
      fr.span(-7.15, -7.03, -1.1, 1.1, -0.04, 0.03, YEL, { wob: 0 });
      fr.span(7.03, 7.15, -1.1, 1.1, -0.04, 0.03, YEL, { wob: 0 });
      let k = 0;
      for (let x = -6.9; x <= 6.95; x += 0.46) for (const y of [1.04, -1.04]) (k++ % 2 ? on : off).geo(new THREE.IcosahedronGeometry(0.06, 0), 0xfff59d, x, y, 0.07, { wob: 0 });
      for (let y = -0.7; y <= 0.75; y += 0.46) for (const x of [-7.09, 7.09]) (k++ % 2 ? on : off).geo(new THREE.IcosahedronGeometry(0.06, 0), 0xfff59d, x, y, 0.07, { wob: 0 });
      const fm = fr.build(BASIC), a = on.build(BASIC), c = off.build(BASIC);
      // the sign's own texture again, unlit: it glows at night
      const glow = new THREE.Mesh(sign.geometry, new THREE.MeshBasicMaterial({ map: (sign.material as THREE.MeshLambertMaterial).map, transparent: true }));
      glow.position.z = 0.006;
      glow.name = 'renovSignGlow';
      const holder = new THREE.Group();
      holder.name = 'renovSignFrame';
      holder.add(fm, a, c, glow);
      sign.add(holder);
      group.userData.signHolder = holder;
      anim.push((_dt, t) => {
        const nt = night();
        glow.visible = nt;
        const blink = Math.floor(t * 2.5) % 2 === 0;
        a.visible = !nt || blink;
        c.visible = !nt || !blink;
      });
    }
  }

  // ======== 2) teras outdoor along Gang B ========
  if (n >= 2) {
    const Y = 0.15; // sidewalk top (z 51.4..53) and the restaurant terrace (z 50..51.4)
    // tables clear of the front door path (customers x 115.5..116.5, the RESTO ojol 117.6..121.6)
    const T = [107.0, 111.2, 125.0].map((x) => ({ x, z: 52.15 }));
    for (const t of T) {
      // umbrella pole through the table + big red-yellow canopy (8 wedges)
      b.push(t.x, Y, t.z);
      table(b, 1.0, 0.9);
      b.bx(0.05, 2.3, 0.05, 0, 0.77, 0, 0xeeeeee, { wob: 0 });
      b.cyl(0.08, 0.12, 0.06, 0, 0, 0, 0x9e9e9e, 8);
      for (let i = 0; i < 8; i++) b.geo(new THREE.CylinderGeometry(0.05, 1.45, 0.5, 2, 1, false, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? RED : YEL, 0, 2.62, 0, { wob: 0.03 });
      b.geo(new THREE.ConeGeometry(0.07, 0.14, 6), RED2, 0, 2.93, 0, { wob: 0 });
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * (Math.PI / 4);
        b.bx(0.3, 0.12, 0.03, Math.sin(a) * 1.4, 2.25, Math.cos(a) * 1.4, i % 2 ? RED : YEL, { ry: a, wob: 0 });
      }
      plate(b, -0.2, 0.79, 0.2);
      b.pop();
      // chairs west + east of the table, facing it
      for (const sx of [-1, 1]) {
        const cx = t.x + sx * 0.82;
        b.push(cx, Y, t.z, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
        chair(b, sx < 0 ? RED : 0xff7043);
        b.pop();
        seats.push({ x: cx, y: Y + 0.47, z: t.z, yaw: sx < 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
    }
    // string lights: poles on the kerb + wires back to the facade
    const P = [104.4, 109.1, 113.4, 123.2, 127.7];
    for (const x of P) {
      b.bx(0.07, 2.75, 0.07, x, Y, 52.85, 0x37474f, { wob: 0, col: 'nocam' });
      b.bx(0.16, 0.05, 0.16, x, Y, 52.85, 0x37474f, { wob: 0 });
    }
    const bulbs = (a: [number, number, number], c: [number, number, number], sag: number) => {
      b.wire(a, c, sag, 0x2b2b2b, 8, 0.015);
      const cols = [0xfff59d, 0xffcc80, 0xef9a9a, 0xa5d6a7, 0x90caf9];
      const L = Math.hypot(c[0] - a[0], c[2] - a[2]);
      const nB = Math.max(3, Math.round(L / 0.7));
      for (let i = 1; i < nB; i++) {
        const s = i / nB;
        lit.geo(new THREE.IcosahedronGeometry(0.05, 0), cols[i % cols.length], a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s - sag * 4 * s * (1 - s) - 0.06, a[2] + (c[2] - a[2]) * s, { wob: 0 });
      }
    };
    for (let i = 0; i < P.length - 1; i++) bulbs([P[i], Y + 2.75, 52.85], [P[i + 1], Y + 2.75, 52.85], 0.25);
    for (const x of P) bulbs([x, Y + 2.72, 52.85], [x, 3.45, 51.5], 0.12);
  }

  // ======== 3) lantai 2: glass dining room + balcony + east staircase ========
  if (n >= 3) {
    const { y, top, x0, x1, z0, zg, zb } = L2;
    // the roof slab (collider 4.0..4.25) is the walkable floor; floor finish on top
    b.span(x0, x1, y, y + 0.012, z0, zb - 0.12, 0xe8d9b5, { wob: 0.01 });
    for (let x = x0 + 0.4; x < x1 - 0.4; x += 1.2) b.span(x, x + 0.6, y + 0.012, y + 0.016, z0 + 0.1, zg - 0.1, 0xd9c193, { wob: 0 });
    // structure: posts, roof slab, red-yellow fascia
    const post = (x: number, z: number) => b.bx(0.2, top - y, 0.2, x, y, z, 0xf5f5f5, { col: true });
    for (const x of [x0 + 0.1, 110.0, 122.0, x1 - 0.1]) { post(x, z0 + 0.1); post(x, zg); }
    for (const z of [41.5]) { post(x0 + 0.1, z); post(x1 - 0.1, z); }
    b.span(x0 - 0.3, x1 + 0.3, top, top + 0.2, z0 - 0.3, zg + 0.6, 0xeeeeee, { col: true });
    b.span(x0 - 0.32, x1 + 0.32, top - 0.05, top + 0.22, zg + 0.58, zg + 0.62, RED, { wob: 0 });
    b.span(x0 - 0.32, x1 + 0.32, top + 0.04, top + 0.1, zg + 0.62, zg + 0.64, YEL, { wob: 0 });
    // glass walls (the front has a wide doorway x 114.4..117.6 out to the balcony)
    const gw = (ax: number, az: number, bx2: number, bz: number) => gl.span(ax, bx2, y + 0.1, top, az, bz, 0xbfe3f2, { wob: 0 });
    gw(x0, z0 + 0.05, x1, z0 + 0.12); b.col(x0, x1, y, top, z0, z0 + 0.15);
    gw(x0 + 0.02, z0, x0 + 0.08, zg); b.col(x0, x0 + 0.12, y, top, z0, zg);
    gw(x1 - 0.08, z0, x1 - 0.02, zg); b.col(x1 - 0.12, x1, y, top, z0, zg);
    gw(x0, zg - 0.04, 114.4, zg + 0.03); b.col(x0, 114.4, y, top, zg - 0.06, zg + 0.06);
    gw(117.6, zg - 0.04, x1, zg + 0.03); b.col(117.6, x1, y, top, zg - 0.06, zg + 0.06);
    b.span(114.4, 117.6, top - 0.6, top, zg - 0.06, zg + 0.06, 0xf5f5f5, { col: true });
    // dark frame: bottom rails + mullions
    for (const [ax, bx2, az, bz] of [[x0, 114.4, zg - 0.06, zg + 0.06], [117.6, x1, zg - 0.06, zg + 0.06], [x0, x1, z0, z0 + 0.15]] as number[][]) b.span(ax, bx2, y, y + 0.12, az, bz, 0x37393d, { wob: 0 });
    for (const x of [x0 + 0.06, x1 - 0.06]) b.span(x - 0.05, x + 0.05, y, y + 0.12, z0, zg, 0x37393d, { wob: 0 });
    for (let x = x0 + 1.6; x < x1 - 0.5; x += 1.6) if (x < 114.3 || x > 117.7) b.span(x - 0.03, x + 0.03, y, top, zg - 0.05, zg + 0.05, 0x37393d, { wob: 0 });
    // inside: 3 tables with chairs, TL tubes, plafon
    for (const tx of [109.0, 116.0, 123.0]) {
      const tz = 41.5;
      b.push(tx, y, tz);
      table(b, 1.4, 0.8);
      plate(b, 0.3, 0.79, 0.1);
      b.pop();
      for (const dx of [-0.38, 0.38]) for (const sz of [-1, 1]) {
        b.push(tx + dx, y, tz + sz * 0.75, sz < 0 ? 0 : Math.PI);
        chair(b, sz < 0 ? 0xff7043 : RED);
        b.pop();
        seats.push({ x: tx + dx, y: y + 0.47, z: tz + sz * 0.75, yaw: sz < 0 ? 0 : Math.PI });
      }
    }
    for (const x of [108, 116, 124]) for (const z of [39.6, 43.6]) lit.span(x - 0.6, x + 0.6, top - 0.08, top - 0.03, z - 0.05, z + 0.05, 0xfdfdf2, { wob: 0 });
    b.span(x0, x1, top - 0.02, top, z0, zg, 0xf2efe8, { wob: 0 });
    // balcony (floor 4.25): the base parapet (0.55 high) is its low wall, a railing goes on top.
    // Front + west railing; the east side opens onto the staircase landing at z 45.6..LZ.
    const RT = 0.95, PT = 4.8;
    for (let x = x0; x < x1 + 0.1; x += 0.2) b.bx(0.04, RT, 0.04, x, PT, 50.02, 0x37474f, { wob: 0 });
    b.span(x0 - 0.15, x1 + 0.15, PT + RT, PT + RT + 0.06, 49.98, 50.06, RED, { wob: 0 });
    b.col(x0 - 0.15, x1 + 0.15, y, PT + RT + 0.06, 49.85, 50.2, false);
    for (let z = zg; z < 50.05; z += 0.2) b.bx(0.04, RT, 0.04, 103.98, PT, z, 0x37474f, { wob: 0 });
    b.span(103.94, 104.02, PT + RT, PT + RT + 0.06, zg, 50.1, RED, { wob: 0 });
    b.col(103.85, 104.15, y, PT + RT + 0.06, zg, 50.2, false);
    // balcony tables (face Gang B)
    for (const tx of [107.5, 121.5]) {
      b.push(tx, y, 47.9);
      table(b, 1.0, 0.8);
      plate(b, 0.2, 0.79, 0.1);
      b.pop();
      for (const sx of [-1, 1]) {
        b.push(tx + sx * 0.75, y, 47.9, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
        chair(b, RED);
        b.pop();
        seats.push({ x: tx + sx * 0.75, y: y + 0.47, z: 47.9, yaw: sx < 0 ? Math.PI / 2 : -Math.PI / 2 });
      }
    }
    for (const x of [111.5, 125.2]) { b.cyl(0.2, 0.16, 0.35, x, y, 49.45, 0xc86b3c, 8); b.ico(0.3, x, y + 0.55, 49.45, 0x4f9e44, [1, 1.1, 1]); b.col(x - 0.2, x + 0.2, y, y + 0.9, 49.25, 49.65, false); }
    // ---- staircase on the east side: from the ground at the Gang B sidewalk north up to a landing
    // level with the parapet top (4.8), then 3 low steps down onto the balcony. One collider per step,
    // each from the ground (inner steps from the roof slab), rise <= 0.17.
    {
      const { x0: sx0, x1: sx1, run } = STAIRS;
      const H = PT, base = 0.0, nS = Math.ceil((H - base) / STAIRS.rise);
      const zStart = 52.75;
      const rise = (H - base) / nS;
      for (let i = 0; i < nS; i++) {
        const yt = base + (i + 1) * rise;
        const za = zStart - (i + 1) * run, zb2 = zStart - i * run;
        b.span(sx0, sx1, 0, yt, za, zb2, i % 2 ? 0xbdb5a6 : 0xc9c1b2, { wob: 0.01, col: 'nocam' });
      }
      const LZ = zStart - nS * run; // landing south edge... the landing spans 45.6..LZ
      b.span(127.85, sx1, 0, H, 45.6, LZ, 0xbdb5a6, { col: 'nocam' });
      // inner steps west of the parapet, down to the floor (4.8 -> 4.66 -> 4.52 -> 4.38 -> 4.25)
      [4.66, 4.52, 4.38].forEach((yt, i) => b.span(127.85 - (i + 1) * 0.32, 127.85 - i * 0.32, 4.0, yt, 45.6, LZ, i % 2 ? 0xd9cdb0 : 0xcfc3a5, { col: 'nocam' }));
      group.userData.stairs = { nS, zStart, LZ, H, run, x: (sx0 + sx1) / 2 };
      // handrails: outside (east) all the way + west from the parapet end to the ground
      b.beam([sx1 + 0.04, base + 1.0, zStart], [sx1 + 0.04, H + 1.0, LZ], 0.05, 0x37474f);
      for (let i = 0; i <= nS; i += 3) b.bx(0.04, 1.0, 0.04, sx1 + 0.04, base + i * rise, zStart - i * run, 0x37474f, { wob: 0 });
      b.col(sx1 + 0.02, sx1 + 0.12, 0, H + 1.0, 45.6, zStart, false);
      b.span(sx1 + 0.02, sx1 + 0.1, H, H + 1.0, 45.6, LZ, 0x37474f, { wob: 0 });
      b.col(127.95, sx0, 0, 2.2, 50.15, zStart, false);
      b.beam([sx0 - 0.03, base + 1.0, zStart], [sx0 - 0.03, 2.1, 50.2], 0.05, 0x37474f);
      // east balcony edge north of the landing (parapet + railing): blocked
      b.col(127.85, 128.2, y, PT + RT, LZ, 50.2, false);
      for (let z = LZ; z < 50.05; z += 0.2) b.bx(0.04, RT, 0.04, 128.02, PT, z, 0x37474f, { wob: 0 });
      b.span(127.98, 128.06, PT + RT, PT + RT + 0.06, LZ, 50.1, RED, { wob: 0 });
      // a sign at the bottom: "LANTAI 2"
      const s = canvasPlane(0.9, 0.42, 256, (g, W, Hh) => { g.fillStyle = '#d32f2f'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#ffeb3b'; font(g, 42); g.fillText('LANTAI 2 ↑', W / 2, Hh / 2 + 2); });
      s.position.set(sx1 + 0.13, 1.5, zStart - 0.6);
      s.rotation.y = Math.PI / 2;
      group.add(s);
    }
    // lift the roof sign onto the new floor
    const sign = R.signs.getObjectByName('restoBigSign');
    if (sign) sign.position.set(116, top + 1.25, zg + 0.68);
  }

  // ======== 4) waralaba: "Cabang Baru!" banner ========
  if (n >= 4) {
    const s = canvasPlane(4.6, 0.8, 512, (g, W, H) => {
      g.fillStyle = '#ffc107'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#d32f2f'; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
      g.fillStyle = '#b71c1c'; font(g, 54); g.fillText('CABANG BARU!', W / 2, H * 0.4);
      g.fillStyle = '#5d4037'; font(g, 26, 'normal'); g.fillText('gerobak Mas Pur keliling kompleks', W / 2, H * 0.78);
    });
    const yB = n >= 3 ? L2.top - 0.75 : 2.55;
    const zB = n >= 3 ? L2.zg + 0.1 : 51.47;
    s.position.set(n >= 3 ? 121.5 : 121.4, yB, zB);
    s.name = 'renovBanner';
    group.add(s);
    // ropes to the facade
    for (const dx of [-2.3, 2.3]) lit.span(s.position.x + dx - 0.02, s.position.x + dx + 0.02, yB - 0.4, yB + 0.4, zB - 0.02, zB + 0.01, 0x8d6e63, { wob: 0 });
  }

  const bl = (x: B, m: THREE.Material) => (x.parts.length ? x.build(m, SIGN_MAT) : null);
  const gB = bl(b, MAT), gG = bl(gl, GLASS), gL = bl(lit, BASIC);
  for (const g of [gB, gG, gL]) g?.traverse((o: any) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; });
  gG?.traverse((o: any) => { if (o.isMesh) o.renderOrder = 2; });
  for (const g of [gB, gG, gL]) if (g) group.add(g);
  for (const c of [...b.cols, ...gl.cols]) {
    const cam = c.cam ?? !((c.y1 - c.y0) < 1.3 && c.y1 < 2.05);
    cols.push({ minX: c.x0, minY: c.y0, minZ: c.z0, maxX: c.x1, maxY: c.y1, maxZ: c.z1, cam, tag: 'maspurRenov' });
  }
  return { group, cols, seats, anim };
}

/** remove a previous build (geometry + colliders); the roof sign goes back to its base spot */
export function disposeRenov(o: RenovOut | null) {
  if (!o) return;
  for (const c of o.cols) c.off = true;
  const holder = o.group.userData.signHolder as THREE.Object3D | undefined;
  holder?.parent?.remove(holder);
  o.group.parent?.remove(o.group);
  o.group.traverse((m: any) => {
    if (m.isMesh) {
      if (m.name !== 'renovSignGlow') m.geometry?.dispose();
    }
  });
  const sign = ctx.world.maspur.signs.getObjectByName('restoBigSign');
  if (sign) sign.position.set(116, 4.0 + 2.2, 50 - 0.18);
}
void CREAM;
