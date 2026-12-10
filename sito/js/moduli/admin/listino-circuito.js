// KeiPaddock · DIR-CIRCUITI-01 · listino e pagina pubblica di un circuito, dalla Dashboard (Salvo, 10/12/2026 14:40:
// «le piste le devo aprire io da dashboard. Io devo avere la possibilità di crearle da zero, poi decidiamo cosa si può fare
// per il gestore in area manager»).
// Solo Direzione (dir, adm): keipaddock.direzione_sede legge, keipaddock.direzione_salva_sede salva con motivo, storico e registro.
// Si modifica una bozza in memoria; niente parte finché non premi «Salva». Ciò che il Manager ha già scritto e qui non si vede
// (descrizioni, foto dei kart, extra…) resta com'è: le voci si uniscono per id.
// Un prezzo vuoto resta vuoto («Prezzo non disponibile» sul portale), mai 0. Per pubblicare un turno serve il prezzo di 1 turno.
import { h, stato, conferma, esito } from '../../core/ui.js';
import * as RM from '../../core/remoto.js';

const GIORNI = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Gio'], [5, 'Ven'], [6, 'Sab'], [0, 'Dom']];
const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise',
  'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Trentino-Alto Adige', 'Umbria', "Valle d'Aosta", 'Veneto'];
const PROPRIO = 'kart-proprio';
const st = { aperta: null, doc: {}, bozza: {}, errore: {}, esito: {}, invio: false };

const copia = (o) => JSON.parse(JSON.stringify(o));
const nuovoId = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const slug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'kart';
const numero = (v) => { const t = String(v ?? '').trim().replace(',', '.'); if (t === '') return null; const n = Number(t); return Number.isFinite(n) ? n : NaN; };
const testoEuro = (p) => (p && p.modo === 'importo' && typeof p.euro === 'number' ? String(p.euro).replace('.', ',') : '');

/** Documento → bozza modificabile (orari, kart, turni, pagina). */
function inBozza(d) {
  const cfg = d.cfg || {}, orari = cfg.orari || {};
  const kart = (d.modelli || []).map(m => ({ id: m.id, nome: m.nome || '', flotta: m.flotta ?? '', eta: m.eta ?? '', altezza: m.altezza ?? '', pubblico: !m.visibilita || m.visibilita.pubblica !== false, tipologia: m.tipologia }));
  const turni = (d.servizi || []).map(s => {
    const v = (n) => (s.varianti || []).find(x => x.turni === n);
    const m = (d.modelli || []).find(k => (k.servizi || []).includes(s.id));
    return { id: s.id, nome: s.nome || '', kart: s.tipologia === PROPRIO ? PROPRIO : (m ? m.id : ''), durata: s.durata ?? 10, capacita: s.capacita ?? '', online: !!s.online,
      pubblicato: s.stato === 'Pubblicato', p1: testoEuro(v(1) && v(1).prezzo), p2: testoEuro(v(2) && v(2).prezzo), p3: testoEuro(v(3) && v(3).prezzo),
      altriPrezzi: (s.varianti || []).some(x => x.prezzo && x.prezzo.modo !== 'importo') };
  });
  const p = d.portale || {};
  return { fasce: copia(orari.fasce || []), chiusura: copia(orari.chiusura || []), kart, turni,
    pagina: { descrizione: p.descrizione || '', regione: p.regione || '', provincia: p.provincia || (cfg.generali && cfg.generali.provincia) || '',
      lat: p.lat ?? (d.pista && d.pista.lat) ?? '', lon: p.lon ?? (d.pista && d.pista.lon) ?? '', lunghezza: p.lunghezza ?? (d.pista && d.pista.lunghezza) ?? '', foto: (p.foto || []).join('\n') },
    pubblicato: !!p.pubblicato };
}

/** Bozza → documento da salvare, unito a ciò che c'era (le voci sconosciute restano). Restituisce { doc } oppure { errore }. */
function inDocumento(d, b, pubblicare) {
  for (const f of b.fasce) if (!/^\d{2}:\d{2}$/.test(f.da) || !/^\d{2}:\d{2}$/.test(f.a) || f.da >= f.a) return { errore: 'Orari: «' + (f.nome || 'fascia') + '» ha un orario non valido' };
  const kartOk = b.kart.filter(k => k.nome.trim());
  for (const k of kartOk) { const n = numero(k.flotta); if (n === null || !(n >= 0) || !Number.isInteger(n)) return { errore: 'Kart «' + k.nome + '»: scrivi quanti sono' }; }
  const turni = b.turni.filter(t => t.nome.trim());
  for (const t of turni) {
    const dur = numero(t.durata); if (!(dur >= 1 && dur <= 600) || !Number.isInteger(dur)) return { errore: 'Turno «' + t.nome + '»: durata in minuti non valida' };
    if (!t.kart || (t.kart !== PROPRIO && !kartOk.some(k => k.id === t.kart))) return { errore: 'Turno «' + t.nome + '»: scegli il kart' };
    for (const k of ['p1', 'p2', 'p3']) { const n = numero(t[k]); if (Number.isNaN(n) || (n !== null && n < 0)) return { errore: 'Turno «' + t.nome + '»: prezzo non valido' }; }
    if (t.pubblicato && numero(t.p1) === null && !t.altriPrezzi) return { errore: 'Turno «' + t.nome + '»: per pubblicarlo serve il prezzo di 1 turno (si paga in pista)' };
  }
  const tipologie = (d.tipologie || []).filter(x => x.id === PROPRIO || kartOk.some(k => k.tipologia === x.id) || !(d.modelli || []).some(m => m.tipologia === x.id));
  const modelli = kartOk.map(k => {
    const prima = (d.modelli || []).find(m => m.id === k.id) || {};
    const tip = prima.tipologia || 'kart-' + slug(k.nome);
    if (!tipologie.some(x => x.id === tip)) tipologie.push({ id: tip, nome: k.nome.trim(), categoria: 'Kart', risorsa: 'pista', classe: 'noleggio' });
    k.tipologia = tip;
    const vis = prima.visibilita || { gestionale: true, operatori: false };
    return { ...prima, id: k.id, nome: k.nome.trim(), tipologia: tip, flotta: numero(k.flotta), fuoriServizio: prima.fuoriServizio || 0, eta: numero(k.eta), altezza: numero(k.altezza),
      servizi: turni.filter(t => t.kart === k.id).map(t => t.id),
      visibilita: { ...vis, pubblica: k.pubblico, canali: k.pubblico ? ['portale'] : [], stato: k.pubblico ? 'Pubblicato' : 'Bozza' } };
  });
  if (turni.some(t => t.kart === PROPRIO) && !tipologie.some(x => x.id === PROPRIO))
    tipologie.push({ id: PROPRIO, nome: 'Kart proprio', categoria: 'Kart', risorsa: 'pista', classe: 'racing', propri: true });
  const servizi = turni.map(t => {
    const prima = (d.servizi || []).find(s => s.id === t.id) || {};
    const tip = t.kart === PROPRIO ? PROPRIO : (modelli.find(m => m.id === t.kart) || {}).tipologia;
    let varianti;
    if (t.altriPrezzi) varianti = prima.varianti;   // prezzi «su richiesta» o «gratuito» scritti dal Manager: restano com'erano
    else {
      varianti = [1, 2, 3].map(n => ({ n, e: numero(t['p' + n]) })).filter(x => x.n === 1 || x.e !== null)
        .map(x => { const pv = (prima.varianti || []).find(v => v.turni === x.n) || {}; return { ...pv, id: pv.id || 'v' + x.n, nome: x.n === 1 ? '1 turno' : x.n + ' turni', turni: x.n, prezzo: x.e === null ? null : { modo: 'importo', euro: x.e } }; });
    }
    return { intervallo: 5, tipoRisorsa: 'Unità singola', riservaCassa: 0, ...prima, id: t.id, nome: t.nome.trim(), tipologia: tip, risorsa: prima.risorsa || 'pista',
      durata: numero(t.durata), capacita: numero(t.capacita) ?? prima.capacita ?? 10, online: t.online, stato: t.pubblicato ? 'Pubblicato' : (prima.stato === 'Ritirato' ? 'Ritirato' : 'Bozza'),
      ...(t.kart === PROPRIO ? { unita: prima.unita || 'turno con kart proprio' } : {}), varianti };
  });
  const p = b.pagina, lat = numero(p.lat), lon = numero(p.lon), lun = numero(p.lunghezza);
  if (Number.isNaN(lat) || Number.isNaN(lon) || Number.isNaN(lun)) return { errore: 'Pagina pubblica: coordinate o lunghezza non valide' };
  const foto = p.foto.split('\n').map(x => x.trim()).filter(Boolean);
  if (foto.some(u => !/^https:\/\//.test(u))) return { errore: 'Foto: solo indirizzi che iniziano con https://' };
  const portale = { pubblicato: pubblicare, descrizione: p.descrizione.trim() || null, regione: p.regione || null, provincia: p.provincia.trim().toUpperCase() || null, lat, lon, lunghezza: lun, foto };
  for (const k of Object.keys(portale)) if (portale[k] === null) delete portale[k];
  if (pubblicare) {
    if (!b.fasce.length) return { errore: 'Per pubblicare servono gli orari di apertura' };
    if (!servizi.some(s => s.stato === 'Pubblicato' && s.online)) return { errore: 'Per pubblicare serve almeno un turno pubblicato e prenotabile online' };
    if (!portale.descrizione) return { errore: 'Per pubblicare scrivi una descrizione breve della pista' };
  }
  const cfg = { ...(d.cfg || {}), orari: { ...((d.cfg || {}).orari || {}), fasce: b.fasce, chiusura: b.chiusura, chiusure: ((d.cfg || {}).orari || {}).chiusure || [] } };
  return { doc: { cfg, risorse: d.risorse && d.risorse.length ? d.risorse : undefined, tipologie, modelli, servizi, portale } };
}

function carica(c, x, demo) {
  st.errore[x.id] = ''; st.doc[x.id] = 'carico';
  const fatto = (d) => { st.doc[x.id] = d; st.bozza[x.id] = inBozza(d); c.ridisegna(); };
  if (demo) { fatto({ circuito: x.id, slug: x.slug, nome: x.nome, versione: 0, demo: true, cfg: { orari: { fasce: [], chiusura: [] } }, risorse: [], tipologie: [], modelli: [], servizi: [], portale: { pubblicato: false } }); return; }
  RM.rpc('direzione_sede', { p_circuito: x.id }, { schema: 'keipaddock' }).then(fatto, (e) => { st.doc[x.id] = null; st.errore[x.id] = e.message; c.ridisegna(); });
}

async function salva(c, x, pubblicare, testo) {
  const d = st.doc[x.id], b = st.bozza[x.id];
  const r = inDocumento(d, b, pubblicare);
  if (r.errore) { st.errore[x.id] = r.errore; st.esito[x.id] = ''; c.ridisegna(); return; }
  const ok = await conferma({ titolo: testo.titolo, etichetta: testo.etichetta, azione: testo.azione, perimetro: x.nome + ' · ' + x.slug,
    conseguenze: testo.conseguenze, responsabilita: 'Direzione KeiPRO', campoMotivo: 'Motivo' });
  if (!ok) return;
  if (d.demo) { Object.assign(d, r.doc, { versione: d.versione + 1 }); st.bozza[x.id] = inBozza(d); st.esito[x.id] = testo.fatto + ' (dimostrativo: nulla è stato salvato)'; st.errore[x.id] = ''; c.ridisegna(); return; }
  st.invio = true; c.ridisegna();
  try {
    const esitoDb = await RM.rpc('direzione_salva_sede', { p_circuito: x.id, p_versione: d.versione, doc: r.doc, p_motivo: ok.motivo }, { schema: 'keipaddock' });
    if (esitoDb && esitoDb.ok) { st.esito[x.id] = testo.fatto; st.errore[x.id] = ''; st.invio = false; carica(c, x, false); return; }
    st.errore[x.id] = (esitoDb && esitoDb.motivo) || 'Non salvato';
  } catch (e) { st.errore[x.id] = 'Non salvato: ' + e.message; }
  st.invio = false; c.ridisegna();
}

// ───────── Pezzi dell'editor (i campi aggiornano la bozza senza ridisegnare, così il cursore non salta) ─────────
const campo = (etichetta, attrs, largo) => h('label', { class: 'kp-campo' + (largo ? ' kp-campo-largo' : '') }, h('span', null, etichetta), h('input', { autocomplete: 'off', ...attrs }));
const cambia = (o, k, conv) => (e) => { o[k] = conv ? conv(e.target) : e.target.value; };
const spunta = (etichetta, o, k, c, ridisegna) => h('label', { class: 'kp-campo kp-campo-spunta' },
  h('input', { type: 'checkbox', checked: o[k] ? true : null, onChange: (e) => { o[k] = e.target.checked; if (ridisegna) c.ridisegna(); } }), h('span', null, etichetta));
const togli = (lista, i, c, cosa) => h('button', { class: 'btn', type: 'button', 'aria-label': 'Togli ' + cosa, onClick: () => { lista.splice(i, 1); c.ridisegna(); } }, 'Togli');

function blocco(titolo, nota, ...figli) {
  return h('fieldset', { class: 'kp-listino-blocco', stile: 'border:1px solid var(--line);border-radius:var(--r-control);padding:12px;display:flex;flex-direction:column;gap:10px;margin:0' },
    h('legend', { stile: 'padding:0 6px' }, h('b', null, titolo)), nota ? h('p', { class: 'piccolo', stile: 'margin:0' }, nota) : null, ...figli);
}
const riga = (...figli) => h('div', { class: 'kp-azioni', stile: 'flex-wrap:wrap;align-items:flex-end;gap:8px;border-bottom:1px solid var(--line);padding-bottom:10px' }, ...figli);

function orari(c, b) {
  return blocco('Orari di apertura', 'Le fasce in cui si può prenotare. Senza giorni scelti valgono tutti i giorni aperti.',
    b.fasce.map((f, i) => riga(
      campo('Nome', { value: f.nome || '', maxlength: '40', onChange: cambia(f, 'nome') }),
      campo('Dalle', { type: 'time', value: f.da || '', onChange: cambia(f, 'da') }),
      campo('Alle', { type: 'time', value: f.a || '', onChange: cambia(f, 'a') }),
      h('div', { role: 'group', 'aria-label': 'Giorni della fascia', stile: 'display:flex;gap:6px;flex-wrap:wrap' }, GIORNI.map(([n, t]) => h('label', { class: 'kp-campo kp-campo-spunta' },
        h('input', { type: 'checkbox', checked: (f.giorni || []).includes(n) ? true : null, onChange: (e) => { const g = new Set(f.giorni || []); e.target.checked ? g.add(n) : g.delete(n); f.giorni = [...g].sort(); if (!f.giorni.length) delete f.giorni; } }), h('span', null, t)))),
      togli(b.fasce, i, c, 'la fascia'))),
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-aggiungi': 'fascia', onClick: () => { b.fasce.push({ id: nuovoId('f'), nome: '', da: '10:00', a: '19:00' }); c.ridisegna(); } }, 'Aggiungi una fascia')),
    h('div', { role: 'group', 'aria-label': 'Giorni di chiusura', stile: 'display:flex;gap:6px;flex-wrap:wrap;align-items:center' }, h('span', { class: 'piccolo' }, 'Chiuso il:'),
      GIORNI.map(([n, t]) => h('label', { class: 'kp-campo kp-campo-spunta' }, h('input', { type: 'checkbox', checked: b.chiusura.includes(n) ? true : null,
        onChange: (e) => { const i = b.chiusura.indexOf(n); if (e.target.checked && i < 0) b.chiusura.push(n); if (!e.target.checked && i >= 0) b.chiusura.splice(i, 1); } }), h('span', null, t)))));
}

function kart(c, b) {
  return blocco('Kart a noleggio', 'Quanti kart ha la pista per ogni tipo. Età e altezza minime compaiono sul portale.',
    b.kart.map((k, i) => riga(
      campo('Kart', { value: k.nome, maxlength: '60', placeholder: 'Es. Sodi 390 4T', onChange: (e) => { k.nome = e.target.value; c.ridisegna(); } }),
      campo('Quanti', { type: 'number', min: '0', step: '1', inputmode: 'numeric', value: k.flotta, stile: 'width:90px', onChange: cambia(k, 'flotta') }),
      campo('Età min.', { type: 'number', min: '0', step: '1', value: k.eta, stile: 'width:90px', onChange: cambia(k, 'eta') }),
      campo('Altezza min. (cm)', { type: 'number', min: '0', step: '1', value: k.altezza, stile: 'width:110px', onChange: cambia(k, 'altezza') }),
      spunta('Sul portale', k, 'pubblico', c),
      togli(b.kart, i, c, 'il kart'))),
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-aggiungi': 'kart', onClick: () => { b.kart.push({ id: nuovoId('m'), nome: '', flotta: '', eta: '', altezza: '', pubblico: true }); c.ridisegna(); } }, 'Aggiungi un kart')));
}

function turni(c, b) {
  const scelte = [h('option', { value: '' }, 'Scegli…')].concat(b.kart.filter(k => k.nome.trim()).map(k => h('option', { value: k.id }, k.nome)), h('option', { value: PROPRIO }, 'Kart proprio (prove libere)'));
  return blocco('Turni e prezzi', 'Prezzi IVA inclusa, pagati in pista al circuito. Lascia vuoto un prezzo che non c’è: non diventa mai 0.',
    b.turni.map((t, i) => riga(
      campo('Turno', { value: t.nome, maxlength: '80', placeholder: 'Es. 390 · 10 minuti', onChange: cambia(t, 'nome') }, true),
      h('label', { class: 'kp-campo' }, h('span', null, 'Kart'), h('select', { onChange: cambia(t, 'kart') }, scelte.map(o => { const x = o.cloneNode(true); if (x.value === t.kart) x.setAttribute('selected', ''); return x; }))),
      campo('Minuti', { type: 'number', min: '1', max: '600', step: '1', value: t.durata, stile: 'width:80px', onChange: cambia(t, 'durata') }),
      campo('Piloti per turno', { type: 'number', min: '1', step: '1', value: t.capacita, stile: 'width:100px', onChange: cambia(t, 'capacita') }),
      t.altriPrezzi ? h('p', { class: 'piccolo' }, 'Prezzi «su richiesta» o «gratuito» impostati dal Manager: restano così.')
        : [campo('1 turno €', { inputmode: 'decimal', value: t.p1, stile: 'width:90px', onChange: cambia(t, 'p1') }),
          campo('2 turni €', { inputmode: 'decimal', value: t.p2, stile: 'width:90px', onChange: cambia(t, 'p2') }),
          campo('3 turni €', { inputmode: 'decimal', value: t.p3, stile: 'width:90px', onChange: cambia(t, 'p3') })],
      spunta('Prenotabile online', t, 'online', c), spunta('Pubblicato', t, 'pubblicato', c),
      togli(b.turni, i, c, 'il turno'))),
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-aggiungi': 'turno', onClick: () => { b.turni.push({ id: nuovoId('t'), nome: '', kart: '', durata: 10, capacita: '', online: true, pubblicato: true, p1: '', p2: '', p3: '' }); c.ridisegna(); } }, 'Aggiungi un turno')));
}

function pagina(b) {
  const p = b.pagina;
  return blocco('Pagina pubblica', 'Quello che il pilota vede su KeiPaddock. Solo foto vere della pista (indirizzi https, una per riga).',
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Descrizione breve'), h('textarea', { rows: '3', maxlength: '600', onChange: cambia(p, 'descrizione') }, p.descrizione)),
    h('div', { class: 'kp-azioni', stile: 'flex-wrap:wrap;gap:8px' },
      h('label', { class: 'kp-campo' }, h('span', null, 'Regione'), h('select', { onChange: cambia(p, 'regione') }, [h('option', { value: '' }, '—')].concat(REGIONI.map(r => h('option', { value: r, selected: r === p.regione ? true : null }, r))))),
      campo('Provincia', { value: p.provincia, maxlength: '2', stile: 'width:70px', onChange: cambia(p, 'provincia') }),
      campo('Latitudine', { inputmode: 'decimal', value: p.lat, stile: 'width:120px', onChange: cambia(p, 'lat') }),
      campo('Longitudine', { inputmode: 'decimal', value: p.lon, stile: 'width:120px', onChange: cambia(p, 'lon') }),
      campo('Lunghezza (m)', { inputmode: 'numeric', value: p.lunghezza, stile: 'width:110px', onChange: cambia(p, 'lunghezza') })),
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Foto (indirizzi https, una per riga)'), h('textarea', { rows: '2', onChange: cambia(p, 'foto') }, p.foto)));
}

/** Blocco nella scheda del circuito (KeiPaddock › Circuiti). */
export function listinoCircuito(c, x, demo, puo) {
  const aperta = st.aperta === x.id;
  const d = st.doc[x.id], b = st.bozza[x.id];
  if (aperta && d === undefined) carica(c, x, demo);
  const pronto = aperta && d && d !== 'carico' && b;
  const pubbl = pronto && !!(d.portale && d.portale.pubblicato);
  return h('div', { class: 'kp-listino', 'data-listino': x.slug, stile: 'display:flex;flex-direction:column;gap:10px;padding-top:12px;border-top:1px solid var(--line)' },
    h('div', { class: 'kp-int', stile: 'border-bottom:0;padding:0' },
      h('span', null, h('b', null, 'Listino e pagina pubblica'), h('span', { class: 'piccolo' }, 'Orari, kart, turni e prezzi, pagina sul portale e pubblicazione: li configura la Direzione.')),
      h('button', { class: 'btn' + (aperta ? '' : ' pieno'), type: 'button', 'aria-expanded': aperta ? 'true' : 'false', 'data-apri-listino': x.slug,
        onClick: () => { st.aperta = aperta ? null : x.id; if (!aperta) { delete st.doc[x.id]; st.esito[x.id] = ''; st.errore[x.id] = ''; } c.ridisegna(); } }, aperta ? 'Chiudi' : 'Apri listino')),
    !aperta ? null
      : !puo ? h('p', { class: 'piccolo' }, 'Il tuo ruolo non configura i circuiti.')
      : d === 'carico' ? h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico il listino…')
      : !pronto ? h('div', { class: 'avviso', role: 'alert' }, 'Non riesco a leggere il listino: ' + (st.errore[x.id] || 'errore') + ' ', h('button', { class: 'btn', type: 'button', onClick: () => carica(c, x, demo) }, 'Riprova'))
      : [h('div', { class: 'kp-azioni', stile: 'align-items:center;gap:8px' }, pubbl ? stato('ok', 'Pubblicata su KeiPaddock') : stato('dec', 'Non pubblicata'),
          h('span', { class: 'piccolo' }, d.versione ? 'Versione ' + d.versione : 'Mai configurata'), d.demo ? h('span', { class: 'piccolo' }, '· dimostrativo') : null),
        x.stato !== 'attivo' ? h('p', { class: 'piccolo' }, 'Il circuito è «' + x.stato + '»: anche pubblicata, la pagina si vede solo quando il circuito è visibile (tasto qui sopra).') : null,
        st.esito[x.id] ? esito(st.esito[x.id]) : null,
        orari(c, b), kart(c, b), turni(c, b), pagina(b),
        st.errore[x.id] ? h('p', { class: 'avviso', role: 'alert' }, st.errore[x.id]) : null,
        h('div', { class: 'kp-azioni', stile: 'flex-wrap:wrap;gap:8px' },
          h('button', { class: 'btn', type: 'button', disabled: st.invio ? true : null, 'data-salva-listino': x.slug,
            onClick: () => salva(c, x, pubbl, { titolo: 'Salvi il listino di ' + x.nome + '?', etichetta: 'Salva', azione: 'salvare orari, kart, turni, prezzi e pagina pubblica',
              conseguenze: pubbl ? ['la pagina è pubblicata: i piloti vedono subito i cambi'] : ['la pagina resta non pubblicata'], fatto: 'Salvato: ' + x.nome }) }, st.invio ? 'Salvo…' : 'Salva'),
          h('button', { class: 'btn' + (pubbl ? '' : ' pieno'), type: 'button', disabled: st.invio ? true : null, 'data-pubblica-listino': x.slug,
            onClick: () => salva(c, x, !pubbl, pubbl
              ? { titolo: 'Ritiri ' + x.nome + ' da KeiPaddock?', etichetta: 'Ritira', azione: 'togliere la pagina del circuito dal portale', conseguenze: ['la pagina e le prenotazioni online non sono più raggiungibili', 'le prenotazioni già fatte restano'], fatto: 'Ritirata: ' + x.nome }
              : { titolo: 'Pubblichi ' + x.nome + ' su KeiPaddock?', etichetta: 'Pubblica', azione: 'pubblicare la pagina del circuito con i turni prenotabili online', conseguenze: ['i piloti vedono la pagina e possono prenotare i turni online', 'si paga in pista; disdetta gratuita fino a 2 ore prima'], fatto: 'Pubblicata su KeiPaddock: ' + x.nome }) },
            pubbl ? 'Ritira dal portale' : 'Salva e pubblica'))]);
}
