// WA-DASH-01 · fonte della sezione «WhatsApp». Con l'accesso vero legge keipaddock.whatsapp_riepilogo e keipaddock.whatsapp_elenco
// (solo Direzione, sola lettura; le crea il ramo claude/whatsapp-motore). Senza, messaggi inventati nella stessa forma.
import { rpc } from './remoto.js';
import { CONFIG } from '../config.js';
import { OGGI } from '../dati/demo.js';

export const reale = () => CONFIG.modo === 'reale';
const vero = {
  riepilogo: (dal, al) => rpc('whatsapp_riepilogo', { p_dal: dal, p_al: al }),
  elenco: (gruppo, stato, prima, limite) => rpc('whatsapp_elenco', { p_gruppo: gruppo || null, p_stato: stato || null, p_prima: prima || null, p_limite: limite }),
};
/** Le funzioni non sono ancora nel database: il collegamento a Meta non è stato acceso. */
export const nonCollegato = (e) => !!e && (e.codice === 'PGRST202' || e.stato === 404);

// ───────── Demo: una riga per messaggio, i totali si contano da qui, così i numeri tornano sempre
const GRUPPI = [['benvenuto', 1, 34], ['pro', 5, 52], ['rental', 3, 31], ['factory', 2, 9], ['engine', 2, 5], ['professionisti', 2, 8], ['piste', 2, 6], ['scout', 2, 4]];
const TARIFFA = 0.07;
let righe = null;
function messaggi() {
  if (righe) return righe;
  righe = []; let n = 0; const adesso = new Date(OGGI + 'T19:00:00Z').getTime();
  for (const [gruppo, testi, quanti] of GRUPPI) for (let i = 0; i < quanti; i++) {
    n++; const t = adesso - ((n * 37 + Math.floor(n / 23) * 13) % 85) * 864e5 - ((n * 7) % 11 + 1) * 36e5, piu = (min) => new Date(t + min * 6e4).toISOString();
    const stato = n % 23 === 0 ? 'fallito' : n % 5 === 0 ? 'consegnato' : n % 17 === 0 ? 'inviato' : n % 3 === 0 ? 'consegnato' : 'letto';
    const arrivato = stato === 'consegnato' || stato === 'letto';
    righe.push({ id: n, nome: 'Persona Esempio ' + n, telefono: '39333' + String(n).padStart(7, '0'), gruppo, testo_id: testi === 1 ? gruppo : gruppo + '_' + (i % testi + 1), stato, creato: piu(-1),
      inviato_il: stato === 'fallito' ? null : piu(0), consegnato_il: arrivato ? piu(1) : null, letto_il: stato === 'letto' ? piu(40) : null, errore: stato === 'fallito' ? 'Il numero non ha WhatsApp' : null, costo_eur: arrivato ? TARIFFA : 0 });
  }
  righe.sort((a, b) => b.creato.localeCompare(a.creato));
  return righe;
}
const giorno = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
function somma(l) {
  return { inviati: l.filter(r => r.inviato_il).length, consegnati: l.filter(r => r.consegnato_il).length, letti: l.filter(r => r.letto_il).length, falliti: l.filter(r => r.stato === 'fallito').length,
    stop: l.filter(r => r.id % 41 === 0).length, costo_eur: Math.round(l.reduce((t, r) => t + r.costo_eur, 0) * 1000) / 1000 };
}
function per(l, chiave, crea) {
  const m = new Map(); for (const r of l) { const k = chiave(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return [...m].map(([k, x]) => ({ ...crea(k, x[0]), ...somma(x) }));
}
const demo = {
  async riepilogo(dal, al) {
    const l = messaggi().filter(r => { const g = giorno(r.inviato_il || r.creato); return g >= dal && g <= al; }), err = new Map();
    for (const r of l) if (r.errore) err.set(r.errore, (err.get(r.errore) || 0) + 1);
    return { attivo: false, totali: somma(l), gruppi: per(l, r => r.gruppo, k => ({ gruppo: k })), testi: per(l, r => r.testo_id, (k, r) => ({ testo_id: k, gruppo: r.gruppo })),
      mesi: per(l, r => giorno(r.inviato_il || r.creato).slice(0, 7), k => ({ mese: k })), errori: [...err].map(([errore, n]) => ({ errore, n })) };
  },
  async elenco(gruppo, stato, prima, limite) {
    const l = messaggi().filter(r => (!gruppo || r.gruppo === gruppo) && (!stato || r.stato === stato) && (!prima || r.creato < prima));
    return { righe: l.slice(0, limite), altre: l.length > limite };
  },
};
export const F = { riepilogo: (...x) => (reale() ? vero : demo).riepilogo(...x), elenco: (...x) => (reale() ? vero : demo).elenco(...x) };
