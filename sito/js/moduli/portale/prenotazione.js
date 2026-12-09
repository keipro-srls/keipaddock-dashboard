// Pagina della prenotazione dal collegamento personale (decisioni 7, 8, 10, 11, 13; 11.4, 11.10, 11.11).
// Stato sempre vero; modifica come richiesta (l'originale resta valida); annullamento del solo extra senza annullare il turno.
import { h, conferma } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { L, T, guscio, euro, prezzoP, dataEstesa } from './comune.js';

const STATO = { 'In attesa': ['Richiesta ricevuta: in attesa di conferma del circuito', 'Request received: waiting for the circuit to confirm'], Confermata: ['Confermata', 'Confirmed'], Arrivata: ['Arrivato in pista', 'Arrived'], 'In pista': ['In pista', 'On track'],
  Completata: ['Servizio erogato', 'Service delivered'], Cancellata: ['Annullata', 'Cancelled'], 'Alternative proposte': ['Il circuito ti ha proposto delle alternative', 'The circuit proposed alternatives'], 'Mancata presentazione': ['Non presentato', 'No-show'], Rifiutata: ['Non accettata', 'Not accepted'] };
const ST_EXTRA = { prenotato: ['prenotato', 'booked'], consegnato: ['consegnato', 'handed over'], reso: ['restituito', 'returned'], annullato: ['annullato', 'cancelled'] };
const mod = {};

function ics(p) {
  const s = p.prenotazione, inizio = s.data.replace(/-/g, '') + 'T' + s.ora.replace(':', '') + '00';
  const testo = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KeiPaddock demo//IT', 'BEGIN:VEVENT', 'UID:' + s.id + '@keipaddock-demo', 'DTSTART;TZID=Europe/Rome:' + inizio, 'SUMMARY:' + p.servizio.nome + ' · ' + p.circuito, 'DESCRIPTION:Demo KeiPaddock', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return URL.createObjectURL(new Blob([testo], { type: 'text/calendar' }));
}

export default function paginaPrenotazione(c, token) {
  const p = c.F.prenotazioneDaLink(token);
  if (!p) return guscio(c, h('div', { class: 'negato' }, h('h1', { class: 'h-sez' }, L('Collegamento non valido o scaduto', 'Link not valid or expired')),
    h('p', null, L('Per sicurezza la risposta è la stessa se il collegamento non esiste. Puoi ritrovare la prenotazione con un codice al tuo recapito (procedura dimostrativa non attiva).', 'For security the answer is the same if the link does not exist. You can recover the booking with a code sent to you (demo procedure not active).'))));
  const b = p.prenotazione, m = mod[token] || (mod[token] = { aperta: false, data: b.data, ora: b.ora, piloti: b.piloti, voto: 0, testo: '', esito: '' });
  const agg = () => c.ridisegna();
  const orari = m.aperta ? c.F.orariPortale(p.slug, { data: m.data, servizio: b.servizio, piloti: m.piloti, turni: b.turni }) : [];
  const attivi = ['In attesa', 'Confermata'].includes(b.stato);
  const rental = b.tipologia !== 'kart-proprio';
  return guscio(c, h('div', { class: 'colonna p-mia' },
    h('p', { class: 'data' }, L('La tua prenotazione', 'Your booking') + ' · ' + p.circuito),
    h('h1', { class: 'h-pag' }, p.servizio.nome),
    h('div', { class: 'pannello p-stato', role: 'status', 'data-stato': b.stato }, h('b', null, L(...(STATO[b.stato] || [b.stato, b.stato]))),
      b.modifica && b.modifica.stato === 'richiesta' ? h('span', { class: 'piccolo' }, L('Modifica richiesta: la prenotazione originale resta valida finché il circuito non la accetta.', 'Change requested: the original booking stays valid until the circuit accepts it.')) : null,
      b.modifica && b.modifica.stato === 'applicata' ? h('span', { class: 'piccolo' }, L('La modifica è stata accettata.', 'Your change was accepted.')) : null,
      b.modifica && b.modifica.stato === 'rifiutata' ? h('span', { class: 'piccolo' }, L('La modifica non è stata accettata: resta valida la prenotazione originale.', 'Your change was not accepted: the original booking stays valid.')) : null),
    h('div', { class: 'kvs' },
      h('div', { class: 'kv' }, h('span', null, L('Quando', 'When')), h('b', null, dataEstesa(b.data) + ' · ' + b.ora)),
      h('div', { class: 'kv' }, h('span', null, L('Piloti', 'Drivers')), h('b', null, String(b.piloti))),
      h('div', { class: 'kv' }, h('span', null, L('Prezzo del turno (a pilota, congelato)', 'Session price (per driver, locked)')), h('b', null, prezzoP(b.prezzo))),
      h('div', { class: 'kv' }, h('span', null, L('Referente', 'Lead booker')), h('b', null, p.referente || '—')),
      b.buono ? h('div', { class: 'kv' }, h('span', null, L('Buono applicato', 'Gift card applied')), h('b', null, b.buono.codice + ' · − ' + euro(b.buono.importo))) : null),
    (b.extra || []).length ? h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, 'Extra'),
      b.extra.map(e => h('div', { class: 'riga', 'data-extra': e.id }, h('div', { class: 'c' }, h('span', { class: 'tt' }, e.id === 'camera' ? L('Action camera', 'Action camera') : e.id.charAt(0).toUpperCase() + e.id.slice(1)),
        h('span', { class: 'st' }, e.qta + ' × ' + euro(e.prezzo) + ' · ' + e.fornitore + ' · ' + L('stato: ', 'status: ') + L(...(ST_EXTRA[e.stato] || [e.stato, e.stato])))),
        e.stato === 'prenotato' && attivi ? h('button', { class: 'btn', onClick: async () => { const ok = await conferma({ titolo: L('Annullare questo extra?', 'Cancel this extra?'), etichetta: L('Annulla l’extra', 'Cancel extra'), azione: L('annullare solo l’extra', 'cancel only the extra'), perimetro: e.id, conseguenze: [L('il turno resta valido', 'the session stays valid')], responsabilita: L('cliente', 'customer') });
          if (ok) { c.F.annullaExtraDaLink(token, e.id); agg(); } } }, L('Annulla l’extra', 'Cancel extra')) : null))) : null,
    p.video.length ? h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, L('I tuoi video', 'Your videos')), p.video.map(v => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, v.nome), h('span', { class: 'st' }, L('Disponibile fino al ', 'Available until ') + M.dataBreve(v.scade) + L(' · collegamento privato a scadenza (dimostrativo, P4)', ' · private expiring link (demo, P4)')))))) : null,
    attivi ? h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, L('Modifica o annulla', 'Change or cancel')),
      !m.aperta ? h('div', { class: 'p-azioni' }, h('button', { class: 'btn', onClick: () => { m.aperta = true; agg(); } }, L('Chiedi una modifica', 'Request a change')),
        h('button', { class: 'btn', onClick: async () => { const ok = await conferma({ titolo: L('Annullare la prenotazione?', 'Cancel the booking?'), etichetta: L('Annulla la prenotazione', 'Cancel booking'), azione: L('annullare turno ed extra', 'cancel session and extras'), perimetro: p.circuito + ' · ' + dataEstesa(b.data), conseguenze: [L('entro i termini non si paga nulla (condizione dimostrativa)', 'within the terms nothing is due (demo condition)')], responsabilita: L('cliente', 'customer') });
          if (ok) { c.F.annullaDaLink(token); agg(); } } }, L('Annulla la prenotazione', 'Cancel booking')),
        b.stato === 'Confermata' ? h('a', { class: 'btn', href: ics(p), download: 'prenotazione-keipaddock.ics' }, L('Aggiungi al calendario (.ics)', 'Add to calendar (.ics)')) : null)
        : h('div', { class: 'pannello', stile: 'padding:14px;display:flex;flex-direction:column;gap:10px' },
          h('div', { class: 'griglia2' }, h('div', { class: 'campo' }, h('label', { for: 'pm-data' }, L('Nuova data', 'New date')), h('input', { id: 'pm-data', type: 'date', min: c.F.oggi(), value: m.data, onChange: e => { m.data = e.target.value; m.ora = ''; agg(); } })),
            h('div', { class: 'campo' }, h('label', { for: 'pm-pil' }, L('Piloti', 'Drivers')), h('input', { id: 'pm-pil', type: 'number', min: '1', max: '20', value: String(m.piloti), onChange: e => { m.piloti = Math.max(1, Number(e.target.value) || 1); agg(); } }))),
          h('div', { class: 'campo' }, h('label', { for: 'pm-ora' }, L('Nuovo orario', 'New time')), h('select', { id: 'pm-ora', onChange: e => { m.ora = e.target.value; agg(); } }, h('option', { value: '' }, L('Scegli', 'Choose')),
            orari.map(o => h('option', { value: o.ora, selected: o.ora === m.ora ? true : null, disabled: o.ok || (o.ora === b.ora && m.data === b.data) ? null : true }, o.ora)))),
          h('div', { class: 'p-azioni' }, h('button', { class: 'btn pieno', 'aria-disabled': m.ora ? 'false' : 'true', onClick: () => { if (!m.ora) return; c.F.richiediModifica(token, { data: m.data, ora: m.ora, piloti: m.piloti }); m.aperta = false; agg(); } }, L('Invia la richiesta di modifica', 'Send change request')),
            h('button', { class: 'btn', onClick: () => { m.aperta = false; agg(); } }, L('Annulla', 'Cancel'))))) : null,
    b.servita ? h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, L('La tua recensione', 'Your review')),
      p.recensione ? h('p', { class: 'testo2' }, '★'.repeat(p.recensione.voto) + ' · ' + p.recensione.testo + ' · ' + L('pubblicata come servizio verificato', 'published as verified service'))
        : h('div', { class: 'colonna' }, h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': L('Voto', 'Rating') }, [1, 2, 3, 4, 5].map(v => h('button', { class: 'filtro', role: 'radio', 'aria-checked': m.voto === v ? 'true' : 'false', 'aria-pressed': m.voto === v ? 'true' : 'false', onClick: () => { m.voto = v; agg(); } }, v + ' ★'))),
          h('div', { class: 'campo' }, h('label', { for: 'pr-testo' }, L('Racconta com’è andata', 'Tell us how it went')), h('textarea', { id: 'pr-testo', onChange: e => { m.testo = e.target.value; } }, m.testo)),
          h('p', { class: 'piccolo' }, L('Una recensione per prenotazione servita, pubblicata anche se negativa, senza incentivi.', 'One review per served booking, published even if negative, no incentives.')),
          m.esito ? h('p', { class: 'avviso' }, m.esito) : null,
          h('button', { class: 'btn pieno', 'aria-disabled': m.voto ? 'false' : 'true', onClick: () => { if (!m.voto) return; const r = c.F.recensisci(token, m.voto, (m.testo || '').trim() || L('(senza testo)', '(no text)')); m.esito = r.ok ? '' : r.motivo; agg(); } }, L('Pubblica la recensione', 'Publish review')))) : null,
    rental && b.stato !== 'Cancellata' ? h('section', { class: 'p-sez pannello p-rental' }, h('h2', { class: 'h-blk' }, L('Esperienza Rental con KartLab Pro', 'Rental experience with KartLab Pro')),
      h('p', { class: 'piccolo' }, L('Se il circuito ha il pacchetto Rental attivo, dopo il turno ritrovi tempi, classifica e confronto nell’app KartLab Pro (account obbligatorio per il primo turno, RENTAL-01). Il passaggio è esplicito: niente account creati in automatico.', 'If the circuit has Rental active, after the session you find lap times, leaderboard and comparison in the KartLab Pro app (account required for the first session, RENTAL-01). The step is explicit: no accounts created automatically.')),
      h('code', { class: 'codice' }, 'kartlabpro.com/p/' + p.slug + L('  (in produzione; nella demo non si apre)', '  (in production; not opened in the demo)'))) : null,
    h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, L('Privacy e preferenze', 'Privacy and preferences')),
      h('p', { class: 'piccolo' }, L('Consensi, preferenze di comunicazione e accettazioni sono distinti. Puoi revocare un consenso in modo semplice quanto l’hai dato, o chiedere accesso, rettifica o cancellazione dei dati al soggetto competente (procedura dimostrativa).', 'Consents, communication preferences and acceptances are separate. You can withdraw consent as easily as you gave it, or request access, rectification or erasure from the responsible entity (demo procedure).')))));
}
