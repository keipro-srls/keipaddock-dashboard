// KeiPaddock · dati DIMOSTRATIVI delle voci di KartLab Pro (nomi, numeri e testi inventati, nessun dato vero).
// Hanno la stessa forma dei dati veri (colonne delle tabelle e delle funzioni del Box), così la schermata non cambia
// quando si accende la lettura dei dati veri.

const NOMI = ['Marco Rinaldi', 'Giulia Ferro', 'Luca Amato', 'Sara Conti', 'Davide Greco', 'Elena Russo', 'Paolo Neri', 'Chiara Vitale', 'Andrea Galli', 'Marta Leone', 'Simone Costa', 'Irene Marino'];
const PISTE = ['Triscina', 'Pista del Lago', 'Ciriè', 'Sarno', 'La Conca', 'Siena', 'Val Vibrata', 'Castelletto'];
const g = (n) => new Date(Date.UTC(2026, 11, 1, 9, 30) - n * 864e5).toISOString();
const mail = (n) => n.toLowerCase().replace(/\s+/g, '.') + '@esempio.it';
const tel = (i) => '+39 333 000 ' + String(100 + i).padStart(4, '0');
const pick = (a, i) => a[i % a.length];
const righe = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const DEMO = {
  panoramica: () => ({ iscritti_oggi: 4, iscritti_7g: 31, prove_attive: 18, prove_in_scadenza: 3, abbonati_pro: 42, pagamenti_aperti: 2, caricamenti_oggi: 9, giri_oggi: 214,
    ultimi_iscritti: righe(4, i => ({ nome: pick(NOMI, i), quando: g(i / 6), origine: pick(['Meta', 'Google', 'Scout', 'Diretto'], i) })) }),
  statistiche: () => ({ giorni: 30, iscritti: 118, confermati: 104, attivi: 236, caricamenti: 412, giri: 9850, visite_sito: 6420, download_app: 87,
    per_origine: [{ origine: 'Meta', iscritti: 52 }, { origine: 'Google', iscritti: 29 }, { origine: 'Scout', iscritti: 21 }, { origine: 'Diretto', iscritti: 16 }] }),
  sessioni: () => righe(14, i => ({ data: g(i % 7), nome: pick(NOMI, i), pista: pick(PISTE, i), sessione: 'Turno ' + (1 + i % 4), giri: 8 + i % 9, best: 48.412 + (i % 7) * 0.317, file_origine: pick(['Alfano', 'MyChron', 'Starlane', 'AiM'], i) })),

  utenti: () => righe(24, i => ({ nome: pick(NOMI, i) + (i >= 12 ? ' (2)' : ''), email: mail(pick(NOMI, i) + i), piano: pick(['free', 'pro', 'pro', 'free', 'racing'], i), stato_abb: pick(['prova', 'attivo', 'attivo', null, 'attivo'], i), creato: g(3 + i * 4), ultimo_accesso: g(i % 9), giri: i % 5 === 3 ? 0 : 40 + i * 37 })),
  beta: () => righe(8, i => ({ nome: pick(NOMI, i + 3), email: mail(pick(NOMI, i + 3)), codice: pick(['BETA2026', 'TRISCINA', 'TEAMSUD'], i), attivato_il: g(40 + i * 3), scade_il: g(-50 + i * 3), giorni_attivi: 12 + i * 2, turni: 6 + i * 3 })),
  codici: () => [{ codice: 'BETA2026', attivo: true, livello: 4, giorni: 90, usati: 5, max_usi: 5, note: 'Primi beta tester' }, { codice: 'TRISCINA', attivo: true, livello: 4, giorni: 30, usati: 2, max_usi: 20, note: 'Giornata in pista' }, { codice: 'TEAMSUD', attivo: false, livello: 4, giorni: 60, usati: 7, max_usi: 10, note: null }],
  team: () => ({ team: 6, posti_totali: 38, posti_usati: 29, team_elenco: [{ nome: 'Team Etna Racing', livello: 'Pro', posti: 8, piloti: 7, chi_paga: 'team' }, { nome: 'Kart Club Trapani', livello: 'Pro', posti: 6, piloti: 6, chi_paga: 'piloti' }, { nome: 'Scuderia Lago', livello: 'Pro', posti: 10, piloti: 7, chi_paga: 'team' }] }),
  scout: () => righe(5, i => ({ nome: pick(NOMI, i + 6), codice: 'SC' + (11 + i), zona: pick(['Sicilia ovest', 'Campania', 'Lazio', 'Piemonte', 'Puglia'], i), attivo: i !== 4, iscritti: 3 + i * 4, paganti: 1 + i, pagato_cent: null, telefono: tel(i) })),
  amici: () => ({ inviti: 64, iscritti_da_invito: 22, premiati: 9, ultimi_premi: righe(3, i => ({ chi: pick(NOMI, i + 2), amico: pick(NOMI, i + 7), quando: g(i * 5), premio: '1 mese di Pro' })) }),
  lead: () => righe(10, i => ({ creato: g(i / 2), nome: pick(NOMI, i + 1), email: mail(pick(NOMI, i + 1)), telefono: tel(i + 20), cronometro: pick(['Alfano', 'MyChron', 'Nessuno'], i), categoria: pick(['X30', 'Rotax', 'Mini', 'KZ'], i), campagna: pick(['Inizia · novembre', 'Hunt the tenth'], i) })),
  gokart: () => righe(9, i => ({ marca: pick(['Tony Kart', 'CRG', 'Kart Republic', 'Birel ART', 'Italcorse'], i), modello: pick(['Racer 401', 'Road Rebel', 'KR2', 'RY30', 'Ital One'], i), anno: String(2021 + i % 5), categoria: pick(['X30', 'Rotax', 'KZ'], i), motore: pick(['IAME X30', 'Rotax Max', 'TM KZ10'], i), setup_propri: 1 + i % 4 })),

  abbonamenti: () => righe(16, i => ({ email: mail(pick(NOMI, i) + i), piano: pick(['pro', 'pro', 'racing'], i), stato: pick(['active', 'active', 'trialing', 'canceled', 'past_due'], i), prezzo_cent: null, durata_mesi: pick([1, 12, 1], i), fine_periodo: g(-10 - i * 3), disdetta_a_fine: i % 6 === 5, livemode: i % 8 !== 7 })),
  fondatori: () => righe(12, i => ({ numero: i + 1, nome: pick(NOMI, i), categoria: pick(['X30', 'Rotax', 'Mini', 'KZ'], i), mostra: i % 3 !== 2, email: mail(pick(NOMI, i)), importo_cent: null, created_at: g(60 - i * 3) })),
  preventivo: () => righe(4, i => ({ creato: g(i * 6), team: pick(['Team Etna Racing', 'Scuderia Lago', 'Kart Club Trapani', 'Racing Sud'], i), destinatario: pick(NOMI, i + 4), telefono: tel(i + 40), stato: pick(['inviato', 'bozza', 'accettato', 'inviato'], i), inviato_il: i === 1 ? null : g(i * 6) })),

  news: () => righe(6, i => ({ pubblicata_il: g(i * 4), tipo: pick(['app', 'pista', 'magazine'], i), titolo: pick(['Aggiornamento app · versione 2.0.4', 'Nuova pista: Val Vibrata', 'Lezione di pista: Triscina curva 4'], i), in_app: true, push: i % 2 === 0, email: i % 3 === 0, stato_invio: pick(['inviata', 'inviata', 'bozza'], i) })),
  email: () => ({ ultime_24_ore: 37, consegnate: 34, aperte: 19, problemi: [{ destinatario: 'p***@esempio.it', oggetto: 'La tua prova finisce domani', stato: 'rimbalzata' }, { destinatario: 'l***@esempio.it', oggetto: 'Benvenuto in KartLab Pro', stato: 'in ritardo' }] }),
  whatsapp: () => ({ pagamento_a_meta: 2, ha_cliccato_la_mail: 3, fine_prova: 4, com_e_andata: 5, non_ha_caricato: 6, elenco: righe(5, i => ({ pilota: pick(NOMI, i + 5), motivo: pick(['Fine prova', 'Pagamento a metà', 'Ha cliccato la mail', 'Non ha caricato'], i), da: g(i / 3) })) }),
  messaggi: () => righe(7, i => ({ stato: pick(['nuovo', 'letto', 'risposto'], i), created_at: g(i * 1.5), nome: pick(NOMI, i + 8).split(' ')[0], cognome: pick(NOMI, i + 8).split(' ')[1], email: mail(pick(NOMI, i + 8)), motivo: pick(['Team', 'Pista', 'Altro'], i), oggetto: pick(['Prezzi per 8 piloti', 'La mia pista non c’è', 'Cronometro non letto'], i) })),
  chat: () => righe(8, i => ({ user_id: '00000000-0000-4000-8000-00000000000' + i, ultimo: g(i / 4), nome: pick(NOMI, i + 2), email: mail(pick(NOMI, i + 2)), ultimo_ruolo: pick(['pilota', 'max', 'staff'], i), ultimo_testo: pick(['Come leggo i giri dell’Alfano?', 'Dove perdo in curva 3?', 'Ti ho risposto in chat'], i), n: 3 + i * 2, da_leggere: i % 3 === 0 ? 1 : 0 })),
  campione: () => righe(5, i => ({ id: 100 + i, letta_il: i ? g(i) : null, risposta: i % 3 === 2 ? 'Prova a frenare un metro dopo e cerca la corda più tardi.' : null, created_at: g(i * 2), nome: pick(NOMI, i + 4), nome_video: pick(['nome', 'iniziali', 'niente'], i), testo: pick(['Come si imposta la curva 1 di Triscina?', 'Pressione gomme con il freddo?', 'Quando anticipare la frenata?'], i), stato: pick(['nuova', 'letta', 'risposta'], i), risposta_il: i % 3 === 2 ? g(i) : null })),
  videochiamate: () => ({ prenotate: 3, prossime: righe(3, i => ({ pilota: pick(NOMI, i + 9), quando: g(-1 - i), tema: pick(['Prima lettura dei dati', 'Setup', 'Team'], i) })) }),
  richieste: () => righe(6, i => ({ stato: pick(['nuova', 'fatta', 'in corso'], i), created_at: g(i * 3), tipo: pick(['pista', 'telaio', 'gomme'], i), nome: pick(['Kartodromo di Esempio', 'Ital One 2026', 'Vega XH3'], i), dettagli: 'Segnalata dall’app' })),

  social: () => righe(7, i => ({ quando: g(-i), canale: pick(['Facebook', 'Instagram'], i), testo: pick(['BASTA SCUSE. GUARDA DOVE PERDI TEMPO.', 'La linea di Triscina, curva per curva.', 'Il cronometro non mente.'], i), stato: pick(['programmato', 'da approvare', 'uscito'], i), pubblicato_il: i % 3 === 2 ? g(i) : null })),
  blog: () => righe(6, i => ({ pubblicato: i !== 0, pubblicato_il: g(i * 7), titolo: pick(['Pressione gomme kart: come sceglierla', 'Leggere i dati dell’Alfano', 'Frenare più tardi senza perdere l’uscita'], i), categoria: pick(['Gomme', 'Telemetria', 'Setup'], i) })),
  pagine: () => ['Home', 'Prezzi', 'Per i team', 'Piste', 'Blog', 'Contatti'].map((n, i) => ({ ordine: i + 1, nome: n, slug: '/' + (i ? n.toLowerCase().replace(/\s+/g, '-') : ''), attiva: true, aggiornato: g(i * 9) })),

  piste: () => PISTE.map((n, i) => ({ approvato: i !== 7, nome: n, citta: pick(['Campobello di Mazara', 'Viterbo', 'Ciriè', 'Sarno', 'Roma', 'Siena', 'Teramo', 'Castelletto'], i), regione: pick(['Sicilia', 'Lazio', 'Piemonte', 'Campania', 'Lazio', 'Toscana', 'Abruzzo', 'Piemonte'], i), paese: 'IT', lunghezza_m: 1000 + i * 73, omologazione: i % 2 ? 'ACI Sport' : null })),
  tracciati: () => PISTE.map((n, i) => ({ nome: n, citta: null, stato: pick(['approvato', 'approvato', 'bozza'], i), bozza: i % 3 === 2, lunghezza_m: 1000 + i * 73, giri_gps: 120 * (8 - i), validazione_gps: pick(['buona', 'da controllare'], i), versioni: 1 + i % 4 })),
  pistecoda: () => righe(3, i => ({ nome: pick(['Kartodromo di Esempio', 'Pista Sole', 'Circuito delle Saline'], i), segnalazioni: 1 + i, stato: pick(['da decidere', 'candidato doppione', 'da decidere'], i), arrivata: g(i * 2) })),
  gare: () => righe(8, i => ({ data_inizio: g(-7 * (i + 1)).slice(0, 10), titolo: pick(['Trofeo di Natale', 'Campionato Regionale · prova 1', 'Endurance 3 ore'], i), pista_nome: pick(PISTE, i), regione: pick(['Sicilia', 'Lazio', 'Piemonte', 'Campania'], i), categorie: ['X30', 'Rotax'].slice(0, 1 + i % 2), pubblicato: true, verificato: i % 2 === 0 })),
  classifiche: () => righe(5, i => ({ serie: pick(['Regionale Sicilia', 'Trofeo Sud'], i), zona: pick(['Sicilia', 'Sud'], i), categoria: pick(['X30 Senior', 'Mini 60', 'KZ2', 'Rotax'], i), anno: 2026, aggiornata_al: '23/11/2026', minori: i === 1, pubblicato: true })),

  telai: () => righe(6, i => ({ approvato: true, marca: pick(['Tony Kart', 'CRG', 'Kart Republic', 'Birel ART', 'Italcorse', 'Praga'], i), modello: pick(['Racer 401', 'Road Rebel', 'KR2', 'RY30', 'Ital One', 'Dragon'], i), categorie: ['X30', 'Rotax'], fonte: 'Scheda del costruttore' })),
  motori: () => righe(5, i => ({ approvato: true, marca: pick(['IAME', 'Rotax', 'TM', 'Vortex', 'IAME'], i), modello: pick(['X30', 'Max Evo', 'KZ10', 'DVS', 'Swift'], i), categoria: pick(['X30', 'Rotax', 'KZ', 'OK', 'Mini'], i), fonte: 'Scheda del costruttore' })),
  sistema: () => righe(8, i => ({ ricevuto: g(i / 5), tipo: pick(['invoice.paid', 'customer.subscription.updated', 'checkout.session.completed'], i), livemode: true, esito: i === 5 ? 500 : 200, dettaglio: i === 5 ? 'Ritentato da Stripe' : 'ok' })),
};

export function demoVoce(id) { return DEMO[id] ? DEMO[id]() : null; }
