// UNICO file dei valori economici della demo. Tutti i valori sono DIMOSTRATIVI: nessun importo, percentuale o tariffa definitiva.
// Prezzi dei circuiti, extra, attrezzature e buoni si decidono in 4 Pricing e Direzione (decisione D, P3); qui servono solo a navigare la demo.
// Per cambiarli si cambia solo questo file.

export const DIMOSTRATIVO = 'valore dimostrativo';

/** Prezzi dei turni (a pilota, IVA inclusa) per servizio del catalogo dimostrativo. null = prezzo mancante (mai zero). */
export const PREZZI_TURNI = {
  sv1: { 1: 25, 2: 45, 3: 62 },   // Noleggio kart · 10 minuti
  sv2: { 1: null },               // Prove libere · 10 minuti (prezzo mancante: resta mancante)
  sv3: { 2: 'richiesta' },        // Gruppo · 2 turni (su richiesta)
  sv4: { 1: 18, 2: 32 },          // Junior
  sv5: { 1: 30 },                 // Biposto
  sv6: { 1: 40 },                 // Kart racing
  sv7: { 1: 15 },                 // Minimoto
  sv8: { 1: 30 },                 // Pit bike
  sv9: { 1: 35 },                 // MiniGP
  pl1: { 1: 35, 2: 50 },          // Prove libere con kart proprio: 1 = mezza giornata, 2 = giornata intera (portale)
};

/** Extra facoltativi (11.4–11.8): prezzo dimostrativo, unità di misura, fornitore e chi incassa. */
export const PREZZI_EXTRA = {
  gomme: { prezzo: 180, unita: 'treno', fornitore: 'KartStore Pro (KeiPRO)', incassa: 'KeiPRO (P3, da decidere)' },
  kart: { prezzo: 60, unita: 'giornata', fornitore: 'Circuito', incassa: 'Circuito' },
  box: { prezzo: 20, unita: 'giornata', fornitore: 'Circuito', incassa: 'Circuito' },
  tenda: { prezzo: 10, unita: 'giornata', fornitore: 'Circuito', incassa: 'Circuito' },
  coach: { prezzo: 50, unita: 'ora', fornitore: 'Professionista abilitato', incassa: 'Professionista' },
  fotografo: { prezzo: 40, unita: 'servizio', fornitore: 'Professionista abilitato', incassa: 'Professionista' },
  camera: { prezzo: 15, unita: 'turno', cauzione: 50, fornitore: 'KeiPRO (attrezzature)', incassa: 'KeiPRO (P3, da decidere)' },
  mentoniera: { prezzo: 5, unita: 'turno', fornitore: 'KeiPRO (attrezzature)', incassa: 'KeiPRO (P3, da decidere)' },
};

/** Buoni regalo (11.13): tagli dimostrativi e validità mostrata prima dell'acquisto. */
export const BUONI = { tagli: [25, 50, 100], validitaMesi: 12, codiceDemo: 'REGALO-DEMO-50', saldoDemo: 50 };

/** Unità del motore di misurazione (T8): nessuna quota o commissione in euro nella demo (decisione D). */
export const UNITA = { noleggio: 'turno a noleggio', proveLibere: 'giornata di prove libere', gara: 'gara', extra: 'extra' };

/** Prezzo pubblico di un servizio con N turni, nella forma del catalogo ({modo, euro}). */
export function prezzoTurni(codice, turni) {
  const p = (PREZZI_TURNI[codice] || {})[turni];
  if (p === undefined || p === null) return null;
  if (p === 'richiesta') return { modo: 'richiesta' };
  if (p === 0) return { modo: 'gratuito' };
  return { modo: 'importo', euro: p };
}

/**
 * KeiPaddock (IKB-01). Regole decise da Salvo il 30/11/2026: NON dimostrative (si cambiano solo in Direzione, nel prodotto da keipaddock.ikerbs_config).
 * Disdetta da KeiPaddock fino a 2 ore prima, sempre senza quota · esito entro 12 ore · quota per persona sul prezzo pagato, IVA compresa
 * (10% per 12 mesi ai primi 10 circuiti, poi 15%) · IVA 22% sulla quota · video solo online, incasso tutto a KeiPRO.
 * Dimostrativi: l'aliquota IVA dei turni dei circuiti demo e le date di attivazione delle percentuali.
 */
export const REGOLE_PORTALE = {
  disdettaOre: 2, finestraEsitoOre: 12, ivaQuotaPct: 22, confermaImmediata: true, quotaGarePct: 10,   // gare: 10% (Salvo, 30/11/2026)
  aliquotaTurniDemo: 22,
  extra: [
    { id: 'video_grezzo', nome: { it: 'Video on-board grezzo', en: 'Raw on-board video' }, prezzoCent: 1000, ivaPct: 22 },
    { id: 'video_montato', nome: { it: 'Video on-board montato', en: 'Edited on-board video' }, prezzoCent: 1990, ivaPct: 22 },
  ],
  /** Percentuali per sede (sede.id): dal incluso, al escluso. Date di attivazione dimostrative. */
  condizioni: [
    { sede: 'p13-s1', pct: 10, dal: '2026-10-01', al: '2027-10-01', motivo: 'Primi 10 circuiti: 10% per 12 mesi (dimostrativo: data di attivazione)' },
    { sede: 'p13-s1', pct: 15, dal: '2027-10-01', al: null, motivo: 'Quota ordinaria' },
  ],
};

/** KartLab Pro: prezzi ai piloti IVA inclusa, approvati (Free/Pro, 25/11/2026, Documento ponte). Solo lettura per KeiPaddock: si vende su kartlabpro.com. */
export const KLP = { pro: 14.90, fondatore: 10.43, fondatoriPosti: 50, provaGiorni: 14 };
