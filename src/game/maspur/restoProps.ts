// Ayam Goreng Mas Pur: small dynamic props for game/maspur/resto.ts (chicken pieces, plates, meals,
// sambal bottle, chair overlay, bags, fish bone, trash). Shared geometries + one vertex-colour material,
// built once (phone budget: no per-frame allocation, merged meshes).
import * as THREE from 'three';
import { B, MAT, SIGN_MAT } from '../../world/houses/builder';
import { drumstick } from '../../world/maspur/build';

const cache = new Map<string, THREE.BufferGeometry>();
function geo(key: string, fn: (b: B) => void) {
  let g = cache.get(key);
  if (!g) {
    const b = new B();
    fn(b);
    const grp = b.build(MAT, SIGN_MAT);
    g = (grp.children[0] as THREE.Mesh).geometry;
    cache.set(key, g);
  }
  return g;
}
const mesh = (g: THREE.BufferGeometry) => {
  const m = new THREE.Mesh(g, MAT);
  m.castShadow = false;
  return m;
};

export type PieceKind = 'sayap' | 'paha' | 'dada';
const PS: Record<PieceKind, number> = { sayap: 0.72, paha: 1, dada: 1.25 };
/** one fried chicken piece (origin = bottom centre) */
export function pieceMesh(k: PieceKind = 'paha') {
  return mesh(geo('piece_' + k, (b) => drumstick(b, 0, 0, 0, 0, PS[k])));
}

/** a plate (origin = floor/table surface) with n pieces and maybe rice: used for served food */
export function plateMesh() {
  return mesh(geo('plate', (b) => {
    b.cyl(0.2, 0.17, 0.03, 0, 0, 0, 0xfafafa, 12);
    b.cyl(0.21, 0.21, 0.012, 0, 0.025, 0, 0xe0e0e0, 12);
  }));
}

/** a customer's meal on the table (plate + chicken + rice + es teh), origin = table top under the plate, sitter at -z */
export function mealMesh() {
  return mesh(geo('meal', (b) => {
    b.cyl(0.17, 0.15, 0.03, 0, 0, 0, 0xfafafa, 10);
    drumstick(b, 0.04, 0.02, 0, 0.6, 0.9);
    b.ico(0.07, -0.08, 0.07, 0.03, 0xffffff, [1, 0.7, 1]);
    b.cyl(0.05, 0.045, 0.14, 0.22, 0, 0.12, 0xc0742a, 8);
    b.cyl(0.052, 0.052, 0.01, 0.22, 0.14, 0.12, 0xe8d6b0, 8);
  }));
}

/** sambal bottle, origin = bottom centre, upright along +y */
export function sambalMesh() {
  return mesh(geo('sambal', (b) => {
    b.cyl(0.045, 0.05, 0.15, 0, 0, 0, 0xc62828, 8);
    b.cyl(0.03, 0.04, 0.04, 0, 0.15, 0, 0xc62828, 8);
    b.cyl(0.022, 0.03, 0.04, 0, 0.19, 0, 0x2e7d32, 8);
    b.cyl(0.006, 0.012, 0.03, 0, 0.23, 0, 0x2e7d32, 6);
    b.bx(0.07, 0.05, 0.003, 0, 0.05, 0.048, 0xfff59d, { wob: 0 });
  }));
}

/** red sambal splat on the floor */
export function splatMesh() {
  return mesh(geo('splat', (b) => {
    b.cyl(0.22, 0.22, 0.008, 0, 0, 0, 0xb71c1c, 9, { wob: 0.1 });
    b.cyl(0.09, 0.09, 0.008, 0.26, 0, 0.1, 0xc62828, 7);
    b.cyl(0.06, 0.06, 0.008, -0.2, 0, 0.2, 0xc62828, 7);
  }));
}

/** a plastic chair (same look as world/maspur/build.ts chair(), facing +z = backrest at -z) */
export function chairMesh(c: number) {
  return mesh(geo('chair' + c, (b) => {
    const sh = (k: number) => {
      const r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, bl = (c & 255) * k;
      return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
    };
    b.bx(0.44, 0.05, 0.44, 0, 0.42, 0, c, { bev: 0.015 });
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.bx(0.04, 0.42, 0.04, dx, 0, dz, sh(0.85), { wob: 0 });
    b.bx(0.44, 0.42, 0.04, 0, 0.47, -0.21, c, { bev: 0.015 });
    // fresh scratch marks on the backrest
    for (let i = 0; i < 4; i++) b.bx(0.012, 0.22, 0.006, -0.08 + i * 0.05, 0.55, -0.235, 0xffe0d0, { wob: 0, rz: 0.15 });
  }));
}

/** paper take-away bag (origin = bottom centre) */
export function bagMesh(c = 0xc8a165) {
  return mesh(geo('bag' + c, (b) => {
    b.bx(0.24, 0.26, 0.14, 0, 0, 0, c, { wob: 0.03 });
    b.bx(0.25, 0.04, 0.15, 0, 0.26, 0, 0xd32f2f, { wob: 0 });
    b.bx(0.03, 0.1, 0.02, 0, 0.3, 0, 0x8d6e63, { wob: 0 });
  }));
}

/** a black trash bag (cook's run to the bin) */
export function trashBagMesh() {
  return mesh(geo('trashbag', (b) => {
    b.ico(0.16, 0, 0.15, 0, 0x263238, [1, 1.1, 0.9]);
    b.cyl(0.03, 0.05, 0.08, 0, 0.3, 0, 0x263238, 6);
  }));
}

/** fish bone from the knocked bin */
export function fishBoneMesh() {
  return mesh(geo('fishbone', (b) => {
    b.bx(0.34, 0.025, 0.025, 0, 0, 0, 0xf5f0e1, { wob: 0 });
    for (let i = 0; i < 5; i++) {
      b.bx(0.015, 0.02, 0.12, -0.1 + i * 0.05, 0, 0, 0xf5f0e1, { wob: 0 });
    }
    b.geo(new THREE.ConeGeometry(0.06, 0.1, 4), 0xe0d8c0, -0.2, 0.0, 0, { rz: Math.PI / 2 });
    b.geo(new THREE.ConeGeometry(0.05, 0.08, 3), 0xe0d8c0, 0.2, 0.0, 0, { rz: -Math.PI / 2 });
  }));
}

/** trash scattered around the knocked bin (paper, can, banana peel, plastic) */
export function trashMesh() {
  return mesh(geo('trash', (b) => {
    b.bx(0.18, 0.01, 0.14, 0.3, 0, 0.2, 0xf5f5f5, { ry: 0.4 });
    b.bx(0.12, 0.01, 0.16, 0.6, 0, -0.25, 0xe0e0e0, { ry: -0.6 });
    b.cyl(0.035, 0.035, 0.1, 0.45, 0.035, 0.4, 0x90a4ae, 8, { rz: Math.PI / 2 });
    b.bx(0.14, 0.02, 0.04, 0.75, 0, 0.1, 0xfdd835, { ry: 0.9 });
    b.bx(0.04, 0.02, 0.12, 0.8, 0, 0.14, 0xfbc02d, { ry: 0.3 });
    b.bx(0.16, 0.012, 0.12, 0.2, 0, -0.35, 0x4fc3f7, { ry: 1.2 });
    b.ico(0.05, 0.9, 0.04, -0.1, 0x8d6e63);
  }));
}

/** metal tray for the counter-top chicken (origin = bottom centre) */
export function counterTrayMesh() {
  return mesh(geo('ctray', (b) => {
    b.bx(1.1, 0.02, 0.38, 0, 0, 0, 0xb0bec5, { wob: 0 });
    b.bx(1.1, 0.03, 0.02, 0, 0.02, 0.18, 0x90a4ae, { wob: 0 });
    b.bx(1.1, 0.03, 0.02, 0, 0.02, -0.18, 0x90a4ae, { wob: 0 });
    b.bx(0.3, 0.12, 0.01, -0.35, 0.02, 0.2, 0xfff8e1, { wob: 0 });
  }));
}

/** kerupuk tin (step crate on the dining side of the counter), origin = bottom centre */
export function tinMesh(h: number) {
  return mesh(geo('tin' + h, (b) => {
    b.bx(0.44, h, 0.36, 0, 0, 0, 0xfdd835, { bev: 0.02 });
    b.bx(0.46, 0.04, 0.38, 0, h, 0, 0xd32f2f, { wob: 0 });
    b.bx(0.3, 0.12, 0.005, 0, h * 0.45, 0.182, 0xd32f2f, { wob: 0 });
  }));
}

/** low wooden stool (dingklik) next to the kitchen cooling tray, origin = bottom centre */
export function stoolMesh(h: number) {
  return mesh(geo('stool' + h, (b) => {
    b.bx(0.42, 0.06, 0.42, 0, h - 0.06, 0, 0x8d6e63, { bev: 0.01 });
    for (const [dx, dz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) b.bx(0.05, h - 0.06, 0.05, dx, 0, dz, 0x6d4c41, { wob: 0 });
  }));
}

/** the 14 chicken pieces inside the glass display (static, merged) */
export function etalaseMesh(spots: THREE.Vector3[]) {
  const b = new B();
  const kinds: PieceKind[] = ['paha', 'dada', 'sayap'];
  spots.forEach((p, i) => drumstick(b, p.x, p.y, p.z, (i * 1.7) % 3, PS[kinds[i % 3]] * 0.95));
  const g = b.build(MAT, SIGN_MAT);
  g.traverse((o: any) => o.isMesh && (o.castShadow = false));
  return g;
}

export { THREE };
