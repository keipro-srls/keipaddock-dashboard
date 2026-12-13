// KPD-MIGRA-01 parte 1 (11/12/2026): immagini dei circuiti pronte prima del caricamento.
// Qualsiasi foto (JPG, PNG, WebP, HEIC dell'iPhone dove il browser lo apre) diventa WebP (o JPG dove WebP non c'è),
// ridimensionata e ritagliata, sempre sotto il limite del bucket «circuiti» (5 MB). Anteprima subito, prima del caricamento.
// Il ritaglio è regolabile: si trascina la foto e si usa il cursore per lo zoom.

export const ACCETTA = 'image/*,.heic,.heif';
export const FORMATI = {
  copertina: { w: 1600, h: 900, nome: 'copertina' },     // 16:9, come la testata della pagina pubblica
  logo: { w: 512, h: 512, nome: 'logo' },                 // quadrato
  foto: { w: 1600, h: 0, nome: 'foto' },                  // libera: solo ridimensionata (lato lungo 1600)
};
const MAX_INGRESSO = 30 * 1048576;   // file scelto: fino a 30 MB (le foto dell'iPhone ne pesano 3-8)
const MAX_USCITA = 5242880;          // limite del bucket
const eHeic = (f) => /heic|heif/i.test(f.type || '') || /\.(heic|heif)$/i.test(f.name || '');

/** Messaggio chiaro se il file non va bene; null se si può provare ad aprirlo. */
export function controlla(file) {
  if (!file) return 'Nessun file scelto';
  if (file.size > MAX_INGRESSO) return 'Il file pesa ' + Math.round(file.size / 1048576) + ' MB: scegli una foto più leggera (fino a 30 MB)';
  if (!/^image\//.test(file.type || '') && !eHeic(file)) return 'Questo file non è una foto: scegli un JPG, PNG, WebP o una foto dell’iPhone';
  return null;
}

/** Apre il file come immagine (rispettando l'orientamento della foto). */
export async function apri(file) {
  const errore = controlla(file); if (errore) throw new Error(errore);
  try {
    if (typeof createImageBitmap === 'function') return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch { /* si prova con <img> */ }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    return img;
  } catch {
    throw new Error(eHeic(file)
      ? 'Questa foto è in formato HEIC e questo browser non la apre. Dall’iPhone va bene così; dal computer salvala come JPG (o su iPhone: Impostazioni › Fotocamera › Formati › «Più compatibile»)'
      : 'Il file non si apre come immagine: prova con un’altra foto');
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

const lato = (img) => ({ w: img.width || img.naturalWidth, h: img.height || img.naturalHeight });

/** Taglio di partenza: copre tutto il formato, centrato. */
export function taglioIniziale(img, formato) {
  const { w, h } = lato(img), f = FORMATI[formato];
  if (!f.h) return { x: 0, y: 0, w, h };
  const r = f.w / f.h;
  return w / h > r ? { x: (w - h * r) / 2, y: 0, w: h * r, h } : { x: 0, y: (h - w / r) / 2, w, h: w / r };
}

const blob = (c, tipo, q) => new Promise(ok => c.toBlob(ok, tipo, q));
/** Disegna il taglio nella misura del formato (mai ingrandito) e lo salva in WebP, o JPG/PNG dove WebP non c'è. */
export async function esporta(img, taglio, formato) {
  const f = FORMATI[formato];
  const scala = f.h ? Math.min(1, f.w / taglio.w) : Math.min(1, f.w / Math.max(taglio.w, taglio.h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(taglio.w * scala)); c.height = Math.max(1, Math.round(taglio.h * scala));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, taglio.x, taglio.y, taglio.w, taglio.h, 0, 0, c.width, c.height);
  let b = null;
  for (const q of [0.86, 0.75, 0.6]) {
    b = await blob(c, 'image/webp', q);
    if (!b || b.type !== 'image/webp') b = formato === 'logo' ? await blob(c, 'image/png') : await blob(c, 'image/jpeg', q);
    if (b && b.size <= MAX_USCITA) break;
  }
  if (!b) throw new Error('La foto non si è potuta preparare: riprova');
  if (b.size > MAX_USCITA) throw new Error('Anche ridotta la foto supera 5 MB: scegline un’altra');
  const est = b.type === 'image/webp' ? 'webp' : b.type === 'image/png' ? 'png' : 'jpg';
  return new File([b], f.nome + '.' + est, { type: b.type });
}

/**
 * Finestra di ritaglio: la foto si trascina col dito o col mouse, il cursore fa lo zoom.
 * Ritorna il taglio scelto, o null se si annulla.
 */
export function ritaglia(img, formato) {
  const f = FORMATI[formato];
  if (!f.h || typeof document === 'undefined') return Promise.resolve(taglioIniziale(img, formato));
  const { w: W, h: H } = lato(img), base = taglioIniziale(img, formato);
  return new Promise(risolvi => {
    const fondo = document.createElement('div');
    fondo.setAttribute('role', 'dialog'); fondo.setAttribute('aria-modal', 'true'); fondo.setAttribute('aria-label', 'Ritaglia ' + (formato === 'logo' ? 'il logo' : 'la foto'));
    fondo.setAttribute('data-ritaglio', formato);
    fondo.setAttribute('style', 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:16px');
    const larg = Math.min(560, (typeof innerWidth === 'number' ? innerWidth : 600) - 48), alt = Math.round(larg * f.h / f.w);
    const scheda = document.createElement('div');
    scheda.setAttribute('style', 'background:#fff;color:#1D1D1F;border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:14px;max-width:100%');
    const tit = document.createElement('p'); tit.setAttribute('style', 'margin:0;font-size:18px;font-weight:600');
    tit.textContent = formato === 'logo' ? 'Sposta e ingrandisci il logo' : 'Sposta e ingrandisci la foto';
    const c = document.createElement('canvas'); c.width = larg * 2; c.height = alt * 2;
    c.setAttribute('style', 'width:' + larg + 'px;height:' + alt + 'px;border-radius:' + (formato === 'logo' ? 18 : 14) + 'px;touch-action:none;cursor:grab;background:#F5F5F7');
    c.setAttribute('data-ritaglio-tela', '');
    const zoom = document.createElement('input'); zoom.type = 'range'; zoom.min = '1'; zoom.max = '4'; zoom.step = '0.01'; zoom.value = '1';
    zoom.setAttribute('aria-label', 'Zoom'); zoom.setAttribute('style', 'width:100%;min-height:36px');
    const riga = document.createElement('div'); riga.setAttribute('style', 'display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap');
    const bt = (t, pieno) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.setAttribute('style', 'min-height:52px;padding:0 24px;font-size:17px;border-radius:999px;border:0;cursor:pointer;' + (pieno ? 'background:#0071E3;color:#fff' : 'background:#E8E8ED;color:#1D1D1F')); return b; };
    const annulla = bt('Annulla'), usa = bt('Usa questa', true); usa.setAttribute('data-ritaglio-ok', '');
    riga.append(annulla, usa); scheda.append(tit, c, zoom, riga); fondo.append(scheda); document.body.append(fondo);
    const g = c.getContext('2d');
    // stato: centro del taglio e zoom (1 = taglio di partenza)
    let cx = base.x + base.w / 2, cy = base.y + base.h / 2, z = 1;
    const taglio = () => {
      const tw = base.w / z, th = base.h / z;
      cx = Math.min(Math.max(cx, tw / 2), W - tw / 2); cy = Math.min(Math.max(cy, th / 2), H - th / 2);
      return { x: cx - tw / 2, y: cy - th / 2, w: tw, h: th };
    };
    const disegna = () => { const t = taglio(); g.clearRect(0, 0, c.width, c.height); g.drawImage(img, t.x, t.y, t.w, t.h, 0, 0, c.width, c.height); };
    disegna();
    let presa = null;
    c.addEventListener('pointerdown', e => { presa = { x: e.clientX, y: e.clientY, cx, cy }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!presa) return; const t = taglio(), k = t.w / larg; cx = presa.cx - (e.clientX - presa.x) * k; cy = presa.cy - (e.clientY - presa.y) * k; disegna(); });
    c.addEventListener('pointerup', () => { presa = null; });
    c.addEventListener('wheel', e => { e.preventDefault(); z = Math.min(4, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); zoom.value = String(z); disegna(); }, { passive: false });
    zoom.addEventListener('input', () => { z = Number(zoom.value); disegna(); });
    const chiudi = (v) => { fondo.remove(); risolvi(v); };
    annulla.addEventListener('click', () => chiudi(null));
    usa.addEventListener('click', () => chiudi(taglio()));
    fondo.addEventListener('keydown', e => { if (e.key === 'Escape') chiudi(null); });
    usa.focus();
  });
}

/**
 * Dal file scelto al file pronto da caricare: apre, ritaglia (se chiesto), converte.
 * Ritorna { file, anteprima } (anteprima = indirizzo blob: da mostrare subito) oppure null se si annulla.
 */
export async function prepara(file, formato, { conRitaglio = true } = {}) {
  const img = await apri(file);
  const t = conRitaglio ? await ritaglia(img, formato) : taglioIniziale(img, formato);
  if (!t) return null;
  const pronto = await esporta(img, t, formato);
  if (img.close) try { img.close(); } catch { /* niente */ }
  return { file: pronto, anteprima: URL.createObjectURL(pronto) };
}
