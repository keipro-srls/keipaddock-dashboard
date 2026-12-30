// SCOUT-01 · dati degli Scout e dei loro accordi: con l'accesso vero chiama le funzioni del database (keipaddock.scout_*,
// che ricontrollano tutto e decidono i permessi); senza, una copia dimostrativa in memoria con le stesse regole.
import * as RM from './remoto.js';
import { CONFIG } from '../config.js';
import { condizioniBase, condizioniComplete, controllaScout, datiMancanti, codiceContratto, condizioniDi, erroreCommissioni, erroreTermini, linkScout } from './accordo-scout.js';

export const reale = () => CONFIG.modo === 'reale';

// ───────── Demo (stesse regole delle funzioni del database)
const D = { versioni: [{ versione: 0, valori: condizioniBase(), nota: 'Modello Accordo Scout KP-ACC-2026 Rev. 0 del 13/12/2026', creato_il: '2026-12-13T11:00:00Z' }],
  scout: [], accordi: [], manager: {}, contScout: 0, contAcc: {}, keipro: { rea: null, pec: null } };
const ACCOUNT_DEMO = [{ id: 'ad1', email: 'officina.prova@esempio.it', nome: 'Officina Prova', telefono: '+39 333 0000001', citta: 'Enna', confermata: true }, { id: 'ad2', email: 'luca.prova@esempio.it', nome: 'Luca Prova', telefono: '', citta: '', confermata: true }];
const copia = (x) => JSON.parse(JSON.stringify(x));
const oggiRoma = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const ultima = () => D.versioni[D.versioni.length - 1];
const negato = () => { throw Object.assign(new Error('permesso negato'), { code: '42501' }); };
const direzione = (s) => { if (!s || !['dir', 'adm'].includes(s.interno)) negato(); };
const conScout = (x) => ({ ...copia(x), mancanti: datiMancanti({ ...x.dati, codice_scout: x.codice_scout }), accordi: D.accordi.filter(a => a.scout_id === x.id).length });
const conAcc = (a) => { const v = D.versioni.find(x => x.versione === a.condizioni_versione).valori, s = D.scout.find(x => x.id === a.scout_id);
  return { ...copia(a), scout: { id: s.id, codice_scout: s.codice_scout, nome: s.dati.nome, rimosso: s.rimosso }, condizioni: copia(condizioniDi(v, a.commissioni, a.termini)), commissioni_listino: copia(v.commissioni || null), termini_standard: copia(v.termini), condizioni_complete: condizioniComplete(v), mancanti: datiMancanti(a.dati) }; };
/** Come il database: commissioni uguali a quelle del listino = null (l'accordo segue il listino). */
const diverse = (c) => (!c || JSON.stringify(Object.entries(c).sort()) === JSON.stringify(Object.entries(ultima().valori.commissioni || {}).sort()) ? null : copia(c));
const diversiT = (t) => (!t || JSON.stringify(Object.entries(t).sort()) === JSON.stringify(Object.entries(ultima().valori.termini || {}).sort()) ? null : copia(t));
const vivo = (id) => D.scout.find(x => x.id === id && !x.rimosso);
const demo = {
  async condizioni(s) {
    direzione(s); const u = ultima();
    return { versione: u.versione, valori: copia(u.valori), nota: u.nota, creato_il: u.creato_il, completo: condizioniComplete(u.valori), keipro: { ...D.keipro },
      versioni: D.versioni.slice().reverse().map(v => ({ versione: v.versione, nota: v.nota, creato_il: v.creato_il })) };
  },
  async salvaCondizioni(s, valori, nota) {
    if (!s || s.interno !== 'dir') negato();
    if (!String(nota || '').trim()) return { ok: false, motivo: 'Scrivi che cosa cambia' };
    if (Object.values(valori.termini).some(v => v !== null && !(typeof v === 'number' && v > 0 && v <= 3650)) || (valori.termini.riepilogo_giorno || 0) > 28) return { ok: false, motivo: 'Valori non validi' };
    if (JSON.stringify(valori) === JSON.stringify(ultima().valori)) return { ok: false, motivo: 'Nessuna modifica' };
    const v = { versione: ultima().versione + 1, valori: copia(valori), nota: nota.trim(), creato_il: new Date().toISOString() };
    D.versioni.push(v); return { ok: true, versione: v.versione, completo: condizioniComplete(valori) };
  },
  async elenco(s) { direzione(s); return D.scout.filter(x => !x.rimosso).map(conScout); },
  // SCOUT-ARRIVI-01: numeri inventati, solo per la demo
  // SCOUT-120: solo SC-005, come nel database. Numeri inventati
  async ricordo(s) { direzione(s); return { 'SC-005': { giorni: 120, collegati: 7, pro: 2, rental: 1, engine: 0, factory: 1, gia_clienti: 1 } }; },
  async arrivi(s) { direzione(s); return Object.fromEntries(D.scout.filter(x => !x.rimosso).map((x, i) => [x.codice_scout, i % 2 ? { visite: 0, visite_30: 0, registrazioni: 0, registrazioni_30: 0, ultima: null, abbonati: 0 }
    : { visite: 42, visite_30: 18, registrazioni: 5, registrazioni_30: 3, ultima: '2026-12-28T15:20:00Z', abbonati: 1 }])); },
  // MANAGER-SCOUT-01: accende e spegne il Manager dello Scout, stesse regole del database (account inventati)
  async manager(s) { direzione(s); return copia(D.manager); },
  async cercaAccount(s, t) { direzione(s); t = String(t || '').trim().toLowerCase(); if (t.length < 3) return [];
    return ACCOUNT_DEMO.filter(a => a.email.includes(t) || a.nome.toLowerCase().includes(t)).map(a => ({ ...a, scout: (Object.entries(D.manager).find(([, m]) => m.email === a.email) || [null])[0] })); },
  async accendiManager(s, id, email) {
    direzione(s); const x = vivo(id); if (!x) return { ok: false, motivo: 'Scout non trovato' };
    if (x.stato === 'Cessato') return { ok: false, motivo: 'Lo Scout è cessato: prima riattivalo' };
    const e = String(email || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) return { ok: false, motivo: 'Scrivi l\'email dell\'account' };
    const altro = Object.entries(D.manager).find(([k, m]) => k !== x.codice_scout && m.acceso && m.email === e); if (altro) return { ok: false, motivo: 'Questo account ha già il Manager dello Scout ' + altro[0] };
    const a = ACCOUNT_DEMO.find(y => y.email === e); D.manager[x.codice_scout] = { acceso: true, email: e, account: !!a, nome: a ? a.nome : null, ultimo_accesso: null }; return { ok: true, account: !!a };
  },
  async spegniManager(s, id) { direzione(s); const x = vivo(id), m = x && D.manager[x.codice_scout]; if (!m || !m.acceso) return { ok: false, motivo: 'È già spento' }; m.acceso = false; return { ok: true }; },
  async crea(s, q) {
    direzione(s); const c = controllaScout(q); if (!c.ok) return { ok: false, motivo: Object.values(c.errori)[0] };
    const n = ++D.contScout, x = { id: 'sc' + n, codice_scout: 'SC-' + String(n).padStart(3, '0'), dati: c.dati, stato: 'In prova', motivo: null, rimosso: false, creato_il: new Date().toISOString() };
    D.scout.push(x); return { ok: true, scout: conScout(x) };
  },
  async modifica(s, id, q) {
    direzione(s); const x = vivo(id); if (!x) return { ok: false, motivo: 'Scout non trovato' };
    const c = controllaScout(q); if (!c.ok) return { ok: false, motivo: Object.values(c.errori)[0] };
    if (JSON.stringify(c.dati) === JSON.stringify(x.dati)) return { ok: false, motivo: 'Nessuna modifica' };
    x.dati = c.dati; return { ok: true, scout: conScout(x) };
  },
  async stato(s, id, st, motivo) {
    direzione(s); const x = vivo(id); if (!x) return { ok: false, motivo: 'Scout non trovato' };
    if (!['In prova', 'Attivo', 'Sospeso', 'Cessato'].includes(st)) return { ok: false, motivo: 'Stato non valido' };
    if (x.stato === st) return { ok: false, motivo: 'È già ' + st.toLowerCase() };
    if (['Sospeso', 'Cessato'].includes(st) && !String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
    Object.assign(x, { stato: st, motivo: String(motivo || '').trim() || null }); return { ok: true, scout: conScout(x) };
  },
  async rimuovi(s, id, motivo) {
    direzione(s); if (!String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
    const x = vivo(id); if (!x) return { ok: false, motivo: 'Scout non trovato' }; x.rimosso = true; return { ok: true };
  },
  async accordi(s, scout) { direzione(s); return D.accordi.filter(a => !scout || a.scout_id === scout).map(conAcc); },
  async creaAccordo(s, scout, comm, termini) {
    direzione(s); const x = vivo(scout); if (!x) return { ok: false, motivo: 'Scout non trovato' };
    const err = (comm ? erroreCommissioni(comm) : null) || (termini ? erroreTermini(termini) : null); if (err) return { ok: false, motivo: err };
    const anno = +oggiRoma().slice(0, 4), n = D.contAcc[anno] = (D.contAcc[anno] || 0) + 1;
    const a = { id: 'sa' + anno + n, codice: codiceContratto(anno, n), anno, numero: n, scout_id: x.id, dati: { ...copia(x.dati), codice_scout: x.codice_scout, link_scout: linkScout(x.codice_scout) }, keipro: { ...D.keipro },
      condizioni_versione: ultima().versione, commissioni: diverse(comm), termini: diversiT(termini), revisione: 0, data_revisione: oggiRoma(), stato: 'Bozza', creato_il: new Date().toISOString(), approvato_il: null, per_firma_il: null };
    D.accordi.unshift(a); return { ok: true, accordo: conAcc(a) };
  },
  async aggiornaAccordo(s, id, comm, termini) {
    direzione(s); const a = D.accordi.find(x => x.id === id); if (!a) return { ok: false, motivo: 'Accordo non trovato' };
    const err = (comm ? erroreCommissioni(comm) : null) || (termini ? erroreTermini(termini) : null); if (err) return { ok: false, motivo: err };
    if (a.stato !== 'Bozza') return { ok: false, motivo: 'Si aggiornano solo le bozze' };
    const x = vivo(a.scout_id); if (!x) return { ok: false, motivo: 'Lo Scout è stato rimosso' };
    Object.assign(a, { dati: { ...copia(x.dati), codice_scout: x.codice_scout, link_scout: linkScout(x.codice_scout) }, keipro: { ...D.keipro }, condizioni_versione: ultima().versione, commissioni: diverse(comm || a.commissioni), termini: diversiT(termini || a.termini), revisione: a.revisione + 1, data_revisione: oggiRoma() });
    return { ok: true, accordo: conAcc(a) };
  },
  async statoAccordo(s, id, st, motivo) {
    direzione(s); const a = D.accordi.find(x => x.id === id); if (!a) return { ok: false, motivo: 'Accordo non trovato' };
    if (st === 'Approvato') {
      if (s.interno !== 'dir') negato();
      if (a.stato !== 'Bozza') return { ok: false, motivo: 'Si approvano solo le bozze' };
      const k = conAcc(a);
      if (!k.condizioni_complete) return { ok: false, motivo: 'Condizioni non complete: restano termini tra parentesi, il foro o punti aperti. Si generano solo bozze.' };
      if (k.mancanti.length) return { ok: false, motivo: 'Scheda dello Scout incompleta: ' + k.mancanti.join(', ') };
      if (!(a.keipro.rea && a.keipro.pec)) return { ok: false, motivo: 'Mancano REA e PEC di KeiPRO: scrivili nelle condizioni del Contratto Paddocker e fai una nuova revisione' };
      Object.assign(a, { stato: 'Approvato', approvato_il: new Date().toISOString() });
    } else if (st === 'Per la firma') {
      if (a.stato !== 'Approvato') return { ok: false, motivo: 'Prima serve l\'approvazione di Salvo' };
      Object.assign(a, { stato: 'Per la firma', per_firma_il: new Date().toISOString() });
    } else if (st === 'Bozza') {
      if (s.interno !== 'dir') negato();
      if (a.stato === 'Bozza') return { ok: false, motivo: 'È già una bozza' };
      if (!String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
      Object.assign(a, { stato: 'Bozza', approvato_il: null, per_firma_il: null });
    } else return { ok: false, motivo: 'Stato non valido' };
    return { ok: true, accordo: conAcc(a) };
  },
};

// ───────── Reale
const vero = {
  condizioni: () => RM.rpc('scout_condizioni_attuali'),
  salvaCondizioni: (s, valori, nota) => RM.rpc('scout_condizioni_salva', { p_valori: valori, p_nota: nota }),
  elenco: () => RM.rpc('scout_elenco'),
  arrivi: () => RM.rpc('scout_arrivi'),
  ricordo: () => RM.rpc('scout_ricordo_conta'),
  manager: () => RM.rpc('scout_manager_elenco'),
  cercaAccount: (s, t) => RM.rpc('scout_account_cerca', { p_testo: t }),
  accendiManager: (s, id, email) => RM.rpc('scout_manager_accendi', { p_scout: id, p_email: email }),
  spegniManager: (s, id) => RM.rpc('scout_manager_spegni', { p_scout: id }),
  crea: (s, q) => RM.rpc('scout_crea', { p_dati: q }),
  modifica: (s, id, q) => RM.rpc('scout_modifica', { p_id: id, p_dati: q }),
  stato: (s, id, st, motivo) => RM.rpc('scout_stato', { p_id: id, p_stato: st, p_motivo: motivo || null }),
  rimuovi: (s, id, motivo) => RM.rpc('scout_rimuovi', { p_id: id, p_motivo: motivo }),
  accordi: (s, scout) => RM.rpc('scout_accordi_elenco', { p_scout: scout || null }),
  creaAccordo: (s, scout, comm, termini) => RM.rpc('scout_accordo_crea', { p_scout: scout, p_commissioni: comm || null, p_termini: termini || null }),
  aggiornaAccordo: (s, id, comm, termini) => RM.rpc('scout_accordo_aggiorna', { p_id: id, p_commissioni: comm || null, p_termini: termini || null }),
  statoAccordo: (s, id, st, motivo) => RM.rpc('scout_accordo_stato', { p_id: id, p_stato: st, p_motivo: motivo || null }),
};

const F = () => (reale() ? vero : demo);
const rifiuto = (e) => ({ ok: false, motivo: e && e.message ? e.message : 'Errore' });
export const condizioni = (s) => F().condizioni(s);
export const salvaCondizioni = (s, v, n) => F().salvaCondizioni(s, v, n).catch(rifiuto);
export const elenco = (s) => F().elenco(s);
export const arrivi = (s) => F().arrivi(s);
export const ricordo = (s) => F().ricordo(s);
export const manager = (s) => F().manager(s);
export const cercaAccount = (s, t) => F().cercaAccount(s, t);
export const accendiManager = (s, id, email) => F().accendiManager(s, id, email).catch(rifiuto);
export const spegniManager = (s, id) => F().spegniManager(s, id).catch(rifiuto);
export const crea = (s, q) => F().crea(s, q).catch(rifiuto);
export const modifica = (s, id, q) => F().modifica(s, id, q).catch(rifiuto);
export const cambiaStato = (s, id, st, m) => F().stato(s, id, st, m).catch(rifiuto);
export const rimuovi = (s, id, m) => F().rimuovi(s, id, m).catch(rifiuto);
export const accordi = (s, scout) => F().accordi(s, scout);
export const creaAccordo = (s, scout, comm, termini) => F().creaAccordo(s, scout, comm, termini).catch(rifiuto);
export const aggiornaAccordo = (s, id, comm, termini) => F().aggiornaAccordo(s, id, comm, termini).catch(rifiuto);
export const statoAccordo = (s, id, st, m) => F().statoAccordo(s, id, st, m).catch(rifiuto);
