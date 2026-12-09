// KeiPaddock · Prezzi e regole economiche di tutto l'ecosistema.
// Qui si vedono le regole decise e si propongono modifiche: decide solo la Direzione. Nessuna cifra inventata:
// una voce non decisa resta «Da decidere», mai zero. I prezzi in vigore delle app restano nei loro listini (Stripe).
import { h, tabella, conferma, esito, stato } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { LISTINI } from '../../dati/ecosistema-demo.js';
import { ICONE_KP, testa, mancante, sola } from './_kp.js';

const st = { proposte: [], esito: '', prodotto: '' };

export default {
  id: 'prezzi', titolo: 'Prezzi e regole', icona: ICONE_KP.prezzi, gruppo: 'Soldi',
  render(c) {
    const s = c.sessione;
    const puoProporre = puoAdmin(s, 'prezzi.proponi'), puoApprovare = puoAdmin(s, 'prezzi.approva');
    const prodotti = [...new Set(LISTINI.map(l => l.prodotto))];
    const righe = LISTINI.filter(l => !st.prodotto || l.prodotto === st.prodotto);
    const proponi = async (l) => {
      const ok = await conferma({ titolo: 'Proporre una modifica?', etichetta: 'Proponi', azione: 'mandare alla Direzione una proposta su «' + l.voce + '»', perimetro: l.prodotto,
        conseguenze: ['la regola in vigore non cambia finché la Direzione non approva', 'la proposta resta nello storico'], responsabilita: 'Chi propone; decide la Direzione', campoMotivo: 'Proposta (valore e motivo)' });
      if (!ok) return;
      st.proposte.unshift({ id: 'pr' + Date.now(), voce: l.voce, prodotto: l.prodotto, testo: ok.motivo || '', stato: 'attesa', chi: s.nome });
      c.F.registra(s, 'prezzi.proposta', l.prodotto + ' · ' + l.voce, ok.motivo || ''); st.esito = 'Proposta mandata alla Direzione'; c.ridisegna();
    };
    const decidi = async (p, si) => {
      const ok = await conferma({ titolo: si ? 'Approvare la proposta?' : 'Respingere la proposta?', etichetta: si ? 'Approva' : 'Respingi', azione: (si ? 'approvare' : 'respingere') + ' la proposta su «' + p.voce + '»', perimetro: p.prodotto,
        conseguenze: si ? ['nel concept la proposta risulta approvata', 'nel prodotto: aggiornare il Documento ponte e poi i listini'] : ['la regola in vigore resta com’è'], responsabilita: 'Direzione', provvisorio: 'Simulazione: nessun listino reale cambia da qui.' });
      if (!ok) return;
      p.stato = si ? 'approvata' : 'respinta'; c.F.registra(s, si ? 'prezzi.approvata' : 'prezzi.respinta', p.prodotto + ' · ' + p.voce); st.esito = 'Proposta ' + p.stato; c.ridisegna();
    };
    return h('div', { class: 'kp' },
      testa('Prezzi e regole economiche · concept', 'Le regole di tutto l’ecosistema, in un posto', 'Prezzi e contratti li decide la Direzione: da qui si leggono le regole in vigore e si propongono modifiche.'),
      st.esito ? esito(st.esito + ' · registrata nel registro delle azioni') : null,
      puoProporre ? null : sola('vedi le regole senza proporre modifiche.'),
      h('div', { class: 'kp-filtri' }, h('label', { class: 'kp-campo' }, h('span', null, 'Prodotto'),
        h('select', { id: 'kp-pz-prod', onChange: e => { st.prodotto = e.target.value; c.ridisegna(); } }, [h('option', { value: '' }, 'Tutti')].concat(prodotti.map(p => h('option', { value: p, selected: st.prodotto === p ? true : null }, p)))))),
      tabella([
        { t: 'Prodotto', v: r => h('b', null, r.prodotto) },
        { t: 'Voce', v: r => r.voce },
        { t: 'Regola', v: r => mancante(r.valore, 'Da decidere') },
        { t: 'Stato', v: r => r.stato === 'ok' ? stato('ok', 'Decisa') : stato('dec', 'Da decidere') },
        { t: 'Chi l’ha decisa', v: r => h('span', { class: 'piccolo' }, r.quando) },
        { t: '', v: r => puoProporre ? h('button', { class: 'btn', 'data-proponi': r.id, onClick: () => proponi(r) }, 'Proponi') : null },
      ], righe),
      h('section', { class: 'kp-blocco', 'aria-labelledby': 'kp-prop' }, h('h2', { class: 'h-blk', id: 'kp-prop' }, 'Proposte'),
        st.proposte.length ? st.proposte.map(p => h('div', { class: 'riga', 'data-proposta': p.stato },
          h('div', { class: 'c' }, h('span', { class: 'tipo' }, p.prodotto + ' · ' + p.chi), h('span', { class: 'tt' }, p.voce), p.testo ? h('span', { class: 'st' }, p.testo) : null),
          p.stato === 'attesa' ? stato('dec', 'In attesa della Direzione') : stato(p.stato === 'approvata' ? 'ok' : 'warn', p.stato === 'approvata' ? 'Approvata' : 'Respinta'),
          p.stato === 'attesa' && puoApprovare ? h('span', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', onClick: () => decidi(p, true) }, 'Approva'), h('button', { class: 'btn', onClick: () => decidi(p, false) }, 'Respingi')) : null))
          : h('div', { class: 'vuoto' }, h('span', null, h('b', null, 'Nessuna proposta aperta'), h('span', { class: 'piccolo' }, 'Le proposte arrivano da «Proponi» accanto a ogni regola.')))),
      h('p', { class: 'piccolo' }, 'I prezzi in vigore di KartLab Pro e KartLab Pro Rental restano quelli pubblicati sui loro siti; il listino del Programma piste è ancora una proposta.'));
  },
};
