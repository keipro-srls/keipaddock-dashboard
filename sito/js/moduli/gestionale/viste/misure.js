// Misure della sede dal motore unico (§3.4): un solo motore, rapporto partner nel gestionale e rapporto Direzione nell'Admin.
// Prima della data di attivazione non esistono dati KeiPaddock: il confronto restituisce null («dati insufficienti»), mai zero.
import * as M from '../../../core/motore.js';

export const VALIDA = (b) => M.VALIDE.includes(b.stato);
export function intervallo(oggi, periodo, attivazione) {
  const giorni = periodo === 'tutto' ? M.giorniTra(attivazione, oggi) + 1 : Number(periodo);
  const a = M.piuGiorni(oggi, -(giorni - 1));
  return { a: a < attivazione ? attivazione : a, b: oggi, giorni };
}
export function precedente(int, attivazione) {
  const b = M.piuGiorni(int.a, -1), a = M.piuGiorni(b, -(int.giorni - 1));
  return a < attivazione ? null : { a, b, giorni: int.giorni };
}
export const nel = (int, d) => d >= int.a && d <= int.b;

/** Primo servizio valido di ogni cliente nella sede: base per «nuovi clienti» (classe per evidenza). */
export function primeVisite(sede) {
  const prima = new Map();
  for (const b of sede.prenotazioni) if (b.cliente && VALIDA(b)) { const p = prima.get(b.cliente); if (!p || b.data < p.data) prima.set(b.cliente, b); }
  return prima;
}

export function misure(sede, int) {
  if (!int) return null;
  const pren = sede.prenotazioni.filter(b => nel(int, b.data));
  const valide = pren.filter(VALIDA);
  let capienza = 0, usato = 0;
  for (let d = int.a; d <= int.b; d = M.piuGiorni(d, 1)) {
    const celle = M.grigliaGiorno(sede, d).length;
    capienza += celle * sede.risorse.reduce((n, r) => n + r.limite, 0);
  }
  for (const b of valide) usato += b.piloti * M.celleTurno(sede, M.servizio(sede, b.servizio)) * b.turni;
  const prime = primeVisite(sede);
  const nuovi = [...prime.values()].filter(b => nel(int, b.data));
  const contatti = sede.contatti.filter(x => nel(int, x.data));
  const remote = valide.filter(b => !['cassa'].includes(b.provenienza.tecnica));
  const fb = sede.feedback.filter(f => nel(int, f.data));
  const prom = fb.filter(f => f.voto >= 9).length, detr = fb.filter(f => f.voto <= 6).length;
  const valoreNoto = valide.map(M.valore).filter(v => v !== null);
  return {
    prenotazioni: valide.length, cancellate: pren.filter(b => b.stato === 'Cancellata').length, mancate: pren.filter(b => b.stato === 'Mancata presentazione').length,
    piloti: valide.reduce((n, b) => n + b.piloti, 0), turni: valide.reduce((n, b) => n + M.turniVenduti(b), 0),
    occupazione: capienza ? Math.round(usato / capienza * 1000) / 10 : null,
    nuovi: nuovi.length, nuoviKeipro: nuovi.filter(b => M.attribuzione(sede, b) === 'keipro').length,
    lead: contatti.filter(x => x.esito !== 'Non interessato').length, contatti: contatti.length + remote.length,
    valore: valoreNoto.reduce((n, v) => n + v, 0), senzaValore: valide.length - valoreNoto.length,
    nps: fb.length >= 10 ? Math.round((prom - detr) / fb.length * 100) : null, risposte: fb.length, promotori: prom, detrattori: detr,
    valide,
  };
}
/** Serie giornaliera (o settimanale oltre 45 giorni) di una grandezza calcolata sulle prenotazioni valide. */
export function serie(sede, int, f, fonte = 'prenotazioni') {
  const sett = int.giorni > 45, punti = [];
  for (let d = int.a; d <= int.b; d = M.piuGiorni(d, sett ? 7 : 1)) {
    const fino = sett ? (M.piuGiorni(d, 6) > int.b ? int.b : M.piuGiorni(d, 6)) : d;
    const lista = fonte === 'contatti' ? sede.contatti.filter(x => x.data >= d && x.data <= fino) : sede.prenotazioni.filter(b => b.data >= d && b.data <= fino && VALIDA(b));
    punti.push({ et: d.slice(8, 10) + '/' + d.slice(5, 7), v: f(lista) });
  }
  return punti;
}
export const delta = (ora, prima) => prima === null || prima === undefined || ora === null || ora === undefined ? null : prima === 0 ? null : Math.round((ora - prima) / prima * 100);
