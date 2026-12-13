// KeiPaddock Manager · Esiti (IKB-01). Il circuito segna «presentato» o «no-show» per le prenotazioni arrivate da KeiPaddock,
// entro 12 ore dall'inizio del turno. Poi la prenotazione si blocca e, se non è stata segnata, vale come svolta.
// Il pagamento del turno resta in pista. Regole uguali a keipaddock.segna_esito (migrazione 20261201090000).
import { h, ICONE, conferma, riga, sezione } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as M from '../../core/motore.js';
import * as IK from '../../core/regole-portale.js';
import { testata, setEsito } from './_voce.js';

const presenti = {};
const quando = (c, x) => (x.data === c.F.oggi() ? 'oggi alle ' : x.data === M.piuGiorni(c.F.oggi(), 1) ? 'domani alle ' : M.dataBreve(x.data) + ' alle ') + x.ora;

export default {
  id: 'esiti', titolo: 'Presenze KeiPaddock', icona: ICONE.spunta,
  render(c) {
    if (!c.F.ikbEsiti) return h('div', null, testata(c, 'esiti', 'Presenze KeiPaddock'), h('p', { class: 'nota-ruolo' }, 'Gli esiti KeiPaddock non sono ancora collegati al database in questa modalità.'));
    const righe = c.F.ikbEsiti(c.sessione, c.pid);
    const puo = puoPartner(c.ctx, 'prenotazione.modifica');
    const segna = async (x, esito) => {
      const n = esito === 'presentato' ? (presenti[x.id] || x.piloti) : null;
      if (esito === 'no_show') {
        const ok = await conferma({ titolo: 'Segnare il no-show?', etichetta: 'Segna no-show', azione: 'segnare che il pilota non si è presentato', perimetro: x.servizio + ' · ' + quando(c, x),
          conseguenze: ['nessuna quota KeiPRO per questa prenotazione', 'dove c’è il Rental, i tempi registrati fanno da prova del nove', 'l’esito non si cambia più dal Manager'], responsabilita: 'circuito' });
        if (!ok) return;
      }
      const r = c.F.ikbSegna(c.sessione, c.pid, x.id, esito, n);
      setEsito('esiti', r.ok ? (esito === 'presentato' ? 'Presentati ' + n + ' su ' + x.piloti : 'No-show segnato') + ' · ' + x.servizio + ' ' + quando(c, x) : 'Non registrato: ' + r.motivo);
      c.ridisegna();
    };
    const riga1 = (x) => {
      const st = IK.ST_ESITO[x.esito], parola = IK.ESITI[x.esito][0];
      const sotto = [x.piloti + (x.piloti === 1 ? ' pilota' : ' piloti') + (x.presenti && x.esito === 'presentato' ? ' · presenti ' + x.presenti : ''), x.cliente || 'Cliente (dato non visibile)', 'si paga in pista'].join(' · ');
      const azioni = x.segnabile && puo ? h('div', { class: 'azioni-esito', stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
        x.piloti > 1 ? h('label', { class: 'campo compatto', stile: 'flex-direction:row;align-items:center;gap:6px' }, h('span', null, 'Presenti'),
          h('select', { 'data-presenti': x.id, onChange: e => { presenti[x.id] = Number(e.target.value); } },
            Array.from({ length: x.piloti }, (_, i) => x.piloti - i).map(v => h('option', { value: String(v), selected: (presenti[x.id] || x.piloti) === v ? true : null }, String(v))))) : null,
        h('button', { class: 'btn pieno', onClick: () => segna(x, 'presentato') }, 'Presentato'),
        h('button', { class: 'btn', onClick: () => segna(x, 'no_show') }, 'No-show')) : null;
      const nota = x.segnabile ? 'Segnabile fino a ' + quando(c, x.scadenza) + '. Se non segni nulla, la prenotazione vale come svolta.'
        : x.bloccata ? 'Bloccata: sono passate 12 ore dall’inizio del turno. Per correggere serve KeiPRO.'
        : x.esito === 'prenotata' ? 'Si segna dall’inizio del turno.' : null;
      return h('div', { 'data-esito-riga': x.id, 'data-esito': x.esito, stile: 'display:flex;flex-direction:column;gap:6px' },
        riga({ tipo: quando(c, x), titolo: x.servizio, sotto, nota, st, stParola: (x.bloccata ? 'Bloccata · ' : '') + parola }), azioni);
    };
    const daSegnare = righe.filter(x => x.segnabile), inArrivo = righe.filter(x => !x.segnabile && x.esito === 'prenotata' && !x.iniziato), chiuse = righe.filter(x => !x.segnabile && !(x.esito === 'prenotata' && !x.iniziato));
    return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      testata(c, 'esiti', 'Presenze KeiPaddock', 'ieri, oggi e domani'),
      h('p', { class: 'testo2' }, 'Le prenotazioni arrivate da KeiPaddock si pagano in pista. Segna chi si è presentato e chi no entro 12 ore dall’inizio del turno: sui no-show non c’è nessuna quota. Per i gruppi indica quanti piloti si sono presentati.'),
      sezione('Da segnare', daSegnare.map(riga1), daSegnare.length),
      sezione('In arrivo', inArrivo.map(riga1), inArrivo.length),
      sezione('Chiuse', chiuse.map(riga1), chiuse.length));
  },
};
