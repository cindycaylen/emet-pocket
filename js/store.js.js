// Emet Pocket - store.js : IndexedDB, antrean offline, sinkron ke Google Sheets (last-write-wins)
import { uuid, nowISO, setTZ } from './util.js';

export const KEY = { Transactions: 'id', Categories: 'id', Accounts: 'id', AccountValues: 'id', Budgets: 'id', Goals: 'id', GoalDeposits: 'id', Bills: 'id', Recurring: 'id', Settings: 'key' };
const DEL = new Set(['Transactions', 'AccountValues', 'Budgets', 'Goals', 'GoalDeposits', 'Bills', 'Recurring']);
const CRE = new Set(['Transactions', 'Goals']);
const DEFAULTS = { language: 'id', theme: 'dark', name: 'Cindy', timezone: 'Asia/Jakarta', streak_mode: 'logging', reminder_channel: 'email', reminder_email: '', reminder_goal_day: '25' };

let db; const cache = {}; const S = { status: 'idle', lastSync: null, error: '' };
const listeners = new Set();
export const onChange = f => listeners.add(f);
const emit = () => listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = x => new Promise((ok, no) => { x.oncomplete = ok; x.onerror = () => no(x.error); });

export function init() {
  return new Promise((ok, no) => {
    const o = indexedDB.open('emet-pocket', 1);
    o.onupgradeneeded = () => {
      const d = o.result;
      for (const t in KEY) d.createObjectStore(t, { keyPath: KEY[t] });
      d.createObjectStore('queue', { keyPath: 'k' });
    };
    o.onerror = () => no(o.error);
    o.onsuccess = async () => {
      db = o.result;
      for (const t in KEY) { cache[t] = {}; for (const r of await req(db.transaction(t).objectStore(t).getAll())) cache[t][r[KEY[t]]] = r; }
      applyLocal(); ok();
    };
  });
}

// ---- Baca ----
export const all = t => Object.values(cache[t]).filter(r => !r.deleted);
export const get = (t, id) => cache[t][id];
export const setting = k => cache.Settings[k] ? cache.Settings[k].value : DEFAULTS[k];
function applyLocal() {   // salin bahasa & tema ke perangkat supaya terpasang sebelum layar muncul
  setTZ(setting('timezone'));
  try {
    if (cache.Settings.language) localStorage.setItem('ep_lang', cache.Settings.language.value);
    if (cache.Settings.theme) localStorage.setItem('ep_theme', cache.Settings.theme.value);
  } catch (e) {}
}

// ---- Tulis (tampil langsung / optimistic, masuk antrean, sinkron di latar) ----
export async function save(t, row) {
  const idf = KEY[t], now = nowISO(), id = row[idf] || uuid();
  const r = { ...(cache[t][id] || {}), ...row, [idf]: id, updated_at: now };
  if (CRE.has(t) && !r.created_at) r.created_at = now;
  if (DEL.has(t) && r.deleted == null) r.deleted = 0;
  const x = db.transaction([t, 'queue'], 'readwrite');
  x.objectStore(t).put(r); x.objectStore('queue').put({ k: t + ':' + id, table: t, row: r });
  await done(x);
  cache[t][id] = r; if (t == 'Settings') applyLocal();
  emit(); later(); return r;
}
export const del = (t, id) => save(t, { [KEY[t]]: id, deleted: 1 });          // soft delete
export const setSetting = (k, v) => save('Settings', { key: k, value: String(v) });
export const pending = async () => req(db.transaction('queue').objectStore('queue').count());

// ---- Koneksi ke Apps Script ----
export const cfg = () => { try { return JSON.parse(localStorage.getItem('ep_cfg') || 'null'); } catch (e) { return null; } };
export const setCfg = c => localStorage.setItem('ep_cfg', JSON.stringify(c));
export const configured = () => { const c = cfg(); return !!(c && c.url && c.token); };
export async function api(body, c = cfg()) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, token: c.token }), redirect: 'follow', signal: ctl.signal });
    return await r.json();
  } finally { clearTimeout(to); }
}
export const ping = (url, token) => api({ action: 'ping' }, { url, token });   // untuk layar Setup

// ---- Sinkron ----
export const status = () => S;
const setStatus = s => { S.status = s; window.dispatchEvent(new CustomEvent('ep:sync')); };
let running = false, again = false, timer;
const later = () => { clearTimeout(timer); timer = setTimeout(sync, 1500); };

export async function sync() {
  if (!configured()) return;
  if (!navigator.onLine) return setStatus('offline');
  if (running) { again = true; return; }
  running = true; setStatus('syncing');
  try {
    const q = await req(db.transaction('queue').objectStore('queue').getAll());
    if (q.length) {
      const r = await api({ action: 'push', ops: q.map(x => ({ table: x.table, op: 'upsert', row: x.row })) });
      if (!r.ok) throw new Error(r.error);
      const x = db.transaction('queue', 'readwrite'), s = x.objectStore('queue');
      q.forEach((it, i) => {
        if (r.results[i].status == 'error') S.error = r.results[i].error;
        s.get(it.k).onsuccess = e => { const c = e.target.result; if (c && c.row.updated_at === it.row.updated_at) s.delete(it.k); };  // jangan hapus kalau sudah diubah lagi
      });
      await done(x);
    }
    const p = await api({ action: 'pull' });
    if (!p.ok) throw new Error(p.error);
    await merge(p.tables);
    S.lastSync = nowISO(); S.error = ''; setStatus('idle');
  } catch (e) {
    S.error = String(e.message || e); setStatus(navigator.onLine ? 'error' : 'offline');
  } finally { running = false; if (again) { again = false; later(); } }
}

async function merge(T) {   // last-write-wins berdasarkan updated_at
  let ch = false;
  for (const t in T) {
    if (!KEY[t]) continue;
    const rows = T[t].filter(r => { const c = cache[t][r[KEY[t]]]; return !c || (r.updated_at || '') > (c.updated_at || ''); });
    if (!rows.length) continue;
    const x = db.transaction(t, 'readwrite'); rows.forEach(r => x.objectStore(t).put(r)); await done(x);
    rows.forEach(r => { cache[t][r[KEY[t]]] = r; }); ch = true;
  }
  if (ch) { applyLocal(); emit(); }
}

export function startSync() {   // dipanggil sekali oleh app.js
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState == 'visible') sync(); });
  sync();
}
