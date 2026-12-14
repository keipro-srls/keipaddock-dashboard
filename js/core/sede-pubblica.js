// Documento del server (keipaddock.pubblico_sede) → sede del motore delle prenotazioni (core/motore.js).
// Un solo codice: lo usano il Manager e la Dashboard (core/fonte-reale.js) e il portale pubblico su keipaddock.com,
// dove questo file arriva copiato con strumenti/porta-portale.sh (repository keipro-srls/keipaddock, sito/assets/motore/).
import { CFG_BASE } from './cfg-base.js';

const copia = (x) => JSON.parse(JSON.stringify(x));

export function inSede(doc) {
  const s = copia(doc);
  s.prenotazioni = (s.prenotazioni || []).map(b => ({ ...b, cliente: b.cliente_id || null, data: String(b.data).slice(0, 10) }));
  // clienti nati dal portale (keipaddock.invia_richiesta) senza note, marcatori e tag: si completano qui, mai un campo mancante nelle schermate
  s.clienti = (s.clienti || []).map(k => ({ note: '', marcatori: [], tag: [], ...k, marcatori: Array.isArray(k.marcatori) ? k.marcatori : [], tag: Array.isArray(k.tag) ? k.tag : [] })); s.contatti = []; s.feedback = []; s.attrezzature = []; s.recensioni = null; s.coupon = null;
  s.blocchi = (s.blocchi || []).map(b => ({ ...b, data: String(b.data).slice(0, 10) }));
  s.riduzioni = (s.riduzioni || []).map(r => ({ ...r, data: String(r.data).slice(0, 10) }));
  s.eventi = (s.eventi || []).map(e => ({ ...e, data: String(e.data).slice(0, 10) }));
  s.operativo = s.operativo || {};
  s.fermi = s.fermi || [];
  s.prenotazioni = s.prenotazioni.map(b => ({ ...b, kart: b.kart || [] }));
  s.portale = { classifiche: [], recensioni: [], ...(s.portale || {}), slug: s.slug };
  // BASE-SEDE-01: voci di configurazione mancanti (sedi create dalla Dashboard) completate con quelle di partenza
  s.cfg = s.cfg || {};
  for (const [k, v] of Object.entries(CFG_BASE)) if (s.cfg[k] === undefined || s.cfg[k] === null) s.cfg[k] = copia(v);
  if (!s.cfg.circuito) s.cfg.circuito = { id: null, nome: s.nome, fonte: 'Catalogo piste KeiPRO', lat: null, lon: null, tracciato: 'Non disponibile' };
  if (!s.cfg.orari) s.cfg.orari = { fasce: [], chiusura: [], chiusure: [] };
  if (!s.cfg.generali) s.cfg.generali = { nomeCommerciale: s.nome };
  s.partnerId = s.id;
  return s;
}
