// Regolamento Sprint SWS Rent Cup Triscina 2026 (PDF del circuito, caricato da Salvo l'11/12/2026).
// È il regolamento DELLA PISTA, dentro il Formato SWS Sprint (core/sws_2027.js): qui solo i dati, un solo punto da aggiornare.
// Dove il PDF si contraddice vale la parte «Format Gara» e la locandina (qualifica 15 minuti, gara 20 giri); gli orari del PDF restano senza durata.

export const REG = {
  id: 'triscina_sprint_2026',
  nome: 'Sprint SWS Rent Cup Triscina 2026',
  sotto: 'regolamento della pista: 4 categorie, 8 prove, 2 scarti',
  titolo: 'Campionato Sprint SWS Rent Cup Triscina',
  stagione: '2026',
  pista: /triscina/i,                     // si propone solo nel Manager di Triscina
  kart: 'SODI 390 RT10',
  quota: '60',
  inizio: '14:30',                        // apertura iscrizioni; gare dalle 16:30
  scarti: 2,
  prove: ['2026-02-07', '2026-04-11', '2026-05-09', '2026-06-20', '2026-09-26', '2026-10-24', '2026-11-21', '2026-12-19'],
  categorie: [
    ['Junior Pro', 'da 15 a 25 anni compiuti'],
    ['Junior Gentleman', 'da 15 a 25 anni compiuti, con poca esperienza di gare in kart'],
    ['Pro', 'da 26 anni compiuti'],
    ['Gentleman', 'da 26 anni compiuti, con poca esperienza di gare in kart'],
  ],
  // punti di gara per categoria, dal 1° al 30°
  punti: [60, 55, 52, 49, 46, 43, 40, 38, 36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1],
  bonusQualifica: [10, 6, 4, 3, 2, 1],    // dal 1° al 6° tempo in qualifica
  sws: { libere: 0, qualifica: 15, finale: 30, indoor: false, giri: 20 },
  programma: [
    ['14:30', 'Apertura iscrizioni (fino alle 16:00)'],
    ['16:30', 'Qualifica Junior Gentleman'], ['16:50', 'Qualifica Junior Pro'], ['17:10', 'Qualifica Gentleman'], ['17:30', 'Qualifica Pro'],
    ['17:50', 'Gara Junior Gentleman'], ['18:30', 'Gara Junior Pro'], ['19:10', 'Gara Gentleman'], ['19:50', 'Gara Pro'],
    ['20:30', 'Premiazione: i primi 3 di ogni categoria'],
  ],
  regole: [
    'Gara individuale aperta a tutti, dai 15 anni compiuti (eccezioni a discrezione dell’organizzatore). Ogni prova dà diritto al punteggio SWS.',
    'Kart SODI 390 RT10. Tuta e casco a disposizione di chi non li ha; il casco è obbligatorio.',
    'Qualifica 15 minuti con un cambio kart obbligatorio di 1:30 tra il 5° e il 10° minuto.',
    'Gara 20 giri con un cambio kart obbligatorio di 1:30 tra il 7° e il 14° minuto.',
    'Partenza da fermo sul rettilineo principale, su 2 file, allo sventolare della bandiera italiana.',
    'Peso minimo 84 kg con tuta e casco; chi pesa meno usa le zavorre fino a 30 kg. Tolleranza 0. Pesa unica subito dopo la bandiera a scacchi.',
    'Radio e cartelli vietati. Con la pioggia si corre lo stesso, con le gomme da asciutto.',
    'Penalità: sottopeso 5 secondi per ogni kg mancante; pit non fatto 3 giri; tempo in pit 15 secondi più il tempo guadagnato; mancata pesa esclusione; partenza anticipata e comportamento scorretto 5 secondi o multipli. Si scontano a fine gara nel cronometraggio.',
    'Esclusione per comportamento violento, linguaggio offensivo, taglio dei settori di pista, ritorsioni in pista.',
    'Punti di gara per categoria: 60, 55, 52, 49, 46, 43, 40, 38, 36, 34… fino a 1 punto al 30°. Bonus qualifica: 10, 6, 4, 3, 2, 1 ai primi 6 tempi.',
    'Campionato su 8 prove con 2 risultati scartati. Le decisioni dell’organizzatore sono insindacabili.',
  ],
};

/** Titolo della prova n (1..8): l'ultima è la Finale. */
export const titoloProva = (n, tot = REG.prove.length) => (n === tot ? 'Finale ' : n + 'ª prova · ') + REG.titolo + ' ' + REG.stagione;
/** La prossima prova dal giorno dato (per la tappa singola): se sono tutte passate, l'ultima. */
export const prossima = (oggi) => { const i = REG.prove.findIndex(d => d >= oggi); return i < 0 ? REG.prove.length : i + 1; };
