// Prenotazioni · un solo sistema, una vista semplice, Giornata, più Da gestire ed Elenco (PREN-SEMPLICE-01);
// Fasce orarie e Timeline (direttive 0.2 n. 2 e 5) restano a un tocco in fondo alla pagina.
// Coda «Da gestire» (decisione 4), alternative (decisione 7), chiusura della giornata (decisione 10).
import { h, ICONE, conferma, riga, schedeTab } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as M from '../../core/motore.js';
import { testata, nessunDato, agisci, vista, navigaGiorni } from './_voce.js';
import { codaDaGestire } from './oggi.js';
import vistaGiornata from './viste/giornata.js';
import vistaFasce from './viste/fasce.js';
import vistaTimeline from './viste/timeline.js';
import vistaElenco from './viste/elenco.js';
import { bloccoNuove, interruttoreAvvisi, nuoveDi, controllaNovita } from './avvisi.js';

// Chiusura collettiva della giornata (T8): il gestore certifica presentati e serviti; nessuna conferma automatica;
// le righe non certificate restano sospese e visibili; gli extra serviti diventano unità distinte (11.14).
const cert = {};
function chiusura(c) {
  const sede = c.dati.sede, v = vista(c), data = v.data;
  const lista = M.delGiorno(sede, data).filter(b => M.VALIDE.includes(b.stato)).sort((a, b) => a.ora.localeCompare(b.ora));
  const k = sede.id + data, sc = cert[k] || (cert[k] = {});
  const chiusa = (sede.giornateChiuse || []).includes(data);
  return h('section', { class: 'sez chiusura', 'data-chiusura': data },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Chiusura della giornata · ' + M.dataBreve(data)), h('span', { class: 'piccolo' }, chiusa ? 'chiusa' : lista.length + ' prenotazioni da certificare')),
    navigaGiorni(c),
    h('p', { class: 'piccolo' }, 'Segna chi si è presentato e chi è stato servito. Le righe non segnate restano sospese e visibili: nessuna conferma automatica. Unità e valore servono solo alla misurazione in simulazione.'),
    lista.length ? h('div', { class: 'tab-scroll' }, h('table', { class: 'dati elenco' }, h('thead', null, h('tr', null, ['Ora', 'Cliente', 'Servizio', 'Piloti', 'Extra', 'Presentato', 'Servito'].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', null, lista.map(b => { const x = sc[b.id] || (sc[b.id] = { presentato: !!b.presentata, servito: !!b.servita });
        return h('tr', { 'data-certifica': b.id }, h('td', null, b.ora), h('td', null, c.F.nomeCliente(sede, b)), h('td', null, M.servizio(sede, b.servizio).nome), h('td', { class: 'num' }, String(b.piloti)),
          h('td', null, (b.extra || []).filter(e => e.stato !== 'annullato').map(e => e.nome || e.id).join(', ') || '—'),
          h('td', null, h('input', { type: 'checkbox', 'aria-label': 'Presentato', checked: x.presentato ? true : null, disabled: chiusa ? true : null, onChange: e => { x.presentato = e.target.checked; if (!x.presentato) x.servito = false; c.ridisegna(); } })),
          h('td', null, h('input', { type: 'checkbox', 'aria-label': 'Servito', checked: x.servito ? true : null, disabled: chiusa || !x.presentato ? true : null, onChange: e => { x.servito = e.target.checked; c.ridisegna(); } }))); })))) : h('p', { class: 'piccolo' }, 'Nessuna prenotazione valida in questa giornata.'),
    chiusa ? h('p', { class: 'esito' }, 'Giornata chiusa e certificata.') : h('button', { class: 'btn pieno', stile: 'align-self:flex-start', 'aria-disabled': lista.length ? 'false' : 'true', onClick: async () => {
      if (!lista.length) return;
      const nS = Object.values(sc).filter(x => x.servito).length;
      const ok = await conferma({ titolo: 'Chiudere la giornata del ' + M.dataBreve(data) + '?', etichetta: 'Chiudi la giornata', azione: 'certificare presentati e serviti in modo collettivo',
        perimetro: sede.nome + ' · ' + M.dataBreve(data) + ' · ' + nS + ' serviti su ' + lista.length, conseguenze: ['prenotato, erogato e incassato dichiarato diventano definitivi', 'le righe non certificate restano sospese e visibili', 'gli eventi di misurazione si registrano in simulazione'], responsabilita: 'personale del circuito' });
      if (!ok) return;
      const r = c.F.chiudiGiornata(c.pid, data, sc);
      agisci(c, 'prenotazioni', 'giornata.chiudi', M.dataBreve(data), 'Giornata chiusa · ' + r.servite + ' servite, ' + r.sospese + ' sospese'); c.ridisegna();
    } }, 'Chiudi la giornata'));
}

const VISTE = [['giornata', 'Giornata'], ['gestire', 'Da gestire'], ['elenco', 'Elenco']];
const ALTRE = [['fasce', 'Posti per orario'], ['timeline', 'Timeline']];
const scelta = {};

function alternative(c, sel) {
  const sede = c.dati.sede;
  // fino a 3 alternative strutturate, con posti per l'intero gruppo, nella stessa giornata o nei giorni successivi
  const alt = [];
  for (let d = sel.data, i = 0; i < 7 && alt.length < 3; d = M.piuGiorni(d, 1), i++)
    for (const o of M.orari(sede, { data: d, servizio: sel.servizio, piloti: sel.piloti, turni: sel.turni, dopo: d === c.F.oggi() ? c.F.ora() : null }))
      if (o.ok && !(d === sel.data && o.ora === sel.ora) && alt.length < 3) alt.push({ id: d + ' ' + o.ora, data: d, ora: o.ora, liberi: o.liberi });
  const scelte = new Set(alt.map(a => a.id));
  const v = M.verifica(sede, { ...sel, escludi: sel.id });
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
    h('a', { class: 'btn-testo', href: '#/p/' + c.pid + '/prenotazioni', stile: 'align-self:flex-start' }, '← Prenotazioni'),
    testata(c, 'prenotazioni', 'Proponi alternative', M.servizio(sede, sel.servizio).nome + ' · ' + M.dataBreve(sel.data) + ' · turno richiesto ' + sel.ora),
    h('p', { class: 'testo2' }, (v.ok ? 'Il turno richiesto ha posti, ma il cliente può preferire un altro orario.' : v.motivo + '.') + ' Un gruppo non si conferma mai solo in parte: riduzioni o suddivisioni sono proposte che il referente deve accettare.'),
    alt.length ? h('fieldset', { stile: 'border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px' },
      h('legend', { class: 'h-blk', stile: 'margin-bottom:8px' }, 'Alternative (al massimo 3)'),
      alt.map(t => h('label', { class: 'riga', stile: 'cursor:pointer' }, h('input', { type: 'checkbox', checked: true, onChange: e => e.target.checked ? scelte.add(t.id) : scelte.delete(t.id) }),
        h('span', { class: 'c' }, h('span', { class: 'tt' }, M.dataLunga(t.data) + ' · turno ' + t.ora), h('span', { class: 'st' }, t.liberi + ' posti liberi per ' + sel.piloti + ' piloti'))))) : h('p', null, 'Nessun turno con posti sufficienti per l’intero gruppo nei prossimi 7 giorni.'),
    h('div', { stile: 'display:flex;gap:8px' },
      h('button', { class: 'btn pieno', 'aria-disabled': alt.length ? 'false' : 'true', onClick: async () => {
        if (!alt.length || !scelte.size) return;
        const ok = await conferma({ titolo: 'Inviare ' + scelte.size + (scelte.size === 1 ? ' alternativa?' : ' alternative?'), etichetta: 'Invia le alternative', azione: 'proporre i turni scelti in un’unica operazione',
          perimetro: c.F.nomePartner(c.pid) + ' · ' + M.servizio(sede, sel.servizio).nome, conseguenze: ['i turni proposti restano bloccati temporaneamente fino alla risposta', 'l’esito della comunicazione si traccia separatamente', 'nessun invio reale nella versione dimostrativa'], responsabilita: c.ctx.tipo === 'delega' ? 'KeiPRO per conto del partner, con delega valida' : 'operatore del circuito' });
        if (!ok) return;
        c.F.scriviSede(c.pid, s => { s.prenotazioni.find(x => x.id === sel.id).stato = 'Alternative proposte'; });
        agisci(c, 'prenotazioni', 'prenotazione.alternative', sel.id, 'Alternative inviate'); c.vai('#/p/' + c.pid + '/prenotazioni');
      } }, 'Invia le alternative'), h('a', { class: 'btn', href: '#/p/' + c.pid + '/prenotazioni' }, 'Annulla')));
}

/** Contatore rosso sulla voce del menu: prenotazioni nuove da oggi in avanti. */
const conta = (dati, oggi) => { const n = dati && dati.sede ? nuoveDi(dati.sede, oggi).length : 0; return n ? { n, lvl: 4 } : null; };
export default {
  conta, osserva: controllaNovita,
  id: 'prenotazioni', titolo: 'Prenotazioni', icona: ICONE.prenotazioni,
  render(c) {
    const d = c.dati;
    if (!d || !d.sede) return h('div', null, testata(c, 'prenotazioni', 'Prenotazioni'), nessunDato(c));
    const sede = d.sede;
    const vistaId = VISTE.concat(ALTRE).find(x => x[0] === c.id) ? c.id : null;
    const sel = c.id && !vistaId ? sede.prenotazioni.find(b => b.id === c.id) : null;
    if (sel) return alternative(c, sel);
    const att = vistaId || scelta[sede.id] || 'giornata';
    const v = vista(c);
    let corpo;
    const coda = codaDaGestire(c, 'prenotazioni', 'tutto'), nCoda = coda.querySelectorAll('.riga').length;
    if (att === 'giornata') corpo = vistaGiornata(c);
    else if (att === 'fasce') corpo = vistaFasce(c);
    else if (att === 'timeline') corpo = vistaTimeline(c);
    else if (att === 'elenco') corpo = vistaElenco(c);
    else corpo = h('div', { class: 'colonna' }, coda, puoPartner(c.ctx, 'giornata.chiudi') ? chiusura(c) : null);
    return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      testata(c, 'prenotazioni', 'Prenotazioni', att === 'gestire' ? 'coda delle richieste' : M.dataBreve(v.data),
        puoPartner(c.ctx, 'prenotazione.nuova') ? h('a', { class: 'btn pieno', href: '#/p/' + c.pid + '/nuova' }, '+ Nuova') : null),
      bloccoNuove(c, att === 'giornata' ? b => b.data !== v.data : undefined),   // quelle del giorno scelto sono già nella lista, con «NUOVA»
      schedeTab(VISTE.map(([id, t]) => [id, id === 'gestire' && nCoda ? [t, h('span', { class: 'pg-conta' }, String(nCoda))] : t]), att, (x) => { scelta[sede.id] = x; c.vai('#/p/' + c.pid + '/prenotazioni/' + x); }),
      corpo,
      h('div', { class: 'pg-altro' }, ALTRE.map(([id, t]) => h('a', { class: 'btn-testo', href: '#/p/' + c.pid + '/prenotazioni/' + id, 'aria-current': id === att ? 'page' : null }, t)), interruttoreAvvisi(c)));
  },
};
