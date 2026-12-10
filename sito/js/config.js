// Configurazione dell'ambiente: chi parla con quale database. Storia e decisioni: docs/ambienti.md.
const DEMO = typeof location !== 'undefined' && /(^|[?&])demo(=|&|$)/.test(location.search);
const COLLAUDO = typeof location !== 'undefined' && location.hostname === 'manager.ikerbs.com' && !DEMO;
// dashboard.keipaddock.com: la Dashboard unica di KeiPRO (PADDOCK-DASHBOARD-01, Salvo 10/12/2026), stesso codice e stesso database
const KEIPADDOCK = typeof location !== 'undefined' && /^((www|dashboard)\.)?keipaddock\.com$/.test(location.hostname);
const LOCALE = (() => { try { if (!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return null; const m = JSON.parse(localStorage.getItem('kpm-motore') || 'null');
  return m && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(m.url) && m.chiave ? m : null; } catch { return null; } })();
export const CONFIG = {
  modo: COLLAUDO || KEIPADDOCK || LOCALE ? 'reale' : 'demo',
  soloAdmin: KEIPADDOCK,
  marchio: { portale: 'KeiPaddock', gestionale: KEIPADDOCK ? 'KeiPaddock' : 'KeiPaddock Manager', interno: 'KeiPaddock', provvisorio: false },
  supabase: COLLAUDO || KEIPADDOCK
    ? { url: 'https://kueahvxirppyjhfpmxii.supabase.co', chiave: 'sb_publishable_PJDGlXFH-iT9u4RnIJrWRw_ROTpo6t1' }
    : LOCALE || { url: '', chiave: '' },
  schema: 'keipaddock',
  soloRental: false,
  accountPiloti: false,
  // Reindirizzamenti di keipaddock.com/admin e manager.keipaddock.com/#/admin verso la Dashboard.
  // Spenti finché non ci sono il DNS, l'indirizzo tra quelli ammessi dall'accesso Supabase e la pubblicazione (ok di Salvo):
  // all'accensione basta mettere attiva: true.
  dashboard: { url: 'https://dashboard.keipaddock.com', attiva: false },
  // Coda di approvazioni e funnel del QR dal database: migrazione 20261210090000 applicata in produzione il 10/12/2026 (ok di Salvo).
  dashboardDb: true,
  secondoFattore: false, // codice a 6 cifre tolto a tutti (Salvo, 09/12/2026 10:52)
};
