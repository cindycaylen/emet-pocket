// Emet Pocket - ui-report.js : Report (Month / Year / Custom, This period only / Compare), ekspor CSV
import { t, addStrings, getLang, emetText } from './i18n.js';
import * as S from './store.js';
import { reg, A, draw } from './ui-core.js';
import * as E from './emet.js';
import { rp, esc, today, ym, dim, fmtDate } from './util.js';

addStrings({
  monthL: ['Month', 'Bulan'], yearL: ['Year', 'Tahun'], custom: ['Custom', 'Kustom'], thisOnly: ['This period only', 'Periode ini saja'], compare: ['Compare', 'Bandingkan'],
  netL: ['Net', 'Selisih'], avgDay: ['Average per day', 'Rata-rata per hari'], txCount: ['Transactions', 'Jumlah transaksi'], costDay: ['Costliest day', 'Hari termahal'],
  chartT: ['Spending over time', 'Pengeluaran dari waktu ke waktu'], byCat: ['By category', 'Per kategori'], top5: ['Top 5 expenses', '5 pengeluaran terbesar'], insights: ['Insights', 'Insight'],
  noData: ['No data in this period', 'Tidak ada data di periode ini'], exportT: ['Export this period as CSV', 'Ekspor periode ini ke CSV'],
  inTop: ['{cat} is your biggest spending: {pct}% of the total.', '{cat} paling banyak: {pct}% dari total pengeluaran.'], inAvg: ['You spend about {amt} per day.', 'Rata-rata pengeluaranmu {amt} per hari.'],
  inVs: ['Spending is {dir} {pct}% compared to the previous period.', 'Pengeluaran {dir} {pct}% dibanding periode sebelumnya.'], up: ['up', 'naik'], down: ['down', 'turun'],
  inKept: ['You kept {amt} this period.', 'Kamu menyisakan {amt} di periode ini.'], inOver: ['You spent {amt} more than you earned.', 'Pengeluaranmu {amt} lebih besar dari pemasukan.']
});
const pad = n => (n < 10 ? '0' : '') + n, D = s => new Date(s + 'T12:00:00Z'), iso = d => d.toISOString().slice(0, 10);
const addD = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }, diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const shiftM = (m, n) => { let [y, k] = m.split('-').map(Number); k += n; y += Math.floor((k - 1) / 12); k = (k - 1) % 12 + 1; return `${y}-${pad(k)}`; };
const R = { mode: 'month', m: ym(), y: +today().slice(0, 4), from: today(), to: today(), cmp: 0 };

function rng() {
  if (R.mode == 'month') return [R.m + '-01', R.m + '-' + pad(dim(+R.m.slice(0, 4), +R.m.slice(5)))];
  if (R.mode == 'year') return [R.y + '-01-01', R.y + '-12-31'];
  return R.to < R.from ? [R.to, R.from] : [R.from, R.to];
}
function prng([f, to]) {
  if (R.mode == 'month') { const p = shiftM(R.m, -1); return [p + '-01', p + '-' + pad(dim(+p.slice(0, 4), +p.slice(5)))]; }
  if (R.mode == 'year') return [(R.y - 1) + '-01-01', (R.y - 1) + '-12-31'];
  const n = diff(f, to) + 1; return [addD(f, -n), addD(f, -1)];
}
function stats(f, to) {
  const tx = S.all('Transactions').filter(x => x.date >= f && x.date <= to), cat = {}, day = {}; let inc = 0, exp = 0;
  tx.forEach(x => { if (x.type == 'income') inc += x.amount; else if (x.type == 'expense') { exp += x.amount; cat[x.category_id] = (cat[x.category_id] || 0) + x.amount; day[x.date] = (day[x.date] || 0) + x.amount; } });
  return { tx, inc, exp, cat, day, saved: S.all('GoalDeposits').filter(d => d.date >= f && d.date <= to).reduce((s, d) => s + d.amount, 0) };
}
const dl = (c, p) => p ? `${c >= p ? '▲' : '▼'} ${Math.round(Math.abs(c - p) / p * 100)}%` : (c ? '▲ new' : '—');

function report() {
  const l = getLang(), [f, to] = rng(), s = stats(f, to), pr = R.cmp ? stats(...prng([f, to])) : null, net = s.inc - s.exp;
  const endD = to < today() ? to : today(), days = Math.max(1, f <= today() ? diff(f, endD) + 1 : diff(f, to) + 1);   // periode berjalan dihitung sampai hari ini
  const seg = (items, cur, act) => `<div class="seg">${items.map(([v, x]) => `<button class="${cur == v ? 'on' : ''}" data-a="${act}" data-v="${v}">${x}</button>`).join('')}</div>`;
  const label = R.mode == 'month' ? D(R.m + '-01').toLocaleDateString(l == 'id' ? 'id-ID' : 'en-US', { month: 'long', year: 'numeric' }) : R.y;
  const nav = R.mode == 'custom' ? `<div class="dt"><input type="date" value="${R.from}" data-c="rDate" data-k="from"><input type="date" value="${R.to}" data-c="rDate" data-k="to"></div>`
    : `<div class="row sp" style="margin-top:12px"><button class="chip" data-a="rNav" data-d="-1">‹</button><h2>${label}</h2><button class="chip" data-a="rNav" data-d="1">›</button></div>`;
  const tile = (cls, ic, k, v, pv) => `<div class="tile ${cls}"><small>${ic} ${t(k)}</small><div class="n">${rp(v, l)}</div>${pr ? `<small>${dl(v, pv)}</small>` : ''}</div>`;
  // grafik: per minggu (atau per bulan kalau periodenya panjang)
  const byM = diff(f, to) > 100, bars = []; if (byM) { for (let m = f.slice(0, 7); m <= to.slice(0, 7); m = shiftM(m, 1)) bars.push([m.slice(5), Object.keys(s.day).filter(d => d.startsWith(m)).reduce((a, d) => a + s.day[d], 0)]); }
  else for (let a = f, i = 1; a <= to; a = addD(a, 7), i++) { const b = addD(a, 6); bars.push(['W' + i, Object.keys(s.day).filter(d => d >= a && d <= b).reduce((x, d) => x + s.day[d], 0)]); }
  const mx = Math.max(1, ...bars.map(b => b[1]));
  const catRows = Object.keys(s.cat).sort((a, b) => s.cat[b] - s.cat[a]).map(id => {
    const c = S.get('Categories', id), v = s.cat[id], p = Math.round(v / s.exp * 100), pv = pr ? pr.cat[id] || 0 : 0;
    return `<div class="tx"><div class="row sp"><b>${esc(c ? c.emoji : '❓')} ${esc(E.catName(c, l))}</b><span><b>${rp(v, l)}</b> <span class="mu">${p}%</span></span></div><div class="bar"><i style="width:${p}%;background:var(--pr)"></i></div>${pr ? `<div class="mu" style="margin-top:4px;color:var(--${v > pv ? 'ex' : 'in'})">${dl(v, pv)} (${rp(pv, l)})</div>` : ''}</div>`;
  }).join('');
  const top = s.tx.filter(x => x.type == 'expense').sort((a, b) => b.amount - a.amount).slice(0, 5).map(x => { const c = S.get('Categories', x.category_id); return `<div class="tx row sp"><div class="row"><div class="ic">${esc(c ? c.emoji : '❓')}</div><div><b>${esc(x.note || E.catName(c, l))}</b><div class="mu">${fmtDate(x.date, l)}</div></div></div><b class="n dn">${rp(x.amount, l)}</b></div>`; }).join('');
  const cd = Object.keys(s.day).sort((a, b) => s.day[b] - s.day[a])[0], topC = Object.keys(s.cat).sort((a, b) => s.cat[b] - s.cat[a])[0];
  const lines = []; if (topC) lines.push(t('inTop', { cat: E.catName(S.get('Categories', topC), l), pct: Math.round(s.cat[topC] / s.exp * 100) }));
  if (s.exp) lines.push(t('inAvg', { amt: rp(s.exp / days, l) }));
  if (pr && pr.exp) lines.push(t('inVs', { dir: t(s.exp >= pr.exp ? 'up' : 'down'), pct: Math.round(Math.abs(s.exp - pr.exp) / pr.exp * 100) }));
  if (s.inc || s.exp) lines.push(net >= 0 ? t('inKept', { amt: rp(net, l) }) : t('inOver', { amt: rp(-net, l) }));
  const good = s.exp <= s.inc && (!(f <= today() && to >= today()) || E.mood().mood != 'bad');
  const name = S.setting('name');
  return `<h1>${t('report')}</h1>${seg([['month', t('monthL')], ['year', t('yearL')], ['custom', t('custom')]], R.mode, 'rMode')}${nav}${seg([[0, t('thisOnly')], [1, t('compare')]], R.cmp, 'rCmp')}
<div class="grid">${tile('in', '▲', 'income', s.inc, pr && pr.inc)}${tile('ex', '▼', 'expense', s.exp, pr && pr.exp)}${tile('sv', '🏦', 'savedL', s.saved, pr && pr.saved)}${tile('pr', '＝', 'netL', net, pr && pr.inc - pr.exp)}</div>
${s.tx.length ? `<div class="card"><div class="row sp"><span class="mu">${t('avgDay')}</span><b>${rp(s.exp / days, l)}</b></div><div class="row sp" style="margin-top:8px"><span class="mu">${t('txCount')}</span><b>${s.tx.length}</b></div>${cd ? `<div class="row sp" style="margin-top:8px"><span class="mu">${t('costDay')}</span><b>${fmtDate(cd, l)} · ${rp(s.day[cd], l)}</b></div>` : ''}</div>
<div class="card"><h2>${t('chartT')}</h2><div class="cols">${bars.map(b => `<div><i style="height:${Math.max(4, Math.round(b[1] / mx * 80))}px"></i>${b[0]}</div>`).join('')}</div></div>
${catRows ? `<div class="card"><h2>${t('byCat')}</h2>${catRows}</div>` : ''}${top ? `<div class="card"><h2>${t('top5')}</h2>${top}</div>` : ''}
<div class="card"><h2>${t('insights')}</h2><div class="row" style="margin-top:8px;align-items:flex-end"><img class="em wig" src="assets/emet-insights-shirt.png" alt="" style="height:120px"><div class="bub"><b>${esc(emetText(good ? 'insGood' : 'insBad', { name }))}</b>${lines.map(x => `<div style="margin-top:6px">• ${esc(x)}</div>`).join('')}</div></div></div>
<button class="btn" style="background:var(--c2);color:var(--tx)" data-a="rCsv">${t('exportT')}</button>` : `<div class="card mu">${t('noData')}</div>`}`;
}
reg('report', report);
A.rMode = b => { R.mode = b.dataset.v; draw(); }; A.rCmp = b => { R.cmp = +b.dataset.v; draw(); };
A.rNav = b => { const d = +b.dataset.d; if (R.mode == 'month') R.m = shiftM(R.m, d); else R.y += d; draw(); };
A.rDate = e => { R[e.dataset.k] = e.value || today(); draw(); };
A.rCsv = () => { const [f, to] = rng(); exportCSV(S.all('Transactions').filter(x => x.date >= f && x.date <= to), `emet-pocket-${f}_${to}.csv`); };

export async function exportCSV(txs, name) {
  const l = getLang(), q = v => typeof v == 'number' ? v : `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['date', 'type', 'category', 'account', 'to_account', 'amount', 'note'], ...[...txs].sort((a, b) => a.date < b.date ? -1 : 1).map(x => [x.date, x.type, x.category_id ? E.catName(S.get('Categories', x.category_id), l) : '', (S.get('Accounts', x.account_id) || {}).name || '', (S.get('Accounts', x.to_account_id) || {}).name || '', x.amount, x.note || ''])];
  const file = new File(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\n')], name, { type: 'text/csv' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name == 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
