// Senam Pagi di Taman (weekly drop "Senam Pagi di Taman").
// - every dry day (not rain, not night) a morning exercise class runs on the lawn between the pond
//   path and the slide: Bu Ratna the instructor (pink training shirt, whistle) in front of a
//   "SENAM PAGI" banner with a speaker box playing music, two neighbours following her on mats:
//   Bu Wati (purple bergo + long tunic + training trousers) and Pak Harto (cap, towel, training pants).
// - they do 4 moves in a loop (arms up, arms out, hands on hips, little jumps). When the first part of
//   the day is over (CLASS_END of the day), Bu Ratna says goodbye and all three walk out of the park
//   gate and go home; the speaker, mats and banner go with them.
// - the yellow mat in the row is the cat's: press Senam 3 times (arms up / jump / spin). Bu Ratna then
//   praises the cat: the first time she gives the "Ikat kepala senam" headband (+15), later +5.
//   3 days = sticker "Kucing Sehat". Talking to her first is optional (she explains it).
// - mischiefs (park, only during the class => rare): pull the speaker plug (music stops, she wonders
//   and shoos the cat, then plugs it back in) and push the big gym ball (it rolls away, Pak Harto
//   fetches it back).
import * as THREE from 'three';
import { ctx, pick, rand } from '../ctx';
import { Human } from '../entities/npc';
import { L, tr, type Pair } from '../i18n';
import { sfx } from '../audio';
import { writeSave } from '../save';
import { mbox, lam } from '../world/builder';
import { signTex } from '../world/map';
import { doMischief, addCoins } from './mischief';
import { weatherNow } from './weather';

const P = (id: string, en: string): Pair => ({ id, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** the class runs for the first part of the day (fraction of the day length) */
export const CLASS_END = 0.55;
export const RATNA_POS = V(-3, 0, 24.6);
export const MAT_POS = V(-3, 0, 27.0);
export const WATI_POS = V(-4.7, 0, 27.0);
export const HARTO_POS = V(-1.3, 0, 27.0);
export const SALON_POS = V(-5.2, 0, 24.3);
export const BALL_HOME = V(-0.4, 0, 24.5);
/** way home: back along the park path and out of the gate, then west on the sidewalk */
const EXIT = [V(-6, 0, 22.5), V(-9.5, 0, 17), V(-11.5, 0, 12), V(-11.5, 0, 4.3), V(-38, 0, 4.3)];
export const MOVES_NEEDED = 3;

const LINES = {
  idle: [P('Satu, dua, tiga, empat!', 'One, two, three, four!'), P('Ayo, semangat! Tarik napas...', 'Come on, keep going! Breathe in...'), P('Tangan ke atas! Lima, enam, tujuh, delapan!', 'Arms up! Five, six, seven, eight!')],
  wati: [P('Huh, hah, sehat!', 'Huff, puff, healthy!'), P('Aduh, pegal juga, ya.', 'Oof, this is tiring.')],
  harto: [P('Biar badan bugar!', 'Keeps the body fit!'), P('Hehe, kalah sama yang muda.', "Hehe, the young ones are faster.")],
  meet: [P('Halo, pus! Aku Bu Ratna, guru senam pagi di taman ini.', "Hi, kitty! I'm Ratna, the morning exercise teacher in this park.")],
  ask: [P('Mau ikut senam? Berdiri di matras kuning itu, lalu tekan Senam {n} kali. Ikuti gerakanku, ya!', 'Want to join? Stand on the yellow mat and press Exercise {n} times. Follow my moves!')],
  later: [P('Besok senam lagi, ya! Biar sehat terus.', "Exercise again tomorrow! Stay healthy.")],
  done: [P('Hebat! Kucingnya ikut senam sampai selesai! Sehat selalu, ya.', 'Great! The kitty did the whole workout! Stay healthy.')],
  first: [P('Ini hadiah dariku: ikat kepala senam. Biar makin semangat!', 'Here is a gift: an exercise headband. To keep you going!')],
  again: [P('Pintar! Nih, ikan buat kamu.', "Clever kitty! Here's a fish for you.")],
  salon: [P('Lho, musiknya mati?', 'Huh, the music stopped?'), P('Eh, kabelnya dicabut kucing!', 'Hey, the kitty pulled the plug!')],
  salonOn: [P('Nah, nyala lagi. Lanjut!', 'There, it works again. Carry on!')],
  ball: [P('Eh, bolanya menggelinding!', 'Hey, the ball is rolling away!'), P('Waduh, bolaku!', 'Oh no, my ball!')],
  ballBack: [P('Bolanya kuambil lagi, ya.', "I'll put the ball back.")],
  bye: [P('Senam selesai! Sampai besok, semuanya!', "That's it for today! See you tomorrow, everyone!")],
};
const MOVE_NAMES = [P('Angkat tangan!', 'Arms up!'), P('Lompat!', 'Jump!'), P('Putar!', 'Spin!')];

export class Senam {
  ratna: Human;
  wati: Human;
  harto: Human;
  people: Human[];
  gear = new THREE.Group(); // banner, speaker, mats (go home with them)
  ball = new THREE.Group();
  plug = new THREE.Object3D();
  speakerCol: any;
  /** daily state */
  talked = false;
  moves = 0;
  rewarded = false;
  leaving = false;
  left = false;
  leaveT = 0;
  musicOff = 0;
  ballT = 0;
  ballV = new THREE.Vector3();
  noteT = 0;
  noteI = 0;
  /** current move of the class 0..3 (tests) */
  move = 0;

  constructor() {
    const pts = ctx.world.pts;
    pts.senam = MAT_POS.clone();
    pts.ratna = RATNA_POS.clone();
    const zone = { x0: -40, z0: 3.2, x1: 12, z1: 39 };
    // instructor: pink long-sleeved training shirt, long training trousers, white sneakers, whistle
    const r = new Human('ratna', { skin: 0xd9a877, top: 'kaos', topC: 0xec407a, long: true, bottom: 'celana', botC: 0x37474f, head: 'pendek', hair: 0x2b1b12, shoes: 0xfafafa, prop: 'peluit' }, 'adult', RATNA_POS, zone, 1.15);
    // purple bergo => long tunic + long trousers
    const w = new Human('wati', { skin: 0xc68e5f, top: 'tunik', topC: 0x9575cd, long: true, bottom: 'celana', botC: 0x263238, head: 'bergo', headC: 0x7e57c2, shoes: 0xffffff }, 'adult', WATI_POS, zone, 1.1);
    // grandpa in a white t-shirt, blue training trousers, white cap, towel round the neck
    const hr = new Human('harto', { skin: 0xa86f45, top: 'kaos', topC: 0xfafafa, long: false, bottom: 'celana', botC: 0x1565c0, head: 'topi', headC: 0xffffff, hair: 0xbdbdbd, shoes: 0x263238, towel: true, mustache: true }, 'adult', HARTO_POS, zone, 0.85);
    r.homeYaw = 0;
    w.homeYaw = hr.homeYaw = Math.PI;
    r.idleLines = LINES.idle;
    w.idleLines = LINES.wati;
    hr.idleLines = LINES.harto;
    for (const h of [r, w, hr]) {
      h.path = [];
      h.owns = [];
      h.speed = 1.2;
      h.yaw = h.homeYaw;
      ctx.npcs.push(h);
    }
    this.ratna = r;
    this.wati = w;
    this.harto = hr;
    this.people = [r, w, hr];
    this.buildGear();

    const I = ctx.interact;
    const near = (h: Human, rr: number) => Math.hypot(ctx.cat.body.x - h.body.x, ctx.cat.body.z - h.body.z) < rr && Math.abs(ctx.cat.body.y - h.body.y) < 1.2;
    const calm = (h: Human) => h.active && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look');
    const npcPos = new THREE.Vector3();
    I.add({
      id: 'ratna',
      label: 'a_talk',
      icon: '💬',
      pos: npcPos,
      r: 1.9,
      yTol: 1.2,
      priority: 0.5,
      enabled: () => {
        npcPos.set(r.body.x, r.body.y, r.body.z);
        return this.classOn() && calm(r) && !this.talked && !ctx.cat.carrying && near(r, 1.9);
      },
      act: () => this.talk(),
    });
    I.add({
      id: 'senam',
      label: 'a_senam',
      icon: '🤸',
      pos: MAT_POS,
      r: 0.9,
      yTol: 0.6,
      priority: 0.3,
      enabled: () => this.classOn() && calm(r) && !this.rewarded && this.moves < MOVES_NEEDED && this.musicOff <= 0 && !ctx.cat.carrying && ctx.cat.state === 'free',
      act: () => this.doMove(),
    });
    I.add({
      id: 'salon',
      mischief: 'salon',
      label: 'a_unplug',
      icon: '🔌',
      pos: V(SALON_POS.x + 0.1, 0, SALON_POS.z + 0.6),
      r: 1.0,
      yTol: 0.6,
      enabled: () => this.classOn() && this.musicOff <= 0 && !ctx.cat.carrying,
      act: () => this.unplug(),
    });
    const ballPos = new THREE.Vector3();
    I.add({
      id: 'bola_senam',
      mischief: 'bola_senam',
      label: 'a_push',
      icon: '🔵',
      pos: ballPos,
      r: 1.0,
      yTol: 0.6,
      enabled: () => {
        ballPos.set(this.ball.position.x, 0, this.ball.position.z);
        return this.classOn() && this.ballT <= 0 && !ctx.cat.carrying;
      },
      act: () => this.pushBall(),
    });
    this.reset();
  }

  private buildGear() {
    const g = this.gear;
    // "SENAM PAGI" banner on two poles behind the instructor, facing the mats (+z)
    const bz = 23.7;
    for (const x of [-4.4, -1.6]) g.add(mbox(0.08, 2.3, 0.08, 0x8d6e63, x, 1.15, bz));
    // two single-sided faces back to back, so the text reads right from both sides
    const sm = new THREE.MeshLambertMaterial({ map: signTex(['SENAM PAGI'], '#ff7043', '#fffbe6', 512, 112, 72) });
    for (const [dz, ry] of [[0.03, 0], [-0.03, Math.PI]]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.62), sm);
      sign.position.set(-3, 1.95, bz + dz);
      sign.rotation.y = ry;
      g.add(sign);
    }
    g.add(mbox(2.72, 0.64, 0.05, 0xd84315, -3, 1.95, bz));
    // mats: pink + green for the neighbours, yellow (with a paw) for the cat
    const mat = (p: THREE.Vector3, c: number, w = 0.75, d = 1.5) => g.add(mbox(w, 0.025, d, c, p.x, 0.013, p.z));
    mat(WATI_POS, 0xf48fb1);
    mat(HARTO_POS, 0x81c784);
    mat(MAT_POS, 0xffd54f, 0.9, 1.2);
    g.add(mbox(0.16, 0.006, 0.14, 0xf9a825, MAT_POS.x, 0.029, MAT_POS.z + 0.1));
    for (const [dx, dz] of [[-0.08, -0.04], [0, -0.07], [0.08, -0.04]]) g.add(mbox(0.05, 0.006, 0.05, 0xf9a825, MAT_POS.x + dx, 0.029, MAT_POS.z + dz));
    mat(RATNA_POS, 0x4fc3f7, 0.8, 0.8);
    // speaker box (salon) on the grass with a cable to a little extension plug
    const s = SALON_POS;
    g.add(mbox(0.55, 0.8, 0.42, 0x263238, s.x, 0.4, s.z));
    g.add(mbox(0.3, 0.3, 0.02, 0x546e7a, s.x, 0.52, s.z + 0.215));
    g.add(mbox(0.16, 0.16, 0.022, 0x111111, s.x, 0.52, s.z + 0.217));
    g.add(mbox(0.16, 0.12, 0.02, 0x546e7a, s.x, 0.2, s.z + 0.215));
    g.add(mbox(0.06, 0.04, 0.03, 0x76ff03, s.x + 0.18, 0.72, s.z + 0.215)); // power led
    g.add(mbox(0.04, 0.03, 0.62, 0x111111, s.x + 0.1, 0.02, s.z + 0.5)); // cable
    g.add(mbox(0.24, 0.06, 0.12, 0xfafafa, s.x + 0.1, 0.03, s.z + 0.85)); // extension socket
    const plug = mbox(0.07, 0.06, 0.09, 0x111111, 0, 0, 0);
    this.plug.add(plug);
    g.add(this.plug);
    ctx.scene.add(g);
    this.speakerCol = { minX: s.x - 0.28, minY: 0, minZ: s.z - 0.21, maxX: s.x + 0.28, maxY: 0.8, maxZ: s.z + 0.21, cam: false, tag: 'salon' };
    ctx.world.phys.add(this.speakerCol);
    // big blue gym ball
    const bm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), new THREE.MeshLambertMaterial({ color: 0x29b6f6, flatShading: true }));
    bm.position.y = 0.33;
    const band = mbox(0.68, 0.06, 0.06, 0xffffff, 0, 0.33, 0);
    this.ball.add(bm, band);
    ctx.scene.add(this.ball);
  }

  /** the class is on (dry day, first part of the day, nobody has gone home yet) */
  classOn() {
    return this.ratna.active && !this.leaving && !this.left;
  }

  dayFrac() {
    const d = ctx.day;
    if (!d || !d.len) return 0;
    return 1 - d.timeLeft / d.len;
  }

  reset() {
    this.talked = false;
    this.moves = 0;
    this.rewarded = false;
    this.leaving = false;
    this.left = false;
    this.leaveT = 0;
    this.home.clear();
    this.musicOff = 0;
    this.ballT = 0;
    this.ball.position.copy(BALL_HOME);
    this.ball.rotation.set(0, 0, 0);
    this.gear.visible = true;
    this.ball.visible = true;
    this.speakerCol.off = false;
    this.setPlug(true);
    for (const h of this.people) {
      h.path = [];
      h.pathI = 0;
      h.walkPose = 'walk';
      h.body.x = h.home.x;
      h.body.z = h.home.z;
      h.yaw = h.homeYaw;
      h.state = 'patrol';
    }
    this.applyActive();
  }

  private setPlug(inSocket: boolean) {
    const s = SALON_POS;
    if (inSocket) {
      this.plug.position.set(s.x + 0.1, 0.07, s.z + 0.8);
      this.plug.rotation.set(0, 0, 0);
    } else {
      this.plug.position.set(s.x + 0.35, 0.035, s.z + 1.05);
      this.plug.rotation.set(0, 0.8, Math.PI / 2);
    }
  }

  /** people who already walked home today */
  home = new Set<Human>();

  private applyActive() {
    const w = weatherNow();
    const out = w !== 'hujan' && w !== 'malam' && !this.left;
    for (const h of this.people) h.active = out && !this.home.has(h);
    const gear = out && !(this.leaving && this.leaveT > 3);
    this.gear.visible = this.ball.visible = gear;
    this.speakerCol.off = !gear;
  }

  dialog(lines: Pair[], done: () => void) {
    const fill = (s: string) => s.replace('{n}', String(MOVES_NEEDED));
    ctx.ui.dialog(lines.map((l) => ({ who: L(P('Bu Ratna', 'Ratna')), text: fill(L(l)), face: 'ratna' })), done);
  }

  private stop(h: Human) {
    const b = ctx.cat.body;
    h.state = 'look';
    h.stateT = -60;
    h.lookAt.set(b.x, 0, b.z);
    h.model.setMouth('grin');
  }
  private resume(h: Human) {
    h.state = 'wait';
    h.stateT = 0;
    h.waitT = 1;
    h.model.setMouth('smile');
  }

  talk() {
    const s = ctx.save.senam;
    const h = this.ratna;
    this.stop(h);
    this.talked = true;
    const lines: Pair[] = [];
    if (!s.met) lines.push(...LINES.meet);
    s.met = true;
    lines.push(...(this.rewarded ? LINES.later : LINES.ask));
    sfx.voice(1.15, 0.1);
    this.dialog(lines, () => {
      this.resume(h);
      writeSave(ctx.save);
      if (!this.rewarded) ctx.ui.toast('🤸 ' + tr('senamTask', { n: String(this.moves), m: String(MOVES_NEEDED) }), 2.6);
    });
  }

  /** one exercise move on the yellow mat */
  doMove() {
    const cat = ctx.cat;
    const i = this.moves;
    this.moves++;
    cat.place(V(MAT_POS.x, 0, MAT_POS.z), Math.PI);
    const cb = cat.body;
    if (i === 0) {
      // arms (paws) up: a stretch on the hind legs
      cat.doAction('paw', 0.6);
      cb.vy = 2.5;
      cb.onGround = false;
    } else if (i === 1) {
      cat.doAction('paw', 0.5);
      cb.vy = 5.5;
      cb.onGround = false;
    } else {
      // spin round once
      cat.doAction('watch', 0.9);
      for (let k = 1; k <= 8; k++) ctx.after(k * 0.07, () => { cat.yaw += Math.PI / 4; cat.syncModel(); });
    }
    sfx.tone(660 + i * 110, 0.12, 'triangle', 0.12, 0, 880 + i * 110);
    ctx.fx.sparkle(cb.x, cb.y + 0.6, cb.z, 4);
    ctx.bubbles.say(cat.model.root, L(MOVE_NAMES[i]), { ttl: 1.2, y: 1, kind: 'emote', key: 'catsenam' });
    ctx.ui.toast('🤸 ' + tr('senamTask', { n: String(this.moves), m: String(MOVES_NEEDED) }), 1.8);
    if (this.moves >= MOVES_NEEDED) ctx.after(1.2, () => this.finish());
  }

  private finish() {
    const s = ctx.save.senam;
    const h = this.ratna;
    if (this.rewarded) return;
    this.rewarded = true;
    this.talked = true;
    s.n++;
    const first = !s.got;
    s.got = true;
    const lines: Pair[] = [];
    if (!s.met) lines.push(...LINES.meet);
    s.met = true;
    lines.push(...LINES.done, ...(first ? LINES.first : LINES.again));
    this.stop(h);
    sfx.tone(2400, 0.25, 'square', 0.06, 0, 2600); // the whistle
    ctx.fx.hearts(h.body.x, h.body.y + 2, h.body.z, 5);
    sfx.jingle();
    this.dialog(lines, () => {
      this.resume(h);
      if (first) {
        ctx.save.owned['head:ikatKepala'] = true;
        addCoins(15);
        ctx.ui.banner('🤸', tr('reward', { r: '' }).replace(':', '').trim(), `${tr('ikatItem')} · +15 🐟`, 0);
      } else {
        addCoins(5);
        ctx.ui.toast('🤸 +5 🐟', 2);
      }
      ctx.album?.check();
      writeSave(ctx.save);
    });
  }

  unplug() {
    const h = this.ratna;
    this.musicOff = 7;
    this.setPlug(false);
    ctx.cat.doAction('paw', 0.35);
    sfx.tone(300, 0.25, 'sawtooth', 0.08, 0, 80); // music winds down
    sfx.thud(0.15);
    doMischief('salon');
    if (h.active) {
      h.say(LINES.salon, 1.8, 'shout');
      if (Math.hypot(h.body.x - ctx.cat.body.x, h.body.z - ctx.cat.body.z) < 9 && (h.state === 'patrol' || h.state === 'wait' || h.state === 'look')) h.alert();
    }
  }

  pushBall() {
    const cb = ctx.cat.body;
    const dx = this.ball.position.x - cb.x, dz = this.ball.position.z - cb.z;
    const l = Math.hypot(dx, dz) || 1;
    this.ballV.set((dx / l) * 3.2, 0, (dz / l) * 3.2);
    this.ballT = 7;
    ctx.cat.doAction('paw', 0.35);
    sfx.thud(0.2);
    sfx.tone(240, 0.1, 'sine', 0.12, 0, 180);
    doMischief('bola_senam');
    const hr = this.harto;
    if (hr.active) {
      hr.say(LINES.ball, 1.8, 'shout');
      if (hr.state === 'patrol' || hr.state === 'wait' || hr.state === 'look') hr.alert();
    }
  }

  private startLeaving() {
    this.leaving = true;
    for (const h of this.people) h.model.inner.rotation.z = 0;
    this.leaveT = 0;
    this.ratna.say(LINES.bye, 2.6);
    sfx.tone(2400, 0.25, 'square', 0.06, 0, 2600);
    for (const h of this.people) {
      h.path = EXIT.map((p) => p.clone());
      h.pathI = 0;
      h.state = 'wait';
      h.stateT = 0;
      h.waitT = h === this.ratna ? 2.5 : rand(1.2, 2.2);
    }
  }

  update(dt: number) {
    const t = ctx.time;
    if (!this.left) this.applyActive();
    const r = this.ratna;
    // (while leaving keep going even when Bu Ratna is already home: the others still walk)
    if (!r.active && !this.leaving) return;
    if (this.musicOff > 0) {
      this.musicOff -= dt;
      if (this.musicOff <= 0) {
        this.setPlug(true);
        if (!this.leaving) r.say(LINES.salonOn, 1.8);
      }
    }
    // the class ends: they wave goodbye and walk out of the park
    if (!this.leaving && ctx.mode === 'play' && this.dayFrac() >= CLASS_END) this.startLeaving();
    if (this.leaving) {
      this.leaveT += dt;
      const last = EXIT[EXIT.length - 1];
      for (const h of this.people) if (h.state === 'wait' && h.pathI === 0 && h.stateT < h.waitT) h.model.armR.rotation.set(-2.7, 0, Math.sin(t * 10) * 0.35); // wave
      // (the gear goes with them once they are on the path home: applyActive)
      for (const h of this.people) if (Math.hypot(h.body.x - last.x, h.body.z - last.z) < 1.0 || this.leaveT > 60) this.home.add(h);
      if (this.home.size === this.people.length) {
        this.left = true;
        for (const h of this.people) h.active = false;
      }
      return;
    }
    // the moves: 4 beats of 1.2 s, everybody at their spot follows Bu Ratna
    this.move = Math.floor(t / 1.2) % 4;
    const playing = this.musicOff <= 0;
    for (const h of this.people) {
      h.model.inner.rotation.z = 0;
      const atSpot = (h.state === 'patrol' || h.state === 'wait') && h.path.length === 0 && Math.hypot(h.body.x - h.home.x, h.body.z - h.home.z) < 0.5;
      if (!atSpot) continue;
      const m = h.model;
      const k = h === this.wati ? 0.85 : 1; // Bu Wati is a bit slower, hehe
      if (!playing) {
        m.armL.rotation.set(-0.2, 0, -0.3);
        m.armR.rotation.set(-0.2, 0, 0.3);
        continue;
      }
      const s = Math.sin(t * Math.PI / 0.6);
      if (this.move === 0) {
        m.armL.rotation.set(-2.9 * k, 0, -0.2);
        m.armR.rotation.set(-2.9 * k, 0, 0.2);
        m.root.position.y += Math.max(0, s) * 0.04;
      } else if (this.move === 1) {
        m.armL.rotation.set(0, 0, -1.45 * k + s * 0.1);
        m.armR.rotation.set(0, 0, 1.45 * k - s * 0.1);
      } else if (this.move === 2) {
        m.armL.rotation.set(-0.3, 0, -0.55);
        m.armR.rotation.set(-0.3, 0, 0.55);
        m.inner.rotation.z = s * 0.12 * k;
      } else {
        const j = Math.abs(Math.sin(t * Math.PI / 0.6));
        m.root.position.y += j * 0.18 * k;
        m.armL.rotation.set(-2.6 * j, 0, -0.4);
        m.armR.rotation.set(-2.6 * j, 0, 0.4);
      }
    }
    // music from the speaker (gentle, only when the cat is around)
    const cb = ctx.cat.body;
    const near = Math.hypot(cb.x - SALON_POS.x, cb.z - SALON_POS.z) < 20;
    this.noteT -= dt;
    if (playing && near && ctx.mode === 'play' && this.noteT <= 0) {
      this.noteT = 0.3;
      const tune = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587];
      const f = tune[this.noteI++ % tune.length];
      sfx.tone(f, 0.18, 'triangle', 0.045);
      if (this.noteI % 4 === 1) sfx.tone(f / 4, 0.2, 'sine', 0.05);
      if (this.noteI % 6 === 0) ctx.fx.glyph(SALON_POS.x, 1.1, SALON_POS.z, pick(['♪', '♫']), '#ffffff', { vy: 0.6, life: 1.2, scale: 0.22, spread: 0.2, wobble: 2 });
    }
    // the gym ball rolls away, then Pak Harto puts it back
    if (this.ballT > 0) {
      this.ballT -= dt;
      const b = this.ball.position;
      const k = Math.exp(-1.4 * dt);
      this.ballV.multiplyScalar(k);
      b.addScaledVector(this.ballV, dt);
      b.x = Math.max(-7.0, Math.min(1.5, b.x)); // stays clear of the tree trunk and the slide
      b.z = Math.max(22.6, Math.min(29.5, b.z));
      this.ball.rotation.x += (this.ballV.z / 0.33) * dt;
      this.ball.rotation.z -= (this.ballV.x / 0.33) * dt;
      if (this.ballT <= 0) {
        this.ball.position.copy(BALL_HOME);
        this.ball.rotation.set(0, 0, 0);
        ctx.fx.sparkle(BALL_HOME.x, 0.5, BALL_HOME.z, 5);
        if (this.harto.active) this.harto.say(LINES.ballBack, 1.8);
      }
    }
  }
}
