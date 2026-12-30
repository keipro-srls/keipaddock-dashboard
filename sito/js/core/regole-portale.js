// KeiPaddock (IKB-01) · regole della prenotazione, dell'esito e della quota mensile.
// Stesse regole della migrazione supabase/migrations/20261201090000_ikerbs_ikb01.sql (prove in supabase/prove/70_prove_ikerbs.sql):
// qui servono alla demo e a mostrare in anticipo ciò che il server decide. Nel prodotto decide sempre il database.

export const ESITI = {
  prenotata: ['Prenotata', 'Booked'],
  annullata_pilota: ['Disdetta dal pilota', 'Cancelled by the driver'],
  annullata_circuito: ['Annullata dal circuito', 'Cancelled by the circuit'],
  presentato: ['Presentato', 'Showed up'],
  no_show: ['No-show', 'No-show'],
  svolta_automatica: ['Svolta (automatica)', 'Completed (automatic)'],
};
export const ST_ESITO = { prenotata: 'dec', annullata_pilota: 'neu', annullata_circuito: 'neu', presentato: 'ok', no_show: 'warn', svolta_automatica: 'ok' };

/** Minuti dall'epoca per data e ora del circuito (ora locale del circuito, senza fuso: la demo ha un solo orologio). */
export const minuti = (data, ora) => Date.UTC(+data.slice(0, 4), +data.slice(5, 7) - 1, +data.slice(8, 10), +ora.slice(0, 2), +ora.slice(3, 5)) / 60000;
export const daMinuti = (m) => { const d = new Date(m * 60000).toISOString(); return { data: d.slice(0, 10), ora: d.slice(11, 16) }; };

export const inizio = (b) => minuti(b.data, b.ora);
export const scadenza = (b, R) => inizio(b) + R.finestraEsitoOre * 60;
export const limiteDisdetta = (b, R) => inizio(b) - R.disdettaOre * 60;

/** PRENOTAZIONI-DIR-01 (Salvo, 27/12/2026: «portale è kei paddock»): stessa regola di keipaddock._da_keipaddock. Scritta a mano dalla pista = fuori. */
export const daKeiPaddock = (b) => { const t = b.provenienza && b.provenienza.tecnica; return t === 'ikerbs' || (t === 'portale' && !b.aMano && !b.creata_da); };

/** Esito che vale adesso: «prenotata» oltre la scadenza conta già come svolta. */
export function esitoEffettivo(b, adesso, R) {
  if (b.esito === 'prenotata' && adesso >= scadenza(b, R)) return 'svolta_automatica';
  return b.esito || null;
}
export const segnabile = (b, adesso, R) => esitoEffettivo(b, adesso, R) === 'prenotata' && adesso >= inizio(b) - 30;
export const disdicibile = (b, adesso, R) => esitoEffettivo(b, adesso, R) === 'prenotata' && adesso < limiteDisdetta(b, R);

/** Arrotondamento al centesimo, metà per eccesso (come round() di PostgreSQL sui numeri positivi). */
const arr = (v) => Math.round(v + 1e-9);

/** Percentuale in vigore il giorno del turno: nessuna = anomalia, mai zero. */
export const pctDel = (condizioni, sede, data) => {
  const c = condizioni.find(x => x.sede === sede && x.dal <= data && (!x.al || x.al > data));
  return c ? c.pct : null;
};

/**
 * QUOTA-GARE-01: esito di un'iscrizione a una gara pagata in pista (stessa regola di keipaddock._gare_in_pista).
 * Assente segnato entro la finestra = nessuna quota; segnato dopo, o mai = vale come svolta. `assenteAl` in minuti, come `adesso`.
 */
export function esitoIscrizione(i, adesso, R) {
  const fine = scadenza(i, R);
  if (i.stato === 'presente') return 'presentato';
  if (i.stato === 'assente' && i.assenteAl != null && i.assenteAl < fine) return 'no_show';
  if (i.stato === 'iscritta' || i.stato === 'assente') return adesso >= fine ? 'svolta_automatica' : i.stato === 'iscritta' ? 'prenotata' : 'assente';
  return i.stato;
}

/**
 * Calcolo del mese di una sede. Una riga per prenotazione KeiPaddock svolta (presentato o svolta automatica).
 * Quota: prezzo pagato dal pilota, IVA compresa × piloti presentati × percentuale; IVA sul totale del mese (QUOTA-IVATA-01, Salvo 30/12/2026).
 */
export function calcolaMese(sede, mese, { condizioni, codici, adesso, R, gare = [] }) {
  const righe = [], anomalie = [];
  for (const b of sede.prenotazioni) {
    if (!b.data.startsWith(mese) || !daKeiPaddock(b)) continue;
    const eff = esitoEffettivo(b, adesso, R);
    if (!['presentato', 'svolta_automatica'].includes(eff)) continue;
    const prezzoCent = b.prezzo && b.prezzo.modo === 'importo' ? arr(b.prezzo.euro * 100) : null;
    const aliquota = b.aliquotaIva ?? null;
    const pct = pctDel(condizioni, sede.id, b.data);
    if (prezzoCent === null) { anomalie.push({ prenotazione: b.id, data: b.data, ora: b.ora, motivo: 'prezzo del turno mancante' }); continue; }
    if (pct === null) { anomalie.push({ prenotazione: b.id, data: b.data, ora: b.ora, motivo: 'percentuale della quota non impostata per quel giorno' }); continue; }
    const n = eff === 'presentato' ? (b.presenti || b.piloti) : b.piloti;
    const baseCent = prezzoCent * n;
    righe.push({ prenotazione: b.id, data: b.data, ora: b.ora, codice: (codici && codici[b.pilota]) || null, esito: eff, piloti: n, prezzoCent, aliquota, baseCent, pct, quotaCent: arr(baseCent * pct / 100) });
  }
  // una quota per iscrizione: a squadre paga la squadra
  for (const i of gare) {
    const esito = esitoIscrizione(i, adesso, R);
    if (!i.data.startsWith(mese) || !['presentato', 'svolta_automatica'].includes(esito)) continue;
    const pct = pctDel(condizioni, sede.id, i.data), manca = i.quotaCent == null ? 'quota della gara mancante' : pct === null ? 'percentuale della quota non impostata per quel giorno' : null;
    if (manca) { anomalie.push({ iscrizione: i.id, data: i.data, ora: i.ora, motivo: manca }); continue; }
    righe.push({ tipo: 'gara', iscrizione: i.id, data: i.data, ora: i.ora, codice: i.codice, esito, piloti: i.piloti, prezzoCent: i.quotaCent, aliquota: i.aliquota ?? null, baseCent: i.quotaCent, pct, quotaCent: arr(i.quotaCent * pct / 100) });
  }
  const baseCent = righe.reduce((s, r) => s + r.baseCent, 0), quotaCent = righe.reduce((s, r) => s + r.quotaCent, 0);
  const ivaCent = arr(quotaCent * R.ivaQuotaPct / 100);
  return { sede: sede.id, circuito: sede.nome, mese, righe, anomalie, svolte: righe.length, gareSvolte: righe.filter(r => r.tipo === 'gara').length, automatiche: righe.filter(r => r.esito === 'svolta_automatica').length,
    piloti: righe.reduce((s, r) => s + r.piloti, 0), baseCent, quotaCent, ivaPct: R.ivaQuotaPct, ivaCent, totaleCent: quotaCent + ivaCent,
    percentuali: [...new Set(righe.map(r => r.pct))] };
}

export const euroCent = (c, sep = ',') => c === null || c === undefined ? '—' : (c / 100).toFixed(2).replace('.', sep);
/** Riga dell'esportazione per la fattura: nessun dato dei piloti. */
export function rigaCSV(m, fiscali) {
  return [m.mese, m.circuito, fiscali.denominazione || 'DA COMPLETARE', fiscali.codiceFiscale || '', fiscali.partitaIva || '', 'Quota KeiPaddock sulle prenotazioni di ' + m.mese.slice(5, 7) + '/' + m.mese.slice(0, 4),
    m.svolte, m.piloti, euroCent(m.baseCent), m.percentuali.join('+'), euroCent(m.quotaCent), String(m.ivaPct).replace('.', ','), euroCent(m.ivaCent), euroCent(m.totaleCent), m.impronta || ''].join(';');
}
export const INTESTAZIONE_CSV = 'mese;circuito;denominazione;codice_fiscale;partita_iva;descrizione;prenotazioni;piloti;base_turni;percentuale;imponibile;aliquota_iva;iva;totale;impronta';
