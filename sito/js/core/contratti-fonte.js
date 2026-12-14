// CONTRATTI-PADDOCKER-01 · dati dei contratti: con l'accesso vero chiama le funzioni del database (keipaddock.contratto_*,
// che ricontrollano tutto e decidono i permessi); senza, una copia dimostrativa in memoria con le stesse regole.
import * as L from './kartlab-lettura.js';
import * as RM from './remoto.js';
import { CONFIG } from '../config.js';
import * as KP from './contratto-professionista.js';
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

// ───────── CONTRATTI-PRO-01 · Contratti Professionista KeiPaddock (stesse regole di keipaddock.contratto_pro_*)
const DEMO_PISTE_PRO = [{ id: 'demo-1', slug: 'triscina', nome: 'Circuito di esempio' }, { id: 'demo-3', slug: 'pista-due', nome: 'Seconda pista di esempio' }];
const DP = { contratti: [], contatore: {} };
const lancioFirmati = () => DP.contratti.filter(k => k.piano === 'lancio' && (k.stato === 'Approvato' || k.stato === 'Per la firma')).length;
// CONTRATTI-ALLINEATI-01: condizioni del testo versionate (demo in memoria, uguali alla versione 1 del database)
const DPC = [{ versione: 1, valori: KP.condizioniBase(), nota: 'Modello Contratto Professionista: durata, rinnovo, recesso, dati personali e foro da validare con il legale', creato_il: '2026-12-14T10:00:00Z' }];
const ultimaPC = () => DPC[DPC.length - 1];
const valoriPC = (v) => copia((DPC.find(x => x.versione === v) || ultimaPC()).valori);
// LISTINI-01: listini versionati (demo in memoria, uguali alla versione 1 del database)
const DL = { professionista: [{ versione: 1, valori: KP.LISTINO_BASE(), nota: 'Prezzi decisi da Salvo il 12/12/2026', creato_il: '2026-12-14T08:00:00Z' }] };
const ultimoL = (t) => DL[t][DL[t].length - 1];
const valoriL = (t, v) => copia((DL[t].find(x => x.versione === v) || ultimoL(t)).valori);
const conPiste = (k) => ({ ...copia(k), piste_nomi: DEMO_PISTE_PRO.filter(p => k.piste.includes(p.id)).map(p => ({ id: p.id, nome: p.nome })), listino: valoriL('professionista', k.listino_versione),
  condizioni: valoriPC(k.condizioni_versione), condizioni_complete: KP.condizioniComplete(valoriPC(k.condizioni_versione)) });
const oggiPro = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const direzione = (s) => { if (!['dir', 'adm'].includes(s.interno)) negato(); };
const demoPro = {
  async piste(s) { direzione(s); return DEMO_PISTE_PRO.map(p => ({ ...p })); },
  async lancio(s) { direzione(s); const n = lancioFirmati(), L = ultimoL('professionista').valori; return { firmati: n, limite: L.lancio_max, aperto: KP.lancioAperto(n, L) }; },
  async elenco(s) { direzione(s); return DP.contratti.map(conPiste); },
  async condizioni(s) {
    direzione(s); const u = ultimaPC();
    return { versione: u.versione, valori: copia(u.valori), nota: u.nota, creato_il: u.creato_il, completo: KP.condizioniComplete(u.valori),
      versioni: DPC.slice().reverse().map(v => ({ versione: v.versione, nota: v.nota, creato_il: v.creato_il })) };
  },
  async salvaCondizioni(s, valori, nota) {
    if (s.interno !== 'dir') negato();
    if (!String(nota || '').trim()) return { ok: false, motivo: 'Scrivi che cosa cambia' };
    const intero = (v, max) => v === null || (Number.isInteger(v) && v >= 1 && v <= max);
    if (!intero(valori.durata_mesi, 120) || !intero(valori.rinnovo_mesi, 120) || !intero(valori.recesso_giorni, 365)) return { ok: false, motivo: 'Valori non validi' };
    if (JSON.stringify(valori) === JSON.stringify(ultimaPC().valori)) return { ok: false, motivo: 'Nessuna modifica' };
    DPC.push({ versione: ultimaPC().versione + 1, valori: copia(valori), nota: nota.trim(), creato_il: new Date().toISOString() });
    return { ok: true, versione: ultimaPC().versione, completo: KP.condizioniComplete(valori) };
  },
  async crea(s, q) {
    direzione(s);
    const L = ultimoL('professionista'), c = KP.controlla(q, { piste: DEMO_PISTE_PRO.map(p => p.id), lancioFirmati: lancioFirmati(), listino: L.valori });
    if (!c.ok) return { ok: false, motivo: Object.values(c.errori)[0] };
    const anno = +c.dati.decorrenza.slice(0, 4), n = DP.contatore[anno] = (DP.contatore[anno] || 0) + 1;
    const k = { id: 'p' + anno + n, codice: KP.codiceContratto(anno, n), anno, numero: n, dati: c.dati, ruoli: c.dati.ruoli, piste: c.dati.piste, piano: c.dati.piano,
      importo: c.dati.prezzo != null ? Number(c.dati.prezzo) : Number(L.valori[c.dati.piano]), listino_versione: L.versione, decorrenza: c.dati.decorrenza, stato: 'Bozza',
      revisione: 0, data_revisione: oggiPro(), condizioni_versione: ultimaPC().versione, creato_il: new Date().toISOString(), approvato_il: null, per_firma_il: null };
    DP.contratti.unshift(k); return { ok: true, contratto: conPiste(k) };
  },
  async modifica(s, id, q) {
    direzione(s);
    const k = DP.contratti.find(x => x.id === id); if (!k) return { ok: false, motivo: 'Contratto non trovato' };
    if (k.stato !== 'Bozza') return { ok: false, motivo: 'Si modificano solo le bozze' };
    const L = ultimoL('professionista'), c = KP.controlla(q, { piste: DEMO_PISTE_PRO.map(p => p.id), lancioFirmati: lancioFirmati(), listino: L.valori });
    if (!c.ok) return { ok: false, motivo: Object.values(c.errori)[0] };
    Object.assign(k, { dati: c.dati, ruoli: c.dati.ruoli, piste: c.dati.piste, piano: c.dati.piano, importo: c.dati.prezzo != null ? Number(c.dati.prezzo) : Number(L.valori[c.dati.piano]),
      decorrenza: c.dati.decorrenza, listino_versione: L.versione, condizioni_versione: ultimaPC().versione, revisione: k.revisione + 1, data_revisione: oggiPro() });
    return { ok: true, contratto: conPiste(k) };
  },
  async stato(s, id, st, motivo) {
    direzione(s);
    const k = DP.contratti.find(x => x.id === id); if (!k) return { ok: false, motivo: 'Contratto non trovato' };
    if (st === 'Approvato') {
      if (s.interno !== 'dir') negato();
      if (k.stato !== 'Bozza') return { ok: false, motivo: 'Si approvano solo le bozze' };
      if (!KP.condizioniComplete(valoriPC(k.condizioni_versione))) return { ok: false, motivo: 'Condizioni del testo non complete: si generano solo bozze.' };
      const L = ultimoL('professionista').valori;
      if (k.piano === 'lancio' && !KP.lancioAperto(lancioFirmati(), L)) return { ok: false, motivo: 'Piano lancio esaurito: già ' + L.lancio_max + ' contratti lancio approvati. Fai una nuova revisione con un altro piano.' };
      Object.assign(k, { stato: 'Approvato', approvato_il: new Date().toISOString() });
    } else if (st === 'Per la firma') {
      if (k.stato !== 'Approvato') return { ok: false, motivo: 'Prima serve l\'approvazione di Salvo' };
      Object.assign(k, { stato: 'Per la firma', per_firma_il: new Date().toISOString() });
    } else if (st === 'Bozza') {
      if (s.interno !== 'dir') negato();
      if (k.stato === 'Bozza') return { ok: false, motivo: 'È già una bozza' };
      if (!String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
      Object.assign(k, { stato: 'Bozza', approvato_il: null, per_firma_il: null });
    } else return { ok: false, motivo: 'Stato non valido' };
    return { ok: true, contratto: conPiste(k) };
  },
};
const veroPro = {
  piste: () => RM.rpc('contratti_pro_piste'),
  lancio: () => RM.rpc('contratti_pro_lancio'),
  elenco: () => RM.rpc('contratti_pro_elenco'),
  crea: (s, q) => RM.rpc('contratto_pro_crea', { p_dati: q }),
  modifica: (s, id, q) => RM.rpc('contratto_pro_modifica', { p_id: id, p_dati: q }),
  condizioni: () => RM.rpc('contratti_pro_condizioni_attuali'),
  salvaCondizioni: (s, v, n) => RM.rpc('contratti_pro_condizioni_salva', { p_valori: v, p_nota: n }),
  stato: (s, id, st, motivo) => RM.rpc('contratto_pro_stato', { p_id: id, p_stato: st, p_motivo: motivo || null }),
};
const FP = () => (reale() ? veroPro : demoPro);
export const pro = {
  piste: (s) => FP().piste(s),
  lancio: (s) => FP().lancio(s),
  elenco: (s) => FP().elenco(s),
  crea: (s, q) => FP().crea(s, q).catch(rifiuto),
  modifica: (s, id, q) => FP().modifica(s, id, q).catch(rifiuto),
  condizioni: (s) => FP().condizioni(s),
  salvaCondizioni: (s, v, n) => FP().salvaCondizioni(s, v, n).catch(rifiuto),
  stato: (s, id, st, m) => FP().stato(s, id, st, m).catch(rifiuto),
};

// ───────── LISTINI-01 · listino versionato dei Professionisti (keipaddock.listino_*); lo Scout ha le condizioni di SCOUT-01: leggono Direzione e Amministratore, salva Salvo
const demoListini = {
  async attuale(s, tipo) { direzione(s); const u = ultimoL(tipo);
    return { tipo, versione: u.versione, valori: copia(u.valori), nota: u.nota, creato_il: u.creato_il, versioni: DL[tipo].slice().reverse().map(v => ({ versione: v.versione, nota: v.nota, creato_il: v.creato_il })) }; },
  async salva(s, tipo, valori, nota) {
    if (s.interno !== 'dir') negato();
    if (!String(nota || '').trim()) return { ok: false, motivo: 'Scrivi che cosa cambia' };
    const e = erroreListino(tipo, valori); if (e) return { ok: false, motivo: e };
    if (JSON.stringify(valori) === JSON.stringify(ultimoL(tipo).valori)) return { ok: false, motivo: 'Nessuna modifica' };
    const v = { versione: ultimoL(tipo).versione + 1, valori: copia(valori), nota: nota.trim(), creato_il: new Date().toISOString() };
    DL[tipo].push(v); return { ok: true, versione: v.versione };
  },
};
/** Stesse regole di keipaddock._listino_errore (Professionisti): numeri > 0, IVA sotto 100, posti di lancio interi. */
export function erroreListino(tipo, v) {
  for (const k of Object.keys(KP.LISTINO_BASE())) {
    const x = v[k];
    if (typeof x !== 'number' || !(x > 0)) return 'Valore non valido: ' + k;
    if (k === 'iva' && x >= 100) return 'Percentuale sotto il 100%: ' + k;
    if (k === 'lancio_max' && !Number.isInteger(x)) return 'Numero intero: ' + k;
  }
  return null;
}
const veroListini = {
  attuale: (s, tipo) => RM.rpc('listino_attuale', { p_tipo: tipo }),
  salva: (s, tipo, valori, nota) => RM.rpc('listino_salva', { p_tipo: tipo, p_valori: valori, p_nota: nota }),
};
const FL = () => (reale() ? veroListini : demoListini);
export const listini = {
  attuale: (s, tipo) => FL().attuale(s, tipo),
  salva: (s, tipo, v, n) => FL().salva(s, tipo, v, n).catch(rifiuto),
};
