// Collegamento al motore applicativo (Supabase, stesso progetto e stessi account di KartLab Pro) senza librerie esterne.
// Solo chiamate REST: accesso con email e password, seconda autenticazione TOTP (aal2), funzioni del database (schema «keipaddock»).
// Nessuna chiave segreta nel browser: si usa la chiave pubblica del progetto; i permessi veri li decidono le funzioni del database.
import { CONFIG } from '../config.js';

let sessione = null;            // { access_token, refresh_token, scade, utente, aal }
const ascoltatori = new Set();
export const suCambioSessione = (fn) => { ascoltatori.add(fn); return () => ascoltatori.delete(fn); };
const avvisa = () => ascoltatori.forEach(fn => { try { fn(sessione); } catch { /* ascoltatore rotto: si ignora */ } });

function base() {
  const u = CONFIG.supabase && CONFIG.supabase.url;
  if (!u) throw new Error('Motore applicativo non configurato: manca l’indirizzo del progetto');
  return u.replace(/\/$/, '');
}
/* chiave pubblicabile (sb_publishable_…): va solo in «apikey»; Authorization porta il token dell'utente quando c'è */
const intestazioni = (token) => {
  const k = CONFIG.supabase.chiave, bearer = token || (/^eyJ/.test(k) ? k : null);
  return { apikey: k, ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}), 'Content-Type': 'application/json' };
};
function aal(token) { try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal || 'aal1'; } catch { return 'aal1'; } }

async function chiama(percorso, opz = {}) {
  let r;
  try { r = await fetch(base() + percorso, opz); } catch { throw new Error('Collegamento al server non riuscito: controlla la connessione e riprova'); }
  const testo = await r.text();
  let dati = null; try { dati = testo ? JSON.parse(testo) : null; } catch { dati = testo; }
  if (!r.ok) {
    const msg = (dati && (dati.message || dati.msg || dati.error_description || dati.error)) || ('Errore ' + r.status);
    const e = new Error(msg); e.stato = r.status; e.codice = dati && dati.code; throw e;
  }
  return dati;
}
// Ricaricando si resta dentro (Salvo 08/12). Dal 10/12 (Salvo: «ogni volta che ricarico mi richiede l'accesso») il token di rinnovo
// sta in localStorage: si resta dentro anche aprendo una scheda nuova o riaprendo il browser, finché non si preme Esci.
// Solo il token di rinnovo, mai la password; Esci lo cancella e lo revoca sul server.
const CHIAVE_MEMO = 'ikmR';
const memo = {
  get() { try { return localStorage.getItem(CHIAVE_MEMO) || sessionStorage.getItem(CHIAVE_MEMO) || null; } catch { return null; } },
  set(v) { try { if (v) localStorage.setItem(CHIAVE_MEMO, v); else localStorage.removeItem(CHIAVE_MEMO); sessionStorage.removeItem(CHIAVE_MEMO); } catch { /* */ } },
};
// un solo rinnovo alla volta: più richieste insieme alla scadenza non usano due volte lo stesso token di rinnovo
let rinnovoInCorso = null;
function salvaSessione(d) {
  sessione = { access_token: d.access_token, refresh_token: d.refresh_token, scade: Date.now() + (d.expires_in || 3600) * 1000, utente: d.user, aal: aal(d.access_token) };
  memo.set(d.refresh_token); avvisa(); return sessione;
}
export async function ripristina(fattore) {
  const r = memo.get(); if (!r) return null;
  try { const s = salvaSessione(await chiama('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: intestazioni(), body: JSON.stringify({ refresh_token: r }) })); return fattore === false || s.aal === 'aal2' ? s : null; }
  catch (e) {
    // si cancella solo se il server dice che il token non vale più; senza rete si riprova al prossimo caricamento
    if (e && e.stato >= 400 && e.stato < 500 && memo.get() === r) memo.set(null);
    return null;
  }
}

/** Accesso con l'account KartLab Pro. Se l'account ha il TOTP, la sessione resta aal1 finché non si verifica il codice. */
export async function accedi(email, password) {
  const d = await chiama('/auth/v1/token?grant_type=password', { method: 'POST', headers: intestazioni(), body: JSON.stringify({ email, password }) });
  return salvaSessione(d);
}
export async function esci() {
  if (sessione) { try { await chiama('/auth/v1/logout', { method: 'POST', headers: intestazioni(sessione.access_token) }); } catch { /* la sessione si chiude comunque */ } }
  sessione = null; memo.set(null); avvisa();
}
/** Fattori TOTP verificati dell'utente (Supabase li espone nell'utente). */
export function fattoriTotp() { return ((sessione && sessione.utente && sessione.utente.factors) || []).filter(f => f.factor_type === 'totp' && f.status === 'verified'); }
/** Attivazione del TOTP su un account che non lo ha ancora: Supabase restituisce il codice QR e la chiave. */
export async function iscriviTotp() {
  // un'attivazione lasciata a metà (QR mostrato ma codice mai confermato) resta come fattore «non verificato»:
  // si toglie prima di crearne uno nuovo, altrimenti Supabase rifiuta il secondo con lo stesso nome
  let utente = sessione.utente;
  try { utente = await chiama('/auth/v1/user', { headers: intestazioni(sessione.access_token) }) || utente; } catch { /* si usa l'utente della sessione */ }
  for (const f of (utente.factors || []).filter(x => x.factor_type === 'totp' && x.status !== 'verified')) {
    try { await chiama('/auth/v1/factors/' + f.id, { method: 'DELETE', headers: intestazioni(sessione.access_token) }); } catch { /* se non si toglie, il nome diverso evita il conflitto */ }
  }
  const nome = 'KeiPaddock Manager · ' + new Date().toISOString().slice(0, 16).replace('T', ' ');
  const d = await chiama('/auth/v1/factors', { method: 'POST', headers: intestazioni(sessione.access_token), body: JSON.stringify({ factor_type: 'totp', friendly_name: nome, issuer: 'KeiPaddock Manager' }) });
  return { id: d.id, qr: d.totp && d.totp.qr_code, segreto: d.totp && d.totp.secret };
}
/** Seconda autenticazione: sfida e verifica del codice a 6 cifre. Porta la sessione ad aal2. */
export async function verificaCodice(codice, fattoreId) {
  const id = fattoreId || (fattoriTotp()[0] || {}).id;
  if (!id) throw new Error('Nessun secondo fattore attivo su questo account');
  const sfida = await chiama('/auth/v1/factors/' + id + '/challenge', { method: 'POST', headers: intestazioni(sessione.access_token), body: '{}' });
  const d = await chiama('/auth/v1/factors/' + id + '/verify', { method: 'POST', headers: intestazioni(sessione.access_token), body: JSON.stringify({ challenge_id: sfida.id, code: String(codice).trim() }) });
  return salvaSessione({ ...d, user: d.user || sessione.utente });
}
async function rinnova() {
  if (!sessione || Date.now() < sessione.scade - 60000) return;
  if (!rinnovoInCorso) {
    // un'altra scheda può aver già rinnovato: in quel caso si usa il suo token, quello vecchio non vale più
    const altro = memo.get(), token = altro && altro !== sessione.refresh_token ? altro : sessione.refresh_token;
    const chiedi = (t) => chiama('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: intestazioni(), body: JSON.stringify({ refresh_token: t }) });
    rinnovoInCorso = chiedi(token).catch((e) => {
      if (!(e.stato >= 400 && e.stato < 500) || e.stato === 408 || e.stato === 429) throw e;   // senza rete o server occupato: si riprova alla prossima lettura
      const nuovo = memo.get(); if (nuovo && nuovo !== token) return chiedi(nuovo);   // nel frattempo ha rinnovato un'altra scheda
      throw Object.assign(e, { finita: true });
    }).then(salvaSessione).catch((e) => {
      // SESSIONE-FINITA-01: il server non accetta più l'accesso. Prima la pagina continuava a chiedere ogni 5 secondi e restava ferma ai dati vecchi (30/12/2026: 6.481 richieste in 7 ore)
      if (!e.finita) throw e;
      sessione = null; if (memo.get() === token) memo.set(null); avvisa();
      throw new Error('L’accesso è scaduto: entra di nuovo');
    }).finally(() => { rinnovoInCorso = null; });
  }
  await rinnovoInCorso;
}
export const sessioneAttiva = () => sessione;
/** Token valido della sessione (rinnovato se sta per scadere): per le letture di KartLab Pro in KeiPaddock. */
export async function tokenFresco() { await rinnova(); return sessione && sessione.access_token; }

/** C'è almeno una riga? Lettura di una tabella con i permessi dell'utente (SCEGLI-MANAGER-01: i suoi turni KartLab). */
export async function esiste(schema, tabella, filtri) {
  await rinnova();
  const r = await chiama('/rest/v1/' + tabella + '?' + new URLSearchParams({ select: 'id', limit: '1', ...filtri }), { headers: { ...intestazioni(sessione && sessione.access_token), 'Accept-Profile': schema } });
  return Array.isArray(r) && r.length > 0;
}

/** Chiamata a una funzione del database. Senza sessione si usa il ruolo anonimo (pagina pubblica del circuito). */
export async function rpc(nome, argomenti = {}, opz = {}) {
  if (!/^[a-z_][a-z0-9_]*$/.test(nome)) throw new Error('Nome di funzione non valido');
  if (!opz.anonimo) await rinnova();
  const token = opz.anonimo ? null : sessione && sessione.access_token;
  const schema = opz.schema || CONFIG.schema; /* RNT-02: il turno della pista del Rental vive nello schema comune */
  if (!/^(keipaddock|comune|karting)$/.test(schema)) throw new Error('Schema non ammesso');
  return chiama('/rest/v1/rpc/' + nome, { method: 'POST', headers: { ...intestazioni(token), 'Content-Profile': schema, 'Accept-Profile': schema }, body: JSON.stringify(argomenti) });
}
