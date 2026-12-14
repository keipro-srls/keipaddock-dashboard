// CONTRATTI-PRO-01 (Salvo, 13/12/2026) · Partner e Commerciale › Contratti Professionisti.
// Due schede: «Nuovo contratto» (anagrafica e solo campi a scelta: ruoli, piste affiliate, piano, decorrenza, maggiore età)
// e «Archivio» (stati bozza → inviato → firmato, PDF da scaricare). Stesso motore PDF e stessa fonte dati dei contratti
// Paddocker. Nessun invio automatico: il PDF lo scarica la Direzione, che poi segna «inviato»; «firmato» lo segna Salvo.
import { h, stato, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as K from '../../core/contratto-professionista.js';
import { pro as FC, listini as FL, reale } from '../../core/contratti-fonte.js';
import { scaricaPdf } from '../../core/contratto-pdf.js';
import { testa } from './_kp.js';

const ICONA = 'M7 3h7l5 5v13H7zM14 3v5h5M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 17c.5-2 1.6-3 3-3s2.5 1 3 3';
const VUOTO = () => ({ nome: '', codice_fiscale: '', indirizzo: '', contatto: '', telefono: '', ruoli: [], piste: [], piano: '', decorrenza: '', maggiorenne: false });
const st = { scheda: 'nuovo', q: VUOTO(), errori: {}, esito: '', errore: '', elenco: undefined, piste: undefined, lancio: undefined, listino: undefined, invio: false, ultimo: null };
const STATO_K = { bozza: ['dec', 'Bozza'], inviato: ['neu', 'Inviato'], firmato: ['ok', 'Firmato'] };

function carica(c) {
  const s = c.sessione, leggi = (k, f) => { if (st[k] !== undefined) return; st[k] = null;
    f(s).then(r => { st[k] = r; c.ridisegna(); }, e => { st[k] = false; st.errore = e.message; c.ridisegna(); }); };
  leggi('elenco', FC.elenco); leggi('piste', FC.piste); leggi('lancio', FC.lancio); leggi('listino', (s) => FL.attuale(s, 'professionista'));
}
const ricarica = (c) => { st.elenco = undefined; st.lancio = undefined; st.listino = undefined; carica(c); };
/** LISTINI-01: chiamata da Listini dopo un salvataggio, perché il generatore usi subito la versione nuova. */
export const dimenticaListino = () => { st.listino = undefined; st.lancio = undefined; };

// ───────── PDF (A4, stesso impaginato dei contratti Paddocker), con il listino della versione del contratto
const nomeFile = (k) => (k.codice + ' Contratto Professionista ' + ((k.dati && k.dati.nome) || '')).normalize('NFC')
  .replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
export function documento(k) {
  return K.componi({ dati: k.dati, piste: k.piste_nomi, codice: k.codice, stato: k.stato, data: k.decorrenza, listino: k.listino, versione: k.listino_versione });
}
const pdf = (c, k) => h('button', { class: 'btn', type: 'button', 'data-pdf': k.codice,
  onClick: async (e) => { const b = e.currentTarget; b.setAttribute('aria-busy', 'true'); b.textContent = 'Preparo il PDF…';
    try { await scaricaPdf(documento(k), nomeFile(k)); st.errore = ''; } catch (x) { st.errore = 'PDF non creato: ' + x.message; }
    c.ridisegna(); } }, 'Scarica PDF');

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

function questionario(c) {
  if (!puoAdmin(c.sessione, 'contratti.genera')) return h('p', { class: 'testo2' }, 'Generano i contratti la Direzione e l\'Amministratore.');
  if (!st.piste || !st.lancio || !st.listino) return h('p', { class: 'testo2', role: 'status' }, st.piste === false || st.lancio === false || st.listino === false ? 'Dati non letti dal database. Ricarica la pagina.' : 'Carico piste, listino e contatore del piano lancio…');
  const L = st.lancio, lancioChiuso = !L.aperto, LV = st.listino.valori;
  if (lancioChiuso && st.q.piano === 'lancio') st.q.piano = '';
  const invia = async () => {
    const r = K.controlla(st.q, { piste: st.piste.map(p => p.id), lancioFirmati: L.firmati, listino: LV });
    st.errori = { ...r.errori };
    if (!r.ok) { st.esito = ''; c.ridisegna(); setTimeout(() => document.querySelector('[aria-invalid="true"], [data-err]')?.focus(), 0); return; }
    st.invio = true; c.ridisegna();
    const e = await FC.crea(c.sessione, r.dati);
    st.invio = false;
    if (e && e.ok) { st.ultimo = e.contratto; st.esito = 'Bozza generata: ' + e.contratto.codice; st.errore = ''; st.q = VUOTO(); st.errori = {}; ricarica(c); }
    else st.errore = 'Non generato: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
  };
  const sez = (t, ...x) => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, t), ...x);
  const griglia = (...x) => h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px' }, ...x);
  const r = st.q.piano ? K.riepilogo(st.q.piano, LV) : null;
  return h('form', { 'data-questionario-pro': '1', novalidate: true, stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px', onSubmit: (e) => { e.preventDefault(); invia(); } },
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
              onChange: () => { st.q.piano = p.id; delete st.errori.piano; c.ridisegna(); } }),
            h('span', null, h('b', null, p.nome), ' · ' + K.euro(p.importo) + ' + IVA/' + p.periodo)); })),
      h('p', { 'data-lancio': L.firmati + '/' + L.limite, class: lancioChiuso ? 'avviso' : 'piccolo', stile: 'margin:0' },
        'Piano lancio: ' + L.firmati + ' di ' + L.limite + ' contratti lancio firmati' + (lancioChiuso ? ' · esaurito, non si sceglie più' : ' · restano ' + (L.limite - L.firmati))),
      errore('piano'),
      r ? h('p', { 'data-riepilogo': '1', stile: 'margin:0;font-weight:600' }, K.euro(r.importo) + ' + IVA ' + r.aliquota + '% (' + K.euro(r.iva) + ') = ' + K.euro(r.totale) + ' anticipati per ' + r.periodo) : null,
      h('p', { class: 'piccolo', stile: 'margin:0' }, 'I prezzi vengono da ', h('a', { href: '#/admin/listini', 'data-vai-listino': 'professionista' }, 'Listini › Professionisti'), ': si cambiano solo lì.')),
    sez('5 · Decorrenza',
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px;max-width:240px' }, h('span', null, 'Data di decorrenza'),
        h('input', { type: 'date', value: st.q.decorrenza, 'data-campo': 'decorrenza', 'aria-invalid': st.errori.decorrenza ? 'true' : null,
          onInput: (e) => { st.q.decorrenza = e.target.value; delete st.errori.decorrenza; } }), errore('decorrenza'))),
    sez('6 · Maggiore età',
      h('label', { stile: 'display:flex;gap:8px;align-items:center' },
        h('input', { type: 'checkbox', 'data-campo': 'maggiorenne', checked: st.q.maggiorenne ? true : null, 'aria-invalid': st.errori.maggiorenne ? 'true' : null,
          onChange: (e) => { st.q.maggiorenne = e.target.checked; delete st.errori.maggiorenne; } }), 'Il professionista conferma di essere maggiorenne (obbligatorio)'),
      errore('maggiorenne')),
    h('p', { class: 'piccolo', stile: 'margin:0' }, 'Durata, rinnovo, recesso, privacy e foro restano «' + K.DA_VALIDARE + '» nel PDF finché la Direzione non li valida con il legale.'),
    h('div', null, h('button', { class: 'btn pieno', type: 'submit', 'data-genera': '1', disabled: st.invio || !st.piste.length ? true : null }, st.invio ? 'Genero…' : 'Genera la bozza')));
}

// ───────── Archivio
function azioni(c, k) {
  const s = c.sessione, out = [pdf(c, k)];
  const cambia = (stt, opz) => conferma(opz).then(async r => {
    if (!r) return;
    const e = await FC.stato(s, k.id, stt, r.motivo);
    st.esito = e && e.ok ? k.codice + ': ' + K.STATI[e.contratto.stato].toLowerCase() : ''; st.errore = e && e.ok ? '' : 'Non salvato: ' + ((e && e.motivo) || 'errore');
    ricarica(c); c.ridisegna();
  });
  if (k.stato === 'bozza' && puoAdmin(s, 'contratti.genera')) out.push(h('button', { class: 'btn', type: 'button', 'data-inviato': k.codice,
    onClick: () => cambia('inviato', { titolo: 'Segnare ' + k.codice + ' come inviato?', etichetta: 'Segna inviato', azione: 'segnare che il PDF è stato consegnato al professionista',
      perimetro: k.dati.nome, conseguenze: ['Nessun invio da qui: serve solo a ricordare che il PDF è partito.'], responsabilita: 'Direzione' }) }, 'Segna inviato'));
  if (k.stato === 'inviato' && puoAdmin(s, 'contratti.approva')) out.push(h('button', { class: 'btn pieno', type: 'button', 'data-firmato': k.codice,
    onClick: () => cambia('firmato', { titolo: 'Segnare ' + k.codice + ' come firmato?', etichetta: 'Segna firmato', azione: 'registrare la firma del contratto', perimetro: k.dati.nome,
      conseguenze: ['Il contratto diventa definitivo' + (k.piano === 'lancio' ? ' e occupa un posto del piano lancio.' : '.')], responsabilita: 'Salvo · Direzione' }) }, 'Segna firmato'));
  if (k.stato === 'inviato' && puoAdmin(s, 'contratti.genera')) out.push(h('button', { class: 'btn', type: 'button', 'data-ritira': k.codice,
    onClick: () => cambia('bozza', { titolo: 'Riportare ' + k.codice + ' a bozza?', etichetta: 'Riporta a bozza', azione: 'annullare il segno di invio', perimetro: k.dati.nome,
      conseguenze: ['Il PDF riprende la filigrana BOZZA.'], responsabilita: 'Direzione', campoMotivo: 'Motivo' }) }, 'Riporta a bozza'));
  return out;
}
function scheda(c, k) {
  const [sk, sp] = STATO_K[k.stato] || ['neu', k.stato], r = K.riepilogo(k.piano, k.listino || undefined);
  return h('article', { class: 'kp-scheda', 'data-contratto-pro': k.codice, stile: 'display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' }, h('b', { stile: 'font-size:16px' }, k.codice), stato(sk, sp)),
    h('span', null, k.dati.nome + ' · ' + k.ruoli.map(K.nomeRuolo).join(', ')),
    h('span', { class: 'testo2' }, K.nomePiano(k.piano) + ' · ' + K.euro(Number(k.importo)) + ' + IVA/' + (r ? r.periodo : '') + ' · decorrenza ' + K.dataIt(k.decorrenza) + (k.listino_versione ? ' · listino v' + k.listino_versione : '')),
    h('span', { class: 'piccolo' }, (k.piste_nomi || []).map(p => p.nome).join(' · ')),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioni(c, k)));
}
function archivio(c) {
  const l = st.elenco;
  if (l === null || l === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico l\'archivio…');
  if (l === false) return h('p', { class: 'nota-ruolo' }, 'Archivio non letto dal database.');
  return h('div', { stile: 'display:flex;flex-direction:column;gap:10px;max-width:900px', 'data-archivio-pro': '1' },
    l.length ? l.map(k => scheda(c, k)) : h('p', { class: 'kp-vuoto' }, 'Nessun contratto.'));
}

export default {
  id: 'contratti-professionisti', titolo: 'Contratti Professionisti', icona: ICONA, gruppo: 'Persone',
  render(c) {
    carica(c);
    const schede = [['nuovo', 'Nuovo contratto'], ['archivio', 'Archivio' + (st.elenco ? ' · ' + st.elenco.length : '')]];
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px' },
      testa('Partner e Commerciale', 'Contratti Professionisti', 'Contratto Professionista KeiPaddock per coach, meccanici, telemetristi e preparatori: regole e prezzi uguali per tutti, nel questionario solo anagrafica e scelte. Il PDF si scarica e si firma in Direzione.'),
      reale() ? null : h('p', { class: 'piccolo' }, 'Dati dimostrativi: i contratti veri si generano su dashboard.keipaddock.com.'),
      st.esito ? h('div', { class: 'esito', role: 'status', stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, st.esito, st.ultimo ? pdf(c, st.ultimo) : null) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, st.errore) : null,
      h('nav', { class: 'kp-area', 'aria-label': 'Schede dei contratti professionisti' }, schede.map(([id, t]) => h('a', { href: '#/admin/contratti-professionisti', 'data-scheda': id, 'aria-current': st.scheda === id ? 'page' : null,
        onClick: (e) => { e.preventDefault(); st.scheda = id; st.esito = ''; st.errore = ''; c.ridisegna(); } }, t))),
      st.scheda === 'nuovo' ? questionario(c) : archivio(c));
  },
};
