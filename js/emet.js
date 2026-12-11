// Emet Pocket - emet.js : perhitungan (saldo, ringkasan bulan, streak, goal) dan mood Emet
import * as S from './store.js';
import { today, ym, dim, getTZ } from './util.js';
const TX = () => S.all('Transactions'), num = v => Number(v) || 0;

export const cats = () => S.all('Categories').filter(c => !num(c.archived)).sort((a, b) => num(a.sort) - num(b.sort));
export const catName = (c, l) => c ? (l == 'id' ? c.name_id || c.name_en : c.name_en || c.name_id) : '?';

export function balance(a) {   // saldo = opening_balance + transaksi; investasi memakai nilai terkini manual
  let b = num(a.opening_balance);
  for (const x of TX()) {
    const m = num(x.amount);
    if (x.account_id == a.id) b += x.type == 'income' ? m : -m;
    if (x.type == 'transfer' && x.to_account_id == a.id) b += m;
  }
  if (a.type == 'investment') {
    const v = S.all('AccountValues').filter(r => r.account_id == a.id).sort((p, q) => (p.date + p.updated_at < q.date + q.updated_at ? 1 : -1))[0];
    if (v) return num(v.value);
  }
  return b;
}
export const accounts = () => S.all('Accounts').filter(a => !num(a.archived)).sort((a, b) => a.name.localeCompare(b.name)).map(a => ({ ...a, bal: balance(a) }));
export const debt = () => S.all('Bills').filter(b => b.kind == 'debt').reduce((s, b) => s + (b.total_months ? num(b.amount) * Math.max(0, num(b.total_months) - num(b.paid_months)) : num(b.amount)), 0);

export function month(mk = ym()) {
  let inc = 0, exp = 0;
  for (const x of TX()) if (x.date && x.date.startsWith(mk)) { if (x.type == 'income') inc += num(x.amount); else if (x.type == 'expense') exp += num(x.amount); }
  const saved = S.all('GoalDeposits').filter(d => d.date && d.date.startsWith(mk)).reduce((s, d) => s + num(d.amount), 0);
  return { inc, exp, saved };
}

const dOf = iso => new Intl.DateTimeFormat('en-CA', { timeZone: getTZ(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const prev = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
export function streak() {   // null = disembunyikan
  const mode = S.setting('streak_mode'); if (mode == 'hidden') return null;
  let n = 0, d = today();
  if (mode != 'under_limit') {   // default: hari berturut-turut mencatat minimal satu transaksi
    const days = new Set(TX().map(x => dOf(x.created_at || x.updated_at)));
    if (!days.has(d)) d = prev(d);
    while (days.has(d)) { n++; d = prev(d); }
    return n;
  }
  const mk = ym(), bud = S.all('Budgets').filter(b => b.month == mk).reduce((s, b) => s + num(b.amount), 0);
  const first = TX().map(x => x.date).sort()[0];
  if (!bud || !first) return 0;
  const lim = bud / dim(+mk.slice(0, 4), +mk.slice(5)), by = {};
  TX().forEach(x => { if (x.type == 'expense') by[x.date] = (by[x.date] || 0) + num(x.amount); });
  for (; d >= first && n < 365; d = prev(d)) { if ((by[d] || 0) < lim) n++; else break; }
  return n;
}

export function mood() {   // dari budget bulan berjalan
  const mk = ym(), t = today(), day = +t.slice(8), total = dim(+t.slice(0, 4), +t.slice(5, 7)), el = day / total, sp = {};
  TX().forEach(x => { if (x.type == 'expense' && x.date && x.date.startsWith(mk)) sp[x.category_id] = (sp[x.category_id] || 0) + num(x.amount); });
  let worst = null, bad = false, warn = false;
  S.all('Budgets').filter(b => b.month == mk && num(b.amount) > 0).forEach(b => {
    const p = (sp[b.category_id] || 0) / num(b.amount);
    if (p > 1 || (p > .9 && el < .75)) bad = true;
    if (p > .6 && p - el > .15) warn = true;
    if (!worst || p > worst.p) worst = { b, p };
  });
  return { mood: bad ? 'bad' : warn ? 'warn' : 'good', cat: worst ? S.get('Categories', worst.b.category_id) : null, pct: worst ? Math.round(worst.p * 100) : 0, days: total - day, date: day };
}

export function goalStat(g) {   // setoran per bulan = (target - terkumpul) / sisa bulan, naik ke kelipatan Rp 1.000
  const dep = S.all('GoalDeposits').filter(d => d.goal_id == g.id), got = num(g.start_amount) + dep.reduce((s, d) => s + num(d.amount), 0), mk = ym();   // terkumpul = tabungan awal + setoran
  const ml = Math.max(1, Math.ceil((new Date(g.deadline + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 2629800000));
  return { got, thisM: dep.some(d => d.date && d.date.startsWith(mk)), ml, need: Math.max(0, Math.ceil((num(g.target) - got) / ml / 1000) * 1000) };
}
export const goalReminders = () => S.all('Goals').map(g => ({ g, ...goalStat(g) })).filter(x => x.need > 0 && !x.thisM);
export const overdue = () => S.all('Bills').filter(b => b.next_due && b.next_due < today() && !(b.total_months && num(b.paid_months) >= num(b.total_months)));
export function dueSoon(b) { const d = Math.round((new Date(b.next_due + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5); return d >= 0 && d <= (b.reminder_days == null || b.reminder_days === '' ? 3 : num(b.reminder_days)) ? d : -1; }
