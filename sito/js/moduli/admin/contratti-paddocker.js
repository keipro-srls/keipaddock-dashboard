// CONTRATTI-PADDOCKER-01 (Salvo, 13/12/2026) · Partner e Commerciale › Contratti Paddocker.
// Tre schede: «Nuovo contratto» (questionario: solo dati della pista, piano, quota, attivazione, accordi dell'art. 19.3),
// «Archivio» (stati Bozza → Approvato da Salvo → Per la firma, PDF da scaricare) e «Condizioni e listino» (configurazione
// versionata: la modifica solo la Direzione). PREZZI-SARTORIALI-01: i prezzi standard sono in Listini › Piste; ogni contratto può
// avere il suo canone (dati.canone), oltre a quota, sconto, QR e termini. Il PDF si compone dal modello approvato (core/contratto-paddocker.js) con la
// versione delle condizioni salvata nel contratto. Nessun invio e nessuna firma elettronica: si scarica e si firma in Direzione.
import { h, stato, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as K from '../../core/contratto-paddocker.js';
import * as FC from '../../core/contratti-fonte.js';
import { scaricaPdf as scarica } from '../../core/contratto-pdf.js';
import { testa } from './_kp.js';

const ICONA = 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6M10 9h2';
const VUOTO = () => ({ circuito: '', ragione_sociale: '', nome_circuito: '', piva: '', cf: '', sede_legale: '', indirizzo_circuito: '', rappresentante: '', carica: '',
  pec: '', email: '', telefono: '', sdi: '', piano: '', periodo: 'mensile', canone: '', quota: null, sconto: '', sconto_mesi: '', attivazione: '', accordi_nessuno: false, accordi: '', termini: null,
  pct_pass: '', qr_rental: '', qr_privato: '', qrDa: null });
const st = { scheda: 'nuovo', q: VUOTO(), errori: {}, modifica: null, esito: '', errore: '', cond: undefined, elenco: undefined, piste: undefined, invio: false,
  bozzaCond: null, filtro: '' };
const STATO_K = { Bozza: ['dec', 'Bozza'], Approvato: ['ok', 'Approvato da Salvo'], 'Per la firma': ['ok', 'Per la firma'] };

function carica(c) {
  const s = c.sessione;
  if (st.cond === undefined) { st.cond = null; FC.condizioni(s).then(r => { st.cond = r; c.ridisegna(); }, e => { st.cond = false; st.errore = e.message; c.ridisegna(); }); }
  if (st.elenco === undefined) { st.elenco = null; FC.elenco(s).then(r => { st.elenco = r || []; c.ridisegna(); }, e => { st.elenco = false; st.errore = e.message; c.ridisegna(); }); }
  if (st.piste === undefined) { st.piste = null; FC.piste().then(r => { st.piste = r || []; c.ridisegna(); }, () => { st.piste = false; c.ridisegna(); }); }
}
const ricarica = (c) => { st.cond = undefined; st.elenco = undefined; carica(c); };
/** LISTINI-01: chiamata da Listini dopo un salvataggio, perché il generatore rilegga le condizioni. */
export const dimenticaCondizioni = () => { st.cond = undefined; };
/** Apre il questionario già sulla pista (dalla scheda della pista). */
export function nuovoPerPista(id) { st.scheda = 'nuovo'; st.modifica = null; st.q = { ...VUOTO(), circuito: id }; st.errori = {}; st.esito = ''; }

// ───────── PDF
const nomeFile = (k) => (k.codice + ' Rev ' + k.revisione + ' Contratto Paddocker ' + ((k.dati && k.dati.nome_circuito) || '')).normalize('NFC')
  .replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
export function documento(k) {
  return K.componi({ dati: k.dati, cond: k.condizioni, codice: k.codice, revisione: k.revisione, data: k.data_revisione, stato: k.stato,
    approvato_il: k.approvato_il, mandato: k.codice });
}
const scaricaPdf = (k, nome) => scarica(k.codice ? documento(k) : k, nome || nomeFile(k));
const pdf = (c, k, etichetta = 'Scarica PDF', nome) => h('button', { class: 'btn', type: 'button', 'data-pdf': k.codice || 'modello',
  onClick: async (e) => { const b = e.currentTarget; b.setAttribute('aria-busy', 'true'); b.textContent = 'Preparo il PDF…';
    try { await scaricaPdf(k, nome); st.errore = ''; } catch (x) { st.errore = 'PDF non creato: ' + x.message; }
    c.ridisegna(); } }, etichetta);

// ───────── Questionario
function campo(c, k, et, extra = {}) {
  const err = st.errori[k];
  // Il controllo al cambio aggiorna solo il messaggio del campo (niente ridisegno: non si perde ciò che si sta scrivendo altrove)
  const msg = h('span', { id: 'err-' + k, class: 'nota-ruolo', role: 'alert', stile: err ? null : 'display:none' }, err || '');
  return h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { type: 'text', value: st.q[k], 'data-campo': k, 'aria-invalid': err ? 'true' : null, 'aria-describedby': 'err-' + k, ...extra,
      onInput: (e) => { st.q[k] = e.target.value; },
      onChange: (e) => { const r = K.controlla(st.q, { triscina: !!(pistaScelta() && pistaScelta().slug === 'triscina') }); const m = st.q[k].trim() ? r.errori[k] : null;
        if (m) st.errori[k] = m; else delete st.errori[k];
        msg.textContent = m || ''; msg.style.display = m ? '' : 'none'; if (m) e.target.setAttribute('aria-invalid', 'true'); else e.target.removeAttribute('aria-invalid'); } }),
    msg);
}
/** Riga «Canone scontato»: si aggiorna mentre si scrive, senza ridisegnare il modulo. */
function testoScontato() {
  const sc = Number(String(st.q.sconto || 0).replace(',', '.')), can = canoneQui();
  if (!(sc > 0 && sc <= 100) || !can) return '';
  return 'Canone scontato: ' + K.euro(K.scontato(can, sc)) + ' + IVA ' + (st.q.periodo === 'annuale' ? 'l’anno' : 'al mese') + ' invece di ' + K.euro(can) + (String(st.q.sconto_mesi || '').trim() ? ', per ' + st.q.sconto_mesi + ' mesi' : ', per tutta la durata');
}
/** PREZZI-SARTORIALI-01: canone di questa pista (campo «Canone per questa pista») o, se vuoto, quello del listino. */
function canoneQui() {
  if (!st.q.piano || !st.valori) return null;
  const v = String(st.q.canone ?? '').trim(), n = Number(v.replace(',', '.'));
  return v !== '' && n > 0 ? n : K.canone(st.valori, st.q.piano, st.q.periodo);
}
function testoCanone() {
  if (!st.q.piano || !st.valori) return 'Scegli il piano: il canone parte da quello del listino.';
  const L = K.canone(st.valori, st.q.piano, st.q.periodo), per = st.q.periodo === 'annuale' ? 'l’anno' : 'al mese', v = String(st.q.canone ?? '').trim();
  if (v === '' || Number(v.replace(',', '.')) === L) return 'Listino: ' + K.euro(L) + ' + IVA ' + per + ' · per questa pista vale il listino.';
  return 'Listino: ' + K.euro(L) + ' + IVA ' + per + ' · per questa pista: ' + K.euro(Number(v.replace(',', '.'))) + ' + IVA ' + per + ' (diverso dal listino).';
}
const NOTA_QR = ' Senza percentuale sui pass il contratto resta «[X]%» e non si approva.';
function aggiornaScontato() {
  const el = document.querySelector('[data-scontato]'); if (el) el.textContent = testoScontato();
  const ca = document.querySelector('[data-canone-nota]'); if (ca) ca.textContent = testoCanone();
  const nq = document.querySelector('[data-qr-nota]'); if (nq) nq.textContent = notaQr() + NOTA_QR;
}
/** Campo numerico del questionario (quota, sconto). */
function numCampo(k, et, unita, o = {}) {
  const err = st.errori[k];
  return h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('span', { stile: 'display:flex;gap:6px;align-items:center' },
      h('input', { type: 'number', min: String(o.min), max: String(o.max), step: String(o.step), inputmode: 'decimal', placeholder: o.placeholder || null, stile: 'max-width:120px',
        value: st.q[k] === null || st.q[k] === undefined ? '' : String(st.q[k]), 'data-campo': k, 'aria-invalid': err ? 'true' : null,
        onInput: (e) => { st.q[k] = e.target.value; delete st.errori[k]; aggiornaScontato(); } }),
      h('span', { class: 'piccolo' }, unita)),
    o.dopo ? h('span', { class: 'piccolo' }, o.dopo) : null,
    err ? h('span', { id: 'err-' + k, class: 'nota-ruolo', role: 'alert' }, err) : null);
}
/** CONTRATTI-QR-01: propone nel questionario la percentuale sui pass e gli importi del QR della scheda della pista. */
function caricaQr(c, forza) {
  const id = st.q.circuito; if (!id || (!forza && st.q.qrDa === id)) return;
  st.q.qrDa = id; st.qrScheda = undefined;
  FC.condizioniQrPista(id).then(r => {
    if (st.q.circuito !== id) return;
    st.qrScheda = r;
    // contratto nuovo: valori della scheda; nuova revisione: la scheda riempie solo i campi ancora vuoti
    if (r) {
      if (!st.modifica || st.q.pct_pass === '') st.q.pct_pass = r.pct_pass == null ? '' : String(r.pct_pass);
      if (!st.modifica || st.q.qr_rental === '') st.q.qr_rental = r.qr_rental_cent == null ? '' : String(r.qr_rental_cent / 100);
      if (!st.modifica || st.q.qr_privato === '') st.q.qr_privato = r.qr_privato_cent == null ? '' : String(r.qr_privato_cent / 100);
    }
    c.ridisegna();
  });
}
function notaQr() {
  const r = st.qrScheda;
  if (r === undefined) return st.q.circuito ? 'Leggo le condizioni della scheda della pista…' : 'Scegli la pista: i valori arrivano dalla sua scheda.';
  if (r === null) return 'Scheda della pista non letta: scrivi i valori del contratto.';
  const n = (v) => (v === '' || v === null || v === undefined ? null : Number(String(v).replace(',', '.')));
  const diversi = [];
  if (n(st.q.pct_pass) !== (r.pct_pass == null ? null : Number(r.pct_pass))) diversi.push('pass ' + (r.pct_pass == null ? 'da impostare' : K.pct(r.pct_pass)));
  if (n(st.q.qr_rental) !== (r.qr_rental_cent == null ? null : r.qr_rental_cent / 100)) diversi.push('Rental ' + K.euro(r.qr_rental_cent / 100));
  if (n(st.q.qr_privato) !== (r.qr_privato_cent == null ? null : r.qr_privato_cent / 100)) diversi.push('Privato ' + K.euro(r.qr_privato_cent / 100));
  return diversi.length ? 'Diverso dalla scheda della pista (' + diversi.join(', ') + '): dopo la firma aggiorna la scheda, che è quella che calcola gli importi.' : 'Uguale alla scheda della pista.';
}
const pistaScelta = () => (st.piste || []).find(p => p.id === st.q.circuito);
// TRISCINA-ZERO-01 (Salvo 28/12/2026): Triscina lavora senza commissioni in entrata e in uscita; la quota proposta è 0
const senzaCommissioni = () => (pistaScelta() || {}).slug === 'triscina';

function questionario(c) {
  const puo = puoAdmin(c.sessione, 'contratti.genera');
  if (!puo) return h('p', { class: 'testo2' }, 'Generano i contratti la Direzione e l\'Amministratore.');
  const cond = st.cond;
  if (!cond || !st.piste) return h('p', { class: 'testo2', role: 'status' }, cond === false || st.piste === false ? 'Dati non letti dal database. Ricarica la pagina.' : 'Carico listino e piste…');
  const p = pistaScelta(), triscina = !!(p && p.slug === 'triscina'), L = cond.valori.listino;
  if (!st.q.termini) st.q.termini = K.terminiProposti(cond.valori);
  // CONTRATTI-SCONTO-01: quota proposta dalle Condizioni (15%), modificabile; termini standard modificabili
  st.listino = L; st.valori = cond.valori;
  if (st.q.quota === null || st.q.quota === undefined) st.q.quota = senzaCommissioni() ? '0' : String(cond.valori.quote.standard);
  const radio = (nome, val, testo, dis) => h('label', { stile: 'display:flex;gap:8px;align-items:center' + (dis ? ';opacity:.5' : '') },
    h('input', { type: 'radio', name: nome, value: val, checked: String(st.q[nome]) === String(val) ? true : null, disabled: dis ? true : null, 'data-scelta': nome + '-' + val,
      onChange: () => { st.q[nome] = val; delete st.errori[nome]; c.ridisegna(); } }), testo);
  const invia = async () => {
    const r = K.controlla(st.q, { triscina });
    st.errori = { ...r.errori }; if (!st.q.circuito) st.errori.circuito = 'Scegli la pista';
    if (Object.keys(st.errori).length) { st.esito = ''; c.ridisegna(); setTimeout(() => document.querySelector('[aria-invalid="true"], [data-err-circuito]')?.focus(), 0); return; }
    // nuova revisione o bozza: i termini viaggiano con i dati del contratto
    st.invio = true; c.ridisegna();
    const dati = { ...r.dati };
    // PREZZI-SARTORIALI-01: un canone uguale a quello del listino non si salva (il contratto segue il listino)
    if (dati.canone !== null && dati.canone === K.canone(cond.valori, dati.piano, dati.periodo)) dati.canone = null;
    const e = st.modifica ? await FC.modifica(c.sessione, st.modifica, dati) : await FC.crea(c.sessione, st.q.circuito, dati);
    st.invio = false;
    if (e && e.ok) { st.ultimo = e.contratto; st.esito = (st.modifica ? 'Nuova revisione: ' : 'Bozza generata: ') + e.contratto.codice + ' · Rev. ' + e.contratto.revisione;
      st.modifica = null; st.q = VUOTO(); st.errori = {}; st.elenco = undefined; carica(c); }
    else { st.errore = 'Non generato: ' + ((e && e.motivo) || 'errore'); }
    c.ridisegna();
  };
  const sez = (t, ...x) => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, t), ...x);
  const griglia = (...x) => h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px' }, ...x);
  return h('form', { class: 'kp-contratto-form', 'data-questionario': '1', novalidate: true, stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px', onSubmit: (e) => { e.preventDefault(); invia(); } },
    st.modifica ? h('p', { class: 'avviso' }, 'Stai preparando una nuova revisione di ' + ((st.elenco || []).find(k => k.id === st.modifica) || {}).codice + '. ',
      h('button', { class: 'btn', type: 'button', onClick: () => { st.modifica = null; st.q = VUOTO(); st.errori = {}; c.ridisegna(); } }, 'Annulla')) : null,
    sez('1 · Pista',
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Pista (scheda nel Manager)'),
        h('select', { 'data-campo': 'circuito', disabled: st.modifica ? true : null, 'aria-invalid': st.errori.circuito ? 'true' : null, 'data-err-circuito': st.errori.circuito ? '1' : null,
          onChange: (e) => { const era = senzaCommissioni(); st.q.circuito = e.target.value; delete st.errori.circuito; const x = pistaScelta(); if (era !== senzaCommissioni()) st.q.quota = null; if (x && !st.q.nome_circuito) st.q.nome_circuito = x.nome; caricaQr(c); c.ridisegna(); } },
          h('option', { value: '' }, 'Scegli…'), st.piste.map(x => h('option', { value: x.id, selected: st.q.circuito === x.id ? true : null }, x.nome))),
        st.errori.circuito ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.circuito) : null),
      griglia(campo(c, 'ragione_sociale', 'Ragione sociale', { maxlength: 160 }), campo(c, 'nome_circuito', 'Nome commerciale del circuito', { maxlength: 160 })),
      griglia(campo(c, 'piva', 'Partita IVA', { inputmode: 'numeric', autocomplete: 'off' }), campo(c, 'cf', 'Codice fiscale', { autocomplete: 'off' }), campo(c, 'sdi', 'Codice SDI', { maxlength: 7, autocomplete: 'off' })),
      griglia(campo(c, 'sede_legale', 'Sede legale', { maxlength: 160 }), campo(c, 'indirizzo_circuito', 'Indirizzo del circuito', { maxlength: 160 })),
      griglia(campo(c, 'rappresentante', 'Legale rappresentante (nome e cognome)'), campo(c, 'carica', 'Carica (es. Amministratore unico)')),
      griglia(campo(c, 'pec', 'PEC', { type: 'email', autocomplete: 'off' }), campo(c, 'email', 'Email', { type: 'email' }), campo(c, 'telefono', 'Telefono', { type: 'tel' }))),
    sez('2 · Piano (canone + IVA, dal listino v' + cond.versione + ')',
      h('div', { role: 'radiogroup', 'aria-label': 'Piano', stile: 'display:flex;flex-direction:column;gap:6px' },
        K.pianiDi(cond.valori) === K.PIANI ? K.PIANI.map(x => radio('piano', x.id, h('span', null, h('b', null, x.nome), ' · ' + K.euro(L[x.id]) + ' + IVA al mese'
          + (cond.valori.listino_annuale && cond.valori.listino_annuale[x.id] != null ? ' o ' + K.euro(cond.valori.listino_annuale[x.id]) + ' + IVA l’anno' : ''), h('br'), h('span', { class: 'piccolo' }, x.funzioni))))
          : h('p', { class: 'nota-ruolo' }, 'Il listino in vigore non ha ancora i piani Paddock e Paddock Live: serve la migrazione KPD-PIANI-01.')),
      st.errori.piano ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.piano) : null,
      h('div', { role: 'radiogroup', 'aria-label': 'Periodicità del canone', stile: 'display:flex;gap:16px' },
        K.PERIODI.map(x => radio('periodo', x.id, h('span', null, x.nome)))),
      st.errori.periodo ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.periodo) : null,
      h('p', { class: 'piccolo', stile: 'margin:0' }, 'I prezzi standard vengono da ', h('a', { href: '#/admin/listini', 'data-vai-listino': 'piste' }, 'Listini › Piste'),
        '. Per questa pista puoi scrivere un canone diverso e, sopra, uno sconto (art. 7.3).'),
      griglia(numCampo('canone', 'Canone per questa pista (+ IVA)', '€', { min: 0.01, max: 100000, step: 0.01, placeholder: st.q.piano ? String(K.canone(cond.valori, st.q.piano, st.q.periodo)).replace('.', ',') : 'listino' })),
      h('p', { 'data-canone-nota': '1', 'aria-live': 'polite', class: 'piccolo', stile: 'margin:0' }, testoCanone(),
        String(st.q.canone ?? '').trim() !== '' ? h('button', { class: 'btn', type: 'button', 'data-canone-listino': '1', stile: 'margin-left:8px', onClick: () => { st.q.canone = ''; c.ridisegna(); } }, 'Torna al listino') : null),
      griglia(numCampo('sconto', 'Sconto sul canone', '%', { min: 0, max: 100, step: 0.5, placeholder: '0' }),
        numCampo('sconto_mesi', 'Per quanti mesi', 'mesi', { min: 1, max: 120, step: 1, placeholder: 'tutta la durata' })),
      h('p', { 'data-scontato': '1', 'aria-live': 'polite', stile: 'margin:0;font-weight:600' }, testoScontato())),
    sez('3 · Quota KeiPRO',
      numCampo('quota', 'Quota sul prezzo pagato dal pilota', '%', { min: 0, max: 50, step: 0.5, dopo: 'Listino: ' + K.pct(cond.valori.quote.standard) + ' (Listini › Piste)' })),
    sez('4 · Alla pista dal suo QR (artt. 6.6 e 6.7)',
      griglia(numCampo('pct_pass', 'Percentuale sui pass 24 ore', '%', { min: 0, max: 100, step: 0.5, placeholder: 'da impostare' }),
        numCampo('qr_rental', 'Per ogni abbonamento Rental nuovo', '€', { min: 0, max: 1000, step: 0.01 }),
        numCampo('qr_privato', 'Per ogni abbonamento Privato nuovo', '€', { min: 0, max: 1000, step: 0.01 })),
      h('p', { class: 'piccolo', stile: 'margin:0', 'data-qr-nota': '1' }, notaQr() + NOTA_QR)),
    sez('5 · Attivazione e accordi esistenti (art. 19.3)',
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px;max-width:240px' }, h('span', null, 'Data di attivazione'),
        h('input', { type: 'date', value: st.q.attivazione, 'data-campo': 'attivazione', 'aria-invalid': st.errori.attivazione ? 'true' : null, onInput: (e) => { st.q.attivazione = e.target.value; delete st.errori.attivazione; } }),
        st.errori.attivazione ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.attivazione) : null),
      h('label', { stile: 'display:flex;gap:8px;align-items:center' }, h('input', { type: 'checkbox', 'data-campo': 'accordi_nessuno', checked: st.q.accordi_nessuno ? true : null,
        onChange: (e) => { st.q.accordi_nessuno = e.target.checked; delete st.errori.accordi; c.ridisegna(); } }), 'Nessun accordo da far salvi («nessuno»)'),
      st.q.accordi_nessuno ? null : h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Accordi esistenti che restano in vigore'),
        h('textarea', { 'data-campo': 'accordi', maxlength: 600, rows: 3, 'aria-invalid': st.errori.accordi ? 'true' : null, onInput: (e) => { st.q.accordi = e.target.value; } }, st.q.accordi)),
      st.errori.accordi ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.accordi) : null),
    (() => { const std = K.terminiProposti(cond.valori), diversi = K.TERMINI.filter(([k]) => String(st.q.termini[k] ?? '') !== String(std[k] ?? '')).length,
        vuoti = K.TERMINI.filter(([k]) => st.q.termini[k] === null || st.q.termini[k] === undefined || st.q.termini[k] === '').length;
      return sez('6 · Termini del contratto',
      h('p', { class: 'piccolo', stile: 'margin:0', 'data-termini-stato': '1' }, (diversi ? diversi + ' cambiati per questa pista' : 'Termini standard di «Condizioni del testo»')
        + (vuoti ? ' · ' + vuoti + ' ancora da decidere (restano «[X]» e il contratto non si approva)' : '')),
      h('details', { open: st.terminiAperti || vuoti ? true : null, onToggle: (e) => { st.terminiAperti = e.target.open; } },
        h('summary', { 'data-termini-modifica': '1' }, 'Modifica i termini per questa pista'),
        diversi ? h('button', { class: 'btn', type: 'button', 'data-termini-standard': '1', stile: 'margin:8px 0', onClick: () => { st.q.termini = { ...std }; c.ridisegna(); } }, 'Torna ai termini standard') : null,
      h('div', { 'data-termini': '1', stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px' },
        K.TERMINI.map(([k, dove, cosa, unita]) => { const err = st.errori['termine-' + k];
          return h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, dove + ' · ' + cosa),
            h('span', { stile: 'display:flex;gap:6px;align-items:center' },
              h('input', { type: 'number', min: '1', max: '3650', step: k === 'verifiche_soglia' ? '0.5' : '1', inputmode: 'decimal', placeholder: 'da decidere', stile: 'max-width:120px',
                value: st.q.termini[k] === null || st.q.termini[k] === undefined ? '' : String(st.q.termini[k]), 'data-termine': k, 'aria-invalid': err ? 'true' : null,
                onInput: (e) => { st.q.termini[k] = e.target.value.trim() === '' ? null : e.target.value; delete st.errori['termine-' + k]; } }),
              h('span', { class: 'piccolo' }, unita)),
            err ? h('span', { class: 'nota-ruolo', role: 'alert' }, err) : null); })))); })(),
    cond.completo ? null : h('p', { class: 'avviso', 'data-solo-bozze': '1' }, 'Condizioni v' + cond.versione + ' non complete: il contratto nasce in Bozza con la filigrana e non si può approvare finché la Direzione non chiude durata, foro, scelte del testo, dati di KeiPRO e punti da verificare.'),
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn pieno', type: 'submit', 'data-genera': '1', disabled: st.invio ? true : null }, st.invio ? 'Genero…' : st.modifica ? 'Salva la nuova revisione' : 'Genera la bozza')));
}

// ───────── Archivio
function azioniContratto(c, k) {
  const s = c.sessione, out = [pdf(c, k)];
  const cambia = (stt, opz) => conferma(opz).then(async r => {
    if (!r) return;
    const e = await FC.cambiaStato(s, k.id, stt, r.motivo);
    st.esito = e && e.ok ? k.codice + ': ' + K.STATI[e.contratto.stato].toLowerCase() : ''; st.errore = e && e.ok ? '' : 'Non salvato: ' + ((e && e.motivo) || 'errore');
    st.elenco = undefined; carica(c); c.ridisegna();
  });
  if (k.stato === 'Bozza' && puoAdmin(s, 'contratti.genera')) out.push(h('button', { class: 'btn', type: 'button', 'data-modifica': k.codice, onClick: () => {
    st.scheda = 'nuovo'; st.modifica = k.id; st.errori = {}; st.esito = '';
    st.q = { ...VUOTO(), ...Object.fromEntries(Object.entries(k.dati).map(([a, b]) => [a, typeof b === 'number' ? String(b) : b])), circuito: k.circuito_id,
      termini: k.dati.termini ? { ...k.dati.termini } : K.terminiProposti(k.condizioni),
      pct_pass: k.dati.pct_pass == null ? '' : String(k.dati.pct_pass), qr_rental: k.dati.qr_rental_cent == null ? '' : String(k.dati.qr_rental_cent / 100),
      qr_privato: k.dati.qr_privato_cent == null ? '' : String(k.dati.qr_privato_cent / 100), canone: k.dati.canone == null ? '' : String(k.dati.canone), qrDa: null };
    caricaQr(c); c.ridisegna(); } }, 'Nuova revisione'));
  if (k.stato === 'Bozza' && puoAdmin(s, 'contratti.approva')) out.push(h('button', { class: K.approvabile(k) ? 'btn pieno' : 'btn', type: 'button', 'data-approva': k.codice,
    disabled: K.approvabile(k) ? null : true, title: K.approvabile(k) ? null : 'Mancano condizioni, termini o percentuale sui pass: solo bozza',
    onClick: () => cambia('Approvato', { titolo: 'Approvare ' + k.codice + '?', etichetta: 'Approva', azione: 'approvare il contratto Rev. ' + k.revisione, perimetro: (k.circuito || {}).nome || '',
      conseguenze: ['Il PDF perde la filigrana BOZZA e il contratto non si modifica più.'], responsabilita: 'Salvo · Direzione' }) }, 'Approva'));
  if (k.stato === 'Approvato' && puoAdmin(s, 'contratti.genera')) out.push(h('button', { class: 'btn pieno', type: 'button', 'data-firma': k.codice,
    onClick: () => cambia('Per la firma', { titolo: k.codice + ' per la firma?', etichetta: 'Per la firma', azione: 'segnare il contratto pronto per la firma in Direzione', perimetro: (k.circuito || {}).nome || '',
      conseguenze: ['Nessun invio: il PDF si scarica e si firma in Direzione.'], responsabilita: 'Direzione' }) }, 'Per la firma'));
  if (k.stato !== 'Bozza' && puoAdmin(s, 'contratti.approva')) out.push(h('button', { class: 'btn', type: 'button', 'data-ritira': k.codice,
    onClick: () => cambia('Bozza', { titolo: 'Riportare ' + k.codice + ' a bozza?', etichetta: 'Riporta a bozza', azione: 'ritirare l\'approvazione', perimetro: (k.circuito || {}).nome || '',
      conseguenze: ['Il contratto torna modificabile e il PDF riprende la filigrana BOZZA.'], responsabilita: 'Salvo · Direzione', campoMotivo: 'Motivo' }) }, 'Riporta a bozza'));
  return out;
}
export function schedaContratto(c, k) {
  const [sk, sp] = STATO_K[k.stato] || ['neu', k.stato];
  return h('article', { class: 'kp-scheda', 'data-contratto': k.codice, stile: 'display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' },
      h('b', { stile: 'font-size:16px' }, k.codice + ' · Rev. ' + k.revisione), stato(sk, sp)),
    h('span', null, ((k.circuito || {}).nome || '') + ' · ' + (k.dati.ragione_sociale || '')),
    h('span', { class: 'testo2' }, K.nomePiano(k.piano) + ' · ' + (k.dati.sconto > 0 ? K.euro(K.scontato(K.canone(K.condizioniDi(k.condizioni, k.dati), k.piano, k.dati.periodo), k.dati.sconto)) + ' + IVA ' + (k.dati.periodo === 'annuale' ? 'l’anno' : 'al mese') + ' (sconto ' + K.pct(k.dati.sconto) + (k.dati.sconto_mesi ? ' per ' + k.dati.sconto_mesi + ' mesi' : '') + ')' : K.euro(K.canone(K.condizioniDi(k.condizioni, k.dati), k.piano, k.dati.periodo)) + ' + IVA ' + (k.dati.periodo === 'annuale' ? 'l’anno' : 'al mese'))
      + ' · quota ' + K.pct(Number(k.quota)) + ' · attivazione ' + K.dataIt(k.dati.attivazione)),
    h('span', { class: 'piccolo' }, 'Revisione del ' + K.dataIt(k.data_revisione) + ' · condizioni v' + k.condizioni_versione + (k.condizioni_complete ? '' : ' (incomplete: solo bozza)')
      + ' · termini [X] da scrivere: ' + K.terminiMancanti((k.dati || {}).termini).length
      + (K.qrCompleti(k.dati) ? ' · pass ' + K.pct(k.dati.pct_pass) + ', QR Rental ' + K.euro(k.dati.qr_rental_cent / 100) + ', Privato ' + K.euro(k.dati.qr_privato_cent / 100) : ' · percentuale sui pass da scrivere')
      + (k.stato === 'Bozza' && !K.approvabile(k) ? ' · si approva con una nuova revisione completa' : '')),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioniContratto(c, k)));
}
function archivio(c) {
  const l = st.elenco;
  if (l === null || l === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico l\'archivio…');
  if (l === false) return h('p', { class: 'nota-ruolo' }, 'Archivio non letto dal database.');
  const f = st.filtro, vis = l.filter(k => !f || k.circuito_id === f);
  return h('div', { stile: 'display:flex;flex-direction:column;gap:10px;max-width:900px', 'data-archivio': '1' },
    h('label', { stile: 'display:flex;gap:8px;align-items:center;align-self:flex-start' }, h('span', null, 'Pista'),
      h('select', { 'data-filtro': '1', onChange: (e) => { st.filtro = e.target.value; c.ridisegna(); } }, h('option', { value: '' }, 'Tutte'),
        (st.piste || []).map(p => h('option', { value: p.id, selected: f === p.id ? true : null }, p.nome)))),
    vis.length ? vis.map(k => schedaContratto(c, k)) : h('p', { class: 'kp-vuoto' }, 'Nessun contratto.'));
}

// ───────── Condizioni e listino (versionate)
function condizioniVista(c) {
  const cond = st.cond;
  if (!cond) return h('p', { class: 'testo2', role: 'status' }, cond === false ? 'Condizioni non lette.' : 'Carico le condizioni…');
  const dir = puoAdmin(c.sessione, 'contratti.condizioni');
  if (!st.bozzaCond || st.bozzaCond.base !== cond.versione) st.bozzaCond = { base: cond.versione, v: JSON.parse(JSON.stringify(cond.valori)), nota: '', err: '' };
  const v = st.bozzaCond.v, dis = dir ? null : true;
  const num = (et, get, set, unita, opz = {}) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('span', { stile: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'number', min: '0', step: opz.step || '1', value: get() === null || get() === undefined ? '' : String(get()), disabled: dis,
      placeholder: opz.vuoto ? 'non deciso' : null, 'data-cond': opz.id || null, stile: 'max-width:120px',
      onInput: (e) => { const t = e.target.value.trim(); set(t === '' ? (opz.vuoto ? null : get()) : Number(t)); } }), unita ? h('span', { class: 'piccolo' }, unita) : null));
  const testo = (et, get, set, id) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { type: 'text', value: get() || '', disabled: dis, placeholder: 'non deciso', 'data-cond': id, onInput: (e) => set(e.target.value.trim() || null) }));
  const sez = (t, ...x) => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, t), ...x);
  const manca = K.mancanti(cond.valori);
  const salva = async () => {
    const e = await FC.salvaCondizioni(c.sessione, v, st.bozzaCond.nota);
    if (e && e.ok) { st.esito = 'Condizioni salvate come versione ' + e.versione + (e.completo ? ' · complete: si possono approvare i contratti rigenerati' : ' · ancora incomplete'); st.bozzaCond = null; ricarica(c); }
    else st.bozzaCond.err = (e && e.motivo) || 'Non salvate';
    c.ridisegna();
  };
  return h('div', { stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px', 'data-condizioni': '1' },
    h('p', null, h('b', null, 'Versione ' + cond.versione), ' · ' + (cond.nota || '') + ' · ', cond.completo ? stato('ok', 'Complete') : stato('dec', manca.length + ' da decidere')),
    dir ? null : h('p', { class: 'nota-ruolo' }, 'Le condizioni le cambia solo la Direzione: qui le vedi in lettura.'),
    manca.length ? h('details', { 'data-mancanti': manca.length }, h('summary', null, 'Blocchi prima del rilascio · ' + manca.length),
      h('ul', null, manca.map(m => h('li', null, m.dove + ' · ' + m.cosa)))) : null,
    h('p', { class: 'testo2', stile: 'margin:0', 'data-prezzi-in-listini': '1' }, 'Canoni, quote, extra e importi del QR sono in ',
      h('a', { href: '#/admin/listini', 'data-vai-listino': 'piste' }, 'Listini › Piste'), ': qui restano termini, durata, foro, scelte del testo, dati di KeiPRO e punti da verificare.'),
    sez('Termini [X] proposti per i nuovi contratti (si scrivono in ogni contratto)', ...K.TERMINI.map(([k, dove, cosa, unita]) => num(dove + ' · ' + cosa, () => v.termini[k], x => { v.termini[k] = x; }, unita === '%' ? '%' : unita, { vuoto: true, id: 'termine-' + k }))),
    sez('Durata, rinnovo e foro', num('Durata iniziale', () => v.durata_mesi, x => { v.durata_mesi = x; }, 'mesi', { vuoto: true, id: 'durata' }), num('Rinnovo tacito', () => v.rinnovo_mesi, x => { v.rinnovo_mesi = x; }, 'mesi', { vuoto: true, id: 'rinnovo' }),
      testo('Foro competente (art. 20.2)', () => v.foro, x => { v.foro = x; }, 'foro')),
    sez('Scelte del testo', ...Object.entries(K.SCELTE).map(([k, [dove, et, opz]]) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, dove + ' · ' + et),
      h('select', { disabled: dis, 'data-cond': 'scelta-' + k, onChange: (e) => { v.scelte[k] = e.target.value || null; } }, h('option', { value: '' }, 'non deciso'),
        opz.map(o => h('option', { value: o, selected: v.scelte[k] === o ? true : null }, o)))))),
    sez('Dati di KeiPRO', testo('REA', () => v.keipro.rea, x => { v.keipro.rea = x; }, 'rea'), testo('PEC', () => v.keipro.pec, x => { v.keipro.pec = x; }, 'pec'), testo('CID SEPA (dalla banca)', () => v.keipro.cid, x => { v.keipro.cid = x; }, 'cid')),
    h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, 'Punti da verificare (legale, commercialista, banca)'),
      K.PUNTI.map(([n, t, chi]) => { const p = v.punti.find(x => x.n === n); return h('label', { stile: 'display:flex;gap:8px;align-items:flex-start' },
        h('input', { type: 'checkbox', disabled: dis, checked: p.chiuso ? true : null, 'data-punto': n, onChange: (e) => { p.chiuso = e.target.checked; } }), h('span', null, n + ' · ' + t + ' · ', h('i', null, chi))); })),
    dir ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Che cosa cambia (resta nella versione)'),
        h('input', { type: 'text', value: st.bozzaCond.nota, 'data-cond': 'nota', maxlength: 300, onInput: (e) => { st.bozzaCond.nota = e.target.value; } })),
      st.bozzaCond.err ? h('p', { class: 'nota-ruolo', role: 'alert' }, st.bozzaCond.err) : null,
      h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-salva-cond': '1', onClick: salva }, 'Salva come versione ' + (cond.versione + 1)))) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' },
      pdf(c, K.componi({ dati: null, cond: cond.valori, codice: null, revisione: 0, data: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), stato: 'Bozza' }),
        'Scarica il modello con queste condizioni', 'KP-ACC modello Contratto Paddocker condizioni v' + cond.versione + '.pdf')),
    h('details', null, h('summary', null, 'Versioni · ' + cond.versioni.length), h('ul', null, cond.versioni.map(x => h('li', null, 'v' + x.versione + ' · ' + K.dataIt(x.creato_il) + ' · ' + (x.nota || ''))))));
}

/** Blocco per la scheda della pista (KeiPaddock › Circuiti): contratti di quella pista e nuovo contratto. */
export function bloccoScheda(c, x) {
  if (!puoAdmin(c.sessione, 'contratti.genera')) return null;
  carica(c);
  const l = (st.elenco || []).filter(k => k.circuito_id === x.id);
  return h('div', { 'data-contratti-pista': x.slug, stile: 'display:flex;flex-direction:column;gap:6px;padding-top:12px;border-top:1px solid var(--line)' },
    h('div', { class: 'kp-int', stile: 'border-bottom:0;padding:0' },
      h('span', null, h('b', null, 'Contratti Paddocker'), h('span', { class: 'piccolo' }, st.elenco ? (l.length ? l.length + ' nell\'archivio' : 'Nessun contratto generato') : 'Carico…')),
      h('a', { class: 'btn pieno', href: '#/admin/contratti-paddocker', onClick: () => nuovoPerPista(x.id) }, 'Nuovo contratto')),
    l.map(k => h('div', { stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, h('span', null, k.codice + ' · Rev. ' + k.revisione), stato(...(STATO_K[k.stato] || ['neu', k.stato])),
      pdf(c, k))));
}

export default {
  id: 'contratti-paddocker', titolo: 'Contratti Paddocker', icona: ICONA, gruppo: 'Persone',
  render(c) {
    carica(c);
    const schede = [['nuovo', st.modifica ? 'Nuova revisione' : 'Nuovo contratto'], ['archivio', 'Archivio' + (st.elenco ? ' · ' + st.elenco.length : '')], ['condizioni', 'Condizioni del testo']];
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px' },
      testa('Piste', 'Contratti Paddocker', 'Contratto di adesione a KeiPaddock dal modello approvato: compili la pista, il piano, la quota e l\'attivazione; il testo delle clausole non cambia. Il PDF si scarica e si firma in Direzione.'),
      FC.reale() ? null : h('p', { class: 'piccolo' }, 'Dati dimostrativi: i contratti veri si generano su dashboard.keipaddock.com.'),
      st.esito ? h('div', { class: 'esito', role: 'status', stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, st.esito, st.ultimo ? pdf(c, st.ultimo) : null) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, st.errore) : null,
      h('nav', { class: 'kp-area', 'aria-label': 'Schede dei contratti' }, schede.map(([id, t]) => h('a', { href: '#/admin/contratti-paddocker', 'data-scheda': id, 'aria-current': st.scheda === id ? 'page' : null,
        onClick: (e) => { e.preventDefault(); st.scheda = id; st.esito = ''; st.errore = ''; c.ridisegna(); } }, t))),
      st.scheda === 'nuovo' ? questionario(c) : st.scheda === 'archivio' ? archivio(c) : condizioniVista(c));
  },
};
