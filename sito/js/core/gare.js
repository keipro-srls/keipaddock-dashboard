// KeiPaddock · Gare · regole condivise dall'interfaccia e dalla demo. Le stesse regole stanno nel database
// (keipaddock.ikerbs_iscrivi_gara, migrazione 20261201130000): messaggi uguali, nessun secondo motore lato server.
import { minuti } from './regole-portale.js';

export const inizio = (g) => minuti(g.giorno, g.inizio || '09:00');
export const chiusura = (g) => (g.chiusura ? minuti(g.chiusura.slice(0, 10), g.chiusura.slice(11, 16)) : inizio(g));
/** Stato che vale adesso: una gara «aperta» oltre la chiusura delle iscrizioni è già «chiusa». */
export const statoEffettivo = (g, adesso) => (g.stato === 'aperta' && adesso >= chiusura(g) ? 'chiusa' : g.stato);
export const liberi = (g) => (g.posti == null ? null : Math.max(0, g.posti - g.occupati));
export const annullabile = (g, i, adesso, disdettaOre) => i.stato === 'iscritta' && adesso < inizio(g) - disdettaOre * 60;

/** Verifica di un'iscrizione. r: { squadra, piloti: [nomi], categoria, licenza }. Restituisce { ok, motivo } oppure { ok, nomi }. */
export function verificaIscrizione(g, r, { adesso, giaIscritto }) {
  const no = (motivo, extra) => ({ ok: false, motivo, ...(extra || {}) });
  const st = statoEffettivo(g, adesso);
  if (st !== 'aperta') return no(st === 'in_arrivo' ? 'Le iscrizioni non sono ancora aperte' : 'Iscrizioni chiuse');
  if (giaIscritto) return no('Sei già iscritto a questa gara');
  if (g.tipo === 'squadre' && String(r.squadra || '').trim().length < 2) return no('Dai un nome alla squadra', { campo: 'squadra' });
  const nomi = (Array.isArray(r.piloti) ? r.piloti : []).map(x => String(x == null ? '' : x).trim());
  if (!nomi.length || nomi[0].length < 2) return no('Scrivi il tuo nome e cognome');
  const vuoto = nomi.findIndex(x => x.length < 2 || x.length > 40);
  if (vuoto >= 0) return no('Scrivi il nome del pilota ' + (vuoto + 1), { pilota: vuoto });
  if (g.tipo === 'squadre') {
    if (nomi.length < g.squadra_min || nomi.length > g.squadra_max) return no('La squadra va da ' + g.squadra_min + ' a ' + g.squadra_max + ' piloti');
  } else if (nomi.length !== 1) return no('In questa gara ci si iscrive da soli');
  if (g.licenza_aci && !/^[0-9]{4,12}$/.test(String(r.licenza || ''))) return no('Scrivi il numero di licenza ACI Sport (solo cifre)', { campo: 'licenza' });
  if ((g.categorie || []).length && !g.categorie.includes(r.categoria)) return no('Scegli la categoria', { campo: 'categoria' });
  if (g.posti != null && g.occupati >= g.posti) return no('Gara completa', { completa: true });
  return { ok: true, nomi };
}

/**
 * Riga del versamento alla pista (stessa formula di keipaddock._riga_versamento): commissione sulla quota senza IVA, più IVA sulla commissione.
 * Esempio: 100,00 € con IVA 22% → imponibile 81,97 → commissione 8,20 + IVA 1,80 → alla pista 90,00 €.
 */
export function rigaVersamento(lordoCent, aliquota, pct, ivaPct) {
  const imp = Math.round(lordoCent / (1 + aliquota / 100)), comm = Math.round(imp * pct / 100), iva = Math.round(comm * ivaPct / 100);
  return { lordoCent, imponibileCent: imp, commissioneCent: comm, ivaCent: iva, nettoCent: lordoCent - comm - iva };
}

/** Nome pubblico in classifica: nome e iniziale del cognome (come keipaddock._nome_pubblico). */
export const nomePubblico = (n) => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[1][0] + '.' : p[0] || ''; };

/**
 * Classifica di un campionato (stessa regola di keipaddock.ikerbs_campionato): punti per posizione, scarto delle peggiori
 * (mai tutte), pari merito risolto dal miglior piazzamento e poi dal nome.
 * risultati: [{ pilota (chiave), nome, prova, posizione }]
 */
export function classificaCampionato(risultati, punti, scarti) {
  const per = new Map();
  for (const r of risultati) {
    const pt = punti[r.posizione - 1] || 0;
    const x = per.get(r.pilota) || { nome: nomePubblico(r.nome), righe: [] };
    x.righe.push({ prova: r.prova, pt, posizione: r.posizione }); per.set(r.pilota, x);
  }
  const out = [...per.values()].map(x => {
    const ord = [...x.righe].sort((a, b) => a.pt - b.pt || a.prova - b.prova);
    const via = Math.min(scarti, ord.length - 1);
    return { pilota: x.nome, punti: ord.slice(via).reduce((n, r) => n + r.pt, 0), lordi: ord.reduce((n, r) => n + r.pt, 0), prove: ord.length,
      migliore: Math.min(...ord.map(r => r.posizione)), dettaglio: Object.fromEntries(x.righe.map(r => [r.prova, r.pt])), scartate: ord.slice(0, via).map(r => r.prova) };
  });
  out.sort((a, b) => b.punti - a.punti || a.migliore - b.migliore || a.pilota.localeCompare(b.pilota));
  return out.map((r, i) => ({ pos: i + 1, ...r }));
}

/** Tabelle dei punti pronte da cui partire: l'organizzatore poi cambia ogni posizione come vuole. */
export const PUNTEGGI_PRONTI = [
  ['classico', 'Classico · 25 al primo', [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]],
  ['doppio', 'Doppio · 50 al primo', [50, 36, 30, 24, 20, 16, 12, 8, 4, 2]],
  ['scalare', 'A scalare · 20 al primo', [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]],
];
/**
 * Motivo per cui una tabella dei punti non va bene, null se va bene (stessa regola di keipaddock._punti_validi):
 * da 1 a 50 posizioni, interi da 0 a 1000, il primo prende punti, mai più punti a chi arriva dopo.
 */
export function verificaPunti(p) {
  if (!Array.isArray(p) || !p.length) return 'Indica almeno i punti del primo classificato';
  if (p.length > 50) return 'Al massimo 50 posizioni premiate';
  if (p.some(x => !Number.isInteger(x) || x < 0 || x > 1000)) return 'I punti vanno da 0 a 1000';
  if (p[0] === 0) return 'Il primo classificato deve prendere punti';
  if (p.some((x, i) => i > 0 && x > p[i - 1])) return 'Chi arriva dopo non può prendere più punti di chi lo precede';
  return null;
}

/** Indirizzo della locandina (keipaddock.gare.immagine): «locandine/<circuito>/<file>» nel bucket pubblico, un indirizzo già pronto, o una foto del sito. */
export function urlLocandina(x, base = 'https://kueahvxirppyjhfpmxii.supabase.co') {
  if (!x) return null;
  if (/^locandine\//.test(x)) return base + '/storage/v1/object/public/' + x;
  if (/^(https?:|blob:|data:|\/)/.test(x)) return x;
  return 'assets/portale/foto/' + x;
}
export const LOCANDINA = { tipi: ['image/jpeg', 'image/png', 'image/webp'], maxMb: 5 };
