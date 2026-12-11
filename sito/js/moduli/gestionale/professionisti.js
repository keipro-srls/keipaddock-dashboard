// KeiPaddock Manager · Professionisti (PRO-01, 11/12/2026, Salvo: «servizi aggiuntivi: il meccanico, il kart da competizione sotto la tenda del team…»).
// Meccanici, team, coach e fotografi che lavorano nella pista. Si candidano dal sito (keipaddock.com/nuovo/#candidati-<pista>) o li aggiunge il gestore.
// Entrano solo con l'ok del gestore. Il pilota li aggiunge alla prenotazione e li paga in pista, direttamente a loro: KeiPRO non incassa.
import { h } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import { testata, setEsito } from './_voce.js';

const TIPI = [['meccanico', 'Meccanico'], ['team', 'Team con kart da competizione'], ['coach', 'Coach di guida'], ['foto', 'Foto e video']];
const nomeTipo = (t) => (TIPI.find(x => x[0] === t) || [t, t])[1];
const PER = [['tutti', 'Tutti'], ['noleggio', 'Solo noleggio'], ['kart-proprio', 'Solo kart proprio']];
const st = { aperto: null, b: null, caricando: {}, errore: null };
const BLU = '#0A84FF';
const S = {
  box: 'background:var(--card,#fff);border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)',
  scheda: 'border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:8px;background:#F5F5F7',
  grande: 'min-height:52px;padding:0 24px;font-size:17px;border-radius:999px',
  input: 'min-height:48px;font-size:18px;padding:0 12px;border-radius:12px',
  chip: (on) => 'min-height:44px;padding:0 16px;border-radius:999px;border:0;font-size:16px;font-weight:600;cursor:pointer;' + (on ? 'background:' + BLU + ';color:#fff' : 'background:#E5E5EA;color:#1C1C1E'),
};
const eur = (v) => (Number.isInteger(Number(v)) ? String(Number(v)) : Number(v).toFixed(2).replace('.', ',')) + ' €';
const fatto = (c, t) => { setEsito('professionisti', t); c.ridisegna(); };
const campo = (et, input, nota) => h('label', { stile: 'display:flex;flex-direction:column;gap:6px;font-size:15px;font-weight:600' }, et, input, nota ? h('span', { class: 'piccolo', stile: 'font-weight:400' }, nota) : null);
const inp = (o, k, opz = {}) => h('input', { type: opz.tipo || 'text', inputmode: opz.im || null, value: o[k] ?? '', placeholder: opz.ph || null, 'data-f': opz.id || k, stile: S.input + ';max-width:' + (opz.w || 320) + 'px;width:100%', onInput: e => { o[k] = e.target.value; } });

async function salva(c, d, testo) {
  const r = await c.F.salvaProfessionista(c.pid, d);
  if (!r || !r.ok) { st.errore = (r && r.motivo) || 'Salvataggio non riuscito'; c.ridisegna(); return false; }
  st.errore = null; fatto(c, testo); return true;
}
function scheda(c, p, puo) {
  if (st.aperto === p.id && st.b) return form(c, p);
  const azioni = [];
  const cambia = (stato, testo) => h('button', { class: stato === 'Approvato' ? 'btn pieno' : 'btn', stile: 'min-height:44px;padding:0 18px;border-radius:999px;font-size:16px', 'data-stato': stato, onClick: () => salva(c, { ...p, stato }, testo) }, ({ Approvato: p.stato === 'Sospeso' ? 'Riattiva' : 'Approva', Rifiutato: 'Rifiuta', Sospeso: 'Sospendi' })[stato]);
  if (puo) {
    if (p.stato === 'In attesa') azioni.push(cambia('Approvato', '«' + p.nome + '» approvato: i piloti lo vedono e lo prenotano'), cambia('Rifiutato', '«' + p.nome + '» rifiutato'));
    if (p.stato === 'Approvato') azioni.push(cambia('Sospeso', '«' + p.nome + '» sospeso: non si prenota più'));
    if (p.stato === 'Sospeso' || p.stato === 'Rifiutato') azioni.push(cambia('Approvato', '«' + p.nome + '» di nuovo in pista'));
    if (!st.aperto) azioni.push(h('button', { class: 'btn', 'data-cambia-pro': p.id, stile: 'min-height:44px;padding:0 18px;border-radius:999px;font-size:16px', onClick: () => apri(c, p) }, 'Cambia'));
  }
  return h('article', { stile: S.scheda, 'data-pro': p.id },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline' }, h('b', { stile: 'font-size:19px' }, p.nome), h('span', { stile: 'font-size:15px;color:#636366' }, nomeTipo(p.tipo) + (p.origine === 'candidatura' ? ' · candidatura dal sito' : ''))),
    p.descrizione ? h('span', { stile: 'font-size:16px' }, p.descrizione) : null,
    ...(p.servizi || []).map(s => h('span', { stile: 'font-size:16px;color:#3A3A3C' }, s.nome + ' · ' + eur(s.prezzo) + ' ' + s.unita + ' · ' + (PER.find(x => x[0] === s.per) || PER[0])[1].toLowerCase() + ' · ' + s.capacitaGiorno + ' al giorno')),
    (p.servizi || []).length ? null : h('span', { stile: 'font-size:15px;color:#8a1016' }, 'Nessun servizio: i piloti non possono prenotarlo finché non ne aggiungi uno.'),
    p.telefono || p.email ? h('span', { stile: 'font-size:15px;color:#636366' }, [p.telefono, p.email].filter(Boolean).join(' · ')) : null,
    azioni.length ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioni) : null);
}
function apri(c, p) {
  st.aperto = p ? p.id : 'nuovo'; st.errore = null;
  st.b = p ? { ...p, servizi: (p.servizi || []).map(s => ({ ...s, prezzo: String(s.prezzo).replace('.', ','), capacitaGiorno: String(s.capacitaGiorno) })) }
    : { tipo: 'meccanico', nome: '', telefono: '', email: '', descrizione: '', stato: 'Approvato', servizi: [{ nome: '', prezzo: '', unita: 'a prenotazione', per: 'tutti', capacitaGiorno: '3' }] };
  c.ridisegna();
}
function form(c, p) {
  const b = st.b;
  const invia = async () => {
    if (!b.nome.trim()) { st.errore = 'Scrivi il nome.'; return c.ridisegna(); }
    const servizi = b.servizi.filter(s => String(s.nome).trim() || String(s.prezzo).trim());
    if (servizi.some(s => !String(s.nome).trim() || !(Number(String(s.prezzo).replace(',', '.')) >= 0) || String(s.prezzo).trim() === '')) { st.errore = 'Ogni servizio ha un nome e un prezzo (0 se è compreso).'; return c.ridisegna(); }
    const ok = await salva(c, { ...b, servizi }, p ? '«' + b.nome.trim() + '» salvato' : '«' + b.nome.trim() + '» aggiunto e già in pista');
    if (ok) { st.aperto = null; st.b = null; c.ridisegna(); }
  };
  return h('div', { stile: S.scheda + ';background:#fff;border:2px solid ' + BLU, 'data-form': 'professionista' },
    h('h3', { stile: 'font-size:20px;margin:0' }, p ? 'Cambia «' + p.nome + '»' : 'Nuovo professionista'),
    st.errore ? h('p', { class: 'avviso', role: 'alert', stile: 'margin:0;font-size:16px' }, st.errore) : null,
    h('div', { role: 'radiogroup', 'aria-label': 'Che cosa fa', stile: 'display:flex;gap:8px;flex-wrap:wrap' }, TIPI.map(([k, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(b.tipo === k), 'data-tipo': k, stile: S.chip(b.tipo === k), onClick: () => { b.tipo = k; c.ridisegna(); } }, t))),
    h('div', { stile: 'display:flex;gap:12px;flex-wrap:wrap' }, campo('Nome o team', inp(b, 'nome', { id: 'pro-nome', ph: 'es. Officina Rossi' })), campo('Telefono', inp(b, 'telefono', { id: 'pro-tel', im: 'tel', w: 220 })), campo('Email', inp(b, 'email', { id: 'pro-email', tipo: 'email', w: 260 }), 'facoltativa')),
    campo('Due righe per i piloti', inp(b, 'descrizione', { id: 'pro-descr', w: 760, ph: 'es. Assistenza 2T e 4T, cambio rapporti, carburazione' }), 'facoltative'),
    h('b', { stile: 'font-size:16px' }, 'Servizi che i piloti possono prenotare'),
    ...b.servizi.map((s, i) => h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;padding:10px;border-radius:14px;background:#F5F5F7', 'data-servizio': i },
      campo('Servizio', inp(s, 'nome', { id: 'sv-nome-' + i, w: 260, ph: 'es. Assistenza giornata' })), campo('Prezzo (€)', inp(s, 'prezzo', { id: 'sv-prezzo-' + i, im: 'decimal', w: 120 })),
      campo('Quanti al giorno', inp(s, 'capacitaGiorno', { id: 'sv-cap-' + i, im: 'numeric', w: 120 })),
      h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap' }, [['a pilota', 'per pilota'], ['a prenotazione', 'per prenotazione']].map(([k, t]) => h('button', { type: 'button', stile: S.chip(s.unita === k), 'aria-pressed': String(s.unita === k), onClick: () => { s.unita = k; c.ridisegna(); } }, t))),
      h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap' }, PER.map(([k, t]) => h('button', { type: 'button', stile: S.chip(s.per === k), 'aria-pressed': String(s.per === k), onClick: () => { s.per = k; c.ridisegna(); } }, t))),
      b.servizi.length > 1 ? h('button', { class: 'btn', stile: 'min-height:44px;border-radius:999px', onClick: () => { b.servizi.splice(i, 1); c.ridisegna(); } }, 'Togli') : null)),
    b.servizi.length < 8 ? h('button', { class: 'btn', id: 'pro-servizio', stile: 'min-height:44px;padding:0 18px;border-radius:999px;align-self:flex-start', onClick: () => { b.servizi.push({ nome: '', prezzo: '', unita: 'a pilota', per: 'tutti', capacitaGiorno: '3' }); c.ridisegna(); } }, '+ Un altro servizio') : null,
    h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' }, h('button', { class: 'btn pieno', id: 'pro-salva', stile: S.grande, onClick: invia }, p ? 'Salva' : 'Aggiungi'),
      h('button', { class: 'btn', stile: S.grande, onClick: () => { st.aperto = null; st.b = null; st.errore = null; c.ridisegna(); } }, 'Annulla')));
}
function pagina(c) {
  const puo = puoPartner(c.ctx, 'catalogo.modifica');
  if (!c.F.caricaProfessionisti) return h('div', null, testata(c, 'professionisti', 'Professionisti'), h('p', { class: 'testo2' }, 'Non disponibile in questa modalità.'));
  const l = c.F.professionisti(c.pid);
  if (!l) {
    if (!st.caricando[c.pid]) { st.caricando[c.pid] = true; c.F.caricaProfessionisti(c.pid).then(() => { st.caricando[c.pid] = false; c.ridisegna(); }, e => { st.caricando[c.pid] = false; st.errore = e.message; c.ridisegna(); }); }
    return h('div', null, testata(c, 'professionisti', 'Professionisti'), h('p', { class: 'testo2', role: 'status' }, st.errore || 'Carico i professionisti…'));
  }
  const slug = c.dati && c.dati.sede && c.dati.sede.portale && c.dati.sede.portale.slug;
  const gruppo = (titolo, xs, vuoto) => h('section', { stile: S.box, 'data-gruppo': titolo }, h('h2', { stile: 'font-size:22px;margin:0' }, titolo + (xs.length ? ' · ' + xs.length : '')),
    xs.length ? xs.map(p => scheda(c, p, puo)) : h('p', { stile: 'margin:0;color:#636366;font-size:16px' }, vuoto));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:18px;max-width:880px' },
    testata(c, 'professionisti', 'Professionisti', 'Meccanici, team, coach e fotografi della tua pista. Entrano solo se li approvi tu; il pilota li paga in pista, a loro.'),
    slug ? h('p', { stile: 'margin:0;font-size:16px' }, 'Chi vuole lavorare nella tua pista si candida da qui: ', h('a', { href: 'https://keipaddock.com/nuovo/#candidati-' + slug, target: '_blank', rel: 'noopener' }, 'keipaddock.com/nuovo/#candidati-' + slug)) : null,
    gruppo('Da approvare', l.filter(p => p.stato === 'In attesa'), 'Nessuna candidatura in attesa.'),
    gruppo('In pista', l.filter(p => p.stato === 'Approvato'), 'Nessun professionista approvato: i piloti non ne vedono ancora.'),
    st.aperto === 'nuovo' && st.b ? form(c, null) : (puo && !st.aperto ? h('button', { class: 'btn pieno', id: 'pro-aggiungi', stile: S.grande + ';align-self:flex-start', onClick: () => apri(c, null) }, '+ Aggiungi un professionista') : null),
    l.some(p => p.stato === 'Sospeso' || p.stato === 'Rifiutato') ? gruppo('Sospesi e rifiutati', l.filter(p => p.stato === 'Sospeso' || p.stato === 'Rifiutato'), '') : null);
}

export default { id: 'professionisti', titolo: 'Professionisti', icona: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', render(c) { return pagina(c); } };
