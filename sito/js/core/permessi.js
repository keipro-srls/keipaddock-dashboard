// Ruoli, visibilità e autorizzazioni.
// Fonti: Struttura funzionale Rev. 3.1 (§4.3, §5.3, §5.5 D4, §6) e README_Sviluppo KEI-GRA-09.1 §8.
// Principio: rifiuto predefinito. Qualunque ruolo, sezione o azione non elencata qui è negata.
// Nel prodotto le stesse regole le applica il server (RLS e funzioni del database, vedi supabase/migrations):
// questo file decide solo cosa mostrare, non protegge i dati.

export const RUOLI_INTERNI = {
  dir: { nome: 'Direzione', sotto: 'e Amministratore', ini: 'D' },
  adm: { nome: 'Amministratore', sotto: 'piattaforma', ini: 'A' },
  ass: { nome: 'Assistenza', sotto: 'sola lettura', ini: 'S' },
  tec: { nome: 'Tecnico', sotto: '1 Sviluppo e Prodotti', ini: 'T' },
  // PADDOCK-DASHBOARD-01 (Salvo, 10/12/2026: «ognuno vede solo le sue sezioni»): i due ruoli proposti diventano reparti
  com: { nome: 'Commerciale', sotto: '4 Commerciale e Partner', ini: 'C' },
  mkt: { nome: 'Marketing', sotto: '2 Marketing e Social', ini: 'M' },
};
export const RUOLI_PARTNER = {
  titolare: { nome: 'Titolare', sotto: 'responsabile del partner' },
  operatore: { nome: 'Operatore', sotto: 'lavoro quotidiano' },
  cassa: { nome: 'Cassa', sotto: 'banco, arrivi e chiusura della giornata' },
};
// Permessi aggiuntivi dell'Operatore (§4.3): limitati, mai superiori al Titolare.
export const PERMESSI_AGGIUNTIVI = ['prezzi', 'riapertura', 'catalogo', 'rapporti'];

// ---------- Admin: otto sezioni (§5.3) e matrice D4 (§5.5)
// KeiPaddock, gestionale dell'ecosistema (1/12/2026): stessa logica D4
/* KartLab Pro: il Box in sola lettura */
const SEZIONI_KLP = ['klp-oggi', 'klp-persone', 'klp-soldi', 'klp-comunicazione', 'klp-sito', 'klp-piste', 'klp-tecnica', 'ikb-circuiti', 'preventivi', 'klp-kartlabber', 'box-kartlab'];
export const SEZIONI_ADMIN = ['control-room', 'account-prodotti', 'visite-sito', 'approvazioni', 'ecosistema', 'home', 'persone', 'partner', 'professionisti-dir', 'prenotazioni-piste', 'richieste-piste', 'contratti-paddocker', 'scout', 'contratti-professionisti', 'listini', 'scout-piste', 'documenti-piste', 'documenti-pro', 'documenti-scout', 'soldi', 'economia', 'resa-piste', 'calendario-pagamenti', 'tentativi-pagamento', 'prezzi', 'social', 'sagome', 'comunicazioni', 'whatsapp', 'squadra', 'catalogo', 'operativita', 'conformita', 'configurazione', ...SEZIONI_KLP];
// CONTRATTI-PADDOCKER-01: i contratti delle piste li vedono solo Direzione e Amministratore
// AREA-02: commissioni Scout e fatture dei partner solo Direzione e Amministratore
const NASCOSTE = { ass: ['scout-piste', 'documenti-piste', 'documenti-pro', 'documenti-scout', 'contratti-paddocker', 'scout', 'contratti-professionisti', 'listini', 'economia', 'resa-piste', 'calendario-pagamenti', 'tentativi-pagamento', 'conformita', 'soldi', 'prezzi', 'squadra', 'klp-soldi', 'klp-tecnica', 'preventivi'],
  tec: ['scout-piste', 'documenti-piste', 'documenti-pro', 'documenti-scout', 'klp-kartlabber', 'contratti-paddocker', 'scout', 'contratti-professionisti', 'listini', 'catalogo', 'economia', 'resa-piste', 'calendario-pagamenti', 'tentativi-pagamento', 'soldi', 'prezzi', 'persone', 'social', 'squadra', ...SEZIONI_KLP.slice(0, 5), 'preventivi'] };
// PADDOCK-DASHBOARD-01 · reparti: per Commerciale e Marketing si elencano le sezioni VISTE (tutto il resto è negato).
const SOLO = {
  com: ['control-room', 'ecosistema', 'partner', 'persone', 'ikb-circuiti', 'prezzi', 'sagome', 'catalogo'],
  mkt: ['control-room', 'ecosistema', 'klp-persone', 'klp-kartlabber', 'klp-comunicazione', 'klp-sito', 'social', 'sagome', 'comunicazioni'],
};
// Margini, versamenti alle piste e approvazioni: solo la Direzione (Salvo, 10/12/2026, PADDOCK-DASHBOARD-01 punto 6).
export const SOLO_DIREZIONE = ['account-prodotti', 'whatsapp', 'approvazioni', 'resa-piste', 'professionisti-dir', 'richieste-piste', 'visite-sito', 'prenotazioni-piste', 'box-kartlab'];

export function ruoloInternoValido(r) { return Object.prototype.hasOwnProperty.call(RUOLI_INTERNI, r); }

export function vedeSezioneAdmin(sessione, sezione) {
  const r = sessione && sessione.interno;
  if (!ruoloInternoValido(r)) return false;
  if (!SEZIONI_ADMIN.includes(sezione)) return false;
  if (SOLO_DIREZIONE.includes(sezione)) return r === 'dir';
  if (SOLO[r]) return SOLO[r].includes(sezione);
  return !(NASCOSTE[r] || []).includes(sezione);
}

/** Livello di visione dentro una sezione: 'completa' | 'lettura' | 'parziale' | null */
export function vistaAdmin(sessione, sezione) {
  if (!vedeSezioneAdmin(sessione, sezione)) return null;
  const r = sessione.interno;
  if (r === 'dir' || r === 'adm') return 'completa';
  if (r === 'ass') return ['operativita', 'comunicazioni'].includes(sezione) ? 'parziale' : 'lettura';
  if (r === 'com' || r === 'mkt') return 'lettura';   // reparti: guardano; le azioni restano a Direzione e Amministratore finché non si decide altro
  return 'parziale'; // tec
}

/** Numeri economici nella Control Room (incassi, resa, margini): solo la Direzione. */
export const vedeNumeriEconomici = (sessione) => !!sessione && sessione.interno === 'dir';

/** Vede i dati personali (es. codice fiscale) nel perimetro Admin? Mai per Assistenza e Tecnico (D4). */
export function vedeDatiPersonaliAdmin(sessione) {
  return sessione && (sessione.interno === 'dir' || sessione.interno === 'adm');
}

// Azioni dell'Admin e chi le può eseguire (§6). La ripartizione dir/adm è provvisoria (incongruenza 13.5):
// finché la Direzione non decide, dir esegue tutto ciò che è elencato, adm ciò che §6 gli attribuisce.
const AZIONI_ADMIN = {
  'partner.crea': ['dir', 'adm'],                 // D1: al lancio solo KeiPRO
  'partner.autorizza_pacchetti': ['dir'],         // D1/D2 tappa 2: riservato alla Direzione
  'partner.tappa_umana': ['dir'],                 // tappe 1, 2, 10, 12
  'partner.prima_pubblicazione': ['dir', 'adm'],  // tappa 8: Amministratore
  'partner.sospensione_sicurezza': ['dir', 'adm'],
  'partner.sospensione_amministrativa': ['dir'],
  'partner.proponi_sospensione': ['dir', 'adm'],
  'partner.cambio_gestore': ['dir', 'adm'],
  'delega.richiedi_rinnovo': ['dir', 'adm', 'ass'],
  'catalogo.approva': ['dir', 'adm'],
  'klp.rispondi': ['dir', 'adm', 'ass'],
  'ikb.circuiti': ['dir', 'adm'],
  'preventivi.salva': ['dir', 'adm'],
  'klp.modifica': ['dir', 'adm'],
  'account.prodotti': ['dir'],                    // ACCOUNT-PRODOTTI-01: accendere, spegnere e spostare i prodotti di un account
  'klp.factory': ['dir'],                         // DASH-FACTORY-01: creare team Factory, scadenza, persone e piloti
  'klp.affiliazioni': ['dir'],                    // MIGRA-BOX-01: percentuale delle piste, solo con un accordo approvato
  'incidente.prendi_in_carico': ['dir', 'adm', 'ass', 'tec'],
  'assistenza.prendi_in_carico': ['dir', 'adm', 'ass'],
  'comunicazioni.fase': ['dir'],
  'economia.soglie': ['dir'],
  'conformita.richiesta': ['dir', 'adm'],
  'configurazione.parametri': ['dir', 'adm'],
  'prezzi.proponi': ['dir', 'adm'],
  'prezzi.approva': ['dir'],                      // decide solo la Direzione
  'social.approva': ['dir'],
  'social.rimanda': ['dir', 'adm'],
  'soldi.segna_pagata': ['dir', 'adm'],
  'persone.avanza_programma': ['dir', 'adm'],
  // PADDOCK-DASHBOARD-01 · coda di approvazioni: tutti i ruoli interni chiedono, decide solo Salvo (Direzione)
  'approvazioni.chiedi': ['dir', 'adm', 'ass', 'tec', 'com', 'mkt'],
  'approvazioni.decidi': ['dir'],
  // CONTRATTI-PADDOCKER-01 (Salvo 13/12/2026): bozze da Direzione e Amministratore, approva solo Salvo, condizioni solo Direzione
  'contratti.genera': ['dir', 'adm'],
  'contratti.approva': ['dir'],
  'contratti.condizioni': ['dir'],
  // SCOUT-01 (Salvo 14/12/2026): Scout e bozze degli accordi da Direzione e Amministratore, approva e cambia le condizioni solo Salvo
  'scout.gestisci': ['dir', 'adm'],
  'scout.approva': ['dir'],
  'scout.condizioni': ['dir'],
  // CONTRATTI-PRO-01 e LISTINI-01: Contratti Professionisti con i permessi dei contratti (genera e segna inviato: dir e adm; firmato: solo Salvo).
  // I listini li cambia solo Salvo (contratti.condizioni; per lo Scout scout.condizioni).
};
export function puoAdmin(sessione, azione) {
  const r = sessione && sessione.interno;
  return ruoloInternoValido(r) && (AZIONI_ADMIN[azione] || []).includes(r);
}

// ---------- Gestionale del partner (§4.1): cinque voci + Nuova e Sicurezza
export const VOCI_GESTIONALE = ['facile', 'professionisti', 'oggi', 'calendario', 'prenotazioni', 'esiti', 'gare', 'mezzi', 'gestione', 'valore', 'resa', 'andamento', 'clienti', 'nuova', 'sicurezza', 'schermo', 'corse', 'accesso'];

/**
 * Contesto con cui la sessione può entrare nel gestionale di un partner:
 *  { tipo:'membro', ruolo, permessi } oppure { tipo:'delega', delega } oppure null (negato).
 */
export function contestoPartner(sessione, partnerId, deleghe) {
  if (!sessione) return null;
  const m = (sessione.membri || []).find(x => x.partnerId === partnerId && RUOLI_PARTNER[x.ruolo]);
  if (m) return { tipo: 'membro', ruolo: m.ruolo, permessi: (m.permessi || []).filter(p => PERMESSI_AGGIUNTIVI.includes(p)) };
  // KeiPRO entra solo con una delega valida e attiva per quel partner (§5.2 decisione 6)
  if (sessione.delegaAttiva && sessione.delegaAttiva.partnerId === partnerId && ruoloInternoValido(sessione.interno)) {
    const d = (deleghe || []).find(x => x.id === sessione.delegaAttiva.id && x.partnerId === partnerId && x.stato === 'attiva');
    if (d && (!d.scadenza || d.scadenza >= sessione.oggi)) return { tipo: 'delega', delega: d, permessi: d.permessi || [] };
  }
  return null;
}

export function vedeVoceGestionale(ctx, voce) {
  if (!ctx || !VOCI_GESTIONALE.includes(voce)) return false;
  if (ctx.tipo === 'delega') {
    // La delega «Attivazione assistita» è senza dati personali: niente Clienti (§11, D2)
    if (voce === 'clienti') return ctx.permessi.includes('dati_personali');
    if (voce === 'sicurezza') return false; // conferma dei limiti di sicurezza: mai delegabile (§6)
    if (voce === 'valore') return false;    // Valore da KeiPaddock: lo vede il circuito; KeiPRO ha il riepilogo in KeiPaddock
    if (voce === 'resa') return false;      // PADDOCK-RESA-01: lo vede la pista; KeiPRO ha la Dashboard
    if (voce === 'andamento') return false; // GESTIONALI-01: contratto e fatture della pista, non per delega
    return true;
  }
  if (ctx.ruolo === 'titolare') return true;
  // Cassa: solo il banco (stessa regola del server, keipaddock.puo): giornata, prenotazioni, nuova, clienti
  if (voce === 'facile') return ctx.ruolo !== 'cassa';   // «La tua pista»: chi configura la pista; ogni riquadro rispetta i suoi permessi
  if (voce === 'professionisti') return ctx.ruolo !== 'cassa' && ctx.permessi.includes('catalogo');   // PRO-01: stessa regola di keipaddock.professionisti_manager
  if (ctx.ruolo === 'cassa') return ['oggi', 'prenotazioni', 'esiti', 'gare', 'nuova', 'clienti', 'schermo', 'corse', 'accesso'].includes(voce);   // gare: presenze e quote saldate al banco
  if (voce === 'gestione') return ctx.permessi.some(p => ['catalogo', 'rapporti', 'prezzi'].includes(p));
  if (voce === 'valore') return ctx.permessi.includes('rapporti');   // stessa regola di keipaddock.valore_ikerbs
  if (voce === 'resa') return ctx.permessi.includes('rapporti');     // stessa regola di keipaddock.resa_pista
  if (voce === 'andamento') return ctx.permessi.includes('rapporti'); // stessa regola di keipaddock._puo_area_pista
  return true;
}

const AZIONI_PARTNER = {
  'prenotazione.conferma': { titolare: true, operatore: true, cassa: true },
  'prenotazione.nuova': { titolare: true, operatore: true, cassa: true },
  'prenotazione.alternative': { titolare: true, operatore: true },
  'prenotazione.modifica': { titolare: true, operatore: true, cassa: true },      // 0.2: arrivo, in pista, completata, mancata presentazione
  'prenotazione.cancella': { titolare: true, operatore: true },      // 0.2: sempre con motivo
  'calendario.blocca': { titolare: true, operatore: true },          // 0.2: blocchi del calendario con motivo
  'sede.configura': { titolare: true },
  'extra.consegna': { titolare: true, operatore: true },              // demo 11.8–11.9: consegna e restituzione delle attrezzature
  'attrezzature.gestisci': { titolare: true, operatore: true },                              // 0.2: configurazione della sede, solo il Titolare, mai delegabile
  'calendario.riduci': { titolare: true, operatore: true },
  'sicurezza.ferma': { titolare: true, operatore: true },
  'sicurezza.riapri': { titolare: true, operatore: 'riapertura' },
  'catalogo.modifica': { titolare: true, operatore: 'catalogo' },
  'prezzi.varia': { titolare: true, operatore: 'prezzi' },
  'rapporti.vedi': { titolare: true, operatore: 'rapporti' },
  'personale.ruoli': { titolare: true },            // attribuzione dei ruoli: mai delegabile
  'giornata.chiudi': { titolare: true, operatore: true, cassa: true },
  'pista.apri': { titolare: true, operatore: true },                 // 0.3: apertura operativa della giornata
  'pista.chiudi': { titolare: true, operatore: true },               // 0.3: chiusura operativa, sempre con motivo, nessun annullamento automatico
  'calendario.configura': { titolare: true, operatore: 'calendario' }, // 0.3: giorni, orari, attività, chiusure ed eventi
  'rental.turno': { titolare: true, operatore: true, cassa: true },  // RNT-02: turno Rental al box (stessi ruoli di comune._puo_pista)
};
// Mai delegabili a KeiPRO (§6): ruoli, accettazioni, limiti di sicurezza, variazioni oltre i limiti, esportazioni massive.
const MAI_DELEGABILI = ['personale.ruoli', 'sicurezza.ferma', 'sicurezza.riapri', 'prezzi.varia', 'sede.configura', 'pista.apri', 'pista.chiudi'];

export function puoPartner(ctx, azione) {
  if (!ctx) return false;
  if (ctx.tipo === 'delega') return !MAI_DELEGABILI.includes(azione) && (ctx.permessi || []).includes(azione.split('.')[0]);
  const regola = AZIONI_PARTNER[azione];
  if (!regola) return false;
  const v = regola[ctx.ruolo];
  if (v === true) return true;
  if (typeof v === 'string') return ctx.permessi.includes(v);
  return false;
}
