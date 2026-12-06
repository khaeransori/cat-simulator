// Ayam Goreng Mas Pur, Kos Putri + Gudang Beras: residents, rooms, guitar, make-up, nap on beds, rice sacks, the warehouse mouse.
// Scenery + colliders: world/maspur/build.ts (ctx.world.maspur). Wired in main.ts (update), day.ts (reset).
// - Mbak Ayu (kerudung, long sleeves + long trousers; downstairs: room 11/13, teras chair with her phone,
//   jemuran in the yard) and Mbak Dewi (no hijab, modest long clothes; upstairs: room 15/16, leans on the
//   selasar railing). Friendly: they never chase. Mischief in their room → "Iiih kucing! Kasurku!" and a
//   gentle shoo out of the room; a meow → "Pus, sini, pus!". Night: both inside their rooms, room lights on.
// - Mas Joko the gudang worker (day only): carries rice sacks from the sack mountain to the pickup on Gang A
//   (walkPose 'carry'); shoos the cat when he sees it clawing a sack.
// - mischief kasur_kos (nap on an open kos bed), gitar (room 15), kosmetik (room 16 dressing table),
//   karung (claw a rice sack → rice spills), tikus_gudang (touch the gudang mouse; it squeaks and escapes).
// - non-mischief: cardboard box in room 16 = hideout (NPCs can't see the cat), hug the boneka kucing,
//   sit on the teras plastic chair.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ctx, rand, pick, angleLerp, angleDiff } from '../../ctx';
import { Human } from '../../entities/npc';
import { L, type Pair } from '../../i18n';
import { sfx } from '../../audio';
import { writeSave } from '../../save';
import { mbox } from '../../world/builder';
import { input } from '../../input';
import { buildParkedCar } from '../../entities/vehicles';
import { doMischief } from '../mischief';
import { MouseModel } from './mouse';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// kos levels (world/maspur/build.ts): floor 1 top 0.3, floor 2 top 3.5; gudang floor 0.12
const F1 = 0.3, F2 = 3.5, GF = 0.12;
/** kos beds (mattress top) in the open rooms */
export const BEDS: { id: string; room: string; p: THREE.Vector3 }[] = [
  { id: 'k11', room: '11', p: V(105.03, F1 + 0.25, 29.8) },
  { id: 'k13', room: '13', p: V(111.97, F1 + 0.25, 29.8) },
  { id: 'k15', room: '15', p: V(107.83, F2 + 0.25, 29.8) },
  { id: 'k16', room: '16', p: V(111.97, F2 + 0.25, 29.8) },
];
/** room interiors + the spot just outside the door */
export const ROOMS: Record<string, { x0: number; x1: number; z0: number; z1: number; y: number; out: THREE.Vector3 }> = {
  '11': { x0: 104.48, x1: 106.92, z0: 24.18, z1: 30.82, y: F1, out: V(105.7, F1, 23.2) },
  '13': { x0: 110.08, x1: 112.52, z0: 24.18, z1: 30.82, y: F1, out: V(111.3, F1, 23.2) },
  '15': { x0: 107.28, x1: 109.72, z0: 24.18, z1: 30.82, y: F2, out: V(108.5, F2, 23.3) },
  '16': { x0: 110.08, x1: 112.52, z0: 24.18, z1: 30.82, y: F2, out: V(111.3, F2, 23.3) },
};
export const GUITAR = V(109.47, F2 + 0.3, 24.78);
export const BONEKA = V(108.23, F2 + 0.42, 29.1);
export const RIAS = V(110.55, F2 + 0.75, 30.62); // dressing table top (x 110.13..111.03, z 30.45..30.85)
export const CHAIR = V(112.0, 0.47, 23.3); // teras plastic chair seat (no collider)
export const BOX = V(112.05, F2, 27.3); // hideout box (room 16), open side faces -x
export const SACK_TEAR = V(119.1, GF, 23.45); // the torn sack (front of the sack mountain) / rice spill
const PICKUP = V(121.8, 0, 16.95); // parked pickup on Gang A (faces +x)
const JEMUR = { x0: 110.6, x1: 112.7, z: 20.35 }; // small clothes line in the kos yard
const AREA_C = V(116, 0, 25);

const LINES = {
  ayu: [P('Duh, tugas kuliah numpuk...', 'Ugh, so much homework...'), P('Jemurannya udah kering belum, ya?', 'Is the laundry dry yet?'), P('Hmm hmm~', 'Hmm hmm~')],
  dewi: [P('Anginnya enak di atas sini.', 'The breeze is nice up here.'), P('Ayam goreng Mas Pur wangi banget...', "Mas Pur's fried chicken smells so good..."), P('Besok kuis, harus belajar.', 'Quiz tomorrow, gotta study.')],
  nightAyu: [P('Hoaam... ngantuk, tapi tugas belum selesai.', 'Yawn... sleepy, but my homework is not done.'), P('Lampu kamar terang, enak buat belajar.', 'Nice bright room for studying.')],
  nightDewi: [P('Video call sama Ibu dulu, ah.', 'Video call with Mom first.'), P('Hmm, jam segini masih ada ayam goreng nggak, ya?', 'Hmm, any fried chicken left at this hour?')],
  joko: [P('Satu karung lagi... hup!', 'One more sack... hup!'), P('Berasnya berat, euy.', 'This rice is heavy.'), P('Ayo, ayo, angkut!', 'Come on, load it up!')],
  kasur: [P('Iiih kucing! Kasurku!', 'Eeek, kitty! My bed!')],
  rias: [P('Iiih kucing! Bedakku!', 'Eeek, kitty! My powder!'), P('Yah, kosmetikku jatuh semua!', 'Oh no, my make-up fell over!')],
  shoo: [P('Ayo keluar dulu, pus...', 'Out you go, kitty...'), P('Hush, hush, keluar, ya...', 'Shoo, shoo, out you go...')],
  gitar: [P('Wah, kucing pintar main gitar!', 'Wow, a clever cat playing guitar!')],
  pus: [P('Pus, sini, pus!', 'Here, kitty kitty!')],
  karung: [P('Waduh! Karungnya sobek!', 'Oh no! The sack is torn!'), P('Heh! Jangan dicakar, itu beras!', "Hey! Don't claw that, it's rice!")],
  karungFar: [P('Lho, kok berasnya tumpah?', 'Huh, why is the rice spilled?')],
  boneka: [P('Hihi, kucing peluk boneka kucing!', 'Hehe, a cat hugging a toy cat!')],
  hide: P('Ssst... ngumpet di kardus! Nggak ada yang bisa lihat kamu.', 'Shh... hiding in the box! Nobody can see you.'),
  sitChair: P('Duduk santai di kursi teras~', 'Chilling on the porch chair~'),
  ciit: P('Ciit! Ciit!', 'Squeak! Squeak!'),
};

type Act = 'sit' | 'phone' | 'lean' | 'jemur' | 'pick' | 'drop' | 'mirror' | '';
interface Stop { p: THREE.Vector3; act?: Act; yaw?: number; wait?: number; room?: string }
class Agent {
  arrivedI = -1;
  act: Act = '';
  /** acts / rooms reached (tests) */
  seen = new Set<string>();
  waveT = 0;
  busy = false; // shooing the cat out of a room
  stops: Stop[] = [];
  constructor(public h: Human, public day: Stop[], public night: Stop[], public rain?: Stop[]) {}
  use(list: Stop[]) {
    this.stops = list;
    this.h.path = list.map((s) => s.p);
    this.h.pathI = 0;
    this.arrivedI = -1;
    this.act = '';
  }
}

export class KosGudang {
  ayu: Agent;
  dewi: Agent;
  joko: Agent;
  /** Joko carries a sack right now */
  carrying = false;
  sackObj: THREE.Mesh;
  pickup: { root: THREE.Group; sacks: THREE.Group; cols: any[] };
  loaded = 0;
  phones: THREE.Mesh[] = [];
  strumT = 0;
  cosm: { o: THREE.Object3D; home: THREE.Vector3; v: THREE.Vector3; spin: number; down: boolean }[] = [];
  cosmT = 0; // >0 while knocked over (reset timer)
  torn = 0; // >0 while the sack is torn (reset timer)
  rice = new THREE.Group();
  box = new THREE.Group();
  nightGlow = new THREE.Group();
  mice: Mouse[] = [];
  /** the cat sits on the teras chair (cat state 'ride') */
  catSitting = false;
  weatherK = '';
  far = false;
  /** tests */
  stats = { shoos: 0, gitarReact: 0, karungGrumble: 0, pus: 0 };
  private sitting = new Set<Human>();

  constructor() {
    const kosZone = { x0: 104, z0: 19.6, x1: 113, z1: 31 };
    // Mbak Ayu: pashmina kerudung, long-sleeved flowery tunic, long trousers
    const ayu = new Human('ayu', { skin: 0xd9a877, top: 'tunik', topC: 0x7986cb, topPat: 'bunga', topC2: 0xffffff, long: true, bottom: 'celana', botC: 0x37474f, head: 'pashmina', headC: 0xf8bbd0, shoes: 0xfafafa }, 'adult', V(111.3, F1, 26.6), kosZone, 1.35);
    // Mbak Dewi: no hijab, modest: long-sleeved shirt + long jeans, hair in a bun
    const dewi = new Human('dewi', { skin: 0xe0ac7e, top: 'kaos', topC: 0xffb74d, long: true, bottom: 'celana', botC: 0x1565c0, head: 'sanggul', hair: 0x2b1d14, shoes: 0xec407a }, 'adult', V(107.9, F2, 26.6), kosZone, 1.45);
    // Mas Joko: kaos, long work trousers, towel on the shoulder, cap
    const joko = new Human('joko', { skin: 0xa86f45, top: 'kaos', topC: 0x9e9e9e, long: false, bottom: 'celana', botC: 0x5d4037, head: 'topi', headC: 0x1e88e5, hair: 0x1b1410, shoes: 0x3e2723, towel: true }, 'adult', V(121.3, GF, 24.5), { x0: 113, z0: 17.5, x1: 128, z1: 31.5 }, 0.85);
    for (const h of [ayu, dewi, joko]) {
      h.owns = [];
      ctx.npcs.push(h);
    }
    ayu.speed = dewi.speed = 1.25;
    joko.speed = 1.3;
    ayu.idleLines = LINES.ayu;
    dewi.idleLines = LINES.dewi;
    joko.idleLines = LINES.joko;
    ayu.range = dewi.range = 0; // friendly residents: they never spot (→ chase) the cat
    this.ayu = new Agent(
      ayu,
      [
        { p: V(111.3, F1, 26.6), wait: 6, room: '13' },
        { p: V(111.3, F1, 23.3) },
        { p: V(CHAIR.x, F1, CHAIR.z), act: 'sit', yaw: Math.PI, wait: 14 },
        { p: V(111.6, 0.1, 20.95), act: 'jemur', yaw: Math.PI, wait: 6 },
        { p: V(111.5, F1, 23.3) },
        { p: V(107.0, F1, 23.3), act: 'phone', yaw: Math.PI, wait: 6 },
        { p: V(105.7, F1, 23.4) },
        { p: V(105.6, F1, 26.6), act: 'phone', yaw: 0.4, wait: 7, room: '11' },
        { p: V(105.7, F1, 23.4) },
      ],
      [
        { p: V(111.3, F1, 26.6), act: 'phone', yaw: 0.5, wait: 12, room: '13' },
        { p: V(111.0, F1, 27.8), wait: 8, room: '13' },
      ],
      [
        // rain: the laundry is in, longer on the dry teras
        { p: V(111.3, F1, 26.6), wait: 6, room: '13' },
        { p: V(111.3, F1, 23.3) },
        { p: V(CHAIR.x, F1, CHAIR.z), act: 'sit', yaw: Math.PI, wait: 16 },
        { p: V(107.0, F1, 23.3), act: 'phone', yaw: Math.PI, wait: 6 },
        { p: V(105.7, F1, 23.4) },
        { p: V(105.6, F1, 26.6), act: 'phone', yaw: 0.4, wait: 7, room: '11' },
        { p: V(105.7, F1, 23.4) },
      ],
    );
    this.dewi = new Agent(
      dewi,
      [
        { p: V(107.9, F2, 26.6), wait: 6, room: '15' },
        { p: V(108.5, F2, 23.3) },
        { p: V(110.2, F2, 23.08), act: 'lean', yaw: Math.PI, wait: 10 },
        { p: V(111.3, F2, 23.3) },
        { p: V(110.7, F2, 29.9), act: 'mirror', yaw: 0, wait: 6, room: '16' },
        { p: V(111.3, F2, 23.3) },
        { p: V(106.5, F2, 23.08), act: 'lean', yaw: Math.PI, wait: 9 },
        { p: V(108.5, F2, 23.3) },
      ],
      [
        { p: V(107.9, F2, 26.6), act: 'phone', yaw: 0.3, wait: 12, room: '15' },
        { p: V(108.4, F2, 27.6), wait: 8, room: '15' },
      ],
    );
    this.joko = new Agent(
      joko,
      [
        { p: V(121.3, GF, 24.5), act: 'pick', yaw: -Math.PI / 2, wait: 2.5 },
        { p: V(121.0, GF, 26.4) },
        { p: V(118.4, GF, 26.6) },
        { p: V(116.0, 0.06, 27.0) },
        { p: V(114.75, 0.06, 24.6) },
        { p: V(114.75, 0.06, 20.6) },
        { p: V(120.3, 0.15, 18.7), act: 'drop', yaw: Math.PI, wait: 2.5 },
        { p: V(114.75, 0.06, 20.6) },
        { p: V(114.75, 0.06, 24.6) },
        { p: V(116.0, 0.06, 27.0) },
        { p: V(118.4, GF, 26.6) },
        { p: V(121.0, GF, 26.4) },
      ],
      [],
    );
    for (const a of [this.ayu, this.dewi, this.joko]) a.use(a.day);
    // phones in the right hand (hand slot is in rig units → counter-scale)
    for (const a of [this.ayu, this.dewi]) {
      const m = mbox(0.075, 0.14, 0.018, 0x263238, 0, 0, 0);
      m.add(mbox(0.06, 0.11, 0.004, 0x81d4fa, 0, 0, 0.011));
      m.scale.setScalar(1 / a.h.model.inner.scale.x);
      m.position.set(0, -0.15, 0.15);
      m.rotation.x = -1.2;
      a.h.model.hand.add(m);
      m.visible = false;
      this.phones.push(m);
    }
    // Joko's sack, in front of his chest
    this.sackObj = mbox(0.62, 0.3, 0.42, 0xe8dcc0, 0, 0, 0);
    this.sackObj.scale.setScalar(1 / joko.model.inner.scale.x);
    this.sackObj.position.set(0, -0.2, 0.05);
    this.sackObj.visible = false;
    joko.model.holdSlot.add(this.sackObj);
    // the pickup on Gang A (day only) + the sacks loaded in its bed
    {
      const pk = buildParkedCar('pickup', 0xf5f5f5);
      pk.root.position.copy(PICKUP);
      ctx.scene.add(pk.root);
      const sacks = new THREE.Group();
      pk.root.add(sacks);
      const cols: any[] = [];
      for (const k of pk.cols) {
        const c = { minX: PICKUP.x + k.x0, minY: 0, minZ: PICKUP.z + k.z0, maxX: PICKUP.x + k.x1, maxY: k.y, maxZ: PICKUP.z + k.z1, cam: false, tag: 'parkir' };
        ctx.world.phys.add(c);
        cols.push(c);
      }
      this.pickup = { root: pk.root, sacks, cols };
    }
    this.buildProps();
    this.buildNightGlow();
    // the mice: one in the gudang (always), a second one in the lorong at night
    this.mice.push(
      new Mouse(
        'gudang',
        [V(117.3, GF, 26.2), V(117.4, GF, 29.6), V(120.0, GF, 29.9), V(123.5, GF, 29.8), V(126.8, GF, 29.4), V(126.8, GF, 26.6), V(123.5, GF, 26.0), V(121.2, GF, 25.8)],
        [
          { gate: 1, p: V(116.78, GF, 29.0) },
          { gate: 3, p: V(123.5, GF, 31.22) },
          { gate: 7, p: V(120.9, GF, 24.4) }, // under the sack mountain
        ],
      ),
      new Mouse('lorong', [V(113.7, 0.06, 22.8), V(115.6, 0.06, 25.3), V(113.8, 0.06, 28.4), V(115.6, 0.06, 32.0)], [{ gate: 1, p: V(116.05, 0.06, 25.3) }]),
    );
    this.mice[1].enabled = false;
    this.setupInteract();
    // hidden in the box: nobody can see the cat (npc.ts canSee asks ctx.catHidden)
    const prevHidden = ctx.catHidden;
    ctx.catHidden = () => !!prevHidden?.() || this.inBox();
    this.reset();
  }

  // ------------------------------------------------------------------ props
  private buildProps() {
    const sc = ctx.scene;
    // cosmetics on the dressing table (room 16): lipstick, perfume, powder compact, small bottle
    {
      const mk = (o: THREE.Object3D, dx: number, dz: number) => {
        const home = V(RIAS.x + dx, RIAS.y, RIAS.z + dz);
        o.position.copy(home);
        sc.add(o);
        this.cosm.push({ o, home, v: V(0, 0, 0), spin: 0, down: false });
      };
      const lip = new THREE.Group();
      lip.add(mbox(0.035, 0.07, 0.035, 0x212121, 0, 0.035, 0), mbox(0.025, 0.04, 0.025, 0xd81b60, 0, 0.09, 0));
      mk(lip, 0.24, -0.1);
      const parf = new THREE.Group();
      parf.add(mbox(0.07, 0.1, 0.05, 0xf8bbd0, 0, 0.05, 0), mbox(0.03, 0.03, 0.03, 0xffd54f, 0, 0.115, 0));
      mk(parf, 0.34, 0.06);
      const bedak = new THREE.Group();
      bedak.add(mbox(0.11, 0.025, 0.11, 0xf48fb1, 0, 0.0125, 0), mbox(0.08, 0.006, 0.08, 0xffe0b2, 0, 0.027, 0));
      mk(bedak, 0.4, -0.1);
      const btl = new THREE.Group();
      btl.add(mbox(0.045, 0.12, 0.045, 0xce93d8, 0, 0.06, 0), mbox(0.02, 0.03, 0.02, 0xffffff, 0, 0.135, 0));
      mk(btl, 0.2, 0.08);
    }
    // rice spill (hidden until a sack is torn): low white heap + scattered grains + the torn flap
    {
      const r = this.rice;
      const parts: THREE.Mesh[] = [];
      const heap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.14, 9), mbox(1, 1, 1, 0xfafaf2).material as THREE.Material);
      heap.scale.set(1, 1, 0.75);
      heap.position.set(0, 0.07, -0.2);
      r.add(heap);
      for (let i = 0; i < 14; i++) {
        const a = rand(0, Math.PI * 2), d = rand(0.35, 0.8);
        parts.push(mbox(0.05, 0.012, 0.05, 0xf5f5ec, Math.cos(a) * d, 0.006, -0.2 + Math.sin(a) * d * 0.6));
      }
      r.add(...parts);
      // the torn hole on the sack front + a flap hanging down
      r.add(mbox(0.24, 0.12, 0.01, 0x6d5f45, 0, 0.2, 0.645));
      const flap = mbox(0.24, 0.1, 0.01, 0xd8ccb0, 0, 0.12, 0.6);
      flap.rotation.x = 0.8;
      r.add(flap);
      r.position.set(SACK_TEAR.x, SACK_TEAR.y, SACK_TEAR.z - 0.33);
      r.visible = false;
      sc.add(r);
    }
    // cardboard hideout box in room 16 (open side faces the room, -x)
    {
      const g = this.box;
      const C = 0xc9955a, CT = 0xdcae72;
      const hw = 0.5, hd = 0.42, hh = 0.62, t = 0.05;
      g.add(mbox(hw * 2, hh, t, C, 0, hh / 2, -hd + t / 2));
      g.add(mbox(t, hh, hd * 2, C, -hw + t / 2, hh / 2, 0));
      g.add(mbox(t, hh, hd * 2, C, hw - t / 2, hh / 2, 0));
      g.add(mbox(hw * 2 - t * 2, 0.02, hd * 2 - t, 0x7a5532, 0, 0.012, 0.02));
      g.add(mbox(hw * 2, 0.1, t, C, 0, 0.05, hd - t / 2));
      const f1 = mbox(0.32, 0.03, hd * 2, CT, -hw - 0.14, hh + 0.02, 0);
      f1.rotation.z = 0.9;
      const f2 = mbox(0.32, 0.03, hd * 2, CT, hw + 0.14, hh + 0.02, 0);
      f2.rotation.z = -0.9;
      g.add(f1, f2);
      g.add(mbox(0.012, 0.16, 0.3, 0x5b3a1e, -hw - 0.004, 0.36, 0));
      g.position.copy(BOX);
      g.rotation.y = -Math.PI / 2; // local +z (open front) → world -x
      sc.add(g);
      const y0 = F2, y1 = F2 + hh;
      for (const c of [
        { minX: BOX.x + hd - t, maxX: BOX.x + hd, minZ: BOX.z - hw, maxZ: BOX.z + hw },
        { minX: BOX.x - hd, maxX: BOX.x + hd, minZ: BOX.z - hw, maxZ: BOX.z - hw + t },
        { minX: BOX.x - hd, maxX: BOX.x + hd, minZ: BOX.z + hw - t, maxZ: BOX.z + hw },
      ])
        ctx.world.phys.add({ ...c, minY: y0, maxY: y1, cam: false });
    }
    // small jemuran (clothes line) in the kos yard east of the stairs + mouse holes in the gudang walls
    {
      const g: THREE.BufferGeometry[] = [];
      const col = (geo: THREE.BufferGeometry, c: number) => {
        const n = geo.getAttribute('position').count, a = new Float32Array(n * 3), cc = new THREE.Color(c);
        for (let i = 0; i < n; i++) cc.toArray(a, i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
        geo.deleteAttribute('uv');
        return geo;
      };
      const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number) => g.push(col(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed(), c));
      box(0.05, 1.7, 0.05, JEMUR.x0, 0.1, JEMUR.z, 0x9e9e9e);
      box(0.05, 1.7, 0.05, JEMUR.x1, 0.1, JEMUR.z, 0x9e9e9e);
      box(JEMUR.x1 - JEMUR.x0, 0.015, 0.015, (JEMUR.x0 + JEMUR.x1) / 2, 1.72, JEMUR.z, 0xdddddd);
      const cl: [number, number, number, number][] = [[110.95, 0.45, 0.5, 0xf48fb1], [111.5, 0.38, 0.62, 0xffffff], [112.05, 0.5, 0.42, 0x4fc3f7], [112.45, 0.3, 0.36, 0xfff176]];
      for (const [x, w, h, c] of cl) box(w, h, 0.02, x, 1.72 - h, JEMUR.z, c);
      // mouse holes (dark arches at floor level)
      box(0.02, 0.09, 0.12, 116.71, GF, 29.0, 0x1a1a1a);
      box(0.12, 0.09, 0.02, 123.5, GF, 31.29, 0x1a1a1a);
      box(0.12, 0.07, 0.02, 116.05, 0.06, 25.3, 0x1a1a1a);
      const m = new THREE.Mesh(mergeGeometries(g), new THREE.MeshLambertMaterial({ vertexColors: true }));
      m.name = 'kosgudangProps';
      sc.add(m);
    }
  }

  /** room lights at night: glowing windows + ceiling tubes + light pools; the gudang stays dark with one TL */
  private buildNightGlow() {
    const lit: THREE.BufferGeometry[] = [], pool: THREE.BufferGeometry[] = [];
    const zw = 22.6 + 1.4;
    for (const [dx, y] of [[105.7, F1], [111.3, F1], [108.5, F2], [111.3, F2]]) {
      lit.push(new THREE.PlaneGeometry(0.56, 0.76).rotateY(Math.PI).translate(dx + 0.95, y + 1.4, zw - 0.047));
      lit.push(new THREE.BoxGeometry(1.2, 0.05, 0.12).translate(dx, y + 2.8, 27.5));
      pool.push(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2).translate(dx, y + 0.03, 27.2));
      pool.push(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2).translate(dx, y + 0.025, 23.3));
    }
    lit.push(new THREE.BoxGeometry(1.2, 0.06, 0.1).translate(119.4, 4.3, 25.0));
    pool.push(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2).translate(119.4, GF + 0.02, 25.6));
    const wm = new THREE.Mesh(mergeGeometries(lit), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,226,150,0.6)');
    gr.addColorStop(1, 'rgba(255,226,150,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const pm = new THREE.Mesh(mergeGeometries(pool), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pm.renderOrder = 2;
    this.nightGlow.add(wm, pm);
    this.nightGlow.name = 'kosNight';
    this.nightGlow.visible = false;
    ctx.scene.add(this.nightGlow);
  }

  // ------------------------------------------------------------------ interactables
  private setupInteract() {
    const I = ctx.interact;
    const free = () => !ctx.cat.carrying && ctx.cat.state === 'free';
    for (const bed of BEDS)
      I.add({ id: 'kasur_' + bed.id, mischief: 'kasur_kos', label: 'a_sleep', icon: '💤', pos: bed.p, r: 1.4, yTol: 0.6, enabled: () => free(), act: () => this.nap(bed) });
    I.add({ id: 'gitar', mischief: 'gitar', label: 'a_strum', icon: '🎸', pos: V(GUITAR.x - 0.15, F2 + 0.3, GUITAR.z + 0.2), r: 1.0, yTol: 0.6, enabled: () => free() && this.strumT <= 0, act: () => this.strum() });
    I.add({ id: 'kosmetik', mischief: 'kosmetik', label: 'a_push', icon: '💄', pos: V(RIAS.x + 0.3, RIAS.y, RIAS.z), r: 0.9, yTol: 0.8, enabled: () => free() && this.cosmT <= 0, act: () => this.knockCosm() });
    I.add({ id: 'karung', mischief: 'karung', label: 'a_scratch', icon: '🌾', pos: SACK_TEAR, r: 1.2, yTol: 1.1, enabled: () => free() && this.torn <= 0, act: () => this.clawSack() });
    const mp = V(0, 0, 0);
    I.add({
      id: 'tikus',
      mischief: 'tikus_gudang',
      label: 'a_chase',
      icon: '🐭',
      pos: mp,
      r: 1.6,
      yTol: 0.6,
      priority: 0.3,
      enabled: () => {
        if (!free()) return false;
        const m = this.nearMouse(1.6);
        if (!m) return false;
        mp.set(m.x, m.y, m.z);
        return true;
      },
      act: () => {
        const m = this.nearMouse(1.8);
        if (!m) return;
        // pounce: land right next to it
        const b = ctx.cat.body;
        const dx = m.x - b.x, dz = m.z - b.z, d = Math.hypot(dx, dz) || 1;
        b.x = m.x - (dx / d) * 0.3;
        b.z = m.z - (dz / d) * 0.3;
        ctx.cat.yaw = Math.atan2(dx, dz);
        ctx.cat.doAction('paw', 0.35);
        sfx.swish();
        this.touchMouse(m);
      },
    });
    // non-mischief (negative priority)
    I.add({ id: 'kardus_kos', label: 'a_hide', icon: '📦', pos: V(BOX.x - 0.2, F2, BOX.z), r: 1.1, yTol: 0.6, priority: -0.05, enabled: () => free(), act: () => this.hide() });
    I.add({ id: 'boneka', label: 'a_hug', icon: '🧸', pos: V(BONEKA.x, F2 + 0.29, BONEKA.z), r: 0.8, yTol: 0.7, priority: -0.02, enabled: () => free(), act: () => this.hugBoneka() });
    I.add({ id: 'kursi_teras', label: 'a_sit', icon: '🪑', pos: CHAIR, r: 1.0, yTol: 0.6, priority: -0.05, enabled: () => free() && !(this.ayu.act === 'sit' && this.ayu.h.state === 'wait'), act: () => this.sitChair() });
  }

  nearMouse(r: number) {
    const b = ctx.cat.body;
    let best: Mouse | null = null, bd = r;
    for (const m of this.mice) {
      if (!m.visible()) continue;
      const d = Math.hypot(m.x - b.x, m.z - b.z);
      if (d < bd && Math.abs(m.y - b.y) < 0.6) (bd = d), (best = m);
    }
    return best;
  }

  /** which resident lives on this floor (if she's home) */
  private resident(y: number) {
    const a = y > 2 ? this.dewi : this.ayu;
    return a.h.active ? a : null;
  }

  /** the resident reacts to mischief in a room: comes over and gently shoos the cat out (never a chase) */
  private roomFuss(room: string, lines: Pair[]) {
    const R = ROOMS[room];
    const a = this.resident(R.y);
    if (!a || a.busy) return;
    const h = a.h;
    if (Math.abs(h.body.y - R.y) > 1 || Math.hypot(h.body.x - (R.x0 + R.x1) / 2, h.body.z - 26) > 12) return;
    a.busy = true;
    this.stats.shoos++;
    h.say(lines, 2.2, 'shout');
    h.model.setMouth('o');
    h.resetNav();
    h.state = 'script';
    h.pose = 'surprised';
    h.goal = null;
    const wait = (t: number) => new Promise<void>((r) => ctx.after(t, r));
    (async () => {
      await wait(0.8);
      const cb = ctx.cat.body;
      const tgt = V(Math.min(R.x1 - 0.45, Math.max(R.x0 + 0.45, cb.x)), R.y, Math.min(R.z1 - 2.2, Math.max(R.z0 + 0.6, cb.z - 1.0)));
      await h.walkTo(tgt, 1.6);
      h.pose = 'shoo';
      h.say(LINES.shoo, 2);
      const c = ctx.cat;
      const inRoom = cb.x > R.x0 - 0.2 && cb.x < R.x1 + 0.2 && cb.z > R.z0 - 0.3 && cb.z < R.z1 && Math.abs(cb.y - R.y) < 1.2;
      if (inRoom && (c.state === 'sleep' || c.state === 'free' || c.state === 'act')) {
        // a gentle hop out of the door (no knock-back, no stars)
        ctx.fx.burst(cb.x, cb.y + 0.2, cb.z, 0xffffff, 6, { speed: 1, up: 1.2, size: 0.05, life: 0.5 });
        c.setState('free');
        c.place(R.out.clone(), Math.PI);
        c.body.vz = -1.5;
        sfx.meow(1.25, 0.3);
      }
      await wait(1.4);
      h.model.setMouth('smile');
      h.state = 'return';
      h.stateT = 0;
      a.busy = false;
    })();
  }

  nap(bed: (typeof BEDS)[number]) {
    ctx.cat.sleepAt(bed.p.clone(), Math.PI / 2 + rand(-0.4, 0.4), () => {
      doMischief('kasur_kos');
      const s = ctx.save.kosgudang;
      s.nap++;
      if (s.lastNapDay !== ctx.day.n) {
        s.lastNapDay = ctx.day.n;
        s.napDays++;
      }
      ctx.album?.check();
      writeSave(ctx.save);
      ctx.after(1.5, () => this.roomFuss(bed.room, LINES.kasur));
    });
  }

  strum() {
    this.strumT = 2.2;
    ctx.cat.doAction('paw', 0.5);
    // a strummed G chord, then C
    const ch = [196, 247, 294, 392, 494];
    ch.forEach((f, i) => sfx.tone(f, 1.4, 'triangle', 0.09, i * 0.035));
    ch.forEach((f, i) => sfx.tone(f * 1.335, 1.2, 'triangle', 0.08, 0.6 + i * 0.03));
    for (let i = 0; i < 5; i++) ctx.after(i * 0.28, () => ctx.fx.notes(GUITAR.x + rand(-0.25, 0.1), GUITAR.y + 0.55, GUITAR.z + 0.15));
    doMischief('gitar');
    ctx.save.kosgudang.gitar++;
    writeSave(ctx.save);
    const a = this.resident(F2);
    if (a && Math.hypot(a.h.body.x - GUITAR.x, a.h.body.z - GUITAR.z) < 14 && a.h.body.y > 2) {
      this.stats.gitarReact++;
      ctx.after(0.7, () => {
        a.h.say(LINES.gitar, 2.4);
        a.h.model.setMouth('grin');
        a.waveT = 2;
        ctx.fx.hearts(a.h.body.x, a.h.body.y + 2, a.h.body.z, 3);
      });
    }
  }

  knockCosm() {
    this.cosmT = 45;
    ctx.cat.doAction('paw', 0.35);
    sfx.swish();
    for (const c of this.cosm) {
      c.down = true;
      c.v.set(rand(-0.5, 0.5), rand(0.6, 1.3), rand(-1.6, -0.9));
      c.spin = rand(4, 9) * (Math.random() < 0.5 ? -1 : 1);
    }
    ctx.after(0.45, () => {
      sfx.thud(0.15);
      sfx.tone(1300, 0.06, 'triangle', 0.08, 0, 900);
      sfx.tone(1700, 0.05, 'triangle', 0.06, 0.08, 1200);
      // powder puff
      ctx.fx.burst(RIAS.x + 0.3, F2 + 0.15, RIAS.z - 0.7, 0xffd6e0, 16, { speed: 0.7, up: 1.1, size: 0.09, life: 1.3, g: -0.4 });
      ctx.fx.burst(RIAS.x + 0.3, F2 + 0.15, RIAS.z - 0.7, 0xfff3e0, 8, { speed: 0.5, up: 0.8, size: 0.12, life: 1.6, g: -0.3 });
    });
    doMischief('kosmetik');
    ctx.after(1.0, () => this.roomFuss('16', LINES.rias));
  }

  clawSack() {
    this.torn = 40;
    ctx.cat.doAction('scratch', 0.8);
    sfx.scratch();
    ctx.after(0.4, () => {
      this.rice.visible = true;
      sfx.noise(1.0, 0.14, 'highpass', 5000);
      ctx.fx.burst(SACK_TEAR.x, SACK_TEAR.y + 0.25, SACK_TEAR.z - 0.3, 0xfafaf2, 26, { speed: 1.2, up: 1.0, size: 0.04, life: 1.0, floor: GF + 0.01 });
    });
    doMischief('karung');
    const j = this.joko.h;
    if (!j.active) return;
    const d = Math.hypot(j.body.x - SACK_TEAR.x, j.body.z - SACK_TEAR.z);
    if (d > 14) return;
    this.stats.karungGrumble++;
    const cb = ctx.cat.body;
    if (d < 9 && j.canSee(cb.x, cb.y, cb.z) && (j.state === 'patrol' || j.state === 'wait' || j.state === 'look')) {
      j.alert();
      ctx.after(0.1, () => j.say(LINES.karung, 1.8, 'shout'));
    } else ctx.after(0.8, () => j.say(LINES.karungFar, 2));
  }

  touchMouse(m: Mouse) {
    if (m.state === 'escape' || m.state === 'gone') return;
    m.escape();
    sfx.tone(2600, 0.06, 'square', 0.05, 0, 3300);
    sfx.tone(2900, 0.06, 'square', 0.05, 0.1, 3600);
    ctx.bubbles.say(m.model.root, L(LINES.ciit), { ttl: 1.2, y: 0.35, kind: 'emote', key: 'mouse-' + m.id });
    doMischief('tikus_gudang');
    ctx.save.kosgudang.mice++;
    ctx.album?.check();
    writeSave(ctx.save);
  }

  hide() {
    ctx.cat.sleepAt(V(BOX.x - 0.04, F2, BOX.z), -Math.PI / 2);
    ctx.ui.toast('📦 ' + L(LINES.hide), 2.8);
  }
  inBox() {
    const c = ctx.cat;
    return c.state === 'sleep' && Math.hypot(c.body.x - BOX.x, c.body.z - BOX.z) < 0.45 && Math.abs(c.body.y - F2) < 0.3;
  }

  hugBoneka() {
    const c = ctx.cat;
    c.yaw = Math.atan2(BONEKA.x - c.body.x, BONEKA.z - c.body.z);
    c.doAction('eat', 0.9);
    sfx.purr();
    ctx.fx.hearts(BONEKA.x, BONEKA.y + 0.3, BONEKA.z, 5);
    ctx.bubbles.say(c.model.root, '💕', { ttl: 1.4, y: 0.95, kind: 'emote', key: 'catboneka' });
    const a = this.resident(F2);
    if (a && Math.hypot(a.h.body.x - BONEKA.x, a.h.body.z - BONEKA.z) < 6 && a.h.body.y > 2) a.h.say(LINES.boneka, 2);
  }

  sitChair() {
    const c = ctx.cat;
    c.place(CHAIR.clone(), Math.PI);
    c.setState('ride'); // frozen sitting pose (same as the excavator bucket ride)
    this.catSitting = true;
    sfx.purr();
    ctx.ui.toast('🪑 ' + L(LINES.sitChair), 2.2);
  }

  onMeow() {
    const b = ctx.cat.body;
    for (const a of [this.ayu, this.dewi]) {
      const h = a.h;
      if (!h.active || a.busy) continue;
      if (Math.hypot(h.body.x - b.x, h.body.z - b.z) < 7 && Math.abs(h.body.y - b.y) < 2) {
        this.stats.pus++;
        h.say(LINES.pus, 2);
        h.model.setMouth('grin');
        a.waveT = 1.8;
      }
    }
  }

  // ------------------------------------------------------------------ day / weather
  /** new day */
  reset() {
    this.weatherK = '';
    this.carrying = false;
    this.loaded = 0;
    this.pickup.sacks.clear();
    this.strumT = 0;
    this.cosmT = 0;
    this.torn = 0;
    this.rice.visible = false;
    for (const c of this.cosm) {
      c.down = false;
      c.v.set(0, 0, 0);
      c.o.position.copy(c.home);
      c.o.rotation.set(0, 0, 0);
    }
    for (const m of this.mice) m.reset();
    for (const a of [this.ayu, this.dewi, this.joko]) {
      a.busy = false;
      a.seen.clear();
    }
    this.catSitting = false;
  }

  private applyWeather(k: string) {
    this.weatherK = k;
    const night = k === 'malam';
    this.ayu.h.idleLines = night ? LINES.nightAyu : LINES.ayu;
    this.dewi.h.idleLines = night ? LINES.nightDewi : LINES.dewi;
    for (const a of [this.ayu, this.dewi, this.joko]) {
      a.use(night && a.night.length ? a.night : k === 'hujan' && a.rain ? a.rain : a.day);
      const h = a.h;
      const p = a.stops[0].p;
      h.home.copy(p);
      h.body.x = p.x;
      h.body.y = p.y;
      h.body.z = p.z;
      h.state = 'wait';
      h.stateT = 0;
      h.waitT = rand(1, 3);
      h.resetNav();
      // the residents stay under the roof and Joko needs both hands for the sacks: no umbrellas
      h.model.setUmbrella(false);
    }
    this.nightGlow.visible = night;
    this.pickup.root.visible = !night;
    for (const c of this.pickup.cols) c.off = night;
    this.mice[1].enabled = night;
    this.mice[1].reset();
  }

  // ------------------------------------------------------------------ update
  /** meow near a resident: "Pus, sini, pus!" — wraps main.ts' ctx.onMeow (assigned after we are built) */
  private meowHook: (() => void) | null = null;

  update(dt: number) {
    if (ctx.onMeow !== this.meowHook) {
      const prev = ctx.onMeow;
      this.meowHook = () => {
        prev?.();
        this.onMeow();
      };
      ctx.onMeow = this.meowHook;
    }
    if (ctx.weather && ctx.weather !== this.weatherK) this.applyWeather(ctx.weather);
    const cb = ctx.cat.body;
    const far = Math.hypot(cb.x - AREA_C.x, cb.z - AREA_C.z) > 45;
    this.far = far;
    // sitting on the teras chair: any stick/jump gets up again
    if (this.catSitting) {
      const c = ctx.cat;
      if (c.state !== 'ride') this.catSitting = false;
      else if (ctx.mode === 'play' && !ctx.paused && !ctx.dialogOpen && (Math.hypot(input.mx, input.my) > 0.3 || input.jump)) {
        c.setState('free');
        c.body.vy = 3.5;
        c.body.onGround = false;
        this.catSitting = false;
      }
    }
    if (this.strumT > 0) this.strumT -= dt;
    if (this.torn > 0) {
      this.torn -= dt;
      if (this.torn <= 0) this.rice.visible = false;
    }
    if (this.cosmT > 0) this.updCosm(dt);
    for (const m of this.mice) {
      if (far) m.model.root.visible = false;
      else m.update(dt, (mm) => this.touchMouse(mm));
    }
    for (const a of [this.ayu, this.dewi, this.joko]) this.updAgent(a, dt, far);
  }

  private updCosm(dt: number) {
    this.cosmT -= dt;
    if (this.cosmT <= 0) {
      for (const c of this.cosm) {
        c.down = false;
        c.v.set(0, 0, 0);
        c.o.position.copy(c.home);
        c.o.rotation.set(0, 0, 0);
      }
      return;
    }
    for (const c of this.cosm) {
      if (!c.down) continue;
      const o = c.o;
      if (c.v.lengthSq() < 1e-4 && o.position.y <= F2 + 0.03) continue;
      c.v.y -= 9 * dt;
      o.position.addScaledVector(c.v, dt);
      o.rotation.x += c.spin * dt;
      if (o.position.y <= F2 + 0.025) {
        // on the floor: lying on its side, rolling to a stop
        o.position.y = F2 + 0.025;
        c.v.y = 0;
        c.v.x *= 0.92;
        c.v.z *= 0.92;
        o.rotation.set(Math.PI / 2, o.rotation.y + c.spin * dt * 0.3, 0);
        if (Math.abs(c.v.x) + Math.abs(c.v.z) < 0.05) c.v.set(0, 0, 0);
      }
      o.position.x = Math.max(110.25, Math.min(112.4, o.position.x));
      o.position.z = Math.max(24.4, Math.min(30.7, o.position.z));
    }
  }

  private updAgent(a: Agent, dt: number, far: boolean) {
    const h = a.h;
    if (!h.active) return;
    if (far) {
      // phone budget: not drawn from the kompleks (still walking their routes)
      h.model.root.visible = false;
      h.shadow.visible = false;
    }
    const resident = a !== this.joko;
    if (resident) h.cooldown = 99; // friendly: never chase
    const st = a.stops[h.pathI];
    if (h.state === 'wait' && st && Math.hypot(h.body.x - st.p.x, h.body.z - st.p.z) < 0.6) {
      if (a.arrivedI !== h.pathI) {
        a.arrivedI = h.pathI;
        a.act = st.act || '';
        if (st.wait) h.waitT = st.wait * rand(0.85, 1.15);
        if (st.act) a.seen.add(st.act);
        if (st.room) a.seen.add('room' + st.room);
        if (a === this.joko) {
          if (st.act === 'pick') this.carrying = true;
          if (st.act === 'drop' && this.carrying) {
            this.carrying = false;
            this.loadSack();
          }
        }
        // the cat took the teras chair: she just moves on
        if (st.act === 'sit' && this.catSitting) {
          a.act = '';
          h.waitT = 0.5;
        }
      }
    } else if (h.state !== 'wait') {
      a.arrivedI = -1;
      if (h.state !== 'script') a.act = '';
    }
    if (a === this.joko) {
      h.walkPose = this.carrying ? 'carry' : 'walk';
      this.sackObj.visible = this.carrying;
      if (a.act === 'pick' && h.state === 'wait') this.pose(a, dt);
      else this.unSit(h);
      return;
    }
    this.phones[a === this.ayu ? 0 : 1].visible = (a.act === 'phone' || a.act === 'sit') && h.state === 'wait';
    if (h.state === 'wait' && a.act) this.pose(a, dt);
    else this.unSit(h);
    if (a.waveT > 0) {
      a.waveT -= dt;
      h.model.armL.rotation.set(-2.6, 0, -0.2 - Math.sin(ctx.time * 10) * 0.3);
    }
  }

  private unSit(h: Human) {
    if (!this.sitting.has(h)) return;
    this.sitting.delete(h);
    h.model.n.torso.rotation.x = 0;
  }

  /** hold-pose overrides while waiting at a stop (Human.update ran before us this frame) */
  private pose(a: Agent, dt: number) {
    const h = a.h;
    const st = a.stops[h.pathI];
    if (st?.yaw !== undefined) h.yaw = angleLerp(h.yaw, st.yaw, 1 - Math.exp(-5 * dt));
    const m = h.model;
    const t = ctx.time;
    m.root.rotation.y = h.yaw;
    this.sitting.add(h);
    m.n.torso.rotation.x = 0;
    switch (a.act) {
      case 'sit': {
        // seated on the plastic chair, phone in both hands
        const sc = m.inner.scale.x;
        m.root.position.set(CHAIR.x, CHAIR.y - 0.8 * sc + 0.02, CHAIR.z + 0.05);
        m.legL.rotation.set(-1.45, 0, -0.1);
        m.legR.rotation.set(-1.45, 0, 0.1);
        m.armR.rotation.set(-1.25, 0, 0.25);
        m.armL.rotation.set(-1.1, 0, -0.35);
        m.n.torso.rotation.x = 0.08;
        m.head.rotation.set(0.35 + Math.sin(t * 0.7) * 0.05, 0, 0);
        h.shadow.position.set(CHAIR.x, F1 + 0.02, CHAIR.z);
        break;
      }
      case 'phone':
        m.armR.rotation.set(-1.25, 0, 0.25);
        m.armL.rotation.set(-1.1, 0, -0.35);
        m.head.rotation.set(0.35, Math.sin(t * 0.5) * 0.1, 0);
        break;
      case 'lean':
        // elbows on the selasar railing, looking at the street
        m.armR.rotation.set(-1.45, 0, 0.15);
        m.armL.rotation.set(-1.45, 0, -0.15);
        m.n.torso.rotation.x = 0.22;
        m.head.rotation.set(0.05, Math.sin(t * 0.4) * 0.35, 0);
        break;
      case 'jemur':
        // pegging laundry on the line: arms up, alternating
        m.armR.rotation.set(-2.6 + Math.sin(t * 3) * 0.2, 0, 0.1);
        m.armL.rotation.set(-2.5 - Math.sin(t * 3) * 0.2, 0, -0.1);
        m.head.rotation.set(-0.3, 0, 0);
        break;
      case 'mirror':
        m.armR.rotation.set(-2.0 + Math.sin(t * 4) * 0.25, 0, 0.3);
        m.head.rotation.set(0, Math.sin(t * 0.8) * 0.2, 0);
        break;
      case 'pick':
        m.armR.rotation.set(-1.0, 0, 0.2);
        m.armL.rotation.set(-1.0, 0, -0.2);
        m.n.torso.rotation.x = 0.35 * Math.min(1, h.stateT * 2);
        break;
    }
  }

  private loadSack() {
    // a sack lands in the pickup's bed (6 fit, then it is emptied and they start over)
    if (this.loaded >= 6) {
      this.loaded = 0;
      this.pickup.sacks.clear();
    }
    const i = this.loaded++;
    const s = mbox(0.6, 0.26, 0.4, 0xe8dcc0, -1.45 + Math.floor(i / 3) * 0.05, 1.0 + Math.floor(i / 3) * 0.26, -0.45 + (i % 3) * 0.45);
    s.rotation.y = Math.PI / 2 + rand(-0.15, 0.15);
    this.pickup.sacks.add(s);
    sfx.thud(0.12);
  }
}

// ---------------------------------------------------------------------- the mouse
type MState = 'roam' | 'pause' | 'flee' | 'escape' | 'gone';
/** a mouse running a ring of points; flees from the cat, escapes into a hole when touched, back after ~30 s */
export class Mouse {
  model = new MouseModel();
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  state: MState = 'roam';
  t = 0;
  at = 0; // last ring index reached
  queue: THREE.Vector3[] = [];
  enabled = true;
  speed = 1;
  touches = 0;
  /** how often it ran away from the cat (tests) */
  flees = 0;
  /** top speed reached (tests) */
  maxSpeed = 0;
  constructor(public id: string, public pts: THREE.Vector3[], public holes: { gate: number; p: THREE.Vector3 }[]) {
    this.model.root.scale.setScalar(1.35); // readable on a phone next to the cat
    ctx.scene.add(this.model.root);
    this.reset();
  }
  visible() {
    return this.enabled && this.state !== 'gone';
  }
  reset() {
    const p = this.pts[0];
    this.x = p.x;
    this.y = p.y;
    this.z = p.z;
    this.at = 0;
    this.queue.length = 0;
    this.state = 'roam';
    this.speed = 1;
    this.model.root.visible = this.enabled;
    this.sync();
  }
  private next(dir: number) {
    const n = this.pts.length;
    return (this.at + dir + n) % n;
  }
  /** neighbour on the ring away from the cat */
  private away(cx: number, cz: number) {
    const a = this.pts[this.next(1)], b = this.pts[this.next(-1)];
    return Math.hypot(a.x - cx, a.z - cz) > Math.hypot(b.x - cx, b.z - cz) ? a : b;
  }
  /** run along the ring to the nearest hole, then vanish for ~30 s */
  escape() {
    this.touches++;
    this.state = 'escape';
    this.speed = 4.2;
    const n = this.pts.length;
    let best = this.holes[0], bs = 1e9, bdir = 1;
    for (const h of this.holes)
      for (const dir of [1, -1]) {
        const steps = ((((h.gate - this.at) * dir) % n) + n) % n;
        if (steps < bs) (bs = steps), (best = h), (bdir = dir);
      }
    this.queue.length = 0;
    let i = this.at;
    for (let k = 0; k < bs; k++) {
      i = (i + bdir + n) % n;
      this.queue.push(this.pts[i]);
    }
    this.queue.push(best.p);
  }
  update(dt: number, onTouch: (m: Mouse) => void) {
    const root = this.model.root;
    if (!this.enabled) {
      root.visible = false;
      return;
    }
    const cb = ctx.cat.body;
    const dc = Math.hypot(cb.x - this.x, cb.z - this.z);
    const sameLevel = Math.abs(cb.y - this.y) < 0.6;
    if (this.state === 'gone') {
      root.visible = false;
      this.t -= dt;
      if (this.t <= 0 && dc > 4) {
        // peeks back out of a hole
        const h = pick(this.holes);
        this.x = h.p.x;
        this.z = h.p.z;
        this.at = h.gate;
        this.queue = [this.pts[h.gate]];
        this.state = 'roam';
        this.speed = 1;
      }
      return;
    }
    root.visible = true;
    if (sameLevel && dc < 0.5 && this.state !== 'escape') onTouch(this);
    else if (sameLevel && dc < 2.5 && (this.state === 'roam' || this.state === 'pause')) {
      this.state = 'flee';
      this.flees++;
      this.speed = 3.4;
      this.maxSpeed = Math.max(this.maxSpeed, this.speed);
      this.queue = [this.away(cb.x, cb.z)];
    }
    if (this.state === 'pause') {
      this.t -= dt;
      this.model.update(dt, 0);
      if (this.t <= 0) this.state = 'roam';
      this.sync();
      return;
    }
    if (!this.queue.length) {
      if (this.state === 'escape') {
        this.state = 'gone';
        this.t = 30;
        root.visible = false;
        return;
      }
      if (this.state === 'flee') {
        if (dc < 3) this.queue.push(this.away(cb.x, cb.z));
        else this.state = 'roam';
      }
      if (this.state === 'roam') {
        this.speed = 1;
        this.queue.push(this.pts[this.next(Math.random() < 0.75 ? 1 : -1)]);
      }
    }
    const t = this.queue[0];
    const dx = t.x - this.x, dz = t.z - this.z, d = Math.hypot(dx, dz);
    const step = this.speed * dt;
    if (d <= step) {
      this.x = t.x;
      this.z = t.z;
      this.queue.shift();
      const idx = this.pts.indexOf(t);
      if (idx >= 0) this.at = idx;
      if (this.state === 'roam' && !this.queue.length && Math.random() < 0.5) {
        this.state = 'pause';
        this.t = rand(0.6, 2.2);
      }
    } else {
      this.x += (dx / d) * step;
      this.z += (dz / d) * step;
      const ty = Math.atan2(dx, dz);
      this.yaw = Math.abs(angleDiff(this.yaw, ty)) > 2.5 ? ty : angleLerp(this.yaw, ty, 1 - Math.exp(-18 * dt));
    }
    this.model.update(dt, this.speed);
    this.sync();
  }
  private sync() {
    const r = this.model.root;
    r.position.set(this.x, this.y, this.z);
    r.rotation.y = this.yaw;
  }
}
