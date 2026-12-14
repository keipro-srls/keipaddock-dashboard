// KeiPaddock · elementi comuni delle sezioni dell'ecosistema (concept 1/12/2026). Solo token KEI-GRA-09.1.
import { h, stato, schedeTab, notaRuolo } from '../../core/ui.js';

export const ICONE_KP = {
  ecosistema: 'M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z',
  persone: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  soldi: 'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01',
  prezzi: 'M20 12 12 20l-8-8V4h8zM8 8h.01',
  social: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5',
  squadra: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};

/** «Non impostato» per un dato mancante: mai zero. */
export const eur = (v, cent = false) => v === null || v === undefined ? null
  : v.toLocaleString('it-IT', { minimumFractionDigits: cent ? 2 : 0, maximumFractionDigits: cent ? 2 : 0 }) + ' €';
export const num = (v) => v === null || v === undefined ? null : v.toLocaleString('it-IT');
export const mancante = (v, testo = 'Non impostato') => v === null || v === undefined ? h('span', { class: 'na' }, testo) : v;

export function testa(sopra, titolo, sotto) {
  return h('div', { class: 'kp-testa' }, h('p', { class: 'data' }, sopra), h('h1', { class: 'h-pag' }, titolo), sotto ? h('p', { class: 'kp-sotto' }, sotto) : null);
}
export function riquadri(voci) {
  return h('div', { class: 'numeri kp-num' }, voci.map(([l, v, n]) => h('div', null, h('span', { class: 'piccolo' }, l),
    h('span', { class: 'v' + (v === null || v === undefined ? ' na' : '') }, v === null || v === undefined ? 'Non disponibile' : String(v)),
    n ? h('span', { class: 'piccolo' }, n) : null)));
}
/** Barra orizzontale in HTML (larghezza in %), con etichetta e valore sempre in chiaro. */
export function barra(etichetta, valore, max, testoValore) {
  const pct = valore === null || valore === undefined || !max ? 0 : Math.max(2, Math.round(valore / max * 100));
  return h('div', { class: 'kp-barra' }, h('span', { class: 'et' }, etichetta),
    h('span', { class: 'traccia', 'aria-hidden': 'true' }, valore === null || valore === undefined ? null : h('span', { class: 'piena', stile: 'width:' + pct + '%' })),
    h('span', { class: 'val' + (valore === null || valore === undefined ? ' na' : '') }, testoValore));
}
export const pill = (st, parola) => stato(st, parola);
export const chip = (t, extra = '') => h('span', { class: 'etichetta bordo ' + extra }, t);

const schede = {};
/** Schede di una sezione, con memoria della scheda aperta. */
/** Apre una scheda da un'altra pagina (es. «Apri la chat con il pilota»). */
export const scegliScheda = (id, voce) => { schede[id] = voce; };
export function conSchede(c, id, voci) {
  const ok = voci.filter(v => !v.visibile || v.visibile(c.sessione));
  let att = schede[id]; if (!ok.find(v => v.id === att)) att = ok[0].id;
  const v = ok.find(x => x.id === att);
  return [schedeTab(ok.map(x => [x.id, x.t]), att, (x) => { schede[id] = x; c.ridisegna(); }), h('div', { class: 'kp-scheda', 'data-scheda': att }, v.render(c))];
}
export const sola = (testo) => notaRuolo('Sola lettura ·', testo);
export const DEMO = 'Concept con dati dimostrativi: numeri, nomi e post sono inventati. Le regole riportano solo decisioni già prese.';
