// Finestra laterale/inferiore per i dettagli (prenotazione, scheda mezzo). Stessa base della finestra di conferma.
import { h } from './ui.js';

export function finestra({ titolo, sotto, corpo, azioni = [], larga }) {
  const d = h('dialog', { class: 'conferma finestra' + (larga ? ' larga' : ''), 'aria-labelledby': 'fn-tit' });
  const chiudi = () => { d.close(); d.remove(); };
  d.append(h('div', { class: 'in' },
    h('div', { class: 'fn-testa' }, h('div', null, sotto ? h('p', { class: 'data' }, sotto) : null, h('h2', { id: 'fn-tit' }, titolo)),
      h('button', { class: 'btn-testo', onClick: chiudi, 'aria-label': 'Chiudi' }, 'Chiudi')),
    corpo,
    azioni.length ? h('div', { class: 'azioni' }, azioni.filter(Boolean).map(a => h('button', { class: 'btn' + (a.pieno ? ' pieno' : ''), 'aria-disabled': a.disabilitato ? 'true' : null,
      onClick: () => { if (a.disabilitato) return; a.onClick(chiudi); } }, a.t))) : null));
  d.addEventListener('cancel', chiudi);
  document.body.append(d);
  d.showModal();
  return chiudi;
}
