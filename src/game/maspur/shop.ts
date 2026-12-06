// Ayam Goreng Mas Pur, economy: the cat spends its fish (🐟) here.
// - "Beli" at the counter front opens the Mas Pur panel: menu (sayap 50, paha 100, dada 120, paket keluarga 300),
//   pesan antar ke rumah 150, traktir pelanggan 200, and the "Renovasi" tab (4 stages, see renov.ts)
// - Ojek Kucing: a button on the map screen (25 🐟): mini cutscene on the back seat of an ojol motor
// - Pesan Antar: an ojol walks from the gate road to the home teras and leaves a Mas Pur box (eat it there)
// - Traktir: every customer gets a free es teh (hearts + thanks)
// - renovation stage 4: a red-yellow MAS PUR gerobak pushed along the kompleks south sidewalk by day
// Scenery + colliders: world/maspur/build.ts (ctx.world.maspur). Wired in main.ts (update), day.ts (reset).
// RESTO (game/maspur/resto.ts) may expose customerCat/serveCat/say/customers: always called defensively.
import * as THREE from 'three';
import { ctx, pick, angleLerp } from '../../ctx';
import { Human } from '../../entities/npc';
import { L, type Pair } from '../../i18n';
import { sfx } from '../../audio';
import { writeSave } from '../../save';
import { mbox } from '../../world/builder';
import { Kit, buildParkedMotor } from '../../entities/vehicles';
import { buildBlocky, poseBlocky, type Outfit } from '../../entities/blocky';
import { buildRenov, disposeRenov, type RenovOut } from './renov';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const $ = (id: string) => document.getElementById(id);

export type MenuId = 'sayap' | 'paha' | 'dada' | 'paket';
export type ShopId = MenuId | 'antar' | 'traktir';
interface ShopItem { id: ShopId; icon: string; name: Pair; desc: Pair; price: number }
export const MENU: ShopItem[] = [
  { id: 'sayap', icon: '🍗', name: P('Sayap', 'Wing'), desc: P('Kecil tapi kriuk!', 'Small but crunchy!'), price: 50 },
  { id: 'paha', icon: '🍗', name: P('Paha', 'Drumstick'), desc: P('Favorit kucing!', "A cat's favourite!"), price: 100 },
  { id: 'dada', icon: '🍖', name: P('Dada', 'Breast'), desc: P('Besar dan gurih.', 'Big and tasty.'), price: 120 },
  { id: 'paket', icon: '🍱', name: P('Paket Keluarga', 'Family Pack'), desc: P('4 potong + nasi + es teh. Kenyang, ngantuk...', '4 pieces + rice + iced tea. Full and sleepy...'), price: 300 },
  { id: 'antar', icon: '🛵', name: P('Pesan Antar', 'Home Delivery'), desc: P('Diantar ojol ke teras rumahmu.', 'An ojol brings it to your porch.'), price: 150 },
  { id: 'traktir', icon: '🧋', name: P('Traktir', 'Treat Everyone'), desc: P('Semua pelanggan dapat es teh gratis!', 'Free iced tea for every customer!'), price: 200 },
];
export const RENOV: { n: number; icon: string; name: Pair; desc: Pair; price: number }[] = [
  { n: 1, icon: '🎨', name: P('Cat Baru', 'Fresh Paint'), desc: P('Warna merah-kuning + papan nama menyala malam.', 'Red-yellow paint + a sign that glows at night.'), price: 1000 },
  { n: 2, icon: '⛱️', name: P('Teras Outdoor', 'Outdoor Terrace'), desc: P('Meja + payung besar di Gang B. Pelanggan makin ramai!', 'Tables + big umbrellas on Gang B. More customers!'), price: 2500 },
  { n: 3, icon: '🏢', name: P('Lantai 2', 'Second Floor'), desc: P('Ruang makan kaca + balkon. Naik tangga di samping!', 'Glass dining room + balcony. Stairs on the side!'), price: 5000 },
  { n: 4, icon: '🛒', name: P('Waralaba', 'Franchise'), desc: P('Gerobak Mas Pur keliling kompleks!', 'A Mas Pur cart around the neighbourhood!'), price: 10000 },
];
export const OJEK_PRICE = 25;
const ITEM_BY: Record<string, ShopItem> = Object.fromEntries(MENU.map((m) => [m.id, m]));

const LINES = {
  poor: P('Ikanmu belum cukup, pus!', "You don't have enough fish, kitty!"),
  traktirAll: P('Terima kasih, pus! Semua pelanggan dapat es teh gratis!', 'Thank you, kitty! Free iced tea for every customer!'),
  thanks: [P('Makasih, pus!', 'Thanks, kitty!'), P('Wah, es teh gratis! Makasih!', 'Free iced tea! Thank you!'), P('Kucing baik hati!', 'What a kind cat!')],
  antarQueued: P('Siap! Ayamnya diantar ojol ke rumahmu, ya. Tunggu di teras!', 'Okay! An ojol will bring it to your house. Wait on the porch!'),
  antarBusy: P('Pesananmu masih di jalan, pus!', 'Your order is still on its way, kitty!'),
  antarDrop: P('Paket ayam goreng!', 'Fried chicken delivery!'),
  antarToast: P('Ada paket ayam goreng di teras!', 'A fried chicken box on the porch!'),
  renov: [
    [P('Wah, restoranku jadi cantik! Merah-kuning, papan namanya nyala kalau malam. Makasih, investor kecilku!', 'Wow, my place looks great! Red and yellow, and the sign glows at night. Thank you, little investor!')],
    [P('Teras baru! Ada payung besar dan meja di depan. Pelanggan pasti tambah ramai!', 'A new terrace! Big umbrellas and tables out front. More customers for sure!')],
    [P('Lantai dua! Ada balkon menghadap Gang B. Naik tangga di samping, ya, pus!', 'A second floor! With a balcony over Gang B. Take the side stairs, kitty!')],
    [P('Sekarang ada gerobak Mas Pur keliling kompleks! Kamu juragan waralaba, pus!', 'Now a Mas Pur cart goes round the neighbourhood! You are a franchise boss, kitty!')],
  ],
  cart: [P('Ayam goreng Mas Pur! Kriuk kriuk!', 'Mas Pur fried chicken! Crunch crunch!'), P('Sayap goreng, mampir, mampir!', 'Fried wings, come and get them!'), P('Panas, renyah, gurih!', 'Hot, crispy, tasty!')],
  eat: {
    sayap: P('Nyam! Sayapnya kriuk!', 'Yum! A crunchy wing!'),
    paha: P('Nyam nyam! Paha ayam favorit!', 'Yum yum! A favourite drumstick!'),
    dada: P('Wah, dada ayam besar! Kenyang!', 'A big chicken breast! So full!'),
    paket: P('Paket keluarga! Kenyang banget... ngantuk... purr...', 'Family pack! So full... sleepy... purr...'),
    antar: P('Nyam! Ayam goreng antaran, masih anget!', 'Yum! Delivered chicken, still warm!'),
  } as Record<string, Pair>,
};

/** Mas Pur box on the home teras (clear of the courier parcel at x −11.6 and Mama's door path at x −14.2) */
export const ANTAR_POS = V(-10.55, 0.2, -11.2);
const ANTAR_STOP = V(-10.55, 0, -9.35);
/** game-s after ordering before the ojol sets off from the gate road (he arrives ~50 s after ordering) */
const ANTAR_DELAY = 16;
const ANTAR_ROUTE = [V(64, 0, -4.3), V(-13.9, 0, -4.3), V(-13.9, 0, -6.6), ANTAR_STOP, V(-13.9, 0, -6.6), V(-13.9, 0, -4.3), V(64, 0, -4.3)];
const ANTAR_TERAS_I = 3;
/** home drop for "Ojek pulang": inside the home gate on the yard path, facing the house */
const HOME_DROP = V(-14, 0.05, -6.4);

const OJOL: Outfit = { skin: 0xb07444, top: 'rompi', topC: 0x2e7d32, topC2: 0x212121, long: true, bottom: 'celana', botC: 0x212121, head: 'helm', headC: 0x2e7d32, shoes: 0x111111 };
const CART_Z = 4.05;
const CART = { len: 1.7, w: 0.8, off: 1.35 };

/** a little red-yellow Mas Pur takeaway box (closed), origin at the bottom centre */
function masPurBox(s = 1) {
  const g = new THREE.Group();
  g.add(mbox(0.42 * s, 0.24 * s, 0.32 * s, 0xd32f2f, 0, 0.12 * s, 0));
  g.add(mbox(0.43 * s, 0.03 * s, 0.33 * s, 0xffc107, 0, 0.245 * s, 0));
  g.add(mbox(0.2 * s, 0.012 * s, 0.14 * s, 0xffffff, 0, 0.262 * s, 0));
  g.add(mbox(0.1 * s, 0.014 * s, 0.06 * s, 0xc77a24, 0, 0.268 * s, 0));
  g.add(mbox(0.43 * s, 0.05 * s, 0.012 * s, 0xffc107, 0, 0.12 * s, 0.161 * s));
  return g;
}
/** what the cat eats in the fallback serving (no RESTO serveCat): a plate in front of it */
function foodPlate(item: string) {
  const g = new THREE.Group();
  const big = item === 'paket';
  g.add(mbox(big ? 0.5 : 0.3, 0.02, big ? 0.36 : 0.3, 0xffffff, 0, 0.01, 0));
  const piece = (x: number, z: number, k = 1) => {
    g.add(mbox(0.13 * k, 0.07 * k, 0.09 * k, 0xc77a24, x, 0.055, z), mbox(0.06 * k, 0.04 * k, 0.05 * k, 0xa85c18, x + 0.02, 0.1, z));
    g.add(mbox(0.07 * k, 0.025, 0.025, 0xf4ecd8, x - 0.09 * k, 0.05, z));
  };
  if (item === 'sayap') piece(0, 0, 0.75);
  else if (item === 'dada') piece(0, 0, 1.35);
  else if (big) {
    piece(-0.14, -0.08); piece(0.1, -0.08); piece(-0.14, 0.08, 0.8); piece(0.1, 0.08, 1.2);
    g.add(mbox(0.14, 0.08, 0.14, 0xfafafa, 0.28, 0.06, 0.0)); // nasi
    g.add(mbox(0.09, 0.16, 0.09, 0xc58b3c, -0.32, 0.1, 0.0), mbox(0.1, 0.02, 0.1, 0xe0f7fa, -0.32, 0.18, 0)); // es teh
  } else piece(0, 0, 1);
  return g;
}

/** the red-yellow MAS PUR gerobak (nasgor.ts pattern): origin on the ground at its middle, length along +z, handle at −z */
export function buildMasPurCart() {
  const k = new Kit();
  const bx = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => k.box(w, h, d, c, x, y, z);
  for (const x of [0.44, -0.44]) {
    k.add(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 10), 0x2b2b33, x, 0.28, 0.25, 0, 0, Math.PI / 2);
    k.add(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), 0xffc107, x, 0.28, 0.25, 0, 0, Math.PI / 2);
  }
  bx(0.9, 0.04, 0.04, 0x9e9e9e, 0, 0.28, 0.25);
  bx(0.78, 0.55, 1.6, 0xd32f2f, 0, 0.75, 0); // red cabinet
  bx(0.8, 0.05, 1.62, 0xeeeeee, 0, 1.04, 0); // steel top
  bx(0.02, 0.1, 1.5, 0xffc107, 0.4, 0.58, 0); bx(0.02, 0.1, 1.5, 0xffc107, -0.4, 0.58, 0); // yellow stripes
  // glass case on the front half with fried chicken pieces on a tray
  bx(0.74, 0.44, 0.9, 0xe3f2fd, 0, 1.29, 0.3);
  bx(0.7, 0.03, 0.86, 0xffc107, 0, 1.08, 0.3);
  for (let i = 0; i < 6; i++) {
    const x = -0.2 + (i % 3) * 0.2, z = 0.08 + Math.floor(i / 3) * 0.36;
    bx(0.14, 0.08, 0.1, i % 2 ? 0xc77a24 : 0xb8691c, x, 1.14, z);
    bx(0.06, 0.03, 0.03, 0xf4ecd8, x - 0.09, 1.13, z);
  }
  // rice cooker + es teh jug on the back half
  k.add(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10), 0xfafafa, -0.18, 1.18, -0.45);
  k.add(new THREE.CylinderGeometry(0.14, 0.15, 0.05, 10), 0xd32f2f, -0.18, 1.31, -0.45);
  k.add(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 8), 0xffb300, 0.2, 1.2, -0.45);
  // posts + striped red-yellow roof
  for (const x of [-0.36, 0.36]) for (const z of [-0.74, 0.76]) bx(0.05, 0.86, 0.05, 0xeeeeee, x, 1.48, z);
  for (let i = 0; i < 5; i++) bx(0.2, 0.06, 1.9, i % 2 ? 0xffc107 : 0xd32f2f, -0.4 + i * 0.2, 1.94, 0.01);
  bx(1.04, 0.1, 0.06, 0xffc107, 0, 1.88, 0.96);
  // push handle + prop leg
  for (const x of [-0.3, 0.3]) bx(0.05, 0.05, 0.5, 0x8d6e63, x, 0.72, -1.0);
  bx(0.66, 0.05, 0.05, 0x8d6e63, 0, 0.72, -1.24);
  bx(0.06, 0.44, 0.06, 0x8d6e63, 0, 0.22, 0.75);
  const g = new THREE.Group();
  g.add(k.mesh());
  // "AYAM MAS PUR" signs on both sides + front
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#ffc107'; c.fillRect(0, 0, 256, 64);
  c.fillStyle = '#b71c1c'; c.font = 'bold 30px DejaVu Sans, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('AYAM MAS PUR', 128, 34);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sm = new THREE.MeshLambertMaterial({ map: tex });
  for (const [x, ry] of [[0.415, Math.PI / 2], [-0.415, -Math.PI / 2]] as [number, number][]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), sm);
    s.position.set(x, 0.78, 0);
    s.rotation.y = ry;
    g.add(s);
  }
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), sm);
  f.position.set(0, 1.81, 0.97);
  g.add(f);
  return g;
}

/** an ojol motor with a seated green-vested rider (Blocky, the mockup ojol look); front = local +x */
function buildOjekMotor() {
  const m = buildParkedMotor(0x2e7d32, 'matic');
  const n = buildBlocky(OJOL, true);
  poseBlocky(n, { legL: -1.15, legR: -1.15, spread: 0.3, armL: -1.05, armR: -1.05, armIn: 0.12, lean: 0.02 });
  n.root.scale.setScalar(0.62);
  n.root.position.y = -0.8 * 0.62;
  const r = new THREE.Group();
  r.add(n.root);
  const MS = 1.12;
  r.position.set(-0.12 * MS, 0.8 * MS - 0.62 + 0.8 * 0.62, 0);
  r.rotation.y = Math.PI / 2;
  m.root.add(r);
  m.root.traverse((o: any) => { if (o.isMesh) o.castShadow = false; });
  return { root: m.root, seat: V(-0.55 * MS, 0.8 * MS + 0.02, 0) };
}

interface Ride { t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3; yaw: number; drop: THREE.Vector3; dropYaw: number; hop: number; home: boolean; done: boolean }
const UP = new THREE.Vector3(0, 1, 0);

export class MasPurShop {
  /** world changes for the current renovation level */
  renovOut: RenovOut | null = null;
  /** TODO(merge with RESTO): extra customer seats from the terrace (stage 2) and lantai 2 (stage 3);
   *  {x, y = seat surface, z, yaw = the way the sitter faces}. RESTO can seat customers here after the merge. */
  extraSeats: { x: number; y: number; z: number; yaw: number }[] = [];
  tab: 'menu' | 'renov' = 'menu';
  sel: string | null = null;
  // pesan antar
  antarPending = false;
  antarT = 0;
  antarBox: THREE.Group;
  antarOnTeras = false;
  antarOn = false;
  ojol: Human;
  // ojek
  motor: { root: THREE.Object3D; seat: THREE.Vector3 };
  ride: Ride | null = null;
  leaveT = 0;
  /** tests: where the last ojek ride went */
  lastRide = '';
  // gerobak (stage 4)
  cartNpc: Human;
  cart: THREE.Group;
  cartYaw = Math.PI / 2;
  cartPushes = 0;
  private plate: THREE.Group | null = null;
  private tmpV = new THREE.Vector3();
  private camOv = { pos: new THREE.Vector3(), look: new THREE.Vector3() };

  constructor() {
    const R = ctx.world.maspur;
    const pts = ctx.world.pts;
    pts.mp_antar = ANTAR_POS.clone();
    // ---- the delivery ojol (only out while bringing an order) ----
    const o = new Human('ojolAntar', OJOL, 'adult', ANTAR_ROUTE[0], { x0: -24, z0: -14, x1: 70, z1: -2 }, 0.95);
    o.path = ANTAR_ROUTE.map((p) => p.clone());
    o.speed = 2.1;
    o.idleLines = [P('Permisi, antar makanan!', 'Excuse me, food delivery!')];
    o.owns = [];
    o.active = false;
    this.ojol = o;
    ctx.npcs.push(o);
    this.antarBox = masPurBox();
    this.antarBox.visible = false;
    ctx.scene.add(this.antarBox);
    // ---- ojek motor for the cutscene ----
    this.motor = buildOjekMotor();
    this.motor.root.visible = false;
    ctx.scene.add(this.motor.root);
    // ---- the Mas Pur cart seller (stage 4, daytime): young man, red kaos, yellow cap ----
    const h = new Human('masPurCart', { skin: 0xc68e5f, top: 'kaos', topC: 0xd32f2f, long: false, bottom: 'celana', botC: 0x37474f, head: 'topi', headC: 0xffc107, hair: 0x1b1410, shoes: 0x212121, apron: 0xffc107 }, 'adult', V(-30, 0, CART_Z), { x0: -33, z0: 2.6, x1: 53, z1: 5.6 }, 1.1);
    h.path = [V(-30, 0, CART_Z), V(10, 0, CART_Z), V(50, 0, CART_Z), V(10, 0, CART_Z)];
    h.speed = 0.9;
    h.idleLines = LINES.cart;
    h.owns = [];
    h.active = false;
    this.cartNpc = h;
    ctx.npcs.push(h);
    this.cart = buildMasPurCart();
    this.cart.visible = false;
    ctx.scene.add(this.cart);
    pts.mp_cart = V(-30, 0, CART_Z);

    const I = ctx.interact;
    const co = R.pts.counterOut;
    I.add({ id: 'maspur_beli', label: 'a_beliMenu', icon: '🍗', pos: V(co.x, co.y, co.z), r: 1.2, yTol: 0.8, priority: 0.3, // RESTO: Mas Pur must be at his post (not chasing); before the first chat his 'Ngobrol' (maspur_talk) wins
      enabled: () => !ctx.cat.carrying && !this.ride && (ctx.resto?.masPurNear ? ctx.resto.masPurNear() : true), act: () => this.open('menu') });
    I.add({ id: 'maspur_antar', label: 'a_eat', icon: '🍗', pos: V(ANTAR_POS.x, ANTAR_POS.y, ANTAR_POS.z + 0.45), r: 0.95, yTol: 0.7, priority: 0.2, enabled: () => this.antarOnTeras && !ctx.cat.carrying, act: () => this.eatAntar() });
    const cartPos = new THREE.Vector3();
    I.add({
      id: 'maspur_cart', label: 'a_beliSayap', icon: '🍗', pos: cartPos, r: 1.9, yTol: 1.2, priority: 0.4,
      enabled: () => {
        cartPos.set(h.body.x, h.body.y, h.body.z);
        return h.active && !ctx.cat.carrying && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look') && Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < 1.9;
      },
      act: () => this.cartBuy(),
    });
    ctx.world.anim.push((dt: number, t: number) => { for (const a of this.renovOut?.anim || []) a(dt, t); });
    this.applyRenov();
    this.reset();
  }

  // ---------------- renovation ----------------
  /** (re)build the world for save.maspur.renov */
  applyRenov() {
    const n = Math.max(0, Math.min(4, ctx.save.maspur.renov | 0));
    disposeRenov(this.renovOut);
    this.renovOut = null;
    this.extraSeats = [];
    if (n > 0) {
      const o = buildRenov(n);
      ctx.world.maspur.group.add(o.group);
      for (const c of o.cols) ctx.world.phys.add(c);
      this.renovOut = o;
      this.extraSeats = o.seats;
    }
    this.cartNpc.active = n >= 4 && ctx.weather !== 'malam';
    if (!this.cartNpc.active) this.cart.visible = false;
  }
  /** debug / test hook: window.__cat.maspurShop.setRenov(n) */
  setRenov(n: number) {
    ctx.save.maspur.renov = Math.max(0, Math.min(4, n | 0));
    writeSave(ctx.save);
    this.applyRenov();
    ctx.album?.check();
  }

  // ---------------- buying ----------------
  /** pay n fish; false (+ the friendly message) when short */
  pay(n: number) {
    const s = ctx.save;
    if (s.coins < n) {
      sfx.deny();
      ctx.ui.toast('🐟 ' + L(LINES.poor), 2.4);
      const m = $('mpMsg');
      if (m) m.textContent = L(LINES.poor);
      return false;
    }
    s.coins = Math.max(0, s.coins - n);
    s.maspur.spent = (s.maspur.spent || 0) + n;
    ctx.ui.coins(-n);
    writeSave(s);
    document.querySelectorAll('.coins-live').forEach((el) => (el.textContent = String(s.coins)));
    return true;
  }

  /** buy a menu item / service (panel, cart, tests) */
  buy(id: ShopId): boolean {
    const it = ITEM_BY[id];
    if (!it) return false;
    const mp = ctx.save.maspur;
    if (id === 'antar' && (this.antarPending || this.antarOnTeras)) {
      sfx.deny();
      ctx.ui.toast('🛵 ' + L(LINES.antarBusy), 2.4);
      return false;
    }
    if (!this.pay(it.price)) return false;
    mp.met = true;
    sfx.coin();
    if (id === 'antar') {
      mp.antar++;
      this.antarPending = true;
      this.antarT = ANTAR_DELAY;
      this.masPurSays(LINES.antarQueued);
    } else if (id === 'traktir') {
      mp.traktir++;
      this.traktir();
    } else {
      mp.menu[id as MenuId]++;
      ctx.resto?.customerCat?.(20);
      this.serve(id as MenuId);
    }
    writeSave(ctx.save);
    ctx.album?.check();
    return true;
  }

  masPurSays(p: Pair) {
    if (ctx.resto?.say) ctx.resto.say(p);
    else ctx.ui.toast('👨‍🍳 Mas Pur: ' + L(p), 3);
  }

  /** the food reaches the cat: RESTO's serving (Mas Pur brings it) or the plain fallback */
  serve(item: MenuId) {
    if (ctx.resto?.serveCat) {
      ctx.resto.serveCat(item, () => this.afterEat(item, false));
      return;
    }
    this.eatHere(item);
  }
  /** fallback: a plate lands in front of the cat, it eats on the spot */
  eatHere(item: string) {
    const cat = ctx.cat;
    const b = cat.body;
    const pl = foodPlate(item);
    const fx = Math.sin(cat.yaw), fz = Math.cos(cat.yaw);
    pl.position.set(b.x + fx * 0.42, b.y, b.z + fz * 0.42);
    pl.rotation.y = cat.yaw;
    ctx.scene.add(pl);
    this.plate?.parent?.remove(this.plate);
    this.plate = pl;
    sfx.pop();
    sfx.eat();
    ctx.quests.onEvent('eat');
    cat.doAction('eat', item === 'paket' ? 2.2 : 1.3, () => {
      pl.parent?.remove(pl);
      if (this.plate === pl) this.plate = null;
      this.afterEat(item, true);
    });
  }
  afterEat(item: string, toast: boolean) {
    const b = ctx.cat.body;
    const big = item === 'paket';
    ctx.fx.hearts(b.x, b.y + 0.7, b.z, big ? 9 : 4);
    if (toast && LINES.eat[item]) ctx.ui.toast('🍗 ' + L(LINES.eat[item]), 2.4);
    sfx.purr();
    // the family pack makes the cat sleepy: a short purring nap right there (move to wake up)
    if (big && ctx.cat.state === 'free') ctx.cat.sleepAt(V(b.x, b.y, b.z), ctx.cat.yaw);
  }

  traktir() {
    const cs: any[] = ctx.resto?.customers || [];
    const list = cs.filter((c) => c && c.active !== false);
    list.forEach((c, i) =>
      ctx.after(0.25 + i * 0.35, () => {
        const p = c.body || c.model?.root?.position || c.root?.position || c.pos || c;
        if (typeof c.say === 'function') c.say(pick(LINES.thanks), 2);
        if (p && typeof p.x === 'number') ctx.fx.hearts(p.x, (p.y || 0) + 1.9, p.z, 3);
      }),
    );
    this.masPurSays(LINES.traktirAll);
    sfx.jingle();
    const b = ctx.cat.body;
    ctx.fx.hearts(b.x, b.y + 0.7, b.z, 5);
  }

  buyRenov(n: number): boolean {
    const mp = ctx.save.maspur;
    const st = RENOV[n - 1];
    if (!st || mp.renov !== n - 1) return false;
    if (!this.pay(st.price)) return false;
    mp.renov = n;
    mp.met = true;
    writeSave(ctx.save);
    this.applyRenov();
    sfx.fanfare();
    const c = ctx.world.maspur.pts.frontDoorOut;
    ctx.fx.sparkle(c.x, 3, c.z, 14);
    ctx.album?.check();
    return true;
  }

  cartBuy() {
    const h = this.cartNpc;
    h.state = 'look';
    h.stateT = -3;
    h.lookAt.set(ctx.cat.body.x, 0, ctx.cat.body.z);
    if (this.buy('sayap')) h.say(P('Makasih, pus! Kriuk!', 'Thanks, kitty! Crunch!'), 1.8);
  }

  // ---------------- the panel ----------------
  open(tab: 'menu' | 'renov' = 'menu') {
    if (ctx.mode !== 'play') return;
    ctx.paused = true;
    const hud = $('hud');
    if (hud) hud.hidden = true;
    this.tab = tab;
    this.sel = null;
    this.render();
  }
  close() {
    ctx.camRig.override = null;
    ctx.ui.resume();
  }
  private camFor() {
    const portrait = window.innerHeight > window.innerWidth;
    let pos: THREE.Vector3, tgt: THREE.Vector3;
    if (this.tab === 'menu') {
      pos = V(116.2, 2.4, 45.6);
      tgt = V(115.2, 1.1, 40.0);
    } else {
      pos = V(116.0, 7.5, 70.0);
      tgt = V(116.0, 3.4, 46.0);
    }
    const fwd = tgt.clone().sub(pos).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
    const d = pos.distanceTo(tgt);
    const look = tgt.clone();
    if (portrait) look.y -= d * 0.42;
    else look.addScaledVector(right, d * 0.33);
    const first = !ctx.camRig.override;
    ctx.camRig.override = { pos, look };
    if (first) ctx.camRig.update(0, ctx.cat, true);
  }
  render() {
    const s = ctx.save;
    const mp = s.maspur;
    this.camFor();
    let tiles = '';
    let bar = `<div class="sel-bar"><span class="nm sub">${esc(L(this.tab === 'menu' ? P('Pilih makanan, lalu beli!', 'Pick a dish, then buy!') : P('Kamu investornya! Bangun restoran Mas Pur.', "You're the investor! Grow Mas Pur's place.")))}</span></div>`;
    if (this.tab === 'menu') {
      tiles = MENU.map((m) => {
        const busy = m.id === 'antar' && (this.antarPending || this.antarOnTeras);
        const cnt = m.id === 'antar' ? mp.antar : m.id === 'traktir' ? mp.traktir : mp.menu[m.id as MenuId];
        return `<button class="tile dtile mp-tile ${this.sel === m.id ? 'sel' : ''} ${busy ? 'locked' : ''}" data-mp="${m.id}"><div class="sw">${m.icon}</div><span>${esc(L(m.name))}</span><span class="st">🐟 ${m.price}</span>${cnt ? `<span class="mp-cnt">${cnt}x</span>` : ''}</button>`;
      }).join('');
      const it = this.sel ? ITEM_BY[this.sel] : null;
      if (it) bar = `<div class="sel-bar"><span class="nm">${it.icon} ${esc(L(it.name))}<small>${esc(L(it.desc))}</small></span><button class="btn small primary" id="mpBuy" ${s.coins < it.price ? 'data-poor="1"' : ''}>${esc(L(P('Beli', 'Buy')))} 🐟 ${it.price}</button></div>`;
    } else {
      tiles = RENOV.map((r) => {
        const done = mp.renov >= r.n, next = mp.renov === r.n - 1;
        const st = done ? `<span class="st own">✓ ${esc(L(P('Selesai', 'Done')))}</span>` : next ? `<span class="st">🐟 ${r.price}</span>` : `<span class="st">🔒 🐟 ${r.price}</span>`;
        return `<button class="tile dtile mp-tile ${this.sel === 'r' + r.n ? 'sel' : ''} ${done || next ? '' : 'locked'}" data-mr="${r.n}"><div class="sw">${r.icon}</div><span>${r.n}. ${esc(L(r.name))}</span>${st}</button>`;
      }).join('');
      const r = this.sel ? RENOV[+this.sel.slice(1) - 1] : null;
      if (r) {
        const done = mp.renov >= r.n, next = mp.renov === r.n - 1;
        const btn = done ? `<button class="btn small" disabled>✓ ${esc(L(P('Selesai', 'Done')))}</button>` : next ? `<button class="btn small primary" id="mpRenov" ${s.coins < r.price ? 'data-poor="1"' : ''}>🏗️ 🐟 ${r.price}</button>` : `<button class="btn small" disabled>🔒 ${esc(L(P('Tahap ' + (r.n - 1) + ' dulu', 'Stage ' + (r.n - 1) + ' first')))}</button>`;
        bar = `<div class="sel-bar"><span class="nm">${r.icon} ${esc(L(r.name))}<small>${esc(L(r.desc))}</small></span>${btn}</div>`;
      }
    }
    ctx.ui.showScreen(`
      <div class="panel style-panel decor-panel mp-panel">
        <div class="panel-head"><h2>🍗 Mas Pur</h2><div class="coins-mini">🐟 <span class="coins-live">${s.coins}</span></div></div>
        <div class="tabs"><button class="tab ${this.tab === 'menu' ? 'on' : ''}" id="mpTabMenu">🍗 Menu</button><button class="tab ${this.tab === 'renov' ? 'on' : ''}" id="mpTabRenov">🏗️ ${esc(L(P('Renovasi', 'Renovate')))} <small>${mp.renov}/4</small></button></div>
        <div class="grid">${tiles}</div>
        <div class="mp-msg" id="mpMsg"></div>
        ${bar}
        <button class="btn primary" id="mpDone">${esc(L(P('Lanjut main', 'Resume')))}</button>
      </div>`);
    const click = (id: string, fn: () => void) => { const el = $(id); if (el) el.onclick = fn; };
    click('mpTabMenu', () => { sfx.click(); this.tab = 'menu'; this.sel = null; this.render(); });
    click('mpTabRenov', () => { sfx.click(); this.tab = 'renov'; this.sel = null; this.render(); });
    click('mpDone', () => { sfx.click(); this.close(); });
    document.querySelectorAll<HTMLElement>('[data-mp]').forEach((b) => (b.onclick = () => { sfx.pop(); this.sel = b.dataset.mp!; this.render(); }));
    document.querySelectorAll<HTMLElement>('[data-mr]').forEach((b) => (b.onclick = () => { sfx.pop(); this.sel = 'r' + b.dataset.mr; this.render(); }));
    click('mpBuy', () => {
      const id = this.sel as ShopId;
      const it = ITEM_BY[id];
      if (!it) return;
      if (ctx.save.coins < it.price) { this.pay(it.price); return; }
      if (id === 'antar' && (this.antarPending || this.antarOnTeras)) { this.buy(id); const m = $('mpMsg'); if (m) m.textContent = L(LINES.antarBusy); return; }
      // back to the game first, then the food comes (the cat eats in the world)
      this.close();
      this.buy(id);
    });
    click('mpRenov', () => {
      const n = +(this.sel || 'r0').slice(1);
      if (ctx.save.coins < RENOV[n - 1].price) { this.pay(RENOV[n - 1].price); return; }
      if (!this.buyRenov(n)) return;
      this.close();
      // Mas Pur's thank-you (face 'maspur' comes with the RESTO branch)
      ctx.ui.dialog(LINES.renov[n - 1].map((l) => ({ who: 'Mas Pur', text: L(l), face: 'maspur' })), () => {});
    });
  }

  // ---------------- Ojek Kucing (map screen) ----------------
  ojekAvailable() {
    const st = ctx.cat.state;
    return ctx.mode === 'play' && !this.ride && !ctx.fishing?.active && st !== 'hugged' && st !== 'ride' && st !== 'cut';
  }
  inMasPurArea() {
    return ctx.cat.body.x > 78;
  }
  /** html for the map screen (ui.ts map()) */
  mapButton(): string {
    if (!this.ojekAvailable()) return '';
    const t = this.inMasPurArea() ? P(`Ojek pulang 🏠 ${OJEK_PRICE} 🐟`, `Ride home 🏠 ${OJEK_PRICE} 🐟`) : P(`Ojek ke Mas Pur 🛵 ${OJEK_PRICE} 🐟`, `Ride to Mas Pur 🛵 ${OJEK_PRICE} 🐟`);
    return `<button class="btn small green mp-ojek" id="mpOjek">${esc(L(t))}</button>`;
  }
  bindMap() {
    const b = $('mpOjek');
    if (b)
      b.onclick = () => {
        sfx.click();
        if (ctx.save.coins < OJEK_PRICE) { this.pay(OJEK_PRICE); return; }
        ctx.ui.resume();
        this.ojek();
      };
  }
  /** start a ride (to Mas Pur, or home when the cat is already over there) */
  ojek(): boolean {
    if (!this.ojekAvailable()) return false;
    if (!this.pay(OJEK_PRICE)) return false;
    ctx.save.maspur.ojek++;
    writeSave(ctx.save);
    const home = this.inMasPurArea();
    const cat = ctx.cat;
    if (cat.carrying) {
      const c = cat.carrying;
      c.obj.parent?.remove(c.obj);
      cat.carrying = null;
    }
    cat.setState('cut');
    ctx.cutFreeze = true;
    ctx.catSit = true;
    let r: Ride;
    if (home) r = { t: 0, dur: 2.6, from: V(-1.5, 0.03, -2.2), to: V(-13.6, 0.03, -2.2), yaw: Math.PI, drop: HOME_DROP.clone(), dropYaw: Math.PI, hop: 0, home, done: false };
    else {
      const d = ctx.world.maspur.pts.ojekDrop as THREE.Vector3;
      r = { t: 0, dur: 2.6, from: V(83.0, 0.03, 56.6), to: V(94.6, 0.03, 56.6), yaw: 0, drop: V(d.x, 0.05, d.z), dropYaw: Math.PI / 2, hop: 0, home, done: false };
    }
    this.ride = r;
    this.lastRide = home ? 'home' : 'maspur';
    this.leaveT = 0;
    this.motor.root.position.copy(r.from);
    this.motor.root.rotation.y = r.yaw;
    this.motor.root.visible = true;
    ctx.ui.fade(true);
    sfx.horn(true, 0.6);
    ctx.after(0.35, () => ctx.ui.fade(false));
    this.rideFrame(0);
    return true;
  }
  private rideFrame(dt: number) {
    const r = this.ride!;
    r.t += dt;
    const m = this.motor.root;
    const cat = ctx.cat;
    const k = Math.min(1, r.t / r.dur);
    const e = k < 0.8 ? (k / 0.8) * 0.9 : 0.9 + (1 - Math.pow(1 - (k - 0.8) / 0.2, 2)) * 0.1; // drive, brake at the end
    m.position.lerpVectors(r.from, r.to, e);
    m.position.y = r.from.y + (k < 1 ? Math.sin(r.t * 22) * 0.008 : 0);
    // the cat sits on the back seat, facing forward
    const seat = this.tmpV.copy(this.motor.seat).applyAxisAngle(UP, r.yaw).add(m.position);
    const catYaw = r.yaw + Math.PI / 2;
    if (k < 1) cat.place(seat, catYaw);
    else {
      // hop off onto the drop point
      r.hop = Math.min(1, r.hop + dt / 0.45);
      const p = seat.clone().lerp(r.drop, r.hop);
      p.y += Math.sin(r.hop * Math.PI) * 0.45;
      cat.place(p, angleLerp(catYaw, r.dropYaw, r.hop));
      if (r.hop >= 1) {
        cat.place(r.drop, r.dropYaw);
        cat.setState('free');
        ctx.cutFreeze = false;
        ctx.catSit = false;
        r.done = true;
        this.ride = null;
        this.leaveT = 1.6; // the motor rides on and leaves
        ctx.camRig.override = null;
        ctx.camRig.yaw = r.dropYaw;
        ctx.camRig.snap(cat);
        ctx.ui.toast(r.home ? '🏠 ' + L(P('Sampai rumah! Makasih, Pak Ojol!', 'Home! Thanks, driver!')) : '🍗 ' + L(P('Sampai di Mas Pur! Makasih, Pak Ojol!', 'At Mas Pur! Thanks, driver!')), 2.4);
        return;
      }
    }
    // side-on camera from the south: the motor drives across the view
    this.camOv.pos.set(m.position.x + Math.cos(r.yaw) * 1.2, 2.1, m.position.z + 6.2);
    this.camOv.look.set(m.position.x + Math.cos(r.yaw) * 0.4, 0.8, m.position.z);
    ctx.camRig.override = this.camOv;
  }

  // ---------------- pesan antar ----------------
  private startAntar() {
    const o = this.ojol;
    this.antarOn = true;
    o.active = true;
    o.reset();
    o.pathI = 0;
    o.state = 'patrol';
    o.model.holdSlot.add(this.antarBox);
    this.antarBox.scale.setScalar(1.2 / o.model.inner.scale.x);
    this.antarBox.position.set(0, -0.55, 0.15);
    this.antarBox.rotation.set(0, 0, 0);
    this.antarBox.visible = true;
  }
  private dropAntar() {
    const o = this.ojol;
    this.antarPending = false;
    this.antarOnTeras = true;
    ctx.scene.add(this.antarBox);
    this.antarBox.scale.setScalar(1);
    this.antarBox.position.copy(ANTAR_POS);
    this.antarBox.rotation.set(0, 0.2, 0);
    this.antarBox.visible = true;
    o.say(LINES.antarDrop, 2.4, 'shout');
    sfx.tone(1320, 0.22, 'sine', 0.16, 0);
    sfx.tone(1050, 0.3, 'sine', 0.16, 0.26);
    ctx.fx.sparkle(ANTAR_POS.x, ANTAR_POS.y + 0.4, ANTAR_POS.z, 6);
    ctx.ui.toast('🛵 ' + L(LINES.antarToast), 2.8);
  }
  eatAntar() {
    const cat = ctx.cat;
    const b = cat.body;
    cat.yaw = Math.atan2(ANTAR_POS.x - b.x, ANTAR_POS.z - b.z);
    sfx.paper();
    sfx.eat();
    ctx.quests.onEvent('eat');
    this.antarOnTeras = false;
    cat.doAction('eat', 1.4, () => {
      this.antarBox.visible = false;
      this.afterEat('antar', true);
      ctx.fx.burst(ANTAR_POS.x, ANTAR_POS.y + 0.3, ANTAR_POS.z, 0xd32f2f, 6, { speed: 1, up: 1.4, size: 0.05, life: 0.6 });
    });
  }

  /** new day */
  reset() {
    if (this.ride) {
      ctx.camRig.override = null;
      ctx.cutFreeze = false;
      ctx.catSit = false;
    }
    this.ride = null;
    this.leaveT = 0;
    this.motor.root.visible = false;
    // an order that hadn't arrived yet comes early in the new day
    if (this.antarPending) this.antarT = Math.min(this.antarT, 6);
    this.antarOn = false;
    this.ojol.active = false;
    if (this.antarBox.parent !== ctx.scene) ctx.scene.add(this.antarBox);
    this.antarBox.visible = this.antarOnTeras;
    this.antarBox.scale.setScalar(1);
    this.antarBox.position.copy(ANTAR_POS);
    this.plate?.parent?.remove(this.plate);
    this.plate = null;
    this.cartYaw = Math.PI / 2;
    this.cartNpc.active = ctx.save.maspur.renov >= 4 && ctx.weather !== 'malam';
  }

  update(dt: number) {
    if (this.ride) this.rideFrame(dt);
    else if (this.leaveT > 0) {
      this.leaveT -= dt;
      const m = this.motor.root;
      m.position.x += Math.cos(m.rotation.y) * 7 * dt;
      m.position.z -= Math.sin(m.rotation.y) * 7 * dt;
      if (this.leaveT <= 0) m.visible = false;
    }
    // ---- delivery ----
    if (this.antarPending && !this.antarOn && ctx.mode === 'play') {
      this.antarT -= dt;
      if (this.antarT <= 0) this.startAntar();
    }
    const o = this.ojol;
    if (this.antarOn) {
      o.active = true;
      if (this.antarPending && ((o.state === 'wait' && o.pathI === ANTAR_TERAS_I) || o.pathI > ANTAR_TERAS_I)) this.dropAntar();
      o.walkPose = this.antarPending ? 'carry' : 'walk';
      if (!this.antarPending && o.pathI === ANTAR_ROUTE.length - 1 && o.state === 'wait') {
        this.antarOn = false;
        o.active = false;
      }
    } else o.active = false;
    // ---- gerobak ----
    const h = this.cartNpc;
    this.cart.visible = h.active;
    if (!h.active) return;
    if (h.state === 'patrol' && Math.hypot(h.body.vx, h.body.vz) > 0.2) this.cartYaw = angleLerp(this.cartYaw, Math.atan2(h.body.vx, h.body.vz), 1 - Math.exp(-4 * dt));
    const fx = Math.sin(this.cartYaw), fz = Math.cos(this.cartYaw);
    const cx = h.body.x + fx * CART.off, cz = h.body.z + fz * CART.off;
    this.cart.position.set(cx, h.body.y, cz);
    this.cart.rotation.y = this.cartYaw;
    // the cart is solid: push the cat out sideways (it can still jump onto the steel top at 1.07)
    const cb = ctx.cat.body;
    if (cb.y < 1.0 + h.body.y) {
      const dx = cb.x - cx, dz = cb.z - cz;
      const along = dx * fx + dz * fz, side = dx * fz - dz * fx;
      const hl = CART.len / 2 + 0.2, hw = CART.w / 2 + 0.2;
      if (Math.abs(along) < hl && Math.abs(side) < hw) {
        const ps = Math.sign(side || 1) * hw - side;
        cb.x += fz * ps;
        cb.z += -fx * ps;
        this.cartPushes++;
      }
    }
  }
}
