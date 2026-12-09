// KeiPaddock · gestionale interno dell'ecosistema KeiPRO (concept, 1/12/2026). DATI DIMOSTRATIVI.
// Numeri, nomi di piloti, circuiti, scout e post sono inventati. Le REGOLE riportano solo decisioni già prese
// (Documento ponte Rev. 13 e decisioni di Salvo del 30/11 e 1/12/2026); dove una cifra non è decisa resta null
// e si mostra «Non impostato»: un dato mancante non diventa mai zero. Nessun prezzo di listino è scritto qui.

export const OGGI_ECO = { data: '2026-11-29', etichetta: 'Domenica 29 novembre 2026', mese: 'novembre 2026' };

// ---------- Cruscotto: un riquadro per prodotto dell'ecosistema
export const PRODOTTI = [
  { id: 'klp', nome: 'KartLab Pro', dove: 'kartlabpro.com', numeri: [['Iscritti', 412], ['Abbonati Pro paganti', 64], ['In prova (14 giorni)', 23]],
    nota: '7 prove scadono entro mercoledì', st: 'warn' },
  { id: 'rental', nome: 'KartLab Pro Rental', dove: 'rental.kartlabpro.com', numeri: [['Circuiti con il QR', 3], ['Sessioni oggi', 118], ['Abbonamenti dal QR nel mese', 9]],
    nota: 'Collaudo reale a Triscina in preparazione', st: 'dec' },
  { id: 'ikerbs', nome: 'KeiPaddock', dove: 'ikerbs.com · «In arrivo»', numeri: [['Prenotazioni oggi', 37], ['Gare in calendario', 6], ['Iscritti alle gare', 88]],
    nota: 'Sito pubblico in «In arrivo»: numeri dal sito di collaudo', st: 'neu' },
  { id: 'keibox', nome: 'KeiBox e KeiBox Rental', dove: 'logger', numeri: [['Logger attivi', null], ['Sessioni registrate', null]],
    nota: 'In sviluppo: nessun dato ancora', st: 'neu' },
];

// ---------- Cose da fare su tutto l'ecosistema (ogni voce porta alla sezione che la risolve)
export const DA_FARE = [
  { id: 'f1', st: 'warn', titolo: 'Versamento quote gara al Circuito Aurora', perche: '3 gare del 6/12: 41 piloti paganti. Va versato entro il giorno della gara.', quando: 'entro sabato 5/12', sez: 'economia', azione: 'Apri i versamenti' },
  { id: 'f2', st: 'dec', titolo: 'Commissione al circuito sugli abbonamenti Rental dal QR', perche: 'Decisa la regola, manca la percentuale: le quote del mese non si possono calcolare.', quando: 'da decidere', sez: 'prezzi', azione: 'Apri i prezzi' },
  { id: 'f3', st: 'dec', titolo: '3 post della settimana da approvare', perche: 'KartLab Pro e Rental, Instagram e TikTok. Niente di KeiPaddock finché è «In arrivo».', quando: 'lunedì 30/11', sez: 'social', azione: 'Apri il piano' },
  { id: 'f4', st: 'dec', titolo: '2 videochiamate demo del Programma piste da fissare', perche: 'Contatti portati da Dario: Kartodromo Levante e Pista Maestrale.', quando: 'questa settimana', sez: 'persone', azione: 'Apri i circuiti' },
  { id: 'f5', st: 'warn', titolo: 'Quota di novembre a Motorsport Champions', perche: 'Abbonati attivi con il suo codice da contare a fine mese, poi il bonifico.', quando: 'entro il 10/12', sez: 'soldi', azione: 'Apri le quote' },
  { id: 'f6', st: 'neu', titolo: 'Posto di Assistenza clienti da coprire', perche: 'Oggi le richieste dei piloti arrivano tutte a Salvo.', quando: 'aperto', sez: 'squadra', azione: 'Apri la squadra' },
];

// ---------- Soldi · entrate del mese per fonte (euro, dimostrativi). daGirare: parte che non resta a KeiPRO.
export const ENTRATE = [
  { id: 'abb-klp', fonte: 'Abbonamenti KartLab Pro', chi: 'Piloti e team, con Stripe', incassato: 1856, daGirare: 96, regola: 'Da app o da KeiPaddock nessuna quota a nessuno; quota a Motorsport Champions e agli scout sui codici loro.' },
  { id: 'abb-rental', fonte: 'Abbonamenti KartLab Pro Rental', chi: 'Piloti dal QR in pista', incassato: 268, daGirare: null, regola: 'Commissione al circuito per gli abbonamenti fatti dal QR: percentuale da decidere.' },
  { id: 'quote-turni', fonte: 'Quote KeiPaddock sui turni', chi: 'Circuiti, a fine mese', incassato: 742, daGirare: 0, regola: 'Il pilota paga in pista. KeiPRO fattura al circuito la quota per pilota presentato: 10% sul prezzo senza IVA per i primi 10 circuiti, per 12 mesi.' },
  { id: 'gare', fonte: 'Quote d’iscrizione alle gare', chi: 'Piloti, online su KeiPaddock', incassato: 3960, daGirare: 3564, regola: 'Incassate per conto del circuito: alla pista la quota meno il 10% della quota senza IVA, più IVA sulla commissione.' },
  { id: 'servizi', fonte: 'Extra e servizi di partner esterni', chi: 'Piloti, online su KeiPaddock', incassato: 610, daGirare: 488, regola: 'Meccanici, coach, gomme: pagati a KeiPRO, poi il bonifico al partner.' },
  { id: 'buoni', fonte: 'Buoni regalo', chi: 'Chi regala, online', incassato: 450, daGirare: null, regola: 'Incassati da KeiPRO, riconciliati con il circuito quando il buono si usa.' },
  { id: 'canone', fonte: 'Canone del Programma piste', chi: 'Circuiti', incassato: null, daGirare: null, regola: 'Listino ancora in proposta: nessun canone in vigore.' },
];

// ---------- Soldi · abbonamenti alle app, per origine
export const ABBONAMENTI = {
  app: [
    { app: 'KartLab Pro', free: 325, prova: 23, pro: 64, disdette: 3 },
    { app: 'KartLab Pro Rental', free: 211, prova: null, pro: 9, disdette: 0 },
  ],
  origini: [
    { origine: 'App o sito, direttamente', n: 41, quota: 'Nessuna quota' },
    { origine: 'Da KeiPaddock', n: 6, quota: 'Nessuna quota' },
    { origine: 'QR in pista (Rental)', n: 9, quota: 'Commissione al circuito · percentuale da decidere' },
    { origine: 'Codice Motorsport Champions', n: 12, quota: 'Quota a scaglioni sugli abbonati attivi' },
    { origine: 'Codice scout', n: 5, quota: 'Quota allo scout' },
  ],
};

// ---------- Soldi · quote dovute ai partner (importi dimostrativi; null = non calcolabile)
export const QUOTE_PARTNER = [
  { id: 'q-mc', partner: 'Motorsport Champions', tipo: 'Codice abbonamenti', base: '12 abbonati attivi con il codice', importo: 72, stato: 'Da calcolare', scadenza: '10/12' },
  { id: 'q-s1', partner: 'Scout · Marco R.', tipo: 'Scout', base: '3 abbonati portati', importo: 15, stato: 'Da pagare', scadenza: '10/12' },
  { id: 'q-s2', partner: 'Scout · Giulia T.', tipo: 'Scout', base: '2 abbonati portati', importo: 9, stato: 'Pagata', scadenza: '10/11' },
  { id: 'q-to', partner: 'Viaggi Kart Sicilia (operatore turistico)', tipo: 'Operatore turistico', base: '14 prenotazioni portate su KeiPaddock', importo: 31, stato: 'Da pagare', scadenza: '10/12' },
  { id: 'q-qr', partner: 'Circuito Aurora', tipo: 'Abbonamenti Rental dal QR', base: '6 abbonamenti dal QR', importo: null, stato: 'Percentuale da decidere', scadenza: '—' },
];

// ---------- Soldi · rendiconti mensili ai circuiti («modello TheFork»: il pilota paga in pista, KeiPRO fattura a fine mese)
export const RENDICONTI = [
  { circuito: 'Circuito Aurora', piloti: 214, quote: 402, canone: null, stato: 'Da chiudere' },
  { circuito: 'Kart Arena Orione', piloti: 96, quote: 188, canone: null, stato: 'Da chiudere' },
  { circuito: 'Circuito Sirio', piloti: 77, quote: 152, canone: null, stato: 'Da chiudere' },
];

// ---------- Persone · piloti (un solo account KeiPRO per tutte le app)
export const PILOTI = [
  { cod: 'P-10482', nome: 'Luca Bianchi', email: 'luca.b@esempio.it', prodotti: ['KartLab Pro', 'KeiPaddock'], piano: 'Pro', origine: 'Diretta', ultima: 'oggi' },
  { cod: 'P-10517', nome: 'Sara Esposito', email: 'sara.e@esempio.it', prodotti: ['Rental', 'KeiPaddock'], piano: 'Free', origine: 'QR in pista', ultima: 'oggi' },
  { cod: 'P-10233', nome: 'Davide Russo', email: 'd.russo@esempio.it', prodotti: ['KartLab Pro'], piano: 'Prova', origine: 'Motorsport Champions', ultima: 'ieri' },
  { cod: 'P-10611', nome: 'Martina Greco', email: 'martina.g@esempio.it', prodotti: ['KartLab Pro', 'Rental', 'KeiPaddock'], piano: 'Pro', origine: 'Scout', ultima: 'oggi' },
  { cod: 'P-10095', nome: 'Andrea Conti', email: 'a.conti@esempio.it', prodotti: ['KeiPaddock'], piano: '—', origine: 'Operatore turistico', ultima: '3 giorni fa' },
  { cod: 'P-10702', nome: 'Federico Marino', email: 'f.marino@esempio.it', prodotti: ['KartLab Pro', 'KeiPaddock'], piano: 'Pro', origine: 'Diretta', ultima: 'oggi' },
  { cod: 'P-10388', nome: 'Chiara Lombardi', email: 'chiara.l@esempio.it', prodotti: ['Rental'], piano: 'Free', origine: 'QR in pista', ultima: 'oggi' },
  { cod: 'P-10144', nome: 'Matteo Ferri', email: 'm.ferri@esempio.it', prodotti: ['KartLab Pro'], piano: 'Free', origine: 'Diretta', ultima: '2 settimane fa' },
];
export const NUMERI_PERSONE = { account: 623, piuProdotti: 148, team: 19, circuiti: 5, partner: 9 };

// ---------- Persone · Programma piste (ingresso in videochiamata: niente incontri in pista)
export const FASI_PROGRAMMA = [
  ['contatto', 'Contatto'], ['demo', 'Videochiamata demo'], ['proposta', 'Proposta inviata'], ['accordo', 'Accordo firmato'], ['attivo', 'Attivo · QR e pagina KeiPaddock'],
];
export const CIRCUITI_PROGRAMMA = [
  { id: 'c1', nome: 'Circuito Aurora', regione: 'Sicilia', fase: 'attivo', da: 'Diretto', prossimo: 'Gare del 6/12', quando: '6/12' },
  { id: 'c2', nome: 'Kart Arena Orione', regione: 'Lazio', fase: 'attivo', da: 'Diretto', prossimo: 'Rendiconto di novembre', quando: '1/12' },
  { id: 'c3', nome: 'Circuito Sirio', regione: 'Lombardia', fase: 'accordo', da: 'Motorsport Champions', prossimo: 'Attivare QR e pagina KeiPaddock', quando: '3/12' },
  { id: 'c4', nome: 'Kartodromo Levante', regione: 'Puglia', fase: 'contatto', da: 'Dario', prossimo: 'Fissare la videochiamata demo', quando: 'questa settimana' },
  { id: 'c5', nome: 'Pista Maestrale', regione: 'Sardegna', fase: 'contatto', da: 'Dario', prossimo: 'Fissare la videochiamata demo', quando: 'questa settimana' },
  { id: 'c6', nome: 'Kart Valle Verde', regione: 'Friuli Venezia Giulia', fase: 'demo', da: 'Scout', prossimo: 'Videochiamata giovedì alle 15:00', quando: '3/12' },
  { id: 'c7', nome: 'Pista dei Pini', regione: 'Toscana', fase: 'proposta', da: 'Dario', prossimo: 'Risposta alla proposta', quando: '7/12' },
];

// ---------- Persone · partner commerciali (ruoli dal Documento ponte; contatti non registrati qui)
export const PARTNER_COMMERCIALI = [
  { nome: 'Motorsport Champions', tipo: 'Partner commerciale', ruolo: 'Abbonamenti KartLab Pro con il suo codice (quota a scaglioni); esclusiva trimestrale in Lombardia.', stato: 'Attivo' },
  { nome: 'Dario Anastasi', tipo: 'Partner gare e procacciatore', ruolo: 'Gare Rental con KartLab Pro; procura gli appuntamenti con le piste del Programma piste.', stato: 'Attivo' },
  { nome: 'Marco R.', tipo: 'Scout', ruolo: 'Porta abbonati con il proprio codice.', stato: 'Attivo' },
  { nome: 'Giulia T.', tipo: 'Scout', ruolo: 'Porta abbonati con il proprio codice.', stato: 'Attivo' },
  { nome: 'Viaggi Kart Sicilia', tipo: 'Operatore turistico', ruolo: 'Porta gruppi su KeiPaddock: percentuale della quota KeiPRO sulle prenotazioni portate.', stato: 'Attivo' },
  { nome: 'Officina Demo Kart', tipo: 'Servizi al pilota · meccanico', ruolo: 'Pagato a KeiPRO dal pilota, poi il bonifico all’officina.', stato: 'In prova' },
  { nome: 'Coach Demo', tipo: 'Servizi al pilota · coach', ruolo: 'Come sopra.', stato: 'In prova' },
];

// ---------- Prezzi e regole economiche: solo decisioni prese o voci aperte. Nessuna cifra inventata.
export const LISTINI = [
  { id: 'l1', prodotto: 'KeiPaddock', voce: 'Commissione sulle quote d’iscrizione alle gare', valore: '10% della quota senza IVA, più IVA', stato: 'ok', quando: 'Salvo, 1/12/2026' },
  { id: 'l2', prodotto: 'KeiPaddock', voce: 'Quota sui turni prenotati (primi 10 circuiti)', valore: '10% del prezzo senza IVA, per 12 mesi, per pilota presentato', stato: 'ok', quando: 'Salvo, 30/11/2026' },
  { id: 'l3', prodotto: 'KeiPaddock', voce: 'Disdetta del pilota', valore: 'Sempre senza quota, fino a 2 ore prima del turno', stato: 'ok', quando: 'Salvo, 30/11/2026' },
  { id: 'l4', prodotto: 'KartLab Pro', voce: 'Abbonamento fatto dall’app, dal sito o da KeiPaddock', valore: 'Nessuna quota a nessuno', stato: 'ok', quando: 'Salvo, 1/12/2026' },
  { id: 'l5', prodotto: 'KartLab Pro', voce: 'Piani per i piloti', valore: 'Free e Pro, prova di 14 giorni con tutto incluso', stato: 'ok', quando: 'Direzione, 25/11/2026' },
  { id: 'l6', prodotto: 'KartLab Pro Rental', voce: 'Commissione al circuito sugli abbonamenti dal QR', valore: null, stato: 'dec', quando: 'aperta' },
  { id: 'l7', prodotto: 'Programma piste', voce: 'Canone mensile del circuito', valore: null, stato: 'dec', quando: 'listino in proposta' },
  { id: 'l8', prodotto: 'Motorsport Champions', voce: 'Quota sugli abbonati attivi con il codice', valore: 'A scaglioni, su quanto KeiPRO incassa senza IVA', stato: 'ok', quando: 'Salvo, 1/12/2026' },
];

// ---------- Social · piano della settimana (solo marchi già pubblici: KeiPaddock è «In arrivo» e non si comunica)
export const SETTIMANA = ['lun 30/11', 'mar 1/12', 'mer 2/12', 'gio 3/12', 'ven 4/12', 'sab 5/12', 'dom 6/12'];
export const POST = [
  { id: 's1', giorno: 0, ora: '18:30', marchio: 'KartLab Pro', canale: 'Instagram', titolo: 'Reel · dove perdi tempo in curva 4', stato: 'dec' },
  { id: 's2', giorno: 1, ora: '12:30', marchio: 'KartLab Pro Rental', canale: 'TikTok', titolo: 'Il tuo tempo al millesimo, anche a noleggio', stato: 'dec' },
  { id: 's3', giorno: 2, ora: '19:00', marchio: 'KartLab Pro', canale: 'Facebook', titolo: 'Lezione di pista · curva per curva', stato: 'prog' },
  { id: 's4', giorno: 3, ora: '18:00', marchio: 'KeiPRO', canale: 'LinkedIn', titolo: 'Chi siamo: la tecnologia dietro i decimi', stato: 'bozza' },
  { id: 's5', giorno: 4, ora: '18:30', marchio: 'KartLab Pro', canale: 'Instagram', titolo: 'Storia · 14 giorni di Pro inclusi, nessuna carta', stato: 'dec' },
  { id: 's6', giorno: 5, ora: '10:00', marchio: 'KartLab Pro Rental', canale: 'Instagram', titolo: 'Classifica del weekend', stato: 'prog' },
  { id: 's7', giorno: 6, ora: '20:00', marchio: 'KartLab Pro', canale: 'TikTok', titolo: 'Domenica in pista: il giro migliore della settimana', stato: 'bozza' },
];
export const STATI_POST = { bozza: ['Bozza', 'neu'], dec: ['Da approvare', 'dec'], prog: ['Programmato', 'ok'], pub: ['Pubblicato', 'ok'], rim: ['Rimandato', 'warn'] };

// ---------- Squadra: chi lavora in KeiPRO e con quale ruolo (posti scoperti dichiarati come tali)
export const SQUADRA = [
  { nome: 'Salvatore Patinella', ruolo: 'dir', area: 'Direzione · socio unico e amministratore', stato: 'Attivo' },
  { nome: null, ruolo: 'ass', area: 'Assistenza clienti', stato: 'Da coprire' },
  { nome: null, ruolo: 'tec', area: '1 Sviluppo e Prodotti', stato: 'Da coprire' },
  { nome: null, ruolo: 'mkt', area: '2 Marketing e Social', stato: 'Ruolo proposto' },
  { nome: null, ruolo: 'com', area: '4 Commerciale e Partner', stato: 'Ruolo proposto' },
];
// Ruoli proposti, non attivi: finché la Direzione non li approva non entrano in permessi.js (rifiuto predefinito).
export const RUOLI_PROPOSTI = {
  mkt: { nome: 'Marketing', sotto: 'proposto, non attivo', vede: ['ecosistema', 'social', 'comunicazioni'] },
  com: { nome: 'Commerciale', sotto: 'proposto, non attivo', vede: ['ecosistema', 'persone', 'partner'] },
};
