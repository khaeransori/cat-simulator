// Pak Slamet, the park gardener (weekly drop "Kebun Taman Pak Slamet").
// - daytime only: walks a loop around the park lawn. At the flower bed he waters the plants with his
//   gembor (water drips from the spout), at the garden tap he refills it, at the leaf pile he sweeps
//   with his sapu lidi. Rain: he skips the watering ("the sky waters them today"), night: home.
// - talk: grasshoppers (belalang) are nibbling his flowers. Shoo 3 of them (Kejar) and report back
//   (Lapor): the first time he gives the "Kalung melati" (+15 coins), later +5. 3 days = sticker
//   "Penjaga Kebun". Grasshoppers shooed before the talk count too.
// - two new park mischiefs, always available: bite the garden hose (it sprays a fountain, brrr!) and
//   jump into his leaf pile (leaves everywhere). He reacts if he is close; a scattered pile gets swept
//   up again the next time he reaches it.
import * as THREE from 'three';
import { ctx, pick, rand } from '../ctx';
import { Human } from '../entities/npc';
import { L, tr, type Pair } from '../i18n';
import { sfx } from '../audio';
import { writeSave } from '../save';
import { mbox, lam } from '../world/builder';
import { doMischief, addCoins } from './mischief';
import { weatherNow } from './weather';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** his loop: water the bed (south side), water the bed (east side), refill at the tap, sweep the leaves */
export const SLAMET_PATH = [V(-3.5, 0, 13.2), V(0.1, 0, 10.5), V(6.5, 0, 7.1), V(7.1, 0, 13.5)];
/** what he does at each stop, and which way he faces (yaw) */
const STOPS: { act: 'water' | 'refill' | 'sweep'; yaw: number; wait: number }[] = [
  { act: 'water', yaw: Math.PI, wait: 7 },
  { act: 'water', yaw: -Math.PI / 2, wait: 6 },
  { act: 'refill', yaw: Math.PI * 0.75, wait: 3.5 },
  { act: 'sweep', yaw: Math.PI * 0.8, wait: 5 },
];
export const TAP_POS = V(7.2, 0, 6.3);
export const HOSE_END = V(4.9, 0, 9.3);
export const SELANG_POS = V(5.15, 0, 9.0);
export const DAUN_POS = V(8.0, 0, 12.4);
/** where the grasshoppers sit (3 picked per day), all on the open lawn around the flower bed */
export const BUG_SPOTS = [V(-0.3, 0, 8.0), V(0.6, 0, 12.9), V(-7.2, 0, 12.8), V(4.2, 0, 7.4), V(5.6, 0, 11.4), V(-7.0, 0, 9.2)];
export const BUGS_NEEDED = 3;

const LINES = {
  idle: [P('Siram dulu biar bunganya segar.', 'Watering so the flowers stay fresh.'), P('Hmm, daunnya rontok terus...', 'Hmm, the leaves keep falling...'), P('Tanaman juga butuh minum, lho.', 'Plants need a drink too, you know.')],
  rain: [P('Hari ini tanaman disiram hujan, hehe.', 'Today the rain waters the plants, hehe.')],
  meet: [P('Eh, ada kucing! Halo, pus. Aku Pak Slamet, tukang kebun taman ini.', "Oh, a kitty! Hello there. I'm Slamet, the park gardener.")],
  ask: [P('Aduh, belalang lagi banyak. Daun bunga-bungaku digigiti! Tolong usir {n} belalang di sekitar taman bunga, ya. Nanti lapor ke aku.', 'Oh dear, lots of grasshoppers. They nibble my flowers! Please shoo {n} grasshoppers around the flower bed, then come tell me.')],
  remind: [P('Belalangnya masih ada? Lompat ke arahnya, nanti dia kabur!', 'Still grasshoppers? Pounce at them and they hop away!')],
  thanksFirst: [
    P('Wah, belalangnya sudah pergi semua! Bunganya selamat. Makasih, pus!', 'All the grasshoppers are gone! The flowers are safe. Thank you, kitty!'),
    P('Ini, kalung melati dari kebunku. Wangi, kan?', 'Here, a jasmine garland from my garden. Smells nice, right?'),
  ],
  thanks: [P('Mantap! Kebunnya aman lagi. Nih, ikan buat kamu.', "Great! The garden is safe again. Here's a fish for you."), P('Kamu memang penjaga kebun yang hebat!', 'You are a great garden guard!')],
  later: [P('Bunganya aman hari ini. Makasih ya, pus!', 'The flowers are safe today. Thanks, kitty!'), P('Besok bantu lagi, ya!', 'Help me again tomorrow!')],
  hose: [P('Waduh, selangnya digigit!', 'Oh no, the hose got bitten!'), P('Eeeh, airnya muncrat!', 'Heeey, the water is spraying!')],
  leaves: [P('Yaaah, daunku berantakan!', 'Oh nooo, my leaf pile!'), P('Eh eh, itu daun mau kubuang!', "Hey hey, I was about to bin those leaves!")],
  resweep: [P('Daunnya berantakan lagi... sapu lagi, deh.', 'The leaves are all over again... sweep, sweep.')],
  dug: [P('Lho, kok tanah bunganya digali?', 'Huh, who dug up my flower bed?')],
};

interface Bug {
  g: THREE.Group;
  home: THREE.Vector3;
  pos: THREE.Vector3;
  state: 'idle' | 'fly' | 'gone';
  t: number;
  hopT: number;
  hop: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  vel: THREE.Vector3;
}

function bugMesh() {
  const g = new THREE.Group();
  const body = lam(0x7cb342), dark = lam(0x558b2f), leg = lam(0x33691e);
  g.add(mbox(0.08, 0.07, 0.24, body, 0, 0.07, 0));
  g.add(mbox(0.075, 0.08, 0.08, dark, 0, 0.09, 0.14));
  g.add(mbox(0.1, 0.02, 0.18, lam(0x9ccc65), 0, 0.115, -0.03)); // folded wings
  for (const s of [-1, 1]) {
    const hl = mbox(0.025, 0.12, 0.025, leg, s * 0.055, 0.09, -0.06); // big jumping legs
    hl.rotation.x = 0.9;
    g.add(hl, mbox(0.02, 0.05, 0.02, leg, s * 0.05, 0.025, 0.08));
    g.add(mbox(0.012, 0.012, 0.14, leg, s * 0.025, 0.15, 0.24)); // antennae
    g.add(mbox(0.022, 0.022, 0.022, lam(0x1b1b1b), s * 0.04, 0.11, 0.18));
  }
  g.scale.setScalar(1.35);
  return g;
}

export class Kebun {
  npc: Human;
  gembor = new THREE.Group();
  spout = new THREE.Object3D();
  pile = new THREE.Group();
  scattered = new THREE.Group();
  spray = new THREE.Group();
  bugs: Bug[] = [];
  /** daily state */
  talked = false;
  rewarded = false;
  shooed = 0;
  pileOff = false;
  sprayT = 0;
  hoseCd = 0;
  dripT = 0;
  /** what he is doing right now (tests) */
  doing: '' | 'water' | 'refill' | 'sweep' = '';
  /** tests: times he swept the scattered pile back up */
  swept = 0;

  constructor() {
    const pts = ctx.world.pts;
    pts.slamet = SLAMET_PATH[0].clone();
    pts.kebun = V(2, 0, 10);
    // old gardener: green long-sleeved shirt, long brown trousers, rubber boots, green cap, grey hair,
    // towel on the neck, sapu lidi in the right hand and a gembor (watering can) in the left
    const h = new Human('slamet', { skin: 0xa86f45, top: 'kaos', topC: 0x558b2f, long: true, bottom: 'celana', botC: 0x6d4c41, head: 'topi', headC: 0x33691e, hair: 0x9e9e9e, shoes: 0x263238, boots: true, towel: true, prop: 'sapuLidi' }, 'adult', pts.slamet, { x0: -14, z0: 5.5, x1: 11.2, z1: 18.5 }, 0.85);
    h.path = SLAMET_PATH.map((p) => p.clone());
    h.speed = 1.0;
    h.idleLines = LINES.idle;
    h.owns = [];
    this.npc = h;
    ctx.npcs.push(h);
    // the gembor in his left hand (world units inside a counter-scaled group)
    {
      const hand = new THREE.Group();
      hand.position.set(0.2, -0.95, 0);
      h.model.armL.add(hand);
      hand.add(this.gembor);
      this.gembor.scale.setScalar(1 / h.model.inner.scale.x);
      const zinc = lam(0x8fa3ad), zd = lam(0x6f848f);
      const can = new THREE.Group();
      can.position.set(0, -0.22, 0.02);
      can.add(mbox(0.16, 0.2, 0.26, zinc, 0, 0, 0));
      can.add(mbox(0.17, 0.025, 0.27, zd, 0, 0.1, 0));
      can.add(mbox(0.03, 0.03, 0.2, zd, 0, 0.17, -0.02)); // handle on top
      can.add(mbox(0.03, 0.08, 0.03, zd, 0, 0.13, 0.07));
      can.add(mbox(0.03, 0.08, 0.03, zd, 0, 0.13, -0.11));
      const sp = mbox(0.035, 0.035, 0.26, zd, 0, 0.03, 0.22);
      sp.rotation.x = -0.6;
      can.add(sp);
      can.add(mbox(0.07, 0.07, 0.03, zd, 0, 0.11, 0.33)); // rose
      this.spout.position.set(0, 0.11, 0.35);
      can.add(this.spout);
      this.gembor.add(can);
    }
    // garden tap + green hose lying on the grass
    {
      const g = new THREE.Group();
      g.add(mbox(0.08, 0.7, 0.08, 0x9e9e9e, TAP_POS.x, 0.35, TAP_POS.z));
      g.add(mbox(0.12, 0.08, 0.16, 0xbdbdbd, TAP_POS.x, 0.62, TAP_POS.z + 0.04));
      g.add(mbox(0.14, 0.03, 0.03, 0xd32f2f, TAP_POS.x, 0.7, TAP_POS.z + 0.04)); // red handle
      const pts2 = [V(TAP_POS.x, 0, TAP_POS.z + 0.1), V(6.6, 0, 7.4), V(6.3, 0, 8.3), V(5.6, 0, 8.9), HOSE_END];
      for (let i = 0; i < pts2.length - 1; i++) {
        const a = pts2[i], b = pts2[i + 1];
        const len = a.distanceTo(b);
        const seg = mbox(0.06, 0.05, len + 0.04, 0x43a047, (a.x + b.x) / 2, 0.03, (a.z + b.z) / 2);
        seg.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
        g.add(seg);
      }
      const noz = mbox(0.08, 0.07, 0.16, 0xffb300, HOSE_END.x - 0.06, 0.04, HOSE_END.z + 0.06);
      noz.rotation.y = Math.atan2(-0.6, 0.6);
      g.add(noz);
      ctx.scene.add(g);
      // the water fountain when the hose is bitten (a few stacked translucent columns + drops)
      const wm = new THREE.MeshLambertMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.6 });
      for (let i = 0; i < 4; i++) this.spray.add(mbox(0.09 - i * 0.015, 0.4, 0.09 - i * 0.015, wm, 0, 0.2 + i * 0.4, 0));
      this.spray.position.copy(HOSE_END);
      this.spray.visible = false;
      ctx.scene.add(this.spray);
    }
    // leaf pile (swept up) + the scattered version, and a wheelbarrow (angkong) next to it
    {
      const cols = [0xc77d2b, 0xe0a33a, 0x8d6e3f, 0xd9822b, 0xb5893c, 0x9e7b3a];
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, r = 0.08 + (i % 5) * 0.09;
        const m = mbox(0.24, 0.07, 0.18, cols[i % cols.length], Math.cos(a) * r, 0.04 + (4 - (i % 5)) * 0.045, Math.sin(a) * r * 0.8);
        m.rotation.set(0.2 * Math.sin(i), a, 0.2 * Math.cos(i));
        this.pile.add(m);
      }
      this.pile.position.copy(DAUN_POS);
      ctx.scene.add(this.pile);
      for (let i = 0; i < 22; i++) {
        const a = i * 1.7, r = 0.4 + ((i * 37) % 13) * 0.11;
        const m = mbox(0.18, 0.015, 0.13, cols[i % cols.length], Math.cos(a) * r, 0.01, Math.sin(a) * r);
        m.rotation.y = a * 2;
        this.scattered.add(m);
      }
      this.scattered.position.copy(DAUN_POS);
      this.scattered.visible = false;
      ctx.scene.add(this.scattered);
      const w = new THREE.Group();
      const tray = lam(0x2e7d32), frame = lam(0x424242);
      w.add(mbox(0.62, 0.28, 0.75, tray, 0, 0.42, 0));
      w.add(mbox(0.5, 0.04, 0.6, lam(0x8d6e3f), 0, 0.55, 0)); // leaves inside
      w.add(mbox(0.06, 0.06, 1.1, frame, -0.25, 0.3, -0.2), mbox(0.06, 0.06, 1.1, frame, 0.25, 0.3, -0.2));
      w.add(mbox(0.06, 0.28, 0.06, frame, -0.25, 0.14, -0.4), mbox(0.06, 0.28, 0.06, frame, 0.25, 0.14, -0.4));
      w.add(mbox(0.08, 0.26, 0.26, lam(0x212121), 0, 0.13, 0.42));
      w.position.set(9.6, 0, 13.3);
      ctx.scene.add(w);
      ctx.world.phys.add({ minX: 9.28, minY: 0, minZ: 12.65, maxX: 9.92, maxY: 0.56, maxZ: 13.95, cam: false, tag: 'angkong' } as any);
    }
    // grasshoppers
    for (let i = 0; i < BUGS_NEEDED; i++) {
      const g = bugMesh();
      ctx.scene.add(g);
      this.bugs.push({ g, home: V(0, 0, 0), pos: V(0, 0, 0), state: 'idle', t: 0, hopT: rand(1, 3), hop: 0, from: V(0, 0, 0), to: V(0, 0, 0), vel: V(0, 0, 0) });
    }

    const I = ctx.interact;
    const near = (r: number) => Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < r && Math.abs(ctx.cat.body.y - h.body.y) < 1.2;
    const calm = () => h.active && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look');
    const npcPos = new THREE.Vector3();
    I.add({
      id: 'slamet',
      label: () => (this.ready() ? 'a_report' : 'a_talk'),
      icon: () => (this.ready() ? '🦗' : '💬'),
      pos: npcPos,
      r: 1.9,
      yTol: 1.2,
      priority: 0.5,
      enabled: () => {
        npcPos.set(h.body.x, h.body.y, h.body.z);
        if (!calm() || ctx.cat.carrying || !near(1.9)) return false;
        return !this.talked || this.ready();
      },
      act: () => this.talk(),
    });
    I.add({
      id: 'selang',
      mischief: 'selang',
      label: 'a_bite',
      icon: '💦',
      pos: SELANG_POS,
      r: 1.0,
      yTol: 0.6,
      enabled: () => this.hoseCd <= 0 && !ctx.cat.carrying,
      act: () => this.biteHose(),
    });
    I.add({
      id: 'daun',
      mischief: 'daun',
      label: 'a_jumpIn',
      icon: '🍂',
      pos: DAUN_POS,
      r: 1.0,
      yTol: 0.6,
      enabled: () => !this.pileOff && !ctx.cat.carrying,
      act: () => this.jumpPile(),
    });
    this.bugs.forEach((b, i) =>
      I.add({
        id: 'belalang' + i,
        label: 'a_chase',
        icon: '🦗',
        pos: b.pos,
        r: 1.1,
        yTol: 0.7,
        priority: -0.2,
        enabled: () => b.state === 'idle' && b.g.visible && !ctx.cat.carrying,
        act: () => this.shoo(b),
      }),
    );
    this.reset();
  }

  ready() {
    return this.shooed >= BUGS_NEEDED && !this.rewarded && this.talked;
  }

  /** new day: new grasshoppers, pile swept up, hose quiet */
  reset() {
    this.talked = false;
    this.rewarded = false;
    this.shooed = 0;
    this.pileOff = false;
    this.pile.visible = true;
    this.scattered.visible = false;
    this.sprayT = 0;
    this.hoseCd = 0;
    this.spray.visible = false;
    const spots = ctx.forceBugSpots ?? [...BUG_SPOTS.keys()].sort(() => Math.random() - 0.5).slice(0, BUGS_NEEDED);
    this.bugs.forEach((b, i) => {
      b.home.copy(BUG_SPOTS[spots[i]]);
      b.pos.copy(b.home);
      b.state = 'idle';
      b.hop = 0;
      b.hopT = rand(1, 3);
      b.g.position.copy(b.pos);
      b.g.rotation.set(0, rand(0, 6.28), 0);
      b.g.visible = true;
    });
  }

  dialog(lines: Pair[], done: () => void) {
    const fill = (s: string) => s.replace('{n}', String(BUGS_NEEDED));
    ctx.ui.dialog(lines.map((l) => ({ who: L(P('Pak Slamet', 'Slamet')), text: fill(L(l)), face: 'slamet' })), done);
  }

  talk() {
    const h = this.npc;
    const s = ctx.save.kebun;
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
    sfx.voice(0.85, 0.1);
    if (this.ready() || (this.shooed >= BUGS_NEEDED && !this.rewarded)) {
      this.talked = true;
      this.rewarded = true;
      s.n++;
      const first = !s.got;
      s.got = true;
      s.met = true;
      ctx.fx.hearts(h.body.x, h.body.y + 2, h.body.z, 5);
      sfx.jingle();
      const lines = first ? LINES.thanksFirst : [pick(LINES.thanks)];
      this.dialog(lines, () => {
        end();
        if (first) {
          ctx.save.owned['neck:melati'] = true;
          addCoins(15);
          ctx.ui.banner('🌼', tr('reward', { r: '' }).replace(':', '').trim(), `${tr('melatiItem')} · +15 🐟`, 0);
        } else {
          addCoins(5);
          ctx.ui.toast('🦗 +5 🐟', 2);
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
    if (this.rewarded) lines.push(pick(LINES.later));
    else lines.push(...LINES.ask);
    this.dialog(lines, () => {
      end();
      writeSave(ctx.save);
      if (!this.rewarded) ctx.ui.toast('🦗 ' + tr('bugTask', { n: String(this.shooed), m: String(BUGS_NEEDED) }), 2.8);
    });
  }

  /** pounce at a grasshopper: it springs up and flies off over the hedge */
  shoo(b: Bug) {
    const cb = ctx.cat.body;
    cb.vy = 4;
    cb.onGround = false;
    ctx.cat.yaw = Math.atan2(b.pos.x - cb.x, b.pos.z - cb.z);
    ctx.cat.doAction('paw', 0.35);
    sfx.tone(1400, 0.06, 'square', 0.06, 0, 2200);
    sfx.flap();
    b.state = 'fly';
    b.t = 0;
    const a = Math.atan2(b.pos.x - cb.x, b.pos.z - cb.z) + rand(-0.5, 0.5);
    b.vel.set(Math.sin(a) * 3.2, 3.6, Math.cos(a) * 3.2);
    this.shooed++;
    ctx.fx.burst(b.pos.x, b.pos.y + 0.1, b.pos.z, 0x9ccc65, 5, { speed: 1, up: 1.4, size: 0.04, life: 0.5 });
    if (this.shooed <= BUGS_NEEDED) {
      const msg = this.shooed >= BUGS_NEEDED ? tr('bugDone') : tr('bugTask', { n: String(this.shooed), m: String(BUGS_NEEDED) });
      ctx.ui.toast('🦗 ' + msg, 2.4);
    }
    ctx.bubbles.say(ctx.cat.model.root, L(P('Hap!', 'Pounce!')), { ttl: 1.2, y: 1, kind: 'emote', key: 'catbug' });
  }

  biteHose() {
    const h = this.npc;
    this.sprayT = 3.5;
    this.hoseCd = 12;
    this.spray.visible = true;
    ctx.cat.doAction('paw', 0.35);
    sfx.splash(true);
    sfx.noise(1.2, 0.12, 'highpass', 2500, 0.7);
    doMischief('selang');
    // brrr, cats hate water: a hop back
    ctx.after(0.25, () => {
      ctx.cat.knock(HOSE_END.x, HOSE_END.z, 3, 3);
      ctx.ui.toast('💦 ' + tr('splashNo'), 2);
    });
    if (h.active && Math.hypot(h.body.x - HOSE_END.x, h.body.z - HOSE_END.z) < 13) {
      h.say(LINES.hose, 1.6, 'shout');
      if (h.state === 'patrol' || h.state === 'wait' || h.state === 'look') h.alert();
    }
  }

  jumpPile() {
    const h = this.npc;
    const cb = ctx.cat.body;
    this.pileOff = true;
    this.pile.visible = false;
    this.scattered.visible = true;
    cb.vy = 5;
    cb.onGround = false;
    ctx.cat.doAction('paw', 0.35);
    sfx.swish();
    sfx.paper();
    for (const c of [0xc77d2b, 0xe0a33a, 0x8d6e3f]) ctx.fx.burst(DAUN_POS.x, 0.3, DAUN_POS.z, c, 9, { speed: 2.2, up: 3, size: 0.08, life: 1.4, g: 4, floor: 0.02 });
    doMischief('daun');
    if (h.active && Math.hypot(h.body.x - DAUN_POS.x, h.body.z - DAUN_POS.z) < 11) {
      h.say(LINES.leaves, 1.6, 'shout');
      if (h.state === 'patrol' || h.state === 'wait' || h.state === 'look') h.alert();
    }
  }

  update(dt: number) {
    const h = this.npc;
    const t = ctx.time;
    const day = weatherNow() !== 'malam';
    const rain = weatherNow() === 'hujan';
    this.hoseCd -= dt;
    // hose fountain
    if (this.sprayT > 0) {
      this.sprayT -= dt;
      const k = Math.max(0, Math.min(1, this.sprayT / 0.6));
      this.spray.scale.set(1, 0.3 + 0.7 * k + Math.sin(t * 30) * 0.05, 1);
      if (Math.random() < dt * 30) ctx.fx.burst(HOSE_END.x, 1.5 * k + 0.2, HOSE_END.z, 0xbfe6ff, 2, { speed: 1.4, up: 1.5, size: 0.05, life: 0.7, floor: 0.03 });
      if (this.sprayT <= 0) this.spray.visible = false;
    }
    // grasshoppers: little hops around their spot, fly away when pounced (daytime only)
    for (const b of this.bugs) {
      if (b.state === 'gone') continue;
      if (!day) {
        b.g.visible = false;
        continue;
      }
      b.g.visible = true;
      if (b.state === 'idle') {
        b.hopT -= dt;
        if (b.hop <= 0 && b.hopT <= 0) {
          b.hop = 0.45;
          b.from.copy(b.pos);
          const a = rand(0, Math.PI * 2);
          b.to.set(b.home.x + Math.cos(a) * rand(0, 0.7), b.home.y, b.home.z + Math.sin(a) * rand(0, 0.7));
          b.g.rotation.y = Math.atan2(b.to.x - b.from.x, b.to.z - b.from.z);
        }
        if (b.hop > 0) {
          b.hop -= dt;
          const u = 1 - Math.max(0, b.hop) / 0.45;
          b.pos.lerpVectors(b.from, b.to, u);
          b.g.position.set(b.pos.x, b.pos.y + Math.sin(u * Math.PI) * 0.3, b.pos.z);
          if (b.hop <= 0) {
            b.hopT = rand(1.5, 4);
            b.g.position.copy(b.pos);
          }
        }
      } else if (b.state === 'fly') {
        b.t += dt;
        b.vel.y -= dt * 1.2;
        b.g.position.addScaledVector(b.vel, dt);
        b.g.rotation.y = Math.atan2(b.vel.x, b.vel.z);
        b.g.rotation.z = Math.sin(t * 40) * 0.2;
        if (b.t > 2.2) {
          b.state = 'gone';
          b.g.visible = false;
        }
      }
    }
    // Pak Slamet's chores at his stops
    const stopI = h.pathI;
    const at = h.active && (h.state === 'wait' || h.state === 'look') && Math.hypot(h.body.x - SLAMET_PATH[stopI].x, h.body.z - SLAMET_PATH[stopI].z) < 0.6;
    const stop = STOPS[stopI];
    if (at && h.state === 'wait' && h.stateT < 0.05 + dt) {
      h.waitT = stop.wait;
      if (stop.act === 'sweep' && this.pileOff) {
        h.waitT = 7;
        h.say(LINES.resweep, 2.2);
      }
      if (stop.act === 'water' && stopI === 0 && ctx.day?.doneToday?.has?.('gali')) h.say(LINES.dug, 2.2);
      if (stop.act === 'water' && rain && Math.random() < 0.5) h.say(LINES.rain, 2.2);
    }
    this.doing = at && h.state === 'wait' ? stop.act : '';
    if (this.doing === 'water' && rain) this.doing = '';
    h.idlePose = this.doing === 'sweep' ? 'sweep' : 'idle';
    if (this.doing) h.yaw = h.yaw + Math.atan2(Math.sin(stop.yaw - h.yaw), Math.cos(stop.yaw - h.yaw)) * Math.min(1, dt * 4);
    // the scattered pile is swept up again after a while at the leaf stop
    if (this.doing === 'sweep' && this.pileOff && h.stateT > 5) {
      this.pileOff = false;
      this.pile.visible = true;
      this.scattered.visible = false;
      this.swept++;
      ctx.fx.burst(DAUN_POS.x, 0.2, DAUN_POS.z, 0xc77d2b, 6, { speed: 0.8, up: 1, size: 0.06, life: 0.6 });
    }
    // watering: gembor held out and tipped, drops fall from the spout
    if (this.doing === 'water' || this.doing === 'refill') {
      h.model.armL.rotation.set(-1.0 + Math.sin(t * 2) * 0.05, 0, -0.1);
      this.gembor.rotation.set(this.doing === 'water' ? 0.5 : 0, 0, 0);
      this.dripT -= dt;
      if (this.doing === 'water' && this.dripT <= 0 && h.model.root.visible) {
        this.dripT = 0.06;
        const sp = new THREE.Vector3();
        this.spout.getWorldPosition(sp);
        ctx.fx.burst(sp.x, sp.y, sp.z, 0x8fd3ff, 2, { speed: 0.3, up: 0.1, size: 0.04, life: 0.6, g: 9, floor: 0.05 });
      }
    } else this.gembor.rotation.set(0, 0, 0);
  }
}
