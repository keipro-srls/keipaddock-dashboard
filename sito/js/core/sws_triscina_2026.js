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

// ---------- regolamenti della pista configurabili (Salvo 11/12: «ogni pista lo modifica come crede, sempre sulla base di quello che dice Sodi»)
// Si salvano nella configurazione della sede (cfg.regolamentiSws); il regolamento di Triscina qui sopra è il modello di partenza.
/** Copia modificabile di un regolamento (date e regole comprese). */
export const copia = (r) => JSON.parse(JSON.stringify({ ...r, pista: undefined }));
/** Regolamento nuovo, dalle regole SWS 2027 (Sprint): la pista lo completa. */
export const nuovo = (anno) => ({ id: 'reg-' + Date.now().toString(36), nome: 'Regolamento Sprint SWS della pista', sotto: 'regolamento della pista', titolo: 'Campionato Sprint SWS', stagione: String(anno),
  kart: 'SODI Rental', quota: '', inizio: '16:30', scarti: 0, prove: [], categorie: [], punti: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], bonusQualifica: [],
  sws: { libere: 8, qualifica: 8, finale: 15, indoor: false, giri: null }, programma: [], regole: [] });
/** Regolamenti proposti a una pista: i suoi salvati, più il modello di Triscina se la pista è Triscina e non l'ha già salvato. */
export function perPista(salvati, nomePista) {
  const l = (salvati || []).map(copia);
  if (REG.pista.test(nomePista || '') && !l.some(r => r.id === REG.id)) l.unshift(copia(REG));
  return l;
}
const it = (d) => d.split('-').reverse().join('/'), iso = (x) => { const m = String(x).trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null; };
/** Campi di testo dell'editor ↔ regolamento. */
export const inTesto = (r) => ({ categorie: r.categorie.map(([k, d]) => k + (d ? ' · ' + d : '')).join('\n'), punti: r.punti.join(', '), bonusQualifica: (r.bonusQualifica || []).join(', '),
  prove: r.prove.map(it).join('\n'), programma: r.programma.map(([o, t]) => o + ' · ' + t).join('\n'), regole: r.regole.join('\n') });
export function daTesto(r, t) {
  const righe = (x) => String(x || '').split('\n').map(y => y.trim()).filter(Boolean), numeri = (x) => String(x || '').split(/[,;\s]+/).map(Number).filter(n => Number.isFinite(n) && n >= 0);
  const prove = righe(t.prove).map(iso);
  return { errore: prove.some(d => !d) ? 'Date delle prove: una per riga, nella forma 19/12/2026' : null,
    r: { ...r, categorie: righe(t.categorie).map(x => { const [k, ...d] = x.split('·'); return [k.trim(), d.join('·').trim()]; }), punti: numeri(t.punti), bonusQualifica: numeri(t.bonusQualifica),
      prove: prove.filter(Boolean).sort(), programma: righe(t.programma).map(x => { const [o, ...d] = x.split('·'); return d.length ? [o.trim(), d.join('·').trim()] : ['', o.trim()]; }), regole: righe(t.regole) } };
}
/** Titolo della prova n di un regolamento qualsiasi. */
export const titoloDi = (r, n, tot) => (tot > 1 && n === tot ? 'Finale ' : tot > 1 ? n + 'ª prova · ' : '') + r.titolo + ' ' + r.stagione;
export const prossimaDi = (r, oggi) => { const i = r.prove.findIndex(d => d >= oggi); return r.prove.length ? (i < 0 ? r.prove.length : i + 1) : 0; };
