// KeiPaddock · Sagome e roll-up (Salvo, 09/12/2026): la Sagoma Max v6 come base fissa per tutte le piste.
// Impaginazione bloccata; cambiano solo testi, loghi sponsor e QR del circuito (direttiva QR 27/11/2026:
// livello H, moduli #0E1012 su bianco, zona di rispetto 4 moduli, K ufficiale al 23%, solo indirizzi kartlabpro.com).
// Nessun invio e nessuna stampa partono da qui: si scaricano i file e basta.
import { h } from '../../core/ui.js';
import qrcode from '../../vendor/qrcode.js';
import { testa } from './_kp.js';

const A = 'assets/sagome/';
const FIELDS = [
  ['g', 'Fumetto'], ['b1', 'Riga 1', 'IL CRONOMETRO'], ['b2', 'Riga 2', 'TI DICE QUANTO.'], ['b3', 'Riga 3 (rossa)', 'IO TI DICO DOVE.', 1],
  ['g', 'Titolo'], ['h1', 'Riga bianca', 'BASTA SCUSE.'], ['h2', 'Riga rossa', 'CACCIA IL DECIMO.', 1], ['h3', 'Sottotitolo', 'NO MORE EXCUSES. HUNT THE TENTH.'],
  ['g', 'Invito accanto al QR'], ['c1', 'Riga 1', 'INQUADRA.'], ['c2', 'Riga 2', 'SCEGLI.'], ['c3', 'Riga 3 (rossa)', 'CORRI.', 1], ['c4', 'Riga inglese', 'SCAN. CHOOSE. RACE.'],
  ['g', 'Piede'], ['f1', 'Motto · parte bianca', 'BE THE MASTER.'], ['f2', 'Motto · parte rossa', 'HUNT THE TENTH.', 1],
  ['n1', 'Nota · riga 1', 'Max è il personaggio di KartLab Pro'], ['n2', 'Nota · riga 2', 'kartlabpro.com'],
];
const DEF = Object.fromEntries(FIELDS.filter(f => f[0] !== 'g').map(f => [f[0], f[2]]));
const SPDEF = () => [{ img: A + 'ak.png', name: 'AK informatica' }, { img: A + 'ov.png', name: 'Obiettivo Vista' }, { img: null, name: 'SPONSOR 3' }];
const C = { bg: '#0E1012', ink: '#F3F3F0', red: '#E31B23', grey: '#8A9399', rule: '#3A3F43', qr: '#0E1012' };
const FMT = {
  sagoma: { W: 1400, H: 3600, cm: [70, 180], t: 'Sagoma 70 × 180 cm', note: 'Proporzione 7:18 della v6.' },
  rollup: { W: Math.round(3600 * 85 / 192), H: 3750, cm: [85, 200], t: 'Roll-up 85 × 200 cm', note: 'Grafica sui 192 cm alti; gli ultimi 8 cm restano a tinta unita perché finiscono nella base.' },
};
const KEY = 'kp-sagome-testi';
const st = { fmt: 'sagoma', kind: 'p', slug: 'triscina', t: { ...DEF }, sp: SPDEF(), scala: '1.8', msg: '' };
const IMG = {};
let pronto = null, KSVG = '', warn = {};

const carica = (src) => IMG[src] ? Promise.resolve(IMG[src]) : new Promise((ok, ko) => { const i = new Image(); i.onload = () => { IMG[src] = i; ok(i); }; i.onerror = ko; i.src = src; });
function prepara() {
  if (pronto) return pronto;
  if (!document.querySelector('style[data-sagome]')) {
    const s = document.createElement('style'); s.dataset.sagome = '';
    s.textContent = `@font-face{font-family:'Anton';font-weight:400;font-display:block;src:url(assets/fonts/anton-latin-400-normal.woff2) format('woff2')}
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
  pronto = Promise.all([carica(A + 'max.jpg'), carica(A + 'klp_light.png'), carica(A + 'k.svg'), carica(A + 'ak.png'), carica(A + 'ov.png'),
    fetch(A + 'k.svg').then(r => r.text()).then(t => { KSVG = t; }),
    document.fonts.load("100px 'Anton'").catch(() => null), document.fonts.load('400 26px Barlow').catch(() => null)]);
  return pronto;
}

const qrURL = () => `https://kartlabpro.com/${st.kind}/${st.slug.replace(/-+$/, '')}`;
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

function disegnaQR(ctx, x, y, size) {
  const { n, dark } = qrM(), m = size / (n + 8);
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, size, size);
  const kw = n * m * 0.23, kh = kw * 124 / 176.1, cx = x + size / 2, cy = y + size / 2, p = m * 0.6;
  ctx.fillStyle = C.qr;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!dark(r, c)) continue; const px = x + (c + 4) * m, py = y + (r + 4) * m;
    if (px + m > cx - kw / 2 - p && px < cx + kw / 2 + p && py + m > cy - kh / 2 - p && py < cy + kh / 2 + p) continue;
    ctx.fillRect(Math.floor(px), Math.floor(py), Math.ceil(m) + 0.5, Math.ceil(m) + 0.5);
  }
  ctx.drawImage(IMG[A + 'k.svg'], cx - kw / 2, cy - kh / 2, kw, kh);
  return n;
}

function disegna(ctx, s) {
  warn = {};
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
      riga(ctx, 'spazio sponsor · da definire', (x0 + x1) / 2, 3478, 11, w - 30, '#5E666C', null, 'center', 'Barlow');
    }
  });
  const fw = riga(ctx, T.f1 + ' ', L, 3574, 60, CW * 0.62, C.ink, 'f1');
  riga(ctx, T.f2, L + fw, 3574, 60, CW * 0.62 - fw, C.red, 'f2');
  ctx.font = '400 26px Barlow'; ctx.fillStyle = C.grey; ctx.textAlign = 'right'; ctx.fillText(T.n1, R, 3530); ctx.fillText(T.n2, R, 3566);
  ctx.restore();
  return n;
}

/* ---------- esportazione: file scaricati dal browser, niente esce da qui ---------- */
const nome = (ext) => `Sagoma Max · ${st.fmt === 'rollup' ? 'Roll-up 85x200' : 'Sagoma 70x180'} · ${st.slug || 'circuito'}.${ext}`;
function scarica(blob, file) { const u = URL.createObjectURL(blob), a = h('a', { href: u, download: file }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function tela() { const F = FMT[st.fmt], s = +st.scala, c = document.createElement('canvas'); c.width = Math.round(F.W * s); c.height = Math.round(F.H * s); disegna(c.getContext('2d'), s); return c; }
let jspdf = null;
const caricaPdf = () => jspdf || (jspdf = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'js/vendor/jspdf.umd.min.js'; s.onload = () => ok(window.jspdf); s.onerror = ko; document.head.append(s); }));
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

export default {
  id: 'sagome', titolo: 'Sagome e roll-up', icona: 'M7 3h10v18H7zM10 7h4M10 17h4M12 10v4', gruppo: 'Comunicazione',
  render() {
    const pv = h('img', { alt: 'Anteprima della grafica' }), meta = h('p', { class: 'piccolo' }), msg = h('p', { class: 'piccolo', role: 'status' }, st.msg);
    const nota = h('p', { class: 'piccolo' }, FMT[st.fmt].note), cv = document.createElement('canvas');
    const avvisi = {};
    let pend = 0;
    const aggiorna = () => { if (pend) return; pend = requestAnimationFrame(() => {
      pend = 0;
      const F = FMT[st.fmt], s = 0.42; cv.width = Math.round(F.W * s); cv.height = Math.round(F.H * s);
      const n = disegna(cv.getContext('2d'), s); pv.src = cv.toDataURL('image/jpeg', 0.9);
      meta.textContent = `${F.cm[0]} × ${F.cm[1]} cm · QR ${n}×${n} moduli · ${qrURL()}`; nota.textContent = F.note;
      Object.entries(avvisi).forEach(([k, el]) => { el.textContent = warn[k] ? 'Testo lungo: rimpicciolito per restare nello spazio.' : ''; });
    }); };
    const dire = (t) => { st.msg = t; msg.textContent = t; };
    const seg = (voci, att, fn) => h('div', { class: 'sg-seg', role: 'group' }, voci.map(([v, t]) => h('button', { type: 'button', class: 'btn' + (att() === v ? ' pieno' : ''), 'aria-pressed': att() === v ? 'true' : 'false',
      onClick: (e) => { fn(v); [...e.currentTarget.parentNode.children].forEach(b => { const on = b === e.currentTarget; b.className = 'btn' + (on ? ' pieno' : ''); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); aggiorna(); } }, t)));

    const pre = h('span', null, 'kartlabpro.com/' + st.kind + '/');
    const slug = h('input', { type: 'text', value: st.slug, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Indirizzo del circuito',
      onInput: (e) => { const v = e.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, ''); if (v !== e.target.value) e.target.value = v; st.slug = v; aggiorna(); },
      onChange: () => { const m = memoria()[st.slug]; if (!m) return; st.t = { ...DEF, ...m.t }; (m.sp || []).forEach((x, i) => { st.sp[i] = { name: x.name ?? st.sp[i].name, img: x.img }; if (x.img) carica(x.img).then(aggiorna).catch(() => null); }); dire('Caricati i testi salvati per «' + st.slug + '».'); disegnaTesti(); disegnaSp(); aggiorna(); } });

    const testi = h('div', { class: 'sg-box' }, h('h2', null, 'Testi'));
    const disegnaTesti = () => { testi.replaceChildren(h('h2', null, 'Testi'), ...FIELDS.map(f => {
      if (f[0] === 'g') return h('p', { class: 'sg-g' }, f[1]);
      const w = h('span', { class: 'sg-w' }); avvisi[f[0]] = w;
      return h('div', { class: 'campo' }, h('label', { for: 'sg-' + f[0] }, f[1]),
        h('input', { id: 'sg-' + f[0], class: f[3] ? 'r' : null, type: 'text', value: st.t[f[0]], autocomplete: 'off', onInput: (e) => { st.t[f[0]] = e.target.value; aggiorna(); } }), w);
    })); };

    const spons = h('div', { class: 'sg-box' });
    const disegnaSp = () => {
      const file = h('input', { type: 'file', accept: 'image/png,image/svg+xml,image/jpeg,image/webp', hidden: true });
      let quale = 0;
      file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return;
        const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
        try { await carica(url); st.sp[quale].img = url; dire('Logo dello spazio ' + (quale + 1) + ' sostituito.'); } catch { dire('Immagine non leggibile: usa PNG, SVG o JPG.'); }
        disegnaSp(); aggiorna(); });
      const scegli = (i) => { quale = i; file.value = ''; file.click(); };
      spons.replaceChildren(h('h2', null, 'Sponsor'),
        h('p', { class: 'piccolo' }, 'AK informatica e Obiettivo Vista sono sponsor potenziali: lascia il segnaposto finché l’accordo non è firmato. Tocca un riquadro per sostituire il logo: PNG o SVG con sfondo trasparente, chiaro su scuro.'),
        ...st.sp.map((s, i) => h('div', { class: 'sg-sp' },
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
        h('select', { id: 'sg-scala', onChange: (e) => { st.scala = e.target.value; } }, [['1', '1× · 1400 × 3600 px (prova)'], ['1.8', '1,8× · stampa, va anche su iPad'], ['2.5', '2,5× · stampa grande, solo computer']]
          .map(([v, t]) => h('option', { value: v, selected: st.scala === v ? true : null }, t)))),
      h('div', { class: 'sg-az' },
        h('button', { type: 'button', class: 'btn pieno', onClick: () => { dire('Preparo il PNG…'); try { tela().toBlob(b => { if (!b) return dire('Risoluzione troppo alta per questo dispositivo: prova 1,8×.'); scarica(b, nome('png')); dire('Scaricato: ' + nome('png')); }, 'image/png'); } catch { dire('Risoluzione troppo alta per questo dispositivo: prova 1,8×.'); } } }, 'PNG'),
        h('button', { type: 'button', class: 'btn pieno', onClick: async () => { dire('Preparo il PDF…'); try { const J = await caricaPdf(), F = FMT[st.fmt], c = tela();
          const pdf = new J.jsPDF({ orientation: 'portrait', unit: 'mm', format: [F.cm[0] * 10, F.cm[1] * 10], compress: true });
          pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, F.cm[0] * 10, F.cm[1] * 10); pdf.setProperties({ title: nome('pdf').slice(0, -4), subject: qrURL() });
          scarica(pdf.output('blob'), nome('pdf')); dire('Scaricato: ' + nome('pdf')); } catch { dire('PDF non riuscito: prova una risoluzione più bassa.'); } } }, 'PDF in scala reale'),
        h('button', { type: 'button', class: 'btn', onClick: () => { scarica(new Blob([svgQR()], { type: 'image/svg+xml' }), `QR · ${st.slug} · K 23% · vettoriale.svg`); dire('Scaricato il QR vettoriale.'); } }, 'QR vettoriale (SVG)')),
      h('div', { class: 'sg-az' },
        h('button', { type: 'button', class: 'btn', onClick: () => { try { const m = memoria(); m[st.slug] = { t: st.t, sp: st.sp.map(s => ({ name: s.name, img: s.img })) }; localStorage.setItem(KEY, JSON.stringify(m)); dire('Testi e loghi salvati per «' + st.slug + '» in questo browser.'); } catch { dire('Salvataggio non riuscito: i loghi caricati potrebbero essere troppo pesanti.'); } } }, 'Salva per questo circuito'),
        h('button', { type: 'button', class: 'btn', onClick: () => { st.t = { ...DEF }; st.sp = SPDEF(); disegnaTesti(); disegnaSp(); aggiorna(); dire('Testi e loghi della v6 ripristinati.'); } }, 'Ripristina v6')),
      msg);

    disegnaTesti(); disegnaSp();
    const corpo = h('div', { class: 'sg' },
      h('div', { class: 'sg-ctrl' },
        h('div', { class: 'sg-box' }, h('h2', null, 'Formato'), seg([['sagoma', FMT.sagoma.t], ['rollup', FMT.rollup.t]], () => st.fmt, v => { st.fmt = v; }), nota),
        h('div', { class: 'sg-box' }, h('h2', null, 'QR del circuito'),
          seg([['p', 'Pista /p/'], ['c', 'Campionato /c/']], () => st.kind, v => { st.kind = v; pre.textContent = 'kartlabpro.com/' + v + '/'; }),
          h('div', { class: 'campo' }, h('label', null, 'Indirizzo (solo la parte finale)'), h('div', { class: 'sg-url' }, pre, slug)),
          h('p', { class: 'piccolo' }, 'Livello H, moduli #0E1012 su bianco, zona di rispetto 4 moduli, K ufficiale al 23%. Il dominio è bloccato su kartlabpro.com.')),
        testi, spons, esporta),
      h('div', { class: 'sg-pv' }, pv, meta));
    prepara().then(aggiorna).catch(() => dire('Non riesco a caricare le immagini della sagoma: ricarica la pagina.'));
    return h('div', { class: 'kp' },
      testa('Comunicazione · grafica per le piste', 'Sagome e roll-up', 'Impaginazione bloccata sulla Sagoma Max v6: cambiano solo testi, loghi sponsor e QR del circuito. I file si scaricano; stampa e invio restano fuori da qui.'),
      corpo);
  },
};
