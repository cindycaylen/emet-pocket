// Emet Pocket - ui-plan.js : Plan (budget, savings goal, tagihan/langganan/cicilan/utang, transaksi rutin)
import { t, addStrings, getLang } from './i18n.js';
import * as S from './store.js';
import { reg, A, openSheet, closeSheet, toast, $ } from './ui-core.js';
import * as E from './emet.js';
import { rp, esc, today, ym, dim, fmtDate } from './util.js';

addStrings({
  budget: ['Monthly budget', 'Budget bulanan'], setBudget: ['Set budget', 'Atur budget'], copyBud: ['Copy from last month', 'Salin dari bulan lalu'], copied: ['{n} budgets copied', '{n} budget disalin'], nothingCopy: ['Nothing to copy', 'Tidak ada yang disalin'],
  goals: ['Savings goals', 'Target tabungan'], newGoal: ['New goal', 'Goal baru'], editGoal: ['Edit goal', 'Ubah goal'], target: ['Target', 'Target'], deadline: ['Deadline (required)', 'Deadline (wajib)'], place: ['Where it is saved (account or free text)', 'Disimpan di mana (akun atau teks bebas)'],
  perMonth: ['Save per month', 'Setor per bulan'], alreadySaved: ['Already saved so far', 'Sudah terkumpul sampai sekarang'], collected: ['Saved', 'Terkumpul'], depAsk: ['How much did you save?', 'Berapa yang kamu setor?'], needGoal: ['Fill in name, target and deadline', 'Isi nama, target, dan deadline'],
  bills: ['Bills & installments', 'Tagihan & cicilan'], newBill: ['New bill', 'Tagihan baru'], editBill: ['Edit bill', 'Ubah tagihan'], bill: ['Bill', 'Tagihan'], subscription: ['Subscription', 'Langganan'], installment: ['Installment', 'Cicilan'], debt: ['Debt', 'Utang'],
  monthly: ['Monthly', 'Bulanan'], yearly: ['Yearly', 'Tahunan'], due: ['Due', 'Jatuh tempo'], overdue: ['overdue', 'telat bayar'], markPaid: ['Mark paid', 'Sudah bayar'], paidAsk: ['Which account paid it?', 'Dibayar dari akun mana?'], left: ['{n} left', 'sisa {n}'],
  totalM: ['Total months (installment/debt)', 'Total bulan (cicilan/utang)'], paidM: ['Months already paid', 'Bulan sudah dibayar'], remDays: ['Remind me this many days before', 'Ingatkan berapa hari sebelumnya'], category: ['Category', 'Kategori'],
  recurring: ['Recurring transactions', 'Transaksi rutin'], newRec: ['New recurring', 'Rutin baru'], editRec: ['Edit recurring', 'Ubah rutin'], dayOfM: ['Day of month (1-31)', 'Tanggal tiap bulan (1-31)'], active: ['Active', 'Aktif'], off: ['Off', 'Mati'],
  recAsk: ['Record now?', 'Catat sekarang?'], recDo: ['Record', 'Catat'], recSkip: ['Skip', 'Lewati'], day: ['day', 'tgl'], nothing: ['Nothing here yet', 'Belum ada'], amount: ['Amount', 'Jumlah'], delIt: ['Delete this?', 'Hapus ini?']
});
const pad = n => (n < 10 ? '0' : '') + n, num = v => +String(v).replace(/\D/g, '') || 0;
const lastG = v => { let g; try { g = [...new Intl.Segmenter().segment(v)].map(s => s.segment); } catch (e) { g = [...v]; } return g.pop(); };
const head = x => `<div class="row sp"><h2>${x}</h2><button class="chip" data-a="close">✕</button></div>`;
const sec = (title, body, btn) => `<div class="card"><div class="row sp"><h2>${title}</h2>${btn || ''}</div><div style="margin-top:6px">${body}</div></div>`;
const accL = () => E.accounts().map(a => [a.id, esc(a.emoji) + ' ' + esc(a.name)]);
let YES; const ask = (m, fn) => { YES = fn; openSheet(`${head(esc(m))}<button class="btn d" data-a="yes2">${t('del')}</button><button class="btn" style="background:var(--c2);color:var(--tx)" data-a="close">${t('cancel')}</button>`); };
A.yes2 = () => YES && YES();

// ---- Pembantu form: ST[objek][kunci], dirender ulang lewat RN[objek] ----
const ST = {}, RN = {};
const fi = (o, k, ph, x = {}) => `<input ${x.type ? `type="${x.type}"` : ''} ${x.n ? 'inputmode="numeric" data-n="1"' : ''} placeholder="${ph}" value="${esc(ST[o][k] || '')}" data-i="pset" data-o="${o}" data-k="${k}">`;
const fc = (o, k, list) => `<div class="chips">${list.map(([v, x]) => `<button class="chip ${ST[o][k] == v ? 'on' : ''}" data-a="pchip" data-o="${o}" data-k="${k}" data-v="${v}">${x}</button>`).join('')}</div>`;
A.pset = e => { const d = e.dataset; ST[d.o][d.k] = d.n ? num(e.value) : e.value; };
A.pchip = b => { const d = b.dataset; ST[d.o][d.k] = d.v; RN[d.o](); };
const L = k => [k, t(k)];

// ================= Budget =================
const bid = (c, m) => `bud-${c}-${m}`, prevM = m => { const [y, n] = m.split('-').map(Number); return n == 1 ? `${y - 1}-12` : `${y}-${pad(n - 1)}`; };
function budgetCard() {
  const l = getLang(), mk = ym(), sp = {};
  S.all('Transactions').forEach(x => { if (x.type == 'expense' && x.date && x.date.startsWith(mk)) sp[x.category_id] = (sp[x.category_id] || 0) + x.amount; });
  const rows = E.cats().filter(c => c.type == 'expense').map(c => {
    const b = S.get('Budgets', bid(c.id, mk)), has = b && !b.deleted && b.amount > 0, s = sp[c.id] || 0, p = has ? Math.round(s / b.amount * 100) : 0;
    return `<div class="tx tap" data-a="editBud" data-cat="${c.id}"><div class="row sp"><b>${esc(c.emoji)} ${esc(E.catName(c, l))}</b>${has ? `<span class="mu">${rp(s, l)} / ${rp(b.amount, l)}</span>` : `<span class="mu">${t('setBudget')}</span>`}</div>
${has ? `<div class="bar"><i style="width:${Math.min(100, p)}%;background:${p > 100 ? 'var(--ex)' : p > 60 ? 'var(--yl)' : 'var(--in)'}"></i></div><div class="mu" style="margin-top:4px">${p}%</div>` : ''}</div>`;
  }).join('');
  return sec(t('budget'), rows + `<button class="btn" style="background:var(--c2);color:var(--tx)" data-a="copyBud">${t('copyBud')}</button>`);
}
A.copyBud = async () => {
  const mk = ym(), pm = prevM(mk); let n = 0;
  for (const b of S.all('Budgets').filter(b => b.month == pm)) { const c = S.get('Budgets', bid(b.category_id, mk)); if (!c || c.deleted) { await S.save('Budgets', { id: bid(b.category_id, mk), category_id: b.category_id, month: mk, amount: b.amount, deleted: 0 }); n++; } }
  toast(n ? t('copied', { n }) : t('nothingCopy'), n ? 'ok' : '');
};
A.editBud = b => { const c = S.get('Categories', b.dataset.cat), x = S.get('Budgets', bid(c.id, ym())); ST.BG = { cat: c.id, amount: x && !x.deleted ? x.amount : 0 }; RN.BG(); };
RN.BG = () => { const c = S.get('Categories', ST.BG.cat), has = S.get('Budgets', bid(ST.BG.cat, ym())); openSheet(`${head(esc(c.emoji + ' ' + E.catName(c, getLang())))}${fi('BG', 'amount', 'Rp 0', { n: 1 })}<button class="btn" data-a="saveBud">${t('save')}</button>${has && !has.deleted ? `<button class="btn d" data-a="delBud">${t('del')}</button>` : ''}`); };
A.saveBud = async () => { if (!ST.BG.amount) return toast(t('needAmt'), 'err'); await S.save('Budgets', { id: bid(ST.BG.cat, ym()), category_id: ST.BG.cat, month: ym(), amount: ST.BG.amount, deleted: 0 }); closeSheet(); toast(t('saved'), 'ok'); };
A.delBud = async () => { await S.del('Budgets', bid(ST.BG.cat, ym())); closeSheet(); };

// ================= Goals =================
function goalsCard() {
  const l = getLang(), now = E.goalReminders(), rows = S.all('Goals').map(g => {
    const s = E.goalStat(g), p = Math.min(100, Math.round(s.got / (g.target || 1) * 100));
    return `<div class="tx"><div class="row sp tap" data-a="editGoal" data-id="${g.id}"><b>${esc(g.emoji)} ${esc(g.name)}</b><span class="mu">${fmtDate(g.deadline, l)}</span></div>
<div class="bar"><i style="width:${p}%;background:var(--sv)"></i></div><div class="mu" style="margin-top:4px">${t('collected')} ${rp(s.got, l)} / ${rp(g.target, l)} · ${p}%${g.place ? ' · 📍 ' + esc((S.get('Accounts', g.place) || { name: g.place }).name) : ''}</div>
${s.need > 0 ? `<div style="margin-top:6px"><b>${t('perMonth')}: ${rp(s.need, l)}</b></div><button class="chip on" style="margin-top:8px" data-a="doneSave" data-id="${g.id}">${t('doneYa')}</button>` : ''}</div>`;
  }).join('');
  return sec(t('goals'), rows || `<div class="mu">${t('nothing')}</div>`, `<button class="chip" data-a="newGoal">＋</button>`);
}
A.newGoal = () => { ST.G = { id: null, emoji: '🎯', name: '', target: 0, start_amount: 0, deadline: '', place: '' }; RN.G(); };
A.editGoal = b => { const g = S.get('Goals', b.dataset.id); ST.G = { id: g.id, emoji: g.emoji, name: g.name, target: g.target, start_amount: g.start_amount || 0, deadline: g.deadline, place: g.place || '' }; RN.G(); };
RN.G = () => openSheet(`${head(ST.G.id ? t('editGoal') : t('newGoal'))}${fi('G', 'emoji', 'Emoji')}${fi('G', 'name', t('name'))}${fi('G', 'target', 'Rp ' + t('target'), { n: 1 })}<div class="mu" style="margin-top:8px">${t('alreadySaved')}</div>${fi('G', 'start_amount', 'Rp 0', { n: 1 })}<div class="mu" style="margin-top:8px">${t('deadline')}</div>${fi('G', 'deadline', '', { type: 'date' })}
<div class="mu" style="margin-top:8px">📍 ${t('place')}</div>${fi('G', 'place', 'Bibit, Bareksa, Bank Jago…')}${fc('G', 'place', E.accounts().map(a => [a.id, esc(a.name)]))}
<button class="btn" data-a="saveGoal">${t('save')}</button>${ST.G.id ? `<button class="btn d" data-a="delGoal">${t('del')}</button>` : ''}`);
A.saveGoal = async () => {
  const g = ST.G; if (!g.name.trim() || !g.target || !g.deadline) return toast(t('needGoal'), 'err');
  await S.save('Goals', { id: g.id, name: g.name.trim(), emoji: lastG(g.emoji) || '🎯', target: g.target, start_amount: g.start_amount || 0, deadline: g.deadline, place: g.place.trim() }); closeSheet(); toast(t('saved'), 'ok');
};
A.delGoal = () => ask(t('delIt'), async () => { await S.del('Goals', ST.G.id); closeSheet(); toast(t('deleted')); });
A.doneSave = b => { const g = S.get('Goals', b.dataset.id); ST.D = { goal: g.id, amount: E.goalStat(g).need, account_id: (E.accounts()[0] || {}).id || '' }; RN.D(); };
RN.D = () => { const g = S.get('Goals', ST.D.goal); openSheet(`${head(esc(g.emoji + ' ' + g.name))}<div class="mu">${t('depAsk')}</div>${fi('D', 'amount', 'Rp 0', { n: 1 })}<div class="mu" style="margin-top:8px">${t('from')}</div>${fc('D', 'account_id', accL())}<button class="btn" data-a="saveDep">${t('doneYa')}</button>`); };
A.saveDep = async () => { const d = ST.D; if (!d.amount) return toast(t('needAmt'), 'err'); await S.save('GoalDeposits', { goal_id: d.goal, date: today(), amount: d.amount, account_id: d.account_id }); closeSheet(); toast(t('saved'), 'ok'); };

// ================= Bills =================
const nextDue = (d, day, f) => { let y = +d.slice(0, 4), m = +d.slice(5, 7) + (f == 'yearly' ? 12 : 1); y += Math.floor((m - 1) / 12); m = (m - 1) % 12 + 1; return `${y}-${pad(m)}-${pad(Math.min(day || +d.slice(8), dim(y, m)))}`; };
function billsCard() {
  const l = getLang(), td = today(), rows = S.all('Bills').sort((a, b) => (a.next_due || '9') < (b.next_due || '9') ? -1 : 1).map(b => {
    const late = b.next_due && b.next_due < td, fin = b.total_months && +b.paid_months >= +b.total_months, left = b.total_months ? ` · ${b.paid_months || 0}/${b.total_months} (${t('left', { n: b.total_months - (b.paid_months || 0) })})` : '';
    return `<div class="tx"><div class="row sp tap" data-a="editBill" data-id="${b.id}"><div class="row"><div class="ic">${esc(b.emoji || '🧾')}</div><div><b class="${late ? 'dn' : ''}">${esc(b.name)}</b><div class="mu">${t(b.kind)} · ${b.next_due ? t('due') + ' ' + fmtDate(b.next_due, l) : '✓'}${left}</div></div></div><b class="n">${rp(b.amount, l)}</b></div>
<div style="margin-top:6px">${late ? `<span class="pill" style="background:var(--ex);color:#fff">${t('overdue')}</span>` : ''}${fin || !b.next_due ? '' : `<button class="chip" data-a="payB" data-id="${b.id}">${t('markPaid')}</button>`}</div></div>`;
  }).join('');
  return sec(t('bills'), rows || `<div class="mu">${t('nothing')}</div>`, `<button class="chip" data-a="newBill">＋</button>`);
}
const catL = ty => E.cats().filter(c => c.type == ty).map(c => [c.id, esc(c.emoji) + ' ' + esc(E.catName(c, getLang()))]);
A.newBill = () => { ST.B = { id: null, emoji: '🧾', name: '', kind: 'bill', amount: 0, category_id: (E.cats().find(c => c.type == 'expense') || {}).id || '', account_id: (E.accounts()[0] || {}).id || '', next_due: today(), frequency: 'monthly', total_months: 0, paid_months: 0, reminder_days: 3 }; RN.B(); };
A.editBill = b => { const x = S.get('Bills', b.dataset.id); ST.B = { id: x.id, emoji: x.emoji, name: x.name, kind: x.kind, amount: x.amount, category_id: x.category_id, account_id: x.account_id, next_due: x.next_due, frequency: x.frequency || 'monthly', total_months: x.total_months || 0, paid_months: x.paid_months || 0, reminder_days: x.reminder_days == null || x.reminder_days === '' ? 3 : x.reminder_days }; RN.B(); };
RN.B = () => { const inst = ST.B.kind == 'installment' || ST.B.kind == 'debt'; openSheet(`${head(ST.B.id ? t('editBill') : t('newBill'))}${fi('B', 'emoji', 'Emoji')}${fi('B', 'name', t('name'))}${fc('B', 'kind', ['bill', 'subscription', 'installment', 'debt'].map(L))}${fi('B', 'amount', 'Rp ' + t('amount'), { n: 1 })}
<div class="mu">${t('category')}</div>${fc('B', 'category_id', catL('expense'))}<div class="mu">${t('account')}</div>${fc('B', 'account_id', accL())}<div class="mu">${t('due')}</div>${fi('B', 'next_due', '', { type: 'date' })}${fc('B', 'frequency', ['monthly', 'yearly'].map(L))}
${inst ? `<div class="mu">${t('totalM')}</div>${fi('B', 'total_months', '12', { n: 1 })}<div class="mu">${t('paidM')}</div>${fi('B', 'paid_months', '0', { n: 1 })}` : ''}<div class="mu" style="margin-top:8px">${t('remDays')}</div>${fi('B', 'reminder_days', '3', { n: 1 })}
<button class="btn" data-a="saveBill">${t('save')}</button>${ST.B.id ? `<button class="btn d" data-a="delBill">${t('del')}</button>` : ''}`); };
A.saveBill = async () => {
  const b = ST.B, inst = b.kind == 'installment' || b.kind == 'debt'; if (!b.name.trim() || !b.amount || !b.next_due) return toast(t('needAmt'), 'err');
  await S.save('Bills', { id: b.id, name: b.name.trim(), emoji: lastG(b.emoji) || '🧾', kind: b.kind, amount: b.amount, category_id: b.category_id, account_id: b.account_id, due_day: +b.next_due.slice(8), frequency: b.frequency, total_months: inst ? b.total_months : '', paid_months: inst ? b.paid_months : '', next_due: b.next_due, reminder_days: b.reminder_days });
  closeSheet(); toast(t('saved'), 'ok');
};
A.delBill = () => ask(t('delIt'), async () => { await S.del('Bills', ST.B.id); closeSheet(); toast(t('deleted')); });
A.payB = b => { const x = S.get('Bills', b.dataset.id); ST.P = { id: x.id, amount: x.amount, acc: x.account_id || (E.accounts()[0] || {}).id || '' }; RN.P(); };
RN.P = () => { const b = S.get('Bills', ST.P.id); openSheet(`${head(esc(b.emoji + ' ' + b.name))}${fi('P', 'amount', 'Rp 0', { n: 1 })}<div class="mu" style="margin-top:8px">${t('paidAsk')}</div>${fc('P', 'acc', accL())}<button class="btn" data-a="savePay">${t('markPaid')}</button>`); };
A.savePay = async () => {
  const p = ST.P, b = S.get('Bills', p.id); if (!p.amount || !p.acc) return toast(t('needAmt'), 'err');
  const paid = (+b.paid_months || 0) + 1, fin = b.total_months && paid >= +b.total_months;
  await S.save('Transactions', { type: 'expense', amount: p.amount, category_id: b.category_id, account_id: p.acc, to_account_id: '', date: today(), note: b.name });
  await S.save('Bills', { id: b.id, paid_months: b.total_months ? paid : b.paid_months, last_paid_date: today(), next_due: fin ? '' : nextDue(b.next_due, b.due_day, b.frequency) });
  closeSheet(); toast(t('saved'), 'ok');
};

// ================= Transaksi rutin =================
function recCard() {
  const l = getLang(), rows = S.all('Recurring').map(r => `<div class="tx row sp tap" style="${+r.active ? '' : 'opacity:.5'}" data-a="editRec" data-id="${r.id}"><div><b>${esc(r.name)}</b><div class="mu">${t(r.type)} · ${t('day')} ${r.day}</div></div><b class="n ${r.type == 'income' ? 'up' : 'dn'}">${r.type == 'income' ? '+' : '-'}${rp(r.amount, l)}</b></div>`).join('');
  return sec(t('recurring'), rows || `<div class="mu">${t('nothing')}</div>`, `<button class="chip" data-a="newRec">＋</button>`);
}
A.newRec = () => { ST.R = { id: null, name: '', type: 'expense', amount: 0, category_id: '', account_id: (E.accounts()[0] || {}).id || '', day: 1, active: 1 }; RN.R(); };
A.editRec = b => { const r = S.get('Recurring', b.dataset.id); ST.R = { id: r.id, name: r.name, type: r.type, amount: r.amount, category_id: r.category_id, account_id: r.account_id, day: r.day, active: +r.active }; RN.R(); };
RN.R = () => { const r = ST.R, cl = catL(r.type); if (!cl.find(c => c[0] == r.category_id)) r.category_id = cl[0] ? cl[0][0] : '';
  openSheet(`${head(r.id ? t('editRec') : t('newRec'))}${fi('R', 'name', t('name'))}${fc('R', 'type', ['expense', 'income'].map(L))}${fi('R', 'amount', 'Rp ' + t('amount'), { n: 1 })}<div class="mu">${t('category')}</div>${fc('R', 'category_id', cl)}<div class="mu">${t('account')}</div>${fc('R', 'account_id', accL())}
<div class="mu">${t('dayOfM')}</div>${fi('R', 'day', '1', { n: 1 })}${fc('R', 'active', [[1, t('active')], [0, t('off')]])}<button class="btn" data-a="saveRec">${t('save')}</button>${r.id ? `<button class="btn d" data-a="delRec">${t('del')}</button>` : ''}`); };
A.saveRec = async () => {
  const r = ST.R; if (!r.name.trim() || !r.amount || r.day < 1 || r.day > 31) return toast(t('needAmt'), 'err');
  await S.save('Recurring', { id: r.id, name: r.name.trim(), type: r.type, amount: r.amount, category_id: r.category_id, account_id: r.account_id, day: r.day, frequency: 'monthly', active: +r.active }); closeSheet(); toast(t('saved'), 'ok');
};
A.delRec = () => ask(t('delIt'), async () => { await S.del('Recurring', ST.R.id); closeSheet(); toast(t('deleted')); });

// Usulan "Catat sekarang?" saat app dibuka dan transaksi rutin sudah jatuh tempo
const skipKey = r => `${r.id}-${ym()}`, skipped = () => { try { return JSON.parse(localStorage.getItem('ep_skip') || '[]'); } catch (e) { return []; } };
const txId = r => `rec-${r.id}-${ym()}`, dateOf = r => `${ym()}-${pad(Math.min(+r.day, dim(+ym().slice(0, 4), +ym().slice(5))))}`;
const dueRec = () => S.all('Recurring').filter(r => +r.active && !S.get('Transactions', txId(r)) && !skipped().includes(skipKey(r)) && dateOf(r) <= today());
function recSheet() {
  const l = getLang(), d = dueRec(); if (!d.length) return closeSheet();
  openSheet(`${head(t('recAsk'))}${d.map(r => `<div class="tx row sp"><div><b>${esc(r.name)}</b><div class="mu">${r.type == 'income' ? '+' : '-'}${rp(r.amount, l)}</div></div><div><button class="chip on" data-a="recDo" data-id="${r.id}">${t('recDo')}</button><button class="chip" data-a="recSkip" data-id="${r.id}">${t('recSkip')}</button></div></div>`).join('')}`);
}
A.recDo = async b => { const r = S.get('Recurring', b.dataset.id); await S.save('Transactions', { id: txId(r), type: r.type, amount: r.amount, category_id: r.category_id, account_id: r.account_id, to_account_id: '', date: dateOf(r), note: r.name }); recSheet(); };
A.recSkip = b => { localStorage.setItem('ep_skip', JSON.stringify([...skipped(), skipKey(S.get('Recurring', b.dataset.id))])); recSheet(); };
let asked = false;
const tryRec = () => { if (asked || !S.all('Recurring').length || $('sh').classList.contains('on') || !dueRec().length) return; asked = true; recSheet(); };
setTimeout(tryRec, 2500); window.addEventListener('ep:sync', () => { if (S.status().status == 'idle') setTimeout(tryRec, 500); });

reg('plan', () => `<h1>${t('plan')}</h1>${budgetCard()}${goalsCard()}${billsCard()}${recCard()}`);
