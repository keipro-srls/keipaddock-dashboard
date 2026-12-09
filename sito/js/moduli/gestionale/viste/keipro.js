// Turni venduti da KeiPRO (direttiva 0.2 n. 12): il valore commerciale generato da KeiPRO per il circuito, riconoscibile subito.
// Regole: si attribuisce a KeiPRO solo ciò che arriva da un canale KeiPRO rilevato tecnicamente (link, QR, operatori, campagne, portale, app);
// la sola dichiarazione del cliente resta «da verificare»; provenienza, attribuzione e incrementalità restano distinte (§3.4, 9.8).
// Nessuna commissione, quota o prezzo KeiPRO: il valore è quello dei servizi ai prezzi pubblici del circuito.
import { h } from '../../../core/ui.js';
import * as M from '../../../core/motore.js';
import { menu } from '../_voce.js';
import * as S from './misure.js';
import { linee } from './grafici.js';
import { riquadroKeipro } from './dashboard.js';

const st = {};
export default function vistaKeipro(c) {
  const sede = c.dati.sede, oggi = c.F.oggi();
  if (!sede.attivazione) return h('p', { class: 'testo2' }, 'Sede in attivazione: nessuna vendita da attribuire.');
  const s = st[sede.id] || (st[sede.id] = { periodo: 'tutto', canale: '' });
  const int = S.intervallo(oggi, s.periodo, sede.attivazione);
  const m = S.misure(sede, int);
  const pv = sede.cfg.tracciamenti.provenienze;
  const righe = pv.map(p => { const l = m.valide.filter(b => b.provenienza.tecnica === p.id && (!s.canale || p.id === s.canale));
    const v = l.map(M.valore).filter(x => x !== null);
    return { p, n: l.length, turni: l.reduce((n, b) => n + M.turniVenduti(b), 0), valore: v.reduce((n, x) => n + x, 0), senza: l.length - v.length }; }).filter(r => r.n);
  const tot = (g) => righe.filter(r => r.p.gruppo === g).reduce((a, r) => ({ turni: a.turni + r.turni, valore: a.valore + r.valore, n: a.n + r.n }), { turni: 0, valore: 0, n: 0 });
  const kp = tot('keipro'), ci = tot('circuito');
  const dv = m.valide.filter(b => M.attribuzione(sede, b) === 'da verificare');
  const serie = (g) => S.serie(sede, int, l => l.filter(b => (g === 'keipro' ? M.attribuzione(sede, b) === 'keipro' : M.attribuzione(sede, b) !== 'keipro') && (!s.canale || b.provenienza.tecnica === s.canale)).reduce((n, b) => n + M.turniVenduti(b), 0));
  const sk = serie('keipro'), sc = serie('circuito');
  return h('div', { class: 'colonna' },
    h('div', { class: 'filtri-riga' },
      menu('kp-per', 'Periodo', s.periodo, [['7', 'Ultimi 7 giorni'], ['30', 'Ultimi 30 giorni'], ['90', 'Ultimi 90 giorni'], ['tutto', 'Dall’attivazione']], x => { s.periodo = x; c.ridisegna(); }, { compatto: true }),
      menu('kp-can', 'Canale', s.canale, [['', 'Tutti i canali']].concat(pv.map(p => [p.id, p.nome + (p.gruppo === 'keipro' ? ' · KeiPRO' : '')])), x => { s.canale = x; c.ridisegna(); }, { compatto: true })),
    riquadroKeipro(c, sede, int, false),
    h('section', { class: 'pannello widget' }, h('h2', { class: 'h-blk' }, 'KeiPRO e circuito a confronto'),
      h('div', { class: 'confronto-kp' },
        h('div', { class: 'kp-col kp' }, h('span', { class: 'piccolo' }, 'Venduti da KeiPRO'), h('b', null, M.intero(kp.turni) + ' turni'), h('span', null, M.euro(kp.valore) + ' · ' + kp.n + ' prenotazioni')),
        h('div', { class: 'kp-col' }, h('span', { class: 'piccolo' }, 'Venduti direttamente dal circuito'), h('b', null, M.intero(ci.turni) + ' turni'), h('span', null, M.euro(ci.valore) + ' · ' + ci.n + ' prenotazioni')),
        h('div', { class: 'kp-col dv' }, h('span', { class: 'piccolo' }, 'Da verificare (solo dichiarati)'), h('b', null, dv.reduce((n, b) => n + M.turniVenduti(b), 0) + ' turni'), h('span', null, 'Non attribuiti finché una persona non verifica'))),
      linee([{ nome: 'KeiPRO', valori: sk.map(p => p.v), classe: 'g1' }, { nome: 'Circuito', valori: sc.map(p => p.v), classe: 'g2' }], sk.map(p => p.et), { etichetta: 'Turni venduti nel tempo: KeiPRO e circuito' }),
      h('p', { class: 'piccolo' }, 'Linea scura: turni venduti da KeiPRO · chiara: circuito (compresi i «da verificare»).')),
    h('section', { class: 'sez' }, h('h2', { class: 'h-blk' }, 'Provenienza delle vendite'),
      h('div', { class: 'tab-scroll' }, h('table', { class: 'dati' },
        h('thead', null, h('tr', null, ['Canale', 'Gruppo', 'Prenotazioni', 'Turni venduti', 'Valore dei servizi'].map((t, i) => h('th', { class: i > 1 ? 'num' : null, scope: 'col' }, t)))),
        h('tbody', null, righe.sort((a, b) => (a.p.gruppo === b.p.gruppo ? b.turni - a.turni : a.p.gruppo === 'keipro' ? -1 : 1)).map(r => h('tr', { 'data-canale': r.p.id },
          h('td', null, r.p.nome, r.p.nota ? h('span', { class: 'piccolo cl' }, r.p.nota) : null), h('td', null, r.p.gruppo === 'keipro' ? 'KeiPRO' : 'Circuito'),
          h('td', { class: 'num' }, String(r.n)), h('td', { class: 'num' }, M.intero(r.turni)), h('td', { class: 'num' }, M.euro(r.valore) + (r.senza ? ' · ' + r.senza + ' senza prezzo' : '')))))))),
    h('div', { class: 'nota-ruolo' }, h('span', null, 'Come si attribuisce: conta come KeiPRO solo la prenotazione arrivata da un canale KeiPRO rilevato tecnicamente. La cassa con codice dichiarato resta «da verificare». «Nuovi clienti» significa prima prenotazione in questa sede, non incrementalità: la stima prudente dell’incrementalità resta nel motore di misurazione. Nessuna commissione o quota KeiPRO in questa vista (decisione D).')));
}
