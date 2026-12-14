// Giornata intera con il kart proprio (regola di Salvo: prove libere a mezza giornata o giornata intera).
// Il motore accetta una prenotazione solo dentro una fascia: la giornata intera sono DUE prenotazioni collegate,
// una nella prima fascia del giorno e una nella seconda, create insieme o per niente (stessa regola di keipaddock.invia_giornata).
// Il prezzo della giornata (listino del circuito: servizio.giornataIntera.prezzo) si divide a metà tra le due, centesimo in più sulla prima.
import * as M from './motore.js';

/** Le due fasce della giornata intera: la prima e la seconda del giorno. Null se il giorno ne ha meno di due. */
export function fasceGiornata(sede, data) { const f = M.fasce(sede, data); return f.length >= 2 ? [f[0], f[1]] : null; }

/** Primo orario valido di ciascuna delle due fasce. { ok, ore: [a, b], motivo } */
export function verificaGiornata(sede, q) {
  const sv = M.servizio(sede, q.servizio);
  if (!sv || !sv.giornataIntera || !sv.giornataIntera.prezzo) return { ok: false, motivo: 'Giornata intera non prevista per questo servizio' };
  const ff = fasceGiornata(sede, q.data); if (!ff) return { ok: false, motivo: 'In questo giorno non ci sono due fasce: solo mezza giornata' };
  const ore = [];
  for (const f of ff) {
    let trovata = null, motivo = 'Completo';
    for (let m = M.min(f.da); m < M.min(f.a); m += M.passo(sede)) {
      if (q.dopo && m < M.min(q.dopo)) continue;
      const v = M.verifica(sede, { ...q, ora: M.hhmm(m), turni: 1 });
      if (v.ok) { trovata = M.hhmm(m); break; }
      if (motivo === 'Completo' && v.motivo !== 'Fuori dalla fascia oraria') motivo = v.motivo;   // il motivo più utile, non «fuori fascia» della coda
    }
    if (!trovata) return { ok: false, motivo: (f.nome || 'Fascia') + ': ' + motivo };
    ore.push(trovata);
  }
  return { ok: true, ore, fasce: ff };
}

/** Divisione del prezzo in due metà (centesimi interi). */
export function meta(prezzo) {
  if (!prezzo || prezzo.modo !== 'importo') return [prezzo, prezzo];
  const c = Math.round(prezzo.euro * 100), a = Math.ceil(c / 2), b = c - a;
  return [{ modo: 'importo', euro: a / 100 }, { modo: 'importo', euro: b / 100 }];
}
