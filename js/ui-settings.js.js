// Emet Pocket - ui-settings.js : Pengaturan
import { t, addStrings, getLang, setLang } from './i18n.js';
import * as S from './store.js';
import { reg, A, st, draw, refresh, pinPad, hasPin, setPin, clearPin, toast, $ } from './ui-core.js';
import { esc, sha256, fmtDate } from './util.js';
import { exportCSV } from './ui-report.js';

addStrings({
  lang: ['Language', 'Bahasa'], theme: ['Theme', 'Tema'], dark: ['Dark', 'Gelap'], light: ['Light', 'Terang'], auto: ['Auto (follow iPhone)', 'Otomatis (ikut iPhone)'], yourName: ['Your name', 'Namamu'],
  manage: ['Manage', 'Kelola'], security: ['Security', 'Keamanan'], setPin: ['Set PIN', 'Pasang PIN'], changePin: ['Change PIN', 'Ganti PIN'], removePin: ['Remove PIN', 'Hapus PIN'],
  newPin: ['New PIN', 'PIN baru'], pinInfo: ['6 digits, saved only on this device', '6 angka, hanya disimpan di perangkat ini'], confirmPin: ['Repeat the PIN', 'Ulangi PIN'], pinMismatch: ['PINs do not match', 'PIN tidak sama'],
  pinSet: ['PIN saved', 'PIN tersimpan'], pinRemoved: ['PIN removed', 'PIN dihapus'], curPin: ['Enter current PIN', 'Masukkan PIN saat ini'],
  tz: ['Time zone', 'Zona waktu'], reminders: ['Reminders', 'Pengingat'], chEmail: ['Email', 'Email'], chCal: ['Calendar', 'Kalender'], chBoth: ['Both', 'Keduanya'],
  emailAddr: ['Reminder email', 'Email pengingat'], goalDay: ['Remind about savings from day (1-28)', 'Ingatkan tabungan mulai tanggal (1-28)'],
  remNote: ['Reminders arrive as email or Calendar alerts from the Mail and Calendar apps on your iPhone (not real push notifications). Turn on notifications for both apps.',
    'Pengingat datang sebagai email atau notifikasi Calendar dari app Mail dan Calendar di iPhone (bukan push notification asli). Aktifkan notifikasi kedua app itu.'],
  streakMode: ['Streak counts', 'Streak menghitung'], stLog: ['Days I logged', 'Hari aku mencatat'], stLim: ['Days under daily limit', 'Hari di bawah batas harian'], stHide: ['Hidden', 'Disembunyikan'],
  data: ['Data', 'Data'], exportAll: ['Export everything as CSV', 'Ekspor semua ke CSV'], syncNow: ['Sync now', 'Sinkron sekarang'], lastSync: ['Last sync', 'Terakhir sinkron'], pendingN: ['{n} waiting to upload', '{n} menunggu diunggah'], never: ['not yet', 'belum']
});
const theme = v => { if (v == 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v; };
const seg = (items, cur, key) => `<div class="seg">${items.map(([v, x]) => `<button class="${cur == v ? 'on' : ''}" data-a="sSet" data-k="${key}" data-v="${v}">${x}</button>`).join('')}</div>`;
const TZ = [['Asia/Jakarta', 'WIB · Asia/Jakarta'], ['Asia/Makassar', 'WITA · Asia/Makassar'], ['Asia/Jayapura', 'WIT · Asia/Jayapura'], ['Asia/Singapore', 'Asia/Singapore'], ['UTC', 'UTC']];
const sec = (h, b) => `<div class="card"><h2>${h}</h2><div style="margin-top:6px">${b}</div></div>`;

function settings() {
  const l = getLang(), g = S.setting, ss = S.status(), cfg = S.cfg();
  const st1 = { idle: t('syncOk'), syncing: t('syncing'), offline: t('syncOff'), error: t('syncErr') + (ss.error ? ': ' + ss.error : '') }[ss.status];
  setTimeout(() => S.pending().then(n => { const e = $('pend'); if (e) e.textContent = n ? t('pendingN', { n }) : ''; }), 0);
  return `<h1>${t('settings')}</h1>
${sec(t('lang'), seg([['en', 'English'], ['id', 'Indonesia']], g('language'), 'language'))}
${sec(t('theme'), seg([['dark', t('dark')], ['light', t('light')], ['auto', t('auto')]], g('theme'), 'theme'))}
${sec(t('yourName'), `<input value="${esc(g('name'))}" data-c="sIn" data-k="name">`)}
${sec(t('manage'), `<div class="tx row sp tap" data-a="go" data-t="cats"><b>🏷️ ${t('categories')}</b><span class="mu">›</span></div><div class="tx row sp tap" data-a="go" data-t="accounts"><b>🏦 ${t('accounts')}</b><span class="mu">›</span></div>`)}
${sec(t('security'), hasPin() ? `<button class="btn" style="background:var(--c2);color:var(--tx)" data-a="chPin">${t('changePin')}</button><button class="btn d" data-a="rmPin">${t('removePin')}</button>` : `<button class="btn" data-a="newPinB">${t('setPin')}</button>`)}
${sec(t('tz'), `<select data-c="sIn" data-k="timezone">${TZ.map(z => `<option value="${z[0]}" ${g('timezone') == z[0] ? 'selected' : ''}>${z[1]}</option>`).join('')}</select>`)}
${sec(t('reminders'), `${seg([['email', t('chEmail')], ['calendar', t('chCal')], ['both', t('chBoth')]], g('reminder_channel'), 'reminder_channel')}<div class="mu" style="margin-top:10px">${t('emailAddr')}</div><input type="email" autocapitalize="off" value="${esc(g('reminder_email'))}" data-c="sIn" data-k="reminder_email">
<div class="mu" style="margin-top:10px">${t('goalDay')}</div><input inputmode="numeric" value="${esc(g('reminder_goal_day'))}" data-c="sIn" data-k="reminder_goal_day"><p class="mu" style="margin-top:10px;line-height:1.5">${t('remNote')}</p>`)}
${sec(t('streakMode'), seg([['logging', t('stLog')], ['under_limit', t('stLim')], ['hidden', t('stHide')]], g('streak_mode'), 'streak_mode'))}
${sec(t('data'), `<div class="row sp"><span class="sync ${ss.status == 'offline' ? 'off' : ''}">${esc(st1)}</span><span class="mu">${t('lastSync')}: ${ss.lastSync ? new Date(ss.lastSync).toLocaleString(l == 'id' ? 'id-ID' : 'en-US') : t('never')}</span></div><div class="mu" id="pend" style="margin-top:6px"></div>
<button class="btn" style="background:var(--sv)" data-a="syncB">${t('syncNow')}</button><button class="btn" style="background:var(--c2);color:var(--tx)" data-a="expAll">${t('exportAll')}</button>`)}`;
}
reg('settings', settings);
window.addEventListener('ep:sync', () => { if (st.tab == 'settings') refresh(); });

A.sSet = async b => { const k = b.dataset.k, v = b.dataset.v; if (k == 'language') setLang(v); if (k == 'theme') theme(v); await S.setSetting(k, v); draw(); };
A.sIn = async e => { let v = e.value.trim(); const k = e.dataset.k; if (k == 'name' && !v) v = 'Cindy'; if (k == 'reminder_goal_day') v = String(Math.min(28, Math.max(1, +v.replace(/\D/g, '') || 25))); await S.setSetting(k, v); toast(t('saved'), 'ok'); draw(); };
A.syncB = async () => { await S.sync(); draw(); };
A.expAll = () => exportCSV(S.all('Transactions'), 'emet-pocket-all.csv');

const verify = async pin => { const p = JSON.parse(localStorage.getItem('ep_pin') || 'null'); return p && await sha256(p.salt + pin) === p.hash; };
const askNew = () => pinPad(t('newPin'), t('pinInfo'), async a => {
  setTimeout(() => pinPad(t('confirmPin'), '', async b => { if (a !== b) { toast(t('pinMismatch'), 'err'); return false; } await setPin(b); toast(t('pinSet'), 'ok'); draw(); return true; }, true), 60);
  return true;
}, true);
const askCur = next => pinPad(t('curPin'), '', async pin => { if (!await verify(pin)) { toast(t('pinWrong'), 'err'); return false; } setTimeout(next, 60); return true; }, true);
A.newPinB = askNew; A.chPin = () => askCur(askNew);
A.rmPin = () => askCur(() => { clearPin(); toast(t('pinRemoved'), 'ok'); draw(); });
