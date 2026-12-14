// Calendario · decisione 5: barra di capacità, «Vendibili ora»; riduzione con risorsa, decorrenza, durata e motivo.
// 0.2: celle e capacità dal motore unico; blocchi del calendario (manutenzione, evento) con motivo, visibili in timeline e orari.
import { h, ICONE, conferma, schedeTab, icona } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as M from '../../core/motore.js';
import { testata, nessunDato, agisci, vista, navigaGiorni, menu } from './_voce.js';

let nuovoBlocco = null;
let scheda = 'mese';
let ultimaDaIndirizzo = null;
export default {
  id: 'calendario', titolo: 'Calendario', icona: ICONE.calendario,
  render(c) {
    const d = c.dati;
    if (!d || !d.sede) return h('div', null, testata(c, 'calendario', 'Calendario'), nessunDato(c));
    // 11/12: la scheda nell'indirizzo vale solo quando l'indirizzo cambia; prima ogni ridisegno la rimetteva e il calendario restava «bloccato» su Settimana tipo
    if (c.id && ['mese', 'settimana', 'speciali', 'giornata'].includes(c.id) && c.id !== ultimaDaIndirizzo) scheda = c.id;
    ultimaDaIndirizzo = c.id || null;
    const tabs = schedeTab([['mese', 'Mese'], ['settimana', 'Settimana tipo'], ['speciali', 'Chiusure, eventi e gare'], ['giornata', 'Giornata']], scheda, x => { scheda = x; if (c.id && c.id !== x) c.vai('#/p/' + c.pid + '/calendario/' + x); else c.ridisegna(); });
    if (scheda === 'mese') return h('div', { class: 'colonna' }, tabs, meseVista(c));
    if (scheda === 'settimana') return h('div', { class: 'colonna' }, testata(c, 'calendario', 'Calendario', scheda === 'settimana' ? 'settimana tipo' : 'giorni speciali'), tabs, settimana(c));
    if (scheda === 'speciali') return h('div', { class: 'colonna' }, testata(c, 'calendario', 'Calendario', scheda === 'settimana' ? 'settimana tipo' : 'giorni speciali'), tabs, speciali(c));
    return h('div', { class: 'colonna' }, tabs, giornata(c));
  },
};

function giornata(c) {
    const d = c.dati;
    const sede = d.sede, v = vista(c);
    const ris = M.risorsa(sede, v.risorsa) || sede.risorse[0];
    const dopo = v.data === c.F.oggi() ? c.F.ora() : null;
    const vend = M.vendibili(sede, v.data, dopo);
    const riduci = async (ora) => {
      const r = await conferma({ titolo: 'Togliere un mezzo dal turno delle ' + ora + '?', etichetta: 'Riduci la capacità', azione: 'ridurre di 1 la capacità del turno',
        perimetro: c.F.nomePartner(c.pid) + ' · ' + ris.nome + ' · decorrenza: ' + M.dataBreve(v.data) + ' turno delle ' + ora + ' · durata: solo questo turno',
        conseguenze: ['le prenotazioni già confermate non si annullano in silenzio: se servono posti, il turno va in «Da gestire»', 'la disponibilità online si aggiorna per tutti i canali'],
        responsabilita: 'personale del circuito', campoMotivo: 'Motivo della riduzione' });
      if (!r) return;
      c.F.scriviSede(c.pid, s => { s.riduzioni.push({ risorsa: ris.id, data: v.data, ora, n: 1, motivo: r.motivo }); });
      agisci(c, 'calendario', 'calendario.riduci', ris.nome + ' · turno ' + ora, 'Capacità ridotta'); c.ridisegna();
    };
    const blocchi = (sede.blocchi || []).filter(k => k.data === v.data);
    const nb = nuovoBlocco;
    return h('div', { stile: 'display:flex;flex-direction:column;gap:18px' },
      testata(c, 'calendario', 'Calendario', 'celle da ' + M.passo(sede) + ' minuti · ' + sede.nome, h('span', { class: 'etichetta st-ok' }, 'Vendibili ' + (dopo ? 'ora' : 'nella giornata') + ': ' + vend)),
      navigaGiorni(c),
      h('div', { class: 'filtri-riga' }, menu('cal-ris', 'Risorsa', ris.id, sede.risorse.map(r => [r.id, r.nome + ' · limite di sicurezza ' + (r.limite == null ? 'da inserire' : r.limite)]), x => { v.risorsa = x; c.ridisegna(); }, { compatto: true })),
      h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Blocchi del calendario'), h('span', { class: 'piccolo' }, String(blocchi.length))),
        blocchi.map(k => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tipo' }, k.tipo + ' · ' + M.risorsa(sede, k.risorsa).nome), h('span', { class: 'tt' }, k.da + '–' + k.a), h('span', { class: 'st' }, 'Motivo: ' + k.motivo)))),
        puoPartner(c.ctx, 'calendario.blocca') ? (nb ? h('div', { class: 'riga blocco-nuovo' },
          menu('bl-tipo', 'Tipo', nb.tipo, [['Manutenzione', 'Manutenzione'], ['Evento', 'Evento privato'], ['Chiusura', 'Chiusura straordinaria']], x => { nb.tipo = x; }, { compatto: true }),
          h('div', { class: 'campo compatto' }, h('label', { for: 'bl-da' }, 'Dalle'), h('input', { id: 'bl-da', type: 'time', step: '900', value: nb.da, onChange: e => { nb.da = e.target.value; } })),
          h('div', { class: 'campo compatto' }, h('label', { for: 'bl-a' }, 'Alle'), h('input', { id: 'bl-a', type: 'time', step: '900', value: nb.a, onChange: e => { nb.a = e.target.value; } })),
          h('div', { class: 'campo compatto', stile: 'flex:1;min-width:200px' }, h('label', { for: 'bl-mot' }, 'Motivo (obbligatorio)'), h('input', { id: 'bl-mot', value: nb.motivo, onInput: e => { nb.motivo = e.target.value; } })),
          h('button', { class: 'btn pieno', onClick: () => {
            if (!nb.motivo.trim() || !nb.da || !nb.a || nb.a <= nb.da) return;
            c.F.scriviSede(c.pid, s => { s.blocchi.push({ id: s.id + '-k' + Date.now(), risorsa: ris.id, data: v.data, da: nb.da, a: nb.a, motivo: nb.motivo.trim(), tipo: nb.tipo }); });
            agisci(c, 'calendario', 'calendario.blocca', ris.nome + ' · ' + M.dataBreve(v.data) + ' ' + nb.da + '–' + nb.a, 'Blocco del calendario registrato'); nuovoBlocco = null; c.ridisegna();
          } }, 'Blocca'), h('button', { class: 'btn', onClick: () => { nuovoBlocco = null; c.ridisegna(); } }, 'Annulla'))
          : h('button', { class: 'btn', stile: 'align-self:flex-start', onClick: () => { nuovoBlocco = { tipo: 'Manutenzione', da: '12:00', a: '13:00', motivo: '' }; c.ridisegna(); } }, '+ Blocca una fascia')) : null),
      h('div', { stile: 'display:flex;flex-direction:column;gap:8px' }, M.grigliaGiorno(sede, v.data).map(cel => {
        const ora = M.hhmm(cel.m), x = M.cella(sede, v.data, ris.id, cel.m);
        const pct = x.limite ? Math.min(100, Math.round(x.usati / x.limite * 100)) : 100;
        return h('div', { class: 'riga', 'data-turno': ora },
          h('div', { class: 'c' }, h('span', { class: 'tt' }, 'Turno ' + ora),
            h('div', { class: 'capacita', role: 'img', 'aria-label': x.usati + ' posti occupati su ' + x.limite }, h('i', { stile: 'width:' + pct + '%;background:' + (x.conflitto ? 'var(--stop)' : x.liberi ? 'var(--ink)' : 'var(--warn)') })),
            h('span', { class: 'st' }, x.blocco ? 'Bloccato · ' + x.blocco.motivo : x.usati + ' di ' + x.limite + ' · ' + (x.conflitto ? 'conflitto da gestire' : x.liberi ? x.liberi + ' liberi' : 'completo')),
            x.riduzioni.length ? h('span', { class: 'nota' }, x.riduzioni.map(r => r.n + (r.n === 1 ? ' mezzo in meno' : ' mezzi in meno') + ' · motivo: ' + r.motivo).join(' · ')) : null),
          puoPartner(c.ctx, 'calendario.riduci') && !x.blocco && x.limite > 0 ? h('button', { class: 'btn', onClick: () => riduci(ora) }, 'Togli un mezzo') : null);
      })));
}


// ---------- 0.3 · Settimana tipo: giorni, orari e attività. Il motore ricava da qui turni e disponibilità.
const GIORNI = [[1, 'Lunedì'], [2, 'Martedì'], [3, 'Mercoledì'], [4, 'Giovedì'], [5, 'Venerdì'], [6, 'Sabato'], [0, 'Domenica']];
let bozzaSett = null;
const nomeFascia = (da) => da < '13:00' ? 'Mattina' : da < '18:00' ? 'Pomeriggio' : 'Sera';
function daOrari(sede) {
  const o = sede.cfg.orari;
  return { giorni: Object.fromEntries(GIORNI.map(([g]) => [g, { aperto: !(o.chiusura || []).includes(g), fasce: o.fasce.filter(f => !f.giorni || f.giorni.includes(g)).map(f => ({ da: f.da, a: f.a })).sort((x, y) => x.da.localeCompare(y.da)) }])),
    escluse: JSON.parse(JSON.stringify(o.attivitaEscluse || {})), sede: sede.id };
}
/** Prenotazioni future fuori dagli orari: restano valide e compaiono in «Da gestire». */
export function fuoriOrario(sede, oggi, fino = 60) {
  const out = [];
  for (const b of sede.prenotazioni) {
    if (b.data < oggi || b.data > M.piuGiorni(oggi, fino) || !(M.VALIDE.includes(b.stato) || b.stato === 'In attesa') || b.stato === 'Completata') continue;
    if (!M.fasce(sede, b.data).some(f => f.da <= b.ora && b.ora < f.a)) out.push(b);
  }
  return out;
}
function settimana(c) {
  const sede = c.dati.sede, puo = puoPartner(c.ctx, 'calendario.configura');
  if (!bozzaSett || bozzaSett.sede !== sede.id) bozzaSett = daOrari(sede);
  const b = bozzaSett;
  const turni = sede.servizi.filter(s => s.stato === 'Pubblicato');
  const errori = [];
  for (const [g, n] of GIORNI) { const x = b.giorni[g]; if (!x.aperto) continue; if (!x.fasce.length) errori.push(n + ': aggiungi almeno un orario o segnalo chiuso');
    x.fasce.forEach((f, i) => { if (!f.da || !f.a || f.a <= f.da) errori.push(n + ': l’orario di chiusura deve seguire quello di apertura'); if (i && f.da < x.fasce[i - 1].a) errori.push(n + ': due orari si sovrappongono'); }); }
  const salva = async () => {
    if (errori.length) return;
    // Rigenera le fasce: stessi orari nei giorni diversi diventano una fascia sola.
    const mappa = new Map();
    for (const [g] of GIORNI) { const x = b.giorni[g]; if (!x.aperto) continue; for (const f of x.fasce) { const k = f.da + '-' + f.a; (mappa.get(k) || mappa.set(k, []).get(k)).push(g); } }
    const fasce = [...mappa.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([k, gg], i) => { const [da, a] = k.split('-'); return { id: 'f' + (i + 1) + '-' + da.replace(':', ''), nome: nomeFascia(da), da, a, giorni: gg.sort() }; });
    const chiusura = GIORNI.filter(([g]) => !b.giorni[g].aperto).map(([g]) => g);
    const prova = { ...sede, cfg: { ...sede.cfg, orari: { ...sede.cfg.orari, fasce, chiusura, attivitaEscluse: b.escluse } } };
    const fuori = fuoriOrario(prova, c.F.oggi()).length;
    const r = await conferma({ titolo: 'Salvare la settimana tipo?', etichetta: 'Salva', azione: 'aggiornare giorni, orari e attività della pista', perimetro: sede.nome + ' · dalla prossima disponibilità calcolata',
      conseguenze: ['turni, disponibilità e pagina pubblica si ricalcolano da soli', fuori ? fuori + ' prenotazioni già prese cadono fuori dai nuovi orari: restano valide e vanno in «Da gestire»' : 'nessuna prenotazione già presa cade fuori dai nuovi orari'], responsabilita: 'personale del circuito' });
    if (!r) return;
    c.F.scriviSede(c.pid, s => { Object.assign(s.cfg.orari, { fasce, chiusura, attivitaEscluse: JSON.parse(JSON.stringify(b.escluse)) }); });
    agisci(c, 'calendario', 'calendario.configura', sede.nome + ' · settimana tipo', 'Settimana tipo salvata'); bozzaSett = null; c.ridisegna();
  };
  return h('div', { class: 'colonna' },
    h('p', { class: 'piccolo' }, 'Giorni, orari e attività di ogni settimana. KeiPaddock calcola turni e posti dai mezzi, dai servizi, dalle durate e dalle compatibilità.'),
    h('div', { class: 'settimana' }, GIORNI.map(([g, n]) => { const x = b.giorni[g]; const esc = b.escluse[g] || [];
      return h('div', { class: 'giorno-sett', 'data-giorno-sett': g },
        h('div', { class: 'gs-testa' }, h('b', null, n),
          h('div', { class: 'filtri', role: 'group', 'aria-label': n }, [[true, 'Aperto'], [false, 'Chiuso']].map(([v, t]) => h('button', { type: 'button', class: 'filtro', 'aria-pressed': x.aperto === v ? 'true' : 'false', disabled: !puo || null,
            onClick: () => { x.aperto = v; if (v && !x.fasce.length) x.fasce.push({ da: '10:00', a: '18:00' }); c.ridisegna(); } }, t)))),
        x.aperto ? h('div', { class: 'gs-orari' }, x.fasce.map((f, i) => h('div', { class: 'gs-fascia' },
          h('label', { class: 'vh', for: 'gs-' + g + '-' + i + '-da' }, n + ', apertura'), h('input', { id: 'gs-' + g + '-' + i + '-da', type: 'time', step: '900', value: f.da, disabled: !puo || null, onChange: e => { f.da = e.target.value; c.ridisegna(); } }),
          h('span', null, '–'),
          h('label', { class: 'vh', for: 'gs-' + g + '-' + i + '-a' }, n + ', chiusura'), h('input', { id: 'gs-' + g + '-' + i + '-a', type: 'time', step: '900', value: f.a, disabled: !puo || null, onChange: e => { f.a = e.target.value; c.ridisegna(); } }),
          puo ? h('button', { class: 'btn-testo', 'aria-label': 'Togli l’orario ' + f.da + '–' + f.a, onClick: () => { x.fasce.splice(i, 1); c.ridisegna(); } }, 'Togli') : null)),
          puo ? h('button', { class: 'btn-testo', onClick: () => { const u = x.fasce[x.fasce.length - 1]; x.fasce.push({ da: u ? u.a : '10:00', a: u ? (u.a < '21:00' ? M.hhmm(Math.min(M.min(u.a) + 180, 1425)) : '23:45') : '13:00' }); c.ridisegna(); } }, '+ Orario') : null,
          turni.length ? h('details', { class: 'gs-att' }, h('summary', null, 'Attività: ' + (esc.length ? (turni.length - turni.filter(t => esc.includes(t.id)).length) + ' di ' + turni.length : 'tutte')),
            turni.map(t => h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: esc.includes(t.id) ? null : true, disabled: !puo || null, onChange: e => { const l = b.escluse[g] || (b.escluse[g] = []); if (e.target.checked) b.escluse[g] = l.filter(z => z !== t.id); else l.push(t.id); c.ridisegna(); } }), t.nome))) : null)
          : h('span', { class: 'piccolo' }, 'Chiuso tutto il giorno'));
    })),
    errori.length ? h('p', { class: 'avviso', role: 'alert' }, errori.join(' · ')) : null,
    puo ? h('div', { class: 'mz-az' }, h('button', { class: 'btn pieno grande', id: 'sett-salva', 'aria-disabled': errori.length ? 'true' : 'false', onClick: salva }, 'Salva la settimana'),
      h('button', { class: 'btn grande', onClick: () => { bozzaSett = null; c.ridisegna(); } }, 'Annulla le modifiche')) : h('p', { class: 'piccolo' }, 'Sola lettura: per cambiare il calendario serve il permesso «calendario».'));
}

// ---------- 0.3 · Chiusure straordinarie, aperture straordinarie, eventi e gare
let nuovoSpeciale = null, nuovoEvento = null;
function speciali(c) {
  const sede = c.dati.sede, puo = puoPartner(c.ctx, 'calendario.configura'), oggi = c.F.oggi();
  const o = sede.cfg.orari, motivi = o.motivi || {};
  const giorni = [...(o.chiusure || []).map(d => ({ d, tipo: 'Chiusura straordinaria' })), ...(o.aperture || []).map(d => ({ d, tipo: 'Apertura straordinaria' }))].filter(x => x.d >= oggi).sort((a, b) => a.d.localeCompare(b.d));
  const eventi = (sede.eventi || []).filter(e => e.data >= oggi).sort((a, b) => (a.data + a.da).localeCompare(b.data + b.da));
  const ns = nuovoSpeciale, ne = nuovoEvento;
  const togliGiorno = (x) => { c.F.scriviSede(c.pid, s => { const k = x.tipo === 'Chiusura straordinaria' ? 'chiusure' : 'aperture'; s.cfg.orari[k] = (s.cfg.orari[k] || []).filter(d => d !== x.d); if (s.cfg.orari.motivi) delete s.cfg.orari.motivi[x.d]; });
    agisci(c, 'calendario', 'calendario.configura', sede.nome + ' · ' + M.dataBreve(x.d), x.tipo + ' tolta'); c.ridisegna(); };
  const aggiungiGiorno = async () => {
    if (!ns.data || ns.data < oggi || !ns.motivo.trim()) { ns.errore = 'Scegli una data da oggi in poi e scrivi il motivo.'; c.ridisegna(); return; }
    const chiusura = ns.tipo === 'chiusura';
    const prese = chiusura ? sede.prenotazioni.filter(b => b.data === ns.data && (M.VALIDE.includes(b.stato) || b.stato === 'In attesa') && b.stato !== 'Completata').length : 0;
    if (chiusura) { const r = await conferma({ titolo: 'Chiudere la pista il ' + M.dataBreve(ns.data) + '?', etichetta: 'Chiudi il giorno', azione: 'togliere il giorno dalla vendita', perimetro: sede.nome + ' · ' + M.dataLunga(ns.data),
      conseguenze: [prese ? prese + ' prenotazioni già prese restano valide e vanno in «Da gestire»: nessun annullamento automatico' : 'nessuna prenotazione già presa in quel giorno', 'la pagina pubblica mostra il giorno come chiuso'], responsabilita: 'personale del circuito' }); if (!r) return; }
    c.F.scriviSede(c.pid, s => { const k = chiusura ? 'chiusure' : 'aperture'; const l = s.cfg.orari[k] = s.cfg.orari[k] || []; if (!l.includes(ns.data)) l.push(ns.data); s.cfg.orari.motivi = s.cfg.orari.motivi || {}; s.cfg.orari.motivi[ns.data] = ns.motivo.trim(); });
    agisci(c, 'calendario', 'calendario.configura', sede.nome + ' · ' + M.dataBreve(ns.data) + ' · ' + ns.motivo.trim(), chiusura ? 'Chiusura straordinaria registrata' : 'Apertura straordinaria registrata'); nuovoSpeciale = null; c.ridisegna();
  };
  const aggiungiEvento = () => {
    if (!ne.nome.trim() || !ne.data || ne.data < oggi || !ne.da || !ne.a || ne.a <= ne.da) { ne.errore = 'Servono nome, data da oggi in poi e un orario valido.'; c.ridisegna(); return; }
    c.F.scriviSede(c.pid, s => { const id = s.id + '-ev' + Date.now().toString(36);
      (s.eventi = s.eventi || []).push({ id, tipo: ne.tipo, nome: ne.nome.trim(), data: ne.data, da: ne.da, a: ne.a, riservata: !!ne.riservata });
      if (ne.riservata) for (const r of s.risorse) s.blocchi.push({ id: id + '-' + r.id, evento: id, risorsa: r.id, data: ne.data, da: ne.da, a: ne.a, motivo: ne.tipo + ' · ' + ne.nome.trim(), tipo: 'Evento' }); });
    agisci(c, 'calendario', 'calendario.configura', sede.nome + ' · ' + ne.tipo + ' «' + ne.nome.trim() + '» ' + M.dataBreve(ne.data), ne.tipo + ' inserito in calendario'); nuovoEvento = null; c.ridisegna();
  };
  const togliEvento = (e) => { c.F.scriviSede(c.pid, s => { s.eventi = (s.eventi || []).filter(x => x.id !== e.id); s.blocchi = s.blocchi.filter(k => k.evento !== e.id); });
    agisci(c, 'calendario', 'calendario.configura', sede.nome + ' · ' + e.nome, 'Evento tolto dal calendario'); c.ridisegna(); };
  return h('div', { class: 'colonna' },
    h('section', { class: 'sez', 'aria-labelledby': 'tit-speciali' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk', id: 'tit-speciali' }, 'Chiusure e aperture straordinarie'), h('span', { class: 'piccolo' }, String(giorni.length))),
      giorni.map(x => h('div', { class: 'riga', 'data-speciale': x.d }, h('div', { class: 'c' }, h('span', { class: 'tipo' }, x.tipo), h('span', { class: 'tt' }, M.dataLunga(x.d)), h('span', { class: 'st' }, 'Motivo: ' + (motivi[x.d] || '—'))),
        puo ? h('button', { class: 'btn', onClick: () => togliGiorno(x) }, 'Togli') : null)),
      puo ? (ns ? h('div', { class: 'riga blocco-nuovo' },
        menu('sp-tipo', 'Tipo', ns.tipo, [['chiusura', 'Chiusura straordinaria'], ['apertura', 'Apertura straordinaria']], x => { ns.tipo = x; }, { compatto: true }),
        h('div', { class: 'campo compatto' }, h('label', { for: 'sp-data' }, 'Data'), h('input', { id: 'sp-data', type: 'date', min: oggi, value: ns.data, onChange: e => { ns.data = e.target.value; } })),
        h('div', { class: 'campo compatto', stile: 'flex:1;min-width:180px' }, h('label', { for: 'sp-mot' }, 'Motivo'), h('input', { id: 'sp-mot', value: ns.motivo, onInput: e => { ns.motivo = e.target.value; } })),
        h('button', { class: 'btn pieno', onClick: aggiungiGiorno }, 'Aggiungi'), h('button', { class: 'btn', onClick: () => { nuovoSpeciale = null; c.ridisegna(); } }, 'Annulla'),
        ns.errore ? h('p', { class: 'avviso', role: 'alert', stile: 'flex-basis:100%' }, ns.errore) : null)
        : h('button', { class: 'btn', stile: 'align-self:flex-start', id: 'sp-nuovo', onClick: () => { nuovoSpeciale = { tipo: 'chiusura', data: M.piuGiorni(oggi, 1), motivo: '' }; c.ridisegna(); } }, '+ Chiusura o apertura straordinaria')) : null),
    h('section', { class: 'sez', 'aria-labelledby': 'tit-eventi' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk', id: 'tit-eventi' }, 'Eventi e gare'), h('span', { class: 'piccolo' }, String(eventi.length))),
      eventi.map(e => h('div', { class: 'riga', 'data-evento': e.id }, h('div', { class: 'c' }, h('span', { class: 'tipo' }, e.tipo + (e.riservata ? ' · pista riservata' : '')), h('span', { class: 'tt' }, e.nome), h('span', { class: 'st' }, M.dataLunga(e.data) + ' · ' + e.da + '–' + e.a)),
        puo ? h('button', { class: 'btn', onClick: () => togliEvento(e) }, 'Togli') : null)),
      puo ? (ne ? h('div', { class: 'riga blocco-nuovo' },
        menu('ev-tipo', 'Tipo', ne.tipo, [['Gara', 'Gara'], ['Evento', 'Evento']], x => { ne.tipo = x; }, { compatto: true }),
        h('div', { class: 'campo compatto', stile: 'flex:1;min-width:180px' }, h('label', { for: 'ev-nome' }, 'Nome'), h('input', { id: 'ev-nome', value: ne.nome, onInput: e => { ne.nome = e.target.value; } })),
        h('div', { class: 'campo compatto' }, h('label', { for: 'ev-data' }, 'Data'), h('input', { id: 'ev-data', type: 'date', min: oggi, value: ne.data, onChange: e => { ne.data = e.target.value; } })),
        h('div', { class: 'campo compatto' }, h('label', { for: 'ev-da' }, 'Dalle'), h('input', { id: 'ev-da', type: 'time', step: '900', value: ne.da, onChange: e => { ne.da = e.target.value; } })),
        h('div', { class: 'campo compatto' }, h('label', { for: 'ev-a' }, 'Alle'), h('input', { id: 'ev-a', type: 'time', step: '900', value: ne.a, onChange: e => { ne.a = e.target.value; } })),
        h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: ne.riservata ? true : null, onChange: e => { ne.riservata = e.target.checked; } }), 'Pista riservata: niente turni in vendita in quegli orari'),
        h('button', { class: 'btn pieno', onClick: aggiungiEvento }, 'Aggiungi'), h('button', { class: 'btn', onClick: () => { nuovoEvento = null; c.ridisegna(); } }, 'Annulla'),
        ne.errore ? h('p', { class: 'avviso', role: 'alert', stile: 'flex-basis:100%' }, ne.errore) : null)
        : h('button', { class: 'btn', stile: 'align-self:flex-start', id: 'ev-nuovo', onClick: () => { nuovoEvento = { tipo: 'Gara', nome: '', data: M.piuGiorni(oggi, 7), da: '09:00', a: '18:00', riservata: true }; c.ridisegna(); } }, '+ Evento o gara')) : null),
    h('p', { class: 'piccolo' }, 'Una chiusura non annulla le prenotazioni già prese: restano valide e compaiono in Pista › Da gestire.'));
}

// ---------- Mese: come il calendario dei servizi del Manager di TheFork (Salvo, 09/12/2026 11:15).
// Ogni giorno mostra le fasce aperte con i piloti prenotati; i giorni chiusi sono grigi; un clic apre la giornata.
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
let mese = null, filtroSv = '', nuovaChiusura = null;
const contaPren = (b) => M.VALIDE.includes(b.stato) || b.stato === 'In attesa';
function meseVista(c) {
  const sede = c.dati.sede, oggi = c.F.oggi(), puo = puoPartner(c.ctx, 'calendario.configura');
  if (!mese) mese = oggi.slice(0, 7);
  const [anno, mm] = mese.split('-').map(Number);
  const primo = mese + '-01', ultimo = mese + '-' + String(new Date(Date.UTC(anno, mm, 0)).getUTCDate()).padStart(2, '0');
  const inizio = M.piuGiorni(primo, -((M.giornoSett(primo) + 6) % 7)), fine = M.piuGiorni(ultimo, (7 - M.giornoSett(ultimo)) % 7);
  const servizi = sede.servizi.filter(sv => M.servizioAttivo(sv));
  const sv = servizi.find(x => x.id === filtroSv) || null;
  const pren = sede.prenotazioni.filter(b => contaPren(b) && (!sv || b.servizio === sv.id));
  const delMese = pren.filter(b => b.data >= primo && b.data <= ultimo);
  const piloti = delMese.reduce((n, b) => n + (b.piloti || 0), 0);
  const cambiaMese = (n) => { const d = new Date(Date.UTC(anno, mm - 1 + n, 1)); mese = d.toISOString().slice(0, 7); c.ridisegna(); };
  const cambiaSv = (n) => { const l = ['', ...servizi.map(x => x.id)]; filtroSv = l[(l.indexOf(filtroSv) + n + l.length) % l.length]; c.ridisegna(); };
  const apri = (d) => { vista(c).data = d; scheda = 'giornata'; c.ridisegna(); };
  const settimane = [];
  for (let d = inizio; d <= fine; d = M.piuGiorni(d, 7)) settimane.push(Array.from({ length: 7 }, (_, i) => M.piuGiorni(d, i)));
  const giorno = (d) => {
    const fs = M.fasce(sede, d), chiusa = !fs.length || (sede.operativo && sede.operativo[d] && sede.operativo[d].stato === 'chiusa');
    const fuori = d < primo || d > ultimo, passato = d < oggi;
    const ev = (sede.eventi || []).filter(e => e.data === d);
    const voci = chiusa ? [] : fs.map(f => {
      const n = pren.filter(b => b.data === d && b.ora >= f.da && b.ora < f.a).reduce((t, b) => t + (b.piloti || 0), 0);
      return h('span', { class: 'cm-voce', title: (f.nome || nomeFascia(f.da)) + ' ' + f.da + '–' + f.a + ' · ' + n + ' piloti' }, h('span', { class: 'cm-nome' }, f.nome || nomeFascia(f.da)),
        h('span', { class: 'cm-n', 'aria-label': n + ' piloti' }, icona(ICONE.clienti, 13), String(n)));
    });
    return h('button', { type: 'button', class: 'cm-g' + (chiusa ? ' chiuso' : '') + (fuori ? ' fuori' : '') + (passato ? ' passato' : ''), 'data-giorno': d,
      'aria-label': M.dataLunga(d) + (chiusa ? ', chiuso' : ''), onClick: () => apri(d) },
      h('span', { class: 'cm-num' + (d === oggi ? ' oggi' : '') }, String(Number(d.slice(8)))),
      chiusa ? h('span', { class: 'cm-chiuso' }, icona(ICONE.lucchetto, 13), 'Chiuso') : null,
      voci, ev.map(e => h('span', { class: 'cm-voce cm-ev' }, h('span', { class: 'cm-nome' }, e.tipo + ' · ' + e.nome))));
  };
  const nc = nuovaChiusura;
  const salvaChiusura = async () => {
    if (!nc.dal || !nc.al || nc.al < nc.dal || nc.dal < oggi || !nc.motivo.trim()) { nc.errore = 'Scegli le date (da oggi in poi, «al» non prima di «dal») e scrivi il motivo.'; c.ridisegna(); return; }
    const giorni = []; for (let d = nc.dal; d <= nc.al; d = M.piuGiorni(d, 1)) giorni.push(d);
    if (giorni.length > 366) { nc.errore = 'Al massimo un anno alla volta.'; c.ridisegna(); return; }
    const prese = sede.prenotazioni.filter(b => giorni.includes(b.data) && contaPren(b) && b.stato !== 'Completata').length;
    const r = await conferma({ titolo: 'Chiudere la pista dal ' + M.dataBreve(nc.dal) + ' al ' + M.dataBreve(nc.al) + '?', etichetta: 'Chiudi il periodo', azione: 'togliere ' + giorni.length + (giorni.length === 1 ? ' giorno' : ' giorni') + ' dalla vendita',
      perimetro: sede.nome + ' · ' + M.dataLunga(nc.dal) + ' – ' + M.dataLunga(nc.al),
      conseguenze: [prese ? prese + ' prenotazioni già prese restano valide e vanno in «Da gestire»: nessun annullamento automatico' : 'nessuna prenotazione già presa in quei giorni', 'la pagina pubblica mostra i giorni come chiusi'], responsabilita: 'personale del circuito' });
    if (!r) return;
    c.F.scriviSede(c.pid, s => { const l = s.cfg.orari.chiusure = s.cfg.orari.chiusure || []; s.cfg.orari.motivi = s.cfg.orari.motivi || {};
      for (const d of giorni) { if (!l.includes(d)) l.push(d); s.cfg.orari.motivi[d] = nc.motivo.trim(); } });
    agisci(c, 'calendario', 'calendario.configura', sede.nome + ' · ' + M.dataBreve(nc.dal) + '–' + M.dataBreve(nc.al) + ' · ' + nc.motivo.trim(), 'Periodo di chiusura registrato'); nuovaChiusura = null; c.ridisegna();
  };
  return h('div', { class: 'colonna cal-mese-vista' },
    testata(c, 'calendario', 'Calendario', MESI[mm - 1] + ' ' + anno),
    h('div', { class: 'cm-barra' },
      h('button', { class: 'btn', onClick: () => { mese = oggi.slice(0, 7); c.ridisegna(); } }, 'Oggi'),
      h('div', { class: 'cm-sel', role: 'group', 'aria-label': 'Mese' },
        h('button', { class: 'btn-testo', 'aria-label': 'Mese precedente', onClick: () => cambiaMese(-1) }, '‹'), h('b', { class: 'cm-mese' }, MESI[mm - 1] + ' ' + anno),
        h('button', { class: 'btn-testo', 'aria-label': 'Mese successivo', onClick: () => cambiaMese(1) }, '›')),
      servizi.length ? h('div', { class: 'cm-sel', role: 'group', 'aria-label': 'Servizio' },
        h('button', { class: 'btn-testo', 'aria-label': 'Servizio precedente', onClick: () => cambiaSv(-1) }, '‹'), h('b', null, sv ? sv.nome : 'Tutti i servizi'),
        h('button', { class: 'btn-testo', 'aria-label': 'Servizio successivo', onClick: () => cambiaSv(1) }, '›')) : null,
      h('span', { class: 'cm-spazio' }),
      h('span', { class: 'cm-tot' }, h('span', null, 'Piloti: ', h('b', null, String(piloti))), h('span', null, 'Prenotazioni: ', h('b', null, String(delMese.length)))),
      puo ? h('button', { class: 'btn pieno', id: 'cm-chiusura', onClick: () => { nuovaChiusura = { dal: M.piuGiorni(oggi, 1), al: M.piuGiorni(oggi, 1), motivo: '' }; c.ridisegna(); } }, 'Aggiungi periodo di chiusura') : null,
      puo ? h('button', { class: 'btn', id: 'cm-crea', onClick: () => { nuovoEvento = { tipo: 'Gara', nome: '', data: M.piuGiorni(oggi, 7), da: '09:00', a: '18:00', riservata: true }; scheda = 'speciali'; c.ridisegna(); } }, 'Crea evento o gara') : null),
    nc ? h('div', { class: 'riga blocco-nuovo' },
      h('div', { class: 'campo compatto' }, h('label', { for: 'cm-dal' }, 'Dal'), h('input', { id: 'cm-dal', type: 'date', min: oggi, value: nc.dal, onChange: e => { nc.dal = e.target.value; if (nc.al < nc.dal) nc.al = nc.dal; c.ridisegna(); } })),
      h('div', { class: 'campo compatto' }, h('label', { for: 'cm-al' }, 'Al'), h('input', { id: 'cm-al', type: 'date', min: nc.dal || oggi, value: nc.al, onChange: e => { nc.al = e.target.value; } })),
      h('div', { class: 'campo compatto', stile: 'flex:1;min-width:180px' }, h('label', { for: 'cm-mot' }, 'Motivo'), h('input', { id: 'cm-mot', value: nc.motivo, onInput: e => { nc.motivo = e.target.value; } })),
      h('button', { class: 'btn pieno', onClick: salvaChiusura }, 'Chiudi il periodo'), h('button', { class: 'btn', onClick: () => { nuovaChiusura = null; c.ridisegna(); } }, 'Annulla'),
      nc.errore ? h('p', { class: 'avviso', role: 'alert', stile: 'flex-basis:100%' }, nc.errore) : null) : null,
    h('div', { class: 'cal-mese', role: 'grid', 'aria-label': 'Calendario di ' + MESI[mm - 1] + ' ' + anno },
      ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(g => h('div', { class: 'cm-tg', role: 'columnheader' }, g)),
      settimane.flat().map(giorno)),
    h('p', { class: 'piccolo' }, 'Tocca un giorno per aprire turni e posti. Una chiusura non annulla le prenotazioni già prese: restano valide e compaiono in Pista › Da gestire.'));
}
