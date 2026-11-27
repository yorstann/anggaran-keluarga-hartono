# Anggaran Keluarga Hartono

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/yorstann/anggaran-keluarga-hartono/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/yorstann/anggaran-keluarga-hartono/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Perencana anggaran rumah tangga berbahasa Indonesia, dalam Rupiah — untuk
Keluarga Hartono di Yogyakarta (Andi, staf gudang; Sari, katering rumahan;
Raka dan Nisa). Situs statis yang benar-benar berfungsi: buka
`app/index.html` di peramban, tanpa server dan tanpa jaringan. Semua angka
tersimpan lokal di peramban (localStorage); tidak ada data yang dikirim ke
mana pun.

## Yang bisa dilakukan

- **Ringkasan November 2026** — pemasukan Rp14.000.000, terpakai
  Rp13.534.000, sisa kas Rp466.000, dan dana darurat 3,1 bulan; donat
  pengeluaran per kelompok; peringatan amplop; aturan 50/30/20 rencana vs
  target; tren pemasukan vs pengeluaran Juni–November dengan satu kalimat
  wawasan yang dihitung dari data; lima transaksi terakhir.
- **Amplop (zero-based)** — 17 amplop dalam tiga kelompok; setiap rupiah
  pemasukan ditugaskan sampai sisa yang belum ditugaskan Rp0. Batas tiap
  amplop bisa diubah langsung, dan sisa Rp299.000 bisa ditugaskan ke Dana
  Darurat dengan satu klik. Dua amplop melewati batas (PLN dan Makan di
  Luar) terlihat merah, tujuh amplop di atas 90% terlihat kuning.
- **Kalkulator 50/30/20** — masukkan penghasilan sebulan dan lihat pembagian
  ideal kebutuhan/keinginan/tabungan, dibandingkan dengan rencana keluarga
  ini; plus kalkulator dana darurat (kebutuhan pokok × jumlah bulan target).
- **Dana Darurat & Tujuan** — runway dana darurat dalam bulan (3,1 dari
  6 bulan, disimpan di deposito syariah dan emas), empat dana cadangan
  (pajak motor, servis mobil, liburan, baju Lebaran), dan target tabungan
  (Umrah 2028, laptop Raka) — masing-masing dengan tombol setor.
- **Transaksi** — 32 transaksi November yang nyata dan konsisten dengan
  amplop; tambah transaksi (keterangan, kategori, jumlah, tanggal,
  pemasukan/pengeluaran), hapus, saring per kategori, unduh CSV/JSON, dan
  impor JSON. Setiap perubahan langsung mengubah semua total, donat, dan
  tren.
- **Tips Hemat** — delapan kebiasaan yang dihitung dari angka bulan ini,
  masing-masing dengan perkiraan hemat per bulan (total potensi
  ±Rp2.163.000/bulan).
- **Layout HP** — tampil penuh tanpa geser mendatar di lebar 390px.

## Struktur

- `app/index.html` — kerangka halaman, rel navigasi, dan wadah tampilan
- `app/style.css` — tampilan hijau hutan di atas kertas krem, responsif
- `app/data.js` — data contoh yang deterministis (keluarga, 17 amplop,
  30 transaksi, tren enam bulan, dana cadangan, tujuan, tips) dan format
  Rupiah
- `app/charts.js` — donat dan grafik batang di canvas, tanpa library
- `app/views.js` — render keenam tampilan dan semua interaksi
- `app/main.js` — state localStorage, routing hash, dan tampilan staged
  `?shot=`
- `main.ts` — menyalin `app/` dan `screenshots/` ke `/output` lalu menulis
  `dossier.json` (memeriksa batas dan memastikan dossier deterministis)
- `shots.json` — tampilan yang dipakai untuk keempat screenshot
