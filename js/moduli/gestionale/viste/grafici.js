// Grafici leggeri in SVG, senza librerie: linee, barre e barre orizzontali. Colori dai token (currentColor e variabili CSS).
// Un dato mancante interrompe la linea: non diventa mai zero.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, at = {}, ...figli) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) if (v !== null && v !== undefined) e.setAttribute(k, v); figli.flat().forEach(f => f && e.append(f)); return e; };
const testo = (x, y, t, at = {}) => { const e = el('text', { x, y, ...at }); e.textContent = t; return e; };

/**
 * serie: [{ nome, valori: [numero|null], classe, tratteggio }]; etichette: testo dell'asse x.
 * opz: { altezza, marcatore: { indice, testo }, formato }
 */
export function linee(serie, etichette, opz = {}) {
  const W = 640, H = opz.altezza || 190, ml = 38, mr = 10, mt = 14, mb = 26;
  const tutti = serie.flatMap(s => s.valori).filter(v => v !== null && v !== undefined);
  const max = Math.max(1, ...tutti) * 1.1, n = Math.max(2, etichette.length);
  const X = (i) => ml + (W - ml - mr) * i / (n - 1), Y = (v) => mt + (H - mt - mb) * (1 - v / max);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'graf', role: 'img', 'aria-label': opz.etichetta || serie.map(s => s.nome).join(', ') });
  for (let k = 0; k <= 3; k++) { const v = max * k / 3; svg.append(el('line', { x1: ml, x2: W - mr, y1: Y(v), y2: Y(v), class: 'g-griglia' }), testo(ml - 6, Y(v) + 4, (opz.formato || Math.round)(v), { class: 'g-asse', 'text-anchor': 'end' })); }
  const passo = Math.max(1, Math.ceil(etichette.length / 8));
  etichette.forEach((t, i) => { if (i % passo === 0 || i === etichette.length - 1) svg.append(testo(X(i), H - 8, t, { class: 'g-asse', 'text-anchor': 'middle' })); });
  if (opz.marcatore && opz.marcatore.indice >= 0) { const x = X(opz.marcatore.indice); svg.append(el('line', { x1: x, x2: x, y1: mt - 4, y2: H - mb, class: 'g-marc' }), testo(x + 4, mt + 6, opz.marcatore.testo, { class: 'g-marc-t' })); }
  for (const s of serie) {
    let d = '', su = false;
    s.valori.forEach((v, i) => { if (v === null || v === undefined) { su = false; return; } d += (su ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); su = true; });
    svg.append(el('path', { d, class: 'g-linea ' + (s.classe || ''), 'stroke-dasharray': s.tratteggio ? '5 4' : null }));
  }
  return svg;
}

export function barre(valori, etichette, opz = {}) {
  const W = 640, H = opz.altezza || 190, ml = 38, mr = 10, mt = 14, mb = 26;
  const max = Math.max(1, ...valori.filter(v => v !== null)) * 1.1;
  const n = valori.length, bw = (W - ml - mr) / n;
  const Y = (v) => mt + (H - mt - mb) * (1 - v / max);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'graf', role: 'img', 'aria-label': opz.etichetta || 'Grafico a barre' });
  for (let k = 0; k <= 3; k++) { const v = max * k / 3; svg.append(el('line', { x1: ml, x2: W - mr, y1: Y(v), y2: Y(v), class: 'g-griglia' }), testo(ml - 6, Y(v) + 4, Math.round(v), { class: 'g-asse', 'text-anchor': 'end' })); }
  const passo = Math.max(1, Math.ceil(n / 12));
  valori.forEach((v, i) => {
    const x = ml + i * bw + bw * 0.15;
    if (v !== null) svg.append(el('rect', { x, y: Y(v), width: bw * 0.7, height: Math.max(0, H - mb - Y(v)), class: 'g-barra ' + ((opz.classi && opz.classi[i]) || '') , rx: 2 }));
    if (i % passo === 0) svg.append(testo(x + bw * 0.35, H - 8, etichette[i], { class: 'g-asse', 'text-anchor': 'middle' }));
  });
  if (opz.marcatore && opz.marcatore.indice >= 0) { const x = ml + opz.marcatore.indice * bw; svg.append(el('line', { x1: x, x2: x, y1: mt - 4, y2: H - mb, class: 'g-marc' }), testo(x + 4, mt + 6, opz.marcatore.testo, { class: 'g-marc-t' })); }
  return svg;
}

/** Barre orizzontali in HTML: righe leggibili su smartphone, valori a destra. */
export function righeBarre(voci, documento) {
  const max = Math.max(1, ...voci.map(v => v.valore || 0));
  return documento.h('div', { class: 'hbarre' }, voci.map(v => documento.h('div', { class: 'hb' },
    documento.h('span', { class: 'hb-et' }, v.nome), documento.h('span', { class: 'hb-bar' }, documento.h('i', { class: v.classe || '', stile: 'width:' + Math.round((v.valore || 0) / max * 100) + '%' })),
    documento.h('span', { class: 'hb-v' }, v.testo !== undefined ? v.testo : String(v.valore)))));
}
