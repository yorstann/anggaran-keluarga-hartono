// main.ts — menyerahkan "Anggaran Keluarga Hartono" (Node 22, pustaka
// standar saja). Situsnya ada di app/ di sebelah berkas ini: berkas statis
// yang dibuka peramban di app/index.html, tanpa langkah build dan tanpa
// jaringan. Program ini menyalin app/ dan screenshots/ ke /output lalu
// menulis /output/dossier.json dari salinan itu, memakai pustaka vendored
// make.fun — dossier harus byte demi byte sama dengan yang pustaka itu
// tulis, jadi jangan ubah vendor/makefun-frontend.ts.
//
// Di luar kontainer grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Di dalam kontainer, /output adalah mount: program membuat direktorinya
// lalu mengosongkan isinya saja. Menghapus direktorinya sendiri melempar
// EBUSY dan run keluar dengan kode 1 (itu yang menggagalkan entri pertama
// bounty ini), jadi baris itu tidak ada di sini.
//
// Program ini juga menolak menyerahkan entri yang rusak: screenshot
// diperiksa dulu terhadap batas gate, dossier dibangun dua kali dari
// salinan output dan wajib identik byte demi byte sebelum ada yang ditulis.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas yang dipakai gate (reference/gate.json): hanya text_max_bytes yang
// membentuk isi dossier; sisanya menolak entri yang scorer akan tolak
// (lebih dari 4 screenshot atau satu di atas 256 KiB; app/ lebih dari
// 993 berkas+direktori atau 16 MiB — app/ berbagi cap 1000 entri /output
// dengan screenshots/ dan dossier.json, jadi sisakan ruang).
const LIMITS = {
  dossierText: 163840,
  shots: { count: 4, bytes: 262144 },
  appFiles: 993,
  appBytes: 16777216,
};

function die(message) {
  throw new Error(`main.ts: ${message}`);
}

function checkImages(dir) {
  if (!existsSync(dir)) die('screenshots/ tidak ditemukan');
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > LIMITS.shots.count) {
    die(`butuh 3 sampai 4 screenshot, ditemukan ${names.length}`);
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9._-]+$/.test(name)) die(`nama screenshot tidak sah: ${name}`);
    const file = join(dir, name);
    const info = statSync(file);
    if (!info.isFile()) die(`screenshot bukan berkas biasa: ${name}`);
    if (info.size > LIMITS.shots.bytes) die(`screenshot di atas 256 KiB: ${name} (${info.size} byte)`);
    if (!/\.(png|jpe?g)$/i.test(name)) die(`screenshot bukan PNG atau JPEG: ${name}`);
  }
  return names;
}

function tally(dir) {
  let files = 0;
  let bytes = 0;
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const file = join(d, name);
      const info = statSync(file);
      if (info.isDirectory()) {
        files += 1;
        walk(file);
      } else if (info.isFile()) {
        files += 1;
        bytes += info.size;
      } else {
        die(`app/ berisi entri yang bukan berkas maupun direktori: ${file}`);
      }
    }
  };
  walk(dir);
  return { files, bytes };
}

function freshOutput() {
  // /output adalah mount di kontainer grader: buat direktorinya, lalu
  // hapus isinya saja — jangan pernah menghapus direktorinya sendiri.
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out)) {
    rmSync(join(out, name), { recursive: true, force: true });
  }
}

function run() {
  if (out === '/' || out === '' || out === here) {
    die(`direktori output tidak aman: ${out}`);
  }
  const appDir = join(here, 'app');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(join(appDir, 'index.html'))) die('app/index.html tidak ditemukan');

  const shotNames = checkImages(shotsDir);
  const app = tally(appDir);
  if (app.files > LIMITS.appFiles) die(`app/ berisi ${app.files} berkas, di atas batas ${LIMITS.appFiles}`);
  if (app.bytes > LIMITS.appBytes) die(`app/ sebesar ${app.bytes} byte, di atas batas ${LIMITS.appBytes}`);

  freshOutput();
  cpSync(appDir, join(out, 'app'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  // Grader menjalankan program ini dua kali dan membandingkan hasilnya,
  // jadi dossier dibangun dua kali dari salinan output dan wajib sama
  // persis — build yang tidak deterministis harus gagal di sini.
  // Bentuk caps mengikuti antarmuka pustaka (lihat vendor/makefun-frontend.ts):
  // hanya text_max_bytes yang membentuk isi dossier, sisanya menolak entri
  // yang scorer akan tolak.
  const caps = {
    text_max_bytes: LIMITS.dossierText,
    screenshots: { max: LIMITS.shots.count, max_bytes: LIMITS.shots.bytes },
    app_max_files: LIMITS.appFiles,
    app_max_bytes: LIMITS.appBytes,
  };
  const first = buildDossier(out, caps);
  const second = buildDossier(out, caps);
  if (Buffer.compare(Buffer.from(first), Buffer.from(second)) !== 0) {
    die('dossier tidak deterministis');
  }
  writeFileSync(join(out, 'dossier.json'), first);

  // Pemeriksaan akhir pada dossier yang tertulis: bisa diurai, memuat
  // screenshot yang benar, dan teksnya di bawah cap gate.
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  if (typeof dossier.text !== 'string' || dossier.text.length === 0) {
    die('dossier.json tidak berisi teks');
  }
  if (Buffer.byteLength(dossier.text, 'utf8') > LIMITS.dossierText) {
    die('teks dossier di atas cap 163.840 byte');
  }
  if (!Array.isArray(dossier.images) || dossier.images.length !== shotNames.length) {
    die('dossier.json tidak memuat semua screenshot');
  }
  if (dossier.schema !== 'makefun/dossier/v1' || dossier.cover !== 0) {
    die('skema atau cover dossier tidak seperti yang diharapkan');
  }

  console.log(
    `Anggaran Keluarga Hartono diserahkan: app/ ${app.files} berkas, ${app.bytes} byte; ` +
      `screenshot ${shotNames.join(', ')}; dossier.json ${first.length} byte.`,
  );
}

run();
