# Petualangan Anjani dan Nabil

**Petualangan Anjani dan Nabil** — game arcade petualangan untuk usia 8+ yang berjalan langsung di browser (HTML5 + Canvas 2D, tanpa pustaka luar). Repositori GitHub tetap bernama `Super-runner-adventurer`.

## Fitur

- 7 dunia, 21 level, 5 karakter, 16 monster, dan 7 bos dengan 3 fase.
- Mode solo, co-op lokal 2 pemain, dan arcade 2–6 pemain bergiliran.
- Kontrol keyboard dan kontrol sentuh untuk tablet/ponsel (multi-touch).
- Progres tersimpan otomatis di penyimpanan lokal browser.
- Papan skor online Arcade Challenge lewat Supabase (tanpa login, nama maksimal 12 karakter).
- Pendaftaran pemain dengan nama dan asal sekolah (tanpa email, tanpa konfirmasi, tanpa akun Google); data pemain tersimpan di Supabase.
- Arena Tim: buat arena, bagikan link atau kode, teman bergabung dengan nama dan asal sekolah, lalu bermain Tantangan Tim bersama dengan skor tim real-time.
- Chatroom real-time antar pemain terdaftar lewat Supabase.
- Toko senjata dengan koin, peti rahasia, dan kustomisasi pakaian (warna pakaian, rambut, sepatu, aksesori).
- Suasana lingkungan berbeda tiap level: pagi cerah, senja emas, malam bintang, dan fajar aura.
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

## Pendaftaran Pemain, Arena Tim, dan Chatroom (Supabase)

- Pemain mendaftar lewat menu **Daftar / Masuk** cukup dengan nama dan asal sekolah. Nama + sekolah yang sama dipakai untuk masuk kembali di perangkat lain. Tanpa email, tanpa konfirmasi, tanpa Google.
- Tabel: `players`, `team_arenas`, `team_arena_members`, `team_arena_scores`, dan `chat_messages` (kolom `school` ditambahkan).
- Migrasi: `supabase/migrations/20261226100000_players_team_arenas.sql`.
- **Arena Tim** dibuat dari menu TEAM ADVENTURE. Setiap arena punya kode 6 karakter dan link undangan `?arena=KODE`. Teman bisa memilih arena dari daftar atau membuka link, lalu mendaftar dengan nama + asal sekolah dan langsung bergabung.
- Di dalam arena, setiap anggota bisa memainkan **Tantangan Tim** (Jungle Rush 90 detik dengan level yang sama untuk semua). Skor terbaik tiap anggota dijumlahkan menjadi skor tim dan diperbarui real-time. Kapten bisa memulai Team Adventure co-op lokal dan menutup arena.
- RLS aktif dengan izin baca/tulis untuk peran `anon` (game tanpa login email), jadi jangan menyimpan data rahasia di tabel-tabel ini.

## Deploy ke Netlify

Game ini situs statis tanpa langkah build. File `netlify.toml` sudah disiapkan (publish folder root, tanpa build command).

- **Cara 1 (dari GitHub):** di Netlify pilih **Add new site → Import an existing project → GitHub**, pilih repo `Super-runner-adventurer`, branch `main`. Biarkan Build command kosong dan Publish directory `.` (otomatis terbaca dari `netlify.toml`), lalu klik **Deploy**.
- **Cara 2 (drag & drop):** buka [app.netlify.com/drop](https://app.netlify.com/drop), lalu seret folder proyek ini (tanpa `.git`).

Game memakai Supabase langsung dari browser (tanpa login Google/email), jadi tidak perlu mengatur Redirect URLs di Supabase. Cukup pastikan migrasi di folder `supabase/migrations` sudah diterapkan ke proyek Supabase (semua tabel dan kebijakan akses sudah aktif di proyek saat ini).

## Pemeriksaan

```bash
npm run check
```
