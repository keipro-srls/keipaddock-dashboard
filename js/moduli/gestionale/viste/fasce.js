// Prenotazioni per fasce orarie configurate dalla sede (direttiva 0.2 n. 2). Stessi dati di timeline, elenco e calendario.
import { h, stato, icona, ICONE } from '../../../core/ui.js';
import * as M from '../../../core/motore.js';
import { vista, navigaGiorni, menu, ST_PRENOTAZIONE } from '../_voce.js';
import { apriPrenotazione } from './dettaglio.js';
import { eAnnullata, eNuova, parolaStato, testoAnnullata, apri, minutiInAttesa } from '../avvisi.js';

export function filtriPrenotazioni(c, opz = {}) {
  const v = vista(c), s = c.dati.sede;
  return h('div', { class: 'filtri-riga' },
    h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': 'Prenotazioni annullate' }, [['tutte', 'Tutte'], ['attive', 'Attive'], ['annullate', 'Annullate']].map(([k, t]) =>
      h('button', { type: 'button', class: 'filtro', role: 'radio', 'data-filtro-annullate': k, 'aria-checked': (v.annullate || 'tutte') === k ? 'true' : 'false', onClick: () => { v.annullate = k; c.ridisegna(); } }, t))),
    menu('f-sv', 'Servizio', v.servizio, [['', 'Tutti i servizi']].concat(s.servizi.map(x => [x.id, x.nome])), x => { v.servizio = x; c.ridisegna(); }, { compatto: true }),
    menu('f-tip', 'Tipologia mezzo', v.tipologia, [['', 'Tutte le tipologie']].concat(s.tipologie.map(x => [x.id, x.nome])), x => { v.tipologia = x; c.ridisegna(); }, { compatto: true }),
    opz.senzaStato ? null : menu('f-st', 'Stato', v.stato, [['', 'Tutti gli stati']].concat(M.STATI.map(x => [x, x])), x => { v.stato = x; c.ridisegna(); }, { compatto: true }),
    opz.risorsa ? menu('f-ris', 'Risorsa', v.risorsa, [['', 'Tutte le risorse']].concat(s.risorse.map(x => [x.id, x.nome])), x => { v.risorsa = x; c.ridisegna(); }, { compatto: true }) : null);
}
export const filtra = (c, lista) => { const v = vista(c); return lista.filter(b => (v.annullate !== 'attive' || !eAnnullata(b)) && (v.annullate !== 'annullate' || eAnnullata(b)) && (!v.servizio || b.servizio === v.servizio) && (!v.tipologia || b.tipologia === v.tipologia) && (!v.stato || b.stato === v.stato) && (!v.risorsa || b.risorsa === v.risorsa)); };

/** Avvisi della prenotazione: parola sempre presente, mai il solo colore. */
export function avvisi(c, b) {
  const sede = c.dati.sede, out = [];
  if (eAnnullata(b)) out.push(testoAnnullata(b));
  if (b.stato === 'In attesa' && minutiInAttesa(b) > 30) out.push('In attesa da ' + minutiInAttesa(b) + ' minuti');
  if (b.comunicazione && b.comunicazione.esito === 'sconosciuto') out.push('Comunicazione: esito sconosciuto');
  if (b.stato === 'In attesa' && !b.blocco) out.push('Non confermabile così: posti insufficienti');
  if (b.provenienza.dichiarata && M.attribuzione(sede, b) === 'da verificare') out.push('Provenienza dichiarata da verificare');
  const cl = sede.clienti.find(x => x.id === b.cliente);
  if (cl && (cl.marcatori || []).length) out.push(cl.marcatori.join(', '));
  if (b.occasione) out.push(b.occasione);
  return out;
}

export default function vistaFasce(c) {
  const v = vista(c), sede = c.dati.sede;
  const giorno = M.delGiorno(sede, v.data);
  const pv = (x) => (sede.cfg.tracciamenti.provenienze.find(p => p.id === x) || { nome: '—' }).nome;
  const fasce = M.fasce(sede, v.data);
  const conflitti = M.conflitti(sede, v.data);
  const corpo = !fasce.length ? h('div', { class: 'vuoto' }, h('span', null, h('b', null, 'Sede chiusa in questa giornata'), h('span', { class: 'piccolo' }, 'Giorni e fasce di apertura si configurano in Gestione › Sede.'))) :
    fasce.map(f => {
      const lista = filtra(c, giorno).filter(b => M.min(b.ora) >= M.min(f.da) && M.min(b.ora) < M.min(f.a)).sort((a, b) => a.ora.localeCompare(b.ora) || a.id.localeCompare(b.id));
      const attive = lista.filter(M.occupa);
      // disponibilità residua per cella e risorsa, nelle celle della fascia
      const celle = M.grigliaGiorno(sede, v.data).filter(x => x.fascia === f.id);
      const residuo = sede.risorse.filter(r => !v.risorsa || r.id === v.risorsa).map(r => ({ r, celle: celle.map(x => ({ ora: M.hhmm(x.m), ...M.cella(sede, v.data, r.id, x.m) })) }));
      return h('section', { class: 'sez fascia-oraria', 'data-fascia': f.id },
        h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, f.nome + ' · ' + f.da + '–' + f.a),
          h('span', { class: 'piccolo' }, lista.length + (lista.length === 1 ? ' prenotazione' : ' prenotazioni') + ' · ' + attive.reduce((n, b) => n + b.piloti, 0) + ' piloti')),
        residuo.map(({ r, celle: cc }) => h('div', { class: 'residuo', role: 'list', 'aria-label': 'Disponibilità residua · ' + r.nome },
          h('span', { class: 'piccolo', stile: 'font-weight:600;min-width:120px' }, r.nome),
          cc.map(x => h('span', { role: 'listitem', class: 'cel ' + (x.blocco ? 'blocco' : x.conflitto ? 'conflitto' : x.liberi === 0 ? 'pieno' : ''), title: x.blocco ? x.blocco.motivo : x.conflitto ? 'Conflitto: ' + x.usati + ' su ' + x.limite : x.liberi + ' posti liberi' },
            h('b', null, x.ora), x.blocco ? 'Bloccato' : x.conflitto ? 'Conflitto' : x.liberi === 0 ? 'Completo' : x.liberi + ' liberi')))),
        lista.length ? h('div', { class: 'tab-scroll' }, h('table', { class: 'dati' },
          h('thead', null, h('tr', null, ['Orario', 'Cliente o referente', 'Piloti', 'Mezzo', 'Servizio', 'Turni', 'Stato', 'Provenienza', 'Residua', 'Note e avvisi'].map((t, i) => h('th', { class: [2, 5, 8].includes(i) ? 'num' : null, scope: 'col' }, t)))),
          h('tbody', null, lista.map(b => {
            const cel = M.cella(sede, v.data, b.risorsa, M.min(b.ora));
            const av = avvisi(c, b);
            return h('tr', { class: 'cliccabile' + (eAnnullata(b) ? ' annullata' : '') + (eNuova(b) ? ' nuova' : ''), tabindex: '0', 'data-prenotazione': b.id, onClick: () => apri(c, b), onKeydown: e => { if (e.key === 'Enter') apri(c, b); } },
              h('td', null, eNuova(b) ? h('span', { class: 'badge-nuova' }, 'NUOVA') : null, h('b', null, b.ora)), h('td', null, c.F.nomeCliente(sede, b)), h('td', { class: 'num' }, String(b.piloti)), h('td', null, M.tipologia(sede, b.tipologia).nome),
              h('td', null, M.servizio(sede, b.servizio).nome), h('td', { class: 'num' }, String(b.turni)), h('td', null, stato(b.stato === 'In attesa' && minutiInAttesa(b) > 30 ? 'stop' : ST_PRENOTAZIONE[b.stato] || 'neu', parolaStato(b))), h('td', null, pv(b.provenienza.tecnica)),
              h('td', { class: 'num' }, cel.blocco ? 'Bloccato' : cel.conflitto ? 'Conflitto' : String(cel.liberi)),
              h('td', { class: 'note-cel' }, av.length ? av.map(a => h('span', { class: 'avv' }, a)) : (b.note || '—')));
          })))) : h('p', { class: 'piccolo' }, 'Nessuna prenotazione in questa fascia con i filtri scelti.'));
    });
  return h('div', { class: 'colonna' },
    navigaGiorni(c), filtriPrenotazioni(c, { risorsa: true }),
    conflitti.length ? h('div', { class: 'nota-ruolo avviso-box', role: 'alert' }, icona(ICONE.info, 18, { spessore: '2' }),
      h('span', null, h('b', null, conflitti.length + (conflitti.length === 1 ? ' conflitto da gestire: ' : ' conflitti da gestire: ')), conflitti.map(x => x.ora + ' · ' + x.motivo).join(' · '), '. Le prenotazioni confermate non si annullano in silenzio.')) : null,
    corpo);
}
