// Manager › Amministrazione › Pagina su KeiPaddock (DIR-MANAGER-01, Salvo 10/12/2026 15:14: «devo entrare come admin da manager»).
// Quello che il pilota vede sul portale: descrizione, regione, provincia, foto di copertina; posizione e lunghezza dal catalogo (POS-01). Si salva con la sede
// (keipaddock.salva_sede, permesso sede.configura). Pubblicare o ritirare la pagina spetta solo alla Direzione KeiPRO:
// lo controlla il database; qui il pulsante compare solo alla Direzione.
// Per pubblicare: orari, almeno un turno pubblicato e prenotabile online con il prezzo di 1 turno, descrizione.
import { h, conferma, esito, stato } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';

const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise',
  'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', "Valle d'Aosta", 'Veneto'];
const st = { bozza: null, sede: null, esito: '', errore: '' };

function inBozza(p) {
  return { descrizione: typeof p.descrizione === 'string' ? p.descrizione : (p.descrizione && p.descrizione.it) || '', regione: p.regione || '', provincia: p.provincia || '', foto: typeof p.foto === 'string' ? p.foto : '' };
}
function inPortale(b, pubblicato) {
  const foto = b.foto.trim() || null;   // il portale usa una sola foto di copertina (portale.foto, indirizzo)
  if (foto && !/^https:\/\//.test(foto)) return { errore: 'Foto: solo un indirizzo che inizia con https://' };
  const it = b.descrizione.trim();
  // POS-01: posizione e lunghezza non si scrivono qui, vengono dal catalogo piste (keipaddock.pubblico_sede le aggiunge da sé)
  const p = { pubblicato, descrizione: it ? { it } : null, regione: b.regione || null, provincia: b.provincia.trim().toUpperCase() || null, foto };
  for (const k of Object.keys(p)) if (p[k] === null) delete p[k];
  return { portale: p };
}
/** Cosa manca per pubblicare: le stesse condizioni del database, dette in chiaro. */
export function mancaPerPubblicare(sede, b) {
  const manca = [];
  if (!((sede.cfg.orari || {}).fasce || []).length) manca.push('gli orari di apertura (Calendario › Orari)');
  const vendibili = (sede.servizi || []).filter(s => s.stato === 'Pubblicato' && s.online);
  if (!vendibili.length) manca.push('almeno un turno pubblicato e prenotabile online (Mezzi e prezzi)');
  else if (!vendibili.some(s => (s.varianti || []).some(v => v.prezzo && v.prezzo.modo === 'importo' && typeof v.prezzo.euro === 'number'))) manca.push('il prezzo da pagare in pista di almeno un turno');
  if (!b.descrizione.trim()) manca.push('una descrizione breve della pista');
  return manca;
}

/** POS-01: posizione e lunghezza dal catalogo piste, in sola lettura. */
function posizione(c, sede) {
  const ci = (sede.cfg && sede.cfg.circuito) || {};
  const d = c.F.pistaCircuito ? c.F.pistaCircuito(c.pid) : { lat: ci.lat, lon: ci.lon, lunghezza: ci.lunghezza, nome: ci.nome };
  const val = (x, fmt) => d === undefined ? 'Carico…' : !d ? 'Non letta' : x === undefined || x === null ? h('span', { class: 'na' }, 'Non nel catalogo') : fmt(x);
  const coord = (x) => Number(x).toFixed(5);
  return h('div', { class: 'pannello', 'data-posizione-catalogo': '', stile: 'display:flex;flex-direction:column;gap:6px' },
    h('div', { class: 'kv' }, h('span', null, 'Latitudine e longitudine'), h('b', null, d && d.lat != null && d.lon != null ? coord(d.lat) + ', ' + coord(d.lon) : val(null))),
    h('div', { class: 'kv' }, h('span', null, 'Lunghezza della pista'), h('b', null, val(d && d.lunghezza, x => Math.round(x).toLocaleString('it-IT') + ' m'))),
    h('p', { class: 'piccolo' }, 'Arrivano in automatico dal catalogo piste di KeiPRO' + (d && d.nome ? ' (' + d.nome + ')' : '') + ', lo stesso di KartLab Pro. Se sono sbagliate o mancano, si correggono nel catalogo.'));
}

export default function vistaPagina(c) {
  const sede = c.dati.sede;
  const puo = puoPartner(c.ctx, 'sede.configura');
  const direzione = ['dir'].includes(c.sessione && c.sessione.interno);
  const p = sede.portale || {};
  if (!st.bozza || st.sede !== sede.id) { st.bozza = inBozza(p); st.sede = sede.id; st.esito = ''; st.errore = ''; }
  const b = st.bozza, dis = puo ? null : true;
  const pubbl = !!p.pubblicato;
  const manca = mancaPerPubblicare(sede, b);
  const cambia = (k) => (e) => { b[k] = e.target.value; };
  const campo = (et, input, largo) => h('label', { class: 'campo' + (largo ? ' largo' : ''), stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et), input);
  const inp = (k, at = {}) => h('input', { value: String(b[k] ?? ''), disabled: dis, autocomplete: 'off', onChange: cambia(k), ...at });

  const salva = async (pubblicato, testo) => {
    const r = inPortale(b, pubblicato);
    if (r.errore) { st.errore = r.errore; st.esito = ''; c.ridisegna(); return; }
    if (testo) {
      const ok = await conferma({ titolo: testo.titolo, etichetta: testo.etichetta, azione: testo.azione, perimetro: (c.dati.nomeCircuito || sede.nome) + ' · ' + (c.dati.slug || ''),
        conseguenze: testo.conseguenze, responsabilita: 'Direzione KeiPRO' });
      if (!ok) return;
    }
    st.errore = '';
    const fatto = c.F.scriviSede(c.pid, s => { s.portale = { ...(s.portale || {}), ...r.portale }; for (const k of ['lat', 'lon', 'lunghezza']) delete s.portale[k]; if (!r.portale.foto) delete s.portale.foto; });
    st.esito = testo ? testo.fatto : 'Pagina salvata';
    if (fatto && fatto.then) fatto.then(() => { st.bozza = null; c.ridisegna(); });
    c.ridisegna();
  };

  return h('div', { class: 'colonna', 'data-pagina-keipaddock': '' },
    h('div', { stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
      pubbl ? stato('ok', 'Pubblicata su KeiPaddock') : stato('dec', 'Non pubblicata'),
      c.dati.slug ? h('a', { class: 'btn-testo', href: '#/portale/c/' + encodeURIComponent(c.dati.slug), target: '_blank', rel: 'noopener' }, 'Vedi la pagina') : null),
    st.esito ? esito(st.esito) : null,
    !puo ? h('p', { class: 'nota-ruolo' }, 'La pagina la configura il Titolare o la Direzione KeiPRO.') : null,
    campo('Descrizione breve', h('textarea', { rows: '3', maxlength: '600', disabled: dis, onChange: cambia('descrizione') }, b.descrizione), true),
    h('div', { class: 'griglia2' },
      campo('Regione', h('select', { disabled: dis, onChange: cambia('regione') }, [h('option', { value: '' }, '—')].concat(REGIONI.map(r => h('option', { value: r, selected: r === b.regione ? true : null }, r))))),
      campo('Provincia (sigla)', inp('provincia', { maxlength: '2' }))),
    posizione(c, sede),
    campo('Foto di copertina, vera, della pista (indirizzo https)', inp('foto', { type: 'url', placeholder: 'https://…' }), true),
    st.errore ? h('p', { class: 'avviso', role: 'alert' }, st.errore) : null,
    puo ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn', type: 'button', 'data-salva-pagina': '', onClick: () => salva(pubbl) }, 'Salva'),
      direzione ? h('button', { class: 'btn' + (pubbl ? '' : ' pieno'), type: 'button', 'data-pubblica-pagina': '', disabled: !pubbl && manca.length ? true : null,
        onClick: () => salva(!pubbl, pubbl
          ? { titolo: 'Ritiri la pagina da KeiPaddock?', etichetta: 'Ritira', azione: 'togliere la pagina della pista dal portale', conseguenze: ['la pagina e le prenotazioni online non sono più raggiungibili', 'le prenotazioni già fatte restano'], fatto: 'Pagina ritirata dal portale' }
          : { titolo: 'Pubblichi la pagina su KeiPaddock?', etichetta: 'Pubblica', azione: 'pubblicare la pagina della pista con i turni prenotabili online', conseguenze: ['i piloti vedono la pagina e prenotano i turni online', 'si paga in pista; disdetta gratuita fino a 2 ore prima'], fatto: 'Pagina pubblicata su KeiPaddock' }) },
        pubbl ? 'Ritira dal portale' : 'Pubblica su KeiPaddock') : null) : null,
    !pubbl && manca.length ? h('div', { class: 'nota-ruolo', 'data-manca': '' }, h('b', null, 'Per pubblicare manca: '), manca.join('; ') + '.') : null,
    !direzione && puo ? h('p', { class: 'piccolo' }, 'La pubblicazione sul portale la decide la Direzione KeiPRO.') : null);
}
