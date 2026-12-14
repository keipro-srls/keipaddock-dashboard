// Struttura comune delle voci del gestionale del partner (macrofase 6, §4).
// Le tavole grafiche del gestionale non sono ancora consegnate da 7 Grafica: impaginazione provvisoria con i componenti dell'Admin.
import { h, esito } from '../../core/ui.js';
import { descrizione } from './_descrizioni.js';

let esitoUltimo = { voce: null, t: '' };
export function setEsito(voce, t) { esitoUltimo = { voce, t }; }
export function testata(c, voce, titolo, sotto, destra) {
  return [
    h('div', { stile: 'display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap' },
      h('div', { stile: 'display:flex;flex-direction:column;gap:4px' }, h('p', { class: 'data' }, c.F.nomePartner(c.pid) + (sotto && sotto !== c.F.nomePartner(c.pid) ? ' · ' + sotto : '')), h('h1', { class: 'h-pag' }, titolo),
        descrizione(voce, titolo) ? h('p', { class: 'testo2 desc-pag', stile: 'margin:2px 0 0;font-size:15px;max-width:640px' }, descrizione(voce, titolo)) : null),
      destra || null),
    esitoUltimo.voce === voce && esitoUltimo.t ? esito(esitoUltimo.t) : null,
  ];
}
export function esitoDi(voce) { return esitoUltimo.voce === voce && esitoUltimo.t ? esito(esitoUltimo.t) : null; }
export function pulisci() { esitoUltimo = { voce: null, t: '' }; }
export function nessunDato(c) {
  return h('p', { class: 'testo2' }, 'Nessun dato dimostrativo per ' + c.F.nomePartner(c.pid) + '.');
}
export function agisci(c, voce, azione, perimetro, done) {
  c.F.registra(c.sessione, azione, c.F.nomePartner(c.pid) + ' · ' + perimetro);
  setEsito(voce, done + ' · registrata nel registro delle azioni' + (c.ctx.tipo === 'delega' ? ' · il partner vede l’azione svolta con delega' : ''));
}

// ---------- 0.2 · stato condiviso tra le viste delle prenotazioni: giornata, filtri, sede
import * as M from '../../core/motore.js';
const statoVista = {};
export function vista(c) {
  const k = c.dati && c.dati.sede ? c.dati.sede.id : c.pid;
  return statoVista[k] || (statoVista[k] = { data: c.F.oggi(), servizio: '', tipologia: '', stato: '', risorsa: '', cerca: '', ordine: 'asc', gruppo: 'risorsa', periodo: 'giorno' });
}
/** Navigazione rapida tra le giornate: ieri, oggi, domani, frecce e calendario completo. */
export function navigaGiorni(c) {
  const v = vista(c), oggi = c.F.oggi();
  const vai = (d) => { v.data = d; c.ridisegna(); };
  const sede = c.dati.sede;
  return h('div', { class: 'nav-giorni', role: 'group', 'aria-label': 'Giornata' },
    h('button', { class: 'btn', 'aria-label': 'Giorno precedente', onClick: () => vai(M.piuGiorni(v.data, -1)) }, '‹'),
    h('button', { class: 'filtro', 'aria-pressed': v.data === M.piuGiorni(oggi, -1) ? 'true' : 'false', onClick: () => vai(M.piuGiorni(oggi, -1)) }, 'Ieri'),
    h('button', { class: 'filtro', 'aria-pressed': v.data === oggi ? 'true' : 'false', onClick: () => vai(oggi) }, 'Oggi'),
    h('button', { class: 'filtro', 'aria-pressed': v.data === M.piuGiorni(oggi, 1) ? 'true' : 'false', onClick: () => vai(M.piuGiorni(oggi, 1)) }, 'Domani'),
    h('button', { class: 'btn', 'aria-label': 'Giorno successivo', onClick: () => vai(M.piuGiorni(v.data, 1)) }, '›'),
    h('label', { class: 'vh', for: 'nav-data' }, 'Scegli la data dal calendario'),
    h('input', { id: 'nav-data', type: 'date', class: 'data-in', value: v.data, onChange: e => { if (e.target.value) vai(e.target.value); } }),
    h('span', { class: 'piccolo nav-giorno-tit' }, M.dataLunga(v.data) + (M.aperto(sede, v.data) ? '' : ' · sede chiusa')));
}
/** Menu a discesa compatto per i filtri. */
export function menu(id, etichetta, valore, opzioni, onCambia, opz = {}) {
  return h('div', { class: 'campo' + (opz.compatto ? ' compatto' : '') }, h('label', { for: id }, etichetta),
    h('select', { id, onChange: e => onCambia(e.target.value), disabled: opz.disabled || null },
      opzioni.map(([v, t, dis]) => h('option', { value: v, selected: String(v) === String(valore) ? true : null, disabled: dis ? true : null }, t))));
}
export const ST_PRENOTAZIONE = { 'In attesa': 'warn', 'Confermata': 'ok', 'Arrivata': 'ok', 'In pista': 'ok', 'Completata': 'neu', 'Alternative proposte': 'dec', 'Cancellata': 'neu', 'Mancata presentazione': 'warn', 'Rifiutata': 'neu' };
