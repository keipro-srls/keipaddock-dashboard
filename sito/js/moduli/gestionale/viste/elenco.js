// Elenco prenotazioni (direttiva 0.2 n. 6): ricerca, filtri, ordinamento cronologico, azioni rapide secondo le autorizzazioni.
import { h, stato, conferma } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';
import * as M from '../../../core/motore.js';
import { vista, navigaGiorni, menu, agisci, ST_PRENOTAZIONE } from '../_voce.js';
import { filtriPrenotazioni, filtra, avvisi } from './fasce.js';
import { apriPrenotazione } from './dettaglio.js';
import { eAnnullata, eNuova, parolaStato, apri, minutiInAttesa } from '../avvisi.js';

const MAX = 150;

/** Il prossimo passo della prenotazione, a un tocco: Conferma, Alternative, Arrivata; altrimenti Apri. */
export function azioneRapida(c, b, opz = {}) {
  const sede = c.dati.sede, oggi = c.F.oggi();
  const fai = async (nuovo, azione, done, conf) => {
    if (conf) { const ok = await conferma(conf); if (!ok) return; }
    c.F.scriviSede(c.pid, s => { const x = s.prenotazioni.find(y => y.id === b.id); x.stato = nuovo; if (nuovo === 'Confermata') x.blocco = undefined; });
    agisci(c, 'prenotazioni', azione, b.id, done); c.ridisegna();
  };
  if (b.stato === 'In attesa' && puoPartner(c.ctx, 'prenotazione.conferma')) {
    const ok = M.verifica(sede, { ...b, escludi: b.id }).ok;
    return ok ? h('button', { class: 'btn pieno grande btn-conferma' + (minutiInAttesa(b) > 30 ? ' scaduta' : ''), onClick: (e) => { e.stopPropagation(); fai('Confermata', 'prenotazione.conferma', 'Prenotazione confermata', { titolo: 'Confermare la prenotazione?', etichetta: 'Conferma', azione: 'confermare la prenotazione', perimetro: sede.nome + ' · ' + M.dataBreve(b.data) + ' ' + b.ora + ' · ' + b.piloti + ' piloti', conseguenze: ['i posti si sottraggono dalla disponibilità di tutti i canali'], responsabilita: 'personale del circuito' }); } }, 'Conferma')
      : h('button', { class: 'btn', onClick: (e) => { e.stopPropagation(); c.vai('#/p/' + c.pid + '/prenotazioni/' + b.id); } }, 'Alternative');
  }
  if (b.stato === 'Confermata' && b.data === oggi && puoPartner(c.ctx, 'prenotazione.modifica')) return h('button', { class: 'btn', onClick: (e) => { e.stopPropagation(); fai('Arrivata', 'prenotazione.arrivo', 'Arrivo registrato'); } }, 'Arrivata');
  return opz.senzaApri ? null : h('button', { class: 'btn', onClick: (e) => { e.stopPropagation(); apriPrenotazione(c, b.id); } }, 'Apri');
}

export default function vistaElenco(c) {
  const v = vista(c), sede = c.dati.sede, oggi = c.F.oggi();
  const pv = (x) => (sede.cfg.tracciamenti.provenienze.find(p => p.id === x) || { nome: '—' }).nome;
  let lista = v.periodo === 'giorno' ? M.delGiorno(sede, v.data) : v.periodo === 'settimana' ? sede.prenotazioni.filter(b => b.data >= v.data && b.data <= M.piuGiorni(v.data, 6)) : sede.prenotazioni.filter(b => b.data >= oggi);
  lista = filtra(c, lista);
  const q = v.cerca.trim().toLowerCase();
  if (q) lista = lista.filter(b => { const cl = sede.clienti.find(x => x.id === b.cliente);
    return [c.F.nomeCliente(sede, b), b.id, b.note, cl && !b.mascherato ? cl.prefisso + ' ' + cl.telefono : '', cl && !b.mascherato ? cl.email : '', M.servizio(sede, b.servizio).nome].join(' ').toLowerCase().includes(q); });
  lista = lista.slice().sort((a, b) => (a.data + a.ora + a.id).localeCompare(b.data + b.ora + b.id) * (v.ordine === 'asc' ? 1 : -1));
  const tot = lista.length;
  return h('div', { class: 'colonna' },
    v.periodo === 'tutte' ? null : navigaGiorni(c),
    h('div', { class: 'filtri-riga' },
      h('div', { class: 'campo compatto cerca-campo' }, h('label', { for: 'el-cerca' }, 'Cerca'), h('input', { id: 'el-cerca', type: 'search', value: v.cerca, placeholder: 'Nome, telefono, email, note', onChange: e => { v.cerca = e.target.value; c.ridisegna(); } })),
      menu('el-per', 'Periodo', v.periodo, [['giorno', 'Giornata scelta'], ['settimana', '7 giorni dalla data scelta'], ['tutte', 'Tutte le prossime']], x => { v.periodo = x; c.ridisegna(); }, { compatto: true }),
      menu('el-ord', 'Ordine', v.ordine, [['asc', 'Dalla prima'], ['desc', 'Dall’ultima']], x => { v.ordine = x; c.ridisegna(); }, { compatto: true })),
    filtriPrenotazioni(c),
    h('p', { class: 'piccolo' }, tot + (tot === 1 ? ' prenotazione' : ' prenotazioni') + (tot > MAX ? ' · mostrate le prime ' + MAX + ': restringi con i filtri' : '')),
    h('div', { class: 'tab-scroll' }, h('table', { class: 'dati elenco' },
      h('thead', null, h('tr', null, [v.periodo === 'giorno' ? null : 'Data', 'Orario', 'Cliente', 'Piloti', 'Turni', 'Servizio', 'Mezzo', 'Stato', 'Provenienza', 'Note', 'Azioni'].filter(Boolean).map(t => h('th', { scope: 'col', class: ['Piloti', 'Turni'].includes(t) ? 'num' : null }, t)))),
      h('tbody', null, lista.slice(0, MAX).map(b => { const cl = sede.clienti.find(x => x.id === b.cliente); const av = avvisi(c, b);
        return h('tr', { class: 'cliccabile' + (eAnnullata(b) ? ' annullata' : '') + (eNuova(b) ? ' nuova' : ''), tabindex: '0', 'data-prenotazione': b.id, onClick: () => apri(c, b), onKeydown: e => { if (e.key === 'Enter') apri(c, b); } },
          v.periodo === 'giorno' ? null : h('td', null, M.dataBreve(b.data)), h('td', null, eNuova(b) ? h('span', { class: 'badge-nuova' }, 'NUOVA') : null, h('b', null, b.ora)),
          h('td', null, h('span', { class: 'cl' }, c.F.nomeCliente(sede, b)), cl && !b.mascherato ? h('span', { class: 'piccolo cl' }, cl.prefisso + ' ' + cl.telefono) : null),
          h('td', { class: 'num' }, String(b.piloti)), h('td', { class: 'num' }, String(b.turni)), h('td', null, M.servizio(sede, b.servizio).nome), h('td', null, M.tipologia(sede, b.tipologia).nome),
          h('td', null, stato(b.stato === 'In attesa' && minutiInAttesa(b) > 30 ? 'stop' : ST_PRENOTAZIONE[b.stato] || 'neu', parolaStato(b))), h('td', null, pv(b.provenienza.tecnica)),
          h('td', { class: 'note-cel' }, av.length ? av.map(a => h('span', { class: 'avv' }, a)) : (b.note || '—')), h('td', null, azioneRapida(c, b)));
      })))));
}
