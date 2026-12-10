// PADDOCK-RESA-01 · Soldi › Resa delle piste (keipaddock.resa_piste), con i dati veri.
// La stessa vista della scheda di Economia, in una sezione sua: con i dati veri Economia non compare.
// La vede solo la Direzione (PADDOCK-DASHBOARD-01, 10/12/2026); il database rifiuta chi non è Direzione o Amministratore.
import { h, ICONE } from '../../core/ui.js';
import { resaPiste } from './economia.js';

export default {
  id: 'resa-piste', titolo: 'Resa delle piste', icona: ICONE.economia, gruppo: 'Soldi',
  render: (c) => h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
    h('div', null, h('p', { class: 'data' }, 'PADDOCK-RESA-01 · % sui pass, 5 € per ogni Rental e 5 € per ogni Privato arrivati dal QR della pista'),
      h('h1', { class: 'h-pag' }, 'Resa delle piste')),
    c.sessione && c.sessione.interno === 'dir' ? resaPiste(c)
      : h('p', { class: 'testo2' }, 'La resa delle piste la vede solo la Direzione.')),
};
