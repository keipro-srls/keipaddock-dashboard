// KeiPaddock · Sagome e roll-up (Salvo, 09/12/2026): la Sagoma Max v6 come base fissa per tutte le piste.
// Roll-up 85 × 200 dal 13/12/2026: il modello RU-RENT-01 di Grafica (rollup-rent.js), non più la Sagoma Max allungata.
// Impaginazione bloccata; cambiano solo testi, loghi sponsor e QR del circuito (direttiva QR 27/11/2026:
// livello H, moduli #0E1012 su bianco, zona di rispetto 4 moduli, K ufficiale al 23%, solo indirizzi kartlabpro.com).
// Nessun invio e nessuna stampa partono da qui: si scaricano i file e basta.
import { h } from '../../core/ui.js';
import qrcode from '../../vendor/qrcode.js';
import { testa } from './_kp.js';
import * as L from '../../core/kartlab-lettura.js';
import * as RUR from './rollup-rent.js';

const A = 'assets/sagome/';
const FIELDS = [
  ['g', 'Fumetto'], ['b1', 'Riga 1', 'IL CRONOMETRO'], ['b2', 'Riga 2', 'TI DICE QUANTO.'], ['b3', 'Riga 3 (rossa)', 'IO TI DICO DOVE.', 1],
  ['g', 'Titolo'], ['h1', 'Riga bianca', 'BASTA SCUSE.'], ['h2', 'Riga rossa', 'CACCIA IL DECIMO.', 1], ['h3', 'Sottotitolo', 'NO MORE EXCUSES. HUNT THE TENTH.'],
  ['g', 'Invito accanto al QR'], ['c1', 'Riga 1', 'INQUADRA.'], ['c2', 'Riga 2', 'SCEGLI.'], ['c3', 'Riga 3 (rossa)', 'CORRI.', 1], ['c4', 'Riga inglese', 'SCAN. CHOOSE. RACE.'],
  ['g', 'Piede'], ['f1', 'Motto · parte bianca', 'BE THE MASTER.'], ['f2', 'Motto · parte rossa', 'HUNT THE TENTH.', 1],
  ['n1', 'Nota · riga 1', 'Max è il personaggio di KartLab Pro'], ['n2', 'Nota · riga 2', 'kartlabpro.com'],
];
/* Banner pista 150 × 70 (BN-KLP di Grafica, ramo grafica/banner-pista-factory c6247ba, 09/12/2026): fondo bianco, logo del prodotto,
   titolo su due righe con la parola chiave colorata, riga inglese, pillole, QR a destra, cordolo e fascia sponsor nera.
   Factory resta bloccato: il logo KartLab Factory è una proposta non approvata («non usare il logo Factory finché non è approvato»). */
export const PRODOTTI = {
  pro: { t: 'KartLab Pro', logo: A + 'logo-pro-chiaro.svg', hLogo: 190, acc: '#E31B23', k: true,
    d: ['BASTA SCUSE.', 'CACCIA IL ', 'DECIMO.', 'No more excuses. Hunt the tenth.', 'Tempi sul giro', 'Analisi curva per curva', 'Setup e gomme', ''] },
  rental: { t: 'KartLab Rental', logo: A + 'logo-rental-chiaro.svg', hLogo: 174, acc: '#E31B23', k: true,
    d: ['CHI GIRA PIÙ FORTE?', '', 'DIMOSTRALO.', 'Who’s the fastest? Prove it.', 'Tempo giro per giro', 'Classifica della pista', 'Sfida gli amici', ''] },
  factory: { t: 'KartLab Factory', bloccato: 'Logo KartLab Factory in attesa dell’ok di Salvo' },
  keipaddock: { t: 'KeiPaddock', logo: 'assets/logo/logo-C-chiaro.svg', hLogo: 172, acc: '#0071E3', k: false,
    d: ['LA TUA GIORNATA', 'IN PISTA. ', 'PRENOTATA.', 'Your track day. Booked.', 'Noleggio', 'Privati', 'Gare ed eventi', 'Trasferta'] },
};
const CAMPI_P = [['g', 'Titolo'], ['p1', 'Riga 1'], ['p2a', 'Riga 2 · parte nera'], ['p2b', 'Riga 2 · parola colorata', 1], ['en', 'Riga in inglese'],
  ['g', 'Pillole (vuota = non c’è)'], ['q1', 'Pillola 1'], ['q2', 'Pillola 2'], ['q3', 'Pillola 3'], ['q4', 'Pillola 4']];
const campiPista = (prod) => CAMPI_P.map(f => f[0] === 'g' ? f : [prod + '.' + f[0], f[1], null, f[2]]);
const DEF = Object.fromEntries(FIELDS.filter(f => f[0] !== 'g').map(f => [f[0], f[2]]));
Object.entries(PRODOTTI).forEach(([k, P]) => { if (P.d) ['p1', 'p2a', 'p2b', 'en', 'q1', 'q2', 'q3', 'q4'].forEach((c, i) => { DEF[k + '.' + c] = P.d[i]; }); });
const SPDEF = () => [{ img: A + 'ak.png', name: 'AK informatica' }, { img: A + 'ov.png', name: 'Obiettivo Vista' }, { img: null, name: 'SPONSOR 3' }];
const C = { bg: '#0E1012', ink: '#F3F3F0', red: '#E31B23', grey: '#8A9399', rule: '#3A3F43', qr: '#0E1012' };
const FMT = {
  sagoma: { W: 1400, H: 3600, cm: [70, 180], t: 'Sagoma 70 × 180 cm', note: 'Proporzione 7:18 della v6.' },
  /* Roll-up KartLab Rental RU-RENT-01 (Grafica 09/12/2026, approvato da Salvo): sostituisce la Sagoma Max v6 allungata (13/12/2026). */
  rollup: { W: 1720, H: 4020, cm: [86, 201], misura: '85 × 200 cm (+5 mm di abbondanza per lato)', t: 'Roll-up 85 × 200 cm', ru: true,
    note: 'RU-RENT-01 di Grafica: fondo bianco, IT/EN, schermata vera del cronometro, tracciato approvato, QR e 3 sponsor. Cambiano solo pista, tracciato, QR e sponsor. QR di 30 cm con il centro a 134 cm da terra. PDF in RGB: la tipografia lo converte in CMYK.' },
  // Banner per la rete o il muretto della pista (Salvo, 09/12/2026 17:43: «oltre al roll up fai lo stesso con i banner»): stessa grafica, in orizzontale.
  pista: { W: 3020, H: 1420, cm: [151, 71], misura: '150 × 70 cm (+5 mm di abbondanza per lato)', t: 'Banner pista 150 × 70 cm', note: 'Il formato di Grafica (BN-KLP): 1510 × 710 mm con 5 mm di abbondanza, 45 mm per gli occhielli. PDF in RGB: la tipografia lo converte in CMYK.' },
  banner: { W: 3000, H: 1000, cm: [300, 100], t: 'Banner 300 × 100 cm', note: 'Orizzontale 3:1, per la rete o il muretto. Lascia 3 cm di bordo per gli occhielli: i testi restano dentro.', senza: ['b1', 'b2', 'b3', 'n1'] },
};
const KEY = 'kp-sagome-testi';
/* Roll-up: la pista scelta (nome breve, righe sopra il nome, pista KartLab per il tracciato approvato) */
const ruDa = (c) => { const [r1, r2] = RUR.righeDa(c && c.nome); return { circ: c && c.slug, pista: (c && c.pista_id) || null, breve: (c && (c.nome_breve || c.nome)) || '', nome: String((c && (c.nome_breve || c.nome)) || '').toUpperCase(), riga1: r1, riga2: r2 }; };
const TRISCINA = { slug: 'triscina', nome: 'Circuito Internazionale Triscina', nome_breve: 'Triscina', pista_id: 'circuito-internazionale-triscina-it', demo: 'triscina' };
const DEMO_PISTE = [TRISCINA, { slug: 'pergusa', nome: 'Kartodromo Gilles Villeneuve', nome_breve: 'Pergusa', pista_id: 'pergusa', demo: 'pergusa' },
  { slug: 'pista-nuova', nome: 'Pista in preparazione', nome_breve: 'Nuova', pista_id: null }];
const nuovoStato = (o = {}) => ({ fmt: 'sagoma', prod: 'pro', kind: 'p', slug: 'triscina', fonte: '', t: { ...DEF }, sp: SPDEF(), scala: '1.8', msg: '', ru: ruDa(TRISCINA), ...o });
const GENERALE = nuovoStato();
let st = GENERALE;   // l’editor attivo: ogni scheda di pista ha il suo stato
const IMG = {};
let pronto = null, KSVG = '', warn = {};

const carica = (src) => IMG[src] ? Promise.resolve(IMG[src]) : new Promise((ok, ko) => { const i = new Image(); i.onload = () => { IMG[src] = i; ok(i); }; i.onerror = ko; i.src = src; });
function prepara() {
  if (pronto) return pronto;
  if (!document.querySelector('style[data-sagome]')) {
    const s = document.createElement('style'); s.dataset.sagome = '';
    s.textContent = `@font-face{font-family:'BigS9';font-weight:400;font-display:block;src:url(assets/fonts/big-shoulders-display-latin-900-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'BigS9';font-weight:400;font-display:block;src:url(assets/fonts/big-shoulders-display-latin-ext-900-normal.woff2) format('woff2');unicode-range:U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Anton';font-weight:400;font-display:block;src:url(assets/fonts/anton-latin-400-normal.woff2) format('woff2')}
.sg{display:grid;grid-template-columns:minmax(300px,380px) minmax(0,1fr);gap:var(--s5);align-items:start}
.sg-ctrl{display:flex;flex-direction:column;gap:var(--s4)}
.sg-box{border:1px solid var(--line);border-radius:var(--r-panel);background:var(--surf);padding:var(--s4);display:flex;flex-direction:column;gap:var(--s3)}
.sg-box h2{font-size:15px;font-weight:600;margin:0}
.sg-seg{display:flex;gap:var(--s2);flex-wrap:wrap}.sg-seg .btn{flex:1 1 120px;height:var(--touch)}
.sg-g{font-size:13px;font-weight:600;margin:var(--s2) 0 0;color:var(--ink)}
.sg .campo input.r{border-left:3px solid #E31B23}
.sg-w{font-size:12px;color:var(--warn);min-height:0}
.sg-url{display:flex}.sg-url span{flex:none;display:flex;align-items:center;padding:0 10px;border:1px solid var(--line2);border-right:0;border-radius:var(--r-control) 0 0 var(--r-control);background:var(--alt);font-size:14px;color:var(--ink2)}
.sg-url input{flex:1;min-width:0;border-radius:0 var(--r-control) var(--r-control) 0!important}
.sg-sp{display:grid;grid-template-columns:88px minmax(0,1fr);gap:var(--s3);padding-top:var(--s3);border-top:1px solid var(--line)}
.sg-th{height:88px;border:1px dashed var(--line2);border-radius:var(--r-el);background:#0E1012;display:grid;place-items:center;cursor:pointer;padding:8px}
.sg-th img{max-width:100%;max-height:100%;object-fit:contain}.sg-th span{font-size:12px;color:#8A9399;text-align:center}
.sg-az{display:flex;gap:var(--s2);flex-wrap:wrap}.sg-az .btn{flex:1 1 110px;height:var(--touch)}
.sg-pv{position:sticky;top:var(--s4);display:flex;flex-direction:column;align-items:center;gap:var(--s2)}
.sg-pv img{max-height:calc(100vh - 140px);max-width:100%;width:auto;border-radius:6px;box-shadow:0 8px 30px rgba(0,0,0,.35);background:#000}
@media(max-width:900px){.sg{grid-template-columns:1fr}.sg-pv{position:static;order:-1}.sg-pv img{max-height:70vh}}`;
    document.head.append(s);
  }
  pronto = Promise.all([carica(A + 'logo-pro-chiaro.svg'), carica(A + 'logo-rental-chiaro.svg'), carica('assets/logo/logo-C-chiaro.svg'),
    document.fonts.load("171px 'BigS9'").catch(() => null), document.fonts.load('600 51px BarlowStampa').catch(() => null), carica(A + 'max.jpg'), carica(A + 'klp_light.png'), carica(A + 'k.svg'), carica(A + 'ak.png'), carica(A + 'ov.png'),
    fetch(A + 'k.svg').then(r => r.text()).then(t => { KSVG = t; }),
    document.fonts.load("100px 'Anton'").catch(() => null), document.fonts.load('400 26px BarlowStampa').catch(() => null)]);
  return pronto;
}

export const FONTI = [['', 'Nessuna (diretto)'], ['sagoma', 'Sagoma / roll-up'], ['promo', 'Banner / promo'], ['evento', 'Evento'], ['cassa', 'Cassa']];
export const FONTE_OK = /^(sagoma|cassa|promo|evento|condivisione|kart-[0-9]{1,3}|partner-[a-z0-9]{2,12}|kartlabber-[a-z0-9]{2,12})$/;   // stessa regola di kartlabpro.com e del database
const qrURL = () => `https://kartlabpro.com/${st.kind}/${st.slug.replace(/-+$/, '')}` + (st.kind === 'p' && FONTE_OK.test(st.fonte || '') ? '?f=' + st.fonte : '');
function qrM() { const q = qrcode(0, 'H'); q.addData(qrURL()); q.make(); return { n: q.getModuleCount(), dark: (r, c) => q.isDark(r, c) }; }

function fit(ctx, text, font, capH, maxW, id) {
  ctx.font = `100px ${font}`; const cap = ctx.measureText('H').actualBoundingBoxAscent || 72;
  let size = 100 * capH / cap; ctx.font = `${size}px ${font}`; const w = ctx.measureText(text).width;
  if (maxW && w > maxW) { size *= maxW / w; ctx.font = `${size}px ${font}`; if (id) warn[id] = true; return maxW; }
  return w;
}
function riga(ctx, text, x, base, capH, maxW, color, id, align = 'left', font = "'Anton'") {
  const w = fit(ctx, text, font, capH, maxW, id); ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, x, base); return w;
}
const rr = (ctx, x, y, w, hh, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, hh, r); };

function disegnaQR(ctx, x, y, size, conK = true) {
  const { n, dark } = qrM(), m = size / (n + 8);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, size, size);
  const kw = n * m * 0.23, kh = kw * 124 / 176.1, cx = x + size / 2, cy = y + size / 2, p = m * 0.6;
  ctx.fillStyle = C.qr;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!dark(r, c)) continue; const px = x + (c + 4) * m, py = y + (r + 4) * m;
    if (conK && px + m > cx - kw / 2 - p && px < cx + kw / 2 + p && py + m > cy - kh / 2 - p && py < cy + kh / 2 + p) continue;
    ctx.fillRect(Math.floor(px), Math.floor(py), Math.ceil(m) + 0.5, Math.ceil(m) + 0.5);
  }
  if (conK) ctx.drawImage(IMG[A + 'k.svg'], cx - kw / 2, cy - kh / 2, kw, kh);
  return n;
}

function disegna(ctx, s) {
  warn = {};
  if (st.fmt === 'banner') return disegnaBanner(ctx, s);
  if (st.fmt === 'pista') return disegnaPista(ctx, s);
  if (st.fmt === 'rollup') return disegnaRollup(ctx, s);
  const F = FMT[st.fmt], W = F.W, H = F.H, T = st.t;
  ctx.save(); ctx.scale(s, s); ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const ox = (W - 1400) / 2; ctx.drawImage(IMG[A + 'max.jpg'], ox, 0, 1400, 2320);
  const bx = ox + 885, by = 85, bw = 495, bh = 255;
  ctx.fillStyle = C.ink; rr(ctx, bx, by, bw, bh, 28); ctx.fill();
  ctx.fillStyle = '#121416'; ctx.beginPath(); ctx.moveTo(bx - 25, by + 180); ctx.lineTo(bx + 33, by + 147); ctx.lineTo(bx + 33, by + 215); ctx.closePath(); ctx.fill();
  riga(ctx, T.b1, bx + 47, by + 95, 50, bw - 80, '#121416', 'b1');
  riga(ctx, T.b2, bx + 47, by + 152, 50, bw - 80, '#121416', 'b2');
  riga(ctx, T.b3, bx + 47, by + 210, 50, bw - 80, C.red, 'b3');
  const P = 2320; ctx.fillStyle = C.bg; rr(ctx, 0, P, W, H - P, [22, 22, 0, 0]); ctx.fill();
  ctx.save(); rr(ctx, 0, P, W, 40, [22, 22, 0, 0]); ctx.clip();
  for (let i = 0; i * 87.5 < W; i++) { ctx.fillStyle = i % 2 ? C.ink : C.red; ctx.fillRect(i * 87.5, P, 88.1, 40); }
  ctx.restore();
  const L = 84, R = W - 80, CW = R - L, lg = IMG[A + 'klp_light.png'];
  ctx.drawImage(lg, L, 2414, 72 * lg.width / lg.height, 72);
  riga(ctx, T.h1, L, 2706, 136, CW, C.ink, 'h1');
  riga(ctx, T.h2, L, 2860, 138, CW, C.red, 'h2');
  riga(ctx, T.h3, L, 2922, 50, CW, C.grey, 'h3');
  ctx.fillStyle = '#FFFFFF'; rr(ctx, 80, 2970, 408, 408, 22); ctx.fill();
  const n = disegnaQR(ctx, 104, 2994, 360);
  const cx = 560, cm = R - cx;
  riga(ctx, T.c1, cx, 3106, 90, cm, C.ink, 'c1'); riga(ctx, T.c2, cx, 3204, 90, cm, C.ink, 'c2');
  riga(ctx, T.c3, cx, 3300, 90, cm, C.red, 'c3'); riga(ctx, T.c4, cx, 3356, 40, cm, C.grey, 'c4');
  ctx.fillStyle = C.rule; ctx.fillRect(80, 3392, R - 80, 4);
  const col = [80, 80 + (R - 80) / 3, 80 + 2 * (R - 80) / 3, R];
  ctx.fillRect(col[1] - 1, 3418, 2, 66); ctx.fillRect(col[2] - 1, 3418, 2, 66);
  st.sp.forEach((sp, i) => {
    const x0 = col[i] + 18, x1 = col[i + 1] - 18, w = x1 - x0, im = sp.img && IMG[sp.img];
    if (im) { const k = Math.min(w / im.width, 70 / im.height); ctx.drawImage(im, (x0 + x1) / 2 - im.width * k / 2, 3451 - im.height * k / 2, im.width * k, im.height * k); }
    else {
      ctx.strokeStyle = C.rule; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); rr(ctx, x0, 3414, w, 74, 8); ctx.stroke(); ctx.setLineDash([]);
      riga(ctx, (sp.name || 'SPONSOR').toUpperCase(), (x0 + x1) / 2, 3452, 26, w - 30, C.grey, null, 'center');
      riga(ctx, 'spazio sponsor · da definire', (x0 + x1) / 2, 3478, 11, w - 30, '#5E666C', null, 'center', 'BarlowStampa');
    }
  });
  const fw = riga(ctx, T.f1 + ' ', L, 3574, 60, CW * 0.62, C.ink, 'f1');
  riga(ctx, T.f2, L + fw, 3574, 60, CW * 0.62 - fw, C.red, 'f2');
  ctx.font = '400 26px BarlowStampa'; ctx.fillStyle = C.grey; ctx.textAlign = 'right'; ctx.fillText(T.n1, R, 3530); ctx.fillText(T.n2, R, 3566);
  ctx.restore();
  return n;
}

function disegnaPista(ctx, s) {
  const F = FMT.pista, W = F.W, H = F.H, P = PRODOTTI[st.prod] && PRODOTTI[st.prod].logo ? PRODOTTI[st.prod] : PRODOTTI.pro;
  const T = (c) => st.t[st.prod + '.' + c] ?? '';
  ctx.save(); ctx.scale(s, s); ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
  const lg = IMG[P.logo]; if (lg) ctx.drawImage(lg, 150, 136, P.hLogo * lg.width / lg.height, P.hLogo);
  const L = 150, CW = 2000, ink = C.bg;
  riga(ctx, T('p1'), L, 560, 171, CW, ink, 'p1', 'left', "'BigS9'");
  const a = T('p2a'), b = T('p2b');
  ctx.font = "100px 'BigS9'"; const cap = ctx.measureText('H').actualBoundingBoxAscent || 72;
  let size = 100 * 171 / cap; ctx.font = `${size}px 'BigS9'`;
  const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
  if (wa + wb > CW) { size *= CW / (wa + wb); ctx.font = `${size}px 'BigS9'`; warn['p2b'] = true; }
  ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.fillText(a, L, 760); ctx.fillStyle = P.acc; ctx.fillText(b, L + ctx.measureText(a).width, 760);
  ctx.font = '400 57px BarlowStampa'; ctx.fillStyle = '#6B7378'; ctx.fillText(T('en'), L, 856);
  let px = L; ctx.font = '600 51px BarlowStampa';
  ['q1', 'q2', 'q3', 'q4'].map(T).filter(t => t.trim()).forEach(t => {
    const w = ctx.measureText(t).width + 120; if (px + w > 2150) return;
    ctx.lineWidth = 5; ctx.strokeStyle = ink; rr(ctx, px, 946, w, 104, 52); ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.fillText(t, px + w / 2, 1016); ctx.textAlign = 'left'; px += w + 26;
  });
  const qx = 2200, qy = 183, qs = 721;
  ctx.fillStyle = '#FFFFFF'; rr(ctx, qx, qy, qs, qs, 57); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = ink; ctx.stroke();
  const n = disegnaQR(ctx, qx + 22, qy + 22, qs - 44, P.k);
  ctx.fillStyle = ink; ctx.fillRect(0, 1079, W, H - 1079);
  for (let x = -40; x < W; x += 200) { ctx.fillStyle = P.acc; ctx.beginPath(); ctx.moveTo(x + 28, 1079); ctx.lineTo(x + 143, 1079); ctx.lineTo(x + 115, 1111); ctx.lineTo(x, 1111); ctx.closePath(); ctx.fill(); }
  const sl = [[157, 1000], [1089, 1931], [2019, 2861]];
  st.sp.forEach((sp, i) => {
    const [x0, x1] = sl[i], w = x1 - x0, im = sp.img && IMG[sp.img];
    if (im) { const k = Math.min((w - 40) / im.width, 150 / im.height); ctx.drawImage(im, (x0 + x1) / 2 - im.width * k / 2, 1259 - im.height * k / 2, im.width * k, im.height * k); return; }
    ctx.strokeStyle = '#5E666C'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); rr(ctx, x0, 1164, w, 190, 12); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '600 50px BarlowStampa'; ctx.fillStyle = '#8A9399'; ctx.textAlign = 'center';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
    ctx.fillText((sp.name || 'SPONSOR ' + (i + 1)).toUpperCase(), (x0 + x1) / 2, 1277);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  });
  ctx.restore();
  return n;
}

/* ---------- roll-up RU-RENT-01: il modello di Grafica con i campi riempiti (rollup-rent.js) ---------- */
const TRAC = {};   // pista KartLab → Promise del tracciato approvato (o null)
function tracciato(pista) {
  if (!pista) return Promise.resolve(null);
  if (TRAC[pista]) return TRAC[pista];
  const demo = L.stato() !== 'pronta';
  return (TRAC[pista] = (demo ? (async () => {   // dimostrativo: le copie della versione approvata usate dal portale
    const d = DEMO_PISTE.find(p => p.pista_id === pista); if (!d || !d.demo) return null;
    if (d.demo === 'triscina') return { c: (await import('../../dati/portale-demo.js')).TRACCIATO_TRISCINA };
    return { c: (await import('../../dati/pergusa-demo.js')).TRACCIATO };
  })() : L.leggiTracciatoApprovato(pista).then(t => t && { c: t.dati.c, lat0: t.dati.lat0, lon0: t.dati.lon0, traguardo: t.traguardo }))
    .catch(() => { delete TRAC[pista]; return null; }));
}
let RUC = { chiave: '', img: null, n: 0, info: { ridotto: {}, senzaTracciato: false } };
async function preparaRU(S) {
  st = S;
  const url = qrURL(), sp = await Promise.all(S.sp.map(async x => ({ name: x.name, dati: x.img ? await RUR.datiImmagine(x.img).catch(() => null) : null })));
  const chiave = JSON.stringify([url, S.ru, sp.map(x => [x.name, x.dati && x.dati.length, x.dati && x.dati.slice(-40)])]);
  if (RUC.chiave === chiave && RUC.img) return RUC;
  const trac = await tracciato(S.ru.pista);
  st = S;
  const { n } = qrM();
  const r = await RUR.componi({ nome: S.ru.nome, riga1: S.ru.riga1, riga2: S.ru.riga2, tracciato: trac, qrSvg: svgQR(), url, sponsor: sp });
  const img = await RUR.immagine(r.svg);
  RUC = { chiave, img, n, info: { ridotto: r.ridotto, senzaTracciato: r.senzaTracciato } };
  return RUC;
}
function disegnaRollup(ctx, s) {
  const F = FMT.rollup;
  ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, F.W * s, F.H * s);
  if (RUC.img) ctx.drawImage(RUC.img, 0, 0, F.W * s, F.H * s);
  ctx.restore();
  Object.entries(RUC.info.ridotto || {}).forEach(([k, v]) => { if (v) warn['ru.' + k] = true; });
  return RUC.n;
}

function disegnaBanner(ctx, s) {
  const F = FMT.banner, W = F.W, H = F.H, T = st.t;
  ctx.save(); ctx.scale(s, s); ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(IMG[A + 'max.jpg'], 0, 0, 1400, 1300, 30, 0, 1077, 1000);           // Max dalla testa alla cintura, con il telefono
  const g = ctx.createLinearGradient(900, 0, 1110, 0); g.addColorStop(0, 'rgba(14,16,18,0)'); g.addColorStop(1, C.bg); ctx.fillStyle = g; ctx.fillRect(900, 0, 210, H);
  for (let i = 0; i * 87.5 < W; i++) { ctx.fillStyle = i % 2 ? C.ink : C.red; ctx.fillRect(i * 87.5, H - 40, 88.1, 40); }   // cordolo
  const L = 1150, CW = 2180 - L, lg = IMG[A + 'klp_light.png'];
  ctx.drawImage(lg, L, 90, 70 * lg.width / lg.height, 70);
  riga(ctx, T.h1, L, 370, 150, CW, C.ink, 'h1');
  riga(ctx, T.h2, L, 550, 150, CW, C.red, 'h2');
  riga(ctx, T.h3, L, 620, 44, CW, C.grey, 'h3');
  const sy = 670, sw = CW / 3;
  st.sp.forEach((sp, i) => {
    const x0 = L + i * sw + (i ? 14 : 0), x1 = L + (i + 1) * sw - 14, w = x1 - x0, im = sp.img && IMG[sp.img];
    if (im) { const k = Math.min(w / im.width, 80 / im.height); ctx.drawImage(im, (x0 + x1) / 2 - im.width * k / 2, sy + 45 - im.height * k / 2, im.width * k, im.height * k); }
    else { ctx.strokeStyle = C.rule; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); rr(ctx, x0, sy, w, 90, 8); ctx.stroke(); ctx.setLineDash([]);
      riga(ctx, (sp.name || 'SPONSOR').toUpperCase(), (x0 + x1) / 2, sy + 56, 24, w - 30, C.grey, null, 'center'); }
  });
  const fw = riga(ctx, T.f1 + ' ', L, 880, 62, CW * 0.8, C.ink, 'f1');
  riga(ctx, T.f2, L + fw, 880, 62, CW * 0.8 - fw, C.red, 'f2');
  const qx = 2290, qy = 90, qs = 560;
  ctx.fillStyle = '#FFFFFF'; rr(ctx, qx, qy, qs, qs, 22); ctx.fill();
  const n = disegnaQR(ctx, qx + 24, qy + 24, qs - 48);
  const iw = riga(ctx, T.c1 + ' ', qx, 730, 58, qs, C.ink, 'c1');
  riga(ctx, T.c2, qx + iw, 730, 58, Math.max(60, qs - iw), C.ink, 'c2');
  riga(ctx, T.c3, qx, 805, 58, qs, C.red, 'c3');
  riga(ctx, T.c4, qx, 850, 28, qs, C.grey, 'c4');
  ctx.font = '400 26px BarlowStampa'; ctx.fillStyle = C.grey; ctx.textAlign = 'left'; ctx.fillText(T.n2, qx, 900);
  ctx.restore();
  return n;
}

/* ---------- esportazione: file scaricati dal browser, niente esce da qui ---------- */
const nome = (ext) => st.fmt === 'rollup' ? `Roll-up KartLab Rental 85x200 · ${(st.ru.breve || st.ru.nome || st.slug || 'circuito').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.${ext}` : `Sagoma Max · ${{ rollup: 'Roll-up 85x200', banner: 'Banner 300x100', sagoma: 'Sagoma 70x180', pista: 'Banner pista 150x70 ' + (PRODOTTI[st.prod] || {}).t }[st.fmt]} · ${st.slug || 'circuito'}${st.fonte ? ' · ' + st.fonte : ''}.${ext}`;
function scarica(blob, file) { const u = URL.createObjectURL(blob), a = h('a', { href: u, download: file }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function tela() { const F = FMT[st.fmt], s = +st.scala, c = document.createElement('canvas'); c.width = Math.round(F.W * s); c.height = Math.round(F.H * s); disegna(c.getContext('2d'), s); return c; }
let jspdf = null;
const caricaPdf = () => jspdf || (jspdf = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = new URL('../../vendor/jspdf.umd.min.js', import.meta.url).href; s.onload = () => ok(window.jspdf); s.onerror = ko; document.head.append(s); }));
function svgQR() {
  const { n, dark } = qrM(), tot = n + 8, kw = n * 0.23, kh = kw * 124 / 176.1, c0 = tot / 2, p = 0.6; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!dark(r, c)) continue; const x = c + 4, y = r + 4;
    if (x + 1 > c0 - kw / 2 - p && x < c0 + kw / 2 + p && y + 1 > c0 - kh / 2 - p && y < c0 + kh / 2 + p) continue; d += `M${x} ${y}h1v1h-1z`;
  }
  const k = KSVG.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tot} ${tot}" shape-rendering="crispEdges"><rect width="${tot}" height="${tot}" fill="#FFFFFF"/><path d="${d}" fill="${C.qr}"/><svg x="${c0 - kw / 2}" y="${c0 - kh / 2}" width="${kw}" height="${kh}" viewBox="0 0 176.1 124.0" shape-rendering="geometricPrecision">${k}</svg></svg>`;
}

const memoria = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

/** Campi del formato: senza quelli che non usa e senza i titoli di gruppo rimasti vuoti (il banner non ha il fumetto). */
function campiDel(senza) {
  const out = [];
  FIELDS.forEach(f => { if (f[0] === 'g') out.push(f); else if (!senza.includes(f[0])) out.push(f); });
  return out.filter((f, i) => f[0] !== 'g' || (out[i + 1] && out[i + 1][0] !== 'g'));
}

/** Editor della grafica (sagoma, roll-up, banner) con il suo stato: la sezione generale e la scheda di ogni pista. */
function editor(S, opz) {
    const pv = h('img', { alt: 'Anteprima della grafica' }), meta = h('p', { class: 'piccolo' }), msg = h('p', { class: 'piccolo', role: 'status' }, S.msg);
  const nota = h('p', { class: 'piccolo' }, FMT[S.fmt].note), cv = document.createElement('canvas');
  const avvisi = {};
  let pend = 0;
  const avvisoTrac = h('p', { class: 'sg-w', role: 'status', 'data-avviso-tracciato': '' });
  let giro = 0;
  const aggiorna = () => { if (pend) return; pend = requestAnimationFrame(() => {
    pend = 0; st = S;
    const ora = () => {
      st = S;
      const F = FMT[S.fmt], s = F.ru ? 0.25 : 0.42; cv.width = Math.round(F.W * s); cv.height = Math.round(F.H * s);
      const n = disegna(cv.getContext('2d'), s); pv.src = cv.toDataURL('image/jpeg', 0.9);
      meta.textContent = `${F.misura || F.cm[0] + ' × ' + F.cm[1] + ' cm'} · QR ${n}×${n} moduli · ${qrURL()}`; nota.textContent = F.note;
      Object.entries(avvisi).forEach(([k, el]) => { el.textContent = warn[k] ? 'Testo lungo: rimpicciolito per restare nello spazio.' : ''; });
      avvisoTrac.textContent = F.ru && RUC.info.senzaTracciato ? 'Tracciato non approvato: il riquadro della pista resta vuoto finché il tracciato non è approvato in KartLab Pro.' : '';
    };
    if (!FMT[S.fmt].ru) return ora();
    const mio = ++giro;   // solo l'ultimo cambio arriva in anteprima
    preparaRU(S).then(() => { if (mio === giro) ora(); }, () => dire('Non riesco a preparare il roll-up: ricarica la pagina.'));
  }); };
  const dire = (t) => { S.msg = t; msg.textContent = t; };
  const seg = (voci, att, fn) => h('div', { class: 'sg-seg', role: 'group' }, voci.map(([v, t]) => h('button', { type: 'button', class: 'btn' + (att() === v ? ' pieno' : ''), 'aria-pressed': att() === v ? 'true' : 'false',
    onClick: (e) => { fn(v); [...e.currentTarget.parentNode.children].forEach(b => { const on = b === e.currentTarget; b.className = 'btn' + (on ? ' pieno' : ''); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); aggiorna(); } }, t)));

  const avvisoFonte = h('span', { class: 'sg-w' });
  const altra = h('input', { type: 'text', value: FONTI.some(f => f[0] === S.fonte) ? '' : S.fonte, hidden: FONTI.some(f => f[0] === S.fonte) ? true : null, placeholder: 'kart-12', autocomplete: 'off', 'aria-label': 'Altra fonte',
    onInput: (e) => { const v = e.target.value.toLowerCase().trim(); S.fonte = v; avvisoFonte.textContent = v && !FONTE_OK.test(v) ? 'Fonte non valida: il QR resta senza fonte (vale comunque per la pista).' : ''; aggiorna(); } });
  const pre = h('span', null, 'kartlabpro.com/' + S.kind + '/');
  const slug = h('input', { type: 'text', value: S.slug, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Indirizzo del circuito',
    onInput: (e) => { const v = e.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, ''); if (v !== e.target.value) e.target.value = v; S.slug = v; aggiorna(); },
    onChange: () => { const m = memoria()[S.slug]; if (!m) return; S.t = { ...DEF, ...m.t }; (m.sp || []).forEach((x, i) => { S.sp[i] = { name: x.name ?? S.sp[i].name, img: x.img }; if (x.img) carica(x.img).then(aggiorna).catch(() => null); }); dire('Caricati i testi salvati per «' + S.slug + '».'); disegnaTesti(); disegnaSp(); aggiorna(); } });

  const testi = h('div', { class: 'sg-box' }, h('h2', null, 'Testi'));
  const prodBox = h('div', { class: 'sg-box', 'data-prodotto': '' });
  const disegnaProd = () => {
    prodBox.hidden = S.fmt !== 'pista'; prodBox.style.display = prodBox.hidden ? 'none' : '';   // .sg-box è flex: hidden da solo non basta
    if (prodBox.hidden) { prodBox.replaceChildren(); return; }
    prodBox.replaceChildren(h('h2', null, 'Prodotto'),
      h('div', { class: 'sg-seg', role: 'group' }, Object.entries(PRODOTTI).map(([k, P]) => h('button', { type: 'button', class: 'btn' + (S.prod === k ? ' pieno' : ''),
        'aria-pressed': S.prod === k ? 'true' : 'false', 'data-prod': k, disabled: P.bloccato ? true : null, title: P.bloccato || null,
        onClick: () => { S.prod = k; disegnaProd(); disegnaTesti(); aggiorna(); } }, P.t))),
      h('p', { class: 'piccolo' }, 'Bozze di Grafica (BN-KLP, 09/12/2026): testi da confermare. Factory si sblocca quando il logo KartLab Factory è approvato.'));
  };
  const CAMPI_RU = [['g', 'Pista (gli altri testi del roll-up sono bloccati)'], ['ru.nome', 'Nome della pista (corpo massimo 110 mm)'], ['ru.riga1', 'Riga sopra il nome · italiano'], ['ru.riga2', 'Riga sopra il nome · inglese']];
  const valore = (k) => k.startsWith('ru.') ? S.ru[k.slice(3)] : S.t[k];
  const scrivi = (k, v) => { if (k.startsWith('ru.')) S.ru[k.slice(3)] = v; else S.t[k] = v; };
  const disegnaTesti = () => { const senza = FMT[S.fmt].senza || []; testi.replaceChildren(h('h2', null, 'Testi'), ...(S.fmt === 'pista' ? campiPista(S.prod) : S.fmt === 'rollup' ? CAMPI_RU : campiDel(senza)).map(f => {
    if (f[0] === 'g') return h('p', { class: 'sg-g' }, f[1]);
    const w = h('span', { class: 'sg-w' }); avvisi[f[0]] = w;
    return h('div', { class: 'campo' }, h('label', { for: 'sg-' + opz.id + '-' + f[0] }, f[1]),
      h('input', { id: 'sg-' + opz.id + '-' + f[0], class: f[3] ? 'r' : null, type: 'text', value: valore(f[0]) ?? '', autocomplete: 'off', onInput: (e) => { scrivi(f[0], e.target.value); aggiorna(); } }), w);
  })); };

  /* Roll-up: la pista sceglie nome, righe, tracciato approvato e QR (kartlabpro.com/p/<pista>); il QR resta modificabile sotto. */
  const pistaBox = h('div', { class: 'sg-box', 'data-pista-rollup': '' });
  let elencoPiste = null;
  const disegnaPistaRU = () => {
    const on = S.fmt === 'rollup'; pistaBox.style.display = on ? '' : 'none'; if (!on) { pistaBox.replaceChildren(); return; }
    const lista = elencoPiste || [];
    const sel = h('select', { id: 'sg-pista-' + opz.id, 'data-scegli-pista': '', onChange: (e) => {
      const c = lista.find(x => x.slug === e.target.value); if (!c) return;
      S.ru = ruDa(c); S.slug = c.slug; slug.value = c.slug; disegnaTesti(); aggiorna(); } },
      (lista.some(x => x.slug === S.ru.circ) ? [] : [h('option', { value: '', selected: true }, S.ru.breve || 'Scegli la pista')])
        .concat(lista.map(c => h('option', { value: c.slug, selected: c.slug === S.ru.circ ? true : null }, (c.nome_breve || c.nome) + (c.pista_id ? '' : ' · senza pista KartLab')))));
    pistaBox.replaceChildren(h('h2', null, 'Pista'),
      h('div', { class: 'campo' }, h('label', { for: 'sg-pista-' + opz.id }, 'Circuito'), sel),
      avvisoTrac,
      h('p', { class: 'piccolo' }, 'Il disegno viene solo dalla versione APPROVATA del tracciato in KartLab Pro, orientato a nord. ' + (L.stato() === 'pronta' ? '' : 'Anteprima: piste dimostrative.')));
  };
  const caricaPiste = () => {
    if (elencoPiste) return;
    const p = L.stato() === 'pronta' ? L.leggiTabella('comune.circuiti', 'slug,nome,nome_breve,stato,pista_id', 'nome.asc').then(r => (r || []).filter(c => c.stato !== 'eliminato')) : Promise.resolve(DEMO_PISTE);
    p.then(r => { elencoPiste = r; disegnaPistaRU(); }, () => { elencoPiste = []; disegnaPistaRU(); });
  };

  const spons = h('div', { class: 'sg-box' });
  const disegnaSp = () => {
    const file = h('input', { type: 'file', accept: 'image/png,image/svg+xml,image/jpeg,image/webp', hidden: true });
    let quale = 0;
    file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return;
      const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
      try { await carica(url); S.sp[quale].img = url; dire('Logo dello spazio ' + (quale + 1) + ' sostituito.'); } catch { dire('Immagine non leggibile: usa PNG, SVG o JPG.'); }
      disegnaSp(); aggiorna(); });
    const scegli = (i) => { quale = i; file.value = ''; file.click(); };
    spons.replaceChildren(h('h2', null, 'Sponsor'),
      h('p', { class: 'piccolo' }, 'AK informatica e Obiettivo Vista sono sponsor potenziali: lascia il segnaposto finché l’accordo non è firmato. Tocca un riquadro per sostituire il logo: PNG o SVG con sfondo trasparente, chiaro su scuro.'),
      ...S.sp.map((s, i) => h('div', { class: 'sg-sp' },
        h('div', { class: 'sg-th', role: 'button', tabindex: '0', 'aria-label': 'Sostituisci il logo dello spazio ' + (i + 1), onClick: () => scegli(i), onKeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scegli(i); } } },
          s.img ? h('img', { src: s.img, alt: '' }) : h('span', null, 'nessun logo')),
        h('div', { class: 'sg-ctrl', stile: 'gap:8px' },
          h('div', { class: 'campo' }, h('label', { for: 'sg-sp' + i }, 'Spazio ' + (i + 1) + ' · nome'), h('input', { id: 'sg-sp' + i, type: 'text', value: s.name, onInput: (e) => { s.name = e.target.value; aggiorna(); } })),
          h('div', { class: 'sg-az' }, h('button', { type: 'button', class: 'btn', onClick: () => scegli(i) }, s.img ? 'Sostituisci logo' : 'Carica logo'),
            s.img ? h('button', { type: 'button', class: 'btn', onClick: () => { s.img = null; disegnaSp(); aggiorna(); } }, 'Togli') : null)))),
      file);
  };

  const esporta = h('div', { class: 'sg-box' }, h('h2', null, 'Scarica'),
    h('div', { class: 'campo' }, h('label', { for: 'sg-scala' }, 'Risoluzione'),
      h('select', { id: 'sg-scala', onChange: (e) => { S.scala = e.target.value; } }, [['1', '1× · 1400 × 3600 px (prova)'], ['1.8', '1,8× · stampa, va anche su iPad'], ['2.5', '2,5× · stampa grande, solo computer']]
        .map(([v, t]) => h('option', { value: v, selected: S.scala === v ? true : null }, t)))),
    h('div', { class: 'sg-az' },
      h('button', { type: 'button', class: 'btn pieno', 'data-scarica': 'png', onClick: async () => { st = S; dire('Preparo il PNG…'); try { if (FMT[S.fmt].ru) await preparaRU(S); st = S; tela().toBlob(b => { if (!b) return dire('Risoluzione troppo alta per questo dispositivo: prova 1,8×.'); scarica(b, nome('png')); dire('Scaricato: ' + nome('png')); }, 'image/png'); } catch { dire('Risoluzione troppo alta per questo dispositivo: prova 1,8×.'); } } }, 'PNG'),
      h('button', { type: 'button', class: 'btn pieno', 'data-scarica': 'pdf', onClick: async () => { st = S; dire('Preparo il PDF…'); try { if (FMT[S.fmt].ru) await preparaRU(S); st = S; const J = await caricaPdf(), F = FMT[S.fmt], c = tela();
        const pdf = new J.jsPDF({ orientation: F.cm[0] > F.cm[1] ? 'landscape' : 'portrait', unit: 'mm', format: [F.cm[0] * 10, F.cm[1] * 10], compress: true });
        pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, F.cm[0] * 10, F.cm[1] * 10); pdf.setProperties({ title: nome('pdf').slice(0, -4), subject: qrURL() });
        scarica(pdf.output('blob'), nome('pdf')); dire('Scaricato: ' + nome('pdf')); } catch { dire('PDF non riuscito: prova una risoluzione più bassa.'); } } }, 'PDF in scala reale'),
      h('button', { type: 'button', class: 'btn', onClick: () => { st = S; scarica(new Blob([svgQR()], { type: 'image/svg+xml' }), `QR · ${S.slug} · K 23% · vettoriale.svg`); dire('Scaricato il QR vettoriale.'); } }, 'QR vettoriale (SVG)')),
    h('div', { class: 'sg-az' },
      h('button', { type: 'button', class: 'btn', onClick: () => { try { const m = memoria(); m[S.slug] = { t: S.t, sp: S.sp.map(s => ({ name: s.name, img: s.img })) }; localStorage.setItem(KEY, JSON.stringify(m)); dire('Testi e loghi salvati per «' + S.slug + '» in questo browser.'); } catch { dire('Salvataggio non riuscito: i loghi caricati potrebbero essere troppo pesanti.'); } } }, 'Salva per questo circuito'),
      h('button', { type: 'button', class: 'btn', onClick: () => { S.t = { ...DEF }; S.sp = SPDEF(); disegnaTesti(); disegnaSp(); aggiorna(); dire('Testi e loghi della v6 ripristinati.'); } }, 'Ripristina v6')),
    msg);

  disegnaTesti(); disegnaSp(); disegnaProd(); disegnaPistaRU(); caricaPiste();
  const corpo = h('div', { class: 'sg' },
    h('div', { class: 'sg-ctrl' },
      h('div', { class: 'sg-box' }, h('h2', null, 'Formato'), seg(opz.formati.map(f => [f, FMT[f].t]), () => S.fmt, v => { S.fmt = v; disegnaTesti(); disegnaProd(); disegnaPistaRU(); }), nota),
      prodBox, pistaBox,
      h('div', { class: 'sg-box' }, h('h2', null, 'QR del circuito'),
        seg([['p', 'Pista /p/'], ['c', 'Campionato /c/']], () => S.kind, v => { S.kind = v; pre.textContent = 'kartlabpro.com/' + v + '/'; }),
        h('div', { class: 'campo' }, h('label', null, 'Indirizzo (solo la parte finale)'), h('div', { class: 'sg-url' }, pre, slug)),
        h('div', { class: 'campo' }, h('label', { for: 'sg-fonte-' + opz.id }, 'Fonte del QR (si vede nella resa della pista)'),
          h('select', { id: 'sg-fonte-' + opz.id, onChange: (e) => { S.fonte = e.target.value === '*' ? (altra.value || '') : e.target.value; altra.hidden = e.target.value !== '*'; aggiorna(); } },
            FONTI.concat([['*', 'Altra (kart-12, partner-…)']]).map(([v, t]) => h('option', { value: v, selected: (FONTI.some(f => f[0] === S.fonte) ? S.fonte === v : v === '*') ? true : null }, t))), altra, avvisoFonte),
        h('p', { class: 'piccolo' }, 'Livello H, moduli #0E1012 su bianco, zona di rispetto 4 moduli, K ufficiale al 23%. Il dominio è bloccato su kartlabpro.com.')),
      testi, spons, esporta),
    h('div', { class: 'sg-pv' }, pv, meta));
  prepara().then(aggiorna).catch(() => dire('Non riesco a caricare le immagini della sagoma: ricarica la pagina.'));
  return corpo;
}

const PISTE = {};
/** Scheda della pista (Oggi › KeiPaddock): roll-up e banner con il QR della pista, testi e QR modificabili (Salvo, 09/12/2026 17:43). */
export function graficaPista(slug, nomePista, circuito) {
  const S = PISTE[slug] || (PISTE[slug] = nuovoStato({ fmt: 'pista', slug, fonte: 'promo', sp: [1, 2, 3].map(i => ({ img: null, name: 'SPONSOR ' + i })),
    ru: ruDa(circuito || { slug, nome: nomePista, nome_breve: nomePista, pista_id: null }) }));   // sponsor: segnaposto finché gli accordi non sono firmati
  return h('div', { class: 'kp-grafica', 'data-grafica': slug }, editor(S, { id: slug, formati: ['pista', 'rollup', 'banner'] }));
}

export default {
  id: 'sagome', titolo: 'Sagome e roll-up', icona: 'M7 3h10v18H7zM10 7h4M10 17h4M12 10v4', gruppo: 'Comunicazione',
  render() {
    return h('div', { class: 'kp' },
      testa('Comunicazione · grafica per le piste', 'Sagome, roll-up e banner', 'Impaginazione bloccata: Sagoma Max v6 per sagoma e banner 300 × 100, roll-up KartLab Rental RU-RENT-01 per il roll-up 85 × 200 (cambiano pista, tracciato approvato, QR e sponsor). Cambiano solo testi, loghi sponsor e QR del circuito. I file si scaricano; stampa e invio restano fuori da qui. Ogni pista ha la sua grafica anche nella sua scheda (Oggi › KeiPaddock).'),
      editor(GENERALE, { id: 'generale', formati: ['pista', 'sagoma', 'rollup', 'banner'] }));
  },
};
