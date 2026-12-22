// Lingue centralizzate (direttiva 0.2 n. 9; struttura funzionale, decisione 12 e R20).
// La lingua è di KeiPaddock, non del circuito: il gestore scrive nella propria lingua e la piattaforma gestisce le traduzioni.
// Al lancio: italiano e inglese. Le altre lingue sono predisposte nell'architettura ma non attive.
// Condizioni contrattuali e istruzioni di sicurezza richiedono sempre una traduzione validata prima della pubblicazione.

export const LINGUE = [
  { id: 'it', nome: 'Italiano', attiva: true },
  { id: 'en', nome: 'English', attiva: true },
  { id: 'de', nome: 'Deutsch', attiva: false },
  { id: 'fr', nome: 'Français', attiva: false },
  { id: 'es', nome: 'Español', attiva: false },
];
export const STATI_TRADUZIONE = { originale: 'Testo originale', automatica: 'Automatica · da verificare', verificata: 'Verificata', 'da validare': 'Richiede validazione' };

const EN = {
  'Oggi': 'Today', 'Prenotazioni': 'Bookings', 'Calendario': 'Calendar', 'Clienti': 'Customers', 'Gestione': 'Management', 'Nuova': 'New', 'Sicurezza': 'Safety', 'Altro': 'More', 'Pista': 'Track', 'La tua pista': 'Your track', 'Professionisti': 'Professionals', 'Inizia qui': 'Start here', 'Turni e Mini GP': 'Sessions & Mini GP', 'Mezzi e prezzi': 'Vehicles & prices', 'Presenze KeiPaddock': 'KeiPaddock check-in', 'Gare': 'Races', 'Gare e campionati': 'Races & championships', 'Valore da KeiPaddock': 'Value from KeiPaddock', 'Resa della pista': 'Track earnings', 'Andamento e fatture': 'Progress & invoices', 'Comandi rapidi': 'Quick actions', 'Nuovo turno': 'New session', 'Amministrazione': 'Administration', 'Operatività': 'Daily operations', 'Amministrazione e controllo': 'Administration & control',
  'Home': 'Home', 'Partner': 'Partners', 'Catalogo': 'Catalogue', 'Operatività': 'Operations', 'Comunicazioni': 'Messages', 'Economia': 'Economics', 'Conformità': 'Compliance', 'Configurazione': 'Settings',
  'Dati dimostrativi': 'Demo data', 'Sede': 'Site', 'Esci': 'Sign out', 'Lingua': 'Language', 'Tema': 'Theme', 'Altri circuiti': 'Other circuits',
  'Nuova prenotazione': 'New booking', 'Da gestire': 'To handle', 'Fasce orarie': 'Time slots', 'Giornata': 'Day', 'Posti per orario': 'Places by time', 'Torna a oggi': 'Back to today', 'Nessuna prenotazione': 'No bookings', 'Timeline': 'Timeline', 'Elenco': 'List',
  'Data': 'Date', 'Tipologia mezzo': 'Vehicle type', 'Servizio': 'Service', 'Piloti': 'Drivers', 'Turni': 'Sessions', 'Orario': 'Time', 'Provenienza': 'Source', 'Stato': 'Status',
  'Cliente': 'Customer', 'Note': 'Notes', 'Conferma': 'Confirm', 'Ricomincia': 'Start over', 'Disponibilità': 'Availability', 'Cerca': 'Search', 'Filtri': 'Filters',
  'Ieri': 'Yesterday', 'Domani': 'Tomorrow', 'Dashboard': 'Dashboard', 'Reputazione': 'Reputation', 'Valore KeiPRO': 'KeiPRO value', 'Personale': 'Staff',
  'Ricerca globale · da implementare': 'Global search · to be built', 'Cliente anonimo alla cassa': 'Anonymous customer at the till',
};
const DIZ = { en: EN };

let corrente = null;
const leggi = () => { try { return localStorage.getItem('kpm-lingua'); } catch { return null; } };
const salva = (v) => { try { localStorage.setItem('kpm-lingua', v); } catch { /* storage non disponibile */ } };

/** Rilevamento automatico dalla lingua del dispositivo; la scelta manuale prevale. Solo lingue attive. */
export function lingua() {
  if (corrente) return corrente;
  const scelta = leggi();
  const disp = (navigator.languages || [navigator.language || 'it']).map(l => String(l).slice(0, 2).toLowerCase());
  const attive = LINGUE.filter(l => l.attiva).map(l => l.id);
  corrente = attive.includes(scelta) ? scelta : (disp.find(l => attive.includes(l)) || 'it');
  document.documentElement.lang = corrente;
  return corrente;
}
export function cambiaLingua(id) { if (!LINGUE.find(l => l.id === id && l.attiva)) return; corrente = id; salva(id); document.documentElement.lang = id; }
/** Traduce le etichette dell'interfaccia; ciò che non è ancora tradotto resta in italiano. */
export const t = (s) => (lingua() !== 'it' && DIZ[lingua()] && DIZ[lingua()][s]) || s;

/** Lingua del cliente: dal prefisso del telefono, sempre modificabile a mano. */
export function linguaDaPrefisso(prefisso) { return prefisso === '+39' || prefisso === '+378' || prefisso === '+379' ? 'it' : 'en'; }
