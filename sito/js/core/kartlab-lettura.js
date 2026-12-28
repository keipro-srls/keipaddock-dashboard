// KeiPaddock · fonte KartLab Pro: letture del Box più due azioni (Salvo, 1/12/2026; keipaddock.com reale dall'08/12/2026).
// Su keipaddock.com usa la stessa sessione dell'accesso a KeiPaddock (email, password e codice a 6 cifre, core/remoto.js):
// nessun secondo accesso. Altrove (anteprima, altri indirizzi) resta spenta e si vedono i dati dimostrativi.
// Tre chiusure, una dentro l'altra:
//   1. il codice: qui esistono solo GET su /rest/v1/<tabella in elenco> e POST su /rest/v1/rpc/<funzione in elenco>
//      (le funzioni in elenco sono controllate come «non scrivono»), più le due azioni in AZIONI, con forma e campi fissi:
//      rispondere in Chiedi al campione e rispondere in Chat piloti; nient'altro, nessuna Edge Function;
//   2. il browser: la Content-Security-Policy lascia parlare la pagina solo con il progetto KartLab Pro;
//   3. il database: decide RLS e karting.is_admin(); chi non è amministratore di KartLab Pro non legge niente.
import { RPC_LETTURA, TABELLE_LETTURA, VOCI_KLP, SCRITTURE, RPC_SCRITTURA, SCHEMA_RPC, EDGE } from '../dati/kartlab-voci.js';
import { demoVoce } from '../dati/kartlab-demo.js';
import { CONFIG } from '../config.js';
import * as RM from './remoto.js';

export const ATTIVA = CONFIG.modo === 'reale' && !!CONFIG.soloAdmin;
const SCHEMA = 'karting';

let sess = null;   // solo per le prove automatiche: { token, refresh, scade, email, uid }
let prova = null;  // solo per le prove automatiche: { attiva, url }

/** Per le prove automatiche: accende la fonte verso un indirizzo finto intercettato dal test, con un accesso suo. */
export function _perProve(p) { prova = p; sess = null; }
const attiva = () => (prova ? prova.attiva : ATTIVA);
const base = () => (prova ? prova.url : String(CONFIG.supabase.url || '').replace(/\/$/, ''));
const chiave = () => (prova ? 'chiave-di-prova' : CONFIG.supabase.chiave);
const rm = () => RM.sessioneAttiva();

export function stato() {
  if (!attiva()) return 'spenta';
  if (prova) return sess ? 'pronta' : 'da-accedere';
  return rm() ? 'pronta' : 'da-accedere';
}
export const accountLettura = () => (prova ? sess && sess.email : rm() && rm().utente && rm().utente.email);
const mioId = () => (prova ? sess && sess.uid : rm() && rm().utente && rm().utente.id);
async function tok() { if (prova) { await rinnova(); return sess.token; } return RM.tokenFresco(); }

/** Unico punto da cui parte una richiesta: rifiuta qualsiasi cosa non sia una lettura in elenco. */
/* Le sole scritture ammesse: percorso esatto, metodo e campi del corpo fissati qui. */
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const AZIONI = [
  { m: 'PATCH', re: /^\/rest\/v1\/domande_campione\?id=eq\.\d+$/, campi: ['risposta', 'risposta_il', 'risposta_da', 'letta_il'], obbl: ['risposta'] },
  { m: 'POST', re: /^\/rest\/v1\/chat_msg$/, campi: ['user_id', 'ruolo', 'testo', 'letto_staff'], obbl: ['user_id', 'ruolo', 'testo', 'letto_staff'], fissi: { ruolo: 'staff', letto_staff: true } },
  { m: 'PATCH', re: new RegExp('^/rest/v1/chat_msg\\?user_id=eq\\.' + UUID + '&ruolo=eq\\.utente&letto_staff=eq\\.false$'), campi: ['letto_staff'], obbl: ['letto_staff'], fissi: { letto_staff: true } },
];
/* le modifiche delle voci (kartlab-voci.js, MODIFICHE): tabella, filtro sulla chiave (più l'eventuale condizione fissa) e campi */
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const w of SCRITTURE) {
  const re = w.m === 'POST' ? new RegExp('^/rest/v1/' + w.tab + '$')
    : new RegExp('^/rest/v1/' + w.tab + '\\?' + w.chiave + '=eq\\.[A-Za-z0-9_.:-]{1,80}' + (w.dove ? '&' + esc(w.dove) : '') + '$');
  AZIONI.push({ m: w.m, re, campi: w.campi, obbl: [], fissi: w.fissi });
}
function azioneAmmessa(metodo, percorso, corpo) {
  return AZIONI.some(a => a.m === metodo && a.re.test(percorso) && corpo && typeof corpo === 'object' && !Array.isArray(corpo)
    && Object.keys(corpo).every(k => a.campi.includes(k)) && a.obbl.every(k => corpo[k] !== undefined && corpo[k] !== null && corpo[k] !== '')
    && Object.entries(a.fissi || {}).every(([k, v]) => corpo[k] === v));
}

/* MIGRA-BOX-01 · le funzioni del Box che scrivono (kartlab-voci.js, FUNZIONI): solo gli argomenti elencati, e i valori ammessi */
function funzioneAmmessa(metodo, nome, corpo) {
  const w = metodo === 'POST' && RPC_SCRITTURA.find(x => x.nome === nome);
  return !!w && corpo && typeof corpo === 'object' && !Array.isArray(corpo) && Object.keys(corpo).every(k => w.chiavi.includes(k))
    && Object.entries(w.valori || {}).every(([k, ammessi]) => corpo[k] === undefined || ammessi.includes(corpo[k])) ? w : null;
}

async function richiesta(metodo, percorso, corpo, token, schema) {
  const okAzione = azioneAmmessa(metodo, percorso, corpo);
  const okAuth = metodo === 'POST' && /^\/auth\/v1\/(token\?grant_type=(password|refresh_token)|logout)$/.test(percorso);
  const mRpc = percorso.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
  const okRpcW = mRpc ? funzioneAmmessa(metodo, mRpc[1], corpo) : null;
  const okRpc = metodo === 'POST' && mRpc && (RPC_LETTURA.includes(mRpc[1]) || !!okRpcW);
  const schemaRpc = mRpc ? (okRpcW ? okRpcW.schema : SCHEMA_RPC[mRpc[1]]) || SCHEMA : null;
  const mTab = percorso.match(/^\/rest\/v1\/([a-z_]+)\?/);
  const okTab = metodo === 'GET' && mTab && TABELLE_LETTURA.includes((schema ? schema + '.' : '') + mTab[1]);
  if (!(okAuth || okRpc || okTab || okAzione)) throw new Error('Bloccato: KeiPaddock su KartLab Pro legge e fa solo le azioni previste (' + metodo + ' ' + percorso.split('?')[0] + ')');
  const intest = { apikey: chiave(), ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Accept-Profile': okTab && schema ? schema : okRpc ? schemaRpc : SCHEMA };
  if (metodo === 'POST' || metodo === 'PATCH') { intest['Content-Type'] = 'application/json'; if (okRpc || okAzione) intest['Content-Profile'] = okRpc ? schemaRpc : SCHEMA; }
  if (metodo === 'DELETE') intest['Content-Profile'] = SCHEMA;
  if (okAzione) intest.Prefer = 'return=minimal';
  let r;
  try { r = await fetch(base() + percorso, { method: metodo, headers: intest, body: metodo === 'GET' || metodo === 'DELETE' ? undefined : JSON.stringify(corpo || {}) }); }
  catch { throw new Error('KartLab Pro non raggiungibile: controlla la connessione e riprova'); }
  const testo = await r.text(); let d = null; try { d = testo ? JSON.parse(testo) : null; } catch { d = testo; }
  if (!r.ok) { const e = new Error((d && (d.message || d.msg || d.error_description)) || ('Errore ' + r.status)); e.stato = r.status; throw e; }
  return d;
}

/** Accesso con l'account amministratore di KartLab Pro. Chi non è amministratore viene rifiutato e la sessione chiusa. */
export async function accedi(email, password) {
  if (!attiva()) throw new Error('La lettura dei dati veri di KartLab Pro è spenta');
  const d = await richiesta('POST', '/auth/v1/token?grant_type=password', { email, password });
  const s = { token: d.access_token, refresh: d.refresh_token, scade: Date.now() + (d.expires_in || 3600) * 1000, email: d.user && d.user.email, uid: d.user && d.user.id };
  const admin = await richiesta('POST', '/rest/v1/rpc/is_admin', {}, s.token);
  if (admin !== true) { try { await richiesta('POST', '/auth/v1/logout', {}, s.token); } catch { /* chiusa comunque */ } throw new Error('Questo account non è amministratore di KartLab Pro'); }
  sess = s; return s.email;
}
export async function esci() {
  const s = sess; sess = null;   // subito: chi ridisegna dopo non vede più la sessione
  if (s) { try { await richiesta('POST', '/auth/v1/logout', {}, s.token); } catch { /* chiusa comunque */ } }
}
async function rinnova() {
  if (!sess || Date.now() < sess.scade - 60000) return;
  const d = await richiesta('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: sess.refresh });
  sess = { ...sess, token: d.access_token, refresh: d.refresh_token, scade: Date.now() + (d.expires_in || 3600) * 1000 };
}

/** Dati di una voce del Box: veri se la lettura è accesa e c'è l'accesso, altrimenti dimostrativi. */
export async function leggiVoce(id) {
  const v = VOCI_KLP[id];
  if (!v) throw new Error('Voce sconosciuta');
  if (stato() !== 'pronta') return { demo: true, dati: demoVoce(id) };
  if (v.rpc && v.unisci) {   // MIGRA-BOX-01: due letture in elenco unite per chiave (Affiliazioni QR, come il Box)
    const t = await tok(), u = v.unisci;
    const [righe, base] = await Promise.all([richiesta('POST', '/rest/v1/rpc/' + v.rpc, v.args || {}, t), richiesta('POST', '/rest/v1/rpc/' + u.rpc, u.args || {}, t)]);
    const R = Array.isArray(righe) ? righe : [];
    return { demo: false, dati: ((base && base[u.campo]) || []).map(b => ({ ...b, ...(R.find(x => x[u.chiave] === b[u.chiave]) || {}) })) };
  }
  if (v.rpc) return { demo: false, dati: await richiesta('POST', '/rest/v1/rpc/' + v.rpc, v.args || {}, await tok()) };
  const q = '/rest/v1/' + v.tab + '?select=' + encodeURIComponent(v.sel) + (v.ord ? '&order=' + encodeURIComponent(v.ord) : '') + '&limit=500';
  return { demo: false, dati: await richiesta('GET', q, null, await tok(), v.schema) };
}

/** Una funzione di lettura in elenco con i suoi argomenti (dettagli: oggi, scout). */
export async function leggiRpc(nome, args) {
  if (stato() !== 'pronta') return null;
  return richiesta('POST', '/rest/v1/rpc/' + nome, args || {}, await tok());
}
/** Righe di una tabella in elenco filtrate per un campo uguale a un valore (es. abbonamenti di un pilota). */
export async function leggiDove(tab, sel, campo, valore, ord) {
  if (stato() !== 'pronta') return null;
  if (!/^[a-z_]+$/.test(campo) || !new RegExp('^' + UUID + '$').test(String(valore))) throw new Error('Filtro non valido');
  return richiesta('GET', '/rest/v1/' + tab + '?select=' + encodeURIComponent(sel) + '&' + campo + '=eq.' + valore + (ord ? '&order=' + encodeURIComponent(ord) : '') + '&limit=200', null, await tok());
}

/* RU-RENT-01 (13/12/2026): il disegno di una pista solo dalla versione APPROVATA di karting.tracciati (mai una bozza:
   le bozze stanno in tracciati_bozze, che qui non si legge). Gli id brevi delle piste siciliane come in KartLab Pro (js/tracciato-pista.js). */
const ALIAS_PISTE = { lago: 'pista-del-lago-it', triscina: 'circuito-internazionale-triscina-it', melilli: 'pista-del-sole-it', ispica: 'circuito-vincenza-it', villarosa: 'sicilia-karting-villarosa-it',
  minoa: 'kartodromo-minoa-it', lascari: 'kartodromo-lascari-it', concordia: 'autodromo-concordia-it', soleluna: 'circuito-internazionale-sole-luna-it', messina: 'karting-club-messina-it' };
export async function leggiTracciatoApprovato(pistaId) {
  if (stato() !== 'pronta' || !pistaId) return null;
  const id = ALIAS_PISTE[pistaId] || pistaId;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 80) throw new Error('Pista non valida');
  const r = await richiesta('GET', '/rest/v1/tracciati?select=pista_id,stato,dati,traguardo&stato=eq.approvato&pista_id=eq.' + id + '&limit=1', null, await tok());
  const t = Array.isArray(r) ? r[0] : null;
  return t && t.stato === 'approvato' && t.dati && Array.isArray(t.dati.c) ? t : null;
}

/** Righe di una tabella in elenco (es. «comune.circuiti»): solo lettura, al massimo 500. */
export async function leggiTabella(nome, sel, ord) {
  if (stato() !== 'pronta') return null;
  const [schema, tab] = nome.includes('.') ? nome.split('.') : [undefined, nome];
  return richiesta('GET', '/rest/v1/' + tab + '?select=' + encodeURIComponent(sel) + (ord ? '&order=' + encodeURIComponent(ord) : '') + '&limit=500', null, await tok(), schema);
}

/** Modifica di una riga (campi già filtrati dal modulo; la barriera li ricontrolla). */
export async function modifica(tab, chiave, valore, corpo, dove) {
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  return richiesta('PATCH', '/rest/v1/' + tab + '?' + chiave + '=eq.' + encodeURIComponent(String(valore)) + (dove ? '&' + dove : ''), corpo, await tok());
}
/** Nuova riga. */
export async function crea(tab, corpo) {
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  return richiesta('POST', '/rest/v1/' + tab, corpo, await tok());
}

/** MIGRA-BOX-01 · una funzione del Box che scrive (FUNZIONI in kartlab-voci.js). */
export async function funzione(nome, args) {
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  return richiesta('POST', '/rest/v1/rpc/' + nome, args || {}, await tok());
}
/** MIGRA-BOX-01 · toglie una riga (solo le tabelle con «elimina» in MODIFICHE, una riga per chiave). */
export async function elimina(tab, chiave, valore) {
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  return richiesta('DELETE', '/rest/v1/' + tab + '?' + chiave + '=eq.' + encodeURIComponent(String(valore)), {}, await tok());
}

/** MIGRA-BOX-01 · Fase B: un'Edge Function di KartLab Pro, SOLO quelle in EDGE (kartlab-voci.js) con l'azione e i campi elencati.
    La chiama Approvazioni, dopo l'ok della Direzione; unica eccezione moduli/admin/factory.js (DASH-FACTORY-01), dove
    la Direzione crea team e piloti Factory da sé, con conferma. */
export function edgeAmmessa(fn, corpo) {
  const az = EDGE[fn] && corpo && typeof corpo === 'object' && !Array.isArray(corpo) ? EDGE[fn][corpo.azione] : null;
  return !!az && Object.keys(corpo).every(k => k === 'azione' || az.includes(k));
}
export async function edge(fn, corpo) {
  if (!edgeAmmessa(fn, corpo)) throw new Error('Bloccato: azione non prevista (' + fn + ')');
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  let r;
  if (fn === 'news-invia') { corpo = { fn, corpo }; fn = 'box-ponte'; }   // BOX-DASH-01: news-invia accetta solo kartlabpro.com
  try { r = await fetch(base() + '/functions/v1/' + fn, { method: 'POST', headers: { apikey: chiave(), Authorization: 'Bearer ' + await tok(), 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }); }
  catch { throw new Error('KartLab Pro non raggiungibile: controlla la connessione e riprova'); }
  const testo = await r.text(); let d = null; try { d = testo ? JSON.parse(testo) : null; } catch { d = testo; }
  if (!r.ok || (d && d.errore)) { const e = new Error((d && (d.errore || d.message || d.error)) || ('Errore ' + r.status)); e.stato = r.status; throw e; }
  return d;
}

/** Filo della chat di un pilota (lettura). */
export async function filoChat(uid) {
  if (!new RegExp('^' + UUID + '$').test(uid)) throw new Error('Pilota non valido');
  if (stato() !== 'pronta') return [];
  return richiesta('GET', '/rest/v1/chat_msg?select=id,ruolo,testo,created_at&user_id=eq.' + uid + '&order=created_at.asc&limit=300', null, await tok());
}
/** Azione 1 · risposta in Chiedi al campione (come il Box: il pilota la legge in «Le tue domande», nessuna notifica). */
export async function rispondiCampione(domanda, testo) {
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  const t = String(testo || '').trim().slice(0, 2000); if (!t) throw new Error('Scrivi la risposta');
  if (!Number.isInteger(domanda.id)) throw new Error('Domanda non valida');
  const ora = new Date().toISOString(), upd = { risposta: t, risposta_il: ora, risposta_da: mioId() || null };
  if (!domanda.letta_il) upd.letta_il = ora;
  await richiesta('PATCH', '/rest/v1/domande_campione?id=eq.' + domanda.id, upd, await tok());
  return upd;
}
/** Azione 2 · risposta in Chat piloti (come il Box: il pilota la vede nella chat dell'app); i suoi messaggi diventano letti. */
export async function rispondiChat(uid, testo) {
  if (stato() !== 'pronta') throw new Error('Serve l’accesso ai dati veri di KartLab Pro');
  const t = String(testo || '').trim().slice(0, 2000); if (!t) throw new Error('Scrivi la risposta');
  if (!new RegExp('^' + UUID + '$').test(uid)) throw new Error('Pilota non valido');
  await richiesta('POST', '/rest/v1/chat_msg', { user_id: uid, ruolo: 'staff', testo: t, letto_staff: true }, await tok());
  await richiesta('PATCH', '/rest/v1/chat_msg?user_id=eq.' + uid + '&ruolo=eq.utente&letto_staff=eq.false', { letto_staff: true }, await tok());
}

/** Per le prove: la stessa barriera, chiamabile senza rete. */
export const _barriera = (metodo, percorso, corpo, schema) => richiesta(metodo, percorso, corpo, undefined, schema).then(() => 'ok', (e) => (/^Bloccato/.test(e.message) ? 'bloccato' : 'ok'));
