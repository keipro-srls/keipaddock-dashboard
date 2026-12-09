// Accesso dimostrativo. Nel prodotto: accesso con l'account KartLab Pro (Supabase Auth, stessi account),
// autenticazione rafforzata per i ruoli interni e per il Titolare (macrofase 10). Qui si sceglie un profilo di prova.
import { h } from '../core/ui.js';

export default {
  render({ profili, entra, logo }) {
    return h('div', { class: 'accesso' },
      h('div', { class: 'logo' }, h('img', { src: 'assets/logo/logo-C-' + (document.documentElement.dataset.tema === 'scuro' ? 'scuro' : 'chiaro') + '.svg', alt: 'KeiPaddock', width: 120, height: 33 })),
      h('div', { stile: 'display:flex;flex-direction:column;gap:6px' },
        h('h1', { class: 'h-pag' }, 'KeiPaddock Manager · demo'),
        h('p', { class: 'testo2', stile: 'line-height:1.5;max-width:640px' },
          'Dati dimostrativi: nessuna transazione, nessun messaggio reale. Scegli un profilo per vedere KeiPaddock con gli occhi del pilota, ',
          'del circuito o di KeiPRO. Nel prodotto si entra con l’account KartLab Pro.')),
      h('a', { class: 'profilo porta-portale', href: '#/portale', 'data-profilo-portale': 'cliente' }, h('b', null, 'Portale pubblico · il pilota'),
        h('span', { class: 'piccolo', stile: 'line-height:1.4' }, 'Cerca i circuiti, prenota con extra, collegamento personale, buoni regalo, account KeiPRO. Italiano e inglese.')),
      h('div', { class: 'profili' }, profili.map(p => h('button', { class: 'profilo', 'data-profilo': p.id, onClick: () => entra(p.id) },
        h('b', null, p.nome), h('span', { class: 'piccolo', stile: 'line-height:1.4' }, p.descr)))),
      h('p', { class: 'piccolo' }, 'KeiPaddock è un servizio di KeiPRO srls.'));
  },
};
