// Timeline orizzontale (direttiva 0.2 n. 5): orari sull'asse orizzontale; risorse, tipologie o servizi su quello verticale.
// È una vista dello stesso motore delle prenotazioni: blocchi proporzionati alla durata effettiva, disponibilità, blocchi del calendario, conflitti.
import { h, stato } from '../../../core/ui.js';
import * as M from '../../../core/motore.js';
import { vista, navigaGiorni, menu, ST_PRENOTAZIONE } from '../_voce.js';
import { filtriPrenotazioni, filtra } from './fasce.js';
import { apriPrenotazione } from './dettaglio.js';

const PX = 6; // pixel per minuto: un turno da 10 minuti è largo 60 px
const PAD = 24;
const CORSIA = 34;

function corsie(sede, lista) {
  // impila le prenotazioni che si sovrappongono nella stessa riga
  const fine = [];
  return lista.map(b => { const s = M.min(b.ora), e = s + M.durataEffettiva(sede, b); let k = fine.findIndex(x => x <= s); if (k < 0) { k = fine.length; fine.push(e); } else fine[k] = e; return { b, k, s, e }; });
}

export default function vistaTimeline(c) {
  const v = vista(c), sede = c.dati.sede;
  const fasce = M.fasce(sede, v.data);
  const t0 = fasce.length ? Math.min(...fasce.map(f => M.min(f.da))) : 9 * 60, t1 = fasce.length ? Math.max(...fasce.map(f => M.min(f.a))) : 23 * 60;
  const L = (t1 - t0) * PX + PAD * 2;
  const x = (m) => (m - t0) * PX + PAD;
  const giorno = filtra(c, M.delGiorno(sede, v.data).filter(b => !['Cancellata', 'Rifiutata', 'Alternative proposte'].includes(b.stato))).sort((a, b) => a.ora.localeCompare(b.ora));
  const conflittiIds = new Set(M.conflitti(sede, v.data).flatMap(k => k.prenotazioni));
  const gruppi = v.gruppo === 'tipologia' ? sede.tipologie.map(t => ({ id: t.id, nome: t.nome, ris: t.risorsa, f: b => b.tipologia === t.id }))
    : v.gruppo === 'servizio' ? sede.servizi.map(s => ({ id: s.id, nome: s.nome, ris: s.risorsa, f: b => b.servizio === s.id }))
      : sede.risorse.map(r => ({ id: r.id, nome: r.nome, ris: r.id, f: b => b.risorsa === r.id }));
  const vis = gruppi.filter(g => !v.risorsa || g.ris === v.risorsa);

  const fondo = (ris) => [
    // fuori dagli orari di apertura
    ...(() => { const out = []; let cur = t0; for (const f of fasce.slice().sort((a, b) => M.min(a.da) - M.min(b.da))) { if (M.min(f.da) > cur) out.push([cur, M.min(f.da)]); cur = Math.max(cur, M.min(f.a)); } if (cur < t1) out.push([cur, t1]); return out; })()
      .map(([a, b]) => h('div', { class: 'tl-chiuso', stile: `left:${x(a)}px;width:${(b - a) * PX}px`, 'aria-hidden': 'true' })),
    ...(sede.blocchi || []).filter(k => k.data === v.data && k.risorsa === ris).map(k => h('div', { class: 'tl-blocco', stile: `left:${x(M.min(k.da))}px;width:${(M.min(k.a) - M.min(k.da)) * PX}px`, title: k.motivo }, h('span', null, k.tipo + ' · ' + k.motivo))),
  ];
  const righe = vis.map(g => {
    const lista = corsie(sede, giorno.filter(g.f));
    const n = Math.max(1, ...lista.map(o => o.k + 1));
    return h('div', { class: 'tl-riga', role: 'row' },
      h('div', { class: 'tl-et', role: 'rowheader' }, h('b', null, g.nome), h('span', { class: 'piccolo' }, v.gruppo === 'risorsa' ? 'limite di sicurezza ' + (M.risorsa(sede, g.ris).limite == null ? 'da inserire' : M.risorsa(sede, g.ris).limite) : M.risorsa(sede, g.ris).nome)),
      h('div', { class: 'tl-area', stile: `width:${L}px;height:${n * CORSIA + 8}px`, role: 'cell' }, fondo(g.ris),
        lista.map(({ b, k, s, e }) => h('button', { class: 'tl-pren st-b-' + (ST_PRENOTAZIONE[b.stato] || 'neu') + (conflittiIds.has(b.id) ? ' conflitto' : '') + (b.stato === 'In attesa' && !b.blocco ? ' richiesta' : ''),
          'data-prenotazione': b.id, stile: `left:${x(s)}px;width:${Math.max(28, (e - s) * PX - 2)}px;top:${4 + k * CORSIA}px`,
          'aria-label': b.ora + ' · ' + c.F.nomeCliente(sede, b) + ' · ' + b.piloti + ' piloti · ' + M.tipologia(sede, b.tipologia).nome + ' · ' + b.stato + (conflittiIds.has(b.id) ? ' · conflitto' : ''),
          onClick: () => apriPrenotazione(c, b.id) },
          h('span', { class: 'tl-n' }, (b.mascherato ? 'Cliente' : c.F.nomeCliente(sede, b)) + ' · ' + b.piloti + 'p'), h('span', { class: 'tl-s' }, M.tipologia(sede, b.tipologia).nome + ' · ' + b.stato)))));
  });
  // disponibilità per risorsa, cella per cella
  const disp = sede.risorse.filter(r => !v.risorsa || r.id === v.risorsa).map(r => h('div', { class: 'tl-riga tl-disp', role: 'row' },
    h('div', { class: 'tl-et', role: 'rowheader' }, h('b', null, 'Disponibilità'), h('span', { class: 'piccolo' }, r.nome + ' · limite ' + (r.limite == null ? 'da inserire' : r.limite))),
    h('div', { class: 'tl-area', stile: `width:${L}px;height:30px`, role: 'cell' }, M.grigliaGiorno(sede, v.data).map(cel => { const q = M.cella(sede, v.data, r.id, cel.m);
      return h('span', { class: 'tl-cel ' + (q.blocco ? 'blocco' : q.conflitto ? 'conflitto' : q.liberi === 0 ? 'pieno' : ''), stile: `left:${x(cel.m)}px;width:${M.passo(sede) * PX - 2}px`,
        title: M.hhmm(cel.m) + ' · ' + (q.blocco ? 'bloccato' : q.conflitto ? 'conflitto' : q.liberi + ' liberi') }, q.blocco ? '×' : q.conflitto ? '!' : String(q.liberi)); }))));
  const ore = []; for (let m = Math.ceil(t0 / 60) * 60; m <= t1; m += 60) ore.push(m);
  const adesso = v.data === c.F.oggi() ? M.min(c.F.ora()) : null;
  const contenitore = h('div', { class: 'tl', role: 'table', 'aria-label': 'Timeline della giornata ' + M.dataBreve(v.data) },
    h('div', { class: 'tl-riga tl-assi', role: 'row' }, h('div', { class: 'tl-et', role: 'columnheader' }, h('span', { class: 'piccolo' }, M.dataBreve(v.data))),
      h('div', { class: 'tl-area', stile: `width:${L}px;height:24px`, role: 'columnheader' }, ore.map(m => h('span', { class: 'tl-ora', stile: `left:${x(m)}px` }, M.hhmm(m))))),
    righe, disp,
    adesso !== null && adesso >= t0 && adesso <= t1 ? h('div', { class: 'tl-adesso', stile: `left:calc(var(--tl-et) + ${x(adesso)}px)`, title: 'Ora corrente ' + c.F.ora() }, h('span', null, 'Ora ' + c.F.ora())) : null);
  // apre la giornata all'ora corrente (o all'apertura): la timeline scorre di lato nel suo riquadro
  requestAnimationFrame(() => { const p = adesso !== null && adesso >= t0 && adesso <= t1 ? x(adesso) : x(t0); contenitore.scrollLeft = Math.max(0, p - 160); });
  return h('div', { class: 'colonna' },
    navigaGiorni(c),
    h('div', { class: 'filtri-riga' }, filtriPrenotazioni(c, { senzaStato: true, risorsa: true }),
      menu('f-gr', 'Righe', v.gruppo, [['risorsa', 'Risorse'], ['tipologia', 'Tipologie di mezzo'], ['servizio', 'Servizi']], g => { v.gruppo = g; c.ridisegna(); }, { compatto: true })),
    h('div', { class: 'legenda piccolo' }, stato('dec', 'In attesa'), stato('ok', 'Confermata o in corso'), stato('neu', 'Completata'), stato('warn', 'Mancata presentazione'), stato('stop', 'Conflitto'), h('span', { class: 'leg-blocco' }, 'Blocco del calendario')),
    contenitore,
    !fasce.length ? h('p', { class: 'piccolo' }, 'Sede chiusa in questa giornata.') : null);
}
