// CONTRATTI-PADDOCKER-01 · disegno del PDF del Contratto Paddocker, con le misure del modello approvato
// (Google Docs, formato Letter, margini 20 mm, Barlow 400/600 e corsivo; standard grafico KP-IST-2026-001):
// intestazione 8,5 pt con filetto, piè di pagina su due righe con filetto e numero di pagina, articoli 13 pt, testo 11 pt
// con interlinea 18,75 pt, tabelle 10 pt con bordo grigio e prima riga #EEEEEE, note «DA VERIFICARE» evidenziate.
// Barlow non ha ◆ ☐ ☒: si disegnano come forme. Funziona nel browser (jsPDF caricato a richiesta) e in Node per le prove.

const W = 612, H = 792, SX = 56.7, DX = 555, LT = DX - SX;   // pagina e colonna del testo
const TX0 = 56.5, TW = 468.5;                                   // tabelle: da 56,5 a 525 come nel modello
const LIMITE = 724;                                             // sotto c'è il piè di pagina (filetto a 731,5)
const NERO = [18, 20, 22], GRIGIO = [75, 82, 87], BORDO = [153, 153, 153], FONDO = [238, 238, 238], EVID = [245, 245, 245];
const ASC = 0.81;   // distanza tra il bordo alto della riga (come la misura pdfplumber) e la linea di base, in em
const TOLL = 0.996;   // jsPDF misura senza crenatura: Barlow nel modello occupa lo 0,4% in meno (stesse righe del modello)
const SPECIALI = /([◆☐☒])/;

export const FONTI = [['Barlow-Regular.ttf', 'Barlow'], ['Barlow-SemiBold.ttf', 'BarlowSB'], ['Barlow-Italic.ttf', 'BarlowIt']];

/** @param J classe jsPDF  @param fonti { 'Barlow-Regular.ttf': base64, … }  @param d risultato di componi() */
export function creaPdf(J, fonti, d) {
  const doc = new J({ unit: 'pt', format: 'letter', compress: true, putOnlyUsedFonts: true });
  FONTI.forEach(([file, nome]) => { doc.addFileToVFS(file, fonti[file]); doc.addFont(file, nome, 'normal'); });
  doc.setProperties({ title: d.titoloPdf, subject: 'Contratto Paddocker – Adesione a KeiPaddock', author: 'KeiPRO S.r.l.s.', creator: 'KeiPaddock Dashboard' });
  if (doc.setLanguage) doc.setLanguage('it-IT');
  doc.setLineHeightFactor(1);
  let y = 78, ultimo = null;   // y = bordo alto della prossima riga

  const font = (f, s) => { doc.setFont(f, 'normal'); doc.setFontSize(s); };
  const larghezza = (t, f, s) => {
    let w = 0;
    t.split(SPECIALI).forEach(p => { if (!p) return; w += SPECIALI.test(p) && p.length === 1 ? s : (font(f, s), doc.getTextWidth(p)); });
    return w;
  };
  /** Righe di un testo (anche con \n) nella larghezza data. */
  function righe(t, f, s, max) {
    const out = [];
    String(t).split('\n').forEach(par => {
      if (par === '') { out.push(''); return; }
      let r = '';
      par.split(' ').forEach(p => {
        const prova = r ? r + ' ' + p : p;
        if (!r || larghezza(prova, f, s) * TOLL <= max) r = prova;
        else { out.push(r); r = p; }
      });
      out.push(r);
    });
    return out;
  }
  function simbolo(ch, x, base, s) {
    doc.setDrawColor(...NERO); doc.setFillColor(...NERO);
    if (ch === '◆') {
      const c = x + s * 0.5, m = base - s * 0.33, r = s * 0.29;
      doc.lines([[r, r], [-r, r], [-r, -r]], c, m - r, [1, 1], 'F', true);
    } else {
      const l = s * 0.68, x0 = x + s * 0.12, y0 = base - s * 0.72;
      doc.setLineWidth(0.6); doc.rect(x0, y0, l, l, 'S');
      if (ch === '☒') { doc.line(x0 + l * 0.2, y0 + l * 0.2, x0 + l * 0.8, y0 + l * 0.8); doc.line(x0 + l * 0.8, y0 + l * 0.2, x0 + l * 0.2, y0 + l * 0.8); }
    }
  }
  /** Scrive una riga dal bordo alto `alto`. */
  function scrivi(t, x, alto, f, s, colore = NERO) {
    const base = alto + s * ASC; let cx = x;
    t.split(SPECIALI).forEach(p => {
      if (!p) return;
      if (p.length === 1 && SPECIALI.test(p)) { simbolo(p, cx, base, s); cx += s; return; }
      font(f, s); doc.setTextColor(...colore); doc.text(p, cx, base); cx += doc.getTextWidth(p);
    });
  }
  const nuovaPagina = () => { doc.addPage('letter'); y = 78; ultimo = 'pagina'; };
  const spazio = (h) => { if (y + h > LIMITE) nuovaPagina(); };

  function paragrafo(t, { f = 'Barlow', s = 11, passo = 18.75, dopo = 6, rientro = 0, fondo = null } = {}) {
    const rr = righe(t, f, s, (fondo ? 480 : LT) - rientro);
    rr.forEach(r => {
      if (y + passo > LIMITE + 0.5) nuovaPagina();
      if (fondo) { doc.setFillColor(...fondo); doc.rect(SX + rientro, y - 2, larghezza(r, f, s) + 2, 14.2, 'F'); }
      scrivi(r, SX + rientro, y, f, s);
      y += passo;
    });
    y += dopo;
  }

  /** Tabella: col = pesi o larghezze; testa = prima riga grigia e ripetuta; primaCol = prima colonna grigia. */
  function tabella(b) {
    const somma = b.col.reduce((a, v) => a + v, 0), cw = b.col.map(v => v / somma * TW);
    const xs = cw.reduce((a, v) => (a.push(a[a.length - 1] + v), a), [TX0]);
    /** Righe di una cella con lo scarto dall'alto: \n a capo (16,5), \n\n nuovo paragrafo (+4), \n\n\n riga vuota. */
    const cella = (v, w) => {
      const out = []; let dy = 0, vuote = 0, prima = true;
      String(v === '' ? ' ' : v).split('\n').forEach(par => {
        if (par === '') { vuote++; return; }
        if (!prima) dy += 16.5 + (vuote ? 4 + (vuote - 1) * 16.5 : 0);
        righe(par, 'Barlow', 10, w).forEach((r, k) => { if (k) dy += 16.5; out.push({ t: r, dy }); });
        prima = false; vuote = 0;
      });
      return out;
    };
    const ultimoDy = (celle) => Math.max(...celle.map(c => c.length ? c[c.length - 1].dy : 0));
    const misura = (riga) => {
      if (riga.length === 1 && riga[0] && riga[0].gruppo) return { alt: 29.2, celle: [[{ t: riga[0].t, dy: 0 }]] };
      if (b.meta) { const celle = riga.map(([, v], i) => cella(v, cw[i] - 10)); return { alt: ultimoDy(celle) + 50, celle }; }
      const celle = riga.map((v, i) => cella(v, cw[i] - 10));
      return { alt: ultimoDy(celle) + 29.2, celle };
    };
    const disegna = (riga, m, grigia) => {
      doc.setLineWidth(0.75); doc.setDrawColor(...BORDO);
      if (riga.length === 1 && riga[0] && riga[0].gruppo) {
        doc.setFillColor(...FONDO); doc.rect(xs[0], y, TW, m.alt, 'FD');
        scrivi(riga[0].t, xs[0] + 6, y + 6.2, 'Barlow', 10);
      } else riga.forEach((v, i) => {
        if (grigia || (b.primaCol && i === 0)) { doc.setFillColor(...FONDO); doc.rect(xs[i], y, cw[i], m.alt, 'FD'); } else doc.rect(xs[i], y, cw[i], m.alt, 'S');
        if (b.meta) scrivi(v[0], xs[i] + 6, y + 6.5, 'Barlow', 9);
        m.celle[i].forEach(r => scrivi(r.t, xs[i] + 6, y + (b.meta ? 25.7 : 6.2) + r.dy, 'Barlow', 10));
      });
      y += m.alt;
    };
    const intest = b.testa ? b.righe[0] : null, mi = intest && misura(intest);
    b.righe.forEach((riga, n) => {
      const m = misura(riga);
      if (y + m.alt > LIMITE) { nuovaPagina(); if (intest && n > 0) disegna(intest, mi, true); }
      disegna(riga, m, b.testa && n === 0);
    });
  }

  for (const b of d.blocchi) {
    const dopoTab = ultimo === 'tab';
    switch (b.k) {
      case 'pagina': nuovaPagina(); break;
      case 'occhiello':
        if (ultimo === 'pagina') y = 82;
        scrivi(b.t, SX, y, 'Barlow', 9); y += 23.4; break;
      case 'titolo': scrivi(b.t, SX, y, 'BarlowSB', 24); y += 42.2; break;
      case 'sotto': scrivi(b.t, SX, y, 'Barlow', 11); y += 22.4; break;
      case 'titoloAll': {
        if (ultimo === 'pagina') y = 79.7; else if (ultimo === 'occhiello') y = y - 1; else { y += dopoTab ? 24 : 18; spazio(80); }
        righe(b.t, 'BarlowSB', 20, LT).forEach(r => { scrivi(r, SX, y, 'BarlowSB', 20); y += 26; });
        y += 10; break;
      }
      case 'sez': y += dopoTab ? 11.7 : 10; spazio(60); scrivi(b.t, SX, y, 'BarlowSB', 10); y += 21.3; break;
      case 'art': y += ultimo === 'pagina' ? 0 : (ultimo === 'evid' ? 16 : 10); spazio(27.5 + 18.75 * 2); scrivi(b.t, SX, y, 'BarlowSB', 13); y += 27.5; break;
      case 'p': if (dopoTab) y += 6; paragrafo(b.t); break;
      case 'evid': if (dopoTab) y += 6; paragrafo(b.t, { rientro: 6, fondo: EVID }); break;
      case 'corsivo': y += 6; paragrafo(b.t, { f: 'BarlowIt', s: 9, passo: 15, dopo: 0 }); break;
      case 'chiusa': y += ultimo === 'corsivo' ? 15 : 6; paragrafo(b.t, { s: 9, passo: 15, dopo: 0 }); break;
      case 'tab': if (ultimo === 'tab') y += 14.5; else if (ultimo === 'p' || ultimo === 'evid') y -= 1.5; tabella(b); break;
    }
    if (b.k !== 'pagina') ultimo = b.k === 'titolo' || b.k === 'sotto' ? 'sez' : b.k;
  }

  // Intestazione, piè di pagina, numeri di pagina e filigrana su ogni pagina
  const tot = doc.getNumberOfPages();
  for (let p = 1; p <= tot; p++) {
    doc.setPage(p);
    if (d.filigrana) {
      const g = doc.GState ? new doc.GState({ opacity: 0.09 }) : null;
      if (g) doc.setGState(g);
      font('BarlowSB', 150); doc.setTextColor(...NERO);
      doc.text(d.filigrana, W / 2, H / 2 + 40, { angle: 45, align: 'center' });
      if (g) doc.setGState(new doc.GState({ opacity: 1 }));
    }
    scrivi('KeiPRO S.r.l.s.', SX, 29.7, 'BarlowSB', 8.5);
    font('BarlowSB', 8.5); const lx = SX + doc.getTextWidth('KeiPRO S.r.l.s.');
    scrivi(' · ' + d.testata, lx, 29.7, 'Barlow', 8.5, GRIGIO);
    doc.setLineWidth(0.75); doc.setDrawColor(...NERO); doc.line(SX, 46.5, DX, 46.5); doc.line(SX, 731.5, DX, 731.5);
    scrivi(d.piede1, SX, 736.5, 'Barlow', 8.5, GRIGIO);
    scrivi(d.piede2, SX, 750.8, 'Barlow', 8.5, GRIGIO);
    const np = 'Pagina ' + p + ' di ' + tot; font('Barlow', 8.5);
    scrivi(np, DX - doc.getTextWidth(np), 750.8, 'Barlow', 8.5, GRIGIO);
  }
  return doc;
}

// ───────── Browser: carica jsPDF e i tre file Barlow solo quando serve
let pronti = null;
export function caricaStrumenti() {
  if (pronti) return pronti;
  const jsp = window.jspdf ? Promise.resolve(window.jspdf) : new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = 'js/vendor/jspdf.umd.min.js'; s.onload = () => ok(window.jspdf); s.onerror = () => ko(new Error('jsPDF non caricato')); document.head.append(s);
  });
  const b64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const fonti = Promise.all(FONTI.map(([f]) => fetch('assets/fonts/' + f).then(r => { if (!r.ok) throw new Error('Font ' + f + ' non caricato'); return r.arrayBuffer(); }).then(b => [f, b64(b)])))
    .then(Object.fromEntries);
  pronti = Promise.all([jsp, fonti]).then(([j, f]) => ({ J: j.jsPDF, fonti: f }));
  pronti.catch(() => { pronti = null; });
  return pronti;
}
export async function pdfBlob(d) { const { J, fonti } = await caricaStrumenti(); return creaPdf(J, fonti, d).output('blob'); }
