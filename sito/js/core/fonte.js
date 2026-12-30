// Accesso ai dati. Oggi: dati dimostrativi in memoria. Domani: Supabase (stesse funzioni, stesse regole).
// Ogni funzione riceve la sessione e restituisce solo ciò che il perimetro consente (rifiuto predefinito).
// È una simulazione delle regole RLS di supabase/migrations: nel prodotto la protezione vera è nel database.

import { PISTE_DEMO } from '../dati/piste-demo.js';
import * as D from '../dati/demo.js';
import { contestoPartner, vedeSezioneAdmin, vedeDatiPersonaliAdmin, ruoloInternoValido } from './permessi.js';
import { invalida, attribuzione, turniVenduti, VALIDE, valore as valoreB } from './motore.js';

const copia = (x) => JSON.parse(JSON.stringify(x));
const stato = { deleghe: copia(D.DELEGHE), gestionale: copia(D.GESTIONALE), partner: copia(D.PARTNER), voci: copia(D.VOCI_HOME),
  servizi: copia(D.SERVIZI_DA_APPROVARE), incidenti: copia(D.INCIDENTI), assistenza: copia(D.ASSISTENZA), registro: [] };

export const aggiungiGestionale = (pid, g) => { if (!stato.gestionale[pid]) stato.gestionale[pid] = copia(g); };
export const MODALITA = 'demo';
export const demo = true;
export const oggi = () => D.OGGI;
export const ora = () => D.ORA;
export const profili = () => copia(D.PROFILI);

// ---------- Registro delle azioni (append-only, come keipaddock.registro_azioni)
export function registra(sessione, azione, perimetro, dettaglio) {
  const voce = { quando: D.OGGI + ' ' + D.ORA, chi: sessione.nome, ruolo: sessione.interno || (sessione.membri[0] && sessione.membri[0].ruolo) || '—',
    delega: sessione.delegaAttiva ? sessione.delegaAttiva.id : null, azione, perimetro, dettaglio: dettaglio || '' };
  stato.registro.push(Object.freeze(voce));
  return voce;
}
export function registro(sessione) {
  if (!ruoloInternoValido(sessione.interno)) return [];
  // Il Tecnico vede solo il registro delle proprie azioni (D4)
  return stato.registro.filter(v => sessione.interno !== 'tec' || v.chi === sessione.nome).slice().reverse();
}

// ---------- Admin
function admin(sessione, sezione) { if (!vedeSezioneAdmin(sessione, sezione)) throw new Error('negato'); }

export function vociHome(sessione, conP0) {
  admin(sessione, 'home');
  const voci = stato.voci.concat(conP0 ? [D.VOCE_P0] : []);
  return copia(voci.filter(v => vedeSezioneAdmin(sessione, v.sez) || (sessione.interno === 'tec' && v.sez === 'operativita')));
}
export function rimuoviVoce(id) { stato.voci = stato.voci.filter(v => v.id !== id); }

export function partnerElenco(sessione) {
  admin(sessione, 'partner');
  const pers = vedeDatiPersonaliAdmin(sessione);
  return stato.partner.map(p => {
    const x = copia(p);
    x.soggetti = p.soggetti.map(id => { const s = copia(D.SOGGETTI.find(y => y.id === id)); if (!pers) s.codiceFiscale = null; return s; });
    x.deleghe = stato.deleghe.filter(d => d.partnerId === p.id).map(copia);
    if (sessione.interno === 'tec') return { id: x.id, nome: x.nome, statoTecnico: x.statoTecnico, incidente: stato.incidenti.some(i => i.partnerId === p.id) };
    return x;
  });
}
export const tappe = (sessione) => { admin(sessione, 'partner'); return copia(D.TAPPE); };
export function aggiornaPartner(id, campi) { const p = stato.partner.find(x => x.id === id); if (p) Object.assign(p, campi); }
export function deleghePartner(id) { return stato.deleghe.filter(d => d.partnerId === id).map(copia); }
export function aggiornaDelega(id, campi) { const d = stato.deleghe.find(x => x.id === id); if (d) Object.assign(d, campi); }
export function tutteDeleghe() { return stato.deleghe.map(copia); }

export function serviziDaApprovare(sessione) {
  admin(sessione, 'catalogo');
  // Prima pubblicazione dei servizi e dei mezzi inseriti dai gestori: la stessa coda di revisione umana KeiPRO.
  const dalGestionale = [];
  for (const [pid, g] of Object.entries(stato.gestionale)) for (const s of g.sedi) {
    for (const v of s.servizi) if (v.stato === 'In revisione KeiPRO') dalGestionale.push({ id: 'g:sv:' + s.id + ':' + v.id, partnerId: pid, nome: v.nome + ' · ' + s.nome, modello: 'servizio', prima: true,
      controlli: 'prezzo ' + (v.varianti.every(x => x.prezzo) ? 'impostato' : 'mancante su una variante') + ' · durata ' + v.durata + ' min · capacità ' + v.capacita });
    for (const v of s.servizi) if (v.prezziInRevisione) dalGestionale.push({ id: 'g:pz:' + s.id + ':' + v.id, partnerId: pid, nome: 'Prezzi nuovi di «' + v.nome + '» · ' + s.nome, modello: 'servizio', prima: false,
      controlli: (v.fasceProposte || []).map(f => { const o = (v.fasce || []).find(x => x.id === f.id); return f.nome + ': ' + (o && o.prezzo ? o.prezzo.euro + ' €' : 'da impostare') + ' → ' + (f.prezzo ? f.prezzo.euro + ' €' : 'da impostare'); }).join(' · ') });
    for (const m of s.modelli) if (m.visibilita && m.visibilita.stato === 'In revisione KeiPRO') dalGestionale.push({ id: 'g:mz:' + s.id + ':' + m.id, partnerId: pid, nome: 'Mezzo «' + m.nome + '» · ' + s.nome, modello: 'mezzo', prima: true,
      controlli: [m.marca, m.modello].filter(Boolean).join(' ') + ' · ' + (m.flotta || 0) + ' mezzi · ' + (m.eta ? 'da ' + m.eta + ' anni' : 'età minima non indicata') + ' · ' + (m.sicurezza && m.sicurezza.it ? 'condizioni di sicurezza dichiarate' : 'condizioni di sicurezza mancanti') });
  }
  return copia(dalGestionale.concat(stato.servizi));
}
export function approvaServizio(id) {
  const pz = /^g:pz:([^:]+):(.+)$/.exec(id);
  if (pz) { const s = tutteSedi().find(x => x.id === pz[1]), v = s && s.servizi.find(x => x.id === pz[2]); if (v && v.prezziInRevisione) { v.fasce = v.fasceProposte; v.varianti = v.fasce.map(f => ({ id: f.id, nome: f.nome, turni: 1, prezzo: f.prezzo })); delete v.fasceProposte; delete v.prezziInRevisione; invalida(s); } return; }
  const g = /^g:(sv|mz):([^:]+):(.+)$/.exec(id);
  if (!g) { stato.servizi = stato.servizi.filter(s => s.id !== id); return; }
  const s = tutteSedi().find(x => x.id === g[2]); if (!s) return;
  if (g[1] === 'sv') { const v = s.servizi.find(x => x.id === g[3]); if (v) { v.stato = 'Pubblicato'; v.giaPubblicato = true; } }
  else { const m = s.modelli.find(x => x.id === g[3]); if (m) { m.visibilita.stato = 'Pubblicato'; m.giaPubblicato = true;
    for (const v of s.servizi) if ((m.servizi || []).includes(v.id) && v.stato === 'In revisione KeiPRO') { v.stato = 'Pubblicato'; v.giaPubblicato = true; } } }
  invalida(s);
}
export function rifiutaServizio(id, motivo) {
  const pz = /^g:pz:([^:]+):(.+)$/.exec(id);
  if (pz) { const s = tutteSedi().find(x => x.id === pz[1]), v = s && s.servizi.find(x => x.id === pz[2]); if (v) { delete v.fasceProposte; delete v.prezziInRevisione; v.rifiuto = 'Prezzi nuovi non approvati: ' + (motivo || 'da correggere'); } return; }
  const g = /^g:(sv|mz):([^:]+):(.+)$/.exec(id);
  if (!g) { stato.servizi = stato.servizi.filter(s => s.id !== id); return; }
  const s = tutteSedi().find(x => x.id === g[2]); if (!s) return;
  const x = g[1] === 'sv' ? s.servizi.find(v => v.id === g[3]) : s.modelli.find(m => m.id === g[3]);
  if (!x) return;
  if (g[1] === 'sv') x.stato = 'Bozza'; else x.visibilita.stato = 'Bozza';
  x.rifiuto = motivo || 'Da correggere';
}
export const tassonomia = (sessione) => { admin(sessione, 'catalogo'); return copia(D.TASSONOMIA); };
export function incidenti(sessione) { admin(sessione, 'operativita'); return copia(stato.incidenti); }
export function assistenza(sessione) {
  admin(sessione, 'operativita');
  return copia(stato.assistenza.filter(a => sessione.interno !== 'tec' || a.livello === 3));
}
export function aggiornaIncidente(id, campi) { const i = stato.incidenti.find(x => x.id === id); if (i) Object.assign(i, campi); }
export function aggiornaAssistenza(id, campi) { const i = stato.assistenza.find(x => x.id === id); if (i) Object.assign(i, campi); }

// ---------- Gestionale del partner: solo il proprio perimetro, una sede alla volta
// Ogni sede ha configurazione, catalogo, calendario e prenotazioni propri, anche se appartiene alla stessa azienda.
const sedeScelta = {};
const leggiSs = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const scriviSs = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* storage non disponibile */ } };
function sedeOriginale(partnerId) {
  const g = stato.gestionale[partnerId];
  if (!g || !g.sedi.length) return null;
  const id = sedeScelta[partnerId] || leggiSs('kpm-sede-' + partnerId);
  return g.sedi.find(s => s.id === id) || g.sedi[0];
}
export function scegliSede(partnerId, id) { sedeScelta[partnerId] = id; scriviSs('kpm-sede-' + partnerId, id); }

const NASCOSTO = 'Cliente (dato personale non visibile con la delega)';
export function gestionale(sessione, partnerId) {
  const ctx = contestoPartner(sessione, partnerId, stato.deleghe);
  if (!ctx) return null;
  const g = stato.gestionale[partnerId];
  if (!g) return { ctx, dati: null };
  const orig = sedeOriginale(partnerId);
  const sede = orig ? copia(orig) : null;
  const dati = { nomeCircuito: g.nomeCircuito, personale: copia(g.personale), sedi: g.sedi.map(s => ({ id: s.id, nome: s.nome })), sede, mascherato: false };
  if (sede && ctx.tipo === 'delega' && !(ctx.permessi || []).includes('dati_personali')) {
    // delega senza dati personali: nomi, recapiti e note dei clienti non arrivano (§11)
    dati.mascherato = true;
    sede.clienti = []; sede.feedback = sede.feedback.map(f => ({ ...f }));
    sede.prenotazioni.forEach(b => { b.cliente = null; b.mascherato = true; b.note = ''; });
    sede.contatti.forEach(x => { x.cliente = null; });
  }
  return { ctx, dati };
}
/** Scrive sulla sede selezionata del partner (nel prodotto: funzione del database con le stesse verifiche). */
export function scriviSede(partnerId, fn) { const s = sedeOriginale(partnerId); if (s) { fn(s); invalida(s); } }
export const scriviGestionale = scriviSede;
export function nomePartner(id) { const p = stato.partner.find(x => x.id === id); return p ? p.nome : null; }

/** Nome del cliente di una prenotazione: mai inventato, mai visibile con una delega senza dati personali. */
export function nomeCliente(sede, b) {
  if (b.mascherato) return NASCOSTO;
  if (!b.cliente) return 'Cliente anonimo alla cassa';
  const c = sede.clienti.find(x => x.id === b.cliente);
  return c ? c.nome : 'Cliente non disponibile';
}

// ---------- Admin · turni venduti da KeiPRO, aggregati per circuito, sede, periodo e canale (nessun dato personale)
export function keiproAggregato(sessione) {
  admin(sessione, 'economia');
  const righe = [];
  for (const [pid, g] of Object.entries(stato.gestionale)) for (const s of g.sedi) {
    for (const b of s.prenotazioni) {
      if (!VALIDE.includes(b.stato)) continue;
      righe.push({ partner: pid, circuito: nomePartner(pid), sede: s.nome, sedeId: s.id, data: b.data, canale: b.provenienza.tecnica, attribuzione: attribuzione(s, b),
        turni: turniVenduti(b), piloti: b.piloti, valore: valoreB(b) });
    }
  }
  return righe;
}

// =====================================================================================
// Portale pubblico e area personale (macrofase 11, decisioni 4–11). Nessun accesso richiesto per le parti pubbliche.
// Oggi in memoria; domani le stesse funzioni chiamano il database (funzioni security definer, T4). Nessun dato personale nelle risposte pubbliche.
// =====================================================================================
import { extraLiberi } from '../dati/portale-demo.js';
import { BUONI, PREZZI_EXTRA } from '../dati/config-demo.js';
import * as MM from './motore.js';

stato.eventi = [];   // registro degli eventi di misurazione (T8): solo aggiunte
stato.link = {};     // collegamenti personali: nel prodotto si conserva solo l'hash del token, con scadenza e revoca (T4)
stato.buoni = { [BUONI.codiceDemo]: { codice: BUONI.codiceDemo, saldo: BUONI.saldoDemo, iniziale: BUONI.saldoDemo, scadenza: '2027-11-30', tipo: 'Buono KeiPRO (dimostrativo)', usi: [] } };
stato.account = null;

const tutteSedi = () => Object.values(stato.gestionale).flatMap(g => g.sedi);
const sedePubblica = (slug) => tutteSedi().find(s => s.portale && s.portale.pubblicato && s.portale.slug === slug);
const sospesa = (s) => { const p = stato.partner.find(x => x.id === s.partnerId); return !p || p.vita !== 'eser'; };
export function evento(tipo, sede, b, extra) {
  stato.eventi.push(Object.freeze({ quando: D.OGGI + ' ' + D.ORA, tipo, sede: sede.id, prenotazione: b.id, provenienza: b.provenienza.tecnica, attribuzione: MM.attribuzione(sede, b), ...(extra || {}) }));
}
function nuovoToken() { const a = new Uint8Array(18); crypto.getRandomValues(a); return Array.from(a, x => x.toString(36).padStart(2, '0')).join('').slice(0, 24); }

/** Circuiti pubblicati e non sospesi (11.1): ordinamento neutro per nome. */
export function circuitiPubblici(filtri = {}) {
  return tutteSedi().filter(s => s.portale && s.portale.pubblicato && !sospesa(s))
    .filter(s => !filtri.regione || s.portale.regione === filtri.regione)
    .filter(s => !filtri.servizio || (filtri.servizio === 'noleggio' ? s.servizi.some(v => v.online && v.stato === 'Pubblicato' && v.tipologia !== 'kart-proprio') : filtri.servizio === 'prove' ? s.servizi.some(v => v.tipologia === 'kart-proprio' && v.stato === 'Pubblicato') : true))
    .filter(s => !filtri.data || MM.aperto(s, filtri.data))
    .map(s => ({ slug: s.portale.slug, nome: s.nome, regione: s.portale.regione, provincia: s.portale.provincia, lat: s.portale.lat, lon: s.portale.lon, descrizione: s.portale.descrizione,
      lunghezza: s.portale.lunghezza, servizi: s.servizi.filter(v => v.online && v.stato === 'Pubblicato').map(v => v.nome),
      da: MM.daPrezzo(s.servizi), daProve: MM.daPrezzo(s.servizi, true), foto: s.portale.foto || null, apertoOggi: MM.aperto(s, oggi()),
      voto: voto(s.portale.recensioniVerificate) }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}
const voto = (rv) => { const v = (rv || []).filter(x => x.verificata && !x.segnalata); return v.length ? { media: Math.round(v.reduce((a, x) => a + x.voto, 0) / v.length * 10) / 10, n: v.length } : null; };
/** Pagina canonica del circuito: solo dati pubblici, copiati per la lettura. */
export function circuitoPubblico(slug) {
  const s = sedePubblica(slug);
  if (!s || sospesa(s)) return null;
  const c = copia({ id: s.id, nome: s.nome, cfg: { generali: s.cfg.generali, orari: s.cfg.orari, prenotazioni: { passo: s.cfg.prenotazioni.passo } }, portale: s.portale, risorse: s.risorse, tipologie: s.tipologie, modelli: s.modelli.filter(m => m.visibilita && m.visibilita.pubblica !== false && m.visibilita.stato === 'Pubblicato' && !m.archiviato && m.attivo !== false).map(m => ({ id: m.id, nome: m.nome, tipologia: m.tipologia, marca: m.marca, modello: m.modello,
      eta: m.eta, altezza: m.altezza, motore: m.motore, cilindrata: m.cilindrata, potenza: m.potenza, esperienza: m.esperienza, requisiti: m.requisiti || '', immagini: (m.immagini || []).map(x => ({ url: x.url, nome: x.nome })), video: m.video || '',
      disponibili: MM.disponibili(m), servizi: (m.servizi || []).filter(id => s.servizi.some(v => v.id === id && v.online && v.stato === 'Pubblicato')),
      descrizione: m.descrizione && { it: m.descrizione.it, en: m.descrizione.en && m.descrizione.en.testo }, sicurezza: m.sicurezza && { it: m.sicurezza.it, en: m.sicurezza.en && m.sicurezza.en.testo } })),
    servizi: s.servizi.filter(v => v.online && v.stato === 'Pubblicato' && MM.servizioAttivo(v)), extra: s.extra.filter(x => x.attivo) });
  c.portale.classifiche.forEach(k => k.righe.forEach(r => { if (r.minore && !r.pilota) r.pilota = 'Pilota minorenne'; }));
  return c;
}
/** Calendario mensile (11.2): stati letti dall'inventario; la riserva per cassa e telefono non è esposta. */
export function calendarioMese(slug, anno, mese) {
  const s = sedePubblica(slug); if (!s) return [];
  const giorni = new Date(Date.UTC(anno, mese, 0)).getUTCDate(), out = [];
  for (let g = 1; g <= giorni; g++) {
    const d = anno + '-' + String(mese).padStart(2, '0') + '-' + String(g).padStart(2, '0');
    if (!MM.aperto(s, d) || (s.chiusure || []).includes(d) || (s.operativo && s.operativo[d] && s.operativo[d].stato === 'chiusa')) { out.push({ data: d, stato: 'chiuso' }); continue; }
    const evento = (s.blocchi || []).some(k => k.data === d && k.tipo === 'Evento') || (s.eventi || []).some(e => e.data === d);
    let cap = 0, lib = 0;
    for (const r of s.risorse) for (const c of MM.grigliaGiorno(s, d)) { const x = MM.cella(s, d, r.id, c.m); cap += x.limite; if (!x.blocco && !x.conflitto) lib += Math.max(0, x.liberi - 1); }
    const passato = d < D.OGGI;
    out.push({ data: d, stato: passato ? 'passato' : lib === 0 ? 'pieno' : lib / cap < 0.2 ? 'quasi pieno' : evento ? 'evento' : 'aperto' });
  }
  return out;
}
export function orariPortale(slug, q) {
  const s = sedePubblica(slug); if (!s) return [];
  return MM.orari(s, { ...q, canale: 'portale', dopo: q.data === D.OGGI ? D.ORA : null });
}
export function extraDisponibili(slug, data) { const s = sedePubblica(slug); return s ? Object.fromEntries(s.extra.map(x => [x.id, extraLiberi(s, x.id, data)])) : {}; }
export function buono(codice) { const b = stato.buoni[String(codice || '').trim().toUpperCase()]; if (!b) return null; return { ...copia(b), scaduto: b.scadenza < D.OGGI }; }
export function acquistaBuonoSimulato({ taglio, dedica, beneficiario }) {
  const codice = 'KP-' + nuovoToken().slice(0, 4).toUpperCase() + '-' + nuovoToken().slice(0, 4).toUpperCase();
  stato.buoni[codice] = { codice, saldo: taglio, iniziale: taglio, scadenza: MM.piuGiorni(D.OGGI, BUONI.validitaMesi * 30), tipo: 'Buono KeiPRO (dimostrativo)', dedica, beneficiario, usi: [] };
  return copia(stato.buoni[codice]);
}

/**
 * Invio della richiesta dal portale: turno ed extra nella stessa operazione (T6), riscatto del buono incluso.
 * Se qualcosa non è più disponibile non si scrive nulla e si spiega cosa (mai in silenzio). Nessun pagamento.
 */
function inviaSingola(slug, r) {
  const s = sedePubblica(slug); if (!s || sospesa(s)) return { ok: false, motivo: 'Circuito non disponibile' };
  if (r.chiave && stato.link[r.chiave + ':fatto']) return stato.link[r.chiave + ':fatto'];  // idempotenza: un secondo invio non duplica
  const sv = MM.servizio(s, r.servizio);
  if (!sv || sv.stato !== 'Pubblicato' || !sv.online) return { ok: false, motivo: 'Servizio non più disponibile online' };
  const v = MM.verifica(s, { data: r.data, servizio: r.servizio, piloti: r.piloti, turni: r.turni, ora: r.ora, canale: 'portale', modello: r.modello || null });
  if (!v.ok) return { ok: false, motivo: 'Il turno non è più disponibile: ' + v.motivo };
  for (const e of r.extra) if (extraLiberi(s, e.id, r.data) < e.qta) return { ok: false, motivo: 'Extra non più disponibile: ' + e.id, extra: e.id };
  const variante = sv.varianti.find(x => x.turni === r.turni) || sv.varianti[0];
  let applicato = 0;
  if (r.buono) { const bb = stato.buoni[r.buono.toUpperCase()]; if (!bb || bb.scadenza < D.OGGI || bb.saldo <= 0) return { ok: false, motivo: 'Buono non valido o scaduto' }; applicato = Math.min(bb.saldo, r.totaleBuonoApplicabile || 0); }
  const cid = s.id + '-cp' + (s.clienti.length + 1);
  s.clienti.push({ id: cid, nome: r.nome, prefisso: r.prefisso, telefono: r.telefono, email: r.email || '', lingua: r.lingua, note: '', marcatori: [], consensi: { servizio: true, commerciali: !!r.commerciali }, tag: [] });
  const b = { id: s.id + '-w' + (s.prenotazioni.length + 1), data: r.data, ora: r.ora, servizio: sv.id, tipologia: sv.tipologia, modello: r.modello || null, risorsa: sv.risorsa, piloti: r.piloti, turni: r.turni, stato: 'In attesa', blocco: true, priorita: 'P2', durata: sv.durata, intervallo: sv.intervallo,
    cliente: cid, provenienza: { tecnica: r.provenienza || 'portale', dichiarata: null }, prezzo: variante.prezzo ? { ...variante.prezzo } : null, creata: D.OGGI, note: r.note || '', tag: [], occasione: null, minori: !!r.minori,
    comunicazione: { esito: 'non inviata (dimostrativo)', lingua: r.lingua }, extra: r.extra.map(e => { const x = s.extra.find(y => y.id === e.id); return { id: e.id, qta: e.qta, prezzo: x.prezzo, unita: x.unita, fornitore: x.fornitore, incassa: x.incassa, stato: 'prenotato', unitaAssegnata: null }; }),
    buono: applicato ? { codice: r.buono.toUpperCase(), importo: applicato } : null, account: stato.account ? stato.account.id : null, vista_il: null };
  s.prenotazioni.push(b); invalida(s);
  if (applicato) { const bb = stato.buoni[r.buono.toUpperCase()]; bb.saldo -= applicato; bb.usi.push({ quando: D.OGGI, prenotazione: b.id, importo: applicato }); }
  const token = nuovoToken();
  stato.link[token] = { sede: s.id, prenotazione: b.id, scadenza: MM.piuGiorni(r.data, 30), revocato: false };
  if (stato.account) stato.account.prenotazioni.push({ sede: s.id, prenotazione: b.id, token });
  evento('prenotato', s, b, { unita: b.piloti, servizio: sv.nome });
  b.extra.forEach(e => evento('extra prenotato', s, b, { extra: e.id, unita: e.qta }));
  const esito = { ok: true, token, prenotazione: b.id };
  if (r.chiave) stato.link[r.chiave + ':fatto'] = esito;
  return esito;
}

/** Pagina della prenotazione dal collegamento personale: informazioni minime, stato sempre vero. */
export function prenotazioneDaLink(token) {
  const l = stato.link[token];
  if (!l || l.revocato || l.scadenza < D.OGGI) return null;
  const s = tutteSedi().find(x => x.id === l.sede), b = s && s.prenotazioni.find(x => x.id === l.prenotazione);
  if (!b) return null;
  const cl = s.clienti.find(x => x.id === b.cliente);
  const rec = (s.portale.recensioniVerificate || []).find(x => x.prenotazione === b.id);
  return copia({ token, slug: s.portale.slug, circuito: s.nome, prenotazione: b, servizio: MM.servizio(s, b.servizio), referente: cl ? cl.nome : null, recensione: rec || null, video: b.video || [] });
}
function sedeEB(token) { const l = stato.link[token]; if (!l || l.revocato) return {}; const s = tutteSedi().find(x => x.id === l.sede); return { s, b: s && s.prenotazioni.find(x => x.id === l.prenotazione) }; }
/** Modifica come richiesta: la prenotazione originaria resta valida finché il circuito non accetta (decisione 7). */
export function richiediModifica(token, m) {
  const { s, b } = sedeEB(token); if (!b) return { ok: false };
  b.modifica = { ...m, stato: 'richiesta', quando: D.OGGI + ' ' + D.ORA }; evento('modifica richiesta', s, b, {}); return { ok: true };
}
export function annullaExtraDaLink(token, idExtra) {
  const { s, b } = sedeEB(token); if (!b) return { ok: false };
  const e = (b.extra || []).find(x => x.id === idExtra && x.stato === 'prenotato'); if (!e) return { ok: false };
  e.stato = 'annullato'; invalida(s); evento('extra annullato', s, b, { extra: idExtra, unita: e.qta }); return { ok: true };
}
export function annullaDaLink(token) {
  const { s, b } = sedeEB(token); if (!b || !['In attesa', 'Confermata'].includes(b.stato)) return { ok: false };
  b.stato = 'Cancellata'; b.motivo = 'Annullata dal cliente dal collegamento personale'; b.annullata_da = 'Cliente'; b.annullata_il = new Date().toISOString(); (b.extra || []).forEach(e => { if (e.stato === 'prenotato') e.stato = 'annullato'; }); invalida(s);
  evento('annullato', s, b, { unita: b.piloti }); return { ok: true };
}
/** Recensione verificata (11.11): solo se il servizio è stato certificato come servito, una per prenotazione. */
export function recensisci(token, voto, testo) {
  const { s, b } = sedeEB(token); if (!b) return { ok: false, motivo: 'Collegamento non valido' };
  if (!b.servita) return { ok: false, motivo: 'Si recensisce solo un servizio verificato' };
  if (s.portale.recensioniVerificate.some(x => x.prenotazione === b.id)) return { ok: false, motivo: 'Hai già recensito questa prenotazione' };
  s.portale.recensioniVerificate.unshift({ id: s.id + '-rv' + Date.now(), prenotazione: b.id, voto, testo, mese: b.data.slice(0, 7), verificata: true, autore: (stato.account && stato.account.nome) || 'Pilota', risposta: null, segnalata: false });
  return { ok: true };
}
export function segnalaRecensione(slug, id) { const s = sedePubblica(slug); const r = s && s.portale.recensioniVerificate.find(x => x.id === id); if (r) r.segnalata = true; }

// ---------- Account KeiPRO dimostrativo (alternativa al collegamento personale; decisione 9)
export function accediAccountDemo() {
  if (stato.account) stato.account.uscito = false;
  if (!stato.account) {
    const s = stato.gestionale.p13.sedi[0];
    const cid = s.id + '-cacc';
    s.clienti.push({ id: cid, nome: 'Pilota Demo KeiPRO', prefisso: '+39', telefono: '000 000 9999', email: 'pilota.demo@example.com', lingua: 'it', note: '', marcatori: [], consensi: { servizio: true, commerciali: false }, tag: [] });
    // una prenotazione della settimana scorsa, servita e certificata dal gestore: si può recensire
    const sv = s.servizi.find(v => v.tipologia === 'kart-adulto' && v.stato === 'Pubblicato');
    const b = { id: s.id + '-acc1', data: MM.piuGiorni(D.OGGI, -7), ora: '15:00', servizio: sv.id, tipologia: sv.tipologia, risorsa: sv.risorsa, piloti: 1, turni: 2, stato: 'Completata', servita: true, presentata: true,
      cliente: cid, provenienza: { tecnica: 'portale', dichiarata: null }, prezzo: sv.varianti.find(x => x.turni === 2).prezzo, creata: MM.piuGiorni(D.OGGI, -10), note: '', tag: [], occasione: null,
      comunicazione: { esito: 'consegnato', lingua: 'it' }, extra: [{ id: 'camera', qta: 1, prezzo: PREZZI_EXTRA.camera.prezzo, unita: 'turno', fornitore: PREZZI_EXTRA.camera.fornitore, incassa: PREZZI_EXTRA.camera.incassa, stato: 'reso', unitaAssegnata: 'P13-CAM01' }],
      video: [{ nome: 'Turno 1 · on-board (dimostrativo)', scade: MM.piuGiorni(D.OGGI, 23) }], account: 'acc-demo' };
    s.prenotazioni.push(b); invalida(s);
    const token = nuovoToken(); stato.link[token] = { sede: s.id, prenotazione: b.id, scadenza: MM.piuGiorni(D.OGGI, 30), revocato: false };
    stato.account = { id: 'acc-demo', nome: 'Pilota Demo KeiPRO', email: 'pilota.demo@example.com', prenotazioni: [{ sede: s.id, prenotazione: b.id, token }], buoni: [BUONI.codiceDemo] };
  }
  return copia(stato.account);
}
export function esciAccountDemo() { if (stato.account) stato.account.uscito = true; }
export function account() { return stato.account && !stato.account.uscito ? copia(stato.account) : null; }
export function prenotazioniAccount() { const a = account(); return a ? a.prenotazioni.map(p => prenotazioneDaLink(p.token)).filter(Boolean) : []; }

// ---------- Gestore: modifiche, attrezzature, chiusura della giornata (T8) e vista KeiPRO
export function applicaModifica(partnerId, id, accetta) {
  const s = sedeOriginaleDi(partnerId), b = s && s.prenotazioni.find(x => x.id === id); if (!b || !b.modifica) return { ok: false };
  if (!accetta) { b.modifica.stato = 'rifiutata'; evento('modifica rifiutata', s, b, {}); return { ok: true }; }
  const nuovo = { data: b.modifica.data || b.data, ora: b.modifica.ora || b.ora, piloti: b.modifica.piloti || b.piloti, turni: b.turni, servizio: b.servizio };
  const v = MM.verifica(s, { ...nuovo, escludi: b.id });
  if (!v.ok) return { ok: false, motivo: v.motivo };
  Object.assign(b, { data: nuovo.data, ora: nuovo.ora, piloti: nuovo.piloti }); b.modifica.stato = 'applicata'; invalida(s); evento('modifica applicata', s, b, {}); return { ok: true };
}
const PASSAGGI = { disponibile: ['consegnata', 'in carica', 'da controllare', 'guasta'], 'in carica': ['disponibile'], consegnata: ['da controllare'], 'da controllare': ['disponibile', 'guasta'], guasta: ['disponibile', 'dismessa'], dismessa: [] };
export const passaggiAmmessi = (da) => PASSAGGI[da] || [];
export function cambiaStatoUnita(partnerId, idUnita, a, chi, nota) {
  const s = sedeOriginaleDi(partnerId), u = s && s.attrezzature.find(x => x.id === idUnita);
  if (!u || !passaggiAmmessi(u.stato).includes(a)) return { ok: false, motivo: 'Passaggio non ammesso: ' + (u ? u.stato : '?') + ' → ' + a };
  u.storico.push(Object.freeze({ quando: D.OGGI + ' ' + D.ORA, da: u.stato, a, chi, nota: nota || '' })); u.stato = a; return { ok: true };
}
export function consegnaExtra(partnerId, idPren, idExtra, idUnita, chi) {
  const s = sedeOriginaleDi(partnerId), b = s && s.prenotazioni.find(x => x.id === idPren), e = b && (b.extra || []).find(x => x.id === idExtra && x.stato === 'prenotato');
  if (!e) return { ok: false, motivo: 'Extra non consegnabile' };
  const r = cambiaStatoUnita(partnerId, idUnita, 'consegnata', chi, 'Consegna per la prenotazione ' + idPren); if (!r.ok) return r;
  e.stato = 'consegnato'; e.unitaAssegnata = idUnita; evento('extra consegnato', s, b, { extra: idExtra, unita: 1, attrezzatura: idUnita }); return { ok: true };
}
export function ritiraExtra(partnerId, idPren, idExtra, esitoControllo, chi) {
  const s = sedeOriginaleDi(partnerId), b = s && s.prenotazioni.find(x => x.id === idPren), e = b && (b.extra || []).find(x => x.id === idExtra && x.stato === 'consegnato');
  if (!e) return { ok: false, motivo: 'Niente da ritirare' };
  cambiaStatoUnita(partnerId, e.unitaAssegnata, 'da controllare', chi, 'Restituzione · prenotazione ' + idPren);
  if (esitoControllo === 'ok') cambiaStatoUnita(partnerId, e.unitaAssegnata, 'disponibile', chi, 'Controllo superato');
  if (esitoControllo === 'guasta') cambiaStatoUnita(partnerId, e.unitaAssegnata, 'guasta', chi, 'Danno rilevato alla restituzione: si apre un’eccezione, nessun addebito automatico');
  e.stato = 'reso'; evento('extra reso', s, b, { extra: idExtra, unita: 1, attrezzatura: e.unitaAssegnata, controllo: esitoControllo }); return { ok: true };
}
/** Chiusura collettiva della giornata: il gestore certifica presentati e serviti; le righe non certificate restano sospese e visibili. */
export function chiudiGiornata(partnerId, data, certificati) {
  const s = sedeOriginaleDi(partnerId); if (!s) return { ok: false };
  let servite = 0, sospese = 0;
  for (const b of s.prenotazioni.filter(x => x.data === data && ['Confermata', 'Arrivata', 'In pista', 'Completata'].includes(x.stato))) {
    const c = certificati[b.id] || {};
    if (c.servito) { b.presentata = true; b.servita = true; b.stato = 'Completata'; servite++; evento('servito', s, b, { unita: b.piloti }); (b.extra || []).filter(e => ['prenotato', 'consegnato', 'reso'].includes(e.stato)).forEach(e => { e.servito = true; evento('extra servito', s, b, { extra: e.id, unita: e.qta }); }); }
    else if (c.presentato) { b.presentata = true; b.sospesa = true; sospese++; evento('presentato', s, b, { unita: b.piloti }); }
    else { b.sospesa = true; sospese++; }
  }
  invalida(s); s.giornateChiuse = (s.giornateChiuse || []).concat(data);
  return { ok: true, servite, sospese };
}
function sedeOriginaleDi(pid) { return sedeOriginale(pid); }

/** Vista KeiPRO (Admin, T8 in simulazione): turni ed extra prenotati tramite canali KeiPRO, per circuito e periodo. Nessun dato personale. */
export function venditeKeipro(sessione, { da, a }) {
  admin(sessione, 'economia');
  const righe = [];
  for (const s of tutteSedi()) for (const b of s.prenotazioni) {
    if (b.data < da || b.data > a || MM.attribuzione(s, b) !== 'keipro') continue;
    const st = b.servita ? 'servito' : b.presentata ? 'presentato' : ['Confermata', 'Arrivata', 'In pista', 'Completata'].includes(b.stato) ? 'confermato' : b.stato === 'In attesa' ? 'prenotato' : b.stato === 'Cancellata' ? 'annullato' : b.stato.toLowerCase();
    const sv = MM.servizio(s, b.servizio);
    righe.push({ circuito: s.nome, data: b.data, voce: sv.nome, tipo: 'turno', stato: st, provenienza: b.provenienza.tecnica, unita: b.piloti, unitaNome: sv.unita || 'turno a noleggio', valore: MM.valore(b) });
    for (const e of b.extra || []) righe.push({ circuito: s.nome, data: b.data, voce: 'Extra · ' + ((s.extra || []).find(x => x.id === e.id) || { nome: { it: e.id } }).nome.it, tipo: 'extra', stato: e.stato === 'annullato' || st === 'annullato' ? 'annullato' : (e.servito || e.stato === 'consegnato' || e.stato === 'reso') ? 'servito' : st === 'prenotato' ? 'prenotato' : 'confermato', provenienza: b.provenienza.tecnica, unita: e.qta, unitaNome: e.unita, valore: e.prezzo === null ? null : e.prezzo * e.qta, fornitore: e.fornitore });
  }
  return righe;
}
export const eventiMisura = (sessione) => { admin(sessione, 'economia'); return stato.eventi.slice(); };

// ═════════ KeiPaddock (IKB-01): prenotazione con account, esito entro 12 ore, extra online, controllo Rental, quota mensile ═════════
// Stesse regole delle funzioni keipaddock.ikerbs_* della migrazione 20261201090000: qui in memoria, con l'orologio della demo.
import * as IK from './regole-portale.js';
import { REGOLE_PORTALE } from '../dati/config-demo.js';
import { puoPartner } from './permessi.js';

const R = REGOLE_PORTALE;
const adesso = () => IK.minuti(D.OGGI, D.ORA);
const internoDirezione = (sessione) => ['dir', 'adm'].includes(sessione && sessione.interno);
const sedeDi = (id) => tutteSedi().find(s => s.id === id);
const pubbliche = () => tutteSedi().filter(s => s.portale && s.portale.pubblicato);
function storiaEsito(b, esito, origine, chi, motivo) { stato.ikb.storia.push(Object.freeze({ prenotazione: b.id, esito, presenti: b.presenti || null, quando: D.OGGI + ' ' + D.ORA, origine, chi: chi || 'sistema', motivo: motivo || '' })); }

/** Dati dimostrativi di KeiPaddock: un mese chiuso (ottobre) e la giornata di ieri e di oggi a Triscina. Si creano al primo uso. */
function ikb() {
  if (stato.ikb) return stato.ikb;
  stato.ikb = { condizioni: copia(R.condizioni).concat([{ sede: 'p01-s1', pct: 15, dal: '2026-10-01', al: null, motivo: 'Quota ordinaria (dimostrativo)' }]),
    codici: { 'acc-demo': 'KP-4821' }, storia: [], chiusi: {}, segnalazioni: [], turniRental: [] };
  let n = 0;
  const semina = (s, data, ora, piloti, esito, presenti, rental) => {
    const sv = s.servizi.find(v => v.online && v.stato === 'Pubblicato' && v.tipologia === 'kart-adulto' && v.varianti[0].prezzo && v.varianti[0].prezzo.modo === 'importo');
    const pil = 'pil-' + String(++n).padStart(2, '0');
    stato.ikb.codici[pil] = 'KP-' + String(1000 + n * 37).slice(-4);
    const cid = s.id + '-ik' + n;
    s.clienti.push({ id: cid, nome: 'Pilota KeiPaddock ' + String(n).padStart(2, '0'), prefisso: '+39', telefono: '000 000 ' + String(5000 + n), email: '', lingua: 'it', note: '', marcatori: [], consensi: { servizio: true, commerciali: false }, tag: [] });
    const statoOp = { prenotata: 'Confermata', presentato: 'Completata', no_show: 'Mancata presentazione', annullata_pilota: 'Cancellata' }[esito];
    const b = { id: s.id + '-ik' + n, data, ora, servizio: sv.id, tipologia: sv.tipologia, risorsa: sv.risorsa, piloti, turni: 1, durata: sv.durata, intervallo: sv.intervallo, stato: statoOp, cliente: cid,
      provenienza: { tecnica: 'ikerbs', dichiarata: null }, prezzo: { ...sv.varianti[0].prezzo }, aliquotaIva: R.aliquotaTurniDemo, creata: MM.piuGiorni(data, -3), note: '', tag: [], occasione: null,
      comunicazione: { esito: 'consegnato', lingua: 'it' }, extra: [], extraPortale: [], esito, presenti: esito === 'presentato' ? (presenti || piloti) : null, pilota: pil,
      motivo: esito === 'no_show' ? 'No-show segnato dal circuito' : esito === 'annullata_pilota' ? 'Disdetta del pilota' : undefined, servita: esito === 'presentato', presentata: esito === 'presentato' };
    s.prenotazioni.push(b);
    storiaEsito(b, 'prenotata', 'ikerbs', 'pilota');
    if (esito !== 'prenotata') storiaEsito(b, esito, esito === 'annullata_pilota' ? 'ikerbs' : 'manager', esito === 'annullata_pilota' ? 'pilota' : 'gestore');
    if (rental) stato.ikb.turniRental.push({ id: 'turno-' + n, sede: s.id, pilota: pil, inizio: IK.inizio(b) + 2, fine: IK.inizio(b) + 11, giri: 9 });
    return b;
  };
  const p13 = sedeDi('p13-s1'), p01 = sedeDi('p01-s1'), p02 = sedeDi('p02-s1');
  for (const [d, o, p, e, pr] of [['2026-10-04', '10:00', 2, 'presentato', 2], ['2026-10-04', '15:30', 4, 'presentato', 3], ['2026-10-11', '11:00', 1, 'prenotata'], ['2026-10-11', '16:00', 3, 'no_show'],
    ['2026-10-18', '10:30', 2, 'annullata_pilota'], ['2026-10-18', '17:00', 6, 'presentato', 6], ['2026-10-25', '12:00', 2, 'prenotata'], ['2026-10-31', '18:00', 1, 'presentato', 1]]) semina(p13, d, o, p, e, pr);
  for (const [d, o, p, e, pr] of [['2026-10-03', '11:00', 2, 'presentato', 2], ['2026-10-10', '15:00', 3, 'prenotata'], ['2026-10-17', '10:00', 1, 'no_show'], ['2026-10-24', '16:30', 4, 'presentato', 4]]) semina(p01, d, o, p, e, pr);
  for (const [d, o, p, e, pr] of [['2026-10-12', '10:00', 2, 'presentato', 2], ['2026-10-26', '17:00', 2, 'prenotata']]) semina(p02, d, o, p, e, pr);
  // ieri e oggi a Triscina (orologio della demo: 29/11/2026, 09:40)
  semina(p13, '2026-11-28', '19:00', 2, 'prenotata');                    // oltre 12 ore: svolta automatica
  semina(p13, '2026-11-28', '20:00', 1, 'no_show', null, true);           // no-show con tempi del Rental: segnalazione
  semina(p13, '2026-11-28', '22:30', 2, 'prenotata');                    // segnabile fino alle 10:30 di oggi
  semina(p13, '2026-11-29', '09:30', 4, 'prenotata');                    // gruppo appena partito
  semina(p13, '2026-11-29', '11:00', 1, 'prenotata');                    // non ancora iniziato
  [p13, p01, p02].forEach(s => invalida(s));
  controllaRental();
  return stato.ikb;
}
/** Prova del nove: un no-show con tempi registrati dal Rental apre una segnalazione. Nessun addebito automatico. */
function controllaRental() {
  for (const s of pubbliche()) for (const b of s.prenotazioni) {
    if (b.esito !== 'no_show' || stato.ikb.segnalazioni.some(x => x.prenotazione === b.id)) continue;
    const t = stato.ikb.turniRental.filter(x => x.sede === s.id && x.pilota === b.pilota && x.inizio >= IK.inizio(b) - 30 && x.inizio <= IK.inizio(b) + (b.durata + b.intervallo) * b.turni + 60);
    if (t.length) stato.ikb.segnalazioni.push({ id: 'seg-' + b.id, prenotazione: b.id, sede: s.id, turni: t.map(x => ({ ...IK.daMinuti(x.inizio), giri: x.giri })), stato: 'aperta', aperta: D.OGGI + ' ' + D.ORA });
  }
}
export const regolePortale = () => copia(R);

// ---------- KeiPaddock · pilota
export function ikbPrenota(slug, r) {
  ikb();
  if (!account()) return { ok: false, motivo: 'Per prenotare su KeiPaddock serve l’accesso con il tuo account' };
  if (GD && GD.profilo() && GD.profilo().congelato) return GD.motivoCongelato();
  const es = inviaRichiesta(slug, { ...r, provenienza: 'portale' });
  if (!es.ok) return es;
  const s = sedePubblica(slug), b = s.prenotazioni.find(x => x.id === es.prenotazione);
  if (b.esito) return { ...es, esito: IK.esitoEffettivo(b, adesso(), R), giaInviata: true };
  b.provenienza = { tecnica: 'ikerbs', dichiarata: null }; b.pilota = stato.account.id; b.aliquotaIva = R.aliquotaTurniDemo; b.extraPortale = [];
  for (const x of [b, es.collegata ? s.prenotazioni.find(y => y.id === es.collegata) : null].filter(Boolean)) {
    if (x !== b) { x.provenienza = { tecnica: 'ikerbs', dichiarata: null }; x.pilota = stato.account.id; x.aliquotaIva = R.aliquotaTurniDemo; x.extraPortale = []; }
    if (R.confermaImmediata) { x.stato = 'Confermata'; x.blocco = false; x.esito = 'prenotata'; storiaEsito(x, 'prenotata', 'ikerbs', 'pilota'); evento('confermato', s, x, { unita: x.piloti }); }
  }
  invalida(s);
  return { ...es, esito: b.esito, stato: b.stato, pagaInPista: true, disdettaFino: IK.daMinuti(IK.limiteDisdetta(b, R)) };
}
function mie() { const a = account(); if (!a) return []; return pubbliche().flatMap(s => s.prenotazioni.filter(b => b.pilota === a.id && b.provenienza.tecnica === 'ikerbs').map(b => ({ s, b }))); }
export function ikbMie() {
  ikb();
  return mie().map(({ s, b }) => {
    const token = Object.keys(stato.link).find(k => stato.link[k].prenotazione === b.id && !k.endsWith(':fatto'));
    return copia({ id: b.id, token, circuito: s.nome, slug: s.portale.slug, servizio: MM.servizio(s, b.servizio).nome, data: b.data, ora: b.ora, piloti: b.piloti, prezzo: b.prezzo,
      esito: IK.esitoEffettivo(b, adesso(), R), disdicibile: IK.disdicibile(b, adesso(), R), disdettaFino: IK.daMinuti(IK.limiteDisdetta(b, R)), extra: b.extraPortale || [] });
  }).sort((x, y) => (y.data + y.ora).localeCompare(x.data + x.ora));
}
export function ikbDisdici(id) {
  const x = mie().find(m => m.b.id === id); if (!x) return { ok: false, motivo: 'Prenotazione non trovata' };
  const { s, b } = x;
  if (IK.esitoEffettivo(b, adesso(), R) !== 'prenotata') return { ok: false, motivo: 'Prenotazione non più disdicibile' };
  if (!IK.disdicibile(b, adesso(), R)) return { ok: false, motivo: 'La disdetta da KeiPaddock è possibile fino a ' + R.disdettaOre + ' ore prima del turno: contatta il Paddocker' };
  // giornata intera: si disdice tutta, mai mezza; vale il limite della prima metà
  if (b.giornata && s.prenotazioni.some(y => y.giornata === b.giornata && IK.esitoEffettivo(y, adesso(), R) === 'prenotata' && !IK.disdicibile(y, adesso(), R)))
    return { ok: false, motivo: 'La disdetta da KeiPaddock è possibile fino a ' + R.disdettaOre + ' ore prima del turno: contatta il Paddocker' };
  for (const x of b.giornata ? s.prenotazioni.filter(y => y.giornata === b.giornata && IK.esitoEffettivo(y, adesso(), R) === 'prenotata') : [b]) {
    x.stato = 'Cancellata'; x.esito = 'annullata_pilota'; x.blocco = false; x.motivo = 'Disdetta del pilota';
    (x.extraPortale || []).forEach(e => { if (e.stato === 'in_attesa_pagamento') e.stato = 'annullato'; });
    storiaEsito(x, 'annullata_pilota', 'ikerbs', 'pilota'); evento('annullato', s, x, { unita: x.piloti });
  }
  invalida(s);
  return { ok: true, quota: false };
}
export function ikbScegliExtra(id, extra) {
  const x = mie().find(m => m.b.id === id); if (!x) return { ok: false, motivo: 'Prenotazione non trovata' };
  if (['annullata_pilota', 'annullata_circuito', 'no_show'].includes(IK.esitoEffettivo(x.b, adesso(), R))) return { ok: false, motivo: 'Prenotazione annullata' };
  const e = R.extra.find(y => y.id === extra); if (!e) return { ok: false, motivo: 'Extra non disponibile' };
  x.b.extraPortale = x.b.extraPortale || [];
  let v = x.b.extraPortale.find(y => y.extra === extra);
  if (v && v.stato !== 'annullato') return { ok: true, extraId: v.id, prezzoCent: v.prezzoCent, giaScelto: true };
  if (!v) { v = { id: x.b.id + '-' + extra, extra, nome: e.nome, prezzoCent: e.prezzoCent, ivaPct: e.ivaPct, stato: 'in_attesa_pagamento', modalita: 'test' }; x.b.extraPortale.push(v); } else v.stato = 'in_attesa_pagamento';
  return { ok: true, extraId: v.id, prezzoCent: v.prezzoCent, pagaOnline: true };
}
/** Solo demo: simula la conferma del pagamento in modalità test. Nel prodotto la conferma arriva solo dal server (webhook). */
export function ikbPagaTestSimulato(idExtra) {
  for (const { b } of mie()) { const v = (b.extraPortale || []).find(y => y.id === idExtra && y.stato === 'in_attesa_pagamento'); if (v) { v.stato = 'pagato'; v.riferimento = 'demo-test-' + nuovoToken().slice(0, 8); v.pagatoIl = D.OGGI + ' ' + D.ORA; return { ok: true }; } }
  return { ok: false };
}

// ---------- KeiPaddock Manager · circuito
export function ikbEsiti(sessione, partnerId) {
  const ctx = contestoPartner(sessione, partnerId, stato.deleghe); if (!ctx) throw new Error('negato');
  ikb();
  const s = sedeOriginale(partnerId); if (!s) return [];
  const da = MM.piuGiorni(D.OGGI, -1), a = MM.piuGiorni(D.OGGI, 1), now = adesso();
  const nascosto = ctx.tipo === 'delega' && !(ctx.permessi || []).includes('dati_personali');
  return s.prenotazioni.filter(b => IK.daKeiPaddock(b) && b.esito && b.data >= da && b.data <= a)
    .sort((x, y) => (x.data + x.ora).localeCompare(y.data + y.ora))
    .map(b => { const cl = s.clienti.find(k => k.id === b.cliente); const eff = IK.esitoEffettivo(b, now, R);
      return { id: b.id, data: b.data, ora: b.ora, servizio: MM.servizio(s, b.servizio).nome, piloti: b.piloti, presenti: b.presenti || null, cliente: nascosto ? null : (cl ? cl.nome : null),
        esito: eff, segnabile: IK.segnabile(b, now, R), iniziato: now >= IK.inizio(b) - 30, scadenza: IK.daMinuti(IK.scadenza(b, R)), bloccata: eff !== 'prenotata' && !['annullata_pilota', 'annullata_circuito'].includes(eff) && now >= IK.scadenza(b, R) || eff === 'svolta_automatica' };
    });
}
export function ikbSegna(sessione, partnerId, id, esito, presenti, motivo) {
  const ctx = contestoPartner(sessione, partnerId, stato.deleghe);
  if (!puoPartner(ctx, 'prenotazione.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const s = sedeOriginale(partnerId), b = s && s.prenotazioni.find(x => x.id === id);
  if (!b || !IK.daKeiPaddock(b)) return { ok: false, motivo: 'Prenotazione non trovata' };
  if (!['presentato', 'no_show'].includes(esito)) return { ok: false, motivo: 'Esito non ammesso' };
  const now = adesso(), eff = IK.esitoEffettivo(b, now, R);
  if (eff !== 'prenotata') return { ok: false, bloccata: true, motivo: 'Prenotazione già chiusa: ' + IK.ESITI[eff][0] };
  if (now < IK.inizio(b) - 30) return { ok: false, motivo: 'Il turno non è ancora iniziato' };
  if (esito === 'presentato' && presenti && (presenti < 1 || presenti > b.piloti)) return { ok: false, motivo: 'I presenti vanno da 1 a ' + b.piloti };
  b.esito = esito; b.presenti = esito === 'presentato' ? (presenti || b.piloti) : null;
  if (esito === 'no_show') { b.stato = 'Mancata presentazione'; b.motivo = motivo || 'No-show segnato dal circuito'; } else { b.presentata = true; if (b.stato === 'Confermata') b.stato = 'Arrivata'; }
  storiaEsito(b, esito, 'manager', sessione.nome, motivo); invalida(s);
  registra(sessione, 'prenotazione.esito', nomePartner(partnerId) + ' · ' + b.id + ' · ' + esito, motivo);
  evento(esito === 'no_show' ? 'mancata presentazione' : 'presentato', s, b, { unita: b.presenti || b.piloti });
  if (esito === 'no_show') controllaRental();
  return { ok: true, esito };
}
export const ikbStoria = (id) => (stato.ikb ? stato.ikb.storia.filter(x => x.prenotazione === id).map(copia) : []);

// ---------- KeiPaddock · Direzione: quote del mese, chiusura, esportazione, segnalazioni Rental
const fineMese = (mese) => { const [a, m] = mese.split('-').map(Number); return IK.minuti(m === 12 ? (a + 1) + '-01-01' : a + '-' + String(m + 1).padStart(2, '0') + '-01', '00:00'); };
function fiscali(s) { const p = stato.partner.find(x => x.id === s.partnerId); const sg = p && p.soggetti[0] && D.SOGGETTI.find(y => y.id === p.soggetti[0]); return sg ? { denominazione: sg.denominazione, codiceFiscale: sg.codiceFiscale, partitaIva: sg.partitaIva || '' } : {}; }
const gareDelMese = (s, mese) => (GD ? GD.gareInPista(s.id, mese) : []);   // QUOTA-GARE-01
export function ikbRiepilogo(sessione, mese) {
  admin(sessione, 'economia'); ikb();
  return pubbliche().map(s => {
    const chiuso = stato.ikb.chiusi[s.id + ':' + mese];
    const m = chiuso ? copia(chiuso) : IK.calcolaMese(s, mese, { condizioni: stato.ikb.condizioni, codici: stato.ikb.codici, adesso: adesso(), R, gare: gareDelMese(s, mese) });
    m.segnalazioniAperte = stato.ikb.segnalazioni.filter(x => x.sede === s.id && x.stato === 'aperta' && (sedeDi(s.id).prenotazioni.find(b => b.id === x.prenotazione) || { data: '' }).data.startsWith(mese)).length;
    m.stato = chiuso ? chiuso.stato : 'aperto';
    m.chiudibile = !chiuso && adesso() >= fineMese(mese) + R.finestraEsitoOre * 60;
    m.condizioni = stato.ikb.condizioni.filter(c => c.sede === s.id).map(copia);
    return m;
  });
}
async function impronta(testo) {
  try { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo)); return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, '0')).join(''); }
  catch { return ''; }
}
export async function ikbChiudi(sessione, sedeId, mese) {
  if (!internoDirezione(sessione)) return { ok: false, motivo: 'Permesso negato' };
  await preparaGare();   // le gare pagate in pista fanno parte del mese
  const m = ikbRiepilogo(sessione, mese).find(x => x.sede === sedeId);
  if (!m || m.stato !== 'aperto') return { ok: false, motivo: 'Mese già chiuso' };
  if (!m.chiudibile) return { ok: false, motivo: 'Il mese non è ancora chiudibile: ci sono turni nella finestra delle 12 ore' };
  if (m.segnalazioniAperte) return { ok: false, motivo: 'Ci sono segnalazioni Rental aperte' };
  if (m.anomalie.length) return { ok: false, motivo: 'Ci sono anomalie da risolvere' };
  const fermo = { ...m, stato: 'chiuso', chiusoIl: D.OGGI + ' ' + D.ORA, chiusoDa: sessione.nome, impronta: await impronta(JSON.stringify(m.righe)) };
  stato.ikb.chiusi[sedeId + ':' + mese] = Object.freeze(fermo);
  registra(sessione, 'quota.riepilogo.chiuso', m.circuito + ' · ' + mese, 'Totale ' + IK.euroCent(m.totaleCent) + ' €');
  return { ok: true, totaleCent: m.totaleCent };
}
export function ikbCSV(sessione, mese) {
  if (!internoDirezione(sessione)) throw new Error('negato');
  const chiusi = pubbliche().map(s => stato.ikb && stato.ikb.chiusi[s.id + ':' + mese] && { s, m: stato.ikb.chiusi[s.id + ':' + mese] }).filter(Boolean);
  for (const { s, m } of chiusi) if (m.stato === 'chiuso') stato.ikb.chiusi[s.id + ':' + mese] = Object.freeze({ ...m, stato: 'esportato' });
  registra(sessione, 'quota.esportazione', mese, chiusi.length + ' circuiti');
  return [IK.INTESTAZIONE_CSV].concat(chiusi.map(({ s, m }) => IK.rigaCSV(m, fiscali(s)))).join('\n');
}
export function ikbSegnalazioni(sessione) {
  admin(sessione, 'operativita'); ikb();
  return stato.ikb.segnalazioni.map(x => { const s = sedeDi(x.sede), b = s.prenotazioni.find(y => y.id === x.prenotazione);
    return copia({ ...x, circuito: s.nome, data: b.data, ora: b.ora, piloti: b.piloti, codice: stato.ikb.codici[b.pilota] || null, esito: b.esito }); });
}
export function ikbChiudiSegnalazione(sessione, id, decisione, nota) {
  if (!internoDirezione(sessione)) return { ok: false, motivo: 'Permesso negato' };
  if (!['confermato_no_show', 'corretta_presentato', 'archiviata'].includes(decisione) || !String(nota || '').trim()) return { ok: false, motivo: 'Decisione e nota obbligatorie' };
  const x = stato.ikb.segnalazioni.find(y => y.id === id && y.stato === 'aperta'); if (!x) return { ok: false, motivo: 'Segnalazione già chiusa' };
  const s = sedeDi(x.sede), b = s.prenotazioni.find(y => y.id === x.prenotazione);
  if (Object.values(stato.ikb.chiusi).some(m => m.righe.some(r => r.prenotazione === b.id))) return { ok: false, motivo: 'Il mese è chiuso: la rettifica va nel mese successivo' };
  if (decisione === 'corretta_presentato') { b.esito = 'presentato'; b.presenti = b.piloti; storiaEsito(b, 'presentato', 'keipaddock', sessione.nome, 'Segnalazione Rental: ' + nota); invalida(s); }
  x.stato = decisione; x.nota = nota; x.chiusa = D.OGGI + ' ' + D.ORA; x.chiusaDa = sessione.nome;
  registra(sessione, 'segnalazione.rental', s.nome + ' · ' + b.id + ' · ' + decisione, nota);
  return { ok: true };
}


// ---------- Giornata intera col kart proprio: due prenotazioni collegate, insieme o niente (core/giornata.js)
import * as GG from './giornata.js';
export function giornataPortale(slug, q) {
  const s = sedePubblica(slug); if (!s) return null;
  const v = GG.verificaGiornata(s, { ...q, canale: 'portale', dopo: q.data === D.OGGI ? D.ORA : null });
  return v.ok ? { ok: true, ore: v.ore, fasce: v.fasce.map(f => ({ id: f.id, nome: f.nome, da: f.da, a: f.a })) } : (GG.fasceGiornata(s, q.data) || !MM.servizio(s, q.servizio)?.giornataIntera ? v : null);
}
/** Solo prove: le prenotazioni di giornata intera di un giorno. */
export const _giornateDel = (slug, data) => sedePubblica(slug).prenotazioni.filter(b => b.giornata && b.data === data).map(b => ({ giornata: b.giornata, ora: b.ora, euro: b.prezzo && b.prezzo.euro }));
export function inviaRichiesta(slug, r) {
  if (!r.giornata) return inviaSingola(slug, r);
  const s = sedePubblica(slug); if (!s || sospesa(s)) return { ok: false, motivo: 'Circuito non disponibile' };
  if (r.chiave && stato.link[r.chiave + ':fatto']) return stato.link[r.chiave + ':fatto'];
  const v = GG.verificaGiornata(s, { data: r.data, servizio: r.servizio, piloti: r.piloti, canale: 'portale', modello: r.modello || null });
  if (!v.ok) return { ok: false, motivo: 'La giornata intera non è più disponibile: ' + v.motivo };
  const sv = MM.servizio(s, r.servizio), [p1, p2] = GG.meta(sv.giornataIntera.prezzo);
  const prima = inviaSingola(slug, { ...r, giornata: false, ora: v.ore[0], turni: 1, chiave: r.chiave ? r.chiave + ':1' : null });
  if (!prima.ok) return prima;
  const seconda = inviaSingola(slug, { ...r, giornata: false, ora: v.ore[1], turni: 1, extra: [], buono: null, chiave: r.chiave ? r.chiave + ':2' : null });
  const b1 = s.prenotazioni.find(x => x.id === prima.prenotazione);
  if (!seconda.ok) {   // annullamento completo: nessuna mezza giornata lasciata a metà
    s.prenotazioni = s.prenotazioni.filter(x => x.id !== b1.id); invalida(s);
    for (const k of Object.keys(stato.link)) if (stato.link[k].prenotazione === b1.id) delete stato.link[k];
    if (stato.account) stato.account.prenotazioni = stato.account.prenotazioni.filter(x => x.prenotazione !== b1.id);
    return { ok: false, motivo: 'La giornata intera non è più disponibile: ' + seconda.motivo };
  }
  const b2 = s.prenotazioni.find(x => x.id === seconda.prenotazione);
  b1.prezzo = p1; b2.prezzo = p2; b1.giornata = b2.giornata = b1.id; b1.note = b2.note = ((r.note || '') + ' Giornata intera.').trim(); invalida(s);
  const esito = { ...prima, giornata: true, ore: v.ore, collegata: b2.id };
  if (r.chiave) stato.link[r.chiave + ':fatto'] = esito;
  return esito;
}

// ---------- KeiPaddock · Gare: la demo si carica solo quando si apre la sezione (peso iniziale T7)
let GD = null;
export async function preparaGare() {
  if (!GD) { GD = await import('./fonte-gare-demo.js'); GD.collega({ stato, copia, account, tutteSedi, sospesa, adesso, ctx: (sessione, pid) => contestoPartner(sessione, pid, stato.deleghe), oggi: () => D.OGGI, ora: () => D.ORA, disdettaOre: () => R.disdettaOre }); }
}
export const gare = () => (GD ? GD.gare() : []);
export const gara = (slug) => (GD ? GD.gara(slug) : null);
export const iscriviGara = (slug, r) => (GD ? GD.iscriviGara(slug, r) : { ok: false, motivo: 'Riprova tra un istante' });
export const mieIscrizioni = () => (GD ? GD.mieIscrizioni() : []);
export const annullaIscrizione = (id) => (GD ? GD.annullaIscrizione(id) : { ok: false, motivo: 'Riprova tra un istante' });
export const pagaIscrizioneTest = (id) => (GD ? GD.pagaIscrizioneTest(id) : { ok: false, motivo: 'Riprova tra un istante' });
export const mioProfilo = () => (!account() ? null : GD ? GD.profilo() : { congelato: false, da_saldare: [] });
export const gareCaricate = () => !!GD;
export const gareCircuito = (sessione, pid) => (GD ? GD.gareCircuito(sessione, pid) : []);
export const iscrittiGara = (sessione, pid, id) => (GD ? GD.iscrittiGara(sessione, pid, id) : []);
// LIVELLI-01: stessa regola del database (keipaddock.salva_gara): senza Paddock Live niente iscrizioni online né formato SWS/ACI
export function salvaGara(sessione, pid, d) {
  if ((livelloDemo[pid] || {}).piano !== 'paddock_live') {
    const g = d.id ? GD.gareCircuito(sessione, pid).find(x => x.id === d.id) : null;
    if (['sws', 'aci'].includes(d.formato) && !g) return { ok: false, livello: true, motivo: 'Gare con il codice tappa KeiBox (formato SWS o ACI): servono Paddock Live' };
    if (d.stato === 'aperta' && (!g || (g.stato_salvato || g.stato) !== 'aperta')) return { ok: false, livello: true, motivo: 'Iscrizioni online alle gare: servono Paddock Live' };
  }
  return GD.salvaGara(sessione, pid, d);
}
export const locandinaGara = (sessione, pid, g, file) => GD.locandinaGara(sessione, pid, g, file);
export const urlBase = () => undefined;
/** Demo: l'immagine resta nel browser. */
export const caricaFotoCircuito = async (pid, tipo, file) => URL.createObjectURL(file);
export const segnaIscrizione = (sessione, pid, id, st, lic) => GD.segnaIscrizione(sessione, pid, id, st, lic);
export const segnaQuotaSaldata = (sessione, pid, id) => GD.segnaQuotaSaldata(sessione, pid, id);
const soloDirezione = (sessione) => { if (!['dir', 'adm'].includes(sessione && sessione.interno)) throw new Error('negato'); };
export const versamentiDirezione = (sessione) => { soloDirezione(sessione); return GD ? GD.versamentiDirezione(R) : { circuiti: [], rimborsi: [] }; };
export const preparaVersamento = (sessione, sedeId) => { soloDirezione(sessione); const r = GD.preparaVersamento(sedeId, R); if (r.ok) registra(sessione, 'gara.versamento.preparato', r.codice, 'Netto ' + IK.euroCent(r.netto_cent) + ' €'); return r; };
export const segnaVersato = (sessione, id, rif) => { soloDirezione(sessione); const r = GD.segnaVersato(id, rif); if (r.ok) registra(sessione, 'gara.versamento.versato', id, rif); return r; };
export const segnaRimborso = (sessione, id, rif) => { soloDirezione(sessione); const r = GD.segnaRimborso(id, rif); if (r.ok) registra(sessione, 'gara.rimborso', id, rif || ''); return r; };
export const impostaFrequenza = (sessione, sedeId, f) => { soloDirezione(sessione); const r = GD.impostaFrequenza(sedeId, f); if (r.ok) registra(sessione, 'gara.versamenti.cadenza', sedeId, f); return r; };
export const mieiAvvisi = () => (GD ? GD.mieiAvvisi() : []);
export const avvisoLetto = (id) => (GD ? GD.avvisoLetto(id) : { ok: false });
export const campionati = () => (GD ? GD.campionati() : []);
export const campionato = (slug) => (GD ? GD.campionato(slug) : null);
export const campionatiCircuito = (sessione, pid) => (GD ? GD.campionatiCircuito(sessione, pid) : []);
export const iscrittiCampionato = (sessione, pid, kid) => (GD ? GD.iscrittiCampionato(sessione, pid, kid) : null);
export const nuoveIscrizioni = (sessione, pid) => (GD ? GD.nuoveIscrizioni(sessione, pid) : null);
export const segnaIscrizioniViste = (sessione, pid) => (GD ? GD.segnaIscrizioniViste(sessione, pid) : { ok: false });
export const salvaCampionato = (sessione, pid, d) => GD.salvaCampionato(sessione, pid, d);
export const assegnaProva = (sessione, pid, gara, camp, prova) => GD.assegnaProva(sessione, pid, gara, camp, prova);
export const segnaPosizione = (sessione, pid, id, pos) => GD.segnaPosizione(sessione, pid, id, pos);
export const creaCampionatoSws = (sessione, pid, d) => GD.creaCampionatoSws(sessione, pid, d);
export const segnaEsitoGara = (sessione, pid, id, esito, sws) => GD.segnaEsitoGara(sessione, pid, id, esito, sws);
export const creaCampionatoFormato = (sessione, pid, formato, d) => GD.creaCampionatoFormato(sessione, pid, formato, d);
export const segnaAciGara = (sessione, pid, id, aci) => GD.segnaAciGara(sessione, pid, id, aci);
export const _gareDemo = () => GD;   // solo per le prove

// ---------- KeiPaddock Manager · Valore da KeiPaddock (nel prodotto keipaddock.valore_ikerbs, migrazione 20261201140000): stessi numeri del riepilogo KeiPaddock
export function ikbValore(sessione, partnerId, mese) {
  const ctx = contestoPartner(sessione, partnerId, stato.deleghe); if (!ctx) throw new Error('negato');
  const ok = ctx.tipo === 'membro' && (ctx.ruolo === 'titolare' || (ctx.ruolo === 'operatore' && (ctx.permessi || []).includes('rapporti')));
  if (!ok) return null;
  ikb();
  const s = sedeOriginale(partnerId); if (!s) return null;
  const chiuso = stato.ikb.chiusi[s.id + ':' + mese];
  const gare = gareDelMese(s, mese), esitoG = (e) => gare.filter(i => e.includes(IK.esitoIscrizione(i, adesso(), R))).length;
  const m = chiuso ? copia(chiuso) : IK.calcolaMese(s, mese, { condizioni: stato.ikb.condizioni, codici: stato.ikb.codici, adesso: adesso(), R, gare });
  const ikbMese = s.prenotazioni.filter(b => b.data.startsWith(mese) && IK.daKeiPaddock(b) && b.esito);
  const eff = (b) => IK.esitoEffettivo(b, adesso(), R);
  m.prenotazioni = ikbMese.length + gare.length;
  m.noShow = ikbMese.filter(b => eff(b) === 'no_show').length + esitoG(['no_show']);
  m.disdette = ikbMese.filter(b => ['annullata_pilota', 'annullata_circuito'].includes(eff(b))).length + esitoG(['annullata_pilota', 'annullata_circuito']);
  m.chiuso = !!chiuso;
  m.righe = m.righe.map(r => ({ ...r, prenotazione: undefined, iscrizione: undefined }));
  m.condizioni = stato.ikb.condizioni.filter(c => c.sede === s.id).map(copia);
  m.gare = GD ? GD.valoreGare(s.id, mese, R) : null;
  return m;
}

// ---------- PADDOCK-RESA-01 · Quanto produce ogni pista (nel prodotto keipaddock.resa_pista / resa_piste / imposta_pct_pass, migrazione 20261209130000)
import * as RS from './resa.js';
import { resaDemo } from '../dati/resa-demo.js';
let RD = null;
const resaDati = () => (RD || (RD = resaDemo(D.OGGI)));
/** Manager: la pista vede solo i propri numeri. Stessa regola di Valore da KeiPaddock (Titolare, Operatore con «rapporti»; mai con delega). */
export function resaPista(sessione, partnerId) {
  const ctx = contestoPartner(sessione, partnerId, stato.deleghe); if (!ctx) throw new Error('negato');
  if (!(ctx.tipo === 'membro' && (ctx.ruolo === 'titolare' || (ctx.ruolo === 'operatore' && (ctx.permessi || []).includes('rapporti'))))) return null;
  const p = resaDati().piste[partnerId];
  return RS.resaPista(p ? p.mov : [], p ? p.condizioni : [], D.OGGI, D.ORA);
}
/** Dashboard: tutte le piste in un mese, solo Direzione e Amministratore. */
export function resaPiste(sessione, mese) {
  soloDirezione(sessione);
  const R = resaDati();
  const piste = stato.partner.filter(p => R.piste[p.id] || p.vita !== 'sosp').map(p => {
    const d = R.piste[p.id] || { mov: [], condizioni: [] };
    return { circuito_id: p.id, nome: p.nome, pct_pass: RS.pctDel(d.condizioni, mese === D.OGGI.slice(0, 7) ? D.OGGI : mese + '-28'), ...RS.resaMese(d.mov, d.condizioni, mese, D.OGGI, D.ORA) };
  });
  return { mese, aggiornato: D.OGGI + 'T' + D.ORA, regole: RS.REGOLE, piste, senza_pista: RS.resaMese(R.senzaPista, [], mese, D.OGGI, D.ORA, true) };
}
export function impostaPctPass(sessione, partnerId, pct, dal, motivo) {
  if (!sessione || sessione.interno !== 'dir') throw new Error('negato');
  if (!(pct >= 0 && pct <= 100) || !(motivo || '').trim()) return { ok: false, motivo: 'Percentuale tra 0 e 100 e motivo obbligatorio' };
  const R = resaDati(); const p = R.piste[partnerId] || (R.piste[partnerId] = { mov: [], condizioni: [] });
  p.condizioni = p.condizioni.filter(c => !(c.pct != null && c.dal === dal)).concat({ dal, pct });
  registra(sessione, 'resa.pct_pass', partnerId, pct + '% sui pass dal ' + dal + ' · ' + motivo);
  return { ok: true };
}

/** QUOTE-QR-01: importi alla pista per abbonamento nuovo dal QR (nel prodotto keipaddock.imposta_quote_qr). Solo Direzione. */
export function impostaQuoteQr(sessione, partnerId, rentalCent, privatoCent, dal, motivo) {
  if (!sessione || sessione.interno !== 'dir') throw new Error('negato');
  const ok = (v) => Number.isInteger(v) && v >= 0 && v <= 100000;
  if (!ok(rentalCent) || !ok(privatoCent) || !(motivo || '').trim()) return { ok: false, motivo: 'Importi da 0 a 1.000 € e motivo obbligatorio' };
  const R = resaDati(); const p = R.piste[partnerId] || (R.piste[partnerId] = { mov: [], condizioni: [] });
  p.condizioni = p.condizioni.filter(c => !(c.qr && c.dal === dal)).concat({ dal, qr: { rental: rentalCent, privato: privatoCent } });
  registra(sessione, 'resa.quote_qr', partnerId, 'QR: Rental ' + rentalCent / 100 + ' €, Privato ' + privatoCent / 100 + ' € dal ' + dal + ' · ' + motivo);
  return { ok: true };
}

// ---------- PADDOCK-DASHBOARD-01 · Coda di approvazioni (nel prodotto keipaddock.approvazioni, migrazione 20261210090000)
// Esempi dimostrativi: le richieste vere arriveranno dalle sezioni (Prezzi, Resa, Partner, pubblicazioni).
import { puoAdmin as puoAdminA } from './permessi.js';
const TIPI_APPROVAZIONE = { pagamento: 'Pagamento in uscita', contratto: 'Contratto', prezzo: 'Cambio di prezzo', pubblicazione: 'Pubblicazione', azione: 'Azione su KartLab Pro' };
const codaApprovazioni = [
  { id: 'ap1', tipo: 'pagamento', titolo: 'Versamento del mese alla pista', pista: 'p13', chi: 'Amministratore', quando: '09/12 18:20', dettaglio: 'Quote del mese di novembre secondo la Resa delle piste.', stato: 'in_attesa' },
  { id: 'ap2', tipo: 'contratto', titolo: 'Accordo di adesione della pista', pista: 'p14', chi: 'Commerciale', quando: '09/12 16:05', dettaglio: 'Bozza da firmare alla demo del 17/12.', stato: 'in_attesa' },
  { id: 'ap3', tipo: 'prezzo', titolo: 'Nuova proposta di listino Rental', pista: null, chi: 'Amministratore', quando: '09/12 11:40', dettaglio: 'Proposta da Prezzi: il valore resta «Da decidere» finché non approvi.', stato: 'in_attesa' },
  { id: 'ap4', tipo: 'pubblicazione', titolo: 'Nuova versione dell’app KartLab Pro', pista: null, chi: 'Tecnico', quando: '09/12 21:10', dettaglio: 'Prove verdi sul ramo; manca il merge su main.', stato: 'in_attesa' },
];
const conNomi = (a) => ({ ...copia(a), tipoNome: TIPI_APPROVAZIONE[a.tipo] || a.tipo, pistaNome: a.pista ? nomePartner(a.pista) : null });
export function approvazioni(sessione) {
  if (!vedeSezioneAdmin(sessione, 'approvazioni') && !vedeSezioneAdmin(sessione, 'control-room')) throw new Error('negato');
  if (!vedeSezioneAdmin(sessione, 'approvazioni')) return [];
  return codaApprovazioni.map(conNomi);
}
export function decidiApprovazione(sessione, id, approva, motivo) {
  if (!puoAdminA(sessione, 'approvazioni.decidi')) return { ok: false, motivo: 'Decide solo la Direzione' };
  const a = codaApprovazioni.find(x => x.id === id);
  if (!a || a.stato !== 'in_attesa') return { ok: false, motivo: 'Richiesta già decisa o inesistente' };
  if (!approva && !(motivo || '').trim()) return { ok: false, motivo: 'Per rifiutare serve un motivo' };
  Object.assign(a, { stato: approva ? 'approvata' : 'rifiutata', motivo: (motivo || '').trim() || null, decisaIl: D.OGGI.split('-').reverse().join('/') + ' ' + D.ORA });
  registra(sessione, 'approvazioni.' + (approva ? 'approva' : 'rifiuta'), a.pista || 'keipro', TIPI_APPROVAZIONE[a.tipo] + ' · ' + a.titolo + (a.motivo ? ' · ' + a.motivo : ''));
  return { ok: true };
}
export function chiediApprovazione(sessione, r) {
  if (!puoAdminA(sessione, 'approvazioni.chiedi') || !TIPI_APPROVAZIONE[r.tipo] || !(r.titolo || '').trim()) return { ok: false, motivo: 'Richiesta non valida' };
  const a = { id: 'ap' + (codaApprovazioni.length + 1), tipo: r.tipo, titolo: r.titolo.trim(), pista: r.pista || null, chi: sessione.nome, quando: D.OGGI.split('-').reverse().join('/').slice(0, 5) + ' ' + D.ORA, dettaglio: r.dettaglio || null, stato: 'in_attesa' };
  codaApprovazioni.unshift(a); registra(sessione, 'approvazioni.chiedi', a.pista || 'keipro', a.titolo);
  return { ok: true, id: a.id };
}
/** MIGRA-BOX-01 Fase B · un'azione del Box in coda (nel prodotto keipaddock.chiedi_azione). */
export function chiediAzione(sessione, r) {
  if (!['dir', 'adm'].includes(sessione && sessione.interno)) return { ok: false, motivo: 'Le azioni su KartLab Pro le chiedono Direzione e Amministratore' };
  // stesse regole del vincolo approvazioni_azione_check (migrazioni 20261210120000 e 20261220090000)
  const z = r.azione || {};
  const okFn = ['admin-utenti', 'team-spazio', 'stripe-team', 'news-invia'].includes(z.fn) && !!(z.corpo && z.corpo.azione);
  const okRpc = !z.fn && ['omaggio_rental_concedi', 'omaggio_rental_revoca'].includes(z.rpc) && !!z.args && typeof z.args === 'object' && !Array.isArray(z.args);
  if (!okFn && !okRpc) return { ok: false, motivo: 'azione non ammessa nella coda di approvazioni' };
  const a = { id: 'ap' + (codaApprovazioni.length + 1), tipo: 'azione', titolo: r.titolo, pista: null, chi: sessione.nome, quando: D.OGGI.split('-').reverse().join('/').slice(0, 5) + ' ' + D.ORA,
    dettaglio: r.dettaglio || null, stato: 'in_attesa', azione: r.azione };
  codaApprovazioni.unshift(a); registra(sessione, 'approvazioni.chiedi', 'keipro', a.titolo);
  return { ok: true, id: a.id };
}
/** Esito dell'esecuzione dopo l'ok (nel prodotto keipaddock.registra_esito). */
export function registraEsito(sessione, id, ok, dati) {
  const a = codaApprovazioni.find(x => x.id === id);
  if (!a || a.stato !== 'approvata' || a.eseguita) return { ok: false };
  a.esito = { ok, dati }; if (ok) a.eseguita = D.OGGI.split('-').reverse().join('/') + ' ' + D.ORA;
  registra(sessione, ok ? 'approvazioni.eseguita' : 'approvazioni.non_eseguita', 'keipro', a.titolo);
  return { ok: true };
}
/** Funnel del QR Rental (dimostrativo): scansioni e primi turni ricavati dai pagamenti della resa demo. */
export function funnelQr(sessione, mese, pista) {
  let d; try { d = resaPiste(sessione, mese); } catch { return null; }
  const righe = d.piste.filter(p => !pista || p.circuito_id === pista);
  const pag = righe.reduce((t, p) => t + (p.rental_nuovi || 0), 0);
  return { scansioni: pag * 7 + righe.length * 12, primoTurno: pag * 2 + righe.length };
}
/** Piste per il selettore in alto della Dashboard. */
export const pisteDashboard = () => stato.partner.filter(p => p.vita !== 'sosp').map(p => ({ id: p.id, nome: p.nome }));

// ---------- Cassa (dimostrativa): storico dei pagamenti com'è nel prodotto (keipaddock.pagamenti). Numeri inventati, marcati come tali nella pagina.
const PAG_DEMO = [
  ['2026-11-04T14:58:00Z', 'abbonamento', 'pagato', 6930, 0, 129, 'racing'], ['2026-11-06T19:46:00Z', 'abbonamento', 'pagato', 3129, 0, 72, 'pro'],
  ['2026-11-09T10:00:00Z', 'abbonamento', 'fallito', 6930, 0, null, null], ['2026-11-17T18:45:00Z', 'abbonamento', 'pagato', 1043, 0, 41, 'pro'],
  ['2026-11-23T09:01:00Z', 'abbonamento', 'pagato', 5215, 0, 103, 'pro'], ['2026-12-02T11:00:00Z', 'pass', 'pagato', 490, 490, 32, 'pass24'],
  ['2026-12-05T17:59:00Z', 'abbonamento', 'pagato', 1043, 0, 82, 'pro'],
].map(([quando, tipo, esito, importo_cent, rimborsato_cent, commissioni_cent, piano], i) => ({ stripe_id: 'ch_demo' + i, quando, tipo, esito, importo_cent, rimborsato_cent, commissioni_cent, piano,
  email: 'pilota' + (i + 1) + '@esempio.it', motivo_fallito: esito === 'fallito' ? 'Carta rifiutata' : null, da: tipo === 'pass' || i === 6 ? 'keipaddock' : 'kartlab', demo: true }));
export function pagamentiMese(mese) { return PAG_DEMO.filter(p => p.quando.slice(0, 7) === mese); }
export function incassiMesi() {
  const mesi = [...new Set(PAG_DEMO.map(p => p.quando.slice(0, 7)))].sort().map(mese => {
    const r = PAG_DEMO.filter(p => p.quando.slice(0, 7) === mese), ok = r.filter(p => p.esito === 'pagato');
    return { mese, lordo_cent: ok.reduce((s, p) => s + p.importo_cent, 0), rimborsi_cent: ok.reduce((s, p) => s + p.rimborsato_cent, 0),
      commissioni_cent: ok.reduce((s, p) => s + p.commissioni_cent, 0), pagati: ok.length, falliti: r.length - ok.length,
      abbonamenti_cent: ok.filter(p => p.tipo === 'abbonamento').reduce((s, p) => s + p.importo_cent, 0), pass_cent: ok.filter(p => p.tipo === 'pass').reduce((s, p) => s + p.importo_cent, 0),
      da_keipaddock: ok.filter(p => p.da === 'keipaddock').length, da_keipaddock_cent: ok.filter(p => p.da === 'keipaddock').reduce((s, p) => s + p.importo_cent, 0) };
  });
  return { mesi, letto_il: D.OGGI + 'T09:00:00Z', demo: true };
}
export async function aggiornaCassa() { return { ok: true, letti: PAG_DEMO.length, demo: true }; }

// Quota sulle prenotazioni (dimostrativa): nella demo non si salva, la scheda lo dice.
const QUOTA_DEMO = {};
export function condizioniQuota(circuitoId) { return QUOTA_DEMO[circuitoId] || []; }
export async function impostaQuotaPrenotazioni(sessione, circuitoId, pct, dal, al, motivo) {
  if (!sessione || sessione.interno !== 'dir') return { ok: false, motivo: 'Solo la Direzione' };
  (QUOTA_DEMO[circuitoId] = QUOTA_DEMO[circuitoId] || []).push({ pct, dal, al: al || null, motivo });
  return { ok: true };
}

// ---------- KPD-ACCESSO-01: giornata dell'Accesso pista (gruppi del giorno, pubblicazione, spostamenti). Stesse regole di keipaddock.accesso_* (migrazione 20261211120000).
const chiaveAcc = (sv, data) => sv + '|' + data;
export function accessoGiorno(sessione, pid, sv, data) { const s = sedeOriginale(pid); return s ? copia((s.accessoGiorni || {})[chiaveAcc(sv, data)] || null) : null; }
const puoAcc = (sessione, pid) => { const ctx = contestoPartner(sessione, pid, stato.deleghe); return !!ctx && puoPartner(ctx, 'prenotazione.modifica'); };
export function salvaGiornoAccesso(sessione, pid, sv, data, gruppi) {
  if (!puoAcc(sessione, pid)) return { ok: false, motivo: 'Permesso negato' };
  scriviSede(pid, s => { s.accessoGiorni = s.accessoGiorni || {}; const k = chiaveAcc(sv, data); s.accessoGiorni[k] = { ...(s.accessoGiorni[k] || {}), gruppi: gruppi ? copia(gruppi) : null }; });
  return { ok: true };
}
export function pubblicaGiornoAccesso(sessione, pid, sv, data) {
  if (!puoAcc(sessione, pid)) return { ok: false, motivo: 'Permesso negato' };
  scriviSede(pid, s => { s.accessoGiorni = s.accessoGiorni || {}; const k = chiaveAcc(sv, data); s.accessoGiorni[k] = { gruppi: null, ...(s.accessoGiorni[k] || {}), pubblicato: new Date().toISOString() }; });
  return { ok: true };
}
export function spostaGruppo(sessione, pid, id, gruppo) {
  if (!puoAcc(sessione, pid)) return { ok: false, motivo: 'Permesso negato' };
  let ok = false; scriviSede(pid, s => { const b = s.prenotazioni.find(x => x.id === id); if (b && b.accesso) { b.accesso = { ...b.accesso, gruppo: gruppo || null }; ok = true; } });
  return ok ? { ok: true } : { ok: false, motivo: 'Prenotazione non trovata' };
}
import * as AC from './accesso.js';
/** Demo di keipaddock.invia_richiesta per l'Accesso pista (la prenotazione del pilota da keipaddock.com): fascia, categoria, requisiti, gruppo automatico. */
export function accessoPrenota(pid, r) {
  const s = sedeOriginale(pid), sv = s && s.servizi.find(x => x.id === r.servizio);
  if (!sv || !AC.eAccesso(sv) || sv.stato !== 'Pubblicato' || !sv.online) return { ok: false, motivo: 'Servizio non più disponibile online' };
  const f = AC.fasceDelGiorno(sv, r.data).find(x => x.id === r.fascia);
  if (!f) return { ok: false, motivo: 'Fascia non disponibile in questo giorno' };
  if (AC.prezzoFascia(f) == null) return { ok: false, motivo: 'Prezzo della fascia da impostare' };
  const cat = sv.categorie || {};
  if (cat.obbligatoria && !r.categoria) return { ok: false, motivo: 'Scegli la categoria' };
  if (r.categoria && (cat.ammesse || []).length && !cat.ammesse.includes(r.categoria)) return { ok: false, motivo: 'Categoria non accettata da questa pista' };
  for (const [k, t] of AC.REQUISITI) if ((sv.requisiti || {})[k] && !(r.requisiti || {})[k]) return { ok: false, motivo: 'Manca: ' + t };
  const pren = MM.delGiorno(s, r.data).filter(b => MM.occupa(b));
  if (AC.liberi(sv, f, pren) < (r.piloti || 1)) return { ok: false, motivo: 'Posti esauriti in questa fascia' };
  const giorno = (s.accessoGiorni || {})[sv.id + '|' + r.data];
  const id = 'acc-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  s.clienti.push({ id: 'cl-' + id, nome: r.nome, prefisso: '+39', telefono: r.telefono || '3330000000', consensi: { servizio: true, commerciali: false } });
  s.prenotazioni.push({ id, data: r.data, ora: f.inizio, servizio: sv.id, tipologia: sv.tipologia, modello: null, risorsa: 'accesso:' + sv.id, piloti: r.piloti || 1, turni: 1, durata: AC.minuti(f), intervallo: 0,
    stato: 'Confermata', blocco: false, priorita: 'P2', cliente: 'cl-' + id, provenienza: { tecnica: 'portale', dichiarata: null }, prezzo: f.prezzo, extra: [],
    accesso: { fascia: f.id, categoria: r.categoria || null, gruppo: AC.gruppoPer(AC.gruppiDelGiorno(sv, giorno), f.id, r.categoria), requisiti: r.requisiti || {} } });
  invalida(s);
  return { ok: true, id };
}
/** Demo di keipaddock.prenotazione_da_codice: cosa vede il pilota (gruppo e orari solo quando la pista li pubblica). */
export function accessoVistaPilota(pid, id) {
  const s = sedeOriginale(pid), b = s && s.prenotazioni.find(x => x.id === id); if (!b || !b.accesso) return null;
  const sv = s.servizi.find(x => x.id === b.servizio), giorno = (s.accessoGiorni || {})[sv.id + '|' + b.data], f = (sv.fasce || []).find(x => x.id === b.accesso.fascia);
  const g = giorno && giorno.pubblicato ? AC.gruppiDelGiorno(sv, giorno).find(x => x.id === b.accesso.gruppo) : null;
  return { fascia: f ? { nome: f.nome, inizio: f.inizio, fine: f.fine } : null, categoria: b.accesso.categoria, pubblicato: !!(giorno && giorno.pubblicato),
    gruppo: g ? { nome: g.nome, orari: g.orari || [] } : null };
}
/** Blocco 1 del pacchetto 11/12: la pista apre la prenotazione, non è più «NUOVA» (come keipaddock.segna_vista). */
export function segnaVista(pid, id) { scriviSede(pid, s => { const b = s.prenotazioni.find(x => x.id === id); if (b && b.vista_il === null) b.vista_il = new Date().toISOString(); }); return { ok: true }; }
// PRO-02 · professionisti affiliati (demo): uno approvato che lavora in ogni pista, uno in attesa per la Direzione
const PRO_D = [
  { id: 'pro-demo-1', slug: 'officina-esempio', tipo: 'meccanico', nome: 'Officina d’esempio', descrizione: 'Assistenza 2T e 4T, carburazione e rapporti.', zona: 'Trapani', regione: 'Sicilia', telefono: '3330000000', email: null,
    foto: [], logo: null, palmares: [{ anno: 2025, titolo: 'Campionato regionale KZ2 (esempio)' }], servizi: [{ id: 's1', nome: 'Assistenza per la giornata', descrizione: '', prezzo: 80, unita: 'a prenotazione', per: 'kart-proprio', capacitaGiorno: 3 }],
    stato: 'Approvato', tutte: true, creato: new Date().toISOString() },
  { id: 'pro-demo-2', slug: 'team-esempio', tipo: 'team', nome: 'Team d’esempio', descrizione: 'Kart KZ sotto la tenda, pronti per girare.', zona: 'Palermo', regione: 'Sicilia', telefono: '3331111111', email: 'team@esempio.it',
    foto: [], logo: null, palmares: [], servizi: [{ id: 'kz', nome: 'Kart KZ sotto la tenda', descrizione: 'Telaio e motore pronti', prezzo: 250, unita: 'a pilota', per: 'tutti', capacitaGiorno: 1 }],
    stato: 'In attesa', creato: new Date().toISOString() },
];
export async function caricaProfessionisti(pid) { return professionisti(pid); }
export const professionisti = (pid) => PRO_D.filter(p => p.stato === 'Approvato' && p.tutte).map(p => ({ ...p, telefono: undefined, email: undefined, piste: [{ id: pid, slug: 'pista', nome: 'Questa pista' }] }));
export const professionistiDirezione = () => PRO_D.map(p => ({ ...p, quota: p.esente ? { stato: 'inclusa', con: 'direzione', esente: p.esente } : { stato: p.stato === 'Approvato' ? 'da_pagare' : 'non_dovuta' }, piste_dettaglio: p.scelte ? PISTE_DEMO.filter(x => p.scelte.includes(x.id)) : p.tutte ? [PISTE_DEMO[0]] : [] }));
// ESPERIENZE-01 (demo)
const RE_D = {};
export function richiesteEsperienze(pid) { return RE_D[pid] || (RE_D[pid] = []); }
export async function statoRichiestaEsperienza(pid, id, stato) { const r = (RE_D[pid] || []).find(x => x.id === id); if (r) r.stato = stato; }
// AGGIUNGI-01 (demo)
const RP_D = [{ id: 1, creato: new Date().toISOString(), pista: 'Kartodromo d’esempio', citta: 'Ragusa', nome: 'Mario', contatto: '333 0000000', kart: 12, attivita: ['Noleggio'], nota: null, stato: 'Nuova' }];
export const richiestePiste = () => RP_D;
export async function statoRichiestaPista(id, stato) { const r = RP_D.find(x => x.id === id); if (r) r.stato = stato; }
// VISITE-01 (demo)
export function visiteSito(giorni) {
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const serie = giorni === 1 ? Array.from({ length: 12 }, (_, i) => ({ t: i, visite: [0, 0, 0, 0, 0, 1, 2, 5, 9, 31, 44, 28][i], pagine: [0, 0, 0, 0, 0, 2, 5, 14, 22, 96, 120, 71][i] }))
    : Array.from({ length: giorni }, (_, i) => { const d = new Date(oggi + 'T12:00:00'); d.setDate(d.getDate() - (giorni - 1 - i)); return { t: d.toLocaleDateString('sv-SE'), visite: 20 + (i * 7) % 60, pagine: 60 + (i * 19) % 170 }; });
  const tot = (k) => serie.reduce((s, x) => s + x[k], 0), v = tot('visite');
  return { giorni, dal: '2026-01-01T08:00:00Z', visite: v, pagine: tot('pagine'), mobile: Math.round(v * 0.8), visite_prima: Math.round(v / 1.25), serie,
    piu_viste: [{ pagina: '/', pagine: 90 }, { pagina: '/piloti', pagine: 60 }, { pagina: '/classifiche/pilota', pagine: 41 }, { pagina: '/piste/kartodromo-esempio-it', pagine: 22 }, { pagina: '/iscriviti', pagine: 12 }],
    provenienze: [{ da: 'mail-iscritti', visite: 50 }, { da: 'l.instagram.com', visite: 30 }, { da: 'instagram.com', visite: 8 }, { da: 'diretto', visite: 25 }, { da: 'google.com', visite: 7 }] };
}
// PRENOTAZIONI-DIR-01 (demo): stesse regole di keipaddock.prenotazioni_direzione
export function prenotazioniPiste(dal, al) {
  ikb();
  const quote = new Map(), dubbi = new Map(), righe = [], chiave = (s, id) => s.id + '|' + id;
  for (const s of pubbliche()) {
    // nel prodotto l'esito e l'aliquota li mette il database alla scrittura; le prenotazioni di base della demo non li hanno
    const ESITO = { Confermata: 'prenotata', Arrivata: 'presentato', 'In pista': 'presentato', Completata: 'presentato', 'Mancata presentazione': 'no_show' };
    const tutte = s.prenotazioni.map(b => ({ ...b, esito: b.esito || ESITO[b.stato] || null, aliquotaIva: b.aliquotaIva ?? R.aliquotaTurniDemo }));
    const nel = tutte.filter(b => b.data >= dal && b.data <= al);
    for (const mese of new Set(nel.filter(IK.daKeiPaddock).map(b => b.data.slice(0, 7)))) {
      const m = IK.calcolaMese({ ...s, prenotazioni: tutte }, mese, { condizioni: stato.ikb.condizioni, codici: stato.ikb.codici, adesso: adesso(), R });
      m.righe.forEach(r => quote.set(chiave(s, r.prenotazione), r.quotaCent)); m.anomalie.forEach(a => dubbi.set(chiave(s, a.prenotazione), a.motivo));
    }
    for (const b of nel) {
      const eff = IK.esitoEffettivo(b, adesso(), R), t = b.provenienza.tecnica;
      righe.push({ id: b.id, circuito_id: s.id, circuito: s.nome, data: b.data, ora: b.ora, servizio: MM.servizio(s, b.servizio).nome, piloti: b.piloti, presenti: b.presenti || null, origine: t,
        a_mano: !!b.aMano || ['cassa', 'telefono', 'whatsapp'].includes(t), keipaddock: IK.daKeiPaddock(b), stato: b.stato, esito: eff, creata: b.creata,
        valore_cent: b.prezzo && b.prezzo.modo === 'importo' ? Math.round(b.prezzo.euro * 100) * (eff === 'presentato' ? b.presenti || b.piloti : b.piloti) : null,
        quota_cent: quote.has(chiave(s, b.id)) ? quote.get(chiave(s, b.id)) : null, manca: dubbi.get(chiave(s, b.id)) || null });
    }
  }
  righe.sort((x, y) => (x.data + x.ora + x.circuito).localeCompare(y.data + y.ora + y.circuito));
  return { dal, al, dimostrative: 0, righe };
}
// TENTATIVI-01 (demo): persone inventate, stesse colonne di keipaddock.tentativi_pagamento
export function tentativiPagamento(dal, al) {
  const q = (g, ora) => MM.piuGiorni(oggi(), -g) + 'T' + ora + ':00+01:00';
  const r = (nome, prodotto, piano, importo_cent, g, volte, da, esito, altro) => ({ user_id: 'demo-' + nome, nome, email: nome.toLowerCase().replace(/ /g, '.') + '@esempio.it', telefono: '3330000000', prodotto, piano, importo_cent,
    primo: q(g, '18:10'), ultimo: q(g, '18:40'), volte, da, esito, pagato_il: null, mail_il: null, ...altro });
  return [r('Prova Uno', 'pro', 'pro-1-fondatore', 1043, 1, 3, 'keipaddock', 'non pagato'), r('Prova Due', 'rental', 'mensile', null, 2, 1, 'kartlab', 'non pagato', { telefono: null, mail_il: q(1, '19:00') }),
    r('Prova Tre', 'pro', 'pro-12', 11900, 4, 2, 'kartlab', 'pagato', { pagato_il: q(3, '09:00') }), r('Prova Quattro', 'pass', 'pass24', null, 5, 1, null, 'fallito'),
    { ...r('Prova', 'quota', null, 3538, 6, 1, null, 'prova'), user_id: null, nome: null, email: null, telefono: null }].filter(x => x.ultimo.slice(0, 10) >= dal && x.ultimo.slice(0, 10) <= al);
}
export const pisteDaScegliere = async () => PISTE_DEMO;
export async function creaProfessionista(sessione, d) {   // PRO-DIR-01 (demo, in memoria)
  const att = d.attivita || [d.tipo];
  if (!att.length || !att.every(k => ['meccanico', 'preparatore', 'team', 'coach', 'foto'].includes(k))) return { ok: false, motivo: 'Scegli il tipo' };
  if (String(d.nome || '').trim().length < 2) return { ok: false, motivo: 'Scrivi il nome (2-80 caratteri)' };
  if (!String(d.telefono || '').trim() && !String(d.email || '').trim()) return { ok: false, motivo: 'Serve almeno il telefono o la mail' };
  const id = 'pro-demo-' + (PRO_D.length + 1);
  PRO_D.push({ id, slug: id, tipo: att[0], attivita: att, scelte: d.piste, nome: d.nome.trim(), descrizione: d.descrizione || '', zona: d.zona || '', regione: d.regione || '', telefono: d.telefono || null, email: d.email || null,
    foto: [], logo: null, palmares: [], servizi: (d.servizi || []).map((x, i) => ({ id: 's' + i, descrizione: '', unita: 'a pilota', per: 'tutti', capacitaGiorno: 5, ...x, prezzo: Number(String(x.prezzo).replace(',', '.')) })),
    stato: 'Approvato', creato: new Date().toISOString() });
  return { ok: true, id };
}
export async function modificaProfessionista(sessione, id, d) {   // PRO-MODIFICA-01 (demo, in memoria)
  const p = PRO_D.find(x => x.id === id); if (!p) return { ok: false, motivo: 'Professionista non trovato' };
  if (String(d.nome || '').trim().length < 2) return { ok: false, motivo: 'Scrivi il nome (2-80 caratteri)' };
  if (d.sito && !/^https:\/\/\S{3,200}$/.test(d.sito)) return { ok: false, motivo: 'Il sito deve cominciare con https://' };
  Object.assign(p, d, { ...(d.attivita ? { tipo: d.attivita[0] } : {}), ...(d.piste ? { scelte: d.piste } : {}), servizi: d.servizi.map((x, i) => ({ id: 's' + i, descrizione: '', per: 'tutti', capacitaGiorno: 5, ...x, prezzo: Number(String(x.prezzo).replace(',', '.')) })) });
  return { ok: true, id };
}
export async function collegaProfessionista(sessione, id, email) { const p = PRO_D.find(x => x.id === id); p.account = email || null; return { ok: true }; }
export async function caricaLogoProfessionista(sessione, id, blob) { return URL.createObjectURL(blob); }
export async function esentaQuota(sessione, id, esente, motivo) {   // QUOTA-PRO-02 (demo)
  if (esente && !String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
  PRO_D.find(x => x.id === id).esente = esente ? motivo.trim() : null; return { ok: true };
}
export async function rimuoviProfessionista(sessione, id, motivo) {
  if (!String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
  const i = PRO_D.findIndex(x => x.id === id); if (i < 0) return { ok: false, motivo: 'Professionista non trovato' };
  PRO_D.splice(i, 1); return { ok: true };
}
export async function decidiProfessionista(sessione, id, st, motivo) {
  const p = PRO_D.find(x => x.id === id); if (!p) return { ok: false, motivo: 'Professionista non trovato' };
  if (['Rifiutato', 'Sospeso'].includes(st) && !String(motivo || '').trim()) return { ok: false, motivo: 'Scrivi il motivo' };
  Object.assign(p, { stato: st, motivo: motivo || null, deciso_il: new Date().toISOString() }); return { ok: true };
}

// ───────── SERVIZI-PISTA-01 e CAT-MODELLI-01 nei dati dimostrativi (in memoria, nulla si salva) ─────────
import { STRUTTURE_BASE } from './strutture.js';
const catDemo = { kart: [{ id: 'sodi-rt10-390', marca: 'Sodi', modello: 'RT10 390', motore: '4 tempi', cilindrata: 390, classe: 'noleggio', eta_min: 14, altezza_min: 150, attivo: true }],
  servizi: [], strutture: STRUTTURE_BASE };
export const catalogoModelli = () => catDemo;
const richDemo = [];
export function richiediStruttura(slug, id, r) {
  const x = circuitoPubblico(slug); const st = x && (x.portale.strutture || []).find(s => s.id === id && s.prenotabile);
  if (!account()) return { ok: false, motivo: 'Per chiedere serve il tuo account KeiPRO' };
  if (!st) return { ok: false, motivo: 'Questo servizio non si prenota online' };
  richDemo.unshift({ id: 'RS-' + (richDemo.length + 1), pid: x.id, slug, circuito: x.nome, struttura: st.nome, struttura_nome: st.nome, modulo: r.modulo, giorno: r.giorno, ora: r.ora || null,
    notti: r.notti ? +r.notti : null, persone: r.persone ? +r.persone : null, note: r.note || null, stato: 'Nuova', risposta: null, contatto: { nome: r.nome, telefono: r.telefono }, creata: new Date().toISOString() });
  return { ok: true };
}
export const mieRichiesteStrutture = () => account() ? richDemo : [];
export function annullaRichiestaStruttura(id) { const q = richDemo.find(x => x.id === id); if (q) q.stato = 'Annullata'; return { ok: true }; }
export const ricaricaMieRichiesteStrutture = () => {};
export const richiesteStrutture = (pid) => richDemo.filter(x => x.pid === pid);
export function decidiRichiestaStruttura(pid, id, stato, risposta) { const q = richDemo.find(x => x.id === id); if (q) { q.stato = stato; q.risposta = risposta || null; } return { ok: true }; }

// LIVELLI-01 · Paddock e Paddock Live (nel prodotto keipaddock.livello_pista / imposta_livello_pista). Demo: Triscina e Pergusa
// sono Paddock Live (decisione del 14/12, KPD-PIANI-01); le altre piste dimostrative non hanno un livello.
const livelloDemo = { p13: { piano: 'paddock_live', fonte: 'direzione', motivo: 'Dati dimostrativi' }, p14: { piano: 'paddock_live', fonte: 'direzione', motivo: 'Dati dimostrativi' },
  'demo-1': { piano: 'paddock_live', fonte: 'direzione', motivo: 'Dati dimostrativi' } };   // demo-1: Triscina nella Dashboard dimostrativa
export function livelloPista(sessione, pid) {
  const dir = sessione && ['dir', 'adm'].includes(sessione.interno);
  if (!dir && !contestoPartner(sessione, pid, stato.deleghe)) return null;
  return livelloDemo[pid] || { piano: null, fonte: null };
}
export function impostaLivelloPista(sessione, pid, piano, motivo) {
  soloDirezione(sessione);
  if (!['paddock', 'paddock_live'].includes(piano)) return { ok: false, motivo: 'Livello non valido' };
  if (String(motivo || '').trim().length < 3) return { ok: false, motivo: 'Scrivi il motivo' };
  livelloDemo[pid] = { piano, fonte: 'direzione', motivo: motivo.trim() };
  registra(sessione, 'pista.livello', nomePartner(pid) + ' · ' + piano, motivo);
  return { ok: true, livello: livelloDemo[pid] };
}
