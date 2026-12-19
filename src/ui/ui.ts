import { ctx, clamp } from '../ctx';
import { tr, L, lang } from '../i18n';
import { sfx } from '../audio';
import { writeSave, clearSave, defaultSave } from '../save';
import { ITEMS, SLOTS, itemsFor, isOwned, key, furColor, type Item, type Slot } from '../cosmetics';
import { MISCHIEF, AREA_KEY, AREAS } from '../game/mischief';
import { FISH, SPOTS, spotFish, spotSeat } from '../game/fishing';
import { input } from '../input';
import { qProgress } from '../game/quests';
import { DECOR, DECOR_BY, decorOwned, decorPlaced, type DecorDef } from '../game/decor';
import * as THREE from 'three';

const $ = (id: string) => document.getElementById(id)!;
const qProgressUI = (d: any) => qProgress(d.q, d);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export type Face = 'cat' | 'lisa' | 'mama' | 'belang' | 'mpus' | 'dodi' | 'bayu' | 'hansip' | 'darto' | 'karyo' | 'maspur' | 'slamet' | 'ratna';

export function faceSVG(kind: Face, fur?: number) {
  if (kind === 'mama') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#ffe3ef"/><rect x="8" y="6" width="48" height="58" rx="6" fill="#d48aa6"/><rect x="16" y="16" width="32" height="34" rx="3" fill="#d9a877"/><rect x="22" y="26" width="5" height="7" fill="#1d1d24"/><rect x="37" y="26" width="5" height="7" fill="#1d1d24"/><rect x="18" y="35" width="6" height="3" fill="#f29b9b"/><rect x="40" y="35" width="6" height="3" fill="#f29b9b"/><rect x="26" y="40" width="12" height="3" fill="#7a2a2a"/><rect x="24" y="38" width="3" height="3" fill="#7a2a2a"/><rect x="37" y="38" width="3" height="3" fill="#7a2a2a"/><rect x="8" y="50" width="48" height="14" fill="#7e57c2"/></svg>`;
  }
  if (kind === 'dodi') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#e3f6ff"/><circle cx="52" cy="12" r="8" fill="#ff4d6d"/><circle cx="10" cy="14" r="6" fill="#ffd23f"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#c68e5f"/><rect x="12" y="10" width="40" height="10" fill="#1565c0"/><rect x="30" y="18" width="24" height="4" fill="#0d47a1"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="24" y="42" width="16" height="3" fill="#7a3b2e"/><rect x="22" y="40" width="3" height="3" fill="#7a3b2e"/><rect x="39" y="40" width="3" height="3" fill="#7a3b2e"/><rect x="8" y="54" width="48" height="10" fill="#ff8f00"/></svg>`;
  }
  if (kind === 'hansip') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#1a2340"/><circle cx="52" cy="10" r="6" fill="#fff8d0"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#a86f45"/><rect x="11" y="8" width="42" height="11" fill="#34502a"/><rect x="28" y="10" width="8" height="6" fill="#fdd835"/><rect x="24" y="18" width="28" height="4" fill="#111"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="22" y="39" width="20" height="4" fill="#2a1a10"/><rect x="26" y="45" width="12" height="3" fill="#6b2f22"/><rect x="8" y="54" width="48" height="10" fill="#3f5a2c"/><rect x="40" y="54" width="10" height="10" fill="#7b1f2b"/></svg>`;
  }
  if (kind === 'maspur') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#fff3e0"/><rect x="44" y="36" width="16" height="12" rx="6" fill="#ffb74d"/><rect x="40" y="44" width="8" height="3" fill="#fff8e1"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#c68a5c"/><rect x="12" y="8" width="40" height="11" fill="#ffc107"/><rect x="24" y="17" width="26" height="4" fill="#ffa000"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="20" y="39" width="24" height="5" fill="#2b1b10"/><rect x="25" y="46" width="14" height="3" fill="#7a3b2e"/><rect x="8" y="54" width="48" height="10" fill="#d32f2f"/><rect x="20" y="54" width="24" height="10" fill="#fafafa"/></svg>`;
  }
  if (kind === 'karyo') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#d8f0ff"/><rect y="50" width="64" height="14" fill="#4aa3df"/><rect x="14" y="20" width="36" height="34" rx="3" fill="#9c6a42"/><polygon points="32,2 2,22 62,22" fill="#d9b779"/><rect x="4" y="20" width="56" height="4" fill="#b8954f"/><rect x="14" y="24" width="6" height="8" fill="#b0b0b0"/><rect x="44" y="24" width="6" height="8" fill="#b0b0b0"/><rect x="22" y="30" width="5" height="6" fill="#1d1d24"/><rect x="37" y="30" width="5" height="6" fill="#1d1d24"/><rect x="22" y="40" width="20" height="4" fill="#d0d0d0"/><rect x="26" y="46" width="12" height="3" fill="#6b2f22"/><rect x="8" y="54" width="48" height="10" fill="#4f7aa3"/></svg>`;
  }
  if (kind === 'ratna') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#fff0f5"/><rect x="46" y="6" width="14" height="5" fill="#ff7043"/><rect x="44" y="40" width="14" height="18" fill="#263238"/><rect x="47" y="44" width="8" height="8" fill="#546e7a"/><rect x="10" y="8" width="44" height="18" rx="6" fill="#2b1b12"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#d9a877"/><rect x="12" y="12" width="40" height="7" fill="#2b1b12"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="18" y="37" width="6" height="3" fill="#f29b9b"/><rect x="40" y="37" width="6" height="3" fill="#f29b9b"/><rect x="25" y="42" width="14" height="3" fill="#7a2a2a"/><rect x="23" y="40" width="3" height="3" fill="#7a2a2a"/><rect x="38" y="40" width="3" height="3" fill="#7a2a2a"/><rect x="8" y="54" width="48" height="10" fill="#ec407a"/><rect x="38" y="55" width="6" height="5" fill="#c0c0c0"/></svg>`;
  }
  if (kind === 'slamet') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#e8f5d8"/><rect x="46" y="38" width="14" height="14" fill="#8fa3ad"/><rect x="40" y="40" width="8" height="3" fill="#6f848f"/><circle cx="8" cy="46" r="4" fill="#ff80ab"/><circle cx="8" cy="54" r="3" fill="#fff176"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#a86f45"/><rect x="12" y="9" width="40" height="10" fill="#33691e"/><rect x="30" y="17" width="24" height="4" fill="#1b5e20"/><rect x="14" y="20" width="5" height="8" fill="#9e9e9e"/><rect x="45" y="20" width="5" height="8" fill="#9e9e9e"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="24" y="42" width="16" height="3" fill="#6b2f22"/><rect x="22" y="40" width="3" height="3" fill="#6b2f22"/><rect x="39" y="40" width="3" height="3" fill="#6b2f22"/><rect x="8" y="54" width="48" height="10" fill="#558b2f"/><rect x="18" y="54" width="28" height="4" fill="#fafafa"/></svg>`;
  }
  if (kind === 'darto') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#3a2a40"/><rect x="46" y="38" width="14" height="10" fill="#ff8f00"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#b07444"/><rect x="13" y="8" width="38" height="11" fill="#1b1b1b"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="22" y="39" width="20" height="4" fill="#2a1a10"/><rect x="25" y="45" width="14" height="3" fill="#6b2f22"/><rect x="8" y="54" width="48" height="10" fill="#f5f5f5"/><rect x="20" y="54" width="24" height="10" fill="#2e7d32"/></svg>`;
  }
  if (kind === 'bayu') {
    return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#fff3e0"/><rect x="40" y="40" width="20" height="18" fill="#c9955a"/><rect x="48" y="40" width="4" height="18" fill="#e8d6a8"/><rect x="14" y="16" width="36" height="38" rx="3" fill="#b87a4b"/><rect x="12" y="10" width="40" height="10" fill="#c62828"/><rect x="30" y="18" width="24" height="4" fill="#8e1b1b"/><rect x="22" y="28" width="5" height="7" fill="#1d1d24"/><rect x="37" y="28" width="5" height="7" fill="#1d1d24"/><rect x="24" y="42" width="16" height="3" fill="#6b2f22"/><rect x="22" y="40" width="3" height="3" fill="#6b2f22"/><rect x="39" y="40" width="3" height="3" fill="#6b2f22"/><rect x="8" y="54" width="48" height="10" fill="#d32f2f"/></svg>`;
  }
  const f = hex(fur ?? (kind === 'lisa' ? 0xf6f3ec : kind === 'belang' ? 0x9aa3ad : kind === 'mpus' ? 0xeed7ab : 0xf2a044));
  const eye = kind === 'lisa' ? '#49a6f2' : kind === 'belang' ? '#f6cf3a' : '#6fcf5a';
  const extra =
    kind === 'lisa'
      ? `<rect x="36" y="14" width="18" height="12" fill="#f2a044"/><rect x="42" y="4" width="16" height="10" fill="#ff5fa2" transform="rotate(-15 50 9)"/><rect x="48" y="6" width="6" height="6" fill="#d9368a"/>`
      : kind === 'belang'
        ? `<rect x="26" y="16" width="4" height="10" fill="#5f666e"/><rect x="34" y="16" width="4" height="10" fill="#5f666e"/><rect x="6" y="40" width="7" height="3" fill="#5f666e"/><rect x="51" y="40" width="7" height="3" fill="#5f666e"/>`
        : kind === 'mpus'
          ? `<rect x="10" y="20" width="8" height="6" fill="#b08a56"/><rect x="44" y="18" width="7" height="7" fill="#b08a56"/><rect x="48" y="48" width="6" height="6" fill="#b08a56"/>`
          : '';
  // Si Belang wears sunglasses (drawn over the eyes)
  const shades = kind === 'belang' ? `<rect x="14" y="28" width="15" height="10" fill="#15151c"/><rect x="35" y="28" width="15" height="10" fill="#15151c"/><rect x="28" y="30" width="8" height="3" fill="#15151c"/><rect x="17" y="30" width="4" height="2" fill="#fff"/>` : '';
  return `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" fill="#d7eeff"/><rect x="9" y="6" width="13" height="16" fill="${f}" transform="rotate(-10 15 14)"/><rect x="42" y="6" width="13" height="16" fill="${f}" transform="rotate(10 48 14)"/><rect x="12" y="10" width="6" height="8" fill="#f5a3b5" transform="rotate(-10 15 14)"/><rect x="46" y="10" width="6" height="8" fill="#f5a3b5" transform="rotate(10 48 14)"/><rect x="6" y="16" width="52" height="44" rx="5" fill="${f}"/>${extra}<rect x="17" y="28" width="9" height="11" fill="${eye}"/><rect x="38" y="28" width="9" height="11" fill="${eye}"/><rect x="20" y="29" width="4" height="9" fill="#15151c"/><rect x="41" y="29" width="4" height="9" fill="#15151c"/><rect x="22" y="29" width="2" height="2" fill="#fff"/><rect x="43" y="29" width="2" height="2" fill="#fff"/><rect x="22" y="40" width="20" height="12" fill="#fff" opacity=".45"/><rect x="29" y="41" width="6" height="4" fill="#f27a9a"/><rect x="27" y="47" width="4" height="2" fill="#4a2f2a"/><rect x="33" y="47" width="4" height="2" fill="#4a2f2a"/>${shades}</svg>`;
}

const ICON: Record<string, string> = {
  'pattern:polos': '⬜',
  'pattern:kauskaki': '🧦',
  'pattern:belang': '🐯',
  'pattern:tutul': '🐆',
  'pattern:tuxedo': '🤵',
  'pattern:calico': '🎨',
  'head:none': '✖️',
  'head:pita': '🎀',
  'head:bunga': '🌼',
  'head:koboi': '🤠',
  'head:topiPesta': '🥳',
  'head:mahkota': '👑',
  'head:topiNelayan': '🎣',
  'face:none': '✖️',
  'face:bulat': '🤓',
  'face:hitamK': '🕶️',
  'face:hati': '😍',
  'face:topengNakal': '🦝',
  'neck:none': '✖️',
  'neck:kalung': '⭕',
  'neck:lonceng': '🔔',
  'neck:syal': '🧣',
  'neck:dasi': '👔',
  'neck:mutiara': '📿',
  'back:none': '✖️',
  'back:ransel': '🎒',
  'back:sayap': '👼',
  'back:jubah': '🦸',
  'head:topiBintang': '🧙',
  'head:headset': '🎧',
  'face:bintangK': '🤩',
  'neck:pelangi': '🌈',
  'neck:syalApi': '🔥',
  'back:kupu': '🦋',
  'back:balon': '🎈',
  'head:topiKardus': '📦',
  'head:senterKepala': '🔦',
  'head:caping': '👒',
  'head:ikatKepala': '🤸',
  'neck:melati': '🌼',
  'head:topiKoki': '👨‍🍳',
  'head:bandanaAyam': '🍗',
  'neck:celemek': '🍳',
  'back:kostumAyam': '🍖',
};

type Line = { who: string; text: string; face: Face };

export class UI {
  toastBox = $('toasts');
  hintT: any = null;
  dialogQ: Line[] = [];
  dialogDone: (() => void) | null = null;
  typing: { full: string; i: number; t: number } | null = null;
  styleSlot: Slot = 'fur';
  styleSel: Item | null = null;
  styleBackup: any = null;
  lastCoins = -1;
  bookTab: 'm' | 'f' | 'b' = 'm';
  decorSel: DecorDef | null = null;
  bannerQueue: { icon: string; title: string; sub: string; coins: number; note: string; fn?: () => void }[] = [];
  bannerBusy = false;

  constructor() {
    this.bindHud();
  }

  // ---------------- HUD ----------------
  bindHud() {
    $('btnPause').addEventListener('click', () => {
      sfx.click();
      this.pause();
    });
    $('btnPhoto').addEventListener('click', () => {
      sfx.click();
      ctx.photo.enter();
    });
    $('btnHome').addEventListener('click', () => {
      sfx.click();
      this.decorShop('play');
    });
    $('photoExit').addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.photo.exit();
    });
    $('photoShutter').addEventListener('click', (e) => {
      e.stopPropagation();
      ctx.photo.shoot();
    });
    $('photoAlbumBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.click();
      ctx.photo.openGallery();
    });
    $('photoResClose').addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.click();
      ctx.photo.backToCamera();
    });
    $('btnMap').addEventListener('click', () => {
      sfx.click();
      this.map(true);
    });
    $('btnDaily').addEventListener('click', () => {
      sfx.click();
      this.dailyPanel();
    });
    $('rankChip').addEventListener('click', () => {
      sfx.click();
      this.dailyPanel();
    });
    $('btnAlbum').addEventListener('click', () => {
      sfx.click();
      if (ctx.mode !== 'play') return;
      ctx.paused = true;
      this.book(true, true);
    });
    $('questCard').addEventListener('click', () => {
      sfx.click();
      ctx.save.settings.arrow = !ctx.save.settings.arrow;
      writeSave(ctx.save);
      this.toast((ctx.save.settings.arrow ? '🧭 ' : '🚫 ') + tr('arrow') + ': ' + tr(ctx.save.settings.arrow ? 'on' : 'off'));
    });
    $('fishExit').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      ctx.fishing.exitReq = true;
    });
    $('dialog').addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.dialogNext();
    });
    window.addEventListener('keydown', (e) => {
      if (!$('dialog').hidden && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) {
        e.preventDefault();
        this.dialogNext();
      }
    });
    this.labels();
  }

  labels() {
    $('jumpLbl').textContent = tr('jump');
    $('meowLbl').textContent = tr('meow');
    $('joyHint').textContent = lang() === 'id' ? 'geser' : 'drag';
  }

  hud(on: boolean) {
    $('hud').hidden = !on;
    if (on) {
      this.coins();
      this.quest();
      this.labels();
      this.rank();
      this.dailyBadge();
      this.albumDot();
    }
  }

  coins(delta = 0) {
    const n = ctx.save.coins;
    $('coinN').textContent = String(n);
    if (delta > 0) {
      const el = $('coins');
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    }
    document.querySelectorAll('.coins-live').forEach((e) => (e.textContent = String(n)));
  }

  quest() {
    const q = ctx.quests;
    if (!q) return;
    const txt = q.cardText();
    if ($('questText').textContent !== txt) $('questText').textContent = txt;
    const face = q.cardFace() as Face;
    const fe = $('questFace');
    if (fe.dataset.face !== face) {
      fe.dataset.face = face;
      fe.innerHTML = faceSVG(face);
    }
    $('questCard').classList.toggle('ready', q.cardReady());
  }

  // ---------- rank + daily challenges ----------
  rank() {
    const p = ctx.progress;
    if (!p) return;
    const t = p.rankText();
    const el = $('rankChip');
    if (el.textContent !== t) el.textContent = t;
  }
  dailyBadge() {
    const p = ctx.progress;
    if (!p) return;
    const n = p.dailyDone();
    const b = $('dailyN');
    b.textContent = n >= 3 ? '✓' : `${n}/3`;
    b.classList.toggle('full', n >= 3);
  }
  dailyPanel() {
    if (ctx.mode !== 'play') return;
    const p = ctx.progress;
    p.ensureDay();
    ctx.paused = true;
    const r = p.rank();
    const nx = p.rankNext();
    const rankBar = nx.need
      ? `<div class="pbar"><i style="width:${Math.round(((nx.have - nx.from) / (nx.need - nx.from)) * 100)}%"></i></div><div class="rk-sub">${esc(tr('rankNext', { n: nx.need - nx.have }))}</div>`
      : `<div class="rk-sub">${esc(tr('rankTop'))}</div>`;
    const list = p
      .daily()
      .map((d: any, i: number) => {
        const { n, g } = qProgressUI(d);
        const done = d.stage === 'done';
        const k = done ? 100 : Math.round((Math.min(n, g) / g) * 100);
        return `<div class="dch ${done ? 'done' : ''}"><div class="dt"><span>${done ? '✅' : '📌'} ${esc(L(d.q.title))}</span><span class="dc">+${[10, 12, 15][i]} 🐟</span></div><div class="dr"><div class="pbar"><i style="width:${k}%"></i></div><span class="dn">${done ? esc(tr('dailyDone')) : `${Math.min(n, g)}/${g}`}</span></div></div>`;
      })
      .join('');
    const st = p.streak();
    const flames = Array.from({ length: 7 }, (_, i) => `<span class="${i < Math.min(st, 7) ? 'on' : ''}">🔥</span>`).join('');
    const prize = ctx.save.owned['neck:syalApi'];
    this.showScreen(
      `<div class="screen-center shade"><div class="panel daily-panel">
        <div class="panel-head"><h2>📅 ${esc(tr('dailyTitle'))}</h2><button class="btn small" id="dBack" style="white-space:nowrap">${esc(tr('resume'))}</button></div>
        <div class="daily-body">
          <div class="dtop">
            <div class="rk"><div class="rk-ico">${r.icon}</div><div class="rk-main"><div class="rk-t">${esc(tr('rankTitle'))}: <b>${esc(L(r.name))}</b></div>${rankBar}</div></div>
            <div class="streak"><div><b>🔥 ${esc(tr('streakDays', { n: st }))}</b></div><div class="flames">${flames}</div><div class="rk-sub">${esc(prize ? tr('streakHave') : tr('streakHint'))}</div></div>
          </div>
          ${list}
        </div>
      </div></div>`,
    );
    $('dBack').onclick = () => {
      sfx.click();
      this.resume();
    };
  }

  timer(frac: number, left: number) {
    const k = clamp(1 - frac, 0, 1);
    $('daySun').style.left = (k * 100).toFixed(1) + '%';
    $('dayFill').style.width = (k * 100).toFixed(1) + '%';
    $('dayLabel').textContent = tr('day', { n: ctx.day.n });
    $('daybar').classList.toggle('hurry', left < 45);
  }

  updateAction() {
    const home = $('btnHome');
    const cb = ctx.cat.body;
    const inHome = cb.x > -22 && cb.x < -6 && cb.z > -27 && cb.z < -13 && cb.y < 2;
    if (home.hidden === inHome) home.hidden = !inHome;
    const btn = $('btnAct');
    let icon = '🐾', label = tr('noAction'), idle = true, hot = false;
    if (ctx.fishing?.active) {
      icon = '🎣';
      label = tr('tap');
      idle = false;
      hot = ctx.fishing.phase === 'bite' || ctx.fishing.phase === 'reel';
    } else {
      const cur = ctx.interact.current;
      if (cur) {
        icon = typeof cur.icon === 'function' ? cur.icon() : cur.icon;
        label = tr(typeof cur.label === 'function' ? cur.label() : cur.label);
        idle = false;
        hot = !!cur.mischief && !ctx.day.doneToday.has(cur.mischief);
      }
    }
    if ($('actIco').textContent !== icon) $('actIco').textContent = icon;
    if ($('actLbl').textContent !== label) $('actLbl').textContent = label;
    btn.classList.toggle('idle', idle);
    btn.classList.toggle('hot', hot);
  }

  toast(text: string, secs = 2.2) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    this.toastBox.appendChild(el);
    while (this.toastBox.children.length > 3) this.toastBox.firstChild!.remove();
    setTimeout(() => el.remove(), secs * 1000);
  }

  hint(text: string, secs = 5) {
    const el = $('hint');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(this.hintT);
    this.hintT = setTimeout(() => (el.hidden = true), secs * 1000);
  }

  area(name: string) {
    const el = $('areaTag');
    el.hidden = true;
    void el.offsetWidth;
    el.textContent = name;
    el.hidden = false;
    clearTimeout((el as any)._t);
    (el as any)._t = setTimeout(() => (el.hidden = true), 2400);
  }

  /** red dot on every album button while there is something new to look at */
  albumDot() {
    const on = !!ctx.album?.hasNews();
    for (const id of ['btnAlbum', 'mBook', 'pBook']) document.getElementById(id)?.classList.toggle('dot', on);
  }

  // banners queue up so a catch banner and a sticker banner don't overwrite each other
  banner(icon: string, title: string, sub: string, coins: number, note = '') {
    this.bannerQ(icon, title, sub, coins, undefined, note);
  }
  bannerQ(icon: string, title: string, sub: string, coins: number, fn?: () => void, note = '') {
    // same banner already waiting: don't show it twice (fn still runs once)
    if (this.bannerQueue.some((b) => b.title === title && b.sub === sub)) return fn?.();
    if (this.bannerQueue.length >= 6) this.bannerQueue.splice(0, this.bannerQueue.length - 5); // never lag far behind
    this.bannerQueue.push({ icon, title, sub, coins, note, fn });
    if (!this.bannerBusy) this.nextBanner();
  }
  private nextBanner() {
    const b = this.bannerQueue.shift();
    if (!b) {
      this.bannerBusy = false;
      return;
    }
    this.bannerBusy = true;
    b.fn?.();
    this.showBanner(b.icon, b.title, b.sub, b.coins, b.note);
    setTimeout(() => this.nextBanner(), 2700);
  }
  private showBanner(icon: string, title: string, sub: string, coins: number, note = '') {
    const el = $('banner');
    el.innerHTML = `<div class="bi">${icon}</div><div><div class="bt">${esc(title)}</div><div class="bs">${esc(sub)}</div>${note ? `<div class="bn">${esc(note)}</div>` : ''}</div>${coins ? `<div class="bc">+${coins} 🐟</div>` : ''}`;
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    clearTimeout((el as any)._t);
    (el as any)._t = setTimeout(() => (el.hidden = true), note ? 3600 : 2600);
  }

  /** day bar look for today's day type (icon on the sun marker + track colors) */
  weather(kind: 'cerah' | 'hujan' | 'malam') {
    const icon = kind === 'hujan' ? '🌧️' : kind === 'malam' ? '🌙' : '☀️';
    if ($('daySun').textContent !== icon) $('daySun').textContent = icon;
    const bar = $('daybar');
    bar.classList.toggle('wx-hujan', kind === 'hujan');
    bar.classList.toggle('wx-malam', kind === 'malam');
    bar.dataset.wx = kind;
  }

  bigTitle(text: string) {
    const el = $('bigTitle');
    el.textContent = text;
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    setTimeout(() => (el.hidden = true), 1900);
  }

  fade(on: boolean, text = '') {
    const el = $('fade');
    el.textContent = text;
    el.classList.toggle('on', on);
  }
  fadeAsync(on: boolean, text = '') {
    this.fade(on, text);
    return new Promise<void>((r) => setTimeout(r, 650));
  }

  skip(on: boolean, fn?: () => void) {
    const b = $('skipBtn');
    b.hidden = !on;
    b.textContent = tr('skip') + ' ⏭';
    b.onclick = () => {
      sfx.click();
      fn?.();
      b.hidden = true;
    };
  }

  // fishing panel
  fishing(on: boolean) {
    $('fishPanel').hidden = !on;
    $('fishBarWrap').style.visibility = 'hidden';
  }
  fishStatus(t: string, hot: boolean) {
    const el = $('fishStatus');
    el.textContent = t;
    el.classList.toggle('hot', hot);
    if (!hot || ctx.fishing.phase !== 'reel') $('fishBarWrap').style.visibility = ctx.fishing.phase === 'reel' ? 'visible' : 'hidden';
  }
  fishBar(c: number, w: number, m: number) {
    $('fishBarWrap').style.visibility = 'visible';
    const z = $('fishZone');
    z.style.left = ((c - w / 2) * 100).toFixed(1) + '%';
    z.style.width = (w * 100).toFixed(1) + '%';
    $('fishMk').style.left = (m * 100).toFixed(1) + '%';
  }

  // ---------------- dialog ----------------
  dialog(lines: Line[], done: () => void) {
    this.dialogQ = [...lines];
    this.dialogDone = done;
    ctx.dialogOpen = true;
    $('dialog').hidden = false;
    this.showLine();
  }
  dialogAsync(lines: Line[]) {
    return new Promise<void>((r) => this.dialog(lines, r));
  }
  showLine() {
    const l = this.dialogQ[0];
    if (!l) return;
    $('dlgFace').innerHTML = faceSVG(l.face, l.face === 'cat' ? furColor(ctx.save.look.fur) : undefined);
    $('dlgWho').textContent = l.who;
    $('dlgTxt').textContent = '';
    $('dlgNext').textContent = tr('tapNext') + ' ▶';
    this.typing = { full: l.text, i: 0, t: 0 };
  }
  dialogNext() {
    if (!ctx.dialogOpen) return;
    if (this.typing && this.typing.i < this.typing.full.length) {
      this.typing.i = this.typing.full.length;
      $('dlgTxt').textContent = this.typing.full;
      return;
    }
    sfx.click();
    this.dialogQ.shift();
    if (this.dialogQ.length) this.showLine();
    else {
      $('dialog').hidden = true;
      ctx.dialogOpen = false;
      this.typing = null;
      const d = this.dialogDone;
      this.dialogDone = null;
      input.consume();
      d?.();
    }
  }
  updateDialog(dt: number) {
    const t = this.typing;
    if (!t || t.i >= t.full.length) return;
    t.t += dt;
    const n = Math.floor(t.t * 42);
    if (n > t.i) {
      t.i = Math.min(t.full.length, n);
      $('dlgTxt').textContent = t.full.slice(0, t.i);
      const face = this.dialogQ[0]?.face;
      sfx.voice(face === 'mama' ? 1.1 : face === 'lisa' ? 1.8 : face === 'belang' ? 1.2 : face === 'mpus' ? 1.6 : face === 'dodi' ? 1.05 : face === 'bayu' ? 0.95 : face === 'hansip' ? 0.85 : face === 'darto' ? 0.9 : face === 'karyo' ? 0.8 : face === 'slamet' ? 0.85 : face === 'ratna' ? 1.15 : face === 'maspur' ? 0.9 : 1.5, 0.05);
    }
  }

  // ---------------- modal ----------------
  confirm(text: string, yes: string, no: string, onYes: () => void, onNo?: () => void) {
    const m = $('modal');
    ctx.dialogOpen = true;
    m.innerHTML = `<div class="panel confirm"><p>${esc(text)}</p><div class="row"><button class="btn" id="cNo">${esc(no)}</button><button class="btn primary" id="cYes">${esc(yes)}</button></div></div>`;
    m.hidden = false;
    const close = () => {
      m.hidden = true;
      m.innerHTML = '';
      ctx.dialogOpen = false;
      input.consume();
    };
    $('cYes').onclick = () => {
      sfx.click();
      close();
      onYes();
    };
    $('cNo').onclick = () => {
      sfx.click();
      close();
      onNo?.();
    };
  }
  hideModals() {
    $('modal').hidden = true;
    if (ctx.paused) this.resume();
  }

  // ---------------- screens ----------------
  showScreen(html: string | null, cls = '') {
    const s = $('screen');
    if (html === null) {
      s.hidden = true;
      s.innerHTML = '';
      return s;
    }
    s.className = cls;
    s.innerHTML = html;
    s.hidden = false;
    return s;
  }

  title() {
    ctx.mode = 'menu';
    ctx.paused = false;
    this.hud(false);
    sfx.setTrack('menu');
    const d = ctx.save.day;
    this.showScreen(`
      <div class="coins-mini title-coins">🐟 <span class="coins-live">${ctx.save.coins}</span></div>
      <div class="title-wrap">
        <div class="logo">
          <div class="l1">${esc(tr('title1'))}</div>
          <div class="l2">${esc(tr('title2'))}</div>
          <div class="l3">${lang() === 'id' ? 'Kabur, bikin kacau, pulang sebelum sore!' : 'Sneak out, make a mess, be home by evening!'}</div>
        </div>
        <div class="menu-col">
          <button class="btn primary" id="mPlay">▶ ${esc(d > 1 ? tr('continueDay', { n: d }) : tr('play'))}</button>
          <button class="btn" id="mStyle">🎨 ${esc(tr('style'))}</button>
          <button class="btn has-dot" id="mBook">📖 ${esc(tr('book'))}</button>
          <button class="btn" id="mSet">⚙️ ${esc(tr('settings'))}</button>
        </div>
      </div>`);
    ctx.menuCam('title');
    this.albumDot();
    $('mPlay').onclick = () => {
      sfx.unlock();
      sfx.click();
      if (ctx.save.firstRun && !ctx.save.metLisa && ctx.save.day === 1 && !ctx.styledOnce) {
        ctx.styledOnce = true;
        this.style(true);
      } else ctx.startDay();
    };
    $('mStyle').onclick = () => {
      sfx.unlock();
      sfx.click();
      this.style(false);
    };
    $('mBook').onclick = () => {
      sfx.unlock();
      sfx.click();
      this.book();
    };
    $('mSet').onclick = () => {
      sfx.unlock();
      sfx.click();
      this.settings(() => this.title());
    };
  }

  // ---------- style / shop ----------
  style(first: boolean) {
    ctx.mode = 'menu';
    ctx.menuCam('style');
    this.styleBackup = { ...ctx.save.look };
    this.styleSlot = 'fur';
    const render = () => {
      const s = ctx.save;
      const slot = this.styleSlot;
      const items = itemsFor(slot);
      const tabs = (first ? (['fur', 'eyes'] as Slot[]) : SLOTS).map((sl) => `<button class="tab ${sl === slot ? 'on' : ''}" data-slot="${sl}">${esc(tr('slot_' + sl))}</button>`).join('') + (first ? '' : `<button class="tab decor-tab" id="tabDecor">🏠 ${esc(tr('decorTab'))}</button>`);
      const tiles = items
        .map((it) => {
          const owned = isOwned(it);
          const worn = (s.look as any)[slot] === it.id;
          const sel = this.styleSel && key(this.styleSel) === key(it);
          let sw: string;
          if (slot === 'fur') sw = `<div class="sw" style="background:${hex(it.color!)}"></div>`;
          else if (slot === 'eyes') sw = `<div class="sw" style="background:linear-gradient(90deg, ${hex(it.color!)} 50%, ${hex(it.color2 ?? it.color!)} 50%)"></div>`;
          else sw = `<div class="sw">${ICON[key(it)] ?? '•'}</div>`;
          const st = worn ? `<span class="st own">✓ ${esc(tr('wearing'))}</span>` : owned ? `<span class="st own">${esc(tr('wear'))}</span>` : it.quest ? `<span class="st">🔒 ${it.quest === 'special' ? '⭐' : it.quest === 'streak' ? '🔥 7' : it.quest === 'dodi' ? '🎈' : it.quest === 'hansip' ? '🔦' : it.quest === 'karyo' ? '🎣' : it.quest === 'slamet' ? '🦗' : it.quest === 'ratna' ? '🤸' : 'Lisa'}</span>` : it.album ? `<span class="st">🔒 📖</span>` : `<span class="st">🐟 ${it.price}</span>`;
          return `<button class="tile ${sel ? 'sel' : ''} ${owned ? '' : 'locked'}" data-k="${key(it)}">${sw}<span>${esc(L(it.name))}</span>${st}</button>`;
        })
        .join('');
      const sel = this.styleSel;
      let bar = '';
      if (sel) {
        const owned = isOwned(sel);
        const worn = (s.look as any)[sel.slot] === sel.id;
        let btn: string;
        if (worn) btn = `<button class="btn small" disabled>✓ ${esc(tr('wearing'))}</button>`;
        else if (owned) btn = `<button class="btn small green" id="selAct">${esc(tr('wear'))}</button>`;
        else if (sel.quest) btn = `<button class="btn small" disabled>🔒 ${esc(tr(sel.quest === 'special' ? 'specialLock' : sel.quest === 'streak' ? 'streakLock' : sel.quest === 'dodi' ? 'dodiLock' : sel.quest === 'hansip' ? 'hansipLock' : sel.quest === 'karyo' ? 'karyoLock' : sel.quest === 'slamet' ? 'slametLock' : sel.quest === 'ratna' ? 'ratnaLock' : 'questLock'))}</button>`;
        else if (sel.album) btn = `<button class="btn small" disabled>🔒 ${esc(tr('albumLock'))}</button>`;
        else btn = `<button class="btn small primary" id="selAct" ${s.coins < sel.price ? 'data-poor="1"' : ''}>${esc(tr('buy'))} 🐟 ${sel.price}</button>`;
        bar = `<div class="sel-bar"><span class="nm">${esc(L(sel.name))}</span>${btn}</div>`;
      }
      this.showScreen(`
        <div class="panel style-panel">
          <div class="panel-head"><h2>${esc(first ? tr('firstStyleTitle') : tr('style'))}</h2><div class="coins-mini">🐟 <span class="coins-live">${s.coins}</span></div></div>
          ${first ? `<div style="font-weight:700;margin-top:-6px">${esc(tr('firstStyleSub'))}</div>` : ''}
          <label class="name-row">${esc(tr('catName'))}<input id="catName" maxlength="14" value="${esc(s.name)}" autocomplete="off" enterkeyhint="done"></label>
          <div class="tabs">${tabs}</div>
          <div class="grid">${tiles}</div>
          ${bar}
          <button class="btn primary" id="styleDone">${esc(first ? tr('play') + ' ▶' : tr('done'))}</button>
        </div>`);
      const nameIn = $('catName') as HTMLInputElement;
      nameIn.addEventListener('pointerdown', (e) => e.stopPropagation());
      nameIn.addEventListener('input', () => {
        const v = nameIn.value.trim().slice(0, 14);
        s.name = v || 'Meong';
        writeSave(s);
      });
      const td = document.getElementById('tabDecor');
      if (td)
        td.onclick = () => {
          sfx.click();
          this.styleSel = null;
          ctx.cat.model.setLook(ctx.save.look);
          writeSave(ctx.save);
          this.decorShop('menu');
        };
      document.querySelectorAll('.tab[data-slot]').forEach(
        (b) =>
          ((b as HTMLElement).onclick = () => {
            sfx.click();
            this.styleSlot = (b as HTMLElement).dataset.slot as Slot;
            this.styleSel = null;
            ctx.cat.model.setLook(ctx.save.look);
            render();
          }),
      );
      document.querySelectorAll('.tile').forEach(
        (b) =>
          ((b as HTMLElement).onclick = () => {
            sfx.pop();
            const k = (b as HTMLElement).dataset.k!;
            const it = ITEMS.find((i) => key(i) === k)!;
            this.styleSel = it;
            // try it on
            const look = { ...ctx.save.look, [it.slot]: it.id };
            ctx.cat.model.setLook(look);
            if (isOwned(it)) {
              (ctx.save.look as any)[it.slot] = it.id;
              writeSave(ctx.save);
            }
            ctx.fx.sparkle(ctx.cat.body.x, ctx.cat.body.y + 0.6, ctx.cat.body.z, 4);
            render();
          }),
      );
      const act = document.getElementById('selAct');
      if (act && sel)
        act.onclick = () => {
          if (!isOwned(sel)) {
            if (s.coins < sel.price) {
              sfx.deny();
              this.toast('🐟 ' + tr('notEnough'));
              return;
            }
            s.coins -= sel.price;
            s.owned[key(sel)] = true;
            sfx.coin();
            this.toast(tr('bought', { item: L(sel.name) }));
          } else sfx.click();
          (s.look as any)[sel.slot] = sel.id;
          writeSave(s);
          ctx.cat.model.setLook(s.look);
          ctx.fx.sparkle(ctx.cat.body.x, ctx.cat.body.y + 0.6, ctx.cat.body.z, 8);
          this.coins();
          render();
        };
      $('styleDone').onclick = () => {
        sfx.click();
        this.styleSel = null;
        ctx.cat.model.setLook(ctx.save.look);
        writeSave(ctx.save);
        if (first) ctx.startDay();
        else if (ctx.returnToPause) {
          ctx.returnToPause = false;
          this.pause();
        } else this.title();
      };
    };
    this.styleSel = null;
    render();
  }

  // ---------- collection album (mischief, fish per spot, stickers) ----------
  book(fromPause = false, fromHud = false) {
    const s = ctx.save;
    const A = ctx.album;
    const pctOf = (a: number, b: number) => (b ? Math.floor((a / b) * 100) : 0);
    const bar = (p: number) => `<div class="pbar"><div style="width:${p}%"></div></div>`;
    const newTag = (k: string) => (A?.isNew(k) ? `<span class="new">${esc(tr('newTag'))}</span>` : '');
    const render = () => {
      const pc = A.pct();
      let body = '';
      if (this.bookTab === 'm') {
        const found = MISCHIEF.filter((m) => s.mischief[m.id]).length;
        body += `<div class="prog">${esc(tr('bookProgress', { a: found, b: MISCHIEF.length }))} · ${esc(tr('albumPct', { p: pc.mischief }))}</div>${bar(pc.mischief)}`;
        for (const area of AREAS) {
          const list = MISCHIEF.filter((m) => m.area === area);
          const got = list.filter((m) => s.mischief[m.id]).length;
          const full = got === list.length;
          body += `<div class="area-h">${esc(AREA_KEY[area] ? tr(AREA_KEY[area]) : area)} <span class="ah-n ${full ? 'full' : ''}">${full ? '⭐ ' : ''}${got}/${list.length}</span></div><div class="cards">`;
          for (const m of list) {
            const n = s.mischief[m.id] || 0;
            if (n) body += `<div class="mcard"><span class="mi">${m.icon}</span><span>${esc(L(m.name))}</span><span class="cnt">${n}x</span>${newTag('m:' + m.id)}</div>`;
            else body += `<div class="mcard unk"><span class="mi">❔</span><span>${esc(tr('unknown'))}</span></div>`;
          }
          body += `</div>`;
        }
      } else if (this.bookTab === 'f') {
        const found = FISH.filter((f) => s.fish[f.id]).length;
        body += `<div class="prog">${esc(tr('bookProgress', { a: found, b: FISH.length }))} · ${esc(tr('fishTotal', { n: s.stats.fishTotal }))}</div>${bar(pc.fish)}`;
        for (const sp of SPOTS) {
          const list = spotFish(sp.id);
          const got = list.filter((f) => s.fish[f.id]).length;
          const open = sp.unlocked();
          const full = got === list.length;
          body += `<div class="area-h">${sp.icon} ${esc(L(sp.name))} <span class="ah-n ${full ? 'full' : ''}">${full ? '⭐ ' : ''}${got}/${list.length}</span>${open ? '' : ` <span class="ah-lock">🔒 ${esc(tr('spotLocked'))}</span>`}</div><div class="cards">`;
          for (const f of list) {
            const n = s.fish[f.id] || 0;
            const best = s.fishBest[f.id];
            if (n)
              body += `<div class="mcard fcard ${f.rare ? 'rare' : ''}"><span class="mi">${f.icon}</span><span class="fn"><span>${esc(L(f.name))}</span>${best && !f.junk ? `<small title="${esc(tr('fishBest', { n: best }))}">📏 ${best} cm</small>` : ''}</span><span class="cnt">${n}x</span>${newTag('f:' + f.id)}</div>`;
            else body += `<div class="mcard unk fcard ${f.rare ? 'rare' : ''}"><span class="mi sil">${f.icon}<b>?</b></span><span>${esc(tr('unknown'))}${f.rare ? ' ✨' : ''}</span></div>`;
          }
          body += `</div>`;
        }
      } else {
        const got = A.badges.filter((b) => s.album.badges[b.id]).length;
        body += `<div class="prog">${esc(tr('bookProgress', { a: got, b: A.badges.length }))} · ${esc(tr('albumPct', { p: pc.badges }))}</div>${bar(pc.badges)}<div class="stickers">`;
        for (const b of A.badges) {
          const have = !!s.album.badges[b.id];
          const pr = !have && b.prog ? b.prog() : null;
          const reward = (b.coins ? `+${b.coins} 🐟` : '') + (b.item ? ` + ${ICON[b.item] ?? '🎁'}` : '');
          body += `<div class="sticker ${have ? 'got' : ''} ${b.big ? 'big' : ''}"><div class="si">${have ? b.icon : '🔒'}</div><div class="sn">${esc(L(b.name))}</div><div class="sd">${esc(L(b.desc))}</div><div class="sr">${have ? '✓ ' + reward : pr ? `${Math.min(pr[0], pr[1])}/${pr[1]} · ${reward}` : reward}</div>${newTag('b:' + b.id)}</div>`;
        }
        body += `</div>`;
      }
      const tab = (id: string, k: string, label: string, p: number) => `<button class="tab ${this.bookTab === k ? 'on' : ''}" id="${id}">${label} <small>${p}%</small></button>`;
      this.showScreen(
        `<div class="screen-center shade"><div class="panel book-panel">
          <div class="panel-head"><h2>📖 ${esc(tr('book'))} <small class="all-pct">${esc(tr('albumAll', { p: pc.all }))}</small></h2><button class="btn small" id="bBack">${esc(tr('back'))}</button></div>
          <div class="tabs">${tab('tM', 'm', '😼 ' + esc(tr('tabMischief')), pc.mischief)}${tab('tF', 'f', '🎣 ' + esc(tr('tabFish')), pc.fish)}${tab('tB', 'b', '⭐ ' + esc(tr('tabBadges')), pc.badges)}</div>
          <div class="book-body">${body}</div>
        </div></div>`,
      );
      // the tab is now seen: drop its "new" marks (tags stay visible until the next render)
      A.seen(this.bookTab);
      const go = (k: 'm' | 'f' | 'b') => () => {
        sfx.click();
        this.bookTab = k;
        render();
      };
      $('tM').onclick = go('m');
      $('tF').onclick = go('f');
      $('tB').onclick = go('b');
      $('bBack').onclick = () => {
        sfx.click();
        this.albumDot();
        if (fromHud) this.resume();
        else if (fromPause) this.pause();
        else this.title();
      };
    };
    render();
  }

  // ---------- settings ----------
  settings(back: () => void) {
    const s = ctx.save.settings;
    const render = () => {
      const seg = (id: string, opts: [string, string][], cur: string) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
      this.showScreen(
        `<div class="screen-center shade"><div class="panel settings-panel">
          <div class="panel-head"><h2>⚙️ ${esc(tr('settings'))}</h2><button class="btn small" id="sBack">${esc(tr('back'))}</button></div>
          <div class="set-row"><span>${esc(tr('language'))}</span>${seg('sLang', [['id', 'Indonesia'], ['en', 'English']], s.lang)}</div>
          <div class="set-row"><label for="sMusic">${esc(tr('music'))}</label><input type="range" id="sMusic" min="0" max="1" step="0.05" value="${s.music}"></div>
          <div class="set-row"><label for="sSfx">${esc(tr('sfx'))}</label><input type="range" id="sSfx" min="0" max="1" step="0.05" value="${s.sfx}"></div>
          <div class="set-row"><span>${esc(tr('graphics'))}</span>${seg('sQ', [['low', tr('gLow')], ['high', tr('gHigh')]], s.quality)}</div>
          <div class="set-row"><span>${esc(tr('dayLength'))}</span>${seg('sDay', [['180', tr('min', { n: 3 })], ['300', tr('min', { n: 5 })], ['480', tr('min', { n: 8 })]], String(s.dayLen))}</div>
          <div class="set-row"><span>${esc(tr('arrow'))}</span>${seg('sArrow', [['1', tr('on')], ['0', tr('off')]], s.arrow ? '1' : '0')}</div>
          <div class="set-row"><span>${esc(tr('weatherSet'))}</span>${seg('sWx', [['acak', '🎲 ' + tr('wxRandom')], ['cerah', '☀️ ' + tr('wxSunny')]], s.weather)}</div>
          <div class="set-row"><span>${esc(tr('fullscreen'))}</span><button class="btn small" id="sFull">⛶</button></div>
          <div class="set-row" style="border:0"><span></span><button class="btn small pink" id="sReset">${esc(tr('resetData'))}</button></div>
        </div></div>`,
      );
      const segBind = (id: string, fn: (v: string) => void) =>
        document.querySelectorAll(`#${id} button`).forEach(
          (b) =>
            ((b as HTMLElement).onclick = () => {
              sfx.click();
              fn((b as HTMLElement).dataset.v!);
              writeSave(ctx.save);
              render();
            }),
        );
      segBind('sLang', (v) => {
        s.lang = v as any;
        s.langChosen = true;
        this.labels();
        document.documentElement.lang = v;
      });
      segBind('sQ', (v) => {
        s.quality = v as any;
        ctx.applyQuality();
      });
      segBind('sDay', (v) => (s.dayLen = Number(v)));
      segBind('sArrow', (v) => (s.arrow = v === '1'));
      segBind('sWx', (v) => (s.weather = v as any));
      const rng = (id: string, fn: (v: number) => void) => {
        const el = $(id) as HTMLInputElement;
        el.addEventListener('pointerdown', (e) => e.stopPropagation());
        el.oninput = () => {
          fn(Number(el.value));
          sfx.applyVolumes();
        };
        el.onchange = () => {
          writeSave(ctx.save);
          sfx.coin();
        };
      };
      rng('sMusic', (v) => (s.music = v));
      rng('sSfx', (v) => (s.sfx = v));
      $('sFull').onclick = () => {
        sfx.click();
        try {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
          else document.exitFullscreen?.();
        } catch (e) {}
      };
      $('sReset').onclick = () => {
        sfx.click();
        this.confirm(tr('resetConfirm'), tr('yes'), tr('no'), () => {
          clearSave();
          const keepLang = s.lang;
          const keepChosen = s.langChosen;
          ctx.save = defaultSave();
          ctx.save.settings.lang = keepLang;
          ctx.save.settings.langChosen = keepChosen;
          ctx.cat.model.setLook(ctx.save.look);
          ctx.quests.applyUnlocks(false);
          ctx.decor.refresh();
          writeSave(ctx.save);
          this.toast(tr('resetDone'));
          ctx.styledOnce = false;
          this.title();
        });
      };
      $('sBack').onclick = () => {
        sfx.click();
        back();
      };
    };
    render();
  }

  // ---------- Rumah Kucing (decor shop) ----------
  /** from: 'menu' (style screen tab), 'play' (HUD 🏠 button), 'pause' (pause menu) */
  decorShop(from: 'menu' | 'play' | 'pause') {
    const s = ctx.save;
    const D = ctx.decor;
    if (from !== 'menu') {
      ctx.paused = true;
      $('hud').hidden = true;
    }
    const camFor = (d: DecorDef | null) => {
      const p = d ? d.pos : new THREE.Vector3(-10.2, 0.1, -16.6);
      const camPos = d?.cam ? d.cam.clone() : d ? (() => {
        // look from the middle of the living room toward the item
        const c = new THREE.Vector3(-13.6, 0, -15.6);
        const dir = new THREE.Vector3(c.x - p.x, 0, c.z - p.z);
        if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
        dir.normalize().multiplyScalar(2.7);
        return new THREE.Vector3(p.x + dir.x, 1.9, p.z + dir.z);
      })() : new THREE.Vector3();
      // shift the look point so the item sits beside the panel (right in landscape, bottom in portrait)
      const fwd = new THREE.Vector3().subVectors(p, camPos).normalize();
      const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
      const portrait = window.innerHeight > window.innerWidth;
      const look = p.clone().add(new THREE.Vector3(0, 0.25, 0));
      if (portrait) look.y -= 0.9;
      else look.addScaledVector(right, 0.95);
      if (!d) {
        // overview of the cat corner, framed beside the panel
        if (portrait) camPos.set(-13.6, 3.0, -15.9), look.set(-8.2, -1.8, -16.2);
        else camPos.set(-15.0, 2.6, -16.6), look.set(-8.5, 0.2, -12.6);
      }
      const first = !ctx.camRig.override;
      ctx.camRig.override = { pos: camPos, look };
      // jump straight in the first time (the menu camera is outside the house)
      if (first) ctx.camRig.update(0, ctx.cat, true);
    };
    const close = () => {
      D.preview(null);
      this.decorSel = null;
      ctx.camRig.override = null;
      if (from === 'menu') this.style(false);
      else if (from === 'pause') this.pause();
      else {
        ctx.camRig.snap(ctx.cat);
        this.resume();
      }
    };
    const render = () => {
      const sel = this.decorSel;
      const tiles = DECOR.map((d) => {
        const owned = decorOwned(d.id);
        const st = owned ? `<span class="st own">${decorPlaced(d.id) ? '✓ ' + esc(tr('decorPlaced')) : esc(tr('decorStored'))}</span>` : `<span class="st">🐟 ${d.price}</span>`;
        return `<button class="tile dtile ${sel?.id === d.id ? 'sel' : ''} ${owned ? '' : 'locked'}" data-d="${d.id}"><div class="sw">${d.icon}</div><span>${esc(L(d.name))}</span>${st}</button>`;
      }).join('');
      let bar = `<div class="sel-bar"><span class="nm sub">${esc(tr('decorSub'))}</span></div>`;
      if (sel) {
        const owned = decorOwned(sel.id);
        let btn: string;
        if (!owned) btn = `<button class="btn small primary" id="decAct" ${s.coins < sel.price ? 'data-poor="1"' : ''}>${esc(tr('buy'))} 🐟 ${sel.price}</button>`;
        else if (decorPlaced(sel.id)) btn = `<button class="btn small" id="decAct">📦 ${esc(tr('decorHide'))}</button>`;
        else btn = `<button class="btn small green" id="decAct">✨ ${esc(tr('decorShow'))}</button>`;
        bar = `<div class="sel-bar"><span class="nm">${sel.icon} ${esc(L(sel.name))}<small>${esc(L(sel.desc))}</small></span>${btn}</div>`;
      }
      this.showScreen(`
        <div class="panel style-panel decor-panel">
          <div class="panel-head"><h2>🏠 ${esc(tr('decorShop'))}</h2><div class="coins-mini">🐟 <span class="coins-live">${s.coins}</span></div></div>
          <div class="grid">${tiles}</div>
          ${bar}
          <button class="btn primary" id="decDone">${esc(from === 'play' ? tr('resume') : tr('back'))}</button>
        </div>`);
      document.querySelectorAll('.dtile').forEach(
        (b) =>
          ((b as HTMLElement).onclick = () => {
            sfx.pop();
            const d = DECOR_BY[(b as HTMLElement).dataset.d!];
            this.decorSel = d;
            D.preview(decorOwned(d.id) ? null : d.id);
            camFor(d);
            render();
          }),
      );
      const act = document.getElementById('decAct');
      if (act && sel)
        act.onclick = () => {
          if (!decorOwned(sel.id)) {
            if (s.coins < sel.price) {
              sfx.deny();
              this.toast('🐟 ' + tr('notEnough'));
              return;
            }
            D.preview(null);
            D.buy(sel.id);
            sfx.jingle();
            this.toast('🏠 ' + tr('decorBought', { item: L(sel.name) }));
            ctx.fx.sparkle(sel.pos.x, sel.pos.y + 0.5, sel.pos.z, 10);
            this.coins();
          } else {
            sfx.click();
            D.toggle(sel.id);
            if (decorPlaced(sel.id)) ctx.fx.sparkle(sel.pos.x, sel.pos.y + 0.5, sel.pos.z, 6);
          }
          render();
        };
      $('decDone').onclick = () => {
        sfx.click();
        close();
      };
    };
    this.decorSel = null;
    D.preview(null);
    ctx.camRig.override = null;
    camFor(null);
    render();
  }

  // ---------- pause ----------
  pause() {
    if (ctx.mode !== 'play') return;
    ctx.paused = true;
    this.showScreen(
      `<div class="screen-center shade"><div class="panel pause-panel">
        <h2>⏸ ${esc(tr('pause'))}</h2>
        <button class="btn primary" id="pRes">▶ ${esc(tr('resume'))}</button>
        <div class="row pause-duo"><button class="btn" id="pPhoto">📸 ${esc(tr('photo'))}</button><button class="btn" id="pHome">🏠 ${esc(tr('decorShop'))}</button></div>
        <button class="btn" id="pMap">🗺️ ${esc(tr('map'))}</button>
        <button class="btn has-dot" id="pBook">📖 ${esc(tr('book'))}</button>
        <button class="btn" id="pSet">⚙️ ${esc(tr('settings'))}</button>
        <button class="btn pink" id="pQuit">🏠 ${esc(tr('quitDay'))}</button>
      </div></div>`,
    );
    this.albumDot();
    $('pRes').onclick = () => {
      sfx.click();
      this.resume();
    };
    $('pMap').onclick = () => {
      sfx.click();
      this.map(false);
    };
    $('pPhoto').onclick = () => {
      sfx.click();
      this.resume();
      ctx.photo.enter();
    };
    $('pHome').onclick = () => {
      sfx.click();
      this.decorShop('pause');
    };
    $('pBook').onclick = () => {
      sfx.click();
      this.book(true);
    };
    $('pSet').onclick = () => {
      sfx.click();
      this.settings(() => this.pause());
    };
    $('pQuit').onclick = () => {
      sfx.click();
      this.confirm(tr('quitConfirm'), tr('yes'), tr('no'), () => {
        ctx.paused = false;
        ctx.day.running = false;
        ctx.fishing.stop();
        this.showScreen(null);
        this.title();
      });
    };
  }
  resume() {
    if (ctx.mode === 'play' && ctx.camRig?.override) {
      ctx.camRig.override = null;
      ctx.camRig.snap(ctx.cat);
    }
    ctx.decor?.preview(null);
    if (ctx.mode === 'play' && $('hud').hidden && !ctx.photoMode) this.hud(true);
    ctx.paused = false;
    this.showScreen(null);
    input.consume();
  }

  // ---------- map ----------
  map(fromHud: boolean) {
    if (ctx.mode === 'play') ctx.paused = true;
    this.showScreen(
      `<div class="screen-center shade"><div class="panel map-panel">
        <div class="panel-head"><h2>🗺️ ${esc(tr('map'))}</h2>${fromHud ? ctx.maspurShop?.mapButton?.() || '' : ''}<button class="btn small" id="mBack">${esc(fromHud ? tr('resume') : tr('back'))}</button></div>
        <canvas id="mapC" width="1630" height="690"></canvas>
        <div class="legend"><span>🐱 ${esc(ctx.save.name)}</span><span>⭐ ${esc(tr('questTitle'))}</span><span>🏠 ${esc(tr('ar_rumah'))}</span><span>🛋️ Sofa</span><span>🎣 ${esc(tr('a_fish'))}</span></div>
      </div></div>`,
    );
    this.drawMap($('mapC') as HTMLCanvasElement);
    ctx.maspurShop?.bindMap?.();
    $('mBack').onclick = () => {
      sfx.click();
      if (fromHud) this.resume();
      else this.pause();
    };
  }
  drawMap(c: HTMLCanvasElement) {
    const g = c.getContext('2d')!;
    const x0 = -90, z0 = -33, x1 = 140, z1 = 64; // east: the main road + Ayam Goreng Mas Pur
    const sx = c.width / (x1 - x0), sz = c.height / (z1 - z0);
    const X = (x: number) => (x - x0) * sx, Z = (z: number) => (z - z0) * sz;
    // outside the walls
    g.fillStyle = '#6f8f63';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#86cf62';
    g.fillRect(X(-46), Z(-31), 112 * sx, 70 * sz);
    g.fillRect(X(-88), Z(-20), 42 * sx, 50 * sz);
    g.fillRect(X(-10), Z(39), 54 * sx, 23 * sz);
    g.fillRect(X(91.4), Z(11.5), 44.6 * sx, 48 * sz); // the Mas Pur block
    for (const r of ctx.world.rects) {
      g.fillStyle = r.c;
      g.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * sx, (r.z1 - r.z0) * sz);
    }
    if (!ctx.save.unlocked.pasar) {
      g.fillStyle = 'rgba(34,48,74,0.35)';
      g.fillRect(X(18), Z(5.5), 44 * sx, 33.5 * sz);
    }
    g.font = '800 28px "Baloo 2", system-ui, sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 7;
    g.strokeStyle = '#22304a';
    g.fillStyle = '#fff';
    const lbl = (t: string, x: number, z: number) => {
      g.strokeText(t, X(x), Z(z));
      g.fillText(t, X(x), Z(z));
    };
    lbl(tr('ar_rumah'), -14, -20);
    lbl(tr('ar_tetangga'), 7, -20);
    lbl(tr('ar_anjing'), 30, -20);
    lbl(tr('ar_taman'), -9, 26);
    lbl(tr('ar_pasar') + (ctx.save.unlocked.pasar ? '' : ' 🔒'), 40, 28);
    lbl(tr('ar_jalan'), 20, 1);
    lbl('🏫 ' + tr('ar_sekolah'), -71, 16);
    lbl('🏪 ' + tr('ar_warung'), -56, -15.5);
    lbl('🌊 ' + tr('ar_sungai'), 26, 46.2);
    lbl('🛖 ' + tr('ar_ronda'), -41, 12.6);
    g.font = '800 20px "Baloo 2", system-ui, sans-serif';
    if (ctx.senam?.classOn?.()) lbl('🤸 ' + tr('ar_senam'), -3, 22.4);
    g.font = '800 28px "Baloo 2", system-ui, sans-serif';
    // across the main road: the Mas Pur block (restaurant, kos, gudang, lorong)
    g.font = '800 24px "Baloo 2", system-ui, sans-serif';
    lbl('🍗 ' + tr('ar_maspur'), 116, 43.5);
    lbl(tr('ar_kos'), 108.5, 27);
    lbl(tr('ar_gudang'), 122.3, 27);
    lbl(tr('ar_jalanraya'), 84, -10);
    g.font = '800 28px "Baloo 2", system-ui, sans-serif';
    g.font = '38px system-ui, sans-serif';
    const icon = (t: string, x: number, z: number) => g.fillText(t, X(x), Z(z) + 15);
    icon('🛋️', ctx.world.pts.sofa.x, ctx.world.pts.sofa.z);
    icon('🐈', ctx.world.pts.lisa.x, ctx.world.pts.lisa.z);
    for (const g of ctx.progress?.givers || []) if (g.open()) icon('🐱', ctx.world.pts[g.def.pt].x, ctx.world.pts[g.def.pt].z);
    g.font = '32px system-ui, sans-serif';
    for (const sp of SPOTS)
      if (sp.unlocked()) {
        const p = spotSeat(sp);
        icon('🎣', p.x, p.z);
      }
    g.font = '44px system-ui, sans-serif';
    const tp = ctx.quests.targetPoint();
    if (tp) icon('⭐', tp.x, tp.z);
    // cat arrow
    const b = ctx.cat.body;
    g.save();
    g.translate(X(b.x), Z(b.z));
    g.rotate(-ctx.cat.yaw + Math.PI);
    g.fillStyle = '#ff6f91';
    g.strokeStyle = '#22304a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -30);
    g.lineTo(22, 24);
    g.lineTo(0, 12);
    g.lineTo(-22, 24);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  // ---------- summary ----------
  summary(r: { n: number; list: { icon: string; name: string }[]; coins: number; bonusDay: number; bonusTime: number; slept: boolean; perfect: boolean; weather?: 'cerah' | 'hujan' | 'malam' }) {
    const wx = r.weather || 'cerah';
    const wxIcon = wx === 'hujan' ? '🌧️' : wx === 'malam' ? '🌙' : '☀️';
    this.hud(false);
    const chips = r.list.length ? r.list.map((m) => `<span class="chip">${m.icon} ${esc(m.name)}</span>`).join('') : `<span>${esc(tr('sumNone'))}</span>`;
    this.showScreen(
      `<div class="screen-center shade"><div class="panel summary-panel">
        <h2>${wx === 'cerah' ? '🌇' : wxIcon} ${esc(tr('summaryTitle', { n: r.n }))}</h2>
        <div class="stamps"><div class="stamp wx wx-${wx}" id="sumWx">${wxIcon} ${esc(tr('wx_' + wx))}</div><div class="stamp ${r.slept ? 'good' : 'bad'}">${r.slept ? '✓ ' + esc(tr('sumOnTime')) : '✗ ' + esc(tr('sumCaught'))}</div>${r.perfect ? `<div class="stamp good">🏆 ${esc(tr('perfectDay'))}</div>` : ''}</div>
        <div style="font-weight:800">${esc(tr('sumMischief'))} (${r.list.length})</div>
        <div class="sum-list">${chips}</div>
        <div class="sum-row"><span>${esc(tr('sumDayBonus'))}</span><span>+${r.bonusDay} 🐟</span></div>
        ${r.bonusTime ? `<div class="sum-row"><span>${esc(tr('sumOnTime'))}</span><span>+${r.bonusTime} 🐟</span></div>` : ''}
        <div class="sum-row big"><span>${esc(tr('sumCoins'))}</span><span>+${r.coins} 🐟</span></div>
        <div class="row sticky">
          <button class="btn" id="sMenu">🏠 ${esc(tr('toMenu'))}</button>
          <button class="btn" id="sStyle">🎨 ${esc(tr('style'))}</button>
          <button class="btn primary" id="sNext">▶ ${esc(tr('nextDay'))}</button>
        </div>
      </div></div>`,
    );
    $('sNext').onclick = () => {
      sfx.click();
      ctx.startDay();
    };
    $('sMenu').onclick = () => {
      sfx.click();
      this.title();
    };
    $('sStyle').onclick = () => {
      sfx.click();
      this.style(false);
    };
  }
}

export const HUD_HTML = `
<canvas id="c"></canvas>
<div id="bubbles"></div>
<div id="hud" hidden>
  <div id="joyZone"></div>
  <div id="camZone"></div>
  <div id="joyBase"><div id="joyKnob"></div></div>
  <div class="joy-hint" id="joyHint"></div>
  <div class="hud-top">
    <div class="hud-left">
      <div class="hud-row"><div class="coins" id="coins"><span class="ico">🐟</span><span id="coinN">0</span></div><button class="rank-chip" id="rankChip"></button></div>
      <button class="quest-card" id="questCard"><span class="face" id="questFace"></span><span id="questText"></span></button>
    </div>
    <div class="hud-center">
      <div class="daybar" id="daybar"><span class="dl" id="dayLabel"></span><div class="track"><div id="dayFill" style="position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:rgba(255,255,255,.25)"></div><div class="sun" id="daySun">☀️</div><div class="house">🏠</div></div></div>
    </div>
    <div class="hud-right">
      <button class="icon-btn daily-btn" id="btnDaily" aria-label="Daily">📅<span class="dbadge" id="dailyN">0/3</span></button>
      <button class="icon-btn" id="btnHome" aria-label="Rumah Kucing" hidden>🏠</button>
      <button class="icon-btn" id="btnPhoto" aria-label="Foto">📸</button>
      <button class="icon-btn has-dot" id="btnAlbum" aria-label="Album">📖</button>
      <button class="icon-btn" id="btnMap" aria-label="Map">🗺️</button>
      <button class="icon-btn" id="btnPause" aria-label="Pause">⏸</button>
    </div>
  </div>
  <div class="hud-buttons">
    <button id="btnAct" class="round idle"><span class="ico" id="actIco">🐾</span><span class="lbl" id="actLbl"></span></button>
    <button id="btnJump" class="round"><span class="ico">⤴</span><span class="lbl" id="jumpLbl"></span></button>
    <button id="btnMeow" class="round"><span class="ico">🐱</span><span class="lbl" id="meowLbl"></span></button>
  </div>
  <div id="fishPanel" hidden>
    <div id="fishStatus"></div>
    <div id="fishBarWrap"><div class="fishbar"><div class="zone" id="fishZone"></div><div class="mk" id="fishMk"></div></div></div>
    <button id="fishExit" aria-label="Stop">✕</button>
  </div>
</div>
<div id="toasts"></div>
<div id="hint" hidden></div>
<div id="areaTag" hidden></div>
<div id="banner" hidden></div>
<div id="bigTitle" hidden></div>
<div id="dialog" hidden><div class="face" id="dlgFace"></div><div style="flex:1;min-width:0"><div class="who" id="dlgWho"></div><div class="txt" id="dlgTxt"></div><div class="next" id="dlgNext"></div></div></div>
<div id="photoUI" hidden>
  <canvas id="photoFrame"></canvas>
  <div id="photoTouch"></div>
  <div id="photoStickers"></div>
  <div class="ph-top"><div class="ph-title" id="photoTitle"></div><button class="icon-btn" id="photoAlbumBtn">🖼️</button><button class="btn small" id="photoExit"></button></div>
  <div id="photoBar"></div>
  <button id="photoShutter" aria-label="Cekrek"><span>📸</span></button>
  <div id="photoTrash" hidden>🗑️</div>
  <div id="photoFlash"></div>
  <div id="photoResult" hidden><div class="panel ph-res"><div class="panel-head"><h2 id="photoResTitle"></h2><button class="btn small" id="photoResClose">✕</button></div><img id="photoImg" alt=""><div class="row" id="photoResBtns"></div></div></div>
  <div id="photoGallery" class="screen-center shade" hidden></div>
</div>
<div id="screen" hidden></div>
<div id="modal" hidden></div>
<div id="fade"></div>
<button id="skipBtn" class="btn small" hidden></button>
`;
