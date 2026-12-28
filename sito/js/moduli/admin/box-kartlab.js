// BOX-DASH-01 (Salvo, 28/12/2026: «porta il box di controllo dentro il gestionale di keipaddock. lascialo anche dove è»).
// Il Box di kartlabpro.com/admin/ intero dentro la Dashboard: pagina sito/box/ (copia fatta da strumenti/porta-box.mjs), stesso accesso, stessi dati.
// La Dashboard ridisegna spesso e un riquadro spostato nella pagina si ricarica da capo: qui ce n'è uno solo, fuori da #app, che si posa
// sopra l'area della sezione e si nasconde quando si va altrove. Così quello che si stava scrivendo nel Box non si perde.
import { h } from '../../core/ui.js';
import { CONFIG } from '../../config.js';
import * as RM from '../../core/remoto.js';

let riquadro = null, chi = null;
const chiudi = () => { if (riquadro) riquadro.remove(); riquadro = null; chi = null; delete window.KPBOX; };

function posa() {
  if (!riquadro) return;
  const s = RM.sessioneAttiva();
  if (!s || !s.utente || s.utente.id !== chi) { chiudi(); return; }   // uscita o altro account: del Box non resta niente aperto
  const posto = document.querySelector('[data-box-kartlab]'), area = posto && posto.closest('main');
  riquadro.hidden = !area;
  if (!area) return;
  const r = area.getBoundingClientRect();
  Object.assign(riquadro.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
}
function apri(sezione) {
  const s = RM.sessioneAttiva(); if (!s || !s.utente) return;
  if (riquadro && chi === s.utente.id) { posa(); return; }
  chiudi(); chi = s.utente.id;
  window.KPBOX = { utente: s.utente, token: () => RM.tokenFresco() };
  riquadro = h('iframe', { class: 'box-kartlab', title: 'Box di controllo di KartLab Pro', src: 'box/index.html' + (sezione ? '#' + encodeURIComponent(sezione) : ''), hidden: true });
  document.body.prepend(riquadro);   // prima di #app: il foglio «Altro» e le finestre della Dashboard restano sopra
  posa();
}
if (typeof window !== 'undefined') {
  window.addEventListener('resize', posa);
  RM.suCambioSessione(posa);
  const app = document.getElementById('app');
  if (app) { new MutationObserver(posa).observe(app, { childList: true, subtree: true }); if (window.ResizeObserver) new ResizeObserver(posa).observe(app); }
}

export default {
  id: 'box-kartlab', titolo: 'Box di controllo', icona: 'M4 7h16v13H4zM4 11h16M9 4h6v3H9zM10 15h4', gruppo: 'KartLab Pro',
  render(c) {
    if (CONFIG.modo !== 'reale') return h('p', { class: 'nota-ruolo' }, 'Il Box di controllo si usa con i dati veri, su dashboard.keipaddock.com. È lo stesso di kartlabpro.com/admin.');
    requestAnimationFrame(() => apri(c.id));
    return h('p', { class: 'testo2', 'data-box-kartlab': '', role: 'status' }, 'Carico il Box di controllo…');
  },
};
