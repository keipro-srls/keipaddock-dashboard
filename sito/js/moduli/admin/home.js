// Home della Direzione · tavola 05 (KEI-GRA-01.1) · Struttura funzionale §5.4 e D4.
// Tre fasce: Da decidere · A rischio o fermo · Andamento. Nessun dato personale, nessun punteggio dei partner.
import { h, icona, ICONE, STATI, notaRuolo } from '../../core/ui.js';
import { vistaAdmin } from '../../core/permessi.js';

const LV = { dec: 1, warn: 2, sec: 3, stop: 4 };
const nn = n => n === 1 ? '1 voce' : n + ' voci';

function scheda(v, puoAgire) {
  const s = STATI[v.st];
  const fermo = v.st === 'stop';
  const href = v.sez === 'partner' && v.partnerId ? '#/admin/partner/' + v.partnerId : '#/admin/' + v.sez;
  return h('article', { class: 'scheda' + (fermo ? ' fermo' : ''), 'data-voce': v.id },
    h('div', { class: 'r1' }, h('span', { class: 'sogg' }, v.sogg),
      h('span', { class: 'quando', stile: v.urgente ? 'color:var(--' + (v.st === 'sec' ? 'stop' : v.st) + ')' : '' }, icona(ICONE.orologio, 14, { spessore: '2' }), v.quando)),
    h('div', { class: 'r2' }, icona(s.d, 18, { spessore: '2', label: s.parola, colore: 'var(--' + (v.st === 'sec' ? 'stop' : v.st) + ')' }), h('b', null, v.titolo)),
    h('p', { class: 'perche' }, v.perche),
    h('div', { class: 'r3' },
      h('span', { stile: 'display:flex;gap:6px;flex-wrap:wrap' }, h('span', { class: 'etichetta ' + s.cls }, v.tag),
        v.nota ? h('span', { class: 'etichetta bordo' }, v.nota) : null),
      puoAgire ? h('a', { class: 'btn' + (v.urgente ? ' pieno' : ''), href }, v.azione) : null));
}

export default {
  id: 'home', titolo: 'Home', icona: ICONE.home, decisioni: '3',
  render({ sessione, F, conP0 }) {
    const vista = vistaAdmin(sessione, 'home');
    const r = sessione.interno, tec = r === 'tec', ass = r === 'ass', piena = vista === 'completa';
    const voci = F.vociHome(sessione, conP0);
    const dec = tec ? [] : voci.filter(v => v.fascia === 'dec');
    const risk = voci.filter(v => v.fascia === 'risk' && (!tec || v.sez === 'operativita'));
    const ord = (a, b) => (LV[b.st] || 0) - (LV[a.st] || 0);
    const p0 = risk.some(v => v.st === 'stop');

    const titolo = piena
      ? (p0 ? '1 incidente P0 in corso. Le voci ordinarie restano nelle sezioni.' :
        !dec.length && !risk.length ? 'Niente da decidere. La piattaforma è regolarmente operativa.' :
          (dec.length ? (dec.length === 1 ? '1 decisione aperta' : dec.length + ' decisioni aperte') : 'Niente da decidere') + ', ' +
          (risk.length ? (risk.length === 1 ? '1 situazione a rischio' : risk.length + ' situazioni a rischio') : 'niente a rischio') + ', nessun incidente P0')
      : tec ? (risk.length ? (risk.length === 1 ? '1 incidente a rischio o fermo' : risk.length + ' incidenti a rischio o fermo') : 'Nessun incidente a rischio o fermo')
        : (dec.length ? nn(dec.length) + ' da decidere' : 'Niente da decidere') + ' · ' + (risk.length ? risk.length + ' a rischio o fermo' : 'niente a rischio o fermo');

    const fascia = (tit, items, puntino, vuotoT, vuotoD) => h('section', { class: 'fascia', 'aria-label': tit },
      h('div', { class: 'fascia-tit' }, h('span', { class: 'pt', stile: 'background:' + puntino }), h('h2', { class: 'h-blk' }, tit), items.length ? h('span', { class: 'n' }, nn(items.length)) : null),
      items.length ? items.slice().sort(ord).map(v => scheda(v, piena || (tec && v.sez === 'operativita')))
        : h('div', { class: 'vuoto' }, h('span', { class: 'ok' }, icona(ICONE.spunta, 14, { spessore: '2.8' })), h('span', null, h('b', null, vuotoT), h('span', { class: 'piccolo' }, vuotoD))));

    const partner = sessione.interno === 'tec' ? [] : F.partnerElenco(sessione);
    const conta = (s) => partner.filter(p => p.vita === s).length;
    const tiles = [
      ['Circuiti in esercizio', partner.length ? conta('eser') + ' di ' + partner.length : 'Non disponibile', conta('att') + ' in attivazione · ' + conta('sosp') + ' sospeso', false],
      ['Prenotazioni', 'Provvisorio', '1 giornata non chiusa: totali non definitivi', true],
      ['Incidenti aperti', String(F.incidenti(sessione).length), 'Nessun P0 · 1 P2 · 1 P3', false],
      ['Comunicazioni', 'Fase 0 → 1', '1 passaggio di fase in attesa', true],
    ];

    return h('div', { stile: 'display:flex;flex-direction:column;gap:22px' },
      h('div', { stile: 'display:flex;flex-direction:column;gap:4px' },
        h('p', { class: 'data' }, 'Domenica 29 novembre · ' + F.ora() + ' · dati dimostrativi'),
        h('h1', { class: 'h-pag', id: 'titolo-home' }, titolo)),
      ass ? notaRuolo('Assistenza ·', 'Sola lettura secondo la matrice D4: le tre fasce della Home, senza azioni. Le voci di Economia e Conformità non compaiono.') : null,
      tec ? notaRuolo('Tecnico ·', 'Vista parziale secondo la matrice D4: solo la fascia «A rischio o fermo», limitata agli incidenti, con il collegamento a Operatività.') : null,
      h('div', { class: 'fasce' + (p0 ? ' p0' : ''), stile: tec ? 'grid-template-columns:minmax(0,1fr)' : '' },
        tec ? null : fascia('Da decidere', dec, 'var(--dec)', 'Niente da decidere', 'Nessuna approvazione, soglia o scadenza in attesa.'),
        fascia('A rischio o fermo', risk, p0 ? 'var(--stop)' : 'var(--warn)', 'Niente a rischio o fermo', tec ? 'Nessun incidente aperto sopra P2.' : 'Nessun incidente aperto sopra P2, nessuna soglia superata.')),
      tec ? null : h('section', { class: 'fascia', 'aria-label': 'Andamento' },
        h('div', { class: 'fascia-tit', stile: 'justify-content:space-between' }, h('h2', { class: 'h-blk' }, 'Andamento · ultimi 7 giorni'),
          piena ? h('a', { class: 'btn-testo', href: '#/admin/economia' }, 'Apri i rapporti') : null),
        h('div', { class: 'numeri' }, tiles.map(([l, v, n, na]) => h('div', null, h('span', { class: 'piccolo' }, l), h('span', { class: 'v' + (na ? ' na' : '') }, v), h('span', { class: 'piccolo' }, n))))));
  },
};
