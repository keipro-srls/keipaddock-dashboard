// PRO-02 · Partner e Commerciale › Professionisti (Salvo, 11/12/2026: «la dobbiamo gestire noi… si devono affiliare a noi»).
// Meccanici, team, coach e fotografi si affiliano da keipaddock.com; qui la Direzione li approva, rifiuta o sospende (con il motivo).
// Il database (keipaddock.professionisti_direzione, professionista_decidi) rifiuta chi non è Direzione o Amministratore.
import { h, conferma } from '../../core/ui.js';
import { testa } from './_kp.js';

const TIPI = { meccanico: 'Meccanico', team: 'Team', coach: 'Coach', foto: 'Foto e video' };
const eur = (v) => (Number.isInteger(Number(v)) ? String(Number(v)) : Number(v).toFixed(2).replace('.', ',')) + ' €';
let ultimo = '';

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
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioni));
}

export default {
  id: 'professionisti-dir', titolo: 'Professionisti', icona: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', gruppo: 'Persone',
  render(c) {
    const T = testa('Partner e Commerciale', 'Professionisti', 'Meccanici, team, coach e fotografi affiliati a KeiPRO. Si affiliano da keipaddock.com/nuovo/#area-pro; decide la Direzione.');
    if (!(c.sessione && c.sessione.interno === 'dir') && !(c.sessione && c.sessione.interno === 'adm')) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Le affiliazioni le vede solo la Direzione.'));
    const l = c.F.professionistiDirezione ? c.F.professionistiDirezione(c.sessione) : null;
    if (l === undefined) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (l === null) return h('div', { class: 'kp' }, T, h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database. Ricarica la pagina.'));
    const gruppo = (titolo, xs) => h('section', { 'data-gruppo': titolo, stile: 'display:flex;flex-direction:column;gap:10px' },
      h('h2', { stile: 'font-size:20px;margin:8px 0 0' }, titolo + ' · ' + xs.length), xs.length ? xs.map(p => scheda(c, p)) : h('p', { class: 'testo2' }, 'Nessuno.'));
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px;max-width:900px' }, T,
      ultimo ? h('p', { role: 'status', class: 'esito' }, ultimo) : null,
      gruppo('Da approvare', l.filter(p => p.stato === 'In attesa')),
      gruppo('Affiliati', l.filter(p => p.stato === 'Approvato')),
      gruppo('Sospesi e rifiutati', l.filter(p => p.stato === 'Sospeso' || p.stato === 'Rifiutato')));
  },
};
