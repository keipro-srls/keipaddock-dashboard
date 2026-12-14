// KeiPaddock · Oggi: una sola schermata su tutto l'ecosistema (KartLab Pro, Rental, KeiPaddock, KeiBox), soldi del mese e cose da fare.
import { h, icona, ICONE, STATI } from '../../core/ui.js';
import { vistaAdmin, vedeSezioneAdmin } from '../../core/permessi.js';
import { OGGI_ECO, PRODOTTI, DA_FARE, ENTRATE } from '../../dati/ecosistema-demo.js';
import { ICONE_KP, eur, num, testa, barra, pill } from './_kp.js';

function prodotto(p) {
  return h('article', { class: 'kp-prodotto', 'data-prodotto': p.id },
    h('div', { class: 'kp-p-testa' }, h('h2', { class: 'h-blk' }, p.nome), h('span', { class: 'piccolo' }, p.dove)),
    h('dl', { class: 'kp-p-numeri' }, p.numeri.map(([l, v]) => h('div', null, h('dt', null, l), h('dd', { class: v === null ? 'na' : null }, v === null ? 'Non disponibile' : num(v))))),
    h('p', { class: 'kp-p-nota' }, p.st !== 'neu' ? pill(p.st) : null, h('span', null, p.nota)));
}

export default {
  id: 'ecosistema', titolo: 'Oggi', icona: ICONE_KP.ecosistema,
  render(c) {
    const { sessione } = c;
    const soldiVisibili = vedeSezioneAdmin(sessione, 'soldi');
    const fare = DA_FARE.filter(f => vedeSezioneAdmin(sessione, f.sez));
    const urgenti = fare.filter(f => f.st === 'warn').length;
    const entrate = ENTRATE.filter(e => e.incassato !== null);
    const tot = entrate.reduce((a, e) => a + e.incassato, 0), girare = entrate.reduce((a, e) => a + (e.daGirare || 0), 0);
    const max = Math.max(...entrate.map(e => e.incassato));
    const aperte = entrate.filter(e => e.daGirare === null).length;   // quota da girare non ancora definita: il netto è provvisorio
    const puo = vistaAdmin(sessione, 'ecosistema') === 'completa';
    return h('div', { class: 'kp' },
      testa(OGGI_ECO.etichetta + ' · ' + c.F.ora() + ' · dati dimostrativi', fare.length ? (fare.length + ' cose da fare' + (urgenti ? ', ' + urgenti + ' con una scadenza vicina' : '')) : 'Niente da fare oggi',
        'Tutto l’ecosistema KeiPRO in una schermata: app, Rental, KeiPaddock, soldi e persone.'),
      h('section', { 'aria-labelledby': 'kp-fare', class: 'kp-blocco' },
        h('h2', { class: 'h-sez', id: 'kp-fare' }, 'Da fare'),
        fare.length ? h('ol', { class: 'kp-fare' }, fare.map(f => h('li', { 'data-fare': f.id, class: 'kp-fare-v' },
          h('span', { class: 'kp-fare-ic', stile: 'color:var(--' + (f.st === 'neu' ? 'ink3' : f.st) + ')' }, icona(STATI[f.st].d, 18, { spessore: '2', label: STATI[f.st].parola || 'Da fare' })),
          h('span', { class: 'kp-fare-t' }, h('b', null, f.titolo), h('span', { class: 'piccolo' }, f.perche)),
          h('span', { class: 'kp-fare-q' }, icona(ICONE.orologio, 14, { spessore: '2' }), f.quando),
          puo || f.sez === 'operativita' ? h('a', { class: 'btn', href: '#/admin/' + f.sez }, f.azione) : null)))
          : h('div', { class: 'vuoto' }, h('b', null, 'Niente da fare'))),
      h('section', { 'aria-labelledby': 'kp-prod', class: 'kp-blocco' },
        h('h2', { class: 'h-sez', id: 'kp-prod' }, 'I prodotti oggi'),
        h('div', { class: 'kp-prodotti' }, PRODOTTI.map(prodotto))),
      soldiVisibili ? h('section', { 'aria-labelledby': 'kp-soldi', class: 'kp-blocco' },
        h('div', { class: 'kp-riga-tit' }, h('h2', { class: 'h-sez', id: 'kp-soldi' }, 'Soldi di ' + OGGI_ECO.mese), h('a', { class: 'btn-testo', href: '#/admin/soldi' }, 'Apri Soldi')),
        h('div', { class: 'kp-soldi-sintesi' },
          h('div', null, h('span', { class: 'piccolo' }, 'Incassato da KeiPRO'), h('b', { class: 'kp-grande' }, eur(tot))),
          h('div', null, h('span', { class: 'piccolo' }, 'Da girare a circuiti e partner'), h('b', { class: 'kp-grande' }, eur(girare))),
          h('div', null, h('span', { class: 'piccolo' }, 'Resta a KeiPRO' + (aperte ? ' · provvisorio' : '')), h('b', { class: 'kp-grande' }, eur(tot - girare)), aperte ? h('span', { class: 'piccolo' }, aperte + ' voci con la parte da girare non ancora definita') : null)),
        h('div', { class: 'kp-barre' }, entrate.map(e => barra(e.fonte, e.incassato, max, eur(e.incassato)))),
        h('p', { class: 'piccolo' }, 'Le voci senza importo (canone del Programma piste, commissione sugli abbonamenti dal QR) restano fuori finché la Direzione non le decide.')) : null,
      vedeSezioneAdmin(sessione, 'home') ? h('p', { class: 'piccolo' }, h('a', { href: '#/admin/home' }, 'Decisioni e situazioni a rischio della piattaforma'), ' · ', h('a', { href: '#/admin/operativita' }, 'Operatività')) : null);
  },
};
