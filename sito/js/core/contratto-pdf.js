// CONTRATTI-PDF-A4-01 · disegno del PDF del Contratto Paddocker identico all'export del modello Google rifatto
// (A4 verticale, margini 20 mm ai lati, Barlow 400/600 e corsivo, colori #121416 · #4B5257 · #F3F3F0 · #C6C6C6).
// Misure prese dall'export del documento Google («1 Sviluppo · PDF automatico del Contratto Paddocker da Dashboard»):
// logo KeiPRO in prima pagina, testata e piè di pagina su tre righe con «Pagina N di N», fascia a 5 colonne, parti e
// indice in riquadro, note «Da verificare» in riquadro, tabelle a tutta larghezza con soli filetti orizzontali.
// Barlow non ha ◆ ☐ ☒: si disegnano come forme. Funziona nel browser (jsPDF caricato a richiesta) e in Node per le prove.

const W = 595.28, H = 841.89, SX = 56.7, LT = 481.9, DX = SX + LT;   // pagina A4 e colonna del testo
const LIMITE = 755;                                                    // fin dove arriva una riga: filetto del piè di pagina a 755,5
const NERO = [18, 20, 22], GRIGIO = [75, 82, 87], FONDO = [243, 243, 240], FILO = [198, 198, 198];
const ASC = 0.81;     // dal bordo alto della riga (come la misura pdfplumber) alla linea di base, in em
const TOLL = 1;        // con la crenatura le larghezze sono quelle di Google
const SPECIALI = /([◆☐☒])/;
const RIENTRO = 36;   // rientro sporgente di «1.1» e «a)»
const LOGO = { x: 58.2, y: 29.9, w: 213.7, h: 33.7 };   // 12 mm di altezza, proporzioni del file ufficiale

// Misure dei due export Google: il Contratto Paddocker (KP-IST-2026-001) e l'Accordo Scout (GRA-SCOUT-01, stessa grafica
// con tabelle a 9 pt e filetti tra le righe, interlinea 17,25, piè di pagina uguale su tutte le pagine).
const STILI = {
  paddocker: { lh: 18.75, inizio: 85.2, rigaGrigia: null, testataRiga: 46.5, piedeUguale: false,
    art: { dopoP: 10, dopoNota: 3.1, sotto: 27.5 },
    occ: { dopoP: 9.35, dopoBox: 11.7, sotto: 18.3, p: 2.4, parti: 0.3, titoloAll: 3.5, titolo: 5.1 },
    fascia: { prima: 30.3, et: 8.2, val: 20.4, fine: 22.8 },
    tab: { f: 9.5, corpo: 7.5, off: 6.4, righe: false, dopoP: -1.55, dopoTit: 0.7 },
    box: { f: 9.5, passo: 15, primo: 10.6, fine: 21.5, dopoP: 14.15 },
    parti: { f: 9.5, primo: 19.2, a: 15, par: 17.25, fine: 25.2 },
    titAll: { f: 20, lh: 26, sotto: 36.1, dopoFirmatari: 23.7, pagina: 79.7 },
    linee: { dopoP: 2.65, dopoTabSopra: 20.9, dopoTabSotto: 60, did: 1.9, sotto: 1.7, didColore: 'grigio', grigia: null, grigiaLuogo: null },
    firm: { dopo: 19, h: 125, ruolo: 11.4, nome: 23.8, qual: 40.1, qualF: 9.5, linea: 100, grigia: null, did: 101.4 },
    cors: { passo: 14.7, chiusa: 6.3 } },
  scout: { lh: 17.25, inizio: 98.0, rigaGrigia: { y: 90.5, x1: 60, x2: 536 }, testataRiga: 44.5, piedeUguale: true,
    art: { dopoP: 0.35, dopoNota: 2.3, sotto: 22.2 },
    occ: { dopoP: 10.15, dopoBox: 12, sotto: 16, p: 1.6, parti: -0.4, titoloAll: 4.5, titolo: 6.6 },
    fascia: { prima: 29.3, et: 7.7, val: 19.9, fine: 22.6 },
    tab: { f: 9, corpo: 8.25, off: 5.5, righe: true, dopoP: -1.7, dopoTit: 0.4 },
    box: { f: 9, passo: 14.25, primo: 10.2, fine: 21.3, dopoP: 17.7 },
    parti: { f: 9, primo: 19.1, a: 14.3, par: 16.5, fine: 24.5 },
    titAll: { f: 16, lh: 21, sotto: 24, dopoFirmatari: 23.4, pagina: 79.1 },
    linee: { dopoP: 2.55, dopoTabSopra: 21.9, dopoTabSotto: 50, did: 4.7, sotto: 4.9, didColore: 'nero', grigia: 20, grigiaLuogo: 6 },
    firm: { dopo: 31, h: 138, ruolo: 11.2, nome: 23.6, qual: 39.7, qualF: 9, linea: 99, grigia: 106, did: 114.7 },
    cors: { passo: 14, chiusa: 6.2 } },
};

export const FONTI = [['Barlow-Regular.ttf', 'Barlow'], ['Barlow-SemiBold.ttf', 'BarlowSB'], ['Barlow-Italic.ttf', 'BarlowIt']];
export const LOGO_FILE = 'assets/keipro/KeiPRO_logo_ufficiale_trasparente.png';
export const KERN_FILE = 'assets/fonts/barlow-crenatura.json';   // coppie di crenatura estratte dai TTF (strumenti/crenatura-barlow.py)

/**
 * @param J classe jsPDF  @param fonti { 'Barlow-Regular.ttf': base64, …, logo: base64 PNG, crenatura: {Barlow: {coppia: millesimi}} }  @param d risultato di componi()
 * Due passaggi: il primo conta le pagine, il secondo scrive il totale nella fascia («Pagine»).
 */
export function creaPdf(J, fonti, d) {
  let tot = 0, doc = null;
  for (let giro = 0; giro < 3; giro++) {
    doc = disegna(J, fonti, d, tot || '[N]');
    const n = doc.getNumberOfPages();
    if (n === tot) break;
    tot = n;
  }
  return doc;
}

function disegna(J, fonti, d, totale) {
  const S = STILI[d.stile] || STILI.paddocker, LH = S.lh;
  const doc = new J({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true });
  FONTI.forEach(([file, nome]) => { doc.addFileToVFS(file, fonti[file]); doc.addFont(file, nome, 'normal'); });
  doc.setProperties({ title: d.titoloPdf, subject: d.soggetto || 'Contratto Paddocker – Adesione a KeiPaddock', author: 'KeiPRO S.r.l.s.', creator: 'KeiPaddock Dashboard' });
  if (doc.setLanguage) doc.setLanguage('it-IT');
  doc.setLineHeightFactor(1);
  let y = 0, ultimo = 'inizio';

  const font = (f, s) => { doc.setFont(f, 'normal'); doc.setFontSize(s); };
  // Crenatura di Barlow (coppie GPOS «kern», in millesimi di em) come la applica Google: jsPDF da solo non la applica
  const KERN = (fonti.crenatura && typeof fonti.crenatura === 'object') ? fonti.crenatura : {};
  const kern = (f, a, b) => ((KERN[f] || {})[a + b] || 0);
  const kernTot = (t, f) => { let k = 0; for (let i = 1; i < t.length; i++) k += kern(f, t[i - 1], t[i]); return k; };
  const larghezza = (t, f, s) => {
    let w = 0;
    String(t).split(SPECIALI).forEach(p => { if (!p) return; w += SPECIALI.test(p) && p.length === 1 ? s : (font(f, s), doc.getTextWidth(p) + kernTot(p, f) * s / 1000); });
    return w;
  };
  /** Scrive un pezzo di testo con la crenatura: spezza dove una coppia ha un valore; restituisce la larghezza. */
  const testoCrenato = (q, x, base, f, s) => {
    let run = '', cx = x;
    for (let i = 0; i < q.length; i++) {
      run += q[i];
      const k = i + 1 < q.length ? kern(f, q[i], q[i + 1]) : 0;
      if (k) { doc.text(run, cx, base); cx += doc.getTextWidth(run) + k * s / 1000; run = ''; }
    }
    if (run) { doc.text(run, cx, base); cx += doc.getTextWidth(run); }
    return cx - x;
  };
  /** Righe di un testo a più tratti [{t, f, c}] nella larghezza data: ogni riga è un elenco di tratti. */
  function righeTratti(tratti, s, max) {
    const parole = [];
    tratti.forEach(tr => String(tr.t).split(' ').forEach((p, i) => {
      if (i > 0 || !parole.length) parole.push({ pezzi: [] });
      if (p !== '') parole[parole.length - 1].pezzi.push({ t: p, f: tr.f, c: tr.c });
    }));
    const out = []; let riga = [], lw = 0;
    const lp = (w) => w.pezzi.reduce((a, p) => a + larghezza(p.t, p.f, s), 0);
    parole.filter(w => w.pezzi.length).forEach(w => {
      const sp = riga.length ? larghezza(' ', w.pezzi[0].f, s) : 0, l = lp(w);
      if (riga.length && (lw + sp + l) * TOLL > max + 0.3) { out.push(riga); riga = []; lw = 0; }
      if (riga.length) riga.push({ t: ' ', f: w.pezzi[0].f, c: w.pezzi[0].c });
      w.pezzi.forEach(p => riga.push(p)); lw += (riga.length > w.pezzi.length ? sp : 0) + l;
    });
    if (riga.length) out.push(riga);
    return out;
  }
  const righe = (t, f, s, max, c = NERO) => righeTratti([{ t, f, c }], s, max);
  function simbolo(ch, x, base, s, c) {
    doc.setDrawColor(...c); doc.setFillColor(...c);
    if (ch === '◆') {
      const m = x + s * 0.5, v = base - s * 0.33, r = s * 0.29;
      doc.lines([[r, r], [-r, r], [-r, -r]], m, v - r, [1, 1], 'F', true);
    } else {
      const l = s * 0.68, x0 = x + s * 0.12, y0 = base - s * 0.72;
      doc.setLineWidth(0.45); doc.rect(x0, y0, l, l, 'S');
      if (ch === '☒') { doc.line(x0 + l * 0.2, y0 + l * 0.2, x0 + l * 0.8, y0 + l * 0.8); doc.line(x0 + l * 0.8, y0 + l * 0.2, x0 + l * 0.2, y0 + l * 0.8); }
    }
  }
  /** Scrive una riga di tratti dal bordo alto `alto`; restituisce la larghezza. */
  function scriviTratti(riga, x, alto, s) {
    const base = alto + s * ASC; let cx = x;
    riga.forEach(p => String(p.t).split(SPECIALI).forEach(q => {
      if (!q) return;
      if (q.length === 1 && SPECIALI.test(q)) { simbolo(q, cx, base, s, p.c || NERO); cx += s; return; }
      font(p.f, s); doc.setTextColor(...(p.c || NERO)); cx += testoCrenato(q, cx, base, p.f, s);
    }));
    return cx - x;
  }
  const largRiga = (riga, s) => riga.reduce((a, p) => a + larghezza(p.t, p.f, s), 0);
  const scrivi = (t, x, alto, f, s, c = NERO) => scriviTratti([{ t, f, c }], x, alto, s);
  const filetto = (x1, y1, x2, spessore, c) => { doc.setLineWidth(spessore); doc.setDrawColor(...c); doc.line(x1, y1, x2, y1); };

  const nuovaPagina = (forzata) => { doc.addPage('a4', 'portrait'); y = 78.3; ultimo = forzata ? 'pagina' : 'salto'; };
  /** Se dal punto `alto` non ci stanno `h` punti, va a pagina nuova e restituisce il nuovo punto di partenza. */
  const posto = (alto, h, inizio = 78.3) => { if (alto + h > LIMITE) { nuovaPagina(false); return inizio; } return alto; };

  // ───────── Paragrafo 11 pt: «1.1» e «a)» con rientro sporgente
  function paragrafo(b) {
    const t = String(b.t);
    const num = t.match(/^(\d+\.\d+)\s(.*)$/s), let_ = t.match(/^([a-z]\))\s(.*)$/s);
    const base = let_ && b.liv !== 0 ? RIENTRO : 0, segno = num || let_;
    const testo = segno ? segno[2] : t, x = SX + base + (segno ? RIENTRO : 0);
    const rr = righe(testo, 'Barlow', 11, DX - x);
    let alto = y;
    rr.forEach((r, i) => {
      if (alto + LH > LIMITE + 0.5) { nuovaPagina(false); alto = 78.3; }   // come il documento Google: nessun controllo di vedove e orfane
      if (i === 0 && segno) scrivi(segno[1], SX + base, alto, 'Barlow', 11);
      scriviTratti(r, x, alto, 11);
      alto += LH;
    });
    y = alto + 6;
  }

  // ───────── Tabelle: filetti orizzontali, intestazione su #F3F3F0 ripetuta, righe mai spezzate
  function tabella(b) {
    const T = S.tab;
    const cw = b.col, xs = cw.reduce((a, v) => (a.push(a[a.length - 1] + v), a), [SX]);
    const tw = cw.reduce((a, v) => a + v, 0);
    const destra = b.destra || [], centro = b.centro || [];
    const testoCella = (v, i, sb) => String(v === '' || v === null || v === undefined ? ' ' : v).split('\n')
      .flatMap(par => righe(par, sb ? 'BarlowSB' : 'Barlow', T.f, cw[i] - 12));
    const misura = (riga, testa) => {
      if (riga.length === 1 && riga[0] && riga[0].gruppo) return { alt: 21, celle: [testoCella(riga[0].t, 0, true)], gruppo: true };
      const celle = riga.map((v, i) => testoCella(v, i, testa || (b.primaCol && i === 0)));
      const n = Math.max(...celle.map(c => c.length));
      return { alt: (testa ? 8.25 : T.corpo) + n * 12.75, celle };
    };
    const cellaX = (r, i) => {
      const w = largRiga(r, T.f);
      if (destra.includes(i)) return xs[i] + cw[i] - 6 - w;
      if (centro.includes(i)) return xs[i] + (cw[i] - w) / 2;
      return xs[i] + 6;
    };
    const disegnaRiga = (m, testa, ultima) => {
      if (m.gruppo) {
        doc.setFillColor(...FONDO); doc.rect(SX, y, tw, m.alt, 'F');
        scriviTratti(m.celle[0][0], SX + 6, y + T.off - 0.4, T.f);
        filetto(SX, y + m.alt, SX + tw, 0.75, FILO);
      } else {
        m.celle.forEach((c, i) => {
          if (testa || (b.primaCol && i === 0)) { doc.setFillColor(...FONDO); doc.rect(xs[i], y, cw[i], m.alt, 'F'); }
          c.forEach((r, k) => scriviTratti(r, cellaX(r, i), y + T.off + k * 12.75, T.f));
        });
        if (testa || (T.righe && !ultima)) filetto(SX, y + m.alt, SX + tw, 0.75, FILO);
      }
      y += m.alt;
    };
    const intest = b.testa ? misura(b.righe[0], true) : null;
    const apri = () => { filetto(SX, y, SX + tw, 1, NERO); if (intest) disegnaRiga(intest, true); };
    const chiudi = () => filetto(SX, y, SX + tw, 1, NERO);
    const corpo = b.testa ? b.righe.slice(1) : b.righe;
    const prima = corpo.length ? misura(corpo[0], false) : { alt: 0 };
    y = posto(y, (intest ? intest.alt : 0) + prima.alt, 78.3);
    apri();
    corpo.forEach((riga, i) => {
      const m = misura(riga, false);
      if (y + m.alt > LIMITE) { chiudi(); nuovaPagina(false); apri(); }
      disegnaRiga(m, false, i === corpo.length - 1);
    });
    chiudi();
  }

  // ───────── Riquadri (note «Da verificare» e indice): bordo 0,75, nessun fondo per le note, #F3F3F0 per l'indice
  function riquadro(tratti, etichetta, fondo) {
    const B = S.box, x = 62.7, w = 482.2, tx = x + 11.2, rr = righeTratti(tratti, B.f, w - 22.4);
    const h = (etichetta ? 22.3 : B.primo) + (rr.length - 1) * B.passo + B.fine;
    y = posto(y, h, 78.3);
    if (fondo) { doc.setFillColor(...FONDO); doc.rect(x, y, w, h, 'F'); }
    doc.setLineWidth(0.75); doc.setDrawColor(...NERO); doc.rect(x, y, w, h, 'S');
    let alto = y + (etichetta ? 10.4 : B.primo - 0.2);
    if (etichetta) { scrivi(etichetta, tx, alto, 'BarlowSB', 8.5, GRIGIO); alto += 11.9; }
    rr.forEach(r => { scriviTratti(r, tx, alto, B.f); alto += B.passo; });
    y += h;
  }

  /** Righe di firma: etichetta sopra (600 grigio) e linea, oppure linea con didascalia sotto (400 grigio). */
  function linee(b) {
    const Li = S.linee, xs = [SX, SX + 235.45 + 11], lw = 235.45, colDid = Li.didColore === 'nero' ? NERO : GRIGIO;
    const grigia = (ly) => xs.forEach(x => filetto(x + 3.3, ly, x + lw - 2.7, 0.75, FILO));
    const h = b.sopra ? b.h + (b.didascalia ? 14 : 4) : 14;
    let alto = y;
    if (ultimo === 'tab') alto += b.sopra ? Li.dopoTabSopra : Li.dopoTabSotto; else if (ultimo === 'p') alto += Li.dopoP;
    alto = posto(alto, h, 78.3);
    if (b.sopra) {
      b.sopra.forEach((t, i) => righe(t, 'BarlowSB', 8.5, lw).slice(0, 1).forEach(r => scriviTratti(r.map(p => ({ ...p, c: GRIGIO })), xs[i], alto, 8.5)));
      const ly = alto + b.h;
      xs.forEach(x => filetto(x + 0.3, ly, x + lw + 0.3, 0.75, NERO));
      if (b.didascalia) xs.forEach(x => scrivi(b.didascalia, x, ly + Li.did, 'Barlow', 8.5, colDid));
      if (b.didascalia && Li.grigia) grigia(ly + Li.grigia); else if (!b.didascalia && Li.grigiaLuogo) grigia(ly + Li.grigiaLuogo);
      y = ly;
    } else {
      xs.forEach((x, i) => { filetto(x + 0.3, alto, x + lw + 0.3, 0.75, NERO); scrivi(b.sotto[i], x, alto + Li.sotto, 'Barlow', 8.5, colDid); });
      if (Li.grigia) grigia(alto + Li.grigia);
      y = alto;
    }
  }

  /** Due riquadri affiancati da 235,45 pt con 11 pt di stacco, alti quanto il più alto. */
  function dueRiquadri(alto, h, riempi) {
    [SX, SX + 235.45 + 11].forEach((x, i) => {
      doc.setLineWidth(0.75); doc.setDrawColor(...NERO); doc.rect(x - 0.2, alto, 235.45, h, 'S');
      riempi(i, x + 11.2);
    });
  }

  // ───────── Prima pagina: occhiello e titolo sotto il logo
  y = S.inizio; let occTop = 0;
  for (const b of d.blocchi) {
    switch (b.k) {
      case 'pagina': nuovaPagina(!b.salto); break;
      case 'occhiello': case 'sez': {
        let alto;
        if (ultimo === 'inizio') alto = y;
        else if (ultimo === 'pagina') alto = 81.9;
        else alto = y + (ultimo === 'salto' ? 9.6 : ultimo === 'p' ? S.occ.dopoP : S.occ.dopoBox);
        alto = posto(alto, 60, 87.9);
        const t = String(b.t), dash = t.startsWith('— ');
        if (dash) { const w = scrivi('—', SX, alto, 'BarlowSB', 8.5); scrivi(t.slice(1), SX + w, alto, 'BarlowSB', 8.5, GRIGIO); }
        else scrivi(t, SX, alto, 'BarlowSB', 8.5, GRIGIO);
        occTop = alto; y = alto + S.occ.sotto; break;
      }
      case 'titolo': {
        let alto = ultimo === 'occhiello' ? y + S.occ.titolo : y;
        righe(b.t, 'BarlowSB', 28, LT).forEach((r, i) => { if (i) alto += 36; scriviTratti(r, SX, alto, 28); });
        y = alto + 38.6; break;
      }
      case 'sotto': {
        let alto = y;
        righe(b.t, 'BarlowSB', 16, LT, GRIGIO).forEach((r, i) => { if (i) alto += 20; scriviTratti(r, SX, alto, 16); });
        y = alto + S.fascia.prima; break;
      }
      case 'fascia': {
        const cw = [132, 72, 124, 46, 107.9], xs = cw.reduce((a, v) => (a.push(a[a.length - 1] + v), a), [SX]);
        let fondo = 0;
        const celle = b.celle.map(([et, v], i) => {
          const pad = i === 0 ? 0 : 8, out = []; let dy = 0, primo = true;
          String(v).replace('{PAGINE}', String(totale)).split('\n').forEach(par => {
            righe(par, 'Barlow', 10, cw[i] - pad - 6).forEach((r, k) => { if (!primo) dy += k ? 15.75 : 18; out.push({ r, dy }); primo = false; });
          });
          fondo = Math.max(fondo, out.length ? out[out.length - 1].dy : 0);
          return { et, out, pad };
        });
        const FA = S.fascia, top = y, h = FA.val + fondo + FA.fine;
        filetto(SX + 0.3, top, DX - 0.6, 0.75, NERO); filetto(SX + 0.3, top + h, DX - 0.6, 0.75, NERO);
        doc.setLineWidth(0.75); doc.setDrawColor(...FILO);
        xs.slice(1, -1).forEach(x => doc.line(x, top - 0.5, x, top + h - 0.5));
        celle.forEach((c, i) => {
          scrivi(c.et, xs[i] + c.pad, top + FA.et, 'BarlowSB', 8.5, GRIGIO);
          c.out.forEach(o => scriviTratti(o.r, xs[i] + c.pad, top + FA.val + o.dy, 10));
        });
        y = top + h; ultimo = 'tab'; continue;
      }
      case 'parti': {
        const PA = S.parti; let alto = y + S.occ.parti;
        const tw = 235.45 - 23.15;   // come Google: imbottitura 11,2 e bordo
        const conta = b.box.map(x => {
          const nome = righe(x.nome, 'BarlowSB', 11.5, tw), out = []; let dy = (nome.length - 1) * 15.8 + PA.primo;
          x.righe.forEach((par, k) => righe(par, 'Barlow', PA.f, tw).forEach((r, j) => { if (k || j) dy += j ? PA.a : PA.par; out.push({ r, dy }); }));
          righe(x.seguito, 'Barlow', PA.f, tw, GRIGIO).forEach((r, j) => { dy += j ? PA.a : PA.par; out.push({ r, dy }); });
          return { nome, out, fine: dy };
        });
        const h = 11.6 + Math.max(...conta.map(c => c.fine)) + PA.fine;
        alto = posto(alto, h, 87.9);
        dueRiquadri(alto, h, (i, tx) => {
          conta[i].nome.forEach((r, k) => scriviTratti(r, tx, alto + 11.6 + k * 15.8, 11.5));
          conta[i].out.forEach(o => scriviTratti(o.r, tx, alto + 11.6 + o.dy, PA.f));
        });
        y = alto + h + 2.1; ultimo = 'parti'; continue;
      }
      case 'indice': y += ultimo === 'p' ? 14.15 : 6; riquadro([{ t: b.t, f: 'Barlow', c: NERO }], 'Indice', true); break;
      case 'nota': {
        y += ultimo === 'p' ? S.box.dopoP : ultimo === 'linee' ? 19 : 6;
        const t = String(b.t), k = t.indexOf(' · ');
        const tratti = k > 0 ? [{ t: t.slice(0, k + 3), f: 'BarlowSB', c: NERO }, { t: t.slice(k + 3), f: 'Barlow', c: NERO }] : [{ t, f: 'Barlow', c: NERO }];
        riquadro(tratti, null, false); break;
      }
      case 'art': {
        let alto = ultimo === 'salto' || ultimo === 'pagina' ? 78.6 : y + (ultimo === 'nota' ? S.art.dopoNota : S.art.dopoP);
        alto = posto(alto, S.art.sotto + LH, 78.6);   // titolo con la prima riga, come Google
        righe(b.t, 'BarlowSB', 13, LT).forEach((r, i) => { scriviTratti(r, SX, alto, 13); if (i) alto += 17; });
        y = alto + S.art.sotto; break;
      }
      case 'titoloAll': {
        const TA = S.titAll;
        let alto = ultimo === 'pagina' ? TA.pagina : ultimo === 'occhiello' ? y + S.occ.titoloAll : y + (ultimo === 'firmatari' ? TA.dopoFirmatari : 18);
        alto = posto(alto, 80, TA.pagina);
        righe(b.t, 'BarlowSB', TA.f, LT).forEach((r, i) => { if (i) alto += TA.lh; scriviTratti(r, SX, alto, TA.f); });
        y = alto + TA.sotto; break;
      }
      case 'p':
        if (ultimo === 'tab') y += 6.6; else if (ultimo === 'occhiello' || ultimo === 'sez') y += S.occ.p; else if (ultimo === 'nota') y += 6;
        paragrafo(b); break;
      case 'tab':
        if (ultimo === 'p') y += S.tab.dopoP; else if (ultimo === 'tab') y += 16; else if (ultimo === 'titoloAll') y += S.tab.dopoTit;
        tabella(b); break;
      case 'linee': linee(b); break;
      case 'firmatari': {
        const FI = S.firm; let alto = posto(y + FI.dopo, FI.h, 78.3);
        dueRiquadri(alto, FI.h, (i, tx) => {
          const f = b.box[i];
          scrivi(f.ruolo, tx, alto + FI.ruolo, 'BarlowSB', 8.5, GRIGIO);
          scrivi(f.nome, tx, alto + FI.nome, 'BarlowSB', 11);
          scrivi(f.qualifica, tx, alto + FI.qual, 'Barlow', FI.qualF, GRIGIO);
          filetto(tx + 0.1, alto + FI.linea, tx + 213.1, 0.75, NERO);
          if (FI.grigia) filetto(tx + 3.1, alto + FI.grigia, tx + 210.1, 0.75, FILO);
          scrivi('Firma', tx, alto + FI.did, 'Barlow', 8.5, GRIGIO);
        });
        y = alto + FI.h; break;
      }
      case 'corsivo': {
        let alto = y + 6.5;
        righe(b.t, 'BarlowIt', 9, LT).forEach(r => { alto = posto(alto, S.cors.passo); scriviTratti(r, SX, alto, 9); alto += S.cors.passo; });
        y = alto; break;
      }
      case 'chiusa': {
        let alto = y + (ultimo === 'corsivo' ? S.cors.chiusa : 6);
        righe(b.t, 'Barlow', 9, LT).forEach(r => { alto = posto(alto, 14.7); scriviTratti(r, SX, alto, 9); alto += 14.7; });
        y = alto; break;
      }
    }
    if (b.k !== 'pagina') ultimo = b.k === 'sez' ? 'occhiello' : b.k;
  }

  // ───────── Testata, piè di pagina, numero di pagina e filigrana su ogni pagina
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
    const dx = 539;
    if (p === 1) {
      if (fonti.logo) doc.addImage('data:image/png;base64,' + fonti.logo, 'PNG', LOGO.x, LOGO.y, LOGO.w, LOGO.h, 'logo-keipro', 'FAST');
      const r = [{ t: 'Riservato · ' + d.stato, f: 'BarlowSB', c: NERO }, { t: ' · ' + d.rif, f: 'Barlow', c: GRIGIO }];
      scriviTratti(r, dx - largRiga(r, 8.5), 70.0, 8.5);
      filetto(57, 83.5, dx, 1, NERO);
      if (S.rigaGrigia) filetto(S.rigaGrigia.x1, S.rigaGrigia.y, S.rigaGrigia.x2, 0.75, FILO);
    } else {
      const destra = 'Riservato · ' + d.stato, wd = larghezza(destra, 'BarlowSB', 8.5);
      let pista = ' · ' + (d.nomeDoc || 'Contratto Paddocker') + ' · ' + d.pista;
      const spazio = dx - wd - 12 - SX - larghezza('KeiPRO S.r.l.s.', 'BarlowSB', 8.5);
      while (larghezza(pista, 'Barlow', 8.5) > spazio && pista.length > 30) pista = pista.slice(0, -2) + '…';
      scriviTratti([{ t: 'KeiPRO S.r.l.s.', f: 'BarlowSB', c: NERO }, { t: pista, f: 'Barlow', c: GRIGIO }], SX, 29.7, 8.5);
      scrivi(destra, dx - wd, 29.7, 'BarlowSB', 8.5);
      filetto(57, S.testataRiga, dx, 0.75, NERO);
    }
    const prima = p === 1 || S.piedeUguale, [rf, passo] = prima ? [761.5, 12] : [755.5, 14.25];
    filetto(57, rf, dx, 0.75, NERO);
    d.piede.forEach((t, i) => scrivi(t, SX, rf + 5.8 + (prima ? 0 : -0.8) + i * passo, 'Barlow', 8.5, GRIGIO));
    const np = 'Pagina ' + p + ' di ' + tot;
    scrivi(np, 538.6 - larghezza(np, 'BarlowSB', 8.5), 803.3, 'BarlowSB', 8.5);
  }
  return doc;
}

// ───────── Browser: carica jsPDF, i tre file Barlow e il logo KeiPRO solo quando serve
// Alla pubblicazione js/ cambia nome (js-v…): jsPDF si cerca a partire da questo file, mai dalla pagina
let pronti = null;
export function caricaStrumenti() {
  if (pronti) return pronti;
  const jsp = window.jspdf ? Promise.resolve(window.jspdf) : new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = new URL('../vendor/jspdf.umd.min.js', import.meta.url).href; s.onload = () => ok(window.jspdf); s.onerror = () => ko(new Error('jsPDF non caricato')); document.head.append(s);
  });
  const b64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const leggi = (url, chiave) => fetch(url).then(r => { if (!r.ok) throw new Error('File ' + url + ' non caricato'); return r.arrayBuffer(); }).then(b => [chiave, b64(b)]);
  const kernJ = fetch(KERN_FILE).then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(j => ['crenatura', j]);
  const fonti = Promise.all([...FONTI.map(([f]) => leggi('assets/fonts/' + f, f)), leggi(LOGO_FILE, 'logo'), kernJ]).then(Object.fromEntries);
  pronti = Promise.all([jsp, fonti]).then(([j, f]) => ({ J: j.jsPDF, fonti: f }));
  pronti.catch(() => { pronti = null; });
  return pronti;
}
export async function pdfBlob(d) { const { J, fonti } = await caricaStrumenti(); return creaPdf(J, fonti, d).output('blob'); }
/** LISTINI-01: scarica il PDF nel browser (nessun invio: lo scarica chi lo genera). Usato dai tre generatori. */
export async function scaricaPdf(d, nome) {
  const blob = await pdfBlob(d);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
