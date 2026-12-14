// KeiPaddock Manager · Resa della pista (PADDOCK-RESA-01, Salvo 09/12/2026). Cosa arriva dal QR della pista e quanto ha maturato.
// Numeri in diretta da keipaddock.resa_pista: la pista vede solo i propri. Nessun dato del pilota: solo data, ora e tipo.
// Lo vede il Titolare e chi ha «rapporti» (stessa regola di Valore da KeiPaddock).
import { h, ICONE, riga, sezione, tabella } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { TIPI } from '../../core/resa.js';
import { testata } from './_voce.js';

const eur = (c) => (c == null ? 'Da impostare' : (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
const n = (x, uno, tanti) => x + ' ' + (x === 1 ? uno : tanti);
const pctTesto = (p) => (p == null ? null : String(p).replace('.', ',') + '%');
const st = { timer: null, pid: null };

function kpi(etichetta, valore, sotto, attr) {
  return h('div', Object.assign({ class: 'kpi-ik' }, attr || {}), h('span', { class: 'kpi-ik-e' }, etichetta), h('b', { class: 'num kpi-ik-v' }, valore), sotto ? h('span', { class: 'piccolo' }, sotto) : null);
}
// In diretta: con il database vero si ricarica ogni 30 secondi finché la pagina resta aperta
function inDiretta(c) {
  if (!c.F.caricaResa) return;
  clearTimeout(st.timer); st.pid = c.pid;
  st.timer = setTimeout(() => {
    if (!location.hash.includes('/' + st.pid + '/resa')) return;
    c.F.caricaResa(st.pid).catch(() => {}).then(() => c.ridisegna());
  }, 30000);
}

export default {
  id: 'resa', titolo: 'Resa della pista', icona: ICONE.valore,
  render(c) {
    const r = c.F.resaPista ? c.F.resaPista(c.sessione, c.pid) : null;
    if (r && !r.mese) return h('div', null, testata(c, 'resa', 'Resa della pista'), h('p', { class: 'testo2' }, 'Numeri non ancora arrivati: riprova tra poco.'));
    if (!r) return h('div', null, testata(c, 'resa', 'Resa della pista'), h('p', { class: 'nota-ruolo' }, c.F.resaPista ? 'Lo vedono il Titolare e chi ha il permesso «rapporti».' : 'Non ancora collegato in questa modalità.'));
    inDiretta(c);
    const m = r.mese, q = r.regole || {};
    const quotaR = (q.quota_rental_cent || 500) / 100, quotaP = (q.quota_privato_cent || 500) / 100;
    const periodi = [['oggi', 'Oggi'], ['mese', 'Questo mese'], ['stagione', 'Stagione ' + String(r.aggiornato).slice(0, 4)]];
    const righe = [
      { t: TIPI.pass, k: 'pass', v: (p) => n(p.pass, 'venduto', 'venduti') + (p.pass_cent ? ' · ' + eur(p.pass_cent) : '') },
      { t: 'Abbonamenti Rental', k: 'rental', v: (p) => n(p.rental_nuovi, 'nuovo', 'nuovi') + ' · ' + n(p.rental_attivi, 'attivo', 'attivi') },
      { t: 'Abbonamenti Privati', k: 'privati', v: (p) => n(p.privati_nuovi, 'nuovo', 'nuovi') + ' · ' + n(p.privati_attivi, 'attivo', 'attivi') },
    ];
    const ora = String(r.aggiornato).slice(11, 16);
    return h('div', { stile: 'display:flex;flex-direction:column;gap:18px', 'data-resa': '' },
      testata(c, 'resa', 'Resa della pista', 'Aggiornato alle ' + ora),
      h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Dal tuo QR'), h('span', { class: 'piccolo' }, 'In diretta')),
        h('div', { 'data-resa-tabella': '' }, tabella([{ t: '', v: x => h('b', null, x.t) }].concat(periodi.map(([k, t]) => ({ t, num: true, v: x => h('span', { 'data-cella': x.k + '-' + k }, x.v(r[k])) }))), righe))),
      h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Maturato questo mese')),
        h('div', { class: 'kpi-ik-griglia' },
          kpi('Pass 24 ore', eur(m.quota_pass_cent), r.pct_pass == null ? 'Percentuale da impostare: la imposta KeiPRO secondo il contratto' : pctTesto(r.pct_pass) + ' di ' + eur(m.pass_cent), { 'data-kpi': 'pass' }),
          kpi('Abbonamenti Rental', eur(m.quota_rental_cent), n(m.rental_nuovi, 'nuovo', 'nuovi') + ' × ' + quotaR.toLocaleString('it-IT') + ' €', { 'data-kpi': 'rental' }),
          kpi('Abbonamenti Privati', eur(m.quota_privati_cent), n(m.privati_nuovi, 'nuovo', 'nuovi') + ' × ' + quotaP.toLocaleString('it-IT') + ' €', { 'data-kpi': 'privati' }),
          kpi('Totale del mese', eur(m.quota_cent), m.quota_cent == null ? 'Manca la percentuale sui pass' : 'Pass + Rental + Privati', { 'data-kpi': 'totale' }))),
      sezione('Ultimi acquisti', r.ultimi.length ? r.ultimi.map(u => riga({ tipo: M.dataBreve(String(u.istante).slice(0, 10)) + ' · ' + String(u.istante).slice(11, 16), titolo: TIPI[u.tipo] || u.tipo, attr: { 'data-acquisto': u.tipo } }))
        : [h('p', { class: 'testo2' }, 'Ancora nessun acquisto arrivato dal tuo QR.')], r.ultimi.length),
      h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Come si calcola')),
        [['Pass 24 ore', (pctTesto(r.pct_pass) || 'Percentuale da impostare') + ' su ogni pass venduto dal tuo QR'],
          ['Abbonamento Rental', quotaR.toLocaleString('it-IT') + ' € per ogni abbonamento nuovo'], ['Abbonamento Privato (KartLab Pro)', quotaP.toLocaleString('it-IT') + ' € per ogni abbonamento nuovo'],
          ['A quale pista va', 'Alla pista del primo QR del pilota, una sola volta'], ['Arrivati da sito o app senza QR', 'Nessuna quota'],
          ['Stagione', 'Dal 1° gennaio']].map(([t, v]) => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, t)), h('b', null, v)))),
      h('p', { class: 'piccolo' }, 'Dei piloti non vedi nulla: solo data, ora e tipo di acquisto. Cifre dimostrative nella demo.'));
  },
};
