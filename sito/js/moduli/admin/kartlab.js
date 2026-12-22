// KeiPaddock · KartLab Pro: le voci del Box di kartlabpro.com/admin, in sola lettura (Salvo, 1/12/2026).
// Le azioni passano qui una alla volta, ognuna con il suo ok. Prime due (1/12/2026 17:55): rispondere in Chiedi al campione
// e in Chat piloti, con conferma. Tutto il resto si fa ancora nel Box.
import { NOMI_CAMPI, NOMI_VALORI } from '../../dati/nomi-campi.js';
import { h, stato, tabella, notaRuolo, conferma, esito } from '../../core/ui.js';
import { vedeDatiPersonaliAdmin, puoAdmin } from '../../core/permessi.js';
import { GRUPPI_KLP, VOCI_KLP, MODIFICHE, FUNZIONI } from '../../dati/kartlab-voci.js';
import * as L from '../../core/kartlab-lettura.js';
import { demoVoce } from '../../dati/kartlab-demo.js';
import { testa, riquadri, conSchede, num, scegliScheda } from './_kp.js';
import { voceBox, VOCI_BOX } from './box-piste.js';
import { voceFactory } from './factory.js';
import { vedeSezioneAdmin } from '../../core/permessi.js';

const ICONA = 'M3 17h4l3-9 4 12 3-7h4';   // il giro: una linea che sale e scende
const cache = {}, st = { gen: null, genF: null, q: {}, f: {}, err: '', email: '', invio: false, aperta: {}, filo: {}, esito: '', errAz: '', errF: '', nuova: null, vista: {} };

const TZ = { timeZone: 'Europe/Rome' };
function fmt(v, tipo) {
  if (v === null || v === undefined || v === '') return h('span', { class: 'na' }, '—');
  switch (tipo) {
    case 'num': return typeof v === 'number' ? num(v) : String(v);
    case 'eur': return typeof v === 'number' ? (v / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €' : String(v);
    case 'tempo': return typeof v === 'number' ? v.toFixed(3).replace('.', ',') + ' s' : String(v);
    case 'dt': { const d = new Date(v); return isNaN(d) ? String(v) : d.toLocaleDateString('it-IT', { ...TZ, day: '2-digit', month: '2-digit', year: '2-digit' }); }
    case 'dtt': { const d = new Date(v); return isNaN(d) ? String(v) : d.toLocaleString('it-IT', { ...TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    case 'bool': return v ? stato('ok', 'Sì') : h('span', null, 'No');
    case 'arr': return Array.isArray(v) ? v.join(', ') : String(v);
    case 'lung': { const s = String(v); return s.length > 70 ? h('span', { title: s }, s.slice(0, 68) + '…') : s; }
    default: return Array.isArray(v) ? v.map(x => typeof x === 'object' ? JSON.stringify(x) : NOMI_VALORI[x] || String(x)).join(', ')
      : typeof v === 'object' ? JSON.stringify(v) : NOMI_VALORI[v] || String(v);
  }
}
const umano = (k) => { if (NOMI_CAMPI[k]) return NOMI_CAMPI[k]; const s = String(k).replace(/_cent$/, '').replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
const tipoDi = (k, v) => typeof v === 'number' ? (/cent$/.test(k) ? 'eur' : 'num') : typeof v === 'boolean' ? 'bool'
  : typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? 'dtt' : typeof v === 'string' && v.length > 70 ? 'lung' : null;
const PERS = /(^|_)(email|telefono|cellulare|phone)$/;

/** Tabella per una lista di oggetti con le colonne prese dai dati (funzioni che restituiscono jsonb o righe senza schema). */
function tabellaAuto(righe, etichetta, dati) {
  const chiavi = [...new Set(righe.flatMap(r => Object.keys(r || {})))].filter(k => dati || !PERS.test(k)).filter(k => !/(^id$|_id$|^user_id$)/.test(k))
    .filter(k => !righe.every(r => r == null || r[k] == null || (typeof r[k] === 'string' && UUIDRE.test(r[k].toLowerCase()))))   // colonne di soli identificativi: non dicono niente
    .filter(k => !righe.every(r => r == null || r[k] == null || r[k] === '' || (Array.isArray(r[k]) && !r[k].length)))   // colonne vuote
    .slice(0, 8);
  return tabella(chiavi.map(k => ({ t: umano(k), num: righe.some(r => typeof (r || {})[k] === 'number'), v: r => fmt((r || {})[k], tipoDi(k, (r || {})[k])) })), righe, { etichetta });
}
const testoScalare = (k, v, tipo) => v === null ? null : typeof v === 'number'
  ? (tipo === 'eur' || /cent$/.test(k) ? (v / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €' : num(v))
  : typeof v === 'boolean' ? (v ? 'Sì' : 'No') : NOMI_VALORI[v] || (/^\d{4}-\d{2}-\d{2}T/.test(v) ? new Date(v).toLocaleString('it-IT', { ...TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : String(v));
/** Numeri di una voce: con «campi» nell'ordine e con i nomi scelti (un nome null = non si mostra), il resto in fondo; senza, i primi 12. */
function numeriVoce(scalari, voce) {
  if (!voce.campi) return scalari.slice(0, 12).map(([k, v]) => [umano(k), testoScalare(k, v)]);
  const m = new Map(scalari), noti = new Set(voce.campi.map(c => c[0]));
  return voce.campi.filter(([k, t]) => t && m.has(k)).map(([k, t, tipo, nota]) => [t, testoScalare(k, m.get(k), tipo), nota || null])
    .concat(scalari.filter(([k]) => !noti.has(k)).map(([k, v]) => [umano(k), testoScalare(k, v)]));
}
function generico(d, voce, dati) {
  if (Array.isArray(d)) return d.length ? tabellaAuto(d, voce.t, dati) : h('p', { class: 'kp-vuoto' }, 'Nessuna riga.');
  if (!d || typeof d !== 'object') return h('p', null, fmt(d));
  const scalari = Object.entries(d).filter(([k, v]) => v === null || typeof v !== 'object').filter(([k]) => dati || !PERS.test(k));
  const liste = Object.entries(d).filter(([, v]) => Array.isArray(v) && v.length && typeof v[0] === 'object');
  const oggetti = Object.entries(d).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v));
  return h('div', null,
    scalari.length ? riquadri(numeriVoce(scalari, voce)) : null,
    oggetti.map(([k, v]) => h('section', { class: 'kp-blocco' }, h('h3', { class: 'h-sez' }, umano(k)), generico(v, voce, dati))),
    liste.map(([k, v]) => h('section', { class: 'kp-blocco' }, h('h3', { class: 'h-sez' }, umano(k) + ' · ' + v.length), tabellaAuto(v, umano(k), dati))));
}

function carica(id, c) {
  if (cache[id] && (cache[id].pronto || cache[id].inCorso)) return;
  cache[id] = { inCorso: true };
  L.leggiVoce(id).then(r => { cache[id] = { pronto: true, ...r }; }, e => { cache[id] = { pronto: true, errore: e.message }; }).then(() => c.ridisegna());
}
const svuota = () => { Object.keys(cache).forEach(k => delete cache[k]); Object.keys(extra).forEach(k => delete extra[k]); };

const AZ = { campione: true, chat: true };
const chiaveRiga = (id, r, tutte) => id === 'campione' ? r.id : id === 'chat' ? r.user_id : 'i' + tutte.indexOf(r);
const UUIDRE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const extra = {};   // dettagli caricati: chiave → dati
const vedeSezioneAdminKlp = (c, sez) => vedeSezioneAdmin(c.sessione, sez);
const schedaKlp = (gruppo, voce) => scegliScheda(gruppo, voce);

/** Carica una volta un dettaglio e ridisegna; restituisce lo stato corrente. */
function prendi(chiave, f, c) {
  if (!extra[chiave]) { extra[chiave] = { inCorso: true }; f().then(d => { extra[chiave] = { d }; }, e => { extra[chiave] = { errore: e.message }; }).then(() => c.ridisegna()); }
  return extra[chiave];
}
const mostra = (x, voce, dati, vuoto) => !x || x.inCorso ? h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico…')
  : x.errore ? h('p', { class: 'avviso', role: 'alert' }, x.errore)
  : x.d === null ? h('p', { class: 'piccolo' }, 'Disponibile con i dati veri, su keipaddock.com.')
  : Array.isArray(x.d) && !x.d.length ? h('p', { class: 'kp-vuoto' }, vuoto || 'Nessuna riga.') : generico(x.d, voce, dati);

/* ═══ Modifiche (MODIFICHE in kartlab-voci.js): stessi campi e stesse scritture del Box ═══ */
const valIn = (tipo, v) => v === null || v === undefined ? '' : tipo === 'data' || tipo === 'datafine' ? String(v).slice(0, 10)
  : tipo === 'dataora' ? (() => { const d = new Date(v); return isNaN(d) ? '' : new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); })() : String(v);
function campoForm([k, t, tipo, scelte], v, pref = 'klp-m-') {
  const id = pref + k;
  const ctl = tipo === 'bool' ? h('input', { id, name: k, type: 'checkbox', checked: v ? true : null })
    : tipo === 'sel' ? h('select', { id, name: k }, (scelte || []).map(([val, tt]) => h('option', { value: val, selected: String(v) === val ? true : null }, tt)))
    : tipo === 'lungo' ? h('textarea', { id, name: k, rows: '4' }, v || '')
    : h('input', { id, name: k, type: tipo === 'num' ? 'number' : tipo === 'data' || tipo === 'datafine' ? 'date' : tipo === 'dataora' ? 'datetime-local' : 'text', value: valIn(tipo, v) });
  return h('label', { class: 'kp-campo' + (tipo === 'lungo' ? ' kp-campo-largo' : tipo === 'bool' ? ' kp-campo-spunta' : ''), for: id }, h('span', null, t), ctl);
}
function leggiForm(form, campi) {
  const o = {};
  for (const [k, , tipo] of campi) {
    const el = form.elements[k]; if (!el) continue;
    if (tipo === 'bool') o[k] = el.checked;
    else if (tipo === 'num') o[k] = el.value === '' ? null : Number(el.value);
    else if (tipo === 'dataora') o[k] = el.value ? new Date(el.value).toISOString() : null;
    else if (tipo === 'datafine') o[k] = el.value ? new Date(el.value + 'T23:59:00').toISOString() : null;   // come il Box: fine giornata
    else o[k] = el.value.trim() === '' ? null : el.value.trim();
  }
  return o;
}
async function scrivi(c, id, titolo, azione, fn, extra) {
  const ok = await conferma({ titolo, etichetta: 'Conferma', azione, perimetro: 'KartLab Pro · dati veri · ' + VOCI_KLP[id].t, conseguenze: [extra, 'cambia anche nel Box e nell’app: sono gli stessi dati'].filter(Boolean), responsabilita: c.sessione.nome || 'KeiPRO' });
  if (!ok) return;
  try { await fn(); st.esito = 'Salvato · ' + VOCI_KLP[id].t; delete cache[id]; delete st.aperta[id]; st.nuova = null; st.gen = null; } catch (e) { st.errAz = e.message; }
  c.ridisegna();
}
function formModifica(c, id, r) {
  const m = MODIFICHE[id] && MODIFICHE[id].mod; if (!m) return null;
  const [tab, chiave, campi, opz = {}] = m;
  if (opz.quando && !opz.quando(r)) return null;
  const puo = puoAdmin(c.sessione, 'klp.modifica') && L.stato() === 'pronta';
  const invia = (e) => { e.preventDefault(); const corpo = leggiForm(e.target, campi); for (const a of opz.auto || []) corpo[a] = new Date().toISOString();
    scrivi(c, id, 'Salvi le modifiche?', 'modificare «' + (r.nome || r.titolo || r[chiave]) + '»', () => L.modifica(tab, chiave, r[chiave], corpo, opz.dove)); };
  return h('form', { class: 'kp-blocco kp-modifica', onSubmit: invia, 'aria-label': 'Modifica' }, h('h4', { class: 'kp-sotto-tit' }, 'Modifica'),
    h('div', { class: 'kp-filtri' }, campi.map(cc => campoForm(cc, r[cc[0]]))),
    !puo ? h('p', { class: 'piccolo' }, L.stato() !== 'pronta' ? 'Si modifica con i dati veri, su keipaddock.com.' : 'Il tuo ruolo non modifica.') : null,
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'submit', disabled: puo ? null : true }, 'Salva le modifiche')));
}
function pulsantiAzioni(c, id, r) {
  const az = (MODIFICHE[id] && MODIFICHE[id].azioni || []).filter(a => !a.quando || a.quando(r));
  if (!az.length) return null;
  const puo = puoAdmin(c.sessione, 'klp.modifica') && L.stato() === 'pronta';
  return h('div', { class: 'kp-azioni' }, az.map(a => h('button', { class: 'btn pieno', type: 'button', disabled: puo ? null : true,
    onClick: () => { const corpo = { ...a.set }; for (const k of a.ora || []) corpo[k] = new Date().toISOString();
      scrivi(c, id, a.t + '?', a.t.toLowerCase() + ': ' + (r.titolo || r.nome || '') + '. ' + (a.conferma || ''), () => L.modifica(a.tab, a.chiave, r[a.chiave], corpo, a.dove)); } }, a.t)));
}
function formNuovo(c, id) {
  const n = MODIFICHE[id] && MODIFICHE[id].nuovo; if (!n) return null;
  const [tab, campi, fissi] = n;
  const puo = puoAdmin(c.sessione, 'klp.modifica') && L.stato() === 'pronta';
  if (st.nuova !== id) return h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'button', onClick: () => { st.nuova = id; st.esito = ''; st.errAz = ''; c.ridisegna(); } }, 'Nuovo · ' + VOCI_KLP[id].t));
  const invia = (e) => { e.preventDefault(); const corpo = { ...leggiForm(e.target, campi), ...fissi };
    scrivi(c, id, 'Crei la nuova riga?', 'creare in «' + VOCI_KLP[id].t + '»' + (fissi.stato_invio === 'bozza' ? ' una bozza: non parte finché non premi «Manda ai piloti»' : ''), () => L.crea(tab, corpo)); };
  return h('form', { class: 'kp-dettaglio', onSubmit: invia, 'aria-label': 'Nuovo' },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, 'Nuovo · ' + VOCI_KLP[id].t), h('button', { class: 'btn', type: 'button', onClick: () => { st.nuova = null; c.ridisegna(); } }, 'Chiudi')),
    h('div', { class: 'kp-filtri' }, campi.map(cc => campoForm(cc, cc[2] === 'bool' ? false : cc[2] === 'sel' ? cc[3][0][0] : null))),
    st.errAz ? h('p', { class: 'avviso', role: 'alert' }, st.errAz) : null,
    !puo ? h('p', { class: 'piccolo' }, L.stato() !== 'pronta' ? 'Si crea con i dati veri, su keipaddock.com.' : 'Il tuo ruolo non crea.') : null,
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'submit', disabled: puo ? null : true }, 'Crea')));
}

/* ═══ MIGRA-BOX-01 · Fase A: le funzioni del Box (FUNZIONI in kartlab-voci.js) e «togli» (MODIFICHE.elimina) ═══ */
const puoF = (c, f) => puoAdmin(c.sessione, f.permesso || 'klp.modifica') && (f.edge || f.approvazione || L.stato() === 'pronta');
/* Fase B: l'azione non parte da qui, va in Approvazioni con il suo corpo; la esegue Approvazioni dopo l'ok della Direzione */
async function chiediEdge(c, id, f, r, v) {
  const nome = r ? (r.nome || r.email || r.titolo || r.team || '') : '';
  const titolo = f.t.replace(/^Chiedi: /, '') + (nome ? ' · ' + nome : '') + ' (' + VOCI_KLP[id].t + ')';
  const corpo = f.edge ? { azione: f.edge.azione, ...f.corpo(r || {}, v) } : { ...v };
  const dettaglio = Object.entries(corpo).filter(([k, x]) => k !== 'azione' && k !== 'user_id' && k !== 'team' && x !== null && x !== '').map(([k, x]) => umano(k) + ': ' + (x === true ? 'sì' : x === false ? 'no' : x)).join(' · ');
  const ok = await conferma({ titolo: 'Mandi la richiesta in Approvazioni?', etichetta: 'Manda la richiesta', azione: titolo, perimetro: 'KartLab Pro · dati veri',
    conseguenze: ['non parte adesso: parte quando la approvi in Direzione ed Economia › Approvazioni', f.pericolo ? 'una volta eseguita non si annulla' : null, f.conferma || null].filter(Boolean),
    responsabilita: c.sessione.nome || 'KeiPRO' });
  if (!ok) return;
  const e = await c.F.chiediAzione(c.sessione, { titolo, dettaglio, azione: f.edge ? { fn: f.edge.fn, corpo, ...(f.poi ? { poi: f.poi(r || {}) } : {}) } : { rpc: f.rpc, args: f.args(r || {}, v) } });
  if (e && e.ok && e.id) { st.esito = 'Richiesta in Approvazioni: ' + titolo; st.errF = ''; delete st.aperta[id]; st.gen = null; }
  else { st.errAz = 'Richiesta NON registrata: ' + ((e && e.motivo) || 'il database non ha risposto') + '. Non è partito niente.'; st.errF = f.id; }
  c.ridisegna();
  if (st.errF) requestAnimationFrame(() => { const x = document.querySelector('[data-errore-funzione="' + st.errF + '"]'); if (x) { x.scrollIntoView({ block: 'center' }); x.focus(); } });
}
function formFunzione(c, id, f, r) {
  const campi = f.campi || [], pref = 'klp-f-' + f.id + '-', base = f.val ? f.val(r || {}) : {};
  const puo = puoF(c, f);
  const invia = (e) => {
    e.preventDefault(); st.errAz = ''; st.errF = '';
    const v = leggiForm(e.target, campi);
    const manca = (f.obbl || []).find(k => v[k] === null || v[k] === undefined || v[k] === '');
    const err = manca ? 'Compila «' + (campi.find(x => x[0] === manca) || [, manca])[1] + '»' : f.controlla ? f.controlla(v) : null;
    if (err) { st.errAz = err; st.errF = f.id; c.ridisegna(); return; }
    if (f.edge || f.approvazione) { chiediEdge(c, id, f, r, v); return; }
    const nome = r ? (r.nome || r.titolo || r.email || r.team || r.circuito || '') : '';
    scrivi(c, id, f.t + '?', f.t.toLowerCase() + (nome ? ' · ' + nome : ''),
      () => f.rpc ? L.funzione(f.rpc, f.args(r || {}, v)) : L.crea(f.tab, f.corpo(r || {}, v)), (f.pericolo ? 'Non si annulla: ' : '') + (f.conferma || ''));
  };
  return h('form', { class: 'kp-blocco kp-funzione' + (f.pericolo ? ' pericolo' : ''), onSubmit: invia, 'aria-label': f.t, 'data-funzione': f.id },
    campi.length ? h('div', { class: 'kp-filtri' }, campi.map(cc => campoForm(cc, base[cc[0]], pref))) : null,
    f.nota ? h('p', { class: 'piccolo' }, f.nota) : null,
    st.errAz && st.errF === f.id ? h('p', { class: 'avviso', role: 'alert', tabindex: '-1', 'data-errore-funzione': f.id }, st.errAz) : null,
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn' + (f.pericolo ? '' : ' pieno'), type: 'submit', disabled: puo ? null : true }, f.t)));
}
function funzioniRiga(c, id, r) {
  const fs = (FUNZIONI[id] || []).filter(f => !f.generale && (!f.quando || f.quando(r)));
  const el = MODIFICHE[id] && MODIFICHE[id].elimina;
  if (!fs.length && !el) return null;
  return h('div', { class: 'kp-funzioni' }, fs.map(f => formFunzione(c, id, f, r)),
    el ? h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-togli': '', disabled: L.stato() === 'pronta' && puoAdmin(c.sessione, 'klp.modifica') ? null : true,
      onClick: () => scrivi(c, id, 'Togli la riga?', el[2] || 'togliere la riga', () => L.elimina(el[0], el[1], r[el[1]]), 'Non si annulla.') }, 'Togli')) : null);
}
function funzioniGenerali(c, id) {
  const fs = (FUNZIONI[id] || []).filter(f => f.generale);
  if (!fs.length) return null;
  const aperta = st.gen === id;
  if (!aperta) return h('div', { class: 'kp-azioni' }, fs.map(f => h('button', { class: 'btn pieno', type: 'button', 'data-generale': f.id, onClick: () => { st.gen = id; st.genF = f.id; st.errAz = ''; c.ridisegna(); } }, f.t)));
  const f = fs.find(x => x.id === st.genF) || fs[0];
  return h('section', { class: 'kp-dettaglio', 'aria-label': f.t },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, f.t), h('button', { class: 'btn', type: 'button', onClick: () => { st.gen = null; c.ridisegna(); } }, 'Chiudi')),
    st.errAz ? h('p', { class: 'avviso', role: 'alert' }, st.errAz) : null,
    formFunzione(c, id, f, null),
    L.stato() !== 'pronta' ? h('p', { class: 'piccolo' }, 'Si fa con i dati veri, su dashboard.keipaddock.com.') : null);
}

/** Scheda completa di una riga: tutti i campi, più i collegamenti (abbonamenti e uscite del pilota, dettaglio scout). */
function riquadroDettaglio(id, c, r) {
  const v = VOCI_KLP[id], dati = vedeDatiPersonaliAdmin(c.sessione);
  const campi = Object.entries(r).filter(([k]) => dati || !PERS.test(k)).filter(([k, x]) => !(x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length > 12));
  const titolo = r.nome || r.titolo || r.serie || r.marca && (r.marca + ' ' + (r.modello || '')) || r.codice || (dati && r.email) || v.t;
  const blocchi = [];
  const uid = r.user_id && UUIDRE.test(r.user_id) ? r.user_id : null;
  if (uid && id !== 'abbonamenti') blocchi.push(['Abbonamenti', mostra(prendi('ab:' + uid, () => L.leggiDove('abbonamenti', VOCI_KLP.abbonamenti.sel, 'user_id', uid, 'updated_at.desc'), c), VOCI_KLP.abbonamenti, dati, 'Nessun abbonamento.')]);
  if (uid && id !== 'sessioni') blocchi.push(['Uscite in pista (90 giorni)', mostra(prendi('se:' + uid, () => L.leggiRpc('admin_sessioni', { p_giorni: 90 }).then(d => d && d.filter(x => x.user_id === uid)), c), VOCI_KLP.sessioni, dati, 'Nessuna uscita negli ultimi 90 giorni.')]);
  // RENTAL-OMAGGIO-02: gli omaggi Rental del pilota (attivi, scaduti, revocati) con motivo e chi li ha dati
  if (uid && id === 'utenti') blocchi.push(['KartLab Rental in omaggio', mostra(prendi('om:' + uid, () => L.leggiRpc('omaggi_rental', { p_utente: uid }), c),
    { t: 'Omaggi Rental' }, dati, 'Nessun omaggio Rental.')]);
  if (id === 'scout' && r.id && UUIDRE.test(r.id)) blocchi.push(['Riepilogo dello scout', mostra(prendi('sc:' + r.id, () => L.leggiRpc('admin_scout_dettaglio', { p_id: r.id }), c), v, dati)]);
  return h('section', { class: 'kp-dettaglio', 'aria-label': 'Dettaglio: ' + titolo },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, titolo),
      h('button', { class: 'btn', type: 'button', onClick: () => { delete st.aperta[id]; c.ridisegna(); } }, 'Chiudi')),
    h('dl', { class: 'kp-campi' }, campi.map(([k, x]) => [h('dt', null, ((v.col || []).find(cc => cc[0] === k) || [])[1] || umano(k)), h('dd', null, x && typeof x === 'object' && !Array.isArray(x) ? h('code', null, JSON.stringify(x)) : fmt(x, tipoDi(k, x) === 'lung' ? null : tipoDi(k, x)))])),
    uid && id !== 'chat' && vedeSezioneAdminKlp(c, 'klp-comunicazione') ? h('a', { class: 'btn', href: '#/admin/klp-comunicazione', onClick: () => { st.aperta.chat = uid; schedaKlp('klp-comunicazione', 'chat'); } }, 'Apri la chat con il pilota') : null,
    st.errAz && !st.errF ? h('p', { class: 'avviso', role: 'alert' }, st.errAz) : null,
    pulsantiAzioni(c, id, r), formModifica(c, id, r), funzioniRiga(c, id, r),
    blocchi.map(([t, b]) => h('div', { class: 'kp-blocco' }, h('h4', { class: 'kp-sotto-tit' }, t), b)));
}

function riquadroAzione(id, c, r) {
  const s = c.sessione, pronta = L.stato() === 'pronta', puo = puoAdmin(s, 'klp.rispondi');
  const area = h('textarea', { id: 'klp-risposta', rows: '5', maxlength: '2000', 'aria-label': 'Risposta al pilota', disabled: pronta && puo ? null : true },
    id === 'campione' ? (r.risposta || '') : '');
  const chiudi = h('button', { class: 'btn', type: 'button', onClick: () => { delete st.aperta[id]; st.errAz = ''; c.ridisegna(); } }, 'Chiudi');
  let corpo;
  if (id === 'campione') {
    corpo = [h('p', null, h('b', null, 'Domanda · '), r.testo || '—'),
      h('p', { class: 'piccolo' }, 'Nel video: ' + (r.nome_video || 'non indicato') + (r.risposta_il ? ' · risposta del ' + new Date(r.risposta_il).toLocaleDateString('it-IT', TZ) + ': il pilota vede l’ultima versione' : ''))];
  } else {
    const f = st.filo[r.user_id];
    if (pronta && !f) L.filoChat(r.user_id).then(m => { st.filo[r.user_id] = m || []; }, e => { st.filo[r.user_id] = { errore: e.message }; }).then(() => c.ridisegna());
    corpo = [!pronta ? h('p', { class: 'piccolo' }, 'Ultimo messaggio: ' + (r.ultimo_testo || '—'))
      : !f ? h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico la chat…')
      : f.errore ? h('p', { class: 'avviso', role: 'alert' }, f.errore)
      : h('ol', { class: 'kp-filo', tabindex: '0', 'aria-label': 'Messaggi della chat' }, f.map(m => h('li', { class: 'kp-msg ' + (m.ruolo === 'utente' ? 'pil' : 'noi') },
          h('span', { class: 'piccolo' }, (m.ruolo === 'utente' ? (r.nome || 'Pilota') : m.ruolo === 'staff' ? 'KartLab Pro' : 'Max') + ' · ' + fmt(m.created_at, 'dtt')), h('span', null, m.testo))))];
  }
  const invia = async () => {
    const testo = area.value.trim(); st.errAz = '';
    if (!testo) { st.errAz = 'Scrivi la risposta'; c.ridisegna(); return; }
    const ok = await conferma({ titolo: id === 'campione' ? 'Mandi la risposta al pilota?' : 'Mandi il messaggio in chat?', etichetta: 'Invia',
      azione: id === 'campione' ? 'rispondere alla domanda di ' + (r.nome || 'un pilota') + ' in Chiedi al campione' : 'scrivere a ' + (r.nome || 'un pilota') + ' nella chat dell’app',
      perimetro: 'KartLab Pro · dati veri · ' + (L.accountLettura() || ''),
      conseguenze: [id === 'campione' ? 'il pilota la legge nell’app in «Le tue domande»; non parte nessuna notifica' : 'il pilota la vede nella chat dell’app; i suoi messaggi risultano letti anche nel Box'],
      responsabilita: s.nome || 'KeiPRO' });
    if (!ok) return;
    try {
      if (id === 'campione') { const upd = await L.rispondiCampione(r, testo); Object.assign(r, upd); st.esito = 'Risposta salvata per ' + (r.nome || 'il pilota'); }
      else { await L.rispondiChat(r.user_id, testo); delete st.filo[r.user_id]; r.da_leggere = 0; st.esito = 'Messaggio inviato a ' + (r.nome || 'il pilota'); }
      c.F.registra && c.F.registra(s, 'klp.' + id + '.risposta', 'KartLab Pro', r.nome || '');
    } catch (e) { st.errAz = e.message; }
    c.ridisegna();
  };
  return h('section', { class: 'kp-dettaglio', 'aria-label': 'Risposta a ' + (r.nome || 'pilota') },
    h('h3', { class: 'h-sez' }, r.nome || 'Pilota'), corpo,
    h('label', { class: 'kp-campo kp-campo-largo', for: 'klp-risposta' }, h('span', null, id === 'campione' ? (r.risposta ? 'Correggi la risposta' : 'Risposta') : 'Messaggio')), area,
    !puo ? h('p', { class: 'piccolo' }, 'Il tuo ruolo vede le domande senza rispondere.')
      : !pronta ? h('p', { class: 'piccolo' }, 'Le risposte partono solo con i dati veri di KartLab Pro, su keipaddock.com.') : null,
    st.errAz ? h('p', { class: 'avviso', role: 'alert' }, st.errAz) : null,
    h('div', { class: 'kp-azioni' }, chiudi, h('button', { class: 'btn pieno', type: 'button', disabled: pronta && puo ? null : true, onClick: invia },
      id === 'campione' ? (r.risposta ? 'Aggiorna la risposta' : 'Invia la risposta') : 'Invia')));
}

/* Box incorporato (Salvo, 09/12/2026 08:40: «mancano un po' di funzioni»): ogni voce si può gestire con il Box di
   kartlabpro.com dentro KeiPaddock, con tutte le sue azioni, finché la versione nativa non c'è. Stesso codice e stessi dati:
   il Box resta com'è. Di partenza «Gestisci» per le voci che Salvo ha chiesto per prime. */
// MIGRA-BOX-01 (Salvo, 10/12/2026): niente più vecchio Box incorporato. Le piste (Fase C) usano gli stessi moduli del Box,
// montati nella Dashboard con l'accesso già fatto (box-piste.js); tutte le altre voci sono native.
function voce(id, c) {
  if (VOCI_BOX.includes(id)) return h('div', { 'data-voce': id }, voceBox(id, c));
  return h('div', null, voceRapida(id, c));
}

function voceRapida(id, c) {
  const v = VOCI_KLP[id], s = c.sessione, dati = vedeDatiPersonaliAdmin(s), x = cache[id];
  if (!x || !x.pronto) { carica(id, c); return h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico ' + v.t.toLowerCase() + '…'); }
  if (x.errore) return h('div', { class: 'avviso', role: 'alert' }, 'Non riesco a leggere «' + v.t + '»: ' + x.errore + '. ',
    h('button', { class: 'btn', type: 'button', onClick: () => { delete cache[id]; c.ridisegna(); } }, 'Riprova'));
  if (id === 'factory') return voceFactory(c, x, () => { delete cache.factory; delete cache.team; delete extra.teamvetrina; c.ridisegna(); },   // DASH-FACTORY-01
    prendi('teamvetrina', () => x.demo ? Promise.resolve(demoVoce('teamvetrina')) : L.leggiRpc('admin_team_vetrina'), c));   // TEAM-VISIBILE-01
  const sotto = v.sotto ? h('p', { class: 'kp-sotto' }, v.sotto) : null;
  if (id === 'panoramica') {
    const scelta = st.oggiDet;
    return h('div', { 'data-voce': id }, sotto, generico(x.dati, v, dati),
      h('div', { class: 'kp-blocco' }, h('h3', { class: 'h-sez' }, 'Dettaglio di oggi'),
        h('div', { class: 'kp-azioni', role: 'group', 'aria-label': 'Scegli il dettaglio' }, [['iscritti', 'Iscritti'], ['turni', 'Turni caricati'], ['visite', 'Visite al sito'], ['incassi', 'Incassi']].map(([k, t]) =>
          h('button', { class: 'btn' + (scelta === k ? ' pieno' : ''), type: 'button', 'aria-pressed': scelta === k ? 'true' : 'false', onClick: () => { st.oggiDet = scelta === k ? null : k; c.ridisegna(); } }, t))),
        scelta ? mostra(prendi('og:' + scelta + ':' + (x.demo ? 'demo' : 'vero'), () => L.leggiRpc('admin_oggi_dettaglio', { p_cosa: scelta }), c), v, dati, 'Niente oggi.') : null));
  }
  if (!v.col) return h('div', { 'data-voce': id }, sotto, generico(x.dati, v, dati));

  const colonne = v.col.filter(([, , t]) => t !== 'pers' || dati);
  const tutte = Array.isArray(x.dati) ? x.dati : [];
  const q = (st.q[id] || '').toLowerCase().trim(), f = st.f[id] || '';
  const valoriFiltro = v.filtro ? [...new Set(tutte.map(r => r[v.filtro]).filter(z => z !== null && z !== undefined && z !== ''))].sort() : [];
  const righe = tutte.filter(r => (!f || String(r[v.filtro]) === f) && (!q || (v.cerca || []).some(k => String(r[k] || '').toLowerCase().includes(q))));
  const idCerca = 'klp-cerca-' + id;
  if (st.apriDopo && st.apriDopo.id === id) {   // arrivati dalla ricerca ⌘K: si apre la scheda di quel pilota o team
    const r = tutte.find(x => String(x[st.apriDopo.campo] || '').toLowerCase() === String(st.apriDopo.valore).toLowerCase());
    if (r) st.aperta[id] = chiaveRiga(id, r, tutte);
    st.apriDopo = null;
  }
  const aperta = st.aperta[id] !== undefined ? tutte.find(r => chiaveRiga(id, r, tutte) === st.aperta[id]) : null;
  return h('div', { 'data-voce': id }, sotto,
    st.esito ? esito(st.esito) : null,
    !aperta ? formNuovo(c, id) : null,
    !aperta ? funzioniGenerali(c, id) : null,
    aperta ? (AZ[id] ? riquadroAzione(id, c, aperta) : riquadroDettaglio(id, c, aperta)) : null,
    !aperta ? h('p', { class: 'piccolo' }, AZ[id] ? 'Tocca una riga per leggere e rispondere.' : MODIFICHE[id] && MODIFICHE[id].mod || (FUNZIONI[id] || []).some(f => !f.generale) ? 'Tocca una riga per vedere i dettagli e modificarla.' : 'Tocca una riga per vedere tutti i dettagli.') : null,
    h('div', { class: 'kp-filtri' },
      v.cerca ? h('label', { class: 'kp-campo' }, h('span', null, 'Cerca'), h('input', { id: idCerca, type: 'search', value: st.q[id] || '',
        onInput: e => { st.q[id] = e.target.value; c.ridisegna(); setTimeout(() => { const el = document.getElementById(idCerca); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 0); } })) : null,
      v.filtro && valoriFiltro.length ? h('label', { class: 'kp-campo' }, h('span', null, umano(v.filtro)), h('select', { onChange: e => { st.f[id] = e.target.value; c.ridisegna(); } },
        [['', 'Tutti']].concat(valoriFiltro.map(z => [String(z), String(z)])).map(([val, t]) => h('option', { value: val, selected: f === val ? true : null }, t)))) : null,
      h('span', { class: 'piccolo kp-conta', role: 'status' }, righe.length === tutte.length ? num(tutte.length) + ' righe' : num(righe.length) + ' di ' + num(tutte.length))),
    righe.length ? tabella(colonne.map(([k, t, tipo]) => ({ t, num: ['num', 'eur', 'tempo'].includes(tipo), v: r => fmt(r[k], tipo === 'pers' ? null : tipo) })), righe, { etichetta: v.t,
      onRiga: (r) => { st.aperta[id] = chiaveRiga(id, r, tutte); st.esito = ''; st.errAz = ''; c.ridisegna(); setTimeout(() => { const el = document.querySelector('.kp-dettaglio'); if (el) { el.scrollIntoView({ block: 'start' }); el.querySelector('button, a, textarea')?.focus({ preventScroll: true }); } }, 0); } })
      : h('p', { class: 'kp-vuoto' }, tutte.length ? 'Nessuna riga con questa ricerca.' : 'Nessuna riga.'),
    dati || !v.col.some(([, , t]) => t === 'pers') ? null : h('p', { class: 'piccolo' }, 'Email e telefoni non sono visibili per il tuo ruolo.'));
}

function collegamento(c) {
  const s = L.stato();
  if (s === 'spenta') return notaRuolo('Dati dimostrativi ·', 'nomi e numeri inventati. I dati veri sono su keipaddock.com.');
  if (s === 'pronta') return h('div', { class: 'kp-collegato', role: 'status' }, stato('ok', 'Dati veri'), h('span', null, ' · ' + (L.accountLettura() || '')));
  const invia = async (e) => {
    e.preventDefault(); const fd = new FormData(e.target); st.err = ''; st.invio = true; c.ridisegna();
    try { await L.accedi(String(fd.get('email') || '').trim(), String(fd.get('password') || '')); svuota(); } catch (er) { st.err = er.message; }
    st.invio = false; c.ridisegna();
  };
  return h('form', { class: 'kp-accesso-klp', onSubmit: invia, 'aria-label': 'Accesso ai dati di KartLab Pro' },
    h('p', null, h('b', null, 'Collega i dati veri di KartLab Pro'), ' · entra con il tuo account amministratore di KartLab Pro.'),
    h('label', { class: 'kp-campo' }, h('span', null, 'Email'), h('input', { name: 'email', type: 'email', autocomplete: 'username', required: true })),
    h('label', { class: 'kp-campo' }, h('span', null, 'Password'), h('input', { name: 'password', type: 'password', autocomplete: 'current-password', required: true })),
    h('button', { class: 'btn pieno grande', type: 'submit', disabled: st.invio ? true : null }, st.invio ? 'Collego…' : 'Collega'),
    st.err ? h('p', { class: 'avviso', role: 'alert' }, st.err) : null);
}

/** Un modulo di KeiPaddock per ogni gruppo di voci del Box. */
/** Dalla ricerca ⌘K: apre la voce (Utenti o Team) filtrata e, appena i dati ci sono, la scheda della riga con quel valore. */
export function apriDaRicerca(gruppo, id, campo, valore) {
  schedaKlp(gruppo, id); st.q[id] = String(valore); st.f[id] = ''; st.aperta = {}; st.apriDopo = { id, campo, valore };
}

export const MODULI_KLP = GRUPPI_KLP.map(gr => ({
  id: gr.id, titolo: gr.titolo, breve: gr.breve, icona: ICONA, gruppo: 'KartLab Pro',
  render(c) {
    return h('div', { class: 'kp kp-klp', 'data-gruppo': gr.id },
      testa(gr.sopra || 'KartLab Pro', gr.titolo, null),
      collegamento(c),
      conSchede(c, gr.id, gr.voci.map(id => ({ id, t: VOCI_KLP[id].t, render: (cc) => voce(id, cc) }))));
  },
}));
