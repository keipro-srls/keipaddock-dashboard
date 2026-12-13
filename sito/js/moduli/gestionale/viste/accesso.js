// KPD-ACCESSO-01 · Editor del servizio «Accesso pista con kart proprio» nel Catalogo (Servizi e listini).
// Fasce, capacità, categorie, gruppi e requisiti li decide la pista: qui solo valori proposti, tutti modificabili.
import { h } from '../../../core/ui.js';
import * as A from '../../../core/accesso.js';

const N = (v) => (String(v ?? '').trim() === '' ? null : Number(String(v).replace(',', '.')));
const campo = (id, et, input, nota) => h('div', { class: 'campo' }, h('label', { for: id }, et), input, nota ? h('span', { class: 'piccolo' }, nota) : null);
const nuovoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/** Converte la bozza dell'editor in servizio salvabile (prezzi: importo o mancante, mai zero). */
export function daBozza(b) {
  const fasce = b.fasce.map(f => { const e = N(f.euro); return { id: f.id, nome: f.nome.trim(), inizio: f.inizio, fine: f.fine, giorni: [...f.giorni].sort(), posti: N(f.posti),
    prezzo: e != null && !Number.isNaN(e) && e > 0 ? { modo: 'importo', euro: e } : null }; });
  return { tipo: A.TIPO, fasce, capacitaModo: b.capacitaModo, capacita: N(b.capacita) || 0, categorie: { obbligatoria: !!b.categorie.obbligatoria, ammesse: [...b.categorie.ammesse] },
    gruppi: b.gruppi.map(g => ({ id: g.id, nome: g.nome.trim(), fascia: g.fascia || null, categorie: [...g.categorie], orari: g.orari.filter(o => o.da && o.a) })),
    requisiti: { ...b.requisiti }, manlevaTesto: b.manlevaTesto || '',
    durata: Math.max(1, ...fasce.map(A.minuti)), intervallo: 0,
    // le varianti seguono le fasce: servono a «prezzo da», revisione e listini già esistenti (un turno = un accesso)
    varianti: fasce.map(f => ({ id: f.id, nome: f.nome, turni: 1, prezzo: f.prezzo })) };
}
/** Bozza dell'editor da un servizio salvato. */
export function inBozza(sv) {
  return { ...JSON.parse(JSON.stringify(sv)), fasce: (sv.fasce || []).map(f => ({ ...f, posti: f.posti ?? '', euro: f.prezzo && f.prezzo.modo === 'importo' ? String(f.prezzo.euro).replace('.', ',') : '' })),
    categorie: sv.categorie || { obbligatoria: false, ammesse: [] }, gruppi: (sv.gruppi || []).map(g => ({ ...g, orari: g.orari || [], categorie: g.categorie || [] })),
    requisiti: sv.requisiti || {}, capacitaModo: sv.capacitaModo || 'giorno', capacita: sv.capacita ?? '' };
}

export function editorAccesso(c, sede, b, modPrezzi) {
  const agg = () => { const el = document.getElementById('acc-avvisi'); if (el) el.replaceWith(avvisi(b)); };
  const rid = () => c.ridisegna();
  const fasce = h('fieldset', { class: 'campo', 'data-acc-fasce': '' }, h('legend', null, 'Fasce di accesso'),
    h('p', { class: 'piccolo', stile: 'margin:0' }, 'Proposte di partenza, cancellabili. Aggiungi quante fasce vuoi (es. «Sera», «Sabato open»).'),
    b.fasce.map((f, i) => h('div', { class: 'pannello', stile: 'padding:10px;display:flex;flex-direction:column;gap:8px', 'data-acc-fascia': f.nome },
      h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;align-items:end' },
        campo('acc-f' + i + '-nome', 'Nome', h('input', { id: 'acc-f' + i + '-nome', value: f.nome, onInput: e => { f.nome = e.target.value; agg(); } })),
        campo('acc-f' + i + '-da', 'Dalle', h('input', { id: 'acc-f' + i + '-da', type: 'time', value: f.inizio, onInput: e => { f.inizio = e.target.value; agg(); } })),
        campo('acc-f' + i + '-a', 'Alle', h('input', { id: 'acc-f' + i + '-a', type: 'time', value: f.fine, onInput: e => { f.fine = e.target.value; agg(); } })),
        campo('acc-f' + i + '-euro', 'Prezzo (€ a pilota)', h('input', { id: 'acc-f' + i + '-euro', inputmode: 'decimal', value: f.euro, disabled: modPrezzi ? null : true, placeholder: 'Prezzo €', onInput: e => { f.euro = e.target.value; agg(); } })),
        b.capacitaModo === 'fascia' ? campo('acc-f' + i + '-posti', 'Posti', h('input', { id: 'acc-f' + i + '-posti', type: 'number', min: 1, value: f.posti, onInput: e => { f.posti = e.target.value; agg(); } })) : null),
      h('div', { stile: 'display:flex;gap:4px 12px;flex-wrap:wrap;align-items:center', role: 'group', 'aria-label': 'Giorni di «' + (f.nome || 'fascia') + '»' },
        A.GIORNI.map(([g, t]) => h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: f.giorni.includes(g) ? true : null, 'data-acc-giorno': i + '-' + g,
          onChange: e => { f.giorni = e.target.checked ? [...f.giorni, g] : f.giorni.filter(x => x !== g); agg(); } }), t)),
        h('button', { class: 'btn-testo', 'data-acc-togli-fascia': i, onClick: () => { b.fasce.splice(i, 1); rid(); } }, 'Togli la fascia')))),
    h('button', { class: 'btn', id: 'acc-nuova-fascia', stile: 'align-self:flex-start', onClick: () => { b.fasce.push({ id: nuovoId('f'), nome: '', inizio: '09:00', fine: '17:00', giorni: [6], posti: '', euro: '' }); rid(); } }, '+ Fascia'),
    !modPrezzi ? h('p', { class: 'piccolo' }, 'Prezzi in sola lettura: serve il permesso «prezzi».') : null);
  const capacita = h('fieldset', { class: 'campo' }, h('legend', null, 'Capacità'),
    h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': 'Limite dei piloti' }, [['giorno', 'Per giorno'], ['fascia', 'Per fascia']].map(([k, t]) =>
      h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': b.capacitaModo === k ? 'true' : 'false', 'data-acc-cap': k, onClick: () => { b.capacitaModo = k; rid(); } }, t))),
    b.capacitaModo === 'giorno' ? campo('acc-cap', 'Piloti al giorno', h('input', { id: 'acc-cap', type: 'number', min: 1, value: b.capacita, onInput: e => { b.capacita = e.target.value; agg(); } }))
      : h('p', { class: 'piccolo' }, 'Ogni fascia ha i suoi posti.'));
  const altre = b.categorie.ammesse.filter(x => !A.CATEGORIE.includes(x));
  const categorie = h('fieldset', { class: 'campo', 'data-acc-categorie': '' }, h('legend', null, 'Categorie'),
    h('label', { class: 'spunta' }, h('input', { type: 'checkbox', id: 'acc-cat-obbl', checked: b.categorie.obbligatoria ? true : null, onChange: e => { b.categorie.obbligatoria = e.target.checked; agg(); } }), 'Categoria obbligatoria alla prenotazione'),
    h('div', { stile: 'display:flex;gap:4px 12px;flex-wrap:wrap', role: 'group', 'aria-label': 'Categorie accettate' }, [...A.CATEGORIE, ...altre].map(k => h('label', { class: 'spunta' },
      h('input', { type: 'checkbox', 'data-acc-cat': k, checked: b.categorie.ammesse.includes(k) ? true : null, onChange: e => { b.categorie.ammesse = e.target.checked ? [...b.categorie.ammesse, k] : b.categorie.ammesse.filter(x => x !== k); rid(); } }), k))),
    h('div', { stile: 'display:flex;gap:8px;align-items:end' }, campo('acc-cat-nuova', 'Altra categoria', h('input', { id: 'acc-cat-nuova', placeholder: 'es. Shifter 125' })),
      h('button', { class: 'btn', onClick: () => { const el = document.getElementById('acc-cat-nuova'); const v = (el.value || '').trim(); if (v && !b.categorie.ammesse.includes(v)) { b.categorie.ammesse.push(v); rid(); } } }, 'Aggiungi')));
  const gruppi = h('fieldset', { class: 'campo', 'data-acc-gruppi': '' }, h('legend', null, 'Gruppi e rotazione (modello)'),
    h('p', { class: 'piccolo', stile: 'margin:0' }, 'Il pilota finisce da solo nel primo gruppo che accetta la sua categoria. Il modello vale per tutti i giorni; un giorno diverso si imposta da «Accesso pista» nell’Operatività.'),
    b.gruppi.map((g, i) => h('div', { class: 'pannello', stile: 'padding:10px;display:flex;flex-direction:column;gap:8px', 'data-acc-gruppo': g.nome },
      h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px' },
        campo('acc-g' + i + '-nome', 'Nome del gruppo', h('input', { id: 'acc-g' + i + '-nome', value: g.nome, placeholder: 'Gruppo 1: KZ + OK', onInput: e => { g.nome = e.target.value; agg(); } })),
        campo('acc-g' + i + '-fascia', 'Fascia', h('select', { id: 'acc-g' + i + '-fascia', onChange: e => { g.fascia = e.target.value || null; } },
          [h('option', { value: '' }, 'Tutte le fasce'), ...b.fasce.map(f => h('option', { value: f.id, selected: g.fascia === f.id ? true : null }, f.nome || 'Fascia'))]))),
      h('div', { stile: 'display:flex;gap:4px 12px;flex-wrap:wrap', role: 'group', 'aria-label': 'Categorie di «' + (g.nome || 'gruppo') + '»' }, b.categorie.ammesse.map(k => h('label', { class: 'spunta' },
        h('input', { type: 'checkbox', 'data-acc-gcat': i + '-' + k, checked: g.categorie.includes(k) ? true : null, onChange: e => { g.categorie = e.target.checked ? [...g.categorie, k] : g.categorie.filter(x => x !== k); agg(); } }), k))),
      h('div', { stile: 'display:flex;flex-direction:column;gap:6px' }, h('span', { class: 'piccolo' }, 'Orari in pista'),
        g.orari.map((o, j) => h('div', { stile: 'display:flex;gap:8px;align-items:center' },
          h('input', { type: 'time', value: o.da, 'aria-label': 'Orario ' + (j + 1) + ' dalle', 'data-acc-or': i + '-' + j + '-da', onInput: e => { o.da = e.target.value; agg(); } }), '–',
          h('input', { type: 'time', value: o.a, 'aria-label': 'Orario ' + (j + 1) + ' alle', 'data-acc-or': i + '-' + j + '-a', onInput: e => { o.a = e.target.value; agg(); } }),
          h('button', { class: 'btn-testo', onClick: () => { g.orari.splice(j, 1); rid(); } }, 'Togli'))),
        h('button', { class: 'btn', stile: 'align-self:flex-start', 'data-acc-nuovo-orario': i, onClick: () => { const u = g.orari[g.orari.length - 1]; g.orari.push(u ? { da: u.a, a: u.a } : { da: '09:00', a: '09:15' }); rid(); } }, '+ Orario')),
      h('button', { class: 'btn-testo', stile: 'align-self:flex-start', onClick: () => { b.gruppi.splice(i, 1); rid(); } }, 'Togli il gruppo'))),
    h('button', { class: 'btn', id: 'acc-nuovo-gruppo', stile: 'align-self:flex-start', onClick: () => { b.gruppi.push({ id: nuovoId('g'), nome: 'Gruppo ' + (b.gruppi.length + 1), fascia: null, categorie: [], orari: [] }); rid(); } }, '+ Gruppo'));
  const requisiti = h('fieldset', { class: 'campo', 'data-acc-requisiti': '' }, h('legend', null, 'Requisiti richiesti al pilota'),
    A.REQUISITI.map(([k, t]) => h('label', { class: 'spunta' }, h('input', { type: 'checkbox', 'data-acc-req': k, checked: b.requisiti[k] ? true : null, onChange: e => { b.requisiti[k] = e.target.checked; rid(); } }), t)),
    b.requisiti.manleva ? campo('acc-manleva', 'Testo della manleva', h('textarea', { id: 'acc-manleva', onInput: e => { b.manlevaTesto = e.target.value; } }, b.manlevaTesto || ''), 'Il pilota la accetta online prima di inviare la prenotazione.') : null);
  return [h('p', { class: 'piccolo' }, 'Accesso pista: niente turni da minuti. Il pilota sceglie la fascia; la pista decide posti, categorie, gruppi e requisiti.'), fasce, capacita, categorie, gruppi, requisiti, avvisi(b)];
}
function avvisi(b) {
  const a = A.avvisi(daBozza(b));
  return h('div', { id: 'acc-avvisi', role: 'status' }, a.length ? h('div', { class: 'avviso' }, h('b', null, 'Da completare prima di pubblicare'), h('ul', { stile: 'margin:4px 0 0;padding-left:18px' }, a.map(x => h('li', null, x))))
    : h('p', { class: 'avviso-ok', stile: 'margin:0' }, 'Configurazione completa'));
}
