// KeiPaddock Manager · «La tua pista» (Salvo 11/12/2026: «deve essere molto, molto più semplice: la deve usare anche chi non sa usare il telefono»;
// «ricrea la pubblicazione di servizi e accessori dei servizi in maniera smart e semplice da utilizzare per qualsiasi utente»).
// Una pagina sola: Cosa vendi (tutti i kart a noleggio e la pista per chi ha il suo kart) · Accessori (casco, tuta, video, gomme…) · Orari · Foto e logo.
// Ogni voce è una scheda con l'interruttore Online/Spento e «Cambia». Per aggiungere si sceglie un modello pronto: si scrive solo il prezzo.
// Dietro le quinte scrive gli stessi dati delle pagine dettagliate (tipologia, mezzo, servizio con i pacchetti di turni, fasce, extra).
// Salvo 11/12/2026: «noi diamo i dettami, loro si arrangiano»: tutto va online subito, senza approvazione KeiPRO (KeiPRO può ritirare dopo).
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import * as A from '../../core/accesso.js';
import { puoPartner } from '../../core/permessi.js';
import { testata, setEsito , esitoDi } from './_voce.js';
import * as I from '../../core/immagini.js';
import * as TF from './pista-thefork.js';

const st = { aperto: null, b: null, caricando: null, scegli: null, anteprima: {} };
const nid = (s, p) => s.id + '-' + p + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
const num = (x) => { const t = String(x ?? '').trim().replace(',', '.'); if (t === '') return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
const eur = (v) => v == null ? null : (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + ' €';
const testoNum = (v) => v == null ? '' : String(v).replace('.', ',');
const GIORNI = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Gio'], [5, 'Ven'], [6, 'Sab'], [0, 'Dom']];
const BLU = 'var(--az,#E61E27)';
const STILE = {
  box: 'background:var(--card,#fff);border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)',
  tit: 'font-size:24px;font-weight:600;margin:0',
  scheda: 'border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;background:#F5F5F7',
  grande: 'min-height:56px;padding:0 26px;font-size:18px;border-radius:999px',
  campo: 'display:flex;flex-direction:column;gap:6px;font-size:16px;font-weight:600',
  input: 'min-height:52px;font-size:20px;padding:0 14px;border-radius:14px',
  chip: (on) => 'min-height:48px;padding:0 18px;border-radius:999px;border:0;font-size:17px;font-weight:600;cursor:pointer;' + (on ? 'background:' + BLU + ';color:#fff' : 'background:#E5E5EA;color:#1C1C1E'),
  tessera: 'min-height:84px;padding:14px 18px;border-radius:18px;border:2px solid #E5E5EA;background:#fff;cursor:pointer;text-align:left;display:flex;flex-direction:column;justify-content:center;gap:4px;font-size:18px;font-weight:600;color:#1C1C1E',
};
const fatto = (c, testo) => { setEsito('facile', testo); c.ridisegna(); };
const chiudi = (c) => { st.aperto = null; st.b = null; st.scegli = null; c.ridisegna(); };
const campo = (et, input, nota) => h('label', { stile: STILE.campo }, et, input, nota ? h('span', { class: 'piccolo', stile: 'font-weight:400' }, nota) : null);
const inp = (obj, k, opz = {}) => h('input', { type: opz.tipo || 'text', inputmode: opz.im || null, value: obj[k] ?? '', placeholder: opz.ph || null, 'data-f': opz.id || k, 'aria-label': opz.aria || null,
  stile: STILE.input + (opz.largo ? '' : ';max-width:' + (opz.w || 260) + 'px'), onInput: e => { obj[k] = e.target.value; } });
const riga = (...x) => h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end' }, ...x);
const bottoni = (...x) => h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' }, ...x);
const errore = (c, t) => { st.b.errore = t; c.ridisegna(); };
const avviso = (b) => b && b.errore ? h('p', { class: 'avviso', role: 'alert', stile: 'font-size:17px;margin:0' }, b.errore) : null;

/** Interruttore grande Online / Spento, come nelle Impostazioni del telefono. */
function interruttore(on, id, etichetta, onClick) {
  return h('button', { type: 'button', id, role: 'switch', 'aria-checked': String(on), 'aria-label': etichetta, onClick,
    stile: 'display:inline-flex;align-items:center;gap:10px;border:0;background:none;cursor:pointer;font-size:17px;font-weight:600;min-height:48px;padding:0' },
    h('span', { 'aria-hidden': 'true', stile: 'width:58px;height:34px;border-radius:999px;position:relative;flex:none;background:' + (on ? '#34C759' : '#C7C7CC') },
      h('span', { stile: 'position:absolute;top:3px;left:' + (on ? '27px' : '3px') + ';width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3)' })),
    h('span', { stile: 'color:' + (on ? '#1B7A32' : '#636366') }, on ? 'Online' : 'Spento'));
}

// ---------- Cosa vendi
const proprioSv = (sede, v) => A.eAccesso(v) || !!(M.tipologia(sede, v.tipologia) || {}).propri;
const vendibili = (sede) => sede.servizi.filter(v => !v.archiviato && v.stato !== 'Archiviato');
const online = (v) => v.online !== false && (v.stato === 'Pubblicato' || v.stato === 'In revisione KeiPRO');
const mezzoDi = (sede, v) => sede.modelli.find(m => (m.servizi || []).includes(v.id) && !m.archiviato);
const pacchetti = (v) => (v.varianti || []).map(x => (x.turni === 1 ? '1 turno' : x.turni + ' turni') + ' ' + (x.prezzo && x.prezzo.modo === 'importo' ? eur(x.prezzo.euro) : 'prezzo da mettere')).join(' · ');
const MODELLI = [
  ['adulti', 'Kart per adulti', 'es. 390 cc 4 tempi', { kart: 'Kart 390 4 tempi', durata: '10', quanti: '10', eta: '14', altezza: '150' }],
  ['bambini', 'Kart per bambini', 'per i più piccoli', { kart: 'Kart bambini', durata: '8', quanti: '6', eta: '6', altezza: '120' }],
  ['biposto', 'Kart biposto', 'pilota e passeggero', { kart: 'Kart biposto', durata: '10', quanti: '2', eta: '', altezza: '' }],
  ['due', 'Kart 2 tempi', '100 o 125 cc', { kart: 'Kart 125 2 tempi', durata: '15', quanti: '4', eta: '16', altezza: '160' }],
  ['altro', 'Un altro kart', 'lo descrivi tu', { kart: '', durata: '10', quanti: '', eta: '', altezza: '' }],
];

function cosaVendi(c, sede, puo) {
  const lista = vendibili(sede);
  const nuovo = st.aperto === 'sv-nuovo';
  return h('section', { stile: STILE.box, 'data-facile': 'vendi' },
    h('div', null, h('h2', { stile: STILE.tit }, 'Cosa vendi'),
      h('p', { stile: 'margin:4px 0 0;font-size:17px;color:#636366' }, 'I turni che i piloti prenotano su KeiPaddock. Se è «Online» lo vedono subito.')),
    lista.length ? null : h('p', { stile: 'font-size:18px;margin:0' }, 'Non vendi ancora niente online. Tocca «Aggiungi» e scegli cosa.'),
    ...lista.map(v => schedaServizio(c, sede, v, puo)),
    nuovo ? (st.b ? (st.b.tipo === 'accesso' ? formAccesso(c, sede, null) : formNoleggio(c, sede, null, null)) : sceltaNuovo(c, sede)) : null,
    puo && !st.aperto ? h('button', { class: 'btn pieno', id: 'fac-sv-aggiungi', stile: STILE.grande + ';align-self:flex-start', onClick: () => { st.aperto = 'sv-nuovo'; st.b = null; c.ridisegna(); } }, '+ Aggiungi cosa vendi') : null);
}
function sceltaNuovo(c, sede) {
  const haAccesso = sede.servizi.some(v => A.eAccesso(v) && !v.archiviato && v.stato !== 'Archiviato');
  const tessere = MODELLI.map(([k, t, d, b]) => h('button', { type: 'button', stile: STILE.tessera, 'data-modello': k, onClick: () => { st.b = { ...b, pacchetti: [{ turni: '1', euro: '' }] }; c.ridisegna(); } },
    t, h('span', { stile: 'font-size:15px;font-weight:400;color:#636366' }, d)));
  if (!haAccesso) tessere.push(h('button', { type: 'button', stile: STILE.tessera, 'data-modello': 'proprio', onClick: () => { st.b = bozzaAccesso(sede, null); c.ridisegna(); } },
    'Pista per chi ha il suo kart', h('span', { stile: 'font-size:15px;font-weight:400;color:#636366' }, 'giornata o mezza giornata')));
  return h('div', { stile: STILE.scheda + ';background:#fff;border:2px solid ' + BLU, 'data-scegli': '' },
    h('h3', { stile: 'font-size:20px;margin:0' }, 'Cosa vuoi aggiungere?'),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px' }, tessere),
    bottoni(h('button', { class: 'btn', stile: STILE.grande, onClick: () => chiudi(c) }, 'Annulla')));
}
function schedaServizio(c, sede, v, puo) {
  const aperto = st.aperto === v.id && st.b, acc = A.eAccesso(v), mz = acc ? null : mezzoDi(sede, v), on = online(v);
  if (aperto) return acc ? formAccesso(c, sede, v) : formNoleggio(c, sede, v, mz);
  const dett = acc
    ? [(v.fasce || []).map(f => f.nome + ' ' + (A.prezzoFascia(f) != null ? eur(A.prezzoFascia(f)) : 'prezzo da mettere')).join(' · '), (v.capacitaModo === 'fascia' ? 'posti per fascia' : (v.capacita || 0) + ' piloti al giorno')]
    : [v.durata + ' minuti · ' + pacchetti(v), [mz ? mz.flotta + ' kart' : null, mz && mz.eta ? 'da ' + mz.eta + ' anni' : null, mz && mz.altezza ? 'da ' + mz.altezza + ' cm' : null].filter(Boolean).join(' · ')];
  const toggle = () => {
    c.F.scriviSede(c.pid, s => { const x = s.servizi.find(y => y.id === v.id); if (on) x.online = false; else { x.online = true; x.stato = 'Pubblicato'; x.giaPubblicato = true; } });
    fatto(c, on ? '«' + v.nome + '» spento: i piloti non lo vedono più' : '«' + v.nome + '» online: i piloti lo vedono e prenotano');
  };
  return h('article', { stile: STILE.scheda, 'data-sv': v.id },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center' },
      h('b', { stile: 'font-size:20px' }, acc ? 'Pista per chi ha il suo kart' : (mz ? mz.nome : v.nome)),
      puo ? interruttore(on, 'fac-sv-on-' + v.id, 'Online: ' + v.nome, toggle) : h('span', null, on ? 'Online' : 'Spento')),
    ...dett.filter(Boolean).map(t => h('span', { stile: 'font-size:17px;color:#3A3A3C' }, t)),
    puo && !st.aperto ? h('button', { class: 'btn', 'data-cambia': v.id, stile: 'min-height:48px;padding:0 22px;font-size:17px;border-radius:999px;align-self:flex-start', onClick: () => apri(c, sede, v) }, 'Cambia') : null);
}
function apri(c, sede, v) {
  st.aperto = v.id;
  if (A.eAccesso(v)) st.b = bozzaAccesso(sede, v);
  else { const mz = mezzoDi(sede, v);
    st.b = { kart: mz ? mz.nome : v.nome.replace(/ · \d+ minuti$/, ''), durata: String(v.durata || 10), quanti: String(mz ? mz.flotta : v.capacita || ''), eta: mz && mz.eta ? String(mz.eta) : '', altezza: mz && mz.altezza ? String(mz.altezza) : '',
      pacchetti: (v.varianti || []).map(x => ({ id: x.id, turni: String(x.turni || 1), euro: x.prezzo && x.prezzo.modo === 'importo' ? testoNum(x.prezzo.euro) : '', modo: x.prezzo ? x.prezzo.modo : null })) };
    if (!st.b.pacchetti.length) st.b.pacchetti = [{ turni: '1', euro: '' }]; }
  c.ridisegna();
}
function formNoleggio(c, sede, sv, mz) {
  const b = st.b;
  const salva = () => {
    const durata = num(b.durata), quanti = num(b.quanti);
    const pk = b.pacchetti.map(p => ({ ...p, n: Math.round(num(p.turni) || 0), e: num(p.euro) })).filter(p => p.n > 0 || p.e != null);
    if (!String(b.kart).trim()) return errore(c, 'Scrivi il nome del kart (es. SODI Sport 390).');
    if (!(durata > 0)) return errore(c, 'Scrivi quanti minuti dura un turno.');
    if (!(quanti > 0)) return errore(c, 'Scrivi quanti kart hai.');
    if (!pk.length) return errore(c, 'Scrivi il prezzo di un turno.');
    if (pk.some(p => !(p.n > 0))) return errore(c, 'In ogni prezzo scrivi per quanti turni vale (1, 2, 3…).');
    if (pk.some(p => !(p.e > 0) && p.modo !== 'gratuito' && p.modo !== 'richiesta')) return errore(c, 'Manca un prezzo: scrivilo o togli quella riga.');
    if (new Set(pk.map(p => p.n)).size !== pk.length) return errore(c, 'Due prezzi per lo stesso numero di turni: tienine uno.');
    const nome = b.kart.trim();
    c.F.scriviSede(c.pid, s => {
      const pista = s.risorse.find(r => /pista|tracciato/i.test(r.nome || '')) || s.risorse[0];
      let v = sv && s.servizi.find(x => x.id === sv.id), t = v && M.tipologia(s, v.tipologia), m = mz && s.modelli.find(x => x.id === mz.id);
      if (!t) { t = { id: nid(s, 't'), nome, categoria: 'Kart', risorsa: pista.id, classe: 'tp-' + Date.now() }; s.tipologie.push(t); }
      if (!v) { v = { id: nid(s, 'sv'), tipologia: t.id, risorsa: t.risorsa || pista.id, riservaCassa: 0, intervallo: 5, tipoRisorsa: 'Unità singola', stato: 'Pubblicato', giaPubblicato: true, online: true, varianti: [] }; s.servizi.push(v); }
      const vecchie = v.varianti || [];
      Object.assign(v, { nome: nome + ' · ' + durata + ' minuti', durata, capacita: Math.min(quanti, (M.risorsa(s, v.risorsa) || pista).limite || quanti),
        varianti: pk.sort((x, y) => x.n - y.n).map(p => { const o = vecchie.find(z => z.id === p.id) || {};
          return { ...o, id: p.id || 'v' + p.n, nome: p.n === 1 ? '1 turno' : p.n + ' turni', turni: p.n, prezzo: p.e > 0 ? { modo: 'importo', euro: p.e } : o.prezzo || null }; }) });
      if (!m) { m = { id: nid(s, 'mz'), nome, marca: '', modello: '', tipologia: t.id, servizi: [v.id], attivo: true, immagini: [], etichette: [], requisiti: '', video: '', motore: '', potenza: '', esperienza: 'Principiante', fuoriServizio: 0,
        descrizione: { it: '', en: { stato: 'automatica', testo: '', nota: '' } }, sicurezza: { it: '', en: { stato: 'da validare', testo: '', nota: '' } }, visibilita: { stato: 'Pubblicato', canali: ['portale'], pubblica: true, operatori: false, gestionale: true }, nuovoInSessione: true }; s.modelli.push(m); }
      const cc = (nome.match(/(\d{2,3})/) || [])[1];
      Object.assign(m, { nome, flotta: quanti, eta: num(b.eta) || null, altezza: num(b.altezza) || null, cilindrata: cc ? Number(cc) : m.cilindrata || null });
      if (!(m.servizi || []).includes(v.id)) m.servizi = [...(m.servizi || []), v.id];
    });
    st.aperto = null; st.b = null;
    fatto(c, sv ? '«' + nome + '» salvato: è già online' : '«' + nome + '» online: i piloti lo vedono e prenotano');
  };
  const prezzi = b.pacchetti.map((p, i) => riga(
    campo(i ? 'Turni' : 'Quanti turni', inp(p, 'turni', { im: 'numeric', id: 'turni-' + i, w: 110 })),
    campo('Prezzo a pilota (€)', inp(p, 'euro', { im: 'decimal', id: 'euro-' + i, w: 180, ph: 'es. 20' })),
    b.pacchetti.length > 1 ? h('button', { class: 'btn', stile: 'min-height:52px;padding:0 18px;border-radius:999px;font-size:16px', 'aria-label': 'Togli questo prezzo', onClick: () => { b.pacchetti.splice(i, 1); c.ridisegna(); } }, 'Togli') : null));
  return h('div', { stile: STILE.scheda + ';background:#fff;border:2px solid ' + BLU, 'data-form': 'noleggio' },
    h('h3', { stile: 'font-size:20px;margin:0' }, sv ? 'Cambia «' + (mz ? mz.nome : sv.nome) + '»' : 'Nuovo kart a noleggio'),
    avviso(b),
    campo('Che kart è?', inp(b, 'kart', { ph: 'es. SODI Sport 390', id: 'kart', largo: true })),
    riga(campo('Minuti di un turno', inp(b, 'durata', { im: 'numeric', id: 'durata', w: 160 })), campo('Quanti kart hai', inp(b, 'quanti', { im: 'numeric', id: 'quanti', w: 160 }))),
    h('div', { stile: 'display:flex;flex-direction:column;gap:10px' }, h('b', { stile: 'font-size:17px' }, 'Prezzi'), ...prezzi,
      h('button', { class: 'btn', id: 'fac-pacchetto', stile: 'min-height:48px;padding:0 20px;border-radius:999px;font-size:16px;align-self:flex-start', onClick: () => {
        const n = Math.max(0, ...b.pacchetti.map(p => Math.round(num(p.turni) || 0))) + 1; b.pacchetti.push({ turni: String(n), euro: '' }); c.ridisegna(); } }, '+ Prezzo per più turni'),
      h('span', { class: 'piccolo' }, 'Esempio: 1 turno 15 €, 3 turni 35 €. Il pilota sceglie quando prenota.')),
    riga(campo('Età minima', inp(b, 'eta', { im: 'numeric', id: 'eta', w: 160 }), 'facoltativa'), campo('Altezza minima (cm)', inp(b, 'altezza', { im: 'numeric', id: 'altezza', w: 160 }), 'facoltativa')),
    bottoni(h('button', { class: 'btn pieno', id: 'fac-nol-salva', stile: STILE.grande, onClick: salva }, sv ? 'Salva' : 'Metti online'),
      h('button', { class: 'btn', stile: STILE.grande, onClick: () => chiudi(c) }, 'Annulla')));
}
function bozzaAccesso(sede, sv) {
  const fasce = sv ? sv.fasce || [] : [], g = fasce.find(f => /giornata/i.test(f.nome)) || fasce[0], m = fasce.find(f => f !== g);
  return { tipo: 'accesso', giornata: g && A.prezzoFascia(g) != null ? testoNum(A.prezzoFascia(g)) : '', mezza: m && A.prezzoFascia(m) != null ? testoNum(A.prezzoFascia(m)) : '', posti: String(sv ? sv.capacita || 20 : 20),
    da: g ? g.inizio : ((sede.cfg.orari.fasce || [])[0] || {}).da || '09:00', a: g ? g.fine : ((sede.cfg.orari.fasce || []).slice(-1)[0] || {}).a || '18:00', mezzaFine: m ? m.fine : '13:00' };
}
function formAccesso(c, sede, sv) {
  const b = st.b;
  const salva = () => {
    const pg = num(b.giornata), pm = num(b.mezza), posti = num(b.posti);
    if (!(pg > 0)) return errore(c, 'Scrivi il prezzo della giornata intera.');
    if (!(posti > 0)) return errore(c, 'Scrivi quanti piloti al massimo in un giorno.');
    c.F.scriviSede(c.pid, s => {
      const pista = s.risorse.find(r => /pista|tracciato/i.test(r.nome || '')) || s.risorse[0];
      if (!s.tipologie.find(t => t.id === 'kart-proprio')) s.tipologie.push({ id: 'kart-proprio', nome: 'Kart proprio', categoria: 'Kart', risorsa: pista.id, classe: 'racing', propri: true });
      let v = sv && s.servizi.find(x => x.id === sv.id);
      if (!v) { v = A.nuovoServizio({ id: nid(s, 'sv'), nome: 'Prove libere con il tuo kart', tipologia: 'kart-proprio', risorsa: pista.id, riservaCassa: 0, online: true, stato: 'Pubblicato', giaPubblicato: true, varianti: [] }, s.cfg.orari.fasce); s.servizi.push(v); }
      const giorni = GIORNI.map(([g]) => g).filter(g => !(s.cfg.orari.chiusura || []).includes(g));
      const vecchie = v.fasce || [], fg = vecchie.find(f => /giornata/i.test(f.nome)) || {}, fm = vecchie.find(f => f !== fg && /mezza|mattina/i.test(f.nome)) || {};
      v.fasce = [{ ...fg, id: fg.id || 'giornata', nome: 'Giornata intera', inizio: b.da, fine: b.a, giorni: fg.giorni || giorni, posti: null, prezzo: { modo: 'importo', euro: pg } }];
      if (pm > 0) v.fasce.push({ ...fm, id: fm.id || 'mezza', nome: 'Mezza giornata', inizio: b.da, fine: b.mezzaFine || '13:00', giorni: fm.giorni || giorni, posti: null, prezzo: { modo: 'importo', euro: pm } });
      v.varianti = v.fasce.map(f => ({ id: f.id, nome: f.nome, turni: 1, prezzo: f.prezzo }));
      Object.assign(v, { capacitaModo: 'giorno', capacita: posti, durata: Math.max(1, A.minuti(v.fasce[0])) });
    });
    st.aperto = null; st.b = null;
    fatto(c, sv ? 'Prezzi e orari salvati: sono già online' : 'Aperto: i piloti con il loro kart possono prenotare');
  };
  return h('div', { stile: STILE.scheda + ';background:#fff;border:2px solid ' + BLU, 'data-form': 'accesso' },
    h('h3', { stile: 'font-size:20px;margin:0' }, 'Pista per chi ha il suo kart'),
    avviso(b),
    riga(campo('Giornata intera (€ a pilota)', inp(b, 'giornata', { im: 'decimal', id: 'giornata', w: 200 })),
      campo('Mezza giornata (€)', inp(b, 'mezza', { im: 'decimal', id: 'mezza', w: 200 }), 'facoltativa'),
      campo('Piloti al massimo in un giorno', inp(b, 'posti', { im: 'numeric', id: 'posti', w: 200 }))),
    riga(campo('Dalle', inp(b, 'da', { tipo: 'time', id: 'da', w: 160 })), campo('Alle', inp(b, 'a', { tipo: 'time', id: 'a', w: 160 })),
      campo('La mezza giornata finisce alle', inp(b, 'mezzaFine', { tipo: 'time', id: 'mezzaFine', w: 160 }))),
    h('p', { class: 'piccolo' }, 'Categorie, requisiti e gruppi restano quelli proposti: li cambi, se serve, in Accesso pista.'),
    bottoni(h('button', { class: 'btn pieno', id: 'fac-pro-salva', stile: STILE.grande, onClick: salva }, sv ? 'Salva' : 'Apri ai kart dei piloti'),
      h('button', { class: 'btn', stile: STILE.grande, onClick: () => chiudi(c) }, 'Annulla')));
}

// ---------- Accessori (sede.extra): si prenotano con il turno, si pagano in pista
const SUGGERITI = [
  ['Casco', 'a pilota', 'noleggio'], ['Sottocasco', 'a pilota', 'tutti'], ['Tuta', 'a pilota', 'noleggio'], ['Guanti', 'a pilota', 'noleggio'],
  ['Video del turno', 'a pilota', 'noleggio'], ['Transponder a noleggio', 'a pilota', 'proprio'], ['Treno di gomme', 'a prenotazione', 'proprio'],
  ['Miscela', 'a prenotazione', 'proprio'], ['Box o gazebo', 'a prenotazione', 'proprio'],
];
const nomeEx = (e) => (e.nome && (e.nome.it || e.nome)) || '';
const svAcc = (sede, e) => {   // servizi a cui vale l'accessorio: elenco scelto, altrimenti la vecchia regola «per»
  const l = vendibili(sede);
  if (Array.isArray(e.servizi) && e.servizi.length) return l.filter(v => e.servizi.includes(v.id));
  return e.per === 'kart-proprio' ? l.filter(v => proprioSv(sede, v)) : e.per === 'noleggio' ? l.filter(v => !proprioSv(sede, v)) : l;
};
const nomeBase = (sede, v) => proprioSv(sede, v) ? 'Kart proprio' : ((mezzoDi(sede, v) || {}).nome || v.nome.replace(/ · \d+ minuti$/, ''));
/** Nome corto del servizio; se due servizi hanno lo stesso kart si aggiungono i minuti (es. «Kart 390 · 10 min»). */
const nomeBreve = (sede, v) => { const n = nomeBase(sede, v); return vendibili(sede).filter(x => nomeBase(sede, x) === n).length > 1 && !proprioSv(sede, v) ? n + ' · ' + v.durata + ' min' : n; };
function accessori(c, sede, puo) {
  const lista = (sede.extra || []).filter(e => !e.archiviato && !e.attrezzatura);
  return h('section', { stile: STILE.box, 'data-facile': 'accessori' },
    h('div', null, h('h2', { stile: STILE.tit }, 'Accessori'),
      h('p', { stile: 'margin:4px 0 0;font-size:17px;color:#636366' }, 'Casco, tuta, video, gomme… Il pilota li aggiunge quando prenota e li paga in pista.')),
    lista.length ? null : h('p', { stile: 'font-size:18px;margin:0' }, 'Nessun accessorio. Tocca «Aggiungi» e scegli dall’elenco.'),
    ...lista.map(e => schedaAccessorio(c, sede, e, puo)),
    st.aperto === 'ex-nuovo' ? (st.b ? formAccessorio(c, sede, null) : sceltaAccessorio(c, sede, lista)) : null,
    puo && !st.aperto ? h('button', { class: 'btn pieno', id: 'fac-ex-aggiungi', stile: STILE.grande + ';align-self:flex-start', onClick: () => { st.aperto = 'ex-nuovo'; st.b = null; c.ridisegna(); } }, '+ Aggiungi un accessorio') : null);
}
function bozzaEx(sede, nome, unita, per) {
  const l = vendibili(sede), ids = per === 'tutti' ? [] : l.filter(v => (per === 'proprio') === proprioSv(sede, v)).map(v => v.id);
  return { nome, prezzo: '', unita, servizi: ids.length === l.length ? [] : ids, quanti: '30', note: '' };
}
function sceltaAccessorio(c, sede, lista) {
  const gia = new Set(lista.map(e => nomeEx(e).toLowerCase()));
  return h('div', { stile: STILE.scheda + ';background:#fff;border:2px solid ' + BLU, 'data-scegli-ex': '' },
    h('h3', { stile: 'font-size:20px;margin:0' }, 'Quale accessorio?'),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px' },
      SUGGERITI.filter(([n]) => !gia.has(n.toLowerCase())).map(([n, u, p]) => h('button', { type: 'button', stile: STILE.tessera, 'data-suggerito': n, onClick: () => { st.b = bozzaEx(sede, n, u, p); c.ridisegna(); } }, n)),
      h('button', { type: 'button', stile: STILE.tessera, 'data-suggerito': 'altro', onClick: () => { st.b = bozzaEx(sede, '', 'a pilota', 'tutti'); c.ridisegna(); } }, 'Un altro', h('span', { stile: 'font-size:15px;font-weight:400;color:#636366' }, 'lo scrivi tu'))),
    bottoni(h('button', { class: 'btn', stile: STILE.grande, onClick: () => chiudi(c) }, 'Annulla')));
}
function schedaAccessorio(c, sede, e, puo) {
  if (st.aperto === e.id && st.b) return formAccessorio(c, sede, e);
  const per = svAcc(sede, e), tutti = per.length === vendibili(sede).length, on = !!e.attivo;
  const toggle = () => { c.F.scriviSede(c.pid, s => { const x = s.extra.find(y => y.id === e.id); x.attivo = !x.attivo; });
    fatto(c, on ? '«' + nomeEx(e) + '» spento: non si può più aggiungere' : '«' + nomeEx(e) + '» online: si aggiunge prenotando'); };
  return h('article', { stile: STILE.scheda, 'data-ex': e.id },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center' }, h('b', { stile: 'font-size:20px' }, nomeEx(e)),
      puo ? interruttore(on, 'fac-ex-on-' + e.id, 'Online: ' + nomeEx(e), toggle) : h('span', null, on ? 'Online' : 'Spento')),
    h('span', { stile: 'font-size:17px;color:#3A3A3C' }, (e.prezzo == null ? 'prezzo da mettere' : eur(e.prezzo) + ' ' + (/^a /.test(e.unita || '') ? e.unita : 'a ' + (e.unita || 'prenotazione'))) + ' · ' + (e.capacitaGiorno || 0) + ' al giorno'),
    h('span', { stile: 'font-size:17px;color:#3A3A3C' }, 'Con: ' + (tutti ? 'tutto quello che vendi' : per.map(v => nomeBreve(sede, v)).join(', ') || 'nessun servizio')),
    puo && !st.aperto ? h('button', { class: 'btn', 'data-cambia-ex': e.id, stile: 'min-height:48px;padding:0 22px;font-size:17px;border-radius:999px;align-self:flex-start', onClick: () => {
      st.aperto = e.id; st.b = { nome: nomeEx(e), prezzo: testoNum(e.prezzo), unita: /pilota|persona/.test(e.unita || '') ? 'a pilota' : 'a prenotazione', servizi: tutti ? [] : per.map(v => v.id), quanti: String(e.capacitaGiorno || 0), note: e.condizioni ? e.condizioni.it || '' : '' }; c.ridisegna(); } }, 'Cambia') : null);
}
function formAccessorio(c, sede, e) {
  const b = st.b, l = vendibili(sede);
  const salva = () => {
    const prezzo = num(b.prezzo), quanti = num(b.quanti);
    if (!b.nome.trim()) return errore(c, 'Scrivi il nome dell’accessorio.');
    if (!(prezzo >= 0) || prezzo === null) return errore(c, 'Scrivi il prezzo (0 se è compreso).');
    if (!(quanti > 0)) return errore(c, 'Scrivi quanti ne puoi dare in un giorno.');
    const servizi = b.servizi.length === l.length ? [] : b.servizi.slice();
    const nome = b.nome.trim();
    c.F.scriviSede(c.pid, s => {
      s.extra = s.extra || [];
      let x = e && s.extra.find(y => y.id === e.id);
      if (!x) { x = { id: 'ex' + Date.now().toString(36), attivo: true, fornitore: 'Circuito', incassa: 'Circuito · in pista' }; s.extra.push(x); }
      Object.assign(x, { nome: { it: nome, en: x.nome && x.nome.it === nome ? x.nome.en : '' }, per: 'tutti', prezzo, unita: b.unita, capacitaGiorno: Math.round(quanti),
        condizioni: { it: b.note.trim(), en: x.condizioni && x.condizioni.it === b.note.trim() ? x.condizioni.en : '' } });
      if (servizi.length) x.servizi = servizi; else delete x.servizi;
    });
    st.aperto = null; st.b = null;
    fatto(c, e ? '«' + nome + '» salvato' : '«' + nome + '» online: il pilota lo aggiunge prenotando');
  };
  const scelti = (id) => !b.servizi.length || b.servizi.includes(id);
  const tocca = (id) => { const tutti = l.map(v => v.id); let x = b.servizi.length ? b.servizi.slice() : tutti.slice();
    x = x.includes(id) ? x.filter(y => y !== id) : [...x, id]; b.servizi = x.length === tutti.length ? [] : x; c.ridisegna(); };
  return h('div', { stile: STILE.scheda + ';background:#fff;border:2px solid ' + BLU, 'data-form': 'accessorio' },
    h('h3', { stile: 'font-size:20px;margin:0' }, e ? 'Cambia «' + nomeEx(e) + '»' : 'Nuovo accessorio'),
    avviso(b),
    riga(campo('Nome', inp(b, 'nome', { id: 'ex-nome', w: 320, ph: 'es. Casco' })), campo('Prezzo (€)', inp(b, 'prezzo', { im: 'decimal', id: 'ex-prezzo', w: 160, ph: 'es. 5' }))),
    h('div', { stile: 'display:flex;flex-direction:column;gap:8px' }, h('b', { stile: 'font-size:17px' }, 'Il prezzo vale'),
      h('div', { role: 'radiogroup', 'aria-label': 'Il prezzo vale', stile: 'display:flex;gap:8px;flex-wrap:wrap' }, [['a pilota', 'Per ogni pilota'], ['a prenotazione', 'Una volta per prenotazione']].map(([k, t]) =>
        h('button', { type: 'button', role: 'radio', 'aria-checked': String(b.unita === k), 'data-unita': k, stile: STILE.chip(b.unita === k), onClick: () => { b.unita = k; c.ridisegna(); } }, t)))),
    l.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' }, h('b', { stile: 'font-size:17px' }, 'Si può aggiungere a'),
      h('div', { role: 'group', 'aria-label': 'Si può aggiungere a', stile: 'display:flex;gap:8px;flex-wrap:wrap' }, l.map(v =>
        h('button', { type: 'button', 'aria-pressed': String(scelti(v.id)), 'data-per': v.id, stile: STILE.chip(scelti(v.id)), onClick: () => tocca(v.id) }, nomeBreve(sede, v)))),
      h('span', { class: 'piccolo' }, 'Tocca per togliere o rimettere. Tutti accesi = vale per tutto quello che vendi.')) : null,
    riga(campo('Quanti ne puoi dare in un giorno', inp(b, 'quanti', { im: 'numeric', id: 'ex-quanti', w: 200 }))),
    campo('Una nota per il pilota', inp(b, 'note', { id: 'ex-note', largo: true, ph: 'es. taglie dalla S alla XL' }), 'facoltativa'),
    bottoni(h('button', { class: 'btn pieno', id: 'fac-ex-salva', stile: STILE.grande, onClick: salva }, e ? 'Salva' : 'Metti online'),
      h('button', { class: 'btn', stile: STILE.grande, onClick: () => chiudi(c) }, 'Annulla')));
}

// ---------- Foto e logo
function fotoLogo(c, sede, puo) {
  const gr = sede.cfg.grafica || {};
  // KPD-MIGRA-01: anteprima subito (st.anteprima), prima ancora del caricamento; resta finché il server non conferma
  const foto = (st.anteprima || {}).foto || (sede.portale || {}).foto || (gr.copertina || {}).url, logo = (st.anteprima || {}).logo || (sede.portale || {}).logo || (gr.logo || {}).url;
  const carica = async (k, f) => {
    if (!f) return;
    const formato = k === 'foto' ? 'copertina' : 'logo';
    let pronto;
    try { pronto = await I.prepara(f, formato); } catch (e) { return fatto(c, e.message); }
    if (!pronto) return;                                              // ritaglio annullato
    st.anteprima = { ...(st.anteprima || {}), [k]: pronto.anteprima }; st.caricando = k; c.ridisegna();
    try {
      const url = await c.F.caricaFotoCircuito(c.pid, formato, pronto.file);
      await c.F.scriviSede(c.pid, s => { s.cfg.grafica = s.cfg.grafica || { foto: [] }; s.cfg.grafica[formato] = { nome: f.name, url }; s.portale[k === 'foto' ? 'foto' : 'logo'] = url; });
      delete st.anteprima[k];                                         // da qui si vede quella salvata sul server
      st.caricando = null; fatto(c, k === 'foto' ? 'Foto cambiata: la vedono subito i piloti su KeiPaddock' : 'Logo cambiato: lo vedono subito i piloti su KeiPaddock');
    } catch (e) { st.caricando = null; delete st.anteprima[k]; fatto(c, 'Non caricata: ' + e.message); }
  };
  const bottone = (k, et) => puo ? h('label', { class: 'btn pieno', stile: STILE.grande + ';display:inline-flex;align-items:center;cursor:pointer;align-self:flex-start', for: 'fac-' + k },
    st.caricando === k ? 'Carico…' : et, h('input', { id: 'fac-' + k, type: 'file', accept: I.ACCETTA, stile: 'position:absolute;width:1px;height:1px;opacity:0', onChange: e => { const f = e.target.files[0]; e.target.value = ''; carica(k, f); } })) : null;
  return h('section', { stile: STILE.box, 'data-facile': 'copertina' },
    h('h2', { stile: STILE.tit }, 'Copertina e logo'),
    h('div', { stile: 'display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start' },
      h('div', { stile: 'display:flex;flex-direction:column;gap:10px' },
        foto ? h('img', { src: foto, alt: 'Foto della pista', stile: 'width:280px;height:170px;object-fit:cover;border-radius:16px' }) : h('div', { stile: 'width:280px;height:170px;border-radius:16px;background:#EEE;display:flex;align-items:center;justify-content:center;color:#666' }, 'Nessuna foto'),
        bottone('foto', foto ? 'Cambia la foto' : 'Metti la foto')),
      h('div', { stile: 'display:flex;flex-direction:column;gap:10px' },
        logo ? h('img', { src: logo, alt: 'Logo', stile: 'width:170px;height:170px;object-fit:contain;border-radius:16px;background:#F5F5F7' }) : h('div', { stile: 'width:170px;height:170px;border-radius:16px;background:#EEE;display:flex;align-items:center;justify-content:center;color:#666' }, 'Nessun logo'),
        bottone('logo', logo ? 'Cambia il logo' : 'Metti il logo'))),
    h('p', { class: 'piccolo' }, 'La foto e il logo li vedono i piloti su KeiPaddock. Va bene qualsiasi foto, anche dall’iPhone: la sistemiamo noi, tu scegli solo cosa far vedere.'));
}

// ---------- Orari
function orari(c, sede, puo) {
  const o = sede.cfg.orari || { fasce: [], chiusura: [] };
  const aperto = st.aperto === 'orari' && st.b;
  const testo = () => { const g = GIORNI.filter(([n]) => !(o.chiusura || []).includes(n)).map(([, t]) => t).join(' '); return (g || 'Nessun giorno') + ' · ' + ((o.fasce || []).filter(f => !f.giorni).map(f => f.da + '–' + f.a).join(', ') || 'orari da mettere'); };
  const apri = () => { const f = (o.fasce || []).filter(x => !x.giorni); st.aperto = 'orari'; st.b = { aperti: GIORNI.map(([g]) => g).filter(g => !(o.chiusura || []).includes(g)), mDa: (f[0] || {}).da || '09:00', mA: (f[0] || {}).a || '13:00', pDa: (f[1] || {}).da || '15:00', pA: (f[1] || {}).a || '19:00', pomeriggio: f.length > 1 || !f.length }; c.ridisegna(); };
  const salva = () => {
    const b = st.b; if (!b.aperti.length) return fatto(c, 'Scegli almeno un giorno di apertura');
    c.F.scriviSede(c.pid, s => { const altre = (s.cfg.orari.fasce || []).filter(x => x.giorni);   // fasce speciali (es. sera solo nel weekend) restano
      s.cfg.orari.fasce = [{ id: 'mat', nome: 'Mattina', da: b.mDa, a: b.mA }, ...(b.pomeriggio ? [{ id: 'pom', nome: 'Pomeriggio', da: b.pDa, a: b.pA }] : []), ...altre];
      s.cfg.orari.chiusura = GIORNI.map(([g]) => g).filter(g => !b.aperti.includes(g)); });
    st.aperto = null; st.b = null; fatto(c, 'Orari salvati: i turni seguono i nuovi orari');
  };
  const b = st.b;
  return h('section', { stile: STILE.box, 'data-facile': 'orari' },
    h('h2', { stile: STILE.tit }, 'Quando sei aperto'),
    aperto ? h('div', { stile: 'display:flex;flex-direction:column;gap:14px' },
      h('div', { role: 'group', 'aria-label': 'Giorni di apertura', stile: 'display:flex;gap:8px;flex-wrap:wrap' }, GIORNI.map(([g, t]) => {
        const on = b.aperti.includes(g);
        return h('button', { type: 'button', 'aria-pressed': String(on), 'data-giorno': g, stile: 'min-width:64px;min-height:56px;border-radius:16px;border:0;font-size:18px;font-weight:600;cursor:pointer;' + (on ? 'background:var(--az,#E61E27);color:#fff' : 'background:#EEE;color:#333'),
          onClick: () => { b.aperti = on ? b.aperti.filter(x => x !== g) : [...b.aperti, g]; c.ridisegna(); } }, t); })),
      h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end' }, campo('Mattina dalle', inp(b, 'mDa', { tipo: 'time', id: 'mDa' })), campo('alle', inp(b, 'mA', { tipo: 'time', id: 'mA' }))),
      h('label', { stile: 'display:flex;gap:10px;align-items:center;font-size:18px' }, h('input', { type: 'checkbox', checked: b.pomeriggio ? true : null, stile: 'width:26px;height:26px', onChange: e => { b.pomeriggio = e.target.checked; c.ridisegna(); } }), 'Aperto anche il pomeriggio'),
      b.pomeriggio ? h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end' }, campo('Pomeriggio dalle', inp(b, 'pDa', { tipo: 'time', id: 'pDa' })), campo('alle', inp(b, 'pA', { tipo: 'time', id: 'pA' }))) : null,
      h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
        h('button', { class: 'btn pieno', id: 'fac-ora-salva', stile: STILE.grande, onClick: salva }, 'Salva gli orari'),
        h('button', { class: 'btn', stile: STILE.grande, onClick: () => { st.aperto = null; st.b = null; c.ridisegna(); } }, 'Annulla')))
      : h('p', { stile: 'font-size:20px;margin:0' }, testo()),
    !aperto && puo ? h('button', { class: 'btn pieno', id: 'fac-ora-modifica', stile: STILE.grande + ';align-self:flex-start', onClick: apri }, 'Cambia gli orari') : null);
}

// Salvo 11/12/2026 (stile Airbnb): una cosa per schermata, con «Avanti». 1 Foto e logo · 2 Cosa vendi · 3 Accessori · 4 Orari · 5 Fatto.
// TheFork (Salvo 12/12/2026): Le mie foto · Profilo · Servizi (panoramica e «Crea un servizio» a 5 passi) · Accessori · Esperienze ed eventi · Orari · Pagina pubblica.
const PASSI = [['foto', 'Le mie foto'], ['profilo', 'Profilo'], ['servizi', 'Servizi'], ['accessori', 'Accessori'], ['esperienze', 'Esperienze ed eventi'], ['orari', 'Orari'], ['fatto', 'Fatto']];
let passo = 'foto', ultimoIndirizzo = null;
function riepilogo(c, sede) {
  const p = sede.portale || {}, on = vendibili(sede).filter(online), nEx = (sede.extra || []).filter(e => e.attivo && !e.archiviato && !e.attrezzatura).length;
  const voce = (ok, testo, dove) => h('li', { stile: 'display:flex;gap:12px;align-items:center;font-size:18px;padding:10px 0;border-bottom:1px solid #E5E5EA', 'data-controllo': dove },
    h('span', { 'aria-hidden': 'true', stile: 'width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;color:#fff;font-weight:700;background:' + (ok ? '#34C759' : '#C7C7CC') }, ok ? '✓' : ''),
    h('span', { stile: 'flex:1' }, testo), ok ? null : h('button', { class: 'btn', stile: 'min-height:44px;padding:0 18px;border-radius:999px', onClick: () => vai(c, dove) }, 'Sistema'));
  return h('section', { stile: STILE.box, 'data-facile': 'fatto' },
    h('h2', { stile: STILE.tit }, on.length ? 'La tua pista è pronta' : 'Manca poco'),
    h('ul', { stile: 'list-style:none;margin:0;padding:0' },
      voce(/^https:/.test(p.foto || ''), 'Foto della pista', 'foto'), voce(/^https:/.test(p.logo || ''), 'Logo', 'foto'), voce(!!TF.profiloDi(sede).trasporti, 'Come arrivare (Profilo)', 'profilo'),
      voce(on.length > 0, on.length ? (on.length === 1 ? '1 cosa in vendita online' : on.length + ' cose in vendita online') : 'Niente in vendita online', 'servizi'),
      voce(true, nEx ? (nEx === 1 ? '1 accessorio' : nEx + ' accessori') : 'Nessun accessorio (facoltativi)', 'accessori'),
      voce((sede.cfg.orari.fasce || []).length > 0, 'Orari di apertura', 'orari')),
    p.pubblicato && p.slug ? h('p', { stile: 'font-size:18px;margin:0' }, 'I piloti la vedono qui: ', h('a', { href: 'https://keipaddock.com/circuito/' + p.slug + '/', target: '_blank', rel: 'noopener' }, 'keipaddock.com/circuito/' + p.slug))
      : h('p', { stile: 'font-size:18px;margin:0' }, 'KeiPRO mette online la tua pagina appena è pronta: ti avvisiamo noi.'),
    h('p', { stile: 'font-size:16px;margin:0;color:#636366' }, 'Meccanici, team, coach e fotografi che lavorano da te li approvi in «Professionisti».'));
}
function vai(c, id) { passo = id; c.vai('#/p/' + c.pid + '/facile/' + id); }
function pagina(c) {
  const sede = c.dati && c.dati.sede;
  if (!sede) return h('div', null, testata(c, 'facile', 'La tua pista'), h('p', { class: 'testo2' }, 'Dati del circuito non disponibili.'));
  const idc = c.id === 'vendi' ? 'servizi' : c.id;   // vecchi collegamenti a «Cosa vendi»
  if (idc && PASSI.some(x => x[0] === idc) && c.id !== ultimoIndirizzo) passo = idc;
  if (passo === 'vendi') passo = 'servizi';
  ultimoIndirizzo = c.id || null;
  const puoCat = puoPartner(c.ctx, 'catalogo.modifica') && puoPartner(c.ctx, 'prezzi.varia'), puoSede = puoPartner(c.ctx, 'sede.configura'), puoOrari = puoPartner(c.ctx, 'calendario.configura');
  const n = PASSI.findIndex(x => x[0] === passo), prec = PASSI[n - 1], succ = PASSI[n + 1];
  const U = { st, fatto, formAccesso, bozzaAccesso };
  const corpo = { foto: () => TF.fotoPanel(c, sede, puoSede, U, fotoLogo(c, sede, puoSede)), profilo: () => TF.profiloPanel(c, sede, puoSede, U), servizi: () => TF.serviziPanel(c, sede, puoCat, U),
    accessori: () => accessori(c, sede, puoCat), esperienze: () => TF.esperienzePanel(c, sede, puoSede, U), orari: () => orari(c, sede, puoOrari), fatto: () => riepilogo(c, sede) }[passo]();
  // HOST-01 (Salvo 12/12/2026, «come il gestionale di Airbnb»): l'editor della pista. A sinistra i riquadri con il riassunto, a destra quello scelto.
  const p = sede.portale || {}, on = vendibili(sede).filter(online), nEx = (sede.extra || []).filter(e => e.attivo && !e.archiviato && !e.attrezzatura).length;
  const fasce = (sede.cfg.orari.fasce || []).map(f => f.da + '–' + f.a).join(', ');
  const riassunto = {
    foto: () => h('div', { class: 'ed-foto' }, /^https:/.test(p.foto || '') ? h('img', { src: p.foto, alt: '' }) : h('span', null, 'Nessuna foto'), /^https:/.test(p.logo || '') ? h('img', { class: 'ed-logo', src: p.logo, alt: 'Logo' }) : null,
      h('small', { class: 'ed-n' }, TF.riassunti.foto(sede) + ' foto')),
    profilo: () => h('span', null, TF.riassunti.profilo(sede)),
    servizi: () => h('span', null, TF.riassunti.servizi(sede)),
    esperienze: () => h('span', null, TF.riassunti.esperienze(sede)),
    accessori: () => h('span', null, nEx ? (nEx === 1 ? '1 accessorio' : nEx + ' accessori') : 'Nessun accessorio'),
    orari: () => h('span', null, fasce || 'Orari da impostare'),
    fatto: () => h('span', null, p.pubblicato ? 'Online su keipaddock.com' : 'Non ancora online'),
  };
  const TITOLI = { foto: 'Le mie foto', profilo: 'Profilo della pista', servizi: 'Servizi', accessori: 'Accessori', esperienze: 'Esperienze ed eventi', orari: 'Orari', fatto: 'Pagina pubblica' };
  return h('div', { class: 'ed-pista', 'data-facile-pagina': '', 'data-passo': passo },
    h('aside', { class: 'ed-lista', 'aria-label': 'Parti della pista' },
      h('div', { class: 'ed-testa' }, h('h1', { class: 'h-pag' }, 'La tua pista'),
        p.pubblicato && p.slug ? h('a', { class: 'ed-mostra', href: 'https://keipaddock.com/#pista-' + p.slug, target: '_blank', rel: 'noopener' }, 'Mostra') : null),
      PASSI.map(([id]) => h('button', { type: 'button', class: 'ed-carta', 'data-vai-passo': id, 'aria-current': id === passo ? 'true' : null, onClick: () => { st.aperto = null; st.b = null; TF.st.wiz = null; TF.st.menu = null; vai(c, id); if (innerWidth <= 900) setTimeout(() => document.querySelector('.ed-pannello')?.scrollIntoView({ block: 'start' }), 50); } },
        h('b', null, TITOLI[id]), riassunto[id]()))),
    h('section', { class: 'ed-pannello', 'aria-label': TITOLI[passo] }, esitoDi('facile'), corpo));
}

export default { id: 'facile', titolo: 'La tua pista', icona: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', render(c) { return pagina(c); } };
