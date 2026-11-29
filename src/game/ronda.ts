// Ronda Malam (weekly drop "Ronda Malam & Nasi Goreng").
// - Pos Ronda: a little wooden guard hut on the grass west of the park (bale, kentongan, termos, TV)
//   * mischief 'kentongan': hop up and bang the kentongan (TONG TONG TONG, very loud)
//   * mischief 'tidur_ronda': nap on the bale
// - Pak Hansip (nights only): dark green Linmas uniform, cap, sarung over the shoulder, flashlight.
//   Walks from the pos along the park sidewalk, crosses the street at x -20 and goes along the
//   home-side sidewalk to x 6, then back. His torch beam lights a pool on the ground ahead of him,
//   sweeping left and right. A cat caught in the beam gets a friendly telling-off (no chase).
//   A cat hiding in a cardboard box is not seen.
//   * "Senter Jatuh": every night his little spare torch is lying somewhere (blinking): Ambil, bring it
//     back, Kasih. The first time he gives the "Senter kepala" head lamp (it really lights the ground
//     at night); later +5 coins.
//   * sneak right up behind him without being in the beam = "ninja" (once per night); 3 nights gives
//     the sticker "Ninja Malam"
import * as THREE from 'three';
import { ctx, pick, angleDiff } from '../ctx';
import { Human } from '../entities/npc';
import { L, tr, type Pair } from '../i18n';
import { sfx } from '../audio';
import { writeSave } from '../save';
import { StaticBuilder, mbox, lam } from '../world/builder';
import { doMischief, addCoins } from './mischief';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** the pos ronda: bale x -44.4..-40.8, z 6.4..8.6 (front faces the street, -z) */
export const POS = { x0: -44.4, x1: -40.8, z0: 6.4, z1: 8.6, bale: 0.5 };
export const KENTONGAN_POS = V(-41.15, 1.15, 6.25);
export const BALE_NAP = V(-42.9, 0.55, 7.5);

/** where tonight's spare torch can be lying (all on the ground, reachable) */
export const SENTER_SPOTS: { id: string; pos: THREE.Vector3; name: Pair }[] = [
  { id: 'rumput', pos: V(-35.5, 0, 13.5), name: P('di rumput sebelah pos ronda', 'on the grass next to the guard hut') },
  { id: 'trotoar', pos: V(-24, 0.15, 4.3), name: P('di trotoar depan taman', 'on the sidewalk by the park') },
  { id: 'belakang', pos: V(-42.6, 0, 10.2), name: P('di belakang pos ronda', 'behind the guard hut') },
];

const LINES = {
  idle: [P('Siskamling! Jaga kampung!', 'Neighbourhood watch!'), P('Ronda... ronda...', 'On patrol... on patrol...'), P('Hoaahm... ngantuk juga, ya.', 'Yaawn... getting sleepy.'), P('Aman, aman!', 'All clear!')],
  meet: [P('Eh, ada kucing begadang! Aku Pak Hansip, lagi ronda jaga kampung.', "Oh, a kitty up late! I'm the night guard, on patrol.")],
  ask: [P('Tadi senter kecilku jatuh {where}. Tolong carikan, ya? Senternya kedip-kedip, kok.', 'My little torch fell {where}. Could you find it? It blinks.')],
  thanksFirst: [
    P('Wah, senterku ketemu! Makasih, pus pintar!', 'My torch! Thank you, clever kitty!'),
    P('Ini, senter kepala buat kamu. Biar terang kalau jalan malam-malam!', 'Here, a head lamp for you. So you can see at night!'),
  ],
  thanks: [P('Makasih lagi, pus! Kamu teman ronda terbaik.', 'Thanks again, kitty! Best patrol buddy.'), P('Ketemu lagi! Nih, ikan buat kamu.', "Found again! Here's a fish for you.")],
  later: [P('Malam ini aman, berkat kamu juga!', "All safe tonight, thanks to you too!"), P('Jangan begadang terus, ya, pus!', "Don't stay up too late, kitty!")],
  beam: [P('Hayo! Kucing siapa ini?', 'Hey! Whose kitty is this?'), P('Kena senter! Ayo pulang, pus!', 'Caught in the light! Go home, kitty!'), P('Eh, ketahuan!', 'Spotted you!')],
  bang: [P('Lho, siapa yang mukul kentongan?!', 'Hey, who is banging the kentongan?!'), P('Waduh, kentongannya bunyi sendiri?', 'Huh, the kentongan rang by itself?')],
};

function radialTex(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const POOL_MAT = () => new THREE.MeshBasicMaterial({ map: radialTex('rgba(255,236,160,0.8)', 'rgba(255,236,160,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

function signTex(lines: string[], w = 256, h = 80) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbc02d';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#212121';
  g.lineWidth = 5;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#212121';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 34px DejaVu Sans, Arial, sans-serif';
  g.fillText(lines[0], w / 2, h * 0.38);
  g.font = '20px DejaVu Sans, Arial, sans-serif';
  g.fillText(lines[1], w / 2, h * 0.75);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** a small torch (flashlight) pointing along +z, origin at its middle */
export function torchMesh(scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), lam(0x263238));
  body.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.07, 8), lam(0xfbc02d));
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.13;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
  lens.position.z = 0.166;
  const btn = mbox(0.02, 0.015, 0.04, 0xe53935, 0, 0.038, -0.02);
  g.add(body, head, lens, btn);
  g.scale.setScalar(scale);
  return g;
}

export class Ronda {
  npc: Human;
  /** spare torch lying somewhere tonight */
  senter: THREE.Group;
  senterGlow: THREE.Mesh;
  spotI = 0;
  returned = false;
  talked = false;
  /** beam: cone + ground pool */
  beam: THREE.Mesh;
  pool: THREE.Mesh;
  spot = new THREE.Vector3();
  inBeamT = 0; // >0 right after the cat was in the beam (no ninja then)
  scoldCd = 0;
  ninjaToday = false;
  scolded = 0; // times tonight (tests)
  /** kentongan swing */
  kent: THREE.Group;
  kentSwing = 0;
  tv: THREE.Mesh;
  /** the cat's head lamp pool (cosmetic 'senterKepala' at night) */
  catPool: THREE.Mesh;

  constructor() {
    const pts = ctx.world.pts;
    pts.posRonda = V(-42.6, 0, 5.4);
    pts.hansip = V(-45.3, 0, 6.2); // west of the hut, clear of the front steps
    this.buildPos();

    // dark green Linmas uniform, long sleeves + long trousers, cap, boots, moustache
    const h = new Human('hansip', { skin: 0xa86f45, top: 'seragam', topC: 0x3f5a2c, long: true, bottom: 'celana', botC: 0x2f3d22, head: 'topiPet', headC: 0x34502a, shoes: 0x111111, boots: true, mustache: true }, 'adult', pts.hansip, { x0: -47, z0: -6, x1: 9, z1: 12 }, 0.85);
    // pos → park sidewalk → across the street at x -20 → home-side sidewalk to x 6 → back
    h.path = [V(-45.3, 0, 6.2), V(-45.3, 0, 4.3), V(-20, 0, 4.3), V(-20, 0, -4.3), V(6, 0, -4.3), V(-20, 0, -4.3), V(-20, 0, 4.3), V(-45.3, 0, 4.3)];
    h.speed = 1.15;
    h.idleLines = LINES.idle;
    h.owns = [];
    this.npc = h;
    ctx.npcs.push(h);
    // sarung slung over the left shoulder (checked plaid), in rig units on the torso
    {
      const torso = h.model.n.torso;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 32;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#7b1f2b';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = 'rgba(255,214,120,0.55)';
      for (let i = 0; i < 32; i += 8) { g.fillRect(i, 0, 3, 32); g.fillRect(0, i, 32, 3); }
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      const m = new THREE.MeshLambertMaterial({ map: t });
      const band = (z: number) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.06), m);
        b.position.set(0, 0.68, z);
        b.rotation.z = -0.72;
        torso.add(b);
      };
      band(0.355);
      band(-0.355);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.74), m);
      top.position.set(0.3, 1.22, 0);
      torso.add(top);
    }
    // torch in the right hand (rig units), pointing forward
    const torch = torchMesh(1 / h.model.inner.scale.x * 1.1);
    torch.position.set(0, -0.05, 0.12);
    torch.rotation.x = -0.2;
    h.model.hand.add(torch);
    // beam cone (apex at the origin, base along +z, length 1) + ground pool
    {
      const g = new THREE.ConeGeometry(1, 1, 14, 1, true);
      g.translate(0, -0.5, 0);
      g.rotateX(-Math.PI / 2);
      this.beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      this.beam.renderOrder = 3;
      this.pool = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), POOL_MAT());
      this.pool.rotation.x = -Math.PI / 2;
      this.pool.renderOrder = 2;
      ctx.scene.add(this.beam, this.pool);
    }
    this.catPool = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), POOL_MAT());
    this.catPool.rotation.x = -Math.PI / 2;
    this.catPool.renderOrder = 2;
    this.catPool.visible = false;
    ctx.scene.add(this.catPool);

    // tonight's spare torch + a blinking glow under it
    this.senter = torchMesh(1.5);
    this.senterGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), POOL_MAT());
    this.senterGlow.rotation.x = -Math.PI / 2;
    this.senterGlow.renderOrder = 2;
    ctx.scene.add(this.senter, this.senterGlow);

    const I = ctx.interact;
    const near = (r: number) => Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < r && Math.abs(ctx.cat.body.y - h.body.y) < 1.2;
    const calm = () => h.active && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look');
    const npcPos = new THREE.Vector3();
    I.add({
      id: 'hansip',
      label: () => (this.carrying() ? 'a_give' : 'a_talk'),
      icon: () => (this.carrying() ? '🔦' : '💬'),
      pos: npcPos,
      r: 1.8,
      yTol: 1.2,
      priority: 0.5,
      enabled: () => {
        npcPos.set(h.body.x, h.body.y, h.body.z);
        return calm() && near(1.8) && (this.carrying() || (!ctx.cat.carrying && !this.talked));
      },
      act: () => this.talk(),
    });
    I.add({
      id: 'senter_ambil',
      label: 'a_take',
      icon: '🔦',
      pos: this.senterPos(),
      r: 1.0,
      yTol: 0.7,
      priority: -0.3,
      enabled: () => h.active && !this.returned && !ctx.cat.carrying && this.senter.parent === ctx.scene,
      act: () => this.take(),
    });
    I.add({
      id: 'kentongan',
      mischief: 'kentongan',
      label: 'a_hit',
      icon: '🥁',
      pos: V(KENTONGAN_POS.x, 0, KENTONGAN_POS.z - 0.45),
      r: 0.95,
      yTol: 0.8,
      enabled: () => !ctx.cat.carrying && this.kentSwing <= 0,
      act: () => this.bang(),
    });
    I.add({
      id: 'tidur_ronda',
      mischief: 'tidur_ronda',
      label: 'a_sleep',
      icon: '💤',
      pos: V(BALE_NAP.x, 0, POS.z0 + 0.2),
      r: 1.0,
      yTol: 0.8,
      enabled: () => !ctx.cat.carrying && !ctx.day.doneToday.has('tidur_ronda'),
      act: () => {
        ctx.cat.sleepAt(BALE_NAP.clone(), Math.PI, () => doMischief('tidur_ronda'));
      },
    });
    this.reset();
  }

  /** the hut: bale, posts, half wall, gable roof, sign, kentongan, termos + cups, little TV */
  private buildPos() {
    const S = new StaticBuilder();
    const { x0, x1, z0, z1, bale } = POS;
    const wood = 0x8a5a36, woodL = 0xb88a5a, woodD = 0x6d4528;
    // bale (bamboo-slat platform on short legs)
    S.mm(x0, 0, z0, x1, bale - 0.06, z1, woodD, { collide: false, jitter: 0.02 });
    for (let x = x0 + 0.02; x < x1 - 0.05; x += 0.24) S.mm(x, bale - 0.06, z0, x + 0.2, bale, z1, woodL, { collide: false, jitter: 0.01 });
    // ONE collider for the whole bale: a split collider made step-up order-dependent (ceilAt saw the top slab as a ceiling)
    S.mm(x0, 0, z0, x1, bale, z1, 0, { visible: false, cam: false });
    // a wooden step in front (the bale is 0.5 m high, the cat steps up only ~0.26 m): walk straight in
    // two low steps (0.17 + 0.17 + 0.16 rises, all under the cat's step height)
    S.mm(-43.2, 0, z0 - 0.8, -41.6, 0.17, z0, woodD, { jitter: 0.01 });
    S.mm(-43.2, 0.13, z0 - 0.8, -41.6, 0.17, z0 - 0.4, woodL, { collide: false, jitter: 0.01 });
    S.mm(-43.2, 0.17, z0 - 0.4, -41.6, 0.34, z0, woodD, { jitter: 0.01 });
    S.mm(-43.2, 0.3, z0 - 0.4, -41.6, 0.34, z0, woodL, { collide: false, jitter: 0.01 });
    // posts
    for (const x of [x0 + 0.07, x1 - 0.07]) for (const z of [z0 + 0.07, z1 - 0.07]) S.box(x, 0, z, 0.14, 2.3, 0.14, wood, { cam: false });
    // back half wall + side rails
    S.mm(x0, bale, z1 - 0.1, x1, 1.45, z1, woodL, { cam: false });
    for (let x = x0 + 0.1; x < x1; x += 0.36) S.mm(x, bale, z1 - 0.12, x + 0.04, 1.45, z1 - 0.1, woodD, { collide: false, jitter: 0 });
    S.mm(x0, 0.95, z0 + 0.14, x0 + 0.08, 1.02, z1 - 0.1, wood, { collide: false });
    S.mm(x1 - 0.08, 0.95, z0 + 0.14, x1, 1.02, z1 - 0.1, wood, { collide: false });
    // gable roof, ridge along x (two sloped slabs) + a flat collider on top so the cat can't drop through
    const cz = (z0 + z1) / 2, half = (z1 - z0) / 2 + 0.35, rise = 0.7, ang = Math.atan2(rise, half), len = Math.hypot(rise, half);
    S.rot((x0 + x1) / 2, 2.3 + rise / 2, cz - half / 2, x1 - x0 + 0.6, 0.07, len, 0, 0x7f9aa8, ang);
    S.rot((x0 + x1) / 2, 2.3 + rise / 2, cz + half / 2, x1 - x0 + 0.6, 0.07, len, 0, 0x7f9aa8, -ang);
    S.mm(x0 - 0.3, 2.95, cz - 0.05, x1 + 0.3, 3.02, cz + 0.05, 0x5f7a88, { collide: false });
    S.mm(x0 - 0.3, 2.3, z0 - 0.35, x1 + 0.3, 2.45, z1 + 0.35, 0, { visible: false, cam: false });
    S.mm(x0, 2.22, z0 - 0.02, x1, 2.32, z0 + 0.1, woodD, { collide: false }); // front beam
    // termos + two coffee cups + a little TV on the bale
    S.box(x1 - 0.45, bale, z1 - 0.35, 0.16, 0.36, 0.16, 0xd32f2f, { collide: false });
    S.box(x1 - 0.45, bale + 0.36, z1 - 0.35, 0.1, 0.06, 0.1, 0xeeeeee, { collide: false });
    for (const dx of [-0.75, -0.95]) S.box(x1 + dx, bale, z1 - 0.32, 0.08, 0.09, 0.08, 0xfafafa, { collide: false });
    S.box(x0 + 0.55, bale, z1 - 0.35, 0.5, 0.36, 0.32, 0x37474f, { collide: false });
    S.box(x0 + 0.55, bale + 0.36, z1 - 0.35, 0.08, 0.14, 0.04, 0x222222, { collide: false });
    // a sandal pair in front + a jerigen
    S.box(-42.2, 0, z0 - 0.35, 0.12, 0.03, 0.26, 0x1e88e5, { collide: false });
    S.box(-42.0, 0, z0 - 0.33, 0.12, 0.03, 0.26, 0x1e88e5, { collide: false });
    const mesh = S.build(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    mesh.name = 'posRonda';
    ctx.scene.add(mesh);
    for (const c of S.colliders) ctx.world.phys.add(c);
    // TV screen (flickers at night)
    this.tv = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshBasicMaterial({ color: 0x223344 }));
    // facing -z (the street side, towards the bale's open front)
    this.tv.position.set(x0 + 0.55, bale + 0.19, z1 - 0.35 - 0.165);
    this.tv.rotation.y = Math.PI;
    ctx.scene.add(this.tv);
    // sign POS RONDA on the front beam
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), new THREE.MeshLambertMaterial({ map: signTex(['POS RONDA', 'SISKAMLING']) }));
    sign.position.set((x0 + x1) / 2, 2.0, z0 - 0.04);
    sign.rotation.y = Math.PI;
    ctx.scene.add(sign);
    // kentongan hanging from the front beam
    this.kent = new THREE.Group();
    const rope = mbox(0.02, 0.32, 0.02, 0x3e2723, 0, -0.16, 0);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 8), lam(0x9c6b3e));
    k.position.y = -0.67;
    const slot = mbox(0.04, 0.42, 0.03, 0x2a1e14, 0, -0.67, -0.1);
    const bandA = mbox(0.24, 0.04, 0.24, 0x5d4037, 0, -0.42, 0);
    const bandB = mbox(0.24, 0.04, 0.24, 0x5d4037, 0, -0.92, 0);
    this.kent.add(rope, k, slot, bandA, bandB);
    this.kent.position.set(KENTONGAN_POS.x, 2.22, KENTONGAN_POS.z);
    ctx.scene.add(this.kent);
    // the pemukul (beater) leaning on the post
    const stick = mbox(0.04, 0.5, 0.04, 0x6d4c33, 0, 0, 0);
    stick.position.set(x1 + 0.02, 0.25, z0 - 0.08);
    stick.rotation.z = 0.25;
    ctx.scene.add(stick);
    // zone for the area banner
    ctx.world.zones.push({ id: 'ronda', x0: -46, z0: 5.2, x1: -36, z1: 12 });
  }

  senterPos() {
    return SENTER_SPOTS[this.spotI].pos;
  }
  carrying() {
    return ctx.cat.carrying?.id === 'senter';
  }

  /** new day/night: a new spare torch lies somewhere */
  reset() {
    this.returned = false;
    this.talked = false;
    this.ninjaToday = false;
    this.scolded = 0;
    this.inBeamT = 0;
    this.scoldCd = 0;
    this.kentSwing = 0;
    this.kent.rotation.set(0, 0, 0);
    this.spotI = ctx.forceSenterSpot ?? Math.floor(Math.random() * SENTER_SPOTS.length);
    const it = ctx.interact.list.find((i: any) => i.id === 'senter_ambil');
    if (it) it.pos = this.senterPos();
    this.home();
  }

  /** put the spare torch back where it was lying */
  home() {
    const p = this.senterPos();
    ctx.scene.add(this.senter);
    this.senter.position.set(p.x, p.y + 0.06, p.z);
    this.senter.rotation.set(0, 0.7, Math.PI / 2);
    this.senter.scale.setScalar(1.5);
  }

  dropped() {
    this.home();
    const p = this.senterPos();
    ctx.fx.sparkle(p.x, p.y + 0.5, p.z, 5);
    ctx.ui.toast('🔦 ' + tr('senterBack'), 2.2);
  }

  take() {
    const cat = ctx.cat;
    cat.model.carry.add(this.senter);
    this.senter.position.set(0, 0, 0);
    this.senter.rotation.set(0, Math.PI / 2, 0);
    this.senter.scale.setScalar(1.2);
    cat.carrying = { id: 'senter', obj: this.senter };
    sfx.pop();
    ctx.ui.toast('🔦 ' + tr('senterGot'), 2.4);
  }

  dialog(lines: Pair[], done: () => void, vars: Record<string, string> = {}) {
    const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
    ctx.ui.dialog(lines.map((l) => ({ who: L(P('Pak Hansip', 'Night Guard')), text: fill(L(l)), face: 'hansip' })), done);
  }

  talk() {
    const h = this.npc;
    const s = ctx.save.ronda;
    const b = ctx.cat.body;
    h.state = 'look';
    h.stateT = -60;
    h.lookAt.set(b.x, 0, b.z);
    h.model.setMouth('grin');
    const end = () => {
      h.state = 'wait';
      h.stateT = 0;
      h.waitT = 1.2;
      h.model.setMouth('smile');
    };
    if (this.carrying()) {
      const obj = this.senter;
      ctx.cat.carrying = null;
      obj.parent?.remove(obj);
      this.returned = true;
      this.talked = true;
      s.n++;
      const first = !s.got;
      s.got = true;
      s.met = true;
      ctx.fx.hearts(h.body.x, h.body.y + 2, h.body.z, 5);
      sfx.jingle();
      this.dialog(first ? LINES.thanksFirst : [pick(LINES.thanks)], () => {
        end();
        if (first) {
          ctx.save.owned['head:senterKepala'] = true;
          addCoins(15);
          ctx.ui.banner('🔦', tr('reward', { r: '' }).replace(':', '').trim(), `${tr('senterItem')} · +15 🐟`, 0);
        } else {
          addCoins(5);
          ctx.ui.toast('🔦 +5 🐟', 2);
        }
        ctx.album?.check();
        writeSave(ctx.save);
      });
      return;
    }
    this.talked = true;
    const lines: Pair[] = [];
    if (!s.met) lines.push(...LINES.meet);
    s.met = true;
    lines.push(...(this.returned ? [pick(LINES.later)] : LINES.ask));
    sfx.voice(0.85, 0.1);
    this.dialog(lines, () => {
      end();
      writeSave(ctx.save);
      if (!this.returned) ctx.ui.toast('🔦 ' + L(SENTER_SPOTS[this.spotI].name), 2.6);
    }, { where: L(SENTER_SPOTS[this.spotI].name) });
  }

  bang() {
    const cat = ctx.cat;
    const b = cat.body;
    cat.yaw = Math.atan2(KENTONGAN_POS.x - b.x, KENTONGAN_POS.z - b.z);
    b.vy = 5.6; // a hop up to the kentongan
    b.onGround = false;
    cat.doAction('paw', 0.4);
    this.kentSwing = 2.4;
    // TONG TONG TONG (hollow wood)
    for (let i = 0; i < 3; i++) {
      sfx.tone(330, 0.22, 'triangle', 0.32, i * 0.3, 250);
      sfx.tone(660, 0.08, 'square', 0.06, i * 0.3);
      sfx.noise(0.06, 0.15, 'bandpass', 900, 2, i * 0.3);
    }
    ctx.fx.burst(KENTONGAN_POS.x, KENTONGAN_POS.y, KENTONGAN_POS.z, 0xfff3b0, 8, { speed: 2, up: 1.5, size: 0.05, life: 0.6 });
    ctx.camRig.shake = 0.2;
    ctx.after(0.2, () => doMischief('kentongan'));
    const h = this.npc;
    if (h.active && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look')) ctx.after(0.9, () => h.say(LINES.bang, 2, 'shout'));
  }

  update(dt: number) {
    const h = this.npc;
    const t = ctx.time;
    const night = ctx.weatherSys?.kind === 'malam';
    const cat = ctx.cat;
    const cb = cat.body;
    // kentongan swing
    if (this.kentSwing > 0) {
      this.kentSwing = Math.max(0, this.kentSwing - dt);
      this.kent.rotation.x = Math.sin(this.kentSwing * 9) * this.kentSwing * 0.18;
    }
    // TV flickers at night (someone left it on)
    {
      const m = this.tv.material as THREE.MeshBasicMaterial;
      if (night) m.color.setHSL(0.55 + 0.08 * Math.sin(t * 1.7), 0.5, 0.45 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 2.1));
      else m.color.setHex(0x223344);
    }
    // the cat's head lamp
    const lamp = night && ctx.save.look?.head === 'senterKepala' && cat.model.root.visible && ctx.mode !== 'menu';
    this.catPool.visible = lamp;
    if (lamp) {
      const f = cat.forward();
      const g = ctx.world.phys.groundAt(cb.x + f.x * 1.3, cb.z + f.z * 1.3, 0.05, cb.y + 0.5);
      this.catPool.position.set(cb.x + f.x * 1.3, g + 0.03, cb.z + f.z * 1.3);
    }
    // spare torch: visible + blinking only while he is out (nights)
    const lying = this.senter.parent === ctx.scene;
    this.senter.visible = lying ? h.active && !this.returned : true;
    this.senterGlow.visible = lying && h.active && !this.returned;
    if (this.senterGlow.visible) {
      const p = this.senterPos();
      this.senterGlow.position.set(p.x, p.y + 0.02, p.z);
      this.senterGlow.scale.setScalar(0.7 + 0.35 * (0.5 + 0.5 * Math.sin(t * 5)));
    }
    if (!h.active) {
      this.beam.visible = this.pool.visible = false;
      return;
    }
    // the beam: from his hand to a pool 2.7 m ahead, sweeping a little
    const sweep = h.state === 'wait' ? Math.sin(t * 1.1) * 0.6 : Math.sin(t * 1.6) * 0.25;
    const a = h.yaw + sweep;
    const hb = h.body;
    const sx = hb.x + Math.sin(a) * 2.7, sz = hb.z + Math.cos(a) * 2.7;
    const sy = ctx.world.phys.groundAt(sx, sz, 0.05, hb.y + 0.8);
    this.spot.set(sx, sy, sz);
    const ax = hb.x + Math.sin(h.yaw) * 0.35 + Math.cos(h.yaw) * -0.22, az = hb.z + Math.cos(h.yaw) * 0.35 - Math.sin(h.yaw) * -0.22, ay = hb.y + 0.98;
    this.beam.visible = this.pool.visible = true;
    this.beam.position.set(ax, ay, az);
    this.beam.lookAt(this.spot);
    const len = Math.hypot(sx - ax, sy - ay, sz - az);
    this.beam.scale.set(0.85, 0.85, len);
    this.pool.position.set(sx, sy + 0.03, sz);
    // caught in the beam: a friendly telling-off (no chase)
    this.inBeamT = Math.max(0, this.inBeamT - dt);
    this.scoldCd = Math.max(0, this.scoldCd - dt);
    const playing = ctx.mode === 'play' && !ctx.dialogOpen;
    const calm = h.state === 'patrol' || h.state === 'wait';
    const hidden = !!ctx.catHidden?.();
    if (playing && calm && !hidden && Math.hypot(cb.x - sx, cb.z - sz) < 1.05 && Math.abs(cb.y - sy) < 1.3) {
      this.inBeamT = 3;
      if (this.scoldCd <= 0) {
        this.scoldCd = 7;
        this.scolded++;
        h.say(LINES.beam, 2.2, 'shout');
        sfx.tone(2200, 0.18, 'square', 0.05, 0);
        sfx.tone(2200, 0.3, 'square', 0.05, 0.24);
        ctx.ui.toast('🔦 ' + tr('beamCaught'), 2.2);
        ctx.camRig.shake = 0.12;
      }
    }
    // ninja: right behind him without being lit (once per night)
    if (playing && calm && !this.ninjaToday && this.inBeamT <= 0) {
      const dx = cb.x - hb.x, dz = cb.z - hb.z, d = Math.hypot(dx, dz);
      if (d < 1.5 && d > 0.2 && Math.abs(cb.y - hb.y) < 0.8 && Math.abs(angleDiff(h.yaw, Math.atan2(dx, dz))) > 2.1) this.ninja();
    }
  }

  ninja() {
    this.ninjaToday = true;
    const s = ctx.save.ronda;
    s.ninja++;
    sfx.sparkle();
    ctx.fx.sparkle(ctx.cat.body.x, ctx.cat.body.y + 0.6, ctx.cat.body.z, 6);
    ctx.ui.toast('🥷 ' + tr('ninjaToast', { n: Math.min(3, s.ninja) }), 2.6);
    ctx.album?.check();
    writeSave(ctx.save);
  }
}
