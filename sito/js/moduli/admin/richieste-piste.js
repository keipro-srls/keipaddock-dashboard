// AGGIUNGI-01 (12/12/2026) · Partner e Commerciale › Richieste delle piste: chi chiede di portare la pista su KeiPaddock da keipaddock.com/#aggiungi-pista.
// Solo la Direzione (keipaddock.richieste_piste_direzione, richiesta_pista_stato).
import { h } from '../../core/ui.js';
import { testa } from './_kp.js';

const STATI = ['Nuova', 'Contattata', 'Entrata', 'Archiviata'];
export default {
  id: 'richieste-piste', titolo: 'Richieste delle piste', icona: 'M12 5v14M5 12h14', gruppo: 'Persone',
  render(c) {
    const T = testa('Partner e Commerciale', 'Richieste delle piste', 'Le piste che chiedono di entrare da keipaddock.com. Le richiami tu: il contatto è quello che hanno lasciato.');
    if (!(c.sessione && ['dir', 'adm'].includes(c.sessione.interno))) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Le richieste le vede solo la Direzione.'));
    const l = c.F.richiestePiste ? c.F.richiestePiste() : null;
    if (l === undefined) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (l === null) return h('div', { class: 'kp' }, T, h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database. Ricarica la pagina.'));
    const scheda = (r) => h('article', { 'data-richiesta': r.id, stile: 'display:flex;flex-direction:column;gap:6px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)' },
      h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap' }, h('b', { stile: 'font-size:17px' }, r.pista + ' · ' + r.citta), h('span', { class: 'testo2' }, new Date(r.creato).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))),
      h('span', null, r.nome + ' · ', /@/.test(r.contatto) ? h('a', { href: 'mailto:' + r.contatto }, r.contatto) : h('a', { href: 'tel:' + r.contatto.replace(/\s/g, '') }, r.contatto)),
      h('span', { class: 'testo2' }, [r.kart != null ? r.kart + ' kart' : null, (r.attivita || []).join(', ') || null].filter(Boolean).join(' · ') || '—'),
      r.nota ? h('span', null, r.nota) : null,
      h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap' }, STATI.map(s => h('button', { class: s === r.stato ? 'btn pieno' : 'btn', 'aria-pressed': String(s === r.stato), 'data-stato': s,
        onClick: async () => { await c.F.statoRichiestaPista(r.id, s); c.ridisegna(); } }, s))));
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:12px;max-width:900px' }, T,
      l.length ? l.map(scheda) : h('p', { class: 'testo2' }, 'Ancora nessuna richiesta.'));
  },
};
