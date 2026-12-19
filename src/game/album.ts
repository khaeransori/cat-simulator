// Collection album: fish per spot, mischief per area and sticker badges for milestones.
// Badges are computed from the save (fish counts, mischief counts), so old saves get
// the stickers they already earned the first time the album checks.
// Set badges are generated from SPOTS and the MISCHIEF areas, so a new spot or area
// gets its own "complete the set" sticker without touching this file.
import { ctx } from '../ctx';
import { L, tr, pair, type Pair } from '../i18n';
import { sfx } from '../audio';
import { writeSave } from '../save';
import { MISCHIEF, MBY, AREA_KEY, addCoins } from './mischief';
import { FISH, SPOTS, spotFish, type FishDef } from './fishing';
import { ITEMS, key } from '../cosmetics';

const P = (id: string, en: string): Pair => ({ id, en });

export interface Badge {
  id: string;
  icon: string;
  name: Pair;
  desc: Pair;
  coins: number;
  item?: string; // cosmetic key 'slot:id' given once
  big?: boolean; // full-set reward (bigger banner + fanfare)
  done: () => boolean;
  prog?: () => [number, number]; // shown on locked stickers
}

const caught = (id: string) => (ctx.save.fish[id] || 0) > 0;
const total = () => ctx.save.stats.fishTotal || 0;
const done = (id: string) => (ctx.save.mischief[id] || 0) > 0;
const count = (list: { id: string }[], has: (id: string) => boolean) => list.filter((x) => has(x.id)).length;
export const AREAS = () => [...new Set(MISCHIEF.map((m) => m.area))];
const areaName = (a: string): Pair => (AREA_KEY[a] ? pair(AREA_KEY[a]) : P(a, a));
const rares = () => FISH.filter((f) => f.rare);

export function buildBadges(): Badge[] {
  const B: Badge[] = [
    { id: 'firstFish', icon: '🎣', name: P('Pemancing Cilik', 'Little Angler'), desc: P('Dapat tangkapan pertama', 'Catch your first thing'), coins: 5, done: () => total() >= 1 },
    { id: 'fish10', icon: '🐟', name: P('10 Tangkapan', '10 Catches'), desc: P('Mancing 10 kali berhasil', 'Land 10 catches'), coins: 10, done: () => total() >= 10, prog: () => [total(), 10] },
    { id: 'fish50', icon: '🐠', name: P('50 Tangkapan', '50 Catches'), desc: P('Mancing 50 kali berhasil', 'Land 50 catches'), coins: 25, done: () => total() >= 50, prog: () => [total(), 50] },
    { id: 'fish100', icon: '🏆', name: P('Raja Pancing', 'Fishing King'), desc: P('Mancing 100 kali berhasil', 'Land 100 catches'), coins: 50, done: () => total() >= 100, prog: () => [total(), 100] },
    { id: 'firstRare', icon: '✨', name: P('Berkilau!', 'Shiny!'), desc: P('Dapat ikan langka pertama', 'Catch your first rare fish'), coins: 10, done: () => rares().some((f) => caught(f.id)) },
    { id: 'bigFish', icon: '📏', name: P('Ikan Raksasa', 'Giant Fish'), desc: P('Dapat ikan 40 cm atau lebih', 'Catch a fish of 40 cm or more'), coins: 15, done: () => Object.values(ctx.save.fishBest).some((n) => (n as number) >= 40) },
    { id: 'junk', icon: '🗑️', name: P('Kucing Bersih-bersih', 'Clean-up Cat'), desc: P('Pancing semua sampah dari air', 'Fish all the junk out of the water'), coins: 10, done: () => FISH.filter((f) => f.junk).every((f) => caught(f.id)) },
  ];
  for (const sp of SPOTS) {
    const list = spotFish(sp.id);
    B.push({ id: 'set_' + sp.id, icon: sp.icon, name: P(`Lengkap: ${sp.name.id}`, `Complete: ${sp.name.en}`), desc: P(`Semua ${list.length} tangkapan di ${sp.name.id}`, `All ${list.length} catches at the ${sp.name.en}`), coins: 30, done: () => list.every((f) => caught(f.id)), prog: () => [count(list, caught), list.length] });
  }
  B.push(
    { id: 'allRare', icon: '💎', name: P('Pemburu Ikan Langka', 'Rare Fish Hunter'), desc: P('Dapat semua ikan langka', 'Catch every rare fish'), coins: 50, item: 'neck:mutiara', big: true, done: () => rares().every((f) => caught(f.id)), prog: () => [count(rares(), caught), rares().length] },
    { id: 'allFish', icon: '🧺', name: P('Album Ikan Lengkap', 'Fish Album Complete'), desc: P('Dapat semua isi album ikan', 'Fill the whole fish album'), coins: 80, item: 'head:topiNelayan', big: true, done: () => FISH.every((f) => caught(f.id)), prog: () => [count(FISH, caught), FISH.length] },
    { id: 'balloon3', icon: '🎈', name: P('Penolong Balon', 'Balloon Helper'), desc: P('Kembalikan 3 balon Mas Dodi', "Return 3 of Dodi's balloons"), coins: 20, done: () => (ctx.save.balon?.n || 0) >= 3, prog: () => [Math.min(3, ctx.save.balon?.n || 0), 3] },
    { id: 'kardus3', icon: '📦', name: P('Raja Kardus', 'Box King'), desc: P('Ngumpet di kardus pada 3 hari berbeda', 'Hide in a box on 3 different days'), coins: 20, item: 'head:topiKardus', done: () => (ctx.save.kurir?.hid || 0) >= 3, prog: () => [Math.min(3, ctx.save.kurir?.hid || 0), 3] },
    { id: 'ninja3', icon: '🥷', name: P('Ninja Malam', 'Night Ninja'), desc: P('Mengendap di belakang Pak Hansip pada 3 malam', 'Sneak up behind the night guard on 3 nights'), coins: 25, done: () => (ctx.save.ronda?.ninja || 0) >= 3, prog: () => [Math.min(3, ctx.save.ronda?.ninja || 0), 3] },
    { id: 'nasgor3', icon: '🍳', name: P('Pelanggan Setia', 'Regular Customer'), desc: P('Dapat telur dadar dari Pak Darto pada 3 malam', 'Get omelette from Darto on 3 nights'), coins: 20, done: () => (ctx.save.nasgor?.n || 0) >= 3, prog: () => [Math.min(3, ctx.save.nasgor?.n || 0), 3] },
    { id: 'karyo3', icon: '🎣', name: P('Juara Sungai', 'River Champ'), desc: P('Tunjukin ikan pesanan Pak Karyo pada 3 hari', "Show Karyo the fish he wished for on 3 days"), coins: 25, done: () => (ctx.save.karyo?.n || 0) >= 3, prog: () => [Math.min(3, ctx.save.karyo?.n || 0), 3] },
    { id: 'kebun3', icon: '🦗', name: P('Penjaga Kebun', 'Garden Guard'), desc: P('Usir belalang untuk Pak Slamet pada 3 hari', 'Shoo the grasshoppers for Slamet on 3 days'), coins: 20, done: () => (ctx.save.kebun?.n || 0) >= 3, prog: () => [Math.min(3, ctx.save.kebun?.n || 0), 3] },
    { id: 'senam3', icon: '🤸', name: P('Kucing Sehat', 'Healthy Cat'), desc: P('Ikut senam pagi Bu Ratna sampai selesai pada 3 hari', "Finish Ratna's morning exercise on 3 days"), coins: 20, done: () => (ctx.save.senam?.n || 0) >= 3, prog: () => [Math.min(3, ctx.save.senam?.n || 0), 3] },
    { id: 'malingAyam', icon: '🍗', name: P('Maling Ayam', 'Chicken Thief'), desc: P('Curi ayam goreng Mas Pur pada 3 hari berbeda', "Steal Mas Pur's fried chicken on 3 different days"), coins: 25, done: () => (ctx.save.maspur?.stolenDays || 0) >= 3, prog: () => [Math.min(3, ctx.save.maspur?.stolenDays || 0), 3] },
    { id: 'diusirMasPur', icon: '💨', name: P('Diusir Mas Pur', 'Shooed by Mas Pur'), desc: P('Diusir keluar dari restoran Mas Pur 5 kali', "Get shooed out of Mas Pur's restaurant 5 times"), coins: 15, done: () => (ctx.save.maspur?.shooed || 0) >= 5, prog: () => [Math.min(5, ctx.save.maspur?.shooed || 0), 5] },
    { id: 'anakKos', icon: '🛏️', name: P('Anak Kos', 'Boarding-House Kid'), desc: P('Tidur di kasur Kos Putri pada 3 hari berbeda', 'Nap on a Kos Putri bed on 3 different days'), coins: 20, done: () => (ctx.save.kosgudang?.napDays || 0) >= 3, prog: () => [Math.min(3, ctx.save.kosgudang?.napDays || 0), 3] },
    { id: 'pemburuTikus', icon: '🐭', name: P('Pemburu Tikus', 'Mouse Hunter'), desc: P('Sentuh tikus gudang 5 kali', 'Touch the warehouse mouse 5 times'), coins: 20, done: () => (ctx.save.kosgudang?.mice || 0) >= 5, prog: () => [Math.min(5, ctx.save.kosgudang?.mice || 0), 5] },
    // Ayam Goreng Mas Pur (game/maspur/shop.ts)
    { id: 'mpSetia', icon: '🍗', name: P('Pelanggan Setia Mas Pur', 'Mas Pur Regular'), desc: P('Coba semua 4 menu Mas Pur', 'Try all 4 Mas Pur dishes'), coins: 20, done: () => mpMenu() >= 4, prog: () => [mpMenu(), 4] },
    { id: 'mpSultan', icon: '👑', name: P('Sultan Ayam', 'Chicken Sultan'), desc: P('Belanja 5.000 🐟 di Mas Pur', 'Spend 5,000 🐟 at Mas Pur'), coins: 50, done: () => mpSpent() >= 5000, prog: () => [Math.min(5000, mpSpent()), 5000] },
    { id: 'mpDermawan', icon: '🧋', name: P('Kucing Dermawan', 'Generous Cat'), desc: P('Traktir pelanggan Mas Pur 3 kali', 'Treat the Mas Pur customers 3 times'), coins: 25, done: () => (ctx.save.maspur?.traktir || 0) >= 3, prog: () => [Math.min(3, ctx.save.maspur?.traktir || 0), 3] },
    { id: 'mpRenov1', icon: '🎨', name: P('Investor Kecil', 'Little Investor'), desc: P('Renovasi 1: cat baru restoran Mas Pur', 'Renovation 1: repaint Mas Pur'), coins: 30, done: () => mpRenov() >= 1 },
    { id: 'mpRenov2', icon: '⛱️', name: P('Juragan Teras', 'Terrace Boss'), desc: P('Renovasi 2: teras outdoor', 'Renovation 2: outdoor terrace'), coins: 40, done: () => mpRenov() >= 2, prog: () => [Math.min(2, mpRenov()), 2] },
    { id: 'mpRenov3', icon: '🏢', name: P('Bos Lantai Dua', 'Second Floor Boss'), desc: P('Renovasi 3: lantai 2 + balkon', 'Renovation 3: second floor + balcony'), coins: 60, done: () => mpRenov() >= 3, prog: () => [Math.min(3, mpRenov()), 3] },
    { id: 'mpRenov4', icon: '🛒', name: P('Raja Waralaba', 'Franchise King'), desc: P('Renovasi 4: gerobak Mas Pur keliling', 'Renovation 4: the Mas Pur cart'), coins: 100, big: true, done: () => mpRenov() >= 4, prog: () => [Math.min(4, mpRenov()), 4] },
    { id: 'firstMischief', icon: '😼', name: P('Mulai Nakal', 'First Mischief'), desc: P('Lakukan kenakalan pertama', 'Do your first mischief'), coins: 5, done: () => MISCHIEF.some((m) => done(m.id)) },
  );
  for (const a of AREAS()) {
    const list = MISCHIEF.filter((m) => m.area === a);
    const an = areaName(a);
    B.push({ id: 'area_' + a, icon: list[0]?.icon ?? '⭐', name: P(`Heboh di ${an.id}`, `Chaos: ${an.en}`), desc: P(`Semua kenakalan di ${an.id}`, `Every mischief at ${an.en}`), coins: 20, done: () => list.every((m) => done(m.id)), prog: () => [count(list, done), list.length] });
  }
  B.push(
    { id: 'allMischief', icon: '😈', name: P('Kucing Paling Nakal', 'Naughtiest Cat'), desc: P('Lakukan semua kenakalan', 'Do every mischief'), coins: 80, item: 'face:topengNakal', big: true, done: () => MISCHIEF.every((m) => done(m.id)), prog: () => [count(MISCHIEF, done), MISCHIEF.length] },
    {
      id: 'mischief50', icon: '🌪️', name: P('Biang Kerok', 'Troublemaker'), desc: P('Total 50 kenakalan', '50 mischiefs in total'), coins: 25,
      done: () => sumMischief() >= 50, prog: () => [sumMischief(), 50],
    },
  );
  return B;
}
const mpMenu = () => { const m = ctx.save.maspur?.menu; return m ? (['sayap', 'paha', 'dada', 'paket'] as const).filter((k) => (m[k] || 0) > 0).length : 0; };
const mpSpent = () => ctx.save.maspur?.spent || 0;
const mpRenov = () => ctx.save.maspur?.renov || 0;
const sumMischief = () => Object.values(ctx.save.mischief).reduce((a: number, n) => a + (n as number), 0) as number;

export class Album {
  badges: Badge[] = buildBadges();

  constructor() {
    // first look at an old save: grant what was already earned, quietly (no banner spam)
    this.check(true);
  }

  /** percentages for the album tabs */
  pct() {
    const s = ctx.save;
    const f = FISH.filter((x) => s.fish[x.id]).length / FISH.length;
    const m = MISCHIEF.filter((x) => s.mischief[x.id]).length / MISCHIEF.length;
    const b = this.badges.filter((x) => s.album.badges[x.id]).length / this.badges.length;
    const P = (k: number) => Math.floor(k * 100);
    return { fish: P(f), mischief: P(m), badges: P(b), all: P((f + m + b) / 3) };
  }

  hasNews() {
    return ctx.save.album.news.length > 0;
  }
  isNew(k: string) {
    return ctx.save.album.news.includes(k);
  }
  /** album screen opened a tab: clear its "new" marks */
  seen(prefix: 'f' | 'm' | 'b') {
    const a = ctx.save.album;
    const n = a.news.length;
    a.news = a.news.filter((k) => !k.startsWith(prefix + ':'));
    if (a.news.length !== n) {
      writeSave(ctx.save);
      ctx.ui?.albumDot();
    }
  }
  private news(k: string) {
    const a = ctx.save.album;
    if (!a.news.includes(k)) a.news.push(k);
    if (a.news.length > 60) a.news.splice(0, a.news.length - 60);
    ctx.ui?.albumDot();
  }

  onFish(f: FishDef, first: boolean) {
    if (first) {
      this.news('f:' + f.id);
      ctx.ui?.toast('📖 ' + tr('albumNew', { x: `${f.icon} ${L(f.name)}` }), 2.6);
    }
    this.check();
  }

  onMischief(id: string, first: boolean) {
    if (first && MBY[id]) {
      this.news('m:' + id);
      ctx.ui?.toast('📖 ' + tr('albumNew', { x: `${MBY[id].icon} ${L(MBY[id].name)}` }), 2.6);
    }
    this.check();
  }

  /** Award every badge whose condition is met. Rewards are given exactly once (save.album.badges). */
  check(quiet = false) {
    const s = ctx.save;
    let any = false;
    for (const b of this.badges) {
      if (s.album.badges[b.id] || !b.done()) continue;
      s.album.badges[b.id] = s.day || 1;
      any = true;
      let itemName = '';
      if (b.item) {
        s.owned[b.item] = true;
        const it = ITEMS.find((i) => key(i) === b.item);
        if (it) itemName = L(it.name);
      }
      if (quiet) {
        // old saves: stickers already earned are handed out silently (red dot on the album)
        s.coins += b.coins;
        this.news('b:' + b.id);
        continue;
      }
      if (b.coins) addCoins(b.coins);
      this.news('b:' + b.id);
      const sub = L(b.name) + (itemName ? ' · ' + tr('rewardItem', { item: itemName }) : '');
      ctx.ui?.bannerQ(b.big ? '🎁' : b.icon, b.big ? tr('setDone') : tr('badgeGot'), sub, b.coins, () => (b.big ? sfx.fanfare() : sfx.jingle()));
      if (ctx.cat && ctx.fx) ctx.fx.stars(ctx.cat.body.x, ctx.cat.body.y + 0.8, ctx.cat.body.z, b.big ? 10 : 5);
    }
    if (any) writeSave(s);
  }
}
