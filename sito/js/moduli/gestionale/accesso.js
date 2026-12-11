// KeiPaddock Manager · Operatività → «Accesso pista» (KPD-ACCESSO-01, Salvo 11/12/2026).
// Elenco del giorno diviso per gruppo, spostamento di un pilota tra i gruppi, gruppi del giorno diversi dal modello,
// pubblicazione di «il tuo gruppo e i tuoi orari» ai piloti (li vedono nella loro prenotazione) con il messaggio pronto per WhatsApp.
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import * as A from '../../core/accesso.js';
import { puoPartner } from '../../core/permessi.js';
import { testata, setEsito } from './_voce.js';

const st = { servizio: null, data: null, modifica: null };
const FUORI = ['Cancellata', 'Rifiutata', 'Mancata presentazione'];

function pagina(c) {
  const sede = c.dati && c.dati.sede;
  if (!sede) return h('div', null, testata(c, 'accesso', 'Accesso pista'), h('p', { class: 'testo2' }, 'Dati del circuito non disponibili.'));
  const servizi = sede.servizi.filter(A.eAccesso);
  if (!servizi.length) return h('div', { class: 'colonna' }, testata(c, 'accesso', 'Accesso pista'),
    h('p', { class: 'testo2', id: 'acc-vuoto' }, 'Nessun servizio di accesso pista con kart proprio. Lo crei in Amministrazione → Catalogo → Servizi e listini → «+ Kart proprio» → «Accesso pista».'));
  const sv = servizi.find(x => x.id === st.servizio) || servizi[0]; st.servizio = sv.id;
  const data = st.data || new URLSearchParams(location.hash.split('?')[1] || '').get('d') || c.F.oggi(); st.data = data;
  const giorno = c.F.accessoGiorno(c.sessione, c.pid, sv.id, data);
  const gruppi = A.gruppiDelGiorno(sv, giorno);
  const pren = M.delGiorno(sede, data).filter(b => b.servizio === sv.id && !FUORI.includes(b.stato));
  const blocchi = A.elencoDelGiorno(sv, pren, gruppi);
  const puo = puoPartner(c.ctx, 'prenotazione.modifica');
  const fascia = (b) => (sv.fasce || []).find(f => f.id === (b.accesso || {}).fascia);
  const sposta = async (b, g) => { const r = await c.F.spostaGruppo(c.sessione, c.pid, b.id, g, sv.id, data); setEsito('accesso', r && r.ok ? c.F.nomeCliente(sede, b) + ' · spostato in «' + ((gruppi.find(x => x.id === g) || {}).nome || 'Da assegnare') + '»' : 'Non spostato: ' + ((r && r.motivo) || '')); c.ridisegna(); };
  const tel = (b) => { const k = (sede.clienti || []).find(x => x.id === b.cliente); return k && k.telefono ? (k.prefisso || '+39').replace(/\D/g, '') + String(k.telefono).replace(/\D/g, '') : null; };
  return h('div', { class: 'colonna', 'data-accesso-pagina': '' },
    testata(c, 'accesso', 'Accesso pista', sv.nome),
    h('div', { stile: 'display:flex;gap:12px;flex-wrap:wrap;align-items:end' },
      servizi.length > 1 ? h('div', { class: 'campo' }, h('label', { for: 'acc-sv' }, 'Servizio'), h('select', { id: 'acc-sv', onChange: e => { st.servizio = e.target.value; c.ridisegna(); } }, servizi.map(x => h('option', { value: x.id, selected: x.id === sv.id ? true : null }, x.nome)))) : null,
      h('div', { class: 'campo' }, h('label', { for: 'acc-data' }, 'Giorno'), h('input', { id: 'acc-data', type: 'date', value: data, onChange: e => { st.data = e.target.value; st.modifica = null; c.ridisegna(); } }))),
    h('p', { class: 'testo2', id: 'acc-stato' }, (giorno && giorno.pubblicato ? 'Gruppi e orari pubblicati ai piloti' : 'Gruppi e orari non ancora pubblicati ai piloti') + ' · ' + (giorno && giorno.gruppi ? 'gruppi di questo giorno' : 'gruppi del modello')
      + ' · ' + pren.reduce((n, b) => n + b.piloti, 0) + ' piloti'),
    st.modifica ? editorGiorno(c, sv, data) : (puo ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn', id: 'acc-gruppi-giorno', onClick: () => { st.modifica = JSON.parse(JSON.stringify(gruppi)).map(g => ({ ...g, orari: g.orari || [], categorie: g.categorie || [] })); c.ridisegna(); } }, 'Gruppi di questo giorno'),
      giorno && giorno.gruppi ? h('button', { class: 'btn', id: 'acc-modello', onClick: async () => { await c.F.salvaGiornoAccesso(c.sessione, c.pid, sv.id, data, null); setEsito('accesso', 'Questo giorno usa di nuovo i gruppi del modello'); c.ridisegna(); } }, 'Torna al modello') : null,
      h('button', { class: 'btn pieno', id: 'acc-pubblica', onClick: async () => { const r = await c.F.pubblicaGiornoAccesso(c.sessione, c.pid, sv.id, data); setEsito('accesso', r && r.ok ? 'Gruppi e orari pubblicati: ogni pilota li vede nella sua prenotazione. Sotto trovi i messaggi da mandare.' : 'Non pubblicato: ' + ((r && r.motivo) || '')); c.ridisegna(); } },
        giorno && giorno.pubblicato ? 'Ripubblica gruppi e orari' : 'Pubblica gruppi e orari ai piloti')) : null),
    blocchi.length ? blocchi.map(({ gruppo, piloti }) => h('section', { class: 'sez', 'data-acc-blocco': gruppo ? gruppo.nome : 'Da assegnare' },
      h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, gruppo ? gruppo.nome : 'Da assegnare'), h('span', { class: 'piccolo' }, gruppo ? (gruppo.categorie || []).join(', ') + ' · ' + A.orariTesto(gruppo) : 'categoria senza gruppo')),
      piloti.length ? h('div', { class: 'colonna' }, piloti.map(b => { const f = fascia(b), nome = c.F.nomeCliente(sede, b), t = tel(b), g = gruppi.find(x => x.id === (b.accesso || {}).gruppo);
        return h('div', { class: 'riga', 'data-acc-pilota': nome },
          h('div', { class: 'c' }, h('span', { class: 'tt' }, nome + (b.piloti > 1 ? ' · ' + b.piloti + ' piloti' : '')),
            h('span', { class: 'st' }, [(b.accesso || {}).categoria || 'categoria non indicata', f ? f.nome + ' ' + f.inizio + '-' + f.fine : null, b.stato].filter(Boolean).join(' · '))),
          puo ? h('div', { class: 'campo compatto' }, h('label', { for: 'acc-sposta-' + b.id }, 'Gruppo'), h('select', { id: 'acc-sposta-' + b.id, 'data-acc-sposta': nome, onChange: e => sposta(b, e.target.value) },
            [h('option', { value: '' }, 'Da assegnare'), ...gruppi.map(x => h('option', { value: x.id, selected: x.id === (b.accesso || {}).gruppo ? true : null }, x.nome))])) : null,
          giorno && giorno.pubblicato && t ? h('a', { class: 'btn', href: 'https://wa.me/' + t + '?text=' + encodeURIComponent(A.messaggio({ circuito: c.F.nomePartner(c.pid), data, nome: String(nome).split(' ')[0], fascia: f, gruppo: g })),
            target: '_blank', rel: 'noopener', 'data-acc-wa': nome }, 'WhatsApp') : null);
      })) : h('p', { class: 'piccolo' }, 'Nessun pilota.'))) : h('p', { class: 'testo2' }, 'Nessun gruppo e nessun pilota in questo giorno.'),
    h('p', { class: 'piccolo' }, 'Il pilota entra da solo nel primo gruppo che accetta la sua categoria. Spostamenti e gruppi del giorno non cambiano il modello del Catalogo.'));
}

function editorGiorno(c, sv, data) {
  const G = st.modifica;
  const categorie = (sv.categorie || {}).ammesse || [];
  return h('section', { class: 'sez', 'data-acc-giorno-editor': '' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Gruppi del ' + M.dataBreve(data))),
    G.map((g, i) => h('div', { class: 'pannello', stile: 'padding:10px;display:flex;flex-direction:column;gap:8px' },
      h('div', { class: 'campo' }, h('label', { for: 'accg-' + i + '-nome' }, 'Nome'), h('input', { id: 'accg-' + i + '-nome', value: g.nome, onInput: e => { g.nome = e.target.value; } })),
      h('div', { stile: 'display:flex;gap:4px 12px;flex-wrap:wrap', role: 'group', 'aria-label': 'Categorie di ' + g.nome }, categorie.map(k => h('label', { class: 'spunta' },
        h('input', { type: 'checkbox', checked: g.categorie.includes(k) ? true : null, onChange: e => { g.categorie = e.target.checked ? [...g.categorie, k] : g.categorie.filter(x => x !== k); } }), k))),
      g.orari.map((o, j) => h('div', { stile: 'display:flex;gap:8px;align-items:center' },
        h('input', { type: 'time', value: o.da, 'aria-label': g.nome + ' orario ' + (j + 1) + ' dalle', 'data-accg-or': i + '-' + j + '-da', onInput: e => { o.da = e.target.value; } }), '–',
        h('input', { type: 'time', value: o.a, 'aria-label': g.nome + ' orario ' + (j + 1) + ' alle', 'data-accg-or': i + '-' + j + '-a', onInput: e => { o.a = e.target.value; } }),
        h('button', { class: 'btn-testo', onClick: () => { g.orari.splice(j, 1); c.ridisegna(); } }, 'Togli'))),
      h('button', { class: 'btn', stile: 'align-self:flex-start', onClick: () => { const u = g.orari[g.orari.length - 1]; g.orari.push(u ? { da: u.a, a: u.a } : { da: '09:00', a: '09:15' }); c.ridisegna(); } }, '+ Orario'),
      h('button', { class: 'btn-testo', stile: 'align-self:flex-start', onClick: () => { G.splice(i, 1); c.ridisegna(); } }, 'Togli il gruppo'))),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn', onClick: () => { G.push({ id: 'g' + Date.now().toString(36), nome: 'Gruppo ' + (G.length + 1), fascia: null, categorie: [], orari: [] }); c.ridisegna(); } }, '+ Gruppo'),
      h('button', { class: 'btn pieno', id: 'accg-salva', onClick: async () => { const r = await c.F.salvaGiornoAccesso(c.sessione, c.pid, sv.id, data, G.map(g => ({ ...g, orari: g.orari.filter(o => o.da && o.a) })));
        setEsito('accesso', r && r.ok ? 'Gruppi del ' + M.dataBreve(data) + ' salvati' : 'Non salvati: ' + ((r && r.motivo) || '')); st.modifica = null; c.ridisegna(); } }, 'Salva i gruppi del giorno'),
      h('button', { class: 'btn', onClick: () => { st.modifica = null; c.ridisegna(); } }, 'Annulla')));
}

export default {
  id: 'accesso', titolo: 'Accesso pista', icona: 'M4 21V4l8 3 8-3v17M4 12l8 3 8-3',
  soloSe: (dati) => !!(dati && dati.sede && dati.sede.servizi.some(A.eAccesso)),
  render(c) { return pagina(c); },
};
