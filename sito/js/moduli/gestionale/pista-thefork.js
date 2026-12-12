// KeiPaddock Manager · «La tua pista» con le schermate di TheFork Manager (Salvo 12/12/2026).
// Servizi: panoramica con date, giorni e orari + «Crea un servizio» in 5 passi · Le mie foto · Profilo della pista · Esperienze ed eventi.
// Scrive negli stessi dati della sede: servizi (periodo, orari, maxOnline, riservaCassa), portale.galleria, portale.profilo, portale.esperienze, cfg.orari.chiusure.
// Il server verifica periodo, orari e massimo online (keipaddock._calendario_servizio), come il motore del browser.
import { h, icona } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import * as A from '../../core/accesso.js';
import * as I from '../../core/immagini.js';

const GIORNI = [[1, 'lunedì'], [2, 'martedì'], [3, 'mercoledì'], [4, 'giovedì'], [5, 'venerdì'], [6, 'sabato'], [0, 'domenica']];
const CORTI = { 1: 'lun', 2: 'mar', 3: 'mer', 4: 'gio', 5: 'ven', 6: 'sab', 0: 'dom' };
const num = (x) => { const t = String(x ?? '').trim().replace(',', '.'); if (t === '') return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
const eur = (v) => v == null ? null : (Number.isInteger(v) ? String(v) : Number(v).toFixed(2).replace('.', ',')) + ' €';
const testoNum = (v) => v == null ? '' : String(v).replace('.', ',');
const dataIt = (s) => s ? s.split('-').reverse().join('/') : '';
const meno = (hhmm, m) => M.hhmm(Math.max(0, M.min(hhmm) - m));
const nid = (s, p) => s.id + '-' + p + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
export const st = { wiz: null, menu: null, chiusura: null, terminati: false, foto: { carico: 0, descr: null, menu: null, errore: '' }, prof: null, esp: null };

// ---------- piccoli componenti
const campo = (et, input, nota) => h('label', { class: 'tf-campo' }, h('span', null, et), input, nota ? h('small', null, nota) : null);
const inp = (obj, k, opz = {}) => h('input', { type: opz.tipo || 'text', inputmode: opz.im || null, value: obj[k] ?? '', placeholder: opz.ph || null, 'data-tf': opz.id || k, 'aria-label': opz.aria || null,
  class: 'tf-input', stile: opz.w ? 'max-width:' + opz.w + 'px' : null, onInput: e => { obj[k] = e.target.value; } });
function interruttore(on, etichetta, onClick, id) {
  return h('button', { type: 'button', role: 'switch', id: id || null, 'aria-checked': String(!!on), 'aria-label': etichetta, class: 'tf-switch' + (on ? ' on' : ''), onClick }, h('span', { 'aria-hidden': 'true' }));
}
const btn = (t, onClick, opz = {}) => h('button', { type: 'button', class: 'tf-btn' + (opz.pieno ? ' pieno' : '') + (opz.link ? ' link' : ''), id: opz.id || null, disabled: opz.disabled ? true : null, onClick, ...(opz.attr || {}) }, t);
const SVG = (d, s = 20) => icona(d, s);
const ICO = { matita: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4', info: 'M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', kart: 'M5 17a2 2 0 1 0 0 .1M19 17a2 2 0 1 0 0 .1M3 15l3-5h9l4 5M8 10V7h4',
  mondo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', posti: 'M7 21v-6h10v6M5 10h14v5H5zM8 10V5h8v5', foto: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  ok: 'M5 12l4 4 10-10', stella: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', punti: 'M12 6h.01M12 12h.01M12 18h.01', festa: 'M4 20l4-12 8 8zM14 4l1 2M19 9l-2 1M18 3l-1 3' };

// =====================================================================================================
// SERVIZI · Panoramica (come «Panoramica dei servizi» di TheFork)
// =====================================================================================================
const vendibili = (sede) => sede.servizi.filter(v => !v.archiviato && v.stato !== 'Archiviato');
const online = (v) => v.online !== false && (v.stato === 'Pubblicato' || v.stato === 'In revisione KeiPRO');
const mezzoDi = (sede, v) => sede.modelli.find(m => (m.servizi || []).includes(v.id) && !m.archiviato);
const aperti = (sede) => GIORNI.map(([g]) => g).filter(g => !((sede.cfg.orari || {}).chiusura || []).includes(g));
const fasceBase = (sede) => ((sede.cfg.orari || {}).fasce || []).filter(f => !f.giorni);
const terminato = (v, oggi) => !!(v.periodo && v.periodo.al && v.periodo.al < oggi);
function giorniDi(sede, v) {
  if (A.eAccesso(v)) return [...new Set((v.fasce || []).flatMap(f => f.giorni || []))];
  if (v.orari && typeof v.orari === 'object') return Object.keys(v.orari).map(Number);
  return aperti(sede);
}
function orariDi(sede, v) {
  if (A.eAccesso(v)) return (v.fasce || []).map(f => [f.nome + ' ' + f.inizio + ' - ' + f.fine, null]);
  if (v.orari && typeof v.orari === 'object') {
    const l = Object.values(v.orari), uguali = l.every(o => o.da === l[0].da && o.a === l[0].a && (o.ultimo || '') === (l[0].ultimo || ''));
    if (!l.length) return [['—', null]];
    if (uguali) return [[l[0].da + ' - ' + l[0].a, l[0].ultimo ? 'Ultima partenza: ' + l[0].ultimo : null]];
    return [['Orari diversi per giorno', null]];
  }
  const f = fasceBase(sede);
  return f.length ? [[f.map(x => x.da + ' - ' + x.a).join(', '), 'Orari della pista']] : [['Orari della pista da impostare', null]];
}
function prossimaChiusura(sede, v, oggi) {
  const ch = [...((sede.cfg.orari || {}).chiusure || [])].filter(d => d >= oggi).sort();
  const g = new Set(giorniDi(sede, v));
  return ch.find(d => (!v.periodo || ((!v.periodo.dal || d >= v.periodo.dal) && (!v.periodo.al || d <= v.periodo.al))) && g.has(M.giornoSett(d)));
}
const nomeServizio = (sede, v) => A.eAccesso(v) ? (v.nome || 'Pista per chi ha il suo kart') : ((mezzoDi(sede, v) || {}).nome || v.nome.replace(/ · \d+ minuti$/, ''));

export function serviziPanel(c, sede, puo, U) {
  const oggi = c.F.oggi(), tutti = vendibili(sede);
  if (st.wiz) return wizard(c, sede, U);
  if (U.st.aperto && U.st.b && U.st.b.tipo === 'accesso') return h('section', { class: 'tf', 'data-facile': 'servizi' }, U.formAccesso(c, sede, U.st.aperto === 'sv-nuovo' ? null : sede.servizi.find(v => v.id === U.st.aperto)));
  const lista = tutti.filter(v => st.terminati || !terminato(v, oggi));
  const ch = [...((sede.cfg.orari || {}).chiusure || [])].filter(d => d >= oggi).sort();
  const riga = (v) => {
    const on = online(v), pc = prossimaChiusura(sede, v, oggi), gg = giorniDi(sede, v);
    const toggle = () => { c.F.scriviSede(c.pid, s => { const x = s.servizi.find(y => y.id === v.id); if (on) x.online = false; else { x.online = true; x.stato = 'Pubblicato'; x.giaPubblicato = true; } });
      U.fatto(c, on ? '«' + nomeServizio(sede, v) + '» spento: i piloti non lo vedono più' : '«' + nomeServizio(sede, v) + '» online: i piloti lo vedono e prenotano'); };
    const apriMenu = st.menu === v.id;
    return h('div', { class: 'tf-riga', role: 'row', 'data-sv': v.id },
      h('div', { role: 'cell', class: 'tf-nome' }, h('b', null, nomeServizio(sede, v)), h('small', null, A.eAccesso(v) ? 'con il proprio kart' : (v.durata ? v.durata + ' minuti a turno' : ''))),
      h('div', { role: 'cell' }, h('span', null, v.periodo && (v.periodo.dal || v.periodo.al) ? dataIt(v.periodo.dal) + ' - ' + dataIt(v.periodo.al) : 'Sempre'),
        pc ? h('small', null, 'Prossima chiusura: ' + M.dataLunga(pc).replace(/ \d{4}$/, '')) : null),
      h('div', { role: 'cell' }, GIORNI.filter(([g]) => gg.includes(g)).map(([g]) => CORTI[g]).join(', ') || '—'),
      h('div', { role: 'cell' }, ...orariDi(sede, v).map(([t, s]) => h('span', { class: 'tf-orari' }, t, s ? h('small', null, s) : null))),
      h('div', { role: 'cell', class: 'tf-on' }, puo ? interruttore(on, 'Online: ' + nomeServizio(sede, v), toggle, 'tf-on-' + v.id) : (on ? 'Online' : 'Spento'), h('small', null, on ? 'Online' : 'Spento')),
      h('div', { role: 'cell', class: 'tf-azioni' }, puo ? h('button', { type: 'button', class: 'tf-punti', 'aria-label': 'Azioni per ' + nomeServizio(sede, v), 'aria-expanded': String(apriMenu), 'data-menu-sv': v.id,
        onClick: () => { st.menu = apriMenu ? null : v.id; c.ridisegna(); } }, SVG(ICO.punti)) : null,
        apriMenu ? h('div', { class: 'tf-menu', role: 'menu' },
          h('button', { role: 'menuitem', 'data-modifica': v.id, onClick: () => { st.menu = null; if (A.eAccesso(v)) { U.st.aperto = v.id; U.st.b = U.bozzaAccesso(sede, v); c.ridisegna(); } else apriWizard(c, sede, v, 5); } }, 'Modifica'),
          A.eAccesso(v) ? null : h('button', { role: 'menuitem', 'data-duplica': v.id, onClick: () => { st.menu = null; apriWizard(c, sede, v, 1, true); } }, 'Duplica'),
          h('button', { role: 'menuitem', 'data-archivia': v.id, onClick: () => { st.menu = null;
            c.F.scriviSede(c.pid, s => { const x = s.servizi.find(y => y.id === v.id); x.online = false; x.stato = 'Archiviato'; x.archiviato = true; });
            U.fatto(c, '«' + nomeServizio(sede, v) + '» archiviato: non si vende più'); } }, 'Archivia')) : null));
  };
  return h('section', { class: 'tf', 'data-facile': 'servizi' },
    h('h2', { class: 'tf-tit' }, 'Panoramica dei servizi'),
    h('p', { class: 'tf-sotto' }, 'Quello che i piloti prenotano su KeiPaddock: kart a noleggio e pista per chi ha il suo kart. Ogni servizio ha i suoi giorni e i suoi orari.'),
    puo ? h('div', { class: 'tf-barra' },
      btn('Crea nuovo servizio', () => { st.scegli = true; c.ridisegna(); }, { pieno: true, id: 'tf-crea' }),
      btn('Crea un periodo di chiusura', () => { st.chiusura = { dal: oggi, al: oggi }; c.ridisegna(); }, { id: 'tf-chiusura' })) : null,
    st.scegli ? scegliTipo(c, sede, U) : null,
    st.chiusura ? formChiusura(c, sede, U) : null,
    h('label', { class: 'tf-terminati' }, interruttore(st.terminati, 'Includi servizi terminati', () => { st.terminati = !st.terminati; c.ridisegna(); }, 'tf-terminati'), h('span', null, 'Includi servizi terminati')),
    lista.length ? h('div', { class: 'tf-tabella', role: 'table', 'aria-label': 'Servizi' },
      h('div', { class: 'tf-riga tf-testa', role: 'row' }, ...['Nome', 'Date di inizio/fine', 'Giorni della settimana', 'Orari', 'Online', ''].map(t => h('div', { role: 'columnheader' }, t))),
      ...lista.map(riga)) : h('p', { class: 'tf-vuoto' }, 'Non vendi ancora niente. Tocca «Crea nuovo servizio».'),
    ch.length ? h('div', { class: 'tf-chiusure' }, h('b', null, 'Periodi di chiusura'),
      h('div', { class: 'tf-chips' }, ...raggruppa(ch).map(([a, b]) => h('span', { class: 'tf-chip', 'data-chiusura': a }, a === b ? dataIt(a) : dataIt(a) + ' - ' + dataIt(b),
        puo ? h('button', { type: 'button', 'aria-label': 'Togli la chiusura', onClick: () => { c.F.scriviSede(c.pid, s => { s.cfg.orari.chiusure = (s.cfg.orari.chiusure || []).filter(d => d < a || d > b); }); U.fatto(c, 'Chiusura tolta: in quei giorni la pista torna aperta'); } }, '×') : null)))) : null);
}
function raggruppa(date) {   // date ordinate → intervalli consecutivi
  const out = [];
  for (const d of date) { const u = out[out.length - 1]; if (u && M.piuGiorni(u[1], 1) === d) u[1] = d; else out.push([d, d]); }
  return out;
}
function scegliTipo(c, sede, U) {
  const haAccesso = sede.servizi.some(v => A.eAccesso(v) && !v.archiviato && v.stato !== 'Archiviato');
  const tessera = (k, t, d, onClick) => h('button', { type: 'button', class: 'tf-tessera', 'data-tipo': k, onClick }, h('span', { class: 'tf-ico' }, SVG(k === 'proprio' ? ICO.posti : ICO.kart, 24)), h('span', null, h('b', null, t), h('small', null, d)));
  return h('div', { class: 'tf-velo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Crea un servizio' }, h('div', { class: 'tf-dialogo' },
    h('div', { class: 'tf-dial-testa' }, h('b', null, 'Crea un servizio'), h('button', { type: 'button', 'aria-label': 'Chiudi', class: 'tf-x', onClick: () => { st.scegli = false; c.ridisegna(); } }, '×')),
    tessera('noleggio', 'Kart a noleggio', 'Turni con i kart della pista: prenotabile su KeiPaddock e alla cassa', () => { st.scegli = false; apriWizard(c, sede, null, 1); }),
    haAccesso ? null : tessera('proprio', 'Pista per chi ha il suo kart', 'Giornata o mezza giornata di prove libere', () => { st.scegli = false; U.st.aperto = 'sv-nuovo'; U.st.b = U.bozzaAccesso(sede, null); c.ridisegna(); }),
    h('div', { class: 'tf-dial-piede' }, btn('Annulla', () => { st.scegli = false; c.ridisegna(); }, { link: true }))));
}
function formChiusura(c, sede, U) {
  const b = st.chiusura;
  const salva = () => {
    if (!b.dal || !b.al) { b.errore = 'Scegli le date'; return c.ridisegna(); }
    if (b.al < b.dal) { b.errore = 'La fine viene prima dell’inizio'; return c.ridisegna(); }
    const n = M.giorniTra(b.dal, b.al); if (n > 366) { b.errore = 'Al massimo un anno alla volta'; return c.ridisegna(); }
    const date = Array.from({ length: n + 1 }, (_, i) => M.piuGiorni(b.dal, i));
    c.F.scriviSede(c.pid, s => { s.cfg.orari.chiusure = [...new Set([...(s.cfg.orari.chiusure || []), ...date])].sort(); });
    st.chiusura = null; U.fatto(c, 'Chiusura salvata: in quei giorni non si prenota');
  };
  return h('div', { class: 'tf-velo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Crea un periodo di chiusura' }, h('div', { class: 'tf-dialogo' },
    h('div', { class: 'tf-dial-testa' }, h('b', null, 'Crea un periodo di chiusura'), h('button', { type: 'button', 'aria-label': 'Chiudi', class: 'tf-x', onClick: () => { st.chiusura = null; c.ridisegna(); } }, '×')),
    h('p', { class: 'tf-sotto' }, 'Ferie, lavori, gare private: nei giorni chiusi la pista non si prenota, né online né alla cassa. Le prenotazioni già fatte restano: le gestisci tu.'),
    b.errore ? h('p', { class: 'avviso', role: 'alert' }, b.errore) : null,
    h('div', { class: 'tf-righe' }, campo('Dal', inp(b, 'dal', { tipo: 'date', id: 'ch-dal', w: 200 })), campo('Al', inp(b, 'al', { tipo: 'date', id: 'ch-al', w: 200 }))),
    h('div', { class: 'tf-dial-piede' }, btn('Annulla', () => { st.chiusura = null; c.ridisegna(); }, { link: true }), btn('Salva la chiusura', salva, { pieno: true, id: 'ch-salva' }))));
}

// =====================================================================================================
// SERVIZI · «Crea un servizio» in 5 passi
// =====================================================================================================
const PASSI = [['dettagli', 'Dettagli servizio'], ['kart', 'Kart e turni'], ['online', 'Prenotazioni online'], ['disponibilita', 'Disponibilità'], ['rivedi', 'Rivedi e pubblica']];
function apriWizard(c, sede, v, passo, duplica) {
  const mz = v && mezzoDi(sede, v), f = fasceBase(sede), da = (f[0] || {}).da || '09:00', a = (f[f.length - 1] || {}).a || '19:00', dur = v ? v.durata || 10 : 10;
  const giorni = {};
  for (const [g] of GIORNI) {
    const o = v && v.orari && v.orari[String(g)];
    giorni[g] = o ? { on: true, da: o.da, a: o.a, ultimo: o.ultimo || meno(o.a, dur) } : { on: v && v.orari ? false : aperti(sede).includes(g), da, a, ultimo: meno(a, dur + 5) };
  }
  const cap = v ? v.capacita || (mz ? mz.flotta : '') : '';
  st.wiz = { passo: passo || 1, id: v && !duplica ? v.id : null, visti: v ? 5 : 1, b: {
    nome: mz ? mz.nome : v ? v.nome.replace(/ · \d+ minuti$/, '') : '', sempre: !(v && v.periodo), dal: v && v.periodo ? v.periodo.dal || '' : '', al: v && v.periodo ? v.periodo.al || '' : '',
    personalizzati: !!(v && v.orari), giorni, tutti: { da, a, ultimo: meno(a, dur + 5) },
    durata: String(dur), intervallo: String(v ? v.intervallo ?? 5 : 5), quanti: String(mz ? mz.flotta : cap), eta: mz && mz.eta ? String(mz.eta) : '', altezza: mz && mz.altezza ? String(mz.altezza) : '',
    pacchetti: v && (v.varianti || []).length ? v.varianti.map(x => ({ id: duplica ? null : x.id, turni: String(x.turni || 1), euro: x.prezzo && x.prezzo.modo === 'importo' ? testoNum(x.prezzo.euro) : '' })) : [{ turni: '1', euro: '' }],
    online: v ? online(v) : true, maxOnline: String(v && v.maxOnline ? v.maxOnline : ''), totale: String(cap), perOnline: String(cap !== '' ? Math.max(0, Number(cap) - (v ? v.riservaCassa || 0 : 0)) : ''),
  } };
  c.ridisegna();
}
function predefiniti(b) { if (String(b.totale).trim() === '') b.totale = String(b.quanti || ''); if (String(b.perOnline).trim() === '') b.perOnline = String(b.totale || ''); }
function controllaPasso(sede, b, n) {
  if (n >= 2) predefiniti(b);
  if (n === 1) {
    if (!String(b.nome).trim()) return 'Scrivi il nome del servizio (es. Kart SODI 390 o Turni serali).';
    if (!b.sempre && (!b.dal || !b.al)) return 'Scegli le date del periodo, o scegli «Sempre».';
    if (!b.sempre && b.al < b.dal) return 'La fine del periodo viene prima dell’inizio.';
    if (b.personalizzati) {
      const on = GIORNI.filter(([g]) => b.giorni[g].on);
      if (!on.length) return 'Accendi almeno un giorno.';
      for (const [g, t] of on) { const o = b.giorni[g];
        if (!(o.da < o.a)) return 'Di ' + t + ' l’orario di chiusura viene prima dell’apertura.';
        if (o.ultimo && (o.ultimo < o.da || o.ultimo > o.a)) return 'Di ' + t + ' l’ultima partenza deve stare dentro l’orario.'; }
    }
  }
  if (n === 2) {
    const durata = num(b.durata), quanti = num(b.quanti), pk = b.pacchetti.map(p => ({ n: Math.round(num(p.turni) || 0), e: num(p.euro) }));
    if (!(durata > 0)) return 'Scrivi quanti minuti dura un turno.';
    if (!(num(b.intervallo) >= 0)) return 'Scrivi i minuti di pausa tra un turno e l’altro (0 se nessuna).';
    if (!(quanti > 0)) return 'Scrivi quanti kart hai.';
    if (pk.some(p => !(p.n > 0))) return 'In ogni prezzo scrivi per quanti turni vale (1, 2, 3…).';
    if (pk.some(p => !(p.e > 0))) return 'Manca un prezzo: scrivilo o togli quella riga.';
    if (new Set(pk.map(p => p.n)).size !== pk.length) return 'Due prezzi per lo stesso numero di turni: tienine uno.';
  }
  if (n === 3 && b.online && b.maxOnline !== '' && !(num(b.maxOnline) >= 1)) return 'Scrivi quanti piloti al massimo in una prenotazione online (o lascia vuoto).';
  if (n === 4) {
    const tot = num(b.totale), on = num(b.perOnline);
    if (!(tot > 0)) return 'Scrivi quanti piloti al massimo in un turno.';
    if (!(on >= 0) || on > tot) return 'I posti online non possono essere più del totale.';
  }
  return '';
}
function salvaWizard(c, sede, U, pubblica) {
  const w = st.wiz, b = w.b;
  for (const n of [1, 2, 4]) { const e = controllaPasso(sede, b, n); if (e) { w.errore = e; w.passo = n; return c.ridisegna(); } }
  const e3 = controllaPasso(sede, b, 3); if (e3) { w.errore = e3; w.passo = 3; return c.ridisegna(); }
  const nome = b.nome.trim(), durata = num(b.durata), quanti = num(b.quanti), tot = num(b.totale), perOn = num(b.perOnline);
  const pk = b.pacchetti.map(p => ({ id: p.id, n: Math.round(num(p.turni)), e: num(p.euro) })).sort((x, y) => x.n - y.n);
  c.F.scriviSede(c.pid, s => {
    const pista = s.risorse.find(r => /pista|tracciato/i.test(r.nome || '')) || s.risorse[0];
    let v = w.id && s.servizi.find(x => x.id === w.id), t = v && M.tipologia(s, v.tipologia), m = v && s.modelli.find(x => (x.servizi || []).includes(v.id) && !x.archiviato);
    if (!t) { t = { id: nid(s, 't'), nome, categoria: 'Kart', risorsa: pista.id, classe: 'tp-' + Date.now() }; s.tipologie.push(t); }
    if (!v) { v = { id: nid(s, 'sv'), tipologia: t.id, risorsa: t.risorsa || pista.id, tipoRisorsa: 'Unità singola', stato: 'Pubblicato', giaPubblicato: true, varianti: [] }; s.servizi.push(v); }
    const vecchie = v.varianti || [];
    Object.assign(v, { nome: nome + ' · ' + durata + ' minuti', durata, intervallo: Math.round(num(b.intervallo) || 0),
      capacita: Math.min(tot, (M.risorsa(s, v.risorsa) || pista).limite || tot), riservaCassa: Math.max(0, tot - perOn),
      online: !!(pubblica && b.online), stato: 'Pubblicato', giaPubblicato: true,
      varianti: pk.map(p => { const o = vecchie.find(z => z.id === p.id) || {}; return { ...o, id: p.id || 'v' + p.n, nome: p.n === 1 ? '1 turno' : p.n + ' turni', turni: p.n, prezzo: { modo: 'importo', euro: p.e } }; }) });
    if (b.sempre) delete v.periodo; else v.periodo = { dal: b.dal, al: b.al };
    if (b.personalizzati) v.orari = Object.fromEntries(GIORNI.filter(([g]) => b.giorni[g].on).map(([g]) => [String(g), { da: b.giorni[g].da, a: b.giorni[g].a, ultimo: b.giorni[g].ultimo || b.giorni[g].a }])); else delete v.orari;
    if (b.online && num(b.maxOnline) >= 1) v.maxOnline = Math.round(num(b.maxOnline)); else delete v.maxOnline;
    if (!m) { m = { id: nid(s, 'mz'), nome, marca: '', modello: '', tipologia: t.id, servizi: [v.id], attivo: true, immagini: [], etichette: [], requisiti: '', video: '', motore: '', potenza: '', esperienza: 'Principiante', fuoriServizio: 0,
      descrizione: { it: '', en: { stato: 'automatica', testo: '', nota: '' } }, sicurezza: { it: '', en: { stato: 'da validare', testo: '', nota: '' } }, visibilita: { stato: 'Pubblicato', canali: ['portale'], pubblica: true, operatori: false, gestionale: true }, nuovoInSessione: true }; s.modelli.push(m); }
    const cc = (nome.match(/(\d{2,3})/) || [])[1];
    Object.assign(m, { nome, flotta: quanti, eta: num(b.eta) || null, altezza: num(b.altezza) || null, cilindrata: cc ? Number(cc) : m.cilindrata || null });
    if (!(m.servizi || []).includes(v.id)) m.servizi = [...(m.servizi || []), v.id];
  });
  st.wiz = null;
  U.fatto(c, pubblica ? (b.online ? '«' + nome + '» pubblicato: i piloti lo vedono e prenotano' : '«' + nome + '» salvato: si prenota solo alla cassa') : '«' + nome + '» salvato: lo finisci quando vuoi, intanto non è online');
}
function wizard(c, sede, U) {
  const w = st.wiz, b = w.b, n = w.passo;
  const vai = (k) => { const e = k > n ? controllaPasso(sede, b, n) : ''; if (e) { w.errore = e; return c.ridisegna(); } w.errore = ''; w.passo = k; w.visti = Math.max(w.visti, k); c.ridisegna(); document.querySelector('.tf-wiz-corpo')?.scrollIntoView({ block: 'start' }); };
  const corpo = [null, passoDettagli, passoKart, passoOnline, passoDisp, passoRivedi][n](c, sede, b, vai);
  return h('section', { class: 'tf tf-wiz', 'data-facile': 'servizi', 'data-wiz': PASSI[n - 1][0] },
    h('div', { class: 'tf-wiz-testa' }, h('b', null, w.id ? 'Modifica il servizio' : 'Crea un servizio'), h('button', { type: 'button', class: 'tf-x', 'aria-label': 'Chiudi senza salvare', onClick: () => { st.wiz = null; c.ridisegna(); } }, '×')),
    h('div', { class: 'tf-wiz-griglia' },
      h('ol', { class: 'tf-passi', 'aria-label': 'Passi' }, ...PASSI.map(([k, t], i) => h('li', { class: (i + 1 === n ? 'ora' : i + 1 < w.visti || i + 1 < n ? 'fatto' : '') },
        h('button', { type: 'button', 'data-passo': k, disabled: i + 1 > w.visti ? true : null, 'aria-current': i + 1 === n ? 'step' : null, onClick: () => vai(i + 1) },
          h('span', { class: 'tf-pallino' }, i + 1 < n || (i + 1 <= w.visti && i + 1 !== n) ? SVG(ICO.ok, 16) : String(i + 1)), h('span', null, t))))),
      h('div', { class: 'tf-wiz-corpo' }, w.errore ? h('p', { class: 'avviso', role: 'alert' }, w.errore) : null, corpo)),
    h('div', { class: 'tf-wiz-piede' },
      btn('Salva e continua in seguito', () => salvaWizard(c, sede, U, false), { link: true, id: 'tf-salva-dopo' }),
      h('div', { class: 'tf-wiz-bott' }, btn('Indietro', () => vai(n - 1), { disabled: n === 1, id: 'tf-indietro' }),
        n < 5 ? btn('Avanti', () => vai(n + 1), { pieno: true, id: 'tf-avanti' }) : btn('Pubblica', () => salvaWizard(c, sede, U, true), { pieno: true, id: 'tf-pubblica' }))));
}
function passoDettagli(c, sede, b) {
  const tab = (k, t) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(b.sempre === k), class: 'tf-tab', 'data-sempre': String(k), onClick: () => { b.sempre = k; c.ridisegna(); } }, t);
  const ora = (o, k, id) => h('input', { type: 'time', class: 'tf-input tf-ora', value: o[k] || '', 'data-tf': id, 'aria-label': id, onInput: e => { o[k] = e.target.value; } });
  return h('div', { class: 'tf-pass' },
    h('h3', null, 'Crea un servizio sempre attivo oppure indica i giorni e gli orari'),
    campo('Nome servizio', inp(b, 'nome', { ph: 'es. Kart SODI 390, Turni serali, Kart bambini', id: 'nome' })),
    h('div', null, h('b', { class: 'tf-et' }, 'Disponibilità servizio'),
      h('div', { class: 'tf-tabs', role: 'tablist' }, tab(true, 'Sempre'), tab(false, 'Per un periodo specifico')),
      b.sempre ? null : h('div', { class: 'tf-righe' }, campo('Dal', inp(b, 'dal', { tipo: 'date', id: 'dal', w: 200 })), campo('Al', inp(b, 'al', { tipo: 'date', id: 'al', w: 200 })))),
    h('div', null, h('b', { class: 'tf-et' }, 'Giorni della settimana'),
      h('label', { class: 'tf-check' }, h('input', { type: 'checkbox', 'data-tf': 'personalizzati', checked: b.personalizzati ? true : null, onChange: e => { b.personalizzati = e.target.checked; c.ridisegna(); } }),
        'Orari diversi da quelli della pista'),
      !b.personalizzati ? h('p', { class: 'tf-nota' }, 'Segue i giorni e gli orari di apertura della pista: ' + (GIORNI.filter(([g]) => aperti(sede).includes(g)).map(([g]) => CORTI[g]).join(', ') || 'nessun giorno') + ' · ' + (fasceBase(sede).map(f => f.da + '-' + f.a).join(', ') || 'orari da impostare') + '.')
        : h('div', { class: 'tf-giorni', role: 'table' },
          h('div', { class: 'tf-g-testa', role: 'row' }, h('span', null, ''), h('span', null, 'Orari di apertura servizio'), h('span', null, 'Ultima partenza')),
          h('div', { class: 'tf-g-riga tf-g-tutti', role: 'row' }, h('span', null, 'Applica lo stesso valore per tutti i giorni:'),
            h('span', { class: 'tf-g-ore' }, ora(b.tutti, 'da', 'tutti-da'), '-', ora(b.tutti, 'a', 'tutti-a')), h('span', null, ora(b.tutti, 'ultimo', 'tutti-ultimo'),
              btn('Applica', () => { for (const [g] of GIORNI) Object.assign(b.giorni[g], { da: b.tutti.da, a: b.tutti.a, ultimo: b.tutti.ultimo }); c.ridisegna(); }, { id: 'tf-applica' }))),
          ...GIORNI.map(([g, t]) => { const o = b.giorni[g];
            return h('div', { class: 'tf-g-riga' + (o.on ? '' : ' spento'), role: 'row', 'data-giorno': g },
              h('span', { class: 'tf-g-nome' }, interruttore(o.on, t, () => { o.on = !o.on; c.ridisegna(); }, 'tf-g-' + g), t),
              h('span', { class: 'tf-g-ore' }, ora(o, 'da', 'da-' + g), '-', ora(o, 'a', 'a-' + g)), h('span', null, ora(o, 'ultimo', 'ultimo-' + g))); }))));
}
function passoKart(c, sede, b) {
  const prezzi = b.pacchetti.map((p, i) => h('div', { class: 'tf-righe' },
    campo(i ? 'Turni' : 'Quanti turni', inp(p, 'turni', { im: 'numeric', id: 'turni-' + i, w: 110 })),
    campo('Prezzo a pilota (€)', inp(p, 'euro', { im: 'decimal', id: 'euro-' + i, w: 180, ph: 'es. 20' })),
    b.pacchetti.length > 1 ? btn('Togli', () => { b.pacchetti.splice(i, 1); c.ridisegna(); }, { attr: { 'aria-label': 'Togli questo prezzo' } }) : null));
  return h('div', { class: 'tf-pass' },
    h('h3', null, 'Organizza i turni'),
    h('div', { class: 'tf-riquadro' },
      h('div', { class: 'tf-righe' }, campo('Che kart è?', inp(b, 'nome', { id: 'kart', ph: 'es. SODI Sport 390' }))),
      h('div', { class: 'tf-righe' }, campo('Minuti di un turno', inp(b, 'durata', { im: 'numeric', id: 'durata', w: 140 })), campo('Kart che hai', inp(b, 'quanti', { im: 'numeric', id: 'quanti', w: 140 })),
        campo('Pausa tra i turni (minuti)', inp(b, 'intervallo', { im: 'numeric', id: 'intervallo', w: 140 }), 'per rifornire e far salire i piloti'))),
    h('div', null, h('b', { class: 'tf-et' }, 'Prezzi'), ...prezzi,
      btn('+ Prezzo per più turni', () => { const k = Math.max(0, ...b.pacchetti.map(p => Math.round(num(p.turni) || 0))) + 1; b.pacchetti.push({ turni: String(k), euro: '' }); c.ridisegna(); }, { id: 'tf-pacchetto' }),
      h('p', { class: 'tf-nota' }, 'Esempio: 1 turno 15 €, 3 turni 35 €. Il pilota sceglie quando prenota e paga in pista.')),
    h('div', { class: 'tf-righe' }, campo('Età minima', inp(b, 'eta', { im: 'numeric', id: 'eta', w: 140 }), 'facoltativa'), campo('Altezza minima (cm)', inp(b, 'altezza', { im: 'numeric', id: 'altezza', w: 140 }), 'facoltativa')));
}
function passoOnline(c, sede, b) {
  return h('div', { class: 'tf-pass' },
    h('h3', null, 'Scegli come ricevere le prenotazioni online'),
    h('label', { class: 'tf-riga-sw' }, interruttore(b.online, 'Per questo servizio si accettano prenotazioni online', () => { b.online = !b.online; c.ridisegna(); }, 'tf-online'), h('span', null, 'Per questo servizio si accettano prenotazioni online su KeiPaddock')),
    b.online ? h('div', { class: 'tf-riquadro' }, h('b', null, 'Prenotazioni online'),
      h('p', { class: 'tf-frase' }, 'Accetta automaticamente le prenotazioni online da 1 a ', inp(b, 'maxOnline', { im: 'numeric', id: 'maxOnline', w: 90, ph: 'tutti', aria: 'Piloti al massimo in una prenotazione online' }), ' piloti'),
      h('p', { class: 'tf-nota' }, 'Vuoto = fino ai posti liberi del turno. Per i gruppi più grandi il pilota vede «scrivi alla pista» e lo prenoti tu alla cassa o dal calendario.'))
      : h('p', { class: 'tf-nota' }, 'Il servizio resta prenotabile solo alla cassa e dal Manager.'));
}
function passoDisp(c, sede, b) {
  const r = (sede.risorse.find(x => /pista|tracciato/i.test(x.nome || '')) || sede.risorse[0] || {}).limite;
  return h('div', { class: 'tf-pass' },
    h('h3', null, 'Controlla la disponibilità del servizio'),
    h('p', { class: 'tf-sotto' }, 'Quanti piloti al massimo in un turno, e quanti di questi posti si prenotano online. Gli altri restano per la cassa.'),
    r ? h('div', { class: 'tf-riquadro tf-info' }, SVG(ICO.info), h('span', null, 'Limite di sicurezza della pista: ', h('b', null, String(r)), ' kart in pista insieme. Non si supera mai.')) : null,
    h('div', { class: 'tf-riquadro' }, h('div', { class: 'tf-righe' },
      campo('Piloti al massimo in un turno', inp(b, 'totale', { im: 'numeric', id: 'totale', w: 140 })),
      campo('Di cui prenotabili online', inp(b, 'perOnline', { im: 'numeric', id: 'perOnline', w: 140 }), 'gli altri sono tenuti per la cassa'))));
}
function passoRivedi(c, sede, b, vai) {
  const scheda = (ico, tit, k, righe) => h('div', { class: 'tf-rev' }, h('div', { class: 'tf-rev-testa' }, h('b', null, SVG(ico), tit), h('button', { type: 'button', class: 'tf-matita', 'aria-label': 'Modifica ' + tit, 'data-vai': k, onClick: () => vai(k) }, SVG(ICO.matita))),
    ...righe.filter(Boolean).map(([e, v]) => h('div', { class: 'tf-rev-riga' }, h('small', null, e), typeof v === 'string' ? h('span', null, v) : v)));
  const pk = b.pacchetti.map(p => (num(p.turni) === 1 ? '1 turno' : p.turni + ' turni') + ' ' + (num(p.euro) ? eur(num(p.euro)) : '—')).join(' · ');
  return h('div', { class: 'tf-pass' },
    h('h3', { class: 'tf-nome-grande' }, b.nome || 'Nuovo servizio', h('button', { type: 'button', class: 'tf-matita', 'aria-label': 'Cambia il nome', onClick: () => vai(1) }, SVG(ICO.matita))),
    scheda(ICO.info, 'Dettagli servizio', 1, [['Periodo', b.sempre ? 'Sempre' : 'dal ' + dataIt(b.dal) + ' al ' + dataIt(b.al)],
      ['Orari d’apertura', b.personalizzati ? h('div', { class: 'tf-rev-ore' }, ...GIORNI.filter(([g]) => b.giorni[g].on).map(([g, t]) => h('div', null, h('span', null, t), h('span', null, b.giorni[g].da + ' - ' + b.giorni[g].a + (b.giorni[g].ultimo ? ' · ultima partenza ' + b.giorni[g].ultimo : '')))))
        : 'Come la pista: ' + (fasceBase(sede).map(f => f.da + '-' + f.a).join(', ') || 'orari da impostare')]]),
    scheda(ICO.kart, 'Kart e turni', 2, [['Turno', b.durata + ' minuti · pausa ' + (b.intervallo || 0) + ' minuti'], ['Kart', b.quanti], ['Prezzi', pk],
      b.eta || b.altezza ? ['Requisiti', [b.eta ? 'da ' + b.eta + ' anni' : null, b.altezza ? 'da ' + b.altezza + ' cm' : null].filter(Boolean).join(' · ')] : null]),
    scheda(ICO.mondo, 'Prenotazioni online', 3, [['Accetta le prenotazioni online', b.online ? 'Sì' : 'No'], b.online ? ['Piloti per prenotazione', num(b.maxOnline) ? 'da 1 a ' + b.maxOnline + ' (accettate subito)' : 'fino ai posti liberi'] : null]),
    scheda(ICO.posti, 'Disponibilità', 4, [['Piloti al massimo in un turno', b.totale || 'Non impostato'], ['Di cui online', b.perOnline || 'Non impostato']]));
}

// =====================================================================================================
// LE MIE FOTO (come «Le mie foto» di TheFork)
// =====================================================================================================
const MAX_FOTO = 30, CONSIGLIATE = 6;
export function galleriaDi(sede) {
  const p = sede.portale || {}, l = (Array.isArray(p.galleria) ? p.galleria : []).filter(x => x && /^(https|blob):/.test(x.url || ''));
  if (/^(https|blob):/.test(p.foto || '') && !l.some(x => x.url === p.foto)) l.unshift({ url: p.foto, descr: '' });
  return l;
}
export function fotoPanel(c, sede, puo, U, logoBlocco) {
  const l = galleriaDi(sede), p = sede.portale || {}, F = st.foto, pieno = l.length >= MAX_FOTO;
  const carica = async (files) => {
    const lista = [...files].slice(0, MAX_FOTO - l.length);
    if (!lista.length) { F.errore = 'Hai già ' + MAX_FOTO + ' foto: togline qualcuna per aggiungerne di nuove.'; return c.ridisegna(); }
    F.errore = ''; const nuove = [], scarti = [];
    for (const f of lista) {
      F.carico = lista.length - nuove.length - scarti.length; c.ridisegna();
      const err = I.controlla(f); if (err) { scarti.push(f.name + ': ' + err); continue; }
      try {
        const img = await I.apri(f), w = img.width, hh = img.height;
        if (!((w >= 800 && hh >= 450) || (w >= 450 && hh >= 800))) { scarti.push(f.name + ': troppo piccola (' + w + '×' + hh + ')'); continue; }
        const pronto = await I.esporta(img, I.taglioIniziale(img, 'foto'), 'foto');
        nuove.push({ url: await c.F.caricaFotoCircuito(c.pid, 'foto', pronto), descr: '' });
      } catch (e) { scarti.push(f.name + ': ' + e.message); }
    }
    F.carico = 0;
    if (nuove.length) await c.F.scriviSede(c.pid, s => { const g = galleriaDi(s); s.portale.galleria = [...g, ...nuove].slice(0, MAX_FOTO); if (!/^https:/.test(s.portale.foto || '')) s.portale.foto = s.portale.galleria[0].url; });
    F.errore = scarti.length ? 'Non caricate: ' + scarti.join(' · ') : '';
    U.fatto(c, nuove.length ? (nuove.length === 1 ? '1 foto caricata' : nuove.length + ' foto caricate') + ': la vedono subito i piloti su KeiPaddock' : 'Nessuna foto caricata');
  };
  const scrivi = (fn, msg) => { c.F.scriviSede(c.pid, s => { const g = galleriaDi(s); fn(g, s); s.portale.galleria = g; }); U.fatto(c, msg); };
  const zona = h('label', { class: 'tf-drop' + (pieno ? ' pieno' : ''), for: 'tf-foto-in',
    onDragover: e => { e.preventDefault(); e.currentTarget.classList.add('sopra'); }, onDragleave: e => e.currentTarget.classList.remove('sopra'),
    onDrop: e => { e.preventDefault(); e.currentTarget.classList.remove('sopra'); if (puo && !pieno) carica(e.dataTransfer.files); } },
    SVG(ICO.foto, 40),
    h('b', null, l.length < CONSIGLIATE ? 'Per una bella pagina consigliamo almeno ' + CONSIGLIATE + ' foto' : 'Hai ' + l.length + ' foto su ' + MAX_FOTO),
    h('span', null, F.carico ? 'Carico… ancora ' + F.carico : 'Trascina le foto qui o'),
    puo ? h('span', { class: 'tf-btn grigio' + (pieno ? ' disabilitato' : '') }, 'Scegli le foto da caricare') : null,
    puo ? h('input', { id: 'tf-foto-in', type: 'file', accept: I.ACCETTA, multiple: true, disabled: pieno ? true : null, class: 'vh', onChange: e => { const f = e.target.files; carica([...f]); e.target.value = ''; } }) : null);
  const req = h('aside', { class: 'tf-req' }, h('div', { class: 'tf-req-testa' }, SVG(ICO.foto), h('b', null, 'Requisiti per le foto')),
    h('p', null, 'Le foto le vedono subito i piloti. KeiPRO può togliere quelle che non rispettano queste regole:'),
    h('ul', null, ...[['Massimo ', h('b', null, '30'), ' foto'], [h('b', null, 'Risoluzione minima: '), '800×450 px in orizzontale, 450×800 px in verticale'], ['Immagine ', h('b', null, 'nitida'), ' e ben inquadrata'],
      [h('b', null, 'La pista'), ': tracciato, kart, box, paddock, servizi'], ['Foto ', h('b', null, 'vere'), ' della tua pista'], ['Niente ', h('b', null, 'testi, loghi o grafiche'), ' sopra la foto (il logo si mette a parte)'],
      ['Niente foto ', h('b', null, 'modificate troppo')], ['Niente ', h('b', null, 'doppioni')], ['Niente ', h('b', null, 'persone'), ' riconoscibili senza il loro consenso. Niente ', h('b', null, 'minori'), ' riconoscibili.'],
      ['Niente ', h('b', null, 'alcol, droghe, contenuti violenti'), ' o sessualmente espliciti']].map(x => h('li', null, SVG(ICO.ok, 16), h('span', null, ...x)))));
  const carta = (x, i) => {
    const princ = x.url === p.foto, ed = F.descr && F.descr.i === i, menu = F.menu === i;
    return h('figure', { class: 'tf-foto', 'data-foto': i },
      h('div', { class: 'tf-foto-img' }, h('img', { src: x.url, alt: x.descr || 'Foto della pista', loading: 'lazy' }), princ ? h('span', { class: 'tf-princ' }, SVG(ICO.stella, 14), 'Foto principale') : null),
      h('figcaption', null,
        ed ? h('span', { class: 'tf-descr-ed' }, h('input', { class: 'tf-input', value: F.descr.t, maxlength: 140, 'aria-label': 'Descrizione della foto', 'data-tf': 'descr-' + i, onInput: e => { F.descr.t = e.target.value; } }),
          btn('Salva', () => { const t = F.descr.t.trim(); F.descr = null; scrivi(g => { g[i].descr = t; }, 'Descrizione salvata'); }, { pieno: true }))
          : puo ? h('button', { type: 'button', class: 'tf-link', 'data-descr': i, onClick: () => { F.descr = { i, t: x.descr || '' }; c.ridisegna(); } }, x.descr || 'Aggiungi descrizione') : h('span', null, x.descr || ''),
        puo ? h('span', { class: 'tf-azioni' }, h('button', { type: 'button', class: 'tf-punti', 'aria-label': 'Azioni foto ' + (i + 1), 'aria-expanded': String(menu), 'data-menu-foto': i, onClick: () => { F.menu = menu ? null : i; c.ridisegna(); } }, SVG(ICO.punti)),
          menu ? h('div', { class: 'tf-menu', role: 'menu' },
            princ ? null : h('button', { role: 'menuitem', 'data-principale': i, onClick: () => { F.menu = null; c.F.scriviSede(c.pid, s => { s.portale.foto = x.url; }); U.fatto(c, 'Foto principale cambiata: è la prima che vedono i piloti'); } }, 'Metti come foto principale'),
            i > 0 ? h('button', { role: 'menuitem', onClick: () => { F.menu = null; scrivi(g => { [g[i - 1], g[i]] = [g[i], g[i - 1]]; }, 'Ordine cambiato'); } }, 'Sposta prima') : null,
            h('button', { role: 'menuitem', 'data-togli-foto': i, onClick: () => { F.menu = null; scrivi((g, s) => { g.splice(i, 1); if (princ) s.portale.foto = g[0] ? g[0].url : null; }, 'Foto tolta'); } }, 'Togli la foto')) : null) : null));
  };
  return h('section', { class: 'tf', 'data-facile': 'foto' },
    h('h2', { class: 'tf-tit' }, 'Le mie foto'), h('p', { class: 'tf-sotto' }, 'Carica e gestisci le foto per far conoscere la tua pista ai piloti.'),
    h('div', { class: 'tf-foto-su' }, h('div', { class: 'tf-foto-sx' }, zona,
      F.errore ? h('p', { class: 'tf-giallo', role: 'alert' }, F.errore) : pieno ? h('p', { class: 'tf-giallo' }, 'Non puoi caricare più di 30 foto. Togline qualcuna per aggiungerne di nuove.') : null), req),
    h('div', { class: 'tf-tabs', role: 'tablist' }, h('span', { class: 'tf-tab', 'aria-selected': 'true', role: 'tab' }, 'Pista (' + l.length + ')')),
    l.length ? h('div', { class: 'tf-foto-griglia' }, ...l.map(carta)) : h('p', { class: 'tf-vuoto' }, 'Nessuna foto: caricane qualcuna, la prima diventa la foto principale.'),
    logoBlocco);
}

// =====================================================================================================
// PROFILO DELLA PISTA (come «Il mio profilo del ristorante su TheFork»)
// =====================================================================================================
const SCELTE = {
  pagamenti: ['Contanti', 'Bancomat', 'Visa', 'Mastercard', 'American Express', 'Apple Pay', 'Google Pay', 'Satispay', 'Bonifico'],
  caratteristiche: ['Accesso disabili', 'Parcheggio gratuito', 'Spogliatoi', 'Docce', 'Bar', 'Ristorante', 'Wi-Fi', 'Area bambini', 'Tribuna', 'Illuminazione notturna', 'Box per i team', 'Officina', 'Area camper', 'Sala briefing', 'Cronometraggio'],
  ambiente: ['Feste di compleanno', 'Eventi aziendali', 'Addii al celibato e nubilato', 'Gare tra amici', 'Scuola di guida', 'Gare ufficiali', 'Allenamenti team'],
  lingue: ['English spoken', 'Français parlé', 'Se habla español', 'Deutsch', 'Parla italiano'],
  tipo: ['All’aperto', 'Al coperto', 'Kart elettrici', 'Kart a scoppio', 'Pista omologata'],
};
const ETICHETTE = { pagamenti: 'Pagamenti accettati', caratteristiche: 'Caratteristiche della pista', ambiente: 'Adatta per', lingue: 'Lingue parlate', tipo: 'Tipo di pista' };
export function profiloDi(sede) { const p = (sede.portale || {}).profilo; return p && typeof p === 'object' ? p : {}; }
export function profiloPanel(c, sede, puo, U) {
  const pr = profiloDi(sede);
  if (!st.prof || st.prof.sede !== sede.id) st.prof = { sede: sede.id, b: { trasporti: pr.trasporti || '', parcheggio: pr.parcheggio || '', ferie: pr.ferie || '', info: pr.info || '', direttore: pr.direttore || '',
    ...Object.fromEntries(Object.keys(SCELTE).map(k => [k, Array.isArray(pr[k]) ? pr[k].slice() : []])) }, aperto: null };
  const b = st.prof.b;
  const area = (k, et, ph) => h('label', { class: 'tf-campo tf-riga-campo' }, h('span', null, et),
    h('textarea', { class: 'tf-input tf-area', rows: 1, value: b[k], placeholder: ph, 'data-tf': 'pr-' + k, maxlength: 300, disabled: puo ? null : true, onInput: e => { b[k] = e.target.value; } }));
  const scelte = (k) => { const ap = st.prof.aperto === k;
    return h('div', { class: 'tf-riga-campo', 'data-scelte': k }, h('span', { class: 'tf-et' }, ETICHETTE[k]),
      h('div', { class: 'tf-scelte' }, ...b[k].map(x => h('span', { class: 'tf-chip' }, x, puo ? h('button', { type: 'button', 'aria-label': 'Togli ' + x, onClick: () => { b[k] = b[k].filter(y => y !== x); c.ridisegna(); } }, '×') : null)),
        puo ? h('button', { type: 'button', class: 'tf-apri', 'aria-expanded': String(ap), 'aria-label': ap ? 'Chiudi' : 'Scegli ' + ETICHETTE[k].toLowerCase(), 'data-apri': k, onClick: () => { st.prof.aperto = ap ? null : k; c.ridisegna(); } }, b[k].length ? '▾' : 'Seleziona ▾') : null),
      ap ? h('div', { class: 'tf-opzioni' }, ...SCELTE[k].map(x => { const on = b[k].includes(x);
        return h('button', { type: 'button', class: 'tf-opz' + (on ? ' on' : ''), 'aria-pressed': String(on), 'data-opz': x, onClick: () => { b[k] = on ? b[k].filter(y => y !== x) : [...b[k], x]; c.ridisegna(); } }, x); })) : null); };
  const salva = () => {
    c.F.scriviSede(c.pid, s => { s.portale.profilo = { ...Object.fromEntries(['trasporti', 'parcheggio', 'ferie', 'info', 'direttore'].map(k => [k, b[k].trim()])),
      ...Object.fromEntries(Object.keys(SCELTE).map(k => [k, b[k].filter(x => SCELTE[k].includes(x))])) }; });
    U.fatto(c, 'Profilo salvato: i piloti lo vedono nella pagina della pista');
  };
  const slug = (sede.portale || {}).slug;
  return h('section', { class: 'tf tf-profilo', 'data-facile': 'profilo' },
    h('h2', { class: 'tf-tit' }, 'Il profilo della tua pista su KeiPaddock'),
    slug ? h('a', { class: 'tf-btn pieno tf-vedi', href: 'https://keipaddock.com/#pista-' + slug, target: '_blank', rel: 'noopener' }, 'Visualizza la mia pagina su KeiPaddock') : null,
    h('div', { class: 'tf-gruppo' }, h('h3', null, 'Dettagli'),
      area('direttore', 'Direttore di pista', 'es. Mario Rossi'),
      area('trasporti', 'Come arrivare', 'es. 10 minuti dall’uscita Castelvetrano della A29'),
      area('parcheggio', 'Parcheggio', 'es. Parcheggio interno gratuito, 80 posti'),
      area('ferie', 'Ferie', 'Periodo di chiusura della pista, es. dal 10 al 25 agosto'),
      area('info', 'Ulteriori informazioni', 'es. Abbigliamento consigliato: scarpe chiuse')),
    h('div', { class: 'tf-gruppo' }, h('h3', null, 'Pista, servizi, pagamenti…'), ...Object.keys(SCELTE).map(scelte)),
    puo ? h('div', { class: 'tf-piede-salva' }, btn('Annulla', () => { st.prof = null; c.ridisegna(); }), btn('Salva', salva, { pieno: true, id: 'tf-prof-salva' })) : null);
}

// =====================================================================================================
// ESPERIENZE ED EVENTI (come «Esperienze» di TheFork)
// =====================================================================================================
const TIPI_ESP = [['esperienza', 'Esperienza', 'Un’attività speciale in pista: una lezione, una sfida, un giro con un pilota'], ['compleanno', 'Festa di compleanno', 'Turni, premiazione e spazio per la festa'],
  ['aziendale', 'Evento aziendale', 'Team building, gara tra colleghi, incentive'], ['gara', 'Gara tra amici', 'Qualifica e gara con classifica e podio'], ['natale', 'Natale e Capodanno', 'Un pacchetto per le feste']];
export const esperienzeDi = (sede) => Array.isArray((sede.portale || {}).esperienze) ? sede.portale.esperienze : [];
export function esperienzePanel(c, sede, puo, U) {
  const l = esperienzeDi(sede), E = st.esp || (st.esp = { cerca: '', stato: 'tutte', form: null, scegli: false });
  const req = c.F.richiesteEsperienze ? c.F.richiesteEsperienze(c.pid) : null;
  if (E.form) return formEsperienza(c, sede, U);
  const filtr = l.filter(x => (!E.cerca || (x.nome || '').toLowerCase().includes(E.cerca.toLowerCase())) && (E.stato === 'tutte' || (E.stato === 'online') === (x.online !== false)));
  const carta = (x) => h('article', { class: 'tf-esp', 'data-esp': x.id },
    h('div', { class: 'tf-esp-img' }, x.foto ? h('img', { src: x.foto, alt: '', loading: 'lazy' }) : SVG(ICO.festa, 40)),
    h('div', { class: 'tf-esp-corpo' }, h('small', null, (TIPI_ESP.find(t => t[0] === x.tipo) || TIPI_ESP[0])[1]), h('b', null, x.nome),
      h('span', null, [x.prezzo ? eur(Number(x.prezzo)) + (x.unita === 'a gruppo' ? ' a gruppo' : ' a persona') : 'Prezzo su richiesta', x.min || x.max ? (x.min || 1) + '-' + (x.max || '…') + ' persone' : null, x.periodo && (x.periodo.dal || x.periodo.al) ? dataIt(x.periodo.dal) + ' - ' + dataIt(x.periodo.al) : null].filter(Boolean).join(' · ')),
      h('div', { class: 'tf-esp-piede' }, puo ? interruttore(x.online !== false, 'Online: ' + x.nome, () => { c.F.scriviSede(c.pid, s => { const y = esperienzeDi(s).find(z => z.id === x.id); y.online = y.online === false; }); U.fatto(c, x.online !== false ? '«' + x.nome + '» spenta' : '«' + x.nome + '» online'); }, 'tf-esp-on-' + x.id) : null,
        h('small', null, x.online !== false ? 'Prenotabile su KeiPaddock' : 'Spenta'),
        puo ? btn('Modifica', () => { E.form = { ...x, periodo: x.periodo || null, dal: (x.periodo || {}).dal || '', al: (x.periodo || {}).al || '', prezzo: testoNum(x.prezzo), min: String(x.min || ''), max: String(x.max || ''), durata: x.durata || '' }; c.ridisegna(); }, { attr: { 'data-modifica-esp': x.id } }) : null)));
  return h('section', { class: 'tf', 'data-facile': 'esperienze' },
    h('div', { class: 'tf-testa-riga' }, h('div', null, h('h2', { class: 'tf-tit' }, 'Esperienze ed eventi'), h('p', { class: 'tf-sotto' }, 'Crea un’esperienza da ricordare, adatta ai tuoi piloti: il pilota la richiede su KeiPaddock e tu lo ricontatti.')),
      puo ? btn('+ Crea', () => { E.scegli = true; c.ridisegna(); }, { pieno: true, id: 'tf-esp-crea' }) : null),
    h('div', { class: 'tf-filtri' }, h('input', { class: 'tf-input tf-cerca', placeholder: 'Cerca un’esperienza', value: E.cerca, 'aria-label': 'Cerca un’esperienza', onInput: e => { E.cerca = e.target.value; c.ridisegna(); setTimeout(() => { const i = document.querySelector('.tf-cerca'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); } }),
      ...[['tutte', 'Tutte'], ['online', 'Pubblicate'], ['spente', 'Spente']].map(([k, t]) => h('button', { type: 'button', class: 'tf-filtro', 'aria-pressed': String(E.stato === k), onClick: () => { E.stato = k; c.ridisegna(); } }, t)),
      E.cerca || E.stato !== 'tutte' ? btn('Reimposta tutti i filtri', () => { E.cerca = ''; E.stato = 'tutte'; c.ridisegna(); }, { link: true }) : null),
    E.scegli ? h('div', { class: 'tf-velo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Crea un’esperienza' }, h('div', { class: 'tf-dialogo' },
      h('div', { class: 'tf-dial-testa' }, h('b', null, 'Crea un’esperienza'), h('button', { type: 'button', class: 'tf-x', 'aria-label': 'Chiudi', onClick: () => { E.scegli = false; c.ridisegna(); } }, '×')),
      ...TIPI_ESP.map(([k, t, d]) => h('button', { type: 'button', class: 'tf-tessera', 'data-tipo-esp': k, onClick: () => { E.scegli = false; E.form = { tipo: k, nome: k === 'esperienza' ? '' : t, descr: '', prezzo: '', unita: k === 'aziendale' ? 'a gruppo' : 'a persona', min: k === 'compleanno' ? '6' : '', max: '', durata: '', dal: '', al: '', online: true }; c.ridisegna(); } },
        h('span', { class: 'tf-ico' }, SVG(ICO.festa, 24)), h('span', null, h('b', null, t), h('small', null, d), h('small', { class: 'tf-pren' }, 'Prenotabile su KeiPaddock')))),
      h('div', { class: 'tf-dial-piede' }, btn('Annulla', () => { E.scegli = false; c.ridisegna(); }, { link: true })))) : null,
    filtr.length ? h('div', { class: 'tf-esp-griglia' }, ...filtr.map(carta)) : h('div', { class: 'tf-vuoto-grande' }, SVG('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', 36), h('p', null, l.length ? 'Nessuna esperienza con questi filtri.' : 'Nessuna esperienza: tocca «Crea».')),
    h('div', { class: 'tf-gruppo' }, h('h3', null, 'Richieste dei piloti'),
      req === undefined ? h('p', { class: 'tf-nota', role: 'status' }, 'Carico…') : req === null ? h('p', { class: 'tf-nota' }, 'Richieste non lette. Ricarica la pagina.') : !req.length ? h('p', { class: 'tf-nota' }, 'Ancora nessuna richiesta.')
        : h('div', { class: 'tf-richieste' }, ...req.map(r => h('div', { class: 'tf-richiesta', 'data-richiesta': r.id },
          h('div', null, h('b', null, r.titolo + ' · ' + r.persone + ' persone' + (r.data ? ' · ' + M.dataLunga(r.data) : '')),
            h('span', null, r.nome, r.telefono ? [' · ', h('a', { href: 'tel:' + r.telefono.replace(/\s/g, '') }, r.telefono)] : null, r.email ? [' · ', h('a', { href: 'mailto:' + r.email }, r.email)] : null),
            r.nota ? h('small', null, r.nota) : null),
          h('div', { class: 'tf-chips' }, ...['Nuova', 'Contattata', 'Confermata', 'Rifiutata'].map(s => h('button', { type: 'button', class: 'tf-filtro', 'aria-pressed': String(r.stato === s), disabled: puo ? null : true,
            onClick: () => Promise.resolve(c.F.statoRichiestaEsperienza(c.pid, r.id, s)).then(() => c.ridisegna()) }, s))))))));
}
function formEsperienza(c, sede, U) {
  const E = st.esp, b = E.form;
  const salva = () => {
    const prezzo = b.prezzo === '' ? null : num(b.prezzo), mn = b.min === '' ? null : num(b.min), mx = b.max === '' ? null : num(b.max);
    if (!String(b.nome).trim()) { b.errore = 'Scrivi il nome dell’esperienza.'; return c.ridisegna(); }
    if (b.prezzo !== '' && !(prezzo >= 0)) { b.errore = 'Il prezzo non è un numero.'; return c.ridisegna(); }
    if ((mn != null && !(mn >= 1)) || (mx != null && !(mx >= 1)) || (mn && mx && mn > mx)) { b.errore = 'Controlla il numero di persone.'; return c.ridisegna(); }
    if ((b.dal && b.al && b.al < b.dal)) { b.errore = 'La fine del periodo viene prima dell’inizio.'; return c.ridisegna(); }
    const x = { id: b.id || 'es' + Date.now().toString(36), tipo: b.tipo, nome: b.nome.trim(), descr: (b.descr || '').trim().slice(0, 600), prezzo, unita: b.unita, min: mn ? Math.round(mn) : null, max: mx ? Math.round(mx) : null,
      durata: (b.durata || '').trim(), periodo: b.dal || b.al ? { dal: b.dal || null, al: b.al || null } : null, foto: b.foto || null, online: b.online !== false };
    c.F.scriviSede(c.pid, s => { const l = esperienzeDi(s).slice(), i = l.findIndex(y => y.id === x.id); if (i >= 0) l[i] = x; else l.push(x); s.portale.esperienze = l; });
    E.form = null; U.fatto(c, '«' + x.nome + '» salvata' + (x.online ? ': i piloti la vedono e la richiedono' : ''));
  };
  const togli = () => { c.F.scriviSede(c.pid, s => { s.portale.esperienze = esperienzeDi(s).filter(y => y.id !== b.id); }); E.form = null; U.fatto(c, 'Esperienza tolta'); };
  const caricaFoto = async (f) => { if (!f) return; try { const img = await I.apri(f), pronto = await I.esporta(img, I.taglioIniziale(img, 'copertina'), 'copertina'); b.caricando = true; c.ridisegna();
    b.foto = await c.F.caricaFotoCircuito(c.pid, 'esperienza', pronto); } catch (e) { b.errore = 'Foto non caricata: ' + e.message; } b.caricando = false; c.ridisegna(); };
  return h('section', { class: 'tf', 'data-facile': 'esperienze' }, h('div', { class: 'tf-riquadro tf-form-esp', 'data-form': 'esperienza' },
    h('h2', { class: 'tf-tit' }, b.id ? 'Modifica «' + b.nome + '»' : 'Nuova esperienza'),
    b.errore ? h('p', { class: 'avviso', role: 'alert' }, b.errore) : null,
    h('div', { class: 'tf-chips', role: 'radiogroup', 'aria-label': 'Tipo' }, ...TIPI_ESP.map(([k, t]) => h('button', { type: 'button', role: 'radio', class: 'tf-filtro', 'aria-checked': String(b.tipo === k), 'aria-pressed': String(b.tipo === k), onClick: () => { b.tipo = k; c.ridisegna(); } }, t))),
    campo('Nome', inp(b, 'nome', { id: 'esp-nome', ph: 'es. Compleanno in pista' })),
    h('label', { class: 'tf-campo' }, h('span', null, 'Cosa comprende'), h('textarea', { class: 'tf-input tf-area', rows: 3, maxlength: 600, 'data-tf': 'esp-descr', placeholder: 'es. 2 turni da 10 minuti, qualifica e gara, podio con premiazione, sala per la torta', value: b.descr || '', onInput: e => { b.descr = e.target.value; } })),
    h('div', { class: 'tf-righe' }, campo('Prezzo (€)', inp(b, 'prezzo', { im: 'decimal', id: 'esp-prezzo', w: 140, ph: 'vuoto = su richiesta' })),
      h('div', { class: 'tf-campo' }, h('span', null, 'Il prezzo vale'), h('div', { class: 'tf-chips' }, ...[['a persona', 'a persona'], ['a gruppo', 'a gruppo']].map(([k, t]) => h('button', { type: 'button', class: 'tf-filtro', 'aria-pressed': String(b.unita === k), onClick: () => { b.unita = k; c.ridisegna(); } }, t))))),
    h('div', { class: 'tf-righe' }, campo('Persone da', inp(b, 'min', { im: 'numeric', id: 'esp-min', w: 110 })), campo('a', inp(b, 'max', { im: 'numeric', id: 'esp-max', w: 110 })), campo('Durata', inp(b, 'durata', { id: 'esp-durata', w: 180, ph: 'es. 2 ore' }))),
    h('div', { class: 'tf-righe' }, campo('Disponibile dal', inp(b, 'dal', { tipo: 'date', id: 'esp-dal', w: 190 }), 'vuoto = sempre'), campo('al', inp(b, 'al', { tipo: 'date', id: 'esp-al', w: 190 }))),
    h('div', { class: 'tf-campo' }, h('span', null, 'Foto'), h('div', { class: 'tf-righe' }, b.foto ? h('img', { src: b.foto, alt: '', class: 'tf-esp-anteprima' }) : null,
      h('label', { class: 'tf-btn', for: 'esp-foto' }, b.caricando ? 'Carico…' : b.foto ? 'Cambia la foto' : 'Metti una foto', h('input', { id: 'esp-foto', type: 'file', accept: I.ACCETTA, class: 'vh', onChange: e => { const f = e.target.files[0]; e.target.value = ''; caricaFoto(f); } })))),
    h('label', { class: 'tf-riga-sw' }, interruttore(b.online !== false, 'Prenotabile su KeiPaddock', () => { b.online = b.online === false; c.ridisegna(); }, 'esp-online'), h('span', null, 'Prenotabile su KeiPaddock')),
    h('div', { class: 'tf-piede-salva' }, b.id ? btn('Togli l’esperienza', togli, { link: true }) : null, btn('Annulla', () => { E.form = null; c.ridisegna(); }), btn('Salva', salva, { pieno: true, id: 'esp-salva' }))));
}

/** Riassunti per i riquadri a sinistra dell'editor. */
export const riassunti = {
  servizi: (sede) => { const l = vendibili(sede).filter(online); return l.length ? l.slice(0, 3).map(v => nomeServizio(sede, v)).join(' · ') + (l.length > 3 ? ' · +' + (l.length - 3) : '') : 'Niente in vendita online'; },
  foto: (sede) => galleriaDi(sede).length,
  profilo: (sede) => { const p = profiloDi(sede), n = Object.keys(SCELTE).reduce((t, k) => t + (p[k] || []).length, 0); return p.trasporti || n ? [p.trasporti ? 'Come arrivare' : null, n ? n + ' caratteristiche' : null].filter(Boolean).join(' · ') : 'Da completare'; },
  esperienze: (sede) => { const l = esperienzeDi(sede).filter(x => x.online !== false); return l.length ? (l.length === 1 ? '1 esperienza' : l.length + ' esperienze') : 'Nessuna esperienza'; },
};
