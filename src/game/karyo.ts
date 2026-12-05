// Pak Karyo, the old river angler (weekly drop "Mancing di Sungai").
// - daytime only: walks the river bank path (bridge side → far bamboo) and fishes from the bank
//   east of the wooden platform: rod in his left hand, line + float in the water
// - talk: every day he wants to see one river fish (wader / gabus / udang galah). Catch it at the
//   river spot (the wooden platform next to him) and show it to him (Tunjukin): the first time he
//   gives the "Caping" hat (+15 coins), later +5. 3 days = sticker "Juara Sungai".
// - he cheers about every river catch made close to him; a plastic bottle from the river = "good,
//   keep the river clean!"
// - mischief 'umpan' (area sungai, rare: daytime only): knock over his bait tin; he jumps and shoos
//   the cat (never hurts it); the tin is back upright after a while
import * as THREE from 'three';
import { ctx, pick } from '../ctx';
import { Human } from '../entities/npc';
import { L, tr, type Pair } from '../i18n';
import { sfx } from '../audio';
import { writeSave } from '../save';
import { mbox, lam } from '../world/builder';
import { doMischief, addCoins } from './mischief';
import { FBY, type FishDef } from './fishing';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** where he stands to fish (bank edge, facing the water = +z) and his float */
export const KARYO_SPOT = V(17.6, 0, 49.05);
const FLOAT = V(17.9, 0.06, 52.3);
/** fish he may ask for (common river fish, never the rare one or junk) */
export const KARYO_WANTS = ['wader', 'gabus', 'udangGalah'];
const FISH_WAIT = 26;
/** the bait tin next to him (mischief 'umpan') */
export const UMPAN_POS = V(16.75, 0, 48.85);

const LINES = {
  idle: [P('Sungainya lagi tenang, enak buat mancing.', 'The river is calm, nice for fishing.'), P('Sabar... ikan pasti datang.', 'Patience... the fish will come.'), P('Hmm, hmm, hmm~', 'Hmm, hmm, hmm~')],
  meet: [P('Eh, ada kucing! Suka ikan juga, ya? Aku Pak Karyo, tiap hari mancing di sungai ini.', "Oh, a kitty! You like fish too? I'm Karyo, I fish this river every day.")],
  ask: [
    P('Hari ini aku pengen lihat {fish}. Coba mancing di dermaga kayu sebelah sana, ya. Kalau dapat, tunjukin ke aku!', 'Today I want to see {fish}. Try fishing from the wooden deck over there. Show me if you catch one!'),
  ],
  remind: [P('{fish} belum ketemu? Sabar, ya. Tunggu pelampungnya goyang!', 'No {fish} yet? Be patient. Wait for the float to bob!')],
  thanksFirst: [
    P('Wah, {fish}! Hebat, kamu pemancing jagoan!', 'Wow, {fish}! Great, you are a real angler!'),
    P('Ini, caping kecil buat kamu. Biar nggak kepanasan kalau mancing siang-siang!', 'Here, a little straw hat for you. So you stay cool fishing in the sun!'),
  ],
  thanks: [P('Mantap! {fish} yang bagus. Nih, ikan buat kamu.', "Nice! A fine {fish}. Here's a fish for you."), P('Hore, dapat lagi! Kamu memang juara sungai.', 'Yay, another one! You are the river champ.')],
  later: [P('Besok kita mancing bareng lagi, ya!', "Let's fish together again tomorrow!"), P('Ikan hari ini sudah kulihat. Makasih, pus!', "I've seen today's fish. Thanks, kitty!")],
  cheer: [P('Wah, dapat! Mantap!', 'You got one! Nice!'), P('Tarikanmu bagus!', 'Good pull!')],
  bottle: [P('Botol plastik? Bagus, sungainya jadi bersih!', 'A plastic bottle? Good, the river gets cleaner!')],
  spill: [P('Eeeh, umpanku tumpah!', 'Heeey, my bait spilled!'), P('Waduh, kaleng umpannya!', 'Oh no, my bait tin!')],
  bite: [P('Nah! Dapat ikan!', 'There! Got a fish!')],
};

export class Karyo {
  npc: Human;
  rod = new THREE.Group();
  tip = new THREE.Object3D();
  float = new THREE.Group();
  line: THREE.Line;
  tin = new THREE.Group();
  /** fish he wants today, talked today, the right fish caught, shown to him */
  want = KARYO_WANTS[0];
  talked = false;
  caught = false;
  shown = false;
  fishing = false;
  spilledT = 0;
  cheerCd = 0;
  biteT = 0;
  /** tests: how many catches he reacted to */
  cheers = 0;

  constructor() {
    const pts = ctx.world.pts;
    pts.karyo = KARYO_SPOT.clone();
    // old man: grey hair + moustache, long-sleeved blue shirt, long brown trousers, caping on the head
    const h = new Human('karyo', { skin: 0x9c6a42, top: 'kaos', topC: 0x4f7aa3, long: true, bottom: 'celana', botC: 0x6d4c41, head: 'pendek', hair: 0xb0b0b0, shoes: 0x3e2723, towel: true, mustache: true }, 'adult', pts.karyo, { x0: -8, z0: 42, x1: 42, z1: 49.4 }, 0.8);
    // fishing spot → up to the bank path → east along it to the far bamboo → back → fishing spot
    h.path = [KARYO_SPOT.clone(), V(17.6, 0, 47.4), V(38, 0, 47.4), V(26, 0, 47.4), V(17.6, 0, 47.4)];
    h.speed = 0.95;
    h.idleLines = LINES.idle;
    h.owns = [];
    this.npc = h;
    ctx.npcs.push(h);
    // the caping (conical bamboo hat), in head rig units (head node: 8-unit cube, x10)
    {
      const m = lam(0xd9b779), m2 = lam(0xb8954f);
      const c = new THREE.Mesh(new THREE.ConeGeometry(9.5, 3.6, 12), m);
      c.position.set(0, 9.4, 0);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 0.5, 12), m2);
      ring.position.set(0, 7.75, 0);
      const knob = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.2, 6), m2);
      knob.position.set(0, 11.5, 0);
      h.model.head.add(c, ring, knob);
    }
    // the rod in his left hand (counter-scaled into world units)
    {
      const hand = new THREE.Group();
      hand.position.set(0.2, -0.95, 0);
      h.model.armL.add(hand);
      hand.add(this.rod);
      this.rod.scale.setScalar(1 / h.model.inner.scale.x);
      this.rod.add(mbox(0.035, 0.035, 2.1, 0x8d6e63, 0, 0, 1.0));
      this.rod.add(mbox(0.06, 0.06, 0.2, 0x37474f, 0, 0, 0.05));
      this.tip.position.set(0, 0, 2.05);
      this.rod.add(this.tip);
    }
    // float + line
    this.float.add(mbox(0.09, 0.07, 0.09, 0xffffff, 0, 0.035, 0), mbox(0.09, 0.07, 0.09, 0xff7043, 0, 0.1, 0));
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf5f5f5 }));
    this.line.frustumCulled = false;
    ctx.scene.add(this.float, this.line);
    // bait tin (kaleng umpan) + a small bucket, next to his spot
    {
      const t = this.tin;
      t.add(mbox(0.2, 0.2, 0.2, 0xb0bec5, 0, 0.1, 0));
      t.add(mbox(0.21, 0.03, 0.21, 0x78909c, 0, 0.19, 0));
      t.add(mbox(0.16, 0.02, 0.16, 0x5d4037, 0, 0.205, 0));
      for (const [x, z] of [[-0.03, 0.02], [0.04, -0.03]]) t.add(mbox(0.09, 0.02, 0.02, 0xe57373, x, 0.22, z));
      t.position.copy(UMPAN_POS);
      ctx.scene.add(t);
      const b = new THREE.Group();
      b.add(mbox(0.3, 0.28, 0.3, 0x29b6f6, 0, 0.14, 0), mbox(0.32, 0.03, 0.32, 0x0288d1, 0, 0.28, 0), mbox(0.24, 0.02, 0.24, 0x4fc3f7, 0, 0.26, 0));
      b.position.set(18.5, 0, 48.6);
      ctx.scene.add(b);
      ctx.world.anim.push(() => (b.visible = h.active));
    }

    const I = ctx.interact;
    const near = (r: number) => Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < r && Math.abs(ctx.cat.body.y - h.body.y) < 1.2;
    const calm = () => h.active && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look');
    const npcPos = new THREE.Vector3();
    I.add({
      id: 'karyo',
      label: () => (this.caught && !this.shown ? 'a_show' : 'a_talk'),
      icon: () => (this.caught && !this.shown ? '🎣' : '💬'),
      pos: npcPos,
      r: 1.9,
      yTol: 1.2,
      priority: 0.5,
      enabled: () => {
        npcPos.set(h.body.x, h.body.y, h.body.z);
        if (!calm() || ctx.cat.carrying || !near(1.9)) return false;
        return !this.talked || (this.caught && !this.shown);
      },
      act: () => this.talk(),
    });
    I.add({
      id: 'umpan',
      mischief: 'umpan',
      label: 'a_push',
      icon: '🪱',
      pos: UMPAN_POS,
      r: 0.9,
      yTol: 0.6,
      enabled: () => h.active && this.spilledT <= 0 && !ctx.cat.carrying,
      act: () => this.spill(),
    });
    this.reset();
  }

  /** new day: a new wish, tin upright */
  reset() {
    this.want = ctx.forceKaryoFish ?? pick(KARYO_WANTS);
    this.talked = false;
    this.caught = false;
    this.shown = false;
    this.spilledT = 0;
    this.biteT = 0;
    this.tin.rotation.set(0, 0, 0);
    this.tin.position.copy(UMPAN_POS);
  }

  fishName(id = this.want) {
    return L(FBY[id].name);
  }

  dialog(lines: Pair[], done: () => void) {
    const vars = { fish: this.fishName() };
    const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => (vars as any)[k] ?? '');
    ctx.ui.dialog(lines.map((l) => ({ who: L(P('Pak Karyo', 'Karyo')), text: fill(L(l)), face: 'karyo' })), done);
  }

  talk() {
    const h = this.npc;
    const s = ctx.save.karyo;
    const b = ctx.cat.body;
    h.state = 'look';
    h.stateT = -60;
    h.lookAt.set(b.x, 0, b.z);
    h.model.setMouth('grin');
    const end = () => {
      h.state = 'wait';
      h.stateT = 0;
      h.waitT = this.fishing ? 8 : 1.2;
      h.model.setMouth('smile');
    };
    sfx.voice(0.8, 0.1);
    if (this.caught && !this.shown) {
      this.shown = true;
      s.n++;
      const first = !s.got;
      s.got = true;
      s.met = true;
      ctx.fx.hearts(h.body.x, h.body.y + 2, h.body.z, 5);
      sfx.jingle();
      this.dialog(first ? LINES.thanksFirst : [pick(LINES.thanks)], () => {
        end();
        if (first) {
          ctx.save.owned['head:caping'] = true;
          addCoins(15);
          ctx.ui.banner('🎣', tr('reward', { r: '' }).replace(':', '').trim(), `${tr('capingItem')} · +15 🐟`, 0);
        } else {
          addCoins(5);
          ctx.ui.toast('🎣 +5 🐟', 2);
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
    if (this.shown) lines.push(pick(LINES.later));
    else lines.push(...LINES.ask);
    this.dialog(lines, () => {
      end();
      writeSave(ctx.save);
      if (!this.shown) ctx.ui.toast('🎣 ' + tr('karyoWant', { fish: this.fishName() }), 2.8);
    });
  }

  /** a river catch by the cat (Fishing.caught) */
  onRiverFish(f: FishDef) {
    const h = this.npc;
    if (!h.active) return;
    const d = Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z);
    if (this.talked && !this.shown && !this.caught && f.id === this.want) {
      this.caught = true;
      ctx.after(1.6, () => ctx.ui.toast('🎣 ' + tr('karyoShow', { fish: this.fishName() }), 2.8));
    }
    if (d < 16 && this.cheerCd <= 0) {
      this.cheerCd = 4;
      this.cheers++;
      h.say(f.junk ? LINES.bottle : LINES.cheer, 2);
    }
  }

  spill() {
    const h = this.npc;
    this.spilledT = 20;
    ctx.cat.doAction('paw', 0.35);
    sfx.tone(520, 0.08, 'square', 0.12, 0, 260);
    sfx.thud(0.2);
    this.tin.rotation.set(0, 0.4, Math.PI / 2);
    this.tin.position.set(UMPAN_POS.x + 0.1, 0.1, UMPAN_POS.z);
    ctx.fx.burst(UMPAN_POS.x + 0.2, 0.1, UMPAN_POS.z, 0x6d4c41, 10, { speed: 1.2, up: 1.5, size: 0.05, life: 0.7 });
    ctx.fx.burst(UMPAN_POS.x + 0.2, 0.1, UMPAN_POS.z, 0xe57373, 5, { speed: 1, up: 1.2, size: 0.04, life: 0.8 });
    doMischief('umpan');
    if (h.active) {
      h.say(LINES.spill, 1.6, 'shout');
      h.alert();
    }
  }

  update(dt: number) {
    const h = this.npc;
    const t = ctx.time;
    this.cheerCd -= dt;
    if (this.spilledT > 0) {
      this.spilledT -= dt;
      if (this.spilledT <= 0) {
        this.tin.rotation.set(0, 0, 0);
        this.tin.position.copy(UMPAN_POS);
      }
    }
    this.tin.visible = h.active;
    // fishing while waiting at his spot (path index 0)
    const atSpot = h.active && (h.state === 'wait' || h.state === 'look') && h.pathI === 0 && Math.hypot(h.body.x - KARYO_SPOT.x, h.body.z - KARYO_SPOT.z) < 0.6;
    if (atSpot && !this.fishing && h.state === 'wait' && h.stateT < 0.5) {
      h.waitT = FISH_WAIT;
      h.homeYaw = 0;
    }
    this.fishing = atSpot;
    this.float.visible = this.line.visible = this.fishing && h.model.root.visible;
    if (this.fishing) {
      if (h.state === 'wait') h.yaw = h.yaw + (0 - h.yaw) * Math.min(1, dt * 4); // face the water
      // rod held out over the water (overrides the arm pose after Human.update)
      h.model.armL.rotation.set(-1.15 + Math.sin(t * 1.3) * 0.03, 0, -0.15);
      this.biteT -= dt;
      const bob = this.biteT > 0 ? Math.sin(t * 28) * 0.04 - 0.05 : Math.sin(t * 2.6) * 0.012;
      this.float.position.set(FLOAT.x, FLOAT.y + bob, FLOAT.z);
      if (this.biteT <= 0 && Math.random() < dt * 0.04) {
        this.biteT = 0.9;
        ctx.fx.burst(FLOAT.x, FLOAT.y + 0.05, FLOAT.z, 0x8fd3ff, 6, { speed: 0.8, up: 1.4, size: 0.05, life: 0.5, floor: FLOAT.y });
        if (Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < 12) h.say(LINES.bite, 1.4);
      }
      const tp = new THREE.Vector3();
      this.tip.getWorldPosition(tp);
      const pos = this.line.geometry.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(0, tp.x, tp.y, tp.z);
      pos.setXYZ(1, this.float.position.x, this.float.position.y + 0.12, this.float.position.z);
      pos.needsUpdate = true;
    }
    // rod: upright-ish over the shoulder while walking, out over the water while fishing
    this.rod.rotation.set(this.fishing ? 0.55 : -0.9, 0, 0);
  }
}
