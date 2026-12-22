// KPD-PACCHETTO-11/12 blocco 1 · Le nuove prenotazioni risaltano, le annullate non spariscono mai.
// NUOVA: arrivata dal portale o dall'app e non ancora aperta o confermata dalla pista (vista_il null, migrazione 20261211110000).
// Avvisi del browser: notifica e suono (disattivabili) quando arriva una prenotazione nuova o un annullamento dal portale.
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { apriPrenotazione } from './viste/dettaglio.js';

export const ANNULLATE = ['Cancellata', 'Rifiutata'];
export const eAnnullata = (b) => ANNULLATE.includes(b.stato);
export const eNuova = (b) => b.vista_il === null && !eAnnullata(b);
export const parolaStato = (b) => (b.stato === 'Cancellata' ? 'Annullata' : b.stato);
const ora = (iso) => { if (!iso) return null; const d = new Date(iso); return d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }) + ' ' + d.toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }); };
/** «Annullata dal cliente il 11/12/2026 07:16 · Annullata dal cliente» — chi, quando e perché. */
export function testoAnnullata(b) {
  if (!eAnnullata(b)) return null;
  const chi = b.annullata_da ? (b.annullata_da === 'Cliente' ? 'dal cliente' : 'da ' + b.annullata_da) : null, quando = ora(b.annullata_il);
  return [(b.stato === 'Rifiutata' ? 'Rifiutata' : 'Annullata') + (chi ? ' ' + chi : '') + (quando ? ' il ' + quando : ''), b.motivo || 'motivo non indicato'].join(' · ');
}
/** Minuti in attesa di conferma dalla creazione. */
export const minutiInAttesa = (b) => (b.stato === 'In attesa' && b.creata ? Math.max(0, Math.round((Date.now() - new Date(b.creata).getTime()) / 60000)) : 0);
export const nuoveDi = (sede, oggi) => sede.prenotazioni.filter(b => eNuova(b) && b.data >= oggi).sort((a, b) => (a.data + a.ora).localeCompare(b.data + b.ora));

/** Blocco «Nuove» in cima a Pista e Prenotazioni. */
export function bloccoNuove(c, quali = () => true) {
  const sede = c.dati.sede, l = nuoveDi(sede, c.F.oggi()).filter(quali);
  if (!l.length) return null;
  return h('section', { class: 'sez nuove', 'data-nuove': l.length, role: 'region', 'aria-label': 'Prenotazioni nuove' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, l.length === 1 ? '1 prenotazione nuova' : l.length + ' prenotazioni nuove'), h('span', { class: 'piccolo' }, 'restano qui finché non le apri o le confermi')),
    h('div', { class: 'colonna' }, l.map(b => h('button', { class: 'riga nuova', 'data-nuova': b.id, onClick: () => apri(c, b) },
      h('span', { class: 'badge-nuova' }, 'NUOVA'),
      h('span', { class: 'c' }, h('span', { class: 'tt' }, M.dataBreve(b.data) + ' · ' + b.ora + ' · ' + c.F.nomeCliente(sede, b)),
        h('span', { class: 'st' }, b.piloti + (b.piloti === 1 ? ' pilota · ' : ' piloti · ') + ((M.servizio(sede, b.servizio) || {}).nome || '') + ' · ' + b.stato))))));
}
export function apri(c, b) {
  if (eNuova(b) && c.F.segnaVista) { c.F.segnaVista(c.pid, b.id); c.ridisegna(); }   // contatore e «NUOVA» spariscono subito
  apriPrenotazione(c, b.id);
}
/** Annullate delle ultime 24 ore che riguardano oggi o i prossimi giorni: in «Prossimo in pista» come ANNULLATA. */
export function annullateRecenti(sede, oggi) {
  const da = Date.now() - 24 * 3600 * 1000;
  return sede.prenotazioni.filter(b => b.stato === 'Cancellata' && b.data >= oggi && (b.annullata_il ? new Date(b.annullata_il).getTime() >= da : b.data === oggi))
    .sort((a, b) => (a.data + a.ora).localeCompare(b.data + b.ora));
}

// ---------- notifiche del browser e suono (disattivabili; la scelta resta su questo dispositivo)
const CHIAVE = 'kp-avvisi-prenotazioni';
export const avvisiAttivi = () => { try { return localStorage.getItem(CHIAVE) !== 'no'; } catch { return true; } };
export function interruttoreAvvisi(c) {
  const on = avvisiAttivi();
  return h('button', { class: 'btn', id: 'avvisi-interruttore', 'aria-pressed': on ? 'true' : 'false', onClick: () => {
    try { localStorage.setItem(CHIAVE, on ? 'no' : 'si'); } catch { /* scelta non salvata */ }
    if (!on && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    c.ridisegna(); } }, on ? 'Avvisi con suono: attivi' : 'Avvisi con suono: spenti');
}
function suono() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination);
    o.frequency.value = 880; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.3, a.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.6);
    o.start(); o.stop(a.currentTime + 0.65); } catch { /* audio non disponibile */ }
}
const visti = new Map();   // circuito → { nuove: Set, annullate: Set }
/** Confronta la sede con l'ultima vista: avvisa per le prenotazioni nuove e per gli annullamenti arrivati dal portale. Restituisce gli avvisi (per le prove). */
export function controllaNovita(pid, sede, nome) {
  const ora = { nuove: new Set(sede.prenotazioni.filter(eNuova).map(b => b.id)), annullate: new Set(sede.prenotazioni.filter(b => b.stato === 'Cancellata' && b.annullata_da === 'Cliente').map(b => b.id)) };
  const prima = visti.get(pid); visti.set(pid, ora);
  if (!prima) return [];
  const out = [...ora.nuove].filter(x => !prima.nuove.has(x)).map(id => ({ tipo: 'nuova', id }))
    .concat([...ora.annullate].filter(x => !prima.annullate.has(x)).map(id => ({ tipo: 'annullata', id })));
  if (out.length && avvisiAttivi()) {
    suono();
    const testo = out.map(x => { const b = sede.prenotazioni.find(y => y.id === x.id); return (x.tipo === 'nuova' ? 'Nuova prenotazione' : 'Annullata dal cliente') + ' · ' + M.dataBreve(b.data) + ' ' + b.ora; }).join('\n');
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('KeiPaddock · ' + (nome || 'Manager'), { body: testo, tag: 'kp-' + pid }); } catch { /* notifiche non disponibili */ }
  }
  window.__kpAvvisi = (window.__kpAvvisi || []).concat(out);
  return out;
}
