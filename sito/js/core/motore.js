// Motore delle prenotazioni del gestionale (struttura funzionale §3.1): un solo sistema.
// Fasce orarie, elenco, timeline, calendario, modulo rapido e statistiche leggono tutti da qui.
// Regole: il limite di sicurezza della risorsa non si supera mai; un gruppo non si conferma mai solo in parte;
// attività incompatibili non condividono la stessa risorsa nello stesso turno; i blocchi del calendario chiudono la risorsa.
// Nel prodotto le stesse verifiche le fa il server in modo atomico (prevale la prima operazione valida completata).

export const STATI = ['In attesa', 'Confermata', 'Arrivata', 'In pista', 'Completata', 'Alternative proposte', 'Cancellata', 'Mancata presentazione', 'Rifiutata'];
const OCCUPANO = ['Confermata', 'Arrivata', 'In pista', 'Completata'];
export const VALIDE = ['Confermata', 'Arrivata', 'In pista', 'Completata'];
/** Una richiesta in attesa occupa posti solo se ha ottenuto il blocco temporaneo (§3.1). */
export const occupa = (b) => OCCUPANO.includes(b.stato) || (b.stato === 'In attesa' && b.blocco === true);

export const min = (hhmm) => { const [a, b] = hhmm.split(':').map(Number); return a * 60 + b; };
export const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export const passo = (sede) => sede.cfg.prenotazioni.passo || 15;

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const dataObj = (s) => new Date(s + 'T12:00:00Z');
export const giornoSett = (s) => dataObj(s).getUTCDay();
export const piuGiorni = (s, n) => { const d = dataObj(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dataLunga = (s) => { const d = dataObj(s); return GIORNI[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
export const dataBreve = (s) => s.split('-').reverse().join('/');
export const giorniTra = (a, b) => Math.round((dataObj(b) - dataObj(a)) / 86400000);

// ---------- Catalogo: tipologie, modelli, flotta e servizi restano distinti
export const servizio = (sede, id) => sede.servizi.find(s => s.id === id);
export const tipologia = (sede, id) => sede.tipologie.find(t => t.id === id);
/** ACCESSORI-01: un accessorio vale per i servizi del suo elenco «servizi»; senza elenco, la vecchia regola «per» (tutti / noleggio / kart-proprio). Come keipaddock._extra_per. */
export function extraPer(sede, e, sv) {
  if (!e || !sv) return false;
  if (Array.isArray(e.servizi) && e.servizi.length) return e.servizi.includes(sv.id);
  const proprio = sv.tipo === 'accesso' || !!((tipologia(sede, sv.tipologia) || {}).propri);
  return !e.per || e.per === 'tutti' || (e.per === 'kart-proprio' && proprio) || (e.per === 'noleggio' && !proprio);
}
// L'Accesso pista (KPD-ACCESSO-01) prenota sulla risorsa «accesso:<servizio>»: non è un calendario della sede, ha la capienza del servizio
export const risorsa = (sede, id) => sede.risorse.find(r => r.id === id) || (typeof id === 'string' && id.startsWith('accesso:')
  ? ((sv) => ({ id, nome: 'Accesso pista' + (sv ? ' · ' + sv.nome : ''), limite: sv ? Number(sv.capacita) || 0 : 0, accesso: true }))(servizio(sede, id.slice(8))) : undefined);
/** Mezzi utilizzabili di una tipologia: somma della flotta dei modelli, meno quelli fuori servizio. */
export function flotta(sede, tip) {
  const t = tipologia(sede, tip); if (t && (t.disattivata || t.archiviata)) return 0;
  if (t && t.propri) return Infinity; // kart proprio: limita solo la pista
  return sede.modelli.filter(m => m.tipologia === tip).reduce((n, m) => n + disponibili(m), 0);
}
/** Mezzi di un modello utilizzabili oggi: un modello disattivato o archiviato non si vende, ma resta nel catalogo con il suo storico. */
export const disponibili = (m) => m.attivo === false || m.archiviato ? 0 : Math.max(0, (m.flotta || 0) - (m.fuoriServizio || 0));
/** Un servizio si vende solo se pubblicato (o in uso interno), mai se disattivato o archiviato. */
export const servizioAttivo = (sv) => !!sv && !['Disattivato', 'Archiviato'].includes(sv.stato) && !sv.archiviato;
// Durata e intervallo congelati sulla prenotazione: un cambio di durata vale per le prenotazioni nuove.
const durB = (sv, b) => (b && b.durata != null ? b.durata : sv.durata);
const intB = (sv, b) => (b && b.intervallo != null ? b.intervallo : sv.intervallo);
/** Celle della griglia occupate da un turno del servizio (durata di guida + intervallo tecnico). */
export const celleTurno = (sede, sv) => Math.max(1, Math.ceil((sv.durata + sv.intervallo) / passo(sede)));
export function celle(sede, sv, ora, turni) {
  const p = passo(sede), n = celleTurno(sede, sv) * turni, s = min(ora);
  return Array.from({ length: n }, (_, i) => s + i * p);
}
export const fine = (sede, b) => { const sv = servizio(sede, b.servizio); const n = Math.max(1, Math.ceil((durB(sv, b) + intB(sv, b)) / passo(sede))); return min(b.ora) + n * b.turni * passo(sede); };
/** Durata effettiva in pista: i blocchi della timeline sono proporzionati a questa, non alla griglia. */
export const durataEffettiva = (sede, b) => { const sv = servizio(sede, b.servizio); return durB(sv, b) * b.turni + intB(sv, b) * (b.turni - 1); };

// ---------- Indice per data (le copie dei dati cambiano a ogni lettura: indice per identità)
const indici = new WeakMap();
export const invalida = (sede) => indici.delete(sede);
export function delGiorno(sede, data) {
  let ix = indici.get(sede);
  if (!ix) { ix = new Map(); for (const b of sede.prenotazioni) { const l = ix.get(b.data); l ? l.push(b) : ix.set(b.data, [b]); } indici.set(sede, ix); }
  return ix.get(data) || [];
}

// ---------- Orari della sede
export function fasce(sede, data) {
  const g = giornoSett(data), o = sede.cfg.orari;
  if ((o.aperture || []).includes(data) && !(o.chiusure || []).includes(data)) {
    // Apertura straordinaria: orari del giorno se previsti, altrimenti quelli del primo giorno della settimana tipo che li ha.
    for (const gg of [g, 6, 0, 5, 4, 3, 2, 1]) { const l = o.fasce.filter(f => !f.giorni || f.giorni.includes(gg)); if (l.length) return l; }
    return [];
  }
  if ((o.chiusura || []).includes(g)) return [];
  if ((o.chiusure || []).includes(data)) return [];
  return sede.cfg.orari.fasce.filter(f => !f.giorni || f.giorni.includes(g));
}
export const aperto = (sede, data) => fasce(sede, data).length > 0;
/** Tutte le celle aperte di una giornata, in ordine. */
export function grigliaGiorno(sede, data) {
  const p = passo(sede), out = [];
  for (const f of fasce(sede, data)) for (let m = min(f.da); m < min(f.a); m += p) out.push({ m, fascia: f.id });
  return out;
}
const fasciaDi = (sede, data, m) => fasce(sede, data).find(f => min(f.da) <= m && m < min(f.a));

// ---------- Situazione di una cella su una risorsa
export function cella(sede, data, ris, m, escludi) {
  const r = risorsa(sede, ris) || { limite: 0 };   // risorsa sconosciuta: la pagina non si rompe, la cella risulta senza posti
  const blocco = (sede.blocchi || []).find(b => b.data === data && b.risorsa === ris && min(b.da) <= m && m < min(b.a));
  const riduz = (sede.riduzioni || []).filter(x => x.data === data && x.risorsa === ris && min(x.ora) === m);
  const limite = Math.max(0, r.limite - riduz.reduce((n, x) => n + x.n, 0));
  const pren = delGiorno(sede, data).filter(b => b.id !== escludi && b.risorsa === ris && occupa(b) && min(b.ora) <= m && m < fine(sede, b));
  const usati = pren.reduce((n, b) => n + b.piloti, 0);
  const classi = [...new Set(pren.map(b => tipologia(sede, b.tipologia).classe))];
  return { limite, usati, liberi: Math.max(0, limite - usati), blocco, riduzioni: riduz, prenotazioni: pren, classi, conflitto: usati > limite || classi.length > 1 };
}

/** Canali della sede che possono usare la riserva per la cassa. */
export const usaRiserva = (sede, canale) => { const c = sede.cfg.tracciamenti.provenienze.find(p => p.id === canale); return !!(c && c.riserva); };

/**
 * Verifica se una prenotazione sta tutta nella capacità: tutte le celle di tutti i turni, per tutti i piloti.
 * Restituisce { ok, liberi (minimo sulle celle), motivo }.
 */
/** Accesso pista: la fascia è quella della prenotazione (o quella che comincia all'ora data); posti del giorno o della fascia, come keipaddock._accesso_liberi. */
function verificaAccesso(sede, sv, { data, piloti, ora, escludi }) {
  if (!aperto(sede, data)) return { ok: false, liberi: 0, motivo: 'Sede chiusa' };
  if (sede.operativo && sede.operativo[data] && sede.operativo[data].stato === 'chiusa') return { ok: false, liberi: 0, motivo: 'Pista chiusa per la giornata' };
  const b0 = escludi ? (sede.prenotazioni || []).find(b => b.id === escludi) : null;
  const fasce = (sv.fasce || []).filter(f => (f.giorni || []).includes(giornoSett(data)));
  const f = fasce.find(x => b0 && b0.accesso && x.id === b0.accesso.fascia) || fasce.find(x => x.inizio === ora);
  if (!f) return { ok: false, liberi: 0, motivo: 'Fascia non prevista in questo giorno' };
  const blocco = (sede.blocchi || []).find(b => b.data === data && b.risorsa === sv.risorsa && min(b.da) < min(f.fine) && min(f.inizio) < min(b.a));
  if (blocco) return { ok: false, liberi: 0, motivo: 'Calendario bloccato · ' + blocco.motivo };
  const perFascia = sv.capacitaModo === 'fascia', cap = perFascia ? Number(f.posti) || 0 : Number(sv.capacita) || 0;
  const usati = delGiorno(sede, data).filter(b => b.id !== escludi && b.servizio === sv.id && occupa(b) && (!perFascia || (b.accesso && b.accesso.fascia === f.id))).reduce((n, b) => n + b.piloti, 0);
  const liberi = Math.max(0, cap - usati), ok = liberi >= piloti;
  return { ok, liberi, motivo: ok ? '' : (liberi === 0 ? 'Completo' : 'Posti liberi: ' + liberi + ' su ' + piloti + ' richiesti') + ' · capacità ' + (perFascia ? 'della fascia' : 'del giorno') };
}
/** SERVIZI-01 (TheFork, 12/12/2026): periodo del servizio, giorni e orari suoi, ultima partenza, piloti al massimo online. Come keipaddock._calendario_servizio. */
export function calendarioServizio(sede, sv, data, ora, turni, canale, piloti) {
  const p = sv.periodo;
  if (p && ((p.dal && data < p.dal) || (p.al && data > p.al))) return 'Fuori dal periodo del servizio';
  if (sv.orari && typeof sv.orari === 'object') {
    const o = sv.orari[String(giornoSett(data))];
    if (!o) return 'Attività non prevista in questo giorno';
    if (ora) { const m = min(ora), fineT = m + celle(sede, sv, ora, turni || 1).length * passo(sede);
      if (m < min(o.da) || m > min(o.ultimo || o.a) || fineT > min(o.a)) return 'Fuori dagli orari del servizio'; }
  }
  if (canale === 'portale' && Number(sv.maxOnline) > 0 && Number(piloti) > Number(sv.maxOnline)) return 'Online fino a ' + sv.maxOnline + ' piloti: per un gruppo più grande scrivi alla pista';
  return '';
}
export function verifica(sede, { data, servizio: idSv, piloti, turni, ora, canale, escludi, modello }) {
  const sv = servizio(sede, idSv);
  if (!sv || !servizioAttivo(sv)) return { ok: false, liberi: 0, motivo: 'Servizio non disponibile' };
  if (sv.tipo === 'accesso') return verificaAccesso(sede, sv, { data, piloti, ora, escludi });   // KPD-ACCESSO-01: posti per giorno o per fascia, niente turni
  const tip = tipologia(sede, sv.tipologia);
  const lista = celle(sede, sv, ora, turni);
  if (!aperto(sede, data)) return { ok: false, liberi: 0, motivo: 'Sede chiusa' };
  // Chiusura operativa della giornata: niente vendite nuove; le prenotazioni esistenti restano e vanno gestite dal gestore.
  if (sede.operativo && sede.operativo[data] && sede.operativo[data].stato === 'chiusa') return { ok: false, liberi: 0, motivo: 'Pista chiusa per la giornata' };
  const esc = (sede.cfg.orari.attivitaEscluse || {})[giornoSett(data)] || [];
  if (esc.includes(sv.id)) return { ok: false, liberi: 0, motivo: 'Attività non prevista in questo giorno' };
  const cal = calendarioServizio(sede, sv, data, ora, turni, canale, piloti);
  if (cal) return { ok: false, liberi: 0, motivo: cal };
  const mo = modello ? sede.modelli.find(m => m.id === modello) : null;
  if (modello && (!mo || !disponibili(mo))) return { ok: false, liberi: 0, motivo: 'Mezzo non disponibile' };
  const f0 = fasciaDi(sede, data, lista[0]);
  if (!f0 || lista.some(m => { const f = fasciaDi(sede, data, m); return !f || f.id !== f0.id; })) return { ok: false, liberi: 0, motivo: 'Fuori dalla fascia oraria' };
  const fl = flotta(sede, sv.tipologia);
  let minimo = Infinity, motivo = '';
  for (const m of lista) {
    const c = cella(sede, data, sv.risorsa, m, escludi);
    if (c.blocco) return { ok: false, liberi: 0, motivo: 'Calendario bloccato · ' + c.blocco.motivo };
    if (c.classi.some(k => k !== tip.classe)) return { ok: false, liberi: 0, motivo: 'Attività incompatibile già in pista' };
    const usatiTip = c.prenotazioni.filter(b => b.tipologia === sv.tipologia).reduce((n, b) => n + b.piloti, 0);
    const usatiSv = c.prenotazioni.filter(b => b.servizio === sv.id).reduce((n, b) => n + b.piloti, 0);
    let l = Math.min(c.limite - c.usati, fl - usatiTip, sv.capacita - usatiSv);
    if (mo) l = Math.min(l, disponibili(mo) - c.prenotazioni.filter(b => b.modello === mo.id).reduce((n, b) => n + b.piloti, 0));
    if (canale && !usaRiserva(sede, canale)) l -= sv.riservaCassa || 0;
    l = Math.max(0, l);
    if (l < minimo) { minimo = l; motivo = l === c.limite - c.usati ? 'limite di sicurezza della pista' : l === fl - usatiTip ? 'mezzi disponibili' : 'capacità del servizio'; }
  }
  const ok = minimo >= piloti;
  return { ok, liberi: minimo, motivo: ok ? '' : (minimo === 0 ? 'Completo' : 'Posti liberi: ' + minimo + ' su ' + piloti + ' richiesti') + ' · ' + motivo };
}

/** Menu degli orari coerente con servizio, mezzo, piloti, turni, durata, capacità, calendario e compatibilità. */
export function orari(sede, q) {
  const sv = servizio(sede, q.servizio);
  if (!sv) return [];
  return grigliaGiorno(sede, q.data).filter(c => !q.dopo || c.m >= min(q.dopo)).map(c => {
    const ora = hhmm(c.m);
    const v = verifica(sede, { ...q, ora });
    return { ora, ok: v.ok, liberi: v.liberi, motivo: v.motivo };
  });
}

/** Conflitti della giornata: limite superato (es. riduzione dopo conferme) o attività incompatibili. Nessun annullamento silenzioso. */
export function conflitti(sede, data) {
  const out = [];
  for (const r of sede.risorse) for (const c of grigliaGiorno(sede, data)) {
    const x = cella(sede, data, r.id, c.m);
    // Mezzi: dopo una riduzione della flotta le confermate restano; il turno va in «Da gestire».
    const perTip = {}; for (const b of x.prenotazioni) perTip[b.tipologia] = (perTip[b.tipologia] || 0) + b.piloti;
    const tipOltre = Object.entries(perTip).find(([t, n]) => n > flotta(sede, t));
    if (x.conflitto || (x.blocco && x.prenotazioni.length) || tipOltre) out.push({ risorsa: r.id, ora: hhmm(c.m), limite: x.limite, usati: x.usati, prenotazioni: x.prenotazioni.map(b => b.id),
      motivo: x.blocco && x.prenotazioni.length ? 'Blocco del calendario su prenotazioni esistenti' : x.classi.length > 1 ? 'Attività incompatibili nello stesso turno' : x.conflitto ? 'Prenotati ' + x.usati + ' su un limite di ' + x.limite
        : 'Mezzi «' + tipologia(sede, tipOltre[0]).nome + '» disponibili: ' + flotta(sede, tipOltre[0]) + ', prenotati ' + tipOltre[1] });
  }
  return out;
}

/** Posti vendibili da ora in poi nella giornata, per tutte le risorse. */
export function vendibili(sede, data, dopo) {
  let n = 0;
  for (const r of sede.risorse) for (const c of grigliaGiorno(sede, data)) {
    if (dopo && c.m < min(dopo)) continue;
    const x = cella(sede, data, r.id, c.m);
    if (!x.blocco && !x.conflitto) n += x.liberi;
  }
  return n;
}

// ---------- Provenienza e attribuzione (§3.4, 9.8): tecnica, dichiarata e attribuzione commerciale restano distinte.
// Si attribuisce a KeiPRO solo ciò che arriva da un canale KeiPRO rilevato tecnicamente; il solo dichiarato resta «da verificare».
export function attribuzione(sede, b) {
  const pv = sede.cfg.tracciamenti.provenienze;
  const t = pv.find(p => p.id === b.provenienza.tecnica);
  if (t && t.gruppo === 'keipro') return 'keipro';
  const d = b.provenienza.dichiarata && pv.find(p => p.id === b.provenienza.dichiarata);
  if (d && d.gruppo === 'keipro') return 'da verificare';
  return 'circuito';
}
export const turniVenduti = (b) => b.piloti * b.turni;
/** Valore del servizio ai prezzi pubblici del circuito, congelati alla conferma. Prezzo mancante, «Su richiesta» o «Gratuito»: null, mai zero. */
export const valore = (b) => b.prezzo && b.prezzo.modo === 'importo' ? b.prezzo.euro * b.piloti : null;
export function prezzoTesto(p) {
  if (!p) return null;
  if (p.modo === 'importo') return p.euro.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  if (p.modo === 'gratuito') return 'Gratuito';
  if (p.modo === 'richiesta') return 'Su richiesta';
  return null;
}
/** Numeri all'italiana con il punto delle migliaia anche sotto 10.000 (4.771). */
export const intero = (v) => v === null || v === undefined ? 'n.d.' : String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const euro = (v) => v === null || v === undefined ? null : intero(v) + ' €';
export const perc = (v) => v === null || v === undefined ? 'n.d.' : String(v).replace('.', ',') + '%';

/** Prezzo «da» (a pilota, un turno) dei servizi pubblicati: noleggio oppure kart proprio. null se manca: mai zero. */
export function daPrezzo(servizi, kartProprio = false) {
  const v = (servizi || []).filter(x => x.online !== false && (!x.stato || x.stato === 'Pubblicato') && (x.tipologia === 'kart-proprio') === kartProprio)
    .flatMap(x => (x.varianti || []).filter(va => va.turni === 1).map(va => va.prezzo)).filter(p => p && p.modo === 'importo' && p.euro > 0).map(p => p.euro);
  return v.length ? Math.min(...v) : null;
}
