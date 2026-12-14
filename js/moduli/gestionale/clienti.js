// Clienti · decisione 8: scheda essenziale; unione delle identità senza trasferimento dei consensi.
// 0.2: dati dalla sede selezionata (visite, mancate presentazioni, lingua, marcatori), ricerca.
import { h, ICONE, tabella, notaRuolo } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { testata, nessunDato } from './_voce.js';

let cerca = '';
export default {
  id: 'clienti', titolo: 'Clienti', icona: ICONE.clienti,
  render(c) {
    const d = c.dati;
    if (!d || !d.sede) return h('div', null, testata(c, 'clienti', 'Clienti'), nessunDato(c));
    const sede = d.sede;
    const per = new Map();
    for (const b of sede.prenotazioni) { if (!b.cliente) continue; const x = per.get(b.cliente) || { visite: 0, mancate: 0, ultima: null, prossima: null }; if (b.stato === 'Completata') { x.visite++; if (!x.ultima || b.data > x.ultima) x.ultima = b.data; } if (b.stato === 'Mancata presentazione') x.mancate++; if (M.VALIDE.includes(b.stato) && b.data >= c.F.oggi() && (!x.prossima || b.data < x.prossima)) x.prossima = b.data; per.set(b.cliente, x); }
    const q = cerca.trim().toLowerCase();
    const righe = sede.clienti.filter(x => !q || (x.nome + ' ' + x.telefono + ' ' + x.email).toLowerCase().includes(q)).map(x => ({ ...x, ...(per.get(x.id) || { visite: 0, mancate: 0, ultima: null, prossima: null }) }))
      .sort((a, b) => b.visite - a.visite || a.nome.localeCompare(b.nome)).slice(0, 100);
    return h('div', { stile: 'display:flex;flex-direction:column;gap:18px' },
      testata(c, 'clienti', 'Clienti', sede.nome),
      notaRuolo('', 'Solo i clienti di questa sede. Email, telefoni e giri dei clienti negli altri circuiti non sono mai visibili. I consensi non si trasferiscono quando si uniscono due identità.'),
      h('div', { class: 'campo compatto cerca-campo' }, h('label', { for: 'cl-cerca' }, 'Cerca'), h('input', { id: 'cl-cerca', type: 'search', value: cerca, placeholder: 'Nome, telefono o email', onChange: e => { cerca = e.target.value; c.ridisegna(); } })),
      h('p', { class: 'piccolo' }, sede.clienti.length + ' clienti · mostrati i primi 100 per numero di visite'),
      tabella([{ t: 'Cliente', v: r => r.nome }, { t: 'Telefono', v: r => r.prefisso + ' ' + r.telefono }, { t: 'Visite', num: true, v: r => String(r.visite) }, { t: 'Mancate presentazioni', num: true, v: r => String(r.mancate) },
        { t: 'Lingua', v: r => r.lingua === 'en' ? 'Inglese' : 'Italiano' }, { t: 'Consensi', v: r => 'Servizio' + (r.consensi.commerciali ? ' · Commerciali' : '') }, { t: 'Ultima visita', v: r => r.ultima ? M.dataBreve(r.ultima) : 'Nessuna' }, { t: 'Prossima', v: r => r.prossima ? M.dataBreve(r.prossima) : '—' }], righe));
  },
};
