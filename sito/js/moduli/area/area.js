// AREA-04 (Salvo 14/12/2026 19:42, a voce): «abbiamo il Manager, facciamoli entrare tutti da lì… in base ai loro accessi vedono quello che
// devono vedere riguardo la loro performance» · «io con l'account admin vedo tutto».
// manager.keipaddock.com/#/area: piste, professionisti, Scout e KartLabber vedono i propri risultati; la Direzione apre quelli di chiunque.
// I permessi li decide il database (keipaddock.area_mia, area_pista, area_pro, area_scout, area_kartlabber; per la Direzione area_elenco e *_di).
import { h, icona, ICONE } from '../../core/ui.js';
import * as RM from '../../core/remoto.js';
import { CONFIG } from '../../config.js';
import { vSchedaPro, azzeraScheda } from './scheda-pro.js';
import { azzeraCalendario } from './calendario-pro.js';
import { azzeraPrenotazioni, demoAttese } from './prenotazioni-pro.js';

const reale = () => CONFIG.modo === 'reale';
const ST = { mia: undefined, elenco: undefined, dati: {}, err: '', seg: { pista: '', citta: '', referente: '', contatto: '', nota: '' }, segEsito: '', segFatto: false, invio: false };
export function azzeraArea() { azzeraScheda(); azzeraCalendario(); azzeraPrenotazioni(); ST.mia = undefined; ST.elenco = undefined; ST.dati = {}; ST.err = ''; }

/* ---------- dati dimostrativi (stesse forme delle funzioni del database) ---------- */
const MESI6 = (() => { const o = new Date(), l = []; for (let i = 5; i >= 0; i--) { const d = new Date(o.getFullYear(), o.getMonth() - i, 1); l.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); } return l; })();
const DEMO = {
  area_mia: { piste: [{ id: 'p13', nome: 'Circuito Internazionale Triscina', ruolo: 'titolare' }], professionista: { id: 'pr1', nome: 'Officina Rossi', stato: 'Approvato' },
    scout: { codice: 'SC-001', nome: 'Mario Scout', stato: 'Attivo' }, kartlabber: { codice: 'mariorossi', nome: 'Mario Rossi' } },
  area_elenco: { piste: [{ id: 'p13', nome: 'Circuito Internazionale Triscina' }], professionisti: [{ id: 'pr1', nome: 'Officina Rossi', stato: 'Approvato' }],
    scout: [{ id: 'sc1', nome: 'Mario Scout', codice: 'SC-001', stato: 'Attivo' }], kartlabber: [{ id: 'kl1', nome: 'Mario Rossi', codice: 'mariorossi', attivo: true, account: true }] },
  area_pista: { mesi: MESI6.map((m, i) => ({ mese: m, prenotazioni: [3, 5, 4, 8, 6, 2][i], piloti: [5, 9, 7, 14, 11, 3][i], online: [0, 1, 1, 3, 2, 1][i], valore_euro: [120, 210, 160, 360, 250, 80][i], senza_prezzo: 0, pass: null, rental_attivi: null })),
    contratto: { codice: 'KP-DEMO-001', stato: 'Per la firma', piano: 'Paddock Live', quota: 145, sconto: 20, sconto_mesi: 3 },
    documenti: [{ tipo: 'fattura', numero: '12/2026', data: '2026-12-01', descrizione: 'Canone Paddock Live, dicembre', importo_cent: 14500, pagata: false, url: null },
      { tipo: 'fattura', numero: '11/2026', data: '2026-11-01', descrizione: 'Canone Paddock Live, novembre', importo_cent: 14500, pagata: true, url: null }], obiettivi: [{ id: 'foto', fatto: true }, { id: 'descrizione', fatto: true }, { id: 'orari', fatto: true }, { id: 'servizi', fatto: true }, { id: 'pubblicata', fatto: true }, { id: 'prima_online', fatto: false }] },
  area_pro: { scheda: { nome: 'Officina Rossi', stato: 'Approvato', slug: 'officina-rossi', creato: MESI6[0] + '-01' },
    calendario: [{ data: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), ora: '10:00', pista: 'Circuito Internazionale Triscina', pilota: 'Luca Bianchi', servizio: 'Assistenza meccanica', qta: 1, stato: 'Confermata' },
      { data: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10), ora: '15:30', pista: 'Kartodromo Gilles Villeneuve', pilota: 'Marco Verdi', servizio: 'Cambio gomme', qta: 2, stato: 'Richiesta' }],
    mesi: MESI6.map((m, i) => ({ mese: m, servizi: [1, 3, 2, 5, 4, 2][i], euro: [70, 210, 140, 350, 280, 140][i] })),
    visite: { ultimi_30: 38, dal: MESI6[2] + '-04', mesi: MESI6.slice(2).map((m, i) => ({ mese: m, visite: [12, 25, 31, 38][i] })) },
    contratto: { codice: 'KP-PRO-DEMO', stato: 'Per la firma', piano: 'Professionista', importo: 29, decorrenza: '2027-01-01' },
    documenti: [{ tipo: 'fattura', numero: '7/2026', data: '2026-12-02', descrizione: 'Quota di affiliazione', importo_cent: 2900, pagata: true, url: null }] },
  area_scout: { scheda: { codice: 'SC-001', stato: 'Attivo', nome: 'Mario Scout' },
    arrivi: { link: 'https://keipaddock.com/?scout=SC-001', visite: 214, visite_30: 61, registrazioni: 23, registrazioni_30: 8, abbonati: 5, mesi: MESI6.map((m, i) => ({ mese: m, visite: [12, 25, 38, 31, 47, 61][i], registrazioni: [1, 2, 5, 3, 4, 8][i] })) },
    accordi: [{ codice: 'KP-ACC-DEMO', stato: 'Per la firma', revisione: 0, commissioni: { pista: 15, pro: 20, team: 20, qr: 20, factory: 20, broadcast: 20, professionisti: 20, premio: 200, premio_abbonati: 50 }, termini: { coda_mesi: 12, riepilogo_giorno: 10 } }],
    segnalazioni: [{ pista: 'Kartodromo Etna', citta: 'Catania', referente: 'Gino', stato: 'demo', creato: '2026-12-10T09:00:00Z' },
      { pista: 'Pista del Sole', citta: 'Trapani', stato: 'firmata', creato: '2026-10-02T09:00:00Z' }, { pista: 'Kart Planet', citta: 'Ragusa', stato: 'contattata', creato: '2026-11-20T09:00:00Z' },
      { pista: 'Minikart Valle', citta: 'Messina', stato: 'persa', motivo: 'ha già un gestionale', creato: '2026-09-15T09:00:00Z' }],
    movimenti: [{ tipo: 'pagata', descrizione: 'Bonifico commissioni novembre', importo_cent: 2175, competenza: '2026-12-10', pista: null },
      { tipo: 'maturata', descrizione: 'Canone dicembre · Pista del Sole', importo_cent: 2175, competenza: '2026-12-01', pista: 'Pista del Sole' },
      { tipo: 'maturata', descrizione: 'Canone novembre · Pista del Sole', importo_cent: 2175, competenza: '2026-11-01', pista: 'Pista del Sole' }],
    totali: { maturate_cent: 4350, pagate_cent: 2175 }, documenti: [{ tipo: 'altro', numero: null, data: '2026-12-10', descrizione: 'Riepilogo commissioni novembre', importo_cent: 2175, pagata: null, url: null }] },
  area_kartlabber: { nome: 'Mario Rossi', codice: 'mariorossi', iscritti: 4, iscritti_mese: 1, paganti: 2, quota_mese_cent: 489, pagato_cent: 976, ultimo_pagamento: '2026-12-05',
    piloti: [{ nome: 'Luca Bianchi', dal: '2026-12-02T10:00:00Z', turni: 3, piano: 'pro', abbonato: true }, { nome: 'A. B.', dal: '2026-11-10T10:00:00Z', turni: 0, abbonato: false }],
    pagamenti: [{ mese: '2026-11-01', importo_cent: 976, pagato_il: '2026-12-05' }] },
};
DEMO.area_pro_di = DEMO.area_pro; DEMO.area_scout_di = DEMO.area_scout; DEMO.area_kartlabber_di = DEMO.area_kartlabber;
/* SCEGLI-MANAGER-01 (Salvo, 23/12/2026: «con beccaria@kartlabpro.com si aprono due manager, subito dopo l'accesso chiedi cosa vogliono
   controllare e su quale manager vogliono entrare», «chi usa due app, chi ha più servizi, una volta loggato deve poter scegliere»): le app
   KartLab che lo stesso account usa (Engine, Team, Factory, Pro, Rental) compaiono nella scelta. Stessa regola di js/dopo-accesso.js di KartLab.
   scelto=1: KartLab non ripete la domanda. Se la lettura non risponde entro 4 secondi si entra come prima. */
const ACCOUNT_KARTLAB = 'https://kartlabpro.com/account/?scelto=1&torna=';
const KARTLAB = { engine: { href: ACCOUNT_KARTLAB + encodeURIComponent('https://engine.kartlabpro.com/'), t: 'KartLab Engine', s: 'I motori dell’officina: ore, noleggi, revisioni' },
  factory: { href: ACCOUNT_KARTLAB + encodeURIComponent('https://factory.kartlabpro.com/app/?vista=factory'), t: 'KartLab Pro Factory', s: 'Il box del team: sessioni, confronti, carburazione' },
  team: { href: ACCOUNT_KARTLAB + encodeURIComponent('https://team.kartlabpro.com/'), t: 'KartLab Pro Team', s: 'I piloti e i kart del tuo team' },
  pro: { href: ACCOUNT_KARTLAB + encodeURIComponent('https://kartlabpro.com/app/'), t: 'KartLab Pro', s: 'I tuoi turni, i tuoi giri, dove perdi tempo' },
  rental: { href: ACCOUNT_KARTLAB + encodeURIComponent('https://rental.kartlabpro.com/app-rental/'), t: 'KartLab Rental', s: 'I turni con il kart a noleggio e il KeiBox' } };
async function gestionaliKartlab(utente) {
  if (!reale()) return [];
  const entro = (p) => Promise.race([p, new Promise(r => setTimeout(() => r(null), 4000))]).catch(() => null);
  const leggi = (nome, schema = 'karting') => entro(RM.rpc(nome, {}, { schema }));
  const turni = (f) => entro(RM.esiste('karting', 'turni', { user_id: 'eq.' + utente, ...f }));
  const [officine, team, rental, tPro, tRental] = await Promise.all([leggi('engine_mie'), leggi('team_miei'), leggi('accesso_rental', 'comune'),
    turni({ or: '(file_origine.is.null,file_origine.not.ilike.*TELEFONO_KLP*)' }), turni({ file_origine: 'ilike.*TELEFONO_KLP*' })]);
  const gestiti = (team || []).filter(x => x.ruolo === 'manager' || x.ruolo === 'meccanico'), l = [];
  if ((officine || []).some(o => o.attiva)) l.push(KARTLAB.engine);
  if (gestiti.length) l.push(gestiti.some(x => x.factory_piloti != null) ? KARTLAB.factory : KARTLAB.team);
  if (tPro || (rental && rental.motivo === 'pro')) l.push(KARTLAB.pro);
  if (tRental || (rental && ['abbonamento_rental', 'pass', 'primo_daily', 'omaggio', 'campionato'].includes(rental.motivo))) l.push(KARTLAB.rental);
  return l;
}
/* chi arriva dalla scelta di KartLab (?da=kartlab) ha già risposto: la prima volta non si richiede */
const giaScelto = () => new URLSearchParams(location.search).get('da') === 'kartlab';
const togliDa = () => { const q = new URLSearchParams(location.search); q.delete('da'); history.replaceState(history.state, '', location.pathname + (String(q) ? '?' + q : '') + location.hash); };
async function rpc(nome, arg = {}) {
  if (reale()) return RM.rpc(nome, arg, { schema: 'keipaddock' });
  if (nome === 'scout_segnala') return { ok: true };
  if (nome === 'area_elenco') return DEMO.area_elenco;   // in demo l'elenco lo vede chi ha il profilo della Direzione (main.js passa dir)
  const x = JSON.parse(JSON.stringify(DEMO[nome] ?? null)); if (x && /^area_pro/.test(nome)) x.richieste_attesa = demoAttese();
  return x;
}

/* ---------- formati ---------- */
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const meseT = (m) => { const [y, mm] = String(m).split('-'); return MESI[Number(mm) - 1] + ' ' + String(y).slice(2); };
const giorno = (d) => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const euroC = (c) => c == null ? '—' : (c / 100).toLocaleString('it-IT', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
const euroE = (e) => e == null ? '—' : Math.round(Number(e)).toLocaleString('it-IT') + ' €';
const tile = (n, t, d) => h('div', { class: 'ar-tile' }, h('b', null, n), h('span', null, t), d ? h('small', null, d) : null);
const sez = (tit, dx, ...c) => h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, tit), dx ? h('span', null, dx) : null), ...c);
const vuoto = (t) => h('p', { class: 'ar-vuoto' }, t);
const riga = (sx, sotto, dx, dxSotto, cl) => h('div', { class: 'ar-riga' }, h('span', null, h('b', null, sx), sotto ? h('small', null, sotto) : null),
  h('span', { class: 'dx' }, dx ? h('b', { class: cl || null }, dx) : null, dxSotto ? h('small', { class: cl || null }, dxSotto) : null));
function barre(l, val, fmt, etich) {
  const max = Math.max(0, ...l.map(val).filter(v => v != null));
  return h('div', { class: 'ar-barre', role: 'img', 'aria-label': etich }, l.map(x => { const v = val(x); const ht = v == null || !max ? 0 : Math.max(3, Math.round(v / max * 100));
    return h('div', { class: 'ar-barra' }, h('span', { class: 'v' }, v == null ? '—' : fmt(v)), h('i', { stile: 'height:' + ht + '%', class: v == null ? 'nd' : null }), h('span', { class: 'm' }, meseT(x.mese))); }));
}
function documenti(d) {
  if (!d || !d.length) return vuoto('Nessun documento. Fatture e note della Direzione KeiPRO compaiono qui.');
  return h('div', { class: 'ar-lista' }, d.map(x => h('div', { class: 'ar-riga' },
    h('span', null, h('b', null, ({ fattura: 'Fattura', nota_credito: 'Nota di credito' }[x.tipo] || 'Documento') + (x.numero ? ' n. ' + x.numero : '')), h('small', null, giorno(x.data) + (x.descrizione ? ' · ' + x.descrizione : ''))),
    h('span', { class: 'dx' }, x.importo_cent != null ? h('b', null, euroC(x.importo_cent)) : null,
      x.pagata === true ? h('small', { class: 'ok' }, 'Pagata') : x.pagata === false ? h('small', { class: 'no' }, 'Da pagare') : null,
      x.url ? h('a', { href: x.url, target: '_blank', rel: 'noopener', class: 'btn' }, 'Apri') : null))));
}
const kv = (l) => h('div', { class: 'ar-kv' }, l.filter(Boolean).map(([k, v]) => h('div', null, h('small', null, k), h('b', null, v))));

/* ---------- pista ---------- */
const OB = { foto: ['Foto della pista', 'facile'], descrizione: ['Descrizione per i piloti', 'facile'], orari: ['Orari di apertura', 'facile'], servizi: ['Almeno un turno prenotabile online', 'facile'], pubblicata: ['Pista pubblicata su KeiPaddock', 'facile'], prima_online: ['Prima prenotazione online', 'prenotazioni'] };
function vPista(pid, d) {
  const ms = d.mesi || [], ora = ms[ms.length - 1] || {}, prima = ms[ms.length - 2] || {}, ob = d.obiettivi || [], fatti = ob.filter(o => o.fatto).length, c = d.contratto;
  const prec = (k, f) => prima.mese ? meseT(prima.mese) + ': ' + (f ? f(prima[k]) : prima[k]) : '';
  return [
    sez('Obiettivi di avvio', fatti + ' di ' + ob.length + ' completati',
      h('div', { class: 'ar-prog', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(ob.length), 'aria-valuenow': String(fatti), 'aria-label': 'Obiettivi completati' }, h('i', { stile: 'width:' + (ob.length ? Math.round(fatti / ob.length * 100) : 0) + '%' })),
      h('div', { class: 'ar-lista' }, ob.map(o => { const [t, dove] = OB[o.id] || [o.id, 'oggi'];
        return h('div', { class: 'ar-riga' + (o.fatto ? ' fatto' : '') }, h('span', { class: 'ar-spunta', 'aria-hidden': 'true' }, o.fatto ? icona('m5 12 5 5 9-10', 16, { spessore: '2.4' }) : null),
          h('span', null, h('b', null, t), h('small', null, o.fatto ? 'Fatto' : 'Da fare')), o.fatto ? null : h('a', { class: 'btn dx', href: '#/p/' + pid + '/' + dove }, 'Fallo ora')); }))),
    sez('Andamento', 'Ultimi 6 mesi',
      h('div', { class: 'ar-tiles' }, tile(String(ora.prenotazioni ?? '—'), 'prenotazioni questo mese', prec('prenotazioni')), tile(String(ora.piloti ?? '—'), 'piloti questo mese', prec('piloti')),
        tile(String(ora.online ?? '—'), 'prenotate online', prec('online')), tile(euroE(ora.valore_euro), 'valore delle prenotazioni', prec('valore_euro', euroE))),
      h('div', { class: 'ar-carta' }, barre(ms, x => x.prenotazioni, v => String(v), 'Prenotazioni per mese'),
        h('p', { class: 'piccolo' }, 'Il valore è la somma dei prezzi delle prenotazioni non cancellate: lo incassi tu in pista.'))),
    sez('Contratto con KeiPRO', null, c ? kv([['Contratto', c.codice], ['Piano', c.piano || '—'], ['Canone', c.quota != null ? euroE(c.quota) + ' al mese' : '—'], c.sconto ? ['Sconto', c.sconto + '%' + (c.sconto_mesi ? ' per ' + c.sconto_mesi + ' mesi' : '')] : null, ['Stato', c.stato]])
      : vuoto('Il contratto non è ancora pronto: te lo manda la Direzione KeiPRO per la firma.')),
    sez('Fatture e documenti', null, documenti(d.documenti)),
  ];
}

/* ---------- professionista ---------- */
function vPro(d, parte, base = '#/pro/') {
  const sc = d.scheda || {}, ms = d.mesi || [], v = d.visite || {}, cal = d.calendario || [], c = d.contratto;
  const k = new Date().toISOString().slice(0, 7), mOra = ms.find(x => x.mese === k) || { servizi: 0, euro: null };
  const per12 = []; { const o = new Date(); for (let i = 11; i >= 0; i--) { const dd = new Date(o.getFullYear(), o.getMonth() - i, 1); const kk = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0'); const dal = sc.creato ? String(sc.creato).slice(0, 7) : null; per12.push(ms.find(x => x.mese === kk) || { mese: kk, euro: dal && kk < dal ? null : 0 }); } }
  const stato = { 'In attesa': 'Affiliazione in verifica', Approvato: 'Affiliato a KeiPaddock', Rifiutato: 'Affiliazione non accettata', Sospeso: 'Affiliazione sospesa' }[sc.stato] || sc.stato;
  const P = {
    stato: h('p', { class: 'ar-stato' }, stato || '', sc.stato === 'Approvato' && sc.slug ? [' · ', h('a', { href: 'https://keipaddock.com/#/professionisti/' + sc.slug, target: '_blank', rel: 'noopener' }, 'La tua pagina pubblica')] : null,
      ' · ', h('a', { href: base + 'pagina' }, 'Modifica la tua pagina')),
    attesa: d.richieste_attesa ? h('p', { class: 'ar-prova', 'data-attesa': '' }, h('b', null, d.richieste_attesa === 1 ? '1 richiesta da gestire. ' : d.richieste_attesa + ' richieste da gestire. '), h('a', { href: base + 'prenotazioni' }, 'Rispondi ai piloti')) : null,
    numeri: h('div', { class: 'ar-tiles' }, tile(String(v.ultimi_30 ?? '—'), 'visite alla pagina in 30 giorni', v.dal ? 'contate dal ' + giorno(v.dal) : ''), tile(String(mOra.servizi), 'servizi prenotati questo mese'),
      tile(euroE(mOra.euro), 'guadagno di questo mese', 'lo incassi tu in pista'), tile(cal[0] ? giorno(cal[0].data) : '—', 'prossima prenotazione', cal[0] ? cal[0].pista : '')),
    guadagni: sez('Quanto hai guadagnato', 'Ultimi 12 mesi', h('div', { class: 'ar-carta' }, barre(per12, x => x.euro, x => Math.round(x) + '€', 'Guadagno per mese'))),
    visite: (v.mesi || []).length ? sez('Visite alla tua pagina', null, h('div', { class: 'ar-carta' }, barre(v.mesi, x => x.visite, n => String(n), 'Visite per mese'))) : null,
    prossime: sez('Le prossime', null, cal.length ? h('div', { class: 'ar-lista' }, cal.slice(0, 3).map(b => riga(b.servizio + (b.qta > 1 ? ' × ' + b.qta : ''), giorno(b.data) + ' ' + (b.ora || '') + ' · ' + b.pista + (b.pilota ? ' · ' + b.pilota : ''), null, b.stato)))
      : vuoto('Nessuna prenotazione in arrivo.')),
    calendario: sez('Calendario', cal.length + (cal.length === 1 ? ' prenotazione' : ' prenotazioni') + ' da oggi', cal.length ? h('div', { class: 'ar-lista' }, cal.map(b => riga(b.servizio + (b.qta > 1 ? ' × ' + b.qta : ''), giorno(b.data) + ' ' + (b.ora || '') + ' · ' + b.pista + (b.pilota ? ' · ' + b.pilota : ''), null, b.stato)))
      : vuoto('Nessuna prenotazione in arrivo. Quando un pilota ti aggiunge al suo turno compare qui.')),
    contratto: sez('Contratto e piano', null, c ? kv([['Contratto', c.codice], ['Piano', c.piano || '—'], ['Importo', c.importo != null ? euroE(c.importo) : '—'], ['Decorrenza', c.decorrenza ? giorno(c.decorrenza) : '—'], ['Stato', c.stato]])
      : vuoto('La quota è di 29 € + IVA al mese oppure 290 € + IVA all’anno, senza commissioni; con KartLab Factory o KartLab Engine attivo è inclusa. La trovi in Quota, nel Menu. Quando la Direzione prepara il contratto compare qui.')),
    documenti: sez('Fatture e documenti', null, documenti(d.documenti)),
  };
  return parte ? parte.map(k => P[k]) : [P.stato, P.numeri, P.guadagni, P.calendario, P.contratto, P.documenti];
}

/* ---------- Scout ---------- */
const FASI = ['segnalata', 'contattata', 'demo', 'trattativa', 'firmata'];
const NOMI = { segnalata: 'Segnalata', contattata: 'Contattata', demo: 'Demo fatta', trattativa: 'In trattativa', firmata: 'Firmata', persa: 'Persa' };
const COMM = { pista: 'Piste (canone)', pro: 'Abbonamenti KartLab Pro', team: 'Team', factory: 'Factory', qr: 'QR Rental e Privato', broadcast: 'Broadcast', professionisti: 'Professionisti' };
/* MANAGER-SCOUT-01: il link personale, da copiare o in QR, e quanti arrivano. Solo totali: chi arriva non si vede. */
const QR = {};
function codiceQr(link, nome) {
  const img = h('img', { alt: 'QR del tuo link', width: 180, height: 180, 'data-qr': '', class: 'ar-qr' }), scarica = h('a', { class: 'btn', download: 'QR ' + nome + '.svg', 'data-scarica-qr': '' }, 'Scarica il QR'), scatola = h('div', { class: 'ar-qr-box' }, img, scarica);
  const metti = (u) => { img.src = u; scarica.href = u; };
  if (QR[link]) metti(QR[link]);
  else import('../../vendor/qrcode.js').then(({ default: qrcode }) => { const q = qrcode(0, 'M'); q.addData(link); q.make();
    metti(QR[link] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.createSvgTag({ cellSize: 8, margin: 32, scalable: true }))); }).catch(() => { scatola.remove(); });   // senza QR resta il link
  return scatola;
}
function arriviScout(a, cod, c) {
  if (!a) return { link: null, arrivi: null };
  const copia = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(a.link); b.textContent = 'Copiato'; } catch (x) { b.textContent = 'Copia non riuscita'; } };
  return {
    link: h('section', { class: 'ar-sez' }, h('div', { class: 'ar-carta ar-link', 'data-link': a.link },
      h('div', null, h('p', null, 'Mandalo o mettilo sul tuo sito: chi lo apre arriva su KeiPaddock e si registra resta contato con te.'), h('p', { class: 'ar-link-t' }, a.link), h('button', { class: 'btn pieno', type: 'button', 'data-copia': '', onClick: copia }, 'Copia il link')),
      codiceQr(a.link, cod))),
    arrivi: sez('Chi arriva dal tuo link', null, h('div', { class: 'ar-tiles', 'data-arrivi': '' }, tile(String(a.visite), 'visite', a.visite_30 + ' in 30 giorni'), tile(String(a.registrazioni), 'registrati', a.registrazioni_30 + ' in 30 giorni'), tile(String(a.abbonati), 'con un abbonamento oggi')),
      a.visite || a.registrazioni ? h('div', { class: 'ar-carta' }, barre(a.mesi || [], x => x.visite, n => String(n), 'Visite per mese'), h('p', { class: 'piccolo' }, 'Visite per mese. Contiamo chi si registra nella stessa visita. Per rispetto delle persone vedi solo i totali; le commissioni sono quelle registrate in Commissioni.'))
        : vuoto('Ancora nessuna visita dal tuo link.')),
  };
}
function vScout(d, mio, c, parte) {
  const sg = d.segnalazioni || [], t = d.totali || {}, mv = d.movimenti || [], acc = (d.accordi || [])[0], f = ST.seg;
  const daRic = t.maturate_cent != null && t.pagate_cent != null ? Math.max(0, t.maturate_cent - t.pagate_cent) : null;
  const inp = (k, et) => h('div', { class: 'campo' }, h('label', { for: 'seg-' + k }, et), h('input', { id: 'seg-' + k, value: f[k], onInput: e => { f[k] = e.target.value; } }));
  const invia = async () => {
    if (ST.invio) return; if (f.pista.trim().length < 2) { ST.segEsito = 'Scrivi il nome della pista.'; return c.ridisegna(); }
    ST.invio = true; let r; try { r = await rpc('scout_segnala', { d: { ...f } }); } catch (e) { r = { ok: false, motivo: e.message } } ST.invio = false;
    if (!r || !r.ok) { ST.segEsito = (r && r.motivo) || 'Segnalazione non inviata'; return c.ridisegna(); }
    ST.seg = { pista: '', citta: '', referente: '', contatto: '', nota: '' }; ST.segEsito = ''; ST.segFatto = true; delete ST.dati['scout']; c.ridisegna();
  };
  const P = {
    ...arriviScout(d.arrivi, (d.scheda || {}).codice || 'Scout', c),
    stato: h('p', { class: 'ar-stato' }, 'Scout ' + (d.scheda.codice || '') + ' · ' + (d.scheda.stato || '') + (d.scheda.motivo ? ' · ' + d.scheda.motivo : '')),
    numeri: h('div', { class: 'ar-tiles' }, tile(String(sg.length), 'piste segnalate', sg.filter(x => !['firmata', 'persa'].includes(x.stato)).length + ' in corso'), tile(String(sg.filter(x => x.stato === 'firmata').length), 'piste firmate'),
      tile(euroC(t.maturate_cent), 'commissioni maturate'), tile(euroC(daRic), 'da ricevere', t.pagate_cent ? euroC(t.pagate_cent) + ' già pagate' : '')),
    piste: sez('Le tue piste', 'Le aggiorna la Direzione a ogni passo', sg.length ? h('div', { class: 'ar-lista' }, sg.map(x => { const i = FASI.indexOf(x.stato);
      return h('div', { class: 'ar-riga' }, h('span', null, h('b', null, x.pista), h('small', null, [x.citta, x.referente].filter(Boolean).join(' · ') + ' · segnalata il ' + giorno(x.creato)),
          x.stato === 'persa' ? h('small', { class: 'no' }, 'Persa' + (x.motivo ? ': ' + x.motivo : '')) : h('span', { class: 'ar-fasi', 'aria-label': NOMI[x.stato] }, FASI.map((z, j) => h('i', { class: j <= i ? 'on' : null, title: NOMI[z] })))),
        h('span', { class: 'dx' }, h('small', { class: x.stato === 'firmata' ? 'ok' : x.stato === 'persa' ? 'no' : null }, NOMI[x.stato]))); }))
      : vuoto('Nessuna pista segnalata ancora.')),
    segnala: !mio ? null : sez('Segnala una pista', null, ST.segFatto ? h('div', null, h('p', { class: 'esito', role: 'status' }, 'Pista segnalata: la trovi nell’elenco.'), h('button', { class: 'btn', type: 'button', onClick: () => { ST.segFatto = false; c.ridisegna(); } }, 'Segnala un’altra pista'))
      : h('div', { class: 'ar-form', 'data-segnala': '' }, inp('pista', 'Nome della pista'), inp('citta', 'Città'), inp('referente', 'Referente (facoltativo)'), inp('contatto', 'Telefono o email del referente (facoltativo)'), inp('nota', 'Nota per la Direzione (facoltativa)'),
        ST.segEsito ? h('p', { class: 'errore', role: 'alert' }, ST.segEsito) : null, h('button', { class: 'btn pieno', type: 'button', onClick: invia }, 'Segnala la pista'))),
    commissioni: sez('Commissioni', null, mv.length ? h('div', { class: 'ar-lista' }, mv.map(m => riga(m.descrizione, giorno(m.competenza) + (m.pista ? ' · ' + m.pista : ''), (m.tipo === 'stornata' ? '−' : '') + euroC(m.importo_cent), { maturata: 'Maturata', pagata: 'Pagata', stornata: 'Stornata' }[m.tipo], m.tipo === 'pagata' ? 'ok' : m.tipo === 'stornata' ? 'no' : null)))
      : vuoto('Nessuna commissione ancora. Le registra la Direzione KeiPRO, secondo il tuo accordo.')),
    accordo: sez('Il tuo accordo', null, acc ? h('div', { class: 'ar-carta' }, kv([['Accordo', acc.codice], ['Stato', acc.stato], ['Revisione', String(acc.revisione ?? '—')]]),
        h('div', { class: 'ar-comm' }, Object.entries(COMM).filter(([k]) => acc.commissioni && acc.commissioni[k] != null).map(([k, t_]) => h('div', null, h('b', null, acc.commissioni[k] + '%'), h('span', null, t_)))))
      : vuoto('Il tuo accordo non è ancora pronto per la firma: te lo manda la Direzione.')),
    documenti: sez('Documenti', null, documenti(d.documenti)),
  };
  return parte ? parte.map(k => P[k]) : [P.stato, P.numeri, P.arrivi, P.piste, P.segnala, P.commissioni, P.accordo, P.documenti];
}

/* ---------- KartLabber ---------- */
function vKartlabber(d, parte) {
  const pl = d.piloti || [], pg = d.pagamenti || [];
  const P = {
    stato: h('p', { class: 'ar-stato' }, 'KartLabber di KartLab Pro · codice ', h('b', null, d.codice || ''), d.zona && !/^kartlabber$/i.test(d.zona) ? ' · ' + d.zona : ''),
    numeri: h('div', { class: 'ar-tiles' }, tile(String(d.iscritti ?? '—'), 'piloti che hai portato', d.iscritti_mese ? d.iscritti_mese + ' questo mese' : ''), tile(String(d.paganti ?? '—'), 'abbonati oggi'),
      tile(euroC(d.quota_mese_cent), 'la tua quota del mese', 'stima sugli abbonamenti attivi'), tile(euroC(d.pagato_cent), 'già ricevuti', d.ultimo_pagamento ? 'ultimo il ' + giorno(d.ultimo_pagamento) : '')),
    piloti: sez('I tuoi piloti', pl.length + (pl.length === 1 ? ' pilota' : ' piloti'), pl.length ? h('div', { class: 'ar-lista' }, pl.map(p => riga(p.nome || 'Pilota', 'iscritto il ' + giorno(p.dal) + ' · ' + (p.turni ? p.turni + (p.turni === 1 ? ' turno caricato' : ' turni caricati') : 'nessun turno ancora'),
        null, p.abbonato ? 'Abbonato' + (p.piano ? ' ' + p.piano : '') : 'Non abbonato', p.abbonato ? 'ok' : null)))
      : vuoto('Nessun pilota ancora. Compaiono qui quando si iscrivono a KartLab Pro con il tuo codice.'),
      h('p', { class: 'piccolo' }, 'Per rispetto dei piloti non vedi email né telefono; dei più piccoli e di chi non ha dato il consenso vedi solo le iniziali.')),
    pagamenti: sez('Pagamenti ricevuti', null, pg.length ? h('div', { class: 'ar-lista' }, pg.map(x => riga(meseT(x.mese), x.pagato_il ? 'pagato il ' + giorno(x.pagato_il) : '', euroC(x.importo_cent))))
      : vuoto('Nessun pagamento ancora. Quando KeiPRO ti paga la quota compare qui.')),
  };
  return parte ? parte.map(k => P[k]) : [P.stato, P.numeri, P.piloti, P.pagamenti];
}

/* ---------- pagina ---------- */
function carica(k, nome, arg, c) {
  if (ST.dati[k] !== undefined) return;
  ST.dati[k] = null; rpc(nome, arg).then(r => { ST.dati[k] = r ?? { errore: 'Nessun dato' }; c.ridisegna(); }, e => { ST.dati[k] = { errore: e.message }; c.ridisegna(); });
}
const FA = { meccanico: 'Meccanico', preparatore: 'Motorista', team: 'Team', coach: 'Coach', foto: 'Foto e video' };
function sezioniMie(m) {
  const l = [];
  (m.piste || []).forEach(p => l.push({ id: 'pista/' + p.id, t: p.nome, sub: 'Pista', k: 'pista:' + p.id, fn: 'area_pista', arg: { p_circuito: p.id }, v: (d) => vPista(p.id, d) }));
  const schede = m.professionisti || [], fa = (p) => ((p && p.attivita) || []).map(a => FA[a] || a).join(' e ');
  if (m.professionista) l.push({ id: 'pro', t: m.professionista.nome, sub: 'Professionista', fa: schede.length > 1 ? fa(schede.find(p => p.id === m.professionista.id)) : '', k: 'pro', fn: 'area_pro', v: vPro });
  // DUE-SCHEDE-01 (Salvo 23/12/2026: «beccaria ha anche bm sport»): le altre schede dello stesso account, ognuna con il suo gestionale
  schede.filter(p => !m.professionista || p.id !== m.professionista.id).forEach(p => l.push({ id: 'pro/di/' + p.id, t: p.nome, sub: 'Professionista', fa: fa(p) }));
  if (m.scout) l.push({ id: 'scout', t: m.scout.nome || m.scout.codice, sub: 'Scout ' + m.scout.codice, k: 'scout', fn: 'area_scout', v: (d, c) => vScout(d, true, c) });
  if (m.kartlabber) l.push({ id: 'kartlabber', t: m.kartlabber.nome || m.kartlabber.codice, sub: 'KartLabber', k: 'kartlabber', fn: 'area_kartlabber', v: vKartlabber });
  return l;
}
/** La Direzione: scegli chi guardare (piste, professionisti, Scout, KartLabber) e vedi la sua area come la vede lui. */
function vTutti(parti, c) {
  if (ST.elenco === undefined) { ST.elenco = null; rpc('area_elenco').then(r => { ST.elenco = r || {}; c.ridisegna(); }, e => { ST.elenco = { errore: e.message }; c.ridisegna(); }); }
  if (!ST.elenco) return [h('p', { role: 'status' }, 'Carico l’elenco…')];
  if (ST.elenco.errore) return [h('p', { class: 'errore', role: 'alert' }, 'Elenco non letto: ' + ST.elenco.errore)];
  const E = ST.elenco, [, tipo, id] = parti;
  const gruppi = [['pista', 'Piste', E.piste || [], x => x.nome], ['pro', 'Professionisti', E.professionisti || [], x => x.nome + (x.stato && x.stato !== 'Approvato' ? ' · ' + x.stato : '')],
    ['scout', 'Scout', E.scout || [], x => (x.codice ? x.codice + ' · ' : '') + x.nome], ['kartlabber', 'KartLabber', E.kartlabber || [], x => x.nome + (x.attivo ? '' : ' · non attivo') + (x.account ? '' : ' · senza account')]];
  const scelta = h('div', { class: 'ar-scegli', 'data-area-tutti': '' }, gruppi.map(([k, t_, l, nome]) => h('div', { class: 'campo' }, h('label', { for: 'ar-' + k }, t_ + ' (' + l.length + ')'),
    h('select', { id: 'ar-' + k, onChange: e => { if (e.target.value) location.hash = '#/area/tutti/' + k + '/' + e.target.value; } },
      h('option', { value: '' }, l.length ? 'Scegli…' : 'Nessuno'), l.map(x => h('option', { value: x.id, selected: tipo === k && id === String(x.id) ? true : null }, nome(x)))))));
  if (!tipo || !id) return [h('p', { class: 'ar-stato' }, 'Vedi tutto: scegli una pista, un professionista, uno Scout o un KartLabber e vedi la sua area come la vede lui.'), scelta];
  const fn = { pista: ['area_pista', { p_circuito: id }, (d) => vPista(id, d)], pro: ['area_pro_di', { p_id: id }, (d) => vPro(d, null, '#/pro/di/' + id + '/')], scout: ['area_scout_di', { p_id: id }, (d) => vScout(d, false, c)], kartlabber: ['area_kartlabber_di', { p_id: id }, vKartlabber] }[tipo];
  if (!fn) return [scelta];
  const k = 'tutti:' + tipo + ':' + id; carica(k, fn[0], fn[1], c);
  const d = ST.dati[k], g = gruppi.find(x => x[0] === tipo), x = g && g[2].find(y => String(y.id) === id);
  return [scelta, tipo === 'pista' ? h('p', null, h('a', { class: 'btn pieno', href: '#/p/' + id + '/oggi', 'data-gestisci': '' }, 'Gestisci questa pista')) : tipo === 'pro' ? h('p', null, h('a', { class: 'btn pieno', href: '#/pro/di/' + id + '/calendario', 'data-gestisci': '' }, 'Gestisci questo professionista')) : null, h('h2', { class: 'ar-chi' }, (x ? g[3](x) + ' · ' : '') + { pista: 'Pista', pro: 'Professionista', scout: 'Scout', kartlabber: 'KartLabber' }[tipo]),
    !d ? h('p', { role: 'status' }, 'Carico…') : d.errore ? h('p', { class: 'errore', role: 'alert' }, 'Area non letta: ' + d.errore) : fn[2](d)];
}

const sottoPro = (att) => h('nav', { class: 'ar-sotto', 'aria-label': 'Professionista' }, [['scheda', 'La tua pagina', '#/area/pro'], ['risultati', 'I tuoi risultati', '#/area/pro/risultati']]
  .map(([k, t, href]) => h('a', { href, 'aria-current': k === att ? 'page' : null, 'data-sotto-pro': k }, t)));
/** #/area[/pista/<id>|/pro|/scout|/kartlabber|/tutti/<tipo>/<id>] */
export function renderArea({ parti, sessione, ridisegna, esci, logo, dir }) {
  const c = { ridisegna };
  if (ST.mia === undefined) { ST.mia = null; Promise.all([rpc('area_mia'), gestionaliKartlab(sessione.id)]).then(([r, kl]) => { ST.mia = r || {}; ST.mia.kartlab = kl;
    if (!reale()) ST.mia.piste = (sessione.membri || []).map(m => ({ id: m.partnerId, nome: { p13: 'Circuito Internazionale Triscina', p14: 'Kartodromo Gilles Villeneuve' }[m.partnerId] || m.partnerId, ruolo: m.ruolo }));   // demo: le piste del profilo scelto
    ridisegna(); }, e => { ST.mia = { errore: e.message }; ridisegna(); }); }
  const testa = h('header', { class: 'ar-testa' }, h('a', { class: 'ar-logo', href: '#/area' }, h('img', { src: logo, alt: 'KeiPaddock', width: 153, height: 22 }), h('span', null, 'Manager')),
    (sessione.membri || []).length ? h('a', { class: 'btn', href: '#/p/' + sessione.membri[0].partnerId + '/oggi', 'data-gestisci-piste': '' }, 'Gestisci le piste') : null,
    h('a', { class: 'btn', href: '#/area' }, 'Cambia'),
    h('button', { class: 'btn', type: 'button', onClick: esci }, icona(ICONE.esci, 16), ' Esci'));
  let corpo;
  if (!ST.mia) corpo = [h('p', { role: 'status' }, 'Carico la tua area…')];
  else if (ST.mia.errore) corpo = [h('p', { class: 'errore', role: 'alert' }, 'Area non letta: ' + ST.mia.errore), h('button', { class: 'btn', type: 'button', onClick: () => { azzeraArea(); ridisegna(); } }, 'Riprova')];
  else {
    // la Direzione è amministratore di tutte le piste: le sceglie da «Vedi tutto», che viene per primo
    const l = dir ? [{ id: 'tutti', t: 'Vedi tutto', sub: 'Direzione' }, ...sezioniMie({ ...ST.mia, piste: [] })] : sezioniMie(ST.mia);
    // PROVA-REALE-01 (Salvo 14/12 21:20): «come per le app: entro con il mio profilo, scelgo cosa fare e mi porti nell'app reale»
    const piste = ST.mia.piste || [], altri = l.filter(x => !x.id.startsWith('pista/'));
    if (!dir && parti[1] === 'pista' && parti[2]) { location.replace('#/p/' + parti[2] + '/andamento'); return [testa]; }   // nel Manager della pista
    if (parti[1] === 'pro' && parti[2] === 'di' && parti[3]) { location.replace('#/pro/di/' + encodeURIComponent(parti[3]) + '/oggi'); return [testa]; }
    if (['pro', 'scout', 'kartlabber'].includes(parti[1]) && (parti[1] !== 'pro' || ST.mia.professionista)) { location.replace('#/' + parti[1] + '/' + (parti[1] === 'pro' && parti[2] !== 'risultati' ? 'pagina' : 'oggi')); return [testa]; }
    if (!parti[1]) {
      const kl = giaScelto() ? [] : ST.mia.kartlab || []; if (giaScelto()) togliDa();
      if (!dir && !piste.length && altri.length === 1 && altri[0].id !== 'tutti' && !kl.length) { location.replace('#/' + altri[0].id + '/oggi'); return [testa]; }
      if (!dir && piste.length === 1 && !altri.length && !kl.length) { location.replace('#/p/' + piste[0].id + '/oggi'); return [testa]; }   // solo una pista: dritto al Manager
      if (piste.length + altri.length + kl.length + (dir ? 1 : 0) > 1) {
        const carta = (href, tit, sotto, ext) => h('a', { href, target: ext ? '_blank' : null, rel: ext ? 'noopener' : null }, h('b', null, tit), h('span', null, sotto));
        corpo = [h('p', { class: 'ar-occ' }, sessione.nome || ''), h('h1', null, kl.length ? 'Cosa vuoi controllare?' : 'Cosa vuoi aprire?'), h('p', { class: 'ar-ruolo' }, kl.length ? (kl.some(x => x === KARTLAB.pro || x === KARTLAB.rental) ? 'Scegli dove entrare.' : 'Scegli in quale manager entrare.') : 'Scegli dove entrare: sono le pagine vere, con i tuoi dati.'),
          h('div', { class: 'ar-scelta', 'data-scegli': '' },
            dir && piste.length ? carta('#/p/' + piste[0].id + '/oggi', 'Gestisci le piste (' + piste.length + ')', 'Manager di ogni pista, come gestore: in alto scegli quale') : null,
            !dir && piste.length > 2 ? [carta('#/p/' + piste[0].id + '/oggi', 'Le tue piste (' + piste.length + ')', 'Manager delle piste: in alto scegli quale'),
              carta('#/p/' + piste[0].id + '/andamento', 'Andamento e fatture delle piste', 'andamento, contratto e fatture, pista per pista')] : null,
            !dir && piste.length <= 2 ? piste.map(p => carta('#/p/' + p.id + '/oggi', p.nome, 'Manager della pista')) : null,
            !dir && piste.length <= 2 ? piste.map(p => carta('#/p/' + p.id + '/andamento', p.nome, 'Andamento e fatture della pista')) : null,
            altri.map(x => carta(/^(pro|scout|kartlabber)(\/|$)/.test(x.id) ? '#/' + x.id + '/oggi' : '#/area/' + x.id, x.id === 'tutti' ? 'Vedi tutto' : x.t, x.id === 'tutti' ? 'Risultati di piste, professionisti, Scout e KartLabber' : ({ pro: x.fa ? x.fa + ': la pagina, il calendario e le prenotazioni' : kl.length ? 'KeiPaddock Manager: la tua pagina, il calendario e le prenotazioni' : 'Gestionale del professionista', scout: 'Manager dello Scout: il tuo link, le piste e le commissioni', kartlabber: 'Gestionale del KartLabber' }[x.id.split('/')[0]] || x.sub))),
            kl.map(x => carta(x.href, x.t, x.s)),
            dir ? carta('https://dashboard.keipaddock.com/', 'Dashboard', 'Direzione KeiPRO', true) : null)];
        return [testa, h('main', { class: 'ar-pagina', id: 'contenuto', tabindex: '-1' }, corpo)];
      }
    }
    // SCHEDA-PRO-01: #/area/pro apre anche chi non è ancora professionista (affiliazione)
    if (parti[1] === 'pro' && !l.some(x => x.id === 'pro')) l.push({ id: 'pro', t: 'Affiliati a KeiPaddock', sub: 'Professionista', nuovo: true });
    if (!l.length) corpo = [h('h1', null, 'Non hai ancora un’area'), h('p', null, 'L’account ' + (sessione.nome || '') + ' non risulta legato a una pista, a un professionista, a uno Scout o a un KartLabber. Se pensi sia un errore scrivi alla Direzione KeiPRO.')];
    else {
      const sel = (parti[1] === 'tutti' && l.find(s => s.id === 'tutti')) || l.find(s => s.id === parti.slice(1, parti[1] === 'pista' ? 3 : 2).join('/')) || l[0];
      let vista;
      if (sel.id === 'tutti') vista = vTutti(parti.slice(1), c);
      else if (sel.id === 'pro' && (sel.nuovo || parti[2] !== 'risultati')) {   // «La tua pagina»: quella di keipaddock.com/#/area-pro
        vista = [sel.nuovo ? null : sottoPro('scheda'), ...vSchedaPro({ ridisegna, cambiata: () => { delete ST.dati.pro; ST.mia = undefined; } }, sessione.nome)]; }
      else if (sel.id === 'pro') { carica(sel.k, sel.fn, sel.arg, c); const d = ST.dati[sel.k];
        vista = [sottoPro('risultati'), ...(!d ? [h('p', { role: 'status' }, 'Carico…')] : d.errore ? [h('p', { class: 'errore', role: 'alert' }, 'Sezione non letta: ' + d.errore)] : sel.v(d, c))]; }
      else { carica(sel.k, sel.fn, sel.arg, c); const d = ST.dati[sel.k];
        vista = !d ? [h('p', { role: 'status' }, 'Carico…')] : d.errore ? [h('p', { class: 'errore', role: 'alert' }, 'Sezione non letta: ' + d.errore)] : sel.v(d, c); }
      corpo = [h('p', { class: 'ar-occ' }, 'I tuoi risultati · ' + (sessione.nome || '')), h('h1', null, sel.t), h('p', { class: 'ar-ruolo' }, sel.sub),
        l.length > 1 ? h('nav', { class: 'ar-seg', 'aria-label': 'Le tue sezioni' }, l.filter(s => piste.length <= 2 || !s.id.startsWith('pista/') || s === sel || (!sel.id.startsWith('pista/') && s.id === 'pista/' + piste[0].id))
          .map(s => h('a', { href: '#/area/' + s.id, 'aria-current': s === sel ? 'page' : null }, h('b', null, s.t), h('small', null, s.sub)))) : null,
        piste.length > 2 && sel.id.startsWith('pista/') ? h('div', { class: 'campo', stile: 'max-width:420px' }, h('label', { for: 'ar-pista' }, 'Pista'),
          h('select', { id: 'ar-pista', onChange: e => { location.hash = '#/area/pista/' + e.target.value; } }, piste.map(p => h('option', { value: p.id, selected: 'pista/' + p.id === sel.id ? true : null }, p.nome)))) : null,
        h('div', { class: 'ar-corpo', 'data-area': sel.id.split('/')[0] }, vista)];
    }
  }
  return [testa, h('main', { class: 'ar-pagina', id: 'contenuto', tabindex: '-1' }, corpo)];
}

/* GESTIONALI-01: i pezzi delle pagine, per i gestionali di professionista, Scout e KartLabber (gestionali.js) */
export const AREA = { ST, rpc, carica, vPro, vScout, vKartlabber, vPista };
