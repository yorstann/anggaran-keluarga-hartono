// Boot + state + routing. State pengguna (batas amplop yang diubah, transaksi
// tambahan, setoran tujuan) tersimpan di localStorage peramban ini saja.
// Semua angka turunan — total, donat, tren, peringatan — dihitung ulang dari
// data.js + state di satu tempat (buildState), jadi tidak ada dua sumber.

import { FAMILY, ENVELOPES, TRANSACTIONS, GOALS, rupiah, pct } from './data.js';
import { renderRingkasan, renderAmplop, renderKalkulator, renderDana, renderTransaksi, renderTips } from './views.js';

const STORE_KEY = 'anggaran-hartono-v1';
const VIEW = {
  ringkasan: renderRingkasan,
  amplop: renderAmplop,
  kalkulator: renderKalkulator,
  dana: renderDana,
  transaksi: renderTransaksi,
  tips: renderTips,
};
const SHOTS = { cover: 'ringkasan', amplop: 'amplop', kalkulator: 'kalkulator', phone: 'ringkasan' };

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return {
      limits: raw.limits || {},
      extra: Array.isArray(raw.extra) ? raw.extra : [],
      removed: Array.isArray(raw.removed) ? raw.removed : [],
      deposits: raw.deposits || {},
      assigned: !!raw.assigned,
      txFilter: 'all',
    };
  } catch {
    return { limits: {}, extra: [], removed: [], deposits: {}, assigned: false, txFilter: 'all' };
  }
}

function saveState(S) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      limits: S.limits, extra: S.extra, removed: S.removed, deposits: S.deposits, assigned: S.assigned,
    }));
  } catch { /* penyimpanan penuh atau dimatikan — situs tetap jalan */ }
}

function keyOf(x) {
  return `${x.d}|${x.desc}|${x.amount}`;
}

// Hitung semua angka efektif dari data + state.
function buildState(S) {
  const removed = new Set(S.removed);
  const seed = TRANSACTIONS.filter((x) => !removed.has(keyOf(x))).map((x) => ({ ...x, key: keyOf(x) }));
  const extra = S.extra.map((x, i) => ({ ...x, key: `extra-${i}` }));
  const transactions = [...seed, ...extra];

  const extraByCat = {};
  for (const x of extra) extraByCat[x.cat] = (extraByCat[x.cat] || 0) + x.amount;
  const removedByCat = {};
  for (const x of TRANSACTIONS) {
    if (removed.has(keyOf(x))) removedByCat[x.cat] = (removedByCat[x.cat] || 0) + x.amount;
  }

  const income = FAMILY.income.reduce((s, x) => s + x.amount, 0)
    + transactions.filter((x) => x.cat === 'pemasukan' && x.key.startsWith('extra-')).reduce((s, x) => s + x.amount, 0);

  const envMap = {};
  for (const g of ENVELOPES) {
    for (const e of g.items) {
      let planned = S.limits[e.id] ?? e.planned;
      if (S.assigned && e.id === 'darurat') planned += 299000;
      const spent = e.spent + (extraByCat[e.id] || 0) - (removedByCat[e.id] || 0);
      envMap[e.id] = { ...e, planned, spent };
    }
  }

  let planned = 0;
  let spent = 0;
  for (const id in envMap) {
    planned += envMap[id].planned;
    spent += Math.max(0, envMap[id].spent);
  }
  const unassigned = income - planned;
  const cashLeft = income - spent;
  const essential = ENVELOPES[0].items.reduce((s, e) => s + (S.limits[e.id] ?? e.planned), 0);
  const daruratSaved = (GOALS.find((g) => g.name === 'Dana Darurat')?.saved || 0) + (S.deposits['Dana Darurat'] || 0);
  const runway = daruratSaved / essential;

  const groups = ENVELOPES.map((g) => {
    const p = g.items.reduce((s, e) => s + envMap[e.id].planned, 0);
    const sp = g.items.reduce((s, e) => s + Math.max(0, envMap[e.id].spent), 0);
    return { group: g.group, targetPct: g.targetPct, blurb: g.blurb, planned: p, spent: sp, actualPct: pct(p, income) };
  });

  const alertsList = [];
  for (const g of ENVELOPES) {
    for (const e of g.items) {
      const p = pct(envMap[e.id].spent, envMap[e.id].planned);
      if (p > 100) alertsList.push({ level: 'over', name: e.name, pct: p, over: envMap[e.id].spent - envMap[e.id].planned });
      else if (p >= 90 && p < 100) alertsList.push({ level: 'warn', name: e.name, pct: p, over: 0 });
    }
  }

  const catName = (cat) => {
    if (cat === 'pemasukan') return 'Pemasukan';
    for (const g of ENVELOPES) {
      const found = g.items.find((e) => e.id === cat);
      if (found) return found.name;
    }
    return cat;
  };

  return {
    ...S,
    family: FAMILY,
    transactions,
    income,
    totals: { income, planned, spent, unassigned, cashLeft, usedPct: pct(spent, planned), essential, runway },
    groups,
    alertsList,
    plannedOf: (id) => envMap[id].planned,
    spentOf: (id) => Math.max(0, envMap[id].spent),
    goalSaved: (name) => (GOALS.find((g) => g.name === name)?.saved || 0) + (S.deposits[name] || 0),
    catName,
  };
}

const actions = {
  assign() {
    state.assigned = true;
    saveState(state);
    render();
  },
  setLimit(id, value) {
    state.limits[id] = value;
    saveState(state);
    render();
  },
  deposit(goal, amount) {
    state.deposits[goal] = (state.deposits[goal] || 0) + amount;
    saveState(state);
    render();
  },
  add(tx) {
    state.extra.push(tx);
    saveState(state);
    render();
  },
  del(key) {
    if (key.startsWith('extra-')) {
      state.extra.splice(Number(key.slice(6)), 1);
    } else {
      state.removed.push(key);
    }
    saveState(state);
    render();
  },
  setFilter(f) {
    state.txFilter = f;
    render();
  },
  exportCsv() {
    const S = buildState(state);
    const lines = ['tanggal,keterangan,kategori,jumlah'];
    for (const x of S.transactions) {
      lines.push([x.d, `"${x.desc.replace(/"/g, '""')}"`, S.catName(x.cat), x.amount].join(','));
    }
    download(new Blob([lines.join('\n')], { type: 'text/csv' }), 'transaksi-november-2026.csv');
  },
  exportJson() {
    const S = buildState(state);
    download(new Blob([JSON.stringify(S.transactions, null, 2)], { type: 'application/json' }), 'transaksi-november-2026.json');
  },
  importJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = JSON.parse(reader.result);
        if (!Array.isArray(rows)) throw new Error('bukan array');
        const known = new Set(['pemasukan']);
        for (const g of ENVELOPES) for (const e of g.items) known.add(e.id);
        let added = 0;
        for (const r of rows) {
          if (r && typeof r.desc === 'string' && Number.isFinite(r.amount) && known.has(r.cat)) {
            state.extra.push({ d: typeof r.d === 'string' ? r.d : '2026-11-27', desc: r.desc.slice(0, 80), cat: r.cat, amount: Math.round(r.amount) });
            added += 1;
          }
        }
        saveState(state);
        render();
        const msg = document.querySelector('#tx-msg');
        if (msg) msg.textContent = added ? `${added} transaksi diimpor.` : 'Tidak ada transaksi yang bisa diimpor — periksa format JSON-nya.';
      } catch {
        const msg = document.querySelector('#tx-msg');
        if (msg) msg.textContent = 'File tidak bisa dibaca sebagai daftar transaksi JSON.';
      }
    };
    reader.readAsText(file);
  },
};

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const state = loadState();
const viewEl = document.querySelector('#view');

function currentView() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot && SHOTS[shot]) return SHOTS[shot];
  const hash = (location.hash || '#/ringkasan').replace(/^#\//, '');
  return VIEW[hash] ? hash : 'ringkasan';
}

function render() {
  const S = buildState(state);
  const name = currentView();
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === name));
  const rail = document.querySelector('#rail-unassigned');
  if (rail) rail.textContent = rupiah(S.totals.unassigned);
  const fn = VIEW[name];
  if (name === 'amplop' || name === 'dana' || name === 'transaksi') fn(viewEl, S, actions);
  else if (name === 'tips') fn(viewEl);
  else fn(viewEl, S);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
render();
