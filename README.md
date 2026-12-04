# TRSH / RUDE TRASH — Webstore

Webstore statis bergaya **Y2K × underground × minimalist** dengan panel admin realtime.
Tanpa build tools, tanpa dependency — cukup file HTML/CSS/JS.

## Struktur file

```
trsh/
├── index.html              # Toko (storefront)
├── admin.html              # Panel admin
├── README.md
├── supabase/
│   └── schema.sql          # tabel, RLS, realtime, bucket foto
└── assets/
    ├── css/
    │   ├── style.css       # Tema toko (semua warna/font via CSS variables)
    │   └── admin.css       # Tema panel admin
    └── js/
        ├── config.js       # ← ISI URL + anon key Supabase di sini
        ├── vendor/supabase.js  # supabase-js 2.99.3 (build UMD, disimpan lokal)
        ├── store.js        # Data layer: Supabase (DB, Auth, Realtime, Storage) + cache localStorage
        ├── app.js          # Logika toko: render, keranjang, wishlist, modal, efek
        └── admin.js        # Logika admin: CRUD, binding form, preview, backup
```

## Cara menjalankan

Buka `index.html` langsung di browser, atau (disarankan, agar sinkronisasi antar-tab stabil):

```bash
cd trsh
python3 -m http.server 8080
# toko  → http://localhost:8080/index.html
# admin → http://localhost:8080/admin.html
```

**Password admin default: `rude123`** (ganti di Admin → Sistem).

## Fitur admin (semua realtime)

| Menu | Isi |
|---|---|
| Dashboard | Statistik, stok menipis, pesanan terakhir, toggle maintenance |
| Produk | Tambah / edit / duplikat / hapus, harga, stok, ukuran, badge, featured, sembunyikan, upload banyak foto |
| Kategori | Tambah, rename, urutkan, sembunyikan, hapus |
| Tampilan | 6 preset tema, warna, font (20 pilihan), grid 2–5 kolom, rasio foto, radius, kecepatan animasi, 8 efek (grain, scanlines, cursor, glitch, tilt, …) |
| Konten | Brand, hero, marquee, announcement, countdown drop, about, newsletter, footer, sosmed |
| Fitur & Toko | On/off tiap seksi, keranjang, wishlist, search, sort, info stok, maintenance, nomor WhatsApp & template pesan, **flag kustom**, **Custom CSS**, **blok HTML tambahan** |
| Pesanan | Daftar order dari checkout, ubah status, export CSV, daftar subscriber |
| Sistem | Ganti password, export / import backup JSON, reset |

Tombol **LIVE PREVIEW** membuka toko di panel samping (mode desktop/mobile) yang ikut berubah saat Anda mengetik.

## Update v5 — iklan promosi, pembayaran (QRIS dll), email pembeli, pesanan lanjutan

**Iklan promosi** (tab *Iklan*): banner/kartu promosi di 6 tempat — atas halaman, bawah hero, atas katalog, **di dalam grid produk**, atas footer, dan **melayang**. Pilih jenis *kartu teks* (warna kustom), *gambar banner* (versi desktop + HP, rasio, link) atau *HTML kustom*. Tiap iklan punya saklar on/off, **jadwal tayang**, target perangkat (semua/HP/desktop), tombol tutup (✕) dan label ("IKLAN"/"SPONSORED"). Beberapa iklan di tempat yang sama **bergantian otomatis** (slider), ada saklar utama untuk mematikan semuanya. Klik iklan ikut terkirim ke Google Analytics/Meta Pixel bila diaktifkan.

**Pembayaran** (tab *Pembayaran*): **QRIS** (unggah gambar QRIS-mu), **transfer bank** (banyak rekening), **e-wallet** (DANA/OVO/GoPay, banyak akun), **COD**, dan metode lain — masing-masing bisa **di-on/off**, diberi nama, keterangan, dan **biaya tambahan**. Pembeli memilih di keranjang; setelah checkout muncul instruksi bayar (QR / nomor rekening dengan tombol salin / total besar) dan metode ikut di pesan & struk gambar. Opsi **kode unik** (1–999) untuk memudahkan mencocokkan transfer, dan opsi *wajib pilih metode*. Metode yang datanya belum lengkap otomatis disembunyikan. Konfirmasi pembayaran manual: pembeli mengirim bukti bayar lewat chat → kamu tandai **LUNAS** di tab Pesanan. (QRIS statis: pembeli mengetik nominal sendiri.)

**Data pembeli**: kolom **email** (dan alamat, no. HP) di keranjang, masing-masing on/off & wajib/tidak (tab *Checkout*), validasi email, plus kotak centang opsional "kabari saya promo" yang memasukkan email ke daftar subscriber hanya bila pembeli setuju.

**Pesanan lebih lengkap** (tab *Pesanan*): kartu detail per pesanan — item dengan foto & diskon, **data pelanggan** (nama, HP, email, alamat, catatan) dengan tombol **WhatsApp / Email / Salin alamat**, info **pembayaran** (metode, nominal, kode unik, waktu lunas) dengan status *belum bayar / menunggu verifikasi / lunas / COD / dikembalikan*, **pengiriman** (kurir + no. resi + tombol lacak; mengisi resi otomatis menandai DIKIRIM), **catatan internal**, riwayat perubahan, dan **cetak invoice**. Ringkasan: total pesanan, omzet, sudah lunas, hari ini, menunggu bayar, perlu dikirim, rata-rata order, produk terlaris, dan grafik omzet 14 hari. Filter status & pembayaran, pencarian (ID, nama, HP, email, alamat, produk, resi), rentang tanggal, urutan, dan **CSV lengkap**. Notifikasi + bunyi saat pesanan baru masuk.

> **Pengguna Supabase:** perubahan detail pesanan (pembayaran, resi, catatan) disimpan di kolom `meta` — pastikan `supabase/schema.sql` pernah dijalankan ulang sejak v2.

## Update v4 — checkout multi-channel, font kustom, maintenance bergaya

**Checkout lewat banyak channel** (tab *Checkout*): WhatsApp, **Email**, Telegram, LINE, Instagram DM, Messenger, dan SMS — nyalakan sesuai kebutuhan; pembeli memilih sendiri di keranjang.
- **Gambar produk di pesanan:** link foto/produk di dalam pesan, dan/atau **gambar struk** (foto produk, harga coret, diskon, voucher, ongkir, total, data pembeli) yang bisa **dibagikan langsung** (Web Share di HP), diunduh, atau dilampirkan manual. Link WhatsApp/email memang tidak bisa menempelkan file otomatis — struk gambar adalah solusinya.
- **Data pembeli** (nama, no. HP, alamat, catatan; masing-masing opsional/wajib) ikut ke pesan, struk, dan catatan pesanan di admin. Template pesan punya placeholder baru (`{customer}`, `{name}`, `{channel}`, `{brand}`, dll). Dialog sukses dengan konfeti.
- Telegram/Instagram/Messenger tidak mendukung isi otomatis: pesan disalin ke clipboard lalu chat dibuka.

**Font kustom** (tab *Tampilan*): upload `.ttf` / `.otf` / `.woff` / `.woff2`, lalu pakai untuk judul, body, atau label mono. File divalidasi sebelum disimpan. Dengan Supabase, font diupload ke bucket `store-fonts` (jalankan ulang `schema.sql`); di mode lokal disimpan di browser (maks 1,5 MB).

**Maintenance bergaya & bisa dikustom** (tab *Maintenance*): 6 gaya — Noise, Minimal, Countdown, Terminal, Glass, Split — dengan judul/sub-judul/pesan, jadwal mulai & selesai (buka otomatis saat waktu habis), hitung mundur, progress bar, form "kabari saya", sosial media, gambar latar, HTML kustom, dan **kode intip** (`index.html?key=KODE`) agar pemilik tetap bisa melihat toko. Tombol *Lihat preview* menampilkannya tanpa menutup toko.

**Fitur tambahan**
- Tombol ☀/☾ **tema terang/gelap** untuk pengunjung; link langsung ke produk (`#p-id`) + tombol **Share**; **zoom foto** (lightbox); **produk terkait**; bagian **terakhir dilihat**; **size guide** per kategori; **pre-order** per produk (badge, estimasi, kuota).
- Admin: **Riwayat Versi** (snapshot otomatis saat login + manual, bisa dipulihkan) dan **Export/Import produk via CSV** (edit massal di Excel/Sheets).

**Animasi & UI baru:** foto terbang ke keranjang, ledakan ♥ di wishlist, tombol magnetik, judul hero "decode", wipe judul seksi, riak pada tombol, marquee miring mengikuti scroll, 3 gaya loading (angka / logo berdenyut / tirai). Konfigurasi UI: kepadatan jarak, intensitas bayangan, gaya tombol (garis/solid/gradien), warna aksen kedua, pola latar, gaya kursor, efek chrome pada judul.

**Perbaikan:** keranjang di HP kini bisa discroll utuh (form pembeli + channel), layar maintenance tidak melebar di HP, aksen neon otomatis digelapkan di tema terang agar terbaca, daftar "terakhir dilihat" langsung ter-update.

## Update v3 — perbaikan bug, popup, glass & animasi

**Bug yang diperbaiki**
- **Pengaturan tanggal** (countdown drop, jadwal diskon/promo, kedaluwarsa voucher): sekarang memakai kolom tanggal yang benar (tampil di zona waktumu, disimpan sebagai UTC sehingga countdown sama di semua negara), dengan tombol cepat *SEKARANG / +1 JAM / +1 HARI / +7 HARI / KOSONGKAN*. Sebelumnya nilai bawaan tidak terbaca kolom tanggal dan waktu bisa berbeda per pengunjung.
- **Tombol hapus/reset "tidak bekerja"**: dialog `confirm()` bawaan browser bisa diblokir (mis. "cegah halaman membuat dialog tambahan"). Diganti dialog konfirmasi bawaan aplikasi.
- **Teks/elemen yang tidak bisa diubah**: logo (upload gambar), gambar latar hero, baris meta hero (N°001 / SCROLL / tahun), kicker seksi, tulisan raksasa footer, link BACK TO TOP, label countdown — semuanya kini bisa diedit/dimatikan.
- Gambar yang diupload di mode lokal (logo, hero, popup) tidak tampil karena ditolak filter URL — diperbaiki; logo PNG/SVG transparan kini tetap transparan.
- **UI terpotong**: panel edit produk di admin (kolom melebar keluar layar), tombol yang menimpa nama produk di HP, tulisan raksasa footer ("RUDE TRAS"), judul hero yang panjang, pita gelap di tepi layar akibat efek grain, nama produk yang terlalu sempit di kartu HP, dan toast yang menutup tombol checkout di HP.

**Popup baru**: pemicu *jeda waktu / setelah scroll / kursor keluar halaman*, posisi *tengah / pojok / bar bawah*, gambar, teks tutup, opsi tampil di HP, dan tidak menimpa modal/keranjang yang sedang terbuka. "Sudah dilihat" mengikuti isi popup — popup yang diedit akan tampil lagi ke pengunjung lama. Tombol **▶ TES POPUP DI PREVIEW** ada di tab Diskon & Promo.

**Glass & animasi** (tab Tampilan): Glass UI (blur, kepekatan, garis tepi, saturasi; bisa per bagian: navbar, kartu, panel, tombol), latar **Aurora** bergerak, gaya reveal (naik / fade / zoom / geser / blur), hover kartu (terangkat / zoom / glow), animasi intro judul hero, parallax, foto fade-in + shimmer, tombol BAG membal, marquee berhenti saat di-hover. Admin juga bergaya kaca. Animasi otomatis dikurangi untuk pengunjung dengan setelan "kurangi gerakan".

**Konfigurasi baru**: tinggi & rata teks hero, gambar latar hero + kegelapan, logo gambar/teks, edit semua label (countdown, scroll, back to top, dst.), kicker drop & newsletter.

## Update v2 — fitur baru

**Diskon & harga coret**
- Per produk (Produk → Edit → *Diskon & Harga Coret*): potongan **persen**, **nominal**, atau **harga akhir**, dengan jadwal mulai/berakhir opsional. Harga normal otomatis dicoret, ada badge `−30%`, "HEMAT Rp …", dan countdown sisa waktu promo.
- **Promo global / flash sale** (tab *Diskon & Promo*): diskon otomatis untuk semua produk atau kategori tertentu + banner countdown. Jika produk punya diskon sendiri, harga termurah yang dipakai.
- Potongan tidak valid (≥ harga normal, nilai 0) diabaikan, bukan membuat harga gratis. Harga di toko berganti sendiri saat jadwal mulai/berakhir, tanpa reload.
- **Kode voucher** (persen / nominal / gratis ongkir, min. belanja, batas potongan, kedaluwarsa) dan **popup promo**.
- Pilihan tampilan: harga coret, badge, chip ✦ SALE, pembulatan harga diskon.

**Sosial media** (tab *Sosial Media*): 17 platform dengan toggle on/off masing-masing + link kustom. Yang dimatikan atau URL-nya kosong/tidak valid otomatis disembunyikan. Bisa isi username (`@rude.trash`) atau nomor WhatsApp; tampil di footer dan/atau hero.

**Konfigurasi lanjutan**
- *Tampilan*: bentuk tombol (kotak/pil), gaya kartu, crop foto, lebar maksimum, skala teks, navbar sticky, efek progress bar / smooth scroll / tombol ke atas / hover foto kedua.
- *Fitur & Toko*: urutan default & perilaku produk habis (tampil/akhir/sembunyi), LOAD MORE, batas qty per produk, buka/tutup checkout, ongkir flat, gratis ongkir (progress bar di keranjang), minimum order, tombol WhatsApp melayang.
- *Lanjutan*: **urutan seksi** (naik/turun), **SEO** (judul, deskripsi, gambar, favicon, bahasa), **Google Analytics 4 & Meta Pixel**, dan **edit semua teks/label toko** (mis. ganti ke bahasa Indonesia penuh).
- Dashboard: omzet, jumlah produk diskon; Pesanan: filter status, rincian diskon/voucher/ongkir, CSV lebih lengkap.

**Perbaikan bug**
- Update realtime toko bisa berhenti setelah preloader selesai (error `#plText`) — diperbaiki.
- Keranjang kini otomatis menyesuaikan qty dengan stok terbaru dan membuang produk yang sudah dihapus/habis.
- Nomor WhatsApp `0812…` / `812…` otomatis menjadi format `62…` (sebelumnya link WA salah).
- Link WhatsApp diperlakukan fallback bila popup diblokir browser mobile; URL admin dibatasi http(s)/mailto/tel (mencegah `javascript:`).
- Menu navigasi mobile (sebelumnya tidak ada), kartu produk bisa diakses keyboard, fokus terlihat, scroll terkunci saat modal/keranjang terbuka, toast tidak meluber di layar kecil.

> **Pengguna Supabase lama:** jalankan ulang `supabase/schema.sql` sekali (aman diulang) untuk menambah kolom `meta` pesanan. Tanpa itu toko tetap jalan, hanya rincian diskon/voucher per pesanan tidak tersimpan di database.

## Hubungkan ke Supabase (sekali saja)

1. **Buat project** di [supabase.com](https://supabase.com) → New project.
2. **Jalankan schema**: Dashboard → *SQL Editor* → New query → tempel isi `supabase/schema.sql` → *Run*.
3. **Buat akun admin**: *Authentication → Users → Add user → Create new user* (isi email + password, centang *Auto Confirm User*).
4. **Daftarkan email itu sebagai admin**: di SQL Editor jalankan
   ```sql
   insert into public.admins (email) values ('emailkamu@contoh.com');
   ```
5. **Matikan pendaftaran publik**: *Authentication → Sign In / Providers* → matikan *Allow new users to sign up*.
6. **Isi `assets/js/config.js`** dengan *Project URL* dan *anon/publishable key* (*Project Settings → API*). Jangan pakai `service_role`/secret key.
7. Buka `admin.html`, login dengan email + password tadi. Pertama kali login, data yang ada di browser (atau default) otomatis diunggah ke Supabase. Selesai.

## Cara kerja

| Data | Tabel / tempat | Siapa bisa |
|---|---|---|
| Pengaturan, tema, konten, produk, kategori | `store_data` (3 baris jsonb) | baca: semua · tulis: admin |
| Pesanan checkout | `orders` | buat: pembeli · baca/ubah/hapus: admin |
| Subscriber newsletter | `subscribers` | daftar: pengunjung · baca/hapus: admin |
| Foto produk | Storage bucket `product-images` | lihat: semua · upload/hapus: admin |
| Login admin | Supabase Auth + tabel `admins` | — |

- Setiap perubahan di admin disimpan otomatis (jeda ±0,5 detik) dan **tampil realtime di semua pengunjung** lewat Supabase Realtime.
- `localStorage` hanya dipakai sebagai cache agar toko tampil instan; sumber kebenaran adalah Supabase.
- Pesanan yang gagal terkirim (offline) disimpan sementara di browser pembeli dan dicoba lagi saat toko dibuka berikutnya.
- Kosongkan `config.js` untuk kembali ke **mode lokal** (localStorage, password `rude123`).

## Menambah fitur sendiri

- **Tanpa coding:** Admin → Fitur & Toko → *Fitur Kustom (flag)*. Flag `promo=on` menjadi
  `body[data-f-promo="on"]` dan `--c-promo` di toko; pakai di Custom CSS.
- **Dengan coding:** tambahkan field di `DEFAULTS` pada `store.js`, tampilkan di `app.js`,
  lalu buat input di `admin.js` dengan `data-path="settings.xxx"` — otomatis tersimpan & realtime.

## Catatan penting

- Dua admin yang mengedit bersamaan: simpanan terakhir yang menang (produk disimpan sebagai satu daftar).
- Custom CSS dan Blok HTML dari admin ditampilkan apa adanya di toko — hanya beri akses admin ke orang yang dipercaya.
- Foto yang dihapus dari produk tidak otomatis dihapus dari Storage (bisa dibersihkan manual di Dashboard bila perlu).
- Checkout tetap lewat **WhatsApp** (atur nomor di admin); pesanan juga tercatat di tab Pesanan.
- Font dimuat dari Google Fonts (butuh internet).
