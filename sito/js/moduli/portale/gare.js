// KeiPaddock · Gare (concept IKB-00 sul database 20261201130000): calendario, pagina della gara e iscrizione.
// Singola, a squadre (nomi di tutti obbligatori) o agonistica (categoria e licenza ACI Sport, controllata dal circuito in pista).
// La quota si paga sempre online su KeiPaddock: il pagamento conferma l'iscrizione. KeiPRO versa alla pista la quota meno la commissione,
// entro il giorno della gara (decisione di Salvo, 1/12/2026). Un dato mancante resta «non indicato», mai zero.
import { h } from '../../core/ui.js';
import { L, euro, guscio, accessoPilota } from './comune.js';
import * as GR from '../../core/gare.js';

const NS = 'http://www.w3.org/2000/svg';
function ico(d, size = 18) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  for (const x of d.split('|')) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', x); s.append(p); }
  return s;
}
const FRECCIA = 'M9 5l7 7-7 7', INDIETRO = 'M15 5l-7 7 7 7', BANDIERA = 'M5 21V4|M5 4h11l-2 4 2 4H5';
const MESI = { it: ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'], en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] };
const MESI_LUNGHI = { it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const GIORNI = { it: ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const lin = () => (document.documentElement.lang === 'en' ? 'en' : 'it');
const giornoLungo = (d) => { const x = new Date(d + 'T12:00:00Z'), l = lin(); return GIORNI[l][x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MESI_LUNGHI[l][x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
const eu = (cent) => euro(cent / 100).replace(',00 €', ' €');
const TIPI = () => [['tutte', L('Tutte', 'All')], ['rental', L('Rental', 'Rental')], ['agonistica', L('Agonistiche', 'Championship')], ['squadre', L('A squadre', 'Teams')]];
const nomeTipo = (t) => ({ rental: L('Rental', 'Rental'), agonistica: L('Agonistica', 'Championship race'), squadre: L('A squadre', 'Team race') })[t] || t;
const nomeMezzo = (m) => (m === 'proprio' ? L('Con il tuo kart', 'With your own kart') : L('Kart forniti dal circuito', 'Karts provided by the circuit'));
const unita = (g) => (g.unita === 'squadra' ? L('a squadra', 'per team') : L('a pilota', 'per driver'));
const foto = (g) => GR.urlLocandina(g.immagine);

function statoChip(g) {
  if (g.stato === 'in_arrivo') return h('span', { class: 'ik-stato ik-stato-arrivo' }, L('Iscrizioni in arrivo', 'Entries opening soon'));
  if (g.stato !== 'aperta') return h('span', { class: 'ik-stato ik-stato-chiusa' }, L('Iscrizioni chiuse', 'Entries closed'));
  const lib = g.posti == null ? null : Math.max(0, g.posti - g.occupati);
  if (lib === 0) return h('span', { class: 'ik-stato ik-stato-chiusa' }, L('Completa', 'Full'));
  return h('span', { class: 'ik-stato ik-stato-aperta' }, lib !== null && lib <= 5 ? L('Ultimi ' + lib + ' posti', 'Last ' + lib + ' places') : L('Iscrizioni aperte', 'Entries open'));
}

// ---------- calendario ----------
const filtro = { tipo: 'tutte' };
export function elenco(c) {
  const tutte = c.F.gare();
  const camp = c.F.campionati ? c.F.campionati() : [];
  const ev = tutte.find(g => g.in_evidenza);
  const lista = tutte.filter(g => !g.in_evidenza || filtro.tipo !== 'tutte').filter(g => filtro.tipo === 'tutte' || g.tipo === filtro.tipo);
  const riga = (g) => {
    const d = new Date(g.giorno + 'T12:00:00Z');
    return h('a', { class: 'ik-gara', href: '#/portale/gare/' + g.slug, 'data-gara': g.slug },
      h('span', { class: 'ik-gara-data', 'aria-hidden': 'true' }, h('span', { class: 'ik-num' }, String(d.getUTCDate())), h('small', null, MESI[lin()][d.getUTCMonth()])),
      h('span', { class: 'ik-gara-corpo' },
        h('span', { class: 'ik-gara-tipo' }, nomeTipo(g.tipo) + ' · ' + nomeMezzo(g.mezzo)),
        h('span', { class: 'ik-gara-tit' }, g.titolo),
        h('span', { class: 'ik-gara-sot' }, [g.sottotitolo, g.circuito, giornoLungo(g.giorno)].filter(Boolean).join(' · ')),
        h('span', { class: 'ik-gara-meta' }, statoChip(g), g.posti != null && g.stato === 'aperta' ? h('span', null, g.occupati + L(' di ', ' of ') + g.posti + (g.unita === 'squadra' ? L(' squadre', ' teams') : L(' posti', ' places'))) : null)),
      h('span', { class: 'ik-gara-dx' },
        g.quota_cent != null ? h('span', { class: 'ik-gara-quota' }, h('small', null, L('Quota', 'Fee')), h('span', { class: 'ik-num' }, eu(g.quota_cent)), h('small', null, unita(g)))
          : h('span', { class: 'piccolo' }, L('Quote in arrivo', 'Fees coming soon')),
        ico(FRECCIA, 20)));
  };
  return guscio(c, h('div', { class: 'ik-pagina' },
    h('header', { class: 'ik-capo' }, h('p', { class: 'ik-occ' }, L('Gare', 'Races')),
      h('h1', { class: 'h-pag' }, L('Corri per vincere.', 'Race to win.'), h('br'), h('span', { class: 'ik-tenue' }, L('Rental, agonistiche, a squadre.', 'Rental, championship, teams.'))),
      h('p', { class: 'ik-lead' }, L('Le gare dei circuiti KeiPaddock in un posto solo. Ti iscrivi e paghi qui: il posto è tuo.', 'Races at KeiPaddock circuits in one place. Enter and pay here: the place is yours.'))),
    ev && filtro.tipo === 'tutte' ? h('a', { class: 'ik-evid', href: '#/portale/gare/' + ev.slug, 'data-gara': ev.slug },
      foto(ev) ? h('img', { src: foto(ev), alt: '', loading: 'lazy', decoding: 'async' }) : null, h('span', { class: 'ik-eroe-velo', 'aria-hidden': 'true' }),
      h('span', { class: 'ik-evid-t' }, h('span', { class: 'ik-chip-rosso' }, L('GARA IN EVIDENZA', 'FEATURED RACE')), h('b', null, ev.titolo), ev.sottotitolo ? h('span', { class: 'ik-evid-sot' }, ev.sottotitolo) : null,
        h('span', { class: 'piccolo' }, ev.circuito + ' · ' + giornoLungo(ev.giorno)), h('span', { class: 'ik-link' }, L('Scopri la gara', 'Discover the race'), ico(FRECCIA, 16)))) : null,
    h('section', { class: 'ik-sez', 'aria-labelledby': 'cal-t' },
      h('h2', { id: 'cal-t', class: 'vh' }, L('Calendario', 'Calendar')),
      h('div', { class: 'ik-seg ik-seg-largo', role: 'radiogroup', 'aria-label': L('Tipo di gara', 'Race type') }, TIPI().map(([k, t]) =>
        h('button', { type: 'button', role: 'radio', 'aria-checked': filtro.tipo === k ? 'true' : 'false', 'data-tipo-gara': k, onClick: () => { filtro.tipo = k; c.ridisegna(); requestAnimationFrame(() => document.querySelector('[data-tipo-gara="' + k + '"]')?.focus()); } }, t))),
      lista.length ? h('div', { class: 'ik-gare' }, lista.map(riga)) : h('p', { class: 'vuoto' }, L('Nessuna gara di questo tipo, per ora.', 'No races of this type, for now.'))),
    camp.length ? h('section', { class: 'ik-sez', 'aria-labelledby': 'camp-t' }, h('p', { class: 'ik-occ' }, L('Campionati', 'Championships')),
      h('h2', { id: 'camp-t' }, L('Una stagione, una classifica.', 'One season, one standings table.')),
      h('div', { class: 'ik-griglia' }, camp.map(k => h('a', { class: 'ik-card ik-camp', href: '#/portale/gare/campionato/' + k.slug, 'data-campionato': k.slug },
        h('span', { class: 'ik-card-ico' }, ico('M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z|M7 6H4a3 3 0 0 0 3 5|M17 6h3a3 3 0 0 1-3 5', 22)),
        h('h3', null, k.titolo), h('p', { class: 'ik-tenue' }, k.circuito + ' · ' + L('stagione ', 'season ') + k.stagione),
        h('p', { class: 'piccolo' }, k.svolte + L(' prove corse su ', ' rounds run of ') + k.prove), h('span', { class: 'ik-link' }, L('Classifica', 'Standings'), ico(FRECCIA, 16)))))) : null), { attiva: 'gare' });
}

// ---------- pagina della gara e iscrizione ----------
const stati = {};
export function dettaglio(c, slug) {
  const g = c.F.gara(slug);
  if (!g) return guscio(c, h('div', { class: 'ik-pagina ik-stretta' }, h('h1', { class: 'h-sez' }, L('Gara non trovata', 'Race not found')),
    h('a', { class: 'btn', href: '#/portale/gare' }, L('Tutte le gare', 'All races'))), { attiva: 'gare' });
  const S = stati[slug] || (stati[slug] = { n: g.tipo === 'squadre' ? g.squadra_min : 1, nomi: [], squadra: '', categoria: '', licenza: '', esito: null, pagamento: null, errore: '', campo: '', invio: false, annullata: '' });
  const acc = c.F.account();
  if (acc && !S.nomi[0]) S.nomi[0] = acc.nome;
  const fatti = [[L('Data', 'Date'), giornoLungo(g.giorno)], [L('Circuito', 'Circuit'), g.circuito], g.formula ? [L('Formula', 'Format'), g.formula] : null,
    [L('Licenza', 'Licence'), g.licenza_aci ? L('Licenza ACI Sport richiesta', 'ACI Sport licence required') : L('Nessuna licenza', 'No licence')], [L('Kart', 'Kart'), nomeMezzo(g.mezzo)],
    g.posti != null ? [g.unita === 'squadra' ? L('Squadre', 'Teams') : L('Posti', 'Places'), g.occupati + L(' iscritti su ', ' entered of ') + g.posti] : null,
    g.tipo === 'squadre' ? [L('Piloti per squadra', 'Drivers per team'), L('da ', 'from ') + g.squadra_min + L(' a ', ' to ') + g.squadra_max] : null,
    g.categorie.length ? [L('Categorie', 'Classes'), g.categorie.join(' · ')] : null].filter(Boolean);
  const vaiIscrizione = () => { const a = document.getElementById('iscrizione'); if (a) { a.scrollIntoView({ behavior: 'smooth', block: 'start' }); a.focus({ preventScroll: true }); } };
  const corpo = h('div', { class: 'ik-pagina ik-gara-pag' },
    h('div', { class: 'ik-pren-capo' }, h('a', { class: 'ik-indietro', href: '#/portale/gare', 'aria-label': L('Tutte le gare', 'All races') }, ico(INDIETRO, 22)), h('span', { class: 'ik-occ' }, nomeTipo(g.tipo))),
    h('section', { class: 'ik-gara-eroe' + (foto(g) ? '' : ' senza-foto') },
      foto(g) ? h('img', { src: foto(g), alt: '', decoding: 'async' }) : null, h('span', { class: 'ik-eroe-velo', 'aria-hidden': 'true' }),
      h('div', { class: 'ik-gara-eroe-t' }, g.in_evidenza ? h('span', { class: 'ik-chip-rosso' }, L('GARA IN EVIDENZA', 'FEATURED RACE')) : null,
        h('h1', { class: 'h-pag' }, g.titolo, g.sottotitolo ? [h('br'), h('span', { class: 'ik-tenue-foto' }, g.sottotitolo)] : null),
        h('p', null, g.circuito + ' · ' + giornoLungo(g.giorno)))),
    h('div', { class: 'ik-gara-grid' },
      h('div', { class: 'ik-gara-col' },
        g.descrizione ? h('p', { class: 'ik-lead' }, g.descrizione) : null,
        g.campionato ? h('a', { class: 'ik-link', href: '#/portale/gare/campionato/' + g.campionato, 'data-link-campionato': '' }, L('Prova ', 'Round ') + g.prova + L(' del campionato · classifica', ' of the championship · standings'), ico(FRECCIA, 16)) : null,
        h('dl', { class: 'ik-fatti' }, fatti.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
        g.programma.length ? h('section', { class: 'ik-sez', 'aria-labelledby': 'prog-t' }, h('p', { class: 'ik-occ' }, L('Programma', 'Schedule')),
          h('h2', { id: 'prog-t' }, L('Come si svolge la giornata.', 'How the day runs.')),
          h('ol', { class: 'ik-prog-lista' }, g.programma.map(([q, cosa]) => h('li', null, h('span', { class: 'ik-num' }, q), h('span', null, cosa))))) : null,
        g.regole.length ? h('section', { class: 'ik-sez', 'aria-labelledby': 'reg-t' }, h('p', { class: 'ik-occ' }, L('Regolamento in breve', 'Rules in short')),
          h('h2', { id: 'reg-t' }, L('Da sapere prima.', 'Know before you go.')),
          h('ul', { class: 'ik-regole' }, g.regole.map(r => h('li', null, r)))) : null),
      h('aside', { class: 'ik-gara-iscr', id: 'iscrizione', tabindex: '-1', 'aria-label': L('Iscrizione', 'Entry') }, iscrizione(c, g, S, acc))),
    g.stato === 'aperta' && g.quota_cent != null && !S.esito && !S.pagamento ? h('div', { class: 'ik-barra ik-gara-barra' },
      h('span', null, h('small', null, L('Quota d’iscrizione', 'Entry fee')), h('b', { class: 'ik-num' }, eu(g.quota_cent)), h('small', null, ' ' + unita(g))),
      h('button', { type: 'button', class: 'btn pieno', onClick: vaiIscrizione }, L('Iscriviti', 'Enter'))) : null);
  return guscio(c, corpo, { attiva: 'gare' });
}

function iscrizione(c, g, S, acc) {
  const agg = (focus) => { c.ridisegna(); if (focus) requestAnimationFrame(() => document.querySelector(focus)?.focus()); };
  const scheda = (...x) => h('div', { class: 'ik-card ik-iscr' }, ...x);
  if (S.esito) {
    const e = S.esito;
    return scheda(h('span', { class: 'ik-ok' }, ico(BANDIERA, 26)), h('h2', { tabindex: '-1', id: 'isc-ok' }, L('Sei iscritto.', 'You’re in.')),
      h('p', { class: 'ik-tenue' }, g.titolo + ' · ' + giornoLungo(g.giorno)),
      h('div', { class: 'ik-biglietto' },
        h('div', null, h('small', null, L('ISCRIZIONE', 'ENTRY')), h('b', null, g.tipo === 'squadre' ? S.squadra.trim() + ' · ' + e.nomi.length + L(' piloti', ' drivers') : e.nomi[0] + (S.categoria ? ' · ' + S.categoria : ''))),
        h('div', null, h('small', null, L('CODICE', 'CODE')), h('b', { class: 'ik-num', 'data-codice-gara': e.codice }, e.codice))),
      g.tipo === 'squadre' ? h('p', { class: 'piccolo' }, L('Piloti: ', 'Drivers: ') + e.nomi.join(', ')) : null,
      e.licenza_stato === 'da_verificare' ? h('p', { class: 'ik-avviso-info' }, L('Licenza ', 'Licence ') + S.licenza + L(': la controlla il circuito alle verifiche, il giorno della gara.', ': checked by the circuit at scrutineering on race day.')) : null,
      h('div', { class: 'ik-pista-box', 'data-pagato-online': '' }, h('b', null, L('Pagato online ', 'Paid online ') + eu(e.quota_cent) + ' ' + unita(g)),
        h('span', null, L('Il posto è tuo. Se annulli fino a 2 ore prima della gara, ti rimborsiamo.', 'The place is yours. Cancel up to 2 hours before the race for a refund.'))),
      e.annullabile !== false ? h('button', { type: 'button', class: 'btn', id: 'isc-annulla', onClick: () => {
        Promise.resolve(c.F.annullaIscrizione(e.id)).then(r => { if (r && r.ok) { S.esito = null; S.pagamento = null; S.annullata = r.rimborso ? 'rimborso' : 'ok'; S.errore = ''; } else S.errore = (r && r.motivo) || L('Non riuscito', 'Failed'); agg('#iscrizione'); });
      } }, L('Annulla l’iscrizione', 'Cancel entry')) : null,
      c.F.demo ? h('p', { class: 'piccolo ik-nota-demo' }, L('Demo: codice dimostrativo, nessun messaggio inviato.', 'Demo: sample code, no message sent.')) : null);
  }
  if (S.pagamento) {
    const e = S.pagamento;
    const paga = () => {
      if (!c.F.pagaIscrizioneTest) return;
      const r = c.F.pagaIscrizioneTest(e.id);
      if (r && r.ok) { S.esito = { ...e }; S.pagamento = null; agg('#isc-ok'); }
      else { S.pagamento = null; S.errore = (r && r.motivo) || L('Pagamento non riuscito', 'Payment failed'); agg('#isc-errore'); }
    };
    return scheda(h('p', { class: 'ik-occ' }, L('Pagamento', 'Payment')), h('h2', { tabindex: '-1', id: 'isc-paga' }, L('Paga la quota per confermare.', 'Pay the fee to confirm.')),
      h('div', { class: 'ik-biglietto' },
        h('div', null, h('small', null, L('ISCRIZIONE', 'ENTRY')), h('b', null, g.tipo === 'squadre' ? S.squadra.trim() + ' · ' + e.nomi.length + L(' piloti', ' drivers') : e.nomi[0] + (S.categoria ? ' · ' + S.categoria : ''))),
        h('div', null, h('small', null, L('DA PAGARE', 'TO PAY')), h('b', { class: 'ik-num' }, eu(e.quota_cent)))),
      h('p', { class: 'piccolo' }, L('Il posto è tenuto per 15 minuti mentre paghi. Paghi a KeiPRO srls, che versa la quota al circuito.', 'Your place is held for 15 minutes while you pay. You pay KeiPRO srls, which passes the fee on to the circuit.')),
      c.F.pagaIscrizioneTest ? h('button', { type: 'button', class: 'btn pieno grande', id: 'isc-paga-btn', onClick: paga }, L('Paga ', 'Pay ') + eu(e.quota_cent) + L(' (prova)', ' (test)'))
        : h('p', { class: 'nota-ruolo' }, L('Il pagamento online non è ancora attivo.', 'Online payment is not active yet.')),
      h('button', { type: 'button', class: 'btn', onClick: () => { Promise.resolve(c.F.annullaIscrizione(e.id)).then(() => { S.pagamento = null; agg('#isc-conferma'); }); } }, L('Annulla', 'Cancel')),
      c.F.demo ? h('p', { class: 'piccolo ik-nota-demo' }, L('Demo: pagamento in modalità test, nessun addebito.', 'Demo: test-mode payment, no charge.')) : null);
  }
  if (g.stato === 'in_arrivo') return scheda(h('p', { class: 'ik-occ' }, L('Iscrizioni', 'Entries')), h('h2', null, L('In arrivo.', 'Coming soon.')),
    h('p', { class: 'ik-tenue' }, L('Programma, categorie e quote arrivano con l’apertura delle iscrizioni.', 'Schedule, classes and fees arrive when entries open.')));
  if (g.stato !== 'aperta') return scheda(h('p', { class: 'ik-occ' }, L('Iscrizioni', 'Entries')), h('h2', null, L('Chiuse.', 'Closed.')),
    h('p', { class: 'ik-tenue' }, L('Per informazioni contatta il Paddocker.', 'For information contact the circuit.')));
  if (g.posti != null && g.occupati >= g.posti) return scheda(h('p', { class: 'ik-occ' }, L('Iscrizioni', 'Entries')), h('h2', null, L('Gara completa.', 'Race full.')),
    h('p', { class: 'ik-tenue' }, L('I posti sono finiti. Se qualcuno si ritira, il posto torna disponibile qui.', 'All places are taken. If someone withdraws, the place becomes available here.')));
  if (!acc) return scheda(h('p', { class: 'ik-occ' }, L('Iscrizione', 'Entry')), h('h2', null, L('Accedi per iscriverti.', 'Sign in to enter.')),
    h('p', { class: 'ik-tenue' }, L('Ci si iscrive con l’account di KeiPaddock, lo stesso di KartLab Pro.', 'You enter with your KeiPaddock account, the same as KartLab Pro.')),
    accessoPilota(c, { id: 'isc-acc', idDemo: 'isc-accedi', dopo: () => agg('#isc-nome-0') }));
  const prof = c.F.mioProfilo ? c.F.mioProfilo() : null;
  if (prof && prof.congelato) return sospeso(prof);
  const errore = (campo) => S.errore && S.campo === campo;
  const nomeCampo = (i) => h('div', { class: 'ik-campo' + (errore('pilota-' + i) ? ' errore' : '') },
    h('label', { class: 'ik-campo-l', for: 'isc-nome-' + i }, i === 0 ? (g.tipo === 'squadre' ? L('Pilota 1 · tu', 'Driver 1 · you') : L('Nome e cognome', 'Full name')) : L('Pilota ', 'Driver ') + (i + 1) + L(' · nome e cognome', ' · full name')),
    h('input', { id: 'isc-nome-' + i, value: S.nomi[i] || '', autocomplete: i === 0 ? 'name' : 'off', maxlength: 40, 'aria-invalid': errore('pilota-' + i) ? 'true' : null, onInput: e => { S.nomi[i] = e.target.value; } }));
  const invia = () => {
    if (S.invio) return;
    const r = { piloti: S.nomi.slice(0, S.n).map(x => x || ''), squadra: S.squadra, categoria: S.categoria || null, licenza: S.licenza.trim() };
    while (r.piloti.length < S.n) r.piloti.push('');
    S.invio = true;
    Promise.resolve(c.F.iscriviGara(g.slug, r)).then(e => {
      S.invio = false;
      if (e && e.ok) { S.pagamento = { ...e, nomi: r.piloti.map(x => x.trim()) }; S.errore = ''; S.campo = ''; S.annullata = ''; agg('#isc-paga'); return; }
      S.errore = (e && e.motivo) || L('Non riuscito', 'Failed');
      S.campo = e && e.pilota != null ? 'pilota-' + e.pilota : (e && e.campo) || '';
      agg(S.campo.startsWith('pilota-') ? '#isc-nome-' + S.campo.slice(7) : S.campo === 'squadra' ? '#isc-squadra' : S.campo === 'licenza' ? '#isc-licenza' : S.campo === 'categoria' ? '[data-categoria-gara]' : '#isc-errore');
    }, () => { S.invio = false; S.errore = L('Connessione non riuscita: riprova.', 'Connection failed: try again.'); agg('#isc-errore'); });
  };
  return scheda(h('p', { class: 'ik-occ' }, L('Iscrizione', 'Entry')),
    h('h2', null, g.tipo === 'squadre' ? L('Iscrivi la squadra.', 'Enter your team.') : L('Iscriviti alla gara.', 'Enter the race.')),
    S.annullata ? h('p', { class: 'ik-avviso-info', role: 'status' }, S.annullata === 'rimborso' ? L('Iscrizione annullata: la quota ti sarà rimborsata.', 'Entry cancelled: the fee will be refunded.') : L('Iscrizione annullata.', 'Entry cancelled.')) : null,
    g.tipo === 'squadre' ? [
      h('div', { class: 'ik-campo' + (errore('squadra') ? ' errore' : '') }, h('label', { class: 'ik-campo-l', for: 'isc-squadra' }, L('Nome della squadra', 'Team name')),
        h('input', { id: 'isc-squadra', value: S.squadra, maxlength: 30, autocomplete: 'off', 'aria-invalid': errore('squadra') ? 'true' : null, onInput: e => { S.squadra = e.target.value; } })),
      h('div', { class: 'ik-stepper-riga' }, h('span', null, h('b', null, L('Piloti', 'Drivers')), h('small', null, L('Da ', 'From ') + g.squadra_min + L(' a ', ' to ') + g.squadra_max)),
        h('div', { class: 'ik-stepper' },
          h('button', { type: 'button', 'aria-label': L('Un pilota in meno', 'One driver fewer'), 'data-st': 'isc-meno', disabled: S.n <= g.squadra_min, onClick: () => { S.n = Math.max(g.squadra_min, S.n - 1); agg('[data-st="isc-meno"]'); } }, '−'),
          h('span', { class: 'ik-num', 'aria-live': 'polite', id: 'isc-n' }, String(S.n)),
          h('button', { type: 'button', 'aria-label': L('Un pilota in più', 'One more driver'), 'data-st': 'isc-piu', disabled: S.n >= g.squadra_max, onClick: () => { S.n = Math.min(g.squadra_max, S.n + 1); agg('[data-st="isc-piu"]'); } }, '+'))),
      Array.from({ length: S.n }, (_, i) => nomeCampo(i))] : nomeCampo(0),
    g.categorie.length ? h('fieldset', { class: 'ik-gruppo' }, h('legend', { class: 'ik-campo-l' }, L('Categoria', 'Class')),
      h('div', { class: 'ik-chips', role: 'radiogroup', 'aria-label': L('Categoria', 'Class') }, g.categorie.map((k, i) =>
        h('button', { type: 'button', role: 'radio', class: 'ik-chip', 'data-categoria-gara': k, 'aria-checked': S.categoria === k ? 'true' : 'false', tabindex: S.categoria ? (S.categoria === k ? '0' : '-1') : (i === 0 ? '0' : '-1'),
          onClick: () => { S.categoria = k; if (S.campo === 'categoria') { S.errore = ''; S.campo = ''; } agg('[data-categoria-gara="' + k + '"]'); } }, k)))) : null,
    g.licenza_aci ? h('div', { class: 'ik-campo' + (errore('licenza') ? ' errore' : '') }, h('label', { class: 'ik-campo-l', for: 'isc-licenza' }, L('Numero di licenza ACI Sport', 'ACI Sport licence number')),
      h('input', { id: 'isc-licenza', value: S.licenza, inputmode: 'numeric', maxlength: 12, autocomplete: 'off', 'aria-describedby': 'isc-licenza-n', 'aria-invalid': errore('licenza') ? 'true' : null, onInput: e => { S.licenza = e.target.value.replace(/\s/g, ''); } }),
      h('span', { class: 'piccolo', id: 'isc-licenza-n' }, L('La controlla il circuito alle verifiche, il giorno della gara.', 'Checked by the circuit at scrutineering on race day.'))) : null,
    S.errore ? h('p', { class: 'avviso', role: 'alert', id: 'isc-errore', tabindex: '-1' }, S.errore) : null,
    h('div', { class: 'ik-pista-box' }, h('b', null, L('Quota d’iscrizione ', 'Entry fee ') + eu(g.quota_cent) + ' ' + unita(g)),
      h('span', null, (g.tipo === 'squadre' ? L('Una quota per tutta la squadra. ', 'One fee for the whole team. ') : '') + L('Si paga online, adesso: il pagamento conferma l’iscrizione.', 'Paid online, now: payment confirms your entry.'))),
    h('button', { type: 'button', class: 'btn pieno grande', id: 'isc-conferma', 'aria-busy': S.invio ? 'true' : null, onClick: invia }, L('Continua al pagamento', 'Continue to payment')),
    h('p', { class: 'piccolo ik-tenue' }, L('Puoi annullare da qui fino a 2 ore prima della gara: la quota ti viene rimborsata.', 'You can cancel here up to 2 hours before the race: the fee is refunded.')));
}

/** Profilo congelato: quote di gara da saldare al circuito. Il pilota vede perché e come tornare attivo. */
export function sospeso(prof) {
  return h('div', { class: 'ik-card ik-iscr ik-sospeso', 'data-profilo-sospeso': '' },
    h('p', { class: 'ik-occ' }, L('Profilo sospeso', 'Profile on hold')),
    h('h2', null, L('Prima, la quota in sospeso.', 'First, the outstanding fee.')),
    h('p', { class: 'ik-tenue' }, L('Risulti assente a una gara a cui eri iscritto. Finché la quota non è saldata non puoi prenotare turni né iscriverti ad altre gare.', 'You were absent from a race you had entered. Until the fee is paid you can’t book sessions or enter other races.')),
    prof.da_saldare.map(d => h('div', { class: 'ik-biglietto', 'data-da-saldare': d.codice },
      h('div', null, h('small', null, L('GARA', 'RACE')), h('b', null, d.gara + ' · ' + giornoLungo(d.giorno))),
      h('div', null, h('small', null, L('DA SALDARE AL CIRCUITO', 'TO PAY AT THE CIRCUIT')), h('b', null, d.circuito + (d.quota_cent != null ? ' · ' + eu(d.quota_cent) : ''))))),
    h('p', { class: 'piccolo' }, L('Paghi direttamente al circuito: quando registra il pagamento, il profilo torna attivo da solo.', 'Pay the circuit directly: once it records the payment, your profile becomes active again.')));
}

// ---------- campionato: prove e classifica ----------
export function campionatoPagina(c, slug) {
  const k = c.F.campionato ? c.F.campionato(slug) : null;
  if (!k) return guscio(c, h('div', { class: 'ik-pagina ik-stretta' }, h('h1', { class: 'h-sez' }, L('Campionato non trovato', 'Championship not found')), h('a', { class: 'btn', href: '#/portale/gare' }, L('Tutte le gare', 'All races'))), { attiva: 'gare' });
  const prove = k.prove;
  return guscio(c, h('div', { class: 'ik-pagina' },
    h('div', { class: 'ik-pren-capo' }, h('a', { class: 'ik-indietro', href: '#/portale/gare', 'aria-label': L('Tutte le gare', 'All races') }, ico(INDIETRO, 22)), h('span', { class: 'ik-occ' }, L('Campionato', 'Championship'))),
    h('header', { class: 'ik-capo' }, h('h1', { class: 'h-pag' }, k.titolo, h('br'), h('span', { class: 'ik-tenue' }, k.circuito)),
      k.descrizione ? h('p', { class: 'ik-lead' }, k.descrizione) : null,
      h('p', { class: 'piccolo' }, L('Punti per posizione: ', 'Points per position: ') + k.punti.join(' · ') + (k.scarti ? L(' · conta tutto tranne ', ' · all count except the worst ') + k.scarti + (k.scarti === 1 ? L(' risultato peggiore', ' result') : L(' risultati peggiori', ' results')) : ''))),
    h('section', { class: 'ik-sez', 'aria-labelledby': 'cl-t' }, h('h2', { id: 'cl-t' }, L('Classifica', 'Standings')),
      k.classifica.length ? h('div', { class: 'tab-scroll' }, h('table', { class: 'dati', 'data-classifica-campionato': k.slug },
        h('thead', null, h('tr', null, h('th', { class: 'num', scope: 'col' }, '#'), h('th', { scope: 'col' }, L('Pilota', 'Driver')),
          prove.map(p => h('th', { class: 'num', scope: 'col' }, 'P' + p.prova)), h('th', { class: 'num', scope: 'col' }, L('Punti', 'Points')))),
        h('tbody', null, k.classifica.map(r => h('tr', null, h('td', { class: 'num' }, String(r.pos)), h('td', null, r.pilota),
          prove.map(p => h('td', { class: 'num' + ((r.scartate || []).includes(p.prova) ? ' ik-scartata' : '') }, r.dettaglio[p.prova] == null ? '—' : String(r.dettaglio[p.prova]))),
          h('td', { class: 'num tempo' }, String(r.punti))))))) : h('p', { class: 'vuoto' }, L('Nessuna prova ancora corsa.', 'No rounds run yet.')),
      k.scarti ? h('p', { class: 'piccolo' }, L('I punti barrati sono il risultato scartato.', 'Struck-through points are the dropped result.')) : null,
      h('p', { class: 'piccolo' }, L('In classifica nome e iniziale del cognome. Dati dimostrativi nella demo.', 'Standings show first name and surname initial. Demo data in the demo.'))),
    h('section', { class: 'ik-sez', 'aria-labelledby': 'pr-t' }, h('h2', { id: 'pr-t' }, L('Le prove', 'Rounds')),
      h('div', { class: 'ik-gare' }, prove.map(g => { const d = new Date(g.giorno + 'T12:00:00Z');
        const corpo = [h('span', { class: 'ik-gara-data', 'aria-hidden': 'true' }, h('span', { class: 'ik-num' }, String(d.getUTCDate())), h('small', null, MESI[lin()][d.getUTCMonth()])),
          h('span', { class: 'ik-gara-corpo' }, h('span', { class: 'ik-gara-tipo' }, L('Prova ', 'Round ') + g.prova), h('span', { class: 'ik-gara-tit' }, g.titolo), h('span', { class: 'ik-gara-sot' }, g.circuito + ' · ' + giornoLungo(g.giorno)),
            h('span', { class: 'ik-gara-meta' }, g.svolta ? h('span', { class: 'ik-stato ik-stato-chiusa' }, L('Corsa', 'Done')) : statoChip(g)))];
        return g.svolta ? h('div', { class: 'ik-gara', 'data-prova': g.prova }, corpo) : h('a', { class: 'ik-gara', href: '#/portale/gare/' + g.slug, 'data-prova': g.prova }, corpo, h('span', { class: 'ik-gara-dx' }, ico(FRECCIA, 20))); })))), { attiva: 'gare' });
}
