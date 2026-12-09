// KeiPaddock · Soldi: entrate per fonte, abbonamenti alle app, quote ai partner, rendiconti ai circuiti.
// I versamenti delle quote gara restano in Economia (già collegati al modello di KeiPaddock). Nessuna coordinata bancaria qui.
import { h, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin, vistaAdmin } from '../../core/permessi.js';
import { OGGI_ECO, ENTRATE, ABBONAMENTI, QUOTE_PARTNER, RENDICONTI } from '../../dati/ecosistema-demo.js';
import { ICONE_KP, eur, num, mancante, testa, riquadri, conSchede, sola, DEMO } from './_kp.js';

const stato = { pagate: new Set(), esito: '' };

function entrate() {
  const noti = ENTRATE.filter(e => e.incassato !== null);
  const tot = noti.reduce((a, e) => a + e.incassato, 0), gir = noti.reduce((a, e) => a + (e.daGirare || 0), 0);
  return h('div', { class: 'kp-col' },
    riquadri([['Incassato nel mese', eur(tot)], ['Da girare', eur(gir), 'a circuiti e partner'], ['Resta a KeiPRO', eur(tot - gir), 'provvisorio finché due quote non sono decise'], ['Fonti senza importo', ENTRATE.length - noti.length, 'canone del Programma piste']]),
    tabella([
      { t: 'Fonte', v: r => h('span', { class: 'kp-cella' }, h('b', null, r.fonte), h('span', { class: 'piccolo' }, r.chi)) },
      { t: 'Incassato', num: true, v: r => mancante(eur(r.incassato)) },
      { t: 'Da girare', num: true, v: r => mancante(eur(r.daGirare), r.incassato === null ? '—' : 'Da definire') },
      { t: 'Regola', v: r => h('span', { class: 'piccolo' }, r.regola) },
    ], ENTRATE),
    h('p', { class: 'piccolo' }, 'Le quote d’iscrizione alle gare sono incassate per conto dei circuiti: i versamenti con la causale e i codici dei piloti stanno in ', h('a', { href: '#/admin/economia' }, 'Gare e KeiPaddock › Versamenti gare'), '.'));
}

function abbonamenti() {
  const a = ABBONAMENTI;
  return h('div', { class: 'kp-col' },
    tabella([{ t: 'App', v: r => h('b', null, r.app) }, { t: 'Free', num: true, v: r => num(r.free) }, { t: 'In prova', num: true, v: r => mancante(num(r.prova), 'Non prevista') },
      { t: 'Pro paganti', num: true, v: r => num(r.pro) }, { t: 'Disdette nel mese', num: true, v: r => num(r.disdette) }], a.app),
    h('h2', { class: 'h-blk' }, 'Da dove arrivano gli abbonamenti Pro'),
    tabella([{ t: 'Origine', v: r => r.origine }, { t: 'Abbonati', num: true, v: r => num(r.n) }, { t: 'Quota dovuta', v: r => h('span', { class: 'piccolo' }, r.quota) }], a.origini),
    h('p', { class: 'piccolo' }, 'Regola decisa il 1/12/2026: chi si abbona dall’app, dal sito o da KeiPaddock non genera quote; resta la commissione al circuito per gli abbonamenti Rental fatti dal QR in pista.'));
}

function quote(c) {
  const puo = puoAdmin(c.sessione, 'soldi.segna_pagata');
  const righe = QUOTE_PARTNER.map(q => ({ ...q, stato: stato.pagate.has(q.id) ? 'Pagata' : q.stato }));
  const daPagare = righe.filter(q => q.stato === 'Da pagare');
  const segna = async (q) => {
    const ok = await conferma({ titolo: 'Segnare la quota come pagata?', etichetta: 'Segna pagata', azione: 'registrare il bonifico della quota', perimetro: q.partner + ' · ' + eur(q.importo),
      conseguenze: ['la quota esce da «Da pagare»', 'resta nello storico del partner'], responsabilita: 'KeiPRO (amministrazione)', provvisorio: 'Simulazione: nessun bonifico parte da qui.' });
    if (!ok) return;
    c.F.registra(c.sessione, 'quota.pagata', q.partner, eur(q.importo));
    stato.pagate.add(q.id); stato.esito = 'Quota di ' + q.partner + ' segnata come pagata · registrata nel registro delle azioni'; c.ridisegna();
  };
  return h('div', { class: 'kp-col' },
    stato.esito ? esito(stato.esito) : null,
    riquadri([['Da pagare', daPagare.length, eur(daPagare.reduce((a, q) => a + (q.importo || 0), 0))], ['Da calcolare', righe.filter(q => q.stato === 'Da calcolare').length, 'a fine mese'], ['In attesa di una decisione', righe.filter(q => q.importo === null).length, 'percentuale non decisa']]),
    tabella([
      { t: 'Partner', v: r => h('span', { class: 'kp-cella' }, h('b', null, r.partner), h('span', { class: 'piccolo' }, r.tipo)) },
      { t: 'Base di calcolo', v: r => r.base },
      { t: 'Quota', num: true, v: r => mancante(eur(r.importo, true), 'Da decidere') },
      { t: 'Scadenza', v: r => r.scadenza },
      { t: 'Stato', v: r => h('span', { class: 'kp-azioni' }, h('span', { 'data-stato-quota': r.stato }, r.stato),
        puo && r.stato === 'Da pagare' ? h('button', { class: 'btn', onClick: () => segna(r) }, 'Segna pagata') : null) },
    ], righe),
    puo ? null : sola('vedi le quote, non le segni come pagate.'));
}

function rendiconti() {
  return h('div', { class: 'kp-col' },
    h('p', { class: 'kp-sotto' }, 'Modello deciso: il pilota paga in pista al circuito; a fine mese KeiPRO fattura al circuito canone e quote per pilota servito, con il rendiconto. Per ora nessuna fattura automatica.'),
    tabella([{ t: 'Circuito', v: r => h('b', null, r.circuito) }, { t: 'Piloti serviti da KeiPaddock', num: true, v: r => num(r.piloti) },
      { t: 'Quote del mese', num: true, v: r => eur(r.quote) }, { t: 'Canone', num: true, v: r => mancante(eur(r.canone)) }, { t: 'Stato', v: r => r.stato }], RENDICONTI),
    h('p', { class: 'piccolo' }, 'Totale da fatturare non calcolabile finché il canone del Programma piste non è deciso: nessun canone diventa zero.'));
}

export default {
  id: 'soldi', titolo: 'Soldi', icona: ICONE_KP.soldi, gruppo: 'Soldi',
  render(c) {
    return h('div', { class: 'kp' },
      testa('Soldi · ' + OGGI_ECO.mese + ' · dati dimostrativi', 'Quanto entra, quanto si gira, quanto resta', DEMO),
      vistaAdmin(c.sessione, 'soldi') !== 'completa' ? sola('Il tuo ruolo vede i conti senza poterli modificare.') : null,
      ...conSchede(c, 'soldi', [
        { id: 'entrate', t: 'Entrate', render: entrate },
        { id: 'abbonamenti', t: 'Abbonamenti', render: abbonamenti },
        { id: 'quote', t: 'Quote ai partner', render: quote },
        { id: 'rendiconti', t: 'Rendiconti ai circuiti', render: rendiconti },
      ]));
  },
};
