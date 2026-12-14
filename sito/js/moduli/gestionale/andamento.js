// GESTIONALI-01 (Salvo 14/12/2026 22:03): nel Manager della pista, dal Menu, l'andamento con KeiPaddock: obiettivi di avvio,
// ultimi 6 mesi, contratto con KeiPRO e fatture (keipaddock.area_pista: la vede chi gestisce i rapporti della pista).
import { h } from '../../core/ui.js';
import { AREA } from '../area/area.js';

export default {
  id: 'andamento', titolo: 'Andamento e fatture', icona: 'M4 19h16M7 16V9M12 16V5M17 16v-4',
  render(c) {
    const k = 'pista:' + c.pid;
    if (!document.querySelector('link[data-area]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/area.css'; l.dataset.area = ''; document.head.append(l); }
    AREA.carica(k, 'area_pista', { p_circuito: c.pid }, { ridisegna: c.ridisegna });
    const d = AREA.ST.dati[k];
    return h('div', { class: 'ar-g', 'data-andamento': '' }, h('h1', { class: 'ar-g-tit' }, 'Andamento e fatture'),
      !d ? h('p', { role: 'status' }, 'Carico…') : d.errore ? h('p', { class: 'errore', role: 'alert' }, 'Non riesco a leggere l’andamento: ' + d.errore) : AREA.vPista(c.pid, d));
  },
};
