// Emet Pocket - util.js : fungsi bantu (uang, tanggal, ID, hash)
export const uuid = () => crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c == 'x' ? r : r & 3 | 8).toString(16); });
export const nowISO = () => new Date().toISOString();               // jam perangkat

let TZ = 'Asia/Jakarta';
export const setTZ = z => { try { new Intl.DateTimeFormat('en', { timeZone: z }); TZ = z; } catch (e) {} };
export const getTZ = () => TZ;
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); // YYYY-MM-DD
export const ym = (d = today()) => d.slice(0, 7);                    // YYYY-MM
export const dim = (y, m) => new Date(y, m, 0).getDate();            // jumlah hari dalam bulan (m = 1..12)

export const rp = (n, l) => (n < 0 ? '-' : '') + 'Rp ' + Math.round(Math.abs(n || 0)).toLocaleString(l == 'id' ? 'id-ID' : 'en-US');
export const fmtDate = (d, l) => d ? new Date(d + 'T00:00:00').toLocaleDateString(l == 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
export const ordinal = (n, l) => { if (l == 'id') return String(n); const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
export async function sha256(s) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))); }
