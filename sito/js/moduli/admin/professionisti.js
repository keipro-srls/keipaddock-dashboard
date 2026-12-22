// PRO-02 · Partner e Commerciale › Professionisti (Salvo, 11/12/2026: «la dobbiamo gestire noi… si devono affiliare a noi»).
// Meccanici, team, coach e fotografi si affiliano da keipaddock.com; qui la Direzione li approva, rifiuta o sospende (con il motivo).
// Il database (keipaddock.professionisti_direzione, professionista_decidi) rifiuta chi non è Direzione o Amministratore.
import { h, conferma } from '../../core/ui.js';
import * as L from '../../core/kartlab-lettura.js';
import { testa } from './_kp.js';

const TIPI = { meccanico: 'Meccanico', preparatore: 'Motorista e preparatore', team: 'Team', coach: 'Coach', foto: 'Foto e video' };
const eur = (v) => (Number.isInteger(Number(v)) ? String(Number(v)) : Number(v).toFixed(2).replace('.', ',')) + ' €';
let ultimo = '';
// PRO-DIR-01 (Salvo, 13/12/2026 11:05: «devo avere la possibilità di creare e rimuovere i professionisti»)
const nuovo = { aperto: false, err: '', piste: null, inCorso: false, d: { tipo: 'meccanico', nome: '', telefono: '', email: '', zona: '', regione: 'Sicilia', descrizione: '', piste: [], servizio: '', prezzo: '', unita: 'a prenotazione' } };
function pisteAttive(c) {
  if (nuovo.piste || nuovo.inCorso) return nuovo.piste;
  if (L.stato() !== 'pronta') { nuovo.piste = [{ id: 'demo-1', nome: 'Circuito di esempio' }]; return nuovo.piste; }
  nuovo.inCorso = true;
  L.leggiTabella('comune.circuiti', 'id,nome,stato', 'nome.asc').then(l => { nuovo.piste = (l || []).filter(x => x.stato === 'attivo'); nuovo.inCorso = false; c.ridisegna(); },
    () => { nuovo.piste = []; nuovo.inCorso = false; c.ridisegna(); });
  return null;
}
function formNuovo(c) {
  const d = nuovo.d;
  const campo = (et, k, tipo = 'text', extra = {}) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et),
    h('input', { type: tipo, value: d[k], 'data-campo': k, onInput: (e) => { d[k] = e.target.value; }, ...extra }));
  const piste = pisteAttive(c);
  const salva = async () => {
    nuovo.err = '';
    const servizi = d.servizio.trim() ? [{ nome: d.servizio.trim(), prezzo: String(d.prezzo || '').trim(), unita: d.unita }] : [];
    const r = await c.F.creaProfessionista(c.sessione, { tipo: d.tipo, nome: d.nome, telefono: d.telefono, email: d.email, zona: d.zona, regione: d.regione, descrizione: d.descrizione, piste: d.piste, servizi });
    if (r && r.ok) { ultimo = '«' + d.nome.trim() + '»: creato e affiliato'; nuovo.aperto = false; nuovo.d = { ...nuovo.d, nome: '', telefono: '', email: '', zona: '', descrizione: '', piste: [], servizio: '', prezzo: '' }; }
    else nuovo.err = (r && r.motivo) || 'Non salvato';
    c.ridisegna();
  };
  return h('section', { 'data-nuovo-pro': '1', stile: 'display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('h2', { stile: 'font-size:20px;margin:0' }, 'Nuovo professionista'),
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Nasce già approvato e compare su keipaddock.com nelle piste scelte. Telefono e mail li vede solo KeiPRO.'),
    h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Che cosa fa'),
      h('select', { 'data-campo': 'tipo', onChange: (e) => { d.tipo = e.target.value; } }, Object.entries(TIPI).map(([k, t]) => h('option', { value: k, selected: d.tipo === k ? true : null }, t)))),
    campo('Nome o nome del team', 'nome', 'text', { maxlength: 80, required: true }),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px' },
      campo('Telefono', 'telefono', 'tel'), campo('Mail', 'email', 'email'), campo('Zona (città)', 'zona'), campo('Regione', 'regione')),
    h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Descrizione (facoltativa)'),
      h('textarea', { 'data-campo': 'descrizione', maxlength: 600, onInput: (e) => { d.descrizione = e.target.value; } }, d.descrizione)),
    h('fieldset', { stile: 'border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:12px' }, h('legend', { stile: 'margin-bottom:6px' }, 'Piste dove lavora'),
      piste === null ? h('span', { class: 'testo2' }, 'Carico le piste…') : piste.length ? piste.map(p => h('label', { stile: 'display:flex;gap:6px;align-items:center' },
        h('input', { type: 'checkbox', value: p.id, checked: d.piste.includes(p.id) ? true : null, onChange: (e) => { d.piste = e.target.checked ? [...d.piste, p.id] : d.piste.filter(x => x !== p.id); } }), p.nome))
        : h('span', { class: 'testo2' }, 'Nessuna pista visibile su KeiPaddock.')),
    h('div', { stile: 'display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px' },
      campo('Servizio (facoltativo, es. Assistenza per la giornata)', 'servizio'), campo('Prezzo €', 'prezzo', 'text', { inputmode: 'decimal' }),
      h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, 'Si paga'),
        h('select', { onChange: (e) => { d.unita = e.target.value; } }, [['a prenotazione', 'a prenotazione'], ['a pilota', 'a pilota']].map(([v, t]) => h('option', { value: v, selected: d.unita === v ? true : null }, t))))),
    nuovo.err ? h('p', { role: 'alert', class: 'nota-ruolo' }, nuovo.err) : null,
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn', type: 'button', onClick: () => { nuovo.aperto = false; nuovo.err = ''; c.ridisegna(); } }, 'Annulla'),
      h('button', { class: 'btn pieno', type: 'button', 'data-crea-pro': '1', onClick: salva }, 'Crea professionista')));
}
function rimuovi(c, p) {
  return conferma({ titolo: 'Rimuovere «' + p.nome + '»?', etichetta: 'Rimuovi', azione: (TIPI[p.tipo] || p.tipo) + ' · ' + p.nome, perimetro: 'KeiPaddock · professionisti',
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
  return conferma({ titolo: parola + ' «' + p.nome + '»?', etichetta: { Approvare: 'Approva', Riattivare: 'Riattiva', Rifiutare: 'Rifiuta', Sospendere: 'Sospendi' }[parola], azione: (TIPI[p.tipo] || p.tipo) + ' · ' + p.nome, perimetro: 'KeiPaddock · professionisti',
    conseguenze: [stato === 'Approvato' ? 'Compare su keipaddock.com e nelle piste che ha scelto; i piloti lo aggiungono alla prenotazione.' : 'Non compare più sul sito e non si prenota.', 'La decisione resta registrata con il tuo nome.'],
    responsabilita: 'Direzione', campoMotivo: serveMotivo ? 'Motivo (lo legge il professionista)' : null }).then(async r => {
    if (!r) return;
    const e = await c.F.decidiProfessionista(c.sessione, p.id, stato, r.motivo || '');
    ultimo = e && e.ok ? '«' + p.nome + '»: ' + stato.toLowerCase() : 'Non salvato: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
  });
}

function scheda(c, p) {
  const b = (t, stato, pieno) => h('button', { class: pieno ? 'btn pieno' : 'btn', 'data-decidi': stato, onClick: () => decidi(c, p, stato) }, t);
  const azioni = p.stato === 'In attesa' ? [b('Approva', 'Approvato', true), b('Rifiuta', 'Rifiutato')]
    : p.stato === 'Approvato' ? [b('Sospendi', 'Sospeso')] : [b('Riattiva', 'Approvato', true)];
  return h('article', { class: 'kp-scheda', 'data-pro': p.id, stile: 'display:flex;flex-direction:column;gap:6px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap' }, h('b', { stile: 'font-size:17px' }, p.nome),
      h('span', { class: 'testo2' }, [TIPI[p.tipo] || p.tipo, p.zona, p.regione].filter(Boolean).join(' · '))),
    p.descrizione ? h('span', null, p.descrizione) : null,
    h('span', { class: 'testo2' }, [p.telefono, p.email].filter(Boolean).join(' · ') || 'Nessun contatto'),
    h('span', null, 'Piste: ' + ((p.piste_dettaglio || []).map(x => x.nome).join(', ') || 'nessuna scelta')),
    ...(p.servizi || []).map(s => h('span', { class: 'testo2' }, s.nome + ' · ' + eur(s.prezzo) + ' ' + s.unita + ' · ' + s.capacitaGiorno + ' al giorno')),
    (p.palmares || []).length ? h('span', { class: 'testo2' }, 'Palmarès: ' + p.palmares.map(x => (x.anno ? x.anno + ' ' : '') + x.titolo).join(' · ')) : null,
    p.motivo ? h('span', { class: 'testo2' }, 'Motivo: ' + p.motivo) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioni, h('button', { class: 'btn', 'data-rimuovi': p.id, stile: 'color:var(--stop, #B42318)', onClick: () => rimuovi(c, p) }, 'Rimuovi')));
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
