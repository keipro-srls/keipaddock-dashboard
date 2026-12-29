// VISITE-01 (Salvo, 23/12/2026: «le visite al sito KeiPaddock come le vediamo?») · Control Room › Visite al sito.
// Legge keipaddock.sito_visite_direzione: solo totali, mai persone. Una serie sola, quindi un colore solo e niente legenda.
import { h, schedeTab } from '../../core/ui.js';
import { testa, riquadri, barra, num } from './_kp.js';

const PERIODI = [['1', 'Oggi'], ['7', '7 giorni'], ['30', '30 giorni'], ['90', '90 giorni']];
let periodo = '1';
const PAGINE = { '/': 'Home', '/altro': 'Altre pagine', '/classifiche/pilota': 'Schede dei piloti', '/cerca': 'Cerca una pista', '/piste': 'Tutte le piste', '/piloti': 'Piloti', '/classifiche': 'Classifiche', '/professionisti': 'Professionisti',
  '/team': 'Team', '/gare': 'Gare', '/gruppi': 'Gruppi', '/paddock': 'Il tuo paddock', '/iscriviti': 'Iscrizione', '/accedi': 'Accesso', '/abbonati': 'Scelta dell’abbonamento', '/abbonamento': 'Il tuo abbonamento',
  '/chiedi': 'Richiesta a un professionista', '/chiesto': 'Richiesta inviata', '/area-pro': 'Area professionisti', '/lavora-in-pista': 'Lavora in pista', '/aggiungi-pista': 'Diventa Paddocker',
  '/privacy': 'Privacy', '/termini': 'Termini', '/cookie': 'Cookie', '/chi-siamo': 'Chi siamo', '/prenota': 'Prenotazione', '/fatto': 'Prenotazione inviata' };
const GRUPPI = { pista: 'Pista', piste: 'Pista', circuito: 'Pista', classifiche: 'Classifica', professionisti: 'Professionista', team: 'Team', gare: 'Gara' };
export function nomePagina(p) {
  if (PAGINE[p]) return PAGINE[p];
  const [a, b] = p.split('/').filter(Boolean);
  return b && GRUPPI[a] ? GRUPPI[a] + ' · ' + b.replace(/-it$/, '').replace(/-/g, ' ') : p;
}
export function nomeProvenienza(d) {
  if (!d || d === 'diretto') return 'Diretto o da un’app';
  if (d === 'mail-iscritti') return 'Mail agli iscritti';
  if (/^scout-sc-\d+$/.test(d)) return 'Link Scout ' + d.slice(6).toUpperCase();   // LINK-SCOUT-01
  if (d === 'scout') return 'Link di uno Scout';
  if (/(^|\.)google\./.test(d)) return 'Google';
  if (/(^|\.)instagram\.com$/.test(d)) return 'Instagram';
  if (/(^|\.)facebook\.com$/.test(d)) return 'Facebook';
  if (/(^|\.)kartlabpro\.com$/.test(d)) return 'KartLab Pro (' + d + ')';
  return d;
}
/** Più indirizzi con lo stesso nome (l.instagram.com e instagram.com) stanno in una riga sola. */
function unisci(l, nome, chiave) {
  const m = new Map(); for (const x of l) { const n = nome(x); m.set(n, (m.get(n) || 0) + x[chiave]); }
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, 10);
}
const quando = (t, ore) => ore ? 'ore ' + t : new Date(t + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
const parole = (n, uno, tanti) => num(n) + ' ' + (n === 1 ? uno : tanti);

function colonne(serie, ore) {
  const max = Math.max(1, ...serie.map(x => x.visite)), ogni = Math.ceil(serie.length / 8);
  return h('div', null,
    h('div', { class: 'kp-vis-col', role: 'img', 'aria-label': 'Visite ' + (ore ? 'ora per ora' : 'giorno per giorno') + ', i numeri sono nella tabella sotto' },
      serie.map((x, i) => h('div', { class: 'c', 'data-colonna': x.t, title: quando(x.t, ore) + ': ' + parole(x.visite, 'visita', 'visite') + ', ' + parole(x.pagine, 'pagina vista', 'pagine viste') },
        h('span', { class: 'n' }, x.visite === max && serie.findIndex(z => z.visite === max) === i && x.visite ? num(x.visite) : ''),
        h('span', { class: 'b', stile: 'height:' + (x.visite ? Math.max(2, Math.round(x.visite / max * 120)) : 0) + 'px' }),
        h('span', { class: 'g' }, i % ogni === 0 ? (ore ? String(x.t) : quando(x.t)) : '')))),
    h('details', { class: 'piccolo' }, h('summary', null, 'Vedi i numeri'),
      h('table', { class: 'dati' }, h('thead', null, h('tr', null, h('th', null, ore ? 'Ora' : 'Giorno'), h('th', null, 'Visite'), h('th', null, 'Pagine viste'))),
        h('tbody', null, serie.map(x => h('tr', null, h('td', null, quando(x.t, ore)), h('td', null, num(x.visite)), h('td', null, num(x.pagine))))))));
}
const elenco = (titolo, righe, vuoto) => h('section', { stile: 'display:flex;flex-direction:column;gap:10px' }, h('h2', { class: 'kp-sotto-tit' }, titolo),
  righe.length ? righe.map(([n, v]) => barra(n, v, righe[0][1], num(v))) : h('p', { class: 'testo2' }, vuoto));

export default {
  id: 'visite-sito', titolo: 'Visite al sito', icona: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  render(c) {
    const T = testa('Control Room', 'Visite a keipaddock.com', 'Contiamo le aperture del sito, non le persone: chi torna più volte conta più volte. Ci sono anche le tue visite.');
    if (!(c.sessione && c.sessione.interno === 'dir')) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Le visite le vede solo la Direzione.'));
    const d = c.F.visiteSito ? c.F.visiteSito(Number(periodo)) : null, ore = periodo === '1';
    const scelta = schedeTab(PERIODI, periodo, (x) => { periodo = x; c.ridisegna(); });
    const guscio = (...x) => h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:20px;max-width:900px' }, T, scelta, ...x);
    if (d === undefined) return guscio(h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (d === null) return guscio(h('p', { class: 'nota-ruolo' }, 'Visite non lette dal database. Ricarica la pagina.'));
    const dal = d.dal ? new Date(d.dal) : null;
    if (!dal) return guscio(h('p', { class: 'testo2' }, 'Ancora nessuna visita contata.'));
    const parziale = dal > new Date(Date.now() - Number(periodo) * 864e5);
    const diff = d.visite_prima ? Math.round((d.visite - d.visite_prima) / d.visite_prima * 100) : null;
    return guscio(
      parziale ? h('p', { class: 'piccolo', 'data-dal': '' }, 'Il conteggio è acceso dal ' + dal.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long' }) + '. Le visite di prima non ci sono.') : null,
      riquadri([['Visite', num(d.visite), diff === null ? null : (diff > 0 ? '+' : '') + diff + '% sul periodo prima'],
        ['Pagine viste', num(d.pagine), d.visite ? (d.pagine / d.visite).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' a visita' : null],
        ['Da telefono', d.visite ? Math.round(d.mobile / d.visite * 100) + '%' : null, null]]),
      h('section', null, h('h2', { class: 'kp-sotto-tit' }, ore ? 'Visite di oggi, ora per ora' : 'Visite giorno per giorno'), colonne(d.serie || [], ore)),
      elenco('Pagine più viste', unisci(d.piu_viste, x => nomePagina(x.pagina), 'pagine'), 'Nessuna pagina vista.'),
      elenco('Da dove arrivano', unisci(d.provenienze, x => nomeProvenienza(x.da), 'visite'), 'Nessuna visita in questo periodo.'));
  },
};
