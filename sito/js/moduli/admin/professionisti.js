// PRO-02 · Partner e Commerciale › Professionisti (Salvo, 11/12/2026: «la dobbiamo gestire noi… si devono affiliare a noi»).
// Meccanici, team, coach e fotografi si affiliano da keipaddock.com; qui la Direzione li approva, rifiuta o sospende (con il motivo).
// Il database (keipaddock.professionisti_direzione, professionista_decidi) rifiuta chi non è Direzione o Amministratore.
import { h, conferma } from '../../core/ui.js';
import { logoPng } from '../../core/logo-png.js';
import { vCalendarioPro } from '../area/calendario-pro.js';
import { vPrenotazioniPro, azzeraPrenotazioni } from '../area/prenotazioni-pro.js';
import { scegliPiste, statoPiste } from '../area/scegli-piste.js';
import { testa } from './_kp.js';
import { attivita, nomiAttivita, cambiaAttivita } from '../../core/attivita.js';

const TIPI = { meccanico: 'Meccanico', preparatore: 'Motorista e preparatore', team: 'Team', coach: 'Coach', foto: 'Foto e video' };
const eur = (v) => (Number.isInteger(Number(v)) ? String(Number(v)) : Number(v).toFixed(2).replace('.', ',')) + ' €';
/** PIU-ATTIVITA-01: le attività si scelgono con le spunte, anche più di una. */
const spunteAttivita = (c, d) => h('fieldset', { 'data-attivita': '', stile: 'border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:4px 16px' }, h('legend', { stile: 'margin-bottom:6px' }, 'Che cosa fa (anche più di una)'),
  Object.entries(TIPI).map(([k, t]) => h('label', { stile: 'display:flex;gap:8px;align-items:center;min-height:44px' },
    h('input', { type: 'checkbox', value: k, checked: d.attivita.includes(k) ? true : null, onChange: (e) => { d.attivita = cambiaAttivita(d.attivita, k); e.target.checked = d.attivita.includes(k); } }), t)));
let ultimo = '';
// PRO-DIR-01 (Salvo, 13/12/2026 11:05: «devo avere la possibilità di creare e rimuovere i professionisti»)
const nuovo = { aperto: false, err: '', piste: null, cerca: statoPiste(), inCorso: false, d: { attivita: ['meccanico'], nome: '', telefono: '', email: '', zona: '', regione: 'Sicilia', descrizione: '', piste: [], servizio: '', prezzo: '', unita: 'a prenotazione' } };
/** PISTE-SCELTE-01: tutte le piste del catalogo, non solo quelle prenotabili; lette una volta sola. */
function piste(c, scelte, note, stato) {
  const leggi = () => { nuovo.piste = null; nuovo.inCorso = true; c.F.pisteDaScegliere().then(l => { nuovo.piste = l || []; }, () => { nuovo.piste = false; }).then(() => { nuovo.inCorso = false; c.ridisegna(); }); };
  if (nuovo.piste === null && !nuovo.inCorso) leggi();
  return h('fieldset', { stile: 'border:0;padding:0;margin:0' }, h('legend', { stile: 'margin-bottom:6px' }, 'Piste dove lavora'), scegliPiste({ elenco: nuovo.piste, scelte, note, stato, riprova: () => { leggi(); c.ridisegna(); } }));
}
function formNuovo(c) {
  const d = nuovo.d;
  const campo = (et, k, tipo = 'text', extra = {}) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { type: tipo, value: d[k], 'data-campo': k, onInput: (e) => { d[k] = e.target.value; }, ...extra }));
  const salva = async () => {
    nuovo.err = '';
    const servizi = d.servizio.trim() ? [{ nome: d.servizio.trim(), prezzo: String(d.prezzo || '').trim(), unita: d.unita }] : [];
    const r = await c.F.creaProfessionista(c.sessione, { attivita: d.attivita, nome: d.nome, telefono: d.telefono, email: d.email, zona: d.zona, regione: d.regione, descrizione: d.descrizione, piste: d.piste, servizi });
    if (r && r.ok) { ultimo = '«' + d.nome.trim() + '»: creato e affiliato'; nuovo.aperto = false; nuovo.d = { ...nuovo.d, nome: '', telefono: '', email: '', zona: '', descrizione: '', piste: [], servizio: '', prezzo: '' }; }
    else nuovo.err = (r && r.motivo) || 'Non salvato';
    c.ridisegna();
  };
  return h('section', { 'data-nuovo-pro': '1', stile: 'display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('h2', { stile: 'font-size:20px;margin:0' }, 'Nuovo professionista'),
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Nasce già approvato e compare su keipaddock.com. Telefono e mail li vede solo KeiPRO.'),
    spunteAttivita(c, d),
    campo('Nome o nome del team', 'nome', 'text', { maxlength: 80, required: true }),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px' },
      campo('Telefono', 'telefono', 'tel'), campo('Mail', 'email', 'email'), campo('Zona (città)', 'zona'), campo('Regione', 'regione')),
    h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Descrizione (facoltativa)'),
      h('textarea', { 'data-campo': 'descrizione', maxlength: 600, onInput: (e) => { d.descrizione = e.target.value; } }, d.descrizione)),
    piste(c, d.piste, [], nuovo.cerca),
    h('div', { stile: 'display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px' },
      campo('Servizio (facoltativo, es. Assistenza per la giornata)', 'servizio'), campo('Prezzo €', 'prezzo', 'text', { inputmode: 'decimal' }),
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Si paga'),
        h('select', { onChange: (e) => { d.unita = e.target.value; } }, [['a prenotazione', 'a prenotazione'], ['a pilota', 'a pilota']].map(([v, t]) => h('option', { value: v, selected: d.unita === v ? true : null }, t))))),
    nuovo.err ? h('p', { role: 'alert', class: 'nota-ruolo' }, nuovo.err) : null,
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn', type: 'button', onClick: () => { nuovo.aperto = false; nuovo.err = ''; c.ridisegna(); } }, 'Annulla'),
      h('button', { class: 'btn pieno', type: 'button', 'data-crea-pro': '1', onClick: salva }, 'Crea professionista')));
}
// PRO-MODIFICA-01 (Salvo, 22/12/2026: «prk e beccaria dove aggiorno i dati?»): la scheda si modifica da qui, logo compreso
const mod = { cerca: statoPiste(), id: null, d: null, err: '', logo: '', invio: false };
function apriModifica(c, p) {
  Object.assign(mod, { cerca: statoPiste(), id: p.id, err: '', logo: '', invio: false, d: { attivita: attivita(p).slice(), nome: p.nome, telefono: p.telefono || '', email: p.email || '', zona: p.zona || '', regione: p.regione || '', descrizione: p.descrizione || '',
    sito: p.sito || '', instagram: p.instagram || '', account: p.account || '', logo: p.logo || null, piste: (p.piste_dettaglio || []).map(x => x.id), servizi: (p.servizi || []).map(s => ({ ...s, prezzo: String(s.prezzo ?? '').replace('.', ','), descrizione: s.descrizione || '', capacitaGiorno: String(s.capacitaGiorno ?? '') })), ...(p.aggiornato ? { aggiornato: p.aggiornato } : {}) } });
  cal.id = null; ultimo = ''; c.ridisegna();
}
function formModifica(c, p) {
  const d = mod.d, col = 'display:flex;flex-direction:column;gap:4px', griglia = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px';
  const campo = (et, o, k, tipo = 'text', extra = {}) => h('label', { class: 'campo', stile: col }, h('span', null, et), h('input', { type: tipo, value: o[k], 'data-campo': k, onInput: (e) => { o[k] = e.target.value; }, ...extra }));
  const scelta = (et, o, k, voci) => h('label', { class: 'campo', stile: col }, h('span', null, et), h('select', { 'data-campo': k, onChange: (e) => { o[k] = e.target.value; } }, voci.map(([v, t]) => h('option', { value: v, selected: o[k] === v ? true : null }, t))));
  const chiudi = () => { mod.id = null; mod.d = null; c.ridisegna(); };
  const cambiaLogo = async (file) => {
    mod.logo = 'Carico il logo…'; c.ridisegna();
    try { const u = await c.F.caricaLogoProfessionista(c.sessione, p.id, await logoPng(file)); if (mod.d === d) { d.logo = u; mod.logo = 'Logo pronto: premi Salva.'; } }
    catch (e) { if (mod.d === d) mod.logo = e.message; }
    c.ridisegna();
  };
  const salva = async () => {
    if (mod.invio) return;
    const servizi = d.servizi.filter(s => String(s.nome).trim() || String(s.prezzo).trim());
    if (servizi.some(s => !String(s.nome).trim() || !/^\d{1,4}([.,]\d{1,2})?$/.test(String(s.prezzo).trim()))) { mod.err = 'Ogni servizio ha un nome e un prezzo (0 se è compreso).'; return c.ridisegna(); }
    mod.invio = true; mod.err = ''; c.ridisegna();
    const { account, ...scheda } = d;
    let r = await c.F.modificaProfessionista(c.sessione, p.id, { ...scheda, sito: d.sito.trim(), servizi: servizi.map(s => ({ ...s, prezzo: String(s.prezzo).trim() })) });
    if (r && r.ok && account.trim().toLowerCase() !== (p.account || '').toLowerCase()) {
      r = await c.F.collegaProfessionista(c.sessione, p.id, account.trim());
      if (!r || !r.ok) { const n = (c.F.professionistiDirezione(c.sessione) || []).find(x => x.id === p.id); if (n && n.aggiornato) d.aggiornato = n.aggiornato;   // la scheda è già salvata: si riprova solo l'account
        r = { ok: false, motivo: 'Scheda salvata, account no. ' + ((r && r.motivo) || '') }; }
    }
    mod.invio = false;
    if (r && r.ok) { ultimo = '«' + d.nome.trim() + '»: salvato'; return chiudi(); }
    mod.err = (r && r.motivo) || 'Non salvato'; c.ridisegna();
  };
  return h('article', { class: 'kp-scheda', 'data-modifica-pro': p.id, stile: 'display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('h3', { stile: 'font-size:18px;margin:0' }, 'Modifica «' + p.nome + '»'),
    h('p', { class: 'testo2', stile: 'margin:0' }, (p.stato === 'Approvato' ? 'Quando salvi, la pagina su keipaddock.com cambia subito. ' : '') + 'Telefono e mail li vede solo KeiPRO.'),
    h('div', { stile: 'display:flex;gap:12px;align-items:center;flex-wrap:wrap' }, d.logo ? h('img', { src: d.logo, alt: 'Logo di ' + p.nome, stile: 'height:56px;max-width:180px;object-fit:contain' }) : h('span', { class: 'testo2' }, 'Nessun logo'),
      h('label', { class: 'btn' }, d.logo ? 'Cambia logo' : 'Carica logo', h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', 'data-logo-pro': '', hidden: true, onChange: (e) => { if (e.target.files.length) cambiaLogo(e.target.files[0]); } })),
      d.logo ? h('button', { class: 'btn-testo', type: 'button', onClick: () => { d.logo = null; mod.logo = ''; c.ridisegna(); } }, 'Togli') : null,
      mod.logo ? h('span', { class: 'testo2', role: 'status' }, mod.logo) : null),
    spunteAttivita(c, d),
    h('div', { stile: griglia }, campo('Nome', d, 'nome', 'text', { maxlength: 80 }), campo('Città o zona', d, 'zona'), campo('Regione', d, 'regione'),
      campo('Telefono', d, 'telefono', 'tel'), campo('Mail', d, 'email', 'email'), campo('Sito (https://…)', d, 'sito', 'url'), campo('Instagram, solo il nome', d, 'instagram')),
    h('div', null, campo('Account con cui entra nel suo gestionale (mail registrata su keipaddock.com)', d, 'account', 'email'), h('p', { class: 'testo2', stile: 'margin:4px 0 0' }, 'Con l’account cambia da solo la sua pagina e il suo calendario. Vuoto: nessun accesso.')),
    h('label', { class: 'campo', stile: col }, h('span', null, 'Descrizione'), h('textarea', { 'data-campo': 'descrizione', maxlength: 600, stile: 'min-height:88px;padding:10px 12px', onInput: (e) => { d.descrizione = e.target.value; } }, d.descrizione)),
    piste(c, d.piste, p.piste_dettaglio || [], mod.cerca),
    h('div', { stile: 'display:flex;flex-direction:column;gap:10px' }, h('span', null, 'Servizi'),
      d.servizi.map((s, i) => h('div', { 'data-servizio': String(i), stile: griglia + ';align-items:end' }, campo('Servizio', s, 'nome', 'text', { maxlength: 60 }), campo('Prezzo €', s, 'prezzo', 'text', { inputmode: 'decimal' }),
        scelta('Si paga', s, 'unita', [['a prenotazione', 'a prenotazione'], ['a pilota', 'a pilota']]), campo('Quanti al giorno', s, 'capacitaGiorno', 'text', { inputmode: 'numeric' }), h('label', { class: 'campo', stile: col + ';grid-column:1/-1' }, h('span', null, 'Cosa comprende (facoltativo)'), h('textarea', { 'data-campo': 'descrizione', maxlength: 400, rows: 3, onInput: (e) => { s.descrizione = e.target.value; } }, s.descrizione || '')),
        h('button', { class: 'btn-testo', type: 'button', onClick: () => { d.servizi.splice(i, 1); c.ridisegna(); } }, 'Togli il servizio'))),
      d.servizi.length < 12 ? h('div', null, h('button', { class: 'btn', type: 'button', 'data-piu-servizio': '', onClick: () => { d.servizi.push({ nome: '', prezzo: '', unita: 'a prenotazione', descrizione: '', capacitaGiorno: '1' }); c.ridisegna(); } }, 'Aggiungi un servizio')) : null),
    mod.err ? h('p', { role: 'alert', class: 'nota-ruolo' }, mod.err) : null,
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn', type: 'button', onClick: chiudi }, 'Annulla'),
      h('button', { class: 'btn pieno', type: 'button', 'data-salva-modifica': '', disabled: mod.invio ? true : null, onClick: salva }, mod.invio ? 'Salvo…' : 'Salva')));
}
function rimuovi(c, p) {
  return conferma({ titolo: 'Rimuovere «' + p.nome + '»?', etichetta: 'Rimuovi', azione: nomiAttivita(p, TIPI) + ' · ' + p.nome, perimetro: 'KeiPaddock · professionisti',
    conseguenze: ['Sparisce da keipaddock.com, dalle piste e da questo elenco; le prenotazioni già fatte restano.', 'La scheda intera resta nel registro con il motivo: si può ricreare.'],
    responsabilita: 'Direzione', campoMotivo: 'Motivo' }).then(async r => {
    if (!r) return;
    const e = await c.F.rimuoviProfessionista(c.sessione, p.id, r.motivo || '');
    ultimo = e && e.ok ? '«' + p.nome + '»: rimosso' : 'Non rimosso: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
  });
}

function decidi(c, p, stato) {
  const serveMotivo = stato === 'Rifiutato' || stato === 'Sospeso';
  const parola = { Approvato: p.stato === 'In attesa' ? 'Approvare' : 'Riattivare', Rifiutato: 'Rifiutare', Sospeso: 'Sospendere' }[stato];
  return conferma({ titolo: parola + ' «' + p.nome + '»?', etichetta: { Approvare: 'Approva', Riattivare: 'Riattiva', Rifiutare: 'Rifiuta', Sospendere: 'Sospendi' }[parola], azione: nomiAttivita(p, TIPI) + ' · ' + p.nome, perimetro: 'KeiPaddock · professionisti',
    conseguenze: [stato === 'Approvato' ? 'Compare su keipaddock.com con le piste che ha scelto; i piloti gli chiedono la giornata.' : 'Non compare più sul sito e non si prenota.', 'La decisione resta registrata con il tuo nome.'],
    responsabilita: 'Direzione', campoMotivo: serveMotivo ? 'Motivo (lo legge il professionista)' : null }).then(async r => {
    if (!r) return;
    const e = await c.F.decidiProfessionista(c.sessione, p.id, stato, r.motivo || '');
    ultimo = e && e.ok ? '«' + p.nome + '»: ' + stato.toLowerCase() : 'Non salvato: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
  });
}

// QUOTA-PRO-02 (Salvo, 23/12/2026): chi paga la quota, chi è incluso con Factory o Engine, chi è esentato dalla Direzione
const dataT = (d) => (d ? new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
function testoQuota(q) {
  if (!q) return 'Quota: stato non letto';
  if (q.stato === 'inclusa') return 'Quota: inclusa ' + ({ factory: 'con KartLab Factory', engine: 'con KartLab Engine', direzione: 'per decisione della Direzione · ' + (q.esente || '') }[q.con] || '') + (q.abbonamenti ? ' · ha ancora un abbonamento attivo su Stripe' : '');
  if (q.stato === 'pagata') return 'Quota: pagata, ' + (q.piano === 'annuale' ? 'piano annuale' : 'piano mensile') + (q.fine ? (q.disdetta ? ', disdetta: finisce il ' : ', si rinnova il ') + dataT(q.fine) : '') + (q.abbonamenti > 1 ? ' · ATTENZIONE: ' + q.abbonamenti + ' abbonamenti su Stripe' : '');
  return { non_riuscito: 'Quota: pagamento non riuscito, Stripe riprova', da_pagare: 'Quota: da pagare', non_dovuta: 'Quota: non dovuta, pagina non approvata' }[q.stato] || 'Quota: stato non letto';
}
function esenta(c, p, esente) {
  return conferma({ titolo: esente ? 'Esentare «' + p.nome + '» dalla quota?' : 'Togliere l’esenzione a «' + p.nome + '»?', etichetta: esente ? 'Esenta' : 'Togli l’esenzione', azione: 'Quota · ' + p.nome, perimetro: 'KeiPaddock · professionisti',
    conseguenze: [esente ? 'Non paga la quota finché non togli l’esenzione. Lui legge solo che la pagina è inclusa.' : 'Se non ha Factory o Engine la quota torna da pagare.'],
    responsabilita: 'Direzione', campoMotivo: esente ? 'Motivo (lo legge solo la Direzione)' : null }).then(async r => {
    if (!r) return;
    const e = await c.F.esentaQuota(c.sessione, p.id, esente, r.motivo || '');
    ultimo = e && e.ok ? '«' + p.nome + '»: ' + (esente ? 'esentato dalla quota' : 'esenzione tolta') : 'Non salvato: ' + ((e && e.motivo) || 'errore'); c.ridisegna();
  });
}

// CALENDARIO-PRO-01: il calendario si apre qui, con l'accesso della Direzione (nel Manager ci può essere un altro account)
// PRO-RICHIESTE-01: allo stesso modo le Prenotazioni, che per chi non ha ancora un account le legge solo la Direzione.
const cal = { id: null, voce: 'calendario' };
function apriGestionale(c, p, voce) { cal.id = p.id; cal.voce = voce; azzeraPrenotazioni(); mod.id = null; ultimo = ''; c.ridisegna(); }
function gestionale(c, p) {
  const pren = cal.voce === 'prenotazioni';
  if (!document.querySelector('link[data-area]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/area.css'; l.dataset.area = ''; document.head.append(l); }
  return h('article', { class: 'kp-scheda', [pren ? 'data-prenotazioni-di' : 'data-calendario-di']: p.id, stile: 'display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('div', { stile: 'display:flex;justify-content:space-between;align-items:center;gap:8px' }, h('h3', { stile: 'font-size:18px;margin:0' }, (pren ? 'Prenotazioni di «' : 'Calendario di «') + p.nome + '»'),
      h('button', { class: 'btn', type: 'button', [pren ? 'data-chiudi-prenotazioni' : 'data-chiudi-calendario']: '', onClick: () => { cal.id = null; c.ridisegna(); } }, 'Chiudi')),
    pren ? vPrenotazioniPro({ ridisegna: () => c.ridisegna(), cambiata: () => c.F.aggiornaProfessionistiDirezione && c.F.aggiornaProfessionistiDirezione() }, p.id) : vCalendarioPro(c, p.id));
}
function scheda(c, p) {
  if (cal.id === p.id) return gestionale(c, p);
  if (mod.id === p.id) return formModifica(c, p);
  const b = (t, stato, pieno) => h('button', { class: pieno ? 'btn pieno' : 'btn', 'data-decidi': stato, onClick: () => decidi(c, p, stato) }, t);
  const azioni = p.stato === 'In attesa' ? [b('Approva', 'Approvato', true), b('Rifiuta', 'Rifiutato')]
    : p.stato === 'Approvato' ? [b('Sospendi', 'Sospeso')] : [b('Riattiva', 'Approvato', true)];
  return h('article', { class: 'kp-scheda', 'data-pro': p.id, stile: 'display:flex;flex-direction:column;gap:6px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap' }, h('b', { stile: 'font-size:17px' }, p.nome),
      h('span', { class: 'testo2' }, [nomiAttivita(p, TIPI), p.zona, p.regione].filter(Boolean).join(' · '))),
    p.descrizione ? h('span', null, p.descrizione) : null,
    h('span', { class: 'testo2' }, [p.telefono, p.email].filter(Boolean).join(' · ') || 'Nessun contatto'),
    h('span', null, 'Piste: ' + ((p.piste_dettaglio || []).map(x => x.nome).join(', ') || 'nessuna scelta')),
    ...(p.servizi || []).map(s => h('span', { class: 'testo2' }, s.nome + ' · ' + eur(s.prezzo) + ' ' + s.unita + ' · ' + s.capacitaGiorno + ' al giorno')),
    (p.palmares || []).length ? h('span', { class: 'testo2' }, 'Palmarès: ' + p.palmares.map(x => (x.anno ? x.anno + ' ' : '') + x.titolo).join(' · ')) : null,
    p.motivo ? h('span', { class: 'testo2' }, 'Motivo: ' + p.motivo) : null,
    p.stato === 'Approvato' ? h('span', { 'data-quota': (p.quota || {}).stato || 'non-letta' }, testoQuota(p.quota)) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn', type: 'button', 'data-modifica': p.id, onClick: () => apriModifica(c, p) }, 'Modifica'),
      p.stato === 'Approvato' ? [h('button', { class: p.richieste_attesa ? 'btn pieno' : 'btn', type: 'button', 'data-prenotazioni': p.id, onClick: () => apriGestionale(c, p, 'prenotazioni') }, p.richieste_attesa ? 'Prenotazioni · ' + p.richieste_attesa + ' da gestire' : 'Prenotazioni'),
        h('button', { class: 'btn', type: 'button', 'data-calendario': p.id, onClick: () => apriGestionale(c, p, 'calendario') }, 'Calendario'),
        p.quota && p.quota.esente ? h('button', { class: 'btn', type: 'button', 'data-esenta': 'no', onClick: () => esenta(c, p, false) }, 'Togli l’esenzione')
          : p.quota && p.quota.stato === 'da_pagare' ? h('button', { class: 'btn', type: 'button', 'data-esenta': 'si', onClick: () => esenta(c, p, true) }, 'Esenta dalla quota') : null] : null, azioni, h('button', { class: 'btn', 'data-rimuovi': p.id, stile: 'color:var(--stop, #B42318)', onClick: () => rimuovi(c, p) }, 'Rimuovi')));
}

export default {
  id: 'professionisti-dir', titolo: 'Professionisti', icona: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', gruppo: 'Persone',
  render(c) {
    const T = testa('Professionisti', 'Professionisti', 'Meccanici, motoristi, team, coach e fotografi affiliati a KeiPRO. Si affiliano da keipaddock.com o li crea la Direzione da qui; decide e rimuove la Direzione.');
    if (!(c.sessione && c.sessione.interno === 'dir') && !(c.sessione && c.sessione.interno === 'adm')) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Le affiliazioni le vede solo la Direzione.'));
    const l = c.F.professionistiDirezione ? c.F.professionistiDirezione(c.sessione) : null;
    if (l === undefined) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (l === null) return h('div', { class: 'kp' }, T, h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database. Ricarica la pagina.'));
    const gruppo = (titolo, xs) => h('section', { 'data-gruppo': titolo, stile: 'display:flex;flex-direction:column;gap:10px' },
      h('h2', { stile: 'font-size:20px;margin:8px 0 0' }, titolo + ' · ' + xs.length), xs.length ? xs.map(p => scheda(c, p)) : h('p', { class: 'testo2' }, 'Nessuno.'));
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px;max-width:900px' }, T,
      ultimo ? h('p', { role: 'status', class: 'esito' }, ultimo) : null,
      nuovo.aperto ? formNuovo(c) : h('div', null, h('button', { class: 'btn pieno', type: 'button', 'data-nuovo': '1', onClick: () => { nuovo.aperto = true; ultimo = ''; c.ridisegna(); } }, 'Nuovo professionista')),
      gruppo('Da approvare', l.filter(p => p.stato === 'In attesa')),
      gruppo('Affiliati', l.filter(p => p.stato === 'Approvato')),
      gruppo('Sospesi e rifiutati', l.filter(p => p.stato === 'Sospeso' || p.stato === 'Rifiutato')));
  },
};
