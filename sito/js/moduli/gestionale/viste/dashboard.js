// Dashboard statistica personalizzabile della sede (direttiva 0.2 n. 10). Distinta dalla schermata operativa Oggi.
// Tutto dal motore unico; un dato insufficiente si dichiara, non diventa zero.
import { h, stato } from '../../../core/ui.js';
import * as M from '../../../core/motore.js';
import { menu } from '../_voce.js';
import * as S from './misure.js';
import { linee, barre, righeBarre } from './grafici.js';

const WIDGET = [
  ['keipro', 'Valore generato da KeiPRO'], ['prossimi', 'Panoramica dei prossimi giorni'], ['numeri', 'Numeri del periodo'], ['andamento', 'Andamento prenotazioni'],
  ['contatti', 'Andamento contatti e lead'], ['distribuzione', 'Distribuzione dei contatti'], ['frequenza', 'Frequenza delle visite'], ['abituali', 'Clienti abituali'],
  ['nps', 'Indice di gradimento NPS'], ['coupon', 'Coupon generati e utilizzati'],
];
const stato_ = {};
const leggi = (k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } };
const salva = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage non disponibile */ } };

const fmt = M.intero;
function numero(et, v, d, nota) {
  return h('div', { class: 'kpi' }, h('span', { class: 'piccolo' }, et), h('span', { class: 'v' + (v === 'n.d.' ? ' na' : '') }, v),
    d === undefined ? null : h('span', { class: 'piccolo delta ' + (d === null ? '' : d >= 0 ? 'su' : 'giu') }, d === null ? 'Confronto: dati insufficienti' : (d >= 0 ? '+' : '') + d + '% sul periodo di confronto'),
    nota ? h('span', { class: 'piccolo' }, nota) : null);
}
const card = (id, titolo, ...corpo) => h('section', { class: 'pannello widget', 'data-widget': id }, h('h2', { class: 'h-blk' }, titolo), corpo);

export function riquadroKeipro(c, sede, int, link = true) {
  const m = S.misure(sede, int);
  const kp = m.valide.filter(b => M.attribuzione(sede, b) === 'keipro');
  const turni = kp.reduce((n, b) => n + M.turniVenduti(b), 0);
  const val = kp.map(M.valore).filter(v => v !== null).reduce((n, v) => n + v, 0);
  return h('section', { class: 'pannello widget keipro-evidenza', 'data-widget': 'keipro' },
    h('div', { class: 'r1' }, h('h2', { class: 'h-blk' }, 'Turni venduti da KeiPRO'), h('span', { class: 'piccolo' }, M.dataBreve(int.a) + ' – ' + M.dataBreve(int.b))),
    h('div', { class: 'kpis' },
      numero('Turni venduti da KeiPRO', fmt(turni), undefined, 'su ' + fmt(m.turni) + ' turni venduti in tutto'),
      numero('Incidenza sulle vendite', m.turni ? Math.round(turni / m.turni * 100) + '%' : 'n.d.'),
      numero('Valore dei servizi', M.euro(val), undefined, 'ai prezzi pubblici del circuito'),
      numero('Nuovi clienti tramite KeiPRO', fmt(m.nuoviKeipro), undefined, 'prima prenotazione in questa sede')),
    link ? h('a', { class: 'btn-testo', href: '#/p/' + c.pid + '/gestione/keipro' }, 'Dettaglio per canale') : null);
}

export default function dashboard(c) {
  const sede = c.dati.sede, oggi = c.F.oggi();
  if (!sede.attivazione) return h('div', { class: 'vuoto' }, h('span', null, h('b', null, 'Nessun dato'), h('span', { class: 'piccolo' }, 'La sede è in attivazione: la Dashboard si popola con le prime prenotazioni.')));
  const st = stato_[sede.id] || (stato_[sede.id] = { periodo: '30', confronto: 'precedente', personalizza: false });
  const chiave = 'kpm-dash-' + sede.id;
  const ordine = leggi(chiave) || WIDGET.map(([id]) => ({ id, on: true }));
  const int = S.intervallo(oggi, st.periodo, sede.attivazione);
  const prec = st.confronto === 'precedente' ? S.precedente(int, sede.attivazione) : null;
  const m = S.misure(sede, int), mp = prec ? S.misure(sede, prec) : null;
  const d = (k) => st.confronto === 'nessuno' ? undefined : S.delta(m[k], mp ? mp[k] : null);

  const W = {
    keipro: () => riquadroKeipro(c, sede, int),
    prossimi: () => card('prossimi', 'Panoramica dei prossimi giorni', h('div', { class: 'tab-scroll' }, h('table', { class: 'dati compatta' },
      h('thead', null, h('tr', null, ['Giorno', 'Prenotazioni', 'Piloti', 'In attesa', 'Occupazione'].map((t, i) => h('th', { class: i ? 'num' : null, scope: 'col' }, t)))),
      h('tbody', null, Array.from({ length: 7 }, (_, i) => M.piuGiorni(oggi, i)).map(g => {
        if (!M.aperto(sede, g)) return h('tr', null, h('td', null, M.dataLunga(g).split(' ').slice(0, 3).join(' ')), h('td', { class: 'num', colspan: '4' }, 'Chiuso'));
        const x = S.misure(sede, { a: g, b: g, giorni: 1 });
        const att = M.delGiorno(sede, g).filter(b => b.stato === 'In attesa').length;
        return h('tr', null, h('td', null, M.dataLunga(g).split(' ').slice(0, 3).join(' ')), h('td', { class: 'num' }, String(x.prenotazioni)), h('td', { class: 'num' }, String(x.piloti)), h('td', { class: 'num' }, String(att)), h('td', { class: 'num' }, M.perc(x.occupazione)));
      }))))),
    numeri: () => card('numeri', 'Numeri del periodo', h('div', { class: 'kpis' },
      numero('Prenotazioni', fmt(m.prenotazioni), d('prenotazioni')), numero('Piloti', fmt(m.piloti), d('piloti')), numero('Turni venduti', fmt(m.turni), d('turni')),
      numero('Occupazione dei turni', M.perc(m.occupazione), d('occupazione')), numero('Nuovi clienti', fmt(m.nuovi), d('nuovi')), numero('Lead aperti', fmt(m.lead), d('lead'))),
      h('p', { class: 'piccolo' }, 'Turni venduti = piloti × turni delle prenotazioni valide. Cancellate: ' + m.cancellate + ' · mancate presentazioni: ' + m.mancate + '.')),
    andamento: () => { const s = S.serie(sede, int, l => l.length), sp = prec ? S.serie(sede, prec, l => l.length) : null;
      return card('andamento', 'Andamento prenotazioni', linee([{ nome: 'Periodo', valori: s.map(p => p.v), classe: 'g1' }].concat(sp ? [{ nome: 'Confronto', valori: sp.map(p => p.v), classe: 'g2', tratteggio: true }] : []), s.map(p => p.et), { etichetta: 'Prenotazioni per ' + (int.giorni > 45 ? 'settimana' : 'giorno') }),
        h('p', { class: 'piccolo' }, 'Linea piena: periodo scelto' + (sp ? ' · tratteggiata: periodo precedente' : prec === null && st.confronto === 'precedente' ? ' · confronto non disponibile: prima dell’attivazione non ci sono dati' : '') + '.')); },
    contatti: () => { const s = S.serie(sede, int, l => l.length, 'contatti'), sb = S.serie(sede, int, l => l.filter(b => b.provenienza.tecnica !== 'cassa').length);
      return card('contatti', 'Andamento contatti e lead', linee([{ nome: 'Richieste senza prenotazione', valori: s.map(p => p.v), classe: 'g2' }, { nome: 'Prenotazioni a distanza', valori: sb.map(p => p.v), classe: 'g1' }], s.map(p => p.et)),
        h('p', { class: 'piccolo' }, 'Contatti nel periodo: ' + fmt(m.contatti) + ' · lead aperti: ' + fmt(m.lead) + '. Linea piena: prenotazioni a distanza · tratto chiaro: richieste senza prenotazione.')); },
    distribuzione: () => { const pv = sede.cfg.tracciamenti.provenienze, cont = {};
      for (const b of m.valide) if (b.provenienza.tecnica !== 'cassa') cont[b.provenienza.tecnica] = (cont[b.provenienza.tecnica] || 0) + 1;
      for (const x of sede.contatti.filter(y => S.nel(int, y.data))) cont[x.canale] = (cont[x.canale] || 0) + 1;
      return card('distribuzione', 'Distribuzione dei contatti', righeBarre(Object.entries(cont).sort((a, b) => b[1] - a[1]).map(([k, v]) => { const p = pv.find(x => x.id === k) || { nome: k, gruppo: 'circuito' }; return { nome: p.nome, valore: v, classe: p.gruppo === 'keipro' ? 'kp' : '' }; }), { h }),
        h('p', { class: 'piccolo' }, 'Barre scure: canali KeiPRO · chiare: canali del circuito. Esclusa la cassa.')); },
    frequenza: () => { const vis = new Map(); for (const b of sede.prenotazioni) if (b.cliente && b.stato === 'Completata') vis.set(b.cliente, (vis.get(b.cliente) || 0) + 1);
      const fasce = [['1 visita', 1, 1], ['2 visite', 2, 2], ['3–5 visite', 3, 5], ['6 o più', 6, 999]].map(([t, a, z]) => ({ nome: t, valore: [...vis.values()].filter(v => v >= a && v <= z).length }));
      return card('frequenza', 'Frequenza delle visite', righeBarre(fasce, { h }), h('p', { class: 'piccolo' }, 'Clienti identificati con almeno un servizio erogato dall’attivazione. Gli anonimi alla cassa non sono classificabili.')); },
    abituali: () => { const vis = new Map(); for (const b of sede.prenotazioni) if (b.cliente && b.stato === 'Completata') vis.set(b.cliente, (vis.get(b.cliente) || 0) + 1);
      const top = [...vis.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
      return card('abituali', 'Clienti abituali', c.dati.mascherato ? h('p', { class: 'piccolo' }, 'Dato personale non visibile con la delega.') :
        h('div', { class: 'hbarre' }, top.map(([id, n]) => h('div', { class: 'hb' }, h('span', { class: 'hb-et' }, (sede.clienti.find(x => x.id === id) || { nome: '—' }).nome), h('span', { class: 'hb-v' }, n + ' visite'))))); },
    nps: () => card('nps', 'Indice di gradimento NPS', h('div', { class: 'kpis' }, numero('NPS', m.nps === null ? 'n.d.' : String(m.nps), undefined, m.nps === null ? 'Servono almeno 10 risposte nel periodo' : 'Promotori ' + m.promotori + ' · detrattori ' + m.detrattori),
      numero('Risposte', fmt(m.risposte))), h('p', { class: 'piccolo' }, 'Un solo messaggio dopo il servizio erogato, subordinato alla validazione di base giuridica e canale (decisione 13). Dati dimostrativi.')),
    coupon: () => card('coupon', 'Coupon generati e utilizzati', h('div', { class: 'kpis' }, numero('Generati', fmt(sede.coupon.generati)), numero('Utilizzati', fmt(sede.coupon.usati)),
      numero('Tasso di utilizzo', sede.coupon.generati ? Math.round(sede.coupon.usati / sede.coupon.generati * 100) + '%' : 'n.d.')), h('p', { class: 'nota-ruolo' }, sede.coupon.nota + '. Dati dimostrativi.')),
  };
  const sposta = (i, k) => { const o = ordine.slice(); const j = i + k; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; salva(chiave, o); c.ridisegna(); };
  return h('div', { class: 'colonna' },
    h('div', { class: 'filtri-riga' },
      menu('db-per', 'Periodo', st.periodo, [['7', 'Ultimi 7 giorni'], ['30', 'Ultimi 30 giorni'], ['90', 'Ultimi 90 giorni'], ['tutto', 'Dall’attivazione (' + M.dataBreve(sede.attivazione) + ')']], x => { st.periodo = x; c.ridisegna(); }, { compatto: true }),
      menu('db-conf', 'Confronto', st.confronto, [['precedente', 'Periodo precedente'], ['nessuno', 'Nessun confronto']], x => { st.confronto = x; c.ridisegna(); }, { compatto: true }),
      h('button', { class: 'btn', 'aria-pressed': st.personalizza ? 'true' : 'false', onClick: () => { st.personalizza = !st.personalizza; c.ridisegna(); } }, st.personalizza ? 'Fine' : 'Personalizza')),
    h('p', { class: 'piccolo' }, M.dataBreve(int.a) + ' – ' + M.dataBreve(int.b) + (prec ? ' · confronto con ' + M.dataBreve(prec.a) + ' – ' + M.dataBreve(prec.b) : '') + ' · dati dimostrativi'),
    st.personalizza ? h('div', { class: 'pannello personalizza' }, h('p', { class: 'h-blk' }, 'Riquadri della Dashboard'),
      ordine.map((w, i) => h('div', { class: 'pers-riga' }, h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: w.on ? true : null, onChange: e => { const o = ordine.slice(); o[i] = { ...w, on: e.target.checked }; salva(chiave, o); c.ridisegna(); } }), (WIDGET.find(x => x[0] === w.id) || [, w.id])[1]),
        h('span', { stile: 'margin-left:auto;display:flex;gap:4px' }, h('button', { class: 'btn', 'aria-label': 'Sposta su', onClick: () => sposta(i, -1) }, '↑'), h('button', { class: 'btn', 'aria-label': 'Sposta giù', onClick: () => sposta(i, 1) }, '↓')))),
      h('button', { class: 'btn-testo', onClick: () => { salva(chiave, null); c.ridisegna(); } }, 'Ripristina l’ordine predefinito')) : null,
    h('div', { class: 'griglia-widget' }, ordine.filter(w => w.on && W[w.id]).map(w => W[w.id]())));
}
