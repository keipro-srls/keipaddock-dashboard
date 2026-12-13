// Configurazione dell'ambiente: chi parla con quale database. Storia e decisioni: docs/ambienti.md.
const DEMO = typeof location !== 'undefined' && /(^|[?&])demo(=|&|$)/.test(location.search);
const COLLAUDO = typeof location !== 'undefined' && /^manager\.keipaddock\.com$/.test(location.hostname) && !DEMO;
// dashboard.keipaddock.com: la Dashboard unica di KeiPRO (PADDOCK-DASHBOARD-01, Salvo 10/12/2026), stesso codice e stesso database
const KEIPADDOCK = typeof location !== 'undefined' && /^((www|dashboard|admin)\.)?keipaddock\.com$/.test(location.hostname);
// ADMIN-PISTE-01 (Salvo, 13/12/2026 10:23): admin.keipaddock.com è la gestione delle piste della Direzione, separata dalla Dashboard
// dell'ecosistema: stesso codice, stesso database e stessi permessi, ma solo le sezioni delle piste. In locale/demo: ?piste=1
const ADMIN_PISTE = typeof location !== 'undefined' && (location.hostname === 'admin.keipaddock.com' || /(^|[?&])piste=1(&|$)/.test(location.search));
/* ambiente di prova condiviso (supabase/locale/avvia.sh di karting-lab-sicilia): solo su 127.0.0.1/localhost, con
   localStorage «kpm-motore» = {"url":"http://127.0.0.1:54321","chiave":"<chiave pubblica locale>"}; senza, resta la demo */
const LOCALE = (() => { try { if (!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return null; const m = JSON.parse(localStorage.getItem('kpm-motore') || 'null');
  return m && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(m.url) && m.chiave ? m : null; } catch { return null; } })();
export const CONFIG = {
  modo: COLLAUDO || KEIPADDOCK || LOCALE ? 'reale' : 'demo',
  soloAdmin: KEIPADDOCK,
  marchio: { portale: 'KeiPaddock', gestionale: ADMIN_PISTE ? 'KeiPaddock Admin' : KEIPADDOCK ? 'KeiPaddock' : 'KeiPaddock Manager', interno: 'KeiPaddock', provvisorio: false },
  supabase: COLLAUDO || KEIPADDOCK
    ? { url: 'https://kueahvxirppyjhfpmxii.supabase.co', chiave: 'sb_publishable_PJDGlXFH-iT9u4RnIJrWRw_ROTpo6t1' }
    : LOCALE || { url: '', chiave: '' },
  schema: 'keipaddock',
  soloRental: false,
  accountPiloti: false,
  // Reindirizzamenti di keipaddock.com/admin e manager.keipaddock.com/#/admin verso la Dashboard.
  // Accesi il 10/12/2026: DNS, indirizzo ammesso dall'accesso Supabase e Dashboard pubblicata (ok di Salvo).
  dashboard: { url: 'https://dashboard.keipaddock.com', attiva: true },
  // Coda di approvazioni e funnel del QR dal database: migrazione 20261210090000 applicata in produzione il 10/12/2026 (ok di Salvo).
  dashboardDb: true,
  variante: ADMIN_PISTE ? 'piste' : null,   // ADMIN-PISTE-01
  secondoFattore: false, // codice a 6 cifre tolto a tutti (Salvo, 09/12/2026 10:52)
};
