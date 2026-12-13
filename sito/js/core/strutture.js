// SERVIZI-PISTA-01 (Salvo, 12/12/2026 07:45: «ci sono piste che hanno ristoranti» → «vederli e prenotarli»).
// Tipi di servizio della pista: l'elenco vero sta nel database (keipaddock.catalogo_strutture, Dashboard › Catalogo › Modelli);
// questo è lo stesso elenco di partenza, usato solo nei dati dimostrativi. «modulo» dice cosa chiede la richiesta del pilota.
export const MODULI = {
  tavolo: { it: 'Tavolo: giorno, ora, persone', en: 'Table: day, time, people' },
  camera: { it: 'Camera: arrivo, notti, persone', en: 'Room: arrival, nights, people' },
  evento: { it: 'Evento: giorno, persone', en: 'Event: day, people' },
  generica: { it: 'Richiesta: giorno', en: 'Request: day' },
  nessuno: { it: 'Solo da vedere, non si prenota', en: 'Display only, not bookable' } };
export const STRUTTURE_BASE = [['ristorante', 'Ristorante', 'tavolo'], ['bar', 'Bar', 'nessuno'], ['negozio', 'Negozio kart e ricambi', 'nessuno'], ['hotel', 'Hotel', 'camera'],
  ['b-and-b', 'B&B', 'camera'], ['eventi-aziendali', 'Eventi aziendali', 'evento'], ['scuola', 'Scuola di guida', 'generica'], ['simulatore', 'Simulatore di guida', 'generica'],
  ['transfer', 'Transfer e autonoleggio', 'generica'], ['sala-riunioni', 'Sala riunioni', 'evento']].map(([id, nome, modulo]) => ({ id, nome, modulo, attivo: true }));
/** Modulo di un servizio della pista, dal catalogo (se il tipo non c'è più: richiesta generica, come il database). */
export const moduloDi = (catalogo, tipo) => ((catalogo || []).find(x => x.id === tipo) || {}).modulo || 'generica';
