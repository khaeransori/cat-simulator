// The gudang mouse (tikus): a small blocky mouse, grey with pink ears, nose, feet and tail.
// One merged body mesh (vertex colours) + 4 tiny legs + a 3-segment tail that wiggles. Built at 1 unit = 1 m.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const GREY = 0x8d8f94, DARK = 0x6b6d72, PINK = 0xf4a6b8, BELLY = 0xc9cbd0, EYE = 0x111111;

function cbox(w: number, h: number, d: number, c: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, z);
  const col = new THREE.Color(c);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

let MAT: THREE.MeshLambertMaterial | null = null;
let BODY: THREE.BufferGeometry | null = null;
let LEG: THREE.BufferGeometry | null = null;
let TAIL: THREE.BufferGeometry | null = null;

export class MouseModel {
  root = new THREE.Group();
  legs: THREE.Mesh[] = [];
  tail: THREE.Object3D[] = [];
  private ph = Math.random() * 6;
  constructor() {
    if (!MAT) {
      MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
      BODY = mergeGeometries([
        cbox(0.1, 0.075, 0.16, GREY, 0, 0.065, 0), // body
        cbox(0.08, 0.02, 0.13, BELLY, 0, 0.03, 0.005), // belly
        cbox(0.075, 0.065, 0.075, GREY, 0, 0.08, 0.105), // head
        cbox(0.04, 0.04, 0.04, DARK, 0, 0.07, 0.155), // snout
        cbox(0.018, 0.016, 0.012, PINK, 0, 0.078, 0.177), // nose
        cbox(0.012, 0.014, 0.006, EYE, -0.024, 0.094, 0.143), // eyes
        cbox(0.012, 0.014, 0.006, EYE, 0.024, 0.094, 0.143),
        cbox(0.04, 0.042, 0.01, GREY, -0.035, 0.128, 0.09), // ears (grey rim, pink inside)
        cbox(0.04, 0.042, 0.01, GREY, 0.035, 0.128, 0.09),
        cbox(0.028, 0.03, 0.004, PINK, -0.035, 0.127, 0.096),
        cbox(0.028, 0.03, 0.004, PINK, 0.035, 0.127, 0.096),
      ]);
      LEG = cbox(0.022, 0.03, 0.026, PINK, 0, -0.015, 0);
      TAIL = cbox(0.012, 0.012, 0.075, PINK, 0, 0, -0.0375);
    }
    const body = new THREE.Mesh(BODY!, MAT!);
    this.root.add(body);
    for (const [x, z] of [[-0.035, 0.05], [0.035, 0.05], [-0.035, -0.05], [0.035, -0.05]]) {
      const l = new THREE.Mesh(LEG!, MAT!);
      l.position.set(x, 0.03, z);
      this.root.add(l);
      this.legs.push(l);
    }
    // tail: chain of 3 segments from the rump
    let parent: THREE.Object3D = this.root;
    let z = -0.08;
    for (let i = 0; i < 3; i++) {
      const j = new THREE.Group();
      j.position.set(0, i === 0 ? 0.05 : 0, z);
      const m = new THREE.Mesh(TAIL!, MAT!);
      j.add(m);
      parent.add(j);
      this.tail.push(j);
      parent = j;
      z = -0.075;
    }
    this.root.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  }
  /** speed in m/s (0 = sitting, sniffing) */
  update(dt: number, speed: number) {
    this.ph += dt * (speed > 0.1 ? 10 + speed * 8 : 3);
    const s = Math.sin(this.ph);
    const k = speed > 0.1 ? 0.7 : 0;
    this.legs[0].rotation.x = this.legs[3].rotation.x = s * k;
    this.legs[1].rotation.x = this.legs[2].rotation.x = -s * k;
    for (let i = 0; i < 3; i++) this.tail[i].rotation.y = Math.sin(this.ph * 0.5 + i) * (0.25 + 0.1 * i);
    this.tail[0].rotation.x = -0.25;
    this.root.children[0].position.y = speed > 0.1 ? Math.abs(s) * 0.008 : 0;
  }
}
