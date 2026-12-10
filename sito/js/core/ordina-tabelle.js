// Tabelle ordinabili ovunque (Salvo, 10/12/2026 14:16: «in tutte le tabelle devi mettermi la possibilità di ordinare le stesse. fallo tutte le tabelle»).
// Un solo punto: ogni <table> con intestazione che compare nella pagina (Dashboard, Manager, portale, moduli del Box) diventa ordinabile.
// Un tocco sull'intestazione ordina dal più piccolo al più grande (A→Z, data più vecchia, numero più basso), il secondo al contrario.
// Si spostano le righe che ci sono già: tocchi, link e pulsanti delle righe restano come sono. Le celle vuote («—», «Non disponibile») vanno in fondo.
// L'ordine scelto resta quando la pagina si ridisegna (stessa pagina e stesse colonne). Una tabella si esclude con data-non-ordinare.

const scelte = new Map();   // firma della tabella → { col, verso }
const VUOTO = /^(—|-|–|n\/d|non disponibile|non letto|importo non letto|non calcolabile|non tutte lette|nessun[oa]?)$/i;

function firma(t) {
  const ths = [...t.tHead.rows[t.tHead.rows.length - 1].cells].map(c => c.textContent.trim()).join('|');
  return location.hash.split('?')[0] + '#' + ths;
}

/** Valore per il confronto: numero (date, ore, tempi, euro, percentuali, numeri all'italiana) o testo; null = vuoto. */
export function chiave(testo) {
  const s = String(testo || '').replace(/\s+/g, ' ').trim();
  if (!s || VUOTO.test(s)) return null;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:[ ,·]+(\d{1,2})[:.](\d{2}))?/);   // 25/10/26, 25/10/2026 14:05
  if (m) { const a = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return Date.UTC(a, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)); }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);   // 2026-12-10
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  m = s.match(/^(\d{1,2}):(\d{2})[.,](\d{1,3})$/);   // tempo sul giro 1:02,345
  if (m) return +m[1] * 60 + +m[2] + +('0.' + m[3]);
  m = s.match(/^(\d{1,2}):(\d{2})$/);   // ora 14:05
  if (m) return +m[1] * 60 + +m[2];
  const n = s.replace(/^[€+]\s*/, '').replace(/\s*(€|%|km\/h|m|s|cent)\.?$/i, '').trim();
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(n)) return +n.replace(/\./g, '').replace(',', '.');   // 1.234,56
  if (/^-?\d+(,\d+)?$/.test(n)) return +n.replace(',', '.');   // 45,496 · 12
  if (/^-?\d+\.\d+$/.test(n)) return +n;   // 45.496
  return s.toLocaleLowerCase('it');
}

const confronta = (a, b) => {
  if (a === null && b === null) return 0; if (a === null) return 1; if (b === null) return -1;   // vuoti sempre in fondo
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'number') return -1; if (typeof b === 'number') return 1;
  return a.localeCompare(b, 'it', { numeric: true });
};

function ordina(t, col, verso) {
  for (const tb of t.tBodies) {
    const righe = [...tb.rows], fisse = righe.filter(r => r.cells.length === 1 || r.querySelector('[colspan]'));   // righe di totale o di dettaglio restano in fondo
    const mobili = righe.filter(r => !fisse.includes(r)).map((r, i) => ({ r, i, k: chiave(r.cells[col] ? (r.cells[col].dataset.ordine ?? r.cells[col].textContent) : '') }));
    mobili.sort((x, y) => { const c = confronta(x.k, y.k); return c === 0 ? x.i - y.i : (x.k === null || y.k === null ? c : c * verso); });
    for (const x of mobili) tb.appendChild(x.r);
    for (const r of fisse) tb.appendChild(r);
  }
  const ths = t.tHead.rows[t.tHead.rows.length - 1].cells;
  for (let i = 0; i < ths.length; i++) ths[i].setAttribute('aria-sort', i === col ? (verso > 0 ? 'ascending' : 'descending') : 'none');
}

function prepara(t) {
  t.dataset.ordinabile = '1';
  if (!t.tHead || !t.tHead.rows.length || !t.tBodies.length) return;
  if (t.closest('[data-non-ordinare]') || t.querySelector('thead [colspan], thead [rowspan]')) return;
  const ths = [...t.tHead.rows[t.tHead.rows.length - 1].cells];
  const f = firma(t);
  ths.forEach((th, i) => {
    if (!th.textContent.trim() || th.querySelector('input,button,select')) return;
    th.setAttribute('aria-sort', 'none'); th.classList.add('ordinabile');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ordina'; b.title = 'Ordina per ' + th.textContent.trim();
    while (th.firstChild) b.appendChild(th.firstChild);
    th.appendChild(b);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const prima = scelte.get(f), verso = prima && prima.col === i ? -prima.verso : 1;
      scelte.set(f, { col: i, verso });
      ordina(t, i, verso);
    });
  });
  const s = scelte.get(f);
  if (s && ths[s.col]) ordina(t, s.col, s.verso);   // la pagina si è ridisegnata: stesso ordine di prima
}

let attesa = 0;
function cerca() { attesa = 0; document.querySelectorAll('table:not([data-ordinabile])').forEach(prepara); }

/** Da chiamare una volta all'avvio: segue le tabelle che compaiono e quelle che si ridisegnano. */
export function avviaTabelleOrdinabili() {
  cerca();
  new MutationObserver(() => { if (!attesa) attesa = requestAnimationFrame(cerca); }).observe(document.body, { childList: true, subtree: true });
}
