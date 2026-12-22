// KeiPaddock Manager · Professionisti (PRO-02, 11/12/2026, Salvo: «la dobbiamo gestire noi: una pista non può bloccare un meccanico.
// Si devono affiliare a noi ed avere una loro pagina manager»).
// Meccanici, team, coach e fotografi si affiliano a KeiPRO da keipaddock.com e scelgono loro le piste dove lavorano; l'ok lo dà la Direzione.
// Qui la pista vede chi lavora da lei, in sola lettura e senza contatti. Il pilota li aggiunge alla prenotazione e li paga in pista, a loro.
import { nomiAttivita } from '../../core/attivita.js';
import { h } from '../../core/ui.js';
import { testata } from './_voce.js';

const TIPI = { meccanico: 'Meccanico', preparatore: 'Motorista e preparatore', team: 'Team con kart da competizione', coach: 'Coach di guida', foto: 'Foto e video' };
const PER = { tutti: 'tutti', noleggio: 'solo noleggio', 'kart-proprio': 'solo kart proprio' };
const st = { caricando: {}, errore: null };
const S = {
  box: 'background:var(--card,#fff);border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)',
  scheda: 'border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:8px;background:#F5F5F7',
};
const eur = (v) => (Number.isInteger(Number(v)) ? String(Number(v)) : Number(v).toFixed(2).replace('.', ',')) + ' €';

function scheda(p) {
  return h('article', { stile: S.scheda, 'data-pro': p.id },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline' },
      h('b', { stile: 'font-size:19px' }, p.nome), h('span', { stile: 'font-size:15px;color:#636366' }, nomiAttivita(p, TIPI) + (p.zona ? ' · ' + p.zona : ''))),
    p.descrizione ? h('span', { stile: 'font-size:16px' }, p.descrizione) : null,
    ...(p.servizi || []).map(s => h('span', { stile: 'font-size:16px;color:#3A3A3C' }, s.nome + ' · ' + eur(s.prezzo) + ' ' + s.unita + ' · ' + (PER[s.per] || 'tutti') + ' · ' + s.capacitaGiorno + ' al giorno')),
    p.slug ? h('a', { href: 'https://keipaddock.com/nuovo/#pro-' + p.slug, target: '_blank', rel: 'noopener', stile: 'font-size:15px' }, 'Pagina su keipaddock.com') : null);
}

function pagina(c) {
  if (!c.F.caricaProfessionisti) return h('div', null, testata(c, 'professionisti', 'Professionisti'), h('p', { class: 'testo2' }, 'Non disponibile in questa modalità.'));
  const l = c.F.professionisti(c.pid);
  if (!l) {
    if (!st.caricando[c.pid]) { st.caricando[c.pid] = true; c.F.caricaProfessionisti(c.pid).then(() => { st.caricando[c.pid] = false; c.ridisegna(); }, e => { st.caricando[c.pid] = false; st.errore = e.message; c.ridisegna(); }); }
    return h('div', null, testata(c, 'professionisti', 'Professionisti'), h('p', { class: 'testo2', role: 'status' }, st.errore || 'Carico i professionisti…'));
  }
  return h('div', { stile: 'display:flex;flex-direction:column;gap:18px;max-width:880px' },
    testata(c, 'professionisti', 'Professionisti', 'Meccanici, team, coach e fotografi che lavorano nella tua pista. Si affiliano a KeiPRO e scelgono loro dove lavorare; il pilota li paga in pista, a loro.'),
    h('section', { stile: S.box, 'data-gruppo': 'In pista' },
      h('h2', { stile: 'font-size:22px;margin:0' }, 'Chi lavora nella tua pista' + (l.length ? ' · ' + l.length : '')),
      l.length ? l.map(scheda) : h('p', { stile: 'margin:0;color:#636366;font-size:16px' }, 'Ancora nessun professionista affiliato lavora qui.')),
    h('p', { stile: 'margin:0;font-size:16px;color:#636366' }, 'Conosci un meccanico o un team che lavora da te? Si affilia da ',
      h('a', { href: 'https://keipaddock.com/nuovo/#area-pro', target: '_blank', rel: 'noopener' }, 'keipaddock.com/nuovo/#area-pro'), '.'));
}

export default { id: 'professionisti', titolo: 'Professionisti', icona: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', render(c) { return pagina(c); } };
