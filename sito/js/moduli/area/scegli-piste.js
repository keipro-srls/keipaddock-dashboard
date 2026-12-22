// PISTE-SCELTE-01 (Salvo, 22/12/2026: «dammi la possibilità di selezionare tutte le piste che abbiamo in db. menu a tendina o ricerca per regione
// con pista flaggabile»). Lo stesso riquadro nel Manager («La tua pagina») e in Dashboard (Professionisti): le scelte sempre in vista, la ricerca,
// le regioni che si aprono, una spunta per pista. Si ridisegna da solo, così chi scrive nella ricerca non perde il cursore.
import { h } from '../../core/ui.js';

const monta = (el, ...figli) => el.replaceChildren(...figli.flat(3).filter(Boolean));
export const statoPiste = () => ({ q: '', aperte: new Set() });
const norma = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ESTERO = 'Estero', ALTRE = 'Altre piste';
const gruppo = (x) => (x.paese && x.paese !== 'IT' ? ESTERO : x.regione || ALTRE);
const paese = (c) => { try { return new Intl.DisplayNames(['it'], { type: 'region' }).of(c); } catch { return c; } };
const dove = (x) => [x.citta, x.paese && x.paese !== 'IT' ? paese(x.paese) : ''].filter(Boolean).join(', ');

/** elenco: tutte le piste (null = in lettura, false = non lette). scelte: array di id, cambia sul posto. note: piste già scelte che l'elenco non ha. */
export function scegliPiste({ elenco, scelte, note = [], stato, riprova }) {
  if (elenco === null) return h('p', { role: 'status' }, 'Carico le piste…');
  if (elenco === false) return h('p', { role: 'alert' }, 'Elenco delle piste non letto. ', h('button', { type: 'button', class: 'btn-testo', onClick: riprova }, 'Riprova'));
  const tutte = [...elenco, ...note.filter(n => n.id && !elenco.some(x => x.id === n.id))], per = new Map(tutte.map(x => [x.id, x]));
  const gruppi = new Map(); for (const x of tutte) { const g = gruppo(x); gruppi.has(g) ? gruppi.get(g).push(x) : gruppi.set(g, [x]); }
  const ordine = [...gruppi.keys()].sort((a, b) => (a === ESTERO) - (b === ESTERO) || (a === ALTRE) - (b === ALTRE) || a.localeCompare(b, 'it'));
  const quante = (l) => l.filter(x => scelte.includes(x.id)).length;
  const conta = (l) => { const n = quante(l); return n ? n + ' su ' + l.length : String(l.length); };
  const su = h('div', { class: 'sp-scelte', 'data-piste-scelte': '' }), giu = h('div', { class: 'sp-elenco' });
  const metti = (id, si) => { const i = scelte.indexOf(id); if (si && i < 0) scelte.push(id); if (!si && i >= 0) scelte.splice(i, 1); };
  const disegnaSu = () => monta(su, h('p', { 'aria-live': 'polite' }, h('b', null, scelte.length ? (scelte.length === 1 ? '1 pista scelta' : scelte.length + ' piste scelte') : 'Nessuna pista scelta')),
    scelte.length ? h('ul', null, scelte.map(id => ({ id, nome: (per.get(id) || {}).nome || 'Pista non più in elenco' })).sort((a, b) => a.nome.localeCompare(b.nome, 'it'))
      .map(x => h('li', null, h('button', { type: 'button', class: 'sp-tolta', 'aria-label': 'Togli ' + x.nome, onClick: () => { metti(x.id, false); disegnaSu(); disegnaGiu(); } }, x.nome, h('span', { 'aria-hidden': 'true' }, '×'))))) : null);
  const riga = (x, dopo) => h('label', { class: 'sp-pista' }, h('input', { type: 'checkbox', value: x.id, checked: scelte.includes(x.id) ? true : null, onChange: (e) => { metti(x.id, e.target.checked); disegnaSu(); dopo(); } }),
    h('span', null, x.nome, dove(x) ? h('small', null, dove(x)) : null));
  const disegnaGiu = () => {
    const q = norma(stato.q.trim());
    if (q) {
      const l = tutte.filter(x => norma([x.nome, dove(x), x.regione].join(' ')).includes(q)).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
      return monta(giu, h('p', { class: 'sp-conta', role: 'status' }, l.length ? (l.length === 1 ? '1 pista trovata' : l.length + ' piste trovate') : 'Nessuna pista con questo nome, città o regione.'), h('div', { class: 'sp-righe' }, l.map(x => riga(x, () => {}))));
    }
    monta(giu, ordine.map(g => {
      const l = gruppi.get(g).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'it')), n = h('span', { class: 'sp-n' }, conta(l)), dentro = h('div', { class: 'sp-righe' });
      const tutteSi = h('button', { type: 'button', class: 'btn-testo', onClick: () => { const si = quante(l) < l.length; l.forEach(x => metti(x.id, si)); disegnaSu(); riempi(); } });
      const aggiorna = () => { n.textContent = conta(l); tutteSi.textContent = quante(l) < l.length ? 'Sceglile tutte' : 'Toglile tutte'; };
      const riempi = () => { monta(dentro, l.length > 1 ? h('div', { class: 'sp-tutte' }, tutteSi) : null, l.map(x => riga(x, aggiorna))); aggiorna(); };
      if (stato.aperte.has(g)) riempi();
      return h('details', { 'data-regione': g, open: stato.aperte.has(g) ? true : null, onToggle: (e) => { if (e.target.open) { stato.aperte.add(g); if (!dentro.childNodes.length) riempi(); } else stato.aperte.delete(g); } }, h('summary', null, h('span', null, g), n), dentro);
    }));
  };
  disegnaSu(); disegnaGiu();
  return h('div', { class: 'sp-piste', 'data-piste-pro': '' }, su,
    h('input', { type: 'search', class: 'sp-cerca', placeholder: 'Cerca per nome, città o regione', 'aria-label': 'Cerca una pista per nome, città o regione', value: stato.q, onInput: (e) => { stato.q = e.target.value; disegnaGiu(); } }), giu);
}
