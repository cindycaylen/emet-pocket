// Emet Pocket - i18n.js : teks dua bahasa + teks Emet (sudah disetujui Cindy)
const D = { en: {}, id: {} };
// addStrings({ kunci: ['English', 'Indonesia'] }) : tiap bagian app menambah teksnya sendiri
export function addStrings(o) { for (const k in o) { D.en[k] = o[k][0]; D.id[k] = o[k][1]; } }
export const getLang = () => { try { return localStorage.getItem('ep_lang') || 'id'; } catch (e) { return 'id'; } };
export function setLang(l) { try { localStorage.setItem('ep_lang', l); } catch (e) {} document.documentElement.lang = l; }
export const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
export const t = (k, v) => fill(D[getLang()][k] ?? D.en[k] ?? k, v);

addStrings({
  home: ['Home', 'Beranda'], plan: ['Plan', 'Rencana'], report: ['Report', 'Laporan'], settings: ['Settings', 'Pengaturan'],
  save: ['Save', 'Simpan'], cancel: ['Cancel', 'Batal'], del: ['Delete', 'Hapus'], edit: ['Edit', 'Ubah'], close: ['Close', 'Tutup'],
  expense: ['Expense', 'Pengeluaran'], income: ['Income', 'Pemasukan'], transfer: ['Transfer', 'Transfer'],
  syncOk: ['Synced', 'Tersinkron'], syncing: ['Syncing…', 'Menyinkron…'], syncOff: ['Offline, will sync later', 'Offline, disinkron nanti'],
  syncErr: ['Sync failed', 'Sinkron gagal'], saved: ['Saved', 'Tersimpan'], deleted: ['Deleted', 'Terhapus']
});

// ---- Teks Emet. Placeholder: {name} {category} {pct} {days} {date} {goal} {amount} {bill} ----
// {date} untuk English diisi caller dengan ordinal (1st, 2nd, 20th).
export const EMET = {
  good: {
    id: ['Tumben bener, {name}! Budget aman, Emet agak kagum nih. Jajan dikit boleh, tapi Emet kebagian juga ya, awas lupa 🦴',
      '{name}, budget kamu rapi banget bulan ini. Emet nggak nemu yang bisa dimarahin, jadi Emet bingung sendiri nih. Lanjutin ya, nanti Emet dikasih tulang 🦴',
      'Wih, {name}! Pengeluaran masih adem, Emet sampai ngecek dua kali. Tetap gini ya, tapi jangan sombong dulu 🐾'],
    en: ['Not bad, {name}! Budget is on track, Emet is kinda impressed. Go treat yourself a little, but Emet gets a treat too, deal? 🦴',
      '{name}, this month’s budget is looking neat. Emet has nothing to scold you about, and Emet is confused about it. Keep it up, a treat for Emet is waiting 🦴',
      'Whoa, {name}! Spending is calm and Emet checked twice. Stay like this, but don’t get cocky yet 🐾']
  },
  warn: {
    id: ['{name}, heh. {category} udah {pct}% padahal masih {days} hari lagi. Emet dari tadi merhatiin lho. Pelan-pelan dong, atau mau makan mie instan sampai gajian? 🍜',
      '{name}, {category} udah {pct}% nih, sisa {days} hari lagi. Emet bukan nakut-nakutin, tapi dompetmu mulai ngos-ngosan lho. Rem dikit ya 🛑',
      'Eh {name}, itu {category} {pct}% padahal masih {days} hari lagi. Emet liat kok dari tadi. Jangan sampai akhir bulan Emet yang disuruh nyari makan 🍜'],
    en: ['{name}, hey. {category} is already {pct}% and there are still {days} days left. Emet has been watching, okay? Slow down, or it’s instant noodles till payday 🍜',
      '{name}, {category} is already at {pct}% with {days} days to go. Emet is not trying to scare you, but your wallet is out of breath. Ease off a bit 🛑',
      'Hold on, {name}. {category} is at {pct}% and there are still {days} days left. Emet saw that. Don’t make Emet go hunting for dinner at the end of the month 🍜']
  },
  bad: {
    id: ['{name}! {category} udah {pct}% padahal baru tanggal {date}! Berhenti dulu GoFood-nya. EMET PELOTOTIN YA! 😤',
      '{name}!! {category} udah {pct}%, ini baru tanggal {date}! Berhenti dulu GoFood-nya. Emet nggak lagi bercanda, Emet beneran melotot sekarang 😤',
      '{name}, serius deh. {category} jebol {pct}% di tanggal {date}. Berhenti dulu GoFood-nya, dompet butuh napas. Emet kecewa tapi tetap sayang. Dikit 😤'],
    en: ['{name}! {category} is at {pct}% and it’s only the {date}! Stop ordering GoFood. EMET IS GLARING AT YOU! 😤',
      '{name}!! {category} is at {pct}% and it’s only the {date}! Stop ordering GoFood. Emet is not joking, Emet is glaring right now 😤',
      '{name}, seriously. {category} blew past {pct}% by the {date}. Stop ordering GoFood, your wallet needs air. Emet is disappointed but still loves you. A little 😤']
  },
  insGood: { id: ['Emet bangga banget sama kamu, {name}!'], en: ['Emet is so proud of you, {name}!'] },
  insBad: { id: ['{name}, budgetnya dibenerin dong. Emet lagi merhatiin, awas ya 😤'], en: ['{name}, fix this budget, please? Emet is watching, and Emet is not playing around 😤'] },
  greet: { id: ['Anjay balik lagi, {name}'], en: ['Look who is back, {name}'] },
  saveRem: {
    id: ['{name}, kamu belum nabung buat {goal} bulan ini lho. Setor {amount} sebelum bulan habis. Emet udah nungguin, buruan!'],
    en: ['{name}, you haven’t saved for {goal} this month. Put in {amount} before the month ends. Emet has been waiting, hurry up!']
  },
  billLate: {
    id: ['{name}, tagihan {bill} {amount} jatuh tempo {date}. Bayar sekarang ya! Emet nggak seneng nih.'],
    en: ['{name}, the {bill} bill of {amount} was due on {date}. Pay it now, okay? Emet is not happy about this.']
  }
};
const last = {};
// Pilih varian acak, tidak pernah sama dua kali berturut-turut.
export function emetText(kind, vars) {
  const l = getLang(), a = EMET[kind][l], k = kind + l;
  let i = 0;
  if (a.length > 1) { do { i = Math.floor(Math.random() * a.length); } while (i === last[k]); last[k] = i; }
  return fill(a[i], vars);
}
