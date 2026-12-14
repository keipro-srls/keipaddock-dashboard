// CONTRATTI-PADDOCKER-01 · dati dei contratti: con l'accesso vero chiama le funzioni del database (keipaddock.contratto_*,
// che ricontrollano tutto e decidono i permessi); senza, una copia dimostrativa in memoria con le stesse regole.
import * as L from './kartlab-lettura.js';
import * as RM from './remoto.js';
import { CONFIG } from '../config.js';
import { condizioniBase, condizioniComplete, controlla, codiceContratto, approvabile } from './contratto-paddocker.js';

// Sul sito vero sempre il database (mai i dati dimostrativi), come main.js con CONFIG.modo
export const reale = () => CONFIG.modo === 'reale';

// ───────── Demo (stesse regole delle funzioni del database)
const DEMO_PISTE = [{ id: 'demo-1', slug: 'triscina', nome: 'Circuito di esempio', stato: 'attivo' }, { id: 'demo-2', slug: 'pista-nuova', nome: 'Pista in preparazione', stato: 'bozza' }];
const D = { versioni: [{ versione: 0, valori: condizioniBase(), nota: 'Modello KP-ACC-2026 Rev. 0 del 13/12/2026', creato_il: '2026-12-13T11:00:00Z' }], contratti: [], contatore: {} };
const copia = (x) => JSON.parse(JSON.stringify(x));
const oggiRoma = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const ultima = () => D.versioni[D.versioni.length - 1];
const negato = () => { throw Object.assign(new Error('permesso negato'), { code: '42501' }); };
const conCond = (k) => { const v = D.versioni.find(x => x.versione === k.condizioni_versione).valori;
  return { ...copia(k), circuito: DEMO_PISTE.find(p => p.id === k.circuito_id), condizioni: copia(v), condizioni_complete: condizioniComplete(v) }; };
const demo = {
  async condizioni(s) {
    if (!['dir', 'adm'].includes(s.interno)) negato();
    const u = ultima();
    return { versione: u.versione, valori: copia(u.valori), nota: u.nota, creato_il: u.creato_il, completo: condizioniComplete(u.valori),
      versioni: D.versioni.slice().reverse().map(v => ({ versione: v.versione, nota: v.nota, creato_il: v.creato_il })) };
  },
  async salvaCondizioni(s, valori, nota) {
    if (s.interno !== 'dir') negato();
    if (!String(nota || '').trim()) return { ok: false, motivo: 'Scrivi che cosa cambia' };
    if (JSON.stringify(valori) === JSON.stringify(ultima().valori)) return { ok: false, motivo: 'Nessuna modifica' };
    const v = { versione: ultima().versione + 1, valori: copia(valori), nota: nota.trim(), creato_il: new Date().toISOString() };
    D.versioni.push(v); return { ok: true, versione: v.versione, completo: condizioniComplete(valori) };
  },
  async elenco(s, circuito) { if (!['dir', 'adm'].includes(s.interno)) negato(); return D.contratti.filter(k => !circuito || k.circuito_id === circuito).map(conCond); },
  async crea(s, circuito, q) {
    if (!['dir', 'adm'].includes(s.interno)) negato();
    const p = DEMO_PISTE.find(x => x.id === circuito); if (!p) return { ok: false, motivo: 'Scegli la pista' };
    const c = controlla(q, { triscina: p.slug === 'triscina' }); if (!c.ok) return { ok: false, motivo: Object.values(c.errori)[0] };
    const anno = +oggiRoma().slice(0, 4), n = D.contatore[anno] = (D.contatore[anno] || 0) + 1;
    const k = { id: 'k' + anno + n, codice: codiceContratto(anno, n), anno, numero: n, circuito_id: circuito, dati: c.dati, piano: c.dati.piano, quota: c.dati.quota,
      condizioni_versione: ultima().versione, revisione: 0, data_revisione: oggiRoma(), stato: 'Bozza', creato_il: new Date().toISOString(), approvato_il: null, per_firma_il: null };
    D.contratti.unshift(k); return { ok: true, contratto: conCond(k) };
  },
  async modifica(s, id, q) {
    if (!['dir', 'adm'].includes(s.interno)) negato();
    const k = D.contratti.find(x => x.id === id); if (!k) return { ok: false, motivo: 'Contratto non trovato' };
    if (k.stato !== 'Bozza') return { ok: false, motivo: 'Si modificano solo le bozze' };
    const p = DEMO_PISTE.find(x => x.id === k.circuito_id), c = controlla(q, { triscina: p.slug === 'triscina' });
    if (!c.ok) return { ok: false, motivo: Object.values(c.errori)[0] };
    Object.assign(k, { dati: c.dati, piano: c.dati.piano, quota: c.dati.quota, condizioni_versione: ultima().versione, revisione: k.revisione + 1, data_revisione: oggiRoma() });
    return { ok: true, contratto: conCond(k) };
  },
  async stato(s, id, st, motivo) {
    if (!['dir', 'adm'].includes(s.interno)) negato();
    const k = D.contratti.find(x => x.id === id); if (!k) return { ok: false, motivo: 'Contratto non trovato' };
    if (st === 'Approvato') {
      if (s.interno !== 'dir') negato();
      if (k.stato !== 'Bozza') return { ok: false, motivo: 'Si approvano solo le bozze' };
      if (!conCond(k).condizioni_complete) return { ok: false, motivo: 'Condizioni non complete: restano valori da decidere o punti da verificare. Si generano solo bozze.' };
      if (!approvabile(conCond(k))) return { ok: false, motivo: 'Termini [X] del contratto non tutti scritti: fai una nuova revisione.' };
      Object.assign(k, { stato: 'Approvato', approvato_il: new Date().toISOString() });
    } else if (st === 'Per la firma') {
      if (k.stato !== 'Approvato') return { ok: false, motivo: 'Prima serve l\'approvazione di Salvo' };
      Object.assign(k, { stato: 'Per la firma', per_firma_il: new Date().toISOString() });
    } else if (st === 'Bozza') {
      if (s.interno !== 'dir') negato();
      if (!String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
      Object.assign(k, { stato: 'Bozza', approvato_il: null, per_firma_il: null });
    } else return { ok: false, motivo: 'Stato non valido' };
    return { ok: true, contratto: conCond(k) };
  },
  async piste() { return DEMO_PISTE.map(p => ({ ...p })); },
};

// ───────── Reale
const vero = {
  condizioni: () => RM.rpc('contratti_condizioni_attuali'),
  salvaCondizioni: (s, valori, nota) => RM.rpc('contratti_condizioni_salva', { p_valori: valori, p_nota: nota }),
  elenco: (s, circuito) => RM.rpc('contratti_elenco', { p_circuito: circuito || null }),
  crea: (s, circuito, q) => RM.rpc('contratto_crea', { p_circuito: circuito, p_dati: q }),
  modifica: (s, id, q) => RM.rpc('contratto_modifica', { p_id: id, p_dati: q }),
  stato: (s, id, st, motivo) => RM.rpc('contratto_stato', { p_id: id, p_stato: st, p_motivo: motivo || null }),
  piste: () => L.leggiTabella('comune.circuiti', 'id,slug,nome,stato', 'nome.asc').then(l => (l || []).filter(x => x.stato !== 'eliminato')),
};

/** CONTRATTI-QR-01: condizioni del QR della pista dalla sua scheda (keipaddock.resa_piste, solo Direzione). null = non lette. */
export async function condizioniQrPista(circuito) {
  if (!circuito) return null;
  if (!reale()) return { pct_pass: null, qr_rental_cent: 500, qr_privato_cent: 500 };
  try {
    const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    const r = await RM.rpc('resa_piste', { p_mese: oggi.slice(0, 7) + '-01' });
    const p = r && (r.piste || []).find(x => x.circuito_id === circuito), R = (r && r.regole) || {};
    return p ? { pct_pass: p.pct_pass ?? null, qr_rental_cent: p.qr_rental_cent ?? R.quota_rental_cent ?? null, qr_privato_cent: p.qr_privato_cent ?? R.quota_privato_cent ?? null } : null;
  } catch (e) { return null; }
}
const F = () => (reale() ? vero : demo);
const rifiuto = (e) => ({ ok: false, motivo: e && e.message ? e.message : 'Errore' });
export const condizioni = (s) => F().condizioni(s);
export const salvaCondizioni = (s, v, n) => F().salvaCondizioni(s, v, n).catch(rifiuto);
export const elenco = (s, circuito) => F().elenco(s, circuito);
export const crea = (s, circuito, q) => F().crea(s, circuito, q).catch(rifiuto);
export const modifica = (s, id, q) => F().modifica(s, id, q).catch(rifiuto);
export const cambiaStato = (s, id, st, m) => F().stato(s, id, st, m).catch(rifiuto);
export const piste = () => F().piste();
