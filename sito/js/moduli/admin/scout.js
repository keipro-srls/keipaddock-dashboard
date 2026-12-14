// SCOUT-01 (Salvo, 14/12/2026 07:19: «crea una sezione scout su dashboard e admin come per le piste e professionisti»).
// Partner e Commerciale › Scout: chi segnala piste e clienti a KeiPRO con l'Accordo Scout (GRA-SCOUT-01, KP-ACC-2026 Rev. 0).
// Tre schede: «Scout» (anagrafica con Codice Scout, stati In prova → Attivo → Sospeso / Cessato, creare, modificare, rimuovere
// e generare l'accordo), «Accordi» (Bozza → Approvato da Salvo → Per la firma, PDF da scaricare) e «Condizioni» (termini tra
// parentesi, foro e punti aperti del modello, in versioni: le cambia solo la Direzione). Il testo dell'accordo non cambia qui.
// Nessun invio e nessuna firma elettronica: il PDF si scarica e si firma in Direzione.
import { h, stato, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as A from '../../core/accordo-scout.js';
import * as FS from '../../core/scout-fonte.js';
import { pdfBlob } from '../../core/contratto-pdf.js';
import { testa } from './_kp.js';

const ICONA = 'M11 4a7 7 0 1 0 4.9 12L20 20M8 11h6M11 8v6';
const VUOTO = () => ({ nome: '', forma: '', piva: '', cf: '', sede: '', rappresentante: '', carica: '', pec: '', email: '', telefono: '', zona: '', iban: '', inizio_prova: '' });
const st = { scheda: 'scout', elenco: undefined, accordi: undefined, cond: undefined, form: null, errori: {}, esito: '', errore: '', ultimo: null, bozzaCond: null };
const STATO_A = { Bozza: ['dec', 'Bozza'], Approvato: ['ok', 'Approvato da Salvo'], 'Per la firma': ['ok', 'Per la firma'] };
const STATO_S = { 'In prova': ['dec', 'In prova'], Attivo: ['ok', 'Attivo'], Sospeso: ['ko', 'Sospeso'], Cessato: ['neu', 'Cessato'] };
const box = 'display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)';

function carica(c) {
  const s = c.sessione;
  if (st.elenco === undefined) { st.elenco = null; FS.elenco(s).then(r => { st.elenco = r || []; c.ridisegna(); }, e => { st.elenco = false; st.errore = e.message; c.ridisegna(); }); }
  if (st.accordi === undefined) { st.accordi = null; FS.accordi(s).then(r => { st.accordi = r || []; c.ridisegna(); }, e => { st.accordi = false; st.errore = e.message; c.ridisegna(); }); }
  if (st.cond === undefined) { st.cond = null; FS.condizioni(s).then(r => { st.cond = r; c.ridisegna(); }, e => { st.cond = false; st.errore = e.message; c.ridisegna(); }); }
}
const ricarica = (c) => { st.elenco = undefined; st.accordi = undefined; st.cond = undefined; carica(c); c.ridisegna(); };
/** LISTINI-01: chiamata da Listini dopo un salvataggio delle condizioni Scout. */
export const dimenticaCondizioni = () => { st.cond = undefined; };
const esito = (c, r, ok, ultimo = null) => { st.ultimo = r && r.ok ? ultimo : null; if (r && r.ok) { st.esito = ok; st.errore = ''; } else { st.esito = ''; st.errore = 'Non salvato: ' + ((r && r.motivo) || 'errore'); } ricarica(c); };

// ───────── PDF
const nomeFile = (k) => (k.codice + ' Rev ' + k.revisione + ' Accordo Scout ' + ((k.dati && k.dati.nome) || '')).normalize('NFC')
  .replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
export const documento = (k) => A.componi({ dati: k.dati, cond: k.condizioni, keipro: k.keipro, codice: k.codice, revisione: k.revisione, data: k.data_revisione,
  stato: k.stato, approvato_il: k.approvato_il });
const approvabile = (k) => A.approvabile(k);
async function scarica(doc, nome) {
  const blob = await pdfBlob(doc);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
const pdf = (c, k, etichetta = 'Scarica PDF', doc, nome) => h('button', { class: 'btn', type: 'button', 'data-pdf-scout': k ? k.codice : 'modello',
  onClick: async (e) => { const b = e.currentTarget; b.setAttribute('aria-busy', 'true'); b.textContent = 'Preparo il PDF…';
    try { await scarica(doc || documento(k), nome || nomeFile(k)); st.errore = ''; } catch (x) { st.errore = 'PDF non creato: ' + x.message; }
    c.ridisegna(); } }, etichetta);

// ───────── Scheda dello Scout (nuovo o modifica)
function campo(k, et, tipo = 'text', extra = {}) {
  const f = st.form, err = st.errori[k];
  return h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { type: tipo, value: f.q[k], 'data-campo-scout': k, 'aria-invalid': err ? 'true' : null, ...extra, onInput: (e) => { f.q[k] = e.target.value; } }),
    err ? h('span', { class: 'nota-ruolo', role: 'alert' }, err) : null);
}
function modulo(c) {
  const f = st.form, q = f.q;
  const salva = async () => {
    const chk = A.controllaScout(q);
    st.errori = chk.errori; if (!chk.ok) { c.ridisegna(); return; }
    const r = f.id ? await FS.modifica(c.sessione, f.id, q) : await FS.crea(c.sessione, q);
    if (r && r.ok) { st.form = null; st.errori = {}; esito(c, r, '«' + chk.dati.nome + '»: ' + (f.id ? 'scheda aggiornata' : 'creato con il Codice Scout ' + r.scout.codice_scout)); }
    else { st.errore = 'Non salvato: ' + ((r && r.motivo) || 'errore'); c.ridisegna(); }
  };
  return h('section', { 'data-modulo-scout': f.id || 'nuovo', stile: box + ';gap:10px;max-width:900px' },
    h('h2', { stile: 'font-size:20px;margin:0' }, f.id ? 'Scheda di ' + q.nome : 'Nuovo Scout'),
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Sono i dati della tabella delle variabili dell\'Accordo Scout. Si può salvare anche a metà: quel che manca resta tra parentesi nel PDF e l\'accordo non si approva. Il Codice Scout lo assegna KeiPRO.'),
    campo('nome', 'Nome e cognome o ragione sociale', 'text', { maxlength: 160, required: true }),
    h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Forma'),
      h('select', { 'data-campo-scout': 'forma', onChange: (e) => { q.forma = e.target.value; c.ridisegna(); } }, h('option', { value: '' }, 'Scegli'),
        Object.entries(A.FORME).map(([k, t]) => h('option', { value: k, selected: q.forma === k ? true : null }, t))),
      st.errori.forma ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.forma) : null),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px' },
      q.forma === 'persona' ? null : campo('piva', 'Partita IVA', 'text', { inputmode: 'numeric' }), campo('cf', 'Codice fiscale'),
      campo('sede', q.forma === 'persona' ? 'Residenza' : 'Sede'),
      ...(q.forma === 'societa' ? [campo('rappresentante', 'Legale rappresentante'), campo('carica', 'Carica')] : []),
      campo('pec', 'PEC', 'email'), campo('email', 'Email', 'email'), campo('telefono', 'Telefono', 'tel'),
      campo('zona', 'Zona di lavoro indicativa'), campo('iban', 'IBAN per le commissioni'), campo('inizio_prova', 'Inizio del periodo di prova', 'date')),
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn', type: 'button', onClick: () => { st.form = null; st.errori = {}; c.ridisegna(); } }, 'Annulla'),
      h('button', { class: 'btn pieno', type: 'button', 'data-salva-scout': '1', onClick: salva }, f.id ? 'Salva la scheda' : 'Crea lo Scout')));
}

// ───────── Elenco degli Scout
function azioniScout(c, x) {
  const s = c.sessione, out = [];
  const passa = (nuovo, opz) => conferma(opz).then(async r => { if (!r) return; esito(c, await FS.cambiaStato(s, x.id, nuovo, r.motivo), '«' + x.dati.nome + '»: ' + nuovo.toLowerCase()); });
  out.push(h('button', { class: 'btn', type: 'button', 'data-modifica-scout': x.codice_scout, onClick: () => { st.form = { id: x.id, q: { ...VUOTO(), ...x.dati } }; st.errori = {}; st.esito = ''; c.ridisegna(); } }, 'Modifica'));
  out.push(h('button', { class: 'btn pieno', type: 'button', 'data-genera-accordo': x.codice_scout, onClick: async () => {
    const r = await FS.creaAccordo(s, x.id);
    esito(c, r, r && r.ok ? r.accordo.codice + ': bozza dell\'Accordo Scout di «' + x.dati.nome + '»' : '', r && r.ok ? r.accordo : null);
  } }, 'Genera l\'accordo'));
  const voce = (nuovo, t, motivo) => h('button', { class: 'btn', type: 'button', 'data-stato-scout': nuovo, onClick: () => passa(nuovo, { titolo: t + ' «' + x.dati.nome + '»?', etichetta: t,
    azione: x.codice_scout + ' · ' + x.dati.nome, perimetro: 'KeiPaddock · Scout', conseguenze: ['Lo stato resta nel registro con il tuo nome.'], responsabilita: 'Direzione', campoMotivo: motivo ? 'Motivo' : null }) }, t);
  if (x.stato === 'In prova' || x.stato === 'Sospeso') out.push(voce('Attivo', x.stato === 'Sospeso' ? 'Riattiva' : 'Attiva'));
  if (x.stato === 'In prova' || x.stato === 'Attivo') out.push(voce('Sospeso', 'Sospendi', true));
  if (x.stato !== 'Cessato') out.push(voce('Cessato', 'Cessa', true));
  out.push(h('button', { class: 'btn', type: 'button', 'data-rimuovi-scout': x.codice_scout, stile: 'color:var(--stop, #B42318)', onClick: () => conferma({ titolo: 'Rimuovere «' + x.dati.nome + '»?',
    etichetta: 'Rimuovi', azione: x.codice_scout + ' · ' + x.dati.nome, perimetro: 'KeiPaddock · Scout',
    conseguenze: ['Sparisce da questo elenco; gli accordi già generati restano nell\'archivio.', 'La scheda intera resta nel registro con il motivo.'],
    responsabilita: 'Direzione', campoMotivo: 'Motivo' }).then(async r => { if (!r) return; esito(c, await FS.rimuovi(s, x.id, r.motivo || ''), '«' + x.dati.nome + '»: rimosso'); }) }, 'Rimuovi'));
  return out;
}
function schedaScout(c, x) {
  const d = x.dati, acc = (st.accordi || []).filter(a => a.scout_id === x.id);
  return h('article', { class: 'kp-scheda', 'data-scout': x.codice_scout, stile: box },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' },
      h('b', { stile: 'font-size:17px' }, x.codice_scout + ' · ' + d.nome), stato(...(STATO_S[x.stato] || ['neu', x.stato]))),
    h('span', { class: 'testo2' }, [A.FORME[d.forma], d.zona, d.inizio_prova ? 'prova dal ' + A.dataIt(d.inizio_prova) : null].filter(Boolean).join(' · ')),
    h('span', { class: 'testo2' }, [d.telefono, d.email, d.pec].filter(Boolean).join(' · ') || 'Nessun contatto'),
    x.motivo ? h('span', { class: 'testo2' }, 'Motivo: ' + x.motivo) : null,
    (x.mancanti || []).length ? h('span', { class: 'piccolo', 'data-mancanti': '1' }, 'Per approvare l\'accordo mancano: ' + x.mancanti.join(', ')) : null,
    acc.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:4px' }, acc.map(k => h('div', { stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
      h('span', null, k.codice + ' · Rev. ' + k.revisione), stato(...(STATO_A[k.stato] || ['neu', k.stato])), pdf(c, k)))) : null,
    puoAdmin(c.sessione, 'scout.gestisci') ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioniScout(c, x)) : null);
}
function elencoVista(c) {
  const l = st.elenco;
  if (st.form) return modulo(c);
  if (l === null || l === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico gli Scout…');
  if (l === false) return h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database.');
  const gruppo = (t, xs) => h('section', { 'data-gruppo-scout': t, stile: 'display:flex;flex-direction:column;gap:10px' },
    h('h2', { stile: 'font-size:20px;margin:8px 0 0' }, t + ' · ' + xs.length), xs.length ? xs.map(x => schedaScout(c, x)) : h('p', { class: 'testo2' }, 'Nessuno.'));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px;max-width:900px' },
    puoAdmin(c.sessione, 'scout.gestisci') ? h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-nuovo-scout': '1', onClick: () => { st.form = { id: null, q: VUOTO() }; st.errori = {}; st.esito = ''; c.ridisegna(); } }, 'Nuovo Scout')) : null,
    gruppo('In prova', l.filter(x => x.stato === 'In prova')), gruppo('Attivi', l.filter(x => x.stato === 'Attivo')),
    gruppo('Sospesi e cessati', l.filter(x => x.stato === 'Sospeso' || x.stato === 'Cessato')));
}

// ───────── Accordi
function azioniAccordo(c, k) {
  const s = c.sessione, out = [pdf(c, k)], nome = (k.scout || {}).nome || '';
  const cambia = (nuovo, opz) => conferma(opz).then(async r => { if (!r) return; esito(c, await FS.statoAccordo(s, k.id, nuovo, r.motivo), k.codice + ': ' + A.STATI_ACCORDO[nuovo].toLowerCase()); });
  if (k.stato === 'Bozza' && puoAdmin(s, 'scout.gestisci')) out.push(h('button', { class: 'btn', type: 'button', 'data-aggiorna-accordo': k.codice, onClick: async () => {
    esito(c, await FS.aggiornaAccordo(s, k.id), k.codice + ': nuova revisione con i dati e le condizioni di oggi'); } }, 'Nuova revisione'));
  if (k.stato === 'Bozza' && puoAdmin(s, 'scout.approva')) out.push(h('button', { class: approvabile(k) ? 'btn pieno' : 'btn', type: 'button', 'data-approva-accordo': k.codice,
    disabled: approvabile(k) ? null : true, title: approvabile(k) ? null : 'Mancano condizioni, dati dello Scout o REA e PEC di KeiPRO: solo bozza',
    onClick: () => cambia('Approvato', { titolo: 'Approvare ' + k.codice + '?', etichetta: 'Approva', azione: 'approvare l\'Accordo Scout Rev. ' + k.revisione, perimetro: nome,
      conseguenze: ['Il PDF perde la filigrana BOZZA e l\'accordo non si modifica più.'], responsabilita: 'Salvo · Direzione' }) }, 'Approva'));
  if (k.stato === 'Approvato' && puoAdmin(s, 'scout.gestisci')) out.push(h('button', { class: 'btn pieno', type: 'button', 'data-firma-accordo': k.codice,
    onClick: () => cambia('Per la firma', { titolo: k.codice + ' per la firma?', etichetta: 'Per la firma', azione: 'segnare l\'accordo pronto per la firma in Direzione', perimetro: nome,
      conseguenze: ['Nessun invio: il PDF si scarica e si firma in Direzione.'], responsabilita: 'Direzione' }) }, 'Per la firma'));
  if (k.stato !== 'Bozza' && puoAdmin(s, 'scout.approva')) out.push(h('button', { class: 'btn', type: 'button', 'data-ritira-accordo': k.codice,
    onClick: () => cambia('Bozza', { titolo: 'Riportare ' + k.codice + ' a bozza?', etichetta: 'Riporta a bozza', azione: 'ritirare l\'approvazione', perimetro: nome,
      conseguenze: ['L\'accordo torna modificabile e il PDF riprende la filigrana BOZZA.'], responsabilita: 'Salvo · Direzione', campoMotivo: 'Motivo' }) }, 'Riporta a bozza'));
  return out;
}
function accordiVista(c) {
  const l = st.accordi;
  if (l === null || l === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico gli accordi…');
  if (l === false) return h('p', { class: 'nota-ruolo' }, 'Archivio non letto dal database.');
  return h('div', { stile: 'display:flex;flex-direction:column;gap:10px;max-width:900px', 'data-archivio-scout': '1' },
    l.length ? l.map(k => h('article', { class: 'kp-scheda', 'data-accordo': k.codice, stile: box },
      h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' },
        h('b', { stile: 'font-size:16px' }, k.codice + ' · Rev. ' + k.revisione), stato(...(STATO_A[k.stato] || ['neu', k.stato]))),
      h('span', null, ((k.scout || {}).codice_scout || '') + ' · ' + ((k.dati || {}).nome || '') + ((k.scout || {}).rimosso ? ' (rimosso)' : '')),
      h('span', { class: 'piccolo' }, 'Revisione del ' + A.dataIt(k.data_revisione) + ' · condizioni v' + k.condizioni_versione + (k.condizioni_complete ? '' : ' (incomplete: solo bozza)')
        + ((k.mancanti || []).length ? ' · mancano: ' + k.mancanti.join(', ') : '') + (k.keipro && k.keipro.rea && k.keipro.pec ? '' : ' · REA e PEC di KeiPRO da scrivere')),
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioniAccordo(c, k)))) : h('p', { class: 'kp-vuoto' }, 'Nessun accordo generato.'));
}

// ───────── Condizioni (versionate)
function condizioniVista(c) {
  const cond = st.cond;
  if (!cond) return h('p', { class: 'testo2', role: 'status' }, cond === false ? 'Condizioni non lette.' : 'Carico le condizioni…');
  const dir = puoAdmin(c.sessione, 'scout.condizioni'), dis = dir ? null : true;
  if (!st.bozzaCond || st.bozzaCond.base !== cond.versione) st.bozzaCond = { base: cond.versione, v: JSON.parse(JSON.stringify(cond.valori)), nota: '' };
  const v = st.bozzaCond.v;
  const salva = async () => { esito(c, await FS.salvaCondizioni(c.sessione, v, st.bozzaCond.nota), 'Condizioni degli Scout salvate in una versione nuova'); st.bozzaCond = null; };
  const kp = cond.keipro || {};
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px;max-width:900px', 'data-condizioni-scout': '1' },
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Versione ' + cond.versione + ' · ' + (cond.completo ? 'completa: gli accordi si possono approvare' : 'incompleta: si generano solo bozze') + '. Valgono uguali per tutti gli Scout; una versione nuova vale per le bozze e le revisioni successive.'),
    h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:0' },
      h('legend', { stile: 'padding:0 6px;font-weight:600' }, 'Termini tra parentesi nel modello'),
      A.TERMINI.map(([k, dove, cosa, unita, prop]) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, dove + ' · ' + cosa + ' (' + unita + ')'),
        h('input', { type: 'number', min: 1, step: 1, disabled: dis, value: v.termini[k] ?? '', placeholder: prop, 'data-termine-scout': k,
          onInput: (e) => { v.termini[k] = e.target.value === '' ? null : Number(e.target.value); } }))),
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Art. 19.2 · Foro competente'),
        h('input', { type: 'text', disabled: dis, value: v.foro || '', placeholder: '[da confermare]', maxlength: 80, 'data-foro-scout': '1', onInput: (e) => { v.foro = e.target.value.trim() || null; } }))),
    h('p', { class: 'testo2', stile: 'margin:0' }, 'REA e PEC di KeiPRO: ' + (kp.rea && kp.pec ? kp.rea + ' · ' + kp.pec : 'da scrivere nelle condizioni del Contratto Paddocker (valgono per tutti gli accordi)') + '.'),
    h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, 'Punti aperti'),
      A.PUNTI.map(([n, t, chi]) => { const p = v.punti.find(x => x.n === n); return h('label', { stile: 'display:flex;gap:8px;align-items:flex-start' },
        h('input', { type: 'checkbox', disabled: dis, checked: p.chiuso ? true : null, 'data-punto-scout': n, onChange: (e) => { p.chiuso = e.target.checked; } }), h('span', null, n + ' · ' + t + ' · ', h('i', null, chi))); })),
    dir ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Che cosa cambia (resta nella versione)'),
        h('input', { type: 'text', value: st.bozzaCond.nota, maxlength: 300, 'data-nota-scout': '1', onInput: (e) => { st.bozzaCond.nota = e.target.value; } })),
      h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-salva-cond-scout': '1', onClick: salva }, 'Salva come versione ' + (cond.versione + 1)))) : null,
    h('div', null, pdf(c, null, 'Scarica il modello con queste condizioni', A.componi({ dati: null, cond: cond.valori, keipro: kp, codice: null, revisione: 0,
      data: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), stato: 'Bozza' }), 'KP-ACC modello Accordo Scout condizioni v' + cond.versione + '.pdf')),
    h('details', null, h('summary', null, 'Versioni · ' + cond.versioni.length), h('ul', null, cond.versioni.map(x => h('li', null, 'v' + x.versione + ' · ' + A.dataIt(x.creato_il) + ' · ' + (x.nota || ''))))));
}

export default {
  id: 'scout', titolo: 'Scout', icona: ICONA, gruppo: 'Persone',
  render(c) {
    carica(c);
    const schede = [['scout', 'Scout' + (st.elenco ? ' · ' + st.elenco.length : '')], ['accordi', 'Accordi' + (st.accordi ? ' · ' + st.accordi.length : '')], ['condizioni', 'Condizioni']];
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px' },
      testa('Partner e Commerciale', 'Scout', 'Chi segnala piste e clienti a KeiPRO con l\'Accordo Scout: commissioni sul netto incassato, uguali per tutti. Qui la scheda di ogni Scout, gli accordi dal modello approvato e le condizioni. Il PDF si scarica e si firma in Direzione.'),
      FS.reale() ? null : h('p', { class: 'piccolo' }, 'Dati dimostrativi: gli Scout veri si gestiscono su dashboard.keipaddock.com.'),
      st.esito ? h('div', { class: 'esito', role: 'status', stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, st.esito, st.ultimo ? pdf(c, st.ultimo) : null) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, st.errore) : null,
      h('nav', { class: 'kp-area', 'aria-label': 'Schede degli Scout' }, schede.map(([id, t]) => h('a', { href: '#/admin/scout', 'data-scheda-scout': id, 'aria-current': st.scheda === id ? 'page' : null,
        onClick: (e) => { e.preventDefault(); st.scheda = id; st.esito = ''; st.errore = ''; st.ultimo = null; c.ridisegna(); } }, t))),
      st.scheda === 'scout' ? elencoVista(c) : st.scheda === 'accordi' ? accordiVista(c) : condizioniVista(c));
  },
};
