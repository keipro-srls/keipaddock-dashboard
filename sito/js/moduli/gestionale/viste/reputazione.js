// Centro reputazione (direttiva 0.2 n. 11). Solo dati dimostrativi: nessun account esterno collegato, nessun servizio a pagamento,
// nessuna disponibilità di API data per acquisita (KEI-GOOGLE-01: nessuna integrazione Google in questa fase; decisione 13).
import { h, stato } from '../../../core/ui.js';
import * as M from '../../../core/motore.js';
import { menu } from '../_voce.js';
import { linee, barre } from './grafici.js';

const st = {};
const media = (serie) => { const l = serie.filter(x => x.n); const n = l.reduce((a, x) => a + x.n, 0); return n ? Math.round(l.reduce((a, x) => a + x.media * x.n, 0) / n * 10) / 10 : null; };
const somma = (serie) => serie.reduce((a, x) => a + x.n, 0);
const meseTesto = (m) => m.slice(5, 7) + '/' + m.slice(2, 4);

export default function vistaReputazione(c) {
  const sede = c.dati.sede, r = sede.recensioni;
  if (!r || !r.attivazione) return h('p', { class: 'testo2' }, 'Sede in attivazione: nessun confronto prima e dopo KeiPaddock disponibile.');
  const s = st[sede.id] || (st[sede.id] = { fonte: 'google', filtro: '' });
  const f = r[s.fonte];
  const att = r.attivazione.slice(0, 7);
  const prima = f.serie.filter(x => x.mese < att), dopo = f.serie.filter(x => x.mese >= att);
  const mPrima = prima.length ? Math.round(somma(prima) / prima.length * 10) / 10 : null, mDopo = dopo.length ? Math.round(somma(dopo) / dopo.length * 10) / 10 : null;
  const ult3 = somma(f.serie.slice(-3)), prec3 = somma(f.serie.slice(-6, -3));
  const totale = f.base.n + somma(f.serie);
  const idx = f.serie.findIndex(x => x.mese === att);
  const report = 'Bozza automatica dimostrativa · nessun servizio di intelligenza artificiale collegato. ' +
    'Dall’attivazione di KeiPaddock (' + M.dataBreve(r.attivazione) + ') la media mensile delle recensioni su ' + (s.fonte === 'google' ? 'Google' : 'Tripadvisor') + ' passa da ' + mPrima + ' a ' + mDopo +
    ' e la valutazione media da ' + media(prima) + ' a ' + media(dopo) + '. Il confronto descrive un andamento: non dimostra che la variazione dipenda da KeiPaddock. ' +
    'Temi ricorrenti nei testi dimostrativi: puntualità dei turni, semplicità della prenotazione, stato dei kart. Ogni risposta pubblica alle recensioni resta del circuito.';
  const elenco = r.elenco.filter(x => (!s.filtro || x.fonte.toLowerCase() === s.filtro));
  const widget = '<div class="keipaddock-reputazione" data-sede="' + sede.id + '"></div>';
  return h('div', { class: 'colonna' },
    h('div', { class: 'filtri-riga' },
      menu('rp-fonte', 'Fonte', s.fonte, [['google', 'Google'], ['tripadvisor', 'Tripadvisor']], x => { s.fonte = x; c.ridisegna(); }, { compatto: true }),
      h('div', { class: 'integr' }, stato('neu', 'Google: ' + r.google.stato), stato('neu', 'Tripadvisor: ' + r.tripadvisor.stato))),
    h('p', { class: 'nota-ruolo' }, 'Integrazioni predisposte, non collegate. Il collegamento di account esterni richiede autorizzazioni distinte e la verifica delle condizioni ufficiali delle piattaforme: nessuna disponibilità di API è data per acquisita. Dati dimostrativi.'),
    h('div', { class: 'kpis pannello widget' },
      h('div', { class: 'kpi' }, h('span', { class: 'piccolo' }, 'Recensioni totali'), h('span', { class: 'v' }, totale.toLocaleString('it-IT'))),
      h('div', { class: 'kpi' }, h('span', { class: 'piccolo' }, 'Valutazione media (ultimi 18 mesi)'), h('span', { class: 'v' }, String(media(f.serie)).replace('.', ',') + ' su 5')),
      h('div', { class: 'kpi' }, h('span', { class: 'piccolo' }, 'Crescita ultimi 3 mesi'), h('span', { class: 'v' }, prec3 ? (ult3 >= prec3 ? '+' : '') + Math.round((ult3 - prec3) / prec3 * 100) + '%' : 'n.d.'), h('span', { class: 'piccolo' }, ult3 + ' recensioni contro ' + prec3)),
      h('div', { class: 'kpi' }, h('span', { class: 'piccolo' }, 'Recensioni al mese, prima e dopo'), h('span', { class: 'v' }, String(mPrima).replace('.', ',') + ' → ' + String(mDopo).replace('.', ',')), h('span', { class: 'piccolo' }, 'Media ' + String(media(prima)).replace('.', ',') + ' → ' + String(media(dopo)).replace('.', ',')))),
    h('section', { class: 'pannello widget' }, h('h2', { class: 'h-blk' }, 'Crescita delle recensioni'),
      barre(f.serie.map(x => x.n), f.serie.map(x => meseTesto(x.mese)), { marcatore: { indice: idx, testo: 'Attivazione KeiPaddock' }, classi: f.serie.map(x => x.mese >= att ? 'dopo' : ''), etichetta: 'Recensioni al mese' })),
    h('section', { class: 'pannello widget' }, h('h2', { class: 'h-blk' }, 'Andamento delle valutazioni'),
      linee([{ nome: 'Valutazione media', valori: f.serie.map(x => x.media), classe: 'g1' }], f.serie.map(x => meseTesto(x.mese)), { marcatore: { indice: idx, testo: 'Attivazione KeiPaddock' }, formato: (v) => v.toFixed(1).replace('.', ','), etichetta: 'Valutazione media mensile' }),
      h('p', { class: 'piccolo' }, 'Mesi senza recensioni: la linea si interrompe, il dato non diventa zero.')),
    h('section', { class: 'pannello widget' }, h('h2', { class: 'h-blk' }, 'Report reputazionale'), h('p', { class: 'testo2', stile: 'line-height:1.55' }, report)),
    h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Recensioni'),
      menu('rp-el', 'Fonte', s.filtro, [['', 'Tutte'], ['google', 'Google'], ['tripadvisor', 'Tripadvisor']], x => { s.filtro = x; c.ridisegna(); }, { compatto: true })),
      elenco.map(x => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tipo' }, x.fonte + ' · ' + M.dataBreve(x.data) + ' · ' + x.voto + ' su 5'), h('span', { class: 'tt' }, x.autore), h('span', { class: 'st' }, x.testo))))),
    h('section', { class: 'pannello widget' }, h('h2', { class: 'h-blk' }, 'Widget reputazionale'),
      h('div', { class: 'widget-anteprima' }, h('b', null, String(media(r.google.serie)).replace('.', ',') + ' su 5'), h('span', null, 'su ' + (r.google.base.n + somma(r.google.serie)) + ' recensioni Google (dimostrativo)')),
      h('pre', { class: 'codice' }, widget),
      h('button', { class: 'btn', onClick: (e) => { try { navigator.clipboard.writeText(widget).then(() => { e.target.textContent = 'Copiato'; }, () => { e.target.textContent = 'Copia non consentita'; }); } catch { e.target.textContent = 'Copia non consentita'; } } }, 'Copia il codice'),
      h('p', { class: 'piccolo' }, 'Predisposizione: il widget mostrerà solo dati ufficiali delle piattaforme dopo il collegamento autorizzato. Nessuna recensione pubblica interna a KeiPaddock al lancio (decisione 13).')));
}
