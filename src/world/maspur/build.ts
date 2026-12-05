// Ayam Goreng Mas Pur area (outside the kompleks, east of the main road): restoran, Kos Putri,
// Gudang Beras & Minyak and the lorong kucing between them. Ported from the approved mockup
// (designs/cat-sim-resto). Pure scenery + colliders; gameplay lives in game/maspur/*.
// Layout (world): main road east sidewalk ends x 91.4. Jalan A z 13..18, Jalan B z 53..58 (both go east).
// Block between: front ruko row x 91.4..103.4; kos x 104..113 and gudang x 116.5..128 face Jalan A;
// lorong x 113..116.5 from Jalan A to the restaurant's back door; restaurant x 104..128, z 34..50 faces Jalan B.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { B, MAT, SIGN_MAT, gableRoof, win, door, acUnit, toren, parabola, pot, bush, tree, jemuran, shade, rr, seedRng } from '../houses/builder';
import { ruko } from '../houses/houses';
import { ensureSigns } from '../houses/index';
import { buildParkedMotor } from '../../entities/vehicles';

const ASP = 0x5d6670, SW = 0xcfc8b8, GRASS = 0x8cc45a;

function canvasSign(w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round((px * h) / w);
  const g = c.getContext('2d')!;
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: true }));
  return m;
}
const font = (g: CanvasRenderingContext2D, px: number, w = 'bold') => { g.font = `${w} ${px}px DejaVu Sans, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; };

/** "DILARANG MASUK" sign with a crossed-out cat */
function noCatSign(w = 0.9) {
  return canvasSign(w, w * 1.25, 256, (g, W, H) => {
    g.fillStyle = '#fafafa'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c62828'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
    const cx = W / 2, cy = W * 0.46, r = W * 0.34;
    // cat silhouette
    g.fillStyle = '#212121';
    g.beginPath(); g.ellipse(cx, cy + r * 0.25, r * 0.42, r * 0.36, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cx, cy - r * 0.25, r * 0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx - r * 0.3, cy - r * 0.38); g.lineTo(cx - r * 0.2, cy - r * 0.72); g.lineTo(cx - r * 0.05, cy - r * 0.48); g.fill();
    g.beginPath(); g.moveTo(cx + r * 0.3, cy - r * 0.38); g.lineTo(cx + r * 0.2, cy - r * 0.72); g.lineTo(cx + r * 0.05, cy - r * 0.48); g.fill();
    g.lineWidth = 9; g.strokeStyle = '#212121'; g.beginPath(); g.moveTo(cx + r * 0.38, cy + r * 0.4); g.quadraticCurveTo(cx + r * 0.85, cy + r * 0.3, cx + r * 0.7, cy - r * 0.1); g.stroke();
    // red circle + slash
    g.strokeStyle = '#d32f2f'; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(cx - r * 0.7, cy - r * 0.7); g.lineTo(cx + r * 0.7, cy + r * 0.7); g.stroke();
    g.fillStyle = '#c62828'; font(g, 30); g.fillText('KUCING', W / 2, H * 0.8); font(g, 22); g.fillText('DILARANG MASUK', W / 2, H * 0.9);
  });
}

/** a fried chicken drumstick (paha) at x,y,z lying on its side */
export function drumstick(b: B, x: number, y: number, z: number, ry: number, s = 1) {
  b.push(x, y, z, ry);
  b.geo(new THREE.IcosahedronGeometry(0.1 * s, 0), 0xc77a24, 0, 0.07 * s, 0, { wob: 0.12 }, [1.35, 0.75, 1]);
  b.geo(new THREE.IcosahedronGeometry(0.045 * s, 0), 0xa85c18, 0.05 * s, 0.1 * s, 0.02, { wob: 0.15 });
  b.cyl(0.022 * s, 0.022 * s, 0.12 * s, -0.17 * s, 0.035 * s, 0, 0xf4ecd8, 6, { rz: Math.PI / 2 });
  b.geo(new THREE.IcosahedronGeometry(0.035 * s, 0), 0xf4ecd8, -0.24 * s, 0.05 * s, 0, { wob: 0 });
  b.pop();
}

function chair(b: B, x: number, z: number, faceZ: number, c = 0xd32f2f) {
  // plastic chair, seat 0.45 high, backrest on the side away from the table (faceZ = direction the sitter faces)
  b.bx(0.44, 0.05, 0.44, x, 0.42, z, c, { bev: 0.015 });
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.bx(0.04, 0.42, 0.04, x + dx, 0, z + dz, shade(c, 0.85), { wob: 0 });
  b.bx(0.44, 0.42, 0.04, x, 0.47, z - faceZ * 0.21, c, { bev: 0.015 });
}
function table(b: B, x: number, z: number, w = 1.4, d = 0.8) {
  b.bx(w, 0.05, d, x, 0.72, z, 0xb07a45, { bev: 0.02 });
  b.bx(w - 0.04, 0.012, d - 0.04, x, 0.77, z, 0xe9dfc9, { wob: 0 }); // table cloth / formica
  for (const [dx, dz] of [[-w / 2 + 0.08, -d / 2 + 0.08], [w / 2 - 0.08, -d / 2 + 0.08], [-w / 2 + 0.08, d / 2 - 0.08], [w / 2 - 0.08, d / 2 - 0.08]]) b.bx(0.06, 0.72, 0.06, x + dx, 0, z + dz, 0x6d4528, { wob: 0 });
  // sambal + kecap + tissue
  b.cyl(0.05, 0.05, 0.12, x - 0.2, 0.78, z, 0xc62828, 6); b.cyl(0.045, 0.045, 0.16, x - 0.05, 0.78, z, 0x3e2723, 6); b.bx(0.14, 0.08, 0.1, x + 0.12, 0.78, z, 0xfafafa);
}
function pendant(b: B, x: number, z: number, yTop: number, c = 0x2e7d32) {
  b.bx(0.015, 1.1, 0.015, x, yTop - 1.1, z, 0x222222, { wob: 0 });
  b.geo(new THREE.ConeGeometry(0.26, 0.24, 8, 1, true), c, x, yTop - 1.2, z, { wob: 0.02 });
  b.geo(new THREE.ConeGeometry(0.26, 0.24, 8), c, x, yTop - 1.2, z, { wob: 0.02 });
  b.geo(new THREE.IcosahedronGeometry(0.09, 1), 0xfff2a8, x, yTop - 1.33, z, { wob: 0 });
}

export interface RestoOut {
  group: THREE.Group;
  roof: THREE.Object3D;
  signs: THREE.Group;
  cols: B['cols'];
  pts: Record<string, THREE.Vector3>;
  /** dining tables (centre) and their chairs (seat centre + the way the sitter faces: +1 = +z) */
  tables: { x: number; z: number; chairs: { x: number; z: number; face: number }[] }[];
  /** chicken spots: glass display (etalase) + kitchen cooling tray (y = top surface) */
  etalase: THREE.Vector3[];
  tray: THREE.Vector3[];
  /** area rectangles (for zones, indoor glow, nav bounds) */
  rects: Record<string, { x0: number; z0: number; x1: number; z1: number }>;
  /** floor height inside the restaurant */
  F: number;
}

export function buildMasPur(scene: THREE.Scene): RestoOut {
  ensureSigns();
  seedRng(4242);
  const group = new THREE.Group(); group.name = 'maspur';
  const b = new B(); // ground, roads, kos, gudang, lorong, ruko
  const r = new B(); // restaurant shell + interior
  const rf = new B(); // restaurant roof (hidden for the cut-away shot)
  const signs = new THREE.Group();
  const tray: THREE.Vector3[] = [], etalase: THREE.Vector3[] = [];
  const tables: RestoOut['tables'] = [];

  // ---------- ground east of the main road + Jalan A / B ----------
  b.span(91.4, 140, -1, 0.0, -30, 75, GRASS, { wob: 0.04, col: true });
  const road = (z0: number, z1: number) => {
    b.span(89.6, 136, 0.0, 0.03, z0, z1, ASP, { wob: 0.02 });
    for (let x = 93; x < 134; x += 3.5) b.span(x, x + 1.6, 0.03, 0.04, (z0 + z1) / 2 - 0.07, (z0 + z1) / 2 + 0.07, 0xf4f1e6, { wob: 0 });
    b.span(91.4, 136, 0, 0.15, z0 - 1.5, z0, SW, { wob: 0.02 }); b.span(91.4, 136, 0, 0.15, z1, z1 + 1.5, SW, { wob: 0.02 });
    // gutters
    b.span(91.4, 136, 0, 0.17, z0 - 0.15, z0, 0xa8a196, { wob: 0 }); b.span(91.4, 136, 0, 0.17, z1, z1 + 0.15, 0xa8a196, { wob: 0 });
    // zebra on the main road at the turn
    for (let z = z0 + 0.4; z < z1 - 0.3; z += 1.0) b.span(79.2, 80.6, 0.02, 0.035, z, z + 0.5, 0xf2f2f2, { wob: 0 });
  };
  road(13, 18); road(53, 58);
  // street signs at the corners: "JL. A" / "JL. B" (gang names)
  const streetSign = (txt: string, x: number, z: number) => {
    b.cyl(0.04, 0.04, 2.6, x, 0.15, z, 0x9aa0a6, 6);
    const s = canvasSign(1.1, 0.3, 256, (g, W, H) => { g.fillStyle = '#1b5e20'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = '#fff'; font(g, 34); g.fillText(txt, W / 2, H / 2 + 2); });
    s.position.set(x, 2.6, z); s.rotation.y = -Math.PI / 2; signs.add(s);
    const s2 = s.clone(); s2.rotation.y = Math.PI / 2; s2.position.x += 0.01; signs.add(s2);
  };
  streetSign('GANG A', 92.0, 11.8); streetSign('GANG B', 92.0, 51.8);

  // ---------- front ruko row on the main road (the approved low-poly ruko, facing the road = -x) ----------
  for (const [i, zc] of [[0, 25.5], [1, 34.5], [2, 43.5]] as [number, number][]) {
    b.push(91.4 + 0.12, 0, zc, -Math.PI / 2);
    ruko(b, { sign: i === 1 ? 'warungInah' : 'warung' });
    b.pop();
  }

  // ---------- KOS PUTRI (2 lantai, both floors enterable) x 104..113, z 19.6..31, facing Gang A (-z) ----------
  {
    const x0 = 104, x1 = 113, zf = 22.6, zb = 31, FL = 0.3, y1 = FL + 3.0, UF = y1 + 0.2, y2 = UF + 2.9, wall = 0xf3d9a4, inWall = 0xfaf3e3, T = 0.18;
    const zw = zf + 1.4; // room front wall (both floors); in front of it: teras below, selasar above
    b.span(x0, x1, 0, 0.1, 19.6, zf, 0xb7b1a5, { wob: 0.03, col: true }); // front yard (motor parking)
    b.span(x0 + 0.2, x1 - 0.2, 0, FL, zf, zb, 0xd9cfc0, { col: true }); // teras + room floors
    const rx = [x0 + 0.3, x0 + 3.1, x0 + 5.9, x1 - 0.3]; // partition lines
    const doorX = [x0 + 1.7, x0 + 4.5, x0 + 7.3];
    const doorC = [0x6d4c41, 0x1565c0, 0x2e7d32];
    /** one floor of 3 rooms: floor level yb, wall height h; open[i] = door open (walk in) */
    const floorRow = (yb: number, h: number, open: boolean[], nums: string[], cols: number[]) => {
      for (let i = 0; i < 3; i++) b.span(rx[i] + T, rx[i + 1] - T, yb, yb + 0.01, zw + T, zb - T, 0xf1ece2, { wob: 0.01 });
      let xa = rx[0];
      doorX.forEach((dx, i) => {
        b.span(xa, dx - 0.45, yb, yb + h, zw, zw + T, wall, { col: true });
        b.span(dx - 0.45, dx + 0.45, yb + 2.1, yb + h, zw, zw + T, wall, { col: true });
        if (!open[i]) door(b, dx, yb, 0.9, 2.1, zw - 0.01, cols[i]);
        else { b.span(dx - 0.5, dx + 0.5, yb + 2.1, yb + 2.2, zw - 0.04, zw + T + 0.02, 0x6d4c41); b.push(dx - 0.45, yb, zw + T, -1.25); b.bx(0.06, 2.08, 0.9, 0, 0.01, 0.45, cols[i], { wob: 0.02 }); b.pop(); }
        win(b, dx + 0.95, yb + 1.0, 0.6, 0.8, zw - 0.01, { frame: 0x37393d });
        b.sign(nums[i], 0.3, 0.15, dx, yb + 2.35, zw - 0.02, Math.PI);
        xa = dx + 0.45;
      });
      b.span(xa, rx[3], yb, yb + h, zw, zw + T, wall, { col: true });
      b.span(x0 + 0.3, x0 + 0.3 + T, yb, yb + h, zw, zb, wall, { col: true });
      b.span(x1 - 0.3 - T, x1 - 0.3, yb, yb + h, zw, zb, wall, { col: true });
      b.span(x0 + 0.3, x1 - 0.3, yb, yb + h, zb - T, zb, wall, { col: true });
      for (const x of [rx[1], rx[2]]) b.span(x - T / 2, x + T / 2, yb, yb + h, zw, zb, inWall, { col: true });
      for (let i = 0; i < 3; i++) {
        b.span(rx[i] + T, rx[i + 1] - T, yb + 0.01, yb + 0.12, zb - T - 0.02, zb - T, 0xbdb5a6, { wob: 0 }); // plint
        b.span((rx[i] + rx[i + 1]) / 2 - 0.6, (rx[i] + rx[i + 1]) / 2 + 0.6, yb + h - 0.08, yb + h, (zw + zb) / 2 - 0.05, (zw + zb) / 2 + 0.05, 0xffffff, { wob: 0 }); // TL
      }
    };
    const kasur = (x: number, yb: number, z: number, sprei: number) => { b.bx(1.0, 0.25, 1.9, x, yb, z, 0xfafafa, { bev: 0.04, col: true }); b.bx(1.0, 0.04, 1.6, x, yb + 0.25, z + 0.15, sprei, { wob: 0.02 }); b.bx(0.6, 0.12, 0.35, x, yb + 0.26, z - 0.75, 0xffffff, { bev: 0.04 }); };
    // ===== lantai 1: kamar 1 & 3 terbuka =====
    floorRow(FL, 3.0, [true, false, true], ['no11', 'no12', 'no13'], doorC);
    {
      const a = rx[0] + T, c2 = rx[1] - T, yb = FL;
      kasur(a + 0.55, yb, zb - 1.2, 0xf48fb1);
      b.bx(0.9, 1.9, 0.5, c2 - 0.5, yb, zb - 0.45, 0x8d6e63, { bev: 0.02, col: true }); b.bx(0.02, 1.7, 0.02, c2 - 0.5, yb + 0.1, zb - 0.72, 0x5d4037, { wob: 0 });
      b.bx(1.0, 0.05, 0.5, c2 - 0.6, yb + 0.72, zw + T + 1.4, 0xd7ccc8); for (const dx of [-0.45, 0.45]) b.bx(0.04, 0.72, 0.45, c2 - 0.6 + dx, yb, zw + T + 1.4, 0xbcaaa4, { wob: 0 });
      b.bx(0.3, 0.2, 0.22, c2 - 0.6, yb + 0.77, zw + T + 1.4, 0x424242, { wob: 0 }); // laptop
      b.cyl(0.05, 0.12, 1.1, a + 0.3, yb, zw + T + 0.4, 0x90a4ae, 6); b.geo(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), 0x4fc3f7, a + 0.3, yb + 1.15, zw + T + 0.45, { rx: Math.PI / 2 });
    }
    {
      const a = rx[2] + T, c2 = rx[3] - T, yb = FL;
      b.bx(1.4, 0.015, 1.8, (a + c2) / 2, yb + 0.01, zb - 2.0, 0x9575cd, { wob: 0.02 });
      kasur(c2 - 0.55, yb, zb - 1.2, 0x80cbc4);
      b.cyl(0.14, 0.14, 0.45, a + 0.3, yb, zb - 0.4, 0x4fa3e0, 8); b.cyl(0.16, 0.16, 0.25, a + 0.75, yb, zb - 0.4, 0xfafafa, 10);
      b.bx(0.04, 1.4, 0.04, a + 0.2, yb, zw + T + 0.5, 0x9e9e9e, { wob: 0 }); b.bx(0.04, 1.4, 0.04, a + 1.4, yb, zw + T + 0.5, 0x9e9e9e, { wob: 0 }); b.bx(1.24, 0.03, 0.03, a + 0.8, yb + 1.38, zw + T + 0.5, 0x9e9e9e, { wob: 0 });
      b.bx(0.45, 0.6, 0.02, a + 0.5, yb + 0.78, zw + T + 0.5, 0xef5350, { wob: 0 }); b.bx(0.4, 0.55, 0.02, a + 1.05, yb + 0.83, zw + T + 0.5, 0xfff176, { wob: 0 });
    }
    // slab between the floors (ceiling below, floor above) + selasar (open corridor) at the same top level
    b.span(x0 + 0.3, x1 - 0.3, y1, UF, zw, zb, 0xece6da, { col: true });
    b.span(x0 + 0.3, x1 - 0.3, y1, UF, zf, zw, 0xd0c8b8, { col: true });
    // ===== lantai 2: kamar 5 & 6 terbuka =====
    floorRow(UF, y2 - UF, [false, true, true], ['no14', 'no15', 'no16'], [0x2e7d32, 0x6d4c41, 0x1565c0]);
    {
      // kamar 5 (tengah): kasur lantai, lemari plastik, meja lipat dengan buku, gitar, boneka kucing
      const a = rx[1] + T, c2 = rx[2] - T, yb = UF;
      kasur(a + 0.55, yb, zb - 1.2, 0xffcc80);
      b.bx(0.6, 1.2, 0.45, c2 - 0.4, yb, zb - 0.4, 0xb39ddb, { bev: 0.03, col: true }); for (let k = 0; k < 3; k++) b.bx(0.5, 0.02, 0.02, c2 - 0.4, yb + 0.35 + k * 0.38, zb - 0.62, 0x7e57c2, { wob: 0 });
      b.bx(0.8, 0.3, 0.5, (a + c2) / 2 + 0.3, yb, zw + T + 1.0, 0xbcaaa4, { bev: 0.02 }); b.bx(0.25, 0.06, 0.18, (a + c2) / 2 + 0.2, yb + 0.3, zw + T + 1.0, 0x1e88e5); b.bx(0.22, 0.05, 0.16, (a + c2) / 2 + 0.45, yb + 0.3, zw + T + 1.05, 0xe53935);
      b.push(c2 - 0.25, yb, zw + T + 0.6, 0, 0, 0.18); b.geo(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 10), 0xc68a4a, 0, 0.3, 0, { rx: Math.PI / 2 }); b.bx(0.06, 0.6, 0.04, 0, 0.45, 0, 0x5d4037); b.pop();
      b.ico(0.16, a + 0.95, yb + 0.42, zb - 1.9, 0xffb74d, [1, 1, 0.9]); b.ico(0.11, a + 0.95, yb + 0.64, zb - 1.88, 0xffb74d);
    }
    {
      // kamar 6 (timur): kasur, meja rias dengan cermin, jemuran baju, kardus pindahan
      const a = rx[2] + T, c2 = rx[3] - T, yb = UF;
      kasur(c2 - 0.55, yb, zb - 1.2, 0xa5d6a7);
      b.bx(0.9, 0.75, 0.4, a + 0.5, yb, zb - 0.35, 0xefebe9, { bev: 0.02, col: true }); b.bx(0.6, 0.8, 0.04, a + 0.5, yb + 0.85, zb - 0.2, 0xb3e5fc); b.bx(0.66, 0.86, 0.03, a + 0.5, yb + 0.82, zb - 0.18, 0xefebe9);
      for (let k = 0; k < 3; k++) b.cyl(0.04, 0.04, 0.14, a + 0.3 + k * 0.15, yb + 0.75, zb - 0.4, [0xf06292, 0xffffff, 0xba68c8][k], 6);
      b.bx(0.7, 0.5, 0.5, a + 0.5, yb, zw + T + 0.7, 0xc29a62, { bev: 0.02, col: true }); b.bx(0.55, 0.4, 0.45, a + 0.5, yb + 0.5, zw + T + 0.72, 0xb8905a, { bev: 0.02, ry: 0.2 });
    }
    // selasar railing (gap where the stairs arrive) + front posts
    const SG0 = x0 + 0.35, SG1 = x0 + 1.55; // stair arrival gap
    for (let x = SG1; x < x1 - 0.3; x += 0.16) b.bx(0.04, 0.9, 0.04, x, UF, zf + 0.06, 0x37474f, { wob: 0 });
    b.span(SG1 - 0.04, x1 - 0.3, UF + 0.9, UF + 0.95, zf + 0.02, zf + 0.1, 0x37474f); b.col(SG1 - 0.04, x1 - 0.3, UF, UF + 0.95, zf, zf + 0.12, false);
    for (const x of [x0 + 0.4, x1 - 0.4, (x0 + x1) / 2]) b.bx(0.22, y1 - FL, 0.22, x, FL, zf + 0.12, 0xece6da, { col: 'nocam' });
    // ===== tangga: outside along the facade, from the yard (west) rising east... arrives at the selasar's west end.
    // walkable by the cat: rise 0.17 per step (stepH 0.26), ONE collider per step from the ground up
    {
      const zs0 = 21.55, zs1 = 22.55, rise = 0.17, run = 0.26, top = UF, n = Math.ceil((top - 0.1) / rise);
      const xStart = SG0 + 0.6 + n * run; // first (lowest) step furthest east, climbing west toward the gap
      for (let i = 0; i < n; i++) {
        const yTop = Math.min(top, 0.1 + (i + 1) * ((top - 0.1) / n));
        const xa = xStart - (i + 1) * run, xb = xStart - i * run;
        b.span(xa, xb, 0.1, yTop, zs0, zs1, i % 2 ? 0xbdb5a6 : 0xc6beaf, { wob: 0.01, col: true });
      }
      // landing at the top (west end), connects to the selasar gap
      b.span(SG0 - 0.05, xStart - n * run, 0.1, top, zs0, zf, 0xbdb5a6, { col: true });
      // handrail on the outside (yard side) + a steel stringer
      b.beam([xStart, 1.0, zs0 - 0.02], [xStart - n * run, top + 0.9, zs0 - 0.02], 0.05, 0x37474f);
      for (let i = 0; i <= n; i += 3) { const x = xStart - i * run; b.bx(0.04, 0.9, 0.04, x, 0.1 + i * ((top - 0.1) / n), zs0 - 0.02, 0x37474f, { wob: 0 }); }
      b.span(SG0 - 0.05, SG0 + 0.0, top, top + 0.95, zs0, zf, 0x37474f); b.span(SG0 - 0.05, xStart - n * run, top + 0.9, top + 0.95, zs0 - 0.04, zs0, 0x37474f);
      (b as any).__stairs = { xStart, n, run, zs0, zs1, top };
    }
    // roof (seng) + rooftop stuff
    b.span(x0, x1, y2, y2 + 0.18, zf - 0.3, zb + 0.3, 0x90a4ae, { wob: 0.03, col: true });
    for (let z = zf - 0.2; z < zb + 0.2; z += 0.5) b.span(x0, x1, y2 + 0.18, y2 + 0.22, z, z + 0.08, 0x7b8f99, { wob: 0 });
    for (const x of [x0 + 0.4, x1 - 0.4, (x0 + x1) / 2]) b.bx(0.2, y2 - UF, 0.2, x, UF, zf + 0.12, 0xece6da, { col: 'nocam' });
    toren(b, x1 - 1.2, y2 + 0.2, zb - 1.5, 0x2f7fc4, 0.8);
    parabola(b, x0 + 1.4, y2 + 0.2, zb - 1.2, 0.4, 0.8);
    jemuran(b, x0 + 2.2, x1 - 2.2, zb - 3.5, y2 + 0.2);
    const s = canvasSign(2.6, 0.6, 512, (g, W, H) => { g.fillStyle = '#6a1b9a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; font(g, 56); g.fillText('KOS PUTRI', W / 2, H * 0.42); g.fillStyle = '#ffe082'; font(g, 26, 'normal'); g.fillText('TERIMA BULANAN', W / 2, H * 0.82); });
    s.position.set((x0 + x1) / 2 + 1.5, y2 - 0.5, zf - 0.32); s.rotation.y = Math.PI; signs.add(s);
    // low fence + open gate, parked motorbikes in the yard (east of the stairs)
    for (let x = x0 + 0.2; x < x1; x += 0.2) if (x < x0 + 3.2 || x > x0 + 5.8) b.bx(0.04, 1.0, 0.04, x, 0.1, 19.75, 0x2b2b2b, { wob: 0 });
    b.span(x0 + 0.1, x0 + 3.2, 1.0, 1.06, 19.71, 19.79, 0x2b2b2b); b.span(x0 + 5.8, x1 - 0.1, 1.0, 1.06, 19.71, 19.79, 0x2b2b2b);
    acUnit(b, x1 - 1.5, UF + 1.8, zw - 0.02);
    pot(b, x0 + 0.6, 0.1, 20.3, 0.9); pot(b, x0 + 1.3, 0.1, 20.3, 0.8, 0x6dbb52);
    // teras: rak sepatu + sandals + a plastic chair
    b.bx(0.9, 0.5, 0.3, x0 + 3.1, FL, zw - 0.2, 0x8d6e63, { bev: 0.02 });
    for (let i = 0; i < 4; i++) b.bx(0.12, 0.03, 0.26, x0 + 2.8 + i * 0.2, FL + 0.5, zw - 0.2, [0xec407a, 0x1e88e5, 0xfafafa, 0x8e24aa][i], { wob: 0 });
    chair(b, x1 - 1.0, zf + 0.7, -1, 0x1e88e5);
  }

  // ---------- GUDANG (enterable: rolling door half open + side door to the lorong) x 116.5..128, z 19.6..31.5 ----------
  {
    const x0 = 116.5, x1 = 128, zf = 21.0, zb = 31.5, h = 4.6, wall = 0xc8ccd0, T = 0.2;
    b.span(x0, x1, 0, 0.1, 19.6, zf, 0xa9a297, { wob: 0.05, col: true });
    b.span(x0, x1, 0, 0.12, zf, zb, 0x9e9a92, { wob: 0.02, col: true }); // concrete floor
    // walls (front has a 7.5 m opening for the rolling door; west wall has a side door to the lorong)
    const DX0 = x0 + 2.0, DX1 = x1 - 2.0, ROLL = 1.1; // rolling door bottom edge (cats + people duck under)
    b.span(x0, DX0, 0, h, zf, zf + T, wall, { col: true }); b.span(DX1, x1, 0, h, zf, zf + T, wall, { col: true });
    b.span(DX0, DX1, 3.6, h, zf, zf + T, wall, { col: true });
    b.span(x1 - T, x1, 0, h, zf, zb, wall, { col: true }); b.span(x0, x1, 0, h, zb - T, zb, wall, { col: true });
    const SD = 27.0; // side door centre (z) on the lorong wall
    b.span(x0, x0 + T, 0, h, zf, SD - 0.5, wall, { col: true }); b.span(x0, x0 + T, 0, h, SD + 0.5, zb, wall, { col: true }); b.span(x0, x0 + T, 2.1, h, SD - 0.5, SD + 0.5, wall, { col: true });
    b.push(x0, 0, SD, -Math.PI / 2); door(b, 0, 0.1, 1.0, 2.0, 0, 0x5d6166, { open: true, frame: 0x455a64 }); b.pop();
    for (let x = x0 + 0.3; x < x1; x += 0.7) if (x < DX0 || x > DX1) b.span(x, x + 0.08, 0.2, h - 0.1, zf - 0.04, zf, shade(wall, 0.88), { wob: 0 });
    gableRoof(b, (x0 + x1) / 2, h, (zf + zb) / 2, zb - zf, x1 - x0, 1.5, 0x8d99a3, wall, { along: 'z', oh: 0.35, ohEnd: 0.3, rows: 6 });
    // rolling door, rolled up to ROLL (gap underneath)
    for (let y = ROLL; y < 3.6; y += 0.16) b.span(DX0, DX1, y, y + 0.13, zf - 0.06, zf - 0.02, (y - ROLL) % 0.32 < 0.16 ? 0xb9bec4 : 0xa4aab1, { wob: 0 });
    b.col(DX0, DX1, ROLL, 3.6, zf - 0.06, zf + 0.02);
    b.span(DX0 - 0.2, DX1 + 0.2, 3.6, 4.0, zf - 0.25, zf, 0x9aa1a8);
    const s = canvasSign(4.2, 0.6, 512, (g, W, H) => { g.fillStyle = '#263238'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffca28'; font(g, 48); g.fillText('GUDANG BERAS & MINYAK', W / 2, H / 2 + 2); });
    s.position.set((x0 + x1) / 2, 4.25, zf - 0.03); s.rotation.y = Math.PI; signs.add(s);
    // inside: steel racks with sacks + jerry cans, sack mountain, pallet stacks, scale, trolley, TL lamps
    const SACK = 0xe8dcc0, sack = (x: number, y: number, z: number, ry = 0) => b.geo(new THREE.BoxGeometry(0.7, 0.3, 0.45), SACK, x, y + 0.15, z, { wob: 0.08, ry: ry + rr(-0.12, 0.12), bev: 0 } as any);
    for (const z of [zb - 0.8]) {
      for (let x = x0 + 0.8; x < x1 - 1; x += 2.6) {
        for (const lv of [0.12, 1.0, 1.9, 2.8]) b.span(x - 1.2, x + 1.2, lv, lv + 0.06, z - 0.45, z + 0.45, 0x1e88e5, { col: lv > 0.2 ? 'nocam' : undefined } as any);
        for (const dx of [-1.2, 1.2]) for (const dz of [-0.45, 0.45]) b.bx(0.06, 3.0, 0.06, x + dx, 0.12, z + dz, 0xef6c00, { wob: 0 });
        for (const lv of [0.18, 1.06, 1.96]) for (let k = 0; k < 3; k++) {
          if ((x + lv * 3 + k) % 3 < 1) b.cyl(0.13, 0.13, 0.42, x - 0.8 + k * 0.8, lv, z, 0xfbc02d, 8); else sack(x - 0.8 + k * 0.8, lv, z);
        }
      }
    }
    // sack mountain (cat can climb: each layer 0.3)
    for (let l = 0; l < 4; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 3 - Math.min(l, 2); j++) sack(x0 + 1.4 + i * 0.72 + l * 0.36, 0.12 + l * 0.3, zf + 3.0 + j * 0.48 + l * 0.24, 0);
    b.col(x0 + 1.05, x0 + 4.25, 0.12, 0.42, zf + 2.77, zf + 4.23);
    b.col(x0 + 1.41, x0 + 3.9, 0.42, 0.72, zf + 3.0, zf + 4.0);
    b.col(x0 + 1.77, x0 + 3.5, 0.72, 1.02, zf + 3.2, zf + 3.8);
    // pallets with minyak cartons
    for (const [px, pz] of [[x1 - 1.6, zf + 2.5], [x1 - 1.6, zf + 4.2]]) { b.bx(1.2, 0.14, 1.0, px, 0.12, pz, 0xb08a5a, { col: true }); for (let k = 0; k < 2; k++) b.bx(1.0, 0.45, 0.8, px, 0.26 + k * 0.45, pz, k ? 0xc29a62 : 0xb8905a, { bev: 0.02, col: true }); }
    // timbangan duduk + troli
    b.bx(0.6, 0.12, 0.5, x0 + 6.0, 0.12, zf + 2.2, 0x546e7a, { col: true }); b.bx(0.08, 1.0, 0.08, x0 + 6.0, 0.24, zf + 1.98, 0x546e7a, { wob: 0 }); b.bx(0.3, 0.25, 0.08, x0 + 6.0, 1.2, zf + 1.98, 0xeceff1);
    b.bx(0.6, 0.06, 0.4, x0 + 7.4, 0.25, zf + 1.8, 0x37474f); b.bx(0.06, 1.1, 0.06, x0 + 7.15, 0.25, zf + 1.6, 0x37474f, { wob: 0 }); b.bx(0.06, 1.1, 0.06, x0 + 7.65, 0.25, zf + 1.6, 0x37474f, { wob: 0 });
    for (const dx of [-0.25, 0.25]) b.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), 0x212121, x0 + 7.4 + dx, 0.24, zf + 1.8, { rz: Math.PI / 2 });
    sack(x0 + 7.4, 0.31, zf + 1.8);
    for (const z of [zf + 3, zf + 7]) b.span((x0 + x1) / 2 - 0.7, (x0 + x1) / 2 + 0.7, h - 0.1, h - 0.03, z - 0.05, z + 0.05, 0xffffff, { wob: 0 });
    // front of the gudang (outside): a few sacks + crates
    for (let i = 0; i < 3; i++) sack(x0 + 0.9, 0.1 + (i % 2) * 0.3, 19.95 + i * 0.3, 0.3);
    b.bx(0.8, 0.6, 0.8, x1 - 1.2, 0.1, 20.2, 0xc9a26b, { bev: 0.02 }); b.bx(0.6, 0.5, 0.6, x1 - 1.1, 0.7, 20.15, 0xc29a62, { bev: 0.02 });
  }

  // ---------- LORONG KUCING x 113.2..116.3 from Jalan A (z 19.6) to the restaurant back door (z 34) ----------
  {
    const x0 = 113.2, x1 = 116.3;
    b.span(x0, x1, 0, 0.06, 19.6, 34, 0x8f8676, { wob: 0.06, col: true });
    for (let z = 20; z < 33.8; z += 0.9) b.span(x0, x1, 0.06, 0.07, z, z + 0.05, 0x7a7163, { wob: 0 }); // paving joints
    // got (open drain) along the gudang side
    b.span(x1 - 0.35, x1 - 0.05, 0.0, 0.065, 19.6, 34, 0x4e5a52, { wob: 0 });
    // side walls: kos side wall from x 113.0 already (house mass ends 112.7): add a tall back-fence wall
    b.span(112.7, 113.2, 0, 2.4, 31.0, 34, 0xd8cdb6, { col: true });
    b.span(116.3, 116.5, 0, 2.4, 31.5, 34, 0xd8cdb6, { col: true });
    // overhead kabel + lampu lorong (bohlam on brackets)
    for (const z of [22.5, 27.0, 31.5]) {
      b.bx(0.6, 0.05, 0.05, x0 + 0.3, 3.2, z, 0x37474f, { wob: 0 });
      b.geo(new THREE.ConeGeometry(0.18, 0.14, 8), 0x37474f, x0 + 0.55, 3.08, z, { wob: 0 });
      b.geo(new THREE.IcosahedronGeometry(0.08, 1), 0xfff2a8, x0 + 0.55, 2.98, z, { wob: 0 });
    }
    b.wire([x0, 4.2, 20.0], [x1, 4.0, 33.5], 0.4, 0x222222, 8, 0.02);
    b.wire([x1, 4.4, 20.0], [x0, 4.1, 33.5], 0.5, 0x222222, 8, 0.02);
    // jemuran across the lorong
    b.wire([x0 + 0.05, 2.5, 29.0], [x1 - 0.05, 2.5, 29.0], 0.12, 0xcfcfcf, 4, 0.015);
    for (const [x, c] of [[113.6, 0xe53935], [114.2, 0xfdd835], [114.9, 0x1e88e5], [115.5, 0xffffff]] as [number, number][]) b.bx(0.38, 0.5, 0.02, x, 1.92, 29.0, c, { wob: 0.05 });
    // tong sampah, kardus, ember, kursi bekas, pot
    // the green bin is its own mesh (local origin = bottom centre) so game/maspur/resto.ts can knock it over; lid separate
    { const tb = new B(), tl = new B(); tb.cyl(0.32, 0.27, 0.85, 0, 0, 0, 0x2e7d32, 9); tl.cyl(0.34, 0.34, 0.08, 0, 0, 0, 0x1b5e20, 9); tl.bx(0.14, 0.04, 0.05, 0, 0.08, 0, 0x1b5e20);
      const gt = tb.build(MAT, SIGN_MAT), gl = tl.build(MAT, SIGN_MAT); gt.name = 'tongLorong'; gl.name = 'tongLorongLid'; gt.position.set(x0 + 0.45, 0.06, 21.6); gl.position.set(x0 + 0.45, 0.91, 21.6); group.add(gt, gl); }
    b.bx(0.7, 0.5, 0.55, x1 - 0.7, 0.06, 23.8, 0xc29a62, { bev: 0.02, ry: 0.2, col: true }); b.bx(0.5, 0.4, 0.45, x1 - 0.7, 0.56, 23.7, 0xb8905a, { bev: 0.02, ry: -0.15 });
    b.cyl(0.18, 0.14, 0.3, x0 + 0.4, 0.06, 26.4, 0x1e88e5, 8);
    b.bx(0.8, 0.45, 0.5, x0 + 0.5, 0.06, 30.4, 0xc29a62, { bev: 0.02, ry: 0.4 });
    pot(b, x1 - 0.45, 0.06, 32.6, 0.8); pot(b, x0 + 0.4, 0.06, 33.2, 0.7, 0x6dbb52);
    // drain grate
    b.span(x1 - 0.38, x1 - 0.02, 0.06, 0.08, 25.0, 25.6, 0x6b6b6b, { wob: 0 });
    // the lorong's own sign at the gang: "jalan tikus" style painted arrow
    const s = canvasSign(1.2, 0.45, 256, (g, W, H) => { g.fillStyle = '#fff3e0'; g.fillRect(0, 0, W, H); g.fillStyle = '#bf360c'; font(g, 30); g.fillText('JALAN BELAKANG', W / 2, H * 0.36); font(g, 26); g.fillText('MAS PUR →', W / 2, H * 0.76); });
    s.position.set(116.29 + 0.01, 1.7, 21.4); s.rotation.y = -Math.PI / 2; signs.add(s);
  }

  // ---------- RESTORAN AYAM GORENG x 104..128, z 34..50 (front faces Jalan B, +z) ----------
  const RX0 = 104, RX1 = 128, RZ0 = 34, RZ1 = 50, RH = 4.0, F = 0.15;
  const cream = 0xfffaf0, red = 0xd32f2f, yel = 0xffc107;
  {
    // floor (checker tiles)
    r.span(RX0, RX1, 0, F, RZ0, RZ1 + 1.4, 0xf7f1e6, { col: true });
    for (let x = RX0 + 0.25; x < RX1 - 0.25; x += 1) for (let z = RZ0 + 5.6; z < RZ1 - 0.2; z += 1) if (((x - RX0) + (z - RZ0)) % 2 < 1) r.span(x, x + 1, F, F + 0.01, z, Math.min(z + 1, RZ1 - 0.15), 0xf2c94c, { wob: 0 });
    // back wall (kitchen side) with the back door at the lorong (x 113.9..115.6)
    r.span(RX0, 113.9, F, RH, RZ0, RZ0 + 0.25, cream, { col: true });
    r.span(115.6, RX1, F, RH, RZ0, RZ0 + 0.25, cream, { col: true });
    r.span(113.9, 115.6, 2.4, RH, RZ0, RZ0 + 0.25, cream, { col: true });
    door(r, 114.75, F, 1.4, 2.25, RZ0 - 0.0, 0x8d6e63, { open: true, frame: 0x5d4037 });
    // side walls
    r.span(RX0, RX0 + 0.25, F, RH, RZ0, RZ1, cream, { col: true });
    r.span(RX1 - 0.25, RX1, F, RH, RZ0, RZ1, cream, { col: true });
    for (const x of [RX0 + 0.25, RX1 - 0.25]) r.span(x - 0.02, x + 0.02, F, 1.1, RZ0 + 5.5, RZ1, red, { wob: 0 }); // red wainscot inside
    // windows on the west wall facing the ruko backs
    for (const z of [41, 45.5]) { r.push(RX0, 0, z, -Math.PI / 2); win(r, 0, 1.2, 1.6, 1.4, 0.0, { frame: 0x37393d }); r.pop(); }
    // kitchen partition (z 39.2) with a pass-through counter + kitchen door on the east end
    const KZ = 39.2;
    r.span(RX0 + 0.25, 109, F, RH, KZ, KZ + 0.2, 0xf5f5f5, { col: true });
    r.span(122.5, 124.2, F, RH, KZ, KZ + 0.2, 0xf5f5f5, { col: true });
    r.span(125.6, RX1 - 0.25, F, RH, KZ, KZ + 0.2, 0xf5f5f5, { col: true });
    r.span(109, 122.5, 2.5, RH, KZ, KZ + 0.2, 0xf5f5f5, { col: true }); // header over the counter opening
    r.span(124.2, 125.6, 2.3, RH, KZ, KZ + 0.2, 0xf5f5f5, { col: true }); // over the kitchen door
    // menu board over the counter
    const menu = canvasSign(6.0, 1.1, 1024, (g, W, H) => {
      g.fillStyle = '#212121'; g.fillRect(0, 0, W, H); g.strokeStyle = yel ? '#ffc107' : '#fff'; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12);
      const items = [['PAHA', '12rb'], ['DADA', '14rb'], ['SAYAP', '9rb'], ['NASI', '5rb'], ['ES TEH', '4rb']];
      items.forEach(([n, p], i) => { const x = (W / items.length) * (i + 0.5); g.fillStyle = '#fff'; font(g, 46); g.fillText(n, x, H * 0.38); g.fillStyle = '#ffc107'; font(g, 40); g.fillText(p, x, H * 0.72); });
    });
    menu.position.set(115.75, 3.2, KZ + 0.21); signs.add(menu);
    // kitchen inside: stove, wok, fryer, sink, shelf, gas tank
    r.span(RX0 + 0.4, RX0 + 6, F, 0.9, RZ0 + 0.3, RZ0 + 1.0, 0xb0bec5, { col: true });
    for (const x of [RX0 + 1.2, RX0 + 2.6]) { r.cyl(0.32, 0.22, 0.18, x, 0.9, RZ0 + 0.65, 0x37474f, 10); }
    r.span(RX0 + 3.6, RX0 + 5.4, 0.9, 1.25, RZ0 + 0.35, RZ0 + 0.95, 0x9e9e9e); // deep fryer
    r.span(RX0 + 3.7, RX0 + 5.3, 1.24, 1.26, RZ0 + 0.42, RZ0 + 0.88, 0xc8902c, { wob: 0 }); // hot oil
    for (let i = 0; i < 3; i++) r.cyl(0.16, 0.16, 0.48, RX0 + 6.6 + i * 0.4, F, RZ0 + 0.6, 0x7cb342, 8); // gas melon
    r.span(118, 123, F, 0.9, RZ0 + 0.3, RZ0 + 0.95, 0xb0bec5, { col: true }); r.span(119, 120.2, 0.9, 0.95, RZ0 + 0.4, RZ0 + 0.85, 0x78909c); // sink
    r.span(124, 127.5, F, 2.0, RZ0 + 0.3, RZ0 + 0.8, 0x8d6e63, { col: true }); // shelf
    for (let i = 0; i < 8; i++) r.cyl(0.12, 0.12, 0.3, 124.3 + i * 0.42, 1.0 + (i % 2) * 0.6, RZ0 + 0.55, [0xffd54f, 0xe0e0e0, 0xef5350][i % 3], 7);
    // raw chicken basin + a big tray of fried chicken cooling in the kitchen (the easy steal from the back door)
    r.span(110.5, 113.4, F, 0.85, 36.2, 37.2, 0xb0bec5, { col: true });
    r.span(110.7, 113.2, 0.85, 0.89, 36.3, 37.1, 0xcfd8dc);
    for (let i = 0; i < 6; i++) tray.push(new THREE.Vector3(111.0 + (i % 3) * 0.75, 0.89, 36.5 + Math.floor(i / 3) * 0.35));

    // ---- counter / etalase (glass display of fried chicken) along the opening, z 39.4..40.3 ----
    r.span(109.2, 122.3, F, 1.0, 39.45, 40.35, red, { col: true, bev: 0.03 });
    r.span(109.1, 122.4, 1.0, 1.06, 39.4, 40.4, 0xeeeeee);
    for (let x = 109.6; x < 122; x += 0.9) r.span(x, x + 0.45, 0.3, 0.7, 40.35, 40.38, yel, { wob: 0 }); // stripes
    // glass box on top with fried chicken pieces inside
    r.span(110, 117.2, 1.06, 1.6, 39.55, 40.25, 0x9fd3e8, { wob: 0 });
    r.span(110.05, 117.15, 1.06, 1.08, 39.6, 40.2, 0xf5f5f5);
    for (let i = 0; i < 14; i++) etalase.push(new THREE.Vector3(110.35 + (i % 7) * 0.98, 1.08, 39.75 + Math.floor(i / 7) * 0.28));
    // cash register + rice cooker + tea dispenser on the rest of the counter
    r.bx(0.5, 0.25, 0.4, 119.0, 1.06, 39.9, 0x424242, { bev: 0.02 });
    r.cyl(0.25, 0.25, 0.35, 120.4, 1.06, 39.9, 0xfafafa, 10); r.cyl(0.22, 0.24, 0.08, 120.4, 1.41, 39.9, 0xe53935, 10);
    r.cyl(0.18, 0.18, 0.5, 121.6, 1.06, 39.9, 0xffb300, 8);

    // ---- dining room: 5 x 2 tables with red chairs, pendant lamps ----
    const tX = [106.4, 111.2, 116.0, 120.8, 125.4];
    for (const x of tX) for (const z of [43.2, 47.2]) {
      table(r, x, z);
      tables.push({ x, z, chairs: [-0.38, 0.38].flatMap((dx) => [{ x: x + dx, z: z - 0.75, face: 1 }, { x: x + dx, z: z + 0.75, face: -1 }]) });
      for (const dx of [-0.38, 0.38]) { chair(r, x + dx, z - 0.75, 1, z > 45 ? red : 0xff7043); chair(r, x + dx, z + 0.75, -1, z > 45 ? red : 0xff7043); }
      pendant(r, x, z, RH, [0x2e7d32, 0xd32f2f, 0xffa000][Math.round(x) % 3]);
    }
    // plates with chicken on two tables
    // sink + washstand near the side wall, potted plant, wall fan
    r.span(RX1 - 0.9, RX1 - 0.25, F, 0.85, 41.0, 42.0, 0xeceff1, { col: true });
    pot(r, RX0 + 0.7, F, RZ1 - 0.8, 1.1);
    r.cyl(0.25, 0.25, 0.08, RX1 - 0.3, 3.0, 45.2, 0x90a4ae, 10, { rz: Math.PI / 2 });

    // ---- front facade (z = 50): glass shopfront, double door, terrace with a step ----
    const zf = RZ1;
    r.span(RX0, RX0 + 1.0, F, RH, zf - 0.25, zf, cream, { col: true });
    r.span(RX1 - 1.0, RX1, F, RH, zf - 0.25, zf, cream, { col: true });
    r.span(RX0, RX1, 3.0, RH, zf - 0.25, zf, cream, { col: true });
    r.span(RX0 + 1.0, 114.6, F, 0.55, zf - 0.25, zf, red, { col: true });
    r.span(117.4, RX1 - 1.0, F, 0.55, zf - 0.25, zf, red, { col: true });
    for (const [a, c2] of [[RX0 + 1.0, 114.6], [117.4, RX1 - 1.0]]) {
      r.span(a, c2, 0.55, 3.0, zf - 0.16, zf - 0.12, 0x9fd3e8, { wob: 0, col: true });
      for (let x = a; x <= c2 + 0.01; x += (c2 - a) / 4) r.span(x - 0.05, x + 0.05, 0.55, 3.0, zf - 0.2, zf - 0.08, 0x37393d, { wob: 0 });
      r.span(a, c2, 2.2, 2.28, zf - 0.2, zf - 0.08, 0x37393d, { wob: 0 });
    }
    // glass double door (open leaf), frame
    r.span(114.6, 114.7, F, 3.0, zf - 0.22, zf - 0.06, 0x37393d); r.span(117.3, 117.4, F, 3.0, zf - 0.22, zf - 0.06, 0x37393d);
    r.span(114.7, 116.0, F + 0.02, 2.6, zf - 0.16, zf - 0.12, 0x9fd3e8, { wob: 0 });
    r.push(117.3, 0, zf - 0.14, 1.2); r.span(-1.3, 0, F + 0.02, 2.6, -0.02, 0.02, 0x9fd3e8, { wob: 0 }); r.pop();
    r.span(114.6, 117.4, 2.6, 3.0, zf - 0.22, zf - 0.06, 0x37393d);
    // awning (red-yellow stripes)
    for (let i = 0, x = RX0 + 0.2; x < RX1 - 0.2; x += 0.8, i++) { r.push(x + 0.4, 3.0, zf); r.bx(0.8, 0.05, 1.5, 0, 0, 0.7, i % 2 ? red : yel, { rx: -0.25, wob: 0.02 }); r.pop(); }
    // terrace + step + bench outside
    r.span(RX0, RX1, 0, F, zf, zf + 1.4, 0xd9cfc0, { col: true });
    r.bx(1.6, 0.42, 0.4, 108.0, F, zf + 0.9, 0x8d6e4a, { bev: 0.03 });
    pot(r, 113.6, F, zf + 0.6, 1.0); pot(r, 118.4, F, zf + 0.6, 1.0, 0x6dbb52);
    // standing menu board (A-frame) on the terrace
    r.push(122.5, F, zf + 0.85); r.bx(0.7, 1.0, 0.05, 0, 0, 0, 0x3e2723, { rx: 0.15 }); r.pop();
    // AC units on the side wall
    r.push(RX1, 0, 44, Math.PI / 2); acUnit(r, 0, 2.2, 0); r.pop();
  }
  // ---- lighting (recommendation): white plafon + TL tubes on the ceiling (unlit = glowing), pendants stay over the tables
  {
    { const pg = new THREE.BoxGeometry(RX1 - RX0 - 0.5, 0.06, RZ1 - RZ0 - 0.5); pg.translate((RX0 + RX1) / 2, RH - 0.03, (RZ0 + RZ1) / 2); const pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: 0xe9e5dc })); pm.name = 'restoPlafon'; group.add(pm); }
    const tubes: THREE.BufferGeometry[] = [];
    const tube = (x: number, z: number, along: 'x' | 'z' = 'x') => { const g = new THREE.BoxGeometry(along === 'x' ? 1.2 : 0.09, 0.06, along === 'x' ? 0.09 : 1.2); g.translate(x, RH - 0.1, z); tubes.push(g); r.span(x - (along === 'x' ? 0.65 : 0.1), x + (along === 'x' ? 0.65 : 0.1), RH - 0.08, RH - 0.06, z - (along === 'x' ? 0.1 : 0.65), z + (along === 'x' ? 0.1 : 0.65), 0xb0bec5, { wob: 0 }); };
    for (const x of [108.8, 113.6, 118.4, 123.1]) for (const z of [41.4, 45.2, 49.0]) tube(x, z);
    for (const x of [106.5, 112, 118, 124]) tube(x, 36.6);
    const tm = new THREE.Mesh(mergeGeometries(tubes), new THREE.MeshBasicMaterial({ color: 0xfdfdf2 })); tm.name = 'restoTL'; group.add(tm);
  }
  // ---- roof: flat concrete slab with parapet + rooftop sign frame ----
  {
    rf.span(RX0 - 0.15, RX1 + 0.15, RH, RH + 0.25, RZ0 - 0.15, RZ1 + 0.15, 0xdcd6cc, { col: true });
    for (const [a, c2, d, e] of [[RX0 - 0.15, RX1 + 0.15, RZ1 - 0.1, RZ1 + 0.15], [RX0 - 0.15, RX1 + 0.15, RZ0 - 0.15, RZ0 + 0.1], [RX0 - 0.15, RX0 + 0.1, RZ0, RZ1], [RX1 - 0.1, RX1 + 0.15, RZ0, RZ1]] as number[][])
      rf.span(a, c2, RH + 0.25, RH + 0.8, d, e, 0xfff3e0);
    rf.span(RX0 - 0.15, RX1 + 0.15, RH + 0.25, RH + 0.45, RZ1 + 0.1, RZ1 + 0.2, 0xd32f2f, { wob: 0 });
    toren(rf, RX0 + 2, RH + 0.25, RZ0 + 2, 0xf08a24, 1.0);
    for (const x of [110, 122]) rf.bx(0.1, 2.3, 0.1, x, RH + 0.8, RZ1 - 0.25, 0x555555, { wob: 0 });
    // kitchen exhaust chimney over the fryer
    rf.span(RX0 + 4.0, RX0 + 5.0, RH + 0.25, RH + 1.8, RZ0 + 0.4, RZ0 + 1.2, 0x9e9e9e);
    rf.span(RX0 + 3.85, RX0 + 5.15, RH + 1.8, RH + 1.95, RZ0 + 0.25, RZ0 + 1.35, 0x757575);
  }
  // big signboard on the roof edge
  {
    const s = canvasSign(14, 2.0, 1280, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#e53935'); gr.addColorStop(1, '#b71c1c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#ffc107'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16);
      // chicken leg icon
      const ix = H * 0.5, iy = H * 0.52;
      g.fillStyle = '#ffb74d'; g.beginPath(); g.ellipse(ix + 10, iy - 6, H * 0.26, H * 0.2, -0.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff8e1'; g.fillRect(ix - H * 0.32, iy + H * 0.08, H * 0.2, H * 0.07); g.beginPath(); g.arc(ix - H * 0.33, iy + H * 0.08, H * 0.06, 0, 7); g.arc(ix - H * 0.33, iy + H * 0.17, H * 0.06, 0, 7); g.fill();
      g.fillStyle = '#fff59d'; font(g, 76); g.fillText('AYAM GORENG MAS PUR', W * 0.5, H * 0.42);
      g.fillStyle = '#ffffff'; font(g, 46, 'normal'); g.fillText('KRIUK  •  RENYAH  •  GURIH', W * 0.5, H * 0.78);
      g.translate(W - ix, 0); g.scale(-1, 1); g.fillStyle = '#ffb74d'; g.beginPath(); g.ellipse(10, iy - 6, H * 0.26, H * 0.2, -0.6, 0, Math.PI * 2); g.fill();
    });
    s.position.set(116, RH + 2.2, RZ1 - 0.18); s.name = 'restoBigSign'; signs.add(s);
  }
  // NO-CAT signs: front door glass + next to the back door (lorong side) + kitchen door
  {
    const a = noCatSign(0.55); a.position.set(115.35, 1.5, RZ1 - 0.1 + 0.001); signs.add(a);
    const a2 = noCatSign(0.55); a2.position.set(116.8, 1.5, RZ1 + 0.005); signs.add(a2);
    const c = noCatSign(0.7); c.position.set(113.55, 1.6, RZ0 - 0.005); c.rotation.y = Math.PI; signs.add(c);
    const d = noCatSign(0.5); d.position.set(124.9, 1.6, 39.2 + 0.21); signs.add(d);
  }

  // ---------- parked motorbikes (kos yard + restaurant front) ----------
  const mots: [number, number, number, number, 'matic' | 'bebek'][] = [[106.0, 20.8, 0x1e88e5, Math.PI / 2, 'matic'], [107.2, 20.9, 0xe53935, Math.PI / 2, 'bebek'], [108.3, 20.8, 0xfafafa, Math.PI / 2, 'matic'], [126.2, 52.2, 0x43a047, -Math.PI / 2, 'matic'], [105.6, 52.2, 0xfdd835, -Math.PI / 2, 'bebek']];
  for (const [x, z, c, ry, k] of mots) { const m = buildParkedMotor(c, k); m.root.position.set(x, z > 50 ? 0.15 : 0.1, z); m.root.rotation.y = ry; group.add(m.root); }
  // trees on the green
  tree(b, 131, 25, 1.2); tree(b, 133, 40, 1.1); tree(b, 131, 47, 1.0); tree(b, 100, 8, 1.1); tree(b, 120, 8.5, 1.0); tree(b, 100, 64, 1.1); tree(b, 118, 64.5, 1.2);
  bush(b, 129.5, 0, 33.5, 1.0); bush(b, 103.6, 0, 32.0, 0.8);

  // ---------- build meshes ----------
  const gB = b.build(MAT, SIGN_MAT), gR = r.build(MAT, SIGN_MAT), gF = rf.build(MAT, SIGN_MAT);
  for (const g of [gB, gR, gF]) g.traverse((o: any) => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; } });
  group.add(gB, gR, gF, signs);
  gF.name = 'restoRoof';
  scene.add(group);

  const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
  const pts: Record<string, THREE.Vector3> = {
    gangA: V(95, 15.5), gangB: V(95, 55.5), lorongIn: V(114.75, 20.5), lorongEnd: V(114.75, 33.0),
    backDoor: V(114.75, 34.6, F), kitchen: V(112, 37.8, F), fryer: V(RX0 + 4.5, RZ0 + 1.8, F), counterIn: V(115.0, 38.7, F),
    counterOut: V(114.6, 41.0, F), queue: V(114.9, 42.2, F), frontDoorIn: V(116.0, 49.2, F), frontDoorOut: V(116.0, 51.2, F), terrace: V(119.6, 51.0, F),
    kosYard: V(110.5, 21.0), kosStairsTop: V(104.9, 23.0, 3.5), gudangDoor: V(122.25, 20.4), gudangIn: V(122.25, 25.0), gudangSide: V(116.0, 27.0),
    ojekDrop: V(93.5, 55.5), crossW: V(78.6, 0), crossE: V(91.0, 0),
  };
  return {
    group, roof: gF, signs, cols: [...b.cols, ...r.cols, ...rf.cols], pts, tables, etalase, tray, F,
    rects: {
      area: { x0: 91.4, z0: 11.5, x1: 136, z1: 59.5 },
      resto: { x0: RX0, z0: RZ0, x1: RX1, z1: RZ1 },
      dapur: { x0: RX0, z0: RZ0, x1: RX1, z1: 39.2 },
      kos: { x0: 104, z0: 22.6, x1: 113, z1: 31 },
      gudang: { x0: 116.5, z0: 21.0, x1: 128, z1: 31.5 },
      lorong: { x0: 113.2, z0: 19.6, x1: 116.3, z1: 34 },
    },
  };
}
