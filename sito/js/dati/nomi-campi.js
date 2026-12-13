// Nomi chiari dei campi che arrivano dal database di KartLab Pro (Salvo, 10/12/2026: «cosa manca per essere top?» punto 2).
// Le voci del Box senza colonne scelte mostravano i nomi tecnici («Reg oggi», «Mail click», «Fine ts»): qui il nome in italiano.
// Un campo che non è qui si mostra come prima (trattini bassi in spazi, prima lettera maiuscola).
export const NOMI_CAMPI = {
  // persone e account
  user_id: 'Codice account', nome: 'Nome', email: 'Email', telefono: 'Telefono', prov: 'Accesso con', origine: 'Arrivato da', ruolo: 'Ruolo', tipo: 'Tipo',
  creato: 'Creato il', created_at: 'Creato il', aggiornato: 'Aggiornato il', updated_at: 'Aggiornato il', quando: 'Quando', il: 'Il', g: 'Giorno', giorno: 'Giorno',
  invitato_email: 'Amico invitato', invitante_email: 'Chi ha invitato', invitante_paga: 'Chi ha invitato paga', abbonato: 'L’amico si è abbonato', premiato_il: 'Premio dato il',
  // attività
  nuovi: 'Nuovi iscritti', attivi: 'Attivi', giri: 'Giri', turni: 'Turni', uscite: 'Giornate in pista', con_giri: 'Piloti con giri', con_setup: 'Piloti con setup', con_uscite: 'Piloti con giornate',
  best: 'Giro migliore', piste: 'Piste', pista: 'Pista', pista_best: 'Pista del giro migliore', ultima: 'Ultima volta in pista', cronometro: 'Cronometro', da: 'Dal',
  dati: 'In tutto', giorni: 'Giorno per giorno',
  // prova, pagamenti, WhatsApp
  posti: 'Posti fondatore rimasti', piloti: 'Piloti', pagato: 'Ha pagato', sospesa: 'Prova sospesa', fine_ts: 'Fine della prova', scritto: 'Scritto su WhatsApp il',
  mail_click: 'Ha cliccato la mail il', mail_aperta: 'Ha aperto la mail il', mail_bloccata: 'Mail bloccate',
  // email
  conti: 'Mail delle ultime 24 ore', bloccate: 'Indirizzi bloccati', problemi: 'Mail non consegnate', oggetto: 'Oggetto', motivo: 'Motivo',
  'email.sent': 'Mandate', 'email.delivered': 'Consegnate', 'email.opened': 'Aperte', 'email.clicked': 'Cliccate', 'email.bounced': 'Rimbalzate',
  'email.complained': 'Segnate come spam', 'email.delivery_delayed': 'In ritardo',
  // prodotti e soldi
  pro: 'KartLab Pro', rental: 'KartLab Rental', keipro: 'Tutta KeiPRO', affiliazioni: 'Piste affiliate (QR)', utenti: 'Utenti', abbonati: 'Abbonati', paganti: 'Paganti',
  disdette: 'Disdette', in_prova: 'In prova', registrazioni: 'Registrazioni', nuovi_abbonamenti: 'Abbonamenti nuovi', ricavo_mensile_cent: 'Ricavo mensile',
  iscritti: 'Iscritti', pro_e_rental: 'Con Pro e Rental', pass: 'Pass 24H', pass_ricavo_cent: 'Ricavo dei pass', verso_pro: 'Passati al Pro', tramite_pro: 'Rental incluso nel Pro',
  pass_ripetuti: 'Pass comprati più volte', pass_rimborsati: 'Pass rimborsati', pass_poi_abbonamento: 'Dal pass all’abbonamento', base_cent: 'Base', percentuale: 'Percentuale',
  scansioni: 'Scansioni del QR', circuito: 'Pista', slug: 'Indirizzo breve', importo_cent: 'Importo', prezzo_cent: 'Prezzo', incasso_cent: 'Incasso', quota_cent: 'Quota',
  // piste segnalate
  fonte: 'Fonte', stato: 'Stato', nome_proposto: 'Nome proposto', nome_provvisorio: 'Nome provvisorio', lat: 'Latitudine', lon: 'Longitudine', citta: 'Città', regione: 'Regione',
  paese: 'Paese', candidati: 'Piste simili', manca: 'Cosa manca', non_doppione: 'Non è un doppione', tipo_verificato: 'Tipo verificato', arricchito: 'Completata il',
  tentativi: 'Tentativi', prossimo_tentativo: 'Prossimo tentativo', ultimo_errore: 'Ultimo errore', registro: 'Storia',
  // comuni
  n: 'Quanti', totale: 'Totale', note: 'Note', nota: 'Nota', testo: 'Testo', link: 'Link', canale: 'Canale', esito: 'Esito', errore: 'Errore', v: 'Visite', reg: 'Registrazioni',
};
/** Valori di stato in italiano (piste segnalate, pagamenti, abbonamenti). */
export const NOMI_VALORI = {
  da_completare: 'Da completare', in_coda: 'In coda', fatta: 'Fatta', scartata: 'Scartata', doppione: 'Doppione', giri: 'Dai giri dei piloti', segnalazione: 'Segnalata da un pilota',
  active: 'Attivo', trialing: 'In prova', past_due: 'In ritardo', canceled: 'Chiuso', unpaid: 'Non pagato', incomplete: 'Incompleto',
};
