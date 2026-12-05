// Ayam Goreng Mas Pur, restaurant: Mas Pur (counter), the cook, customers coming and going, ojol pickups, chair scratching, chicken stealing (etalase + kitchen tray), sambal, begging customers, lorong bin, shoo-out, menu bought with fish.
// Scenery + colliders: world/maspur/build.ts (ctx.world.maspur). Wired in main.ts (update), day.ts (reset).
//
// - Mas Pur (Human 'maspur') works behind the counter on every day type; he serves customers (point pose),
//   calls out his chicken and shoos the cat out to the terrace when he SEES it inside the restaurant.
//   The counter front is the polite "customer spot" (no chase there unless the cat is up to something).
// - the cook (Human 'koki') fries at the fryer; every 60-90 s he takes the trash out to the lorong bin
//   (sneaky window for the kitchen tray). Sees the cat in the kitchen: shoos it out the back door.
// - customers (pool of 7) + an ojol: Gang B → front door → queue → pay → take away or sit + eat 40-70 s.
//   Seated customers love the cat (never chase); 'Minta' next to one: 50% they share a small piece.
// - mischief (area 'maspur'): cakar_kursi, curi_ayam, ayam_dapur, sambal, minta_ayam, tong_lorong.
// - API for game/maspur/shop.ts: customerCat(sec), serveCat(item, done), masPurNear(), say(pair), customers.
// Performance: the logic only runs while the cat is within ~45 m of the restaurant (people stay visible, frozen).
import * as THREE from 'three';
import { ctx, rand, pick, angleLerp } from '../../ctx';
import { Human } from '../../entities/npc';
import type { HumanPose } from '../../entities/humanModel';
import { buildBlocky, poseBlocky, type Outfit, type BlockyNodes } from '../../entities/blocky';
import { buildParkedMotor } from '../../entities/vehicles';
import { L, type Pair } from '../../i18n';
import { sfx } from '../../audio';
import { writeSave } from '../../save';
import { doMischief, carry, CARRY_HOOKS } from '../mischief';
import { pieceMesh, mealMesh, sambalMesh, splatMesh, chairMesh, bagMesh, trashBagMesh, fishBoneMesh, trashMesh, counterTrayMesh, tinMesh, stoolMesh, etalaseMesh, plateMesh, type PieceKind } from './restoProps';
import type { AABB } from '../../world/builder';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const LINES = {
  mpIdle: [P('Ayam goreng, ayam goreng! Kriuk!', 'Fried chicken, fried chicken! Crunchy!'), P('Paha, dada, sayap... semua ada!', 'Drumstick, breast, wings... we have it all!'), P('Monggo, mampir! Masih anget!', 'Come on in! Still warm!'), P('Kriuknya kedengeran sampai jalan raya!', 'You can hear the crunch from the main road!')],
  mpSee: [P('Eh, kucing dilarang masuk!', 'Hey, no cats allowed!')],
  mpChase: [P('Hush! Hush! Keluar dulu, pus!', 'Shoo! Shoo! Out you go, kitty!'), P('Ayo, ayo, keluar!', 'Come on, out!')],
  mpShoo: [P('Nah, main di luar dulu ya, pus!', 'There, play outside for now, kitty!'), P('Di teras aja ya. Kucing dilarang masuk!', 'Stay on the terrace. No cats inside!')],
  mpGone: [P('Huh, cepet banget kucingnya...', 'Huh, that cat is fast...'), P('Awas ya, jangan masuk lagi!', "Don't come in again!")],
  mpPolite: [P('Oh, mau beli? Boleh, boleh. Tunggu di situ ya.', 'Oh, buying something? Sure. Wait right there.'), P('Hehe, pelanggan berbulu. Sini, sini.', 'Hehe, a furry customer. Over here.')],
  mpServe: [P('Siap! Ditunggu ya.', 'Coming right up!'), P('Siap, Mas! Kriuk spesial.', 'Sure! Extra crunchy.'), P('Oke, Bu! Sebentar ya.', 'Okay! Just a moment.')],
  mpCat: [P('Nih, buat pelanggan kecilku. Selamat makan!', 'Here, for my little customer. Enjoy!'), P('Silakan, pus! Masih anget.', 'There you go, kitty! Still warm.')],
  mpRefill: [P('Ayam baru mateng! Kriuk!', 'Fresh chicken, just fried! Crunchy!')],
  mpOjol: [P('Pesanan ojol siap! Hati-hati di jalan, Mas!', 'Delivery order ready! Ride safe!')],
  look: [P('Hm? Suara apa itu?', 'Hm? What was that?')],
  kkIdle: [P('Minyaknya udah panas...', 'The oil is hot now...'), P('Sreeeng! Ayam masuk!', 'Sizzle! In goes the chicken!'), P('Hmm hmm hmm~', 'Hmm hmm hmm~')],
  kkTrash: [P('Buang sampah dulu...', 'Taking the trash out...')],
  kkBack: [P('Nah, beres.', 'There, done.')],
  kkSee: [P('Heh! Kucing di dapur!', 'Hey! A cat in the kitchen!')],
  kkShoo: [P('Keluar lewat belakang, pus! Dapur bukan tempat main.', "Out the back, kitty! The kitchen isn't a playground.")],
  kkBin: [P('Aduh, tongnya berantakan lagi!', 'Oh no, the bin is a mess again!'), P('Siapa yang bongkar tong sampah?', 'Who knocked over the bin?')],
  order: [P('Paha satu, Mas!', 'One drumstick, please!'), P('Dada dua ya, Mas!', 'Two breasts, please!'), P('Paket keluarga satu!', 'One family pack!'), P('Sayap tiga, Mas! Pedes ya.', 'Three wings please! Spicy.'), P('Paha sama es teh, Mas!', 'Drumstick and iced tea, please!')],
  cute: [P('Ih lucu!', 'Aww, cute!'), P('Pus, mau?', 'Kitty, want some?'), P('Eh, ada kucing! Gemes!', 'Oh, a kitty! So cute!')],
  give: [P('Nih, sedikit ya!', 'Here, just a little!'), P('Ya udah, nih. Jangan bilang Mas Pur ya!', "Alright, here. Don't tell Mas Pur!")],
  refuse: [P('Eh, ini punyaku, pus... hehe.', 'Hey, this is mine, kitty... hehe.'), P('Nanti ya, pus. Aku lapar banget.', "Later, kitty. I'm so hungry."), P('Hihi, jangan melas gitu dong!', "Hehe, don't give me those eyes!")],
  ojolWait: [P('Ambil pesanan, Mas! Atas nama Bu Rina.', 'Picking up an order! For Ms Rina.'), P('Pesanan online, Mas!', 'Online order!')],
  ojolThanks: [P('Makasih, Mas! Gas!', 'Thanks! Off I go!')],
  meet: [P('Aku Mas Pur. Ayam goreng paling kriuk se-kecamatan! Kucing dilarang masuk... kecuali bawa ikan, hehe.', "I'm Mas Pur. The crunchiest fried chicken in the district! No cats allowed... unless you bring fish, hehe.")],
};

// Mas Pur + the cook (approved mockup outfits)
const MASPUR: Outfit = { skin: 0xc68a5c, top: 'kaos', topC: 0xd32f2f, long: false, bottom: 'celana', botC: 0x37474f, head: 'topi', headC: 0xffc107, shoes: 0x212121, apron: 0xfafafa, mustache: true };
const KOKI: Outfit = { skin: 0xa86f45, top: 'kaos', topC: 0xfafafa, long: true, bottom: 'celana', botC: 0x4e342e, head: 'peci', hair: 0x1b1410, shoes: 0x6d4c41, towel: true, apron: 0xd32f2f };
// customers (mockup buyers + diners; kerudung = long sleeves + long bottom)
const CUSTOMERS: Outfit[] = [
  { skin: 0xd9a066, top: 'tunik', topC: 0x7e57c2, long: true, bottom: 'celana', botC: 0x263238, head: 'bergo', headC: 0x26a69a, shoes: 0x5d4037, prop: 'tas' },
  { skin: 0xb87a4b, top: 'koko', topC: 0x90caf9, topC2: 0xfafafa, long: true, bottom: 'celana', botC: 0x37474f, head: 'pendek', hair: 0x1b1410, shoes: 0x222222 },
  { skin: 0xc68e5f, top: 'kaos', topC: 0x1565c0, long: false, bottom: 'celana', botC: 0x3e2723, head: 'pendek', hair: 0x1b1410, shoes: 0x222222, mustache: true },
  { skin: 0xd9a066, top: 'gamis', topC: 0xf48fb1, long: true, bottom: 'gamis', botC: 0xf48fb1, head: 'pashmina', headC: 0xad1457, shoes: 0x5d4037 },
  { skin: 0xb87a4b, top: 'seragam', topC: 0xfafafa, long: false, bottom: 'celana', botC: 0x9e9e9e, head: 'pendek', hair: 0x1b1410, shoes: 0x212121 },
  { skin: 0xc68a5c, top: 'seragam', topC: 0xfafafa, long: true, bottom: 'kain', botC: 0x9e9e9e, head: 'bergo', headC: 0xfafafa, shoes: 0x212121 },
  { skin: 0xa86f45, top: 'kaos', topC: 0xef6c00, long: true, bottom: 'celana', botC: 0x455a64, head: 'topiPet', headC: 0x37474f, shoes: 0x3e2723 },
];
const UMB = [0xe53935, 0x1e88e5, 0xfdd835, 0x8e24aa, 0x43a047, 0xff7043, 0x00897b];
const OJOL: Outfit = { skin: 0xb07444, top: 'rompi', topC: 0x2e7d32, topC2: 0x212121, long: true, bottom: 'celana', botC: 0x212121, head: 'helm', headC: 0x2e7d32, shoes: 0x111111 };

/** restaurant centre (performance radius) */
const CX = 116, CZ = 42, NEAR = 45;
/** queue spots in front of the counter (first = paying) */
const QSPOT = [V(114.6, 0.15, 41.0), V(114.6, 0.15, 42.05), V(113.6, 0.15, 42.9)];
/** where Mas Pur stands behind the counter (the first one is his home: pts.counterIn) */
const MP_SPOTS = [V(115.0, 0.15, 38.7), V(118.6, 0.15, 38.7), V(112.6, 0.15, 38.7), V(120.6, 0.15, 38.7)];
/** dining-room walkways: aisles between the table columns (x) and corridors between the rows (z) */
const AISLE = [108.8, 113.6, 118.4, 123.1];
/** counter-top tray of chicken next to the glass display (curi_ayam) */
const CTRAY = V(118.0, 1.06, 39.9);
/** the green lorong bin (tong_lorong) */
const BIN = V(113.65, 0.06, 21.6);
/** ojol: rides in along Gang B, parks at the kerb in front of the terrace */
const OJOL_Z = 54.3, OJOL_X = 121.6;
/** set false to keep the roof/plafon always visible (camera check: see test/maspur-resto.mjs) */
const HIDE_ROOF_INSIDE = true;

type Mode = 'work' | 'look' | 'alert' | 'chase' | 'shoo' | 'return' | 'serve' | 'trash';

interface Actor {
  h: Human;
  route: THREE.Vector3[];
  speed: number;
  then: (() => void) | null;
  waitT: number;
  waitCb: (() => void) | null;
}
interface Staff extends Actor {
  mode: Mode;
  modeT: number;
  cool: number;
  checkT: number;
  post: THREE.Vector3;
  postYaw: number;
  lineT: number;
  trashT: number;
}
interface Chair {
  k: number;
  x: number;
  z: number;
  face: number;
  t: number;
}
interface Cust extends Actor {
  i: number;
  st: 'off' | 'arrive' | 'queue' | 'pay' | 'takeaway' | 'toSeat' | 'eat' | 'exit';
  stT: number;
  qn: number;
  side: number; // spawn side: -1 west (main road), +1 east
  chair: Chair | null;
  seat: THREE.Group | null;
  seatN: BlockyNodes | null;
  meal: THREE.Mesh | null;
  bag: THREE.Mesh | null;
  eatT: number;
  begCd: number;
  cuteCd: number;
}
interface Tween {
  t: number;
  dur: number;
  fn: (k: number) => void;
  done?: () => void;
}
interface Sambal {
  obj: THREE.Mesh;
  home: THREE.Vector3;
  down: boolean;
  t: number;
  splat: THREE.Mesh;
}

export class Resto {
  masPur: Staff;
  koki: Staff;
  cust: Cust[] = [];
  ojol: Actor & { st: string; bag: THREE.Mesh | null };
  ojolBike: THREE.Group;
  /** module clock (game seconds) */
  t = 0;
  near = false;
  /** customerCat(sec): until this.t the cat is a paying customer (no chase) */
  custUntil = 0;
  /** chance a begged customer shares (tests may set 1) */
  begChance = 0.5;
  /** chance a paying customer eats in (tests may set 1) */
  seatChance = 0.62;
  /** chicken pieces on the counter tray (3) and on the kitchen cooling tray (6) */
  counterPieces: THREE.Mesh[] = [];
  trayPieces: THREE.Mesh[] = [];
  refillT = 0;
  trayRefillT = 0;
  spawnT = 4;
  ojolT = 30;
  qn = 0;
  /** used chairs (table index * 4 + chair index) */
  used = new Set<number>();
  /** chairs scratched today (overlay meshes) */
  scratched = new Map<number, THREE.Mesh>();
  sambal: Sambal[] = [];
  bin: THREE.Object3D;
  lid: THREE.Object3D;
  binCol: AABB;
  binDown = 0;
  trash: THREE.Mesh;
  bone: THREE.Mesh;
  ground: THREE.Mesh[] = [];
  tweens: Tween[] = [];
  glassCol: AABB;
  plate: THREE.Object3D | null = null;
  serving = false;
  lastMischief = -99;
  kokiBag: THREE.Mesh | null = null;
  /** tests: counters */
  stats = { trashRuns: 0, served: 0, seated: 0, shoo: 0, chase: 0, takeaway: 0, ojol: 0 };
  roofHidden = false;
  roofParts: THREE.Object3D[] = [];
  roofCols: AABB[] = [];
  private chaseGoal = new THREE.Vector3();
  private firstFrame = true;

  constructor() {
    const R = ctx.world.maspur;
    const pts = R.pts;
    const F = R.F;
    const resto = R.rects.resto;

    // ---- staff ----
    const mp = new Human('maspur', MASPUR, 'adult', pts.counterIn, { x0: resto.x0, z0: resto.z0, x1: resto.x1, z1: resto.z1 + 2 }, 0.9);
    mp.range = 11;
    mp.owns = ['ayam'];
    ctx.npcs.push(mp);
    this.masPur = this.staff(mp, pts.counterIn, 0);
    const kk = new Human('koki', KOKI, 'adult', pts.fryer, { x0: 104, z0: 19.6, x1: 128, z1: 39.2 }, 1.0);
    kk.range = 8;
    kk.owns = ['ayam'];
    ctx.npcs.push(kk);
    this.koki = this.staff(kk, pts.fryer, Math.PI);
    // ---- customers ----
    CUSTOMERS.forEach((o, i) => {
      const h = new Human('mp_c' + (i + 1), o, 'adult', V(97, 0.03, 55.2), { x0: 96, z0: 34, x1: 136, z1: 58 }, 1 + (i % 3) * 0.15);
      h.owns = [];
      h.active = false;
      ctx.npcs.push(h);
      this.cust.push({ ...this.actor(h), i, st: 'off', stT: 0, qn: 0, side: -1, chair: null, seat: null, seatN: null, meal: null, bag: null, eatT: 0, begCd: 0, cuteCd: 0 });
    });
    // ---- ojol + his green matic ----
    {
      const h = new Human('mp_ojol', OJOL, 'adult', V(97, 0.03, OJOL_Z), { x0: 96, z0: 46, x1: 136, z1: 58 }, 0.95);
      h.owns = [];
      h.active = false;
      ctx.npcs.push(h);
      this.ojol = { ...this.actor(h), st: 'off', bag: null };
      this.ojolBike = buildParkedMotor(0x2e7d32, 'matic').root;
      this.ojolBike.rotation.y = Math.PI / 2;
      this.ojolBike.visible = false;
      ctx.scene.add(this.ojolBike);
    }

    // ---- chicken: inside the glass display, a tray on the counter top, the kitchen cooling tray ----
    ctx.scene.add(etalaseMesh(R.etalase));
    const ct = counterTrayMesh();
    ct.position.copy(CTRAY);
    ctx.scene.add(ct);
    const kinds: PieceKind[] = ['paha', 'sayap', 'dada'];
    for (let i = 0; i < 3; i++) {
      const m = pieceMesh(kinds[i]);
      m.position.set(CTRAY.x - 0.32 + i * 0.32, CTRAY.y + 0.02, CTRAY.z + (i % 2 ? 0.05 : -0.05));
      m.rotation.y = i * 1.3;
      m.userData.home = m.position.clone();
      ctx.scene.add(m);
      this.counterPieces.push(m);
    }
    R.tray.forEach((p: THREE.Vector3, i: number) => {
      const m = pieceMesh(kinds[i % 3]);
      m.position.copy(p);
      m.rotation.y = i * 0.9;
      m.userData.home = p.clone();
      ctx.scene.add(m);
      this.trayPieces.push(m);
    });
    // ---- runtime colliders (one per platform, from the floor up) ----
    const phys = ctx.world.phys;
    const col = (minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, cam = false): AABB => {
      const a: AABB = { minX, minY, minZ, maxX, maxY, maxZ, cam };
      phys.add(a);
      return a;
    };
    // the counter top slab (1.06) is standable
    col(109.1, F, 39.4, 122.4, 1.06, 40.4);
    // the glass display is solid; staff look through it (staffSees)
    this.glassCol = col(110, F, 39.55, 117.2, 1.6, 40.25, true); // cam: the kitchen view never ends up behind the glass
    // kerupuk tin on the dining side of the counter: hop on it, then up onto the counter
    {
      const t = tinMesh(0.47);
      t.position.set(118.65, F, 40.64);
      ctx.scene.add(t);
      col(118.43, F, 40.46, 118.87, F + 0.51, 40.82);
    }
    // dingklik (low stool) next to the kitchen cooling tray: stool 0.65 → tray 0.85 is a plain step up
    {
      const s = stoolMesh(0.5);
      s.position.set(112.0, F, 37.55);
      ctx.scene.add(s);
      col(111.79, F, 37.34, 112.21, F + 0.5, 37.76);
    }
    // ---- sambal bottles on 4 tables ----
    for (const ti of [1, 4, 6, 9]) {
      const tb = R.tables[ti];
      const home = V(tb.x + 0.42, 0.782, tb.z + 0.06);
      const obj = sambalMesh();
      obj.position.copy(home);
      const splat = splatMesh();
      splat.visible = false;
      ctx.scene.add(obj, splat);
      this.sambal.push({ obj, home, down: false, t: 0, splat });
    }
    // ---- the lorong bin (its own meshes in world/maspur/build.ts) ----
    this.bin = R.group.getObjectByName('tongLorong')!;
    this.lid = R.group.getObjectByName('tongLorongLid')!;
    this.binCol = col(BIN.x - 0.32, 0.06, BIN.z - 0.32, BIN.x + 0.32, 0.97, BIN.z + 0.32, true);
    this.trash = trashMesh();
    this.trash.visible = false;
    this.bone = fishBoneMesh();
    this.bone.visible = false;
    ctx.scene.add(this.trash, this.bone);
    // ---- roof pieces hidden while the cat is inside (camera) ----
    for (const n of ['restoPlafon', 'restoTL']) {
      const o = R.group.getObjectByName(n);
      if (o) this.roofParts.push(o);
    }
    this.roofParts.push(R.roof);
    for (const a of phys.list as AABB[]) if (a.cam && a.minY >= 3.95 && a.minY < 4.3 && a.minX >= 103.8 && a.maxX <= 128.2 && a.minZ >= 33.8 && a.maxZ <= 50.2) this.roofCols.push(a);

    // ---- the carried chicken ----
    CARRY_HOOKS['ayam'] = {
      edible: true,
      eat: () => ctx.album?.check(),
      drop: (obj, p, silent) => {
        if (silent) {
          // shooed / new day: the piece goes back where it came from
          this.returnPiece(obj as THREE.Mesh);
          return true;
        }
        ctx.scene.add(obj);
        obj.position.copy(p);
        obj.rotation.set(0, rand(0, 6), 0);
        obj.scale.setScalar(1);
        obj.visible = true;
        this.ground.push(obj as THREE.Mesh);
        sfx.thud(0.08);
        return true;
      },
    };

    this.registerInteract();
    this.reset();
  }

  actor(h: Human): Actor {
    return { h, route: [], speed: 1.6, then: null, waitT: 0, waitCb: null };
  }
  staff(h: Human, post: THREE.Vector3, postYaw: number): Staff {
    return { ...this.actor(h), mode: 'work', modeT: 0, cool: 0, checkT: 0, post: post.clone(), postYaw, lineT: rand(4, 10), trashT: 40 };
  }

  // ------------------------------------------------------------------ helpers
  get F(): number {
    return ctx.world.maspur.F;
  }
  get rects() {
    return ctx.world.maspur.rects;
  }
  inRect(r: { x0: number; z0: number; x1: number; z1: number }, x: number, z: number, m = 0) {
    return x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
  }
  catInResto() {
    const b = ctx.cat.body;
    return this.inRect(this.rects.resto, b.x, b.z) && b.y < 3.5;
  }
  catInKitchen() {
    const b = ctx.cat.body;
    return this.inRect(this.rects.dapur, b.x, b.z) && b.y < 3.5;
  }
  carryingAyam() {
    return ctx.cat.carrying?.id === 'ayam';
  }
  /** the cat waits at the counter front on the floor like a customer */
  catAtCounter() {
    const b = ctx.cat.body;
    const co = ctx.world.maspur.pts.counterOut;
    return Math.hypot(b.x - co.x, b.z - co.z) < 2.6 && b.z > 40.4 && b.y < this.F + 0.4;
  }
  /** a well-behaved customer right now? */
  catPolite() {
    if (this.t < this.custUntil) return true;
    if (this.carryingAyam()) return false;
    if (ctx.time - ctx.cat.lastMischiefT < 5) return false;
    return this.catAtCounter();
  }
  /** staff sight: the glass display doesn't block the view */
  staffSees(s: Staff) {
    const b = ctx.cat.body;
    this.glassCol.off = true;
    const ok = s.h.canSee(b.x, b.y, b.z);
    this.glassCol.off = false;
    return ok;
  }
  /** walk an actor along a route (Human 'script' goals), then call `then` */
  go(a: Actor, route: THREE.Vector3[], speed = 1.6, then: (() => void) | null = null) {
    a.route = route.map((p) => p.clone());
    a.speed = speed * (ctx.weather === 'hujan' ? 0.85 : 1);
    a.then = then;
    a.waitCb = null;
    a.h.state = 'script';
    a.h.goal = null;
    a.h.goalCb = null;
    a.h.resetNav();
  }
  wait(a: Actor, t: number, cb: () => void) {
    a.waitT = t;
    a.waitCb = cb;
  }
  /** advance an actor's route / wait */
  step(a: Actor, dt: number) {
    const h = a.h;
    if (h.goal) return;
    if (a.route.length) {
      h.goal = a.route.shift()!;
      h.goalSpeed = a.speed;
      h.goalCb = null;
      return;
    }
    if (a.then) {
      const f = a.then;
      a.then = null;
      f();
      return;
    }
    if (a.waitCb) {
      a.waitT -= dt;
      if (a.waitT <= 0) {
        const f = a.waitCb;
        a.waitCb = null;
        f();
      }
    }
  }
  moving(a: Actor) {
    return !!a.h.goal || a.route.length > 0;
  }
  face(h: Human, yaw: number, dt: number, k = 6) {
    h.yaw = angleLerp(h.yaw, yaw, 1 - Math.exp(-k * dt));
  }
  faceTo(h: Human, x: number, z: number, dt: number, k = 6) {
    this.face(h, Math.atan2(x - h.body.x, z - h.body.z), dt, k);
  }
  place(h: Human, p: THREE.Vector3, yaw = 0) {
    h.body.x = p.x;
    h.body.y = p.y;
    h.body.z = p.z;
    h.body.vx = h.body.vy = h.body.vz = 0;
    h.yaw = yaw;
    h.goal = null;
    h.goalCb = null;
    h.state = 'script';
    h.pose = 'idle';
    h.jumpY = 0;
    h.resetNav();
    h.sync();
  }
  holdIn(h: Human, obj: THREE.Object3D | null) {
    if (!obj) return;
    h.model.holdSlot.add(obj);
    obj.position.set(0, -0.35, 0.1);
    obj.rotation.set(0, 0, 0);
    obj.scale.setScalar(1 / h.model.inner.scale.x);
    obj.visible = true;
  }
  tween(dur: number, fn: (k: number) => void, done?: () => void) {
    this.tweens.push({ t: 0, dur, fn, done });
  }
  /** nearest dining aisle (x) to a point */
  aisle(x: number) {
    let best = AISLE[0];
    for (const a of AISLE) if (Math.abs(a - x) < Math.abs(best - x)) best = a;
    return best;
  }
  /** the corridor (z) behind a chair (between the rows) */
  corridor(ch: Chair) {
    const tb = ctx.world.maspur.tables[ch.t];
    if (ch.face > 0) return tb.z < 45 ? 41.3 : 45.2;
    return tb.z < 45 ? 45.2 : 49.0;
  }

  // ------------------------------------------------------------------ public API (SHOP)
  /** the cat is buying: no chasing for `sec` seconds */
  customerCat(sec = 20) {
    this.custUntil = Math.max(this.custUntil, this.t + sec);
    for (const s of [this.masPur, this.koki]) if (s.mode === 'alert' || s.mode === 'chase' || s.mode === 'look') this.backToPost(s);
  }
  /** Mas Pur serves the cat: a plate with the right pieces lands in front of it, the cat eats, then done() */
  serveCat(item: 'sayap' | 'paha' | 'dada' | 'paket', done?: () => void) {
    this.customerCat(30);
    const s = this.masPur;
    const h = s.h;
    const cat = ctx.cat;
    this.serving = true;
    s.mode = 'serve';
    s.modeT = 0;
    s.route = [];
    s.then = null;
    h.goal = null;
    h.pose = 'point';
    h.say(pick(LINES.mpCat), 2.4);
    ctx.after(0.9, () => {
      const b = cat.body;
      const pl = new THREE.Group();
      pl.add(plateMesh());
      const n = item === 'paket' ? 5 : item === 'sayap' ? 2 : 1;
      const k: PieceKind = item === 'sayap' ? 'sayap' : item === 'dada' ? 'dada' : 'paha';
      const mix: PieceKind[] = ['paha', 'dada', 'sayap', 'paha', 'sayap'];
      for (let i = 0; i < n; i++) {
        const pc = pieceMesh(item === 'paket' ? mix[i] : k);
        const a = (i / n) * Math.PI * 2;
        const r = n > 1 ? 0.08 : 0;
        pc.position.set(Math.cos(a) * r, 0.03 + (i > 2 ? 0.05 : 0), Math.sin(a) * r);
        pc.rotation.y = a;
        pc.scale.setScalar(0.85);
        pl.add(pc);
      }
      if (item === 'paket') {
        const rice = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }));
        rice.position.set(-0.12, 0.06, 0.1);
        rice.scale.set(1, 0.7, 1);
        pl.add(rice);
      }
      const fx = Math.sin(cat.yaw), fz = Math.cos(cat.yaw);
      const gy = ctx.world.phys.groundAt(b.x + fx * 0.42, b.z + fz * 0.42, 0.05, b.y + 0.3);
      pl.position.set(b.x + fx * 0.42, gy > -10 ? gy : b.y, b.z + fz * 0.42);
      pl.rotation.y = cat.yaw;
      ctx.scene.add(pl);
      this.plate?.parent?.remove(this.plate);
      this.plate = pl;
      sfx.pop();
      sfx.eat();
      ctx.quests?.onEvent('eat');
      const fin = () => {
        pl.parent?.remove(pl);
        if (this.plate === pl) this.plate = null;
        this.stats.served++;
        this.serving = false;
        done?.();
      };
      if (cat.state === 'free' || cat.state === 'act') cat.doAction('eat', item === 'paket' ? 2.2 : 1.3, fin);
      else ctx.after(1.3, fin);
      ctx.after(1.2, () => {
        if (s.mode === 'serve') this.backToPost(s);
      });
    });
  }
  /** cat close to the counter front and Mas Pur calm (SHOP's 'Beli') */
  masPurNear() {
    const b = ctx.cat.body;
    const co = ctx.world.maspur.pts.counterOut;
    const m = this.masPur.mode;
    return Math.hypot(b.x - co.x, b.z - co.z) < 2.2 && Math.abs(b.y - co.y) < 0.8 && (m === 'work' || m === 'serve' || m === 'look' || m === 'return');
  }
  /** Mas Pur says something (speech bubble) */
  say(p: Pair | Pair[]) {
    this.masPur.h.say(p, 2.8);
  }
  /** customers seated and eating right now (traktir) */
  get customers(): Human[] {
    return this.cust.filter((c) => c.st === 'eat').map((c) => c.h);
  }

  // ------------------------------------------------------------------ day reset
  reset() {
    this.custUntil = 0;
    this.serving = false;
    this.plate?.parent?.remove(this.plate);
    this.plate = null;
    this.tweens.length = 0;
    this.lastMischief = ctx.cat?.lastMischiefT ?? -99;
    for (const s of [this.masPur, this.koki]) {
      s.mode = 'work';
      s.modeT = 0;
      s.cool = 0;
      s.route = [];
      s.then = null;
      s.waitCb = null;
      s.h.active = true;
      this.place(s.h, s.post, s.postYaw);
      s.h.model.setMouth('smile');
    }
    this.koki.trashT = rand(25, 45);
    this.kokiBag?.parent?.remove(this.kokiBag);
    // chicken back on the trays
    for (const m of [...this.counterPieces, ...this.trayPieces]) {
      if (ctx.cat?.carrying?.obj === m) continue;
      ctx.scene.add(m);
      m.position.copy(m.userData.home);
      m.scale.setScalar(1);
      m.visible = true;
    }
    for (const g of this.ground) g.parent?.remove(g);
    this.ground.length = 0;
    this.refillT = this.trayRefillT = 0;
    for (const m of this.scratched.values()) m.parent?.remove(m);
    this.scratched.clear();
    for (const s of this.sambal) this.sambalUp(s);
    this.binUp();
    for (const c of this.cust) this.custOff(c);
    this.used.clear();
    this.ojolOff();
    this.ojolT = rand(20, 50);
    this.spawnT = rand(3, 8);
    // a few people are already eating (seated on the first frame, once today's weather is known)
    this.firstFrame = true;
  }

  // ------------------------------------------------------------------ interactables
  registerInteract() {
    const I = ctx.interact;
    const R = ctx.world.maspur;
    const F = R.F;
    const free = () => !ctx.cat.carrying;
    // first meeting with Mas Pur at the counter front
    I.add({
      id: 'maspur_talk',
      label: 'a_talk',
      icon: '💬',
      pos: R.pts.counterOut,
      r: 1.6,
      yTol: 0.8,
      priority: 0.6,
      enabled: () => !ctx.save.maspur.met && free() && this.masPur.h.active && (this.masPur.mode === 'work' || this.masPur.mode === 'look' || this.masPur.mode === 'return'),
      act: () => this.meet(),
    });
    // cakar_kursi: any free dining chair
    const chairPos = new THREE.Vector3(0, F, 0);
    let chairIdx = -1;
    I.add({
      id: 'mp_kursi',
      mischief: 'cakar_kursi',
      label: 'a_scratch',
      icon: '🐾',
      pos: chairPos,
      r: 0.8,
      priority: 0.1,
      dist: () => {
        const b = ctx.cat.body;
        if (b.x < 104 || b.x > 128 || b.z < 40.5 || b.z > 50 || b.y > F + 0.4) return 99;
        let best = 99;
        R.tables.forEach((tb: any, ti: number) => {
          if (Math.abs(tb.x - b.x) > 2 || Math.abs(tb.z - b.z) > 2) return;
          tb.chairs.forEach((c: any, ci: number) => {
            const k = ti * 4 + ci;
            if (this.used.has(k) || this.scratched.has(k)) return;
            const d = Math.hypot(c.x - b.x, c.z - b.z);
            if (d < best) {
              best = d;
              chairIdx = k;
              chairPos.set(c.x, F, c.z);
            }
          });
        });
        return best;
      },
      enabled: () => free(),
      act: () => this.scratchChair(chairIdx),
    });
    // curi_ayam: the tray on the counter top next to the glass display (jump up on the counter)
    I.add({
      id: 'mp_etalase',
      mischief: 'curi_ayam',
      label: 'a_grab',
      icon: '🍗',
      pos: CTRAY,
      r: 0.9,
      yTol: 0.45,
      enabled: () => free() && this.counterPieces.some((m) => this.pieceHome(m)),
      act: () => this.steal(this.counterPieces, 'curi_ayam'),
    });
    // ayam_dapur: the kitchen cooling tray (stool → tray)
    I.add({
      id: 'mp_tray',
      mischief: 'ayam_dapur',
      label: 'a_grab',
      icon: '🍗',
      pos: V(111.75, 0.89, 36.7),
      r: 1.2,
      yTol: 0.35,
      enabled: () => free() && this.trayPieces.some((m) => this.pieceHome(m)),
      act: () => this.steal(this.trayPieces, 'ayam_dapur'),
    });
    // sambal bottles (from the floor next to the table or from the table top)
    this.sambal.forEach((s, i) => {
      I.add({
        id: 'mp_sambal' + i,
        mischief: 'sambal',
        label: 'a_push',
        icon: '🌶️',
        pos: V(s.home.x, F, s.home.z),
        r: 0.95,
        yTol: 0.75,
        enabled: () => free() && !s.down,
        act: () => this.knockSambal(s),
      });
    });
    // minta_ayam: next to a seated, eating customer
    const begPos = new THREE.Vector3();
    let begC: Cust | null = null;
    I.add({
      id: 'mp_minta',
      mischief: 'minta_ayam',
      label: 'a_beg',
      icon: '😻',
      pos: begPos,
      r: 1.35,
      priority: 0.2,
      dist: () => {
        const b = ctx.cat.body;
        if (b.x < 104 || b.x > 128 || b.z < 40.5 || b.z > 50 || b.y > F + 0.4) return 99;
        let best = 99;
        for (const c of this.cust) {
          if (c.st !== 'eat' || c.begCd > 0 || !c.chair) continue;
          const d = Math.hypot(c.chair.x - b.x, c.chair.z - b.z);
          if (d < best) {
            best = d;
            begC = c;
            begPos.set(c.chair.x, F, c.chair.z);
          }
        }
        return best;
      },
      enabled: () => free(),
      act: () => begC && this.beg(begC),
    });
    // tong_lorong
    I.add({
      id: 'mp_tong',
      mischief: 'tong_lorong',
      label: 'a_push',
      icon: '🗑️',
      pos: BIN,
      r: 1.0,
      yTol: 0.6,
      enabled: () => free() && this.binDown <= 0,
      act: () => this.knockBin(),
    });
    // the fish bone from the bin
    I.add({
      id: 'mp_tulang',
      label: 'a_eat',
      icon: '🐟',
      pos: this.bone.position,
      r: 0.8,
      yTol: 0.6,
      priority: 0.3,
      enabled: () => free() && this.bone.visible,
      act: () => {
        sfx.eat();
        ctx.quests?.onEvent('eat');
        ctx.cat.doAction('eat', 1.1, () => {
          this.bone.visible = false;
          ctx.fx.hearts(ctx.cat.body.x, ctx.cat.body.y + 0.7, ctx.cat.body.z, 3);
          sfx.purr();
        });
      },
    });
    // a dropped chicken piece on the floor: pick it up again
    const gp = new THREE.Vector3();
    let gi = -1;
    I.add({
      id: 'mp_ayam_lantai',
      label: 'a_take',
      icon: '🍗',
      pos: gp,
      r: 0.7,
      priority: 0.2,
      dist: () => {
        if (!this.ground.length) return 99;
        const b = ctx.cat.body;
        let best = 99;
        this.ground.forEach((m, i) => {
          if (Math.abs(m.position.y - b.y) > 0.6) return;
          const d = Math.hypot(m.position.x - b.x, m.position.z - b.z);
          if (d < best) (best = d), (gi = i), gp.copy(m.position);
        });
        return best;
      },
      enabled: () => free(),
      act: () => {
        const m = this.ground.splice(gi, 1)[0];
        if (m) carry('ayam', m, Math.PI / 2, 0.9);
      },
    });
  }

  meet() {
    const h = this.masPur.h;
    const b = ctx.cat.body;
    h.yaw = Math.atan2(b.x - h.body.x, b.z - h.body.z);
    h.model.setMouth('grin');
    this.customerCat(15);
    ctx.ui.dialog(LINES.meet.map((l) => ({ who: 'Mas Pur', text: L(l), face: 'maspur' })), () => {
      ctx.save.maspur.met = true;
      h.model.setMouth('smile');
      writeSave(ctx.save);
      ctx.album?.check();
    });
  }

  scratchChair(k: number) {
    if (k < 0) return;
    const R = ctx.world.maspur;
    const tb = R.tables[Math.floor(k / 4)];
    const c = tb.chairs[k % 4];
    const cat = ctx.cat;
    cat.yaw = Math.atan2(c.x - cat.body.x, c.z - cat.body.z);
    sfx.scratch();
    cat.doAction('scratch', 1.0, () => {
      const m = chairMesh(tb.z > 45 ? 0xd32f2f : 0xff7043);
      m.position.set(c.x, 0.002, c.z);
      m.rotation.y = c.face > 0 ? 0 : Math.PI;
      m.scale.setScalar(1.03);
      ctx.scene.add(m);
      this.scratched.set(k, m);
      this.tween(0.9, (t) => {
        m.rotation.z = Math.sin(t * 22) * 0.09 * (1 - t);
        m.rotation.x = Math.cos(t * 18) * 0.05 * (1 - t);
      });
      ctx.fx.burst(c.x, 0.65, c.z, 0xffd1c4, 14, { speed: 1.3, up: 1.6, size: 0.05, g: 3, life: 1.4, floor: this.F });
      doMischief('cakar_kursi');
    });
  }

  steal(list: THREE.Mesh[], id: 'curi_ayam' | 'ayam_dapur') {
    const m = list.find((x) => this.pieceHome(x));
    if (!m) return;
    const cat = ctx.cat;
    cat.yaw = Math.atan2(m.position.x - cat.body.x, m.position.z - cat.body.z);
    cat.doAction('paw', 0.35);
    ctx.after(0.25, () => {
      if (ctx.cat.carrying) return;
      carry('ayam', m, Math.PI / 2, 0.9);
      const mp = ctx.save.maspur;
      mp.stolen++;
      if (mp.lastStealDay !== ctx.save.day) {
        mp.lastStealDay = ctx.save.day;
        mp.stolenDays++;
      }
      doMischief(id);
      ctx.album?.check();
    });
  }
  /** a carried piece goes back to its tray (gifts from customers just vanish) */
  returnPiece(obj: THREE.Mesh) {
    ctx.scene.add(obj);
    obj.scale.setScalar(1);
    obj.rotation.set(0, rand(0, 6), 0);
    if (obj.userData.home) {
      obj.position.copy(obj.userData.home);
      obj.visible = true;
    } else obj.visible = false;
  }

  knockSambal(s: Sambal) {
    const cat = ctx.cat;
    cat.yaw = Math.atan2(s.home.x - cat.body.x, s.home.z - cat.body.z);
    cat.doAction('paw', 0.35);
    s.down = true;
    s.t = 40;
    const dx = Math.sign(s.home.x - cat.body.x) || 1;
    const F = this.F;
    const fromX = s.home.x, fromZ = s.home.z;
    const toX = fromX + dx * 0.6, toZ = fromZ + 0.15;
    sfx.tone(520, 0.07, 'square', 0.1, 0, 300);
    // tip over, roll off the table edge, drop to the floor
    this.tween(0.9, (k) => {
      const o = s.obj;
      if (k < 0.3) {
        o.position.copy(s.home);
        o.rotation.set(0, 0, -dx * (k / 0.3) * Math.PI / 2);
      } else {
        const q = (k - 0.3) / 0.7;
        const y0 = s.home.y + 0.05, y1 = F + 0.05;
        o.position.set(fromX + (toX - fromX) * q, q < 0.4 ? y0 : y0 - (y0 - y1) * ((q - 0.4) / 0.6) ** 2, fromZ + (toZ - fromZ) * q);
        o.rotation.set(q * 8, 0, -dx * Math.PI / 2);
      }
    }, () => {
      sfx.thud(0.25);
      s.splat.position.set(toX, F + 0.006, toZ);
      s.splat.rotation.y = rand(0, 6);
      s.splat.visible = true;
      ctx.fx.burst(toX, F + 0.1, toZ, 0xc62828, 12, { speed: 1.4, up: 1.6, size: 0.05, life: 0.8, floor: F });
    });
    doMischief('sambal');
  }
  sambalUp(s: Sambal) {
    s.down = false;
    s.t = 0;
    s.obj.position.copy(s.home);
    s.obj.rotation.set(0, 0, 0);
    s.splat.visible = false;
  }

  beg(c: Cust) {
    const cat = ctx.cat;
    const h = c.h;
    const ch = c.chair!;
    cat.yaw = Math.atan2(ch.x - cat.body.x, ch.z - cat.body.z);
    cat.meow();
    cat.doAction('paw', 0.5);
    c.begCd = 20;
    ctx.after(0.7, () => {
      if (c.st !== 'eat') return;
      if (Math.random() < this.begChance) {
        h.say(pick(LINES.give), 2.2);
        const pc = pieceMesh('sayap');
        pc.scale.setScalar(0.7);
        const tb = ctx.world.maspur.tables[ch.t];
        const from = V(ch.x, 0.82, tb.z - ch.face * 0.2);
        pc.position.copy(from);
        ctx.scene.add(pc);
        sfx.swish();
        const b = cat.body;
        this.tween(0.5, (k) => {
          pc.position.set(from.x + (b.x - from.x) * k, from.y + (b.y + 0.3 - from.y) * k + Math.sin(k * Math.PI) * 0.5, from.z + (b.z - from.z) * k);
          pc.rotation.x = k * 6;
        }, () => {
          if (ctx.cat.carrying) {
            pc.parent?.remove(pc);
            return;
          }
          carry('ayam', pc, Math.PI / 2, 0.8);
          ctx.fx.hearts(h.body.x, h.body.y + 1.2, h.body.z, 2);
          doMischief('minta_ayam');
        });
      } else {
        h.say(pick(LINES.refuse), 2.2);
      }
    });
  }

  knockBin() {
    const cat = ctx.cat;
    cat.yaw = Math.atan2(BIN.x - cat.body.x, BIN.z - cat.body.z);
    cat.doAction('paw', 0.35);
    this.binDown = 60;
    this.binCol.off = true;
    sfx.thud(0.35);
    sfx.tone(300, 0.15, 'square', 0.1, 0, 120);
    // it always tips into the lorong (+x, away from the kos wall)
    const lidFrom = this.lid.position.clone();
    const lidTo = V(BIN.x + 1.2, 0.08, BIN.z + 1.0);
    this.tween(0.6, (k) => {
      this.bin.rotation.set(0, 0, -k * Math.PI / 2);
      this.bin.position.set(BIN.x, BIN.y + 0.3 * k, BIN.z);
      this.lid.position.set(lidFrom.x + (lidTo.x - lidFrom.x) * k, lidFrom.y + (lidTo.y - lidFrom.y) * k + Math.sin(k * Math.PI) * 0.9, lidFrom.z + (lidTo.z - lidFrom.z) * k);
      this.lid.rotation.set(k * 9.42, 0, k * 4);
    }, () => {
      sfx.rollThuds();
      this.lid.rotation.set(Math.PI, 0, 0.3);
      this.lid.position.y = 0.16;
      this.trash.visible = true;
      this.trash.position.set(BIN.x + 0.35, 0.065, BIN.z);
      this.bone.position.set(BIN.x + 1.0, 0.08, BIN.z - 0.5);
      this.bone.rotation.y = 0.6;
      this.bone.visible = true;
      ctx.fx.burst(BIN.x + 0.8, 0.3, BIN.z, 0xbdbdbd, 14, { speed: 1.5, up: 1.6, size: 0.06, life: 0.9, floor: 0.06 });
      if (ctx.camRig) ctx.camRig.shake = 0.15;
    });
    doMischief('tong_lorong');
    // the cook grumbles if he's around (lorong / back door)
    const k = this.koki.h;
    if (k.active && Math.hypot(k.body.x - BIN.x, k.body.z - BIN.z) < 15) ctx.after(0.8, () => k.say(pick(LINES.kkBin), 2.4));
  }
  binUp() {
    this.binDown = 0;
    this.binCol.off = false;
    this.bin.position.copy(BIN);
    this.bin.rotation.set(0, 0, 0);
    this.lid.position.set(BIN.x, 0.91, BIN.z);
    this.lid.rotation.set(0, 0, 0);
    this.trash.visible = false;
    this.bone.visible = false;
  }

  // ------------------------------------------------------------------ customers
  freeChair(): Chair | null {
    const R = ctx.world.maspur;
    const opts: number[] = [];
    R.tables.forEach((tb: any, ti: number) => tb.chairs.forEach((_: any, ci: number) => {
      const k = ti * 4 + ci;
      if (!this.used.has(k) && !this.scratched.has(k)) opts.push(k);
    }));
    if (!opts.length) return null;
    const k = pick(opts);
    const c = R.tables[Math.floor(k / 4)].chairs[k % 4];
    return { k, x: c.x, z: c.z, face: c.face, t: Math.floor(k / 4) };
  }
  custOff(c: Cust) {
    c.st = 'off';
    c.h.active = false;
    c.route = [];
    c.then = null;
    c.waitCb = null;
    c.h.goal = null;
    if (c.seat) c.seat.visible = false;
    if (c.meal) c.meal.visible = false;
    c.bag?.parent?.remove(c.bag);
    c.bag = null;
    if (c.chair) this.used.delete(c.chair.k);
    c.chair = null;
  }
  /** seat a free customer right away (start of the day; tests) */
  seatNow(): Cust | null {
    const c = this.cust.find((x) => x.st === 'off');
    const ch = this.freeChair();
    if (!c || !ch) return null;
    c.h.active = true;
    c.side = Math.random() < 0.6 ? -1 : 1;
    this.sit(c, ch);
    c.eatT = rand(20, 60);
    return c;
  }
  sit(c: Cust, ch: Chair) {
    const F = this.F;
    this.used.add(ch.k);
    c.chair = ch;
    c.st = 'eat';
    c.stT = 0;
    c.eatT = rand(40, 70);
    c.begCd = 0;
    c.cuteCd = rand(1, 4);
    c.route = [];
    c.then = null;
    this.place(c.h, V(ch.x, F + 0.47, ch.z), ch.face > 0 ? 0 : Math.PI);
    if (c.h.model.umbrella) c.h.model.umbrella.visible = false;
    if (!c.seat) {
      // seated proxy like the approved mockup's seated(): legs bent, facing the table
      const o = CUSTOMERS[c.i];
      const n = buildBlocky(o, true);
      poseBlocky(n, { legL: -1.4, legR: -1.4, spread: 0.12, armL: -1.0, armR: -1.35, armIn: 0.12, lean: 0.12 });
      const sc = 0.62;
      n.root.scale.setScalar(sc);
      n.root.position.y = -0.8 * sc;
      const g = new THREE.Group();
      g.add(n.root);
      g.traverse((m: any) => m.isMesh && (m.castShadow = false));
      ctx.scene.add(g);
      c.seat = g;
      c.seatN = n;
    }
    c.seat.position.set(ch.x, F + 0.47, ch.z);
    c.seat.rotation.y = ch.face > 0 ? 0 : Math.PI;
    c.seat.visible = true;
    if (!c.meal) {
      c.meal = mealMesh();
      ctx.scene.add(c.meal);
    }
    const tb = ctx.world.maspur.tables[ch.t];
    c.meal.position.set(ch.x, 0.782, tb.z - ch.face * 0.2);
    c.meal.rotation.y = ch.face > 0 ? 0 : Math.PI;
    c.meal.visible = true;
    c.h.model.root.visible = false;
    c.h.shadow.visible = false;
    this.stats.seated++;
  }
  stand(c: Cust) {
    const F = this.F;
    if (c.seat) c.seat.visible = false;
    if (c.meal) c.meal.visible = false;
    const ch = c.chair!;
    this.used.delete(ch.k);
    c.chair = null;
    const cz = this.corridor(ch);
    this.place(c.h, V(ch.x, F, ch.z - ch.face * 0.5), ch.face > 0 ? Math.PI : 0);
    c.st = 'exit';
    const ax = this.aisle(ch.x);
    this.go(c, [V(ch.x, F, cz), V(ax, F, cz), V(ax, F, 49.0), ...this.exitRoute(c)], 1.4, () => this.custOff(c));
  }
  exitRoute(c: Cust) {
    const pts = ctx.world.maspur.pts;
    return [pts.frontDoorIn, pts.frontDoorOut, V(116 + rand(-0.5, 0.5), 0.15, 52.4), V(c.side < 0 ? 97 : 134, 0.03, 55.2 + rand(-0.4, 0.4))];
  }
  spawnCustomer() {
    const c = this.cust.find((x) => x.st === 'off');
    if (!c) return;
    c.side = Math.random() < 0.6 ? -1 : 1;
    const pts = ctx.world.maspur.pts;
    c.h.active = true;
    this.place(c.h, V(c.side < 0 ? 97 : 134, 0.03, 55.0 + rand(-0.6, 0.6)), c.side < 0 ? Math.PI / 2 : -Math.PI / 2);
    c.st = 'arrive';
    c.stT = 0;
    this.go(c, [V(116 + rand(-0.4, 0.4), 0.15, 52.4), pts.frontDoorOut, pts.frontDoorIn, V(113.6, 0.15, 48.6), V(113.6, 0.15, 43.4)], 1.5, () => this.joinQueue(c));
  }
  queue(): Cust[] {
    return this.cust.filter((c) => c.st === 'queue' || c.st === 'pay').sort((a, b) => a.qn - b.qn);
  }
  joinQueue(c: Cust) {
    const n = this.queue().length;
    c.st = 'queue';
    c.qn = ++this.qn;
    this.go(c, [QSPOT[Math.min(n, QSPOT.length - 1)]], 1.3);
  }
  pay(c: Cust) {
    c.st = 'pay';
    c.stT = 0;
    c.h.say(pick(LINES.order), 2.2);
    const s = this.masPur;
    if (s.mode === 'work' || s.mode === 'look' || s.mode === 'return') {
      s.mode = 'serve';
      s.modeT = 0;
      s.route = [];
      s.then = null;
      s.h.goal = null;
      ctx.after(0.7, () => {
        if (s.mode !== 'serve' || this.serving) return;
        s.h.pose = 'point';
        s.h.say(pick(LINES.mpServe), 2);
      });
      ctx.after(2.7, () => {
        if (s.mode === 'serve' && !this.serving) {
          s.mode = 'work';
          s.modeT = 0;
          s.h.pose = 'idle';
        }
      });
    }
    this.wait(c, 3, () => {
      if (c.st !== 'pay') return;
      const ch = Math.random() < this.seatChance ? this.freeChair() : null;
      const F = this.F;
      if (ch) {
        this.used.add(ch.k);
        c.chair = ch;
        c.st = 'toSeat';
        const cz = this.corridor(ch);
        const ax = this.aisle(ch.x);
        this.go(c, [V(this.aisle(c.h.body.x), F, 41.3), V(ax, F, 41.3), V(ax, F, cz), V(ch.x, F, cz), V(ch.x, F, ch.z - ch.face * 0.5)], 1.4, () => this.sit(c, ch));
      } else {
        c.st = 'takeaway';
        this.stats.takeaway++;
        c.bag = bagMesh();
        this.holdIn(c.h, c.bag);
        this.go(c, [V(113.6, F, 43.4), V(113.6, F, 48.6), ...this.exitRoute(c)], 1.5, () => this.custOff(c));
      }
      // the queue moves up
      this.queue().forEach((q, i) => this.go(q, [QSPOT[Math.min(i, QSPOT.length - 1)]], 1.3));
    });
  }
  custUpdate(c: Cust, dt: number) {
    const h = c.h;
    c.stT += dt;
    this.step(c, dt);
    if (c.st === 'eat') {
      c.eatT -= dt;
      c.begCd -= dt;
      c.cuteCd -= dt;
      // eating: the right hand goes plate → mouth now and then
      if (c.seatN) {
        const ph = (this.t * 0.9 + c.i * 0.7) % 3;
        c.seatN.armR.rotation.x = ph < 1 ? -1.35 - Math.sin(ph * Math.PI) * 0.75 : -1.35;
        c.seatN.head.rotation.x = ph < 1 ? Math.sin(ph * Math.PI) * 0.1 : 0;
      }
      // they love the cat, never chase it
      const b = ctx.cat.body;
      if (c.cuteCd <= 0 && Math.hypot(b.x - h.body.x, b.z - h.body.z) < 2.6 && Math.random() < dt * 0.8) {
        c.cuteCd = rand(12, 20);
        h.say(pick(LINES.cute), 1.8);
        ctx.fx.hearts(h.body.x, h.body.y + 1.3, h.body.z, 1);
      }
      if (c.eatT <= 0) this.stand(c);
      return;
    }
    // rain: umbrella outside only
    const out = !this.inRect(this.rects.resto, h.body.x, h.body.z, -0.3);
    const wantU = ctx.weather === 'hujan' && out;
    if (wantU !== !!h.model.umbrella?.visible) h.model.setUmbrella(wantU, UMB[c.i]);
    if (c.st === 'queue') {
      if (!this.moving(c)) {
        this.face(h, Math.PI, dt);
        const q = this.queue();
        const sp = QSPOT[0];
        if (q[0] === c && Math.hypot(h.body.x - sp.x, h.body.z - sp.z) < 0.5 && (this.masPur.mode === 'work' || this.masPur.mode === 'look' || this.masPur.mode === 'return')) this.pay(c);
        // the line moved: step up
        else if (q[0] === c && Math.hypot(h.body.x - sp.x, h.body.z - sp.z) >= 0.5 && c.stT > 1) this.go(c, [sp], 1.3);
      }
      if (c.stT > 90) this.go(c, this.exitRoute(c), 1.5, () => this.custOff(c)); // waited too long (Mas Pur busy chasing)
    } else if (c.st === 'pay') {
      this.face(h, Math.PI, dt);
    }
    if (c.bag && h.goal) h.model.update(0, 'carry', 1);
  }

  // ------------------------------------------------------------------ ojol
  ojolOff() {
    const o = this.ojol;
    o.st = 'off';
    o.h.active = false;
    o.route = [];
    o.then = null;
    o.waitCb = null;
    o.h.goal = null;
    o.bag?.parent?.remove(o.bag);
    o.bag = null;
    this.ojolBike.visible = false;
  }
  ojolStart() {
    const o = this.ojol;
    o.st = 'ride_in';
    o.h.active = true;
    this.ojolBike.visible = true;
    this.ojolBike.position.set(97, 0.03, OJOL_Z);
    this.place(o.h, V(97, 0.2, OJOL_Z), Math.PI / 2);
    this.stats.ojol++;
  }
  ojolUpdate(dt: number) {
    const o = this.ojol;
    const h = o.h;
    if (o.st === 'off') return;
    if (h.model.umbrella?.visible) h.model.umbrella.visible = false; // rain: he has his rompi + helm
    const bike = this.ojolBike;
    if (o.st === 'ride_in' || o.st === 'ride_out') {
      const sp = o.st === 'ride_in' ? Math.max(0.6, Math.min(5, (OJOL_X - bike.position.x) * 0.8)) : Math.min(6, 1 + (bike.position.x - OJOL_X) * 0.8);
      bike.position.x += sp * dt;
      if (o.st === 'ride_in' && bike.position.x >= OJOL_X) {
        bike.position.x = OJOL_X;
        o.st = 'walk_in';
        this.place(h, V(OJOL_X - 0.5, 0.03, OJOL_Z - 0.7), Math.PI);
        this.go(o, [V(118.2, 0.15, 52.2), V(117.6, 0.15, 51.3)], 1.5, () => {
          o.st = 'wait';
          h.say(pick(LINES.ojolWait), 2.4);
          this.wait(o, 4, () => {
            this.masPur.h.say(LINES.mpOjol, 2.4);
            o.bag = bagMesh(0x2e7d32);
            this.holdIn(h, o.bag);
            ctx.after(1.4, () => h.say(LINES.ojolThanks, 1.8));
            o.st = 'walk_out';
            this.go(o, [V(118.2, 0.15, 52.2), V(OJOL_X - 0.5, 0.03, OJOL_Z - 0.7)], 1.5, () => {
              o.st = 'ride_out';
              o.bag?.parent?.remove(o.bag);
              o.bag = null;
              this.place(h, V(bike.position.x, 0.2, OJOL_Z), Math.PI / 2);
            });
          });
        });
        return;
      }
      if (o.st === 'ride_out' && bike.position.x > 135) {
        this.ojolOff();
        return;
      }
      // riding: sit on the matic
      h.body.x = bike.position.x - 0.1;
      h.body.z = OJOL_Z;
      h.body.y = 0.2;
      h.yaw = Math.PI / 2;
      h.sync();
      h.model.legL.rotation.set(-1.3, 0, -0.25);
      h.model.legR.rotation.set(-1.3, 0, 0.25);
      h.model.armL.rotation.set(-1.1, 0, -0.1);
      h.model.armR.rotation.set(-1.1, 0, 0.1);
      return;
    }
    this.step(o, dt);
    if (o.st === 'wait' && !h.goal) this.face(h, Math.PI, dt);
    if (o.bag && h.goal) h.model.update(0, 'carry', 1);
  }

  // ------------------------------------------------------------------ staff
  backToPost(s: Staff, say = false) {
    s.mode = 'return';
    s.modeT = 0;
    s.h.jumpY = 0;
    s.h.model.setMouth('smile');
    if (say) s.h.say(s === this.masPur ? pick(LINES.mpGone) : pick(LINES.mpGone), 1.8);
    if (s === this.koki) this.kokiBag?.parent?.remove(this.kokiBag);
    const to = s === this.masPur ? MP_SPOTS[0] : s.post;
    const route = s === this.koki && s.h.body.z < 34 ? [V(114.75, 0.06, 33.0), ctx.world.maspur.pts.backDoor, V(114.75, this.F, 35.2), to] : [to];
    this.go(s, route, 1.7, () => {
      s.mode = 'work';
      s.modeT = 0;
      s.h.pose = 'idle';
    });
  }
  alert(s: Staff, line: Pair[]) {
    s.mode = 'alert';
    s.modeT = 0;
    s.route = [];
    s.then = null;
    s.waitCb = null;
    s.h.goal = null;
    s.h.pose = 'surprised';
    s.h.model.setMouth('o');
    s.h.say(line, 1.6, 'shout');
    sfx.tone(700, 0.15, 'square', 0.08, 0, 1100);
    ctx.onSpotted?.(s.h);
    this.stats.chase++;
    if (s === this.koki) this.kokiBag?.parent?.remove(this.kokiBag);
  }
  /** each one's sight rule: does he want the cat out right now? */
  wantsCat(s: Staff) {
    const cat = ctx.cat;
    if (cat.state === 'hugged' || cat.state === 'cut' || cat.state === 'ride' || cat.state === 'knock' || ctx.catHidden?.()) return false;
    if (this.t < this.custUntil) return false;
    const b = cat.body;
    if (s === this.masPur) {
      const inside = this.catInResto() || (this.carryingAyam() && this.inRect(this.rects.resto, b.x, b.z, 2.5));
      return inside && !this.catPolite();
    }
    return this.catInKitchen() || (this.carryingAyam() && this.inRect(this.rects.lorong, b.x, b.z, 0.5));
  }
  staffUpdate(s: Staff, dt: number) {
    const h = s.h;
    const cat = ctx.cat;
    const cb = cat.body;
    s.modeT += dt;
    s.cool -= dt;
    // indoor staff: no umbrella (weather.ts hands everyone one in the rain)
    if (h.model.umbrella?.visible) h.model.umbrella.visible = false;
    const playing = ctx.mode === 'play' && !ctx.dialogOpen && !ctx.paused;
    s.checkT -= dt;
    if (playing && s.checkT <= 0) {
      s.checkT = 0.2;
      const calm = s.mode === 'work' || s.mode === 'look' || s.mode === 'return' || s.mode === 'trash';
      if (calm && s.cool <= 0 && this.wantsCat(s) && this.staffSees(s)) this.alert(s, s === this.masPur ? LINES.mpSee : LINES.kkSee);
    }
    // a mischief nearby: he turns to look
    if (cat.lastMischiefT !== this.lastMischief && s.mode === 'work' && Math.hypot(cb.x - h.body.x, cb.z - h.body.z) < 12) {
      s.mode = 'look';
      s.modeT = 0;
      h.pose = 'idle';
      if (Math.random() < 0.5) h.say(LINES.look, 1.4);
      else ctx.bubbles.say(h.model.root, '?', { ttl: 1.2, y: h.model.height + 0.4, kind: 'emote', key: 'npc-' + h.name });
    }
    switch (s.mode) {
      case 'work':
        if (s === this.masPur) this.masPurWork(s, dt);
        else this.kokiWork(s, dt);
        break;
      case 'look':
        if (!this.moving(s)) this.faceTo(h, cb.x, cb.z, dt);
        if (s.modeT > 2.4) s.mode = this.moving(s) ? 'return' : 'work';
        break;
      case 'serve': {
        const q = this.queue()[0];
        if (this.serving) this.faceTo(h, cb.x, cb.z, dt);
        else if (q) this.faceTo(h, q.h.body.x, q.h.body.z, dt);
        if (s.modeT > 6) this.backToPost(s);
        break;
      }
      case 'alert':
        this.faceTo(h, cb.x, cb.z, dt, 10);
        h.jumpY = Math.max(0, Math.sin(Math.min(1, s.modeT / 0.35) * Math.PI) * 0.3);
        if (s.modeT > 0.7) {
          h.jumpY = 0;
          s.mode = 'chase';
          s.modeT = 0;
          h.resetNav();
          h.model.setMouth('frown');
          sfx.shoo();
          h.say(LINES.mpChase, 1.6, 'shout');
        }
        break;
      case 'chase': {
        const stillIn = s === this.masPur ? this.catInResto() || (this.carryingAyam() && this.inRect(this.rects.resto, cb.x, cb.z, 2.5)) : this.catInKitchen() || this.inRect(this.rects.lorong, cb.x, cb.z, 0.5);
        if (s === this.masPur && playing && this.catPolite()) {
          h.say(pick(LINES.mpPolite), 2.2);
          s.cool = 4;
          this.backToPost(s);
          break;
        }
        if (!stillIn || s.modeT > 12 || h.stuckT > 2.6 || ctx.catHidden?.() || cat.state === 'hugged' || cat.state === 'cut' || cat.state === 'ride' || this.t < this.custUntil) {
          s.cool = 3;
          this.backToPost(s, stillIn);
          break;
        }
        this.chaseGoal.set(cb.x, this.F, cb.z);
        h.goal = this.chaseGoal;
        h.goalSpeed = (s === this.masPur ? 3.3 : 3.1) * (ctx.weather === 'hujan' ? 0.88 : 1);
        h.goalCb = null;
        h.state = 'script';
        if (Math.random() < dt * 0.6) {
          sfx.shoo();
          h.say(LINES.mpChase, 1.3, 'shout');
        }
        const d = Math.hypot(cb.x - h.body.x, cb.z - h.body.z);
        if (d < 1.15 && cb.y - h.body.y < 1.3 && cat.state !== 'knock') this.catchCat(s);
        break;
      }
      case 'shoo':
        h.goal = null;
        h.pose = 'shoo';
        this.faceTo(h, cb.x, cb.z, dt);
        break;
      default:
        break;
    }
    if (s.mode !== 'chase' && h.goal === this.chaseGoal) h.goal = null;
    if (s.mode !== 'chase' && s.mode !== 'alert' && s.mode !== 'shoo') this.step(s, dt);
  }
  catchCat(s: Staff) {
    const h = s.h;
    const cat = ctx.cat;
    s.mode = 'shoo';
    s.modeT = 0;
    h.goal = null;
    h.pose = 'shoo';
    this.stats.shoo++;
    cat.knock(h.body.x, h.body.z, 2.2, 3.2);
    ctx.onShooed?.(h); // drops a carried piece (silent: it goes back to its tray)
    const back = s === this.koki;
    h.say(back ? LINES.kkShoo : pick(LINES.mpShoo), 2.6, 'shout');
    ctx.after(0.85, () => {
      const pts = ctx.world.maspur.pts;
      const to = back ? V(114.75, 0.06, 31.6) : V(pts.frontDoorOut.x, pts.frontDoorOut.y, pts.frontDoorOut.z + 0.3);
      const b = cat.body;
      ctx.fx.burst(b.x, b.y + 0.3, b.z, 0xffffff, 10, { speed: 1.2, up: 1.2, size: 0.08, life: 0.6 });
      if (cat.carrying) CARRY_HOOKS['ayam']?.drop && cat.carrying.id === 'ayam' && (this.returnPiece(cat.carrying.obj as THREE.Mesh), (cat.carrying = null));
      cat.place(to, back ? Math.PI : 0);
      cat.setState('free');
      if (ctx.camRig) {
        ctx.camRig.yaw = back ? Math.PI : 0;
        ctx.camRig.snap(cat);
      }
      ctx.fx.burst(to.x, to.y + 0.3, to.z, 0xffffff, 10, { speed: 1.2, up: 1.2, size: 0.08, life: 0.6 });
      sfx.pop();
      ctx.save.maspur.shooed++;
      writeSave(ctx.save);
      ctx.album?.check();
      s.cool = 8;
      this.backToPost(s);
    });
  }
  masPurWork(s: Staff, dt: number) {
    const h = s.h;
    if (this.moving(s) || s.then) return;
    // facing the dining room; small moves along the counter
    this.face(h, 0, dt, 4);
    h.pose = 'idle';
    s.lineT -= dt;
    if (s.lineT <= 0) {
      s.lineT = rand(9, 18);
      const b = ctx.cat.body;
      if (Math.hypot(b.x - h.body.x, b.z - h.body.z) < 16) h.say(LINES.mpIdle, 2.4);
      if (Math.random() < 0.6) this.go(s, [this.queue().length ? MP_SPOTS[0] : pick(MP_SPOTS)], 1.2, () => (h.pose = 'idle'));
    }
  }
  kokiWork(s: Staff, dt: number) {
    const h = s.h;
    if (this.moving(s) || s.then) return;
    // at the fryer (faces -z); turns round now and then to check the kitchen
    const turn = this.t % 11 > 9.2;
    this.face(h, turn ? 0 : Math.PI, dt, 4);
    h.pose = turn ? 'idle' : 'sweep';
    s.lineT -= dt;
    if (s.lineT <= 0) {
      s.lineT = rand(12, 22);
      const b = ctx.cat.body;
      if (Math.hypot(b.x - h.body.x, b.z - h.body.z) < 12) h.say(LINES.kkIdle, 2);
    }
    // frying fx: oil bubbles + steam over the fryer
    if (Math.random() < dt * 3) ctx.fx.burst(108.5 + rand(-0.7, 0.7), 1.28, 34.65 + rand(-0.15, 0.15), Math.random() < 0.5 ? 0xffe082 : 0xffffff, 2, { speed: 0.3, up: 1.2, size: 0.04, g: -0.5, life: 0.7 });
    s.trashT -= dt;
    if (s.trashT <= 0) this.trashRun(s);
  }
  trashRun(s: Staff) {
    const h = s.h;
    const F = this.F;
    s.mode = 'trash';
    s.modeT = 0;
    s.trashT = rand(60, 90);
    this.stats.trashRuns++;
    h.say(LINES.kkTrash, 2.2);
    const bag = (this.kokiBag ??= trashBagMesh());
    this.holdIn(h, bag);
    const pts = ctx.world.maspur.pts;
    this.go(s, [V(113.0, F, 35.6), V(114.75, F, 35.2), pts.backDoor, V(114.75, 0.06, 33.0), V(114.55, 0.06, 22.6)], 1.5, () => {
      this.wait(s, 2.2, () => {
        bag.parent?.remove(bag);
        sfx.thud(0.12);
        if (this.binDown > 0) {
          h.say(pick(LINES.kkBin), 2.2);
          this.binDown = Math.min(this.binDown, 3); // he tidies up
        }
        this.go(s, [V(114.75, 0.06, 33.0), pts.backDoor, V(114.75, F, 35.2), s.post], 1.5, () => {
          s.mode = 'work';
          s.modeT = 0;
          if (Math.random() < 0.5) h.say(LINES.kkBack, 1.6);
        });
      });
    });
  }

  // ------------------------------------------------------------------ main update
  update(dt: number) {
    this.t += dt;
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) {
        this.tweens.splice(i, 1);
        tw.done?.();
      }
    }
    for (const s of this.sambal) if (s.down && (s.t -= dt) <= 0) this.sambalUp(s);
    if (this.binDown > 0 && (this.binDown -= dt) <= 0) this.binUp();
    // seated customers are drawn by their seated proxy
    for (const c of this.cust)
      if (c.st === 'eat') {
        c.h.model.root.visible = false;
        c.h.shadow.visible = false;
      }
    if (this.firstFrame) {
      this.firstFrame = false;
      const pre = ctx.weather === 'malam' ? 1 : ctx.weather === 'hujan' ? 2 : 3;
      for (let i = 0; i < pre; i++) this.seatNow();
    }
    // staff + ojol work without umbrellas (weather.ts gives every adult one in the rain)
    for (const h of [this.masPur.h, this.koki.h, this.ojol.h]) if (h.model.umbrella?.visible) h.model.umbrella.visible = false;
    const b = ctx.cat.body;
    this.near = Math.hypot(b.x - CX, b.z - CZ) < NEAR;
    this.roofView();
    if (!this.near) {
      // far away: everyone freezes where they are (still visible); the walk resumes when the cat comes back
      this.lastMischief = ctx.cat.lastMischiefT;
      for (const a of [this.masPur, this.koki, this.ojol, ...this.cust] as Actor[]) {
        const h = a.h;
        if (h.goal && h.goal !== this.chaseGoal) a.route.unshift(h.goal);
        h.goal = null;
        h.body.vx = h.body.vz = 0;
        if (h.pose === 'walk') h.pose = 'idle';
      }
      for (const s of [this.masPur, this.koki]) if (s.mode === 'chase' || s.mode === 'alert') this.backToPost(s);
      return;
    }
    const night = ctx.weather === 'malam', rain = ctx.weather === 'hujan';
    this.staffUpdate(this.masPur, dt);
    this.staffUpdate(this.koki, dt);
    // poses on top of Human.update: chasing (shoo), carrying the trash bag
    for (const s of [this.masPur, this.koki]) {
      if (s.mode === 'chase' && s.h.goal) s.h.model.update(0, 'shoo', 1.4);
      else if (s.mode === 'trash' && s.h.goal && this.kokiBag?.parent) s.h.model.update(0, 'carry', 1);
      else if (s.mode === 'trash' && !s.h.goal && s.waitCb) this.faceTo(s.h, BIN.x, BIN.z, dt);
    }
    this.lastMischief = ctx.cat.lastMischiefT;
    for (const c of this.cust) if (c.st !== 'off') this.custUpdate(c, dt);
    // new customers (fewer at night / in the rain)
    let busy = 0;
    for (const c of this.cust) if (c.st !== 'off') busy++;
    const max = night ? 2 : rain ? 4 : 6;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = night ? rand(25, 40) : rain ? rand(14, 22) : rand(8, 16);
      if (busy < max && this.queue().length < QSPOT.length) this.spawnCustomer();
    }
    // ojol pickups
    this.ojolT -= dt;
    if (this.ojolT <= 0 && this.ojol.st === 'off') {
      this.ojolT = night ? rand(140, 200) : rand(70, 110);
      this.ojolStart();
    }
    this.ojolUpdate(dt);
    // refills: Mas Pur puts fresh chicken on the counter tray, the cook on the kitchen tray
    if (this.counterPieces.some((m) => !this.pieceHome(m))) {
      this.refillT += dt;
      if (this.refillT > 40 && this.masPur.mode === 'work') {
        this.refillT = 0;
        this.refill(this.counterPieces);
        this.masPur.h.say(LINES.mpRefill, 2.2);
      }
    }
    if (this.trayPieces.some((m) => !this.pieceHome(m))) {
      this.trayRefillT += dt;
      if (this.trayRefillT > 50 && this.koki.mode === 'work') {
        this.trayRefillT = 0;
        this.refill(this.trayPieces);
      }
    }
  }
  pieceHome(m: THREE.Mesh) {
    return m.visible && m.parent === ctx.scene && !!m.userData.home && m.position.distanceToSquared(m.userData.home) < 0.0001;
  }
  /** one missing piece is back on its tray */
  refill(list: THREE.Mesh[]) {
    const i = list.findIndex((x) => !this.pieceHome(x));
    if (i < 0) return;
    let m = list[i];
    if (ctx.cat.carrying?.obj === m || this.ground.includes(m)) {
      // the cat still has that one (or it lies on the floor): a fresh piece instead
      const n = pieceMesh('paha');
      n.userData.home = m.userData.home;
      m.userData.home = null;
      list[i] = n;
      m = n;
    }
    ctx.scene.add(m);
    m.position.copy(m.userData.home);
    m.rotation.set(0, rand(0, 6), 0);
    m.scale.setScalar(1);
    m.visible = true;
    ctx.fx.sparkle(m.position.x, m.position.y + 0.1, m.position.z, 3);
  }
  /** camera: while the cat is inside, the roof slab lets the camera through and the roof/plafon hide */
  roofView() {
    if (!HIDE_ROOF_INSIDE) return;
    const b = ctx.cat.body;
    const inside = this.inRect(this.rects.resto, b.x, b.z, -0.1) && b.y < 3.8 && (ctx.mode === 'play' || ctx.mode === 'cutscene');
    if (inside === this.roofHidden) return;
    this.roofHidden = inside;
    for (const o of this.roofParts) o.visible = !inside;
    for (const a of this.roofCols) a.cam = !inside;
  }
}
