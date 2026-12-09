// Emet Pocket - ui-core.js : navigasi, bottom sheet, toast, layar Setup, PIN lock
import { t, addStrings, getLang } from './i18n.js';
import * as S from './store.js';
import { esc, sha256, newSalt } from './util.js';

addStrings({
  addTx: ['Add transaction', 'Tambah transaksi'], enterPin: ['Enter your PIN', 'Masukkan PIN'], pinWrong: ['Wrong PIN, try again', 'PIN salah, coba lagi'],
  setupInfo: ['Paste the Web app URL and token from your Google Apps Script. They stay on this device only. Fill this in on the app installed on your Home Screen, because Safari and the installed app keep separate data.',
    'Tempel URL Web app dan token dari Google Apps Script-mu. Keduanya hanya tersimpan di perangkat ini. Isi di app yang sudah dipasang di Home Screen, karena data Safari dan app Home Screen terpisah.'],
  setupWarn: ['Honest note: anyone who has the URL and token can access your data. The PIN only locks this app on this device.',
    'Catatan jujur: siapa pun yang punya URL dan token bisa mengakses datamu. PIN hanya mengunci app ini di perangkat ini.'],
  urlLbl: ['Web app URL', 'URL Web app'], connect: ['Connect', 'Hubungkan'],
  badUrl: ['The URL must start with https://script.google.com and end with /exec', 'URL harus diawali https://script.google.com dan berakhiran /exec'],
  notReady: ['Backend is not ready. Run setup() in Apps Script first.', 'Backend belum siap. Jalankan setup() di Apps Script dulu.'],
  badToken: ['Wrong token', 'Token salah'], notJson: ['The Web app answered with a web page, not data. In Apps Script set "Who has access" to Anyone and deploy again.', 'Web app membalas halaman web, bukan data. Di Apps Script atur "Who has access" ke Anyone lalu Deploy ulang.'], srvErr: ['The backend reported an error: {e}', 'Backend melaporkan error: {e}'], connected: ['Connected', 'Terhubung'], noConn: ['Cannot reach the Web app. Check the URL and your internet.', 'Web app tidak terjangkau. Cek URL dan internetmu.']
});

export const $ = id => document.getElementById(id);
export const A = {}, V = {}, st = { tab: 'home', p: {}, v: 0 };   // A = aksi klik, V = layar, st = posisi sekarang
export const reg = (n, f) => { V[n] = f; };
const PARENT = { history: 'home', cats: 'settings', accounts: 'settings' };
const I = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  plan: '<rect x="3" y="4" width="18" height="17" rx="4"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  report: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  add: '<path d="M12 5v14M5 12h14"/>'
};
const ic = k => `<svg viewBox="0 0 24 24">${I[k]}</svg>`;

export function draw() {
  document.documentElement.lang = getLang();
  $('m').innerHTML = (V[st.tab] || V.home)(st.p);
  const on = PARENT[st.tab] || st.tab;
  $('nv').innerHTML = ['home', 'plan', 'add', 'report', 'settings'].map(k => k == 'add'
    ? `<button class="fab" data-a="add" aria-label="${t('addTx')}">${ic('add')}</button>`
    : `<button class="${on == k ? 'on' : ''}" data-a="go" data-t="${k}">${ic(k)}${t(k)}</button>`).join('');
}
export function refresh() {   // jangan menggambar ulang saat kamu sedang mengetik di layar
  const e = document.activeElement;
  if (e && /INPUT|TEXTAREA|SELECT/.test(e.tagName) && $('m').contains(e)) return;
  draw();
}
export const go = (tab, p = {}) => { st.tab = tab; st.p = p; st.v++; draw(); $('m').scrollTop = 0; };
A.go = b => go(b.dataset.t);

export function openSheet(h) { $('shc').innerHTML = h; $('sh').classList.add('on'); }
export const closeSheet = () => $('sh').classList.remove('on');
A.close = closeSheet;
let tt;
export function toast(m, k = '') { const e = $('toast'); e.textContent = m; e.className = 'toast on ' + k; clearTimeout(tt); tt = setTimeout(() => { e.className = 'toast'; }, k == 'err' ? 6000 : 2600); }

// Satu pendengar untuk semua tombol/input: data-a (klik), data-i (mengetik), data-c (berubah)
document.addEventListener('click', ev => { if (ev.target.id == 'sh') return closeSheet(); const e = ev.target.closest('[data-a]'); if (e && A[e.dataset.a]) A[e.dataset.a](e, ev); });
document.addEventListener('input', ev => { const e = ev.target.closest('[data-i]'); if (e && A[e.dataset.i]) A[e.dataset.i](e, ev); });
document.addEventListener('change', ev => { const e = ev.target.closest('[data-c]'); if (e && A[e.dataset.c]) A[e.dataset.c](e, ev); });

// ---- Layar Setup (URL Web app + token) ----
export function showSetup() {
  const el = document.createElement('div'); el.className = 'scr'; el.id = 'setup';
  el.innerHTML = `<img class="em" src="assets/emet-bitcoin-hero-splash-icon.png" alt="" style="height:150px;align-self:center"><h1 style="margin-top:12px">Setup</h1><p class="mu" style="margin-top:8px;line-height:1.5">${t('setupInfo')}</p>
<label class="lbl">${t('urlLbl')}</label><input id="su" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/macros/s/.../exec">
<label class="lbl">Token</label><input id="stk" type="password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Token">
<p class="mu" style="margin-top:14px;line-height:1.5">${t('setupWarn')}</p><button class="btn" data-a="conn">${t('connect')}</button>`;
  $('app').appendChild(el);
}
A.conn = async () => {
  const url = $('su').value.trim(), tk = $('stk').value.trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return toast(t('badUrl'), 'err');
  let r;
  try { r = await S.ping(url, tk); }
  catch (e) { return toast(e instanceof SyntaxError ? t('notJson') : t('noConn') + ' (' + (e.message || e.name) + ')', 'err'); }
  if (!r.ok) return toast(t('srvErr', { e: r.error }), 'err');
  if (!r.ready) return toast(t('notReady'), 'err');
  if (!r.authed) return toast(t('badToken'), 'err');
  S.setCfg({ url, token: tk }); $('setup').remove(); S.startSync(); toast(t('connected'), 'ok');
};

// ---- PIN (hash SHA-256 + salt, hanya di perangkat ini) ----
const PIN = () => { try { return JSON.parse(localStorage.getItem('ep_pin') || 'null'); } catch (e) { return null; } };
export const hasPin = () => !!PIN();
export async function setPin(pin) { const salt = newSalt(); localStorage.setItem('ep_pin', JSON.stringify({ salt, hash: await sha256(salt + pin) })); }
export const clearPin = () => localStorage.removeItem('ep_pin');
let pad = null;
export function pinPad(title, sub, cb, cancel) {   // cb(pin) -> true = selesai, false = ulangi
  const el = document.createElement('div'); el.className = 'scr'; pad = { buf: '', cb, el };
  el.innerHTML = `<h1>${esc(title)}</h1><p class="mu" style="margin-top:6px">${esc(sub)}</p><div class="dots">${'<i></i>'.repeat(6)}</div>
<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-a="k" data-v="${k}">${k}</button>`).join('')}</div>${cancel ? `<button class="btn d" data-a="padx">${t('cancel')}</button>` : ''}`;
  $('app').appendChild(el);
}
A.k = async b => {
  if (!pad) return;
  const p = pad, v = b.dataset.v, dots = () => p.el.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < p.buf.length));
  p.buf = v == '⌫' ? p.buf.slice(0, -1) : (p.buf + v).slice(0, 6); dots();
  if (p.buf.length < 6) return;
  const pin = p.buf; p.buf = '';
  if (await p.cb(pin) !== false) { p.el.remove(); if (pad === p) pad = null; } else dots();
};
A.padx = () => { if (pad) pad.el.remove(); pad = null; };
export function lock() {
  const p = PIN(); if (!p) return;
  pinPad('Emet Pocket', t('enterPin'), async pin => { if (await sha256(p.salt + pin) === p.hash) return true; toast(t('pinWrong'), 'err'); return false; });
}
