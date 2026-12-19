# Cat Simulator: Sebelum Mama Pulang

Game kucing nakal 3D kotak-kotak ala Roblox untuk anak. Mama pergi kerja dan pintunya lupa dikunci. Kamu jadi kucing yang kabur keliling kompleks, bikin kekacauan, lalu harus sudah pulang dan pura-pura tidur di sofa sebelum Mama pulang sore hari. Dimainkan dengan sentuhan di HP, bisa jalan tanpa internet, dan semuanya ada dalam satu file HTML.

**Main sekarang:** https://khaeransori.github.io/cat-simulator/

## Main di HP

1. Buka https://khaeransori.github.io/cat-simulator/ di Chrome (Android) atau Safari (iPhone).
2. Android: menu titik tiga › **Instal aplikasi** / **Tambahkan ke Layar utama**.
   iPhone: tombol Bagikan › **Tambah ke Layar Utama**.
3. Setelah itu game bisa dimainkan tanpa internet, dan progresnya (koin ikan, baju, koleksi) tersimpan di HP.

Alternatif tanpa hosting: unduh [cat-simulator.html](https://khaeransori.github.io/cat-simulator/cat-simulator.html) lalu buka di Chrome.

## Isi game

- **Satu hari = 3, 5, atau 8 menit** (atur di Pengaturan). Matahari turun terus; 45 detik terakhir musik makin cepat dan panah menunjuk ke sofa.
- **Pulang tepat waktu:** pura-pura tidur di sofa sebelum Mama pulang dapat bonus. Kalau telat, Mama memergoki kucing di luar (lucu, bukan kalah).
- **40 kenakalan di 9 area** (+2 khusus hari proyek jalan, +2 senam pagi, +1 balon Mas Dodi, +1 paket Mas Bayu, +1 kerupuk nasi goreng malam hari, +1 kaleng umpan Pak Karyo):
  - Rumah: jatuhin gelas, jatuhin pot, tarik tisu, tidur di laptop, curi ikan goreng, cakar gorden, bongkar kardus paket di teras (setelah Mas Bayu mengantar paket hari itu).
  - Taman: jatuhin pot taman, gali taman bunga, kagetin merpati, curi bola anak-anak, gigit selang air Pak Slamet (air muncrat!), lompat ke tumpukan daun, cabut kabel salon senam dan dorong bola senam (selama senam pagi), pecahin balon Mas Dodi (setelah ngobrol dengannya hari itu).
  - Jalan kompleks: bikin Bleki menggonggong, sobek koran Bu Siti, curi sandal, tidur di jok motor (alarm!), jatuhin pot tetangga.
  - Pasar Ikan: curi ikan, tumpahin ember, dorong keranjang tomat.
  - Atap tetangga: jatuhin jemuran, curi ikan asin, kagetin merpati atap.
  - Sekolah (ujung barat jalan, dijaga Pak Satpam): coret-coret papan tulis, jatuhin tumpukan buku, tidur di meja guru, bunyiin bel sekolah (berisik!).
  - Warung (ujung barat jalan, dijaga Bu Warung): curi kerupuk, jatuhin toples permen, dorong galon sampai menggelinding, tidur di atas kulkas es krim.
  - Sungai (lewat jalan setapak antara taman dan pasar): dorong perahu kertas, kejar kupu-kupu, ganggu bebek, cebur-ceburan di batu loncatan. Ada jembatan bambu dan dermaga kecil.
  - Pos Ronda (rumput barat taman): pukul kentongan (TONG TONG TONG!), tidur di bale pos ronda, curi kerupuk dari gerobak nasi goreng Pak Darto (malam saja).
- **Satu tombol aksi kontekstual:** ikon dan tulisannya berubah sesuai barang terdekat (Dorong, Curi, Tidur, Cakar, Gali, Tarik, Kagetin, Mancing, Ngobrol). Barang yang belum dinakali hari ini berkilau ✦.
- **Warga kompleks:** Bu Siti (nyapu, mengusir pakai sapu), Pak Ujang penjual ikan, Bu Tini penjual sayur, Dimas dan Putri yang main bola dan suka meluk kucing, Bleki si anjing di balik pagar, **Pak Slamet** tukang kebun taman, **Bu Ratna, Bu Wati, dan Pak Harto** yang senam pagi di taman, **Mas Dodi** tukang balon keliling, **Mas Bayu** kurir paket, **Pak Karyo** pemancing di sungai, serta (malam saja) **Pak Hansip** peronda dan **Pak Darto** tukang nasi goreng (lihat di bawah). Orang yang melihat kenakalan akan kaget lalu mengusir, tapi tidak pernah menyakiti.
- **Lisa, kucing pemberi quest:** 6 quest berantai, termasuk mancing di kolam taman, lalu quest mancing harian.
  1. Mancing 3 ikan → pola belang + Pasar Ikan terbuka
  2. 3 kekacauan di taman → topi pesta
  3. Bawa ikan pasar ke Lisa → pola tuksedo + jalan ke atap terbuka
  4. 2 kenakalan di atap → mahkota
  5. Pancing Ikan Emas legendaris → bulu emas
  6. Hari sempurna (8 kenakalan + pulang tepat waktu) → jubah pahlawan
- **Tantangan bonus tanpa akhir** (`src/game/questgen.ts`): setelah tamat, tiap ngobrol ke Lisa dia bikin tantangan baru dari 16 tipe — mancing apa saja, mancing jenis tertentu, kenakalan per area, pilih 2 dari 3, N kenakalan beda, bawa ikan pasar, pulang tepat waktu, Ikan Emas, kombo cepat, ngemil, dipeluk anak-anak, diusir warga, ninja (tanpa diusir), meong ke orang berbeda, kumpulkan koin, jalan-jalan ke beberapa tempat. Tipe yang sama tidak muncul lagi dalam 5 tantangan berikutnya, angka/tempat diacak, dan target pelan-pelan naik tiap 6 tantangan.
- **Mancing di 5 tempat** (`SPOTS` di `src/game/fishing.ts`): tunggu pelampung, tekan saat ada yang makan, lalu tekan lagi saat penanda di bagian hijau. Tiap tangkapan punya ukuran (cm) dan rekor terbesar disimpan.
  - Kolam taman: ikan kecil, ikan mas, lele, sepatu bekas, Ikan Emas legendaris.
  - Got di jalan kompleks: ikan cupang, berudu, sandal jepit, ✨ Cupang Raja Pelangi.
  - Bak Pasar Ikan (setelah pasar terbuka): ikan nila, belut, kepiting kecil, ✨ Udang Biru Ajaib.
  - Tong air hujan di atap (setelah atap terbuka): ikan koi, ikan guppy, ✨ Koi Pelangi.
  - Ikan langka (✨) jarang muncul, berkilau, dan dapat banner saat pertama ditangkap.
- **Gaya Kucing:** nama sendiri, 10 warna bulu, 6 pola, 5 warna mata, topi, kacamata, kalung, dan punggung (ransel, sayap, jubah). Dibuka dengan koin ikan atau hadiah quest.
- **Album Koleksi** (tombol 📖 di HUD, menu, dan jeda; titik merah kalau ada yang baru): tab Kenakalan per area, tab Ikan per tempat mancing (siluet ❔ untuk yang belum, jumlah dan ukuran terbesar), tab Stiker (21 stiker: tangkapan pertama, 10/50/100 tangkapan, ikan langka, ikan raksasa, lengkap per tempat mancing, lengkap per area kenakalan, semua kenakalan, dst.). Persen lengkap per tab dan total. Koleksi lengkap kasih koin sekali; yang besar kasih baju: topi nelayan (semua ikan), topeng si nakal (semua kenakalan), kalung mutiara (semua ikan langka).
- **Tantangan Spesial ⭐:** tiap tantangan bonus ke-4 dari Lisa lebih susah, ditandai ⭐, dan hadiahnya barang langka yang belum kamu punya (topi penyihir bintang, headset DJ, kacamata bintang, syal pelangi, sayap kupu-kupu). Kalau semua sudah punya, hadiahnya koin ikan yang banyak.
- **Teman kucing baru** (`src/game/progress.ts`): **Si Belang** (kucing abu-abu berkacamata hitam di atap rumah Bu Siti, muncul setelah atap terbuka) memberi tantangan atap/ninja/kombo; **Mpus** (kucing krem tutul di Pasar Ikan, muncul setelah pasar terbuka) memberi tantangan mancing/ngemil/bawa ikan. Masing-masing punya slot quest sendiri dan tanda `!` kalau punya tantangan. Kartu quest di HUD menampilkan quest dari teman yang terakhir kamu terima.
- **Tantangan Harian 📅:** tiap tanggal ada 3 tantangan kecil (sama untuk tanggal yang sama), jalan bersamaan dengan quest Lisa. Tombol 📅 di HUD membuka daftar + progresnya. Beres semua 3 tiap hari → **main beruntun 🔥**; 7 hari beruntun dapat **Syal Api**. Kalau terlewat sehari, hitungannya mulai lagi dari awal (tanpa hukuman).
- **Peringkat Kucing:** Kucing Kampung → Kucing Gang → Preman Gang → Jagoan Kompleks → Raja Kompleks → Legenda Kompleks (5, 10, 18, 28, 40 tantangan bonus/harian/teman yang beres). Tampil di HUD di sebelah koin, dengan banner + fanfare saat naik.
- **Mode Foto 📸:** tombol 📸 di HUD (atau di menu jeda) membekukan permainan dan menyembunyikan HUD. Geser untuk memutar kamera mengelilingi kucing, cubit atau roda mouse untuk zoom, pilih gaya (berdiri, duduk, tidur, meong, lompat), bingkai (polaroid, kayu, hati, film), dan tempel stiker emoji yang bisa digeser, diketuk untuk ganti ukuran, atau dibuang ke 🗑️. Tombol jepret menyimpan PNG (unduh, atau Bagikan di HP). 6 foto terakhir tersimpan kecil di Album 🖼️.
- **Rumah Kucing 🏠:** toko hiasan di tab 🏠 Rumah pada Gaya Kucing, tombol 🏠 di HUD saat di dalam rumah, atau menu jeda. 12 hiasan (20–60 koin) dengan tempat tetap di ruang tamu: bola benang (bisa ditendang), tikus mainan, mangkuk makan (ngemil), tanaman, karpet bulat, poster ikan, rumah kardus (ngumpet), lampu tidur, tiang cakar (cakar sepuasnya, bisa dipanjat ke rak dinding), kasur kucing (bobo; kalau Mama pulang saat kucing tidur di kasur, tetap dihitung tidur di rumah), rak dinding, akuarium kecil, plus 3 hiasan tema pesta: bendera pesta (segitiga warna-warni di dinding), balon pesta (bisa ditepuk, balonnya goyang), kue ulang tahun (tiup lilinnya, hore! lilinnya nyala lagi sebentar kemudian). Hiasan bisa disimpan/dipasang lagi.
- **Tukang Balon Keliling 🎈** (`src/game/balloons.ts`): Mas Dodi (kaos oranye, topi biru, membawa 5 balon warna-warni) berjalan keliling taman dan trotoar depan taman pada siang hari (malam dia pulang, hujan pakai payung). Tiap hari satu balonnya terbang dan nyangkut di salah satu tempat di taman: di atas perosotan, di bangku taman, atau di dermaga kolam. Ngobrol dengannya untuk tahu tempatnya, **Ambil** balonnya, lalu **Kasih** ke Mas Dodi. Pertama kali: hadiah **Balon di punggung** (aksesori punggung) + 15 koin, berikutnya 5 koin. Kalau balonnya ditaruh, dia terbang balik ke tempat tadi. Kenakalan baru **Pecahin balon Mas Dodi** (DOR! dia kaget lalu mengusir). Stiker baru **Penolong Balon** (kembalikan 3 balon).
- **Kurir Paket 📦** (`src/game/courier.ts`): Mas Bayu (kaos merah lengan panjang, celana panjang, topi merah) masuk lewat trotoar sambil memeluk kardus paket, belok ke halaman rumah dan menaruh paketnya di teras ("Paket! Ting tong!"), lalu lanjut ke pagar Bu Siti. Siang saja (malam libur, hujan pakai payung). Ngobrol dengannya, lalu **Bongkar** kardusnya di teras (kenakalan baru). Kardus yang sudah terbuka jadi tempat **Ngumpet**: selama kucing ngumpet di kardus (juga rumah kardus di Rumah Kucing), warga tidak bisa melihatnya, dan yang sedang mengejar jadi bingung lalu berhenti. Ngumpet di kardus pada 3 hari berbeda: stiker **Raja Kardus** + **Topi kardus**.
- **Ronda Malam & Nasi Goreng 🌙** (`src/game/ronda.ts`, `src/game/nasgor.ts`): Pos Ronda di barat taman (bale, kentongan, termos, TV). Malam hari Pak Hansip keliling bawa senter; kena sorotan = ditegur (tidak dikejar), ngumpet di kardus = aman. Senter kecilnya jatuh tiap malam: Ambil lalu Kasih untuk **Senter kepala** (menerangi tanah malam hari). Mengendap di belakangnya 3 malam = stiker **Ninja Malam**. Pak Darto mendorong gerobak nasi goreng (tek-tek-tek), masak di depan warung; tekan **Minta** untuk telur dadar (3 malam = stiker **Pelanggan Setia**). Kenakalan: pukul kentongan, tidur di pos ronda, curi kerupuk nasi goreng.
- **Mancing di Sungai 🎣** (`src/game/karyo.ts`, tempat `sungai` di `src/game/fishing.ts`): dermaga kayu di tepi sungai jadi tempat mancing ke-5 (Wader, Gabus, Udang Galah, Botol Plastik, ikan langka Ikan Dewa). Pak Karyo (kakek bercaping, siang saja) jalan di tepi sungai lalu mancing di sebelah timur dermaga. Ngobrol: dia pengen lihat satu ikan sungai hari itu; pancing ikannya lalu **Tunjukin** → **Caping** (pertama kali) + koin. Dia ikut senang kalau kucing dapat ikan di dekatnya. Kenakalan: tumpahin kaleng umpannya. 3 hari = stiker **Juara Sungai**.
- **Kebun Taman 🌼** (`src/game/kebun.ts`): Pak Slamet (topi hijau, sepatu bot, sapu lidi + gembor, siang saja) keliling taman bunga: menyiram, isi air di keran, menyapu tumpukan daun. Hujan dia tidak menyiram. Ngobrol: usir 3 belalang di sekitar taman bunga (**Kejar**), lalu **Lapor** → **Kalung melati** (pertama kali) + koin. Kenakalan: gigit selang air (muncrat!), lompat ke tumpukan daun (dia menyapunya lagi). 3 hari = stiker **Penjaga Kebun**.
- **Senam Pagi di Taman 🤸** (`src/game/senam.ts`): tiap hari cerah, paruh pertama hari, ada kelas senam di rumput antara kolam dan perosotan: spanduk SENAM PAGI, salon musik, matras, bola senam biru. **Bu Ratna** (kaos pink lengan panjang, celana training, peluit) memimpin; **Bu Wati** (bergo ungu, tunik lengan panjang, celana panjang) dan **Pak Harto** (kakek bertopi putih, handuk di leher) ikut di matras. Gerakannya 4 macam berulang (tangan ke atas, rentang tangan, pinggang goyang, lompat kecil). Kucing berdiri di **matras kuning** dan tekan **Senam** 3 kali (angkat tangan, lompat, putar) → Bu Ratna memuji, pertama kali dapat **Ikat kepala senam** (+15), berikutnya +5. 3 hari = stiker **Kucing Sehat**. Kenakalan: cabut kabel salon (musik mati, Bu Ratna kaget lalu menyambung lagi) dan dorong bola senam (menggelinding, Pak Harto mengambilnya lagi). Setelah lewat tengah hari mereka pamit dan jalan pulang lewat gerbang taman. Hujan/malam: tidak ada senam.
- **Cuaca & waktu:** tiap hari baru diacak jadi ☀️ Hari Cerah (paling sering), 🌧️ Hari Hujan, atau 🌙 Malam Hari (3 hari pertama selalu cerah). Hujan: rintik hujan, genangan air yang bisa dicipratin, warga pakai payung dan jalan lebih pelan, Dimas & Putri main di dalam, merpati sembunyi, ikan lebih cepat makan umpan dan lele lebih sering muncul, bulu kucing basah lalu kering lagi di rumah. Malam: langit biru tua berbintang dan bulan, lampu jalan dan jendela menyala, kunang-kunang di taman, warga lebih sedikit dan kurang peka (lebih gampang jadi ninja), Mama pulang malam dari shift. Bisa diatur di Pengaturan: **Cuaca: Acak / Selalu cerah**. Kode: `src/game/weather.ts` (`ctx.weather`, `weatherNow()`).
- **Peta** kompleks.
- **Bahasa Indonesia / English** bisa dipilih di Pengaturan.
- Musik dan efek suara dibuat langsung dengan WebAudio, tanpa file audio.

Kontrol HP: geser di kiri layar untuk jalan (joystick muncul di mana jempol menyentuh), geser di kanan untuk putar kamera, tombol bulat Lompat, Aksi, dan Meong. Di laptop: WASD/panah, Spasi lompat, E aksi, M meong, geser mouse untuk kamera, Esc jeda.

## Pengembangan

```bash
npm ci
npm run dev       # server pengembangan Vite
npm run build     # hasil di dist/
npm run serve     # buka http://localhost:8080 (versi PWA)
```

Hasil build:

| File | Kegunaan |
| --- | --- |
| `dist/cat-simulator.html` | Satu file offline, lengkap dengan font dan semua kode |
| `dist/pwa/` | Versi aplikasi (manifest, service worker, ikon) untuk di-hosting |
| `dist/cat-simulator-pwa.zip` | Isi `dist/pwa/` dalam bentuk zip |
| `dist/cat-simulator-artifact.html` | Versi untuk Claude Artifact |

### Tes

Butuh Chromium: `npx playwright install chromium`, lalu `npm run build`.

```bash
npm run test:smoke      # judul, pilih kucing, intro, jalan keluar rumah, jumlah draw call
npm run test:mischief   # 20 kenakalan satu per satu
npm run test:quests     # rantai quest Lisa sampai hari sempurna
npm run test:portrait   # layar portrait + joystick, kamera, dan tombol sentuh
npm run test:weather    # cuaca: cerah/hujan/malam dipaksa satu per satu, setelan Selalu cerah
npm run test:areas      # Sekolah, Warung, Sungai: 12 kenakalan, warga baru, jalan dari rumah, akhir hari
npm run test:progress   # tantangan harian + streak, peringkat, tantangan spesial, Si Belang & Mpus
npm run test:photohome  # mode foto (jeda, HUD, jepret PNG) + toko Rumah Kucing, hiasan interaktif, jalan ke sofa/pintu
npm run test:album      # 4 tempat mancing, ikan langka, album, stiker, hadiah sekali, layar album
npm run test:balloons   # Mas Dodi: rute, ngobrol, ambil & kasih balon, hadiah, pecahin balon, malam, hari baru, save lama
npm run test:courier    # Mas Bayu: rute, paket di teras, bongkar, ngumpet (tak terlihat), Raja Kardus, hiasan pesta, save lama
```

### Struktur kode

| File | Isi |
| --- | --- |
| `src/main.ts` | Boot, warga kompleks, loop utama, kamera menu |
| `src/world/map.ts` | Seluruh kompleks: rumah, gang, rumah tetangga, taman + kolam, pasar ikan, atap |
| `src/world/builder.ts` | Penggabung blok (satu draw call untuk dunia statis) dan collider |
| `src/world/physics.ts` | Fisika kotak ringan: tabrakan, naik tangga, bantuan manjat tepian, raycast kamera |
| `src/entities/cat.ts` | Kontrol kucing dan kamera orang ketiga yang dekat |
| `src/entities/catModel.ts` | Model kucing kotak-kotak, pola bulu, aksesori, animasi |
| `src/entities/npc.ts` | Warga: patroli, melihat, kaget, mengusir |
| `src/entities/creatures.ts` | Bleki, merpati, Lisa, anak-anak dan bola |
| `src/game/mischief.ts` | Daftar kenakalan dan efeknya |
| `src/game/quests.ts` | Quest Lisa |
| `src/game/fishing.ts` | Mini game mancing, daftar ikan, dan `SPOTS` (tempat mancing baru = satu entri) |
| `src/game/album.ts` | Album koleksi: stiker, hadiah koleksi lengkap, tanda "baru" |
| `src/game/day.ts` | Alur satu hari, cutscene Mama, panah petunjuk |
| `src/ui/` | HUD, menu, toko gaya, buku, peta, pengaturan |
| `src/ui/photo.ts` | Mode Foto: kamera orbit, gaya, bingkai, stiker, jepret, album |
| `src/game/decor.ts` | Rumah Kucing: katalog hiasan, geometri (digabung jadi satu mesh), interaksi |
| `src/cosmetics.ts` | Katalog bulu, pola, mata, dan aksesori |
| `src/i18n.ts` | Teks Indonesia dan Inggris |

## Deploy

Push ke `main` menjalankan `.github/workflows/pages.yml` yang build lalu deploy `dist/pwa/` ke GitHub Pages. Aktifkan sekali di **Settings › Pages › Source: GitHub Actions**.
