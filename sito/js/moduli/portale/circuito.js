// Pagina canonica del circuito (decisione 3; 11.2, 11.3, 11.11, 11.12): una sola pagina per circuito.
// Stato di oggi, Prenota e Contatta, servizi, calendario mensile, scheda pista con tracciato, classifiche, recensioni verificate, come arrivare.
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { L, T, guscio, disegnoTracciato, tempo, prezzoP, nomeMese, dataEstesa, passaggio, euro } from './comune.js';
import { moduloDi, STRUTTURE_BASE } from '../../core/strutture.js';

const st = {};
const SIMB = { aperto: '✓', 'quasi pieno': '◐', pieno: '✕', chiuso: '–', evento: '★', passato: '·' };
const ST_GIORNO = { aperto: ['Aperto', 'Open'], 'quasi pieno': ['Quasi pieno', 'Almost full'], pieno: ['Pieno', 'Full'], chiuso: ['Chiuso', 'Closed'], evento: ['Evento', 'Event'], passato: ['Passato', 'Past'] };

export default function circuito(c, slug) {
  const x = c.F.circuitoPubblico(slug);
  if (!x) return guscio(c, h('div', { class: 'negato' }, h('h1', { class: 'h-sez' }, L('Circuito non disponibile', 'Circuit not available')), h('p', null, L('Il circuito non è pubblicato o è sospeso.', 'The circuit is not published or is suspended.')), h('a', { class: 'btn', href: '#/portale' }, L('Tutte le piste', 'All tracks'))));
  const oggi = c.F.oggi();
  const s = st[slug] || (st[slug] = { anno: Number(oggi.slice(0, 4)), mese: Number(oggi.slice(5, 7)), giorno: null, cat: 0 });
  const p = x.portale;
  const apertoOggi = M.fasce(x, oggi).length > 0;
  // calendario
  const giorni = c.F.calendarioMese(slug, s.anno, s.mese);
  const primo = (M.dataObj(giorni[0].data).getUTCDay() + 6) % 7;
  const cambiaMese = (k) => { let m = s.mese + k, a = s.anno; if (m < 1) { m = 12; a--; } if (m > 12) { m = 1; a++; } s.mese = m; s.anno = a; s.giorno = null; c.ridisegna(); };
  const giorno = s.giorno && giorni.find(g => g.data === s.giorno);
  const fasceG = giorno ? M.fasce(x, giorno.data) : [];
  const rec = p.recensioniVerificate || [];
  const media = rec.length ? Math.round(rec.reduce((a, r) => a + r.voto, 0) / rec.length * 10) / 10 : null;
  const cl = (p.classifiche || [])[s.cat];
  return guscio(c, [
    h('section', { class: 'p-testa-circ ik-gara-eroe' + (p.foto ? '' : ' senza-foto') },
      p.foto ? h('img', { src: p.foto, alt: '', decoding: 'async', fetchpriority: 'high' }) : null, h('span', { class: 'ik-eroe-velo', 'aria-hidden': 'true' }),
      h('div', { class: 'ik-gara-eroe-t' },
        h('p', { class: 'ik-circ-stato' }, h('span', { class: 'ik-stato ' + (apertoOggi ? 'ik-stato-aperta' : 'ik-stato-chiusa') }, apertoOggi ? L('Aperto oggi', 'Open today') : L('Chiuso oggi', 'Closed today')),
          h('span', null, [p.regione, p.provincia].filter(Boolean).join(' · '))),
        h('h1', { class: 'h-pag' }, x.nome), h('p', null, T(p.descrizione)),
        h('div', { class: 'p-azioni' }, h('a', { class: 'btn pieno grande', href: '#/portale/c/' + slug + '/prenota' }, L('Prenota', 'Book')),
          h('a', { class: 'btn grande ik-btn-vetro', href: '#contatti-circuito', onClick: (e) => { e.preventDefault(); document.getElementById('contatti-circuito').scrollIntoView(); } }, L('Contatta', 'Contact'))))),
    h('dl', { class: 'ik-circ-fatti' },
      [[L('Pista', 'Track'), p.lunghezza ? String(p.lunghezza).replace('.', ',') + ' m' : '—'],
       [L('Turni da', 'Sessions from'), (() => { const v = M.daPrezzo ? M.daPrezzo(x.servizi) : null; return v == null ? '—' : euro(v).replace(',00', ''); })()],
       [L('Oggi', 'Today'), apertoOggi ? M.fasce(x, oggi).map(f => f.da + '–' + f.a).join(' · ') : L('chiuso', 'closed')],
       [L('Recensioni', 'Reviews'), media === null ? '—' : '★ ' + String(media).replace('.', ',') + ' · ' + rec.length]]
        .map(([k, v]) => h('div', null, h('dt', null, k), h('dd', { class: k === L('Oggi', 'Today') ? null : 'ik-num' }, v)))),
    h('section', { class: 'p-sez', 'aria-labelledby': 'tit-servizi' }, h('p', { class: 'ik-occ' }, L('Mezzi e turni', 'Vehicles and sessions')), h('h2', { class: 'h-sez', id: 'tit-servizi' }, L('Scegli come correre.', 'Choose how to race.')),
      [['kart', L('Kart a noleggio', 'Rental karts')], ['moto', L('Moto', 'Bikes')], ['proprio', L('Con il tuo kart', 'With your own kart')]].map(([k, n]) => {
        const lista = x.servizi.filter(v => { const t = M.tipologia(x, v.tipologia) || {}; return (t.propri ? 'proprio' : t.categoria === 'Moto' ? 'moto' : 'kart') === k; });
        const mezzi = x.modelli.filter(m => m.servizi.some(id => lista.some(v => v.id === id)));
        const daPrezzo = (m) => { const p = x.servizi.filter(v => m.servizi.includes(v.id)).flatMap(v => v.varianti.filter(va => va.turni === 1).map(va => va.prezzo)).filter(p => p && p.modo === 'importo').map(p => p.euro); return p.length ? Math.min(...p) : null; };
        return lista.length ? h('div', { 'data-gruppo': k }, h('h3', { class: 'h-blk' }, n),
          mezzi.length ? h('div', { class: 'p-mezzi-pub' }, mezzi.map(m => { const dp = daPrezzo(m);
            return h('article', { class: 'p-mezzo-card', 'data-mezzo-pub': m.id },
              m.immagini.length ? h('div', { class: 'p-galleria' }, m.immagini.map((im, i) => h('img', { src: im.url, alt: i ? '' : m.nome, loading: 'lazy' }))) : null,
              h('div', { class: 'p-mezzo-corpo' },
                h('b', { class: 'p-mezzo-n' }, m.nome),
                h('span', { class: 'piccolo' }, [[m.marca, m.modello].filter(Boolean).join(' '), m.motore, m.cilindrata ? m.cilindrata + ' cc' : null, m.potenza].filter(Boolean).join(' · ')),
                m.descrizione && m.descrizione.it ? h('span', null, L(m.descrizione.it, m.descrizione.en || m.descrizione.it)) : null,
                h('span', { class: 'piccolo' }, L('Accesso: ', 'Requirements: ') + ([m.eta ? L('da ' + m.eta + ' anni', 'age ' + m.eta + '+') : null, m.altezza ? L('altezza minima ' + m.altezza + ' cm', 'min. height ' + m.altezza + ' cm') : null, m.esperienza, m.requisiti].filter(Boolean).join(' · ') || L('indicati dal circuito in pista', 'given by the circuit at the track'))),
                m.sicurezza && m.sicurezza.it ? h('span', { class: 'piccolo' }, L('Sicurezza: ', 'Safety: ') + L(m.sicurezza.it, m.sicurezza.en || m.sicurezza.it)) : null,
                m.video ? h('a', { href: m.video, rel: 'noopener', target: '_blank' }, L('Guarda il video', 'Watch the video')) : null,
                h('div', { class: 'p-mezzo-piede' }, h('b', null, dp === null ? L('Prezzo su richiesta al circuito', 'Price from the circuit') : L('da ', 'from ') + euro(dp) + L(' a turno', ' per session')),
                  m.disponibili ? h('button', { class: 'btn pieno', onClick: () => { passaggio.slug = slug; passaggio.modello = m.id; c.vai ? c.vai('#/portale/c/' + slug + '/prenota') : (location.hash = '#/portale/c/' + slug + '/prenota'); } }, L('Prenota', 'Book'))
                    : h('span', { class: 'piccolo' }, L('Non disponibile al momento', 'Not available right now')))));
          })) : null,
          h('div', { class: 'p-servizi' }, lista.map(v => h('div', { class: 'scheda' }, h('b', null, v.nome), h('span', { class: 'piccolo' }, M.tipologia(x, v.tipologia).nome + ' · ' + v.durata + ' min'),
          h('span', null, v.varianti.map(va => va.nome + ': ' + prezzoP(va.prezzo)).join(' · ')))))) : null; }),
      h('p', { class: 'piccolo' }, L('Prezzi del circuito, IVA inclusa, dimostrativi. Si paga in pista al circuito.', 'Circuit prices, VAT included, demo values. You pay the circuit at the track.'))),
    h('section', { class: 'p-sez', 'aria-labelledby': 'tit-cal' }, h('p', { class: 'ik-occ' }, L('Calendario', 'Calendar')), h('h2', { class: 'h-sez', id: 'tit-cal' }, L('Quando c’è posto.', 'When there’s room.')),
      h('div', { class: 'p-mese' }, h('button', { class: 'btn', onClick: () => cambiaMese(-1), 'aria-label': L('Mese precedente', 'Previous month') }, '‹'), h('b', { 'aria-live': 'polite' }, nomeMese(s.mese) + ' ' + s.anno), h('button', { class: 'btn', onClick: () => cambiaMese(1), 'aria-label': L('Mese successivo', 'Next month') }, '›')),
      h('div', { class: 'p-cal', role: 'group', 'aria-label': L('Disponibilità del mese', 'Monthly availability') },   // gruppo di pulsanti: «grid» richiede righe e celle
        (lingua_ => ['L', 'M', 'M', 'G', 'V', 'S', 'D'])().map((g, i) => h('span', { class: 'p-cal-int', 'aria-hidden': 'true' }, L(g, ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]))),
        Array.from({ length: primo }, () => h('span', { class: 'p-cal-vuoto' })),
        giorni.map(g => h('button', { class: 'p-giorno st-g-' + g.stato.replace(' ', '-'), 'data-giorno': g.data, 'aria-pressed': s.giorno === g.data ? 'true' : 'false', disabled: ['chiuso', 'passato'].includes(g.stato) ? true : null,
          'aria-label': dataEstesa(g.data) + ': ' + L(...ST_GIORNO[g.stato]), onClick: () => { s.giorno = g.data; c.ridisegna(); } }, h('b', null, String(Number(g.data.slice(8)))), h('i', { class: 'sim-g', 'aria-hidden': 'true' }, SIMB[g.stato]), h('span', null, L(...ST_GIORNO[g.stato]))))),
      h('p', { class: 'piccolo legenda-cal' }, ['aperto', 'quasi pieno', 'pieno', 'evento', 'chiuso'].map(k => SIMB[k] + ' ' + L(...ST_GIORNO[k])).join('   ')),
      h('p', { class: 'piccolo' }, L('Disponibilità indicativa: i posti si bloccano solo quando invii la richiesta.', 'Indicative availability: seats are held only when you send the request.')),
      giorno ? h('div', { class: 'pannello p-giorno-det' }, h('b', null, dataEstesa(giorno.data)),
        fasceG.map(f => h('div', { class: 'kv' }, h('span', null, f.nome + ' ' + f.da + '–' + f.a), h('b', null, x.servizi.filter(v => c.F.orariPortale(slug, { data: giorno.data, servizio: v.id, piloti: 1, turni: v.varianti[0].turni }).some(o => o.ok && o.ora >= f.da && o.ora < f.a)).map(v => v.nome.split(' · ')[0]).join(', ') || L('completo', 'full')))),
        h('button', { class: 'btn pieno', 'data-prenota-giorno': giorno.data, onClick: () => { passaggio.data = giorno.data; passaggio.slug = slug; location.hash = '#/portale/c/' + slug + '/prenota'; } }, L('Prenota questo giorno', 'Book this day'))) : null),
    !p.tracciato ? null : h('section', { class: 'p-sez', 'aria-labelledby': 'tit-pista' }, h('p', { class: 'ik-occ' }, L('La pista', 'The track')), h('h2', { class: 'h-sez', id: 'tit-pista' }, L('Il tracciato.', 'The layout.')),
      h('div', { class: 'p-pista' }, h('div', { class: 'p-trac' }, disegnoTracciato(p.tracciato, L('Tracciato di ', 'Track layout of ') + x.nome)),
        h('div', { class: 'kvs' }, h('div', { class: 'kv' }, h('span', null, L('Lunghezza', 'Length')), h('b', null, String(p.lunghezza).replace('.', ',') + ' m')),
          h('div', { class: 'kv' }, h('span', null, L('Larghezza', 'Width')), h('b', null, p.larghezza === 'non disponibile' ? L('non disponibile', 'not available') : p.larghezza)),
          h('div', { class: 'kv' }, h('span', null, L('Senso di marcia', 'Direction')), h('b', null, p.senso)),
          h('div', { class: 'kv' }, h('span', null, L('Configurazioni', 'Layouts')), h('b', null, 'Pista completa')),
          h('div', { class: 'kv' }, h('span', null, L('Categorie ammesse', 'Allowed categories')), h('b', null, x.tipologie.map(t => t.nome).join(', '))),
          h('div', { class: 'kv' }, h('span', null, L('Orari tipici', 'Typical hours')), h('b', null, x.cfg.orari.fasce.map(f => f.da + '–' + f.a).join(' · '))),
          h('div', { class: 'kv' }, h('span', null, L('Omologazione', 'Homologation')), h('b', null, L('non disponibile', 'not available'))),
          h('p', { class: 'piccolo' }, p.fonte)))),
    !cl ? null : h('section', { class: 'p-sez', 'aria-labelledby': 'tit-class' }, h('p', { class: 'ik-occ' }, L('Classifica e record', 'Leaderboard and records')), h('h2', { class: 'h-sez', id: 'tit-class' }, L('I più veloci qui.', 'The fastest here.')),
      h('div', { class: 'filtri', role: 'tablist' }, p.classifiche.map((k, i) => h('button', { role: 'tab', class: 'filtro', 'aria-selected': i === s.cat ? 'true' : 'false', onClick: () => { s.cat = i; c.ridisegna(); } }, k.nome))),
      h('div', { class: 'tab-scroll' }, h('table', { class: 'dati compatta', 'data-classifica': cl.id }, h('thead', null, h('tr', null, h('th', { class: 'num' }, '#'), h('th', null, L('Pilota', 'Driver')), h('th', { class: 'num' }, L('Miglior giro', 'Best lap')), h('th', null, L('Data', 'Date')))),
        h('tbody', null, cl.righe.map(r => h('tr', null, h('td', { class: 'num' }, String(r.pos)), h('td', null, r.minore && r.pilota === 'Pilota minorenne' ? L('Pilota minorenne', 'Junior driver') : r.pilota), h('td', { class: 'num tempo' }, tempo(r.tempo)), h('td', null, M.dataBreve(r.data))))))),
      h('p', { class: 'piccolo' }, L('Dati dimostrativi nel formato delle classifiche KartLab Pro, tempi al millesimo. Classifiche Rental separate da quelle con kart proprio; i minori senza consenso non sono nominati. ', 'Demo data in the KartLab Pro leaderboard format, times to the thousandth. Rental separate from own-kart leaderboards; minors without consent are not named. '), L('Per entrare in classifica usa KartLab Pro.', 'Use KartLab Pro to join the leaderboard.'))),
    !p.recensioniVerificate ? null : h('section', { class: 'p-sez', 'aria-labelledby': 'tit-rec' }, h('p', { class: 'ik-occ' }, L('Recensioni verificate', 'Verified reviews')), h('h2', { class: 'h-sez', id: 'tit-rec' }, L('Chi ha corso qui.', 'From people who raced here.')),
      h('p', { class: 'p-media' }, media === null ? L('Nessuna recensione', 'No reviews') : h('span', null, h('b', null, String(media).replace('.', ',') + ' / 5'), ' · ' + rec.length + ' ' + L('recensioni', 'reviews'))),
      h('details', { class: 'dettagli' }, h('summary', null, L('Come sono verificate', 'How they are verified')),
        h('p', { class: 'piccolo' }, L('Recensisce solo chi ha una prenotazione che il circuito ha certificato come servita: una recensione per prenotazione, entro un termine. Si pubblicano anche le negative; nessun incentivo; il circuito può rispondere ma non cancellare. Dati e testi dimostrativi.', 'Only drivers whose booking the circuit certified as served can review: one review per booking, within a time limit. Negative reviews are published too; no incentives; the circuit may reply but not delete. Demo data and texts.'))),
      rec.map(r => h('div', { class: 'riga p-rec', 'data-recensione': r.id }, h('div', { class: 'c' }, h('span', { class: 'tipo' }, '★'.repeat(r.voto) + '☆'.repeat(5 - r.voto) + ' · ' + L('Servizio verificato', 'Verified service') + ' · ' + r.mese.split('-').reverse().join('/')),
        h('span', { class: 'tt' }, r.autore), h('span', { class: 'st' }, r.testo), r.risposta ? h('span', { class: 'nota' }, L('Risposta del circuito: ', 'Circuit reply: ') + r.risposta) : null),
        r.segnalata ? h('span', { class: 'piccolo' }, L('Segnalata', 'Reported')) : h('button', { class: 'btn-testo', onClick: () => { c.F.segnalaRecensione(slug, r.id); c.ridisegna(); } }, L('Segnala', 'Report'))))),
    serviziPista(c, slug, x),
    h('section', { class: 'p-sez', id: 'contatti-circuito', 'aria-labelledby': 'tit-cont' }, h('p', { class: 'ik-occ' }, L('Contatti', 'Contacts')), h('h2', { class: 'h-sez', id: 'tit-cont' }, L('Come arrivare.', 'Getting there.')),
      h('div', { class: 'kvs' }, h('div', { class: 'kv' }, h('span', null, L('Posizione', 'Location')), h('b', null, p.lat != null ? p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) : (p.indirizzo || '—'))),
        h('div', { class: 'kv' }, h('span', null, L('Telefono', 'Phone')), h('b', null, (x.cfg.generali.telefono || '—') + (c.F.demo ? ' ' + L('(fittizio)', '(fictitious)') : ''))),
        h('div', { class: 'kv' }, h('span', null, 'Email'), h('b', null, x.cfg.generali.email))),
      h('p', { class: 'piccolo' }, L('Turni e servizi del circuito li eroga e li incassa il circuito. KeiPaddock, servizio di KeiPRO srls, incassa online solo i propri servizi, come il video on-board.', 'Circuit sessions and services are provided and collected by the circuit. KeiPaddock, a KeiPRO srls service, only collects its own services online, such as the on-board video.'))),
  ], { attiva: 'piste' });
}

// ───────── SERVIZI-PISTA-01 (Salvo, 12/12/2026: ristoranti e servizi delle piste, «vederli e prenotarli») ─────────
// Il pilota vede ristorante, bar, hotel, eventi…; quelli prenotabili si chiedono con l'account KeiPRO e la pista conferma o rifiuta.
// Nessun pagamento qui: il servizio si paga alla pista.
const rich = {};
function serviziPista(c, slug, x) {
  const lista = (x.portale && x.portale.strutture) || [];
  if (!lista.length) return null;
  const cat = ((c.F.catalogoModelli && c.F.catalogoModelli()) || {}).strutture || STRUTTURE_BASE;
  const oggi = c.F.oggi();
  const scheda = (sv) => {
    const mod = moduloDi(cat, sv.tipo), si = sv.prenotabile && mod !== 'nessuno';
    const r = rich[slug + sv.id];
    const campo = (et, input) => h('label', { class: 'campo', stile: 'display:flex;flex-direction:column;gap:4px' }, h('span', null, et), input);
    const inp = (k, at = {}) => h('input', { value: r[k] || '', onChange: e => { r[k] = e.target.value; }, ...at });
    const invia = async () => {
      r.errore = !r.giorno || r.giorno < oggi ? L('Scegli il giorno', 'Choose the day')
        : mod === 'tavolo' && !/^\d{2}:\d{2}$/.test(r.ora || '') ? L('Indica l’ora', 'Choose the time')
        : mod === 'camera' && !(+r.notti >= 1) ? L('Indica quante notti', 'How many nights?')
        : ['tavolo', 'camera', 'evento'].includes(mod) && !(+r.persone >= 1) ? L('Indica quante persone', 'How many people?') : '';
      if (r.errore) { c.ridisegna(); return; }
      r.invio = true; c.ridisegna();
      try {
        const e = await c.F.richiediStruttura(slug, sv.id, { modulo: mod, giorno: r.giorno, ora: r.ora, notti: r.notti, persone: r.persone, note: r.note, nome: r.nome, telefono: r.telefono });
        if (e && e.ok) { rich[slug + sv.id] = { inviata: true }; if (c.F.ricaricaMieRichiesteStrutture) c.F.ricaricaMieRichiesteStrutture(); }
        else { r.errore = (e && e.motivo) || L('Richiesta non inviata', 'Request not sent'); }
      } catch (err) { r.errore = err.message; }
      if (rich[slug + sv.id]) rich[slug + sv.id].invio = false; c.ridisegna();
    };
    return h('article', { class: 'scheda', 'data-struttura-pubblica': sv.id, stile: 'gap:8px' },
      sv.foto ? h('img', { src: sv.foto, alt: '', loading: 'lazy', decoding: 'async', stile: 'width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px' }) : null,
      h('b', null, sv.nome),
      sv.descrizione ? h('span', null, sv.descrizione) : null,
      sv.orari ? h('span', { class: 'piccolo' }, L('Orari: ', 'Hours: ') + sv.orari) : null,
      sv.telefono ? h('a', { class: 'piccolo', href: 'tel:' + sv.telefono.replace(/\s/g, '') }, sv.telefono) : null,
      !si ? null
      : r && r.inviata ? h('p', { class: 'ok', role: 'status', 'data-richiesta-inviata': '' }, L('Richiesta inviata: la pista ti risponde in «Le mie prenotazioni». Si paga alla pista.', 'Request sent: the track replies in «My bookings». You pay the track.'))
      : !r ? h('button', { class: 'btn pieno', type: 'button', 'data-chiedi': sv.id, stile: 'align-self:flex-start', onClick: () => { rich[slug + sv.id] = { giorno: oggi, persone: '2', notti: '1' }; c.ridisegna(); } },
          mod === 'tavolo' ? L('Prenota un tavolo', 'Book a table') : mod === 'camera' ? L('Chiedi una camera', 'Request a room') : L('Chiedi', 'Request'))
      : !c.F.account() ? h('div', { class: 'scheda', 'data-serve-account': '', stile: 'gap:8px' },
          h('b', null, L('Per chiedere serve il tuo account KeiPRO', 'You need your KeiPRO account to request')),
          c.F.accediAccountDemo ? h('button', { class: 'btn pieno', type: 'button', stile: 'align-self:flex-start', onClick: () => { c.F.accediAccountDemo(); c.ridisegna(); } }, L('Accedi e continua (simulato)', 'Sign in and continue (simulated)'))
            : h('a', { class: 'btn pieno', href: '#/portale/account', stile: 'align-self:flex-start' }, L('Accedi o registrati', 'Sign in or register')))
      : h('div', { class: 'colonna', 'data-modulo-richiesta': sv.id, stile: 'gap:8px' },
          h('div', { class: 'griglia2' },
            campo(mod === 'camera' ? L('Arrivo', 'Arrival') : L('Giorno', 'Day'), inp('giorno', { type: 'date', min: oggi })),
            mod === 'tavolo' ? campo(L('Ora', 'Time'), inp('ora', { type: 'time' })) : null,
            mod === 'camera' ? campo(L('Notti', 'Nights'), inp('notti', { type: 'number', min: '1', max: '60', inputmode: 'numeric' })) : null,
            ['tavolo', 'camera', 'evento'].includes(mod) ? campo(L('Persone', 'People'), inp('persone', { type: 'number', min: '1', max: '500', inputmode: 'numeric' })) : null,
            campo(L('Nome', 'Name'), inp('nome', { maxlength: '80', autocomplete: 'name' })), campo(L('Telefono', 'Phone'), inp('telefono', { maxlength: '30', type: 'tel', autocomplete: 'tel' }))),
          campo(L('Note per la pista', 'Notes for the track'), inp('note', { maxlength: '500' })),
          r.errore ? h('p', { class: 'avviso', role: 'alert' }, r.errore) : null,
          h('p', { class: 'piccolo' }, L('È una richiesta: la pista conferma o rifiuta. Niente da pagare ora, si paga alla pista.', 'This is a request: the track confirms or declines. Nothing to pay now, you pay the track.')),
          h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn pieno', type: 'button', 'data-invia-richiesta': sv.id, disabled: r.invio ? true : null, onClick: invia }, r.invio ? L('Invio…', 'Sending…') : L('Invia la richiesta', 'Send request')),
            h('button', { class: 'btn', type: 'button', onClick: () => { delete rich[slug + sv.id]; c.ridisegna(); } }, L('Annulla', 'Cancel')))));
  };
  return h('section', { class: 'p-sez', 'aria-labelledby': 'tit-strutture', 'data-servizi-pista-pubblici': '' },
    h('p', { class: 'ik-occ' }, L('Alla pista', 'At the track')), h('h2', { class: 'h-sez', id: 'tit-strutture' }, L('Servizi della pista', 'Track services')),
    h('div', { class: 'ik-griglia-servizi', stile: 'display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))' }, lista.map(scheda)));
}
