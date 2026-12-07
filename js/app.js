// Emet Pocket - app.js : titik masuk
import * as S from './store.js';
import { getLang, setLang } from './i18n.js';
import { draw, refresh, showSetup, lock } from './ui-core.js';
import './ui-home.js';

(async () => {
  try { await S.init(); } catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:24px;color:#fff">Storage error: ' + e + '</p>'); return; }
  // Layar lain mendaftar sendiri; yang belum ada dilewati.
  for (const m of ['ui-tx', 'ui-plan', 'ui-report', 'ui-settings']) { try { await import('./' + m + '.js'); } catch (e) { console.warn(m, e.message); } }
  setLang(getLang()); draw(); S.onChange(refresh);
  if (S.configured()) { lock(); S.startSync(); } else showSetup();
})();
