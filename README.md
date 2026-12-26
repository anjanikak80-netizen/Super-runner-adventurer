# Super-runner-adventurer

**Super Runner Adventure: The Lost Treasure** — game arcade petualangan untuk usia 8+ yang berjalan langsung di browser (HTML5 + Canvas 2D, tanpa pustaka luar).

## Fitur

- 7 dunia, 21 level, 5 karakter, 16 monster, dan 7 bos dengan 3 fase.
- Mode solo, co-op lokal 2 pemain, dan arcade 2–4 pemain bergiliran.
- Kontrol keyboard dan kontrol sentuh untuk tablet/ponsel (multi-touch).
- Progres tersimpan otomatis di penyimpanan lokal browser.
- Papan skor online Arcade Challenge lewat Supabase (tanpa login, nama maksimal 12 karakter).
- Antarmuka berbahasa Indonesia.

## Cara Menjalankan

Butuh Node.js 18+.

```bash
npm start
```

Buka `http://localhost:3000` di browser.

## Kontrol

- **Keyboard:** `A`/`D` atau panah kiri/kanan untuk bergerak, `W`/panah atas untuk lompat, `S`/panah bawah untuk aksi, `Esc`/`P` untuk jeda.
- **Sentuh:** tombol di layar muncul otomatis di perangkat sentuh. Pengaturan ada di menu **Pengaturan → Permainan → Kontrol Sentuh** (Otomatis / Selalu / Mati).
- **Co-op:** Pemain 1 memakai tombol kiri, Pemain 2 memakai tombol kanan.

## Struktur Proyek

- `index.html` — halaman utama.
- `styles.css`, `styles-screens.css`, `styles-touch.css` — tampilan game, layar menu, dan kontrol sentuh.
- `src/` — kode game (mesin, level, karakter, musuh, audio, input, sentuh, UI).
- `assets/fonts/` — font yang dipakai game.
- `server.js` — server statis sederhana untuk menjalankan game.

## Papan Skor Online (Supabase)

Skor Arcade Challenge dikirim ke fungsi server `leaderboard` di Supabase lalu ditampilkan di menu **Papan Skor**. Kunci rahasia tidak ada di kode game: fungsi server yang menyimpan data.

- Fungsi: `supabase/functions/leaderboard/index.ts` (slug `leaderboard`, verifikasi JWT dimatikan).
- Tabel: `public.arcade_scores` dengan RLS aktif; hanya service role yang bisa mengakses.
- Migrasi: `supabase/migrations/20261226064500_create_arcade_scores.sql`.
- Bila internet mati, skor tetap tersimpan lokal dan papan skor online menampilkan tombol coba lagi.

## Pemeriksaan

```bash
npm run check
```
