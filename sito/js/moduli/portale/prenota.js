// KeiPaddock · prenotazione (concept IKB-00 sul motore IKB-01). Tre passi:
//   1 Turno: mezzo, servizio, data, piloti, orario · 2 Chi corre: referente, nomi dei compagni (obbligatori), buono, consensi
//   3 Servizi e conferma, a tutto schermo: servizi adatti alla scelta (col noleggio niente gomme né box), riepilogo a lato o in basso.
// La cifra «in pista» resta sempre visibile. Turno ed extra in un'unica operazione (T6); un secondo invio non duplica; nessun pagamento.
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { L, T, guscio, euro, prezzoP, dataEstesa, passaggio } from './comune.js';
import { linguaDaPrefisso, lingua } from '../../core/lingua.js';

const stati = {};
const PREFISSI = ['+39', '+44', '+49', '+33', '+34', '+41', '+1'];
const MAXP = 20;
function nuovo(x, oggi) {
  const sv = x.servizi[0];
  return { passo: 1, servizio: sv.id, data: oggi, piloti: 1, turni: sv.varianti[0].turni, ora: '', extra: {}, nome: '', nomi: [], prefisso: '+39', telefono: '', email: '', minori: false, condizioni: false, informativa: false, commerciali: false,
    buono: '', buonoInfo: null, chiave: Math.random().toString(36).slice(2), esito: null, errore: '', mancaNome: -1 };
}
const NS = 'http://www.w3.org/2000/svg';
function ico(d, size = 18) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); return s;
}
const euro0 = (v) => euro(v).replace(',00 €', ' €');

export default function prenota(c, slug) {
  const x = c.F.circuitoPubblico(slug);
  if (!x) return guscio(c, h('p', null, L('Circuito non disponibile', 'Circuit not available')));
  const oggi = c.F.oggi();
  const b = stati[slug] || (stati[slug] = nuovo(x, oggi));
  if (passaggio.data && passaggio.slug === slug) { b.data = passaggio.data; b.ora = ''; b.passo = 1; delete passaggio.data; }
  if (passaggio.ricerca) { const r = passaggio.ricerca; if (r.data && r.data >= oggi) b.data = r.data; if (r.tipo === 'noleggio' && r.piloti) b.piloti = r.piloti; if (r.tipo === 'kart-proprio') b.categoria = 'proprio'; b.ora = ''; delete passaggio.ricerca; }
  if (passaggio.modello && passaggio.slug === slug) { b.modello = passaggio.modello; b.passo = 1; b.ora = ''; b.categoria = ''; const m0 = x.modelli.find(m => m.id === b.modello); if (m0 && m0.servizi[0]) b.servizio = m0.servizi[0]; delete passaggio.modello; }
  if (new URLSearchParams(location.hash.split('?')[1] || '').get('tipo') === 'kart-proprio' && !b.categoriaDaLink) { b.categoria = 'proprio'; b.categoriaDaLink = true; }
  const agg = () => c.ridisegna();
  const catDi = v => { const t = M.tipologia(x, v.tipologia) || {}; return t.propri ? 'proprio' : t.categoria === 'Moto' ? 'moto' : 'kart'; };
  const CAT = [['kart', L('Kart a noleggio', 'Rental kart')], ['moto', L('Moto', 'Bikes')], ['proprio', L('Con il mio kart', 'My own kart')]].filter(([k]) => x.servizi.some(v => catDi(v) === k));
  if (!b.categoria || !CAT.some(([k]) => k === b.categoria)) b.categoria = (x.servizi.find(v => v.id === b.servizio) && catDi(x.servizi.find(v => v.id === b.servizio))) || CAT[0][0];
  // Il mezzo: dalla scheda del gestore, senza un secondo catalogo. Si sceglie il mezzo, poi il turno che lo prevede.
  const mezziCat = x.modelli.filter(m => m.servizi.length && x.servizi.some(v => m.servizi.includes(v.id) && catDi(v) === b.categoria));
  if (b.modello && !mezziCat.some(m => m.id === b.modello)) b.modello = '';
  if (!b.modello && mezziCat.length) b.modello = mezziCat[0].id;
  const mezzo = mezziCat.find(m => m.id === b.modello) || null;
  const servCat = x.servizi.filter(v => catDi(v) === b.categoria && (!mezzo || mezzo.servizi.includes(v.id)));
  if (!servCat.some(v => v.id === b.servizio)) { b.servizio = servCat[0].id; b.turni = servCat[0].varianti[0].turni; b.ora = ''; }
  const sv = x.servizi.find(v => v.id === b.servizio) || x.servizi[0];
  const variante = sv.varianti.find(v => v.turni === b.turni) || sv.varianti[0];
  const orari = c.F.orariPortale(slug, { data: b.data, servizio: sv.id, piloti: b.piloti, turni: variante.turni, modello: mezzo ? mezzo.id : null });
  if (b.ora && !orari.find(o => o.ora === b.ora && o.ok)) b.ora = '';
  // giornata intera col kart proprio: due prenotazioni collegate, la fonte dice se c'è posto in entrambe le fasce
  const gi = sv.giornataIntera && c.F.giornataPortale ? c.F.giornataPortale(slug, { data: b.data, servizio: sv.id, piloti: b.piloti, modello: mezzo ? mezzo.id : null }) : null;
  if (b.giornata && !(gi && gi.ok)) { b.giornata = false; b.ora = ''; }
  if (b.giornata) b.ora = gi.ore[0];
  const proprio = sv.tipologia === 'kart-proprio';
  // Con il kart proprio si prenota la mezza giornata: una per fascia del circuito, dal primo orario valido.
  // La giornata intera attraversa due fasce: il motore (e il database) oggi non la consentono in un'unica prenotazione.
  const NOMI_F = { mat: L('Mattina', 'Morning'), pom: L('Pomeriggio', 'Afternoon'), sera: L('Sera', 'Evening') };
  const mezze = proprio ? M.fasce(x, b.data).map(f => {
    const nella = orari.filter(o => { const m = M.min(o.ora); return M.min(f.da) <= m && m < M.min(f.a); });
    const o = nella.find(y => y.ok) || nella[0];
    if (!o) return null;
    return { id: f.id, nome: NOMI_F[f.id] || f.nome, ora: o.ora, a: M.hhmm(M.min(o.ora) + variante.turni * sv.durata + (variante.turni - 1) * sv.intervallo), ok: !!(o && o.ok), pieno: !!(o && !o.ok && /^Completo/.test(o.motivo || '')) };
  }).filter(Boolean) : [];
  // Servizi adatti alla scelta: col kart a noleggio solo quelli «per tutti» (gomme, box e tenda restano del kart proprio)
  const extraVisibili = x.extra.filter(e => M.extraPer(x, e, sv));   // ACCESSORI-01: anche per singolo servizio
  const liberi = c.F.extraDisponibili(slug, b.data);
  const scelti = extraVisibili.filter(e => b.extra[e.id] && b.extra[e.id].si);
  const prezzoScelto = b.giornata ? sv.giornataIntera.prezzo : variante.prezzo;
  const totTurno = prezzoScelto && prezzoScelto.modo === 'importo' ? prezzoScelto.euro * b.piloti : null;
  const perFornitore = {};
  if (totTurno !== null) perFornitore['Circuito'] = { valore: totTurno, incassa: 'Circuito · ' + L('in pista', 'at the track') };
  for (const e of scelti) { const q = b.extra[e.id].qta; const k = e.fornitore; perFornitore[k] = perFornitore[k] || { valore: 0, incassa: e.incassa }; perFornitore[k].valore += e.prezzo * q; }
  const buonoApplicabile = Object.values(perFornitore).reduce((n, f) => n + f.valore, 0);
  const buonoScalato = b.buonoInfo && !b.buonoInfo.scaduto ? Math.min(b.buonoInfo.saldo, buonoApplicabile) : 0;
  const inPista = perFornitore['Circuito'] ? perFornitore['Circuito'].valore : null;
  const altri = Object.entries(perFornitore).filter(([k]) => k !== 'Circuito');
  const ikb = !!c.F.ikbPrenota;
  const vai = (n) => { b.passo = n; b.errore = ''; agg(); requestAnimationFrame(() => { window.scrollTo(0, 0); const t = document.querySelector('.ik-pren h1'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }); };

  // ---------- ricevuta ----------
  if (b.esito) {
    const link = '#/portale/p/' + b.esito.token;
    const conf = b.esito.esito === 'prenotata';
    const corpo = h('div', { class: 'ik-ricevuta', role: 'status', 'data-ricevuta': conf ? 'ikerbs' : 'richiesta' },
      h('span', { class: 'ik-ok-ic' }, ico('M5 12l5 5 9-10', 24)),
      h('h1', { class: 'h-pag' }, conf ? L('Prenotazione confermata', 'Booking confirmed') : L('Richiesta ricevuta', 'Request received')),
      h('div', { class: 'ik-biglietto' },
        h('div', { class: 'ik-big-testa' }, h('b', null, x.nome), h('span', { class: 'piccolo' }, sv.nome + ' · ' + variante.nome)),
        h('div', { class: 'ik-big-griglia' },
          h('div', null, h('small', null, L('QUANDO', 'WHEN')), h('b', null, dataEstesa(b.data))), h('div', null, h('small', null, L('ORA', 'TIME')), h('b', { class: 'ik-num' }, b.ora)),
          h('div', null, h('small', null, L('PILOTI', 'DRIVERS')), h('b', null, [b.nome || L('Tu', 'You')].concat(b.nomi.slice(1, b.piloti)).filter(Boolean).join(', '))),
          scelti.length ? h('div', null, h('small', null, L('SERVIZI', 'SERVICES')), h('b', null, scelti.map(e => T(e.nome)).join(', '))) : null),
        conf ? h('div', { class: 'ik-pista-box', 'data-paghi-in-pista': '' },
          h('b', null, L('Paghi in pista', 'Pay at the track') + (inPista !== null ? ' · ' + euro(inPista) : '')),
          h('span', null, L('Il turno si paga al circuito, il giorno stesso. Su KeiPaddock non paghi nulla ora.', 'You pay the circuit on the day. You pay nothing on KeiPaddock now.')),
          h('span', { class: 'piccolo' }, L('Disdetta gratuita da KeiPaddock fino a ', 'Free cancellation on KeiPaddock until ') + dataEstesa(b.esito.disdettaFino.data) + L(' alle ', ' at ') + b.esito.disdettaFino.ora + '.'))
          : h('p', { class: 'avviso' }, L('Non è ancora una conferma: il circuito la conferma o ti propone un’alternativa. Lo stato vero è sempre nella pagina della prenotazione.', 'This is not a confirmation yet: the circuit confirms it or proposes an alternative. The true status is always on your booking page.'))),
      conf ? h('a', { class: 'btn pieno grande', href: '#/portale/mie' }, L('Le mie prenotazioni · aggiungi il video on-board', 'My bookings · add the on-board video')) : null,
      h('div', { class: 'scheda', stile: 'gap:10px' },
        h('b', null, L('Il tuo collegamento personale', 'Your personal link')), h('code', { class: 'codice', 'data-link': b.esito.token }, location.origin + location.pathname + link),
        h('p', { class: 'piccolo' }, L('Serve per vedere, modificare o annullare la prenotazione. Non contiene dati personali. Nella demo non parte nessun messaggio.', 'Use it to view, change or cancel the booking. It contains no personal data. No message is sent in the demo.')),
        h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, h('a', { class: 'btn pieno', href: link }, L('Apri la pagina della prenotazione', 'Open booking page')),
          h('button', { class: 'btn', onClick: (e) => { const el = e.currentTarget; try { navigator.clipboard.writeText(location.origin + location.pathname + link).then(() => { el.textContent = L('Copiato', 'Copied'); }, () => { el.textContent = L('Copia non consentita', 'Copy not allowed'); }); } catch { el.textContent = L('Copia non consentita', 'Copy not allowed'); } } }, L('Copia il collegamento', 'Copy link')))),
      h('button', { class: 'btn-testo', stile: 'align-self:flex-start', onClick: () => { stati[slug] = nuovo(x, oggi); agg(); } }, L('Nuova prenotazione', 'New booking')));
    return guscio(c, h('div', { class: 'ik-pren ik-pren-fine' }, corpo), { attiva: 'piste' });
  }

  // ---------- riepilogo (a lato su computer, in basso su telefono) ----------
  const nPil = b.piloti + ' ' + (b.piloti === 1 ? L('pilota', 'driver') : L('piloti', 'drivers'));
  const righe = [[L('Circuito', 'Circuit'), x.nome], [L('Turno', 'Session'), sv.nome + ' · ' + variante.nome], mezzo ? [L('Mezzo', 'Vehicle'), mezzo.nome] : null,
    [L('Quando', 'When'), dataEstesa(b.data) + (b.giornata ? ' · ' + L('giornata intera', 'full day') + ' (' + gi.ore.join(L(' e ', ' and ')) + ')' : b.ora ? ' · ' + b.ora : '')], [L('Piloti', 'Drivers'), String(b.piloti)],
    scelti.length ? [L('Servizi', 'Services'), scelti.map(e => T(e.nome) + (b.extra[e.id].qta > 1 ? ' × ' + b.extra[e.id].qta : '')).join(', ')] : null].filter(Boolean);
  const totali = h('div', { class: 'ik-tot' },
    h('div', { class: 'ik-tot-r' }, h('span', null, L('In pista, al circuito', 'At the track')), h('b', { class: 'ik-num', 'data-in-pista': '' }, inPista === null ? prezzoP(prezzoScelto) : euro(inPista))),
    altri.map(([k, f]) => h('div', { class: 'ik-tot-r piccolo' }, h('span', null, k), h('b', null, euro(f.valore)))),
    buonoScalato ? h('div', { class: 'ik-tot-r piccolo' }, h('span', null, L('Buono ', 'Gift card ') + b.buono.toUpperCase()), h('b', null, '− ' + euro(buonoScalato))) : null,
    h('span', { class: 'piccolo' }, L('Prezzi IVA inclusa, dimostrativi.', 'Prices include VAT, demo values.')));

  // ---------- passi ----------
  const stepper = (val, min, max, set, etichetta, id) => h('div', { class: 'ik-stepper', role: 'group', 'aria-label': etichetta },
    h('button', { type: 'button', 'data-st': id + '-meno', 'aria-label': L('Uno in meno', 'One less'), disabled: val <= min ? true : null, onClick: () => { set(val - 1); agg(); document.querySelector('[data-st="' + id + '-meno"]')?.focus(); } }, '−'),
    h('b', { class: 'ik-num', 'aria-live': 'polite', id }, String(val)),
    h('button', { type: 'button', 'data-st': id + '-piu', 'aria-label': L('Uno in più', 'One more'), disabled: val >= max ? true : null, onClick: () => { set(val + 1); agg(); document.querySelector('[data-st="' + id + '-piu"]')?.focus(); } }, '+'));

  let corpo, azione;
  if (b.passo === 1) {
    corpo = [
      CAT.length > 1 ? h('div', { class: 'ik-seg', role: 'radiogroup', 'aria-label': L('Che cosa guidi', 'What you ride') },
        CAT.map(([k, n]) => h('button', { type: 'button', role: 'radio', 'data-categoria': k, 'aria-checked': b.categoria === k ? 'true' : 'false', onClick: () => { b.categoria = k; b.servizio = ''; b.extra = {}; agg(); document.querySelector('[data-categoria="' + k + '"]')?.focus(); } }, n))) : null,
      mezziCat.length ? h('fieldset', { class: 'ik-blocco', 'data-mezzi': '' }, h('legend', { class: 'ik-blocco-t' }, L('Il mezzo', 'The vehicle')),
        h('div', { class: 'ik-mezzi' }, mezziCat.map(m => h('label', { class: 'ik-mezzo' + (m.id === b.modello ? ' scelto' : ''), 'data-mezzo-p': m.id },
          h('input', { type: 'radio', name: 'pp-mezzo', value: m.id, checked: m.id === b.modello ? true : null, onChange: () => { b.modello = m.id; b.ora = ''; b.extra = {}; agg(); } }),
          m.immagini[0] ? h('img', { src: m.immagini[0].url, alt: '' }) : null,
          h('span', { class: 'ik-mezzo-t' }, h('b', null, m.nome),
            h('span', { class: 'piccolo' }, [[m.marca, m.modello].filter(Boolean).join(' '), m.cilindrata ? m.cilindrata + ' cc' : null, m.potenza].filter(Boolean).join(' · ')),
            h('span', { class: 'piccolo' }, [m.eta ? L('da ' + m.eta + ' anni', 'age ' + m.eta + '+') : null, m.altezza ? L('altezza min. ' + m.altezza + ' cm', 'min. height ' + m.altezza + ' cm') : null].filter(Boolean).join(' · ')))))),
        h('span', { class: 'piccolo' }, L('I requisiti li verifica il circuito, in pista.', 'Requirements are checked at the track.'))) : null,
      h('div', { class: 'ik-blocco' },
        h('label', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l' }, L('Servizio', 'Service')),
          h('select', { id: 'pp-sv', onChange: e => { b.servizio = e.target.value; const nv = x.servizi.find(v => v.id === b.servizio); b.turni = nv.varianti[0].turni; b.ora = ''; b.extra = {}; agg(); } },
            servCat.map(v => h('option', { value: v.id, selected: v.id === sv.id ? true : null }, v.nome)))),
        sv.varianti.length > 1 ? h('div', { class: 'ik-chips', role: 'radiogroup', 'aria-label': L('Durata', 'Length') }, sv.varianti.map(va =>
          h('button', { type: 'button', role: 'radio', class: 'ik-chip', 'data-variante': va.turni, 'aria-checked': va.turni === b.turni ? 'true' : 'false', onClick: () => { b.turni = va.turni; b.ora = ''; agg(); } },
            h('b', null, va.nome), h('span', null, prezzoP(va.prezzo) + L(' a pilota', ' per driver')))))
          : h('p', { class: 'piccolo' }, (sv.giornataIntera ? L('Mezza giornata ', 'Half day ') + prezzoP(variante.prezzo) + ' · ' + L('giornata intera ', 'full day ') + prezzoP(sv.giornataIntera.prezzo) : variante.nome + ' · ' + prezzoP(variante.prezzo)) + L(' a pilota', ' per driver'))),
      h('div', { class: 'ik-blocco ik-due' },
        h('label', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l' }, L('Giorno', 'Day')),
          h('input', { id: 'pp-data', type: 'date', min: oggi, value: b.data, onChange: e => { if (e.target.value) { b.data = e.target.value; b.ora = ''; agg(); } } }),
          h('span', { class: 'piccolo ik-cap' }, dataEstesa(b.data))),
        h('div', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l', id: 'pp-pil-l' }, L('Piloti', 'Drivers')),
          stepper(b.piloti, 1, MAXP, (v) => { b.piloti = Math.max(1, Math.min(MAXP, v)); }, L('Piloti', 'Drivers'), 'pp-pil'),
          h('span', { class: 'piccolo' }, L('Un gruppo si conferma solo per intero.', 'A group is only confirmed as a whole.')))),
      h('fieldset', { class: 'ik-blocco' }, h('legend', { class: 'ik-blocco-t' }, L('Orario', 'Time')),
        orari.length && proprio ? h('div', { class: 'ik-ore ik-mezze', id: 'pp-ora', role: 'radiogroup', 'aria-label': L('Mezza giornata', 'Half day') }, mezze.map(o =>
          h('button', { type: 'button', role: 'radio', class: 'ik-ora ik-mezza', 'data-ora': o.ora, 'data-mezza': o.id, 'aria-checked': o.ok && o.ora === b.ora && !b.giornata ? 'true' : 'false', 'aria-disabled': o.ok ? null : 'true',
            'aria-label': o.nome + ', ' + o.ora + '–' + o.a + (o.ok ? '' : L(', non disponibile', ', not available')), onClick: () => { if (!o.ok) return; b.giornata = false; b.ora = o.ora; agg(); document.querySelector('[data-mezza="' + o.id + '"]')?.focus(); } },
            h('b', null, o.nome), h('span', { class: 'ik-num' }, o.ora + '–' + o.a), o.ok ? null : h('span', { class: 'piccolo' }, o.pieno ? L('Completo', 'Full') : L('Non disponibile', 'Not available')))),
          gi ? h('button', { type: 'button', role: 'radio', class: 'ik-ora ik-mezza ik-giornata', 'data-giornata': '', 'aria-checked': b.giornata ? 'true' : 'false', 'aria-disabled': gi.ok ? null : 'true',
            'aria-label': L('Giornata intera', 'Full day') + (gi.ok ? ', ' + gi.fasce.map(f => f.da + '–' + f.a).join(L(' e ', ' and ')) + ', ' + prezzoP(sv.giornataIntera.prezzo) : L(', non disponibile', ', not available')),
            onClick: () => { if (!gi.ok) return; b.giornata = true; b.ora = gi.ore[0]; agg(); document.querySelector('[data-giornata]')?.focus(); } },
            h('b', null, L('Giornata intera', 'Full day')), h('span', { class: 'ik-num' }, gi.ok ? gi.fasce.map(f => f.da.replace(':00', '') + '–' + f.a.replace(':00', '')).join(' · ') : '—'),
            h('span', { class: 'piccolo' }, gi.ok ? prezzoP(sv.giornataIntera.prezzo) + L(' a pilota', ' per driver') : gi.motivo)) : null)
        : orari.length ? h('div', { class: 'ik-ore', id: 'pp-ora', role: 'radiogroup', 'aria-label': L('Orario', 'Time') }, orari.map(o =>
          h('button', { type: 'button', role: 'radio', class: 'ik-ora', 'data-ora': o.ora, 'aria-checked': o.ora === b.ora ? 'true' : 'false', 'aria-disabled': o.ok ? null : 'true',
            'aria-label': o.ora + (o.ok ? '' : L(', non disponibile', ', not available')), onClick: () => { if (!o.ok) return; b.ora = o.ora; agg(); document.querySelector('[data-ora="' + o.ora + '"]')?.focus(); } }, o.ora)))
          : h('div', { class: 'vuoto', id: 'pp-ora' }, h('span', null, h('b', null, L('Chiuso in questo giorno', 'Closed on this day')), h('span', { class: 'piccolo' }, L('Scegli un altro giorno.', 'Choose another day.')))),
        h('span', { class: 'piccolo' }, L('Disponibilità aggiornata fino alla conferma.', 'Availability updated until you confirm.'))),
    ];
    azione = h('button', { class: 'btn pieno grande', id: 'pp-avanti1', 'aria-disabled': b.ora ? 'false' : 'true', onClick: () => { if (b.ora) vai(2); } }, L('Avanti', 'Next'));
  } else if (b.passo === 2) {
    if (b.nomi.length < b.piloti) b.nomi.length = b.piloti;
    const pronta = () => {
      const manca = [...Array(b.piloti).keys()].slice(1).find(i => !(b.nomi[i] || '').trim());
      const ok = !!(b.nome.trim() && b.telefono.trim() && b.condizioni && b.informativa && manca === undefined);
      return { ok, manca };
    };
    // Nel modulo dati non si ridisegna a ogni campo: il fuoco resta dov'è (tastiera, lettori di schermo, iPhone).
    corpo = [
      h('fieldset', { class: 'ik-blocco' }, h('legend', { class: 'ik-blocco-t' }, b.piloti > 1 ? L('Chi corre', 'Who is driving') : L('Chi prenota', 'Who is booking')),
        h('label', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l' }, (b.piloti > 1 ? L('Pilota 1 · ', 'Driver 1 · ') : '') + L('nome e cognome del referente (maggiorenne)', 'lead booker full name (adult)')),
          h('input', { id: 'pd-nome', autocomplete: 'name', value: b.nome, onInput: e => { b.nome = e.target.value; pronta(); } })),
        [...Array(b.piloti).keys()].slice(1).map(i => h('label', { class: 'ik-campo' + (b.mancaNome === i ? ' errore' : '') },
          h('span', { class: 'ik-campo-l' }, L('Pilota ', 'Driver ') + (i + 1) + L(' · nome e cognome', ' · full name')),
          h('input', { 'data-nome-pilota': i, autocomplete: 'off', value: b.nomi[i] || '', 'aria-invalid': b.mancaNome === i ? 'true' : null, onInput: e => { b.nomi[i] = e.target.value; pronta(); } }))),
        b.piloti > 1 ? h('span', { class: 'piccolo' }, L('I nomi servono al circuito per i requisiti e la classifica del turno.', 'Names are needed by the circuit for requirements and the session ranking.')) : null,
        h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: b.minori ? true : null, onChange: e => { b.minori = e.target.checked; } }), L('Tra i piloti ci sono minori: i requisiti li verifica il personale in pista', 'There are minors among the drivers: staff check requirements trackside'))),
      h('fieldset', { class: 'ik-blocco' }, h('legend', { class: 'ik-blocco-t' }, L('Contatti', 'Contacts')),
        h('div', { class: 'ik-campo' }, h('label', { class: 'ik-campo-l', for: 'pd-tel' }, L('Telefono', 'Phone')), h('div', { class: 'tel ik-tel' },
          h('select', { 'aria-label': L('Prefisso', 'Country code'), id: 'pd-pref', onChange: e => { b.prefisso = e.target.value; } }, PREFISSI.map(p => h('option', { value: p, selected: p === b.prefisso ? true : null }, p))),
          h('input', { id: 'pd-tel', type: 'tel', autocomplete: 'tel-national', value: b.telefono, onInput: e => { b.telefono = e.target.value; pronta(); } }))),
        h('label', { class: 'ik-campo' }, h('span', { class: 'ik-campo-l' }, L('Email (facoltativa)', 'Email (optional)')), h('input', { id: 'pd-mail', type: 'email', autocomplete: 'email', value: b.email, onInput: e => { b.email = e.target.value; } }))),
      h('div', { class: 'ik-blocco' }, h('div', { class: 'ik-campo' }, h('label', { class: 'ik-campo-l', for: 'pd-buono' }, L('Buono regalo (facoltativo)', 'Gift card (optional)')),
        h('div', { class: 'ik-buono' }, h('input', { id: 'pd-buono', value: b.buono, placeholder: 'REGALO-DEMO-50', onInput: e => { b.buono = e.target.value; } }),
          h('button', { type: 'button', class: 'btn', onClick: () => { b.buonoInfo = c.F.buono(b.buono); agg(); } }, L('Verifica', 'Check'))),
        b.buono && b.buonoInfo === null ? h('span', { class: 'avviso', role: 'alert' }, L('Codice non valido', 'Invalid code')) : b.buonoInfo ? h('span', { class: 'piccolo', role: 'status' }, b.buonoInfo.scaduto ? L('Buono scaduto', 'Gift card expired') : L('Saldo ', 'Balance ') + euro(b.buonoInfo.saldo) + ' · ' + L('scade il ', 'expires ') + M.dataBreve(b.buonoInfo.scadenza)) : null)),
      h('fieldset', { class: 'ik-blocco' }, h('legend', { class: 'ik-blocco-t' }, L('Condizioni e consensi', 'Terms and consents')),
        h('label', { class: 'spunta' }, h('input', { id: 'pd-cond', type: 'checkbox', checked: b.condizioni ? true : null, onChange: e => { b.condizioni = e.target.checked; pronta(); } }), L('Accetto le condizioni del circuito, comprese quelle di annullamento (dimostrative)', 'I accept the circuit’s terms, including cancellation (demo)')),
        h('label', { class: 'spunta' }, h('input', { id: 'pd-info', type: 'checkbox', checked: b.informativa ? true : null, onChange: e => { b.informativa = e.target.checked; pronta(); } }), L('Ho letto l’informativa privacy (dimostrativa)', 'I have read the privacy notice (demo)')),
        h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: b.commerciali ? true : null, onChange: e => { b.commerciali = e.target.checked; } }), L('Facoltativo: voglio ricevere novità e offerte', 'Optional: send me news and offers'))),
      b.errore ? h('p', { class: 'avviso', role: 'alert' }, b.errore) : null,
    ];
    // Il pulsante resta attivo: se manca qualcosa lo diciamo e portiamo il fuoco lì, invece di un pulsante spento senza spiegazioni.
    azione = h('button', { class: 'btn pieno grande', id: 'pp-avanti3', onClick: () => {
      const r = pronta();
      const vai2 = (sel, msg) => { b.errore = msg; agg(); document.querySelector(sel)?.focus(); };
      if (!b.nome.trim()) return vai2('#pd-nome', L('Scrivi nome e cognome del referente.', 'Write the lead booker’s full name.'));
      if (r.manca !== undefined) { b.mancaNome = r.manca; return vai2('[data-nome-pilota="' + r.manca + '"]', L('Scrivi il nome del pilota ', 'Write the name of driver ') + (r.manca + 1) + '.'); }
      if (!b.telefono.trim()) return vai2('#pd-tel', L('Scrivi il numero di telefono.', 'Write your phone number.'));
      if (!b.condizioni || !b.informativa) return vai2(!b.condizioni ? '#pd-cond' : '#pd-info', L('Accetta le condizioni e conferma di aver letto l’informativa.', 'Accept the terms and confirm you read the privacy notice.'));
      b.mancaNome = -1; vai(3);
    } }, L('Avanti', 'Next'));
  } else {
    // Passo 3 · servizi a tutto schermo e conferma
    corpo = [
      h('p', { class: 'ik-sub' }, proprio ? L('Hai il tuo kart: qui trovi chi ti aiuta al box e in pista.', 'You have your own kart: here is who helps you in the pits and on track.')
        : L('Con il kart a noleggio gomme e box sono del circuito: qui trovi quello che serve a te.', 'With a rental kart tyres and pit are the circuit’s: here is what you need.'),
      ' ', L('Facoltativi: puoi confermare anche senza.', 'Optional: you can confirm without them.')),
      h('div', { class: 'ik-servizi' }, extraVisibili.map(e => {
        const v = b.extra[e.id] || (b.extra[e.id] = { si: false, qta: 1 }); const lib = liberi[e.id] || 0;
        return h('div', { class: 'ik-servizio' + (v.si ? ' on' : ''), 'data-extra': e.id },
          h('div', { class: 'ik-servizio-t' }, h('b', null, T(e.nome)), h('span', { class: 'piccolo' }, T(e.condizioni)),
            h('span', { class: 'piccolo ik-tenue' }, L('Fornisce: ', 'Provided by: ') + e.fornitore + ' · ' + L('incassa: ', 'collects: ') + e.incassa)),
          h('div', { class: 'ik-servizio-p' }, h('span', { class: 'ik-num' }, euro0(e.prezzo)), h('small', null, '/ ' + e.unita + (e.cauzione ? ' · ' + L('cauzione ', 'deposit ') + euro0(e.cauzione) : '')),
            lib > 0 ? h('button', { type: 'button', class: 'ik-agg', 'data-aggiungi': e.id, 'aria-pressed': v.si ? 'true' : 'false', 'aria-label': (v.si ? L('Togli ', 'Remove ') : L('Aggiungi ', 'Add ')) + T(e.nome),
              onClick: () => { v.si = !v.si; v.qta = Math.min(v.qta, lib); agg(); document.querySelector('[data-aggiungi="' + e.id + '"]')?.focus(); } }, v.si ? L('Aggiunto', 'Added') : L('Aggiungi', 'Add'))
              : h('span', { class: 'piccolo' }, L('Esaurito per questa data', 'Sold out for this date')),
            v.si && lib > 1 ? h('input', { class: 'num-in', type: 'number', min: '1', max: String(lib), value: String(v.qta), 'aria-label': L('Quantità ', 'Quantity ') + T(e.nome), onChange: ev => { v.qta = Math.max(1, Math.min(lib, Number(ev.target.value) || 1)); agg(); } }) : null));
      })),
      !c.F.account() && ikb ? h('div', { class: 'scheda', 'data-serve-account': '', stile: 'gap:8px' },
        h('b', null, L('Per prenotare su KeiPaddock serve il tuo account', 'You need your account to book on KeiPaddock')),
        h('span', { class: 'piccolo' }, L('È lo stesso account di KartLab Pro. Serve anche a disdire, a ritrovare le prenotazioni e a confrontare i tuoi tempi.', 'It is the same account as KartLab Pro. You also use it to cancel, find your bookings and compare your times.')),
        h('button', { class: 'btn pieno', id: 'pp-accedi', stile: 'align-self:flex-start', onClick: () => { c.F.accediAccountDemo(); agg(); } }, L('Accedi e continua (simulato)', 'Sign in and continue (simulated)'))) : null,
      h('p', { class: 'piccolo', 'data-riep-pagamento': '' }, L('Nessun pagamento ora: il turno si paga in pista al circuito. Il video on-board si aggiunge dopo, con pagamento online. Disdetta gratuita da KeiPaddock fino a 2 ore prima.', 'No payment now: the session is paid at the track. The on-board video can be added later, paid online. Free cancellation on KeiPaddock up to 2 hours before.')),
      h('div', { class: 'ik-fornitori' }, Object.entries(perFornitore).map(([k, f]) => h('div', { class: 'kv', 'data-fornitore': k }, h('span', null, k + ' · ' + L('incassa: ', 'collects: ') + f.incassa), h('b', null, euro(f.valore))))),
      b.errore ? h('p', { class: 'avviso', role: 'alert' }, b.errore) : null,
    ];
    azione = h('button', { class: 'btn pieno grande', id: 'pp-invia', 'aria-disabled': !c.F.account() && ikb ? 'true' : null, onClick: (e) => {
      if (b.inviando || e.currentTarget.getAttribute('aria-disabled') === 'true') return;
      e.currentTarget.setAttribute('aria-disabled', 'true');
      b.inviando = true;
      Promise.resolve((c.F.ikbPrenota || c.F.inviaRichiesta)(slug, { modello: mezzo ? mezzo.id : null, servizio: sv.id, data: b.data, ora: b.ora, giornata: !!b.giornata, piloti: b.piloti, turni: variante.turni, extra: scelti.map(x2 => ({ id: x2.id, qta: b.extra[x2.id].qta })),
        nome: b.nome.trim(), nomi: b.nomi.slice(1, b.piloti).map(n => (n || '').trim()), prefisso: b.prefisso, telefono: b.telefono.trim(), email: b.email.trim(), lingua: lingua() === 'en' ? 'en' : linguaDaPrefisso(b.prefisso), minori: b.minori, commerciali: b.commerciali,
        buono: buonoScalato ? b.buono : '', totaleBuonoApplicabile: buonoApplicabile, chiave: b.chiave, condizioni: b.condizioni, informativa: b.informativa }))
        .catch(er => ({ ok: false, motivo: L('Collegamento non riuscito', 'Connection failed') + ' (' + er.message + ')' }))
        .then(r => { b.inviando = false; if (r.ok) b.esito = r; else if (r.congelato) b.errore = r.motivo; else { b.errore = r.motivo + '. ' + L('Non è stato registrato nulla: torna indietro e scegli di nuovo, oppure continua senza il servizio.', 'Nothing was recorded: go back and choose again, or continue without the service.'); if (r.extra && b.extra[r.extra]) b.extra[r.extra].si = false; }
          agg(); window.scrollTo(0, 0); });
    } }, ikb ? L('Prenota · paghi in pista', 'Book · pay at the track') : L('Invia la richiesta', 'Send request'));
  }

  const titoli = [[L('Prenota', 'Book'), x.nome], [b.piloti > 1 ? L('Chi corre', 'Who is driving') : L('Chi prenota', 'Who is booking'), x.nome + ' · ' + nPil], [L('Completa la giornata', 'Complete your day'), L('Scelti per la tua prenotazione.', 'Chosen for your booking.')]];
  const indietro = b.passo === 1 ? h('a', { class: 'ik-indietro', href: '#/portale/c/' + slug, 'aria-label': L('Torna a ', 'Back to ') + x.nome }, ico('M15 5l-7 7 7 7'))
    : h('button', { type: 'button', class: 'ik-indietro', 'aria-label': L('Indietro', 'Back'), onClick: () => vai(b.passo - 1) }, ico('M15 5l-7 7 7 7'));
  const barra = h('div', { class: 'ik-barra' },
    h('span', { class: 'ik-barra-t' }, h('small', null, L('In pista, al circuito', 'At the track')), h('b', { class: 'ik-num' }, inPista === null ? prezzoP(prezzoScelto) : euro(inPista)),
      h('small', null, [b.ora ? dataEstesa(b.data).split(' ').slice(0, 3).join(' ') + ' · ' + b.ora : null, nPil].filter(Boolean).join(' · '))),
    azione);
  const riepilogo = h('aside', { class: 'ik-riep', 'aria-label': L('Riepilogo', 'Summary') },
    h('h2', { class: 'ik-riep-t' }, L('Riepilogo', 'Summary')),
    h('dl', { class: 'ik-riep-dl' }, righe.map(([k, v]) => h('div', { 'data-riep-mezzo': mezzo && v === mezzo.nome ? '' : null }, h('dt', null, k), h('dd', null, v)))),
    totali, barra);
  return guscio(c, h('div', { class: 'ik-pren' + (b.passo === 3 ? ' ik-pren-pieno' : '') },
    h('div', { class: 'ik-pren-capo' }, indietro, h('ol', { class: 'ik-passi', 'aria-label': L('Passo ', 'Step ') + b.passo + L(' di 3', ' of 3') },
      [1, 2, 3].map(n => h('li', { 'aria-current': n === b.passo ? 'step' : null, class: n < b.passo ? 'fatto' : '' })))),
    h('div', { class: 'ik-pren-grid' },
      h('div', { class: 'ik-pren-main' }, b.passo === 3 ? h('div', { class: 'ik-occ' }, L('Prima di confermare', 'Before you confirm')) : null,
        h('h1', { class: 'h-pag' }, titoli[b.passo - 1][0], h('br'), h('span', { class: 'ik-tenue' }, titoli[b.passo - 1][1])), corpo),
      riepilogo)), { attiva: 'piste' });
}
