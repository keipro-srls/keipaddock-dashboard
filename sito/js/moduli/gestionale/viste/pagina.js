// Manager › Amministrazione › Pagina su KeiPaddock (DIR-MANAGER-01, Salvo 10/12/2026 15:14: «devo entrare come admin da manager»).
// Quello che il pilota vede sul portale: descrizione, regione, provincia, foto di copertina; posizione e lunghezza dal catalogo (POS-01). Si salva con la sede
// (keipaddock.salva_sede, permesso sede.configura). Pubblicare o ritirare la pagina spetta solo alla Direzione KeiPRO:
// lo controlla il database; qui il pulsante compare solo alla Direzione.
// Per pubblicare: orari, almeno un turno pubblicato e prenotabile online con il prezzo di 1 turno, descrizione.
import { h, conferma, esito, stato } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';
import { MODULI, STRUTTURE_BASE, moduloDi } from '../../../core/strutture.js';

const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise',
  'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', "Valle d'Aosta", 'Veneto'];
const st = { bozza: null, sede: null, esito: '', errore: '' };

function inBozza(p) {
  return { descrizione: typeof p.descrizione === 'string' ? p.descrizione : (p.descrizione && p.descrizione.it) || '', regione: p.regione || '', provincia: p.provincia || '', foto: typeof p.foto === 'string' ? p.foto : '',
    strutture: (p.strutture || []).map(x => ({ id: x.id, tipo: x.tipo, modulo: x.modulo || null, nome: x.nome || '', descrizione: x.descrizione || '', orari: x.orari || '', telefono: x.telefono || '', foto: x.foto || '', prenotabile: !!x.prenotabile })) };
}
function inPortale(b, pubblicato) {
  const foto = b.foto.trim() || null;   // il portale usa una sola foto di copertina (portale.foto, indirizzo)
  if (foto && !/^(https:\/\/|assets\/)/.test(foto)) return { errore: 'Foto: solo un indirizzo che inizia con https://' };   // assets/: foto già nel sito KeiPaddock
  const it = b.descrizione.trim();
  // POS-01: posizione e lunghezza non si scrivono qui, vengono dal catalogo piste (keipaddock.pubblico_sede le aggiunge da sé)
  // SERVIZI-PISTA-01: ristorante, hotel… (nome obbligatorio, foto solo https, «prenotabile» solo se il tipo si prenota)
  const strutture = [];
  for (const x of b.strutture) {
    if (!x.nome.trim()) return { errore: 'Servizi della pista: ogni servizio ha un nome' };
    if (x.foto.trim() && !/^https:\/\//.test(x.foto.trim())) return { errore: 'Servizi della pista: foto solo con indirizzo https://' };
    const o = { id: x.id, tipo: x.tipo, modulo: x.modulo || null, nome: x.nome.trim(), descrizione: x.descrizione.trim() || null, orari: x.orari.trim() || null, telefono: x.telefono.trim() || null, foto: x.foto.trim() || null, prenotabile: !!x.prenotabile };
    for (const k of Object.keys(o)) if (o[k] === null) delete o[k];
    strutture.push(o);
  }
  const p = { pubblicato, descrizione: it ? { it } : null, regione: b.regione || null, provincia: b.provincia.trim().toUpperCase() || null, foto, strutture };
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

/** SERVIZI-PISTA-01: i servizi della pista (ristorante, hotel, eventi…) scelti dal catalogo KeiPRO; si salvano con «Salva». */
function servizi(c, b, dis) {
  const cat = ((c.F.catalogoModelli && c.F.catalogoModelli()) || {}).strutture || STRUTTURE_BASE;
  const attivi = cat.filter(x => x.attivo !== false);
  const ins = (x, k, et, at = {}) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { value: x[k], disabled: dis, autocomplete: 'off', onChange: e => { x[k] = e.target.value; }, ...at }));
  return h('fieldset', { class: 'pannello', 'data-servizi-pista': '', stile: 'display:flex;flex-direction:column;gap:10px;border:1px solid var(--line);padding:12px' },
    h('legend', null, h('b', null, 'Servizi della pista')),
    h('p', { class: 'piccolo', stile: 'margin:0' }, 'Ristorante, bar, hotel, eventi aziendali…: compaiono sulla pagina. Se sono prenotabili, il pilota con l’account manda una richiesta che trovi in «Richieste dei servizi». Si pagano alla pista.'),
    b.strutture.map((x, i) => {
      const mod = moduloDi(cat, x.tipo), si = mod !== 'nessuno';
      x.modulo = mod;   // il sito pubblico non legge il catalogo: il modulo viaggia con il servizio
      return h('div', { 'data-struttura': x.id, stile: 'display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:10px' },
        h('span', { class: 'piccolo' }, ((cat.find(k => k.id === x.tipo) || {}).nome || x.tipo) + ' · ' + (MODULI[mod] || MODULI.generica).it),
        h('div', { class: 'griglia2' }, ins(x, 'nome', 'Nome', { maxlength: '60', 'data-campo': 'nome' }), ins(x, 'orari', 'Orari', { maxlength: '80', placeholder: 'Es. 12:00–15:00 · 19:30–23:00' }),
          ins(x, 'telefono', 'Telefono', { maxlength: '30', inputmode: 'tel' }), ins(x, 'foto', 'Foto (indirizzo https)', { type: 'url', placeholder: 'https://…' })),
        ins(x, 'descrizione', 'Descrizione breve', { maxlength: '300' }),
        h('div', { stile: 'display:flex;gap:12px;align-items:center;flex-wrap:wrap' },
          si ? h('label', { stile: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'checkbox', disabled: dis, checked: x.prenotabile ? true : null, 'data-campo': 'prenotabile', onChange: e => { x.prenotabile = e.target.checked; } }), 'Prenotabile su KeiPaddock')
            : h('span', { class: 'piccolo' }, 'Solo da vedere: non si prenota'),
          dis ? null : h('button', { class: 'btn', type: 'button', onClick: () => { b.strutture.splice(i, 1); c.ridisegna(); } }, 'Togli')));
    }),
    dis ? null : h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px;max-width:360px' }, h('span', null, 'Aggiungi un servizio'),
      h('select', { 'data-aggiungi-struttura': '', onChange: e => {
        const t = attivi.find(k => k.id === e.target.value); if (!t) return;
        b.strutture.push({ id: 'st-' + Math.random().toString(36).slice(2, 8), tipo: t.id, modulo: t.modulo, nome: t.nome, descrizione: '', orari: '', telefono: '', foto: '', prenotabile: t.modulo !== 'nessuno' });
        c.ridisegna(); } },
        h('option', { value: '' }, 'Scegli dal catalogo KeiPRO…'), attivi.map(t => h('option', { value: t.id }, t.nome)))));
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
    const fatto = c.F.scriviSede(c.pid, s => { s.portale = { ...(s.portale || {}), ...r.portale }; for (const k of ['lat', 'lon', 'lunghezza']) delete s.portale[k]; if (!r.portale.foto) delete s.portale.foto; if (!r.portale.strutture.length) delete s.portale.strutture; });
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
    servizi(c, b, dis),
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
