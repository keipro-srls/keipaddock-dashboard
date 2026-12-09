// KeiPaddock · KartLab Pro: le 33 voci del Box di kartlabpro.com/admin, in sola lettura (Salvo, 1/12/2026).
// Ogni voce dice da dove legge (funzione del database o tabella, schema «karting») e quali colonne mostra.
// Le fonti sono le stesse del Box (admin/index.html e js/admin-*.js, main b444a0a1); le funzioni sono tutte
// controllate come «non scrivono» (nessun insert, update o delete nel corpo, 1/12/2026).
// Colonne: [chiave, titolo, tipo]. Tipi: num, eur (centesimi), dt, dtt, bool, lung, pers (dato personale: lo vede
// solo chi può vedere i dati personali). Niente dati bancari, fiscali o chiavi dei dispositivi: quelle tabelle non sono in elenco.

export const GRUPPI_KLP = [
  { id: 'klp-oggi', titolo: 'Situazione', voci: ['panoramica', 'statistiche', 'sessioni'] },
  { id: 'klp-persone', titolo: 'Piloti e team', voci: ['utenti', 'beta', 'codici', 'team', 'scout', 'amici', 'lead', 'gokart'] },
  { id: 'klp-soldi', titolo: 'Abbonamenti', voci: ['abbonamenti', 'fondatori'] },
  { id: 'klp-comunicazione', titolo: 'Messaggi e notifiche', voci: ['news', 'email', 'whatsapp', 'messaggi', 'chat', 'campione', 'videochiamate', 'richieste'] },
  { id: 'klp-sito', titolo: 'Social e sito', voci: ['social', 'blog', 'pagine'] },
  { id: 'klp-piste', titolo: 'Piste e gare', voci: ['piste', 'tracciati', 'pistecoda', 'gare', 'classifiche'] },
  { id: 'klp-tecnica', titolo: 'Tecnica e sistema', voci: ['telai', 'motori', 'sistema'] },
];

const P = 'pers';
export const VOCI_KLP = {
  panoramica: { t: 'Panoramica', rpc: 'admin_oggi', sotto: 'Il riassunto di oggi: iscritti, prove, pagamenti, caricamenti.' },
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
  scout: { t: 'KLP Scout', rpc: 'admin_scout', cerca: ['nome', 'zona', 'codice'],
    col: [['nome', 'Scout'], ['codice', 'Codice'], ['zona', 'Zona'], ['attivo', 'Attivo', 'bool'], ['iscritti', 'Iscritti', 'num'], ['paganti', 'Paganti', 'num'], ['pagato_cent', 'Pagato', 'eur'], ['telefono', 'Telefono', P]] },
  amici: { t: 'Invita un amico', rpc: 'admin_amici', sotto: 'Inviti e premi (1 mese di Pro).' },
  lead: { t: 'Contatti Meta', tab: 'lead_meta', sel: 'id,creato,nome,email,telefono,cronometro,categoria,campagna,mandato_il,nota', ord: 'creato.desc', cerca: ['nome', 'campagna'],
    col: [['creato', 'Arrivato', 'dtt'], ['nome', 'Nome'], ['email', 'Email', P], ['telefono', 'Telefono', P], ['cronometro', 'Cronometro'], ['categoria', 'Categoria'], ['campagna', 'Campagna', 'lung']] },
  gokart: { t: 'Go-kart dei piloti', rpc: 'admin_gokart', cerca: ['marca', 'modello', 'motore'],
    col: [['marca', 'Marca'], ['modello', 'Modello'], ['anno', 'Anno'], ['categoria', 'Categoria'], ['motore', 'Motore'], ['setup_propri', 'Setup propri', 'num']] },

  abbonamenti: { t: 'Abbonamenti', tab: 'abbonamenti', sel: 'stripe_subscription,email,piano,stato,prezzo_cent,durata_mesi,fine_periodo,disdetta_a_fine,fondatore_numero,livemode,team,updated_at', ord: 'updated_at.desc', cerca: ['email', 'piano'], filtro: 'stato',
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
export const RPC_LETTURA = Object.freeze([...new Set(Object.values(VOCI_KLP).filter(v => v.rpc).map(v => v.rpc).concat(['is_admin', 'admin_oggi_dettaglio', 'admin_scout_dettaglio']))]);
/* chat_msg: il filo della chat di un pilota (Chat piloti); piste e comune.*: i circuiti KeiPaddock (sezione ikb-circuiti) */
export const TABELLE_LETTURA = Object.freeze([...new Set(Object.values(VOCI_KLP).filter(v => v.tab).map(v => (v.schema ? v.schema + '.' : '') + v.tab).concat(['chat_msg', 'piste', 'comune.circuiti', 'comune.organizzazioni', 'comune.org_moduli']))]);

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
