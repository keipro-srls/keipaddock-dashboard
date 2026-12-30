// Fonte dei dati in modalità «reale»: stessa interfaccia di fonte.js, dati dal motore applicativo (schema «keipaddock»).
// Le schermate restano sincrone: prima di disegnare, prepara() carica nella cache ciò che serve alla rotta.
// Le scritture del gestionale passano da scriviSede(): si confronta la sede prima e dopo la modifica e si chiamano
// le funzioni del database corrispondenti. Il server riverifica tutto; se rifiuta, la sede si ricarica e l'errore si mostra.
// Nessun dato personale resta nel browser oltre la sessione; il codice personale del cliente non si salva da nessuna parte.
import * as M from './motore.js';
import { rpc, accedi, esci, sessioneAttiva, tokenFresco } from './remoto.js';
import { CONFIG } from '../config.js';

const cache = { pubblico: {}, sedi: {}, circuiti: null, link: {}, approvare: null, partner: null, tappe: {}, deleghe: {} };
const ascoltatori = new Set();
export const suAggiornamento = (fn) => { ascoltatori.add(fn); return () => ascoltatori.delete(fn); };
const notifica = (evento) => ascoltatori.forEach(fn => { try { fn(evento); } catch { /* ignora */ } });
const copia = (x) => JSON.parse(JSON.stringify(x));
const ROMA = { timeZone: 'Europe/Rome' };
export const oggi = () => new Date().toLocaleDateString('sv-SE', ROMA);
export const ora = () => new Date().toLocaleTimeString('it-IT', { ...ROMA, hour: '2-digit', minute: '2-digit', hour12: false });
export const registra = () => {};                 // il registro vero lo scrivono le funzioni del database

/** Codice personale generato dal dispositivo: serve anche da chiave di idempotenza. Mai salvato, solo mostrato al cliente. */
export function nuovoCodice() { const a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

// Documento del server → sede del motore: in core/sede-pubblica.js, lo stesso file che usa il portale su keipaddock.com

// ═════════ Portale ═════════
export async function caricaPubblico(slug) { const d = await rpc('pubblico_sede', { p_slug: slug }, { anonimo: true }); cache.pubblico[slug] = d ? inSede(d) : null; return cache.pubblico[slug]; }
export function circuitoPubblico(slug) {
  const s = cache.pubblico[slug]; if (!s) return null;
  const x = copia(s);
  x.modelli = x.modelli.filter(m => m.pubblico).map(m => ({ ...m, immagini: m.immagini || [], servizi: (m.servizi || []).filter(id => x.servizi.some(v => v.id === id)), disponibili: M.disponibili(m) }));
  return x;
}
/** Circuiti pubblicati (keipaddock.circuiti_pubblici, migrazione 20261210170000): una volta per visita, poi la pagina di ognuno. */
let elencoCaricato = false;
export async function caricaElencoPubblico() {
  if (elencoCaricato) return; elencoCaricato = true;
  const slugs = await rpc('circuiti_pubblici', {}, { anonimo: true }) || [];
  await Promise.all(slugs.map(s => (typeof s === 'string' ? s : Object.values(s)[0])).filter(s => !(s in cache.pubblico)).map(s => caricaPubblico(s).catch(() => {})));
}
export function circuitiPubblici() {
  return Object.values(cache.pubblico).filter(Boolean).map(s => ({ slug: s.slug, nome: s.nome, regione: s.portale.regione, provincia: s.portale.provincia, lat: s.portale.lat, lon: s.portale.lon,
    descrizione: s.portale.descrizione, lunghezza: s.portale.lunghezza, servizi: s.servizi.map(v => v.nome),
    da: M.daPrezzo(s.servizi), daProve: M.daPrezzo(s.servizi, true), foto: s.portale.foto || null, apertoOggi: M.aperto(s, oggi()) })).sort((a, b) => a.nome.localeCompare(b.nome));
}
import * as GG from './giornata.js';
import { inSede } from './sede-pubblica.js';
/** Giornata intera: stessa verifica della demo sul documento pubblico; la scrittura passa da keipaddock.invia_giornata (migrazione 20261201150000). */
export function giornataPortale(slug, q) {
  const s = cache.pubblico[slug]; if (!s) return null;
  const v = GG.verificaGiornata(s, { ...q, canale: 'portale', dopo: q.data === oggi() ? ora() : null });
  return v.ok ? { ok: true, ore: v.ore, fasce: v.fasce } : (GG.fasceGiornata(s, q.data) ? v : null);
}
export function orariPortale(slug, q) {
  const s = cache.pubblico[slug]; if (!s) return [];
  return M.orari(s, { ...q, canale: 'portale', dopo: q.data === oggi() ? ora() : null });
}
export function calendarioMese(slug, anno, mese) {
  const s = cache.pubblico[slug]; if (!s) return [];
  const giorni = new Date(Date.UTC(anno, mese, 0)).getUTCDate(), out = [], o = oggi();
  for (let g = 1; g <= giorni; g++) {
    const d = anno + '-' + String(mese).padStart(2, '0') + '-' + String(g).padStart(2, '0');
    if (!M.aperto(s, d) || (s.operativo[d] && s.operativo[d].stato === 'chiusa')) { out.push({ data: d, stato: 'chiuso' }); continue; }
    if (d < o) { out.push({ data: d, stato: 'passato' }); continue; }
    let cap = 0, lib = 0;
    for (const r of s.risorse) for (const c of M.grigliaGiorno(s, d)) { const x = M.cella(s, d, r.id, c.m); cap += x.limite; if (!x.blocco && !x.conflitto) lib += Math.max(0, x.liberi - 1); }
    const evento = s.eventi.some(e => e.data === d) || s.blocchi.some(k => k.data === d && k.tipo === 'Evento');
    out.push({ data: d, stato: lib === 0 ? 'pieno' : lib / cap < 0.2 ? 'quasi pieno' : evento ? 'evento' : 'aperto' });
  }
  return out;
}
export function extraDisponibili(slug) { const s = cache.pubblico[slug]; return s ? Object.fromEntries(s.extra.map(x => [x.id, x.capacitaGiorno || 0])) : {}; }
const codiciInviati = {};
/** Invio della richiesta: il server verifica e scrive; qui si genera solo il codice personale. */
export async function inviaRichiesta(slug, r) {
  const codice = codiciInviati[r.chiave] || (codiciInviati[r.chiave] = nuovoCodice());
  const esito = await rpc(r.giornata ? 'invia_giornata' : 'invia_richiesta', { p_slug: slug, r: { ...r, codice: r.giornata ? codice.slice(0, 60) : codice, provenienza: r.provenienza || 'portale' } }, { anonimo: true });
  if (esito && esito.ok) { await caricaPubblico(slug).catch(() => {}); return { ok: true, token: r.giornata ? codice.slice(0, 60) + '-1' : codice }; }
  return esito || { ok: false, motivo: 'Risposta vuota' };
}
export async function caricaDaCodice(codice) { cache.link[codice] = await rpc('prenotazione_da_codice', { p_codice: codice }, { anonimo: true }); return cache.link[codice]; }
export function prenotazioneDaLink(codice) {
  const p = cache.link[codice]; if (!p) return null;
  return { circuito: p.circuito, slug: p.slug, prenotazione: { ...p, id: null, data: String(p.data).slice(0, 10) } };
}
export async function richiediModifica(codice, m) { const r = await rpc('richiedi_modifica', { p_codice: codice, m }, { anonimo: true }); await caricaDaCodice(codice); notifica('link'); return r; }
export async function annullaDaLink(codice) { const r = await rpc('annulla_da_codice', { p_codice: codice }, { anonimo: true }); await caricaDaCodice(codice); notifica('link'); return r; }
// Fuori dal perimetro di lancio di Triscina (decisioni P1, P2, P3): non attivi in modalità reale
const nonAttivo = (cosa) => () => ({ ok: false, motivo: cosa + ': non attivo su questo circuito' });
export const buono = () => null;
export const acquistaBuonoSimulato = nonAttivo('Buoni regalo');
export const recensisci = nonAttivo('Recensioni');
export const segnalaRecensione = nonAttivo('Segnalazioni delle recensioni');
export const annullaExtraDaLink = nonAttivo('Annullamento del singolo extra');
export const prenotazioniAccount = () => [];

// ───────── Account del pilota (account KartLab Pro esistente, accesso con email e password; dietro CONFIG.accountPiloti) ─────────
// Le funzioni del database riconoscono il pilota dal suo token; nessun dato fiscale, nessuna modifica all'accesso.
const cacheMie = { iscrizioni: [], profilo: null, avvisi: [] };
export const pilotiAttivi = () => !!CONFIG.accountPiloti;
export function account() {
  const s = CONFIG.accountPiloti && sessioneAttiva(); if (!s || !s.utente) return null;
  const u = s.utente, m = u.user_metadata || {};
  return { id: u.id, email: u.email, nome: m.nome || m.full_name || m.name || u.email, buoni: [] };
}
export async function caricaMie() {
  if (!account()) return;
  const [isc, prof, avv] = await Promise.all([rpc('ikerbs_mie_iscrizioni'), rpc('ikerbs_mio_profilo'), rpc('ikerbs_miei_avvisi')]);
  Object.assign(cacheMie, { iscrizioni: isc || [], profilo: prof || null, avvisi: avv || [] });
}
export async function accediPilota(email, password) {
  if (!CONFIG.accountPiloti) return { ok: false, motivo: 'Gli account dei piloti non sono ancora attivi' };
  try { await accedi(email, password); await caricaMie().catch(() => {}); notifica('account'); return { ok: true }; }
  catch (e) { return { ok: false, motivo: e.message }; }
}
export async function esciPilota() { await esci(); Object.assign(cacheMie, { iscrizioni: [], profilo: null, avvisi: [] }); notifica('account'); }

// ═════════ Gestionale ═════════
export async function caricaCircuiti() {
  if (CONFIG.soloRental) { cache.circuiti = await rpc('miei_circuiti_pista', {}, { schema: 'comune' }); cache.soloRental = true; return cache.circuiti; }
  try { cache.circuiti = await rpc('miei_circuiti'); cache.soloRental = false; }
  catch (e) {
    /* RNT-02: schema keipaddock non ancora installato (funzione assente) → KeiPaddock Manager «solo Rental» sul database comune */
    if (!(e.stato === 404 || e.codice === 'PGRST202' || e.codice === 'PGRST106')) throw e;
    cache.circuiti = await rpc('miei_circuiti_pista', {}, { schema: 'comune' }); cache.soloRental = true;
  }
  return cache.circuiti;
}
export const soloRental = () => !!cache.soloRental;
export async function caricaSede(circuito) { if (cache.soloRental) { cache.sedi[circuito] = null; return null; } const d = await rpc('sede_completa', { p_circuito: circuito }); cache.sedi[circuito] = d ? inSede(d) : null; return cache.sedi[circuito]; }
// Ruolo del server → ruolo delle schermate (le regole vere restano in keipaddock.puo)
const RUOLO_UI = { titolare: 'titolare', amministratore: 'titolare', gestore: 'operatore', operatore: 'operatore', cassa: 'cassa', lettore: 'lettore' };
export function gestionale(sessione, circuito) {
  const c = (cache.circuiti || []).find(x => x.circuito_id === circuito);
  if (!c) return null;
  // KeiPRO entra solo con una delega valida: la fascia «Stai agendo per conto di…» la mostra la shell
  const ctx = c.ruolo === 'delega'
    ? { tipo: 'delega', delega: { id: c.delega, partnerId: circuito, stato: 'attiva', permessi: c.permessi || [] }, permessi: c.permessi || [] }
    : { tipo: 'membro', ruolo: RUOLO_UI[c.ruolo] || 'lettore', permessi: c.permessi || [] };
  const sede = cache.sedi[circuito] ? copia(cache.sedi[circuito]) : null;
  if (cache.soloRental) return { ctx, dati: { soloRental: true, slug: c.slug, nomeCircuito: c.nome, sedi: [{ id: circuito, nome: c.nome }], personale: [], sede: null } };
  return { ctx, dati: sede ? { slug: c.slug, nomeCircuito: c.nome, personale: [], sedi: [{ id: circuito, nome: c.nome }], sede, mascherato: ctx.tipo === 'delega' && !(ctx.permessi || []).includes('dati_personali') } : null };
}
// CAT-MODELLI-01: modelli di kart e di servizio del catalogo KeiPRO (keipaddock.catalogo_modelli); undefined = in caricamento
let cacheModelli;
export function catalogoModelli() {
  if (cacheModelli === undefined) { cacheModelli = null; rpc('catalogo_modelli', {}).then(d => { cacheModelli = d || { kart: [], servizi: [] }; notifica('modelli'); }, () => { cacheModelli = { kart: [], servizi: [] }; }); }
  return cacheModelli;
}
// SERVIZI-PISTA-01: servizi della pista (ristorante, hotel…) chiesti dal pilota con l'account, confermati dalla pista nel Manager
export async function richiediStruttura(slug, id, r) { return await rpc('richiedi_struttura', { p_slug: slug, p_struttura: id, r }) || { ok: false, motivo: 'Risposta vuota' }; }
let cacheMieStr;
export function mieRichiesteStrutture() {
  if (!account()) return [];
  if (cacheMieStr === undefined) { cacheMieStr = null; rpc('mie_richieste_strutture').then(d => { cacheMieStr = d || []; notifica('strutture'); }, () => { cacheMieStr = []; }); }
  return cacheMieStr || [];
}
export async function annullaRichiestaStruttura(id) { const r = await rpc('annulla_richiesta_struttura', { p_id: id }); cacheMieStr = undefined; notifica('strutture'); return r; }
export function ricaricaMieRichiesteStrutture() { cacheMieStr = undefined; }
const cacheRichStr = {};
export function richiesteStrutture(circuito) {
  if (!(circuito in cacheRichStr)) { cacheRichStr[circuito] = undefined; rpc('richieste_strutture_pista', { p_circuito: circuito }).then(d => { cacheRichStr[circuito] = d || []; notifica('strutture'); }, () => { cacheRichStr[circuito] = null; notifica('strutture'); }); }
  return cacheRichStr[circuito];
}
export async function decidiRichiestaStruttura(circuito, id, stato, risposta) {
  const r = await rpc('decidi_richiesta_struttura', { p_id: id, p_stato: stato, p_risposta: risposta || null });
  delete cacheRichStr[circuito]; notifica('strutture'); return r;
}
// POS-01: posizione e lunghezza della pista dal catalogo (keipaddock.pista_circuito); undefined = in caricamento, null = non letta
const cachePista = {};
export function pistaCircuito(circuito) {
  if (!(circuito in cachePista)) { cachePista[circuito] = undefined; rpc('pista_circuito', { p_circuito: circuito }).then(d => { cachePista[circuito] = d || {}; notifica('pista'); }, () => { cachePista[circuito] = null; notifica('pista'); }); }
  return cachePista[circuito];
}
export const nomePartner = (id) => { const c = (cache.circuiti || []).find(x => x.circuito_id === id); return c ? c.nome : null; };
export function nomeCliente(sede, b) {
  if (!b.cliente) return 'Cliente anonimo alla cassa';
  const c = sede.clienti.find(x => x.id === b.cliente);
  return c ? c.nome : 'Cliente non disponibile';
}
export const scegliSede = () => {};

const PARTI = ['cfg', 'risorse', 'tipologie', 'modelli', 'servizi', 'extra', 'portale'];
const uguale = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const futuro = (l) => l.filter(x => x.data >= oggi()).map(x => { const y = { ...x }; delete y.circuito_id; return y; });
/**
 * Traduce una modifica della sede in chiamate al server. Restituisce l'elenco delle operazioni (per le prove).
 * Le operazioni non previste nel perimetro di lancio si rifiutano invece di perdersi in silenzio.
 */
export function operazioni(prima, dopo) {
  const op = [];
  const doc = {}; for (const k of PARTI) if (!uguale(prima[k], dopo[k])) doc[k] = dopo[k];
  if (Object.keys(doc).length) op.push(['salva_sede', { p_circuito: prima.id, p_versione: prima.versione, doc }]);
  const cal = {};
  if (!uguale(futuro(prima.blocchi), futuro(dopo.blocchi))) cal.p_blocchi = futuro(dopo.blocchi);
  if (!uguale(futuro(prima.riduzioni), futuro(dopo.riduzioni))) cal.p_riduzioni = futuro(dopo.riduzioni);
  if (!uguale(futuro(prima.eventi), futuro(dopo.eventi))) cal.p_eventi = futuro(dopo.eventi);
  if (Object.keys(cal).length) op.push(['salva_calendario', { p_circuito: prima.id, p_blocchi: cal.p_blocchi ?? null, p_riduzioni: cal.p_riduzioni ?? null, p_eventi: cal.p_eventi ?? null }]);
  const o = oggi(), a = (prima.operativo || {})[o], b = (dopo.operativo || {})[o];
  if (!uguale(a, b) && b) op.push(['pista', { p_circuito: prima.id, p_azione: b.stato === 'chiusa' ? 'chiudi' : 'apri', p_motivo: b.motivo || null }]);
  const vecchie = new Map(prima.prenotazioni.map(x => [x.id, x]));
  for (const x of dopo.prenotazioni) {
    const v = vecchie.get(x.id);
    if (!v) {
      const cl = dopo.clienti.find(k => k.id === x.cliente) || {};
      op.push(['nuova_prenotazione', { p_circuito: prima.id, r: { chiave: chiaveDi(x.id), data: x.data, ora: x.ora, servizio: x.servizio, turni: x.turni, piloti: x.piloti, modello: x.modello || null, stato: x.stato,
        provenienza: x.provenienza && x.provenienza.tecnica, dichiarata: x.provenienza && x.provenienza.dichiarata, note: x.note, nome: cl.nome, prefisso: cl.prefisso, telefono: cl.telefono, email: cl.email, lingua: cl.lingua } }]);
      continue;
    }
    if (v.stato !== x.stato) op.push(['cambia_stato', { p_id: x.id, p_versione: v.versione, p_stato: x.stato, p_motivo: x.motivo || null }]);
    if (!uguale(v.kart || [], x.kart || [])) op.push(['assegna_kart', { p_id: x.id, p_kart: x.kart || [] }]);
    const resto = (y) => { const z = { ...y }; for (const k of ['stato', 'blocco', 'motivo', 'versione', 'priorita', 'kart', 'vista_il', 'annullata_il', 'annullata_da']) delete z[k]; return z; };
    if (!uguale(resto(v), resto(x)) && v.stato === x.stato) op.push(['non_supportata', { motivo: 'Modifica della prenotazione non prevista nel perimetro di lancio', id: x.id }]);
  }
  // Fermo per sicurezza: uno nuovo si applica, uno segnato come riaperto si riapre con le verifiche dichiarate
  const fermiPrima = new Map((prima.fermi || []).map(f => [f.id, f]));
  for (const f of dopo.fermi || []) {
    const v = fermiPrima.get(f.id);
    if (!v && !f.riaperto) op.push(['ferma_sicurezza', { p_circuito: prima.id, p_perimetro: f.perimetro, p_riferimento: f.riferimento || null, p_motivo: f.motivo }]);
    else if (v && f.riaperto && !v.riaperto) op.push(['riapri_sicurezza', { p_id: f.id, p_verifiche: f.riaperto.verifiche }]);
  }
  return op;
}
/** Chiave di idempotenza della prenotazione creata nel browser: casuale, una per tentativo, riusata se lo stesso invio si ripete (T6). */
const chiavi = new Map();
const chiaveDi = (id) => { if (!chiavi.has(id)) chiavi.set(id, 'nuova:' + nuovoCodice()); return chiavi.get(id); };
let coda = Promise.resolve();
export function scriviSede(circuito, fn) {
  const prima = cache.sedi[circuito]; if (!prima) return;
  const dopo = copia(prima); fn(dopo); M.invalida(dopo);
  const ops = operazioni(prima, dopo);
  cache.sedi[circuito] = dopo;                                   // si vede subito; il server conferma o smentisce
  coda = coda.then(async () => {
    const errori = [];
    for (const [nome, args] of ops) {
      if (nome === 'non_supportata') { errori.push(args.motivo); continue; }
      try { const r = await rpc(nome, args); if (r && r.ok === false) errori.push(r.motivo || 'Operazione rifiutata'); } catch (e) { errori.push(e.message); }
    }
    await caricaSede(circuito).catch(e => errori.push('Ricarica non riuscita: ' + e.message));
    notifica(errori.length ? { errore: errori.join(' · ') } : 'sede');
  });
  return coda;
}
export const scriviGestionale = scriviSede;
export function applicaModifica(circuito, id, accetta) {
  coda = coda.then(async () => { let err = null; try { const r = await rpc('applica_modifica', { p_id: id, p_accetta: accetta }); if (r && r.ok === false) err = r.motivo; } catch (e) { err = e.message; }
    await caricaSede(circuito).catch(() => {}); notifica(err ? { errore: err } : 'sede'); });
  return { ok: true, inCorso: true };
}
export function chiudiGiornata(circuito, data, certificati) {
  const lista = Object.entries(certificati || {}).map(([id, v]) => ({ id, presentato: !!v.presentato, servito: !!v.servito }));
  coda = coda.then(async () => { let err = null; try { await rpc('chiudi_giornata', { p_circuito: circuito, p_data: data, certificati: lista }); } catch (e) { err = e.message; }
    await caricaSede(circuito).catch(() => {}); notifica(err ? { errore: err } : 'sede'); });
  const servite = lista.filter(x => x.servito).length;
  return { ok: true, inCorso: true, servite, sospese: lista.length - servite };
}
// Revisione KeiPRO della prima pubblicazione
export async function caricaDaApprovare() { cache.approvare = await rpc('da_approvare'); return cache.approvare; }
export function serviziDaApprovare() {
  const T = { servizio: 'sv', mezzo: 'mz', prezzi: 'pz' };
  return (cache.approvare || []).map(x => ({ id: 'g:' + T[x.tipo] + ':' + x.circuito_id + ':' + x.id, partnerId: x.circuito_id, nome: (x.tipo === 'mezzo' ? 'Mezzo «' + x.nome + '»' : x.tipo === 'prezzi' ? 'Prezzi nuovi di «' + x.nome + '»' : x.nome) + ' · ' + x.circuito,
    modello: x.tipo === 'prezzi' ? 'servizio' : x.tipo, prima: x.tipo !== 'prezzi', controlli: x.tipo === 'prezzi' ? prezziProposti(x.dettaglio) : x.tipo === 'servizio' ? (x.dettaglio.tipo === 'accesso' ? 'accesso pista · ' + (x.dettaglio.fasce || []).length + ' fasce' : 'durata ' + x.dettaglio.durata + ' min · capacità ' + x.dettaglio.capacita) : [x.dettaglio.marca, x.dettaglio.modello].filter(Boolean).join(' ') }));
}
const prezziProposti = (sv) => (sv.fasceProposte || []).map(f => { const v = (sv.fasce || []).find(x => x.id === f.id); const e = (p) => (p && p.modo === 'importo' ? p.euro + ' €' : 'da impostare'); return f.nome + ': ' + e(v && v.prezzo) + ' → ' + e(f.prezzo); }).join(' · ');
function decidi(id, approva, motivo) {
  const g = /^g:(sv|mz|pz):([^:]+):(.+)$/.exec(id); if (!g) return;
  coda = coda.then(async () => { let err = null; try { await rpc('decidi_pubblicazione', { p_circuito: g[2], p_tipo: { sv: 'servizio', mz: 'mezzo', pz: 'prezzi' }[g[1]], p_id: g[3], p_approva: approva, p_motivo: motivo || null }); } catch (e) { err = e.message; }
    await caricaDaApprovare().catch(() => {}); notifica(err ? { errore: err } : 'approvazioni'); });
  return coda;
}
export const approvaServizio = (id) => decidi(id, true);
export const rifiutaServizio = (id, motivo) => decidi(id, false, motivo);


// ---------- Admin · Partner (D1–D4): letture dal database filtrate per ruolo, azioni sulle funzioni della migrazione 5
const VITA_DB = { attiva: 'eser', in_attivazione: 'att', sospesa: 'sosp', bozza: 'bozza', cessata: 'sosp' };
const PACCO = (x) => !x ? 'no' : x.attivazione === 'attivo' ? 'act' : x.attivazione === 'in_attivazione' ? 'att' : x.attivazione === 'sospeso' ? 'susp' : x.autorizzato ? 'auth' : 'no';
const NOMI_PACCHI = { hub: 'Hub', rental: 'Rental', eventi: 'Eventi' };
const ST_TAPPA_DB = { completata: 'done', in_corso: 'run', da_fare: 'todo', non_applicabile: 'na', bloccata: 'block' };
const BLOCCA = { 1: '2–12', 2: '3–12', 3: '4–12', 4: '—', 5: '6, 7', 6: '7, 11', 7: '8', 8: '11, 12', 9: '—', 10: '11', 11: '12', 12: '—' };
const giornoIt = (x) => x ? String(x).slice(0, 10) : null;
export async function caricaPartner() { cache.partner = await rpc('admin_partner'); return cache.partner; }
export async function caricaTappe(pid) { cache.tappe[pid] = await rpc('stato_attivazione', { p_org: pid }); return cache.tappe[pid]; }
export function partnerElenco(sessione) {
  return (cache.partner || []).map(p => {
    if (!p.nome) return { id: p.id, nome: String(p.id).slice(0, 8).toUpperCase(), statoTecnico: p.stato, incidente: false };
    const sospesa = (p.sospensioni || []).some(s => ['attiva', 'in_verifica'].includes(s.stato));
    const a = p.accordo;
    return {
      id: p.id, nome: p.nome, vita: sospesa ? 'sosp' : VITA_DB[p.stato] || 'bozza', dal: giornoIt(p.creato), statoTecnico: p.stato,
      pacchetti: Object.fromEntries(Object.entries(NOMI_PACCHI).map(([k, n]) => [n, PACCO((p.pacchetti || {})[k])])),
      pacchettiDb: p.pacchetti || {},
      soggetti: (p.soggetti || []).map(s => ({ denominazione: s.denominazione, codiceFiscale: s.codiceFiscale || null, tipo: 'soggetto ' + s.ruolo })),
      strutture: (p.strutture || []).map(s => ({ id: s.id, nome: s.nome, luogo: s.luogo || 'Luogo di erogazione da completare' })),
      accordo: a ? { rif: a.rif, registrato: a.registrato, stato: a.stato, dal: a.dal, al: a.al, tipo: p.inVigore ? 'ok' : 'warn',
        validita: p.inVigore ? 'In vigore' + (a.al ? ' fino al ' + a.al.split('-').reverse().join('/') : '') : 'Non in vigore (' + a.stato.replace('_', ' ') + ')' }
        : { rif: '—', registrato: false, tipo: 'warn', validita: 'Nessun accordo registrato' },
      deleghe: (p.deleghe || []).map(d => ({ id: d.id, partnerId: p.id, circuito: d.circuito, tipo: d.tipo.replace('_', ' '), nome: d.nome, perimetro: (d.permessi || []).join(', ') || 'nessun permesso',
        permessi: d.permessi, concessaDa: 'KeiPRO · decisa dal responsabile del partner', scadenza: giornoIt(d.scadenza), stato: d.stato, valida: d.valida })),
      sospensioni: p.sospensioni || [],
    };
  });
}
export const deleghePartner = (id) => (partnerElenco().find(p => p.id === id) || { deleghe: [] }).deleghe;
export function tappe(sessione, pid) {
  return (cache.tappe[pid] || []).map(t => ({ n: t.n, nome: t.nome, umana: t.approvazione_umana, condizione: t.condizione, chi: t.responsabile, blocca: BLOCCA[t.n],
    stato: ST_TAPPA_DB[t.stato] || 'todo', statoDb: t.stato, perche: t.motivo || (t.bloccata_da ? 'Aspetta le tappe ' + t.bloccata_da.join(', ') : null) }));
}
/** Azione dell'Admin: la esegue il database, poi si rilegge tutto. L'errore del server arriva alla schermata così com'è. */
async function azioneAdmin(nome, args, pid) {
  try { const r = await rpc(nome, args); await caricaPartner(); if (pid) await caricaTappe(pid).catch(() => {}); notifica('partner'); return { ok: true, r }; }
  catch (e) { return { ok: false, errore: e.message }; }
}
export const cercaSoggetto = (q) => rpc('cerca_soggetto', { p_identificativo: q });
export const creaPartner = (x) => azioneAdmin('crea_partner', { p_nome: x.nome, p_denominazione: x.denominazione, p_codice_fiscale: x.codice, p_partita_iva: x.partitaIva || null });
export const registraAccordo = (pid, x) => azioneAdmin('registra_accordo', { p_org: pid, p_riferimento: x.rif, p_tipo: x.tipo || 'adesione', p_stato: x.stato, p_dal: x.dal || null, p_al: x.al || null }, pid);
export const autorizzaPacchetto = (pid, pacchetto) => azioneAdmin('autorizza_pacchetto', { org: pid, p: pacchetto }, pid);
export const aggiornaTappa = (pid, n, stato, motivo) => azioneAdmin('aggiorna_tappa', { p_org: pid, p_n: n, p_stato: stato, p_motivo: motivo || null }, pid);
export const proponiDelega = (pid, x) => azioneAdmin('proponi_delega', { p_org: pid, p_tipo: x.tipo, p_nome: x.nome, p_circuito: x.circuito || null, p_permessi: x.permessi, p_scadenza: x.scadenza });
export const revocaDelega = (id, motivo, circuito) => circuito
  ? rpc('revoca_delega', { p_id: id, p_motivo: motivo }).then(() => caricaDelegheCircuito(circuito)).then(() => { notifica('deleghe'); return { ok: true }; }, e => ({ ok: false, errore: e.message }))
  : azioneAdmin('revoca_delega', { p_id: id, p_motivo: motivo });
export const sospendi = (pid, x) => azioneAdmin('sospendi', { p_org: pid, p_tipo: x.tipo, p_perimetro: x.perimetro || 'partner', p_riferimento: x.riferimento || null, p_motivo: x.motivo, p_dal: x.dal || null, p_fine_prevista: x.fine || null });
export const ripristinaSospensione = (id, verifica) => azioneAdmin('ripristina_sospensione', { p_id: id, p_verifica: verifica });

// ---------- Gestionale · deleghe a KeiPRO decise dal Titolare (decisione 6)
export async function caricaDelegheCircuito(circuito) { cache.deleghe[circuito] = await rpc('deleghe_circuito', { p_circuito: circuito }); return cache.deleghe[circuito]; }
export const delegheCircuito = (circuito) => cache.deleghe[circuito] || [];
export const decidiDelega = (id, approva, circuito) => rpc('decidi_delega', { p_id: id, p_approva: approva, p_motivo: null })
  .then(() => caricaDelegheCircuito(circuito)).then(() => { notifica('deleghe'); return { ok: true }; }, e => ({ ok: false, errore: e.message }));

/** Carica ciò che serve alla rotta prima di disegnare (pagina pubblica, prenotazione, gestionale, revisione). */
export async function prepara(parti, connesso) {
  if (parti[0] === 'portale') {
    if (parti[1] === 'c' && parti[2]) await caricaPubblico(parti[2]);
    else if (!parti[1] || parti[1] === 'kart-proprio') await caricaElencoPubblico().catch(() => {});   // DIR-CIRCUITI-01: la home elenca i circuiti pubblicati
    else if (parti[1] === 'gare') await (parti[2] === 'campionato' ? caricaCampionato(parti[3]) : parti[2] ? caricaGara(parti[2]) : Promise.all([caricaGare(), caricaCampionati().catch(() => {})]));
    else if (parti[1] === 'p' && parti[2]) await caricaDaCodice(parti[2]);
    if (account() && ['mie', 'account', 'gare'].includes(parti[1])) await caricaMie().catch(() => {});
    return;
  }
  if (!connesso) return;
  if (!cache.circuiti) await caricaCircuiti();
  if (parti[0] === 'p' && parti[1] && !(parti[1] in cache.sedi)) await caricaSede(parti[1]);
  if (parti[0] === 'admin' && parti[1] === 'catalogo') await caricaDaApprovare();
  if (parti[0] === 'admin' && parti[1] === 'economia') await caricaVersamenti().catch(() => {});
  if (parti[0] === 'admin' && parti[1] === 'partner') { await caricaPartner(); if (parti[2]) await caricaTappe(parti[2]).catch(() => { cache.tappe[parti[2]] = []; }); }
  if (parti[0] === 'p' && parti[1] && parti[2] === 'resa') await caricaResa(parti[1]).catch(() => { cacheResa.pista[parti[1]] = null; });
  if (parti[0] === 'p' && parti[1] && parti[2] === 'valore') await caricaValore(parti[1]).catch(() => { cacheGare.valore[parti[1]] = null; });
  if (parti[0] === 'p' && parti[1] && parti[2] === 'gare') { await caricaGareCircuito(parti[1]).catch(() => { cacheGare.circuito[parti[1]] = []; }); await caricaCampionatiCircuito(parti[1]).catch(() => { cacheCampCirc[parti[1]] = []; }); if (!parti[3] || parti[3] === 'campionato') await caricaIscrittiCamp(parti[1]); if (parti[3] && parti[3] !== 'campionato') await caricaIscritti(parti[3]).catch(() => { cacheGare.iscritti[parti[3]] = []; }); }
  if (parti[0] === 'p' && parti[1] && parti[2] === 'gestione' && parti[3] === 'pers') await caricaDelegheCircuito(parti[1]).catch(() => { cache.deleghe[parti[1]] = []; });
}
// ---------- KeiPaddock · Gare (keipaddock.ikerbs_gare e ikerbs_gara, lettura anonima; iscrizione solo con l'account)
const cacheGare = { elenco: null, dettaglio: {}, circuito: {}, iscritti: {}, valore: {} };
export async function caricaGare() { cacheGare.elenco = await rpc('ikerbs_gare', {}, { anonimo: true }) || []; return cacheGare.elenco; }
export async function caricaGara(slug) { cacheGare.dettaglio[slug] = await rpc('ikerbs_gara', { p_slug: slug }, { anonimo: true }); return cacheGare.dettaglio[slug]; }
export const gare = () => cacheGare.elenco || [];
export const gara = (slug) => cacheGare.dettaglio[slug] || null;
export async function iscriviGara(slug, r) { const e = await rpc('ikerbs_iscrivi_gara', { p_slug: slug, r }); if (e && e.ok) await Promise.all([caricaGara(slug).catch(() => {}), caricaMie().catch(() => {})]); return e; }
export const mieIscrizioni = () => (account() ? copia(cacheMie.iscrizioni) : []);
export const mioProfilo = () => (account() ? cacheMie.profilo : null);
export const annullaIscrizione = (id) => rpc('ikerbs_annulla_iscrizione', { p_id: id }).then(r => caricaMie().catch(() => {}).then(() => r), e => ({ ok: false, motivo: e.message }));
// KeiPaddock Manager · Gare (gare_del_circuito, salva_gara, iscritti_gara, segna_iscrizione, segna_quota_saldata)
export async function caricaGareCircuito(pid) { cacheGare.circuito[pid] = await rpc('gare_del_circuito', { p_circuito: pid }) || []; return cacheGare.circuito[pid]; }
export async function caricaIscritti(id) { cacheGare.iscritti[id] = await rpc('iscritti_gara', { p_gara: id }) || []; return cacheGare.iscritti[id]; }
export const gareCaricate = () => true;
export const gareCircuito = (sessione, pid) => cacheGare.circuito[pid] || [];
export const iscrittiGara = (sessione, pid, id) => cacheGare.iscritti[id] || [];
const dopo = (pid, id) => (r) => Promise.all([caricaGareCircuito(pid), id ? caricaIscritti(id) : null]).then(() => { notifica('gare'); return r; });
export const salvaGara = (sessione, pid, d) => rpc('salva_gara', { p_circuito: pid, d }).then(r => dopo(pid, d.id)(r));
/** Locandina: il file va nel bucket pubblico «locandine», cartella del circuito; poi keipaddock.gara_locandina la collega alla gara (null = togli). */
export async function locandinaGara(sessione, pid, g, file) {
  let percorso = null;
  if (file) {
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg', nome = pid + '/' + String(g.slug).slice(0, 50) + '-' + Date.now() + '.' + ext;
    const t = await tokenFresco();
    const r = await fetch(CONFIG.supabase.url + '/storage/v1/object/locandine/' + nome, { method: 'POST', headers: { apikey: CONFIG.supabase.chiave, Authorization: 'Bearer ' + t, 'Content-Type': file.type, 'x-upsert': 'true', 'cache-control': '3600' }, body: file });
    if (!r.ok) { const j = await r.json().catch(() => ({})); return { ok: false, motivo: j.message || j.error || 'Caricamento non riuscito (' + r.status + ')' }; }
    percorso = 'locandine/' + nome;
  }
  return rpc('gara_locandina', { p_id: g.id, p_immagine: percorso }).then(x => dopo(pid, g.id)(x));
}
export const urlBase = () => CONFIG.supabase.url;
/** Logo, copertina e foto della sede nel bucket pubblico «circuiti» (cartella del circuito). Ritorna l'indirizzo pubblico. */
export async function caricaFotoCircuito(pid, tipo, file) {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg', nome = pid + '/' + tipo + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext;
  const t = await tokenFresco();
  const r = await fetch(CONFIG.supabase.url + '/storage/v1/object/circuiti/' + nome, { method: 'POST', headers: { apikey: CONFIG.supabase.chiave, Authorization: 'Bearer ' + t, 'Content-Type': file.type, 'cache-control': '3600' }, body: file });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || j.error || 'errore ' + r.status); }
  return CONFIG.supabase.url + '/storage/v1/object/public/circuiti/' + nome;
}
export const segnaIscrizione = (sessione, pid, id, st, lic, gara) => rpc('segna_iscrizione', { p_id: id, p_stato: st || null, p_licenza: lic || null, p_motivo: null }).then(dopo(pid, gara));
export const segnaQuotaSaldata = (sessione, pid, id, gara) => rpc('segna_quota_saldata', { p_id: id, p_motivo: null }).then(dopo(pid, gara));
// KeiPaddock Manager · Valore da KeiPaddock (keipaddock.valore_ikerbs): mese corrente; i nomi dei campi diventano quelli della demo
export async function caricaValore(pid, mese) {
  const m = await rpc('valore_ikerbs', { p_circuito: pid, p_mese: (mese || oggi().slice(0, 7)) + '-01' });
  cacheGare.valore[pid + ':' + (mese || oggi().slice(0, 7))] = m && { prenotazioni: m.prenotazioni, noShow: m.no_show, disdette: m.disdette, svolte: m.svolte, gareSvolte: m.gare_svolte || 0, piloti: m.piloti,
    baseCent: m.base_cent, quotaCent: m.quota_cent, ivaPct: m.iva_pct, percentuali: [...new Set((m.righe || []).map(r => Number(r.pct)))], chiuso: m.chiuso, anomalie: m.anomalie || [],
    segnalazioniAperte: m.segnalazioni_aperte, gare: m.gare, righe: (m.righe || []).map(r => ({ tipo: r.tipo, data: String(r.turno_inizio).slice(0, 10), ora: String(r.turno_inizio).slice(11, 16), codice: r.codice_pilota,
      esito: r.esito, piloti: r.piloti, prezzoCent: r.prezzo_pilota_cent, baseCent: r.base_cent, quotaCent: r.quota_cent, pct: r.pct })) };
  return cacheGare.valore;
}
export const ikbValore = (sessione, pid, mese) => cacheGare.valore[pid + ':' + mese] || null;
// KeiPaddock · Direzione: versamenti gare alle piste e rimborsi (keipaddock.versamenti_direzione, prepara_versamento, segna_versato, segna_rimborso)
let cacheVers = null;
export async function caricaVersamenti() {
  const d = await rpc('versamenti_direzione', {});
  cacheVers = { circuiti: (d.circuiti || []).map(k => ({ sede: k.circuito_id, circuito: k.circuito, frequenza: k.frequenza || 'non impostata', prossima: k.prossima_scadenza, daVersareCent: k.da_versare_cent,
    piloti: null, versamenti: k.versamenti || [] })), rimborsi: d.rimborsi || [] };
  return cacheVers;
}
export const versamentiDirezione = () => cacheVers || { circuiti: [], rimborsi: [] };
const poiVers = (r) => caricaVersamenti().then(() => { notifica('versamenti'); return r; });
export const preparaVersamento = (sessione, circuito) => rpc('prepara_versamento', { p_circuito: circuito }).then(poiVers);
export const segnaVersato = (sessione, id, rif) => rpc('segna_versato', { p_id: id, p_riferimento: rif }).then(poiVers);
export const segnaRimborso = (sessione, id, rif) => rpc('segna_rimborso', { p_id: id, p_rif: rif }).then(poiVers);
export const impostaFrequenza = (sessione, circuito, f) => rpc('imposta_frequenza_versamenti', { p_circuito: circuito, p_frequenza: f, p_motivo: 'Accordo con la pista' }).then(poiVers);
// Campionati e avvisi (keipaddock.ikerbs_campionati, ikerbs_campionato, segna_posizione, assegna_prova, salva_campionato)
const cacheCamp = { elenco: [], uno: {} };
export async function caricaCampionati() { cacheCamp.elenco = await rpc('ikerbs_campionati', {}, { anonimo: true }) || []; }
export async function caricaCampionato(slug) { cacheCamp.uno[slug] = await rpc('ikerbs_campionato', { p_slug: slug }, { anonimo: true }); }
export const campionati = () => cacheCamp.elenco;
export const campionato = (slug) => { const k = cacheCamp.uno[slug]; return k && { ...k, prove: k.prove || [], classifica: (k.classifica || []).map(r => ({ ...r, scartate: r.scartate || [] })) }; };
export const mieiAvvisi = () => (account() ? copia(cacheMie.avvisi) : []);
/** Segna letto subito sullo schermo; il database lo registra (ikerbs_avviso_letto) e la prossima lettura lo conferma. */
export function avvisoLetto(id) { const v = cacheMie.avvisi.find(x => x.id === id); if (v) v.letto = true; rpc('ikerbs_avviso_letto', { p_id: id }).catch(() => {}); return { ok: !!v }; }
export const segnaPosizione = (sessione, pid, id, pos, gara) => rpc('segna_posizione', { p_id: id, p_posizione: pos }).then(dopo(pid, gara));
export const assegnaProva = (sessione, pid, gara, camp, prova) => rpc('assegna_prova', { p_gara: gara, p_campionato: camp, p_prova: prova }).then(dopo(pid, gara));
// Manager: campionati del circuito con lo storico del punteggio (keipaddock.campionati_del_circuito, migrazione 20261201180000)
const cacheCampCirc = {};
export async function caricaCampionatiCircuito(pid) { cacheCampCirc[pid] = await rpc('campionati_del_circuito', { p_circuito: pid }) || []; }
export const campionatiCircuito = (sessione, pid) => (cacheCampCirc[pid] || []).map(k => ({ ...k, storia: k.storia || [], classifica: (k.classifica || []).map(r => ({ ...r, scartate: r.scartate || [] })) }));
export const salvaCampionato = (sessione, pid, d) => rpc('salva_campionato', { p_circuito: pid, d })
  .then(r => (r && r.ok ? caricaCampionatiCircuito(pid).then(() => r) : r), e => ({ ok: false, motivo: e.message }));
// KPD-SWS-01: campionato in Formato SWS con tutte le tappe (crea_campionato_sws), esito DNF/DSQ, ghost e soprannome (segna_esito_gara)
export const creaCampionatoSws = (sessione, pid, d) => rpc('crea_campionato_sws', { p_circuito: pid, d })
  .then(r => (r && r.ok ? Promise.all([caricaCampionatiCircuito(pid), caricaGareCircuito(pid)]).then(() => { notifica('gare'); return r; }) : r), e => ({ ok: false, motivo: e.message }));
export const segnaEsitoGara = (sessione, pid, id, esito, sws, gara) => rpc('segna_esito_gara', { p_id: id, p_esito: esito || null, p_sws: sws || null }).then(dopo(pid, gara), e => ({ ok: false, motivo: e.message }));
// KPD-ACI-01: campionato in un formato (crea_campionato_formato), risultati delle sessioni (segna_aci_gara)
export const creaCampionatoFormato = (sessione, pid, formato, d) => rpc('crea_campionato_formato', { p_circuito: pid, p_formato: formato, d })
  .then(r => (r && r.ok ? Promise.all([caricaCampionatiCircuito(pid), caricaGareCircuito(pid)]).then(() => { notifica('gare'); return r; }) : r), e => ({ ok: false, motivo: e.message }));
export const segnaAciGara = (sessione, pid, id, aci, gara) => rpc('segna_aci_gara', { p_id: id, p_aci: aci }).then(dopo(pid, gara), e => ({ ok: false, motivo: e.message }));
export const _cache = cache;   // solo per le prove
// PADDOCK-RESA-01 · Quanto produce ogni pista (keipaddock.resa_pista, resa_piste, imposta_pct_pass): i numeri si calcolano in diretta nel database
const cacheResa = { pista: {}, piste: {} };
export async function caricaResa(pid) { cacheResa.pista[pid] = await rpc('resa_pista', { p_circuito: pid }); return cacheResa.pista[pid]; }
export const resaPista = (sessione, pid) => cacheResa.pista[pid] || null;
export async function caricaResaPiste(mese) { cacheResa.piste[mese] = await rpc('resa_piste', { p_mese: mese + '-01' }); return cacheResa.piste[mese]; }
export const resaPiste = (sessione, mese) => cacheResa.piste[mese] || null;
// QUOTE-QR-01: importi alla pista per ogni abbonamento nuovo dal QR (keipaddock.imposta_quote_qr, solo Direzione)
export const impostaQuoteQr = (sessione, pid, rentalCent, privatoCent, dal, motivo) => rpc('imposta_quote_qr', { p_circuito: pid, p_rental_cent: rentalCent, p_privato_cent: privatoCent, p_dal: dal, p_motivo: motivo })
  .then(() => caricaResaPiste(dal.slice(0, 7)).catch(() => {})).then(() => ({ ok: true }), e => ({ ok: false, motivo: e.message }));
export const impostaPctPass = (sessione, pid, pct, dal, motivo) => rpc('imposta_pct_pass', { p_circuito: pid, p_pct: pct, p_dal: dal, p_motivo: motivo })
  .then(() => caricaResaPiste(dal.slice(0, 7)).catch(() => {})).then(() => ({ ok: true }), e => ({ ok: false, motivo: e.message }));

// ---------- PADDOCK-DASHBOARD-01 · Dashboard unica
// Coda di approvazioni e funnel del QR: keipaddock.approvazioni_elenco, decidi_approvazione, funnel_qr (migrazione 20261210090000).
// Si accendono con CONFIG.dashboardDb quando la migrazione è applicata in produzione (ok di Salvo). Finché è spento:
// la coda risulta «non collegata» (null) e il funnel «Non collegato», mai vuoti o a zero per finta.
const cacheDash = { coda: null, funnel: {}, chiesto: false };
const TIPI_AP = { pagamento: 'Pagamento in uscita', contratto: 'Contratto', prezzo: 'Cambio di prezzo', pubblicazione: 'Pubblicazione', azione: 'Azione su KartLab Pro' };
const quando = (t) => t ? new Date(t).toLocaleString('it-IT', { ...ROMA, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
export async function caricaApprovazioni() {
  const r = await rpc('approvazioni_elenco');
  cacheDash.coda = (r || []).map(a => ({ id: a.id, tipo: a.tipo, tipoNome: TIPI_AP[a.tipo] || a.tipo, titolo: a.titolo, dettaglio: a.dettaglio, pista: a.circuito_id, pistaNome: a.circuito,
    chi: a.chi, quando: quando(a.chiesta_il), stato: a.stato, decisaIl: quando(a.decisa_il), motivo: a.motivo,
    azione: a.azione || null, esito: a.esito || null, eseguita: quando(a.eseguita_il) }));
  return cacheDash.coda || undefined;   // undefined: in caricamento
}
export function approvazioni() {
  if (!CONFIG.dashboardDb) return null;
  if (!cacheDash.coda && !cacheDash.chiesto) { cacheDash.chiesto = true; caricaApprovazioni().then(() => notifica('approvazioni'), () => { cacheDash.errore = true; notifica('approvazioni'); }); }
  if (cacheDash.errore && !cacheDash.coda) return null;   // non letta: «non collegata», mai una coda vuota per finta
  return cacheDash.coda || undefined;   // undefined: in caricamento
}
export function decidiApprovazione(sessione, id, approva, motivo) {
  if (!CONFIG.dashboardDb) return { ok: false, motivo: 'Coda non ancora collegata al database' };
  const p = rpc('decidi_approvazione', { p_id: id, p_approva: approva, p_motivo: motivo || null });
  p.then(() => caricaApprovazioni(), e => notifica({ errore: e.message })).then(() => notifica('approvazioni'));
  return { ok: true, attesa: p };
}
/** MIGRA-BOX-01 Fase B · un'azione del Box in coda (keipaddock.chiedi_azione, migrazione 20261210120000). */
export async function chiediAzione(sessione, r) {
  if (!CONFIG.dashboardDb) return { ok: false, motivo: 'Coda non ancora collegata al database' };
  try { const id = await rpc('chiedi_azione', { p_titolo: r.titolo, p_dettaglio: r.dettaglio || null, p_azione: r.azione }); await caricaApprovazioni().catch(() => {}); notifica('approvazioni'); return { ok: true, id }; }
  catch (e) { return { ok: false, motivo: e.message }; }
}
export async function registraEsito(sessione, id, ok, dati) {
  try { await rpc('registra_esito', { p_id: id, p_ok: ok, p_esito: dati || {} }); } catch (e) { notifica({ errore: 'Esito non registrato: ' + e.message }); }
  await caricaApprovazioni().catch(() => {}); notifica('approvazioni'); return { ok: true };
}
export function funnelQr(sessione, mese, pista) {
  if (!CONFIG.dashboardDb) return null;
  const f = cacheDash.funnel[mese];
  if (f === undefined) { cacheDash.funnel[mese] = null; rpc('funnel_qr', { p_mese: mese + '-01' }).then(d => { cacheDash.funnel[mese] = d; notifica('funnel'); }, () => {}); return null; }
  if (!f || !Array.isArray(f.piste)) return null;
  const righe = pista ? f.piste.filter(p => p.circuito_id === pista) : f.piste;
  return { scansioni: righe.reduce((t, p) => t + (p.scansioni || 0), 0), primoTurno: righe.reduce((t, p) => t + (p.primo_turno || 0), 0) };
}
/** Piste per il selettore in alto: quelle che la resa o l'elenco dei partner hanno già portato, senza nuove richieste. */
export function pisteDashboard() {
  const mesi = Object.keys(cacheResa.piste).sort();
  const r = mesi.length ? cacheResa.piste[mesi[mesi.length - 1]] : null;
  if (r && Array.isArray(r.piste)) return r.piste.map(p => ({ id: p.circuito_id, nome: p.nome }));
  if (Array.isArray(cache.partner)) return cache.partner.map(p => ({ id: p.id || p.organizzazione_id, nome: p.nome })).filter(p => p.id && p.nome);
  return [];
}

// ---------- Cassa: storico vero dei pagamenti di Stripe (keipaddock.pagamenti, migrazione 20261210150000, funzione keipaddock-cassa)
// undefined = in caricamento; { errore } = non letto: mai un elenco vuoto o uno zero al posto di un dato che non c'è.
const cacheCassa = { incassi: undefined, chiesti: false, mesi: {} };
const ultimoGiorno = (mese) => { const [a, m] = mese.split('-').map(Number); return mese + '-' + String(new Date(Date.UTC(a, m, 0)).getUTCDate()).padStart(2, '0'); };
export function incassiMesi() {
  if (!cacheCassa.chiesti) {
    cacheCassa.chiesti = true;
    rpc('incassi_mesi', { p_mesi: 12 }).then(d => { cacheCassa.incassi = d; }, e => { cacheCassa.incassi = { errore: e.message }; }).then(() => notifica('cassa'));
  }
  return cacheCassa.incassi;
}
export function pagamentiMese(mese) {
  if (!(mese in cacheCassa.mesi)) {
    cacheCassa.mesi[mese] = undefined;
    rpc('pagamenti_elenco', { p_da: mese + '-01', p_a: ultimoGiorno(mese) }).then(d => { cacheCassa.mesi[mese] = d || []; }, e => { cacheCassa.mesi[mese] = { errore: e.message }; }).then(() => notifica('cassa'));
  }
  return cacheCassa.mesi[mese];
}
/** «Aggiorna da Stripe»: la funzione keipaddock-cassa rilegge Stripe (sola lettura) e la pagina ricarica i numeri. */
export async function aggiornaCassa() {
  const t = await tokenFresco();
  const r = await fetch(String(CONFIG.supabase.url).replace(/\/$/, '') + '/functions/v1/keipaddock-cassa', { method: 'POST',
    headers: { Authorization: 'Bearer ' + t, apikey: CONFIG.supabase.chiave, 'Content-Type': 'application/json' }, body: JSON.stringify({ azione: 'storico' }) });
  const d = await r.json().catch(() => ({}));
  cacheCassa.chiesti = false; cacheCassa.incassi = undefined; cacheCassa.mesi = {};
  notifica('cassa');
  if (!r.ok || !d.storico || !d.storico.ok) throw new Error((d.storico && d.storico.errore) || d.errore || 'Stripe non letto');
  return d.storico;
}

// ---------- Quota sulle prenotazioni del portale (Direzione 10/12/2026 punto 3: «le condizioni contrattuali delle piste —
// percentuale sui pass e quota prenotazioni — le imposta Salvo dalla Dashboard»). Lettura dal riepilogo del mese
// (keipaddock.riepilogo_quote, condizioni in vigore nel mese), scrittura con keipaddock.imposta_condizione_quota (solo Direzione,
// motivo obbligatorio, periodi che non si sovrappongono, nel registro). Nessuna migrazione: le funzioni esistono già.
const cacheQuota = { mese: null, perPista: undefined };
export function condizioniQuota(circuitoId) {
  const mese = oggi().slice(0, 7);
  if (cacheQuota.mese !== mese) {
    cacheQuota.mese = mese; cacheQuota.perPista = undefined;
    rpc('riepilogo_quote', { p_mese: mese + '-01' }).then(d => { cacheQuota.perPista = Object.fromEntries((d || []).map(m => [m.circuito_id, m.condizioni || []])); },
      e => { cacheQuota.perPista = { errore: e.message }; }).then(() => notifica('quota'));
  }
  if (cacheQuota.perPista === undefined) return undefined;
  if (cacheQuota.perPista.errore) return { errore: cacheQuota.perPista.errore };
  return cacheQuota.perPista[circuitoId] || [];
}
export const impostaQuotaPrenotazioni = (sessione, circuitoId, pct, dal, al, motivo) => {
  if (!sessione || sessione.interno !== 'dir') return Promise.resolve({ ok: false, motivo: 'Solo la Direzione' });
  return rpc('imposta_condizione_quota', { p_circuito: circuitoId, p_pct: pct, p_dal: dal, p_al: al || null, p_motivo: motivo, p_riferimento: null })
    .then(() => { cacheQuota.mese = null; condizioniQuota(circuitoId); return { ok: true }; }, e => ({ ok: false, motivo: e.message }));
};
// KPD-ACCESSO-01: giornata dell'Accesso pista (keipaddock.accesso_giorno, accesso_salva_giorno, accesso_pubblica_giorno, accesso_sposta)
const cacheAcc = {};
export function accessoGiorno(sessione, pid, sv, data) {
  const k = pid + '|' + sv + '|' + data;
  if (!(k in cacheAcc)) { cacheAcc[k] = null; rpc('accesso_giorno', { p_circuito: pid, p_servizio: sv, p_data: data }).then(d => { cacheAcc[k] = d || null; notifica('sede'); }, () => {}); }
  return cacheAcc[k];
}
const ricaricaAcc = (pid, sv, data) => (r) => { delete cacheAcc[pid + '|' + sv + '|' + data]; return caricaSede(pid).then(() => { notifica('sede'); return r; }); };
export const salvaGiornoAccesso = (sessione, pid, sv, data, gruppi) => rpc('accesso_salva_giorno', { p_circuito: pid, p_servizio: sv, p_data: data, p_gruppi: gruppi })
  .then(ricaricaAcc(pid, sv, data), e => ({ ok: false, motivo: e.message }));
export const pubblicaGiornoAccesso = (sessione, pid, sv, data) => rpc('accesso_pubblica_giorno', { p_circuito: pid, p_servizio: sv, p_data: data })
  .then(ricaricaAcc(pid, sv, data), e => ({ ok: false, motivo: e.message }));
export const spostaGruppo = (sessione, pid, id, gruppo, sv, data) => rpc('accesso_sposta', { p_id: id, p_gruppo: gruppo || null })
  .then(ricaricaAcc(pid, sv, data), e => ({ ok: false, motivo: e.message }));

/** Blocco 1 del pacchetto 11/12: la pista apre la prenotazione, non è più «NUOVA» (keipaddock.segna_vista). Si vede subito; il server conferma. */
export function segnaVista(pid, id) {
  const s = cache.sedi[pid], b = s && s.prenotazioni.find(x => x.id === id); if (b) b.vista_il = new Date().toISOString();
  rpc('segna_vista', { p_id: id }).catch(() => {}); return { ok: true };
}
// PRO-02 · professionisti affiliati a KeiPRO: la pista li vede (sola lettura, senza contatti), la Direzione li approva
const cachePro = {};
export async function caricaProfessionisti(pid) { cachePro[pid] = (await rpc('professionisti_manager', { p_circuito: pid })) || []; return cachePro[pid]; }
export const professionisti = (pid) => cachePro[pid] || null;
const cacheProDir = { l: null, chiesto: false, errore: false };
export async function caricaProfessionistiDirezione() {
  // PRO-RICHIESTE-01: quante richieste dei piloti aspettano; se non si leggono l'elenco resta, senza numero
  // QUOTA-PRO-02: lo stato della quota; non letto resta null, mai «da pagare»
  const [l, n, q] = await Promise.all([rpc('professionisti_direzione'), rpc('pro_richieste_attese').catch(() => ({})), rpc('pro_quote_elenco').catch(() => null)]);
  cacheProDir.l = (l || []).map(p => ({ ...p, richieste_attesa: (n || {})[p.id] || 0, quota: (q || {})[p.id] || null })); return cacheProDir.l;
}
/** Dopo una risposta data dalla Dashboard: rilegge i numeri; se non riesce restano quelli di prima. */
export const aggiornaProfessionistiDirezione = () => caricaProfessionistiDirezione().then(() => notifica('professionisti'), () => {});
export function professionistiDirezione() {
  if (!cacheProDir.l && !cacheProDir.chiesto) { cacheProDir.chiesto = true; caricaProfessionistiDirezione().then(() => notifica('professionisti'), () => { cacheProDir.errore = true; notifica('professionisti'); }); }
  if (cacheProDir.errore && !cacheProDir.l) return null;
  return cacheProDir.l || undefined;
}
// ESPERIENZE-01 · richieste delle esperienze ed eventi della pista
const cacheRE = {};
async function caricaRE(pid) { cacheRE[pid] = { l: (await rpc('richieste_esperienze_circuito', { p_circuito: pid })) || [] }; return cacheRE[pid].l; }
export function richiesteEsperienze(pid) {
  const c = cacheRE[pid];
  if (!c) { cacheRE[pid] = { l: undefined }; caricaRE(pid).then(() => notifica('esperienze'), () => { cacheRE[pid] = { l: null }; notifica('esperienze'); }); return undefined; }
  return c.l;
}
export const statoRichiestaEsperienza = (pid, id, stato) => rpc('richiesta_esperienza_stato', { p_id: id, p_stato: stato }).then(() => caricaRE(pid)).then(() => notifica('esperienze'), () => notifica({ errore: 'Stato non cambiato' }));
// AGGIUNGI-01 · richieste delle piste (Direzione)
const cacheRP = { l: null, chiesto: false, errore: false };
async function caricaRichiestePiste() { cacheRP.l = (await rpc('richieste_piste_direzione')) || []; return cacheRP.l; }
export function richiestePiste() {
  if (!cacheRP.l && !cacheRP.chiesto) { cacheRP.chiesto = true; caricaRichiestePiste().then(() => notifica('richieste-piste'), () => { cacheRP.errore = true; notifica('richieste-piste'); }); }
  if (cacheRP.errore && !cacheRP.l) return null;
  return cacheRP.l || undefined;
}
export const statoRichiestaPista = (id, stato) => rpc('richiesta_pista_stato', { p_id: id, p_stato: stato }).then(() => caricaRichiestePiste()).then(() => notifica('richieste-piste'), () => {});
// VISITE-01 · visite di keipaddock.com (Direzione). Si rilegge da sola quando la pagina si ridisegna e il dato ha più di un minuto.
const cacheVis = {};
export function visiteSito(giorni) {
  const c = cacheVis[giorni] || (cacheVis[giorni] = { d: undefined, letto: 0 });
  if (Date.now() - c.letto > 60000) { c.letto = Date.now(); rpc('sito_visite_direzione', { p_giorni: giorni }).then(d => { c.d = d; notifica('visite'); }, () => { if (c.d === undefined) c.d = null; notifica('visite'); }); }
  return c.d;
}
// PRENOTAZIONI-DIR-01 · prenotazioni di tutte le piste (Direzione), senza dati dei clienti
const cachePren = {};
export function prenotazioniPiste(dal, al) {
  const c = cachePren[dal + al] || (cachePren[dal + al] = { d: undefined, letto: 0 });
  if (Date.now() - c.letto > 60000) { c.letto = Date.now(); rpc('prenotazioni_direzione', { p_dal: dal, p_al: al }).then(d => { c.d = d; notifica('prenotazioni-piste'); }, () => { if (c.d === undefined) c.d = null; notifica('prenotazioni-piste'); }); }
  return c.d;
}
// TENTATIVI-01 · chi ha aperto un pagamento di Pro, Rental o Pass 24H, con l'esito (Direzione e Amministratore)
const cacheTent = {};
export function tentativiPagamento(dal, al) {
  const c = cacheTent[dal + al] || (cacheTent[dal + al] = { d: undefined, letto: 0 });
  if (Date.now() - c.letto > 60000) { c.letto = Date.now(); rpc('tentativi_pagamento', { p_da: dal, p_a: al }).then(d => { c.d = d || []; notifica('tentativi'); }, () => { if (c.d === undefined) c.d = null; notifica('tentativi'); }); }
  return c.d;
}
// PRO-DIR-01 (Salvo 13/12 11:05): la Direzione crea e rimuove i professionisti
const dopoPro = (r) => (r && r.ok ? caricaProfessionistiDirezione().then(() => { notifica('professionisti'); return r; }) : r);
export const pisteDaScegliere = () => rpc('piste_da_scegliere');   // PISTE-SCELTE-01
export const creaProfessionista = (sessione, d) => rpc('professionista_crea', { d }).then(dopoPro, e => ({ ok: false, motivo: e.message }));
// PRO-MODIFICA-01 (Salvo 22/12/2026): la Direzione modifica la scheda e carica il logo nella cartella del professionista
export const modificaProfessionista = (sessione, id, d) => rpc('professionista_modifica', { p_id: id, d }).then(dopoPro, e => ({ ok: false, motivo: e.message }));
export const collegaProfessionista = (sessione, id, email) => rpc('professionista_collega', { p_id: id, p_email: email }).then(dopoPro, e => ({ ok: false, motivo: e.message }));
export async function caricaLogoProfessionista(sessione, id, blob) {
  const t = await tokenFresco(); if (!t) throw new Error('Accedi di nuovo');
  const nome = id + '/logo-' + Date.now().toString(36) + '.png';
  const r = await fetch(CONFIG.supabase.url + '/storage/v1/object/professionisti/' + nome, { method: 'POST', headers: { apikey: CONFIG.supabase.chiave, Authorization: 'Bearer ' + t, 'Content-Type': 'image/png' }, body: blob });
  if (!r.ok) throw new Error('Logo non caricato (' + r.status + ')');
  return CONFIG.supabase.url + '/storage/v1/object/public/professionisti/' + nome;
}
export const esentaQuota = (sessione, id, esente, motivo) => rpc('pro_quota_esenta', { p_id: id, p_esente: esente, p_motivo: motivo || null }).then(dopoPro, e => ({ ok: false, motivo: e.message }));   // QUOTA-PRO-02
export const rimuoviProfessionista = (sessione, id, motivo) => rpc('professionista_rimuovi', { p_id: id, p_motivo: motivo }).then(dopoPro, e => ({ ok: false, motivo: e.message }));
export const decidiProfessionista = (sessione, id, stato, motivo) => rpc('professionista_decidi', { p_id: id, p_stato: stato, p_motivo: motivo || null })
  .then(r => (r && r.ok ? caricaProfessionistiDirezione().then(() => { notifica('professionisti'); return r; }) : r), e => ({ ok: false, motivo: e.message }));

// ISCRITTI-CAMP-01 (Salvo 12/12): iscritti di ogni campionato e nuove iscrizioni dall'ultima visita (keipaddock.iscritti_campionato, nuove_iscrizioni)
// Se la funzione non risponde il dato resta «non disponibile» (null), mai un elenco vuoto inventato.
const cacheIscrCamp = {}, cacheNuove = {};
const chiaveVisto = (pid) => 'kp-iscr-visto-' + pid;
const leggiVisto = (pid) => { try { return localStorage.getItem(chiaveVisto(pid)); } catch (_) { return null; } };
export async function caricaIscrittiCamp(pid) {
  await Promise.all((cacheCampCirc[pid] || []).map(k => rpc('iscritti_campionato', { p_campionato: k.id }).then(r => { cacheIscrCamp[k.id] = r || []; }, () => { cacheIscrCamp[k.id] = null; })));
  const dal = leggiVisto(pid);
  if (!dal) { segnaIscrizioniViste(null, pid); cacheNuove[pid] = []; return; }   // prima visita: da ora in poi
  cacheNuove[pid] = await rpc('nuove_iscrizioni', { p_circuito: pid, p_dal: dal }).then(r => r || [], () => null);
}
export const iscrittiCampionato = (sessione, pid, kid) => (kid in cacheIscrCamp ? cacheIscrCamp[kid] : null);
export const nuoveIscrizioni = (sessione, pid) => (pid in cacheNuove ? cacheNuove[pid] : null);
export function segnaIscrizioniViste(sessione, pid) { try { localStorage.setItem(chiaveVisto(pid), new Date().toISOString()); } catch (_) {} cacheNuove[pid] = []; return { ok: true }; }

// LIVELLI-01 · Paddock e Paddock Live (keipaddock.livello_pista, imposta_livello_pista, migrazione 20261217070000).
// undefined = in caricamento; null = non letto (Live chiuso, mai un livello inventato).
const cacheLivello = {};
export const livelloPista = (sessione, pid) => cacheLivello[pid];
export async function caricaLivello(pid) {
  try { cacheLivello[pid] = (await rpc('livello_pista', { p_circuito: pid })) || null; } catch (e) { cacheLivello[pid] = null; }
  return cacheLivello[pid];
}
export const impostaLivelloPista = (sessione, pid, piano, motivo) => rpc('imposta_livello_pista', { p_circuito: pid, p_piano: piano, p_motivo: motivo })
  .then(r => { if (r && r.ok) cacheLivello[pid] = r.livello; return r || { ok: false, motivo: 'Nessuna risposta' }; }, e => ({ ok: false, motivo: e.message }));
