// Inventario delle attrezzature a noleggio (11.9): codice, QR mai riassegnato, proprietario, posizione, stato e storico immutabile.
// Passaggi di stato ammessi dal motore; un'unità da controllare o guasta non è prenotabile come extra.
import { h, stato as etichetta } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';
import { agisci } from '../_voce.js';

const ST = { disponibile: 'ok', prenotata: 'dec', consegnata: 'dec', 'in carica': 'neu', 'da controllare': 'warn', guasta: 'stop', dismessa: 'neu' };
const scelta = {};
export default function vistaAttrezzature(c) {
  const sede = c.dati.sede, puo = puoPartner(c.ctx, 'attrezzature.gestisci');
  const err = scelta._errore;
  return h('div', { class: 'colonna' },
    h('p', { class: 'piccolo' }, 'Unità in deposito presso ' + sede.nome + '. Proprietario KeiPRO: consegna dall’addetto del circuito secondo P2 (da decidere). Dati dimostrativi.'),
    err ? h('p', { class: 'avviso', role: 'alert' }, err) : null,
    h('div', { class: 'tab-scroll' }, h('table', { class: 'dati elenco' },
      h('thead', null, h('tr', null, ['Codice', 'QR', 'Tipo', 'Proprietario', 'Stato', 'Cambia stato', 'Storico'].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', null, sede.attrezzature.map(u => { const amm = c.F.passaggiAmmessi(u.stato).filter(x => x !== 'consegnata');
        return h('tr', { 'data-unita': u.id }, h('td', null, h('b', null, u.id)), h('td', null, u.qr), h('td', null, u.tipo), h('td', null, u.proprietario), h('td', null, etichetta(ST[u.stato] || 'neu', u.stato)),
          h('td', null, puo && amm.length ? h('div', { class: 'filtri' }, h('select', { 'aria-label': 'Nuovo stato di ' + u.id, id: 'ns-' + u.id }, amm.map(a => h('option', { value: a }, a))),
            h('button', { class: 'btn', onClick: () => { const a = document.getElementById('ns-' + u.id).value; const r = c.F.cambiaStatoUnita(c.pid, u.id, a, c.sessione.nome, 'Dal Manager');
              scelta._errore = r.ok ? '' : r.motivo; if (r.ok) agisci(c, 'gestione', 'attrezzature.stato', u.id + ' → ' + a, 'Stato dell’unità aggiornato'); c.ridisegna(); } }, 'Registra')) : '—'),
          h('td', null, h('details', null, h('summary', null, u.storico.length + ' passaggi'), h('ol', { class: 'storico' }, u.storico.map(x => h('li', null, x.quando + ' · ' + (x.da || 'ingresso') + ' → ' + x.a + ' · ' + x.chi + (x.nota ? ' · ' + x.nota : '')))))));
      })))),
    h('p', { class: 'piccolo' }, 'Lo storico non si modifica: ogni passaggio aggiunge una riga. La consegna avviene dalla prenotazione, con l’unità scelta.'));
}
