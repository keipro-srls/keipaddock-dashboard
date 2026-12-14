// KPD-ACCESSO-01 (Salvo, 11/12/2026) · «Accesso pista con kart proprio», configurato dalla pista nel Manager.
// KeiPaddock non impone regole: qui ci sono solo i valori proposti (tutti modificabili) e i calcoli comuni.
// Lo stesso file serve al Manager e a keipaddock.com (copia in keipaddock/sito/assets/motore/accesso.js); il server rifà gli stessi controlli
// (keipaddock._accesso_verifica). L'Accesso pista non usa i turni della timeline: ha capacità sua, per giorno o per fascia.

export const TIPO = 'accesso';
export const GIORNI = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Gio'], [5, 'Ven'], [6, 'Sab'], [0, 'Dom']];
export const CATEGORIE = ['KZ', 'KZ2', 'KZN', 'OK', 'OK-N', 'OK-Junior', 'OK-NJ', 'Mini', '60 Mini', 'X30', 'Rotax', 'ROK', 'Easy Kart', 'Altro'];
export const REQUISITI = [['licenza', 'Licenza ACI Sport', 'numero di licenza'], ['transponder', 'Transponder', 'numero del transponder'],
  ['certificato', 'Certificato medico', 'certificato medico valido'], ['manleva', 'Manleva firmata online', 'manleva della pista']];

const min = (h) => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + b; };
const id = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
export const minuti = (f) => Math.max(0, min(f.fine) - min(f.inizio));

/** Fasce proposte alla creazione (cancellabili). orari = fasce di apertura del circuito [{ da, a }]. */
export function fasceProposte(orari = []) {
  const o = [...orari].sort((x, y) => min(x.da) - min(y.da)), da = o.length ? o[0].da : '09:00', a = o.length ? o[o.length - 1].a : '18:00';
  const mezzo = o.length > 1 ? o[0].a : String(Math.floor((min(da) + min(a)) / 120)).padStart(2, '0') + ':00';
  const g = [0, 2, 3, 4, 5, 6];
  return [
    { id: id('f'), nome: 'Giornata intera', inizio: da, fine: a, giorni: g, prezzo: null, posti: 20 },
    { id: id('f'), nome: 'Mattina', inizio: da, fine: mezzo, giorni: g, prezzo: null, posti: 20 },
    { id: id('f'), nome: 'Pomeriggio', inizio: o.length > 1 ? o[1].da : mezzo, fine: a, giorni: g, prezzo: null, posti: 20 },
  ];
}
/** Servizio nuovo di tipo «Accesso pista» con i valori proposti. */
export function nuovoServizio(base, orari) {
  return { ...base, tipo: TIPO, durata: 0, intervallo: 0, fasce: fasceProposte(orari), capacitaModo: 'giorno', capacita: 20,
    categorie: { obbligatoria: true, ammesse: [...CATEGORIE] }, gruppi: [], requisiti: { licenza: false, transponder: true, certificato: false, manleva: true }, manlevaTesto: '' };
}
export const eAccesso = (sv) => !!sv && sv.tipo === TIPO;
export const prezzoFascia = (f) => (f && f.prezzo && f.prezzo.modo === 'importo' && f.prezzo.euro > 0 ? f.prezzo.euro : null);

/** Fasce valide in un giorno (giorni della settimana della fascia). */
export function fasceDelGiorno(sv, data) {
  const g = new Date(data + 'T12:00:00Z').getUTCDay();
  return (sv.fasce || []).filter(f => (f.giorni || []).includes(g) && minuti(f) > 0);
}

/** Piloti già dentro: per giorno (tutte le fasce) o per fascia. prenotazioni = quelle che occupano, dello stesso servizio e giorno. */
export function occupati(sv, prenotazioni, fascia) {
  const sue = prenotazioni.filter(b => b.servizio === sv.id);
  return (sv.capacitaModo === 'fascia' ? sue.filter(b => (b.accesso || {}).fascia === fascia) : sue).reduce((n, b) => n + (b.piloti || 0), 0);
}
export function limite(sv, f) { return sv.capacitaModo === 'fascia' ? Number(f.posti) || 0 : Number(sv.capacita) || 0; }
export function liberi(sv, f, prenotazioni) { return Math.max(0, limite(sv, f) - occupati(sv, prenotazioni, f.id)); }

/** Gruppi del giorno: quelli impostati per quel giorno, altrimenti il modello del servizio. */
export const gruppiDelGiorno = (sv, giorno) => (giorno && Array.isArray(giorno.gruppi) ? giorno.gruppi : sv.gruppi || []);
/** Gruppo di un pilota: il primo gruppo della sua fascia (o di tutte le fasce) che accetta la sua categoria. */
export function gruppoPer(gruppi, fascia, categoria) {
  const g = gruppi.find(x => (!x.fascia || x.fascia === fascia) && (x.categorie || []).includes(categoria));
  return g ? g.id : null;
}
export const orariTesto = (g) => (g && g.orari && g.orari.length ? g.orari.map(o => o.da + '-' + o.a).join(', ') : 'orari da definire');

/** Controlli della configurazione: avvisi, non bloccanti per la bozza. */
export function avvisi(sv) {
  const a = [];
  if (!(sv.fasce || []).length) a.push('Aggiungi almeno una fascia di accesso');
  for (const f of sv.fasce || []) {
    if (!f.nome || !f.nome.trim()) a.push('Una fascia non ha il nome');
    if (minuti(f) <= 0) a.push('«' + (f.nome || 'fascia') + '»: la fine deve venire dopo l’inizio');
    if (!(f.giorni || []).length) a.push('«' + (f.nome || 'fascia') + '»: scegli almeno un giorno');
    if (prezzoFascia(f) == null) a.push('«' + (f.nome || 'fascia') + '»: prezzo da impostare');
    if (sv.capacitaModo === 'fascia' && !(Number(f.posti) > 0)) a.push('«' + (f.nome || 'fascia') + '»: indica i posti');
  }
  if (sv.capacitaModo !== 'fascia' && !(Number(sv.capacita) > 0)) a.push('Indica quanti piloti al giorno');
  if (sv.categorie && sv.categorie.obbligatoria && !(sv.categorie.ammesse || []).length) a.push('Categoria obbligatoria: scegli quali categorie accetti');
  for (const g of sv.gruppi || []) {
    if (!(g.categorie || []).length) a.push('«' + (g.nome || 'gruppo') + '»: scegli le categorie del gruppo');
    for (const o of g.orari || []) if (min(o.a) <= min(o.da)) a.push('«' + (g.nome || 'gruppo') + '»: un orario finisce prima di iniziare');
  }
  return a;
}

/** Testo della comunicazione «il tuo gruppo e i tuoi orari». */
export function messaggio({ circuito, data, nome, fascia, gruppo }) {
  const d = data.split('-').reverse().join('/');
  return 'Ciao ' + (nome || '') + ', ' + circuito + ' · accesso pista del ' + d + (fascia ? ' (' + fascia.nome + ' ' + fascia.inizio + '-' + fascia.fine + ')' : '') + '.\n'
    + (gruppo ? 'Il tuo gruppo: ' + gruppo.nome + '. I tuoi orari in pista: ' + orariTesto(gruppo) + '.' : 'Il gruppo te lo comunichiamo in pista.');
}

/** Elenco del giorno diviso per gruppo (o «Da assegnare»), con categorie. */
export function elencoDelGiorno(sv, prenotazioni, gruppi) {
  const per = gruppi.map(g => ({ gruppo: g, piloti: [] })), senza = { gruppo: null, piloti: [] };
  for (const b of prenotazioni.filter(x => x.servizio === sv.id)) { const g = per.find(x => x.gruppo.id === (b.accesso || {}).gruppo); (g || senza).piloti.push(b); }
  return senza.piloti.length ? [...per, senza] : per;
}
