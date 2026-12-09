// Una riga sotto il titolo di ogni pagina del Manager: cosa fa quella funzione (Salvo, 08/12/2026 20:48: «metti una mini descrizione ogni funzione»).
// Chiave: il titolo della pagina; se manca, la voce del menu.
export const DESCRIZIONI = {
  // voci del menu
  oggi: 'La giornata della pista: chi arriva, cosa c’è da gestire adesso, le urgenze in cima.',
  corse: 'Crei turni e Mini GP con un codice di 5 cifre: i piloti entrano dall’app e i tempi arrivano qui.',
  calendario: 'Il mese della pista: aperture, chiusure, posti vendibili e turni prenotati giorno per giorno.',
  prenotazioni: 'Le prenotazioni del giorno per orario o per kart: confermi, sposti, segni l’arrivo.',
  nuova: 'Prenoti al banco o al telefono: kart, piloti, turni e orario libero.',
  esiti: 'Per chi ha prenotato da KeiPaddock: segni se si è presentato, entro 12 ore dal turno.',
  gare: 'Gare e campionati della pista: iscrizioni, quote e piloti iscritti.',
  mezzi: 'I tuoi kart: quanti sono, quanti fermi, durata e prezzo dei turni. Cambi tutto con un tocco.',
  gestione: 'Configurazione e controllo: catalogo, sede, personale, statistiche, notifiche.',
  valore: 'Cosa ti ha portato KeiPaddock nel mese: turni, piloti, mancate presentazioni e quota.',
  clienti: 'La rubrica dei clienti della sede: visite, mancate presentazioni, lingua e note.',
  sicurezza: 'Fermi la pista o un kart per sicurezza, in due tempi; la riapertura passa sempre dalle verifiche.',
  schermo: 'La classifica da mostrare sul televisore della pista: si aggiorna da sola.',
  // pagine interne
  'Turni e Mini GP': 'Crei turni e Mini GP con un codice di 5 cifre: i piloti entrano dall’app e i tempi arrivano qui.',
  'Oggi': 'Turni e Mini GP di oggi: in pista, da confermare, finiti. Tocca una riga per aprirla.',
  'Nuovo turno': 'Scegli kart e durata: compaiono codice e QR, il pilota li scrive nell’app e parte.',
  'Mini GP': 'Una gara tra amici: quanti piloti, a giri o a tempo, prezzo a pilota. Un codice per tutti.',
  'Listino': 'I prezzi dei turni per kart e durata, e il prezzo a pilota del Mini GP. Si paga alla cassa.',
  'Clienti della pista': 'Chi ha girato da te con l’app: turni fatti, ultima volta, giro migliore.',
  'Corsa': 'Il turno o il Mini GP dal vivo: chi è entrato, giri, bandiere, penalità e conferma finale.',
  'Analisi della sessione': 'Una scheda per pilota: cosa ha fatto bene, cosa no, cosa migliorare. Da stampare.',
  'Proponi alternative': 'L’orario chiesto è pieno: proponi al cliente gli orari liberi più vicini.',
  'Nuova gara': 'Data, tipo di gara, posti e quota d’iscrizione: la gara compare su KeiPaddock.',
  'Catalogo completo': 'Kart e moto, servizi e listini, servizi aggiuntivi, tipologie, archivio.',
  'Configurazione sede': 'Dati generali, grafica della pagina, regole delle prenotazioni, tracciamenti.',
  'Personale e autorizzazioni': 'Chi lavora in pista e cosa può fare. Lo decide solo il Titolare.',
  'Attrezzature': 'Action camera, mentoniere e altre unità, con lo storico.',
  'Dashboard statistica': 'Andamento di prenotazioni, presenze e valore.',
  'Centro reputazione': 'Recensioni verificate, gradimento e risposte.',
  'Valore generato da KeiPRO': 'Turni ed extra arrivati dai canali KeiPRO.',
  'Notifiche': 'Conferme, promemoria e avvisi al gestore.',
  'Integrazioni': 'Collegamenti autorizzati e loro stato.',
};
export const descrizione = (voce, titolo) => DESCRIZIONI[titolo] || DESCRIZIONI[voce] || null;
