// KeiPaddock · pagine del piè di pagina (concept IKB-00): Servizi al pilota, App (KartLab Pro e Rental), Programma piste con demo in videochiamata,
// kart proprio, e pagine non ancora scritte («in preparazione», mai un rimando muto alla home). Caricate solo quando servono (T7).
// Regole di Salvo: il turno si paga in pista; i servizi dei partner si pagano a KeiPRO, che paga il partner; ingresso delle piste solo in videochiamata.
import { h } from '../../core/ui.js';
import { L, T, euro, guscio } from './comune.js';
import { lingua } from '../../core/lingua.js';
import { KLP } from '../../dati/config-demo.js';

const NS = 'http://www.w3.org/2000/svg';
function ico(d, size = 20) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  for (const x of d.split('|')) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', x); s.append(p); }
  return s;
}
const I = {
  freccia: 'M9 5l7 7-7 7',
  spunta: 'M5 12.5l4.5 4.5L19 7.5',
  coach: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M4 21a8 8 0 0 1 16 0',
  gomme: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  kart: 'M3 16h18|M6 16l2-6h8l2 6|M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z|M17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  box: 'M3 21V9l9-5 9 5v12|M7 21v-7h10v7',
  tenda: 'M3 20L12 4l9 16z|M12 4v16',
  foto: 'M4 7h3l2-3h6l2 3h3v13H4z|M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  camera: 'M3 7h12v10H3z|M15 10l6-3v10l-6-3',
  casco: 'M4 15a8 8 0 0 1 16 0v3H4z|M4 15h9',
  video: 'M3 6h18v12H3z|M10 9.5v5l4-2.5z',
  qr: 'M4 4h6v6H4z|M14 4h6v6h-6z|M4 14h6v6H4z|M14 14h2v2h-2z|M18 18h2v2h-2z|M14 18h2|M18 14h2',
  pagina: 'M4 4h16v16H4z|M4 9h16|M9 9v11',
};
const ICONA_EXTRA = { gomme: 'gomme', kart: 'kart', box: 'box', tenda: 'tenda', coach: 'coach', fotografo: 'foto', camera: 'camera', mentoniera: 'casco' };
const RACCONTO = {
  gomme: ['Le gomme ti aspettano al box.', 'Your tyres wait at your pit.'],
  kart: ['Un kart del circuito per le prove libere.', 'A circuit kart for practice.'],
  box: ['Un posto coperto, con la corrente.', 'A covered space, with power.'],
  tenda: ['Lo spazio per la tua tenda nel paddock.', 'Room for your tent in the paddock.'],
  coach: ['Un coach che ti guarda girare e ti dice dove migliorare.', 'A coach who watches you lap and tells you where to improve.'],
  fotografo: ['Le tue foto in pista, scattate da un professionista.', 'Your on-track photos, shot by a professional.'],
  camera: ['La camera on-board da montare sul kart.', 'An on-board camera for your kart.'],
  mentoniera: ['La mentoniera per il casco, igienizzata.', 'A sanitised chin guard for your helmet.'],
};

function capo(occ, t1, t2, testo, azioni) {
  return h('header', { class: 'ik-capo' },
    h('p', { class: 'ik-occ' }, occ),
    h('h1', { class: 'h-pag' }, t1, h('br'), h('span', { class: 'ik-tenue' }, t2)),
    testo ? h('p', { class: 'ik-lead' }, testo) : null,
    azioni ? h('div', { class: 'ik-azioni' }, azioni) : null);
}
function domande(voci) {
  return h('section', { class: 'ik-sez ik-faq', 'aria-labelledby': 'faq-t' },
    h('p', { class: 'ik-occ' }, L('Domande', 'Questions')),
    h('h2', { id: 'faq-t' }, L('Da sapere.', 'Good to know.')),
    h('div', { class: 'ik-faq-lista' }, voci.map(([d, r]) => h('details', null, h('summary', null, d, ico(I.freccia, 18)), h('p', null, r)))));
}
const fuori = (href, testo) => h('a', { class: 'ik-link', href, target: '_blank', rel: 'noopener' }, testo, ico(I.freccia, 16));
const eu = (v) => euro(v).replace(',00 €', ' €');

// ---------- Servizi al pilota ----------
const sv = { circuito: '' };
export function servizi(c) {
  const circ = c.F.circuitiPubblici();
  if (!sv.circuito || !circ.some(x => x.slug === sv.circuito)) sv.circuito = circ[0] ? circ[0].slug : '';
  const x = sv.circuito ? c.F.circuitoPubblico(sv.circuito) : null;
  const lista = x ? x.extra : [];
  const gruppi = [['tutti', L('Per tutti', 'For everyone')], ['kart-proprio', L('Con il tuo kart', 'With your own kart')]];
  const scheda = (e) => {
    const inPista = e.fornitore === 'Circuito';
    const racconto = RACCONTO[e.id];
    return h('article', { class: 'ik-card ik-servizio-c', 'data-servizio': e.id },
      h('span', { class: 'ik-card-ico' }, ico(I[ICONA_EXTRA[e.id]] || I.spunta, 22)),
      h('h3', null, T(e.nome)),
      h('p', { class: 'ik-tenue' }, racconto ? L(racconto[0], racconto[1]) : T(e.condizioni)),
      h('p', { class: 'ik-card-prezzo' },
        typeof e.prezzo === 'number' ? [h('span', { class: 'ik-num' }, eu(e.prezzo)), h('span', { class: 'piccolo' }, ' / ' + e.unita)]
          : h('span', { class: 'piccolo' }, L('Prezzo non disponibile', 'Price not available'))),
      h('p', { class: 'piccolo ik-card-paga' }, inPista ? L('Paghi in pista, al circuito', 'Pay at the track') : L('Paghi a KeiPRO, che paga il professionista', 'Pay KeiPRO, who pays the professional')));
  };
  return guscio(c, h('div', { class: 'ik-pagina' },
    capo(L('Servizi al pilota', 'Driver services'), L('Tutto quello che serve.', 'Everything you need.'), L('Lo prenoti insieme al turno.', 'Book it with your session.'),
      L('Coach, gomme, box, foto e video: li aggiungi quando prenoti il turno, scelti in base a come corri.', 'Coach, tyres, pit, photos and video: add them when you book, matched to how you race.')),
    circ.length > 1 ? h('div', { class: 'ik-seg ik-seg-largo', role: 'radiogroup', 'aria-label': L('Circuito', 'Circuit') }, circ.map(k =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': k.slug === sv.circuito ? 'true' : 'false', 'data-sv-circuito': k.slug, onClick: () => { sv.circuito = k.slug; c.ridisegna(); } }, k.nome))) : null,
    !x ? h('p', { class: 'vuoto' }, L('Nessun circuito pubblicato.', 'No published circuits.')) :
      gruppi.map(([per, titolo]) => {
        const v = lista.filter(e => e.per === per);
        return v.length ? h('section', { class: 'ik-sez', 'data-gruppo': per }, h('h2', null, titolo), h('div', { class: 'ik-griglia' }, v.map(scheda))) : null;
      }),
    x ? h('div', { class: 'ik-fascia' }, h('div', null, h('b', null, L('Si prenotano con il turno.', 'Booked with your session.')), h('span', { class: 'ik-tenue' }, x.nome)),
      h('a', { class: 'btn pieno grande', href: '#/portale/c/' + x.slug + '/prenota' }, L('Prenota un turno', 'Book a session'))) : null,
    domande([
      [L('E il turno?', 'And the session?'), L('Il turno si paga sempre in pista, al circuito. I servizi si aggiungono a parte, nello stesso momento.', 'The session is always paid at the track. Services are added separately, at the same time.')],
      [L('Chi incassa i servizi?', 'Who collects for services?'), L('Box, tenda e kart per le prove li paghi al circuito. Coach, foto, gomme e attrezzature li paghi a KeiPRO, che poi paga il professionista: non devi portare contanti al box.', 'Pit, tent and practice kart are paid to the circuit. Coach, photos, tyres and equipment are paid to KeiPRO, who then pays the professional: no cash needed at the pit.')],
      [L('Perché non vedo le gomme?', 'Why can’t I see tyres?'), L('Gomme, box e tenda servono a chi corre con il proprio kart. Con il kart a noleggio pensa a tutto il circuito.', 'Tyres, pit and tent are for drivers with their own kart. With a rental kart the circuit takes care of everything.')],
      [L('Sono un professionista: come entro?', 'I’m a professional: how do I join?'), L('Scrivici dalla pagina Programma piste: valutiamo insieme al circuito dove lavori.', 'Write to us from the Track programme page: we assess it together with your circuit.')],
    ]),
    h('p', { class: 'piccolo ik-nota-demo' }, L('Demo: prezzi dimostrativi, nessun pagamento online.', 'Demo: sample prices, no online payment.'))), { attiva: 'servizi' });
}

// ---------- App: KartLab Pro e KartLab Pro Rental ----------
export function app(c, sezione) {
  const eur2 = (v) => euro(v);
  const piano = (nome, prezzo, sotto, voci, cta, evid) => h('article', { class: 'ik-card ik-piano' + (evid ? ' ik-piano-evid' : ''), 'data-piano': nome.toLowerCase() },
    evid ? h('span', { class: 'ik-chip-rosso' }, evid) : null,
    h('h3', null, nome), h('p', { class: 'ik-piano-prezzo' }, prezzo), h('p', { class: 'ik-tenue' }, sotto),
    h('ul', { class: 'ik-spunte' }, voci.map(v => h('li', null, ico(I.spunta, 18), v))), cta);
  if (sezione === 'rental') requestAnimationFrame(() => { const s = document.getElementById('rental'); if (s) { s.scrollIntoView(); s.focus({ preventScroll: true }); } });
  return guscio(c, h('div', { class: 'ik-pagina' },
    capo(L('Le app per i tuoi tempi', 'Apps for your lap times'), L('Prenoti con KeiPaddock.', 'Book with KeiPaddock.'), L('I tempi li trovi in KartLab Pro.', 'Find your times in KartLab Pro.'),
      L('Due app, lo stesso account che usi qui. Con il tuo kart c’è KartLab Pro. Con il kart a noleggio c’è KartLab Pro Rental.', 'Two apps, the same account you use here. With your own kart there’s KartLab Pro. With a rental kart there’s KartLab Pro Rental.')),
    h('div', { class: 'ik-griglia ik-griglia-2' },
      h('article', { class: 'ik-card ik-app' }, h('p', { class: 'ik-occ' }, L('Con il tuo kart', 'With your own kart')), h('h2', null, 'KartLab Pro'),
        h('p', { class: 'ik-tenue' }, L('Carichi i file del cronometro e vedi, curva per curva, dove si nasconde il tempo. Setup, pressioni e stagione in un posto solo.', 'Upload your timer files and see, corner by corner, where the time hides. Setup, pressures and season in one place.')),
        h('p', null, h('b', null, KLP.provaGiorni + L(' giorni di Pro inclusi', ' days of Pro included')), h('br'), h('span', { class: 'piccolo' }, L('Poi Free, o Pro da ', 'Then Free, or Pro from ') + eur2(KLP.pro) + L(' al mese', ' a month'))),
        h('a', { class: 'ik-link', href: '#piani', onClick: (e) => { e.preventDefault(); document.getElementById('piani')?.scrollIntoView({ behavior: 'smooth' }); } }, L('Free o Pro?', 'Free or Pro?'), ico(I.freccia, 16))),
      h('article', { class: 'ik-card ik-app' }, h('p', { class: 'ik-occ' }, L('A noleggio', 'Rental')), h('h2', null, 'KartLab Pro Rental'),
        h('p', { class: 'ik-tenue' }, L('Inquadri il QR del kart, il telefono fa da cronometro. A fine turno trovi i tuoi tempi e la classifica del turno e della giornata.', 'Scan the kart’s QR code and your phone becomes the timer. After the session you get your times and the session and day rankings.')),
        h('p', null, h('b', null, L('In collaudo a Triscina', 'Being tested at Triscina')), h('br'), h('span', { class: 'piccolo' }, L('Prezzo in arrivo', 'Price coming soon'))),
        h('a', { class: 'ik-link', href: '#/portale/app/rental' }, L('Come funziona', 'How it works'), ico(I.freccia, 16)))),
    h('section', { class: 'ik-sez' }, h('div', { class: 'ik-tre ik-numerati' }, [
      [L('I tuoi giri, curva per curva', 'Your laps, corner by corner'), L('Alfano, MyChron, UniPro e Starlane: carichi il file e vedi dove guadagni e dove perdi.', 'Alfano, MyChron, UniPro and Starlane: upload the file and see where you gain and lose.')],
      [L('Due giri sulla mappa', 'Two laps on the map'), L('Il confronto sulla mappa satellitare, con gas e freno stimati dal logger, e il giro teorico.', 'Compare on the satellite map, with throttle and brake estimated from the logger, plus the theoretical lap.')],
      [L('Il kart in ordine', 'Your kart in order'), L('Setup, pressioni, manutenzione e costi della stagione, sempre con te.', 'Setup, pressures, maintenance and season costs, always with you.')],
    ].map(([t, d], i) => h('div', { class: 'ik-card' }, h('span', { class: 'ik-num ik-indice' }, String(i + 1).padStart(2, '0')), h('h3', null, t), h('p', { class: 'ik-tenue' }, d))))),
    h('section', { class: 'ik-sez', id: 'piani', tabindex: '-1', 'aria-labelledby': 'piani-t' },
      h('p', { class: 'ik-occ' }, L('KartLab Pro · piani', 'KartLab Pro · plans')),
      h('h2', { id: 'piani-t' }, L('Free o Pro?', 'Free or Pro?'), h('br'), h('span', { class: 'ik-tenue' }, L('Dipende da cosa vuoi vedere.', 'It depends on what you want to see.'))),
      h('div', { class: 'ik-griglia ik-griglia-2' },
        piano('Free', h('span', { class: 'ik-num' }, '0 €'), L('Per tenere in ordine la giornata.', 'To keep your day in order.'),
          [L('Pressioni gomme a freddo e a caldo', 'Cold and hot tyre pressures'), L('Piste d’Europa con mappa e Academy', 'European tracks with map and Academy'), L('Calendario', 'Calendar'), L('1 setup salvato', '1 saved setup'), L('La Tenda con i compagni', 'The Tent with your teammates')],
          h('p', { class: 'piccolo' }, L('Il Free resta tuo per sempre.', 'Free stays yours forever.'))),
        piano('Pro', [h('span', { class: 'ik-num' }, eur2(KLP.pro).replace(' €', '')), h('span', { class: 'piccolo' }, L(' € al mese', ' € a month'))], L('Per capire dove perdi. E vederlo sulla mappa.', 'To understand where you lose time. And see it on the map.'),
          [L('Tutto il Free', 'Everything in Free'), L('File del cronometro e confronto dei giri', 'Timer files and lap comparison'), L('Analisi della pista curva per curva', 'Corner-by-corner track analysis'), L('Due giri sulla mappa satellitare con gas e freno', 'Two laps on the satellite map with throttle and brake'), L('Giro teorico e simulazione del giro obiettivo', 'Theoretical lap and target lap simulation'), L('Setup illimitati, manutenzione e costi', 'Unlimited setups, maintenance and costs'), L('Assistenza prioritaria', 'Priority support')],
          fuori('https://kartlabpro.com', L('Inizia ' + KLP.provaGiorni + ' giorni di Pro', 'Start ' + KLP.provaGiorni + ' days of Pro')), KLP.provaGiorni + L(' GIORNI INCLUSI', ' DAYS INCLUDED'))),
      h('p', { class: 'piccolo' }, L('Gas e freno sono stimati da velocità GPS e accelerometro del logger. Prezzi IVA inclusa.', 'Throttle and brake are estimated from the logger’s GPS speed and accelerometer. Prices include VAT.')),
      h('div', { class: 'ik-fascia' }, h('div', null, h('b', null, L('Piloti fondatori', 'Founding drivers')),
        h('span', { class: 'ik-tenue' }, L('I primi ' + KLP.fondatoriPosti + ' abbonati pagano il 30% in meno, finché restano abbonati: ', 'The first ' + KLP.fondatoriPosti + ' subscribers pay 30% less, as long as they stay subscribed: ') + eur2(KLP.fondatore) + L(' al mese invece di ', ' a month instead of ') + eur2(KLP.pro) + '.')))),
    h('section', { class: 'ik-sez', id: 'rental', tabindex: '-1', 'aria-labelledby': 'rental-t' },
      h('p', { class: 'ik-occ' }, 'KartLab Pro Rental'),
      h('h2', { id: 'rental-t' }, L('Noleggi il kart.', 'You rent the kart.'), h('br'), h('span', { class: 'ik-tenue' }, L('I tempi restano tuoi.', 'The times stay yours.'))),
      h('ol', { class: 'ik-tre ik-passi-n' }, [
        [L('Inquadri il QR del kart', 'Scan the kart’s QR code'), L('Accedi con l’account di KeiPaddock. La prima volta completi un profilo breve.', 'Sign in with your KeiPaddock account. The first time you fill in a short profile.')],
        [L('L’addetto ti dà il via', 'The marshal lets you go'), L('Il turno lo paghi in pista, come sempre. Il telefono registra i tuoi giri.', 'You pay the session at the track, as always. Your phone records your laps.')],
        [L('Rientri e guardi i tempi', 'Come back and check your times'), L('Giro migliore, posizione nel turno e classifica della giornata. Il turno resta nel tuo account KartLab Pro.', 'Best lap, position in the session and day ranking. The session stays in your KartLab Pro account.')],
      ].map(([t, d], i) => h('li', { class: 'ik-card' }, h('span', { class: 'ik-num ik-indice' }, String(i + 1)), h('h3', null, t), h('p', { class: 'ik-tenue' }, d)))),
      h('div', { class: 'ik-fascia' }, h('div', null, h('b', null, L('Prima a Triscina, poi negli altri circuiti.', 'Triscina first, then other circuits.')),
        h('span', { class: 'ik-tenue' }, L('Il collaudo è in corso al Circuito Internazionale di Triscina. Prezzo e circuiti li pubblichiamo all’apertura.', 'Testing is under way at the Triscina International Circuit. Price and circuits will be published at launch.'))))),
    domande([
      [L('Serve un altro account?', 'Do I need another account?'), L('No. L’account di KeiPaddock e quello di KartLab Pro sono lo stesso: accedi una volta e ritrovi prenotazioni, giri e abbonamento.', 'No. Your KeiPaddock and KartLab Pro accounts are the same: sign in once and find bookings, laps and subscription.')],
      [L('Devo mettere la carta per la prova?', 'Do I need a card for the trial?'), L('No. I ' + KLP.provaGiorni + ' giorni di Pro partono senza carta. Alla fine scegli tu se passare a Pro.', 'No. The ' + KLP.provaGiorni + ' days of Pro start without a card. At the end you choose whether to go Pro.')],
      [L('Come pago l’abbonamento?', 'How do I pay?'), L('Con carta, Apple Pay o Google Pay, su kartlabpro.com. Disdici quando vuoi dal tuo account.', 'By card, Apple Pay or Google Pay, on kartlabpro.com. Cancel anytime from your account.')],
      [L('KartLab Pro Rental è compreso nel Pro?', 'Is KartLab Pro Rental included in Pro?'), L('Prezzo e condizioni del Rental non sono ancora decisi: li trovi qui all’apertura.', 'Rental price and terms are not decided yet: you’ll find them here at launch.')],
      [L('Il turno lo pago qui?', 'Do I pay the session here?'), L('No. Il turno si paga sempre in pista. L’abbonamento a KartLab Pro è una cosa a parte, e non serve per prenotare.', 'No. The session is always paid at the track. A KartLab Pro subscription is separate and not needed to book.')],
    ])), { attiva: 'app' });
}

// ---------- Programma piste e demo in videochiamata ----------
const demo = { nome: '', circuito: '', comune: '', telefono: '', email: '', momento: 'mattina', note: '', privacy: false, errore: '', fatto: false };
export function piste(c, sezione) {
  if (sezione === 'demo') return prenotaDemo(c);
  const blocco = (icona, occ, titolo, testo, voci) => h('article', { class: 'ik-card ik-prog' },
    h('span', { class: 'ik-card-ico' }, ico(icona, 24)), h('p', { class: 'ik-occ' }, occ), h('h2', null, titolo), h('p', { class: 'ik-tenue' }, testo),
    h('ul', { class: 'ik-spunte' }, voci.map(v => h('li', null, ico(I.spunta, 18), v))));
  return guscio(c, h('div', { class: 'ik-pagina' },
    capo(L('Programma piste', 'Track programme'), L('La tua pista su KeiPaddock.', 'Your track on KeiPaddock.'), L('E il QR in pista.', 'And the QR code at the track.'),
      L('Due cose insieme: il QR di KartLab Pro Rental sui tuoi kart e la pagina della tua pista su KeiPaddock, dove i piloti prenotano.', 'Two things together: the KartLab Pro Rental QR code on your karts and your track’s page on KeiPaddock, where drivers book.'),
      [h('a', { class: 'btn pieno grande', href: '#/portale/piste/demo' }, L('Prenota una demo', 'Book a demo')), h('span', { class: 'piccolo' }, L('30 minuti in videochiamata, da dove vuoi. Senza impegno.', '30 minutes on a video call, from wherever you are. No commitment.'))]),
    h('div', { class: 'ik-griglia ik-griglia-2' },
      blocco(I.qr, L('QR in pista', 'QR at the track'), L('Il QR sui tuoi kart', 'The QR code on your karts'),
        L('Il pilota inquadra il QR del kart, accede con il suo account e il telefono registra i giri. A fine turno trova tempi e classifica, e la tua pista nel suo storico.', 'The driver scans the kart’s QR code, signs in and the phone records the laps. After the session they find times and rankings, and your track in their history.'),
        [L('QR sui kart e al banco, con la K di KartLab Pro', 'QR codes on karts and at the desk, with the KartLab Pro K'), L('Classifica del turno e della giornata', 'Session and day rankings'), L('Commissione sugli abbonamenti a KartLab Pro Rental che partono dal tuo QR', 'Commission on KartLab Pro Rental subscriptions started from your QR code')]),
      blocco(I.pagina, L('Pagina su KeiPaddock', 'Page on KeiPaddock'), L('La tua pista, prenotabile', 'Your track, bookable'),
        L('Foto, orari, turni, prove libere, gare e gruppi. Il pilota prenota da KeiPaddock e paga il turno da te, in pista.', 'Photos, hours, sessions, practice, races and groups. Drivers book on KeiPaddock and pay the session to you, at the track.'),
        [L('Prenotazioni, presenze e cassa in KeiPaddock Manager', 'Bookings, attendance and till in KeiPaddock Manager'), L('Quota di KeiPaddock solo sui turni svolti: niente su no-show e disdette', 'KeiPaddock fee only on sessions actually run: nothing on no-shows and cancellations'), L('Nessuna quota sui clienti che arrivano da te, al banco o dal QR', 'No fee on customers who come to you, at the desk or from the QR code')])),
    h('section', { class: 'ik-sez', 'aria-labelledby': 'passi-t' },
      h('p', { class: 'ik-occ' }, L('Come si entra', 'How to join')),
      h('h2', { id: 'passi-t' }, L('Tre passi.', 'Three steps.'), h('br'), h('span', { class: 'ik-tenue' }, L('Al resto pensiamo noi.', 'We take care of the rest.'))),
      h('ol', { class: 'ik-tre ik-passi-n' }, [
        [L('Prenoti una demo', 'Book a demo'), L('Scegli quando: 30 minuti in videochiamata, ti mostriamo KeiPaddock Manager sul tuo schermo.', 'Pick a time: 30 minutes on a video call, we show you KeiPaddock Manager on your screen.')],
        [L('Ricevi condizioni e QR', 'Receive terms and QR codes'), L('Ti mandiamo le condizioni per iscritto. Quando firmi, i QR ti arrivano pronti da attaccare ai kart.', 'We send you the terms in writing. Once you sign, the QR codes arrive ready to stick on your karts.')],
        [L('Sei online', 'You’re live'), L('La tua pagina va su KeiPaddock e il tuo personale usa KeiPaddock Manager dal primo giorno.', 'Your page goes live on KeiPaddock and your staff use KeiPaddock Manager from day one.')],
      ].map(([t, d], i) => h('li', { class: 'ik-card' }, h('span', { class: 'ik-num ik-indice' }, String(i + 1)), h('h3', null, t), h('p', { class: 'ik-tenue' }, d))))),
    h('div', { class: 'ik-fascia' }, h('div', null, h('b', null, L('Trenta minuti. Da dove vuoi.', 'Thirty minutes. From wherever you are.')), h('span', { class: 'ik-tenue' }, L('Facciamo tutto a distanza.', 'We do everything remotely.'))),
      h('a', { class: 'btn pieno grande', href: '#/portale/piste/demo' }, L('Prenota una demo', 'Book a demo'))),
    domande([
      [L('Posso avere solo il QR, senza la pagina?', 'Can I have just the QR, without the page?'), L('Sì. Le due parti si possono attivare insieme o una alla volta.', 'Yes. The two parts can be activated together or one at a time.')],
      [L('Chi incassa il turno?', 'Who collects the session fee?'), L('Sempre tu, in pista. KeiPaddock incassa online solo i suoi servizi, come il video on-board.', 'Always you, at the track. KeiPaddock only collects its own services online, such as the on-board video.')],
      [L('Quanto costa?', 'How much does it cost?'), L('Le condizioni te le presentiamo in videochiamata e te le mandiamo per iscritto, prima di qualsiasi impegno.', 'We present the terms on the video call and send them in writing, before any commitment.')],
      [L('Siete lontani: chi mi aiuta all’inizio?', 'You’re far away: who helps me at the start?'), L('Facciamo tutto a distanza: videochiamata per partire, assistenza in chat e al telefono dopo. Non serve nessun tecnico in pista.', 'We do everything remotely: a video call to start, chat and phone support afterwards. No technician needed at the track.')],
      [L('Servono computer o casse nuove?', 'Do I need new computers or tills?'), L('No. KeiPaddock Manager funziona dal browser, su computer, tablet o telefono.', 'No. KeiPaddock Manager runs in the browser, on computer, tablet or phone.')],
    ])), { attiva: 'programma' });
}

function prenotaDemo(c) {
  const ok = () => { c.ridisegna(); };
  const campo = (id, et, k, tipo, ac) => h('div', { class: 'ik-campo' + (demo.errore && demo.mancante === k ? ' errore' : '') }, h('label', { for: id, class: 'ik-campo-l' }, et),
    h('input', { id, type: tipo || 'text', value: demo[k], autocomplete: ac || 'off', 'aria-invalid': demo.errore && demo.mancante === k ? 'true' : null, onInput: e => { demo[k] = e.target.value; } }));
  if (demo.fatto) return guscio(c, h('div', { class: 'ik-pagina ik-stretta' },
    h('div', { class: 'ik-ricevuta', role: 'status' }, h('span', { class: 'ik-ok' }, ico(I.spunta, 28)),
      h('h1', { class: 'h-pag' }, L('Richiesta ricevuta.', 'Request received.')),
      h('p', { class: 'ik-lead' }, L('Ti scriviamo per fissare giorno e ora della videochiamata, ', 'We’ll write to agree the day and time of the video call, ') + (demo.momento === 'mattina' ? L('di mattina', 'in the morning') : demo.momento === 'pomeriggio' ? L('di pomeriggio', 'in the afternoon') : L('in serata', 'in the evening')) + '.'),
      h('p', { class: 'piccolo ik-nota-demo' }, L('Demo: la richiesta non parte. Calendario e strumento per la videochiamata sono ancora da scegliere.', 'Demo: the request is not sent. Calendar and video tool are still to be chosen.')),
      h('div', { class: 'ik-azioni' }, h('a', { class: 'btn', href: '#/portale/piste' }, L('Torna al programma', 'Back to the programme')),
        h('button', { type: 'button', class: 'btn-testo', onClick: () => { Object.assign(demo, { nome: '', circuito: '', comune: '', telefono: '', email: '', note: '', privacy: false, fatto: false }); ok(); } }, L('Nuova richiesta', 'New request'))))), { attiva: 'programma' });
  const momenti = [['mattina', L('Mattina', 'Morning')], ['pomeriggio', L('Pomeriggio', 'Afternoon')], ['sera', L('Sera', 'Evening')]];
  return guscio(c, h('div', { class: 'ik-pagina ik-stretta' },
    h('div', { class: 'ik-pren-capo' }, h('a', { class: 'ik-indietro', href: '#/portale/piste', 'aria-label': L('Indietro', 'Back') }, ico('M15 5l-7 7 7 7', 22)),
      h('div', null, h('p', { class: 'ik-occ' }, L('Programma piste', 'Track programme')), h('h1', { class: 'h-sez' }, L('Prenota una demo', 'Book a demo')))),
    h('p', { class: 'ik-lead' }, L('30 minuti in videochiamata: ti mostriamo KeiPaddock Manager sul tuo schermo e rispondiamo alle tue domande.', '30 minutes on a video call: we show you KeiPaddock Manager on your screen and answer your questions.')),
    h('form', { class: 'ik-modulo', novalidate: true, onSubmit: (e) => {
      e.preventDefault();
      const manca = [['nome', L('Scrivi nome e cognome.', 'Enter your name.')], ['circuito', L('Scrivi il nome del circuito.', 'Enter the circuit name.')], ['comune', L('Scrivi il comune del circuito.', 'Enter the circuit’s town.')], ['telefono', L('Scrivi un numero di telefono.', 'Enter a phone number.')]]
        .find(([k]) => !demo[k].trim());
      const mail = demo.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(demo.email.trim());
      if (manca) { demo.errore = manca[1]; demo.mancante = manca[0]; }
      else if (mail) { demo.errore = L('L’indirizzo email non sembra corretto.', 'The email address doesn’t look right.'); demo.mancante = 'email'; }
      else if (!demo.privacy) { demo.errore = L('Per ricontattarti serve il consenso.', 'We need your consent to contact you.'); demo.mancante = 'privacy'; }
      else { demo.errore = ''; demo.mancante = ''; demo.fatto = true; }
      ok();
      requestAnimationFrame(() => { const t = demo.fatto ? document.querySelector('.ik-ricevuta h1') : document.getElementById('dm-' + demo.mancante); if (t) { if (demo.fatto) t.setAttribute('tabindex', '-1'); t.focus(); } });
    } },
      h('div', { class: 'ik-griglia-2c' }, campo('dm-nome', L('Nome e cognome', 'Full name'), 'nome', 'text', 'name'), campo('dm-circuito', L('Circuito', 'Circuit'), 'circuito', 'text', 'organization')),
      h('div', { class: 'ik-griglia-2c' }, campo('dm-comune', L('Comune', 'Town'), 'comune', 'text', 'address-level2'), campo('dm-telefono', L('Telefono', 'Phone'), 'telefono', 'tel', 'tel')),
      campo('dm-email', L('Email (facoltativa)', 'Email (optional)'), 'email', 'email', 'email'),
      h('fieldset', { class: 'ik-gruppo' }, h('legend', { class: 'ik-campo-l' }, L('Quando preferisci la videochiamata', 'When do you prefer the call')),
        h('div', { class: 'ik-seg', role: 'radiogroup', 'aria-label': L('Momento della giornata', 'Time of day') }, momenti.map(([k, t]) =>
          h('button', { type: 'button', role: 'radio', 'aria-checked': demo.momento === k ? 'true' : 'false', 'data-momento': k, onClick: () => { demo.momento = k; ok(); } }, t)))),
      h('div', { class: 'ik-campo' }, h('label', { for: 'dm-note', class: 'ik-campo-l' }, L('Note (facoltative)', 'Notes (optional)')),
        h('textarea', { id: 'dm-note', rows: 3, onInput: e => { demo.note = e.target.value; } }, demo.note)),
      h('label', { class: 'ik-spunta' }, h('input', { type: 'checkbox', id: 'dm-privacy', checked: demo.privacy, onChange: e => { demo.privacy = e.target.checked; } }),
        h('span', null, L('Acconsento a essere ricontattato da KeiPRO srls per la demo.', 'I agree to be contacted by KeiPRO srls about the demo.'))),
      demo.errore ? h('p', { class: 'avviso', role: 'alert' }, demo.errore) : null,
      h('button', { type: 'submit', class: 'btn pieno grande', id: 'dm-invia' }, L('Chiedi la demo', 'Request the demo')),
      h('p', { class: 'piccolo ik-nota-demo' }, L('Demo: la richiesta non parte.', 'Demo: the request is not sent.')))), { attiva: 'programma' });
}

// ---------- pagine non ancora scritte ----------
const TITOLI = {
  scout: [L('Affiliati scout', 'Scout affiliates'), L('Il programma per chi porta nuovi piloti in pista.', 'The programme for people who bring new drivers to the track.')],
  contatti: [L('Contatti', 'Contact'), L('Assistenza ai piloti e ai circuiti.', 'Support for drivers and circuits.')],
};
export function inPreparazione(c, chiave) {
  const t = TITOLI[chiave] || [L('Pagina', 'Page'), ''];
  return guscio(c, h('div', { class: 'ik-pagina ik-stretta', 'data-in-preparazione': chiave },
    capo('KeiPaddock', t[0], L('In preparazione.', 'Coming soon.'), t[1]),
    h('p', { class: 'ik-tenue' }, L('Questa pagina non è ancora pronta. Intanto puoi cercare un circuito e prenotare.', 'This page isn’t ready yet. Meanwhile you can find a circuit and book.')),
    h('div', { class: 'ik-azioni' }, h('a', { class: 'btn pieno grande', href: '#/portale' }, L('Cerca un circuito', 'Find a circuit')))));
}

// ---------- Gruppi ed eventi ----------
export function gruppi(c, impostaRicerca) {
  const occasioni = [
    [I.coach, L('Amici e compleanni', 'Friends and birthdays'), L('Fino a 20 piloti nella stessa prenotazione. Ognuno con il suo nome, così i tempi restano suoi.', 'Up to 20 drivers in one booking. Each with their own name, so the times stay theirs.')],
    [I.pagina, L('Aziende e team building', 'Companies and team building'), L('Una mattina o un pomeriggio in pista, con classifica finale. Il circuito ti propone formula e orari.', 'A morning or afternoon at the track, with a final ranking. The circuit suggests format and times.')],
    [I.foto, L('Addii al celibato e feste', 'Stag parties and celebrations'), L('Aggiungi foto e video on-board quando prenoti: il ricordo arriva a tutti.', 'Add photos and on-board video when you book: everyone gets the memory.')],
  ];
  return guscio(c, h('div', { class: 'ik-pagina' },
    capo(L('Gruppi ed eventi', 'Groups and events'), L('Si corre meglio in tanti.', 'Racing is better together.'), L('Un turno, il tuo gruppo, una classifica.', 'One session, your group, one ranking.'),
      L('Scegli il circuito e il giorno, indica quanti siete e scrivi i nomi dei piloti. Il turno si paga in pista, tutti insieme o ognuno il suo.', 'Choose the circuit and the day, say how many you are and enter the drivers’ names. The session is paid at the track, all together or each their own.'),
      [h('a', { class: 'btn pieno grande', href: '#/portale', 'data-gruppo-cerca': '', onClick: () => impostaRicerca && impostaRicerca(6) }, L('Cerca un circuito per il gruppo', 'Find a circuit for your group'))]),
    h('div', { class: 'ik-tre' }, occasioni.map(([i, t, d]) => h('article', { class: 'ik-card' }, h('span', { class: 'ik-card-ico' }, ico(i, 22)), h('h3', null, t), h('p', { class: 'ik-tenue' }, d)))),
    domande([
      [L('Quanti piloti per prenotazione?', 'How many drivers per booking?'), L('Fino a 20. Per gruppi più grandi prenota più turni di fila o chiedi al circuito un evento privato.', 'Up to 20. For bigger groups book consecutive sessions or ask the circuit for a private event.')],
      [L('Servono i nomi di tutti?', 'Do you need everyone’s name?'), L('Sì: ogni pilota ha il suo nome sul turno, per la sicurezza e per ritrovare i propri tempi.', 'Yes: each driver has their name on the session, for safety and to find their own times.')],
      [L('Come si paga?', 'How do we pay?'), L('Il turno si paga in pista, al circuito. Online si pagano solo i servizi di KeiPaddock, come il video on-board.', 'The session is paid at the track. Only KeiPaddock services, such as the on-board video, are paid online.')],
      [L('E se qualcuno non viene?', 'What if someone doesn’t come?'), L('Il circuito segna quanti si sono presentati: paghi per chi corre. La disdetta di tutto il gruppo è gratuita fino a 2 ore prima.', 'The circuit records how many showed up: you pay for those who race. Cancelling the whole group is free up to 2 hours before.')],
    ])), { attiva: 'gruppi' });
}

// ---------- Chi siamo ----------
export function keipro(c) {
  return guscio(c, h('div', { class: 'ik-pagina ik-stretta' },
    capo(L('Chi siamo', 'About us'), L('KeiPaddock è di KeiPRO.', 'KeiPaddock is by KeiPRO.'), L('La stessa squadra di KartLab Pro.', 'The same team behind KartLab Pro.'),
      L('KeiPRO srls costruisce strumenti per chi corre in kart: KartLab Pro per leggere la telemetria, KartLab Pro Rental per i tempi con il kart a noleggio, KeiPaddock per trovare un circuito e prenotare il turno.', 'KeiPRO srls builds tools for karting: KartLab Pro to read telemetry, KartLab Pro Rental for lap times with a rental kart, KeiPaddock to find a circuit and book a session.')),
    h('dl', { class: 'ik-fatti' }, [[L('Società', 'Company'), 'KeiPRO srls'], [L('Sede', 'Registered office'), 'Piazza Bellipanni 32, 90015 Cefalù (PA)'], [L('Partita IVA', 'VAT number'), '07464540827']]
      .map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
    h('div', { class: 'ik-azioni' }, h('a', { class: 'btn', href: '#/portale/app' }, 'KartLab Pro'), h('a', { class: 'btn', href: '#/portale/piste' }, L('Programma piste', 'Track programme')))), { attiva: 'keipro' });
}

// ---------- Testi legali (bozze da revisione legale, non in vigore): sito/legale/*.txt, un solo testo per sito e revisione ----------
const testi = {};
/** Markdown essenziale (titoli, paragrafi, elenchi, tabelle, grassetto) costruito con textContent: nessun HTML dal file. */
function inline(t) {
  const out = []; const parti = t.split(/(\*\*[^*]+\*\*)/);
  for (const p of parti) if (p) out.push(p.startsWith('**') && p.endsWith('**') ? h('b', null, p.slice(2, -2)) : p);
  return out;
}
function markdown(md) {
  const righe = md.split('\n'), out = []; let i = 0;
  while (i < righe.length) {
    const r = righe[i];
    if (!r.trim()) { i++; continue; }
    if (r.startsWith('# ')) { i++; continue; }   // il titolo lo mette la pagina
    if (r.startsWith('## ')) { out.push(h('h2', null, r.slice(3))); i++; continue; }
    if (/^- /.test(r)) { const li = []; while (i < righe.length && /^- /.test(righe[i])) li.push(h('li', null, inline(righe[i++].slice(2)))); out.push(h('ul', null, li)); continue; }
    if (/^\d+\. /.test(r)) { const li = []; while (i < righe.length && /^\d+\. /.test(righe[i])) li.push(h('li', null, inline(righe[i++].replace(/^\d+\. /, '')))); out.push(h('ol', null, li)); continue; }
    if (r.startsWith('|')) {
      const tab = []; while (i < righe.length && righe[i].startsWith('|')) tab.push(righe[i++]);
      const celle = (x) => x.split('|').slice(1, -1).map(c => c.trim());
      out.push(h('div', { class: 'tab-scroll' }, h('table', { class: 'dati' }, h('thead', null, h('tr', null, celle(tab[0]).map(c => h('th', { scope: 'col' }, c)))),
        h('tbody', null, tab.slice(2).map(x => h('tr', null, celle(x).map(c => h('td', null, inline(c)))))))));
      continue;
    }
    const par = []; while (i < righe.length && righe[i].trim() && !/^(#|- |\d+\. |\|)/.test(righe[i])) par.push(righe[i++]);
    out.push(h('p', null, inline(par.join(' '))));
  }
  return out;
}
const TIT_LEGALI = { termini: [L('Condizioni d’uso', 'Terms of use')], privacy: [L('Informativa privacy', 'Privacy notice')], cookie: [L('Cookie', 'Cookies')] };
export function legale(c, chiave) {
  const t = testi[chiave];
  if (t === undefined) { testi[chiave] = null; fetch('legale/' + chiave + '.txt').then(r => (r.ok ? r.text() : '')).catch(() => '').then(x => { testi[chiave] = x; c.ridisegna(); }); }
  return guscio(c, h('article', { class: 'ik-pagina ik-stretta ik-legale', 'data-legale': chiave },
    h('header', { class: 'ik-capo' }, h('p', { class: 'ik-occ' }, 'KeiPaddock'), h('h1', { class: 'h-pag' }, TIT_LEGALI[chiave][0])),
    h('p', { class: 'ik-avviso-info', role: 'note' }, L('Bozza da far rivedere a un legale: non in vigore. Il testo definitivo arriva prima dell’apertura di KeiPaddock.', 'Draft for legal review: not in force. The final text will be published before KeiPaddock opens.')),
    !t ? h('p', { class: 'testo2', role: 'status' }, t === '' ? L('Testo non disponibile.', 'Text not available.') : L('Caricamento…', 'Loading…'))
      : h('div', { class: 'ik-legale-testo' }, markdown(t)),
    lingua() === 'en' ? h('p', { class: 'piccolo' }, 'The legal texts are in Italian.') : null), { attiva: chiave });
}
