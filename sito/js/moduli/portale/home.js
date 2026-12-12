// KeiPaddock · home e ricerca (concept IKB-00). Due strade: kart a noleggio oppure il proprio kart (prove libere).
// Solo circuiti pubblicati e non sospesi, ordine alfabetico, nessun posizionamento a pagamento. La posizione non si chiede.
import { h } from '../../core/ui.js';
import { L, T, euro, guscio, passaggio } from './comune.js';

const f = { tipo: 'noleggio', regione: '', data: '', piloti: 1 };
/** Ingresso diretto (es. «Prove libere col tuo kart» dal piè di pagina). */
export const impostaTipo = (t) => { f.tipo = t; };
export const impostaPiloti = (n) => { f.tipo = 'noleggio'; f.piloti = n; };
const NS = 'http://www.w3.org/2000/svg';
function ico(d, size = 18) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); return s;
}
const FRECCIA = 'M9 5l7 7-7 7';

function scheda(x) {
  const prezzo = f.tipo === 'noleggio' ? x.da : x.daProve;
  return h('a', { class: 'ik-circ', href: '#/portale/c/' + x.slug + (f.tipo === 'kart-proprio' ? '?tipo=kart-proprio' : ''), 'data-circuito': x.slug,
    onClick: () => { passaggio.ricerca = { ...f }; } },
    h('span', { class: 'ik-circ-foto' }, x.foto ? h('img', { src: x.foto, alt: '', loading: 'lazy', decoding: 'async', width: 600, height: 400 }) : null,
      x.apertoOggi ? h('span', { class: 'ik-badge' }, L('Aperto oggi', 'Open today')) : null),
    h('span', { class: 'ik-circ-corpo' },
      h('span', { class: 'ik-circ-r1' }, h('b', { class: 'mz-nome' }, x.nome),
        x.voto ? h('span', { class: 'ik-voto', 'aria-label': L('Voto medio ', 'Average rating ') + String(x.voto.media).replace('.', ',') + L(' su 5, ', ' out of 5, ') + x.voto.n + L(' recensioni verificate', ' verified reviews') },
          '★ ', String(x.voto.media).replace('.', ','), h('span', { class: 'ik-tenue' }, ' · ' + x.voto.n)) : null),
      h('span', { class: 'piccolo' }, x.provincia + ' · ' + L('pista di ', 'track ') + String(x.lunghezza).replace('.', ',') + ' m'),
      h('span', { class: 'ik-circ-prezzo' },
        prezzo === null ? h('span', { class: 'piccolo' }, L('Prezzo non disponibile', 'Price not available'))
          : [h('span', { class: 'piccolo' }, L('da ', 'from ')), h('span', { class: 'ik-num' }, euro(prezzo).replace(',00', '')),
            h('span', { class: 'piccolo' }, f.tipo === 'noleggio' ? L(' a pilota · in pista', ' per driver · at the track') : L(' a pilota · in pista', ' per driver · at the track'))])));
}

export default function home(c) {
  const servizio = f.tipo === 'noleggio' ? 'noleggio' : 'prove';
  const lista = c.F.circuitiPubblici({ regione: f.regione, servizio, data: f.data });
  const tutti = c.F.circuitiPubblici({});
  const regioni = [...new Set(tutti.map(x => x.regione).filter(Boolean))].sort();
  const cerca = () => { c.ridisegna(); requestAnimationFrame(() => { const r = document.getElementById('ik-risultati'); if (r) { r.scrollIntoView({ behavior: 'smooth', block: 'start' }); r.focus({ preventScroll: true }); } }); };

  const tipo = h('div', { class: 'ik-seg', role: 'radiogroup', 'aria-label': L('Come corri', 'How you race') },
    [['noleggio', L('Noleggio', 'Rental kart')], ['kart-proprio', L('Con il mio kart', 'My own kart')]].map(([id, t]) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': f.tipo === id ? 'true' : 'false', 'data-ik-tipo': id, onClick: () => { f.tipo = id; c.ridisegna(); document.querySelector('[data-ik-tipo="' + id + '"]')?.focus(); } }, t)));

  const piloti = f.tipo === 'noleggio' ? h('div', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l', id: 'ik-pil-l' }, L('Piloti', 'Drivers')),
    h('div', { class: 'ik-stepper', role: 'group', 'aria-labelledby': 'ik-pil-l' },
      h('button', { type: 'button', 'aria-label': L('Un pilota in meno', 'One driver less'), disabled: f.piloti <= 1 ? true : null, onClick: () => { f.piloti = Math.max(1, f.piloti - 1); c.ridisegna(); document.querySelector('[data-pil="meno"]')?.focus(); }, 'data-pil': 'meno' }, '−'),
      h('b', { class: 'ik-num', 'aria-live': 'polite' }, String(f.piloti)),
      h('button', { type: 'button', 'aria-label': L('Un pilota in più', 'One more driver'), disabled: f.piloti >= 12 ? true : null, onClick: () => { f.piloti = Math.min(12, f.piloti + 1); c.ridisegna(); document.querySelector('[data-pil="piu"]')?.focus(); }, 'data-pil': 'piu' }, '+'))) : null;

  const ricerca = h('div', { class: 'ik-cerca', role: 'search' }, tipo,
    h('div', { class: 'ik-cerca-campi' },
      h('label', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l' }, L('Dove', 'Where')),
        h('select', { id: 'pf-reg', onChange: e => { f.regione = e.target.value; } }, [['', L('Tutte le regioni', 'All regions')], ...regioni.map(r => [r, r])].map(([v, t]) => h('option', { value: v, selected: f.regione === v ? true : null }, t)))),
      h('label', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l' }, L('Quando', 'When')),
        h('input', { id: 'pf-data', type: 'date', value: f.data, min: c.F.oggi ? c.F.oggi() : null, onChange: e => { f.data = e.target.value; } })),
      piloti,
      h('button', { type: 'button', class: 'btn pieno grande ik-cerca-btn', onClick: cerca }, L('Cerca', 'Search'))),
    h('p', { class: 'ik-cerca-nota' }, f.tipo === 'noleggio'
      ? L('Il turno lo paghi in pista, al circuito. Online solo il video, se lo vuoi.', 'You pay the session at the track. Online only the video, if you want it.')
      : L('Mezza giornata o giornata intera con il tuo kart. Per le prove libere non serve la licenza.', 'Half or full day with your own kart. No licence needed for practice.')));

  const eroe = h('section', { class: 'ik-eroe' },
    h('img', { class: 'ik-eroe-foto', src: 'assets/portale/foto/kart-tramonto.jpg', alt: '', width: 1200, height: 800, fetchpriority: 'high' }),
    h('div', { class: 'ik-eroe-velo', 'aria-hidden': 'true' }),
    h('div', { class: 'ik-eroe-t' },
      h('h1', { class: 'h-pag' }, L('Stasera,', 'Tonight,'), h('br'), h('span', { class: 'ik-tenue-foto' }, L('in pista.', 'on track.'))),
      h('p', null, L('Trovi il circuito, prenoti il turno e lo paghi in pista.', 'Find the circuit, book the session and pay at the track.'))),
    ricerca);

  const risultati = h('section', { class: 'ik-sez', id: 'ik-risultati', tabindex: '-1', 'aria-labelledby': 'ik-ris-t' },
    h('div', { class: 'ik-sez-t' }, h('div', null, h('div', { class: 'ik-occ' }, f.tipo === 'noleggio' ? L('Kart a noleggio', 'Rental karts') : L('Prove libere con il tuo kart', 'Practice with your own kart')),
      h('h2', { id: 'ik-ris-t' }, lista.length + ' ' + (lista.length === 1 ? L('circuito', 'circuit') : L('circuiti', 'circuits')) + (f.data ? L(' aperti quel giorno.', ' open that day.') : '.'))),
      h('p', { class: 'piccolo', role: 'status' }, L('Ordine alfabetico, nessun posizionamento a pagamento.', 'Alphabetical order, no paid placement.'))),
    lista.length ? h('div', { class: 'ik-griglia' }, lista.map(scheda))
      : h('div', { class: 'vuoto' }, h('span', null, h('b', null, L('Nessun circuito con questi filtri', 'No circuit with these filters')), h('span', { class: 'piccolo' }, L('Prova un’altra data o un’altra regione.', 'Try another date or region.')))));

  const evidenza = h('a', { class: 'ik-evid', href: '#/portale/gare/memorial' },
    h('img', { src: 'assets/portale/foto/kart-curva.jpg', alt: '', loading: 'lazy', width: 1200, height: 800 }), h('span', { class: 'ik-eroe-velo', 'aria-hidden': 'true' }),
    h('span', { class: 'ik-evid-t' }, h('span', { class: 'ik-chip-rosso' }, L('GARA IN EVIDENZA', 'FEATURED RACE')),
      h('b', null, '1° Trofeo KartLab Pro'), h('span', { class: 'ik-evid-sot' }, 'Memorial Enzo Patinella'),
      h('span', { class: 'piccolo' }, L('Circuito Internazionale di Triscina · domenica 19 settembre 2027', 'Circuito Internazionale di Triscina · Sunday 19 September 2027')),
      h('span', { class: 'ik-link' }, L('Scopri la gara', 'Discover the race'), ico(FRECCIA, 16))));

  const tre = h('section', { class: 'ik-tre', 'aria-label': L('Altro su KeiPaddock', 'More on KeiPaddock') },
    [['#/portale/gare', L('Gare', 'Races'), L('Rental, agonistiche, a squadre e campionati. Ti iscrivi e paghi la quota qui.', 'Rental, competitive, team races and championships. Sign up and pay the fee here.')],
      ['#/portale/servizi', L('Servizi al pilota', 'Driver services'), L('Coach, gomme, box, video e foto per la tua giornata.', 'Coach, tyres, pit, video and photos for your day.')],
      ['#/portale/app', 'KartLab Pro', L('I tuoi tempi curva per curva. 14 giorni di Pro inclusi, senza carta.', 'Your times corner by corner. 14 days of Pro included, no card.')]].map(([u, t, d]) =>
      h('a', { class: 'scheda ik-tre-c', href: u }, h('b', null, t), h('span', { class: 'piccolo' }, d), h('span', { class: 'ik-link' }, L('Scopri', 'Discover'), ico(FRECCIA, 16)))));

  return guscio(c, [eroe, risultati, evidenza, tre], { attiva: 'piste' });
}
