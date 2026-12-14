// LISTINI-01 (Salvo, 14/12/2026) · Partner e Commerciale › Listini.
// Tre listini in un posto, ognuno collegato al suo generatore che fa il PDF:
//   Piste → Contratti Paddocker (keipaddock.contratti_condizioni, nel generatore restano «Condizioni del testo»)
//   Professionisti → Contratti Professionisti (keipaddock.listini «professionista»)
//   Scout → sezione Scout di SCOUT-01 (keipaddock.scout_condizioni: commissioni, premio, termini e foro)
// PREZZI-SARTORIALI-01 (Salvo 14/12): sono i prezzi STANDARD; ogni contratto parte da qui e nel suo generatore si possono cambiare
// per quel contratto (canone della pista, prezzo del professionista, commissioni dello Scout).
// Una versione salvata non si cambia più: se ne salva una nuova con la nota, e ogni contratto resta con la versione con cui è nato.
// Leggono Direzione e Amministratore; salva solo Salvo (stessa regola di contratti.condizioni). Un termine vuoto resta da decidere.
import { h, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as FC from '../../core/contratti-fonte.js';
import * as KPad from '../../core/contratto-paddocker.js';
import * as KPro from '../../core/contratto-professionista.js';
import * as A from '../../core/accordo-scout.js';
import * as FS from '../../core/scout-fonte.js';
import { scaricaPdf } from '../../core/contratto-pdf.js';
import { dimenticaCondizioni } from './contratti-paddocker.js';
import { dimenticaListino as dimenticaPro } from './contratti-professionisti.js';
import { dimenticaCondizioni as dimenticaScout } from './scout.js';
import { testa } from './_kp.js';

const ICONA = 'M4 5h16v14H4zM4 9h16M9 9v10M13 13h4M13 16h4';
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const copia = (x) => JSON.parse(JSON.stringify(x));

// Voci del listino Piste: [percorso nelle condizioni, etichetta, unità, gruppo]
const VOCI_PISTE = [
  ['listino.paddock', 'Paddock', '€ + IVA al mese', 'Piani'], ['listino_annuale.paddock', 'Paddock', '€ + IVA all\'anno', 'Piani'],
  ['listino.paddock_live', 'Paddock Live', '€ + IVA al mese', 'Piani'], ['listino_annuale.paddock_live', 'Paddock Live', '€ + IVA all\'anno', 'Piani'],
  ['quote.standard', 'Quota KeiPRO sulle prenotazioni dal Portale', '%', 'Quote e importi'], ['quote.triscina', 'Quota KeiPRO · Triscina', '%', 'Quote e importi'],
  ['qr_abbonamento', 'Alla pista per ogni abbonamento dal suo QR', '€', 'Quote e importi'], ['no_show_ore', 'No-show senza quota se segnato entro', 'ore', 'Quote e importi'],
  ['extra.grezzo', 'Video on-board grezzo', '€ IVA inclusa', 'Servizi extra di KeiPRO'], ['extra.montato', 'Video on-board montato', '€ IVA inclusa', 'Servizi extra di KeiPRO'],
];
const leggiP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const scriviP = (o, p, v) => { const k = p.split('.'); const u = k.pop(); k.reduce((a, x) => a[x], o)[u] = v; };

const TIPI = {
  piste: { nome: 'Piste', generatore: ['contratti-paddocker', 'Contratti Paddocker'], voci: VOCI_PISTE,
    leggi: (s) => FC.condizioni(s), salva: (s, v, n) => FC.salvaCondizioni(s, v, n), dimentica: dimenticaCondizioni,
    modello: (L) => KPad.componi({ dati: null, cond: L.valori, revisione: 0, data: oggi(), stato: 'Bozza' }), file: 'Modello Contratto Paddocker' },
  professionisti: { nome: 'Professionisti', generatore: ['contratti-professionisti', 'Contratti Professionisti'], voci: KPro.VOCI_LISTINO.map(([k, e, u]) => [k, e, u, 'Piani']),
    leggi: (s) => FC.listini.attuale(s, 'professionista'), salva: (s, v, n) => FC.listini.salva(s, 'professionista', v, n), dimentica: dimenticaPro,
    modello: (L) => KPro.componi({ dati: null, data: oggi(), listino: L.valori, versione: L.versione }), file: 'Modello Contratto Professionista' },
  scout: { nome: 'Scout', generatore: ['scout', 'Scout e Accordi'], voci: [
      ...A.VOCI_COMMISSIONI.map(([k, e, u]) => ['commissioni.' + k, e, u, k.startsWith('premio') ? 'Premio' : 'Commissioni sul netto incassato']),
      ...A.TERMINI.map(([k, art, e, u]) => ['termini.' + k, e + ' (' + art + ')', u, 'Termini da decidere']), ['foro', 'Foro competente (Art. 19)', 'città', 'Termini da decidere']],
    leggi: (s) => FS.condizioni(s).then(r => (r && r.valori && !r.valori.commissioni ? { ...r, valori: { ...r.valori, commissioni: A.COMMISSIONI_BASE() } } : r)),
    salva: (s, v, n) => FS.salvaCondizioni(s, v, n), dimentica: dimenticaScout,
    modello: (L) => A.componi({ dati: null, cond: L.valori, keipro: L.keipro, revisione: 0, data: oggi(), stato: 'Bozza' }), file: 'Modello Accordo Scout' },
};
const st = { tipo: 'piste', dati: {}, bozza: {}, esito: '', errore: '', salvo: false };

function carica(c) {
  const t = st.tipo;
  if (st.dati[t] !== undefined) return;
  st.dati[t] = null;
  TIPI[t].leggi(c.sessione).then(r => { st.dati[t] = r; st.bozza[t] = copia(r.valori); c.ridisegna(); },
    e => { st.dati[t] = false; st.errore = e.message; c.ridisegna(); });
}

/** Stesse regole di keipaddock.scout_condizioni_salva per le commissioni. */
function erroreScout(v) {
  for (const [k] of A.VOCI_COMMISSIONI) {
    const x = v.commissioni[k];
    if (typeof x !== 'number' || !(x > 0)) return 'Valore non valido: ' + k;
    if (A.PERCENTUALI.includes(k) && x >= 100) return 'Percentuale sotto il 100%: ' + k;
    if ((k === 'premio_abbonati' || k === 'premio_attivi_mesi') && !Number.isInteger(x)) return 'Numero intero: ' + k;
  }
  return null;
}
function campo(c, t, [k, et, unita], puo) {
  const B = st.bozza[t], v = leggiP(B, k), testo = k === 'foro';
  const id = 'lis-' + t + '-' + k.replace('.', '-');
  return h('label', { class: 'campo', for: id, stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('span', { stile: 'display:flex;gap:6px;align-items:center' },
      h('input', { id, type: testo ? 'text' : 'number', step: testo ? null : 'any', min: testo ? null : '0', value: v === null || v === undefined ? '' : String(v),
        placeholder: v === null ? ((A.TERMINI.find(x => 'termini.' + x[0] === k) || [])[4] || 'da decidere') : null, disabled: puo ? null : true, 'data-voce': k, stile: 'max-width:160px',
        onInput: (e) => { const x = e.target.value.trim(); scriviP(B, k, x === '' ? null : testo ? x : Number(x.replace(',', '.'))); } }),
      h('span', { class: 'piccolo' }, unita)));
}

function scheda(c) {
  const t = st.tipo, T = TIPI[t], L = st.dati[t], s = c.sessione, puo = puoAdmin(s, 'contratti.condizioni');
  if (L === null || L === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico il listino ' + T.nome + '…');
  if (L === false) return h('p', { class: 'nota-ruolo' }, 'Listino non letto dal database.');
  const gruppi = [...new Set(T.voci.map(v => v[3]))];
  const salva = async () => {
    const valori = st.bozza[t];
    const err = t === 'professionisti' ? FC.erroreListino('professionista', valori) : t === 'scout' ? erroreScout(valori) : null;
    if (err) { st.errore = err; c.ridisegna(); return; }
    const ok = await conferma({ titolo: 'Salvare il listino ' + T.nome + ' v' + (L.versione + 1) + '?', etichetta: 'Salva la nuova versione',
      azione: 'salvare una nuova versione del listino ' + T.nome, perimetro: 'i contratti generati da adesso con ' + T.generatore[1],
      conseguenze: ['I contratti già generati restano con la versione con cui sono nati.', 'La versione v' + L.versione + ' resta nello storico.'],
      responsabilita: 'Salvo · Direzione', campoMotivo: 'Che cosa cambia' });
    if (!ok) return;
    st.salvo = true; c.ridisegna();
    const r = await T.salva(s, valori, ok.motivo);
    st.salvo = false;
    if (r && r.ok) { st.esito = 'Listino ' + T.nome + ' salvato: versione ' + r.versione; st.errore = ''; st.dati[t] = undefined; T.dimentica(); carica(c); }
    else st.errore = 'Non salvato: ' + ((r && r.motivo) || 'errore');
    c.ridisegna();
  };
  const modello = h('button', { class: 'btn', type: 'button', 'data-modello': t,
    onClick: async (e) => { const b = e.currentTarget; b.setAttribute('aria-busy', 'true'); b.textContent = 'Preparo il PDF…';
      try { await scaricaPdf(T.modello(L), T.file + ' listino v' + L.versione + '.pdf'); st.errore = ''; } catch (x) { st.errore = 'PDF non creato: ' + x.message; }
      c.ridisegna(); } }, 'Scarica il modello PDF (v' + L.versione + ')');
  return h('div', { stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px', 'data-listino': t, 'data-versione': L.versione },
    h('p', { stile: 'margin:0' }, h('b', null, 'Versione in vigore: v' + L.versione), ' · ' + (L.nota || ''), L.creato_il ? ' · ' + KPad.dataIt(String(L.creato_il).slice(0, 10)) : ''),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' },
      h('a', { class: 'btn', href: '#/admin/' + T.generatore[0], 'data-generatore': T.generatore[0] }, 'Apri il generatore · ' + T.generatore[1]), modello),
    puo ? null : h('p', { class: 'piccolo', stile: 'margin:0' }, 'Vedi il listino: lo cambia solo Salvo.'),
    ...gruppi.map(g => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:0' },
      h('legend', { stile: 'padding:0 6px;font-weight:600' }, g),
      ...T.voci.filter(v => v[3] === g).map(v => campo(c, t, v, puo)))),
    puo ? h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-salva-listino': t, disabled: st.salvo ? true : null, onClick: salva }, st.salvo ? 'Salvo…' : 'Salva come nuova versione')) : null,
    L.versioni && L.versioni.length ? h('details', null, h('summary', null, 'Storico delle versioni · ' + L.versioni.length),
      h('ul', { 'data-storico': t }, L.versioni.map(v => h('li', null, 'v' + v.versione + ' · ' + KPad.dataIt(String(v.creato_il).slice(0, 10)) + ' · ' + (v.nota || ''))))) : null);
}

export default {
  id: 'listini', titolo: 'Listini', icona: ICONA, gruppo: 'Persone',
  render(c) {
    carica(c);
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px' },
      testa('Partner e Commerciale', 'Listini', 'I prezzi standard di piste, professionisti e Scout. Ogni contratto nuovo parte da qui e nel suo generatore puoi cambiarli per quel contratto. Una versione salvata vale per i contratti nuovi; quelli già generati restano con la loro.'),
      FC.reale() ? null : h('p', { class: 'piccolo' }, 'Dati dimostrativi: i listini veri sono su dashboard.keipaddock.com.'),
      st.esito ? h('div', { class: 'esito', role: 'status' }, st.esito) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, st.errore) : null,
      h('nav', { class: 'kp-area', 'aria-label': 'Listini' }, Object.entries(TIPI).map(([id, T]) => h('a', { href: '#/admin/listini', 'data-scheda': id, 'aria-current': st.tipo === id ? 'page' : null,
        onClick: (e) => { e.preventDefault(); st.tipo = id; st.esito = ''; st.errore = ''; c.ridisegna(); } }, T.nome))),
      scheda(c));
  },
};
