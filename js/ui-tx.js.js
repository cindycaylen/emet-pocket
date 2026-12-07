// Emet Pocket - ui-tx.js : tambah/ubah transaksi, History, Categories, Accounts
import { t, addStrings, getLang } from './i18n.js';
import * as S from './store.js';
import { reg, A, go, draw, openSheet, closeSheet, toast, $ } from './ui-core.js';
import * as E from './emet.js';
import { rp, esc, today, fmtDate } from './util.js';

addStrings({
  editTx: ['Edit transaction', 'Ubah transaksi'], newB: ['New', 'Baru'], note: ['Note', 'Catatan'], account: ['Account', 'Akun'], from: ['From', 'Dari'], to: ['To', 'Ke'],
  needAmt: ['Enter an amount', 'Isi jumlahnya dulu'], needAcc: ['Add an account first', 'Tambah akun dulu'], sameAcc: ['Pick two different accounts', 'Pilih dua akun yang berbeda'],
  delAsk: ['Delete this transaction?', 'Hapus transaksi ini?'], yes: ['Yes, delete', 'Ya, hapus'], history: ['History', 'Riwayat'], search: ['Search notes or categories', 'Cari catatan atau kategori'],
  filter: ['Filter', 'Filter'], clear: ['Clear', 'Reset'], allCat: ['All categories', 'Semua kategori'], allAcc: ['All accounts', 'Semua akun'], allType: ['All types', 'Semua tipe'],
  dFrom: ['From date', 'Dari tanggal'], dTo: ['To date', 'Sampai tanggal'], more: ['Show more', 'Tampilkan lagi'], empty: ['Nothing found', 'Tidak ada yang cocok'],
  categories: ['Categories', 'Kategori'], newCat: ['New category', 'Kategori baru'], editCat: ['Edit category', 'Ubah kategori'], nameEn: ['Name (English)', 'Nama (Inggris)'], nameId: ['Name (Indonesian)', 'Nama (Indonesia)'],
  emojiPh: ['Type any emoji with your keyboard', 'Ketik emoji dari keyboard kamu'], archived: ['Archived', 'Diarsipkan'], restore: ['Restore', 'Pulihkan'],
  archiveCat: ['Delete category', 'Hapus kategori'], archiveCatAsk: ['This category is hidden from lists. Past transactions keep it.', 'Kategori ini disembunyikan dari daftar. Transaksi lama tetap memakainya.'],
  accounts: ['Accounts', 'Akun'], newAcc: ['New account', 'Akun baru'], editAcc: ['Edit account', 'Ubah akun'], accName: ['Account name', 'Nama akun'],
  bank: ['Bank', 'Bank'], ewallet: ['E-wallet', 'E-wallet'], cash: ['Cash', 'Tunai'], investment: ['Investment', 'Investasi'],
  openBal: ['Starting balance', 'Saldo awal'], curVal: ['Current value', 'Nilai terkini'], updVal: ['Update value', 'Perbarui nilai'], valHist: ['Value history', 'Riwayat nilai'],
  archiveAcc: ['Archive account', 'Arsipkan akun'], archiveAccAsk: ['Archive this account? Its history stays.', 'Arsipkan akun ini? Riwayatnya tetap ada.'], name: ['Name', 'Nama'], needName: ['Enter a name', 'Isi namanya dulu']
});
const lastG = v => { let g; try { g = [...new Intl.Segmenter().segment(v)].map(s => s.segment); } catch (e) { g = [...v]; } return g.pop(); };
const num = v => +String(v).replace(/\D/g, '') || 0;
const head = (title) => `<div class="row sp"><h2>${title}</h2><button class="chip" data-a="close">✕</button></div>`;
let YES; const ask = (msg, fn) => { YES = fn; openSheet(`${head(esc(msg))}<button class="btn d" data-a="yes">${t('yes')}</button><button class="btn" style="background:var(--c2);color:var(--tx)" data-a="close">${t('cancel')}</button>`); };
A.yes = () => YES && YES();

// ================= Tambah / ubah transaksi =================
let F;
function openTx(id) {
  const x = id && S.get('Transactions', id);
  F = x ? { id: x.id, type: x.type, amount: x.amount, cat: x.category_id, acc: x.account_id, to: x.to_account_id, date: x.date, note: x.note || '' }
    : { type: 'expense', amount: 0, cat: '', acc: (E.accounts()[0] || {}).id || '', to: '', date: today(), note: '' };
  if (!F.acc) { toast(t('needAcc'), 'err'); return go('accounts'); }
  renderTx();
}
function renderTx() {
  const l = getLang(), isT = F.type == 'transfer', ac = E.accounts(), cc = isT ? [] : E.cats().filter(c => c.type == F.type);
  if (!isT && !cc.find(c => c.id == F.cat)) F.cat = cc[0] ? cc[0].id : '';
  if (isT && (!F.to || F.to == F.acc)) F.to = (ac.find(a => a.id != F.acc) || {}).id || '';
  const chips = (list, key, cur) => list.map(a => `<button class="chip ${a.id == cur ? 'on' : ''}" data-a="${key}" data-v="${a.id}">${esc(a.emoji)} ${esc(a.name)}</button>`).join('');
  openSheet(`${head(F.id ? t('editTx') : t('addTx'))}
<div class="seg">${['expense', 'income', 'transfer'].map(k => `<button class="${F.type == k ? 'on' : ''}" data-a="fType" data-v="${k}">${t(k)}</button>`).join('')}</div>
<input class="amt" inputmode="numeric" placeholder="Rp 0" value="${F.amount || ''}" data-i="fAmt">
${isT ? '' : `<div class="chips">${cc.map(c => `<button class="chip ${c.id == F.cat ? 'on' : ''}" data-a="fCat" data-v="${c.id}">${esc(c.emoji)} ${esc(E.catName(c, l))}</button>`).join('')}<button class="chip" data-a="fNewCat">＋ ${t('newB')}</button></div>`}
<div class="mu">${isT ? t('from') : t('account')}</div><div class="chips">${chips(ac, 'fAcc', F.acc)}</div>
${isT ? `<div class="mu">${t('to')}</div><div class="chips">${chips(ac, 'fTo', F.to)}</div>` : ''}
<input type="date" value="${F.date}" data-i="fDate"><input placeholder="${t('note')}" value="${esc(F.note)}" data-i="fNote">
<button class="btn" data-a="saveTx">${t('save')}</button>${F.id ? `<button class="btn d" data-a="delTx">${t('del')}</button>` : ''}`);
}
A.add = () => openTx(); A.editTx = b => openTx(b.dataset.id);
A.fType = b => { F.type = b.dataset.v; F.cat = ''; renderTx(); };
A.fCat = b => { F.cat = b.dataset.v; renderTx(); }; A.fAcc = b => { F.acc = b.dataset.v; renderTx(); }; A.fTo = b => { F.to = b.dataset.v; renderTx(); };
A.fAmt = e => { F.amount = num(e.value); }; A.fDate = e => { F.date = e.value; }; A.fNote = e => { F.note = e.value; };
A.fNewCat = () => openCat(null, F.type, id => { F.cat = id; renderTx(); });
A.saveTx = async () => {
  const isT = F.type == 'transfer';
  if (!F.amount) return toast(t('needAmt'), 'err');
  if (isT && (!F.to || F.to == F.acc)) return toast(t('sameAcc'), 'err');
  await S.save('Transactions', { id: F.id, type: F.type, amount: F.amount, category_id: isT ? '' : F.cat, account_id: F.acc, to_account_id: isT ? F.to : '', date: F.date || today(), note: F.note.trim() });
  closeSheet(); toast(t('saved'), 'ok');
};
A.delTx = () => ask(t('delAsk'), async () => { await S.del('Transactions', F.id); closeSheet(); toast(t('deleted')); });

// ================= History =================
const H = { q: '', from: '', to: '', cat: '', acc: '', type: '', open: false, n: 100 };
const hasF = () => H.from || H.to || H.cat || H.acc || H.type;
function filtered() {
  const q = H.q.trim().toLowerCase();
  return S.all('Transactions').filter(x => {
    if (q) { const c = S.get('Categories', x.category_id); if (!`${x.note || ''} ${c ? c.name_en + ' ' + c.name_id : ''}`.toLowerCase().includes(q)) return false; }
    return (!H.from || x.date >= H.from) && (!H.to || x.date <= H.to) && (!H.cat || x.category_id == H.cat) && (!H.acc || x.account_id == H.acc || x.to_account_id == H.acc) && (!H.type || x.type == H.type);
  }).sort((a, b) => (b.date + (b.created_at || '') < a.date + (a.created_at || '') ? -1 : 1));
}
function histList() {
  const l = getLang(), all = filtered(), rows = all.slice(0, H.n).map(x => {
    const c = S.get('Categories', x.category_id), a = S.get('Accounts', x.account_id), tr = x.type == 'transfer';
    return `<div class="tx row sp tap" data-a="editTx" data-id="${x.id}"><div class="row"><div class="ic">${tr ? '🔁' : esc(c ? c.emoji : '❓')}</div><div><b>${esc(x.note || (tr ? t('transfer') : E.catName(c, l)))}</b><div class="mu">${esc(tr ? t('transfer') : E.catName(c, l))} · ${fmtDate(x.date, l)}${a ? ' · ' + esc(a.name) : ''}</div></div></div><b class="n ${x.type == 'income' ? 'up' : tr ? '' : 'dn'}">${x.type == 'income' ? '+' : tr ? '' : '-'}${rp(x.amount, l)}</b></div>`;
  }).join('');
  return (rows || `<div class="mu" style="padding:12px 0">${t('empty')}</div>`) + (all.length > H.n ? `<button class="btn" style="background:var(--c2);color:var(--tx)" data-a="more">${t('more')}</button>` : '');
}
function hist() {
  const l = getLang(), sel = (k, ph, opts) => `<select data-c="hf" data-k="${k}"><option value="">${ph}</option>${opts.map(o => `<option value="${o[0]}" ${H[k] == o[0] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  return `<div class="row"><button class="chip" data-a="go" data-t="home">‹</button><h1>${t('history')}</h1></div>
<input placeholder="${t('search')}" value="${esc(H.q)}" data-i="hq">
<div class="row" style="margin-top:8px"><button class="chip ${hasF() ? 'on' : ''}" data-a="hfOpen">${t('filter')}</button>${hasF() ? `<button class="chip" data-a="hfClear">${t('clear')}</button>` : ''}</div>
${H.open ? `<div class="card" style="padding:14px"><div class="dt"><div><div class="mu">${t('dFrom')}</div><input type="date" value="${H.from}" data-c="hf" data-k="from"></div><div><div class="mu">${t('dTo')}</div><input type="date" value="${H.to}" data-c="hf" data-k="to"></div></div>
${sel('cat', t('allCat'), S.all('Categories').map(c => [c.id, c.emoji + ' ' + E.catName(c, l)]))}${sel('acc', t('allAcc'), S.all('Accounts').map(a => [a.id, a.emoji + ' ' + a.name]))}${sel('type', t('allType'), ['expense', 'income', 'transfer'].map(k => [k, t(k)]))}</div>` : ''}
<div class="card" id="hl">${histList()}</div>`;
}
reg('history', hist);
A.hq = e => { H.q = e.value; H.n = 100; $('hl').innerHTML = histList(); };
A.hf = e => { H[e.dataset.k] = e.value; H.n = 100; draw(); };
A.hfOpen = () => { H.open = !H.open; draw(); };
A.hfClear = () => { Object.assign(H, { from: '', to: '', cat: '', acc: '', type: '' }); draw(); };
A.more = () => { H.n += 100; $('hl').innerHTML = histList(); };

// ================= Categories =================
const QE = ['🍜', '☕', '🛒', '🚗', '🏠', '📱', '🎬', '💊', '🎓', '🐶', '✈️', '🎁', '💰', '📈', '🧾', '👕'];
let C, CB;
function cats() {
  const l = getLang(), all = S.all('Categories'), row = c => `<div class="tx row sp tap" data-a="editCat" data-id="${c.id}"><div class="row"><div class="ic">${esc(c.emoji)}</div><b>${esc(E.catName(c, l))}</b></div><span class="mu">${t('edit')}</span></div>`;
  const arch = all.filter(c => +c.archived);
  return `<div class="row"><button class="chip" data-a="go" data-t="settings">‹</button><h1>${t('categories')}</h1></div>${['expense', 'income'].map(ty => `<h3 style="margin-top:18px">${t(ty)}</h3><div class="card" style="margin-top:8px">${E.cats().filter(c => c.type == ty).map(row).join('')}<button class="btn" style="background:var(--pr);color:#fff" data-a="newCat" data-ty="${ty}">＋ ${t('newCat')}</button></div>`).join('')}
${arch.length ? `<h3 style="margin-top:18px">${t('archived')}</h3><div class="card" style="margin-top:8px">${arch.map(c => `<div class="tx row sp" style="opacity:.6"><div class="row"><div class="ic">${esc(c.emoji)}</div><b>${esc(E.catName(c, l))}</b></div><button class="chip" data-a="restoreCat" data-id="${c.id}">${t('restore')}</button></div>`).join('')}</div>` : ''}`;
}
reg('cats', cats);
function openCat(id, type, cb) {
  const c = id && S.get('Categories', id); CB = cb;
  C = c ? { id, type: c.type, e: c.emoji, en: c.name_en || '', nid: c.name_id || '', sort: c.sort } : { id: null, type, e: '🙂', en: '', nid: '' };
  openSheet(`${head(id ? t('editCat') : t('newCat'))}<div style="text-align:center;font-size:64px;margin:10px" id="cp">${C.e}</div>
<input placeholder="${t('emojiPh')}" data-i="cEmoji"><div class="chips">${QE.map(e => `<button class="chip" data-a="cQuick" data-v="${e}">${e}</button>`).join('')}</div>
<input placeholder="${t('nameEn')}" value="${esc(C.en)}" data-i="cEn"><input placeholder="${t('nameId')}" value="${esc(C.nid)}" data-i="cId">
<button class="btn" data-a="saveCat">${t('save')}</button>${id ? `<button class="btn d" data-a="arcCat">${t('archiveCat')}</button>` : ''}`);
}
A.newCat = b => openCat(null, b.dataset.ty); A.editCat = b => openCat(b.dataset.id);
A.cEmoji = e => { C.e = lastG(e.value) || C.e; $('cp').textContent = C.e; }; A.cQuick = b => { C.e = b.dataset.v; $('cp').textContent = C.e; };
A.cEn = e => { C.en = e.value; }; A.cId = e => { C.nid = e.value; };
A.saveCat = async () => {
  const en = C.en.trim() || C.nid.trim(), nid = C.nid.trim() || C.en.trim();
  if (!en) return toast(t('needName'), 'err');
  const sort = C.sort != null ? C.sort : Math.max(0, ...S.all('Categories').map(c => +c.sort || 0)) + 1;
  const r = await S.save('Categories', { id: C.id, name_en: en, name_id: nid, emoji: C.e, type: C.type, sort, archived: 0 });
  if (CB) CB(r.id); else closeSheet(); toast(t('saved'), 'ok');
};
A.arcCat = () => ask(t('archiveCatAsk'), async () => { await S.save('Categories', { id: C.id, archived: 1 }); closeSheet(); toast(t('deleted')); });
A.restoreCat = b => S.save('Categories', { id: b.dataset.id, archived: 0 });

// ================= Accounts =================
const QA = ['🏦', '💳', '📱', '💵', '📈', '🐖', '💰', '🪙'], TYPES = ['bank', 'ewallet', 'cash', 'investment'];
let AC;
function accounts() {
  const l = getLang(), arch = S.all('Accounts').filter(a => +a.archived);
  return `<div class="row"><button class="chip" data-a="go" data-t="settings">‹</button><h1>${t('accounts')}</h1></div><div class="card">${E.accounts().map(a => `<div class="tx row sp tap" data-a="editAcc" data-id="${a.id}"><div class="row"><div class="ic">${esc(a.emoji)}</div><div><b>${esc(a.name)}</b><div class="mu">${t(a.type)}</div></div></div><b class="n">${rp(a.bal, l)}</b></div>`).join('')}
<button class="btn" style="background:var(--pr);color:#fff" data-a="newAcc">＋ ${t('newAcc')}</button></div>
${arch.length ? `<h3 style="margin-top:18px">${t('archived')}</h3><div class="card" style="margin-top:8px">${arch.map(a => `<div class="tx row sp" style="opacity:.6"><div class="row"><div class="ic">${esc(a.emoji)}</div><b>${esc(a.name)}</b></div><button class="chip" data-a="restoreAcc" data-id="${a.id}">${t('restore')}</button></div>`).join('')}</div>` : ''}`;
}
reg('accounts', accounts);
function openAcc(id) {
  if (id !== undefined) { const a = id && S.get('Accounts', id); AC = a ? { id, e: a.emoji, name: a.name, type: a.type, open: a.opening_balance || 0, val: '' } : { id: null, e: '🏦', name: '', type: 'bank', open: 0, val: '' }; }
  const l = getLang(), hist = AC.id ? S.all('AccountValues').filter(v => v.account_id == AC.id).sort((a, b) => (b.date + b.updated_at < a.date + a.updated_at ? -1 : 1)).slice(0, 5) : [];
  openSheet(`${head(AC.id ? t('editAcc') : t('newAcc'))}<div style="text-align:center;font-size:56px;margin:8px" id="ap">${AC.e}</div>
<input placeholder="${t('emojiPh')}" data-i="aEmoji"><div class="chips">${QA.map(e => `<button class="chip" data-a="aQuick" data-v="${e}">${e}</button>`).join('')}</div>
<input placeholder="${t('accName')}" value="${esc(AC.name)}" data-i="aName">
<div class="chips">${TYPES.map(k => `<button class="chip ${AC.type == k ? 'on' : ''}" data-a="aType" data-v="${k}">${t(k)}</button>`).join('')}</div>
<div class="mu">${t('openBal')}</div><input inputmode="numeric" value="${AC.open || ''}" placeholder="Rp 0" data-i="aOpen">
${AC.id && AC.type == 'investment' ? `<div class="mu" style="margin-top:14px">${t('curVal')}</div><input inputmode="numeric" value="${AC.val}" placeholder="Rp 0" data-i="aVal"><button class="btn" style="background:var(--sv)" data-a="updVal">${t('updVal')}</button>
${hist.length ? `<div class="mu" style="margin-top:12px">${t('valHist')}</div>${hist.map(v => `<div class="tx row sp"><span class="mu">${fmtDate(v.date, l)}</span><b>${rp(v.value, l)}</b></div>`).join('')}` : ''}` : ''}
<button class="btn" data-a="saveAcc">${t('save')}</button>${AC.id ? `<button class="btn d" data-a="arcAcc">${t('archiveAcc')}</button>` : ''}`);
}
A.newAcc = () => openAcc(null); A.editAcc = b => openAcc(b.dataset.id);
A.aEmoji = e => { AC.e = lastG(e.value) || AC.e; $('ap').textContent = AC.e; }; A.aQuick = b => { AC.e = b.dataset.v; $('ap').textContent = AC.e; };
A.aName = e => { AC.name = e.value; }; A.aOpen = e => { AC.open = num(e.value); }; A.aVal = e => { AC.val = e.value; };
A.aType = b => { AC.type = b.dataset.v; openAcc(); };
A.saveAcc = async () => {
  if (!AC.name.trim()) return toast(t('needName'), 'err');
  await S.save('Accounts', { id: AC.id, name: AC.name.trim(), emoji: AC.e, type: AC.type, opening_balance: AC.open || 0, archived: 0 });
  closeSheet(); toast(t('saved'), 'ok');
};
A.updVal = async () => {
  const v = num(AC.val); if (!v) return toast(t('needAmt'), 'err');
  await S.save('AccountValues', { account_id: AC.id, date: today(), value: v }); AC.val = ''; toast(t('saved'), 'ok'); openAcc();
};
A.arcAcc = () => ask(t('archiveAccAsk'), async () => { await S.save('Accounts', { id: AC.id, archived: 1 }); closeSheet(); toast(t('deleted')); });
A.restoreAcc = b => S.save('Accounts', { id: b.dataset.id, archived: 0 });
