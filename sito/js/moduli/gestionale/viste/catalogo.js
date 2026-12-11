// Catalogo kart e moto (direttiva 0.2 n. 7), sul modello catalogo già approvato (§3.2): un solo catalogo.
// Restano distinti: tipologia, modello del mezzo, flotta, servizio e variante commerciale (con il prezzo).
// Un prezzo mancante non diventa mai zero; la prima pubblicazione passa dalla revisione umana di KeiPRO.
import { h, tabella, valore, notaRuolo, schedeTab, stato, conferma } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';
import * as M from '../../../core/motore.js';
import { STATI_TRADUZIONE } from '../../../core/lingua.js';
import { agisci, menu } from '../_voce.js';
import * as A from '../../../core/accesso.js';
import { editorAccesso, daBozza, inBozza } from './accesso.js';

const st = { sotto: 'mezzi', aperto: null, scheda: 'dett', bozza: null, svAperto: null, svBozza: null, nuovaTip: null };
const ESPERIENZA = ['Principiante', 'Intermedio', 'Esperto'];
const copia = (x) => JSON.parse(JSON.stringify(x));
const num = (v) => Math.max(0, Number(v) || 0);

function campo(id, et, input, nota) { return h('div', { class: 'campo' }, h('label', { for: id }, et), input, nota ? h('span', { class: 'piccolo' }, nota) : null); }
const inp = (id, v, on, at = {}) => h('input', { id, value: v === null || v === undefined ? '' : String(v), onChange: e => on(e.target.value), ...at });
const area = (id, v, on) => h('textarea', { id, onChange: e => on(e.target.value) }, v || '');
const spunta = (t, v, on, dis) => h('label', { class: 'spunta' + (dis ? ' disab' : '') }, h('input', { type: 'checkbox', checked: v ? true : null, disabled: dis ? true : null, onChange: e => on(e.target.checked) }), t);

function traduzioni(testi) {
  if (!testi) return null;
  return h('div', { class: 'traduzioni' }, h('span', { class: 'piccolo', stile: 'font-weight:600' }, 'Traduzioni gestite da KeiPaddock'),
    h('div', { class: 'kv' }, h('span', null, 'Italiano'), h('b', null, STATI_TRADUZIONE.originale)),
    h('div', { class: 'kv' }, h('span', null, 'English'), h('b', null, STATI_TRADUZIONE[testi.en.stato] + ' · ' + testi.en.testo)),
    h('span', { class: 'piccolo' }, testi.en.nota + '. Altre lingue predisposte, non attive al lancio.'));
}

function schedaMezzo(c, sede, mod) {
  const b = st.bozza, puo = mod;
  const set = (k, v) => { b[k] = v; };
  const svDiTip = sede.servizi.filter(s => s.tipologia === b.tipologia);
  const collegati = sede.servizi.filter(s => (b.servizi || []).includes(s.id));
  const tip = M.tipologia(sede, b.tipologia);
  const salva = () => {
    if (!puo) return;
    const nuovo = !sede.modelli.find(x => x.id === b.id);
    c.F.scriviSede(c.pid, s => {
      const pubblicazione = b.visibilita.stato === 'Pubblicato' && !(s.modelli.find(x => x.id === b.id) || {}).visibilita ? 'In revisione KeiPRO' : b.visibilita.stato;
      const pulito = { ...copia(b), flotta: num(b.flotta), fuoriServizio: Math.min(num(b.fuoriServizio), num(b.flotta)), visibilita: { ...b.visibilita, stato: nuovo && pubblicazione === 'Pubblicato' ? 'In revisione KeiPRO' : pubblicazione } };
      const i = s.modelli.findIndex(x => x.id === b.id); if (i >= 0) s.modelli[i] = pulito; else s.modelli.push(pulito);
      for (const sv of b._servizi || []) { const x = s.servizi.find(y => y.id === sv.id); if (x) Object.assign(x, { capacita: num(sv.capacita), durata: num(sv.durata) || 1, intervallo: num(sv.intervallo), riservaCassa: num(sv.riservaCassa), online: !!sv.online, risorsa: sv.risorsa }); }
    });
    agisci(c, 'gestione', 'catalogo.modifica', 'mezzo ' + b.nome, nuovo ? 'Mezzo aggiunto al catalogo' : 'Scheda del mezzo salvata');
    st.aperto = null; st.bozza = null; c.ridisegna();
  };
  if (!b._servizi) b._servizi = collegati.map(s => ({ id: s.id, nome: s.nome, capacita: s.capacita, durata: s.durata, intervallo: s.intervallo, riservaCassa: s.riservaCassa || 0, online: s.online, risorsa: s.risorsa }));
  let corpo;
  if (st.scheda === 'dett') corpo = [
    h('div', { class: 'griglia2' },
      campo('mz-nome', 'Nome commerciale', inp('mz-nome', b.nome, v => set('nome', v), { disabled: !puo || null })),
      campo('mz-tip', 'Tipologia', h('select', { id: 'mz-tip', disabled: !puo || null, onChange: e => { b.tipologia = e.target.value; b.servizi = []; b._servizi = []; c.ridisegna(); } }, sede.tipologie.map(t => h('option', { value: t.id, selected: t.id === b.tipologia ? true : null }, t.nome))), 'Categoria: ' + (tip ? tip.categoria : '—')),
      campo('mz-marca', 'Marca', inp('mz-marca', b.marca, v => set('marca', v), { disabled: !puo || null })),
      campo('mz-mod', 'Modello', inp('mz-mod', b.modello, v => set('modello', v), { disabled: !puo || null }))),
    h('div', { class: 'campo' }, h('label', null, 'Prezzo, varianti commerciali e durata · dai servizi collegati'),
      collegati.length ? collegati.map(s => h('div', { class: 'kv' }, h('span', null, s.nome + ' · ' + s.durata + ' min'), h('b', null, s.varianti.map(v => v.nome + ': ' + (M.prezzoTesto(v.prezzo) || 'Prezzo mancante')).join(' · '))))
        : h('span', { class: 'piccolo' }, 'Nessun servizio collegato: il mezzo non è prenotabile.')),
    h('div', { class: 'campo' }, h('label', null, 'Servizi ed esperienze associati'), h('div', { class: 'filtri' }, svDiTip.map(s => spunta(s.nome, (b.servizi || []).includes(s.id), v => { b.servizi = v ? (b.servizi || []).concat(s.id) : b.servizi.filter(x => x !== s.id); b._servizi = null; c.ridisegna(); }, !puo)))),
    campo('mz-desc', 'Descrizione (nella tua lingua)', area('mz-desc', b.descrizione.it, v => { b.descrizione.it = v; b.descrizione.en.stato = 'automatica'; })),
    traduzioni(b.descrizione),
    h('div', { class: 'griglia2' },
      campo('mz-img', 'Immagini', h('input', { id: 'mz-img', type: 'file', accept: 'image/*', multiple: true, disabled: !puo || null, onChange: e => { b.immagini = [...e.target.files].map(f => ({ nome: f.name, url: URL.createObjectURL(f) })); c.ridisegna(); } }), 'Anteprima locale: nella versione dimostrativa le immagini non si caricano da nessuna parte.'),
      campo('mz-yt', 'Video YouTube (indirizzo)', inp('mz-yt', b.video, v => set('video', v), { type: 'url', placeholder: 'https://www.youtube.com/watch?v=…', disabled: !puo || null }), b.video && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(b.video) ? 'Indirizzo non riconosciuto come YouTube' : 'Il video non si incorpora nell’anteprima: nessun servizio esterno.')),
    (b.immagini || []).length ? h('div', { class: 'miniature' }, b.immagini.map(i => h('img', { src: i.url, alt: i.nome }))) : null,
    campo('mz-et', 'Etichette', inp('mz-et', (b.etichette || []).join(', '), v => set('etichette', v.split(',').map(x => x.trim()).filter(Boolean)), { disabled: !puo || null }), 'Separate da virgole'),
  ];
  else if (st.scheda === 'vis') corpo = [
    spunta('Gestionale interno', true, () => {}, true),
    spunta('Pagina pubblica del circuito su KeiPaddock', b.visibilita.pubblica, v => { b.visibilita.pubblica = v; c.ridisegna(); }, !puo),
    h('div', { class: 'campo' }, h('label', null, 'Canali commerciali autorizzati'), h('div', { class: 'filtri' }, sede.cfg.tracciamenti.provenienze.filter(p => p.tecnica).map(p => spunta(p.nome, b.visibilita.canali.includes(p.id), v => { b.visibilita.canali = v ? b.visibilita.canali.concat(p.id) : b.visibilita.canali.filter(x => x !== p.id); }, !puo || !b.visibilita.pubblica)))),
    spunta('Operatori turistici e professionali (rapporti attivi, livello segnalatore al lancio)', b.visibilita.operatori, v => { b.visibilita.operatori = v; }, !puo || !b.visibilita.pubblica),
    campo('mz-stato', 'Stato di pubblicazione', h('select', { id: 'mz-stato', disabled: !puo || null, onChange: e => { b.visibilita.stato = e.target.value; } },
      ['Bozza', 'Pubblicato', 'Ritirato'].concat(b.visibilita.stato === 'In revisione KeiPRO' ? ['In revisione KeiPRO'] : []).map(x => h('option', { value: x, selected: x === b.visibilita.stato ? true : null }, x))), 'La prima pubblicazione passa dalla revisione umana di KeiPRO: «Pubblicato» diventa «In revisione KeiPRO» finché non è approvato.'),
  ];
  else if (st.scheda === 'car') corpo = [
    h('div', { class: 'griglia2' },
      campo('mz-mot', 'Motorizzazione', inp('mz-mot', b.motore, v => set('motore', v), { disabled: !puo || null })),
      campo('mz-cc', 'Cilindrata (cc)', inp('mz-cc', b.cilindrata, v => set('cilindrata', num(v)), { type: 'number', min: '0', disabled: !puo || null })),
      campo('mz-cv', 'Potenza', inp('mz-cv', b.potenza, v => set('potenza', v), { disabled: !puo || null })),
      campo('mz-esp', 'Livello di esperienza', h('select', { id: 'mz-esp', disabled: !puo || null, onChange: e => set('esperienza', e.target.value) }, ESPERIENZA.map(x => h('option', { value: x, selected: x === b.esperienza ? true : null }, x)))),
      campo('mz-eta', 'Età minima (anni)', inp('mz-eta', b.eta, v => set('eta', num(v)), { type: 'number', min: '0', disabled: !puo || null })),
      campo('mz-alt', 'Altezza minima (cm)', inp('mz-alt', b.altezza, v => set('altezza', num(v)), { type: 'number', min: '0', disabled: !puo || null }))),
    campo('mz-sic', 'Condizioni di utilizzo e sicurezza', area('mz-sic', b.sicurezza.it, v => { b.sicurezza.it = v; b.sicurezza.en.stato = 'da validare'; }), 'Requisiti verificati dal personale del circuito in pista.'),
    traduzioni(b.sicurezza),
  ];
  else corpo = [
    h('div', { class: 'griglia2' },
      campo('mz-fl', 'Quantità mezzi (flotta)', inp('mz-fl', b.flotta, v => set('flotta', num(v)), { type: 'number', min: '0', disabled: !puo || null })),
      campo('mz-fs', 'Fuori servizio', inp('mz-fs', b.fuoriServizio, v => set('fuoriServizio', num(v)), { type: 'number', min: '0', disabled: !puo || null }), 'I mezzi fuori servizio non si vendono su nessun canale.')),
    b._servizi.length ? b._servizi.map(sv => h('fieldset', { class: 'pannello fs-servizio' }, h('legend', { class: 'h-blk' }, sv.nome),
      h('div', { class: 'griglia2' },
        campo('mz-cap-' + sv.id, 'Capacità per turno', inp('mz-cap-' + sv.id, sv.capacita, v => { sv.capacita = v; }, { type: 'number', min: '0', disabled: !puo || null }), 'Mai oltre il limite di sicurezza della risorsa'),
        campo('mz-ris-' + sv.id, 'Calendario associato', h('select', { id: 'mz-ris-' + sv.id, disabled: !puo || null, onChange: e => { sv.risorsa = e.target.value; } }, sede.risorse.map(r => h('option', { value: r.id, selected: r.id === sv.risorsa ? true : null }, r.nome)))),
        campo('mz-dur-' + sv.id, 'Durata del turno (min)', inp('mz-dur-' + sv.id, sv.durata, v => { sv.durata = v; }, { type: 'number', min: '1', disabled: !puo || null })),
        campo('mz-int-' + sv.id, 'Intervallo tecnico (min)', inp('mz-int-' + sv.id, sv.intervallo, v => { sv.intervallo = v; }, { type: 'number', min: '0', disabled: !puo || null })),
        campo('mz-ri-' + sv.id, 'Riserva per la cassa (posti)', inp('mz-ri-' + sv.id, sv.riservaCassa, v => { sv.riservaCassa = v; }, { type: 'number', min: '0', disabled: !puo || null }))),
      spunta('Disponibile online', sv.online, v => { sv.online = v; }, !puo))) : h('p', { class: 'piccolo' }, 'Collega almeno un servizio nei Dettagli per impostare la disponibilità.'),
    h('p', { class: 'piccolo' }, 'Disponibilità calcolata ora: ' + Math.max(0, num(b.flotta) - num(b.fuoriServizio)) + ' mezzi utilizzabili. Orari, timeline e modulo rapido si aggiornano con il salvataggio.'),
  ];
  return h('div', { class: 'colonna scheda-mezzo' },
    h('a', { class: 'btn-testo', href: '#', stile: 'align-self:flex-start', onClick: e => { e.preventDefault(); st.aperto = null; st.bozza = null; c.ridisegna(); } }, '← Catalogo'),
    h('div', null, h('p', { class: 'data' }, (tip ? tip.categoria + ' · ' + tip.nome : '') + ' · ' + sede.nome), h('h2', { class: 'h-sez' }, b.nome || 'Nuovo mezzo')),
    !puo ? notaRuolo('', 'Sola lettura: per modificare il catalogo serve il permesso aggiuntivo «catalogo».') : null,
    schedeTab([['dett', 'Dettagli'], ['vis', 'Visibilità'], ['car', 'Caratteristiche'], ['disp', 'Disponibilità']], st.scheda, x => { st.scheda = x; c.ridisegna(); }),
    h('div', { class: 'colonna' }, corpo),
    puo ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pieno grande', onClick: salva }, 'Salva la scheda'), h('button', { class: 'btn grande', onClick: () => { st.aperto = null; st.bozza = null; c.ridisegna(); } }, 'Annulla')) : null);
}

function editorServizio(c, sede, modCat, modPrezzi) {
  const b = st.svBozza;
  const salva = () => {
    if (!b.nome.trim()) { b.errore = 'Scrivi il nome del servizio.'; c.ridisegna(); return; }
    if (b.tipo === A.TIPO && !b.fasce.length) { b.errore = 'Aggiungi almeno una fascia di accesso.'; c.ridisegna(); return; }
    let inRev = false;
    c.F.scriviSede(c.pid, s => { let x = s.servizi.find(y => y.id === b.id);
      // la tipologia «Kart proprio» si crea insieme al primo servizio di prove libere (una sola scrittura)
      if (b.tipologia === 'kart-proprio' && !s.tipologie.find(t => t.id === 'kart-proprio')) s.tipologie.push({ id: 'kart-proprio', nome: 'Kart proprio', categoria: 'Kart', risorsa: b.risorsa, classe: 'racing', propri: true });
      if (!x) { const tp = s.tipologie.find(t => t.id === b.tipologia); x = { id: b.id, tipologia: b.tipologia, tipoRisorsa: tp && tp.propri ? 'Capacità' : 'Unità singola', stato: 'Bozza', varianti: [] }; s.servizi.push(x); }
      if (b.nuovo) x.tipologia = b.tipologia;
      const gia = x.stato === 'Pubblicato' || x.giaPubblicato;
      if (b.tipo === A.TIPO) {   // KPD-ACCESSO-01: fasce, capacità, categorie, gruppi, requisiti; un prezzo cambiato dopo la pubblicazione torna in revisione KeiPRO
        const nuovo = daBozza(b), cambiati = gia && !(c.sessione && c.sessione.interno === 'dir') && JSON.stringify(prezziFasce(x.fasce)) !== JSON.stringify(prezziFasce(nuovo.fasce));
        if (cambiati) { inRev = true; const vecchi = Object.fromEntries((x.fasce || []).map(f => [f.id, f.prezzo])); nuovo.fasceProposte = nuovo.fasce; nuovo.fasce = nuovo.fasce.map(f => ({ ...f, prezzo: vecchi[f.id] ?? null })); nuovo.prezziInRevisione = true;
          nuovo.varianti = nuovo.fasce.map(f => ({ id: f.id, nome: f.nome, turni: 1, prezzo: f.prezzo })); }
        else if (!gia || !x.prezziInRevisione) { delete x.fasceProposte; delete x.prezziInRevisione; }
        Object.assign(x, nuovo, { nome: b.nome, online: !!b.online, risorsa: b.risorsa, riservaCassa: 0, capacita: nuovo.capacita,
          stato: b.stato === 'Pubblicato' && !gia ? 'In revisione KeiPRO' : b.stato, giaPubblicato: gia || undefined });
        return;
      }
      if (b.nuovo) { delete x.tipo; }
      Object.assign(x, { nome: b.nome, durata: num(b.durata) || 1, intervallo: num(b.intervallo), capacita: num(b.capacita), riservaCassa: num(b.riservaCassa), online: !!b.online, risorsa: b.risorsa,
        stato: b.stato === 'Pubblicato' && !gia ? 'In revisione KeiPRO' : b.stato, giaPubblicato: gia || undefined });
      if (!modPrezzi && !x.varianti.length) x.varianti = [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: null }];
      if (modPrezzi) x.varianti = b.varianti.map(v => ({ ...v, turni: Math.max(1, num(v.turni)), prezzo: v.modo === 'importo' ? (v.euro === '' || v.euro === null || isNaN(Number(String(v.euro).replace(',', '.'))) ? null : { modo: 'importo', euro: Number(String(v.euro).replace(',', '.')) }) : v.modo === 'mancante' ? null : { modo: v.modo } }));
    });
    agisci(c, 'gestione', modPrezzi ? 'prezzi.varia' : 'catalogo.modifica', 'servizio ' + b.nome, 'Servizio salvato' + (inRev ? ' · i prezzi nuovi passano dalla revisione KeiPRO, restano in vendita quelli di prima' : '')); st.svAperto = null; st.svBozza = null; c.ridisegna();
  };
  return h('div', { class: 'pannello editor-sv colonna', 'data-editor-servizio': '' }, h('h2', { class: 'h-blk' }, b.nuovo ? 'Nuovo servizio' : 'Servizio · ' + b.nome),
    b.errore ? h('p', { class: 'avviso', role: 'alert' }, b.errore) : null,
    h('div', { class: 'griglia2' },
      b.nuovo && b.tipologia === 'kart-proprio' ? campo('sv-tip', 'Tipologia di mezzo', h('span', { id: 'sv-tip' }, 'Kart · Kart proprio (i kart sono dei piloti)')) : b.nuovo ? campo('sv-tip', 'Tipologia di mezzo', h('select', { id: 'sv-tip', onChange: e => { b.tipologia = e.target.value; const t = M.tipologia(sede, b.tipologia); if (t) b.risorsa = t.risorsa; } }, sede.tipologie.filter(t => !t.archiviata).map(t => h('option', { value: t.id, selected: t.id === b.tipologia ? true : null }, t.categoria + ' · ' + t.nome)))) : null,
      campo('sv-nome', 'Nome', h('input', { id: 'sv-nome', value: b.nome, onInput: e => { b.nome = e.target.value; } })),
      campo('sv-ris', 'Calendario associato', h('select', { id: 'sv-ris', onChange: e => { b.risorsa = e.target.value; } }, sede.risorse.map(r => h('option', { value: r.id, selected: r.id === b.risorsa ? true : null }, r.nome)))),
      ...(b.tipo === A.TIPO ? [] : [
      campo('sv-dur', 'Durata (min)', inp('sv-dur', b.durata, v => { b.durata = v; }, { type: 'number', min: '1' })),
      campo('sv-int', 'Intervallo tecnico (min)', inp('sv-int', b.intervallo, v => { b.intervallo = v; }, { type: 'number', min: '0' })),
      campo('sv-cap', 'Capacità per turno', inp('sv-cap', b.capacita, v => { b.capacita = v; }, { type: 'number', min: '0' })),
      campo('sv-ri', 'Riserva per la cassa', inp('sv-ri', b.riservaCassa, v => { b.riservaCassa = v; }, { type: 'number', min: '0' }))]),
      campo('sv-stato', 'Stato', h('select', { id: 'sv-stato', onChange: e => { b.stato = e.target.value; } }, ['Bozza', 'Pubblicato', 'Ritirato'].concat(b.stato === 'In revisione KeiPRO' ? [b.stato] : []).map(x => h('option', { value: x, selected: x === b.stato ? true : null }, x))))),
    spunta('Disponibile online', b.online, v => { b.online = v; }),
    b.tipologia === 'kart-proprio' ? h('fieldset', { class: 'campo' }, h('legend', null, 'Tipo di servizio'), b.nuovo ? h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': 'Tipo di servizio' },
      [[A.TIPO, 'Accesso pista', 'senza minuti: il pilota sceglie una fascia'], ['turni', 'A turni', 'come il noleggio, con durata e intervallo']].map(([k, t, x]) => h('button', { type: 'button', class: 'filtro', role: 'radio', 'data-sv-tipo': k,
        'aria-checked': (b.tipo === A.TIPO) === (k === A.TIPO) ? 'true' : 'false', stile: 'display:flex;flex-direction:column;align-items:flex-start;min-height:56px',
        onClick: () => { if (k === A.TIPO) Object.assign(b, inBozza(A.nuovoServizio({ ...b }, (sede.cfg.orari || {}).fasce))); else { b.tipo = 'turni'; b.durata = 165; b.intervallo = 15; b.capacita = 8; b.varianti = [{ id: 'v1', nome: 'Mezza giornata', turni: 1, modo: 'importo', euro: '' }]; } c.ridisegna(); } },
        h('b', null, t), h('span', { stile: 'font-size:13px' }, x))))
      : h('p', { id: 'sv-tipo-fisso' }, b.tipo === A.TIPO ? 'Accesso pista' : 'A turni')) : null,
    b.tipo === A.TIPO && b.prezziInRevisione ? h('p', { class: 'avviso' }, 'Prezzi nuovi in revisione KeiPRO: fino all’approvazione restano in vendita quelli di prima.') : null,
    ...(b.tipo === A.TIPO ? editorAccesso(c, sede, b, modPrezzi) : [
    h('div', { class: 'campo' }, h('label', null, 'Varianti commerciali e prezzi' + (modPrezzi ? '' : ' · sola lettura: serve il permesso «prezzi»')),
      b.varianti.map((v, i) => h('div', { class: 'variante' },
        b.varianti.length > 1 && modPrezzi ? h('button', { class: 'btn-testo', 'aria-label': 'Togli la variante', onClick: () => { b.varianti.splice(i, 1); c.ridisegna(); } }, 'Togli') : null,
        inp('va-n-' + i, v.nome, x => { v.nome = x; }, { 'aria-label': 'Nome della variante', disabled: !modPrezzi || null }),
        inp('va-t-' + i, v.turni, x => { v.turni = x; }, { type: 'number', min: '1', 'aria-label': 'Turni', disabled: !modPrezzi || null }),
        h('select', { 'aria-label': 'Modalità di prezzo', disabled: !modPrezzi || null, onChange: e => { v.modo = e.target.value; c.ridisegna(); } }, [['importo', 'Importo'], ['gratuito', 'Gratuito'], ['richiesta', 'Su richiesta'], ['mancante', 'Da impostare']].map(([k, t]) => h('option', { value: k, selected: k === v.modo ? true : null }, t))),
        v.modo === 'importo' ? inp('va-e-' + i, v.euro, x => { v.euro = x; }, { inputmode: 'decimal', 'aria-label': 'Prezzo in euro, IVA inclusa', placeholder: 'Prezzo €', disabled: !modPrezzi || null }) : null))),
    modPrezzi ? h('button', { class: 'btn', stile: 'align-self:flex-start', onClick: () => { const n = b.varianti.length + 1; b.varianti.push({ id: 'v' + n + Date.now().toString(36), nome: n + ' turni', turni: n, modo: 'importo', euro: '' }); c.ridisegna(); } }, '+ Variante') : null,
    h('p', { class: 'piccolo' }, 'Un importo vuoto resta «Prezzo mancante», mai zero. «Gratuito» e «Su richiesta» sono modalità esplicite. Il prezzo è uguale su tutti i canali.'), ]),
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn pieno', onClick: salva }, 'Salva'), h('button', { class: 'btn', onClick: () => { st.svAperto = null; c.ridisegna(); } }, 'Annulla')));
}

// ---------- 0.3 · Autonomia del gestore: crea, modifica, duplica, disattiva, archivia; elimina solo senza riferimenti né storico.
function azioni(c, { id, nome, modifica, extra, duplica, attivo, onAttivo, archiviato, onArchivia, riferimenti, onElimina }) {
  const mod = puoPartner(c.ctx, 'catalogo.modifica');
  if (!mod) return modifica ? h('div', { class: 'cat-az' }, h('button', { class: 'btn', onClick: modifica }, 'Apri')) : null;
  const elimina = async () => {
    const r = await conferma({ titolo: 'Eliminare definitivamente «' + nome + '»?', etichetta: 'Elimina', azione: 'eliminare la voce dal catalogo', perimetro: c.F.nomePartner(c.pid) + ' · ' + nome,
      conseguenze: ['non ha prenotazioni, collegamenti né storico da conservare', 'l’eliminazione non si può annullare'], responsabilita: 'personale del circuito' });
    if (r) onElimina();
  };
  return h('div', { class: 'cat-az', 'data-azioni': id },
    modifica ? h('button', { class: 'btn', onClick: modifica }, 'Modifica') : null, extra || null,
    duplica ? h('button', { class: 'btn', onClick: duplica }, 'Duplica') : null,
    onAttivo && !archiviato ? h('button', { class: 'btn', onClick: onAttivo }, attivo ? 'Disattiva' : 'Riattiva') : null,
    onArchivia ? h('button', { class: 'btn', onClick: onArchivia }, archiviato ? 'Ripristina' : 'Archivia') : null,
    onElimina ? (riferimenti ? h('span', { class: 'piccolo cat-rif' }, 'Non eliminabile: ' + riferimenti) : h('button', { class: 'btn', onClick: elimina }, 'Elimina')) : null);
}
const prezziFasce = (l) => (l || []).map(f => [f.id, f.prezzo ? f.prezzo.euro : null]);
const fatto = (c, azione, perimetro, testo) => { agisci(c, 'gestione', azione, perimetro, testo); c.ridisegna(); };
const nid = (s, p) => s.id + '-' + p + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
function rifMezzo(sede, m) {
  const p = sede.prenotazioni.filter(b => b.modello === m.id).length;
  if (p) return p + ' prenotazioni';
  if (!m.nuovoInSessione && sede.prenotazioni.some(b => b.tipologia === m.tipologia)) return 'storico delle prenotazioni della tipologia';
  return '';
}
function rifServizio(sede, v) {
  const p = sede.prenotazioni.filter(b => b.servizio === v.id).length; if (p) return p + ' prenotazioni';
  const m = sede.modelli.filter(x => (x.servizi || []).includes(v.id)).length; return m ? 'collegato a ' + m + (m === 1 ? ' mezzo' : ' mezzi') : '';
}
function rifExtra(sede, e) {
  const p = sede.prenotazioni.filter(b => (b.extra || []).some(x => x.id === e.id)).length; if (p) return p + ' prenotazioni';
  return e.attrezzatura && (sede.attrezzature || []).some(u => u.tipo === e.attrezzatura) ? 'unità in inventario' : '';
}
function rifTipologia(sede, t) {
  const n = sede.modelli.filter(m => m.tipologia === t.id).length + sede.servizi.filter(v => v.tipologia === t.id).length + sede.prenotazioni.filter(b => b.tipologia === t.id).length;
  return n ? 'mezzi, servizi o prenotazioni collegati' : '';
}
let mostraArchivio = false;
let extraBozza = null, tipBozza = null;

function editorExtra(c, sede) {
  const b = extraBozza;
  const salva = () => {
    const prezzo = euroNum(b.prezzo);
    if (!b.nome.trim()) { b.errore = 'Scrivi il nome dell’extra.'; c.ridisegna(); return; }
    c.F.scriviSede(c.pid, s => { let x = s.extra.find(y => y.id === b.id);
      if (!x) { x = { id: b.id, attivo: true }; s.extra.push(x); }
      Object.assign(x, { nome: { it: b.nome.trim(), en: x.nome && x.nome.it === b.nome.trim() ? x.nome.en : '' }, per: b.per, fornitore: b.fornitore.trim() || 'Circuito', incassa: b.incassa.trim() || 'Circuito · in pista', prezzo, unita: b.unita.trim() || 'turno',
        capacitaGiorno: x.attrezzatura ? x.capacitaGiorno : Math.max(0, Math.round(num(b.capacita))), condizioni: { it: b.condizioni.trim(), en: x.condizioni && x.condizioni.it === b.condizioni.trim() ? x.condizioni.en : '' } }); });
    fatto(c, 'catalogo.modifica', 'servizio aggiuntivo ' + b.nome.trim(), b.nuovo ? 'Servizio aggiuntivo creato' : 'Servizio aggiuntivo salvato'); extraBozza = null; c.ridisegna();
  };
  const f = (id, et, k, at = {}) => campo(id, et, h('input', { id, value: b[k] == null ? '' : String(b[k]), onInput: e => { b[k] = e.target.value; }, ...at }));
  return h('div', { class: 'pannello colonna', 'data-editor-extra': '' }, h('h2', { class: 'h-blk' }, b.nuovo ? 'Nuovo servizio aggiuntivo' : 'Servizio aggiuntivo · ' + b.nome),
    b.errore ? h('p', { class: 'avviso', role: 'alert' }, b.errore) : null,
    h('div', { class: 'griglia2' }, f('ex-nome', 'Nome', 'nome'),
      campo('ex-per', 'Per chi', h('select', { id: 'ex-per', onChange: e => { b.per = e.target.value; } }, [['tutti', 'Tutti i servizi'], ['kart-proprio', 'Solo prove libere con kart proprio']].map(([k, t]) => h('option', { value: k, selected: k === b.per ? true : null }, t)))),
      f('ex-prezzo', 'Prezzo (€, IVA inclusa)', 'prezzo', { inputmode: 'decimal' }), f('ex-unita', 'Unità di prezzo', 'unita', { placeholder: 'turno, ora, giornata…' }),
      f('ex-forn', 'Chi lo fornisce', 'fornitore'), f('ex-inc', 'Chi incassa', 'incassa'),
      b.attrezzatura ? null : f('ex-cap', 'Quanti al giorno', 'capacita', { type: 'number', min: '0' })),
    campo('ex-cond', 'Condizioni', h('textarea', { id: 'ex-cond', onInput: e => { b.condizioni = e.target.value; } }, b.condizioni)),
    h('p', { class: 'piccolo' }, 'Un prezzo vuoto resta «da impostare», mai zero. La traduzione in inglese la prepara KeiPaddock.'),
    h('div', { class: 'cat-az' }, h('button', { class: 'btn pieno', onClick: salva }, 'Salva'), h('button', { class: 'btn', onClick: () => { extraBozza = null; c.ridisegna(); } }, 'Annulla')));
}
const euroNum = (v) => { const t = String(v == null ? '' : v).trim().replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Number(t); };

export default function vistaCatalogo(c) {
  const sede = c.dati.sede;
  const mod = puoPartner(c.ctx, 'catalogo.modifica'), prezzi = puoPartner(c.ctx, 'prezzi.varia');
  if (st.aperto && st.bozza && st.bozza._sede === sede.id) return schedaMezzo(c, sede, mod);
  st.aperto = null;
  const apri = (m) => { st.aperto = m.id; st.scheda = 'dett'; st.bozza = { ...copia(m), _sede: sede.id }; c.ridisegna(); };
  const vedi = (x) => mostraArchivio ? true : !x.archiviato && x.stato !== 'Archiviato' && !x.archiviata;
  let corpo;
  if (st.sotto === 'mezzi') corpo = h('div', { class: 'colonna' },
    mod ? h('a', { class: 'btn pieno', stile: 'align-self:flex-start', href: '#/p/' + c.pid + '/mezzi/nuovo' }, '+ Nuovo mezzo') : null,
    h('div', { class: 'griglia-mezzi' }, sede.modelli.filter(vedi).map(m => { const t = M.tipologia(sede, m.tipologia) || { categoria: '', nome: '—' }; const sv = sede.servizi.filter(s => (m.servizi || []).includes(s.id));
      return h('article', { class: 'scheda mezzo', 'data-mezzo': m.id },
        h('div', { class: 'r1' }, h('span', { class: 'sogg' }, t.categoria + ' · ' + t.nome), stato(m.archiviato ? 'neu' : m.attivo === false ? 'neu' : m.visibilita.stato === 'Pubblicato' ? 'ok' : 'neu', m.archiviato ? 'Archiviato' : m.attivo === false ? 'Disattivato' : m.visibilita.stato)),
        h('b', { class: 'mz-nome' }, m.nome), h('span', { class: 'piccolo' }, [m.marca, m.modello, m.cilindrata ? m.cilindrata + ' cc' : null, m.eta ? 'da ' + m.eta + ' anni' : null].filter(Boolean).join(' · ') || 'Scheda da completare'),
        h('span', { class: 'piccolo' }, 'Flotta ' + m.flotta + (m.fuoriServizio ? ' · ' + m.fuoriServizio + ' fuori servizio' : '')),
        sv.map(s => h('span', { class: 'mz-sv' }, s.nome + ' · ' + s.varianti.map(v => valore(M.prezzoTesto(v.prezzo), 'Prezzo mancante')).join(' / '))),
        azioni(c, { id: m.id, nome: m.nome, modifica: () => apri(m),
          duplica: () => { c.F.scriviSede(c.pid, s => { const o = s.modelli.find(x => x.id === m.id); const n = { ...copia(o), id: nid(s, 'mz'), nome: o.nome + ' (copia)', nuovoInSessione: true, giaPubblicato: false, visibilita: { ...copia(o.visibilita), stato: 'Bozza' } }; s.modelli.push(n); }); fatto(c, 'catalogo.modifica', 'mezzo ' + m.nome, 'Mezzo duplicato in bozza'); },
          attivo: m.attivo !== false, onAttivo: () => { c.F.scriviSede(c.pid, s => { const o = s.modelli.find(x => x.id === m.id); o.attivo = o.attivo === false; }); fatto(c, 'catalogo.modifica', 'mezzo ' + m.nome, m.attivo === false ? 'Mezzo riattivato' : 'Mezzo disattivato: non si vende, resta nel catalogo con lo storico'); },
          archiviato: !!m.archiviato, onArchivia: () => { c.F.scriviSede(c.pid, s => { const o = s.modelli.find(x => x.id === m.id); o.archiviato = !o.archiviato; }); fatto(c, 'catalogo.modifica', 'mezzo ' + m.nome, m.archiviato ? 'Mezzo ripristinato' : 'Mezzo archiviato'); },
          riferimenti: rifMezzo(sede, m), onElimina: () => { c.F.scriviSede(c.pid, s => { s.modelli = s.modelli.filter(x => x.id !== m.id); }); fatto(c, 'catalogo.elimina', 'mezzo ' + m.nome, 'Mezzo eliminato'); } }));
    })));
  else if (st.sotto === 'servizi') corpo = h('div', { class: 'colonna' },
    !mod ? notaRuolo('', 'Sola lettura: per modificare il catalogo serve il permesso aggiuntivo «catalogo».') : null,
    mod && !st.svAperto ? h('button', { class: 'btn pieno', id: 'sv-nuovo', stile: 'align-self:flex-start', onClick: () => { const t = sede.tipologie.find(x => !x.archiviata) || sede.tipologie[0];
      st.svAperto = 'nuovo'; st.svBozza = { nuovo: true, id: nid(sede, 'sv'), nome: '', tipologia: t.id, risorsa: t.risorsa, durata: 10, intervallo: 5, capacita: (M.risorsa(sede, t.risorsa) || sede.risorse[0]).limite, riservaCassa: 0, online: true, stato: 'Bozza',
        varianti: [{ id: 'v1', nome: '1 turno', turni: 1, modo: 'importo', euro: '' }] }; c.ridisegna(); } }, '+ Nuovo servizio') : null,
    // Prove libere col kart dei piloti: la tipologia «Kart proprio» (mezzi dei piloti, nessuna flotta) si crea da sola la prima volta.
    // Sul portale (keipaddock.com) il servizio pubblicato fa comparire «Con il mio kart» e la sezione della pista.
    mod && !st.svAperto ? h('button', { class: 'btn', id: 'sv-nuovo-proprio', stile: 'align-self:flex-start', onClick: () => {
      const ris = sede.risorse.find(r => /pista|tracciato/i.test(r.nome || '')) || sede.risorse[0];
      st.svAperto = 'nuovo'; st.svBozza = { nuovo: true, ...inBozza(A.nuovoServizio({ id: nid(sede, 'sv'), nome: 'Accesso pista con kart proprio', tipologia: 'kart-proprio', risorsa: ris.id, riservaCassa: 0, online: true, stato: 'Bozza', varianti: [] },
        (sede.cfg.orari || {}).fasce)) }; c.ridisegna(); } }, '+ Kart proprio') : null,
    st.svAperto && st.svBozza ? editorServizio(c, sede, mod, prezzi) : null,
    h('div', { class: 'colonna' }, sede.servizi.filter(vedi).map(r => h('div', { class: 'riga cat-riga', 'data-servizio-cat': r.id },
      h('div', { class: 'c' }, h('span', { class: 'tipo' }, (M.tipologia(sede, r.tipologia) || { nome: '—' }).nome + (A.eAccesso(r) ? ' · Accesso pista · ' + (r.fasce || []).length + ' fasce · ' + (r.capacitaModo === 'fascia' ? 'posti per fascia' : r.capacita + ' piloti al giorno') + (r.prezziInRevisione ? ' · prezzi nuovi in revisione' : '') : ' · ' + r.durata + ' + ' + r.intervallo + ' min · capacità ' + r.capacita)),
        h('span', { class: 'tt' }, r.nome), h('span', { class: 'st' }, r.varianti.map(x => x.nome + ': ' + valore(M.prezzoTesto(x.prezzo), 'Prezzo mancante')).join(' · ')), h('span', { class: 'nota' }, r.stato + (r.online ? ' · online' : ' · non online') + (r.rifiuto ? ' · rifiutato da KeiPRO: ' + r.rifiuto : ''))),
      azioni(c, { id: r.id, nome: r.nome,
        modifica: () => { st.svAperto = r.id; if (A.eAccesso(r)) { st.svBozza = inBozza(r.prezziInRevisione ? { ...r, fasce: r.fasceProposte || r.fasce } : r); c.ridisegna(); return; } st.svBozza = { ...copia(r), varianti: r.varianti.map(v => ({ ...v, modo: v.prezzo ? v.prezzo.modo : 'mancante', euro: v.prezzo && v.prezzo.modo === 'importo' ? String(v.prezzo.euro).replace('.', ',') : '' })) }; c.ridisegna(); },
        duplica: () => { c.F.scriviSede(c.pid, s => { const o = s.servizi.find(x => x.id === r.id); s.servizi.push({ ...copia(o), id: nid(s, 'sv'), nome: o.nome + ' (copia)', stato: 'Bozza', giaPubblicato: false, statoPrima: undefined }); }); fatto(c, 'catalogo.modifica', 'servizio ' + r.nome, 'Servizio duplicato in bozza'); },
        attivo: r.stato !== 'Disattivato', onAttivo: () => { c.F.scriviSede(c.pid, s => { const v = s.servizi.find(y => y.id === r.id); if (v.stato === 'Disattivato') v.stato = v.statoPrima || (v.giaPubblicato ? 'Pubblicato' : 'Bozza'); else { v.statoPrima = v.stato; if (v.stato === 'Pubblicato') v.giaPubblicato = true; v.stato = 'Disattivato'; } });
          fatto(c, 'catalogo.modifica', 'servizio ' + r.nome, r.stato === 'Disattivato' ? 'Servizio riattivato' : 'Servizio disattivato: le prenotazioni già prese restano'); },
        archiviato: r.stato === 'Archiviato', onArchivia: () => { c.F.scriviSede(c.pid, s => { const v = s.servizi.find(y => y.id === r.id); if (v.stato === 'Archiviato') v.stato = v.giaPubblicato ? 'Disattivato' : 'Bozza'; else { if (v.stato === 'Pubblicato') v.giaPubblicato = true; v.stato = 'Archiviato'; } });
          fatto(c, 'catalogo.modifica', 'servizio ' + r.nome, r.stato === 'Archiviato' ? 'Servizio ripristinato, da riattivare' : 'Servizio archiviato'); },
        riferimenti: rifServizio(sede, r), onElimina: () => { c.F.scriviSede(c.pid, s => { s.servizi = s.servizi.filter(x => x.id !== r.id); }); fatto(c, 'catalogo.elimina', 'servizio ' + r.nome, 'Servizio eliminato'); } })))),
    h('p', { class: 'piccolo' }, 'Prezzi dimostrativi del circuito. La prima pubblicazione di ogni servizio passa dalla revisione umana di KeiPRO.'));
  else if (st.sotto === 'extra') corpo = h('div', { class: 'colonna' },
    h('p', { class: 'piccolo' }, 'Extra facoltativi del portale (11.4–11.8): ogni extra è una voce del catalogo con la sua risorsa nell’inventario unico, prenotata insieme al turno.'),
    mod && !extraBozza ? h('button', { class: 'btn pieno', id: 'ex-nuovo', stile: 'align-self:flex-start', onClick: () => { extraBozza = { nuovo: true, id: 'ex' + Date.now().toString(36), nome: '', per: 'tutti', prezzo: '', unita: 'turno', fornitore: 'Circuito', incassa: 'Circuito · in pista', capacita: '5', condizioni: '' }; c.ridisegna(); } }, '+ Nuovo servizio aggiuntivo') : null,
    extraBozza ? editorExtra(c, sede) : null,
    h('div', { class: 'colonna' }, (sede.extra || []).filter(e => mostraArchivio || !e.archiviato).map(r => h('div', { class: 'riga cat-riga', 'data-extra-cat': r.id },
      h('div', { class: 'c' }, h('span', { class: 'tipo' }, (r.per === 'kart-proprio' ? 'Prove libere con kart proprio' : 'Tutti i servizi') + ' · fornisce ' + r.fornitore), h('span', { class: 'tt' }, r.nome.it),
        h('span', { class: 'st' }, (r.prezzo == null ? 'Prezzo da impostare' : M.euro(r.prezzo) + ' / ' + r.unita) + ' · ' + (r.attrezzatura ? (sede.attrezzature || []).filter(u => u.tipo === r.attrezzatura && !['guasta', 'da controllare', 'dismessa'].includes(u.stato)).length + ' unità utilizzabili' : (r.capacitaGiorno || 0) + ' al giorno')),
        h('span', { class: 'nota' }, r.archiviato ? 'Archiviato' : r.attivo ? 'Attivo' : 'Disattivato')),
      azioni(c, { id: r.id, nome: r.nome.it,
        modifica: () => { extraBozza = { id: r.id, nome: r.nome.it, per: r.per, prezzo: r.prezzo == null ? '' : String(r.prezzo).replace('.', ','), unita: r.unita || '', fornitore: r.fornitore || '', incassa: r.incassa || '', capacita: String(r.capacitaGiorno || 0), condizioni: r.condizioni ? r.condizioni.it : '', attrezzatura: r.attrezzatura }; c.ridisegna(); },
        duplica: r.attrezzatura ? null : () => { c.F.scriviSede(c.pid, s => { const o = s.extra.find(x => x.id === r.id); s.extra.push({ ...copia(o), id: 'ex' + Date.now().toString(36), nome: { it: o.nome.it + ' (copia)', en: '' }, attivo: false }); }); fatto(c, 'catalogo.modifica', 'extra ' + r.nome.it, 'Servizio aggiuntivo duplicato, non attivo'); },
        attivo: !!r.attivo, onAttivo: () => { c.F.scriviSede(c.pid, s => { const o = s.extra.find(x => x.id === r.id); o.attivo = !o.attivo; }); fatto(c, 'catalogo.modifica', 'extra ' + r.nome.it, r.attivo ? 'Servizio aggiuntivo disattivato' : 'Servizio aggiuntivo riattivato'); },
        archiviato: !!r.archiviato, onArchivia: () => { c.F.scriviSede(c.pid, s => { const o = s.extra.find(x => x.id === r.id); o.archiviato = !o.archiviato; if (o.archiviato) o.attivo = false; }); fatto(c, 'catalogo.modifica', 'extra ' + r.nome.it, r.archiviato ? 'Servizio aggiuntivo ripristinato, da riattivare' : 'Servizio aggiuntivo archiviato'); },
        riferimenti: rifExtra(sede, r), onElimina: () => { c.F.scriviSede(c.pid, s => { s.extra = s.extra.filter(x => x.id !== r.id); }); fatto(c, 'catalogo.elimina', 'extra ' + r.nome.it, 'Servizio aggiuntivo eliminato'); } })))));
  else {
    const nt = st.nuovaTip;
    corpo = h('div', { class: 'colonna' },
      h('p', { class: 'piccolo' }, 'Regole del catalogo comune: tipologie dello stesso gruppo di compatibilità possono condividere un turno sulla stessa risorsa; gruppi diversi no.'),
      mod ? (nt ? h('div', { class: 'riga' },
        h('div', { class: 'campo compatto' }, h('label', { for: 'tp-n' }, 'Nome'), inp('tp-n', nt.nome, v => { nt.nome = v; })),
        menu('tp-c', 'Categoria', nt.categoria, [['Kart', 'Kart'], ['Moto', 'Moto']], v => { nt.categoria = v; }, { compatto: true }),
        menu('tp-r', 'Risorsa', nt.risorsa, sede.risorse.map(r => [r.id, r.nome]), v => { nt.risorsa = v; }, { compatto: true }),
        menu('tp-k', 'Compatibile con', nt.classe, [...new Set(sede.tipologie.map(t => t.classe))].map(k => [k, 'gruppo «' + k + '»']).concat([['nuova', 'Nessuna: attività a sé']]), v => { nt.classe = v; }, { compatto: true }),
        h('button', { class: 'btn pieno', onClick: () => { if (!nt.nome.trim()) return; c.F.scriviSede(c.pid, s => { if (nt.id) { const t = s.tipologie.find(x => x.id === nt.id); Object.assign(t, { nome: nt.nome.trim(), categoria: nt.categoria, risorsa: nt.risorsa, classe: nt.classe === 'nuova' ? 'tp-' + Date.now() : nt.classe }); }
          else s.tipologie.push({ id: s.id + '-t' + Date.now(), nome: nt.nome.trim(), categoria: nt.categoria, risorsa: nt.risorsa, classe: nt.classe === 'nuova' ? 'tp-' + Date.now() : nt.classe }); });
          agisci(c, 'gestione', 'catalogo.modifica', 'tipologia ' + nt.nome, nt.id ? 'Tipologia salvata' : 'Tipologia aggiunta'); st.nuovaTip = null; c.ridisegna(); } }, nt.id ? 'Salva' : 'Aggiungi'), h('button', { class: 'btn', onClick: () => { st.nuovaTip = null; c.ridisegna(); } }, 'Annulla'))
        : h('button', { class: 'btn pieno', stile: 'align-self:flex-start', onClick: () => { st.nuovaTip = { nome: '', categoria: 'Kart', risorsa: sede.risorse[0].id, classe: 'nuova' }; c.ridisegna(); } }, '+ Nuova tipologia')) : null,
      h('div', { class: 'colonna' }, sede.tipologie.filter(t => mostraArchivio || !t.archiviata).map(t => h('div', { class: 'riga cat-riga', 'data-tipologia': t.id },
        h('div', { class: 'c' }, h('span', { class: 'tipo' }, t.categoria + ' · ' + (M.risorsa(sede, t.risorsa) || { nome: '—' }).nome + ' · gruppo «' + t.classe + '»'), h('span', { class: 'tt' }, t.nome),
          h('span', { class: 'st' }, (t.propri ? 'Mezzi dei piloti' : M.flotta(sede, t.id) + ' mezzi utilizzabili') + (t.archiviata ? ' · archiviata' : t.disattivata ? ' · disattivata' : ''))),
        azioni(c, { id: t.id, nome: t.nome, modifica: () => { st.nuovaTip = { id: t.id, nome: t.nome, categoria: t.categoria, risorsa: t.risorsa, classe: t.classe }; c.ridisegna(); },
          duplica: () => { c.F.scriviSede(c.pid, s => { const o = s.tipologie.find(x => x.id === t.id); s.tipologie.push({ ...copia(o), id: s.id + '-t' + Date.now(), nome: o.nome + ' (copia)', propri: undefined }); }); fatto(c, 'catalogo.modifica', 'tipologia ' + t.nome, 'Tipologia duplicata'); },
          attivo: !t.disattivata, onAttivo: () => { c.F.scriviSede(c.pid, s => { const o = s.tipologie.find(x => x.id === t.id); o.disattivata = !o.disattivata; }); fatto(c, 'catalogo.modifica', 'tipologia ' + t.nome, t.disattivata ? 'Tipologia riattivata' : 'Tipologia disattivata: i suoi mezzi non si vendono'); },
          archiviato: !!t.archiviata, onArchivia: () => { c.F.scriviSede(c.pid, s => { const o = s.tipologie.find(x => x.id === t.id); o.archiviata = !o.archiviata; if (o.archiviata) o.disattivata = true; }); fatto(c, 'catalogo.modifica', 'tipologia ' + t.nome, t.archiviata ? 'Tipologia ripristinata' : 'Tipologia archiviata'); },
          riferimenti: rifTipologia(sede, t), onElimina: () => { c.F.scriviSede(c.pid, s => { s.tipologie = s.tipologie.filter(x => x.id !== t.id); }); fatto(c, 'catalogo.elimina', 'tipologia ' + t.nome, 'Tipologia eliminata'); } })))));
  }
  return h('div', { class: 'colonna' },
    h('div', { class: 'filtri', role: 'group', 'aria-label': 'Catalogo' }, [['mezzi', 'Kart e moto'], ['servizi', 'Servizi e listini'], ['extra', 'Servizi aggiuntivi'], ['tipologie', 'Tipologie']].map(([k, t]) => h('button', { class: 'filtro', 'aria-pressed': st.sotto === k ? 'true' : 'false', onClick: () => { st.sotto = k; c.ridisegna(); } }, t))),
    h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: mostraArchivio ? true : null, onChange: e => { mostraArchivio = e.target.checked; c.ridisegna(); } }), 'Mostra anche l’archivio'),
    corpo);
}
