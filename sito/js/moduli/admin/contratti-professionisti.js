// CONTRATTI-PRO-01 (Salvo, 13/12/2026) · Partner e Commerciale › Contratti Professionisti.
// CONTRATTI-ALLINEATI-01 (Salvo 14/12): lavora come Contratti Paddocker. Tre schede: «Nuovo contratto» / «Nuova revisione»
// (anagrafica, ruoli, piste affiliate, piano e prezzo, decorrenza, maggiore età), «Archivio» (Bozza → Approvato da Salvo →
// Per la firma, nuova revisione delle bozze, filtro per pista, PDF) e «Condizioni del testo» (versionate, le cambia solo Salvo).
// Nessun invio e nessuna firma elettronica: si scarica e si firma in Direzione.
import { h, stato, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as K from '../../core/contratto-professionista.js';
import { pro as FC, listini as FL, reale } from '../../core/contratti-fonte.js';
import { scaricaPdf } from '../../core/contratto-pdf.js';
import { testa } from './_kp.js';

const ICONA = 'M7 3h7l5 5v13H7zM14 3v5h5M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 17c.5-2 1.6-3 3-3s2.5 1 3 3';
const VUOTO = () => ({ nome: '', codice_fiscale: '', indirizzo: '', contatto: '', telefono: '', ruoli: [], piste: [], piano: '', prezzo: '', sconto: '', sconto_mesi: '', decorrenza: '', maggiorenne: false });
const st = { scheda: 'nuovo', q: VUOTO(), errori: {}, esito: '', errore: '', elenco: undefined, piste: undefined, lancio: undefined, listino: undefined, cond: undefined,
  invio: false, ultimo: null, modifica: null, filtro: '', bozzaCond: null };
const STATO_K = { Bozza: ['dec', 'Bozza'], Approvato: ['ok', 'Approvato da Salvo'], 'Per la firma': ['ok', 'Per la firma'] };

function carica(c) {
  const s = c.sessione, leggi = (k, f) => { if (st[k] !== undefined) return; st[k] = null;
    f(s).then(r => { st[k] = r; c.ridisegna(); }, e => { st[k] = false; st.errore = e.message; c.ridisegna(); }); };
  leggi('elenco', FC.elenco); leggi('piste', FC.piste); leggi('lancio', FC.lancio); leggi('listino', (s) => FL.attuale(s, 'professionista')); leggi('cond', FC.condizioni);
}
const ricarica = (c) => { st.elenco = undefined; st.lancio = undefined; st.listino = undefined; st.cond = undefined; carica(c); };
/** LISTINI-01: chiamata da Listini dopo un salvataggio, perché il generatore usi subito la versione nuova. */
export const dimenticaListino = () => { st.listino = undefined; st.lancio = undefined; };

// ───────── PDF (A4, stesso impaginato dei contratti Paddocker), con il listino della versione del contratto
const nomeFile = (k) => (k.codice + ' Rev ' + (k.revisione || 0) + ' Contratto Professionista ' + ((k.dati && k.dati.nome) || '')).normalize('NFC')
  .replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
export function documento(k) {
  return K.componi({ dati: k.dati, piste: k.piste_nomi, codice: k.codice, revisione: k.revisione, stato: k.stato, data: k.decorrenza, listino: k.listino, versione: k.listino_versione,
    cond: k.condizioni });
}
const pdf = (c, k, etichetta = 'Scarica PDF', doc, nome) => h('button', { class: 'btn', type: 'button', 'data-pdf': k ? k.codice : 'modello',
  onClick: async (e) => { const b = e.currentTarget; b.setAttribute('aria-busy', 'true'); b.textContent = 'Preparo il PDF…';
    try { await scaricaPdf(doc || documento(k), nome || nomeFile(k)); st.errore = ''; } catch (x) { st.errore = 'PDF non creato: ' + x.message; }
    c.ridisegna(); } }, etichetta);

// ───────── Questionario
function campo(k, et, extra = {}) {
  const err = st.errori[k];
  return h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { type: 'text', value: st.q[k], 'data-campo': k, 'aria-invalid': err ? 'true' : null, 'aria-describedby': 'err-' + k, ...extra,
      onInput: (e) => { st.q[k] = e.target.value; } }),
    err ? h('span', { id: 'err-' + k, class: 'nota-ruolo', role: 'alert' }, err) : null);
}
const errore = (k) => (st.errori[k] ? h('span', { id: 'err-' + k, class: 'nota-ruolo', role: 'alert' }, st.errori[k]) : null);
const spunta = (c, lista, val, testo) => h('label', { stile: 'display:flex;gap:8px;align-items:center' },
  h('input', { type: 'checkbox', checked: st.q[lista].includes(val) ? true : null, 'data-scelta': lista + '-' + val,
    onChange: (e) => { st.q[lista] = e.target.checked ? [...st.q[lista], val] : st.q[lista].filter(x => x !== val); delete st.errori[lista]; } }), testo);

/** PREZZI-SARTORIALI-01: prezzo scritto per questo contratto, se valido e diverso dal listino; altrimenti null (vale il listino). */
function prezzoQui() {
  const v = String(st.q.prezzo ?? '').trim(), n = Number(v.replace(',', '.'));
  if (!st.q.piano || v === '' || !(n > 0) || !st.listino || n === Number(st.listino.valori[st.q.piano])) return null;
  return { piano: st.q.piano, prezzo: n };
}
const scontoQui = () => { const n = Number(String(st.q.sconto || 0).replace(',', '.')); return n > 0 && n <= 100 ? n : 0; };
/** Campo numerico del questionario: si ridisegna al cambio (riepilogo e prezzo scontato). */
function numPro(c, k, et, unita, o = {}) {
  return h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('span', { stile: 'display:flex;gap:6px;align-items:center' },
      h('input', { type: 'number', min: String(o.min), max: String(o.max), step: String(o.step), inputmode: 'decimal', placeholder: o.placeholder || null, stile: 'max-width:120px',
        value: st.q[k] ?? '', 'data-campo': k, 'aria-invalid': st.errori[k] ? 'true' : null,
        onChange: (e) => { st.q[k] = e.target.value.trim(); delete st.errori[k]; c.ridisegna(); } }),
      h('span', { class: 'piccolo' }, unita)),
    errore(k));
}
function questionario(c) {
  if (!puoAdmin(c.sessione, 'contratti.genera')) return h('p', { class: 'testo2' }, 'Generano i contratti la Direzione e l\'Amministratore.');
  if (!st.piste || !st.lancio || !st.listino) return h('p', { class: 'testo2', role: 'status' }, st.piste === false || st.lancio === false || st.listino === false ? 'Dati non letti dal database. Ricarica la pagina.' : 'Carico piste, listino e contatore del piano lancio…');
  const L = st.lancio, lancioChiuso = !L.aperto, LV = st.listino.valori;
  if (lancioChiuso && st.q.piano === 'lancio') st.q.piano = '';
  const invia = async () => {
    // uguale al listino = nessun prezzo sartoriale (il contratto segue il listino)
    const q = { ...st.q, prezzo: st.q.piano && Number(String(st.q.prezzo ?? '').replace(',', '.')) === Number(LV[st.q.piano]) ? '' : st.q.prezzo };
    const r = K.controlla(q, { piste: st.piste.map(p => p.id), lancioFirmati: L.firmati, listino: LV });
    st.errori = { ...r.errori };
    if (!r.ok) { st.esito = ''; c.ridisegna(); setTimeout(() => document.querySelector('[aria-invalid="true"], [data-err]')?.focus(), 0); return; }
    st.invio = true; c.ridisegna();
    const e = st.modifica ? await FC.modifica(c.sessione, st.modifica, r.dati) : await FC.crea(c.sessione, r.dati);
    st.invio = false;
    if (e && e.ok) { st.ultimo = e.contratto; st.esito = (st.modifica ? 'Nuova revisione: ' : 'Bozza generata: ') + e.contratto.codice + ' · Rev. ' + e.contratto.revisione; st.errore = '';
      st.modifica = null; st.q = VUOTO(); st.errori = {}; ricarica(c); }
    else st.errore = 'Non generato: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
  };
  const sez = (t, ...x) => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, t), ...x);
  const griglia = (...x) => h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px' }, ...x);
  const r = st.q.piano ? K.riepilogo(st.q.piano, K.listinoDi(LV, prezzoQui())) : null;
  return h('form', { 'data-questionario-pro': '1', novalidate: true, stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px', onSubmit: (e) => { e.preventDefault(); invia(); } },
    st.modifica ? h('p', { class: 'avviso' }, 'Stai preparando una nuova revisione di ' + ((st.elenco || []).find(k => k.id === st.modifica) || {}).codice + '. ',
      h('button', { class: 'btn', type: 'button', onClick: () => { st.modifica = null; st.q = VUOTO(); st.errori = {}; c.ridisegna(); } }, 'Annulla')) : null,
    sez('1 · Anagrafica',
      griglia(campo('nome', 'Ragione sociale o nome e cognome', { maxlength: 160 }), campo('codice_fiscale', 'Partita IVA o codice fiscale', { autocomplete: 'off' })),
      campo('indirizzo', 'Indirizzo', { maxlength: 160 }),
      griglia(campo('contatto', 'PEC o email', { type: 'email', autocomplete: 'off' }), campo('telefono', 'Telefono', { type: 'tel' }))),
    sez('2 · Ruolo',
      h('div', { role: 'group', 'aria-label': 'Ruolo', 'data-err': st.errori.ruoli ? '1' : null, tabindex: st.errori.ruoli ? '-1' : null, stile: 'display:flex;gap:16px;flex-wrap:wrap' },
        K.RUOLI.map(([id, nome]) => spunta(c, 'ruoli', id, nome))), errore('ruoli')),
    sez('3 · Piste in cui lavora (affiliate e pubblicate)',
      st.piste.length ? h('div', { role: 'group', 'aria-label': 'Piste', 'data-err': st.errori.piste ? '1' : null, tabindex: st.errori.piste ? '-1' : null,
        stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px' }, st.piste.map(p => spunta(c, 'piste', p.id, p.nome)))
        : h('p', { class: 'avviso' }, 'Nessuna pista affiliata pubblicata sul portale: il contratto non si può generare.'),
      errore('piste')),
    sez('4 · Piano (listino v' + st.listino.versione + ', pagamento anticipato)',
      h('div', { role: 'radiogroup', 'aria-label': 'Piano', 'data-err': st.errori.piano ? '1' : null, tabindex: st.errori.piano ? '-1' : null, stile: 'display:flex;flex-direction:column;gap:6px' },
        K.pianiDi(LV).map(p => { const dis = p.id === 'lancio' && lancioChiuso;
          return h('label', { stile: 'display:flex;gap:8px;align-items:center' + (dis ? ';opacity:.5' : '') },
            h('input', { type: 'radio', name: 'piano', value: p.id, checked: st.q.piano === p.id ? true : null, disabled: dis ? true : null, 'data-scelta': 'piano-' + p.id,
              onChange: () => { st.q.piano = p.id; if (p.id !== 'mensile') st.q.sconto_mesi = ''; delete st.errori.piano; c.ridisegna(); } }),
            h('span', null, h('b', null, p.nome), ' · ' + K.euro(p.importo) + ' + IVA/' + p.periodo)); })),
      h('p', { 'data-lancio': L.firmati + '/' + L.limite, class: lancioChiuso ? 'avviso' : 'piccolo', stile: 'margin:0' },
        'Piano lancio: ' + L.firmati + ' di ' + L.limite + ' contratti lancio approvati' + (lancioChiuso ? ' · esaurito, non si sceglie più' : ' · restano ' + (L.limite - L.firmati))),
      errore('piano'),
      r ? h('p', { 'data-riepilogo': '1', stile: 'margin:0;font-weight:600' }, K.euro(r.importo) + ' + IVA ' + r.aliquota + '% (' + K.euro(r.iva) + ') = ' + K.euro(r.totale) + ' anticipati per ' + r.periodo) : null,
      st.q.piano ? h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px;max-width:320px' }, h('span', null, 'Prezzo per questo professionista (+ IVA)'),
        h('span', { stile: 'display:flex;gap:6px;align-items:center' },
          h('input', { type: 'number', min: '0.01', max: '100000', step: '0.01', inputmode: 'decimal', stile: 'max-width:140px', 'data-campo': 'prezzo',
            placeholder: String(LV[st.q.piano]).replace('.', ','), value: st.q.prezzo, 'aria-invalid': st.errori.prezzo ? 'true' : null,
            onChange: (e) => { st.q.prezzo = e.target.value.trim(); delete st.errori.prezzo; c.ridisegna(); } }),
          h('span', { class: 'piccolo' }, '€ per ' + (K.pianiDi(LV).find(p => p.id === st.q.piano) || {}).periodo)),
        h('span', { class: 'piccolo', 'data-prezzo-nota': '1' }, 'Listino: ' + K.euro(LV[st.q.piano]) + (prezzoQui() ? ' · per questo professionista: ' + K.euro(prezzoQui().prezzo) + ' (diverso dal listino)' : ' · vuoto = listino')),
        prezzoQui() ? h('button', { class: 'btn', type: 'button', 'data-prezzo-listino': '1', stile: 'align-self:flex-start', onClick: () => { st.q.prezzo = ''; c.ridisegna(); } }, 'Torna al listino') : null,
        errore('prezzo')) : null,
      // PRO-SCONTO-01 (Salvo 14/12): sconto sul prezzo del piano, come l'art. 7.3 del Contratto Paddocker
      st.q.piano ? h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px' },
        numPro(c, 'sconto', 'Sconto sul prezzo del piano', '%', { min: 0, max: 100, step: 0.5, placeholder: '0' }),
        st.q.piano === 'mensile' ? numPro(c, 'sconto_mesi', 'Per quanti mesi', 'mesi', { min: 1, max: 120, step: 1, placeholder: 'tutta la durata' }) : null) : null,
      r && scontoQui() > 0 ? h('p', { 'data-scontato': '1', stile: 'margin:0;font-weight:600' }, 'Prezzo scontato: ' + K.euro(K.scontato(r.importo, scontoQui())) + ' + IVA per ' + r.periodo + ' invece di ' + K.euro(r.importo)
        + (st.q.piano === 'mensile' && String(st.q.sconto_mesi || '').trim() ? ', per ' + st.q.sconto_mesi + ' mesi' : ', per tutta la durata')) : null,
      h('p', { class: 'piccolo', stile: 'margin:0' }, 'I prezzi standard vengono da ', h('a', { href: '#/admin/listini', 'data-vai-listino': 'professionista' }, 'Listini › Professionisti'), '; qui puoi cambiare quello di questo contratto.')),
    sez('5 · Decorrenza',
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px;max-width:240px' }, h('span', null, 'Data di decorrenza'),
        h('input', { type: 'date', value: st.q.decorrenza, 'data-campo': 'decorrenza', 'aria-invalid': st.errori.decorrenza ? 'true' : null,
          onInput: (e) => { st.q.decorrenza = e.target.value; delete st.errori.decorrenza; } }), errore('decorrenza'))),
    sez('6 · Maggiore età',
      h('label', { stile: 'display:flex;gap:8px;align-items:center' },
        h('input', { type: 'checkbox', 'data-campo': 'maggiorenne', checked: st.q.maggiorenne ? true : null, 'aria-invalid': st.errori.maggiorenne ? 'true' : null,
          onChange: (e) => { st.q.maggiorenne = e.target.checked; delete st.errori.maggiorenne; } }), 'Il professionista conferma di essere maggiorenne (obbligatorio)'),
      errore('maggiorenne')),
    st.cond && !st.cond.completo ? h('p', { class: 'avviso', 'data-solo-bozze': '1' }, 'Condizioni del testo v' + st.cond.versione + ' non complete: il contratto nasce in Bozza con la filigrana e non si può approvare finché Salvo non chiude durata, rinnovo, recesso, dati personali, foro e il punto da validare con il legale.') : null,
    h('div', null, h('button', { class: 'btn pieno', type: 'submit', 'data-genera': '1', disabled: st.invio || !st.piste.length ? true : null }, st.invio ? 'Genero…' : st.modifica ? 'Genera la revisione' : 'Genera la bozza')));
}

// ───────── Archivio (come Contratti Paddocker)
function azioni(c, k) {
  const s = c.sessione, out = [pdf(c, k)], nome = k.dati.nome;
  const cambia = (stt, opz) => conferma(opz).then(async r => {
    if (!r) return;
    const e = await FC.stato(s, k.id, stt, r.motivo);
    st.esito = e && e.ok ? k.codice + ': ' + K.STATI[e.contratto.stato].toLowerCase() : ''; st.errore = e && e.ok ? '' : 'Non salvato: ' + ((e && e.motivo) || 'errore');
    ricarica(c); c.ridisegna();
  });
  if (k.stato === 'Bozza' && puoAdmin(s, 'contratti.genera')) out.push(h('button', { class: 'btn', type: 'button', 'data-modifica': k.codice, onClick: () => {
    st.scheda = 'nuovo'; st.modifica = k.id; st.errori = {}; st.esito = '';
    st.q = { ...VUOTO(), ...k.dati, ruoli: [...(k.dati.ruoli || [])], piste: [...(k.dati.piste || []).map(String)], prezzo: k.dati.prezzo == null ? '' : String(k.dati.prezzo), sconto: k.dati.sconto ? String(k.dati.sconto) : '', sconto_mesi: k.dati.sconto_mesi == null ? '' : String(k.dati.sconto_mesi), maggiorenne: !!k.dati.maggiorenne };
    c.ridisegna(); } }, 'Nuova revisione'));
  if (k.stato === 'Bozza' && puoAdmin(s, 'contratti.approva')) out.push(h('button', { class: K.approvabile(k) ? 'btn pieno' : 'btn', type: 'button', 'data-approva': k.codice,
    disabled: K.approvabile(k) ? null : true, title: K.approvabile(k) ? null : 'Condizioni del testo non complete: solo bozza',
    onClick: () => cambia('Approvato', { titolo: 'Approvare ' + k.codice + '?', etichetta: 'Approva', azione: 'approvare il contratto Rev. ' + (k.revisione || 0), perimetro: nome,
      conseguenze: ['Il PDF perde la filigrana BOZZA e il contratto non si modifica più.'].concat(k.piano === 'lancio' ? ['Occupa un posto del piano lancio.'] : []), responsabilita: 'Salvo · Direzione' }) }, 'Approva'));
  if (k.stato === 'Approvato' && puoAdmin(s, 'contratti.genera')) out.push(h('button', { class: 'btn pieno', type: 'button', 'data-firma': k.codice,
    onClick: () => cambia('Per la firma', { titolo: k.codice + ' per la firma?', etichetta: 'Per la firma', azione: 'segnare il contratto pronto per la firma in Direzione', perimetro: nome,
      conseguenze: ['Nessun invio: il PDF si scarica e si firma in Direzione.'], responsabilita: 'Direzione' }) }, 'Per la firma'));
  if (k.stato !== 'Bozza' && puoAdmin(s, 'contratti.approva')) out.push(h('button', { class: 'btn', type: 'button', 'data-ritira': k.codice,
    onClick: () => cambia('Bozza', { titolo: 'Riportare ' + k.codice + ' a bozza?', etichetta: 'Riporta a bozza', azione: 'ritirare l\'approvazione', perimetro: nome,
      conseguenze: ['Il contratto torna modificabile e il PDF riprende la filigrana BOZZA.'], responsabilita: 'Salvo · Direzione', campoMotivo: 'Motivo' }) }, 'Riporta a bozza'));
  return out;
}
function scheda(c, k) {
  const [sk, sp] = STATO_K[k.stato] || ['neu', k.stato], r = K.riepilogo(k.piano, k.listino ? K.listinoDi(k.listino, k.dati) : undefined);
  return h('article', { class: 'kp-scheda', 'data-contratto-pro': k.codice, stile: 'display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' }, h('b', { stile: 'font-size:16px' }, k.codice + ' · Rev. ' + (k.revisione || 0)), stato(sk, sp)),
    h('span', null, k.dati.nome + ' · ' + k.ruoli.map(K.nomeRuolo).join(', ')),
    h('span', { class: 'testo2' }, K.nomePiano(k.piano) + ' · ' + (k.dati.sconto > 0 ? K.euro(K.scontato(Number(k.importo), k.dati.sconto)) + ' + IVA/' + (r ? r.periodo : '') + ' (' + K.testoSconto(k.dati) + ')' : K.euro(Number(k.importo)) + ' + IVA/' + (r ? r.periodo : '')) + ' · decorrenza ' + K.dataIt(k.decorrenza) + (k.listino_versione ? ' · listino v' + k.listino_versione : '')),
    h('span', { class: 'piccolo' }, (k.piste_nomi || []).map(p => p.nome).join(' · ')),
    h('span', { class: 'piccolo' }, 'Revisione del ' + K.dataIt(k.data_revisione || k.decorrenza) + ' · condizioni v' + k.condizioni_versione + (k.condizioni_complete ? '' : ' (incomplete: solo bozza)')
      + (k.stato === 'Bozza' && !K.approvabile(k) ? ' · si approva con una nuova revisione dopo le condizioni complete' : '')),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioni(c, k)));
}
function archivio(c) {
  const l = st.elenco;
  if (l === null || l === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico l\'archivio…');
  if (l === false) return h('p', { class: 'nota-ruolo' }, 'Archivio non letto dal database.');
  const f = st.filtro, vis = l.filter(k => !f || (k.piste || []).map(String).includes(f));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:10px;max-width:900px', 'data-archivio-pro': '1' },
    h('label', { stile: 'display:flex;gap:8px;align-items:center;align-self:flex-start' }, h('span', null, 'Pista'),
      h('select', { 'data-filtro': '1', onChange: (e) => { st.filtro = e.target.value; c.ridisegna(); } }, h('option', { value: '' }, 'Tutte'),
        (st.piste || []).map(p => h('option', { value: String(p.id), selected: f === String(p.id) ? true : null }, p.nome)))),
    vis.length ? vis.map(k => scheda(c, k)) : h('p', { class: 'kp-vuoto' }, 'Nessun contratto.'));
}

// ───────── Condizioni del testo (versionate, come Contratti Paddocker)
function condizioniVista(c) {
  const cond = st.cond;
  if (!cond) return h('p', { class: 'testo2', role: 'status' }, cond === false ? 'Condizioni non lette.' : 'Carico le condizioni…');
  const dir = puoAdmin(c.sessione, 'contratti.condizioni'), dis = dir ? null : true;
  if (!st.bozzaCond || st.bozzaCond.base !== cond.versione) st.bozzaCond = { base: cond.versione, v: JSON.parse(JSON.stringify(cond.valori)), nota: '', err: '' };
  const v = st.bozzaCond.v, manca = K.mancanti(cond.valori);
  const num = (k, et, unita) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('span', { stile: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'number', min: '1', step: '1', value: v[k] ?? '', disabled: dis, placeholder: 'da validare', 'data-cond': k, stile: 'max-width:120px',
      onInput: (e) => { const t = e.target.value.trim(); v[k] = t === '' ? null : Number(t); } }), h('span', { class: 'piccolo' }, unita)));
  const sez = (t, ...x) => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, t), ...x);
  const salva = async () => {
    const e = await FC.salvaCondizioni(c.sessione, v, st.bozzaCond.nota);
    if (e && e.ok) { st.esito = 'Condizioni salvate come versione ' + e.versione + (e.completo ? ' · complete: si possono approvare i contratti rigenerati' : ' · ancora incomplete'); st.bozzaCond = null; ricarica(c); }
    else st.bozzaCond.err = (e && e.motivo) || 'Non salvate';
    c.ridisegna();
  };
  return h('div', { stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px', 'data-condizioni-pro': '1' },
    h('p', null, h('b', null, 'Versione ' + cond.versione), ' · ' + (cond.nota || '') + ' · ', cond.completo ? stato('ok', 'Complete') : stato('dec', manca.length + ' da decidere')),
    h('p', { class: 'testo2', stile: 'margin:0', 'data-prezzi-in-listini': '1' }, 'I prezzi sono in ', h('a', { href: '#/admin/listini', 'data-vai-listino': 'professionista' }, 'Listini › Professionisti'), ': qui restano durata, rinnovo, recesso, dati personali e foro.'),
    dir ? null : h('p', { class: 'nota-ruolo' }, 'Le condizioni le cambia solo la Direzione: qui le vedi in lettura.'),
    manca.length ? h('details', { 'data-mancanti': manca.length }, h('summary', null, 'Blocchi prima del rilascio · ' + manca.length), h('ul', null, manca.map(m => h('li', null, m.dove + ' · ' + m.cosa)))) : null,
    sez('Durata, rinnovo e recesso', num('durata_mesi', 'Art. 5.1 · Durata iniziale', 'mesi'), num('rinnovo_mesi', 'Art. 5.2 · Rinnovo tacito', 'mesi'), num('recesso_giorni', 'Art. 6.1 · Preavviso di recesso', 'giorni')),
    sez('Foro', h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Art. 8.2 · Foro competente'),
      h('input', { type: 'text', value: v.foro || '', disabled: dis, placeholder: 'da validare', maxlength: 80, 'data-cond': 'foro', onInput: (e) => { v.foro = e.target.value.trim() || null; } }))),
    h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', { stile: 'font-weight:600' }, 'Art. 7 · Trattamento dei dati personali (testo del legale)'),
      h('textarea', { rows: 5, maxlength: 4000, disabled: dis, placeholder: K.DA_VALIDARE, 'data-cond': 'privacy', onInput: (e) => { v.privacy = e.target.value.trim() || null; } }, v.privacy || '')),
    h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, 'Punti da validare'),
      K.PUNTI.map(([n, t, chi]) => { const p = v.punti.find(x => x.n === n); return h('label', { stile: 'display:flex;gap:8px;align-items:flex-start' },
        h('input', { type: 'checkbox', disabled: dis, checked: p.chiuso ? true : null, 'data-punto': n, onChange: (e) => { p.chiuso = e.target.checked; } }), h('span', null, n + ' · ' + t + ' · ', h('i', null, chi))); })),
    dir ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Che cosa cambia (resta nella versione)'),
        h('input', { type: 'text', value: st.bozzaCond.nota, 'data-cond': 'nota', maxlength: 300, onInput: (e) => { st.bozzaCond.nota = e.target.value; } })),
      st.bozzaCond.err ? h('p', { class: 'nota-ruolo', role: 'alert' }, st.bozzaCond.err) : null,
      h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-salva-cond': '1', onClick: salva }, 'Salva come versione ' + (cond.versione + 1)))) : null,
    h('div', null, pdf(c, null, 'Scarica il modello con queste condizioni', K.componi({ dati: null, piste: [], codice: null, stato: 'Bozza', data: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }),
      listino: st.listino ? st.listino.valori : undefined, versione: st.listino ? st.listino.versione : undefined, cond: cond.valori }), 'KP-PRO modello Contratto Professionista condizioni v' + cond.versione + '.pdf')),
    h('details', null, h('summary', null, 'Versioni · ' + cond.versioni.length), h('ul', null, cond.versioni.map(x => h('li', null, 'v' + x.versione + ' · ' + K.dataIt(x.creato_il) + ' · ' + (x.nota || ''))))));
}

export default {
  id: 'contratti-professionisti', titolo: 'Contratti Professionisti', icona: ICONA, gruppo: 'Persone',
  render(c) {
    carica(c);
    const schede = [['nuovo', st.modifica ? 'Nuova revisione' : 'Nuovo contratto'], ['archivio', 'Archivio' + (st.elenco ? ' · ' + st.elenco.length : '')], ['condizioni', 'Condizioni del testo']];
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px' },
      testa('Partner e Commerciale', 'Contratti Professionisti', 'Contratto Professionista KeiPaddock dal modello approvato: compili il professionista, le piste, il piano e la decorrenza; prezzi standard da Listini, modificabili per ogni contratto. Il PDF si scarica e si firma in Direzione.'),
      reale() ? null : h('p', { class: 'piccolo' }, 'Dati dimostrativi: i contratti veri si generano su dashboard.keipaddock.com.'),
      st.esito ? h('div', { class: 'esito', role: 'status', stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, st.esito, st.ultimo ? pdf(c, st.ultimo) : null) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, st.errore) : null,
      h('nav', { class: 'kp-area', 'aria-label': 'Schede dei contratti professionisti' }, schede.map(([id, t]) => h('a', { href: '#/admin/contratti-professionisti', 'data-scheda': id, 'aria-current': st.scheda === id ? 'page' : null,
        onClick: (e) => { e.preventDefault(); st.scheda = id; st.esito = ''; st.errore = ''; c.ridisegna(); } }, t))),
      st.scheda === 'nuovo' ? questionario(c) : st.scheda === 'archivio' ? archivio(c) : condizioniVista(c));
  },
};
