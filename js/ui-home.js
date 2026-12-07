// Emet Pocket - ui-home.js : layar Home
import { t, addStrings, getLang, emetText } from './i18n.js';
import * as S from './store.js';
import { reg, st } from './ui-core.js';
import * as E from './emet.js';
import { rp, esc, ordinal, fmtDate } from './util.js';

addStrings({
  totalBal: ['Total balance', 'Total saldo'], netWorth: ['Net worth', 'Net worth'], incomeL: ['Income', 'Pemasukan'], expenseL: ['Expense', 'Pengeluaran'],
  savedL: ['Saved', 'Tabungan'], days: ['days', 'hari'], recent: ['Recent', 'Terbaru'], seeAll: ['See all', 'Lihat semua'],
  overdueBill: ['Overdue bill', 'Tagihan telat'], emetRem: ['Emet reminder', 'Pengingat Emet'], doneYa: ['Done ya Emet', 'Udah nabung Met'],
  dueIn: ['due in {d} days', 'jatuh tempo {d} hari lagi'], dueToday: ['due today', 'jatuh tempo hari ini'],
  noAcc: ['Add your first account to start', 'Tambah akun pertama untuk mulai'], noTx: ['No transactions yet. Tap + to add one.', 'Belum ada transaksi. Ketuk + untuk menambah.']
});
const CFO = { good: 'happy', warn: 'warning', bad: 'over-budget' };
let memo = {};   // teks Emet tetap sama selama kamu di satu layar, dan ganti varian saat Home dibuka lagi
const pick = (k, kind, v) => { const key = st.v + k; if (!memo[key]) { memo = { [key]: emetText(kind, v) }; } return memo[key]; };

function home() {
  const l = getLang(), name = S.setting('name'), accs = E.accounts(), tot = accs.reduce((s, a) => s + a.bal, 0), debt = E.debt(), m = E.month(), sk = E.streak(), mo = E.mood();
  const cat = mo.cat ? E.catName(mo.cat, l) : '';
  const cfo = pick('cfo' + mo.mood + l, mo.mood, { name, category: cat, pct: mo.pct, days: mo.days, date: l == 'en' ? ordinal(mo.date, l) : mo.date });
  const bills = E.overdue().map(b => `<div class="tile ex" style="margin-top:12px"><b>⚠️ ${t('overdueBill')}</b><div style="margin:6px 0 4px">${esc(emetText('billLate', { name, bill: b.name, amount: rp(b.amount, l), date: fmtDate(b.next_due, l) }))}</div></div>`).join('');
  const rems = E.goalReminders().map(x => `<div class="tile yl" style="margin-top:12px"><b>⏰ ${t('emetRem')}</b><div style="margin:6px 0 10px">${esc(emetText('saveRem', { name, goal: x.g.emoji + ' ' + x.g.name, amount: rp(x.need, l) }))}</div><button class="chip on" style="background:#0B0B14;border-color:#0B0B14" data-a="doneSave" data-id="${x.g.id}">${t('doneYa')}</button></div>`).join('');
  const soon = S.all('Bills').filter(b => b.next_due && E.dueSoon(b) >= 0).map(b => { const d = E.dueSoon(b); return `<span class="pill" style="background:var(--c2)">${esc(b.emoji || '🧾')} ${esc(b.name)} · ${d ? t('dueIn', { d }) : t('dueToday')}</span>`; }).join('');
  const txs = S.all('Transactions').sort((a, b) => (b.date + b.created_at < a.date + a.created_at ? -1 : 1)).slice(0, 5).map(x => {
    const c = S.get('Categories', x.category_id), tr = x.type == 'transfer', sign = x.type == 'income' ? '+' : tr ? '' : '-';
    return `<div class="tx row sp tap" data-a="editTx" data-id="${x.id}"><div class="row"><div class="ic">${tr ? '🔁' : esc(c ? c.emoji : '❓')}</div><div><b>${esc(x.note || (tr ? t('transfer') : E.catName(c, l)))}</b><div class="mu">${tr ? t('transfer') : esc(E.catName(c, l))}</div></div></div><b class="n ${x.type == 'income' ? 'up' : tr ? '' : 'dn'}">${sign}${rp(x.amount, l)}</b></div>`;
  }).join('');
  return `<div class="row sp"><div><div class="mu">${esc(emetText('greet', { name }))}</div><h1>Emet Pocket</h1></div></div>
<div class="tile pr hero"><img class="em" src="assets/emet-bitcoin-hero-splash-icon.png" alt=""><small style="color:#fff">${t('totalBal')}</small><div class="n">${rp(tot, l)}</div><span class="pill">${t('netWorth')} ${rp(tot - debt, l)}</span></div>
<div class="row" style="margin-top:14px;align-items:flex-end"><img class="em mv-${mo.mood}" src="assets/emet-cfo-${CFO[mo.mood]}.png" alt="" style="height:110px"><div class="bub"><b>Emet the CFO</b><br>${esc(cfo)}</div></div>
${bills}${rems}${soon ? `<div style="margin-top:12px">${soon}</div>` : ''}
<div class="grid"><div class="tile in"><small>▲ ${t('incomeL')}</small><div class="n">${rp(m.inc, l)}</div></div><div class="tile ex"><small>▼ ${t('expenseL')}</small><div class="n">${rp(m.exp, l)}</div></div>
<div class="tile sv"><small>🏦 ${t('savedL')}</small><div class="n">${rp(m.saved, l)}</div></div>${sk == null ? '' : `<div class="tile yl"><small>🔥 Streak</small><div class="n">${sk} ${t('days')}</div></div>`}</div>
${accs.length ? `<div class="hs">${accs.map(a => `<div><div style="font-size:26px">${esc(a.emoji)}</div><div class="mu" style="margin-top:6px">${esc(a.name)}</div><h3>${rp(a.bal, l)}</h3></div>`).join('')}</div>`
    : `<div class="card tap" data-a="go" data-t="accounts"><b>${t('noAcc')}</b></div>`}
<div class="card"><div class="row sp"><h2>${t('recent')}</h2><button class="chip" data-a="go" data-t="history">${t('seeAll')}</button></div><div style="margin-top:6px">${txs || `<div class="mu" style="padding:12px 0">${t('noTx')}</div>`}</div></div>`;
}
reg('home', home);
