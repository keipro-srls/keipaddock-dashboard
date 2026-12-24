// KeiPaddock · roll-up KartLab Rental 85 × 200 (RU-RENT-01, Grafica 09/12/2026; inserito nella dashboard il 13/12/2026).
// Il modello di Grafica si usa così com'è (assets/sagome/RU-RENT-01-modello.svg, 860 × 2010 mm = 85 × 200 + 5 mm per lato):
// fondo bianco, bilingue, schermata vera del cronometro, tracciato, QR, 3 sponsor sulla fascia nera. Qui cambiano SOLO i campi:
//   nome_pista (corpo massimo 110 mm, si riduce oltre i 460 mm di larghezza), le due righe sopra il nome,
//   tracciato (versione APPROVATA di karting.tracciati, orientato a nord; senza, il riquadro resta vuoto),
//   QR (#campo-qr: stessa direttiva del 27/11, lato 300 mm compresa la zona di rispetto), sponsor_1..3.
// Unica correzione al modello: il logo in alto è quello ufficiale approvato il 06/12 (LOGO-RENTAL-01, su fondo chiaro).
// Nessun font, colore o elemento nuovo.
const A = 'assets/sagome/';
const MODELLO = A + 'RU-RENT-01-modello.svg';
const LOGO = A + 'logo-rental-chiaro.svg';   // stesso disegno di img/logo-kartlab-rental-scuro.svg di kartlabpro.com
export const RU = { W: 860, H: 2010, nomeX: 350, nomeY: 1580, nomeMax: 110, nomeLargo: 460, qr: { x: 510, y: 510, lato: 300 },
  trac: { x0: 80, y0: 1410, x1: 280, y1: 1640, tratto: 8.742331288343559, trag: 7.9, lTrag: 38.5 },
  logo: { cx: 430, cy: 105.36, largo: 600 }, sponsor: [65, 320, 575], spY: 1803, spW: 220, spH: 110 };

let base = null, misura = null, logoDati = null;
const DAT = {};   // immagini dei loghi sponsor in base64 (un'immagine dentro un SVG disegnato su canvas deve essere incorporata)

const leggi = (u) => fetch(u).then(r => { if (!r.ok) throw new Error('Modello non trovato'); return r.text(); });
const b64 = (t) => btoa(unescape(encodeURIComponent(t)));
/** Modello, logo e i due caratteri del modello (per misurare il nome con lo stesso font che si stampa). */
export function prepara() {
  if (base) return base;
  base = Promise.all([leggi(MODELLO), leggi(LOGO)]).then(async ([svg, logo]) => {
    logoDati = 'data:image/svg+xml;base64,' + b64(logo);
    // la pagina non accetta caratteri da data: (Content-Security-Policy): il nome si misura con gli stessi caratteri già
    // caricati dal modulo (Big Shoulders Display 900 «BigS9» e Barlow 600, file in assets/fonts), uguali a quelli del modello
    await Promise.all([document.fonts.load("110px 'BigS9'"), document.fonts.load('600 22px BarlowStampa')]).catch(() => null);
    misura = document.createElement('canvas').getContext('2d');
    return svg;
  });
  return base;
}
export async function datiImmagine(src) {
  if (!src) return null;
  if (/^data:/.test(src)) return src;
  if (DAT[src]) return DAT[src];
  const bl = await fetch(src).then(r => r.blob());
  DAT[src] = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(bl); });
  return DAT[src];
}

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function larghezza(testo, font, spazio) { misura.font = font; return misura.measureText(testo).width + (spazio || 0) * Math.max(0, [...testo].length - 1); }

/** Disegno della pista nel riquadro del modello: nord in alto, proporzioni vere, traguardo in rosso come nel modello. */
export function disegnoTracciato(t) {
  if (!t || !Array.isArray(t.c) || t.c.length < 10) return '';
  const P = t.c.map(p => [p[0] / 10, p[1] / 10]);                 // decimetri → metri (x verso est, y verso nord)
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys);
  const B = RU.trac, pad = B.tratto / 2, k = Math.min((B.x1 - B.x0 - 2 * pad) / ((Mx - mx) || 1), (B.y1 - B.y0 - 2 * pad) / ((My - my) || 1));
  const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2, ox = (mx + Mx) / 2, oy = (my + My) / 2;
  const pt = ([x, y]) => [cx + (x - ox) * k, cy - (y - oy) * k];
  const passo = Math.max(1, Math.round(P.length / 700));
  const S = P.filter((_, i) => i % passo === 0).map(pt);
  const d = 'M' + S.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + ' Z';
  // traguardo: la linea approvata (a, b in lat/lon) se c'è, altrimenti il punto 0 del disegno (come in KartLab Pro)
  let f = P[0];
  const tg = t.traguardo;
  if (tg && Array.isArray(tg.a) && Array.isArray(tg.b) && isFinite(t.lat0) && isFinite(t.lon0)) {
    const kx = 111320 * Math.cos(t.lat0 * Math.PI / 180), ky = 110574, la = (tg.a[0] + tg.b[0]) / 2, lo = (tg.a[1] + tg.b[1]) / 2;
    f = [(lo - t.lon0) * kx, (la - t.lat0) * ky];
  }
  let j = 0, bd = Infinity; P.forEach((p, i) => { const dd = (p[0] - f[0]) ** 2 + (p[1] - f[1]) ** 2; if (dd < bd) { bd = dd; j = i; } });
  const a = pt(P[(j - 2 + P.length) % P.length]), b = pt(P[(j + 2) % P.length]), c = pt(P[j]);
  const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l * RU.trac.lTrag / 2, ny = tx / l * RU.trac.lTrag / 2;
  return `<path d="${d}" fill="none" stroke="#14181B" stroke-width="${B.tratto}" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<line x1="${(c[0] + nx).toFixed(1)}" y1="${(c[1] + ny).toFixed(1)}" x2="${(c[0] - nx).toFixed(1)}" y2="${(c[1] - ny).toFixed(1)}" stroke="#E31B23" stroke-width="${B.trag}" stroke-linecap="round"/>`;
}

/**
 * Il roll-up con i campi riempiti, come testo SVG.
 * v = { nome, riga1, riga2, tracciato, qrSvg, url, sponsor: [{ dati, name }] }
 * Torna { svg, ridotto: { nome, riga1, riga2 }, senzaTracciato }.
 */
export async function componi(v) {
  const svg0 = await prepara();
  const doc = new DOMParser().parseFromString(svg0, 'image/svg+xml'), S = doc.documentElement, NS = 'http://www.w3.org/2000/svg';
  const frammento = (html) => new DOMParser().parseFromString(`<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink">${html}</svg>`, 'image/svg+xml').documentElement.childNodes;
  const riempi = (el, html) => { el.replaceChildren(...[...frammento(html)].map(n => doc.importNode(n, true))); };
  const ridotto = {};
  // logo ufficiale al posto di quello vecchio, centrato nello stesso spazio
  const lv = S.querySelector('#logo-kartlab-rental');
  if (lv && logoDati) {
    const w = RU.logo.largo, hh = w * 124 / 1096, img = doc.createElementNS(NS, 'image');
    img.setAttribute('id', 'logo-kartlab-rental'); img.setAttribute('href', logoDati);
    img.setAttribute('x', (RU.logo.cx - w / 2).toFixed(2)); img.setAttribute('y', (RU.logo.cy - hh / 2).toFixed(2));
    img.setAttribute('width', String(w)); img.setAttribute('height', hh.toFixed(2));
    lv.replaceWith(img);
  }
  // nome della pista e righe sopra
  const g = S.querySelector('#campo-pista'), T = g ? [...g.querySelectorAll('text')] : [];
  if (T.length === 3) {
    const righe = [[T[0], v.riga1, 'riga1'], [T[1], v.riga2, 'riga2']];
    righe.forEach(([el, t, id]) => {
      el.textContent = t || '';
      const w = larghezza(t || '', '600 22px BarlowStampa', 3);
      if (w > RU.nomeLargo) { el.setAttribute('font-size', (22 * RU.nomeLargo / w).toFixed(2)); ridotto[id] = true; }
    });
    const nome = (v.nome || '').trim();
    T[2].textContent = nome;
    const w = larghezza(nome, `${RU.nomeMax}px 'BigS9'`);
    const corpo = w > RU.nomeLargo ? RU.nomeMax * RU.nomeLargo / w : RU.nomeMax;
    T[2].setAttribute('font-size', corpo.toFixed(2)); if (corpo < RU.nomeMax) ridotto.nome = true;
  }
  // tracciato approvato (o riquadro vuoto)
  const tr = S.querySelector('#campo-tracciato'); const disegno = disegnoTracciato(v.tracciato);
  if (tr) riempi(tr, disegno);
  // QR: fondo bianco arrotondato del modello, poi il QR vettoriale del modulo sui 300 mm
  const q = S.querySelector('#campo-qr');
  if (q && v.qrSvg) {
    q.setAttribute('data-url', v.url || '');
    const Q = RU.qr, interno = v.qrSvg.replace(/^<svg /, `<svg x="${Q.x}" y="${Q.y}" width="${Q.lato}" height="${Q.lato}" `);
    riempi(q, `<rect x="${Q.x}" y="${Q.y}" width="${Q.lato}" height="${Q.lato}" rx="18" fill="#FFFFFF"/>` + interno);
  }
  // sponsor: il logo dentro lo spazio del modello (220 × 110 mm), altrimenti il segnaposto con il nome
  (v.sponsor || []).slice(0, 3).forEach((sp, i) => {
    const el = S.querySelector('#campo-sponsor-' + (i + 1)); if (!el) return;
    const x = RU.sponsor[i];
    if (sp && sp.dati) riempi(el, `<image href="${sp.dati}" x="${x + 10}" y="${RU.spY + 10}" width="${RU.spW - 20}" height="${RU.spH - 20}" preserveAspectRatio="xMidYMid meet"/>`);
    else { const t = el.querySelector('text'); if (t) t.textContent = String((sp && sp.name) || 'SPONSOR ' + (i + 1)).toUpperCase(); }
  });
  return { svg: new XMLSerializer().serializeToString(doc), ridotto, senzaTracciato: !disegno };
}

/** Lo stesso SVG come immagine pronta per il canvas. */
export function immagine(svg) {
  return new Promise((ok, ko) => {
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), im = new Image();
    im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); };
    im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('Roll-up non disegnabile')); };
    im.src = u;
  });
}

/** Le due righe sopra il nome, dal nome completo del circuito (modificabili nell'editor). */
export function righeDa(nomeCompleto) {
  const n = String(nomeCompleto || '').toLowerCase();
  if (/circuito internazionale/.test(n)) return ['CIRCUITO INTERNAZIONALE', 'INTERNATIONAL CIRCUIT'];
  if (/kartodromo/.test(n)) return ['KARTODROMO', 'KART TRACK'];
  if (/autodromo/.test(n)) return ['AUTODROMO', 'RACE TRACK'];
  if (/circuito/.test(n)) return ['CIRCUITO', 'CIRCUIT'];
  if (/pista/.test(n)) return ['PISTA', 'TRACK'];
  return ['', ''];
}
