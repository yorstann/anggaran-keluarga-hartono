// Grafik digambar tangan di canvas — tanpa library, tanpa jaringan.
// Donat pengeluaran per kelompok dan batang pemasukan vs pengeluaran.

export const PALETTE = ['#276038', '#b45309', '#4d7c5f', '#c99a3c', '#7a9e7e', '#8a6d3b'];

export function drawDonut(canvas, slices, centerLabel, centerSub) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) / 2 - 8;
  const inner = r * 0.58;
  ctx.clearRect(0, 0, w, h);
  const total = slices.reduce((s, x) => s + x.value, 0);
  if (total <= 0) return;
  let a0 = -Math.PI / 2;
  for (const s of slices) {
    const a1 = a0 + (s.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    a0 = a1;
  }
  // Lubang tengah + label total.
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf7';
  ctx.fill();
  ctx.fillStyle = '#14351f';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(centerLabel, cx, cy - 9);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#6b7263';
  ctx.fillText(centerSub, cx, cy + 10);
}

export function drawBars(canvas, months) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const padL = 44;
  const padB = 26;
  const padT = 12;
  const top = padT;
  const bottom = h - padB;
  ctx.clearRect(0, 0, w, h);
  const max = Math.max(...months.map((m) => Math.max(m.income, m.spent))) * 1.08;
  const plotW = w - padL - 8;
  const plotH = bottom - top;
  const groupW = plotW / months.length;
  const barW = Math.min(22, groupW / 3);

  // Garis bantu + label sumbu.
  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#6b7263';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    const y = bottom - (v / max) * plotH;
    ctx.strokeStyle = i === 0 ? '#c9bfa5' : '#ece4cf';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - 8, y);
    ctx.stroke();
    ctx.fillText('Rp' + Math.round(v / 1000000) + ' jt', padL - 6, y);
  }

  months.forEach((m, i) => {
    const gx = padL + i * groupW + groupW / 2;
    const inH = (m.income / max) * plotH;
    const outH = (m.spent / max) * plotH;
    ctx.fillStyle = '#276038';
    ctx.fillRect(gx - barW - 2, bottom - inH, barW, inH);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(gx + 2, bottom - outH, barW, outH);
    ctx.fillStyle = '#22301f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '11px sans-serif';
    ctx.fillText(m.m, gx, bottom + 6);
  });

  // Legenda.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#276038';
  ctx.fillRect(padL, 2, 10, 10);
  ctx.fillStyle = '#22301f';
  ctx.fillText('Pemasukan', padL + 14, 7);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(padL + 92, 2, 10, 10);
  ctx.fillStyle = '#22301f';
  ctx.fillText('Pengeluaran', padL + 106, 7);
}
