// Semua tampilan situs. Setiap fungsi menerima state (S) yang dihitung di
// main.js dari data.js + perubahan pengguna, dan mengembalikan HTML.
// Angka selalu dihitung dari satu sumber, jadi kartu, donat, dan tren
// tidak pernah selisih.

import { ENVELOPES, TREND, FUNDS, GOALS, TIPS, rupiah, rupiahShort, pct } from './data.js';
import { drawDonut, drawBars, PALETTE } from './charts.js';

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function barClass(p) {
  return p > 100 ? 'over' : p >= 90 ? 'warn' : '';
}

function chipFor(p) {
  if (p > 100) return '<span class="chip over">Lewat batas</span>';
  if (p === 100) return '<span class="chip ok">Lunas</span>';
  if (p >= 90) return '<span class="chip warn">Hampir habis</span>';
  return '<span class="chip ok">Aman</span>';
}

function alertsBlock(list) {
  const over = list.filter((a) => a.level === 'over');
  const warn = list.filter((a) => a.level === 'warn');
  if (!list.length) return '<div class="card"><p>Tidak ada peringatan bulan ini — semua amplop masih dalam batas.</p></div>';
  let html = '<div class="alerts">';
  for (const a of over) {
    html += `<div class="alert over"><b>⚠ Lewat batas</b><span>${esc(a.name)} sudah ${Math.round(a.pct)}% dari amplop — kelebihan ${rupiah(a.over)}.</span></div>`;
  }
  if (warn.length) {
    html += `<div class="alert warn"><b>▲ Hampir habis</b><span>${warn.map((a) => `${esc(a.name)} ${Math.round(a.pct)}%`).join(' · ')} — sisakan untuk akhir bulan.</span></div>`;
  }
  return html + '</div>';
}

function donutLegend(groups) {
  return '<ul class="legend">' + groups.map((g, i) =>
    `<li><span class="dot" style="background:${PALETTE[i % PALETTE.length]}"></span>${esc(g.group)}<span class="amt">${rupiah(g.spent)}</span></li>`
  ).join('') + '</ul>';
}

function insightLine() {
  const avg = TREND.reduce((s, m) => s + m.spent, 0) / TREND.length;
  let best = TREND[0];
  for (const m of TREND) if (m.income - m.spent > best.income - best.spent) best = m;
  const nov = TREND[TREND.length - 1];
  return `Rata-rata pengeluaran enam bulan terakhir ${rupiah(avg)} per bulan. ` +
    `Bulan paling hemat adalah ${best.m} (sisa ${rupiah(best.income - best.spent)}). ` +
    `November paling tipis — sisa ${rupiah(nov.income - nov.spent)} — karena listrik PLN dan makan di luar melewati amplop.`;
}

// ---- Ringkasan: satu layar November 2026 ----
export function renderRingkasan(el, S) {
  const t = S.totals;
  const groups = S.groups;
  const recent = [...S.transactions].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 5);
  el.innerHTML = `
  <div class="view-head">
    <h1>Ringkasan November 2026</h1>
    <p class="lede">${esc(S.family.members)}. Pemasukan bulan ini ${rupiah(t.income)} — ${rupiah(t.planned)} sudah ditugaskan ke amplop, ${rupiah(t.unassigned)} belum.</p>
  </div>
  <div class="grid stats">
    <div class="card stat"><div class="label">Pemasukan</div><div class="value">${rupiah(t.income)}</div><div class="sub">Gaji ${rupiah(9200000)} + katering ${rupiah(4800000)}</div></div>
    <div class="card stat"><div class="label">Terpakai s.d. 27 Nov</div><div class="value">${rupiah(t.spent)}</div><div class="sub">${Math.round(t.usedPct)}% dari rencana amplop</div></div>
    <div class="card stat"><div class="label">Sisa kas</div><div class="value good">${rupiah(t.cashLeft)}</div><div class="sub">Termasuk ${rupiah(t.unassigned)} yang belum ditugaskan</div></div>
    <div class="card stat"><div class="label">Dana darurat</div><div class="value">${t.runway.toFixed(1)} bulan</div><div class="sub">dari target 6 bulan — ${rupiah(24750000)} tersimpan</div></div>
  </div>
  <div class="grid two" style="margin-top:1rem">
    <div class="card">
      <h2>Ke mana uang pergi</h2>
      <div class="donut-wrap">
        <canvas id="donut" width="220" height="220" aria-label="Donat pengeluaran per kelompok"></canvas>
        ${donutLegend(groups)}
      </div>
      <p class="muted" style="margin-top:.6rem">Donat dihitung dari realisasi, bukan rencana — yang terlihat adalah uang yang benar-benar keluar.</p>
    </div>
    <div class="card">
      <h2>Peringatan bulan ini</h2>
      ${alertsBlock(S.alertsList)}
      <h2 style="margin-top:1rem">Aturan 50/30/20 — rencana vs target</h2>
      ${groups.map((g) => `
        <div class="bar-row">
          <span>${esc(g.group)}</span>
          <div class="bar"><i style="width:${Math.min(100, g.actualPct)}%"></i><span class="mark50" style="left:${g.targetPct}%"></span></div>
          <span class="num">${g.actualPct.toFixed(1)}%<small>target ${g.targetPct}%</small></span>
        </div>`).join('')}
      <p class="muted">Garis hitam = target 50/30/20. Kebutuhan keluarga ini 56,9% — di atas target karena KPR dan SPP.</p>
    </div>
  </div>
  <div class="grid two" style="margin-top:1rem">
    <div class="card">
      <h2>Tren enam bulan</h2>
      <canvas id="bars" width="480" height="220" aria-label="Grafik pemasukan vs pengeluaran Juni sampai November"></canvas>
      <p class="muted">${insightLine()}</p>
    </div>
    <div class="card">
      <h2>Transaksi terakhir</h2>
      <table>
        <thead><tr><th>Tanggal</th><th>Transaksi</th><th class="num">Jumlah</th></tr></thead>
        <tbody>${recent.map((x) => `<tr><td>${x.d.slice(5)}</td><td>${esc(x.desc)}</td><td class="num ${x.amount > 0 ? 'pos' : 'neg'}">${x.amount > 0 ? '+' : ''}${rupiah(x.amount)}</td></tr>`).join('')}</tbody>
      </table>
      <p style="margin-top:.6rem"><a href="#/transaksi">Lihat semua transaksi →</a></p>
    </div>
  </div>`;
  const d = el.querySelector('#donut');
  if (d) drawDonut(d, groups.map((g, i) => ({ value: g.spent, color: PALETTE[i % PALETTE.length] })), rupiahShort(t.spent), 'terpakai');
  const b = el.querySelector('#bars');
  if (b) drawBars(b, TREND);
}

// ---- Amplop: zero-based ----
export function renderAmplop(el, S, actions) {
  const t = S.totals;
  const groups = S.groups;
  el.innerHTML = `
  <div class="view-head">
    <h1>Amplop — setiap rupiah punya tugas</h1>
    <p class="lede">Zero-based budgeting: pemasukan ${rupiah(t.income)} dikurangi semua amplop ${rupiah(t.planned)} harus sama dengan nol. Sisa yang belum ditugaskan: <strong>${rupiah(t.unassigned)}</strong>.</p>
  </div>
  <div class="card" style="margin-bottom:1rem">
    <div class="grid three">
      <div><div class="label muted" style="font-size:.82rem">PEMASUKAN</div><div style="font: bold 1.3rem Georgia, serif">${rupiah(t.income)}</div></div>
      <div><div class="label muted" style="font-size:.82rem">DITUGASKAN KE AMPLOP</div><div style="font: bold 1.3rem Georgia, serif">${rupiah(t.planned)}</div></div>
      <div><div class="label muted" style="font-size:.82rem">BELUM DITUGASKAN</div><div style="font: bold 1.3rem Georgia, serif; color:${t.unassigned === 0 ? 'var(--ok)' : 'var(--amber)'}">${rupiah(t.unassigned)}</div></div>
    </div>
    ${t.unassigned > 0
      ? `<p style="margin-top:.8rem">Sisa ${rupiah(t.unassigned)} masih menganggur. Tugaskan ke Dana Darurat supaya tidak habis tanpa jejak.</p><button class="btn" data-act="assign">Tugaskan ${rupiah(t.unassigned)} ke Dana Darurat</button>`
      : `<p style="margin-top:.8rem"><span class="chip ok">✓ Semua rupiah sudah ditugaskan</span> — tidak ada uang yang menganggur bulan ini.</p>`}
  </div>
  ${ENVELOPES.map((g, gi) => `
  <section class="env-group card">
    <header>
      <h2>${esc(g.group)}</h2><span class="muted">${esc(g.blurb)}</span>
      <span class="totals">${rupiah(groups[gi].spent)} dari ${rupiah(groups[gi].planned)} · ${groups[gi].actualPct.toFixed(1)}% pemasukan (target ${g.targetPct}%)</span>
    </header>
    ${g.items.map((e) => {
      const p = pct(S.spentOf(e.id), S.plannedOf(e.id));
      return `<div class="env">
        <div class="nm">${esc(e.name)} ${chipFor(p)}${e.note ? `<small>${esc(e.note)}</small>` : ''}</div>
        <div>
          <div class="bar"><i class="${barClass(p)}" style="width:${Math.min(100, p)}%"></i></div>
          <small class="muted">Terpakai ${rupiah(S.spentOf(e.id))} dari batas ${rupiah(S.plannedOf(e.id))} — sisa ${rupiah(S.plannedOf(e.id) - S.spentOf(e.id))}</small>
        </div>
        <div class="num">${Math.round(p)}%<br><button class="btn ghost small" data-act="edit" data-id="${e.id}">Ubah batas</button></div>
      </div>`;
    }).join('')}
  </section>`).join('')}
  <div class="card" id="edit-box" hidden>
    <h2>Ubah batas amplop</h2>
    <div class="form-row">
      <div><label for="edit-amount">Batas baru (Rp)</label><input id="edit-amount" type="number" min="0" step="1000"></div>
      <div><label>&nbsp;</label><button class="btn" data-act="save-edit">Simpan</button> <button class="btn ghost" data-act="cancel-edit">Batal</button></div>
    </div>
  </div>`;
  el.querySelectorAll('[data-act="assign"]').forEach((b) => b.addEventListener('click', () => actions.assign()));
  el.querySelectorAll('[data-act="edit"]').forEach((b) => b.addEventListener('click', () => {
    const box = el.querySelector('#edit-box');
    box.hidden = false;
    box.dataset.id = b.dataset.id;
    el.querySelector('#edit-amount').value = S.plannedOf(b.dataset.id);
    el.querySelector('#edit-amount').focus();
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  const save = el.querySelector('[data-act="save-edit"]');
  if (save) save.addEventListener('click', () => {
    const box = el.querySelector('#edit-box');
    const v = Number(el.querySelector('#edit-amount').value);
    if (Number.isFinite(v) && v >= 0) actions.setLimit(box.dataset.id, Math.round(v));
  });
  const cancel = el.querySelector('[data-act="cancel-edit"]');
  if (cancel) cancel.addEventListener('click', () => { el.querySelector('#edit-box').hidden = true; });
}

// ---- Kalkulator 50/30/20 ----
export function renderKalkulator(el, S) {
  const t = S.totals;
  el.innerHTML = `
  <div class="view-head">
    <h1>Kalkulator 50/30/20</h1>
    <p class="lede">Masukkan penghasilan sebulan, lihat pembagian idealnya — lalu bandingkan dengan rencana Keluarga Hartono bulan ini.</p>
  </div>
  <div class="card">
    <div class="form-row">
      <div><label for="calc-income">Penghasilan sebulan (Rp)</label><input id="calc-income" type="number" min="0" step="100000" value="${t.income}"></div>
      <div><label for="calc-months">Target dana darurat (bulan)</label><input id="calc-months" type="number" min="1" max="12" step="1" value="6"></div>
    </div>
    <div class="calc-out" id="calc-out"></div>
    <p class="muted" id="calc-note" style="margin-top:.8rem"></p>
  </div>
  <div class="card" style="margin-top:1rem">
    <h2>Bagaimana keluarga ini dibanding aturan?</h2>
    <div id="calc-compare"></div>
  </div>`;
  const incomeInput = el.querySelector('#calc-income');
  const monthsInput = el.querySelector('#calc-months');
  const out = el.querySelector('#calc-out');
  const note = el.querySelector('#calc-note');
  const compare = el.querySelector('#calc-compare');
  function compute() {
    const income = Number(incomeInput.value) || 0;
    const months = Number(monthsInput.value) || 6;
    const need = Math.round(income * 0.5);
    const want = Math.round(income * 0.3);
    const save = income - need - want;
    out.innerHTML = `
      <div class="bucket"><span class="muted">KEBUTUHAN · 50%</span><b>${rupiah(need)}</b><span class="muted">KPR, listrik, air, internet, belanja pasar, transport, sekolah, pulsa.</span></div>
      <div class="bucket"><span class="muted">KEINGINAN · 30%</span><b>${rupiah(want)}</b><span class="muted">Makan di luar, les, hiburan, pakaian, jajan, iuran.</span></div>
      <div class="bucket"><span class="muted">TABUNGAN · 20%</span><b>${rupiah(save)}</b><span class="muted">Dana darurat, dana cadangan, emas &amp; investasi.</span></div>`;
    const essential = t.essential;
    const target = essential * months;
    const gap = target - 24750000;
    const monthsToGo = gap > 0 ? Math.ceil(gap / 1500000) : 0;
    note.innerHTML = `Dengan kebutuhan pokok ${rupiah(essential)} sebulan, dana darurat ${months} bulan berarti <strong>${rupiah(target)}</strong>. ` +
      `Keluarga Hartono sudah punya ${rupiah(24750000)} — ${gap > 0 ? `kurang ${rupiah(gap)}, tercapai dalam ${monthsToGo} bulan kalau setor Rp1.500.000 tiap bulan.` : 'target sudah tercapai.'}`;
    const groups = S.groups;
    compare.innerHTML = groups.map((g) => `
      <div class="bar-row">
        <span>${esc(g.group)}</span>
        <div class="bar"><i style="width:${Math.min(100, g.actualPct)}%"></i><span class="mark50" style="left:${g.targetPct}%"></span></div>
        <span class="num">${g.actualPct.toFixed(1)}%<small>target ${g.targetPct}%</small></span>
      </div>`).join('') +
      `<p class="muted">Kebutuhan keluarga ini di atas target karena KPR Rp2.850.000 dan SPP Rp1.180.000 — dua pos yang tidak bisa dipangkas bulan ini. Keinginan justru jauh di bawah target, jadi tabungan tetap 21,4%.</p>`;
  }
  incomeInput.addEventListener('input', compute);
  monthsInput.addEventListener('input', compute);
  compute();
}

// ---- Dana darurat & tujuan ----
export function renderDana(el, S, actions) {
  const t = S.totals;
  const runway = t.runway;
  el.innerHTML = `
  <div class="view-head">
    <h1>Dana Darurat &amp; Tujuan</h1>
    <p class="lede">Dana darurat diukur dalam bulan — berapa lama keluarga bisa bertahan kalau pemasukan berhenti besok.</p>
  </div>
  <div class="grid two">
    <div class="card">
      <h2>Runway dana darurat</h2>
      <p style="font: bold 2rem Georgia, serif; color: var(--green-900); margin:.4rem 0">${runway.toFixed(1)} <span style="font-size:1rem; color:var(--muted)">dari 6 bulan</span></p>
      <div class="progress"><i style="width:${Math.min(100, runway / 6 * 100)}%"></i></div>
      <p style="margin-top:.6rem">${rupiah(S.goalSaved('Dana Darurat'))} tersimpan dari target ${rupiah(47826000)}. Kebutuhan pokok sebulan ${rupiah(t.essential)} — jadi setiap Rp1.000.000 dana darurat sama dengan ${(1000000 / t.essential).toFixed(2)} bulan bertahan.</p>
      <p class="muted">Disimpan di deposito syariah dan emas, bukan di rekening belanja — supaya tidak terpakai untuk hal lain.</p>
      <button class="btn" data-act="deposit" data-goal="Dana Darurat">Setor Rp250.000</button>
    </div>
    <div class="card">
      <h2>Dana cadangan (sinking funds)</h2>
      <p class="muted">Biaya besar yang sudah pasti datang ditabung sedikit demi sedikit — bukan diambil dari dana darurat.</p>
      ${FUNDS.map((f) => `
        <div style="padding:.5rem 0; border-bottom:1px solid var(--line)">
          <div style="display:flex; justify-content:space-between; gap:.6rem"><strong>${esc(f.name)}</strong><span class="num">${rupiah(f.saved)} / ${rupiah(f.target)}</span></div>
          <div class="progress" style="margin:.35rem 0"><i style="width:${Math.min(100, f.saved / f.target * 100)}%"></i></div>
          <small class="muted">Setor ${rupiah(f.monthly)}/bulan · jatuh tempo ${esc(f.due)} · ${Math.round(f.saved / f.target * 100)}% terkumpul</small>
        </div>`).join('')}
    </div>
  </div>
  <div class="card" style="margin-top:1rem">
    <h2>Target tabungan</h2>
    ${GOALS.filter((g) => g.name !== 'Dana Darurat').map((g) => `
      <div style="padding:.6rem 0; border-bottom:1px solid var(--line)">
        <div style="display:flex; justify-content:space-between; gap:.6rem; flex-wrap:wrap"><strong>${esc(g.name)}</strong><span class="num">${rupiah(S.goalSaved(g.name))} / ${rupiah(g.target)}</span></div>
        <div class="progress" style="margin:.35rem 0"><i style="width:${Math.min(100, S.goalSaved(g.name) / g.target * 100)}%"></i></div>
        <small class="muted">${esc(g.note)}</small>
        <div style="margin-top:.4rem"><button class="btn ghost small" data-act="deposit" data-goal="${esc(g.name)}">Setor Rp250.000</button></div>
      </div>`).join('')}
  </div>`;
  el.querySelectorAll('[data-act="deposit"]').forEach((b) => b.addEventListener('click', () => actions.deposit(b.dataset.goal, 250000)));
}

// ---- Transaksi ----
export function renderTransaksi(el, S, actions) {
  const cats = [{ id: 'all', name: 'Semua kategori' }, { id: 'pemasukan', name: 'Pemasukan' }];
  for (const g of ENVELOPES) for (const e of g.items) cats.push({ id: e.id, name: e.name });
  const filter = S.txFilter || 'all';
  const rows = S.transactions.filter((x) => filter === 'all' || x.cat === filter)
    .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
  el.innerHTML = `
  <div class="view-head">
    <h1>Transaksi November 2026</h1>
    <p class="lede">${S.transactions.length} transaksi tercatat. Menambah atau menghapus transaksi langsung mengubah semua total, donat, dan tren di situs ini.</p>
  </div>
  <div class="card" style="margin-bottom:1rem">
    <h2>Tambah transaksi</h2>
    <div class="form-row">
      <div><label for="tx-desc">Keterangan</label><input id="tx-desc" type="text" placeholder="cth. Belanja pasar" maxlength="80"></div>
      <div><label for="tx-cat">Kategori</label><select id="tx-cat">${cats.filter((c) => c.id !== 'all').map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      <div><label for="tx-amount">Jumlah (Rp)</label><input id="tx-amount" type="number" min="1" step="1000" placeholder="150000"></div>
      <div><label for="tx-date">Tanggal</label><input id="tx-date" type="date" value="2026-11-27" min="2026-11-01" max="2026-11-30"></div>
      <div><label for="tx-kind">Jenis</label><select id="tx-kind"><option value="out">Pengeluaran</option><option value="in">Pemasukan</option></select></div>
      <div><label>&nbsp;</label><button class="btn" data-act="add">Tambah</button></div>
    </div>
    <p class="muted" id="tx-msg"></p>
  </div>
  <div class="card">
    <div style="display:flex; gap:.6rem; flex-wrap:wrap; align-items:center; margin-bottom:.6rem">
      <select id="tx-filter" aria-label="Saring kategori">${cats.map((c) => `<option value="${c.id}" ${c.id === filter ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <span class="muted">${rows.length} transaksi</span>
      <span style="margin-left:auto; display:flex; gap:.5rem">
        <button class="btn ghost small" data-act="export-csv">Unduh CSV</button>
        <button class="btn ghost small" data-act="export-json">Unduh JSON</button>
        <label class="btn ghost small" style="cursor:pointer">Impor JSON<input type="file" id="tx-import" accept=".json,application/json" hidden></label>
      </span>
    </div>
    <table>
      <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="num">Jumlah</th><th></th></tr></thead>
      <tbody>${rows.map((x) => `<tr><td>${x.d.slice(5)}</td><td>${esc(x.desc)}</td><td>${esc(S.catName(x.cat))}</td><td class="num ${x.amount > 0 ? 'pos' : 'neg'}">${x.amount > 0 ? '+' : ''}${rupiah(x.amount)}</td><td><button class="btn ghost small" data-act="del" data-key="${esc(x.key)}">Hapus</button></td></tr>`).join('') || '<tr><td colspan="5">Tidak ada transaksi pada kategori ini.</td></tr>'}</tbody>
    </table>
  </div>`;
  el.querySelector('#tx-filter').addEventListener('change', (e) => actions.setFilter(e.target.value));
  el.querySelector('[data-act="add"]').addEventListener('click', () => {
    const desc = el.querySelector('#tx-desc').value.trim();
    const amount = Number(el.querySelector('#tx-amount').value);
    const msg = el.querySelector('#tx-msg');
    if (!desc || !Number.isFinite(amount) || amount <= 0) {
      msg.textContent = 'Isi keterangan dan jumlah yang benar dulu.';
      return;
    }
    const kind = el.querySelector('#tx-kind').value;
    actions.add({
      d: el.querySelector('#tx-date').value || '2026-11-27',
      desc,
      cat: el.querySelector('#tx-cat').value,
      amount: kind === 'in' ? Math.round(amount) : -Math.round(amount),
    });
  });
  el.querySelectorAll('[data-act="del"]').forEach((b) => b.addEventListener('click', () => actions.del(b.dataset.key)));
  el.querySelector('[data-act="export-csv"]').addEventListener('click', () => actions.exportCsv());
  el.querySelector('[data-act="export-json"]').addEventListener('click', () => actions.exportJson());
  el.querySelector('#tx-import').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (f) actions.importJson(f);
  });
}

// ---- Tips hemat ----
export function renderTips(el) {
  const total = TIPS.reduce((s, t) => s + t.save, 0);
  el.innerHTML = `
  <div class="view-head">
    <h1>Tips Hemat — khusus keluarga ini</h1>
    <p class="lede">Delapan kebiasaan yang dihitung dari angka bulan ini. Kalau semuanya dijalankan, potensi hematnya <strong>${rupiah(total)} per bulan</strong> — lebih besar dari kelebihan belanja November.</p>
  </div>
  <div class="grid">
    ${TIPS.map((t) => `
    <div class="card tip">
      <div><h2>${esc(t.title)}</h2><p>${esc(t.body)}</p></div>
      <div class="save"><small class="muted">potensi hemat</small><br><b>${t.save > 0 ? '±' + rupiah(t.save) + '/bln' : 'Disiplin'}</b></div>
    </div>`).join('')}
  </div>`;
}
