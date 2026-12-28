// MIGRA-BOX-01 · Fase C (Salvo, 10/12/2026 10:05: «fai b e c»): le piste nella Dashboard con gli STESSI moduli del Box di kartlabpro.com.
// I file in js/box/ sono copie senza modifiche di karting-lab-sicilia (strumenti/porta-box-piste.sh, origine in js/box/ORIGINE.txt):
// Tracciati (editor sulla foto satellitare, bozze, versioni, ripristino, KTR), Nuova pista, Piste segnalate e motore delle piste.
// Qui c'è solo l'adattatore: il client Supabase del Box (window.KBOXDB, window.sb) creato con l'accesso già fatto alla Dashboard
// (stesso progetto, stessi account: nessun secondo accesso), e Leaflet e supabase-js serviti dalla Dashboard (niente CDN).
// La protezione vera resta nel database: le funzioni e le tabelle del Box rispondono solo agli amministratori di KartLab Pro.
import { h } from '../../core/ui.js';
import { CONFIG } from '../../config.js';
import * as RM from '../../core/remoto.js';

const FILE = ['js/vendor/leaflet/leaflet.js', 'js/vendor/supabase.js', 'js/box/ktr.js', 'js/box/admin-motore.js', 'js/box/admin-nuova-pista.js', 'js/box/admin-piste-coda.js', 'js/box/admin-tracciati.js'];
const MONTA = { nuovapista: 'nuovaPistaBox', tracciati: 'tracciatiBox', pistecoda: 'pisteCodaBox' };
// Alla pubblicazione js/ cambia nome (js-v…): l'indirizzo si ricava da questo file, mai dalla pagina
const indirizzo = (f) => new URL('../../../' + f, import.meta.url).href;
let pronti = null;

function script(src) {
  return new Promise((ok, ko) => { if (document.querySelector('script[data-box="' + src + '"]')) return ok();
    const s = document.createElement('script'); s.src = indirizzo(src); s.dataset.box = src; s.onload = ok; s.onerror = () => ko(new Error('File non caricato: ' + src)); document.head.append(s); });
}
function stile() {
  if (document.querySelector('link[data-box-css]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = indirizzo('js/vendor/leaflet/leaflet.css'); l.dataset.boxCss = ''; document.head.append(l);
}
/** Prepara una sola volta Leaflet, supabase-js, il client del Box e i moduli. */
export function prepara() {
  if (pronti) return pronti;
  pronti = (async () => {
    const s = RM.sessioneAttiva();
    if (!s || !s.utente) throw new Error('Serve l’accesso alla Dashboard con i dati veri');
    stile();
    for (const f of FILE.slice(0, 2)) await script(f);
    const sb = window.supabase.createClient(CONFIG.supabase.url, CONFIG.supabase.chiave, { accessToken: () => RM.tokenFresco() });
    window.sb = sb;
    window.KBOXDB = () => sb.schema('karting');
    window.KBOXUSER = () => ({ id: s.utente.id, email: s.utente.email });
    for (const f of FILE.slice(2)) await script(f);
    return true;
  })();
  pronti.catch(() => { pronti = null; });
  return pronti;
}

/** Monta il modulo del Box per una voce delle piste dentro la Dashboard. */
const montati = {};   // la Dashboard ridisegna spesso: per ogni voce c'è un solo elemento, che si sposta nella pagina con la sua mappa e il suo stato
const attaccato = (el) => new Promise(ok => { let n = 0; const giro = () => (el.isConnected || ++n > 600 ? ok(el.isConnected) : requestAnimationFrame(giro)); giro(); });
export function voceBox(id, c) {
  if (montati[id]) return montati[id];
  const box = h('div', { class: 'kp-boxmod', 'data-boxmod': id }, h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico…'));
  if (CONFIG.modo !== 'reale') { box.replaceChildren(h('p', { class: 'nota-ruolo' }, 'Si usa con i dati veri, su dashboard.keipaddock.com: è lo stesso strumento del Box di KartLab Pro.')); return box; }
  montati[id] = box;
  prepara().then(async () => {
    const f = window[MONTA[id]];
    if (typeof f !== 'function') throw new Error('Modulo delle piste non disponibile');
    if (!await attaccato(box)) { delete montati[id]; return; }   // i moduli del Box cercano i loro elementi nella pagina
    box.replaceChildren(); box.dataset.pronto = '1'; f(box);
  }).catch(e => { delete montati[id]; box.replaceChildren(h('p', { class: 'avviso', role: 'alert' }, 'Le piste non si sono caricate: ' + e.message + '. ',
    h('button', { class: 'btn', type: 'button', onClick: () => c.ridisegna() }, 'Riprova'))); });
  return box;
}
export const VOCI_BOX = Object.keys(MONTA);
