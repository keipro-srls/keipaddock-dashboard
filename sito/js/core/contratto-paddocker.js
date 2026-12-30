// CONTRATTI-PADDOCKER-01 (Salvo, 13/12/2026) · «Contratto Paddocker – Adesione a KeiPaddock».
// Fonte del testo: modello approvato KP-ACC-2026-[da assegnare] Rev. 0 (Google Docs 1eOg-7LZlS4oNAwlVHle4NcuhnEzBoj4tzmIH-wNdX7o).
// Il testo delle clausole sta solo qui e non si modifica dal questionario: il questionario dà i dati della pista, il piano,
// la quota, la data di attivazione e gli accordi dell'art. 19.3; tutto il resto viene dalla versione delle condizioni (Admin,
// solo Direzione). Un valore non ancora deciso resta scritto come nel modello («[X]», «[da confermare]»): mai inventato.
// Il PDF si disegna in core/contratto-pdf.js a partire dai blocchi di componi().

// ───────── Listino e condizioni standard (versione 0 = il modello del 13/12/2026)
// KPD-PIANI-01 (Salvo, 13/12/2026): da cinque piani a due. KeiTiming non è in nessun piano.
export const PIANI = [
  { id: 'paddock', nome: 'Paddock', funzioni: 'Tutto il Manager: pagina della pista su keipaddock.com, prenotazioni online, fasce, presenze e No-show, noleggio e turni «Con il mio kart» per categoria, campionati rental, resa del Rental dal QR' },
  { id: 'paddock_live', nome: 'Paddock Live', funzioni: 'Tutto il Paddock, più gare e campionati con il codice tappa KeiBox, iscrizioni online alle gare, classifiche live, bandiere dal Manager' },
];
/** Piani del listino precedente (versioni delle condizioni fino al 13/12/2026): solo per rileggere i contratti già generati. */
export const PIANI_PRECEDENTI = [
  { id: 'vetrina', nome: 'Vetrina', funzioni: 'Pagina della pista su keipaddock.com, senza prenotazioni online' },
  { id: 'hub', nome: 'Hub', funzioni: 'Vetrina più prenotazioni online e Manager per gestirle' },
  { id: 'pro', nome: 'Pro', funzioni: 'Hub più noleggio, turni «Con il mio kart», gare e campionati, bandiere e resa del Rental' },
  { id: 'broadcast', nome: 'Solo Broadcast', funzioni: 'Solo i tempi in diretta (KLP Broadcast), senza KeiPaddock' },
  { id: 'pacchetto', nome: 'Pacchetto con Broadcast (base Pro)', funzioni: 'Pro più KLP Broadcast' },
];
/** Piani di una versione delle condizioni: quelli che hanno un prezzo nel suo listino. */
export const pianiDi = (c) => (c && c.listino && c.listino.paddock !== undefined) ? PIANI : PIANI_PRECEDENTI;
export const PERIODI = [{ id: 'mensile', nome: 'Mensile' }, { id: 'annuale', nome: 'Annuale' }];
/** Canone del piano per il periodo scelto (annuale = listino_annuale). null se la versione non ha quel prezzo. */
export const canone = (c, piano, periodo) => {
  const l = periodo === 'annuale' ? (c && c.listino_annuale) : (c && c.listino);
  return l && l[piano] != null ? l[piano] : null;
};

/** CONTRATTI-MATERIALI-01: materiali promozionali che il Paddocker deve esporre come minimo (art. 5.1 lett. h). */
export const MATERIALI = { banner: 4, rollup: 1 };

/** Termini «[X]» del modello: chiave → dove sta e come si chiama nell'Admin. Valore null = non deciso. */
export const TERMINI = [
  ['attivazione', 'Art. 4.1', 'Creazione dell\'account dopo la firma', 'giorni lavorativi'],
  ['verifiche_volte', 'Art. 5.3', 'Richieste di verifica all\'anno', 'volte'],
  ['verifiche_giorni', 'Art. 5.3', 'Termine per fornire i documenti', 'giorni'],
  ['verifiche_soglia', 'Art. 5.3', 'Differenza oltre cui si rimborsa la verifica', '%'],
  ['linee_guida', 'Art. 5.4', 'Preavviso per aggiornare le Linee guida', 'giorni'],
  ['qr_pagamento', 'Art. 6.6', 'Pagamento della fattura per i 5 € dal QR', 'giorni'],
  ['fattura', 'Art. 8.1', 'Emissione della fattura (primi giorni del mese)', 'giorni'],
  ['contestazioni', 'Art. 8.3', 'Contestazioni del resoconto', 'giorni'],
  ['definizione', 'Art. 8.4', 'Definizione delle voci contestate', 'giorni'],
  ['cambio_conto', 'Art. 9.2', 'Preavviso per il cambio di conto', 'giorni'],
  ['pagamento_sollecito', 'Art. 9.4', 'Pagamento dopo il sollecito', 'giorni'],
  ['preavviso_sospensione', 'Art. 9.4', 'Preavviso di sospensione', 'giorni'],
  ['ripresa', 'Art. 9.4', 'Ripresa del servizio dopo il pagamento', 'giorni lavorativi'],
  ['dati_downgrade', 'Art. 10.3', 'Conservazione dei dati dopo il passaggio a un Piano inferiore', 'giorni'],
  ['rimozione_materiali', 'Art. 11.4', 'Rimozione dei materiali alla cessazione', 'giorni'],
  ['riservatezza_anni', 'Art. 12.3', 'Riservatezza dopo la cessazione', 'anni'],
  ['disdetta', 'Art. 16.1', 'Preavviso di disdetta dalla scadenza', 'giorni'],
  ['recesso', 'Art. 16.2', 'Preavviso di recesso', 'giorni'],
  ['esportazione', 'Art. 16.3', 'Esportazione dei dati alla cessazione', 'giorni'],
  ['risolutiva', 'Art. 17.1', 'Mancato pagamento dopo il sollecito (risoluzione)', 'giorni'],
];

/** Scelte testuali del modello «[a / b]»: chiave → [articolo, etichetta, opzioni, segnaposto]. */
export const SCELTE = {
  decorrenza: ['Art. 7.2', 'Decorrenza del canone', ['la data di attivazione indicata nella tabella delle variabili', 'la data di firma', 'la data di pubblicazione del circuito sul Portale (art. 4.3)'], '[data di decorrenza]'],
  primo_mese: ['Art. 7.2', 'Primo mese', ['per intero', 'in proporzione ai giorni'], '[per intero / in proporzione ai giorni]'],
  piano_superiore: ['Art. 10.2', 'Effetto del passaggio a un Piano superiore', ['primo giorno del mese successivo', 'giorno della richiesta'], '[primo giorno del mese successivo / giorno della richiesta]'],
  cessazione: ['Art. 16.3', 'Prenotazioni future alla cessazione', ['restano valide e generano quota', 'sono gestite secondo accordi scritti tra le Parti'], '[restano valide e generano quota / sono gestite secondo accordi scritti tra le Parti]'],
  qr_iva: ['Art. 6.6', 'IVA sui 5 € dal QR', ['+ IVA', 'IVA inclusa', 'fuori campo IVA'], '[+ IVA]'],
};

/** Punti «Da verificare» e punti aperti del modello. Finché uno è aperto si generano solo bozze. */
export const PUNTI = [
  [1, 'Fatturazione della quota sul prezzo pagato dal pilota e modalità con cui il Paddocker dichiara gli incassi in pista (art. 6)', 'Da verificare con legale / commercialista'],
  [2, 'Data di decorrenza del canone e primo mese parziale (art. 7.2)', 'Da verificare con legale / commercialista'],
  [3, 'Turni prenotati su KeiPaddock e poi modificati in pista (art. 5)', 'Da verificare con legale / commercialista'],
  [4, 'Trattamento fiscale degli extra KeiPRO incassati in pista per conto di KeiPRO (art. 6.5) (art. 6.5): fatturazione e IVA. Per i 5 € dal QR (art. 6.6) la pista fattura a KeiPRO (decisione 13/12/2026): verificare IVA e termine di pagamento [X] · Da verificare con commercialista', 'Salvo'],
  [5, 'Piani Paddock (49 € + IVA al mese, 490 € l\'anno) e Paddock Live (99 € + IVA al mese, 990 € l\'anno), decisi da Salvo il 13/12/2026 (KPD-PIANI-01, Documento ponte Rev. 14)', 'Salvo · Direzione'],
  [6, 'Termini [X]: contestazioni, preavviso di recesso, addebito, sollecito, sospensione, esportazione dati, riservatezza', 'Salvo'],
  [7, 'Foro competente (art. 20)', 'Salvo · legale'],
  [8, 'Ruoli privacy e accordo di nomina ex art. 28 GDPR (art. 13)', 'Legale'],
  [9, 'Schema SEPA Core o B2B e CID di KeiPRO (Allegato B)', 'Banca · commercialista'],
  [10, 'Prenotazioni future alla cessazione del Contratto (art. 16.3)', 'Salvo'],
  [11, 'Coordinamento con gli altri contratti per le piste (Contratto quadro Programma piste, accordo gare, eventuali partnership) per evitare doppioni o condizioni diverse', 'Direzione'],
  [12, 'REA e PEC di KeiPRO; eventuale adeguamento dei canoni al rinnovo; valori dei termini dell\'art. 5.3 (verifiche); redazione delle Linee guida KeiPaddock (art. 5.4) prima della prima firma', 'Salvo'],
];

/** Condizioni della versione 0: i valori decisi nel modello; null dove il modello ha ancora un segnaposto. */
export function condizioniBase() {
  return {
    listino: { paddock: 49, paddock_live: 99 },
    listino_annuale: { paddock: 490, paddock_live: 990 },
    quote: { standard: 15, triscina: 10 },
    extra: { grezzo: 10, montato: 19.90 },
    qr_abbonamento: 5,
    no_show_ore: 12,
    termini: Object.fromEntries(TERMINI.map(([k]) => [k, null])),
    durata_mesi: null, rinnovo_mesi: null,       // il modello scrive «[12]»: proposta, non decisa
    foro: null,
    scelte: Object.fromEntries(Object.keys(SCELTE).map(k => [k, null])),
    keipro: { rea: null, pec: null, cid: null },
    punti: PUNTI.map(([n]) => ({ n, chiuso: false })),
  };
}

const no = (v) => v === null || v === undefined || v === '';
/** CONTRATTI-TERMINI-01 (Salvo 13/12): i termini [X] sono sartoriali, si scrivono in ogni contratto.
 *  Nelle condizioni restano solo come valori proposti per i nuovi contratti e non bloccano nulla. */
export const terminiMancanti = (t) => TERMINI.filter(([k]) => no(t && t[k])).map(([, dove, cosa]) => ({ dove, cosa }));
/** Termini proposti per un contratto nuovo: quelli scritti nelle condizioni (null se non proposti). */
export const terminiProposti = (c) => Object.fromEntries(TERMINI.map(([k]) => [k, c && c.termini && !no(c.termini[k]) ? c.termini[k] : null]));
/** Valori comuni non decisi della versione (i termini [X] non contano: sono del contratto). Vuoto = condizioni complete. */
export function mancanti(c) {
  const out = [];
  if (no(c.durata_mesi)) out.push({ dove: 'Art. 16.1', cosa: 'Durata iniziale' });
  if (no(c.rinnovo_mesi)) out.push({ dove: 'Art. 16.1', cosa: 'Durata del rinnovo' });
  if (no(c.foro)) out.push({ dove: 'Art. 20.2', cosa: 'Foro competente' });
  Object.entries(SCELTE).forEach(([k, [dove, cosa]]) => { if (no(c.scelte && c.scelte[k])) out.push({ dove, cosa }); });
  [['rea', 'REA di KeiPRO'], ['pec', 'PEC di KeiPRO'], ['cid', 'CID SEPA di KeiPRO']].forEach(([k, cosa]) => { if (no(c.keipro && c.keipro[k])) out.push({ dove: k === 'cid' ? 'Allegato B' : 'Le parti', cosa }); });
  (c.punti || []).forEach(p => { if (!p.chiuso) out.push({ dove: 'Punto aperto ' + p.n, cosa: (PUNTI.find(x => x[0] === p.n) || [])[1] || '' }); });
  return out;
}
export const condizioniComplete = (c) => mancanti(c).length === 0;
/** Un contratto si approva con le condizioni comuni complete e tutti i suoi termini scritti. */
export const approvabile = (k) => condizioniComplete(k.condizioni) && terminiMancanti((k.dati || {}).termini).length === 0 && qrCompleti(k.dati);
/** CONTRATTI-QR-01: percentuale sui pass e importi del QR scritti nel contratto (dalla scheda della pista). */
export const qrCompleti = (d) => !!d && !no(d.pct_pass) && !no(d.qr_rental_cent) && !no(d.qr_privato_cent);

// ───────── Controlli di formato del questionario
const solo = (s) => String(s || '').replace(/\s+/g, '').toUpperCase();
/** Partita IVA italiana: 11 cifre con cifra di controllo. */
export function partitaIvaValida(v) {
  const s = solo(v).replace(/^IT/, '');
  if (!/^\d{11}$/.test(s) || /^0{11}$/.test(s)) return false;
  let t = 0;
  for (let i = 0; i < 10; i++) { let d = +s[i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } t += d; }
  return (10 - t % 10) % 10 === +s[10];
}
const DISPARI = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
/** Codice fiscale: 11 cifre (società, come la partita IVA) o 16 caratteri (persona) con carattere di controllo; omocodie ammesse. */
export function codiceFiscaleValido(v) {
  const s = solo(v);
  if (/^\d{11}$/.test(s)) return partitaIvaValida(s);
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(s)) return false;
  let t = 0;
  for (let i = 0; i < 15; i++) {
    const ch = s[i], n = /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 65;
    t += i % 2 ? n : DISPARI[n];
  }
  return String.fromCharCode(65 + t % 26) === s[15];
}
/** Codice destinatario SDI: 7 caratteri alfanumerici (0000000 se la fattura va alla PEC). */
export const sdiValido = (v) => /^[A-Z0-9]{7}$/.test(solo(v));
const EMAIL = /^[^\s@,;<>()]+@[^\s@,;<>()]+\.[A-Za-z]{2,}$/;
export const emailValida = (v) => EMAIL.test(String(v || '').trim());
/** PEC: indirizzo valido; il dominio di solito lo dichiara (pec, legalmail, …), ma non si può verificare da qui. */
export const pecValida = (v) => emailValida(v);
export const telefonoValido = (v) => /^\+?[0-9]{6,15}$/.test(String(v || '').replace(/[\s./()-]/g, ''));
const dataValida = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v + 'T12:00:00Z'));

/** Campi del questionario (solo questi). */
export const CAMPI = [
  ['ragione_sociale', 'Ragione sociale'], ['nome_circuito', 'Nome commerciale del circuito'], ['piva', 'Partita IVA'], ['cf', 'Codice fiscale'],
  ['sede_legale', 'Sede legale'], ['indirizzo_circuito', 'Indirizzo del circuito'], ['rappresentante', 'Legale rappresentante (nome e cognome)'],
  ['carica', 'Carica'], ['pec', 'PEC'], ['email', 'Email'], ['telefono', 'Telefono'], ['sdi', 'Codice SDI'],
];

const numero = (v) => (v === null || v === undefined || String(v).trim() === '' ? null : (Number.isFinite(Number(String(v).replace(',', '.'))) ? Number(String(v).replace(',', '.')) : NaN));
/** Percentuale all'italiana: 15 → «15%», 12.5 → «12,5%». */
export const pct = (v) => String(v).replace('.', ',') + '%';
/** Canone mensile scontato, arrotondato al centesimo. */
export const scontato = (canone, sconto) => Math.round(canone * (100 - (sconto || 0))) / 100;
/** Controllo completo del questionario. Restituisce { ok, errori: {campo: messaggio}, dati: normalizzati }. */
export function controlla(q, { triscina = false } = {}) {
  const e = {}, d = {};
  const t = (k) => String((q && q[k]) || '').trim().replace(/\s+/g, ' ');
  CAMPI.forEach(([k]) => { d[k] = t(k); });
  CAMPI.forEach(([k, et]) => { if (!d[k]) e[k] = 'Scrivi ' + et.toLowerCase(); });
  ['ragione_sociale', 'nome_circuito', 'sede_legale', 'indirizzo_circuito'].forEach(k => { if (d[k] && d[k].length > 160) e[k] = 'Al massimo 160 caratteri'; });
  d.piva = solo(d.piva).replace(/^IT/, ''); d.cf = solo(d.cf); d.sdi = solo(d.sdi); d.pec = d.pec.toLowerCase(); d.email = d.email.toLowerCase();
  if (d.piva && !partitaIvaValida(d.piva)) e.piva = 'Partita IVA non valida (11 cifre, controlla la cifra finale)';
  if (d.cf && !codiceFiscaleValido(d.cf)) e.cf = 'Codice fiscale non valido (11 cifre o 16 caratteri)';
  if (d.sdi && !sdiValido(d.sdi)) e.sdi = 'Il codice SDI ha 7 caratteri, lettere e numeri';
  if (d.pec && !pecValida(d.pec)) e.pec = 'PEC non valida';
  if (d.email && !emailValida(d.email)) e.email = 'Email non valida';
  if (d.telefono && !telefonoValido(d.telefono)) e.telefono = 'Telefono non valido';
  d.piano = String((q && q.piano) || '');
  if (!PIANI.some(p => p.id === d.piano)) e.piano = 'Scegli il piano';
  d.periodo = String((q && q.periodo) || 'mensile');
  if (!PERIODI.some(p => p.id === d.periodo)) e.periodo = 'Scegli mensile o annuale';
  // CONTRATTI-SCONTO-01 (Salvo 13/12 19:07): quota modificabile (proposta 15%), sconto sul canone
  d.quota = numero(q && q.quota);
  if (d.quota === null || d.quota < 0 || d.quota > 50 || Math.round(d.quota * 10) !== d.quota * 10) e.quota = 'Quota tra 0 e 50%, al massimo un decimale';
  // PREZZI-SARTORIALI-01 (Salvo 14/12): canone di questa pista; vuoto = quello del listino
  d.canone = numero(q && q.canone);
  if (d.canone !== null && (!(d.canone > 0 && d.canone <= 100000) || Math.abs(d.canone * 100 - Math.round(d.canone * 100)) > 1e-6)) e.canone = 'Canone da 0,01 a 100.000 €, al massimo due decimali';
  d.sconto = numero(q && q.sconto); if (d.sconto === null) d.sconto = 0;
  if (d.sconto < 0 || d.sconto > 100 || Math.round(d.sconto * 10) !== d.sconto * 10) e.sconto = 'Sconto tra 0 e 100%, al massimo un decimale';
  d.sconto_mesi = d.sconto > 0 ? numero(q && q.sconto_mesi) : null;
  // CONTRATTI-QR-01 (Salvo 13/12 22:27): condizioni del QR della pista nel contratto (art. 6.6 e 6.7), proposte dalla scheda della pista
  d.pct_pass = numero(q && q.pct_pass);
  if (d.pct_pass !== null && (!(d.pct_pass >= 0 && d.pct_pass <= 100) || Math.round(d.pct_pass * 10) !== d.pct_pass * 10)) e.pct_pass = 'Percentuale tra 0 e 100, al massimo un decimale';
  ['qr_rental', 'qr_privato'].forEach(k => {
    // euro dal questionario o centesimi da dati già controllati (nuova revisione, copia dimostrativa)
    const v = q && q[k] !== undefined && q[k] !== '' ? numero(q[k]) : (q && q[k + '_cent'] != null ? Number(q[k + '_cent']) / 100 : null);
    if (v === null || !(v >= 0 && v <= 1000) || Math.abs(v * 100 - Math.round(v * 100)) > 1e-6) { e[k] = 'Importo da 0 a 1.000 €, al massimo due decimali'; d[k + '_cent'] = null; }
    else d[k + '_cent'] = Math.round(v * 100);
  });
  if (d.sconto_mesi !== null && (!Number.isInteger(d.sconto_mesi) || d.sconto_mesi < 1 || d.sconto_mesi > 120)) e.sconto_mesi = 'Mesi da 1 a 120, o vuoto per tutta la durata';
  else if (d.sconto_mesi !== null && d.periodo === 'annuale') e.sconto_mesi = 'Con il canone annuale lo sconto vale per tutta la durata: lascia vuoti i mesi';
  d.attivazione = String((q && q.attivazione) || '');
  if (!dataValida(d.attivazione)) e.attivazione = 'Scegli la data di attivazione';
  // Termini [X] del contratto: vuoto = ancora da decidere (resta «[X]» nella bozza)
  d.termini = {};
  TERMINI.forEach(([k, dove]) => {
    const v = q && q.termini ? q.termini[k] : null;
    if (v === null || v === undefined || String(v).trim() === '') { d.termini[k] = null; return; }
    const n = Number(String(v).replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0 || n > 3650 || (k !== 'verifiche_soglia' && !Number.isInteger(n))) e['termine-' + k] = dove + ': numero non valido';
    else d.termini[k] = n;
  });
  d.accordi = t('accordi');
  d.accordi_nessuno = !!(q && q.accordi_nessuno);
  if (d.accordi_nessuno) d.accordi = '';
  else if (!d.accordi) e.accordi = 'Scrivi gli accordi da far salvi o scegli «nessuno»';
  else if (d.accordi.length > 600) e.accordi = 'Al massimo 600 caratteri';
  return { ok: !Object.keys(e).length, errori: e, dati: d };
}

// ───────── Formati
export const euro = (v) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const dataIt = (iso) => { const [a, m, g] = String(iso).slice(0, 10).split('-'); return g + '/' + m + '/' + a; };
export const codiceContratto = (anno, n) => 'KP-ACC-' + anno + '-' + String(n).padStart(3, '0');
export const nomePiano = (id) => (PIANI.concat(PIANI_PRECEDENTI).find(p => p.id === id) || {}).nome || id;
export const nomePeriodo = (id) => id === 'annuale' ? 'annuale' : 'mensile';
export const STATI = { Bozza: 'Bozza', Approvato: 'Approvato da Salvo', 'Per la firma': 'Per la firma' };

// ───────── Composizione: dati del questionario + condizioni → blocchi del documento
// Tipi di blocco (CONTRATTI-PDF-A4-01, impaginato del modello Google rifatto): occhiello e sez («— Testo»), titolo (28),
// sotto (16), fascia (Codice · Revisione · Stato · Pagine · Allegati), parti (due riquadri), indice (riquadro grigio),
// art (13), p (11; liv 0 = lettera al margine), nota (riquadro «Da verificare…»), tab (col = larghezze in pt; testa,
// primaCol, destra, centro), titoloAll (20), linee (righe di firma), firmatari (due riquadri), corsivo, chiusa, pagina.
// I simboli ◆ ☐ ☒ sono disegnati dal renderer (Barlow non li ha).
/**
 * @param {object} x { dati (questionario normalizzato o null per il modello vuoto), cond, codice, revisione, data (ISO),
 *                     stato: 'Bozza'|'Approvato'|'Per la firma', approvato_il (ISO|null), mandato (riferimento SEPA o null) }
 */
/** PREZZI-SARTORIALI-01: condizioni del listino con il canone scelto per questo contratto (dati.canone) al posto di quello standard. */
export function condizioniDi(cond, dati) {
  if (!cond || !dati || dati.canone === null || dati.canone === undefined || !dati.piano) return cond;
  const c = JSON.parse(JSON.stringify(cond)), voce = dati.periodo === 'annuale' ? 'listino_annuale' : 'listino';
  c[voce] = { ...(c[voce] || {}), [dati.piano]: Number(dati.canone) };
  return c;
}
export function componi(x) {
  const c = condizioniDi(x.cond, x.dati), d = x.dati || {};
  const V = (v, seg) => (v === null || v === undefined || v === '' ? seg : String(v));
  // Termini [X]: quelli del contratto; per un modello vuoto, quelli proposti nelle condizioni
  const TT = x.dati ? (d.termini || {}) : c.termini;
  const T = (k) => V(TT[k], '[X]');
  const S = (k) => V(c.scelte[k], SCELTE[k][3]);
  const aperto = (n) => !((c.punti || []).find(p => p.n === n) || {}).chiuso;
  const rs = V(d.ragione_sociale, '[ragione sociale della pista]');
  const rsT = V(d.ragione_sociale, '[Ragione sociale della pista]');
  const piano = d.piano ? nomePiano(d.piano) + ' · canone ' + nomePeriodo(d.periodo) : null;
  const annuale = d.periodo === 'annuale', unita = annuale ? ' l\'anno' : ' al mese';
  const PP = pianiDi(c);
  const quota = d.quota !== undefined && d.quota !== null ? pct(d.quota) : null;
  const quotaSeg = '[' + c.quote.standard + '%]';
  const sc = d.sconto > 0 ? d.sconto : 0;
  const scTesto = sc ? 'sconto del ' + pct(sc) + ' sul canone ' + (d.sconto_mesi ? 'per i primi ' + d.sconto_mesi + (d.sconto_mesi === 1 ? ' mese' : ' mesi') : 'per tutta la durata del Contratto') : '';
  const cfPiva = !d.piva ? null : (d.cf && d.cf !== d.piva ? 'C.F. ' + d.cf + ' e P.IVA ' + d.piva : 'C.F. e P.IVA ' + d.piva);
  const pivaCf = !d.piva ? null : (d.cf && d.cf !== d.piva ? d.piva + ' · C.F. ' + d.cf : d.piva);
  const qrIva = c.scelte.qr_iva ? ' ' + c.scelte.qr_iva : ' [+ IVA]';
  // CONTRATTI-QR-01: importi del QR del contratto (dalla scheda della pista); un contratto senza resta all'importo delle condizioni
  const qrR = d.qr_rental_cent != null ? d.qr_rental_cent / 100 : c.qr_abbonamento, qrP = d.qr_privato_cent != null ? d.qr_privato_cent / 100 : c.qr_abbonamento;
  const pctPass = d.pct_pass !== null && d.pct_pass !== undefined ? pct(d.pct_pass) : '[X]%';
  const durata = V(c.durata_mesi, '[12]'), rinnovo = V(c.rinnovo_mesi, '[12]');
  const lg = no(TT.linee_guida) ? '[30]' : String(TT.linee_guida);
  const foro = V(c.foro, '[da confermare]');
  const statoRiga = x.stato === 'Bozza' ? 'Bozza · non inviare · firma in Direzione dopo l\'ok di Salvo'
    : x.stato === 'Approvato' ? 'Approvato da Salvo' + (x.approvato_il ? ' il ' + dataIt(x.approvato_il) : '') + ' · firma in Direzione'
      : 'Per la firma · firma in Direzione';
  const codice = x.codice || 'KP-ACC-' + String(x.data || '').slice(0, 4) + '-[da assegnare]';
  const aperti = PUNTI.filter(([n]) => aperto(n));
  const conPunti = x.stato === 'Bozza' && aperti.length > 0;
  const nota = (t) => ({ k: 'nota', t });
  const P = (t) => ({ k: 'p', t });
  const Q = (t) => ({ k: 'p', t, liv: 0 });   // elenchi delle premesse: lettera al margine
  const R = ' ◆';
  const B = [];
  B.push({ k: 'occhiello', t: '— Contratto di adesione · Modello unico per le piste' },
    { k: 'titolo', t: 'Contratto Paddocker – Adesione a KeiPaddock' },
    { k: 'sotto', t: 'tra KeiPRO S.r.l.s. e ' + rs },
    { k: 'fascia', celle: [['Codice', codice], ['Revisione', x.revisione + ' · ' + dataIt(x.data)], ['Stato', statoRiga], ['Pagine', '{PAGINE}'], ['Allegati', 'A · Piani e canoni\nB · Mandato SEPA Core']] },
    { k: 'sez', t: '— Tabella delle variabili (da compilare per ogni pista)' },
    { k: 'tab', col: [160, 170, 151.9], testa: true, righe: [
      ['Campo', 'Valore', 'Note'],
      ['Ragione sociale della pista', V(d.ragione_sociale, '[_____]'), ''],
      ['Nome commerciale del circuito', V(d.nome_circuito, '[_____]'), 'Come apparirà su keipaddock.com'],
      ['P.IVA e C.F.', V(pivaCf, '[_____]'), ''],
      ['Sede legale', V(d.sede_legale, '[_____]'), ''],
      ['Indirizzo del circuito', V(d.indirizzo_circuito, '[_____]'), ''],
      ['Legale rappresentante', d.rappresentante ? d.rappresentante + ' · ' + d.carica : '[nome e cognome · carica]', ''],
      ['PEC · email · telefono', d.pec ? d.pec + ' · ' + d.email + ' · ' + d.telefono : '[_____]', 'Indirizzo per le comunicazioni dell\'art. 18'],
      ['Codice SDI', V(d.sdi, '[_____]'), 'Per la fattura elettronica'],
      ['Piano scelto', piano ? piano + (sc ? ' · ' + scTesto : '') : '[Paddock / Paddock Live · mensile / annuale]', sc ? 'Allegato A · art. 7.3' : 'Allegato A'],
      ['Percentuale della quota KeiPRO', V(quota, quotaSeg), 'Art. 6.1'],
      ['Abbonamenti dal QR del circuito', x.dati ? 'Rental ' + euro(qrR) + ' · Privato ' + euro(qrP) + qrIva : '[_____]', 'Art. 6.6 · al Paddocker'],
      ['Pass 24 ore dal QR del circuito', x.dati ? pctPass + ' del prezzo pagato dal pilota' : '[X]%', 'Art. 6.7 · al Paddocker'],
      ['IBAN per il mandato SEPA', '[a cura della pista, nell\'Allegato B]', 'KeiPRO non compila questo campo'],
      ['Termine per le contestazioni del resoconto', T('contestazioni') + ' giorni', 'Art. 8.3'],
      ['Preavviso di recesso', T('recesso') + ' giorni', 'Art. 16'],
      ['Foro competente', foro, 'Art. 20'],
      ['Data di attivazione', d.attivazione ? dataIt(d.attivazione) : '[GG/MM/AAAA]', 'Art. 4'],
    ] },
    { k: 'sez', t: '— Le parti' },
    { k: 'parti', box: [
      { nome: 'KeiPRO S.r.l.s.', righe: ['Sede legale in Piazza Bellipanni 32, 90015 Cefalù (PA)', 'C.F. e P.IVA 07464540827 · REA ' + V(c.keipro.rea, 'PA-[_____]'), 'PEC ' + V(c.keipro.pec, '[_____]'), 'in persona del socio unico e amministratore unico Salvatore Patinella'], seguito: 'di seguito «KeiPRO»' },
      { nome: rsT, righe: ['Sede legale in ' + V(d.sede_legale, '[indirizzo]'), V(cfPiva, 'C.F. e P.IVA [_____]'), 'PEC ' + V(d.pec, '[_____]'), 'in persona del legale rappresentante ' + V(d.rappresentante, '[nome e cognome]')], seguito: 'di seguito il «Paddocker»' }] },
    P('KeiPRO e il Paddocker sono di seguito indicati singolarmente come «Parte» e congiuntamente come «Parti».'),
    { k: 'sez', t: '— Premesse' },
    Q('a) KeiPRO sviluppa e gestisce KeiPaddock, composto dal portale keipaddock.com, dove i piloti cercano i circuiti e prenotano i turni, e dal gestionale KeiPaddock Manager, disponibile su manager.keipaddock.com.'),
    Q('b) Il Paddocker gestisce il circuito ' + V(d.nome_circuito, '[nome commerciale del circuito]') + ', sito in ' + V(d.indirizzo_circuito, '[indirizzo del circuito]') + ', dove organizza e svolge turni di guida, noleggio di kart, campionati e gare.'),
    Q('c) Il Paddocker intende rendere prenotabili i propri turni su KeiPaddock e utilizzare KeiPaddock Manager per la loro gestione, alle condizioni che seguono.'),
    Q('d) KeiPaddock è una piattaforma con un unico standard: condizioni, quote, canoni e regole sono uguali per tutti i Paddocker e non si negoziano singolarmente, salvo quanto espressamente previsto nel Contratto.'),
    Q('e) Le premesse e gli allegati sono parte integrante del Contratto.'),
    { k: 'indice', t: 'Art. 1 Definizioni · Art. 2 Oggetto · Art. 3 Incassi e ruolo di KeiPRO · Art. 4 Attivazione e configurazione · Art. 5 Obblighi del Paddocker ◆ · Art. 6 Quota KeiPRO · Art. 7 Canone · Art. 8 Fatturazione, resoconto e contestazioni ◆ · Art. 9 Addebito SEPA e mancato pagamento ◆ · Art. 10 Cambio di piano · Art. 11 Marchi e materiali promozionali · Art. 12 Riservatezza · Art. 13 Protezione dei dati personali · Art. 14 Piloti minorenni · Art. 15 Responsabilità e manleva ◆ · Art. 16 Durata, rinnovo e recesso ◆ · Art. 17 Clausola risolutiva espressa ◆ · Art. 18 Comunicazioni e modifiche ◆ · Art. 19 Disposizioni generali · Art. 20 Legge applicabile e foro ◆ · Firme · Approvazione specifica · Allegato A · Allegato B' + (conPunti ? ' · Punti aperti' : '') });

  B.push({ k: 'art', t: 'Art. 1 · Definizioni' },
    P('1.1 KeiPaddock: la piattaforma di KeiPRO composta dal Portale e dal Manager.'),
    P('1.2 Portale: il sito keipaddock.com, dove il pilota cerca il circuito e prenota il turno scegliendo la modalità «Noleggio» o «Con il mio kart».'),
    P('1.3 Manager: KeiPaddock Manager, disponibile su manager.keipaddock.com, con cui il Paddocker configura e gestisce la propria offerta.'),
    P('1.4 Prenotazione KeiPaddock: la prenotazione di un turno o l\'iscrizione a una gara effettuata dal pilota tramite il Portale e registrata nel Manager.'),
    P('1.5 Prenotazione svolta: la Prenotazione KeiPaddock per cui il turno o la gara si è effettivamente tenuto con la partecipazione del pilota, oppure per cui il Paddocker non ha registrato l\'assenza nei termini dell\'art. 6.3.'),
    P('1.6 Prezzo pagato dal pilota: l\'importo, IVA compresa, che il pilota paga al Paddocker per il turno o per l\'iscrizione alla gara oggetto della Prenotazione KeiPaddock.'),
    P('1.7 No-show: la mancata presentazione del pilota al turno o alla gara prenotati.'),
    P('1.8 Piano: il livello di servizio del Manager scelto dal Paddocker tra quelli dell\'Allegato A.'),
    { k: 'art', t: 'Art. 2 · Oggetto' },
    P('2.1 Con il Contratto KeiPRO concede al Paddocker, in via non esclusiva, il diritto di utilizzare KeiPaddock per pubblicare il circuito sul Portale, ricevere Prenotazioni KeiPaddock e gestire la propria attività tramite il Manager, secondo il Piano scelto.'),
    P('2.2 Con il Manager il Paddocker, nei limiti del Piano, configura in particolare:'),
    P('a) orari di apertura e fasce di prenotazione;'),
    P('b) turni a noleggio e turni «Con il mio kart», con i gruppi per categoria del kart proprio;'),
    P('c) campionati e gare, con il codice tappa di 5 cifre da inserire nel logger KeiBox;'),
    P('d) la gestione delle bandiere dal Manager.'),
    P('2.3 Le funzioni comprese in ciascun Piano sono descritte nell\'Allegato A. KeiPRO può migliorare o aggiornare le funzioni di KeiPaddock senza ridurre in modo sostanziale quelle comprese nel Piano scelto.'),
    P('2.4 Il Contratto non costituisce mandato, agenzia, procacciamento d\'affari, società o associazione tra le Parti. KeiPRO non organizza né eroga i turni e le gare.'),
    { k: 'art', t: 'Art. 3 · Incassi e ruolo di KeiPRO' },
    P('3.1 Il pilota paga il turno e l\'iscrizione alla gara direttamente in pista al Paddocker. KeiPRO non incassa somme per conto del Paddocker né dei piloti e non è parte del rapporto tra il Paddocker e il pilota.'),
    P('3.2 Il Paddocker emette verso il pilota i documenti fiscali previsti dalla legge per gli importi incassati e ne resta l\'unico responsabile.'),
    P('3.3 Il riepilogo della prenotazione mostrato al pilota sul Portale non è un documento fiscale.'),
    { k: 'art', t: 'Art. 4 · Attivazione e configurazione del Manager' },
    P('4.1 Entro ' + T('attivazione') + ' giorni lavorativi dalla firma KeiPRO crea l\'account del Paddocker nel Manager e consegna le credenziali di accesso al legale rappresentante o alla persona da lui indicata per iscritto.'),
    P('4.2 Il Paddocker inserisce nel Manager, con l\'assistenza di KeiPRO, i dati del circuito, gli orari, le fasce, i prezzi, i gruppi per categoria, i campionati e le gare.'),
    P('4.3 Il circuito è pubblicato sul Portale solo dopo l\'approvazione di KeiPRO, che verifica la configurazione e la conformità alle Linee guida KeiPaddock (art. 5.4), e dopo la conferma scritta del Paddocker, anche via email. La data di pubblicazione è registrata nel Manager.'),
    P('4.4 Le credenziali sono personali. Il Paddocker crea un accesso per ciascun proprio operatore, custodisce le credenziali e risponde dell\'uso che ne fanno i propri operatori. In caso di furto o uso non autorizzato avvisa subito KeiPRO.'),
    { k: 'art', t: 'Art. 5 · Obblighi del Paddocker' + R },
    P('5.1 Il Paddocker si impegna a:'),
    P('a) fornire e mantenere aggiornati dati veritieri e completi sul circuito, sull\'impresa e sui servizi;'),
    P('b) tenere nel Manager orari, disponibilità e prezzi corretti e aggiornati, applicando ai piloti che prenotano tramite KeiPaddock lo stesso prezzo pubblicato sul Portale;'),
    P('c) rispettare le Prenotazioni KeiPaddock confermate e, se un turno non si può svolgere per cause del circuito, avvisare il pilota appena possibile tramite il Manager e proporgli un\'alternativa o l\'annullamento senza costi;'),
    P('d) confermare nel Manager le Prenotazioni svolte e registrare i No-show nei termini dell\'art. 6.3;'),
    P('e) non indirizzare i piloti arrivati da KeiPaddock a prenotare fuori dal Portale per evitare la quota KeiPRO;'),
    P('f) possedere e mantenere per tutta la durata del Contratto autorizzazioni, omologazioni, assicurazioni e requisiti di sicurezza previsti per l\'attività del circuito;'),
    P('g) rispondere alle richieste dei piloti relative ai turni e alle gare;'),
    // CONTRATTI-MATERIALI-01 (Salvo 13/12 20:23): obbligo di esporre almeno 4 banner e 1 roll-up
    P('h) esporre nel circuito, dalla pubblicazione sul Portale (art. 4.3) e per tutta la durata del Contratto, almeno ' + MATERIALI.banner + ' banner e almeno ' + MATERIALI.rollup + ' roll-up KeiPaddock forniti da KeiPRO (art. 11.2), in punti ben visibili ai piloti e al pubblico, mantenendoli integri e leggibili e chiedendone a KeiPRO la sostituzione se danneggiati.'),
    P('5.2 Il Paddocker riconosce che KeiPRO calcola la quota e redige il resoconto sulla base dei dati registrati nel Manager, e che dati errati o mancanti incidono sugli importi dovuti.'),
    P('5.3 Per le sole Prenotazioni KeiPaddock, KeiPRO può chiedere per iscritto, non più di ' + T('verifiche_volte') + ' volte l\'anno, copia dei documenti fiscali emessi ai piloti o altra prova del Prezzo pagato dal pilota e delle assenze registrate; il Paddocker la fornisce entro ' + T('verifiche_giorni') + ' giorni. Se emerge una differenza a sfavore di KeiPRO, il Paddocker paga la quota mancante con la fattura successiva; se la differenza supera il ' + T('verifiche_soglia') + '% delle quote del periodo verificato, rimborsa anche i costi ragionevoli della verifica.'),
    P('5.4 Il Paddocker rispetta le Linee guida KeiPaddock, pubblicate da KeiPRO nel Manager, su qualità di foto e testi, completezza delle informazioni, chiarezza dei prezzi, tempi di risposta ai piloti ed esperienza in pista. KeiPRO può aggiornare le Linee guida con preavviso di ' + lg + ' giorni e, se un contenuto non è conforme, può correggerne la presentazione o nasconderlo dal Portale dopo averlo segnalato al Paddocker, o subito in caso di contenuti illeciti o di rischio per i piloti.'),
    P('5.5 Le recensioni dei piloti sono raccolte e gestite da KeiPRO sul Portale secondo regole uguali per tutti. Il Paddocker può rispondere pubblicamente e chiedere la rimozione solo delle recensioni illecite o non riferite a un servizio effettivamente prenotato.'));
  if (aperto(3)) B.push(nota('Da verificare con legale / commercialista · Trattamento dei turni prenotati su KeiPaddock e poi modificati in pista (cambio di orario, durata, numero di turni, kart o prezzo): su quale importo si calcola la quota e chi registra la modifica nel Manager.'));

  B.push({ k: 'art', t: 'Art. 6 · Quota KeiPRO' },
    P('6.1 Per ogni Prenotazione svolta il Paddocker riconosce a KeiPRO una quota pari al ' + V(quota, quotaSeg) + ' del Prezzo pagato dal pilota, oltre all\'IVA di legge sulla quota.'),
    P('6.2 La quota è dovuta sia per i turni sia per le iscrizioni alle gare arrivate tramite KeiPaddock, anche quando il pilota raggiunge il Portale dal link di prenotazione KeiPaddock inserito nella scheda Google del circuito, che è un canale di KeiPRO.'),
    P('6.3 Per il No-show non è dovuta alcuna quota se il Paddocker registra l\'assenza nel Manager entro ' + c.no_show_ore + ' ore dall\'orario di inizio del turno o della gara. Se l\'assenza è registrata oltre tale termine, o non è registrata, la quota è dovuta come per una Prenotazione svolta. Le Prenotazioni KeiPaddock annullate sul Portale o nel Manager prima dell\'orario del turno, nel rispetto delle condizioni di annullamento pubblicate, non generano quota.'),
    P('6.4 Le prenotazioni ricevute dal Paddocker fuori da KeiPaddock, anche se poi inserite nel Manager per la sola gestione, non generano quota. Non generano quota neppure gli accessi tramite il QR del circuito e KeiBox Rental.'),
    P('6.5 I servizi extra di KeiPRO acquistati dal pilota (video on-board: grezzo ' + euro(c.extra.grezzo) + ', montato ' + euro(c.extra.montato) + ', IVA inclusa) sono forniti da KeiPRO, che ne fissa i prezzi, e il loro incasso spetta interamente a KeiPRO. Il Paddocker non può modificarne i prezzi né applicare sconti. Se il pilota li paga in pista, il Paddocker riceve l\'importo per conto di KeiPRO e lo stesso è regolato nella fattura del mese.'),
    P('6.6 ' + (qrR === qrP ? 'Per ogni abbonamento KartLab Rental o KartLab Pro (privato) sottoscritto tramite il QR del circuito, KeiPRO riconosce al Paddocker ' + euro(qrR) + qrIva
        : 'Per ogni abbonamento KartLab Rental sottoscritto tramite il QR del circuito, KeiPRO riconosce al Paddocker ' + euro(qrR) + qrIva + '; per ogni abbonamento KartLab Pro (privato) sottoscritto tramite il QR del circuito, ' + euro(qrP) + qrIva)
      + '. A fine mese KeiPRO mette a disposizione nel Manager il riepilogo degli abbonamenti maturati; il Paddocker emette fattura a KeiPRO sulla base del riepilogo e KeiPRO la paga entro ' + T('qr_pagamento') + ' giorni dal ricevimento, con bonifico.'),
    // CONTRATTI-QR-01 (Salvo 13/12 22:27): percentuale alla pista sui pass 24 ore venduti dal suo QR
    P('6.7 Per ogni pass 24 ore di KartLab Rental acquistato tramite il QR del circuito, KeiPRO riconosce al Paddocker il ' + pctPass + ' del prezzo pagato dal pilota, con il riepilogo e le modalità di fatturazione e pagamento dell\'art. 6.6. Un abbonamento o un pass è attribuito al circuito del primo QR usato dal pilota prima dell\'acquisto, una sola volta; gli acquisti fatti senza QR non danno diritto agli importi degli artt. 6.6 e 6.7.'));
  if (aperto(1)) B.push(nota('Da verificare con legale / commercialista · Fatturazione della quota calcolata sul prezzo pagato dal pilota: come il Paddocker dichiara a KeiPRO gli importi incassati in pista (registrazione nel Manager, documenti a supporto, controlli) e come si coordina con i documenti fiscali che il Paddocker emette verso il pilota.'));

  B.push({ k: 'art', t: 'Art. 7 · Canone' },
    P('7.1 In aggiunta alla quota dell\'art. 6, il Paddocker paga a KeiPRO un canone per il Piano scelto, mensile o annuale secondo la periodicità indicata nella tabella delle variabili, oltre all\'IVA di legge, secondo gli importi dell\'Allegato A.'),
    P('7.2 Il canone decorre dal ' + S('decorrenza') + ' ed è dovuto per mesi interi; il primo mese è calcolato ' + S('primo_mese') + '.'),
    P(sc ? '7.3 Al Paddocker è riconosciuto uno sconto del ' + pct(sc) + ' sul canone ' + nomePeriodo(d.periodo) + ' del Piano scelto, ' + (d.sconto_mesi ? 'per i primi ' + d.sconto_mesi + (d.sconto_mesi === 1 ? ' mese' : ' mesi') + ' dalla decorrenza del canone' : 'per tutta la durata del Contratto, rinnovi compresi') + ': il canone scontato è di ' + euro(scontato(canone(c, d.piano, d.periodo), sc)) + unita + ', oltre all\'IVA di legge, come indicato nell\'Allegato A'
      + (d.sconto_mesi ? '; finito il periodo si applica il canone di listino' : '') + '. Lo sconto non si estende alle quote dell\'art. 6, che non prevedono periodi gratuiti né sconti. Se il Paddocker passa a un altro Piano (art. 10), lo sconto si applica al nuovo canone per il periodo residuo.'
      : '7.3 I canoni e le quote non prevedono periodi gratuiti né sconti sul listino.'));
  if (aperto(2)) B.push(nota('Da verificare con legale / commercialista · Data di decorrenza del canone: dalla firma, dall\'attivazione del Manager (art. 4.1) o dalla pubblicazione sul Portale (art. 4.3); trattamento del primo mese parziale.'));

  B.push({ k: 'art', t: 'Art. 8 · Fatturazione, resoconto e contestazioni' + R },
    P('8.1 Entro i primi ' + T('fattura') + ' giorni di ogni mese KeiPRO emette fattura elettronica per il mese precedente, comprendente il canone e le quote maturate.'),
    P('8.2 Alla fattura è allegato un resoconto delle Prenotazioni KeiPaddock del mese, con data, orario, servizio, Prezzo pagato dal pilota, stato (svolta, No-show registrato nei termini, No-show registrato oltre i termini) e quota calcolata. Il resoconto è consultabile anche nel Manager.'),
    P('8.3 Il Paddocker può contestare per iscritto singole voci del resoconto entro ' + T('contestazioni') + ' giorni dal ricevimento della fattura, indicando le voci e le ragioni. Decorso il termine senza contestazioni, il resoconto si intende accettato.'),
    P('8.4 La contestazione non sospende l\'addebito delle voci non contestate; le voci contestate nei termini non sono addebitate fino alla loro definizione, che le Parti cercano in buona fede entro ' + T('definizione') + ' giorni. Se la contestazione è fondata, KeiPRO emette nota di credito o rettifica nella fattura successiva.'),
    { k: 'art', t: 'Art. 9 · Addebito SEPA e mancato pagamento' + R },
    P('9.1 Il Paddocker autorizza KeiPRO ad addebitare gli importi fatturati sul conto indicato nel mandato SEPA Core dell\'Allegato B, che firma insieme al Contratto. L\'addebito avviene alla data indicata in fattura, non prima della scadenza del termine di contestazione dell\'art. 8.3; la fattura vale anche come preavviso dell\'addebito.'),
    P('9.2 Il Paddocker mantiene sul conto la provvista necessaria e comunica per iscritto, con almeno ' + T('cambio_conto') + ' giorni di anticipo, ogni cambio di conto firmando un nuovo mandato.'),
    P('9.3 Se l\'addebito non va a buon fine o viene stornato, KeiPRO invia un sollecito per PEC o email. Dalla data di addebito indicata in fattura decorrono gli interessi moratori previsti dal D.Lgs. 231/2002, senza bisogno di messa in mora, e il Paddocker rimborsa le spese bancarie dell\'insoluto.'),
    P('9.4 Se il pagamento non è effettuato entro ' + T('pagamento_sollecito') + ' giorni dal sollecito, KeiPRO può sospendere, con preavviso scritto di ' + T('preavviso_sospensione') + ' giorni, la pubblicazione del circuito sul Portale e l\'accesso al Manager, salvo la consultazione dei dati. Durante la sospensione il canone resta dovuto. Il servizio riprende entro ' + T('ripresa') + ' giorni lavorativi dal pagamento integrale.'),
    P('9.5 Le Prenotazioni KeiPaddock già confermate alla data della sospensione restano valide e il Paddocker è tenuto a rispettarle.'),
    { k: 'art', t: 'Art. 10 · Cambio di piano' },
    P('10.1 Il Paddocker può chiedere per iscritto, anche dal Manager, il passaggio a un altro Piano.'),
    P('10.2 Il passaggio a un Piano superiore ha effetto dal ' + S('piano_superiore') + '. Il passaggio a un Piano inferiore ha effetto dal primo giorno del mese successivo alla richiesta.'),
    P('10.3 Con il passaggio a un Piano inferiore le funzioni non più comprese cessano; KeiPRO conserva i dati per ' + T('dati_downgrade') + ' giorni per l\'eventuale ritorno al Piano precedente.'),
    { k: 'art', t: 'Art. 11 · Marchi KeiPaddock e KeiPRO e materiali promozionali' },
    P('11.1 I marchi, i nomi, i loghi KeiPaddock, KeiPRO, KeiBox e gli altri segni di KeiPRO, il software, i contenuti e i materiali di KeiPaddock restano di esclusiva titolarità di KeiPRO.'),
    P('11.2 KeiPRO concede al Paddocker una licenza gratuita, non esclusiva e non trasferibile, limitata alla durata del Contratto, per esporre i materiali promozionali forniti da KeiPRO (QR code, sagome, roll-up, adesivi, grafiche) al solo fine di promuovere la prenotazione del circuito su KeiPaddock, senza modificarli e nel rispetto dello standard grafico di KeiPRO.'),
    P('11.3 Il Paddocker autorizza KeiPRO a usare il nome, il logo e le immagini del circuito, da lui forniti, sul Portale e nei materiali che promuovono il circuito su KeiPaddock, per la durata del Contratto.'),
    P('11.4 Alla cessazione del Contratto il Paddocker rimuove i materiali promozionali di KeiPRO entro ' + T('rimozione_materiali') + ' giorni e KeiPRO rimuove il circuito dal Portale.'),
    { k: 'art', t: 'Art. 12 · Riservatezza' },
    P('12.1 Le Parti mantengono riservate le informazioni ricevute nell\'esecuzione del Contratto, in particolare le condizioni economiche, i dati sulle prenotazioni e le informazioni tecniche e commerciali su KeiPaddock, e le usano solo per l\'esecuzione del Contratto.'),
    P('12.2 KeiPaddock è in fase di preparazione. Fino a comunicazione scritta di KeiPRO, il Paddocker non diffonde comunicazioni pubbliche, post, comunicati, interviste o materiali su KeiPaddock senza il consenso scritto di KeiPRO. Dopo la pubblicazione del circuito sul Portale (art. 4.3) il Paddocker può esporre e condividere i materiali promozionali forniti da KeiPRO ai sensi dell\'art. 11.2.'),
    P('12.3 L\'obbligo di riservatezza dura per tutto il Contratto e per ' + T('riservatezza_anni') + ' anni dopo la sua cessazione. Non riguarda le informazioni già pubbliche senza colpa della Parte che le ha ricevute o che devono essere comunicate per legge o per ordine dell\'autorità.'),
    { k: 'art', t: 'Art. 13 · Protezione dei dati personali' },
    P('13.1 Le Parti trattano i dati personali nel rispetto del Regolamento (UE) 2016/679 («GDPR») e del D.Lgs. 196/2003.'),
    P('13.2 Per i dati dei piloti relativi ai turni e alle gare presso il circuito (prenotazione, presenza, partecipazione, documenti richiesti per l\'accesso in pista) il Paddocker agisce come titolare del trattamento e KeiPRO, che li tratta tramite il Manager per suo conto, come responsabile del trattamento ai sensi dell\'art. 28 GDPR, secondo l\'accordo di nomina da firmare contestualmente al Contratto.'),
    P('13.3 Per i dati dell\'account del pilota sul Portale e per i servizi propri di KeiPRO (registrazione, profilo, servizi KeiPRO collegati) KeiPRO agisce come titolare autonomo, secondo la propria informativa.'),
    P('13.4 Ciascuna Parte fornisce ai piloti l\'informativa per i trattamenti di cui è titolare. I dati dei piloti non possono essere usati dal Paddocker per finalità di marketing senza un\'idonea base giuridica.'),
    P('13.5 I dati di contatto dei referenti delle Parti sono trattati da ciascuna Parte come titolare autonomo, solo per l\'esecuzione del Contratto.'));
  if (aperto(8)) B.push(nota('Da verificare con legale · Ripartizione dei ruoli (titolare, responsabile, titolarità autonoma o contitolarità) per ciascun trattamento e testo dell\'accordo di nomina ex art. 28 GDPR.'));

  B.push({ k: 'art', t: 'Art. 14 · Piloti minorenni' },
    P('14.1 Le prenotazioni per piloti minorenni sono effettuate sul Portale da chi esercita la responsabilità genitoriale o da un adulto da questi autorizzato, che fornisce i dati e presta i consensi necessari.'),
    P('14.2 Il Paddocker verifica in pista l\'età, i requisiti e le autorizzazioni dei genitori o del tutore richiesti dalla legge, dai regolamenti sportivi e dal proprio regolamento del circuito, prima di ammettere il minore al turno o alla gara.'),
    P('14.3 I dati dei minori sono trattati solo se necessari al servizio, con le cautele previste dal GDPR.'),
    { k: 'art', t: 'Art. 15 · Responsabilità e manleva' + R },
    P('15.1 I turni, i noleggi, i campionati e le gare sono organizzati e svolti esclusivamente dal Paddocker, sotto la sua responsabilità, compresa la sicurezza del circuito, dei mezzi, del personale, dei piloti e del pubblico. KeiPRO fornisce il solo servizio tecnologico di prenotazione e gestione.'),
    P('15.2 Il Paddocker manleva e tiene indenne KeiPRO da ogni pretesa, danno, sanzione o spesa, comprese le spese legali, avanzati da piloti, accompagnatori, terzi o autorità e derivanti dallo svolgimento dei turni e delle gare, dai dati e prezzi inseriti nel Manager, dal mancato rispetto delle prenotazioni o dalla violazione del Contratto da parte del Paddocker.'),
    P('15.3 KeiPRO si impegna a mantenere KeiPaddock funzionante con la diligenza professionale, ma non garantisce un servizio privo di interruzioni o errori. KeiPRO non risponde di interruzioni dovute a manutenzione programmata comunicata in anticipo, a guasti di reti, servizi di terzi o dispositivi del Paddocker, o a cause di forza maggiore.'),
    P('15.4 Fuori dai casi di dolo o colpa grave, la responsabilità complessiva di KeiPRO verso il Paddocker per il Contratto non supera gli importi pagati dal Paddocker nei 12 mesi precedenti il fatto. KeiPRO non risponde di mancati guadagni o danni indiretti.'),
    P('15.5 Nel corso della vigenza del Contratto il Paddocker mantiene una polizza di responsabilità civile adeguata all\'attività del circuito.'),
    { k: 'art', t: 'Art. 16 · Durata, rinnovo e recesso' + R },
    P('16.1 Il Contratto ha durata di ' + durata + ' mesi dalla data di firma e si rinnova tacitamente per periodi successivi di ' + rinnovo + ' mesi, salvo disdetta scritta di una Parte con preavviso di almeno ' + T('disdetta') + ' giorni dalla scadenza.'),
    P('16.2 Ciascuna Parte può recedere in qualsiasi momento con preavviso scritto di ' + T('recesso') + ' giorni, inviato per PEC. Durante il preavviso il Contratto resta in vigore e sono dovuti canone e quote.'),
    P('16.3 Alla cessazione per qualsiasi causa: il circuito è rimosso dal Portale; le Prenotazioni KeiPaddock già confermate per date successive ' + S('cessazione') + '; KeiPRO emette la fattura finale; il Paddocker può esportare i propri dati entro ' + T('esportazione') + ' giorni, dopo di che KeiPRO li cancella o li restituisce, salvo gli obblighi di conservazione di legge.'),
    { k: 'art', t: 'Art. 17 · Clausola risolutiva espressa' + R },
    P('17.1 Ai sensi dell\'art. 1456 c.c., KeiPRO può risolvere il Contratto, con comunicazione scritta per PEC, se il Paddocker:'),
    P('a) non paga gli importi dovuti entro ' + T('risolutiva') + ' giorni dal sollecito dell\'art. 9.3;'),
    P('b) indirizza i piloti fuori da KeiPaddock per evitare la quota (art. 5.1, lett. e) o registra dati falsi nel Manager;'),
    P('c) viola gli obblighi di riservatezza (art. 12) o l\'uso dei marchi (art. 11);'),
    P('d) perde le autorizzazioni necessarie all\'attività del circuito.'),
    P('17.2 Restano dovuti gli importi maturati fino alla risoluzione e salvo il risarcimento del maggior danno.'),
    P('17.3 Resta ferma per ciascuna Parte la facoltà di chiedere la risoluzione per inadempimento ai sensi dell\'art. 1453 c.c.'),
    { k: 'art', t: 'Art. 18 · Comunicazioni e modifiche' + R },
    P('18.1 Le comunicazioni previste dal Contratto si fanno per iscritto agli indirizzi PEC o email indicati nella tabella delle variabili. Le comunicazioni operative si possono fare anche tramite il Manager.'),
    P('18.2 Ogni modifica del Contratto, delle condizioni economiche o degli allegati è valida solo se fatta per iscritto e firmata da entrambe le Parti. Gli aggiornamenti tecnici delle funzioni previsti dall\'art. 2.3 non costituiscono modifica del Contratto.'),
    { k: 'art', t: 'Art. 19 · Disposizioni generali' },
    P('19.1 Il Paddocker non può cedere il Contratto senza il consenso scritto di KeiPRO.'),
    P('19.2 La nullità di una clausola non comporta la nullità dell\'intero Contratto.'),
    P('19.3 Il Contratto sostituisce ogni precedente intesa tra le Parti sullo stesso oggetto, salvo gli accordi seguenti, che restano in vigore e prevalgono per quanto da essi regolato: '
      + (x.dati ? (d.accordi_nessuno ? 'nessuno' : d.accordi) : '[elenco degli accordi esistenti con la pista; se nessuno, «nessuno»]') + '.'),
    { k: 'art', t: 'Art. 20 · Legge applicabile e foro' + R },
    P('20.1 Il Contratto è regolato dalla legge italiana.'),
    P('20.2 Per ogni controversia relativa al Contratto è competente in via esclusiva il Foro di ' + foro + '.'));

  B.push({ k: 'pagina' }, { k: 'titoloAll', t: 'Firme', primo: true },
    P('Letto, confermato e sottoscritto. La data è quella in cui le Parti firmano davvero.'),
    { k: 'linee', sopra: ['Luogo', 'Data'], h: 39.3 },
    { k: 'firmatari', box: [{ ruolo: 'Per KeiPRO S.r.l.s.', nome: 'Salvatore Patinella', qualifica: 'Amministratore unico' },
      { ruolo: 'Il Paddocker · ' + V(d.ragione_sociale, '[ragione sociale]'), nome: V(d.rappresentante, '[nome e cognome]'), qualifica: 'Legale rappresentante' }] },
    { k: 'titoloAll', t: 'Approvazione specifica · artt. 1341 e 1342 c.c.' },
    P('Il Paddocker dichiara di aver letto e di approvare in modo specifico le clausole seguenti, segnate con ◆ nel testo.'),
    { k: 'tab', col: [100, 381.9], testa: true, righe: [['Art.', 'Clausola'],
      ['5.1 e · 8.3', 'Art. 5.1 lett. e (divieto di indirizzare i piloti fuori da KeiPaddock), art. 5.4 (Linee guida e potere di KeiPRO di correggere o nascondere i contenuti) e art. 8.3 (termine per le contestazioni e accettazione tacita del resoconto)'],
      ['9', 'Addebito SEPA, interessi moratori, sospensione del servizio con canone dovuto'],
      ['15.2 · 15.3 · 15.4', 'Manleva, esclusioni e limitazione della responsabilità di KeiPRO'],
      ['16.1 · 16.2', 'Tacito rinnovo, disdetta e recesso'],
      ['17', 'Clausola risolutiva espressa'],
      ['18.2', 'Forma scritta delle modifiche'],
      ['19.1', 'Divieto di cessione del Contratto'],
      ['20.2', 'Foro competente esclusivo']] },
    { k: 'linee', sopra: ['Per KeiPRO S.r.l.s. · Salvatore Patinella', 'Il Paddocker · ' + V(d.rappresentante, '[nome e cognome]')], h: 49.1, didascalia: 'Firma' });

  B.push({ k: 'pagina' }, { k: 'occhiello', t: '— Allegato A · Parte integrante del Contratto' },
    { k: 'titoloAll', t: 'Piani e canoni del Manager', primo: true },
    P('Importi IVA esclusa, dovuti in aggiunta alla quota dell\'art. 6. Il canone si paga al mese o all\'anno, come scelto nella tabella delle variabili.'),
    { k: 'tab', col: [100, 90, 241.9, 50], testa: true, destra: [1], centro: [3], righe: [['Piano', 'Canone + IVA', 'Funzioni comprese', 'Scelta'],
      ...PP.map(p => { const m = c.listino[p.id], a = c.listino_annuale ? c.listino_annuale[p.id] : null, mio = d.piano === p.id, cn = mio ? canone(c, p.id, d.periodo) : null;
        return [p.nome, euro(m) + ' al mese' + (a != null ? '\n' + euro(a) + ' l\'anno' : '') + (sc && mio && cn != null ? '\nscontato ' + pct(sc) + ': ' + euro(scontato(cn, sc)) + unita + (d.sconto_mesi ? '\nper ' + d.sconto_mesi + (d.sconto_mesi === 1 ? ' mese' : ' mesi') : '') : ''),
          p.funzioni, mio ? '☒ ' + nomePeriodo(d.periodo) : '☐']; })] },
    { k: 'tab', col: [130, 351.9], primaCol: true, righe: [
      ['Quota KeiPRO (art. 6)', V(quota, quotaSeg) + ' del Prezzo pagato dal pilota (IVA compresa) per ogni Prenotazione svolta, più IVA sulla quota, anche se il pilota arriva dal link KeiPaddock sulla scheda Google del circuito. Nessuna quota sulle prenotazioni fuori dal Portale, su QR e KeiBox Rental, sui No-show segnati entro ' + c.no_show_ore + ' ore e sulle prenotazioni annullate'],
      ['No-show (art. 6.3)', 'Nessuna quota se l\'assenza è registrata nel Manager entro ' + c.no_show_ore + ' ore dall\'orario del turno; oltre, quota dovuta. Extra KeiPRO (video on-board grezzo ' + euro(c.extra.grezzo) + ', montato ' + euro(c.extra.montato) + ', IVA inclusa): incasso interamente di KeiPRO (art. 6.5). Dal QR del circuito, al Paddocker su sua fattura a KeiPRO: Rental ' + euro(qrR) + ' e Privato ' + euro(qrP) + qrIva + ' per ogni abbonamento (art. 6.6), ' + pctPass + ' su ogni pass 24 ore (art. 6.7). ' + (sc ? 'Canone: ' + scTesto + ' (art. 7.3); nessuno sconto sulle quote' : 'Nessun periodo gratuito né sconto sul listino (art. 7.3)')]] },
    { k: 'linee', sotto: ['Firma KeiPRO', 'Firma del Paddocker'] });

  B.push({ k: 'pagina' }, { k: 'occhiello', t: '— Allegato B · Parte integrante del Contratto' },
    { k: 'titoloAll', t: 'Mandato per addebito diretto SEPA Core', primo: true },
    { k: 'tab', col: [200, 281.9], righe: [
      [{ t: 'Creditore', gruppo: true }],
      ['Ragione sociale', 'KeiPRO S.r.l.s.'],
      ['Indirizzo', 'Piazza Bellipanni 32, 90015 Cefalù (PA), Italia'],
      ['Codice identificativo del creditore (CID)', V(c.keipro.cid, '[da richiedere alla banca di KeiPRO]')],
      ['Riferimento del mandato', V(x.mandato, '[assegnato da KeiPRO]')],
      [{ t: 'Debitore · a cura del Paddocker', gruppo: true }],
      ['Ragione sociale', '[_____]'], ['Indirizzo', '[_____]'], ['C.F. / P.IVA', '[_____]'], ['IBAN del conto di addebito', '[_____]'], ['BIC / SWIFT (facoltativo)', '[_____]'],
      ['Sottoscrittore (se diverso dal titolare del conto)', '[nome, cognome, C.F.]'],
      ['Tipo di pagamento', '☒ Ricorrente ☐ Singolo']] },
    P('Con la sottoscrizione del presente mandato, il debitore autorizza KeiPRO S.r.l.s. a richiedere alla banca del debitore l\'addebito del suo conto e la banca del debitore a procedere con l\'addebito conformemente alle disposizioni impartite da KeiPRO S.r.l.s.'),
    P('Il debitore ha diritto di essere rimborsato dalla propria banca secondo gli accordi e alle condizioni che regolano il rapporto con quest\'ultima. Se del caso, il rimborso deve essere richiesto nel termine di 8 settimane a decorrere dalla data di addebito in conto.'),
    P('I diritti del sottoscrittore sono indicati nella documentazione ottenibile dalla propria banca.'),
    { k: 'linee', sopra: ['Luogo e data', 'Firma del debitore o del sottoscrittore'], h: 46.8 });
  if (aperto(9)) B.push(nota('Da verificare con la banca · Schema SEPA Core o B2B: per un debitore impresa la banca di KeiPRO può proporre lo schema B2B (senza diritto di rimborso a 8 settimane). Testo standard del mandato da allineare a quello fornito dalla banca.'));

  if (conPunti) {
    B.push({ k: 'pagina' }, { k: 'titoloAll', t: 'Punti aperti', primo: true },
      { k: 'tab', col: [30, 321.9, 130], testa: true, destra: [0], righe: [['#', 'Punto', 'Chi decide'], ...aperti.map(([n, t, chi]) => [String(n), t, chi])] },
      { k: 'corsivo', t: 'Il presente documento costituisce una bozza generica a scopo illustrativo. Si raccomanda la verifica da parte di un legale abilitato prima della firma.' });
  }
  B.push({ k: 'chiusa', t: 'KeiPRO S.r.l.s. · Cefalù (PA) · C.F. e P.IVA 07464540827 · Documento riservato' + (x.stato === 'Bozza' ? ' · Bozza non inviare' : '') });
  return {
    blocchi: B,
    pista: rs,
    stato: x.stato === 'Bozza' ? 'Bozza' : x.stato === 'Approvato' ? 'Approvato' : 'Per la firma',
    rif: codice + ' · Rev. ' + x.revisione,
    piede: ['KeiPRO S.r.l.s. · Sede legale Piazza Bellipanni 32, 90015 Cefalù (PA) · Capitale sociale € 1.000,00 i.v.',
      'C.F. e P.IVA 07464540827 · REA ' + V(c.keipro.rea, 'PA-[_____]') + ' · PEC ' + V(c.keipro.pec, '[_____]'),
      'Riservato · ' + codice + ' · Rev. ' + x.revisione + ' · Sigle ______ ______'],
    filigrana: x.stato === 'Bozza' ? 'BOZZA' : null,
    titoloPdf: codice + ' · Contratto Paddocker – Adesione a KeiPaddock · ' + (x.dati ? V(d.nome_circuito, rs) : 'Modello per le piste') + ' · Rev. ' + x.revisione + (x.stato === 'Bozza' ? ' (bozza)' : ''),
  };
}
