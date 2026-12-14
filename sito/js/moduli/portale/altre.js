// Portale · buoni regalo (11.13, acquisto simulato), verifica del buono e area personale con account KeiPRO dimostrativo (decisione 9).
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { BUONI } from '../../dati/config-demo.js';
import { L, guscio, euro, dataEstesa, accessoPilota } from './comune.js';

const reg = { taglio: BUONI.tagli[1], dedica: '', beneficiario: '', fatto: null };
export function regala(c) {
  return guscio(c, h('div', { class: 'colonna p-regala' },
    h('h1', { class: 'h-pag' }, L('Regala una giornata in pista', 'Gift a day at the track')),
    h('p', { class: 'testo2' }, L('Buono KeiPRO a scalare, valido su tutti i circuiti del portale. Scadenza e condizioni sono mostrate prima dell’acquisto.', 'KeiPRO stored-value gift card, valid at all circuits on the portal. Expiry and terms shown before purchase.')),
    reg.fatto ? h('div', { class: 'pannello', stile: 'padding:16px;display:flex;flex-direction:column;gap:8px', role: 'status' },
      h('b', null, L('Buono creato (simulazione: nessun pagamento)', 'Gift card created (simulation: no payment)')), h('code', { class: 'codice', 'data-buono': reg.fatto.codice }, reg.fatto.codice),
      h('span', null, L('Saldo ', 'Balance ') + euro(reg.fatto.saldo) + ' · ' + L('scade il ', 'expires ') + M.dataBreve(reg.fatto.scadenza)), reg.fatto.dedica ? h('span', { class: 'piccolo' }, '«' + reg.fatto.dedica + '»') : null,
      h('p', { class: 'piccolo' }, L('Nel prodotto il codice si conserva solo come hash e si usa una volta o fino al saldo. Emittente e incasso: decisione P3.', 'In the product the code is stored as a hash only and used once or down to the balance. Issuer and collection: decision P3.')),
      h('button', { class: 'btn', onClick: () => { reg.fatto = null; c.ridisegna(); } }, L('Crea un altro buono', 'Create another'))) : [
      h('div', { class: 'campo' }, h('label', null, L('Importo', 'Amount')), h('div', { class: 'filtri' }, BUONI.tagli.map(t => h('button', { class: 'filtro', 'aria-pressed': reg.taglio === t ? 'true' : 'false', onClick: () => { reg.taglio = t; c.ridisegna(); } }, euro(t))))),
      h('div', { class: 'griglia2' }, h('div', { class: 'campo' }, h('label', { for: 'rg-ben' }, L('Per chi', 'For whom')), h('input', { id: 'rg-ben', value: reg.beneficiario, onChange: e => { reg.beneficiario = e.target.value; } })),
        h('div', { class: 'campo' }, h('label', { for: 'rg-ded' }, L('Dedica', 'Message')), h('input', { id: 'rg-ded', value: reg.dedica, onChange: e => { reg.dedica = e.target.value; } }))),
      h('p', { class: 'piccolo' }, L('Validità ', 'Valid for ') + BUONI.validitaMesi + L(' mesi dall’acquisto. Importi dimostrativi.', ' months from purchase. Demo amounts.')),
      h('button', { class: 'btn pieno grande', stile: 'align-self:flex-start', onClick: () => { reg.fatto = c.F.acquistaBuonoSimulato({ taglio: reg.taglio, dedica: reg.dedica.trim(), beneficiario: reg.beneficiario.trim() }); c.ridisegna(); } }, L('Crea il buono (simulazione)', 'Create gift card (simulation)'))]), { attiva: 'regala' });
}

let codice = '';
export function verificaBuono(c) {
  const b = codice ? c.F.buono(codice) : undefined;
  return guscio(c, h('div', { class: 'colonna' }, h('h1', { class: 'h-pag' }, L('Verifica un buono', 'Check a gift card')),
    h('div', { class: 'tel' }, h('input', { id: 'vb-cod', 'aria-label': L('Codice', 'Code'), value: codice, placeholder: BUONI.codiceDemo, onChange: e => { codice = e.target.value; } }), h('button', { class: 'btn', onClick: () => c.ridisegna() }, L('Verifica', 'Check'))),
    b === null ? h('p', { class: 'avviso', role: 'alert' }, L('Codice non valido', 'Invalid code')) : b ? h('div', { class: 'kvs', role: 'status' }, h('div', { class: 'kv' }, h('span', null, L('Saldo', 'Balance')), h('b', null, euro(b.saldo))),
      h('div', { class: 'kv' }, h('span', null, L('Scadenza', 'Expiry')), h('b', null, M.dataBreve(b.scadenza) + (b.scaduto ? L(' · scaduto', ' · expired') : ''))), h('div', { class: 'kv' }, h('span', null, L('Utilizzi', 'Uses')), h('b', null, String(b.usi.length)))) : null), { attiva: 'regala' });
}

export function areaPersonale(c) {
  const a = c.F.account();
  if (!a) return guscio(c, h('div', { class: 'colonna' }, h('h1', { class: 'h-pag' }, L('Area personale', 'Personal area')),
    h('p', { class: 'testo2' }, L('Per prenotare non serve un account: ogni prenotazione ha il suo collegamento personale. Se hai un account KeiPRO (lo stesso di KartLab Pro) ritrovi qui tutte le prenotazioni.', 'You don’t need an account to book: every booking has its own personal link. With a KeiPRO account (the same as KartLab Pro) you find all your bookings here.')),
    !c.F.accediAccountDemo && !(c.F.pilotiAttivi && c.F.pilotiAttivi()) ? h('p', { class: 'nota-ruolo' }, L('Gli account dei clienti non sono ancora attivi: usa il collegamento personale della tua prenotazione.', 'Customer accounts are not active yet: use the personal link of your booking.'))
      : accessoPilota(c, { id: 'area-acc', etichettaDemo: L('Entra con l’account KeiPRO (simulato)', 'Sign in with KeiPRO account (simulated)') }),
    c.F.accediAccountDemo ? h('p', { class: 'piccolo' }, L('Nel prodotto: accesso con l’account KartLab Pro esistente, collegamento delle prenotazioni esplicito e verificato.', 'In the product: sign in with the existing KartLab Pro account; bookings are linked explicitly and verified.')) : null), { attiva: 'account' });
  const lista = c.F.prenotazioniAccount();
  return guscio(c, h('div', { class: 'colonna' }, h('p', { class: 'data' }, a.email), h('h1', { class: 'h-pag' }, a.nome),
    lista.length ? h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, L('Le tue prenotazioni', 'Your bookings')),
      lista.map(p => h('a', { class: 'riga p-acc-pren', href: '#/portale/p/' + p.token, 'data-prenotazione': p.prenotazione.id }, h('span', { class: 'c' }, h('span', { class: 'tipo' }, p.circuito), h('span', { class: 'tt' }, p.servizio.nome), h('span', { class: 'st' }, dataEstesa(p.prenotazione.data) + ' · ' + p.prenotazione.ora + ' · ' + p.prenotazione.stato + (p.prenotazione.servita ? ' · ' + L('servita', 'served') : '')))))) : null,
    h('a', { class: 'btn pieno', stile: 'align-self:flex-start', href: '#/portale/mie', 'data-link-mie': '' }, c.F.ikbMie ? L('Le mie prenotazioni KeiPaddock', 'My KeiPaddock bookings') : L('Le mie gare e gli avvisi', 'My races and notices')),
    a.buoni.length ? h('section', { class: 'p-sez' }, h('h2', { class: 'h-blk' }, L('I tuoi buoni', 'Your gift cards')), a.buoni.map(k => { const b = c.F.buono(k); return b ? h('div', { class: 'kv' }, h('span', null, k), h('b', null, euro(b.saldo))) : null; })) : null,
    h('button', { class: 'btn', id: 'area-esci', stile: 'align-self:flex-start', onClick: async () => { await (c.F.esciAccountDemo ? c.F.esciAccountDemo() : c.F.esciPilota()); c.ridisegna(); } }, L('Esci', 'Sign out'))), { attiva: 'account' });
}
