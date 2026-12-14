// Componenti di interfaccia riutilizzabili (KEI-GRA-09.1, README §4).
// Tutto il testo entra con textContent: nessun HTML costruito da dati.

export function h(tag, attrs, ...figli) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'testo') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'stile') el.setAttribute('style', v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of figli.flat(Infinity)) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

export const ICONE = {
  bandiera: 'M5 21V4M5 4h11l-2 4 2 4H5',
  valore: 'M4 19h16M7 16v-5M12 16V8M17 16v-8',
  home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z',
  partner: 'M4 21V9l8-5 8 5v12M9 21v-6h6v6',
  catalogo: 'M4 6h16M4 12h16M4 18h10',
  operativita: 'M3 12h4l3-7 4 14 3-7h4',
  comunicazioni: 'M4 5h16v11H9l-5 4z',
  economia: 'M4 20V11M10 20V5M16 20v-6M2 20h20',
  conformita: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  configurazione: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  altro: 'M5 12h.01M12 12h.01M19 12h.01',
  oggi: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  pista: 'M5 21V4M5 4h12l-2.5 4L17 12H5',
  mezzi: 'M3 15h18M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 15l2-6h7l3 6M10 9V6h3',
  prenotazioni: 'M8 4h8M6 8h12v12H6zM9 12h6M9 16h4',
  calendario: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
  clienti: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 20a5 5 0 0 0-4-5',
  gestione: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4',
  nuova: 'M12 5v14M5 12h14',
  sicurezza: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM12 9v4M12 16h.01',
  cerca: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5',
  orologio: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
  lucchetto: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
  spunta: 'm5 12 5 5 9-10',
  esci: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  tema: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
};
// Icone di stato: ogni stato ha sempre parola + icona (tokens.json, regola degli stati)
export const STATI = {
  dec: { cls: 'st-dec', parola: 'Da decidere', d: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', lvl: 1 },
  warn: { cls: 'st-warn', parola: 'A rischio', d: 'M12 3 2 20h20zM12 10v4M12 17h.01', lvl: 2 },
  sec: { cls: 'st-stop', parola: 'Sicurezza', d: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM12 9v4M12 16h.01', lvl: 3 },
  stop: { cls: 'st-stop', parola: 'Fermo', d: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 8v5M12 16h.01', lvl: 4 },
  ok: { cls: 'st-ok', parola: 'Confermato', d: 'm5 12 5 5 9-10', lvl: 0 },
  neu: { cls: 'st-neu', parola: '', d: 'M5 12h14', lvl: 0 },
};

export function icona(d, size = 20, extra = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', extra.colore || 'currentColor');
  s.setAttribute('stroke-width', extra.spessore || '1.75'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  if (extra.label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', extra.label); } else s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.append(p);
  return s;
}

/** Etichetta di stato: colore + parola + icona, mai il solo colore. */
export function stato(chiave, parola) {
  const s = STATI[chiave] || STATI.neu;
  return h('span', { class: 'etichetta ' + s.cls }, icona(s.d, 13, { spessore: '2.2' }), parola || s.parola);
}

/** Dato mancante: mai zero. */
export function valore(v, mancante = 'Non impostato') {
  return v === null || v === undefined || v === '' ? mancante : v;
}

export function notaRuolo(titolo, testo) {
  return h('div', { class: 'nota-ruolo', role: 'status' }, icona(ICONE.info, 18, { spessore: '2' }),
    h('span', null, titolo ? h('b', { stile: 'font-weight:600' }, titolo + ' ') : null, testo));
}

export function accessoNegato(titolo, testo, conHome = true) {
  return h('div', { class: 'negato', role: 'alert' },
    h('span', { class: 'piccolo', stile: 'display:flex;align-items:center;gap:8px;font-weight:600' }, icona(ICONE.lucchetto, 18, { spessore: '2' }), 'Accesso negato'),
    h('h2', { class: 'h-sez' }, titolo),
    h('p', { class: 'testo2', stile: 'line-height:1.5' }, testo),
    conHome ? h('div', null, h('a', { class: 'btn', href: '#/' }, 'Torna alla Home')) : null);
}

export function intestazione(sopra, titolo, extra) {
  return h('div', { stile: 'display:flex;flex-direction:column;gap:4px' },
    sopra ? h('p', { class: 'data' }, sopra) : null,
    h('h1', { class: 'h-pag' }, titolo), extra || null);
}

/** Riga d'azione: tipo, titolo, sottotitolo, nota, stato e al massimo un pulsante. */
export function riga({ tipo, titolo, sotto, nota, st, stParola, azione, pieno, grande, onAzione, attr }) {
  return h('div', Object.assign({ class: 'riga' }, attr || {}),
    h('div', { class: 'c' },
      tipo ? h('span', { class: 'tipo' }, tipo) : null,
      h('span', { class: 'tt' }, titolo),
      sotto ? h('span', { class: 'st' }, sotto) : null,
      nota ? h('span', { class: 'nota' }, nota) : null),
    st ? stato(st, stParola) : null,
    azione ? h('button', { class: 'btn' + (pieno ? ' pieno' : '') + (grande && pieno ? ' grande btn-conferma' : ''), onClick: onAzione }, azione) : null);
}

export function sezione(titolo, righe, conteggio) {
  return h('section', { class: 'sez' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, titolo),
      conteggio !== undefined ? h('span', { class: 'piccolo' }, String(conteggio)) : null),
    righe.length ? righe : h('div', { class: 'vuoto' }, h('span', { class: 'ok' }, icona(ICONE.spunta, 14, { spessore: '2.8' })),
      h('span', null, h('b', null, 'Niente da gestire'), h('span', { class: 'piccolo' }, 'Nessuna voce in questa sezione.'))));
}

/** Tabella: testo a sinistra, numeri a destra; «—» e «Non impostato» non valgono mai zero. */
export function tabella(colonne, righe, opz = {}) {
  const t = h('table', { class: 'dati' },
    h('thead', null, h('tr', null, colonne.map(c => h('th', { class: c.num ? 'num' : null, scope: 'col' }, c.t)))),
    h('tbody', null, righe.map(r => h('tr', { class: opz.onRiga ? 'cliccabile' : null, tabindex: opz.onRiga ? '0' : null,
      onClick: opz.onRiga ? () => opz.onRiga(r) : null,
      onKeydown: opz.onRiga ? (e) => { if (e.key === 'Enter') opz.onRiga(r); } : null },
      colonne.map(c => h('td', { class: c.num ? 'num' : null }, c.v(r)))))));
  // scorrimento anche da tastiera (WCAG 2.1.1)
  return h('div', { class: 'tab-scroll', tabindex: '0', role: 'region', 'aria-label': opz.etichetta || 'Tabella' }, t);
}

export function schedeTab(voci, attiva, onScegli) {
  return h('div', { class: 'schede-tab', role: 'tablist' },
    voci.map(([id, t]) => h('button', { role: 'tab', 'aria-selected': id === attiva ? 'true' : 'false', onClick: () => onScegli(id) }, t)));
}

/**
 * Finestra di conferma (README §7): Azione, Perimetro, Conseguenze, Responsabilità, Provvisorio.
 * Restituisce una Promise<boolean>.
 */
export function conferma({ titolo, etichetta, azione, perimetro, conseguenze = [], responsabilita, provvisorio, campoMotivo }) {
  return new Promise((risolvi) => {
    const motivo = campoMotivo ? h('textarea', { id: 'cf-motivo', required: true, 'aria-required': 'true' }) : null;
    const vai = h('button', { class: 'btn pieno', 'aria-disabled': campoMotivo ? 'true' : null }, etichetta);
    const d = h('dialog', { class: 'conferma', 'aria-labelledby': 'cf-tit' },
      h('div', { class: 'in' },
        h('h2', { id: 'cf-tit' }, titolo),
        h('ul', null,
          h('li', null, h('b', null, 'Azione: '), azione),
          h('li', null, h('b', null, 'Perimetro: '), perimetro),
          conseguenze.map(c => h('li', null, h('b', null, 'Conseguenze: '), c)),
          h('li', null, h('b', null, 'Responsabilità: '), responsabilita),
          provvisorio ? h('li', null, h('b', null, 'Provvisorio: '), provvisorio) : null),
        campoMotivo ? h('div', { class: 'campo' }, h('label', { for: 'cf-motivo' }, campoMotivo + ' (obbligatorio)'), motivo) : null,
        h('div', { class: 'azioni' }, h('button', { class: 'btn', onClick: () => chiudi(false) }, 'Annulla'), vai)));
    if (motivo) motivo.addEventListener('input', () => vai.setAttribute('aria-disabled', motivo.value.trim() ? 'false' : 'true'));
    vai.addEventListener('click', () => { if (vai.getAttribute('aria-disabled') === 'true') return; chiudi(true, motivo ? motivo.value.trim() : undefined); });
    function chiudi(ok, m) { d.close(); d.remove(); risolvi(ok ? (m === undefined ? true : { motivo: m }) : false); }
    d.addEventListener('cancel', () => chiudi(false));
    document.body.append(d);
    d.showModal();
  });
}

export function esito(testo) {
  return h('div', { class: 'esito', role: 'status' }, testo);
}
