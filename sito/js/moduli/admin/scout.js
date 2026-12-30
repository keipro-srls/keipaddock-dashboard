// SCOUT-01 (Salvo, 14/12/2026 07:19: «crea una sezione scout su dashboard e admin come per le piste e professionisti»).
// Partner e Commerciale › Scout: chi segnala piste e clienti a KeiPRO con l'Accordo Scout (GRA-SCOUT-01, KP-ACC-2026 Rev. 0).
// CONTRATTI-ALLINEATI-01 (Salvo 14/12): lavora come Contratti Paddocker. Quattro schede: «Nuovo accordo» / «Nuova revisione»
// (Scout dall'elenco, commissioni da Listini › Scout e termini dalle condizioni, tutti modificabili per l'accordo), «Archivio»
// (Bozza → Approvato da Salvo → Per la firma, filtro per Scout, PDF), «Scout» (anagrafica con Codice Scout e stati) e
// «Condizioni del testo» (termini standard, foro e punti aperti, in versioni: le cambia solo la Direzione).
// Nessun invio e nessuna firma elettronica: il PDF si scarica e si firma in Direzione.
import { h, stato, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as A from '../../core/accordo-scout.js';
import * as FS from '../../core/scout-fonte.js';
import { pdfBlob } from '../../core/contratto-pdf.js';
import { testa } from './_kp.js';

const ICONA = 'M11 4a7 7 0 1 0 4.9 12L20 20M8 11h6M11 8v6';
const VUOTO = () => ({ nome: '', forma: '', piva: '', cf: '', sede: '', rappresentante: '', carica: '', pec: '', email: '', telefono: '', zona: '', iban: '', inizio_prova: '' });
const NUOVO = () => ({ scout: '', comm: null, termini: null });
const st = { scheda: 'nuovo', q: NUOVO(), modifica: null, filtro: '', erroriAcc: {}, invio: false, elenco: undefined, arrivi: undefined, ricordo: undefined, manager: undefined, account: {}, daAccount: '', accordi: undefined, cond: undefined, form: null, errori: {}, esito: '', errore: '', ultimo: null, bozzaCond: null };
const STATO_A = { Bozza: ['dec', 'Bozza'], Approvato: ['ok', 'Approvato da Salvo'], 'Per la firma': ['ok', 'Per la firma'] };
const STATO_S = { 'In prova': ['dec', 'In prova'], Attivo: ['ok', 'Attivo'], Sospeso: ['ko', 'Sospeso'], Cessato: ['neu', 'Cessato'] };
const box = 'display:flex;flex-direction:column;gap:6px;padding:14px 16px;border-radius:14px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)';

function carica(c) {
  const s = c.sessione;
  if (st.elenco === undefined) { st.elenco = null; FS.elenco(s).then(r => { st.elenco = r || []; c.ridisegna(); }, e => { st.elenco = false; st.errore = e.message; c.ridisegna(); }); }
  if (st.ricordo === undefined) { st.ricordo = null; FS.ricordo(s).then(r => { st.ricordo = r || {}; c.ridisegna(); }, () => { st.ricordo = false; c.ridisegna(); }); }
  if (st.manager === undefined) { st.manager = null; FS.manager(s).then(r => { st.manager = r || {}; c.ridisegna(); }, () => { st.manager = false; c.ridisegna(); }); }
  if (st.arrivi === undefined) { st.arrivi = null; FS.arrivi(s).then(r => { st.arrivi = r || {}; c.ridisegna(); }, () => { st.arrivi = false; c.ridisegna(); }); }
  if (st.accordi === undefined) { st.accordi = null; FS.accordi(s).then(r => { st.accordi = r || []; c.ridisegna(); }, e => { st.accordi = false; st.errore = e.message; c.ridisegna(); }); }
  if (st.cond === undefined) { st.cond = null; FS.condizioni(s).then(r => { st.cond = r; c.ridisegna(); }, e => { st.cond = false; st.errore = e.message; c.ridisegna(); }); }
}
const ricarica = (c) => { st.elenco = undefined; st.arrivi = undefined; st.ricordo = undefined; st.manager = undefined; st.accordi = undefined; st.cond = undefined; carica(c); c.ridisegna(); };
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
    // MANAGER-SCOUT-01: dall'account scelto si crea lo Scout e, se la casella resta spuntata, si accende anche il suo Manager
    if (r && r.ok && !f.id && f.account && f.accendi) { const m = await FS.accendiManager(c.sessione, r.scout.id, f.account.email);
      st.form = null; st.errori = {}; st.scheda = 'scout'; const nato = '«' + chk.dati.nome + '»: creato con il Codice Scout ' + r.scout.codice_scout;
      if (m && m.ok) return esito(c, m, nato + ', Manager acceso per ' + f.account.email);
      esito(c, r, nato); st.errore = 'Manager non acceso: ' + ((m && m.motivo) || 'errore') + '. Riprova dalla sua scheda.'; c.ridisegna(); return; }
    if (r && r.ok) { st.form = null; st.errori = {}; if (!f.id && st.scheda === 'nuovo' && !st.modifica) st.q.scout = r.scout.id;
      esito(c, r, '«' + chk.dati.nome + '»: ' + (f.id ? 'scheda aggiornata' : 'creato con il Codice Scout ' + r.scout.codice_scout)); }
    else { st.errore = 'Non salvato: ' + ((r && r.motivo) || 'errore'); c.ridisegna(); }
  };
  return h('section', { 'data-modulo-scout': f.id || 'nuovo', stile: box + ';gap:10px;max-width:900px' },
    h('h2', { stile: 'font-size:20px;margin:0' }, f.id ? 'Scheda di ' + q.nome : 'Nuovo Scout'),
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Sono i dati della tabella delle variabili dell\'Accordo Scout. Si può salvare anche a metà: quel che manca resta tra parentesi nel PDF e l\'accordo non si approva. Il Codice Scout lo assegna KeiPRO.'),
    f.id ? null : scegliAccount(c, f),
    campo('nome', 'Nome e cognome o ragione sociale', 'text', { maxlength: 160, required: true }),
    h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Forma'),
      h('select', { 'data-campo-scout': 'forma', onChange: (e) => { q.forma = e.target.value; c.ridisegna(); } }, h('option', { value: '' }, 'Scegli'),
        Object.entries(A.FORME).map(([k, t]) => h('option', { value: k, selected: q.forma === k ? true : null }, t))),
      st.errori.forma ? h('span', { class: 'nota-ruolo', role: 'alert' }, st.errori.forma) : null),
    // Salvo 14/12: serve l'indirizzo completo, non solo il comune
    campo('sede', q.forma === 'societa' ? 'Indirizzo della sede legale' : 'Indirizzo di residenza', 'text', { maxlength: 160, placeholder: 'Via e numero civico, CAP, comune (provincia)' }),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px' },
      q.forma === 'persona' ? null : campo('piva', 'Partita IVA', 'text', { inputmode: 'numeric' }), campo('cf', 'Codice fiscale'),
      ...(q.forma === 'societa' ? [campo('rappresentante', 'Legale rappresentante'), campo('carica', 'Carica')] : []),
      campo('pec', 'PEC', 'email'), campo('email', 'Email', 'email'), campo('telefono', 'Telefono', 'tel'),
      campo('zona', 'Zona di lavoro indicativa'), campo('iban', 'IBAN per le commissioni'), campo('inizio_prova', 'Inizio del periodo di prova', 'date')),
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn', type: 'button', onClick: () => { st.form = null; st.errori = {}; c.ridisegna(); } }, 'Annulla'),
      h('button', { class: 'btn pieno', type: 'button', 'data-salva-scout': '1', onClick: salva }, f.id ? 'Salva la scheda' : 'Crea lo Scout')));
}

// ───────── MANAGER-SCOUT-01 (Salvo, 30/12/2026: «tutte queste funzioni le devo poter fare io»): account e Manager dello Scout
/** Cerca un account per email o nome. chi: dove tenere testo e risultati; scegli(a): che cosa fare con l'account scelto. */
function cercaAccount(c, chi, scegli, etichetta) {
  const k = st.account[chi] || (st.account[chi] = { t: '', l: undefined });
  const cerca = async () => { if (k.t.trim().length < 3) { k.l = []; k.nota = 'Scrivi almeno 3 lettere.'; return c.ridisegna(); }
    k.nota = ''; k.l = null; c.ridisegna(); try { k.l = await FS.cercaAccount(c.sessione, k.t.trim()); if (!k.l.length) k.nota = 'Nessun account trovato.'; } catch (e) { k.l = []; k.nota = 'Ricerca non riuscita: ' + e.message; } c.ridisegna(); };
  return h('div', { 'data-cerca-account': chi, stile: 'display:flex;flex-direction:column;gap:8px' },
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end' },
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px;flex:1 1 240px' }, h('span', null, etichetta),
        h('input', { type: 'search', value: k.t, autocomplete: 'off', onInput: e => { k.t = e.target.value; }, onKeydown: e => { if (e.key === 'Enter') { e.preventDefault(); cerca(); } } })),
      h('button', { class: 'btn', type: 'button', 'data-cerca': '', onClick: cerca }, 'Cerca')),
    k.l === null ? h('span', { class: 'testo2', role: 'status' }, 'Cerco…') : null, k.nota ? h('span', { class: 'testo2', role: 'status' }, k.nota) : null,
    (k.l || []).map(a => h('div', { 'data-account': a.email, stile: 'display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px' },
      h('span', null, h('b', null, a.nome || 'Senza nome'), h('br'), h('small', { class: 'testo2' }, [a.email, a.citta, a.confermata ? null : 'email non confermata', a.scout ? 'già Scout ' + a.scout : null].filter(Boolean).join(' · '))),
      a.scout && a.scout !== chi ? null : h('button', { class: 'btn', type: 'button', 'data-scegli-account': a.email, onClick: () => { delete st.account[chi]; scegli(a); } }, 'Scegli'))));
}
const usaAccount = (f, a) => { f.account = a; f.accendi = true; for (const [k, v] of [['nome', a.nome], ['email', a.email], ['telefono', a.telefono]]) if (!f.q[k] && v) f.q[k] = v; };
function scegliAccount(c, f) {
  return h('fieldset', { 'data-account-scout': '', stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, 'Ha già un account?'),
    f.account ? [h('div', { stile: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, h('span', null, h('b', null, f.account.nome || 'Account'), ' · ' + f.account.email),
        h('button', { class: 'btn', type: 'button', onClick: () => { f.account = null; c.ridisegna(); } }, 'Cambia')),
      h('label', { stile: 'display:flex;gap:8px;align-items:center' }, h('input', { type: 'checkbox', 'data-accendi-subito': '', checked: f.accendi ? true : null, onChange: e => { f.accendi = e.target.checked; } }), h('span', null, 'Accendi subito il suo Manager'))]
      : cercaAccount(c, 'nuovo', a => { usaAccount(f, a); c.ridisegna(); }, 'Email o nome (facoltativo)'));
}
const MANAGER_SCOUT = 'https://manager.keipaddock.com/#/area/tutti/scout/';
function managerScout(c, x) {
  const titolo = h('b', null, 'Il suo Manager'), box_ = (...y) => h('div', { 'data-manager-scout': x.codice_scout, stile: 'display:flex;flex-direction:column;gap:8px;margin:4px 0;padding:12px;border:1px solid var(--line);border-radius:12px' }, ...y);
  if (st.manager === null || st.manager === undefined) return box_(titolo, h('span', { class: 'testo2', role: 'status' }, 'Carico…'));
  if (st.manager === false) return box_(titolo, h('span', { class: 'testo2' }, 'Stato non letto dal database.'));
  const m = st.manager[x.codice_scout] || {}, puo = puoAdmin(c.sessione, 'scout.gestisci'), chiuso = x.stato === 'Cessato', acceso = m.acceso && !chiuso, apri = st.apriManager === x.codice_scout;
  const accendi = async (a) => { const r = await FS.accendiManager(c.sessione, x.id, a.email); if (r && r.ok) st.apriManager = null;
    esito(c, r, '«' + x.dati.nome + '»: Manager acceso per ' + a.email + (r && r.account === false ? '. Entrerà appena si registra e conferma l\'email' : '')); };
  const spegni = () => conferma({ titolo: 'Spegnere il Manager di «' + x.dati.nome + '»?', etichetta: 'Spegni', azione: x.codice_scout + ' · ' + (m.email || ''), perimetro: 'Solo il Manager dello Scout: le altre app dell\'account restano',
    conseguenze: ['Non vede più link, piste e commissioni.', 'I dati restano e tornano quando lo riaccendi.'], responsabilita: 'Direzione' }).then(async r => { if (r) esito(c, await FS.spegniManager(c.sessione, x.id), '«' + x.dati.nome + '»: Manager spento'); });
  return box_(h('div', { stile: 'display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap' }, titolo, acceso ? stato('ok', 'Acceso') : stato('neu', 'Spento')),
    m.email ? h('span', { class: 'testo2' }, (m.nome ? m.nome + ' · ' : '') + m.email + (m.account ? (m.ultimo_accesso ? ' · ultimo accesso ' + A.dataIt(m.ultimo_accesso) : '') : ' · in attesa che si registri')) : h('span', { class: 'testo2' }, chiuso ? 'Lo Scout è cessato.' : 'Nessun account collegato.'),
    puo && !chiuso ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      acceso ? h('button', { class: 'btn', type: 'button', 'data-spegni-manager': '', onClick: spegni }, 'Spegni')
        : m.email ? h('button', { class: 'btn pieno', type: 'button', 'data-accendi-manager': '', onClick: () => accendi(m) }, 'Riaccendi') : null,
      apri ? null : h('button', { class: acceso || m.email ? 'btn' : 'btn pieno', type: 'button', 'data-apri-manager': '', onClick: () => { st.apriManager = x.codice_scout; st.account[x.codice_scout] = { t: m.email || x.dati.email || '', l: undefined }; c.ridisegna(); } }, m.email ? 'Cambia account' : 'Accendi'),
      h('a', { class: 'btn', href: MANAGER_SCOUT + x.id, target: '_blank', rel: 'noopener' }, 'Vedi come lo vede')) : null,
    apri && puo && !chiuso ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' }, cercaAccount(c, x.codice_scout, accendi, 'Cerca il suo account per email o nome'),
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'btn', type: 'button', 'data-accendi-email': '', onClick: () => accendi({ email: (st.account[x.codice_scout] || {}).t || '' }) }, 'Non è ancora registrato: accendi per questa email'),
        h('button', { class: 'btn', type: 'button', onClick: () => { st.apriManager = null; c.ridisegna(); } }, 'Annulla'))) : null);
}
/** #/admin/scout/account/<email>: dalla scheda account (Account e prodotti). Già Scout: la sua scheda; altrimenti «Nuovo Scout» con i suoi dati. */
function daAccount(c) {
  const m = /^#\/?admin\/scout\/account\/([^/?]+)/.exec(location.hash); if (!m) { st.daAccount = ''; return; }
  let email; try { email = decodeURIComponent(m[1]).trim().toLowerCase(); } catch (e) { return; }
  if (st.daAccount === email || !st.elenco || st.manager === null || st.manager === undefined) return;
  st.daAccount = email; st.scheda = 'scout'; st.form = null;
  const cod = Object.entries(st.manager || {}).find(([, x]) => x.email === email), x = st.elenco.find(y => (cod && y.codice_scout === cod[0])) || st.elenco.find(y => (y.dati.email || '').toLowerCase() === email);
  if (x) { st.evidenzia = x.codice_scout; if (!(st.manager[x.codice_scout] || {}).acceso) { st.apriManager = x.codice_scout; st.account[x.codice_scout] = { t: email, l: undefined }; } return; }
  st.form = { id: null, q: VUOTO() }; st.errori = {};
  FS.cercaAccount(c.sessione, email).then(l => { const a = l.find(y => y.email === email); if (a && st.form && !st.form.id) { usaAccount(st.form, a); c.ridisegna(); } }, () => {});
}

// ───────── Elenco degli Scout
function azioniScout(c, x) {
  const s = c.sessione, out = [];
  const passa = (nuovo, opz) => conferma(opz).then(async r => { if (!r) return; esito(c, await FS.cambiaStato(s, x.id, nuovo, r.motivo), '«' + x.dati.nome + '»: ' + nuovo.toLowerCase()); });
  out.push(h('button', { class: 'btn', type: 'button', 'data-modifica-scout': x.codice_scout, onClick: () => { st.form = { id: x.id, q: { ...VUOTO(), ...x.dati } }; st.errori = {}; st.esito = ''; c.ridisegna(); } }, 'Modifica'));
  out.push(h('button', { class: 'btn pieno', type: 'button', 'data-genera-accordo': x.codice_scout, onClick: () => {
    st.scheda = 'nuovo'; st.modifica = null; st.q = { ...NUOVO(), scout: x.id }; st.erroriAcc = {}; st.esito = ''; c.ridisegna();
  } }, 'Nuovo accordo'));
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
/** SCOUT-ARRIVI-01 (Salvo, 29/12/2026: «come vediamo lui quante persone manda?»): totali dal link personale. Se la lettura manca si dice, mai zero. */
function arriviScout(x) {
  const a = st.arrivi && st.arrivi[x.codice_scout], riga = (n, uno, tanti, sotto) => h('div', { stile: 'display:flex;flex-direction:column' }, h('b', { stile: 'font-size:22px' }, n.toLocaleString('it-IT')), h('span', null, n === 1 ? uno : tanti), h('small', { class: 'testo2' }, sotto));
  return h('div', { 'data-arrivi': x.codice_scout, stile: 'display:flex;flex-direction:column;gap:6px;margin:4px 0' }, h('b', null, 'Arrivati dal suo link'),
    st.arrivi === null ? h('span', { class: 'testo2', role: 'status' }, 'Carico…') : !a ? h('span', { class: 'testo2' }, 'Numeri non letti dal database.')
      : h('div', { stile: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:560px' }, riga(a.visite, 'visita', 'visite', a.visite_30 + ' in 30 giorni'),
        riga(a.registrazioni, 'registrato', 'registrati', a.registrazioni_30 + ' in 30 giorni'), riga(a.abbonati, 'abbonato', 'abbonati', 'oggi')));
}
/** SCOUT-120: gli abbonamenti riconosciuti entro i giorni del ricordo. Solo per gli Scout che ce l'hanno; se la lettura manca lo si dice. */
function ricordoScout(x) {
  if (st.ricordo === false) return h('span', { class: 'testo2', 'data-ricordo': x.codice_scout }, 'Abbonamenti riconosciuti: numeri non letti dal database.');
  const r = st.ricordo && st.ricordo[x.codice_scout]; if (!r) return null;
  return h('div', { 'data-ricordo': x.codice_scout, stile: 'display:flex;flex-direction:column;gap:2px;margin:4px 0' }, h('b', null, 'Abbonamenti riconosciuti entro ' + r.giorni + ' giorni dal link'),
    h('span', null, [['Pro', r.pro], ['Rental', r.rental], ['Engine', r.engine], ['Factory', r.factory]].map(([n, v]) => n + ' ' + v).join(' · ')),
    h('small', { class: 'testo2' }, 'Account collegati: ' + r.collegati + (r.gia_clienti ? ' · già clienti prima del link: ' + r.gia_clienti : '') + '. Engine e Factory contano solo se il titolare era collegato quando li hai attivati.'));
}
function schedaScout(c, x) {
  const d = x.dati, acc = (st.accordi || []).filter(a => a.scout_id === x.id);
  return h('article', { class: 'kp-scheda', 'data-scout': x.codice_scout, stile: box },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' },
      h('b', { stile: 'font-size:17px' }, x.codice_scout + ' · ' + d.nome), stato(...(STATO_S[x.stato] || ['neu', x.stato]))),
    h('span', { class: 'testo2' }, [A.FORME[d.forma], d.zona, d.inizio_prova ? 'prova dal ' + A.dataIt(d.inizio_prova) : null].filter(Boolean).join(' · ')),
    h('span', { class: 'testo2' }, [d.telefono, d.email, d.pec].filter(Boolean).join(' · ') || 'Nessun contatto'),
    // SCOUT-LINK-01: codice e link personale, da copiare per lo Scout
    h('span', { 'data-link-scout': A.linkScout(x.codice_scout) }, 'Link personale: ',
      h('a', { href: A.linkScout(x.codice_scout), target: '_blank', rel: 'noopener' }, A.linkScout(x.codice_scout)), ' ',
      h('button', { class: 'btn', type: 'button', 'data-copia-link': x.codice_scout, onClick: (e) => { const b = e.currentTarget;
        navigator.clipboard.writeText(A.linkScout(x.codice_scout)).then(() => { b.textContent = 'Copiato'; }, () => { b.textContent = 'Copia non riuscita'; }); } }, 'Copia')),
    managerScout(c, x), arriviScout(x), ricordoScout(x),
    x.motivo ? h('span', { class: 'testo2' }, 'Motivo: ' + x.motivo) : null,
    (x.mancanti || []).length ? h('span', { class: 'piccolo', 'data-mancanti': '1' }, 'Per approvare l\'accordo mancano: ' + x.mancanti.join(', ')) : null,
    acc.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:4px' }, acc.map(k => h('div', { stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
      h('span', null, k.codice + ' · Rev. ' + k.revisione), stato(...(STATO_A[k.stato] || ['neu', k.stato])), pdf(c, k)))) : null,
    puoAdmin(c.sessione, 'scout.gestisci') ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioniScout(c, x)) : null);
}
function elencoVista(c) {
  const l = st.elenco && st.evidenzia ? st.elenco.filter(x => x.codice_scout === st.evidenzia) : st.elenco;
  if (st.form) return modulo(c);
  if (l === null || l === undefined) return h('p', { class: 'testo2', role: 'status' }, 'Carico gli Scout…');
  if (l === false) return h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database.');
  const gruppo = (t, xs) => h('section', { 'data-gruppo-scout': t, stile: 'display:flex;flex-direction:column;gap:10px' },
    h('h2', { stile: 'font-size:20px;margin:8px 0 0' }, t + ' · ' + xs.length), xs.length ? xs.map(x => schedaScout(c, x)) : h('p', { class: 'testo2' }, 'Nessuno.'));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px;max-width:900px' },
    puoAdmin(c.sessione, 'scout.gestisci') ? h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-nuovo-scout': '1', onClick: () => { st.form = { id: null, q: VUOTO() }; st.errori = {}; st.esito = ''; c.ridisegna(); } }, 'Nuovo Scout')) : null,
    st.evidenzia ? h('div', null, h('button', { class: 'btn', type: 'button', 'data-tutti-scout': '', onClick: () => { st.evidenzia = null; c.ridisegna(); } }, 'Vedi tutti gli Scout')) : null,
    gruppo('In prova', l.filter(x => x.stato === 'In prova')), gruppo('Attivi', l.filter(x => x.stato === 'Attivo')),
    gruppo('Sospesi e cessati', l.filter(x => x.stato === 'Sospeso' || x.stato === 'Cessato')));
}

// ───────── Accordi
function azioniAccordo(c, k) {
  const s = c.sessione, out = [pdf(c, k)], nome = (k.scout || {}).nome || '';
  const cambia = (nuovo, opz) => conferma(opz).then(async r => { if (!r) return; esito(c, await FS.statoAccordo(s, k.id, nuovo, r.motivo), k.codice + ': ' + A.STATI_ACCORDO[nuovo].toLowerCase()); });
  if (k.stato === 'Bozza' && puoAdmin(s, 'scout.gestisci')) out.push(h('button', { class: 'btn', type: 'button', 'data-aggiorna-accordo': k.codice, onClick: () => {
    st.scheda = 'nuovo'; st.modifica = k.id; st.erroriAcc = {}; st.esito = '';
    st.q = { scout: k.scout_id, comm: { ...((k.condizioni && k.condizioni.commissioni) || {}) }, termini: { ...((k.condizioni && k.condizioni.termini) || {}) } };
    c.ridisegna(); } }, 'Nuova revisione'));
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
  const f = st.filtro, vis = l.filter(k => !f || k.scout_id === f);
  return h('div', { stile: 'display:flex;flex-direction:column;gap:10px;max-width:900px', 'data-archivio-scout': '1' },
    h('label', { stile: 'display:flex;gap:8px;align-items:center;align-self:flex-start' }, h('span', null, 'Scout'),
      h('select', { 'data-filtro': '1', onChange: (e) => { st.filtro = e.target.value; c.ridisegna(); } }, h('option', { value: '' }, 'Tutti'),
        (st.elenco || []).map(x => h('option', { value: x.id, selected: f === x.id ? true : null }, x.codice_scout + ' · ' + x.dati.nome)))),
    vis.length ? vis.map(k => h('article', { class: 'kp-scheda', 'data-accordo': k.codice, stile: box },
      h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' },
        h('b', { stile: 'font-size:16px' }, k.codice + ' · Rev. ' + k.revisione), stato(...(STATO_A[k.stato] || ['neu', k.stato]))),
      h('span', null, ((k.scout || {}).codice_scout || '') + ' · ' + ((k.dati || {}).nome || '') + ((k.scout || {}).rimosso ? ' (rimosso)' : '')),
      h('span', { class: 'piccolo' }, 'Revisione del ' + A.dataIt(k.data_revisione) + ' · condizioni v' + k.condizioni_versione + (k.condizioni_complete ? '' : ' (incomplete: solo bozza)')
        + ((k.mancanti || []).length ? ' · mancano: ' + k.mancanti.join(', ') : '') + (k.termini ? ' · termini scritti per questo accordo' : '') + (k.commissioni ? ' · commissioni diverse dal listino' : '') + (k.keipro && k.keipro.rea && k.keipro.pec ? '' : ' · REA e PEC di KeiPRO da scrivere')),
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioniAccordo(c, k)))) : h('p', { class: 'kp-vuoto' }, 'Nessun accordo generato.'));
}

// ───────── Nuovo accordo (CONTRATTI-ALLINEATI-01: come il questionario di Contratti Paddocker)
// 1 · lo Scout dall'elenco · 2 · commissioni (da Listini › Scout, si cambiano per questo accordo) · 3 · termini tra parentesi (dalle
// Condizioni del testo, si cambiano per questo accordo). Bozza → Approvato da Salvo → Per la firma nell'Archivio.
function nuovoVista(c) {
  const s = c.sessione;
  if (!puoAdmin(s, 'scout.gestisci')) return h('p', { class: 'testo2' }, 'Generano gli accordi la Direzione e l\'Amministratore.');
  const cond = st.cond, l = st.elenco;
  if (!cond || !l) return h('p', { class: 'testo2', role: 'status' }, cond === false || l === false ? 'Dati non letti dal database. Ricarica la pagina.' : 'Carico Scout e condizioni…');
  const q = st.q, LC = { ...A.COMMISSIONI_BASE(), ...(cond.valori.commissioni || {}) }, LT = { ...cond.valori.termini };
  if (!q.comm) q.comm = { ...LC };
  if (!q.termini) q.termini = { ...LT };
  const vivi = l.filter(x => !x.rimosso), x = vivi.find(v => v.id === q.scout), err = st.erroriAcc;
  const sez = (t, ...y) => h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:10px;margin:0' }, h('legend', { stile: 'padding:0 6px;font-weight:600' }, t), ...y);
  const griglia = (...y) => h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px' }, ...y);
  const numero = (t) => { t = t.trim(); return t === '' ? null : Number(t.replace(',', '.')); };
  const commDiv = A.VOCI_COMMISSIONI.filter(([k]) => Number(q.comm[k]) !== Number(LC[k])).length;
  const termDiv = A.TERMINI.filter(([k]) => String(q.termini[k] ?? '') !== String(LT[k] ?? '')).length, termVuoti = A.TERMINI.filter(([k]) => q.termini[k] === null || q.termini[k] === undefined).length;
  const kp = cond.keipro || {};
  const invia = async () => {
    const e = {};
    if (!x) e.scout = 'Scegli lo Scout';
    const ec = A.erroreCommissioni(q.comm); if (ec) e.comm = ec;
    const et = A.erroreTermini(q.termini); if (et) e.termini = et;
    st.erroriAcc = e; if (Object.keys(e).length) { c.ridisegna(); return; }
    st.invio = true; c.ridisegna();
    const r = st.modifica ? await FS.aggiornaAccordo(s, st.modifica, q.comm, q.termini) : await FS.creaAccordo(s, q.scout, q.comm, q.termini);
    st.invio = false;
    if (!(r && r.ok)) { st.erroriAcc = { invio: (r && r.motivo) || 'Non generato' }; c.ridisegna(); return; }
    const testo = st.modifica ? 'Nuova revisione: ' + r.accordo.codice + ' · Rev. ' + r.accordo.revisione : r.accordo.codice + ': bozza dell\'Accordo Scout di «' + x.dati.nome + '»';
    st.modifica = null; st.q = NUOVO(); st.erroriAcc = {};
    esito(c, r, testo, r.accordo);
  };
  const avviso = (k) => (err[k] ? h('p', { class: 'nota-ruolo', role: 'alert', stile: 'margin:0' }, err[k]) : null);
  return h('div', { 'data-nuovo-accordo': '1', stile: 'display:flex;flex-direction:column;gap:14px;max-width:900px' },
    st.modifica ? h('p', { class: 'avviso' }, 'Stai preparando una nuova revisione di ' + ((st.accordi || []).find(k => k.id === st.modifica) || {}).codice + '. ',
      h('button', { class: 'btn', type: 'button', onClick: () => { st.modifica = null; st.q = NUOVO(); st.erroriAcc = {}; c.ridisegna(); } }, 'Annulla')) : null,
    sez('1 · Scout (scheda nell\'elenco)',
      h('div', { stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
        h('select', { 'data-scegli-scout': '1', disabled: st.modifica ? true : null, 'aria-invalid': err.scout ? 'true' : null,
          onChange: (e) => { q.scout = e.target.value; delete err.scout; c.ridisegna(); } },
          h('option', { value: '' }, 'Scegli…'), vivi.map(v => h('option', { value: v.id, selected: q.scout === v.id ? true : null }, v.codice_scout + ' · ' + v.dati.nome))),
        st.modifica ? null : h('button', { class: 'btn', type: 'button', 'data-nuovo-scout': '1', onClick: () => { st.form = { id: null, q: VUOTO() }; st.errori = {}; st.esito = ''; c.ridisegna(); } }, 'Nuovo Scout')),
      x ? h('span', { class: 'testo2' }, [A.FORME[x.dati.forma], x.dati.zona, x.stato].filter(Boolean).join(' · ')
        + ((x.mancanti || []).length ? ' · per approvare mancano: ' + x.mancanti.join(', ') : ' · scheda completa')) : null,
      avviso('scout')),
    sez('2 · Commissioni di questo accordo',
      h('p', { class: 'piccolo', stile: 'margin:0', 'data-commissioni-stato': '1' }, (commDiv ? commDiv + ' diverse da ' : 'Uguali a ') + 'Listini › Scout. Valgono solo per questo accordo.'),
      griglia(A.VOCI_COMMISSIONI.map(([k, et, u]) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
        h('span', { stile: 'display:flex;gap:6px;align-items:center' },
          h('input', { type: 'number', min: '0', step: 'any', value: q.comm[k] ?? '', 'data-commissione': k, stile: 'max-width:120px',
            onChange: (e) => { q.comm[k] = numero(e.target.value); delete err.comm; c.ridisegna(); } }), h('span', { class: 'piccolo' }, u)),
        Number(q.comm[k]) !== Number(LC[k]) ? h('span', { class: 'piccolo' }, 'Listino: ' + String(LC[k]).replace('.', ',') + ' ' + u) : null))),
      commDiv ? h('button', { class: 'btn', type: 'button', 'data-commissioni-listino': '1', stile: 'align-self:flex-start', onClick: () => { q.comm = { ...LC }; delete err.comm; c.ridisegna(); } }, 'Torna al listino') : null,
      avviso('comm')),
    sez('3 · Termini dell\'accordo',
      h('p', { class: 'piccolo', stile: 'margin:0', 'data-termini-stato': '1' }, (termDiv ? termDiv + ' cambiati per questo accordo' : 'Termini standard di «Condizioni del testo»')
        + (termVuoti ? ' · ' + termVuoti + ' ancora da decidere (restano tra parentesi e l\'accordo non si approva)' : '')),
      griglia(A.TERMINI.map(([k, dove, cosa, u, prop]) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, dove + ' · ' + cosa),
        h('span', { stile: 'display:flex;gap:6px;align-items:center' },
          h('input', { type: 'number', min: '1', step: '1', value: q.termini[k] ?? '', placeholder: prop, 'data-termine': k, stile: 'max-width:120px',
            onChange: (e) => { q.termini[k] = numero(e.target.value); delete err.termini; c.ridisegna(); } }), h('span', { class: 'piccolo' }, u))))),
      termDiv ? h('button', { class: 'btn', type: 'button', 'data-termini-standard': '1', stile: 'align-self:flex-start', onClick: () => { q.termini = { ...LT }; delete err.termini; c.ridisegna(); } }, 'Torna ai termini standard') : null,
      avviso('termini')),
    !cond.completo || !(kp.rea && kp.pec) ? h('p', { class: 'avviso', 'data-solo-bozze': '1' }, 'Condizioni del testo v' + cond.versione + (cond.completo ? '' : ' non complete') + (kp.rea && kp.pec ? '' : (cond.completo ? '' : ',') + ' REA e PEC di KeiPRO da scrivere')
      + ': l\'accordo nasce in Bozza con la filigrana e non si può approvare finché non sono chiusi.') : null,
    avviso('invio'),
    h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-conferma-accordo': '1', disabled: st.invio ? true : null, onClick: invia },
      st.invio ? 'Genero…' : st.modifica ? 'Genera la revisione' : 'Genera la bozza')));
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
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Versione ' + cond.versione + ' · ' + (cond.completo ? 'completa: gli accordi si possono approvare' : 'incompleta: si generano solo bozze') + '. Una versione nuova vale per le bozze e le revisioni successive.'),
    h('p', { class: 'testo2', stile: 'margin:0', 'data-prezzi-in-listini': '1' }, 'Le commissioni standard sono in ', h('a', { href: '#/admin/listini', 'data-vai-listino': 'scout' }, 'Listini › Scout'), ': si cambiano per ogni accordo quando lo generi.'),
    h('fieldset', { stile: 'border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:0' },
      h('legend', { stile: 'padding:0 6px;font-weight:600' }, 'Termini standard proposti nei nuovi accordi (si cambiano in ogni accordo)'),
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
    carica(c); daAccount(c);
    const schede = [['nuovo', st.modifica ? 'Nuova revisione' : 'Nuovo accordo'], ['accordi', 'Archivio' + (st.accordi ? ' · ' + st.accordi.length : '')],
      ['scout', 'Scout' + (st.elenco ? ' · ' + st.elenco.length : '')], ['condizioni', 'Condizioni del testo']];
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px' },
      testa('Scout', 'Scout e accordi', 'Chi segnala piste e clienti a KeiPRO con l\'Accordo Scout: commissioni sul netto incassato, standard da Listini e modificabili per ogni accordo. Qui la scheda di ogni Scout, gli accordi dal modello approvato e le condizioni. Il PDF si scarica e si firma in Direzione.'),
      FS.reale() ? null : h('p', { class: 'piccolo' }, 'Dati dimostrativi: gli Scout veri si gestiscono su dashboard.keipaddock.com.'),
      st.esito ? h('div', { class: 'esito', role: 'status', stile: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, st.esito, st.ultimo ? pdf(c, st.ultimo) : null) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, st.errore) : null,
      h('nav', { class: 'kp-area', 'aria-label': 'Schede degli Scout' }, schede.map(([id, t]) => h('a', { href: '#/admin/scout', 'data-scheda-scout': id, 'aria-current': st.scheda === id ? 'page' : null,
        onClick: (e) => { e.preventDefault(); st.scheda = id; st.form = null; st.esito = ''; st.errore = ''; st.ultimo = null; c.ridisegna(); } }, t))),
      st.form ? modulo(c) : st.scheda === 'nuovo' ? nuovoVista(c) : st.scheda === 'scout' ? elencoVista(c) : st.scheda === 'accordi' ? accordiVista(c) : condizioniVista(c));
  },
};
