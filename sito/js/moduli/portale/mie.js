// KeiPaddock · Le mie prenotazioni (IKB-01). Con l'account: esito, disdetta gratuita fino a 2 ore prima, video on-board pagato online.
// Il turno si paga sempre in pista al circuito. Nella demo il pagamento del video è simulato in modalità test: nessun addebito.
import { h, conferma } from '../../core/ui.js';
import * as IK from '../../core/regole-portale.js';
import { L, T, guscio, euro, prezzoP, dataEstesa, accessoPilota } from './comune.js';

let messaggio = '';
const eur = (cent) => euro(cent / 100);

export default function miePrenotazioni(c) {
  const a = c.F.account();
  // sito vero: i turni si prenotano ancora con il collegamento personale; con l'account si vedono gare e avvisi
  const conTurni = !!c.F.ikbMie;
  const titolo = conTurni ? L('Le mie prenotazioni KeiPaddock', 'My KeiPaddock bookings') : L('Le mie gare', 'My races');
  if (!a) return guscio(c, h('div', { class: 'colonna' }, h('h1', { class: 'h-pag' }, titolo),
    h('p', { class: 'testo2' }, L('Su KeiPaddock si prenota con il tuo account, lo stesso di KartLab Pro.', 'On KeiPaddock you book with your account, the same as KartLab Pro.')),
    accessoPilota(c, { id: 'mie-acc', etichettaDemo: L('Entra con l’account (simulato)', 'Sign in (simulated)') })), { attiva: 'account' });
  const R = conTurni ? c.F.regolePortale() : null;
  const lista = conTurni ? c.F.ikbMie() : null;
  if (c.F.gareCaricate && !c.F.gareCaricate()) c.F.preparaGare().then(() => c.ridisegna());
  const gare = c.F.mieIscrizioni ? c.F.mieIscrizioni() : [];
  const prof = c.F.mioProfilo ? c.F.mioProfilo() : null;
  const avvisi = c.F.mieiAvvisi ? c.F.mieiAvvisi() : [], nonLetti = avvisi.filter(v => !v.letto).length;
  const STATO_ISC = { in_attesa: L('In attesa del pagamento', 'Awaiting payment'), iscritta: L('Iscritto', 'Entered'), presente: L('Presente', 'Present'), assente: L('Assente', 'Absent'), annullata_pilota: L('Annullata da te', 'Cancelled by you'), annullata_circuito: L('Annullata dal circuito', 'Cancelled by the circuit') };
  const annullaGara = async (i) => {
    const ok = await conferma({ titolo: L('Annullare l’iscrizione?', 'Cancel the entry?'), etichetta: L('Annulla l’iscrizione', 'Cancel entry'), azione: L('annullare l’iscrizione alla gara', 'cancel the race entry'),
      perimetro: i.gara.titolo + ' · ' + dataEstesa(i.gara.giorno), conseguenze: [L('la quota pagata ti viene rimborsata', 'the fee you paid is refunded')], responsabilita: L('pilota', 'driver') });
    if (!ok) return;
    const r = await c.F.annullaIscrizione(i.id); messaggio = r && r.ok ? (r.rimborso ? L('Iscrizione annullata: la quota ti sarà rimborsata.', 'Entry cancelled: the fee will be refunded.') : L('Iscrizione annullata.', 'Entry cancelled.')) : (r && r.motivo) || ''; c.ridisegna();
  };
  const sezGare = gare.length ? h('section', { class: 'p-sez', 'data-mie-gare': '' }, h('h2', { class: 'h-blk' }, L('Le mie gare', 'My races')),
    gare.map(i => h('section', { class: 'pannello', 'data-iscrizione': i.codice, stile: 'padding:16px;display:flex;flex-direction:column;gap:8px' },
      h('span', { class: 'piccolo' }, i.gara.circuito), h('b', null, i.gara.titolo + (i.squadra ? ' · ' + i.squadra : '')),
      h('span', null, dataEstesa(i.gara.giorno) + ' · ' + L('codice ', 'code ') + i.codice + (i.categoria ? ' · ' + i.categoria : '')),
      h('div', { class: 'kv' }, h('span', null, L('Stato', 'Status')), h('b', null, STATO_ISC[i.stato] + (i.stato === 'assente' && !i.saldata ? L(' · quota da saldare', ' · fee to pay') : ''))),
      i.quota_cent != null ? h('div', { class: 'kv' }, h('span', null, L('Quota · ', 'Fee · ') + ({ pagato: L('pagata online', 'paid online'), in_attesa: L('pagamento in corso', 'payment in progress'), da_rimborsare: L('da rimborsare', 'to be refunded'), rimborsato: L('rimborsata', 'refunded') }[i.pagamento_stato] || L('in pista', 'at the track'))), h('b', null, eur(i.quota_cent))) : null,
      i.licenza_stato === 'da_verificare' ? h('p', { class: 'piccolo' }, L('Licenza da verificare in pista, alle verifiche.', 'Licence to be checked at scrutineering.')) : null,
      i.annullabile ? h('div', { class: 'p-azioni' }, h('button', { class: 'btn', 'data-annulla-gara': i.codice, onClick: () => annullaGara(i) }, L('Annulla l’iscrizione', 'Cancel entry')),
        h('a', { class: 'btn-testo', href: '#/portale/gare/' + i.gara.slug }, L('Pagina della gara', 'Race page'))) : null))) : null;
  const avvisoSospeso = prof && prof.congelato ? h('section', { class: 'pannello p-sospeso', role: 'alert', 'data-profilo-sospeso': '', stile: 'padding:16px;display:flex;flex-direction:column;gap:6px' },
    h('b', null, L('Profilo sospeso', 'Profile on hold')),
    h('span', null, L('Risulti assente a una gara: finché la quota non è saldata non puoi prenotare turni né iscriverti ad altre gare.', 'You were absent from a race: until the fee is paid you can’t book sessions or enter other races.')),
    prof.da_saldare.map(d => h('span', { class: 'piccolo' }, d.gara + ' · ' + d.circuito + (d.quota_cent != null ? ' · ' + eur(d.quota_cent) : ''))),
    h('span', { class: 'piccolo' }, L('Paga al circuito: quando registra il pagamento, il profilo torna attivo.', 'Pay the circuit: once it records the payment, your profile is active again.'))) : null;
  const disdici = async (p) => {
    const ok = await conferma({ titolo: L('Disdire la prenotazione?', 'Cancel the booking?'), etichetta: L('Disdici', 'Cancel booking'), azione: L('disdire il turno', 'cancel the session'),
      perimetro: p.circuito + ' · ' + dataEstesa(p.data) + ' · ' + p.ora, conseguenze: [L('la disdetta è gratuita: non paghi nulla', 'cancelling is free: you pay nothing'), L('un video non ancora pagato si annulla', 'an unpaid video is cancelled')], responsabilita: L('pilota', 'driver') });
    if (!ok) return;
    const r = c.F.ikbDisdici(p.id); messaggio = r.ok ? L('Prenotazione disdetta, senza costi.', 'Booking cancelled at no cost.') : r.motivo; c.ridisegna();
  };
  const video = (p, id) => { const r = c.F.ikbScegliExtra(p.id, id); messaggio = r.ok ? L('Video aggiunto: completa il pagamento online.', 'Video added: complete the online payment.') : r.motivo; c.ridisegna(); };
  const paga = (x) => { const r = c.F.ikbPagaTestSimulato(x.id); messaggio = r.ok ? L('Pagamento di prova riuscito (modalità test, nessun addebito).', 'Test payment succeeded (test mode, no charge).') : L('Pagamento non riuscito', 'Payment failed'); c.ridisegna(); };
  return guscio(c, h('div', { class: 'colonna p-mie' },
    h('p', { class: 'data' }, a.email), h('h1', { class: 'h-pag' }, titolo),
    messaggio ? h('p', { class: 'esito', role: 'status' }, messaggio) : null,
    avvisoSospeso,
    avvisi.length ? h('section', { class: 'p-sez', 'data-avvisi': '' }, h('h2', { class: 'h-blk' }, L('Avvisi', 'Notices') + (nonLetti ? ' · ' + nonLetti + L(' nuovi', ' new') : '')),
      avvisi.map(v => h('section', { class: 'pannello', 'data-avviso': v.tipo, stile: 'padding:14px 16px;display:flex;flex-direction:column;gap:4px' + (v.letto ? ';opacity:.75' : '') },
        h('b', null, v.titolo), h('span', null, v.testo),
        v.letto ? null : h('button', { class: 'btn-testo', stile: 'align-self:flex-start', onClick: () => { c.F.avvisoLetto(v.id); c.ridisegna(); } }, L('Segna come letto', 'Mark as read'))))) : null,
    !lista ? null : lista.length ? lista.map(p => {
      const sceltiId = p.extra.filter(x => x.stato !== 'annullato').map(x => x.extra);
      const attiva = ['prenotata', 'presentato', 'svolta_automatica'].includes(p.esito);
      return h('section', { class: 'pannello p-ikb', 'data-ikb': p.id, 'data-esito': p.esito, stile: 'padding:16px;display:flex;flex-direction:column;gap:8px' },
        h('span', { class: 'piccolo' }, p.circuito), h('b', null, p.servizio),
        h('span', null, dataEstesa(p.data) + ' · ' + p.ora + ' · ' + p.piloti + ' ' + (p.piloti === 1 ? L('pilota', 'driver') : L('piloti', 'drivers'))),
        h('div', { class: 'kv' }, h('span', null, L('Stato', 'Status')), h('b', { 'data-stato-ikb': '' }, L(...IK.ESITI[p.esito]))),
        h('div', { class: 'kv' }, h('span', null, L('Turno · paghi in pista al circuito', 'Session · pay at the track')), h('b', null, prezzoP(p.prezzo) + L(' a pilota', ' per driver'))),
        p.esito === 'prenotata' ? h('p', { class: 'piccolo' }, p.disdicibile
          ? L('Disdetta gratuita fino a ' + dataEstesa(p.disdettaFino.data) + ' alle ' + p.disdettaFino.ora + '.', 'Free cancellation until ' + dataEstesa(p.disdettaFino.data) + ' at ' + p.disdettaFino.ora + '.')
          : L('Mancano meno di ' + R.disdettaOre + ' ore: per disdire contatta il Paddocker.', 'Less than ' + R.disdettaOre + ' hours left: contact the circuit to cancel.')) : null,
        p.extra.filter(x => x.stato !== 'annullato').map(x => h('div', { class: 'kv', 'data-video': x.extra }, h('span', null, T(x.nome) + ' · ' + (x.stato === 'pagato' ? L('pagato online', 'paid online') : L('da pagare online', 'to pay online'))),
          x.stato === 'pagato' ? h('b', null, eur(x.prezzoCent)) : h('button', { class: 'btn pieno', 'data-paga': x.extra, onClick: () => paga(x) }, L('Paga ', 'Pay ') + eur(x.prezzoCent) + L(' (prova)', ' (test)')))),
        attiva ? h('div', { class: 'p-azioni', stile: 'display:flex;gap:8px;flex-wrap:wrap' },
          R.extra.filter(e => !sceltiId.includes(e.id)).map(e => h('button', { class: 'btn', 'data-aggiungi-video': e.id, onClick: () => video(p, e.id) }, L('Aggiungi ', 'Add ') + T(e.nome).toLowerCase() + ' · ' + eur(e.prezzoCent))),
          p.disdicibile ? h('button', { class: 'btn', 'data-disdici': p.id, onClick: () => disdici(p) }, L('Disdici', 'Cancel')) : null,
          p.token ? h('a', { class: 'btn-testo', href: '#/portale/p/' + p.token }, L('Dettagli', 'Details')) : null) : null);
    }) : h('p', { class: 'testo2' }, L('Nessuna prenotazione KeiPaddock.', 'No KeiPaddock bookings.')),
    sezServizi(c),
    sezGare || (conTurni ? null : h('p', { class: 'testo2', 'data-nessuna-gara': '' }, L('Nessuna iscrizione a gare.', 'No race entries.'))),
    conTurni ? h('p', { class: 'piccolo' }, L('Il video on-board è un servizio di KeiPRO: si paga solo online. Demo: pagamenti simulati in modalità test, nessun addebito.', 'The on-board video is a KeiPRO service: online payment only. Demo: simulated test payments, no charge.'))
      : h('button', { class: 'btn', id: 'mie-esci', stile: 'align-self:flex-start', onClick: async () => { await c.F.esciPilota(); c.ridisegna(); } }, L('Esci', 'Sign out'))), { attiva: 'account' });
}

// SERVIZI-PISTA-01: richieste di ristorante, hotel, eventi… con la risposta della pista; si annullano finché non sono passate.
const ST_RICH = { Nuova: ['In attesa della pista', 'Waiting for the track'], Confermata: ['Confermata dalla pista', 'Confirmed by the track'], Rifiutata: ['Non disponibile', 'Not available'], Annullata: ['Annullata', 'Cancelled'] };
function sezServizi(c) {
  const lista = c.F.mieRichiesteStrutture ? c.F.mieRichiesteStrutture() : [];
  if (!lista.length) return null;
  const annulla = async (q) => {
    const ok = await conferma({ titolo: L('Annullare la richiesta?', 'Cancel the request?'), etichetta: L('Annulla la richiesta', 'Cancel request'), azione: L('annullare la richiesta alla pista', 'cancel the request to the track'),
      perimetro: q.circuito + ' · ' + q.struttura + ' · ' + dataEstesa(String(q.giorno).slice(0, 10)), conseguenze: [L('la pista vede che hai annullato', 'the track sees you cancelled')], responsabilita: L('pilota', 'driver') });
    if (!ok) return;
    const r = await c.F.annullaRichiestaStruttura(q.id); messaggio = r && r.ok ? L('Richiesta annullata.', 'Request cancelled.') : (r && r.motivo) || ''; c.ridisegna();
  };
  return h('section', { class: 'p-sez', 'data-mie-strutture': '' }, h('h2', { class: 'h-blk' }, L('Servizi delle piste', 'Track services')),
    lista.map(q => h('section', { class: 'pannello', 'data-mia-richiesta': q.id, stile: 'padding:16px;display:flex;flex-direction:column;gap:6px' },
      h('span', { class: 'piccolo' }, q.circuito), h('b', null, q.struttura),
      h('span', null, [dataEstesa(String(q.giorno).slice(0, 10)), q.ora, q.notti ? q.notti + ' ' + (q.notti === 1 ? L('notte', 'night') : L('notti', 'nights')) : null,
        q.persone ? q.persone + ' ' + (q.persone === 1 ? L('persona', 'person') : L('persone', 'people')) : null].filter(Boolean).join(' · ')),
      h('div', { class: 'kv' }, h('span', null, L('Stato', 'Status')), h('b', { 'data-stato-richiesta': '' }, L(...(ST_RICH[q.stato] || [q.stato, q.stato])))),
      q.risposta ? h('span', { class: 'piccolo' }, L('Risposta della pista: ', 'Track reply: ') + q.risposta) : null,
      h('span', { class: 'piccolo' }, L('Si paga alla pista.', 'You pay the track.')),
      ['Nuova', 'Confermata'].includes(q.stato) ? h('button', { class: 'btn', 'data-annulla-richiesta': q.id, stile: 'align-self:flex-start', onClick: () => annulla(q) }, L('Annulla la richiesta', 'Cancel request')) : null)));
}
