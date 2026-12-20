// LIVELLI-01 (Salvo 17/12/2026): due livelli del Manager, Paddock e Paddock Live (Listino del 15/12/2026).
// Il livello lo decide la Direzione dalla Dashboard (Salvo 17/12 07:07), keipaddock.livello_pista / imposta_livello_pista.
// Le funzioni Live si vedono anche in Paddock, chiuse con il lucchetto e «Passa a Paddock Live» (scelta di Salvo).
// Livello mancante o non letto = Live chiuso (rifiuto predefinito); la protezione vera è nel database.
import { h, icona, ICONE } from './ui.js';

export const PIANI = { paddock: 'Paddock', paddock_live: 'Paddock Live' };
const chiesti = new Set();
const aperti = new Set();

/** Livello della pista: { piano, fonte, codice? } · null se non si legge · undefined in caricamento. */
export function livelloDi(c, pid = c.pid) {
  if (!c.F.livelloPista) return null;
  const l = c.F.livelloPista(c.sessione, pid);
  if (l === undefined && c.F.caricaLivello && !chiesti.has(pid)) {
    chiesti.add(pid);
    c.F.caricaLivello(pid).then(() => c.ridisegna(), () => c.ridisegna());
  }
  return l;
}
/** true solo con Paddock Live confermato dal database (o dai dati dimostrativi). */
export const liveDi = (c, pid) => { const l = livelloDi(c, pid); return !!l && l.piano === 'paddock_live'; };
export const dimentica = (pid) => chiesti.delete(pid);

/** Riquadro della funzione chiusa: lucchetto, cosa serve e «Passa a Paddock Live». */
export function chiusoLive(c, cosa, id) {
  const l = livelloDi(c);
  const aperto = aperti.has(id);
  return h('div', { class: 'live-chiuso', 'data-live-chiuso': id, stile: 'display:flex;flex-direction:column;gap:8px;border:1px dashed var(--line2);border-radius:16px;padding:12px 16px' },
    h('div', { stile: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' },
      icona(ICONE.lucchetto, 18, { spessore: '2' }),
      h('span', { stile: 'font-weight:600;flex:1 1 220px' }, cosa + ' · con Paddock Live'),
      l === undefined ? h('span', { class: 'piccolo', role: 'status' }, 'Verifico il livello…')
        : h('button', { type: 'button', class: 'btn', 'data-passa-live': id, 'aria-expanded': aperto ? 'true' : 'false',
          onClick: () => { aperto ? aperti.delete(id) : aperti.add(id); c.ridisegna(); } }, 'Passa a Paddock Live')),
    aperto ? h('p', { class: 'piccolo', stile: 'margin:0' },
      'Paddock Live: 99 € al mese + IVA, oppure 990 € l’anno + IVA. Comprende tempi in diretta, gare e campionati con il codice KeiBox, iscrizioni online, classifiche live e bandiere dal Manager. ',
      'Lo attiva KeiPRO: chiedilo al tuo referente KeiPRO.',
      l && l.piano ? ' Oggi la pista è ' + PIANI[l.piano] + '.' : ' Il livello della pista non è ancora impostato.') : null);
}

/** Etichetta del livello per la testata e per la scheda della pista. */
export function etichettaLivello(l) {
  if (l === undefined) return 'Verifico…';
  if (!l) return 'Non letto';
  if (!l.piano) return 'Da impostare';
  return PIANI[l.piano];
}
