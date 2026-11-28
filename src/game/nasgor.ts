// Tukang Nasi Goreng keliling (weekly drop "Ronda Malam & Nasi Goreng"). Nights only.
// - Pak Darto pushes his gerobak along the north sidewalk of the west street, from the cross-road
//   gate (x -86) to his stop in front of the Warung (x -56), "tek-tek-tek" (spatula on the wok),
//   cooks there for a while (flames from the wok), then goes on to the park corner (x -30) and back.
// - talk to him; while he is cooking the cat can beg (Minta): once a night he tosses it a bit of
//   telur dadar (carry + eat) => "Pelanggan Setia" sticker after 3 nights
// - mischief 'kerupuk_nasgor' (area ronda, rare: nights only): steal a kerupuk from the jar on the cart
// - the cart is solid: the cat is pushed out of it (it moves, so it can't be a static collider)
import * as THREE from 'three';
import { ctx, pick, angleLerp } from '../ctx';
import { Human } from '../entities/npc';
import { L, tr, type Pair } from '../i18n';
import { sfx } from '../audio';
import { writeSave } from '../save';
import { mbox, lam } from '../world/builder';
import { Kit } from '../entities/vehicles';
import { doMischief, addCoins } from './mischief';
import { POOL_MAT } from './ronda';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const Z = -4.05; // his line on the sidewalk
/** route index of the cooking stop (in front of the Warung) */
export const STOP_I = 1;
const COOK_T = 28;
/** cart footprint ahead of him (local, +z = forward) */
const CART = { len: 1.7, w: 0.8, off: 1.35 };

const LINES = {
  idle: [P('Nasi goreeeng! Tek tek tek!', 'Fried riiice! Tek tek tek!'), P('Nasi goreng, mi goreng!', 'Fried rice, fried noodles!'), P('Yang lapar, yang lapar!', 'Anyone hungry?')],
  meet: [P('Wah, ada kucing lapar! Aku Pak Darto, tukang nasi goreng keliling.', "Oh, a hungry kitty! I'm Darto, the fried rice seller.")],
  cookHint: [P('Kalau aku lagi masak di depan warung, sini mendekat. Siapa tahu ada telur buatmu, hehe.', 'When I cook in front of the shop, come closer. Maybe there is some egg for you, hehe.')],
  walkHint: [P('Sebentar ya, pus, aku mau mangkal di depan warung dulu.', 'Hang on, kitty, I am heading to my spot by the shop.')],
  give: [P('Nih, sepotong telur dadar buat kamu. Jangan bilang-bilang, ya!', "Here, a bit of omelette for you. Don't tell anyone!")],
  noMore: [P('Telurnya sudah habis buat malam ini, pus. Besok lagi, ya!', 'No more egg tonight, kitty. Tomorrow!')],
  kerupuk: [P('Eeeh, kerupukku!', 'Heeey, my crackers!'), P('Kucing nakal, kerupuknya dicuri!', 'Naughty kitty stole a cracker!')],
};

/** the gerobak nasi goreng, origin on the ground at its middle, length along +z, handle at -z */
export function buildNasgorCart() {
  const k = new Kit();
  const bx = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => k.box(w, h, d, c, x, y, z);
  const wheel = (x: number) => {
    k.add(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 10), 0x2b2b33, x, 0.28, 0.25, 0, 0, Math.PI / 2);
    k.add(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), 0xe0e0e0, x, 0.28, 0.25, 0, 0, Math.PI / 2);
  };
  wheel(0.44); wheel(-0.44);
  bx(0.9, 0.04, 0.04, 0x9e9e9e, 0, 0.28, 0.25);
  bx(0.78, 0.55, 1.6, 0xfafafa, 0, 0.75, 0); // lemari (white cabinet)
  bx(0.8, 0.05, 1.62, 0x9e9e9e, 0, 1.04, 0); // steel top
  bx(0.02, 0.36, 1.2, 0x1565c0, 0.4, 0.75, 0); bx(0.02, 0.36, 1.2, 0x1565c0, -0.4, 0.75, 0); // blue side panels
  // glass case at the back half: rice, eggs, cabbage, bottles
  bx(0.74, 0.42, 0.62, 0xe3f2fd, 0, 1.28, -0.4);
  for (let i = 0; i < 3; i++) k.add(new THREE.SphereGeometry(0.05, 6, 4), 0xfff8e1, -0.2 + i * 0.12, 1.12, -0.32);
  bx(0.2, 0.08, 0.2, 0x9ccc65, 0.18, 1.12, -0.5);
  for (const [x, c] of [[-0.25, 0x5d2e0c], [-0.12, 0xc62828]] as [number, number][]) bx(0.06, 0.2, 0.06, c, x, 1.2, -0.55);
  // kompor + wajan (wok) at the front half
  bx(0.4, 0.12, 0.4, 0x37474f, 0, 1.12, 0.38);
  k.add(new THREE.CylinderGeometry(0.28, 0.12, 0.12, 12, 1, true), 0x263238, 0, 1.24, 0.38);
  k.add(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 10), 0x37474f, 0, 1.19, 0.38);
  bx(0.06, 0.04, 0.3, 0x3e2723, 0.32, 1.27, 0.38); // wok handle
  // tiang + atap
  for (const x of [-0.36, 0.36]) for (const z of [-0.74, 0.76]) bx(0.05, 0.86, 0.05, 0x8d6e63, x, 1.48, z);
  bx(1.0, 0.06, 1.9, 0xe65100, 0, 1.94, 0.01);
  bx(1.04, 0.1, 0.06, 0xffb300, 0, 1.88, 0.96);
  // push handle at the back, front prop leg
  for (const x of [-0.3, 0.3]) bx(0.05, 0.05, 0.5, 0x8d6e63, x, 0.72, -1.0);
  bx(0.66, 0.05, 0.05, 0x8d6e63, 0, 0.72, -1.24);
  bx(0.06, 0.44, 0.06, 0x8d6e63, 0, 0.22, 0.75);
  // a hanging lamp (petromaks) under the roof
  bx(0.1, 0.16, 0.1, 0xfff3b0, 0.2, 1.68, 0.6);
  const g = new THREE.Group();
  g.add(k.mesh());
  // "NASI GORENG" sign on both sides + front
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff8e1'; c.fillRect(0, 0, 256, 64);
  c.fillStyle = '#c62828'; c.font = 'bold 34px DejaVu Sans, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('NASI GORENG', 128, 34);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sm = new THREE.MeshLambertMaterial({ map: tex });
  for (const [x, ry] of [[0.415, Math.PI / 2], [-0.415, -Math.PI / 2]] as [number, number][]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), sm);
    s.position.set(x, 0.75, 0);
    s.rotation.y = ry;
    g.add(s);
  }
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), sm);
  f.position.set(0, 1.81, 0.97);
  g.add(f);
  return g;
}

export class NasiGoreng {
  npc: Human;
  cart: THREE.Group;
  /** kerupuk jar on the cart + the loose kerupuk the cat can steal */
  jar: THREE.Group;
  chip: THREE.Group;
  flame: THREE.Mesh;
  glow: THREE.Mesh;
  spatula: THREE.Object3D;
  cartYaw = Math.PI / 2;
  cooking = false;
  cookT = 0;
  tekT = 0;
  talked = false;
  gave = false;
  telur: THREE.Group;
  begCount = 0;

  constructor() {
    const pts = ctx.world.pts;
    pts.nasgor = V(-86, 0, Z);
    pts.nasgorStop = V(-56, 0, Z);
    const h = new Human('darto', { skin: 0xb07444, top: 'kaos', topC: 0xf5f5f5, long: true, bottom: 'celana', botC: 0x4e342e, head: 'peci', hair: 0x1b1410, shoes: 0x6d4c41, towel: true, apron: 0x2e7d32, mustache: true }, 'adult', pts.nasgor, { x0: -88, z0: -6, x1: -28, z1: -2.5 }, 0.9);
    h.path = [V(-86, 0, Z), V(-56, 0, Z), V(-30, 0, Z), V(-56, 0, Z)];
    h.speed = 0.85;
    h.idleLines = LINES.idle;
    h.owns = ['kerupuk_nasgor'];
    this.npc = h;
    ctx.npcs.push(h);

    // cart in front of him (world space: it keeps its heading while he turns to chat)
    this.cart = buildNasgorCart();
    ctx.scene.add(this.cart);
    // kerupuk jar on the steel top, right-front corner
    const glass = new THREE.MeshLambertMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55 });
    this.jar = new THREE.Group();
    const jb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), glass);
    jb.position.y = 0.17;
    this.jar.add(jb);
    for (let i = 0; i < 3; i++) this.jar.add(mbox(0.2, 0.04, 0.2, 0xffe082, 0, 0.06 + i * 0.09, 0));
    this.jar.add(mbox(0.28, 0.05, 0.28, 0xe53935, 0, 0.36, 0));
    this.chip = new THREE.Group();
    this.chip.add(mbox(0.22, 0.04, 0.2, 0xffd54f, 0, 0, 0), mbox(0.15, 0.042, 0.03, 0xe0a840, 0, 0.002, 0.04));
    this.chip.position.set(0.05, 0.42, 0);
    this.chip.rotation.z = 0.35;
    this.jar.add(this.chip);
    this.jar.position.set(-0.26, 1.065, 0.7);
    this.cart.add(this.jar);
    // wok flame (cooking) + warm light on the ground
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7), new THREE.MeshBasicMaterial({ color: 0xff8f00, transparent: true, opacity: 0.85 }));
    this.flame.position.set(0, 1.42, 0.38);
    this.flame.visible = false;
    this.cart.add(this.flame);
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), POOL_MAT());
    this.glow.rotation.x = -Math.PI / 2;
    this.glow.position.set(0, 0.04, 0.2);
    this.glow.renderOrder = 2;
    this.cart.add(this.glow);
    // spatula in his right hand (rig units)
    {
      const s = new THREE.Group();
      s.add(mbox(0.03, 0.03, 0.4, 0x5d4037, 0, 0, 0.2), mbox(0.14, 0.015, 0.12, 0xb0bec5, 0, 0, 0.44));
      s.scale.setScalar(1 / h.model.inner.scale.x);
      s.position.set(0, -0.05, 0.1);
      h.model.hand.add(s);
      this.spatula = s;
    }
    // the omelette he tosses to the cat
    this.telur = new THREE.Group();
    this.telur.add(mbox(0.22, 0.03, 0.16, 0xffd54f, 0, 0.015, 0), mbox(0.12, 0.032, 0.08, 0xffb300, 0.03, 0.016, 0.02));
    this.telur.visible = false;
    ctx.scene.add(this.telur);

    const I = ctx.interact;
    const near = (r: number) => Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < r && Math.abs(ctx.cat.body.y - h.body.y) < 1.2;
    const calm = () => h.active && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look');
    const npcPos = new THREE.Vector3();
    I.add({
      id: 'darto',
      label: () => (this.cooking && this.talked ? 'a_beg' : 'a_talk'),
      icon: () => (this.cooking && this.talked ? '🍳' : '💬'),
      pos: npcPos,
      r: 2.0,
      yTol: 1.2,
      priority: 0.4,
      enabled: () => {
        npcPos.set(h.body.x, h.body.y, h.body.z);
        if (!calm() || ctx.cat.carrying || !near(2.0)) return false;
        return !this.talked || (this.cooking && !this.gave);
      },
      act: () => (this.talked ? this.beg() : this.talk()),
    });
    const jarPos = new THREE.Vector3();
    I.add({
      id: 'kerupuk_nasgor',
      mischief: 'kerupuk_nasgor',
      label: 'a_grab',
      icon: '🍘',
      pos: jarPos,
      r: 1.0,
      yTol: 1.3,
      enabled: () => {
        this.jar.getWorldPosition(jarPos);
        jarPos.y = 0;
        return h.active && !ctx.cat.carrying && this.chip.parent === this.jar && h.state !== 'chase' && h.state !== 'alert';
      },
      act: () => this.stealKerupuk(),
    });
    this.reset();
  }

  /** world-space corners of the cart (for the push-out) */
  private cartFrame() {
    const h = this.npc, yaw = this.cartYaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    return { cx: h.body.x + fx * CART.off, cz: h.body.z + fz * CART.off, fx, fz };
  }

  reset() {
    this.cartYaw = Math.PI / 2;
    this.cooking = false;
    this.cookT = 0;
    this.talked = false;
    this.gave = false;
    this.begCount = 0;
    this.flame.visible = false;
    this.jar.add(this.chip);
    this.chip.position.set(0.05, 0.42, 0);
    this.chip.rotation.set(0, 0, 0.35);
    this.chip.scale.setScalar(1);
    this.chip.visible = true;
    this.telur.visible = false;
    this.telur.parent?.remove(this.telur);
    ctx.scene.add(this.telur);
  }

  dialog(lines: Pair[], done: () => void) {
    ctx.ui.dialog(lines.map((l) => ({ who: L(P('Pak Darto', 'Darto')), text: L(l), face: 'darto' })), done);
  }

  private stop() {
    const h = this.npc;
    const b = ctx.cat.body;
    h.state = 'look';
    h.stateT = -60;
    h.lookAt.set(b.x, 0, b.z);
    h.model.setMouth('grin');
  }
  private resume() {
    const h = this.npc;
    h.model.setMouth('smile');
    if (this.cooking) {
      // back to his wok: keep cooking at the stop
      h.state = 'wait';
      h.stateT = 0;
      h.waitT = Math.max(2, COOK_T - this.cookT);
    } else {
      h.state = 'wait';
      h.stateT = 0;
      h.waitT = 1.2;
    }
  }

  talk() {
    const s = ctx.save.nasgor;
    this.stop();
    this.talked = true;
    const lines: Pair[] = [];
    if (!s.met) lines.push(...LINES.meet);
    s.met = true;
    lines.push(...(this.cooking ? LINES.cookHint : LINES.walkHint));
    sfx.voice(0.9, 0.1);
    this.dialog(lines, () => {
      this.resume();
      writeSave(ctx.save);
    });
  }

  beg() {
    const h = this.npc;
    const cat = ctx.cat;
    this.stop();
    cat.meow();
    if (this.gave) {
      this.dialog(LINES.noMore, () => this.resume());
      return;
    }
    this.gave = true;
    const s = ctx.save.nasgor;
    s.n++;
    this.dialog(LINES.give, () => {
      this.resume();
      // the omelette lands in front of the cat, straight into its mouth
      const t = this.telur;
      cat.model.carry.add(t);
      t.position.set(0, 0, 0);
      t.rotation.set(0, Math.PI / 2, 0);
      t.scale.setScalar(1);
      t.visible = true;
      cat.carrying = { id: 'telur', obj: t };
      sfx.pop();
      ctx.fx.hearts(h.body.x, h.body.y + 2, h.body.z, 3);
      ctx.ui.toast('🍳 ' + tr('telurGot'), 2.4);
      addCoins(3);
      ctx.album?.check();
      writeSave(ctx.save);
    });
  }

  stealKerupuk() {
    const cat = ctx.cat;
    const h = this.npc;
    sfx.paper();
    cat.model.carry.add(this.chip);
    this.chip.position.set(0, 0, 0);
    this.chip.rotation.set(0, 0, 0);
    this.chip.scale.setScalar(0.9);
    cat.carrying = { id: 'kerupuk_nasgor', obj: this.chip };
    doMischief('kerupuk_nasgor');
    h.say(LINES.kerupuk, 1.8, 'shout');
  }

  /** the cat let go of / ate the stolen cracker: he puts a new one on the jar */
  refill() {
    ctx.after(2, () => {
      if (ctx.cat.carrying?.obj === this.chip) return;
      this.jar.add(this.chip);
      this.chip.position.set(0.05, 0.42, 0);
      this.chip.rotation.set(0, 0, 0.35);
      this.chip.scale.setScalar(1);
      this.chip.visible = true;
    });
  }

  update(dt: number) {
    const h = this.npc;
    const t = ctx.time;
    this.cart.visible = h.active;
    if (!h.active) return;
    // cooking at the stop in front of the Warung
    const atStop = h.state === 'wait' && h.pathI === STOP_I && Math.hypot(h.body.x - h.path[STOP_I].x, h.body.z - h.path[STOP_I].z) < 0.6;
    if (atStop && !this.cooking && h.stateT < 0.5) {
      this.cooking = true;
      this.cookT = 0;
      h.waitT = COOK_T;
    }
    if (this.cooking) {
      this.cookT += dt;
      if (h.state === 'patrol' || (h.state === 'wait' && h.pathI !== STOP_I)) this.cooking = false;
    }
    // the cart keeps the heading he walks with (he turns to chat, the cart doesn't)
    if (h.state === 'patrol' && Math.hypot(h.body.vx, h.body.vz) > 0.2) this.cartYaw = angleLerp(this.cartYaw, Math.atan2(h.body.vx, h.body.vz), 1 - Math.exp(-4 * dt));
    {
      const f = this.cartFrame();
      this.cart.position.set(f.cx, h.body.y, f.cz);
      this.cart.rotation.y = this.cartYaw;
    }
    this.flame.visible = this.cooking && Math.sin(t * 2.3) > -0.2;
    if (this.flame.visible) {
      const s = 0.8 + 0.35 * Math.abs(Math.sin(t * 11));
      this.flame.scale.set(s, s * (1 + 0.4 * Math.sin(t * 17)), s);
    }
    this.glow.scale.setScalar(this.cooking ? 1 + 0.08 * Math.sin(t * 9) : 0.75);
    // spatula: taps the wok (tek tek tek) while walking and stirs while cooking
    this.tekT -= dt;
    const walking = h.state === 'patrol';
    if (walking || this.cooking) {
      this.spatula.rotation.x = Math.sin(t * (this.cooking ? 9 : 6)) * 0.4;
      const near = Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < 22;
      if (this.tekT <= 0 && near && ctx.mode === 'play') {
        this.tekT = this.cooking ? 2.2 : 3.2;
        for (let i = 0; i < 3; i++) sfx.tone(1900, 0.05, 'square', 0.05, i * 0.17, 1500);
        if (this.cooking) sfx.noise(0.6, 0.06, 'highpass', 3000, 0.7, 0.55); // sizzle
        if (Math.random() < 0.35) h.say(pick(LINES.idle), 1.8);
      }
      if (this.cooking && Math.random() < dt * 3) {
        const p = new THREE.Vector3();
        this.flame.getWorldPosition(p);
        ctx.fx.burst(p.x, p.y + 0.2, p.z, 0xdddddd, 1, { speed: 0.3, up: 1.2, size: 0.06, life: 1.2, g: -1 });
      }
    } else this.spatula.rotation.x = 0;
    // the cart is solid: push the cat out sideways (it can still jump on top: steel top at 1.07)
    const cb = ctx.cat.body;
    if (cb.y < 1.0) {
      const f = this.cartFrame();
      const dx = cb.x - f.cx, dz = cb.z - f.cz;
      const along = dx * f.fx + dz * f.fz, side = dx * f.fz - dz * f.fx;
      const hl = CART.len / 2 + 0.2, hw = CART.w / 2 + 0.2;
      if (Math.abs(along) < hl && Math.abs(side) < hw) {
        const ps = Math.sign(side || 1) * hw - side;
        cb.x += f.fz * ps;
        cb.z += -f.fx * ps;
      }
    }
  }
}
