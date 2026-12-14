// SCOUT-01 · modello dell'«Accordo Scout – Segnalazione di clienti a KeiPRO» (KP-ACC-2026, Rev. 0, documento Google
// 1_Frd-qDH0WDzqI5qwzkBC9CiFgX-FQuOmclZWemHwLI). Il testo delle clausole è quello del documento e non si cambia qui: lo decide
// la Direzione. Si riempiono solo le parti tra parentesi quadre con i dati dello Scout e con le condizioni degli Scout
// (termini e foro), versionate nel database; finché un termine non è deciso resta la proposta tra parentesi, come nel modello.
// La stampa usa lo stesso motore del Contratto Paddocker (contratto-pdf.js) con lo stile «scout» (GRA-SCOUT-01).
import { partitaIvaValida, codiceFiscaleValido, emailValida, telefonoValido, dataIt, codiceContratto } from './contratto-paddocker.js';

export { dataIt, codiceContratto };

/** SCOUT-LINK-01 (Salvo, 14/12/2026): link personale dello Scout, con il Codice Scout. Stesso formato di keipaddock._scout_link();
 *  l'accordo usa quello salvato nei suoi dati al momento della bozza (dati.link_scout). */
export const linkScout = (codice) => (codice ? 'https://keipaddock.com/?scout=' + encodeURIComponent(codice) : '');

/** Termini tra parentesi del modello: [chiave, articolo, cosa, unità, proposta del modello]. */
export const TERMINI = [
  ['attribuzione_mesi', 'Art. 5.1', 'Mesi entro cui il Cliente segnalato sottoscrive', 'mesi', '[6]'],
  ['conferma_giorni', 'Art. 5.2', 'Giorni lavorativi per dire allo Scout se il Cliente è già noto', 'giorni', '[X]'],
  ['preavviso_giorni', 'Art. 6.5', 'Preavviso per cambiare le commissioni', 'giorni', '[60]'],
  ['riepilogo_giorno', 'Art. 8.2', 'Giorno del mese entro cui esce il riepilogo', 'giorno', '[10]'],
  ['contestazioni_giorni', 'Art. 8.3', 'Giorni per contestare il riepilogo', 'giorni', '[X]'],
  ['riservatezza_anni', 'Art. 12.3', 'Anni di riservatezza dopo la cessazione', 'anni', '[2]'],
  ['coda_mesi', 'Art. 15.3', 'Mesi di commissioni dell\'art. 6.1 dopo la cessazione', 'mesi', '[12]'],
  ['premio_mesi', 'Art. 15.3', 'Mesi dopo la cessazione entro cui il premio è ancora dovuto', 'mesi', '[12]'],
];
/** Punti aperti del modello: [n, punto, chi decide]. */
export const PUNTI = [
  [1, 'Inquadramento fiscale e previdenziale dello Scout: procacciatore occasionale o continuativo, rischio Enasarco, ritenuta d\'acconto, Scout senza P.IVA (art. 2)', 'Commercialista (dott. Tripi)'],
  [2, 'Definizione di «Netto incassato» (art. 1.4)', 'Commercialista'],
  [3, 'Termini [X]: conferma della segnalazione, contestazioni, durata della segnalazione, riservatezza, commissioni dopo la cessazione', 'Salvo'],
  [4, 'Ruolo privacy dello Scout (art. 13)', 'Legale'],
  [5, 'Foro competente (art. 19)', 'Salvo · legale'],
  [6, 'Modulo o canale di segnalazione e Codice Scout nel gestionale (artt. 3 e 5)', 'Salvo · Sviluppo'],
  [7, 'Primi Scout in prova: Motorsport Champions (Dario) e un riferimento Italcorse nel Lazio, con queste condizioni', 'Salvo'],
  [8, 'REA e PEC di KeiPRO', 'Salvo'],
];
export const FORME = { ditta: 'Ditta individuale', societa: 'Società', persona: 'Persona fisica senza P.IVA' };
export const STATI_SCOUT = ['In prova', 'Attivo', 'Sospeso', 'Cessato'];
export const STATI_ACCORDO = { Bozza: 'Bozza', Approvato: 'Approvato da Salvo', 'Per la firma': 'Per la firma' };

/** Condizioni degli Scout della versione 0 (null = ancora tra parentesi nel modello). */
/** LISTINI-01 (Salvo 14/12/2026): commissioni e premio nelle condizioni, modificabili in Listini › Scout. Valori del Programma Scout 2027. */
export const COMMISSIONI_BASE = () => ({ pista: 15, qr: 20, pro: 20, team: 20, factory: 20, broadcast: 20, professionisti: 20, premio: 250, premio_abbonati: 50, premio_attivi_mesi: 2 });
export const PERCENTUALI = ['pista', 'qr', 'pro', 'team', 'factory', 'broadcast', 'professionisti'];
export const VOCI_COMMISSIONI = [['pista', 'Canone e quote della pista portata', '%'], ['qr', 'Abbonamenti e pass dal QR della pista portata', '%'],
  ['pro', 'KartLab Pro venduto con il codice Scout', '%'], ['team', 'Team', '%'], ['factory', 'Factory', '%'], ['broadcast', 'KLP Broadcast per campionati ed eventi', '%'],
  ['professionisti', 'Professionisti su KeiPaddock', '%'], ['premio', 'Premio di risultato', '€ una volta per pista'], ['premio_abbonati', 'Abbonati Rental paganti per il premio', 'abbonati'],
  ['premio_attivi_mesi', 'Attivi da almeno', 'mesi']];
/** PREZZI-SARTORIALI-01: condizioni con le commissioni scelte per questo accordo (null = quelle di Listini › Scout). */
export const condizioniDi = (cond, commissioni, termini) => {
  if (!cond) return cond;
  let c = commissioni ? { ...cond, commissioni: { ...COMMISSIONI_BASE(), ...(cond.commissioni || {}), ...commissioni } } : cond;
  // CONTRATTI-ALLINEATI-01: termini scritti nel singolo accordo (null = quelli delle condizioni)
  if (termini) c = { ...c, termini: { ...termini } };
  return c;
};
/** Controllo dei termini di un accordo, stesse regole di keipaddock._scout_termini_accordo. Restituisce il messaggio o null. */
export function erroreTermini(t) {
  for (const [k, dove] of TERMINI) {
    const x = t ? t[k] : undefined;
    if (x === null) continue;
    if (typeof x !== 'number' || !Number.isInteger(x) || x < 1 || x > 3650 || (k === 'riepilogo_giorno' && x > 28)) return dove + ': numero intero da 1 a ' + (k === 'riepilogo_giorno' ? 28 : 3650);
  }
  return null;
}
/** Controllo delle commissioni di un accordo, stesse regole di Listini › Scout. Restituisce il messaggio o null. */
export function erroreCommissioni(v) {
  for (const [k] of VOCI_COMMISSIONI) {
    const x = v && v[k];
    if (typeof x !== 'number' || !(x > 0)) return 'Valore non valido: ' + k;
    if (PERCENTUALI.includes(k) && x >= 100) return 'Percentuale sotto il 100%: ' + k;
    if ((k === 'premio_abbonati' || k === 'premio_attivi_mesi') && !Number.isInteger(x)) return 'Numero intero: ' + k;
  }
  return null;
}
export const condizioniBase = () => ({ termini: Object.fromEntries(TERMINI.map(([k]) => [k, null])), foro: null, punti: PUNTI.map(([n]) => ({ n, chiuso: false })), commissioni: COMMISSIONI_BASE() });
export const condizioniComplete = (c) => !!c && TERMINI.every(([k]) => c.termini && c.termini[k] != null) && !!(c.foro && String(c.foro).trim())
  && (c.punti || []).every(p => p.chiuso);

// ───────── Dati dello Scout (stesse regole di keipaddock._scout_dati)
const pulito = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
/** IBAN italiano o europeo con il controllo mod 97. */
export function ibanValido(v) {
  const s = String(v || '').replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(s) || (s.startsWith('IT') && s.length !== 27)) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
  let m = 0; for (const ch of r) m = (m * 10 + +ch) % 97;
  return m === 1;
}
/** Controlla e normalizza la scheda dello Scout. Campi vuoti ammessi (restano [_____] nell'accordo), formati sbagliati no. */
export function controllaScout(q) {
  const e = {}, d = {};
  for (const k of ['nome', 'sede', 'rappresentante', 'carica', 'zona']) d[k] = pulito(q[k]).slice(0, 160);
  d.forma = q.forma in FORME ? q.forma : '';
  d.piva = pulito(q.piva).toUpperCase().replace(/\s/g, '').replace(/^IT/, '');
  d.cf = pulito(q.cf).toUpperCase().replace(/\s/g, '');
  d.pec = pulito(q.pec).toLowerCase(); d.email = pulito(q.email).toLowerCase(); d.telefono = pulito(q.telefono);
  d.iban = pulito(q.iban).toUpperCase().replace(/\s/g, '');
  d.inizio_prova = String(q.inizio_prova || '').slice(0, 10);
  if (!d.nome) e.nome = 'Scrivi il nome e cognome o la ragione sociale';
  if (!d.forma) e.forma = 'Scegli la forma';
  if (d.forma === 'persona' && d.piva) e.piva = 'Una persona senza P.IVA non ha partita IVA';
  if (d.piva && !partitaIvaValida(d.piva)) e.piva = 'Partita IVA non valida';
  if (d.cf && !codiceFiscaleValido(d.cf)) e.cf = 'Codice fiscale non valido';
  if (d.pec && !emailValida(d.pec)) e.pec = 'PEC non valida';
  if (d.email && !emailValida(d.email)) e.email = 'Email non valida';
  if (d.telefono && !telefonoValido(d.telefono)) e.telefono = 'Telefono non valido';
  if (d.iban && !ibanValido(d.iban)) e.iban = 'IBAN non valido';
  // Salvo 14/12: indirizzo completo (via, numero, CAP, comune), non solo il comune
  if (d.sede && !/\b\d{5}\b/.test(d.sede)) e.sede = 'Scrivi l\'indirizzo completo: via e numero civico, CAP e comune';
  if (d.inizio_prova && (!/^\d{4}-\d{2}-\d{2}$/.test(d.inizio_prova) || isNaN(new Date(d.inizio_prova + 'T12:00:00Z')))) e.inizio_prova = 'Data non valida';
  if (d.forma !== 'societa') { d.rappresentante = ''; d.carica = ''; }
  return { ok: !Object.keys(e).length, errori: e, dati: d };
}
/** Dati che servono per approvare l'accordo (tutte le parti tra parentesi riempite). */
export function datiMancanti(d) {
  const m = [];
  if (!d) return ['Scheda dello Scout'];
  if (!d.nome) m.push('Nome'); if (!d.forma) m.push('Forma');
  if (d.forma === 'persona' ? !d.cf : !(d.piva && d.cf)) m.push(d.forma === 'persona' ? 'Codice fiscale' : 'P.IVA e C.F.');
  if (!d.sede) m.push('Sede o residenza');
  if (d.forma === 'societa' && !(d.rappresentante && d.carica)) m.push('Legale rappresentante');
  if (!d.email && !d.pec) m.push('PEC o email'); if (!d.telefono) m.push('Telefono');
  if (!d.codice_scout) m.push('Codice Scout'); if (!d.zona) m.push('Zona'); if (!d.iban) m.push('IBAN'); if (!d.inizio_prova) m.push('Data di inizio della prova');
  return m;
}
export const approvabile = (k) => condizioniComplete(k.condizioni) && !datiMancanti(k.dati).length && !!(k.keipro && k.keipro.rea && k.keipro.pec);

// ───────── Composizione: scheda dello Scout + condizioni → blocchi del documento (stesso formato del Contratto Paddocker)
/**
 * @param {object} x { dati (scheda dello Scout con codice_scout, o null per il modello vuoto), cond (condizioni Scout),
 *                     keipro { rea, pec }, codice, revisione, data (ISO), stato: 'Bozza'|'Approvato'|'Per la firma', approvato_il }
 */
export function componi(x) {
  const c = x.cond || condizioniBase(), d = x.dati || {}, kp = x.keipro || {};
  const V = (v, seg) => (v === null || v === undefined || v === '' ? seg : String(v));
  const N = (k, seg) => V((c.termini || {})[k], seg);
  const aperto = (n) => !((c.punti || []).find(p => p.n === n) || {}).chiuso;
  const foro = V(c.foro, '[da confermare]');
  const C = { ...COMMISSIONI_BASE(), ...(c.commissioni || {}) }, pc = (v) => String(v).replace('.', ',') + '%', eu = (v) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const codice = x.codice || 'KP-ACC-' + String(x.data || '').slice(0, 4) + '-[da assegnare]';
  const soc = d.forma === 'societa', pers = d.forma === 'persona';
  const nome = V(d.nome, '[nome o ragione sociale dello Scout]'), nomeT = V(d.nome, '[Nome e cognome o ragione sociale dello Scout]');
  const cfPiva = pers ? (d.cf ? 'C.F. ' + d.cf : null) : (!d.piva ? null : (d.cf && d.cf !== d.piva ? 'C.F. ' + d.cf + ' e P.IVA ' + d.piva : 'C.F. e P.IVA ' + d.piva));
  const pivaCf = pers ? (d.cf ? 'C.F. ' + d.cf : null) : (!d.piva ? null : 'P.IVA ' + d.piva + (d.cf && d.cf !== d.piva ? ' · C.F. ' + d.cf : ''));
  const contatti = [d.pec, d.email, d.telefono].filter(Boolean).join(' · ');
  const firmatario = soc ? d.rappresentante : d.nome;
  const statoRiga = x.stato === 'Bozza' ? 'Bozza · non inviare · firma in Direzione dopo l\'ok di Salvo'
    : x.stato === 'Approvato' ? 'Approvato da Salvo' + (x.approvato_il ? ' il ' + dataIt(x.approvato_il) : '') + ' · firma in Direzione'
    : 'Per la firma in Direzione';
  const aperti = PUNTI.filter(([n]) => aperto(n));
  const conPunti = x.stato === 'Bozza' && aperti.length > 0;
  const P = (t) => ({ k: 'p', t });
  const Q = (t) => ({ k: 'p', t, liv: 0 });   // elenchi delle premesse: lettera al margine
  const NOTA = (t) => ({ k: 'nota', t });
  const B = [
    { k: 'occhiello', t: '— Accordo di collaborazione · Modello unico per gli Scout' },
    { k: 'titolo', t: 'Accordo Scout – Segnalazione di clienti a KeiPRO' },
    { k: 'sotto', t: 'tra KeiPRO S.r.l.s. e ' + nome },
    { k: 'fascia', celle: [['Codice', codice], ['Revisione', x.revisione + ' · ' + dataIt(x.data)], ['Stato', statoRiga], ['Pagine', '{PAGINE}'], ['Allegati', 'A · Commissioni e premio']] },
    { k: 'sez', t: '— Tabella delle variabili (da compilare per ogni Scout)' },
    { k: 'tab', col: [160, 170, 151.9], testa: true, righe: [
      ['Campo', 'Valore', 'Note'],
      ['Nome e cognome o ragione sociale dello Scout', V(d.nome, '[_____]'), ''],
      ['Forma', d.forma ? FORME[d.forma] : '[ditta individuale / società / persona fisica senza P.IVA]', aperto(1) ? 'Da verificare con il commercialista (Punti aperti)' : ''],
      ['P.IVA e C.F.', V(pivaCf, '[_____]'), ''],
      ['Sede o residenza', V(d.sede, '[_____]'), ''],
      ['Legale rappresentante', soc ? (d.rappresentante && d.carica ? d.rappresentante + ' · ' + d.carica : '[nome e cognome · carica]') : x.dati ? '—' : '[nome e cognome · carica]', 'Solo per le società'],
      ['PEC · email · telefono', V(contatti, '[_____]'), 'Indirizzo per le comunicazioni dell\'art. 17'],
      ['Codice Scout', V(d.codice_scout, '[_____]'), 'Assegnato da KeiPRO · art. 1.3 e 5'],
      ['Link personale dello Scout', V(d.link_scout || linkScout(d.codice_scout), 'https://keipaddock.com/?scout=[_____]'), 'Contiene il Codice Scout · art. 1.3'],
      ['Zona di lavoro indicativa', V(d.zona, '[_____]'), 'Non esclusiva · art. 10'],
      ['IBAN per il pagamento delle commissioni', V(d.iban, '[_____]'), 'Art. 8'],
      ['Data di inizio del periodo di prova', d.inizio_prova ? dataIt(d.inizio_prova) : '[GG/MM/AAAA]', 'Art. 15'],
      ['Foro competente', foro, 'Art. 19']] },
    { k: 'pagina', salto: true },   // come nel documento Google: le parti vanno a pagina nuova con lo spazio dell'occhiello
    { k: 'occhiello', t: '— Le parti' },
    { k: 'parti', box: [
      { nome: 'KeiPRO S.r.l.s.', righe: ['Sede legale in Piazza Bellipanni 32, 90015 Cefalù (PA)', 'C.F. e P.IVA 07464540827 · REA ' + V(kp.rea, 'PA-[_____]'), 'PEC ' + V(kp.pec, '[_____]'), 'in persona del socio unico e amministratore unico Salvatore Patinella'], seguito: 'di seguito «KeiPRO»' },
      { nome: nomeT, righe: ['Sede o residenza in ' + V(d.sede, '[indirizzo]'), V(cfPiva, 'C.F. e P.IVA [_____]'), d.pec ? 'PEC ' + d.pec : d.email ? 'Email ' + d.email : 'PEC [_____]',
        ...(soc || !x.dati ? ['in persona di ' + (soc && d.rappresentante ? d.rappresentante + (d.carica ? ', ' + d.carica : '') : '[nome e cognome]')] : [])], seguito: 'di seguito lo «Scout»' }] },
    P('KeiPRO e lo Scout sono di seguito indicati singolarmente come «Parte» e congiuntamente come «Parti».'),
    { k: 'occhiello', t: '— Premesse' },
    Q("a) KeiPRO sviluppa e gestisce un ecosistema di servizi per il karting: KeiPaddock (portale keipaddock.com e gestionale KeiPaddock Manager per le piste), KLP Broadcast, KartLab Rental, KartLab Pro, Team, Factory e i servizi per i professionisti su KeiPaddock."),
    Q("b) Gli abbonamenti KartLab Rental nascono dalle piste dove KeiPRO è presente con i propri QR e materiali: per questo KeiPRO cerca persone che conoscono le piste e possono presentarle a KeiPRO."),
    Q("c) Lo Scout conosce il mondo del karting e intende segnalare a KeiPRO piste e altri clienti, alle condizioni che seguono."),
    Q("d) Le commissioni dello Scout sono quelle indicate nell'Allegato A del presente Accordo."),
    Q("e) Le premesse e l'allegato sono parte integrante dell'Accordo."),
    { k: 'art', t: "Art. 1 · Definizioni" },
    P("1.1 Cliente: la pista (Paddocker) o la persona, il team o l'impresa che sottoscrive un servizio di KeiPRO a seguito della segnalazione dello Scout, attribuito allo Scout secondo l'art. 5."),
    P("1.2 Pista portata: la pista che sottoscrive il Contratto Paddocker di KeiPRO ed è attribuita allo Scout."),
    P("1.3 Codice Scout: il codice personale assegnato da KeiPRO allo Scout, con cui sono tracciati i Clienti, i QR delle Piste portate e gli acquisti fatti con il codice. Link personale: l'indirizzo keipaddock.com assegnato da KeiPRO allo Scout, che contiene il Codice Scout; gli acquisti fatti partendo dal Link personale valgono come acquisti fatti con il Codice Scout. Codice Scout e Link personale sono indicati nella Tabella delle variabili."),
    P("1.4 Netto incassato: l'importo effettivamente incassato da KeiPRO dal Cliente, al netto di IVA, commissioni di pagamento (Stripe, App Store, Google Play), rimborsi, storni, sconti legati al codice e importi riconosciuti alla pista dal suo Contratto Paddocker (abbonamenti nati dal QR e quota sui pass 24 ore)."),
    P("1.5 Prodotti: canone KeiPaddock (piani Paddock e Paddock Live), quota sulle prenotazioni KeiPaddock, abbonamenti e pass KartLab Rental, abbonamenti KartLab Pro, Team, Factory, KLP Broadcast per campionati ed eventi, piani per i professionisti su KeiPaddock."),
    P("1.6 Data di firma della pista: la data in cui la Pista portata firma il Contratto Paddocker."),
    { k: 'art', t: "Art. 2 · Oggetto" },
    P("2.1 Lo Scout segnala a KeiPRO, in modo occasionale e senza vincolo di orario, piste e altri potenziali Clienti, e collabora alla loro attivazione secondo l'art. 3. KeiPRO riconosce allo Scout le commissioni e il premio degli artt. 6 e 7."),
    P("2.2 Lo Scout opera in piena autonomia, senza vincolo di subordinazione, senza obbligo di risultato minimo e senza rappresentanza: non può concludere contratti, incassare somme o assumere impegni in nome o per conto di KeiPRO."),
    P("2.3 L'Accordo non costituisce contratto di agenzia, lavoro subordinato, società o associazione tra le Parti."),
    ...(aperto(1) ? [NOTA("Da verificare con il commercialista · Inquadramento dello Scout (procacciatore d'affari occasionale o continuativo), rischio di riqualificazione come agente e obblighi Enasarco, ritenuta d'acconto sulle provvigioni, Scout senza partita IVA.")] : []),
    { k: 'art', t: "Art. 3 · Attività dello Scout ◆" },
    P("3.1 Lo Scout si impegna a:"),
    P("a) segnalare a KeiPRO le piste e gli altri potenziali Clienti, prima di ogni contatto commerciale, tramite il modulo o il canale indicato da KeiPRO;"),
    P("b) presentare i Prodotti con correttezza, usando solo i materiali, i prezzi e le condizioni del listino ufficiale di KeiPRO;"),
    P("c) organizzare le dimostrazioni in pista, affiancato da KeiPRO almeno nelle prime;"),
    P("d) accompagnare la pista fino alla firma del Contratto Paddocker standard, che è firmato solo da KeiPRO in Direzione;"),
    P("e) seguire la posa di sagome, roll-up e QR nella Pista portata e verificare che il QR funzioni;"),
    P("f) restare il riferimento della Pista portata per l'assistenza di primo livello, inoltrando a KeiPRO ogni richiesta tecnica, commerciale o di reclamo;"),
    P("g) usare sempre il proprio Codice Scout."),
    P("3.2 Lo Scout non può: promettere prezzi, sconti, gratuità, esclusive, funzioni o tempi non previsti da KeiPRO per iscritto; firmare documenti per KeiPRO; incassare somme dai Clienti; fare pubblicità a pagamento, campagne, post o comunicati a nome di KeiPRO o dei suoi marchi senza consenso scritto; creare o far creare abbonamenti fittizi o non voluti dal Cliente."),
    P("3.3 Lo Scout non contatta direttamente piloti minorenni. Ogni attività che riguarda un minore passa da chi esercita la responsabilità genitoriale, le cui firme sono sempre necessarie."),
    { k: 'art', t: "Art. 4 · Impegni di KeiPRO" },
    P("4.1 KeiPRO fornisce allo Scout il Codice Scout, i materiali di presentazione, l'accesso alla dimostrazione dei Prodotti e il contratto standard Paddocker."),
    P("4.2 KeiPRO sostiene i costi di produzione dei materiali per la Pista portata (sagome, roll-up e QR) e li consegna alla pista."),
    P("4.3 KeiPRO affianca lo Scout nelle prime dimostrazioni in pista e mette a disposizione ogni mese il riepilogo dell'art. 8."),
    P("4.4 KeiPRO decide liberamente se concludere o no un contratto con il Cliente segnalato. Nessuna commissione è dovuta per segnalazioni che non si traducono in un Netto incassato."),
    { k: 'art', t: "Art. 5 · Attribuzione dei Clienti ◆" },
    P("5.1 Un Cliente è attribuito allo Scout se è stato segnalato per primo dallo Scout secondo l'art. 3.1 lett. a), se la segnalazione è stata confermata da KeiPRO e se il Cliente sottoscrive il servizio entro " + N('attribuzione_mesi', '[6]') + " mesi dalla conferma."),
    P("5.2 Non sono attribuiti allo Scout i Clienti già in contatto o in trattativa con KeiPRO, o già segnalati da un altro Scout, alla data della segnalazione. KeiPRO lo comunica allo Scout entro " + N('conferma_giorni', '[X]') + " giorni lavorativi dalla segnalazione."),
    P("5.3 Gli abbonamenti e i pass sono attribuiti alla Pista portata, e quindi allo Scout, quando il pilota usa il QR di quella pista prima dell'acquisto, con le stesse regole del Contratto Paddocker. Gli acquisti fatti con il Codice Scout sono attribuiti allo Scout."),
    P("5.4 Ogni Cliente è attribuito a un solo Scout. In caso di dubbio decide KeiPRO sulla base dei dati registrati nei propri sistemi."),
    { k: 'art', t: "Art. 6 · Commissioni" },
    P("6.1 Su canone e quote della Pista portata (canone KeiPaddock e quota sulle prenotazioni KeiPaddock): " + pc(C.pista) + " del Netto incassato, per tutta la durata dell'Accordo."),
    P("6.2 Sugli abbonamenti e sui pass KartLab Rental e KartLab Pro nati dal QR della Pista portata: " + pc(C.qr) + " del Netto incassato nei primi 12 mesi dalla Data di firma della pista."),
    ...(() => { const uguali = ['team', 'factory', 'broadcast', 'professionisti'].every(k => C[k] === C.pro), q = (k) => (uguali ? '' : pc(C[k]) + ', ');
      return [P("6.3 Sugli altri Prodotti venduti con il Codice Scout: " + (uguali ? pc(C.pro) + " del Netto incassato, per i periodi seguenti:" : "sul Netto incassato, le percentuali e i periodi seguenti:")),
        P("a) KartLab Pro venduto a un pilota: " + q('pro') + "primi 12 mesi dell'abbonato;"),
        P("b) Team: " + q('team') + "primi 12 mesi di canone;"),
        P("c) Factory: " + q('factory') + "primo anno;"),
        P("d) KLP Broadcast per campionati ed eventi: " + q('broadcast') + "primo contratto (prima stagione o primo evento); i rinnovi restano a KeiPRO;"),
        P("e) piani per i professionisti su KeiPaddock: " + q('professionisti') + "primi 12 mesi.")]; })(),
    P("6.4 Non generano commissione: i servizi extra di KeiPRO (video on-board), KartStore e KeiTiming. Per KeiTiming le Parti definiranno la commissione per iscritto quando il prodotto avrà un prezzo."),
    P("6.5 Le commissioni sono quelle dell'Allegato A del presente Accordo. KeiPRO può modificarle per il futuro con preavviso scritto di " + N('preavviso_giorni', '[60]') + " giorni; le modifiche non toccano i Clienti già attribuiti."),
    { k: 'art', t: "Art. 7 · Premio di risultato" },
    P("7.1 Per ogni Pista portata KeiPRO riconosce allo Scout un premio di " + eu(C.premio) + ", una sola volta, quando la pista raggiunge " + C.premio_abbonati + " abbonati KartLab Rental paganti attivi da almeno " + C.premio_attivi_mesi + " mesi e i relativi abbonamenti sono stati incassati da KeiPRO."),
    P("7.2 Non contano per il premio gli abbonamenti rimborsati, stornati, omaggio o attivati dallo Scout o da persone a lui collegate. Non è previsto alcun premio per la sola firma della pista."),
    { k: 'art', t: "Art. 8 · Base di calcolo, riepilogo e pagamento ◆" },
    P("8.1 Le commissioni si calcolano solo sul Netto incassato. Nessuna commissione è dovuta su importi non incassati, anche se fatturati."),
    P("8.2 Entro il " + N('riepilogo_giorno', '[10]') + " di ogni mese KeiPRO mette a disposizione dello Scout il riepilogo del mese precedente, con i Clienti attribuiti, il Netto incassato per Prodotto, le commissioni maturate e gli eventuali premi."),
    P("8.3 Lo Scout può contestare per iscritto singole voci entro " + N('contestazioni_giorni', '[X]') + " giorni dal ricevimento del riepilogo. Decorso il termine, il riepilogo si intende accettato."),
    // SCOUT-8.4 (Salvo 14/12 16:07): fattura con P.IVA, ricevuta con ritenuta d'acconto fino a 5.000 € l'anno senza
    P("8.4 Lo Scout con partita IVA emette fattura a KeiPRO sulla base del riepilogo. Lo Scout senza partita IVA emette ricevuta per prestazione occasionale, con ritenuta d'acconto del 20% trattenuta da KeiPRO, finché i compensi dell'anno solare non superano 5.000 €; oltre questa soglia lo Scout apre la partita IVA o le Parti concordano per iscritto un'altra forma. KeiPRO paga con bonifico entro il 15 del mese successivo al ricevimento."),
    P("8.5 Se un importo su cui è stata pagata una commissione viene poi rimborsato o stornato, KeiPRO compensa la commissione corrispondente con i pagamenti successivi."),
    { k: 'art', t: "Art. 9 · Spese" },
    P("9.1 Lo Scout non ha diritto a compensi fissi, rimborsi spese o anticipi. Viaggi, telefono e ogni altra spesa della sua attività restano a suo carico."),
    P("9.2 Gli oneri fiscali e previdenziali dello Scout restano a suo carico."),
    { k: 'art', t: "Art. 10 · Nessuna esclusiva" },
    P("10.1 L'Accordo non attribuisce allo Scout alcuna esclusiva di zona, di prodotto o di cliente. KeiPRO può avvalersi di altri Scout e contattare direttamente qualsiasi pista o cliente."),
    P("10.2 La zona indicata nella tabella delle variabili serve solo a organizzare il lavoro e non dà diritti."),
    P("10.3 Lo Scout informa KeiPRO per iscritto se promuove prodotti o servizi in concorrenza con i Prodotti."),
    { k: 'art', t: "Art. 11 · Marchi e materiali" },
    P("11.1 I marchi, i nomi e i loghi KeiPRO, KeiPaddock, KartLab Pro, KartLab Rental, KeiBox e gli altri segni di KeiPRO, i materiali e il software restano di esclusiva titolarità di KeiPRO."),
    P("11.2 KeiPRO concede allo Scout una licenza gratuita, non esclusiva e non trasferibile, limitata alla durata dell'Accordo, per usare i materiali forniti da KeiPRO al solo fine dell'attività dell'art. 3, senza modificarli e nel rispetto dello standard grafico di KeiPRO."),
    P("11.3 Alla cessazione dell'Accordo lo Scout smette di usare i materiali e i marchi di KeiPRO e restituisce o distrugge quelli in suo possesso."),
    { k: 'art', t: "Art. 12 · Riservatezza" },
    P("12.1 Lo Scout mantiene riservate le informazioni ricevute da KeiPRO, in particolare condizioni economiche, dati dei Clienti, dati delle prenotazioni, piani di sviluppo e informazioni tecniche, e le usa solo per l'Accordo."),
    P("12.2 KeiPaddock è in fase di preparazione: lo Scout ne parla solo a voce e nelle dimostrazioni, senza comunicazioni pubbliche, fino a comunicazione scritta di KeiPRO."),
    P("12.3 L'obbligo dura per tutto l'Accordo e per " + N('riservatezza_anni', '[2]') + " anni dopo la sua cessazione."),
    { k: 'art', t: "Art. 13 · Protezione dei dati personali" },
    P("13.1 Le Parti trattano i dati personali nel rispetto del Regolamento (UE) 2016/679 (GDPR) e del D.Lgs. 196/2003."),
    P("13.2 I dati dei Clienti e dei loro referenti raccolti dallo Scout per KeiPRO sono trattati da KeiPRO come titolare. Lo Scout li comunica a KeiPRO solo tramite i canali indicati, non li usa per altri fini e non li conserva oltre il necessario."),
    ...(aperto(4) ? [NOTA("Da verificare con legale · Ruolo privacy dello Scout (autorizzato o responsabile ex art. 28 GDPR) e informativa ai referenti dei Clienti segnalati.")] : []),
    { k: 'art', t: "Art. 14 · Responsabilità e manleva ◆" },
    P("14.1 Lo Scout risponde delle informazioni che dà ai Clienti e manleva KeiPRO da ogni pretesa derivante da promesse, dichiarazioni o comportamenti non autorizzati."),
    P("14.2 Fuori dai casi di dolo o colpa grave, la responsabilità di KeiPRO verso lo Scout non supera le commissioni pagate nei 12 mesi precedenti il fatto."),
    { k: 'art', t: "Art. 15 · Durata, prova e recesso ◆" },
    P("15.1 L'Accordo inizia con un periodo di prova di 6 mesi dalla data indicata nella tabella delle variabili. Alla fine della prova, salvo disdetta scritta, prosegue a tempo indeterminato."),
    P("15.2 Ciascuna Parte può recedere in qualsiasi momento con preavviso scritto di 30 giorni, inviato per PEC o email."),
    P("15.3 Alla cessazione per recesso le commissioni già maturate sui Clienti attribuiti si pagano fino alla loro scadenza naturale: per gli artt. 6.2 e 6.3 fino alla fine dei 12 mesi o del periodo previsto; per l'art. 6.1 per " + N('coda_mesi', '[12]') + " mesi dalla cessazione. Il premio dell'art. 7 è dovuto se la soglia è raggiunta entro " + N('premio_mesi', '[12]') + " mesi dalla cessazione."),
    { k: 'art', t: "Art. 16 · Clausola risolutiva espressa ◆" },
    P("16.1 Ai sensi dell'art. 1456 c.c., KeiPRO può risolvere l'Accordo con comunicazione scritta se lo Scout:"),
    P("a) promette prezzi, sconti, esclusive o condizioni non autorizzati (art. 3.2);"),
    P("b) crea o fa creare abbonamenti fittizi, o comunica dati falsi;"),
    P("c) incassa somme dai Clienti o firma per conto di KeiPRO;"),
    P("d) viola la riservatezza (art. 12) o l'uso dei marchi (art. 11)."),
    P("16.2 In caso di risoluzione non sono dovute commissioni e premi non ancora maturati, salvo il risarcimento del maggior danno."),
    { k: 'art', t: "Art. 17 · Comunicazioni e modifiche ◆" },
    P("17.1 Le comunicazioni si fanno per iscritto agli indirizzi della tabella delle variabili. Le comunicazioni operative si possono fare anche per email o messaggio."),
    P("17.2 Ogni modifica dell'Accordo è valida solo se fatta per iscritto, salvo quanto previsto dall'art. 6.5."),
    { k: 'art', t: "Art. 18 · Disposizioni generali" },
    P("18.1 Lo Scout non può cedere l'Accordo né farsi sostituire senza il consenso scritto di KeiPRO."),
    P("18.2 La nullità di una clausola non comporta la nullità dell'intero Accordo."),
    P("18.3 L'Accordo sostituisce ogni precedente intesa, proposta o condizione discussa tra le Parti sullo stesso oggetto, comprese esclusive di zona e premi alla firma."),
    { k: 'art', t: "Art. 19 · Legge applicabile e foro ◆" },
    P("19.1 L'Accordo è regolato dalla legge italiana."),
    P("19.2 Per ogni controversia è competente in via esclusiva il Foro di " + foro + "."),
    { k: 'pagina' }, { k: 'titoloAll', t: 'Firme', primo: true },
    P('Letto, confermato e sottoscritto. La data è quella in cui le Parti firmano davvero.'),
    { k: 'linee', sopra: ['Luogo', 'Data'], h: 39.6 },
    { k: 'firmatari', box: [{ ruolo: 'Per KeiPRO S.r.l.s.', nome: 'Salvatore Patinella', qualifica: 'Amministratore unico' },
      { ruolo: 'Lo Scout · ' + V(d.nome, '[nome o ragione sociale]'), nome: V(firmatario, '[nome e cognome]'), qualifica: soc ? V(d.carica, '[carica, se società]') : x.dati ? '' : '[carica, se società]' }] },
    { k: 'titoloAll', t: 'Approvazione specifica · artt. 1341 e 1342 c.c.' },
    P('Lo Scout dichiara di aver letto e di approvare in modo specifico le clausole seguenti, segnate con ◆ nel testo.'),
    { k: 'tab', col: [100, 381.9], testa: true, righe: [['Art.', 'Clausola'],
      ['3', 'Attività dello Scout e divieti (promesse, firme, incassi, abbonamenti fittizi)'],
      ['5', 'Attribuzione dei Clienti e decisione di KeiPRO in caso di dubbio'],
      ['8', 'Commissioni solo sull’incassato, termine per le contestazioni e compensazione degli storni'],
      ['14', 'Manleva e limitazione della responsabilità di KeiPRO'],
      ['15', 'Recesso e commissioni dopo la cessazione'],
      ['16', 'Clausola risolutiva espressa'],
      ['17', 'Forma scritta e modifiche delle commissioni'],
      ['19.2', 'Foro competente esclusivo']] },
    { k: 'linee', sopra: ['Per KeiPRO S.r.l.s. · Salvatore Patinella', 'Lo Scout · ' + V(firmatario, '[nome e cognome]')], h: 39.1, didascalia: 'Firma' },
    { k: 'pagina' }, { k: 'occhiello', t: '— Allegato A · Parte integrante dell\'Accordo' },
    { k: 'titoloAll', t: 'Commissioni e premio' },
    P('Percentuali sul Netto incassato da KeiPRO (art. 1.4) previste dal presente Accordo. Pagamento mensile, solo sull\'incassato.'),
    { k: 'tab', col: [160, 170, 151.9], testa: true, destra: [1], righe: [['Prodotto', 'Commissione', 'Per quanto tempo'],
      ['Canone KeiPaddock della Pista portata (Paddock 49 € · Paddock Live 99 € + IVA al mese)', pc(C.pista), 'Per tutta la durata dell\'Accordo'],
      ['Quota sulle prenotazioni KeiPaddock della Pista portata (15% · 10% Triscina)', pc(C.pista), 'Per tutta la durata dell\'Accordo'],
      ['Abbonamenti e pass KartLab Rental e KartLab Pro dal QR della Pista portata', pc(C.qr), 'Primi 12 mesi dalla firma della pista'],
      ['KartLab Pro venduto con il Codice Scout', pc(C.pro), 'Primi 12 mesi dell\'abbonato'],
      ['Team', pc(C.team), 'Primi 12 mesi'],
      ['Factory', pc(C.factory), 'Primo anno'],
      ['KLP Broadcast per campionati ed eventi', pc(C.broadcast), 'Primo contratto'],
      ['Professionisti su KeiPaddock', pc(C.professionisti), 'Primi 12 mesi'],
      ['Video on-board, KartStore, KeiTiming', '—', 'Nessuna commissione (KeiTiming da definire)'],
      ['Premio di risultato', eu(C.premio), 'Una volta per pista, a ' + C.premio_abbonati + ' abbonati Rental paganti attivi da ' + C.premio_attivi_mesi + ' mesi']] },
    { k: 'linee', sotto: ['Firma KeiPRO', 'Firma dello Scout'] },
  ];
  if (conPunti) {
    B.push({ k: 'pagina' }, { k: 'titoloAll', t: 'Punti aperti', primo: true },
      { k: 'tab', col: [30, 321.9, 130], testa: true, destra: [0], righe: [['#', 'Punto', 'Chi decide'], ...aperti.map(([n, t, chi]) => [String(n), t, chi])] },
      { k: 'corsivo', t: 'Il presente documento costituisce una bozza generica a scopo illustrativo. Si raccomanda la verifica da parte di un legale abilitato prima della firma.' });
  }
  B.push({ k: 'chiusa', t: 'KeiPRO S.r.l.s. · Cefalù (PA) · C.F. e P.IVA 07464540827 · Documento riservato' + (x.stato === 'Bozza' ? ' · Bozza non inviare' : '') });
  return {
    blocchi: B,
    stile: 'scout',
    nomeDoc: 'Accordo Scout',
    pista: V(d.nome, '[nome dello Scout]'),
    stato: x.stato === 'Bozza' ? 'Bozza' : x.stato === 'Approvato' ? 'Approvato' : 'Per la firma',
    rif: codice + ' · Rev. ' + x.revisione,
    piede: ['KeiPRO S.r.l.s. · Sede legale Piazza Bellipanni 32, 90015 Cefalù (PA) · Capitale sociale € 1.000,00 i.v.',
      'C.F. e P.IVA 07464540827 · REA ' + V(kp.rea, 'PA-[_____]') + ' · PEC ' + V(kp.pec, '[_____]'),
      'Riservato · ' + codice + ' · Rev. ' + x.revisione + ' · Sigle ______ ______'],
    filigrana: x.stato === 'Bozza' ? 'BOZZA' : null,
    titoloPdf: codice + ' · Accordo Scout – Segnalazione di clienti a KeiPRO · ' + (x.dati ? nome : 'Modello per gli Scout') + ' · Rev. ' + x.revisione + (x.stato === 'Bozza' ? ' (bozza)' : ''),
  };
}
