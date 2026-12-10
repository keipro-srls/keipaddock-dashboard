// Dati dimostrativi. Nessun dato reale: nomi «Circuito Demo NN», «Soggetto Demo NN», «Cliente Demo NN».
// Ricalcano i 12 partner delle tavole 05–07 di KEI-GRA-09.1 (10 in esercizio, 1 in attivazione, 1 sospeso).
// I prezzi del catalogo sono del partner e dimostrativi: nessun valore economico di KeiPRO (decisione D aperta).

import { gestionaleDemo } from './sedi.js';
import { arricchisci } from './portale-demo.js';

export const OGGI = '2026-11-29';
export const ORA = '09:40';

const pk = (Hub, Rental, Eventi) => ({ Hub, Rental, Eventi });
const p = (id, o) => Object.assign({
  id: 'p' + id, nome: 'Circuito Demo ' + id, soggetti: ['s' + id], vita: 'eser', dal: '2026-09-02',
  pacchetti: pk('act', 'no', 'no'), accordo: { rif: 'ACC-DEMO-' + id, registrato: true, validita: 'Valido fino al 31/12/2027', tipo: 'ok' },
  strutture: [{ id: 'st' + id, nome: 'Struttura Demo ' + id, luogo: 'Luogo di erogazione Demo ' + id }],
  tappa: 12, statoTecnico: 'Regolare',
}, o);

export const SOGGETTI = Array.from({ length: 14 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0');
  return { id: 's' + n, denominazione: 'Soggetto Demo ' + n + ' ASD', codiceFiscale: 'DEMO000000' + n, tipo: 'Associazione sportiva (dimostrativo)' };
});

export const PARTNER = [
  p('01', { pacchetti: pk('act', 'act', 'no') }),
  p('02', { accordo: { rif: 'ACC-DEMO-02', registrato: true, validita: 'Valido fino al 30/06/2027', tipo: 'ok' } }),
  p('03', { pacchetti: pk('act', 'act', 'no') }),
  p('04', {}),
  p('05', { pacchetti: pk('act', 'no', 'act'), accordo: { rif: 'ACC-DEMO-05', registrato: true, validita: 'Da verificare · date mancanti', tipo: 'na' } }),
  p('06', { pacchetti: pk('act', 'no', 'act') }),
  p('07', { pacchetti: pk('act', 'act', 'no') }),
  p('08', {}),
  p('09', { pacchetti: pk('act', 'auth', 'no') }),
  p('10', { accordo: { rif: 'ACC-DEMO-10', registrato: true, validita: 'Valido fino al 31/03/2027', tipo: 'ok' } }),
  p('11', { vita: 'att', pacchetti: pk('att', 'auth', 'no'), tappa: 7,
    accordo: { rif: 'ACC-DEMO-11', registrato: true, validita: 'Valido dal 01/12/2026 · non ancora in vigore', tipo: 'warn' } }),
  p('12', { vita: 'sosp', dal: '2026-11-20', pacchetti: pk('susp', 'no', 'no') }),
  p('13', { nome: 'Circuito Internazionale di Triscina', pacchetti: pk('act', 'act', 'no'), accordo: { rif: 'ACC-DEMO-13', registrato: true, validita: 'Dimostrativo · accordo reale da definire (decisione F)', tipo: 'warn' },
    strutture: [{ id: 'st13', nome: 'Circuito Internazionale di Triscina', luogo: 'Triscina (Castelvetrano, TP) · dato dimostrativo' }] }),
  p('14', { nome: 'Kartodromo Gilles Villeneuve', vita: 'att', dal: '2026-12-08', pacchetti: pk('act', 'act', 'no'), tappa: 9, accordo: { rif: 'ACC-DEMO-14', registrato: false, validita: 'Da firmare', tipo: 'warn' },
    strutture: [{ id: 'st14', nome: 'Kartodromo Gilles Villeneuve', luogo: 'Pergusa (EN)' }] }),
];

// Due soggetti giuridici nella stessa struttura (D1): rent e prove libere in capo a soggetti diversi (§11)
PARTNER[0].soggetti = ['s01', 's02'];

export const DELEGHE = [
  { id: 'd07', partnerId: 'p07', nome: 'Assistenza tecnica', tipo: 'Assistenza tecnica', perimetro: '1 struttura · tutti i servizi', concessaDa: 'Titolare del partner',
    scadenza: '2026-11-30', stato: 'attiva', permessi: ['prenotazione', 'calendario', 'catalogo'] },
  { id: 'd11', partnerId: 'p11', nome: 'Attivazione assistita', tipo: 'Per conto del partner', perimetro: '1 struttura · configurazione, senza dati personali', concessaDa: 'Titolare del partner',
    scadenza: null, stato: 'attiva', permessi: ['calendario', 'catalogo'] },
];

// Tappe dell'attivazione assistita di Circuito Demo 11 (D2, tavola 07)
export const TAPPE = [
  ['Accordo in vigore', 'Direzione', 'Accordo registrato e valido', 'Tutto', true, 'done', ''],
  ['Pacchetti autorizzati', 'Direzione', 'Almeno un pacchetto autorizzato', 'Tutto', true, 'done', ''],
  ['Responsabile attivo', 'Responsabile partner', 'Primo accesso con autenticazione rafforzata', '4–12', false, 'done', ''],
  ['Delega di attivazione', 'Responsabile partner', 'Delega approvata oppure rifiutata', 'Nessuna', false, 'done', 'Delega approvata'],
  ['Struttura completa', 'Partner o KeiPRO con delega', 'Campi obbligatori completi', '6–7', false, 'done', ''],
  ['Calendario e risorse', 'Partner', 'Blocchi, capacità e limiti di sicurezza impostati', '7, 11', false, 'done', ''],
  ['Catalogo', 'Partner', 'Servizi e condizioni economiche correttamente configurati', '8', false, 'run', '1 servizio con prezzo mancante: non è gratuito né su richiesta'],
  ['Prima pubblicazione', 'Amministratore', 'Revisione umana superata', '11–12', true, 'todo', 'Attende la tappa 7'],
  ['Operatori e ruoli', 'Responsabile partner', 'Personale autorizzato con credenziali personali, quando necessario', 'Nessuna', false, 'na', 'Motivo: nessun operatore oltre al responsabile (dato dimostrativo)'],
  ['Comunicazioni di servizio', 'Direzione', 'Modelli, condizioni privacy e autorizzazione della fase prevista', '11', true, 'todo', ''],
  ['Prova completa', 'Partner e KeiPRO', 'Flussi applicabili collaudati con successo', '12', false, 'todo', 'Ambiente controllato, senza clienti reali'],
  ['Apertura pubblica', 'Direzione', 'Indirizzi, QR e condizioni di apertura verificati', 'Nessuna', true, 'block', 'Indirizzi e QR dipendono dalla decisione B, aperta'],
].map((r, i) => ({ n: i + 1, nome: r[0], chi: r[1], condizione: r[2], blocca: r[3], umana: r[4], stato: r[5], perche: r[6] }));

// Voci che alimentano la Home della Direzione (§5.4). sez = sezione competente.
export const VOCI_HOME = [
  { id: 'v1', fascia: 'dec', st: 'dec', sez: 'catalogo', tag: 'Prima pubblicazione', sogg: 'Circuito Demo 04 · Catalogo', titolo: 'Servizio «Noleggio · 2 turni»',
    perche: 'La prima pubblicazione richiede la revisione umana prima dell’apertura online.', quando: 'Oggi', azione: 'Rivedi il servizio', urgente: true, partnerId: 'p04' },
  { id: 'v2', fascia: 'dec', st: 'dec', sez: 'partner', tag: 'Delega', sogg: 'Circuito Demo 07 · Deleghe', titolo: 'Delega «Assistenza tecnica» in scadenza',
    perche: 'Dopo la scadenza KeiPRO non può intervenire per conto del partner. Lo storico resta.', quando: 'Entro il 30/11', azione: 'Apri il partner', partnerId: 'p07' },
  { id: 'v3', fascia: 'dec', st: 'dec', sez: 'partner', tag: 'Attivazione · tappa 7 di 12', sogg: 'Circuito Demo 11', titolo: 'Passaggio alla fase 1 delle comunicazioni di servizio',
    perche: 'Le verifiche della tappa 7 sono superate. Senza il passaggio i clienti non ricevono le conferme.', quando: 'Entro il 2/12', azione: 'Apri il partner', partnerId: 'p11' },
  { id: 'v4', fascia: 'dec', st: 'dec', sez: 'economia', tag: 'Soglia 2 di 5', sogg: 'Economia · Budget', titolo: 'Budget comunicazioni a livello «attenzione»',
    perche: 'La spesa per i messaggi ha superato il livello informativo. Il limite assoluto non si supera mai in automatico.', quando: 'Entro venerdì', azione: 'Apri le soglie' },
  { id: 'v5', fascia: 'dec', st: 'dec', sez: 'conformita', tag: 'Richiesta di un interessato', sogg: 'Conformità', titolo: 'Richiesta di accesso vicina alla scadenza',
    perche: 'Va eseguita entro i termini e documentata con le evidenze. Nessun dato personale qui.', quando: '6 giorni', azione: 'Apri la richiesta' },
  { id: 'r1', fascia: 'risk', st: 'warn', sez: 'comunicazioni', tag: 'Sopra soglia di errore', sogg: 'Circuito Demo 03 · WhatsApp', titolo: 'Invii con esito sconosciuto',
    perche: 'Nelle ultime 24 ore una parte delle conferme potrebbe non essere arrivata ai clienti.', quando: 'Oggi', azione: 'Apri Comunicazioni', urgente: true, partnerId: 'p03' },
  { id: 'r2', fascia: 'risk', st: 'warn', sez: 'partner', tag: 'Partner con anomalie', sogg: 'Circuito Demo 06', titolo: 'Giornata non chiusa da 3 giorni',
    perche: 'Prenotato, erogato e incassato dichiarato restano provvisori finché la giornata non è chiusa.', quando: 'Entro domani', azione: 'Apri il partner', partnerId: 'p06' },
];
export const VOCE_P0 = { id: 'r0', fascia: 'risk', st: 'stop', sez: 'operativita', tag: 'P0 · Fermo', sogg: 'Circuito Demo 08 · Prenotazioni', titolo: 'Prenotazioni online non raggiungibili da 25 minuti',
  perche: 'Incidente in contenimento. Gli impegni esistenti restano gestibili dal partner.', quando: 'Adesso', azione: 'Apri l’incidente', urgente: true, partnerId: 'p08', incidente: 'INC-DEMO-0' };

export const INCIDENTI = [
  { id: 'INC-DEMO-1', p: 'P2', partnerId: 'p03', titolo: 'Conferme WhatsApp con esito sconosciuto', fase: 'Contenimento', causa: 'Ipotizzata: fornitore di invio', st: 'warn' },
  { id: 'INC-DEMO-2', p: 'P3', partnerId: 'p09', titolo: 'Ritardo nell’aggiornamento della disponibilità', fase: 'Risoluzione tecnica', causa: 'Confermata: indice mancante', st: 'dec' },
];
export const ASSISTENZA = [
  { id: 'AS-DEMO-1', livello: 2, partnerId: 'p11', titolo: 'Configurazione del catalogo durante l’attivazione', stato: 'Aperta' },
  { id: 'AS-DEMO-2', livello: 1, partnerId: 'p05', titolo: '«Segnala a KeiPRO»: date dell’accordo mancanti', stato: 'Aperta' },
  { id: 'AS-DEMO-3', livello: 0, partnerId: 'p02', titolo: 'Come chiudere la giornata (guida)', stato: 'Risolta con la guida' },
];
export const SERVIZI_DA_APPROVARE = [
  { id: 'SV-DEMO-1', partnerId: 'p04', nome: 'Noleggio · 2 turni', modello: 'Noleggio a turni', controlli: 'Nessuna anomalia', prima: true },
  { id: 'SV-DEMO-2', partnerId: 'p11', nome: 'Prove libere 10 min', modello: 'Prove libere', controlli: 'Prezzo mancante: non è gratuito né su richiesta', prima: true },
];
export const TASSONOMIA = [
  { cerchio: 'Primo cerchio', voci: ['Noleggio kart', 'Prove libere', 'Corsi e scuola'] },
  { cerchio: 'Secondo cerchio', voci: ['Eventi e gare', 'Feste e gruppi'] },
  { cerchio: 'Terzo cerchio', voci: [], nota: 'Dipende dalla decisione E, aperta' },
];

// ---------- Gestionale del partner (0.2): sedi, catalogo kart e moto, prenotazioni generate dal motore (dati/sedi.js)
export const GESTIONALE = {
  p01: gestionaleDemo('p01', 'Circuito Demo 01', '2026-09-02', { seconda: true }),
  p02: gestionaleDemo('p02', 'Circuito Demo 02', '2026-09-02', { scala: 0.7, mini: false }),
  p07: gestionaleDemo('p07', 'Circuito Demo 07', '2026-09-02', { scala: 0.6, mini: false }),
  p11: gestionaleDemo('p11', 'Circuito Demo 11', null, { inAttivazione: true, mini: false }),
  p13: gestionaleDemo('p13', 'Circuito Internazionale di Triscina', '2026-09-02', { scala: 0.6, mini: false }),
};
// Portale (macrofase 11): extra, attrezzature, tracciati, classifiche e recensioni verificate sulle stesse sedi
Object.values(GESTIONALE).forEach((g, i) => g.sedi.forEach((s, k) => arricchisci(s, 31 + i * 7 + k)));

// ---------- Profili dimostrativi (accesso simulato: nel prodotto arrivano dal server)
export const PROFILI = [
  { id: 'dir', nome: 'Direzione', descr: 'Salvo · Direzione e Amministratore: tutto KeiPaddock, l’unico che approva prezzi e post.', interno: 'dir', membri: [] },
  { id: 'adm', nome: 'Amministratore', descr: 'Gestione della piattaforma: propone prezzi e rimanda post, non li approva.', interno: 'adm', membri: [] },
  { id: 'ass', nome: 'Assistenza', descr: 'Sola lettura, senza soldi, prezzi, squadra e Conformità, senza dati personali (D4).', interno: 'ass', membri: [] },
  { id: 'tec', nome: 'Tecnico', descr: 'Solo incidenti e stato tecnico, senza Catalogo, persone, soldi e social (D4).', interno: 'tec', membri: [] },
  { id: 'com', nome: 'Commerciale', descr: 'Reparto 4: piste e partner, programma, prezzi in lettura, QR e roll-up. Niente soldi né approvazioni.', interno: 'com', membri: [] },
  { id: 'mkt', nome: 'Marketing', descr: 'Reparto 2: piloti, messaggi, social, sito, avvisi e grafica. Niente soldi né approvazioni.', interno: 'mkt', membri: [] },
  { id: 'tit01', nome: 'Titolare · Circuito Demo 01', descr: 'Gestionale del proprio circuito: vede solo Circuito Demo 01.', interno: null, membri: [{ partnerId: 'p01', ruolo: 'titolare', permessi: [] }] },
  { id: 'op01', nome: 'Operatore · Circuito Demo 01', descr: 'Lavoro quotidiano con il permesso aggiuntivo «riapertura».', interno: null, membri: [{ partnerId: 'p01', ruolo: 'operatore', permessi: ['riapertura'] }] },
  { id: 'tit02', nome: 'Titolare · Circuito Demo 02', descr: 'Un altro partner: non vede nulla di Circuito Demo 01.', interno: null, membri: [{ partnerId: 'p02', ruolo: 'titolare', permessi: [] }] },
  { id: 'tittri', nome: 'Titolare · Triscina (demo)', descr: 'Gestore del circuito di Triscina nella demo: conferme, attrezzature, chiusura della giornata.', interno: null, membri: [{ partnerId: 'p13', ruolo: 'titolare', permessi: [] }] },
  { id: 'titper', nome: 'Titolare · Pergusa (demo)', descr: 'Manager completo di Pergusa, dati dimostrativi.', interno: null, membri: [{ partnerId: 'p14', ruolo: 'titolare', permessi: [] }] },
  { id: 'xyz', nome: 'Ruolo non riconosciuto', descr: 'Prova del rifiuto predefinito: nessuna sezione, nessun dato.', interno: 'xyz', membri: [] },
];
