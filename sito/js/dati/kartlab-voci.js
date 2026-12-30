// KeiPaddock · KartLab Pro: le 33 voci del Box di kartlabpro.com/admin, in sola lettura (Salvo, 1/12/2026).
// Ogni voce dice da dove legge (funzione del database o tabella, schema «karting») e quali colonne mostra.
// Le fonti sono le stesse del Box (admin/index.html e js/admin-*.js, main b444a0a1); le funzioni sono tutte
// controllate come «non scrivono» (nessun insert, update o delete nel corpo, 1/12/2026).
// Colonne: [chiave, titolo, tipo]. Tipi: num, eur (centesimi), dt, dtt, bool, lung, pers (dato personale: lo vede
// solo chi può vedere i dati personali). Niente dati bancari, fiscali o chiavi dei dispositivi: quelle tabelle non sono in elenco.

export const GRUPPI_KLP = [
  { id: 'klp-oggi', titolo: 'Situazione', voci: ['panoramica', 'statistiche', 'sessioni'] },
  { id: 'klp-persone', titolo: 'Piloti e team', voci: ['utenti', 'beta', 'codici', 'team', 'amici', 'lead', 'gokart'] },
  { id: 'klp-soldi', titolo: 'Abbonamenti', voci: ['abbonamenti', 'fondatori'] },
  { id: 'klp-comunicazione', titolo: 'Messaggi e notifiche', voci: ['news', 'email', 'whatsapp', 'messaggi', 'chat', 'campione', 'videochiamate', 'richieste'] },
  { id: 'klp-sito', titolo: 'Social e sito', voci: ['social', 'blog', 'pagine'] },
  { id: 'klp-piste', titolo: 'Piste e gare', voci: ['piste', 'tracciati', 'pistecoda', 'gare', 'classifiche'] },
  { id: 'klp-tecnica', titolo: 'Tecnica e sistema', voci: ['telai', 'motori', 'sistema'] },
  // AREA-02 (14/12/2026): gli ambasciatori di KartLab Pro hanno il loro blocco nel menu (prima erano «KLP Scout» in Piloti e team)
  { id: 'klp-kartlabber', titolo: 'KartLabber', voci: ['scout'] },
];

const P = 'pers';
export const VOCI_KLP = {
  // campi: ordine e nomi chiari dei numeri di karting.admin_oggi (Salvo, 10/12/2026: «oggi non si è iscritto nessuno» e la pagina diceva «Reg oggi 3»,
  // che erano le aperture della pagina Registrati, non iscrizioni). Le chiavi non elencate seguono in fondo con il nome tecnico.
  panoramica: { t: 'Panoramica', rpc: 'admin_oggi', sotto: 'Il riassunto di oggi: iscritti, visite, caricamenti, pagamenti e cose da leggere.',
    campi: [['iscritti_oggi', 'Iscritti oggi', 'num', 'account nuovi, senza admin e collaudi'], ['iscritti_ieri', 'Iscritti ieri', 'num'], ['iscritti_tot', 'Iscritti in tutto', 'num'],
      ['reg_oggi', 'Pagina Registrati aperta', 'num', 'oggi: visite alla pagina, non iscrizioni'], ['visite_oggi', 'Visite oggi', 'num'], ['visite_ieri', 'Visite ieri', 'num'],
      ['turni_oggi', 'Turni caricati oggi', 'num'], ['piloti_oggi', 'Piloti che hanno caricato oggi', 'num'], ['senza_giri', 'Iscritti senza giri', 'num', 'iscritti da più di 2 giorni'],
      ['incassi_oggi', 'Incassi oggi', 'eur', 'abbonamenti pagati iniziati oggi'], ['pagamenti_aperti', 'Pagamenti lasciati a metà', 'num', 'oggi'], ['pagamenti_problemi', 'Pagamenti non riusciti', 'num', 'abbonamenti in ritardo su Stripe'],
      ['messaggi', 'Messaggi nuovi', 'num'], ['segnalazioni', 'Segnalazioni nuove', 'num'], ['chat', 'Chat da leggere', 'num'], ['vc_richieste', 'Videochiamate da confermare', 'num'],
      ['giorno', null]] },
  statistiche: { t: 'Statistiche', rpc: 'admin_statistiche', args: { p_giorni: 30 }, sotto: 'Gli ultimi 30 giorni.' },
  sessioni: { t: 'Sessioni in pista', rpc: 'admin_sessioni', args: { p_giorni: 30 }, cerca: ['nome', 'pista'],
    col: [['data', 'Giorno', 'dt'], ['nome', 'Pilota'], ['pista', 'Pista'], ['sessione', 'Sessione'], ['giri', 'Giri', 'num'], ['best', 'Best', 'tempo'], ['file_origine', 'Cronometro']] },

  utenti: { t: 'Utenti', rpc: 'admin_lista_utenti', cerca: ['nome', 'email'], filtro: 'piano',
    col: [['nome', 'Nome'], ['email', 'Email', P], ['piano', 'Piano'], ['stato_abb', 'Stato'], ['creato', 'Iscritto', 'dt'], ['ultimo_accesso', 'Ultimo accesso', 'dt'], ['giri', 'Giri', 'num']] },
  beta: { t: 'Beta tester', rpc: 'admin_beta', cerca: ['nome', 'email', 'codice'],
    col: [['nome', 'Nome'], ['email', 'Email', P], ['codice', 'Codice'], ['attivato_il', 'Attivato', 'dt'], ['scade_il', 'Scade', 'dt'], ['giorni_attivi', 'Giorni attivi', 'num'], ['turni', 'Turni', 'num']] },
  codici: { t: 'Codici beta', tab: 'beta_codici', sel: 'codice,livello,giorni,max_usi,usati,attivo,note,created_at', ord: 'created_at.desc', cerca: ['codice', 'note'],
    col: [['codice', 'Codice'], ['attivo', 'Attivo', 'bool'], ['livello', 'Livello', 'num'], ['giorni', 'Giorni', 'num'], ['usati', 'Usati', 'num'], ['max_usi', 'Massimo', 'num'], ['note', 'Note', 'lung']] },
  team: { t: 'Team', rpc: 'admin_team', sotto: 'Team, posti e chi paga.' },
  scout: { t: 'KartLabber', rpc: 'admin_scout', cerca: ['nome', 'zona', 'codice'],
    col: [['nome', 'Scout'], ['codice', 'Codice'], ['zona', 'Zona'], ['attivo', 'Attivo', 'bool'], ['iscritti', 'Iscritti', 'num'], ['paganti', 'Paganti', 'num'], ['pagato_cent', 'Pagato', 'eur'], ['telefono', 'Telefono', P]] },
  amici: { t: 'Invita un amico', rpc: 'admin_amici', sotto: 'Inviti e premi (1 mese di Pro).' },
  lead: { t: 'Contatti Meta', tab: 'lead_meta', sel: 'id,creato,nome,email,telefono,cronometro,categoria,campagna,mandato_il,nota', ord: 'creato.desc', cerca: ['nome', 'campagna'],
    col: [['creato', 'Arrivato', 'dtt'], ['nome', 'Nome'], ['email', 'Email', P], ['telefono', 'Telefono', P], ['cronometro', 'Cronometro'], ['categoria', 'Categoria'], ['campagna', 'Campagna', 'lung']] },
  gokart: { t: 'Go-kart dei piloti', rpc: 'admin_gokart', cerca: ['marca', 'modello', 'motore'],
    col: [['marca', 'Marca'], ['modello', 'Modello'], ['anno', 'Anno'], ['categoria', 'Categoria'], ['motore', 'Motore'], ['setup_propri', 'Setup propri', 'num']] },

  abbonamenti: { t: 'Abbonamenti', tab: 'abbonamenti', sel: 'stripe_subscription,email,piano,stato,prezzo_cent,durata_mesi,intervallo,fine_periodo,disdetta_a_fine,fondatore_numero,livemode,team,updated_at', ord: 'updated_at.desc', cerca: ['email', 'piano'], filtro: 'stato',
    col: [['email', 'Email', P], ['piano', 'Piano'], ['stato', 'Stato'], ['prezzo_cent', 'Prezzo', 'eur'], ['durata_mesi', 'Mesi', 'num'], ['fine_periodo', 'Rinnovo', 'dt'], ['disdetta_a_fine', 'Disdetto', 'bool'], ['livemode', 'Pagamento vero', 'bool']] },
  fondatori: { t: 'Fondatori', tab: 'fondatori', sel: 'numero,nome,categoria,mostra,email,importo_cent,livemode,created_at', ord: 'numero.asc', cerca: ['nome', 'categoria'],
    col: [['numero', '#', 'num'], ['nome', 'Nome'], ['categoria', 'Categoria'], ['mostra', 'Sul sito', 'bool'], ['email', 'Email', P], ['importo_cent', 'Importo', 'eur'], ['created_at', 'Data', 'dt']] },
  preventivo: { t: 'Preventivo team', tab: 'preventivi', sel: 'id,creato,destinatario,telefono,team,stato,inviato_il', ord: 'creato.desc', cerca: ['team', 'destinatario'],
    col: [['creato', 'Creato', 'dt'], ['team', 'Team'], ['destinatario', 'Per'], ['telefono', 'Telefono', P], ['stato', 'Stato'], ['inviato_il', 'Inviato', 'dt']] },

  news: { t: 'News e notifiche', tab: 'news', sel: 'id,tipo,prodotto,titolo,testo,link,pubblicata_il,in_app,push,email,stato_invio,inviata_il', ord: 'created_at.desc', cerca: ['titolo', 'tipo'],
    col: [['pubblicata_il', 'Data', 'dt'], ['tipo', 'Tipo'], ['titolo', 'Titolo', 'lung'], ['in_app', 'In app', 'bool'], ['push', 'Push', 'bool'], ['email', 'Email', 'bool'], ['stato_invio', 'Invio']] },
  email: { t: 'Email inviate', rpc: 'admin_mail_24h', sotto: 'Le mail delle ultime 24 ore e gli avvisi di consegna.' },
  whatsapp: { t: 'WhatsApp', rpc: 'admin_scadenze_wa', sotto: 'Chi aspetta un messaggio: fine prova, pagamento a metà, mail cliccate.' },
  messaggi: { t: 'Messaggi', tab: 'messaggi', sel: 'id,created_at,nome,cognome,email,telefono,citta,motivo,oggetto,messaggio,stato,nota', ord: 'created_at.desc', cerca: ['nome', 'cognome', 'oggetto'], filtro: 'stato',
    col: [['stato', 'Stato'], ['created_at', 'Arrivato', 'dtt'], ['nome', 'Nome'], ['cognome', 'Cognome'], ['email', 'Email', P], ['motivo', 'Motivo'], ['oggetto', 'Oggetto', 'lung']] },
  chat: { t: 'Chat piloti', rpc: 'admin_chat', cerca: ['nome', 'ultimo_testo'],
    col: [['ultimo', 'Ultimo', 'dtt'], ['nome', 'Pilota'], ['email', 'Email', P], ['ultimo_ruolo', 'Chi'], ['ultimo_testo', 'Ultimo messaggio', 'lung'], ['n', 'Messaggi', 'num'], ['da_leggere', 'Da leggere', 'num']] },
  campione: { t: 'Chiedi al campione', rpc: 'admin_campione', cerca: ['nome', 'testo'], filtro: 'stato',
    col: [['created_at', 'Arrivata', 'dtt'], ['nome', 'Pilota'], ['nome_video', 'Nel video'], ['testo', 'Domanda', 'lung'], ['stato', 'Stato'], ['risposta_il', 'Risposta', 'dt']] },
  videochiamate: { t: 'Videochiamate', rpc: 'vc_admin_lista', sotto: 'Le videochiamate prenotate dai piloti.' },
  richieste: { t: 'Segnalazioni', tab: 'richieste', sel: 'id,created_at,tipo,nome,dettagli,stato', ord: 'created_at.desc', cerca: ['tipo', 'nome', 'dettagli'], filtro: 'stato',
    col: [['stato', 'Stato'], ['created_at', 'Data', 'dt'], ['tipo', 'Tipo'], ['nome', 'Cosa', 'lung'], ['dettagli', 'Dettagli', 'lung']] },

  social: { t: 'Social (FB e IG)', tab: 'social_piano', sel: 'id,quando,canale,testo,link,stato,pubblicato_il', ord: 'quando.desc', cerca: ['testo', 'canale'], filtro: 'stato',
    col: [['quando', 'Quando', 'dtt'], ['canale', 'Canale'], ['testo', 'Testo', 'lung'], ['stato', 'Stato'], ['pubblicato_il', 'Uscito', 'dtt']] },
  blog: { t: 'Blog', tab: 'blog', sel: 'id,slug,titolo,categoria,pubblicato,pubblicato_il', ord: 'pubblicato_il.desc', cerca: ['titolo', 'categoria'],
    col: [['pubblicato', 'Pubblicato', 'bool'], ['pubblicato_il', 'Data', 'dt'], ['titolo', 'Titolo', 'lung'], ['categoria', 'Categoria']] },
  pagine: { t: 'Pagine del sito', tab: 'sito_pagine', sel: 'slug,nome,ordine,attiva,aggiornato', ord: 'ordine.asc', cerca: ['nome', 'slug'],
    col: [['ordine', '#', 'num'], ['nome', 'Pagina'], ['slug', 'Indirizzo'], ['attiva', 'Attiva', 'bool'], ['aggiornato', 'Aggiornata', 'dt']] },

  piste: { t: 'Piste', tab: 'cat_piste', sel: 'id,nome,citta,regione,paese,indirizzo,lunghezza_m,senso,approvato,omologazione,valida_fino,sito,note', ord: 'nome.asc', cerca: ['nome', 'citta', 'regione'], filtro: 'paese',
    col: [['approvato', 'Approvata', 'bool'], ['nome', 'Nome'], ['citta', 'Città'], ['regione', 'Regione'], ['paese', 'Paese'], ['lunghezza_m', 'Lungh. m', 'num'], ['omologazione', 'Omologazione', 'lung']] },
  tracciati: { t: 'Tracciati piste', rpc: 'admin_registro_piste', cerca: ['nome', 'citta', 'regione'], filtro: 'stato',
    col: [['nome', 'Pista'], ['citta', 'Città'], ['stato', 'Stato'], ['bozza', 'Bozza', 'bool'], ['lunghezza_m', 'Lungh. m', 'num'], ['giri_gps', 'Giri GPS', 'num'], ['validazione_gps', 'Validazione GPS'], ['versioni', 'Versioni', 'num']] },
  pistecoda: { t: 'Piste segnalate', rpc: 'admin_piste_coda', sotto: 'Le piste segnalate dai piloti in attesa di una decisione.' },
  gare: { t: 'Gare', tab: 'eventi', sel: 'id,titolo,serie,data_inizio,pista_nome,regione,categorie,pubblicato,verificato', ord: 'data_inizio.desc', cerca: ['titolo', 'serie', 'pista_nome'], filtro: 'regione',
    col: [['data_inizio', 'Data', 'dt'], ['titolo', 'Gara', 'lung'], ['pista_nome', 'Pista'], ['regione', 'Regione'], ['categorie', 'Categorie', 'arr'], ['pubblicato', 'Pubblicata', 'bool'], ['verificato', 'Verificata', 'bool']] },
  classifiche: { t: 'Classifiche', tab: 'classifiche', sel: 'id,serie,zona,anno,categoria,aggiornata_al,minori,verificato,pubblicato', ord: 'serie.asc', cerca: ['serie', 'categoria', 'zona'],
    col: [['serie', 'Serie'], ['zona', 'Zona'], ['categoria', 'Categoria'], ['anno', 'Anno'], ['aggiornata_al', 'Aggiornata al'], ['minori', 'Minori', 'bool'], ['pubblicato', 'Pubblicata', 'bool']] },

  telai: { t: 'Telai', tab: 'cat_telai', sel: 'id,marca,modello,categorie,fonte,approvato', ord: 'marca.asc', cerca: ['marca', 'modello'],
    col: [['approvato', 'Approvato', 'bool'], ['marca', 'Marca'], ['modello', 'Modello'], ['categorie', 'Categorie', 'arr'], ['fonte', 'Fonte', 'lung']] },
  motori: { t: 'Motori', tab: 'cat_motori', sel: 'id,marca,modello,categoria,fonte,approvato', ord: 'marca.asc', cerca: ['marca', 'modello', 'categoria'],
    col: [['approvato', 'Approvato', 'bool'], ['marca', 'Marca'], ['modello', 'Modello'], ['categoria', 'Categoria'], ['fonte', 'Fonte', 'lung']] },
  sistema: { t: 'Sistema', tab: 'webhook_log', sel: 'id,ricevuto,tipo,livemode,esito,dettaglio', ord: 'ricevuto.desc', cerca: ['tipo', 'dettaglio'], sotto: 'Gli ultimi eventi ricevuti da Stripe.',
    col: [['ricevuto', 'Ricevuto', 'dtt'], ['tipo', 'Evento'], ['livemode', 'Vero', 'bool'], ['esito', 'Esito', 'num'], ['dettaglio', 'Dettaglio', 'lung']] },
};

/** Elenco chiuso delle letture permesse: lo usa la fonte in sola lettura per rifiutare tutto il resto. */
/* più le funzioni dei dettagli (controllate: non scrivono) */
/* chat_msg: il filo della chat di un pilota (Chat piloti); piste e comune.*: i circuiti KeiPaddock (sezione ikb-circuiti) */

/* ═════════ Modifiche (Salvo, 08/12/2026 23:12: «devi spostare tutto qui... ma non togliere dal box di klp») ═════════
   Le stesse scritture del Box, con gli stessi campi: il Box resta acceso e uguale. Per ogni voce:
     mod: [tabella, chiave, campi]   → si modifica una riga (PATCH tabella?chiave=eq.valore) solo nei campi elencati;
     nuovo: [tabella, campi, fissi]  → si crea una riga con quei campi (i fissi li mette KeiPaddock, es. una news nasce in bozza);
     azioni: pulsanti con valori fissi (es. «Manda» una news in bozza).
   Campi: [colonna, etichetta, tipo, scelte]. Tipi: testo, lungo, num, bool, data, dataora, sel. «auto»: colonne messe dal sistema. */
const S = (...a) => a.map(x => [x, x]);
export const MODIFICHE = {
  messaggi: { mod: ['messaggi', 'id', [['stato', 'Stato', 'sel', S('nuovo', 'letto', 'risposto', 'chiamato', 'archiviato', 'scout', 'no')], ['nota', 'Nota interna', 'lungo']]] },
  richieste: { mod: ['richieste', 'id', [['stato', 'Stato', 'sel', S('nuova', 'in corso', 'fatta')]]] },
  news: {
    nuovo: ['news', [['tipo', 'Tipo', 'sel', [['notizia', 'Notizia'], ['app', 'Aggiornamento app'], ['pista', 'Pista'], ['gara', 'Gara']]], ['prodotto', 'Per chi', 'sel', [['tutti', 'Tutti'], ['pro', 'Pro'], ['rental', 'Rental']]],
      ['titolo', 'Titolo', 'testo'], ['testo', 'Testo', 'lungo'], ['link', 'Link (es. /app/)', 'testo'], ['push', 'Notifica sul telefono', 'bool'], ['email', 'Anche per email', 'bool']], { stato_invio: 'bozza', in_app: true }],
    mod: ['news', 'id', [['titolo', 'Titolo', 'testo'], ['testo', 'Testo', 'lungo'], ['link', 'Link', 'testo'], ['prodotto', 'Per chi', 'sel', [['tutti', 'Tutti'], ['pro', 'Pro'], ['rental', 'Rental']]], ['push', 'Notifica sul telefono', 'bool'], ['email', 'Anche per email', 'bool']], { dove: 'stato_invio=eq.bozza', quando: (r) => r.stato_invio === 'bozza' }],
    azioni: [{ id: 'manda', t: 'Manda ai piloti', quando: (r) => r.stato_invio === 'bozza', tab: 'news', chiave: 'id', dove: 'stato_invio=eq.bozza', set: { stato_invio: 'da_inviare', in_app: true }, ora: ['pubblicata_il'],
      conferma: 'parte ai piloti scelti: in app, e con notifica o email se le hai accese. Non si ritira.' }],
  },
  social: { mod: ['social_piano', 'id', [['testo', 'Testo', 'lungo'], ['link', 'Link', 'testo'], ['quando', 'Quando esce', 'dataora'], ['stato', 'Stato', 'sel', S('bozza', 'approvato', 'annullato')]], { auto: ['aggiornato'] }] },
  pagine: { mod: ['sito_pagine', 'slug', [['attiva', 'Pagina attiva sul sito', 'bool']], { auto: ['aggiornato'] }] },
  lead: { mod: ['lead_meta', 'id', [['mandato_il', 'Contattato il', 'data'], ['nota', 'Nota', 'lungo']]] },
  beta: { mod: ['beta', 'user_id', [['scade_il', 'Scade il', 'data'], ['note', 'Note', 'lungo']]] },
  scout: {
    mod: ['scout', 'id', [['zona', 'Zona', 'testo'], ['telefono', 'Telefono', 'testo'], ['email', 'Email', 'testo'], ['attivo', 'Attivo', 'bool'], ['contratto_firmato_il', 'Contratto firmato il', 'data'], ['note', 'Note', 'lungo']]],
    nuovo: ['scout', [['nome', 'Nome e cognome', 'testo'], ['zona', 'Zona', 'testo'], ['codice', 'Codice (minuscole e numeri, 3-20)', 'testo'], ['telefono', 'Telefono', 'testo'], ['email', 'Email', 'testo'], ['note', 'Note', 'lungo']], {}],
  },
  piste: { mod: ['cat_piste', 'id', [['nome', 'Nome', 'testo'], ['citta', 'Città', 'testo'], ['regione', 'Regione', 'testo'], ['paese', 'Paese', 'testo'], ['indirizzo', 'Indirizzo', 'testo'], ['lunghezza_m', 'Lunghezza m', 'num'],
      ['senso', 'Senso', 'testo'], ['omologazione', 'Omologazione', 'testo'], ['valida_fino', 'Valida fino al', 'data'], ['sito', 'Sito', 'testo'], ['note', 'Note', 'lungo'], ['approvato', 'Approvata (visibile nell’app)', 'bool']], { auto: ['updated_at'] }] },
};
/** Scritture ammesse, ricavate da MODIFICHE: la barriera di kartlab-lettura.js accetta solo queste. */
export const SCRITTURE = Object.values(MODIFICHE).flatMap(m => [
  ...(m.mod ? [{ m: 'PATCH', tab: m.mod[0], chiave: m.mod[1], dove: (m.mod[3] || {}).dove || null, campi: m.mod[2].map(c => c[0]).concat((m.mod[3] || {}).auto || []) }] : []),
  ...(m.nuovo ? [{ m: 'POST', tab: m.nuovo[0], campi: m.nuovo[1].map(c => c[0]).concat(Object.keys(m.nuovo[2] || {})), fissi: m.nuovo[2] || {} }] : []),
  ...(m.azioni || []).map(a => ({ m: 'PATCH', tab: a.tab, chiave: a.chiave, dove: a.dove || null, campi: Object.keys(a.set).concat(a.ora || []), fissi: a.set })),
]);

/* ═════════ MIGRA-BOX-01 · Fase A (Salvo, 10/12/2026 09:50: «si vai con A») ═════════
   Le scritture semplici del Box, con le stesse funzioni e gli stessi campi (karting-lab-sicilia main 0928446,
   admin/index.html e js/admin-*.js). Niente Edge Functions, niente soldi: quelle sono la Fase B. */
const TC_STATI = S('da contattare', 'contattato', 'risposto', 'telefonata', 'accettato', 'codice creato', 'non interessato');
Object.assign(VOCI_KLP, {
  teamcontatti: { t: 'Team da contattare', tab: 'team_contatti', sel: '*', ord: 'id.asc', cerca: ['nome'], filtro: 'stato',
    col: [['nome', 'Team'], ['stato', 'Stato'], ['telefono', 'Telefono', P], ['email', 'Email', P], ['aggiornato', 'Aggiornato', 'dt']] },
  postiteam: { t: 'Posti team', tab: 'posti_team', sel: '*', ord: 'created_at.desc', cerca: ['team', 'nota'], sotto: 'Posti riservati ai team tra quelli dei fondatori.',
    col: [['team', 'Team'], ['piloti', 'Piloti', 'num'], ['chi_paga', 'Chi paga'], ['nota', 'Nota', 'lung'], ['created_at', 'Dal', 'dt']] },
  cronometri: { t: 'Cronometri da approvare', rpc: 'admin_cronometri_da_decidere', args: { p_giorni: 30 }, cerca: ['email', 'cronometro'], filtro: 'tipo',
    col: [['quando', 'Quando', 'dtt'], ['email', 'Email', P], ['cronometro', 'Cronometro'], ['registrati', 'Già registrati'], ['tipo', 'Tipo'], ['motivo', 'Perché']] },
  vcchiusure: { t: 'Agenda delle videochiamate', rpc: 'vc_admin_chiusura', args: { p_azione: 'lista' }, sotto: 'Periodi in cui le videochiamate non si possono prenotare.',
    col: [['da', 'Dal', 'dtt'], ['a', 'Al', 'dtt'], ['nota', 'Nota', 'lung']] },
  prodotti: { t: 'Prodotti', rpc: 'admin_prodotti', args: { p_giorni: 30 }, sotto: 'Abbonati, pass, ricavi, conversioni e disdette per prodotto, ultimi 30 giorni.' },
  powered: { t: 'Powered by', rpc: 'powered_elenco', schema: 'comune', cerca: ['nome'], sotto: 'Gli spazi dei partner nelle app: compare solo uno spazio attivo, autorizzato e nel periodo.',
    col: [['nome', 'Partner'], ['prodotto', 'Prodotto'], ['posizione', 'Dove'], ['dal', 'Dal', 'dt'], ['al', 'Al', 'dt'], ['autorizzato', 'Autorizzato', 'bool'], ['attivo', 'Attivo', 'bool'], ['viste', 'Viste', 'num'], ['clic', 'Clic', 'num']] },
  // come il Box: i circuiti con i loro numeri (admin_prodotti.affiliazioni) uniti alle condizioni salvate (comune.affiliazioni_elenco)
  affiliazioni: { t: 'Affiliazioni QR', rpc: 'affiliazioni_elenco', schema: 'comune', unisci: { rpc: 'admin_prodotti', args: { p_giorni: 30 }, campo: 'affiliazioni', chiave: 'circuito_id' },
    sotto: 'Chi è arrivato dal QR di ogni circuito, ultimi 30 giorni. La percentuale si scrive solo con un accordo approvato: finché è vuota non si calcola niente.', cerca: ['circuito'],
    col: [['circuito', 'Circuito'], ['scansioni', 'Scansioni', 'num'], ['registrazioni', 'Registrazioni', 'num'], ['paganti', 'Paganti', 'num'], ['base_cent', 'Base', 'eur'], ['percentuale', 'Percentuale', 'num'], ['accordo', 'Accordo', 'lung']] },
});
// il team si gestisce riga per riga: admin_team restituisce l'elenco dei team (id, nome, livello, posti, fine, nota)
VOCI_KLP.fondatori = { ...VOCI_KLP.fondatori, sotto: 'Per rendere fondatore un pilota o toglierlo: Utenti › scheda del pilota.' };
VOCI_KLP.preventivo = { ...VOCI_KLP.preventivo, sotto: 'I preventivi del vecchio Box, in lettura. Quelli nuovi si fanno in Direzione ed Economia › Preventivi.' };
VOCI_KLP.team = { ...VOCI_KLP.team, cerca: ['nome'], col: [['nome', 'Team'], ['livello', 'Livello', 'num'], ['posti', 'Posti', 'num'], ['piloti', 'Piloti', 'num'], ['fine', 'Fine', 'dt'], ['nota', 'Nota', 'lung']] };
// DASH-FACTORY-01 (Salvo, 22/12/2026): il gestionale di Factory, disegnato in moduli/admin/factory.js
VOCI_KLP.factory = { t: 'Factory', rpc: 'admin_factory' };
// Fase C: «Nuova pista» è il modulo del Box (js/box/admin-nuova-pista.js), come Tracciati e Piste segnalate
VOCI_KLP.nuovapista = { t: 'Nuova pista', box: true };
for (const [g, voci] of [['klp-piste', ['nuovapista']], ['klp-persone', ['factory', 'teamcontatti', 'postiteam', 'cronometri']], ['klp-comunicazione', ['vcchiusure']], ['klp-soldi', ['prodotti', 'affiliazioni']], ['klp-sito', ['powered']]])
  GRUPPI_KLP.find(x => x.id === g).voci.push(...voci);

Object.assign(MODIFICHE, {
  codici: { mod: ['beta_codici', 'codice', [['livello', 'Livello (2 Base, 3 Racing, 4 Pro)', 'num'], ['giorni', 'Giorni gratis', 'num'], ['max_usi', 'Quante persone possono usarlo', 'num'], ['attivo', 'Attivo', 'bool'], ['note', 'Note', 'lungo']]],
    nuovo: ['beta_codici', [['codice', 'Codice (maiuscole e numeri, es. BETA2026)', 'testo'], ['livello', 'Livello (2 Base, 3 Racing, 4 Pro)', 'num'], ['giorni', 'Giorni gratis', 'num'], ['max_usi', 'Quante persone possono usarlo', 'num'], ['attivo', 'Attivo', 'bool'], ['note', 'Note', 'lungo']], {}] },
  team: { mod: ['team', 'id', [['livello', 'Livello', 'num'], ['posti', 'Posti', 'num'], ['fine', 'Fine (compresa)', 'datafine'], ['nota', 'Nota', 'lungo']]] },
  teamcontatti: { mod: ['team_contatti', 'id', [['stato', 'Stato', 'sel', TC_STATI]], { auto: ['aggiornato'] }] },
  postiteam: { nuovo: ['posti_team', [['team', 'Nome del team', 'testo'], ['piloti', 'Piloti', 'num'], ['chi_paga', 'Chi paga', 'sel', [['pilota', 'il pilota'], ['team', 'il team']]], ['nota', 'Nota', 'testo']], {}],
    elimina: ['posti_team', 'id', 'togliere questi posti dal team'] },
});
SCRITTURE.push(...Object.values(MODIFICHE).filter(m => m.elimina).map(m => ({ m: 'DELETE', tab: m.elimina[0], chiave: m.elimina[1], campi: [] })),
  ...['codici', 'team', 'teamcontatti', 'postiteam'].flatMap(id => { const m = MODIFICHE[id]; return [
    ...(m.mod ? [{ m: 'PATCH', tab: m.mod[0], chiave: m.mod[1], dove: null, campi: m.mod[2].map(c => c[0]).concat((m.mod[3] || {}).auto || []) }] : []),
    ...(m.nuovo ? [{ m: 'POST', tab: m.nuovo[0], campi: m.nuovo[1].map(c => c[0]), fissi: {} }] : [])]; }));

/* Funzioni del Box (rpc che scrivono), con gli stessi argomenti. «generale»: non legata a una riga (sopra la tabella).
   chiavi: gli unici argomenti che la barriera lascia passare; valori: valori ammessi per un argomento. */
const RUOLI_APP = [['pilota', 'Pilota'], ['pilota_team', 'Pilota di un team'], ['genitore', 'Genitore di un pilota'], ['team', 'Team manager']];
export const FUNZIONI = {
  utenti: [
    { id: 'telefono', t: 'Salva il cellulare', rpc: 'admin_set_telefono', chiavi: ['p_user', 'p_tel'], campi: [['p_tel', 'Cellulare (vuoto per toglierlo)', 'testo']],
      val: r => ({ p_tel: r.telefono }), args: (r, v) => ({ p_user: r.user_id, p_tel: v.p_tel || '' }), quando: r => !!r.user_id },
    { id: 'tipo', t: 'Cambia il ruolo nell’app', rpc: 'admin_imposta_tipo', chiavi: ['p_user', 'p_tipo'], valori: { p_tipo: RUOLI_APP.map(x => x[0]) }, campi: [['p_tipo', 'Ruolo', 'sel', RUOLI_APP]],
      val: r => ({ p_tipo: r.tipo || 'pilota' }), args: (r, v) => ({ p_user: r.user_id, p_tipo: v.p_tipo }), quando: r => !!r.user_id,
      nota: 'Il ruolo di amministratore si cambia con la Fase B (account).' },
    { id: 'rif', t: 'Salva l’esclusione dai riferimenti', rpc: 'admin_rif_escludi', chiavi: ['p_user', 'p_escluso', 'p_motivo'], campi: [['p_escluso', 'Escluso dai riferimenti delle piste (su sua richiesta)', 'bool']],
      args: (r, v) => ({ p_user: r.user_id, p_escluso: !!v.p_escluso, p_motivo: v.p_escluso ? 'richiesta del pilota' : null }), quando: r => !!r.user_id,
      conferma: 'i riferimenti delle sue piste si ricalcolano' },
  ],
  sessioni: [
    { id: 'modifica', t: 'Correggi la sessione', rpc: 'admin_turno_modifica', chiavi: ['p_id', 'p_data', 'p_ora', 'p_pista', 'p_telaio'],
      campi: [['p_data', 'Giorno', 'data'], ['p_ora', 'Ora (hh:mm)', 'testo'], ['p_pista', 'Pista (codice del catalogo)', 'testo'], ['p_telaio', 'Telaio', 'testo']],
      val: r => ({ p_data: r.data, p_pista: r.pista_id || null, p_telaio: r.telaio || null }), args: (r, v) => ({ p_id: r.turno_id, p_data: v.p_data || null, p_ora: v.p_ora || null, p_pista: v.p_pista || null, p_telaio: v.p_telaio || null }),
      quando: r => r.turno_id != null },
    { id: 'elimina', t: 'Elimina la sessione', rpc: 'admin_turni_elimina', chiavi: ['p_ids'], args: r => ({ p_ids: [r.turno_id] }), quando: r => r.turno_id != null, pericolo: true,
      conferma: 'la sessione e i suoi giri spariscono anche dall’app del pilota' },
  ],
  team: [
    { id: 'passa', t: 'Passa il team', rpc: 'admin_team_passa', chiavi: ['p_team', 'p_email'], campi: [['p_email', 'Email del nuovo team manager', 'testo']],
      args: (r, v) => ({ p_team: r.id, p_email: (v.p_email || '').trim() }), quando: r => !!r.id, obbl: ['p_email'], conferma: 'il nuovo team manager prende il team e i suoi posti' },
  ],
  vcchiusure: [
    { id: 'aggiungi', generale: true, t: 'Chiudi un periodo', rpc: 'vc_admin_chiusura', chiavi: ['p_azione', 'p_da', 'p_a', 'p_nota', 'p_id'], valori: { p_azione: ['lista', 'aggiungi', 'togli'] },
      campi: [['p_da', 'Dal', 'dataora'], ['p_a', 'Al', 'dataora'], ['p_nota', 'Nota', 'testo']], obbl: ['p_da', 'p_a'],
      args: (r, v) => ({ p_azione: 'aggiungi', p_da: v.p_da, p_a: v.p_a, p_nota: v.p_nota || 'Fascia chiusa', p_id: null }) },
    { id: 'togli', t: 'Riapri questo periodo', rpc: 'vc_admin_chiusura', args: r => ({ p_azione: 'togli', p_da: null, p_a: null, p_nota: null, p_id: r.id }), quando: r => r.id != null },
  ],
  beta: [
    { id: 'gruppo', generale: true, t: 'Salva il link del gruppo WhatsApp', rpc: 'admin_beta_whatsapp_set', chiavi: ['p'], campi: [['p', 'Link del gruppo (https://chat.whatsapp.com/…, vuoto per toglierlo)', 'testo']],
      controlla: v => !v.p || /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(v.p) ? null : 'Il link deve essere del tipo https://chat.whatsapp.com/…', args: (r, v) => ({ p: v.p || '' }) },
  ],
  cronometri: [
    { id: 'approva', t: 'Approva', rpc: 'admin_cronometro_approva', chiavi: ['p_tipo', 'p_id', 'p_ok'], args: r => ({ p_tipo: r.tipo, p_id: Number(r.id), p_ok: true }), quando: r => r.id != null,
      conferma: 'il cronometro va sull’account del pilota' },
    { id: 'rifiuta', t: 'Non approvare', rpc: 'admin_cronometro_approva', args: r => ({ p_tipo: r.tipo, p_id: Number(r.id), p_ok: false }), quando: r => r.id != null },
  ],
  powered: [
    { id: 'salva', t: 'Salva lo spazio', rpc: 'powered_salva', schema: 'comune', chiavi: ['p'], campi: POWERED_CAMPI(), val: r => r, obbl: ['nome'], args: (r, v) => ({ p: { id: r.id || '', ...v } }), quando: r => !!r.id },
    { id: 'nuovo', generale: true, t: 'Nuovo spazio', rpc: 'powered_salva', schema: 'comune', campi: POWERED_CAMPI(), val: () => ({ prodotto: 'rental', posizione: 'home', attivo: true }), obbl: ['nome'], args: (r, v) => ({ p: { id: '', ...v } }) },
  ],
  affiliazioni: [
    { id: 'salva', t: 'Salva percentuale e accordo', rpc: 'affiliazione_salva', schema: 'comune', chiavi: ['p'], permesso: 'klp.affiliazioni',
      campi: [['percentuale', 'Percentuale (vuota = da definire)', 'num'], ['accordo', 'Riferimento all’accordo approvato', 'testo']], val: r => r,
      controlla: v => v.percentuale != null && !v.accordo ? 'Con una percentuale serve il riferimento all’accordo approvato' : null,
      args: (r, v) => ({ p: { id: r.id || '', circuito_id: r.circuito_id, percentuale: v.percentuale == null ? '' : String(v.percentuale), accordo: v.accordo || '' } }), quando: r => !!r.circuito_id,
      conferma: 'cambia la commissione della pista: deve corrispondere a un accordo firmato' },
  ],
  whatsapp: [
    { id: 'segna', t: 'Segna come scritto', tab: 'wa_inviati', corpo: r => ({ user_id: r.user_id, tipo: 'fine_prova' }), quando: r => !!r.user_id },
  ],
};
/* ═════════ MIGRA-BOX-01 · Fase B (Salvo, 10/12/2026 10:05: «fai b e c») ═════════
   Le azioni del Box che passano dalle Edge Functions di KartLab Pro. Qui non partono: diventano una richiesta in
   Direzione ed Economia › Approvazioni (keipaddock.chiedi_azione) e si eseguono solo quando Salvo approva.
   edge: { fn, azione }, corpo(r, v): il corpo della chiamata come nel Box; poi: una funzione da chiamare dopo (premio amici). */
const DOMANI31 = () => new Date(Date.now() + 31 * 864e5).toISOString().slice(0, 10);
const LIVELLI_OMAGGIO = [['pro', 'Pro'], ['base', 'Base']];
FUNZIONI.utenti.push(
  { id: 'admin', t: 'Chiedi: accesso amministratore', edge: { fn: 'admin-utenti', azione: 'ruolo' }, campi: [['admin', 'Amministratore (Box e app completa)', 'bool']],
    val: r => ({ admin: !!r.is_admin }), corpo: (r, v) => ({ user_id: r.user_id, admin: !!v.admin }), quando: r => !!r.user_id },
  // RENTAL-OMAGGIO-01 (Salvo, 18/12/2026 17:34): il «livello» è solo KartLab Pro; il Rental si regala a parte, per un periodo
  // (es. un anno ai KartLabber). Passa da Approvazioni come gli altri omaggi.
  // RENTAL-OMAGGIO-02 (Direzione, 19/12/2026): scrittura vera con comune.omaggio_rental_concedi (migrazione 20261220090000):
  // diritto keibox_rental, origine «amministratore», tutte le piste, fino alla data scelta, motivo e chi l'ha dato; la funzione
  // risponde con la riga scritta e Approvazioni la controlla. Revocabile con comune.omaggio_rental_revoca. Non è un Pass: niente incassi.
  { id: 'rental_omaggio', t: 'Chiedi: KartLab Rental in omaggio', approvazione: true, rpc: 'omaggio_rental_concedi', schema: 'comune',
    chiavi: ['p_utente', 'p_fino', 'p_motivo'],
    campi: [['fino', 'Fino al', 'data'], ['motivo', 'Motivo (es. KartLabber)', 'testo']], obbl: ['fino', 'motivo'],
    val: () => ({ fino: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10) }),
    controlla: v => v.fino && v.fino < new Date().toISOString().slice(0, 10) ? 'La data di fine non può essere nel passato'
      : (v.motivo || '').trim().length < 3 ? 'Scrivi il motivo (almeno 3 lettere)' : null,
    args: (r, v) => ({ p_utente: r.user_id, p_fino: v.fino, p_motivo: (v.motivo || '').trim() }),
    quando: r => !!r.user_id, nota: 'Vale su tutte le piste fino alla data scelta (23:59). Non tocca KartLab Pro né Stripe e non conta negli incassi.' },
  { id: 'rental_omaggio_togli', t: 'Chiedi: togli il Rental in omaggio', approvazione: true, rpc: 'omaggio_rental_revoca', schema: 'comune',
    chiavi: ['p_utente', 'p_motivo'], campi: [['motivo', 'Motivo della revoca', 'testo']], obbl: ['motivo'],
    controlla: v => (v.motivo || '').trim().length < 3 ? 'Scrivi il motivo (almeno 3 lettere)' : null,
    args: (r, v) => ({ p_utente: r.user_id, p_motivo: (v.motivo || '').trim() }),
    quando: r => !!r.user_id, nota: 'Toglie subito gli omaggi Rental attivi del pilota. Pass e abbonamenti pagati non si toccano.' },
  { id: 'piano', t: 'Chiedi: livello in omaggio', edge: { fn: 'admin-utenti', azione: 'piano' }, campi: [['piano', 'Livello', 'sel', LIVELLI_OMAGGIO], ['fino', 'Fino al (vuoto = senza scadenza)', 'data']],
    val: () => ({ piano: 'pro' }), corpo: (r, v) => ({ user_id: r.user_id, piano: v.piano, fino: v.fino || null }), quando: r => !!r.user_id },
  { id: 'togli_piano', t: 'Chiedi: togli l’omaggio', edge: { fn: 'admin-utenti', azione: 'togli_piano' }, corpo: r => ({ user_id: r.user_id }), quando: r => !!r.user_id },
  { id: 'fondatore', t: 'Chiedi: rendilo fondatore', edge: { fn: 'admin-utenti', azione: 'fondatore' },
    campi: [['numero', 'Numero (vuoto = il primo libero)', 'num'], ['nome', 'Nome sul sito', 'testo'], ['categoria', 'Categoria', 'testo'], ['mostra', 'Mostra sul sito', 'bool']],
    val: r => ({ nome: r.nome, mostra: true }), corpo: (r, v) => ({ user_id: r.user_id, numero: v.numero || null, nome: v.nome || '', categoria: v.categoria || '', mostra: !!v.mostra }), quando: r => !!r.user_id },
  { id: 'togli_fondatore', t: 'Chiedi: togli dai fondatori', edge: { fn: 'admin-utenti', azione: 'togli_fondatore' }, corpo: r => ({ user_id: r.user_id, conferma: 'TOGLI' }), quando: r => !!r.user_id,
    nota: 'Toglie il badge, non l’abbonamento né lo sconto su Stripe.' },
  { id: 'sospendi', t: 'Chiedi: sospendi l’account', edge: { fn: 'admin-utenti', azione: 'sospendi' }, corpo: r => ({ user_id: r.user_id, conferma: true }), quando: r => !!r.user_id, pericolo: true },
  { id: 'elimina', t: 'Chiedi: elimina l’account', edge: { fn: 'admin-utenti', azione: 'elimina' }, corpo: r => ({ user_id: r.user_id, conferma: 'ELIMINA', forza: false }), quando: r => !!r.user_id, pericolo: true,
    nota: 'Se ha un abbonamento attivo su Stripe la funzione si ferma: va disdetto prima.' },
);
FUNZIONI.team.push(
  { id: 'pilota', t: 'Chiedi: aggiungi un pilota al team', edge: { fn: 'team-spazio', azione: 'admin_aggiungi_pilota' },
    campi: [['nome', 'Nome del pilota', 'testo'], ['email', 'Email (se è già iscritto)', 'testo'], ['numero', 'Numero di gara', 'testo'], ['categoria', 'Categoria', 'testo'], ['telaio', 'Telaio', 'testo'], ['motore', 'Motore', 'testo'], ['logger', 'Cronometro', 'testo']],
    obbl: ['nome'], corpo: (r, v) => Object.fromEntries(Object.entries({ team: r.id, ...v }).filter(([, x]) => x !== null && x !== '')), quando: r => !!r.id },
  { id: 'codice', t: 'Chiedi: codice sconto Stripe del team', edge: { fn: 'stripe-team', azione: 'crea' }, campi: [['codice', 'Codice (maiuscole e numeri)', 'testo'], ['sconto', 'Sconto % (lo decide Salvo, da 1 a 90)', 'testo']], obbl: ['codice', 'sconto'],
    controlla: v => /^[A-Z0-9]{3,30}$/.test(v.codice || '') ? (/^[1-9][0-9]?$/.test(String(v.sconto || '')) && +v.sconto <= 90 ? null : 'Lo sconto è un numero intero da 1 a 90') : 'Il codice va in maiuscole e numeri, da 3 a 30', corpo: (r, v) => ({ team: r.id, codice: v.codice, sconto: +v.sconto }), quando: r => !!r.id },
);
FUNZIONI.teamcontatti = [
  { id: 'crea', t: 'Chiedi: crea lo spazio del team', edge: { fn: 'team-spazio', azione: 'admin_crea_team' }, corpo: r => ({ nome: r.nome, manager_email: null, livello: 0, posti: 0, nota: 'Da Team da contattare' }), quando: r => !!r.nome },
];
FUNZIONI.amici = [
  { id: 'dato', t: 'Segna il premio come dato', rpc: 'admin_amico_premiato', chiavi: ['p_id'], args: r => ({ p_id: r.id }), quando: r => r.abbonato && !r.premiato_il && r.invitante_paga },
  { id: 'premio', t: 'Chiedi: dai 1 mese di Pro', edge: { fn: 'admin-utenti', azione: 'piano' }, corpo: r => ({ user_id: r.invitante, piano: 'pro', fino: DOMANI31() }),
    poi: r => ({ rpc: 'admin_amico_premiato', args: { p_id: r.id } }), quando: r => r.abbonato && !r.premiato_il && !r.invitante_paga && !!r.invitante },
];
FUNZIONI.news = [
  { id: 'invia', generale: true, t: 'Chiedi: manda subito le notizie in coda', edge: { fn: 'news-invia', azione: 'invia' }, corpo: () => ({}),
    nota: 'Senza questa richiesta le notizie con «Manda ai piloti» partono comunque entro 10 minuti.' },
];
FUNZIONI.sistema = [
  { id: 'mappe', generale: true, t: 'Salva la chiave delle mappe Google', rpc: 'admin_maps_key_set', chiavi: ['p_key'], campi: [['p_key', 'Chiave Google Maps (vuota = mappa Esri)', 'testo']], args: (r, v) => ({ p_key: v.p_key || '' }) },
];
// DASH-FACTORY-01: le scritture di Factory (solo per la barriera: i moduli sono in factory.js)
FUNZIONI.factory = [
  { id: 'imposta', rpc: 'admin_factory_imposta', chiavi: ['p_team', 'p_attivo', 'p_fine', 'p_piloti', 'p_nota'] },
  { id: 'membro', rpc: 'admin_factory_membro', chiavi: ['p_team', 'p_email', 'p_ruolo', 'p_pilota'], valori: { p_ruolo: ['manager', 'meccanico'] } },
  { id: 'togli', rpc: 'admin_factory_togli', chiavi: ['p_team', 'p_user'] },
  { id: 'pilota', rpc: 'admin_factory_pilota', chiavi: ['p_pilota', 'p_attivo'] },
  { id: 'vetrina', rpc: 'admin_team_vetrina_imposta', chiavi: ['p_team', 'p_visibile'] },   // TEAM-VISIBILE-01
];
/** Edge Functions ammesse, con le azioni e i campi del corpo: la barriera di kartlab-lettura.js non lascia passare altro. */
export const EDGE = Object.freeze({
  'admin-utenti': { ruolo: ['user_id', 'admin'], piano: ['user_id', 'piano', 'fino'], togli_piano: ['user_id'], fondatore: ['user_id', 'numero', 'nome', 'categoria', 'mostra'],
    togli_fondatore: ['user_id', 'conferma'], sospendi: ['user_id', 'conferma'], riattiva: ['user_id'], reset: ['user_id'], conferma: ['user_id'], elimina: ['user_id', 'conferma', 'forza'] },
  'team-spazio': { admin_crea_team: ['nome', 'manager_email', 'livello', 'posti', 'nota'], admin_aggiungi_pilota: ['team', 'nome', 'email', 'numero', 'categoria', 'telaio', 'motore', 'logger'] },
  'stripe-team': { crea: ['team', 'codice', 'sconto'] },
  'news-invia': { invia: [] },
});

function POWERED_CAMPI() {
  return [['nome', 'Partner', 'testo'], ['prodotto', 'Prodotto', 'sel', S('rental', 'pro', 'tutti')], ['posizione', 'Dove', 'sel', [['home', 'Home'], ['fine_turno', 'Fine turno'], ['riepilogo', 'Riepilogo'], ['sito', 'Sito']]],
    ['pista_id', 'Solo sulla pista (codice del catalogo, facoltativo)', 'testo'], ['logo_url', 'Logo (URL)', 'testo'], ['link', 'Link', 'testo'], ['dal', 'Dal', 'data'], ['al', 'Al', 'data'],
    ['autorizzato', 'Autorizzato dal partner', 'bool'], ['attivo', 'Attivo', 'bool'], ['note', 'Note', 'testo']];
}
/** Funzioni che scrivono: la barriera le accetta solo con questi argomenti (e la lettura dell'agenda con p_azione «lista»). */
export const RPC_SCRITTURA = (() => {
  const m = new Map();
  for (const f of Object.values(FUNZIONI).flat().filter(f => f.rpc)) {
    const x = m.get(f.rpc) || { nome: f.rpc, schema: f.schema || 'karting', chiavi: new Set(), valori: {} };
    (f.chiavi || []).forEach(k => x.chiavi.add(k)); Object.assign(x.valori, f.valori || {}); m.set(f.rpc, x);
  }
  return Object.freeze([...m.values()].map(x => Object.freeze({ ...x, chiavi: [...x.chiavi] })));
})();
SCRITTURE.push({ m: 'POST', tab: 'wa_inviati', campi: ['user_id', 'tipo'], fissi: { tipo: 'fine_prova' } });
/** Voci che si leggono con una funzione in un altro schema (Powered by e Affiliazioni: «comune»). */
export const SCHEMA_RPC = Object.freeze({ ...Object.fromEntries(Object.values(VOCI_KLP).filter(v => v.rpc && v.schema).map(v => [v.rpc, v.schema])), omaggi_rental: 'comune' });

/** Elenco chiuso delle letture permesse (calcolato dopo tutte le voci, Fase A compresa): lo usa la barriera per rifiutare tutto il resto. */
export const RPC_LETTURA = Object.freeze([...new Set(Object.values(VOCI_KLP).filter(v => v.rpc && !RPC_SCRITTURA.some(w => w.nome === v.rpc)).map(v => v.rpc).concat(['is_admin', 'admin_team_vetrina', 'admin_oggi_dettaglio', 'admin_scout_dettaglio', 'omaggi_rental', 'admin_cerca_utenti']))]);
export const TABELLE_LETTURA = Object.freeze([...new Set(Object.values(VOCI_KLP).filter(v => v.tab).map(v => (v.schema ? v.schema + '.' : '') + v.tab).concat(['chat_msg', 'piste', 'tracciati', 'comune.circuiti', 'comune.organizzazioni', 'comune.org_moduli', 'comune.rental_config']))]);
