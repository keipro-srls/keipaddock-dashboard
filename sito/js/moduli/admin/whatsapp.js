// WA-DASH-01 (Salvo, 30/12/2026: «tutta una sezione comunicazione WhatsApp», «per capire quanti messaggi vengono aperti,
// per avere un pochettino resoconto di tutto ed anche del costo») · Messaggi › WhatsApp. Sola lettura, solo Direzione.
// «Aperti» sono le conferme di lettura di WhatsApp: chi le ha spente non risulta. Il costo è la nostra stima: Meta dice se il messaggio si paga, non la cifra.
import { h, schedeTab, tabella, stato } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { F, reale, nonCollegato } from '../../core/whatsapp-fonte.js';
import { testa, riquadri, barra, num, mancante, conSchede } from './_kp.js';

const PERIODI = [['7', '7 giorni'], ['30', '30 giorni'], ['90', '90 giorni'], ['365', '12 mesi']];
const GRUPPI = { benvenuto: 'Benvenuto', pro: 'KartLab Pro', rental: 'KartLab Rental', factory: 'KartLab Factory', engine: 'KartLab Engine', professionisti: 'Professionisti', piste: 'Piste', scout: 'Scout' };
const STATI = { in_coda: ['dec', 'In coda'], inviato: ['neu', 'Inviato'], consegnato: ['neu', 'Consegnato'], letto: ['ok', 'Aperto'], fallito: ['warn', 'Non arrivato'], annullato: ['neu', 'Annullato'] };
const PAGINA = 50;
const st = { periodo: '30', gruppo: '', stato: '' };
const FRESCO = 60000, letture = {};

const eur = (v) => v === null || v === undefined ? null : Number(v).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : null;
const quando = (t) => t ? new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null;
const nomeGruppo = (g) => GRUPPI[g] || g || 'Non noto';
/** 'pro_2' → «KartLab Pro, messaggio 2»; 'scout_meta_mese' → «Scout, meta mese». */
export function nomeTesto(id, gruppo) {
  const resto = String(id || '').replace(new RegExp('^' + (gruppo || '') + '_?'), '');
  return nomeGruppo(gruppo) + (resto ? ', ' + (/^\d+$/.test(resto) ? 'messaggio ' + resto : resto.replace(/_/g, ' ')) : '');
}
const nomeMese = (m) => { const t = new Date(String(m).slice(0, 7) + '-15T12:00:00').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
const ridisegna = (c) => { if (/^#\/admin\/whatsapp\b/.test(location.hash)) c.ridisegna(); };

/** Riepilogo in memoria per un minuto: { d } letto, { e } errore, {} in caricamento. */
function leggi(c, dal, al) {
  const x = letture[dal + al] || (letture[dal + al] = { quando: 0 });
  if (Date.now() - x.quando > FRESCO) { x.quando = Date.now(); F.riepilogo(dal, al).then(d => { x.d = d; x.e = null; }, e => { x.e = e; }).then(() => ridisegna(c)); }
  return x;
}
const avviso = (e) => nonCollegato(e)
  ? h('p', { class: 'nota-ruolo', 'data-wa-assente': '' }, 'WhatsApp non è ancora collegato: i numeri compaiono qui quando partono i primi messaggi.')
  : h('p', { class: 'nota-ruolo', role: 'alert' }, 'Dati WhatsApp non letti dal database. Ricarica la pagina.');
const attesa = () => h('p', { class: 'testo2', role: 'status' }, 'Caricamento…');
const sezione = (titolo, ...x) => h('section', { class: 'kp-blocco' }, h('h2', { class: 'kp-sotto-tit' }, titolo), ...x);

const colonne = (t, v) => [{ t, v }, { t: 'Inviati', num: true, v: r => num(r.inviati) }, { t: 'Consegnati', num: true, v: r => num(r.consegnati) },
  { t: 'Aperti', num: true, v: r => num(r.letti) + (r.consegnati ? ' (' + pct(r.letti, r.consegnati) + ')' : '') }, { t: 'Non arrivati', num: true, v: r => num(r.falliti) }, { t: 'STOP', num: true, v: r => num(r.stop) },
  { t: 'Costo stimato', num: true, v: r => mancante(eur(r.costo_eur), 'Non disponibile') }];

function riepilogo(c) {
  const al = c.F.oggi(), x = leggi(c, M.piuGiorni(al, 1 - Number(st.periodo)), al);
  const guscio = (...y) => h('div', { class: 'kp-col' }, schedeTab(PERIODI, st.periodo, (p) => { st.periodo = p; c.ridisegna(); }), ...y);
  if (!x.d) return guscio(x.e ? avviso(x.e) : attesa());
  const d = x.d, t = d.totali;
  if (!t.inviati && !t.falliti) return guscio(h('p', { class: 'testo2', 'data-vuoto': '' }, 'Nessun messaggio inviato in questo periodo.'));
  const gruppi = d.gruppi.filter(g => g.consegnati).sort((a, b) => b.letti / b.consegnati - a.letti / a.consegnati);
  return guscio(
    riquadri([['Inviati', num(t.inviati)], ['Consegnati', num(t.consegnati), t.inviati ? pct(t.consegnati, t.inviati) + ' degli inviati' : null],
      ['Aperti', num(t.letti), t.consegnati ? pct(t.letti, t.consegnati) + ' dei consegnati' : null], ['Non arrivati', num(t.falliti)], ['Hanno scritto STOP', num(t.stop)],
      ['Costo stimato', eur(t.costo_eur), t.letti && t.costo_eur !== null && t.costo_eur !== undefined ? eur(t.costo_eur / t.letti) + ' per ogni aperto' : null]]),
    h('p', { class: 'piccolo' }, 'Gli aperti veri possono essere di più: chi ha spento le conferme di lettura su WhatsApp non risulta.'),
    gruppi.length ? sezione('Quanti aprono, per gruppo', h('div', { class: 'kp-barre', 'data-wa-gruppi': '' }, gruppi.map(g => barra(nomeGruppo(g.gruppo), g.letti / g.consegnati, 1, pct(g.letti, g.consegnati) + ' · ' + num(g.letti) + ' su ' + num(g.consegnati))))) : null,
    sezione('Messaggio per messaggio', h('div', { 'data-wa-testi': '' }, tabella(colonne('Messaggio', r => nomeTesto(r.testo_id, r.gruppo)), d.testi, { etichetta: 'Resoconto per messaggio' }))),
    d.errori.length ? sezione('Perché non sono arrivati', tabella([{ t: 'Motivo', v: r => r.errore || 'Non noto' }, { t: 'Messaggi', num: true, v: r => num(r.n) }], d.errori, { etichetta: 'Motivi dei messaggi non arrivati' })) : null);
}

function costi(c) {
  const al = c.F.oggi(), dal = (Number(al.slice(0, 4)) - (al.slice(5, 7) === '12' ? 0 : 1)) + '-' + (al.slice(5, 7) === '12' ? '01' : String(Number(al.slice(5, 7)) + 1).padStart(2, '0')) + '-01';
  const x = leggi(c, dal, al);
  if (!x.d) return x.e ? avviso(x.e) : attesa();
  const d = x.d, mesi = [...d.mesi].sort((a, b) => b.mese.localeCompare(a.mese)), ora = mesi.find(m => m.mese.slice(0, 7) === al.slice(0, 7));
  if (!mesi.length) return h('p', { class: 'testo2', 'data-vuoto': '' }, 'Nessuna spesa: non è ancora partito nessun messaggio.');
  return h('div', { class: 'kp-col' },
    riquadri([['Questo mese', ora ? eur(ora.costo_eur) : eur(0)], ['Ultimi 12 mesi', eur(d.totali.costo_eur)], ['In media a messaggio consegnato', d.totali.consegnati && d.totali.costo_eur !== null ? eur(d.totali.costo_eur / d.totali.consegnati) : null]]),
    h('p', { class: 'piccolo' }, 'Meta fa pagare i messaggi consegnati. Qui il costo è stimato con la tariffa salvata da noi, senza IVA: la cifra esatta è sulla fattura di Meta.'),
    sezione('Mese per mese', h('div', { 'data-wa-mesi': '' }, tabella(colonne('Mese', r => nomeMese(r.mese)), mesi, { etichetta: 'Costo mese per mese' }))),
    sezione('Per gruppo, ultimi 12 mesi', tabella(colonne('Gruppo', r => nomeGruppo(r.gruppo)), d.gruppi, { etichetta: 'Costo per gruppo' })));
}

const lista = { chiave: null };
function carica(c, altre) {
  const chiave = st.gruppo + '|' + st.stato, prima = altre ? lista.righe[lista.righe.length - 1].creato : null;
  if (!altre) Object.assign(lista, { chiave, righe: null, altre: false, e: null, quando: Date.now() });
  lista.attesa = true;
  F.elenco(st.gruppo, st.stato, prima, PAGINA).then(d => { if (lista.chiave === chiave) Object.assign(lista, { righe: [...(altre ? lista.righe : []), ...d.righe], altre: d.altre, e: null }); },
    e => { if (lista.chiave === chiave) lista.e = e; }).then(() => { if (lista.chiave === chiave) { lista.attesa = false; ridisegna(c); } });
}
function messaggi(c) {
  if (lista.chiave !== st.gruppo + '|' + st.stato || (!lista.attesa && Date.now() - lista.quando > FRESCO && (lista.righe || []).length <= PAGINA)) carica(c);
  const scelta = (id, t, voci) => h('div', { class: 'campo compatto' }, h('label', { for: id }, t), h('select', { id, onChange: e => { st[id.slice(3)] = e.target.value; c.ridisegna(); } },
    [['', 'Tutti'], ...voci].map(([k, v]) => h('option', { value: k, selected: k === st[id.slice(3)] ? true : null }, v))));
  const guscio = (...x) => h('div', { class: 'kp-col' }, h('div', { class: 'kp-filtri' }, scelta('wa-gruppo', 'Gruppo', Object.entries(GRUPPI)),
    scelta('wa-stato', 'Com’è finita', Object.entries(STATI).map(([k, v]) => [k, k === 'consegnato' ? 'Consegnato, non aperto' : v[1]]))), ...x);
  if (!lista.righe) return guscio(lista.e ? avviso(lista.e) : attesa());
  if (!lista.righe.length) return guscio(h('p', { class: 'testo2', 'data-vuoto': '' }, st.gruppo || st.stato ? 'Nessun messaggio con questi filtri.' : 'Nessun messaggio ancora.'));
  const fine = (r) => h('div', null, stato(...(STATI[r.stato] || ['neu', r.stato])), h('div', { class: 'piccolo' }, r.stato === 'fallito' ? r.errore || 'Motivo non noto' : r.stato === 'letto' ? quando(r.letto_il) : r.stato === 'consegnato' ? quando(r.consegnato_il) : ''));
  return guscio(h('div', { 'data-wa-elenco': '' }, tabella([{ t: 'Quando', v: r => quando(r.inviato_il || r.creato) }, { t: 'A chi', v: r => h('div', { stile: 'min-width:150px' }, h('b', null, r.nome || 'Senza nome'), h('div', { class: 'piccolo' }, r.telefono ? '+' + String(r.telefono).replace(/^\+/, '') : '')) },
    { t: 'Messaggio', v: r => nomeTesto(r.testo_id, r.gruppo) }, { t: 'Com’è finita', v: fine }, { t: 'Costo stimato', num: true, v: r => mancante(eur(r.costo_eur), 'Non disponibile') }], lista.righe, { etichetta: 'Messaggi WhatsApp inviati' })),
    lista.e ? avviso(lista.e) : null,
    lista.altre ? h('div', null, h('button', { class: 'btn', disabled: lista.attesa ? true : null, onClick: () => { carica(c, true); c.ridisegna(); } }, lista.attesa ? 'Caricamento…' : 'Mostra altri messaggi')) : null);
}

export default {
  id: 'whatsapp', titolo: 'WhatsApp', icona: 'M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 10h6M9 13h4', gruppo: 'Comunicazione',
  render(c) {
    const T = testa('Comunicazione', 'WhatsApp', 'I messaggi automatici di KeiPaddock: quanti ne partono, quanti vengono aperti e quanto costano.');
    if (!(c.sessione && c.sessione.interno === 'dir')) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'I messaggi WhatsApp li vede solo la Direzione.'));
    const letto = Object.values(letture).find(x => x.d);
    return h('div', { class: 'kp', 'data-whatsapp': '' }, T,
      reale() ? null : h('p', { class: 'nota-ruolo', 'data-wa-esempio': '' }, 'Dati di esempio: persone, numeri e costi sono inventati.'),
      letto ? h('p', { 'data-wa-motore': '' }, letto.d.attivo ? stato('ok', 'Invio automatico acceso') : stato('neu', 'Invio automatico spento: non parte nessun messaggio')) : null,
      conSchede(c, 'whatsapp', [{ id: 'riepilogo', t: 'Riepilogo', render: riepilogo }, { id: 'messaggi', t: 'Messaggi', render: messaggi }, { id: 'costi', t: 'Costi', render: costi }]));
  },
};
