// KeiTiming · app a sé collegata a KeiPaddock (Salvo, 18/12/2026: «un keiTiming collegato a KeiPaddock, deve essere un'entità a sé»).
// Indirizzo /timing/ accanto al Manager: stesso accesso (stessa sessione del Manager su questo dominio), stesso database.
// La usano il banco della pista, il cronometrista e la direzione della gara; i permessi veri sono nel database (keitiming._puo_*).
// Pagine: #/ piste · #/p/<pista> corse di oggi · #/p/<pista>/c/<corsa> abbinamenti, giri e classifica · #/p/<pista>/transponder · #/p/<pista>/decoder
import { CONFIG } from '../config.js';
import { h } from '../core/ui.js';
import * as RM from '../core/remoto.js';
import * as T from '../core/timing.js';
import { lingua, cambiaLingua } from '../core/lingua.js';

const REALE = CONFIG.modo === 'reale';
const radice = document.getElementById('kt');

// ───────── testi in italiano e inglese ─────────
const EN = {
  'Piste': 'Tracks', 'Corse di oggi': "Today's sessions", 'Transponder': 'Transponders', 'Decoder': 'Decoders', 'Torna a KeiPaddock': 'Back to KeiPaddock',
  'Esci': 'Sign out', 'Dati dimostrativi': 'Demo data', 'Carico…': 'Loading…', 'Le tue piste': 'Your tracks',
  'Nessuna pista: KeiTiming lo usano il banco della pista, il cronometrista e la direzione della gara.': 'No tracks: KeiTiming is for the track desk, the timekeeper and race control.',
  'decoder': 'decoders', 'transponder': 'transponders', 'Nessuna corsa oggi su questa pista.': 'No sessions today at this track.',
  'Turno': 'Session', 'Mini GP': 'Mini GP', 'Gara': 'Race', 'piloti': 'drivers', 'con transponder': 'with transponder', 'codice': 'code',
  'in attesa': 'waiting', 'in pista': 'on track', 'verde': 'green', 'in gara': 'racing', 'da confermare': 'to confirm', 'confermata': 'confirmed', 'finita': 'finished',
  'TRANSPONDER · TEMPI UFFICIALI AL MILLESIMO': 'TRANSPONDERS · OFFICIAL TIMES TO THE THOUSANDTH', 'Classifica dai transponder': 'Classification from transponders',
  'Ordine per giro migliore': 'Order by best lap', 'giri': 'laps', 'giro': 'lap', 'migliore': 'best', 'senza transponder': 'no transponder',
  'Abbina': 'Pair', 'Cambia': 'Change', 'Togli': 'Remove', 'Chiudi': 'Close', 'Dal kart': 'From kart', 'Codice del transponder': 'Transponder code',
  'giro non valido': 'invalid lap',
  'Dai passaggi sul traguardo del decoder RACE RESULT della pista; le letture fantasma si scartano. Barrati: giri oltre 3 minuti (sosta ai box), non validi.':
    "From the passings on the finish line of the track's RACE RESULT decoder; ghost reads are dropped. Struck out: laps over 3 minutes (pit stop), invalid.",
  'TRANSPONDER DELLA PISTA': 'TRACK TRANSPONDERS', 'Codice': 'Code', 'Kart': 'Kart', 'attivo': 'active', '+ Aggiungi un transponder': '+ Add a transponder', 'Salva': 'Save', 'Salvato': 'Saved',
  'Un transponder per kart: quando un turno è su quel kart, si abbina con «Dal kart». Senza kart: transponder da dare al pilota.':
    'One transponder per kart: when a session is on that kart, pair it with “From kart”. Without a kart: a transponder handed to the driver.',
  'DECODER DELLA PISTA': 'TRACK DECODERS', 'collegato': 'connected', 'non collegato': 'not connected', 'ultimo passaggio': 'last passing', 'passaggi oggi': 'passings today',
  'Nessun decoder registrato su questa pista: lo registra KeiPRO.': 'No decoder registered at this track: KeiPRO registers it.',
  'Entra': 'Sign in', 'Email': 'Email', 'Password': 'Password', 'Accedi con l’account KeiPaddock.': 'Sign in with your KeiPaddock account.',
  'Cronometristi': 'Timekeepers', 'CRONOMETRISTI DELLA PISTA': 'TRACK TIMEKEEPERS', 'Aggiungi': 'Add', 'Email dell’account': 'Account email',
  'Nessun cronometrista.': 'No timekeepers.', 'dal': 'since', 'Aggiunto': 'Added',
  'Il cronometrista usa solo KeiTiming, non il banco. Si aggiunge con l’email del suo account KartLab Pro: se non ce l’ha, deve prima registrarsi.':
    'The timekeeper only uses KeiTiming, not the desk. Add them with the email of their KartLab Pro account: if they have none, they must sign up first.',
  'Li aggiunge e li toglie il titolare o l’amministratore della pista.': 'The track owner or administrator adds and removes them.',
  'Corsa non disponibile': 'Session not available', 'via': 'start', 'mai': 'never', 'simulatore': 'simulator',
};
const t = (s) => (lingua() === 'en' && EN[s]) || s;
const STATI = { attesa: 'in attesa', in_pista: 'in pista', verde: 'verde', in_gara: 'in gara', da_confermare: 'da confermare', confermata: 'confermata', finita: 'finita' };
const TIPI = { turno: 'Turno', minigp: 'Mini GP', gara: 'Gara' };
const pill = (testo, tono) => h('span', { class: 'kt-pill' + (tono ? ' ' + tono : '') }, testo);
const btn = (testo, onClick, attr = {}) => h('button', { type: 'button', class: 'btn' + (attr.pieno ? ' pieno' : ''), onClick, ...attr, pieno: null }, testo);
const ora = (iso) => iso ? new Date(iso).toLocaleTimeString(lingua() === 'en' ? 'en-GB' : 'it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : t('mai');
const metti = (el, ...figli) => { el.replaceChildren(...figli.flat().filter(Boolean)); };

// ───────── stato e ridisegno ─────────
const st = { timer: null, apri: null, cod: '', err: null, piste: null };
function ripeti(fn, ms) { clearInterval(st.timer); fn(); st.timer = setInterval(() => { if (!document.hidden) fn(); }, ms); }
function percorso() { const p = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean); return { pista: p[0] === 'p' ? p[1] : null, cosa: p[2] || null, id: p[3] || null }; }

function barra(pista) {
  const r = percorso(), corrente = (k) => (k === 'oggi' ? !r.cosa || r.cosa === 'c' : r.cosa === k) ? 'page' : null;
  return h('header', { class: 'kt-barra' },
    h('a', { href: '#/', class: 'kt-marchio' }, 'KeiTiming', pista ? h('small', null, pista.nome) : null),
    pista ? h('nav', { class: 'kt-nav', 'aria-label': 'KeiTiming' },
      h('a', { href: '#/p/' + pista.slug, 'aria-current': corrente('oggi') }, t('Corse di oggi')),
      h('a', { href: '#/p/' + pista.slug + '/transponder', 'aria-current': corrente('transponder') }, t('Transponder')),
      h('a', { href: '#/p/' + pista.slug + '/decoder', 'aria-current': corrente('decoder') }, t('Decoder')),
      h('a', { href: '#/p/' + pista.slug + '/cronometristi', 'aria-current': corrente('cronometristi') }, t('Cronometristi'))) : null,
    h('div', { class: 'kt-destra' },
      T.demoAttivo ? pill(t('Dati dimostrativi'), 'warn') : null,
      h('button', { type: 'button', class: 'btn-testo', id: 'kt-lingua', onClick: () => { cambiaLingua(lingua() === 'en' ? 'it' : 'en'); disegna(); } }, lingua() === 'en' ? 'IT' : 'EN'),
      h('a', { href: '../' + (T.demoAttivo ? '?demo' : ''), id: 'kt-keipaddock', class: 'btn' }, t('Torna a KeiPaddock')),
      REALE ? btn(t('Esci'), async () => { await RM.esci(); disegna(); }) : null));
}

// ───────── pagine ─────────
function paginaPiste(main) {
  metti(main, h('h1', { class: 'h-pag' }, t('Le tue piste')), h('p', { class: 'testo2' }, t('Carico…')));
  T.piste().then(l => {
    st.piste = l;
    if (l.length === 1 && !sessionStorage.getItem('kt-scelta')) { sessionStorage.setItem('kt-scelta', '1'); location.hash = '#/p/' + l[0].slug; return; }
    metti(main, h('h1', { class: 'h-pag' }, t('Le tue piste')),
      l.length ? h('div', { class: 'kt-griglia', id: 'kt-piste' }, l.map(p => h('a', { href: '#/p/' + p.slug, class: 'kt-scheda', 'data-pista': p.slug },
        h('b', null, p.nome), h('span', { class: 'testo2' }, p.decoder + ' ' + t('decoder') + ' · ' + p.transponder + ' ' + t('transponder')))))
        : h('p', { class: 'testo2', id: 'kt-nessuna' }, t('Nessuna pista: KeiTiming lo usano il banco della pista, il cronometrista e la direzione della gara.')));
  }, e => metti(main, h('p', { role: 'alert' }, e.message)));
}

function paginaOggi(main, slug) {
  ripeti(async () => {
    try {
      const l = await T.oggi(slug);
      metti(main, h('h1', { class: 'h-pag' }, t('Corse di oggi')),
        l.length ? h('div', { class: 'kt-griglia', id: 'kt-corse' }, l.map(c => h('a', { href: '#/p/' + slug + '/c/' + c.id, class: 'kt-scheda', 'data-corsa': c.id },
          h('span', { stile: 'display:flex;justify-content:space-between;gap:8px;align-items:center' }, h('b', null, t(TIPI[c.tipo] || c.tipo) + (c.kart ? ' · kart ' + c.kart : '')),
            pill(t(STATI[c.corsa] || c.corsa || ''), ['in_pista', 'verde', 'in_gara'].includes(c.corsa) ? 'ok' : c.corsa === 'da_confermare' ? 'warn' : '')),
          h('span', { class: 'testo2' }, (c.nome && c.tipo === 'gara' ? c.nome + ' · ' : '') + t('codice') + ' ' + (c.codice || '—') + ' · ' + c.piloti + ' ' + t('piloti')),
          h('span', null, h('span', { class: 'kt-num' }, String(c.abbinati)), ' ' + t('con transponder')))))
          : h('p', { class: 'testo2', id: 'kt-vuoto' }, t('Nessuna corsa oggi su questa pista.')));
    } catch (e) { metti(main, h('p', { role: 'alert' }, e.message)); }
  }, 3000);
}

const fai = (azione) => { st.apri = null; st.err = null; azione().then(() => disegna(), e => { st.err = { testo: e.message, il: Date.now() }; disegna(); }); };
function paginaCorsa(main, slug, id) {
  ripeti(async () => {
    if (st.apri && main.childNodes.length > 1) return;   /* modulo aperto: niente ridisegno mentre si scrive */
    try {
      const [c, giri, cl] = await Promise.all([T.corsa(id), T.giriTransponder(id), T.classificaTransponder(id).catch(() => [])]);
      metti(main, h('h1', { class: 'h-pag' }, t(TIPI[c.tipo] || c.tipo) + (c.kart ? ' · kart ' + c.kart : '') + (c.nome && c.tipo === 'gara' ? ' · ' + c.nome : '')),
        h('p', { class: 'testo2', stile: 'margin:0;display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, pill(t(STATI[c.corsa] || c.corsa || '')),
          t('codice') + ' ' + (c.codice || '—'), c.via_il ? ' · ' + t('via') + ' ' + ora(c.via_il) : null),
        classifica(c, cl), pannelloPiloti(c, giri));
    } catch (e) { metti(main, h('h1', { class: 'h-pag' }, t('Corsa non disponibile')), h('p', { role: 'alert' }, e.message)); }
  }, 1500);
}
function classifica(c, cl) {
  if ((cl || []).length < 2) return null;
  const gp = c.tipo !== 'turno';
  return h('section', { class: 'kt-pan', id: 'kt-classifica' }, h('p', { class: 'kt-etic' }, gp ? t('Classifica dai transponder') : t('Ordine per giro migliore')),
    cl.map(x => h('div', { class: 'kt-cl', 'data-pos': x.pos },
      h('span', { class: 'kt-num', stile: 'font-size:22px' }, String(x.pos)), h('span', { stile: 'font-size:17px;font-weight:600' }, x.nome || 'Pilota ' + x.numero),
      h('span', null, x.giri + ' ' + t('giri')),
      h('span', { class: 'kt-num' }, gp ? (x.pos === 1 ? T.tempo(x.totale_ms) : x.giri_dietro ? '+' + x.giri_dietro + ' ' + t(x.giri_dietro === 1 ? 'giro' : 'giri') : T.distacco(x.distacco_ms)) : T.tempo(x.best_ms)),
      h('span', { class: 'testo2 kt-num' }, gp ? t('migliore') + ' ' + T.tempo(x.best_ms) : x.pos === 1 ? '' : T.distacco(x.distacco_ms)))));
}
function pannelloPiloti(c, giri) {
  const chiuso = c.corsa === 'confermata', err = st.err && Date.now() - st.err.il < 10000 ? st.err.testo : null;
  const riga = (p) => {
    const aperto = st.apri === c.id + '-' + p.numero;
    return h('div', { 'data-pilota': p.numero, stile: 'padding:10px 0;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px' },
      h('div', { stile: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap' },
        h('span', { stile: 'display:flex;gap:12px;align-items:baseline;flex-wrap:wrap' }, h('span', { stile: 'font-size:18px;font-weight:600' }, p.nome || 'Pilota ' + p.numero),
          p.transponder ? pill('transponder ' + p.transponder, 'ok') : pill(t('senza transponder'), 'warn')),
        h('span', { stile: 'display:flex;gap:16px;align-items:baseline;flex-wrap:wrap' },
          h('span', null, h('span', { class: 'kt-num', stile: 'font-size:22px' }, String(p.fatti || 0)), ' ' + t('giri')),
          h('span', null, t('migliore') + ' ', h('span', { class: 'kt-num', stile: 'font-size:22px', 'data-best': p.numero }, T.tempo(p.best_ms))),
          chiuso || aperto ? null : btn(p.transponder ? t('Cambia') : t('Abbina'), () => { st.apri = c.id + '-' + p.numero; st.cod = ''; disegna(); }, { 'data-cambia': p.numero }))),
      p.giri && p.giri.length ? h('ol', { class: 'kt-giri', 'data-giri': p.numero }, p.giri.map(x => h('li', {
        class: (x.valido ? '' : 'nv') + (x.valido && x.ms === p.best_ms ? ' best' : ''), title: x.valido ? null : t('giro non valido') }, x.n + '. ' + T.tempo(x.ms)))) : null,
      aperto ? h('div', { 'data-form': p.numero, stile: 'display:flex;gap:10px;flex-wrap:wrap;align-items:end' },
        c.tipo === 'turno' && c.kart ? btn(t('Dal kart') + ' ' + c.kart, () => fai(() => T.abbinaTransponder(c.id, p.numero, null)), { pieno: true, 'data-dal-kart': p.numero }) : null,
        h('div', { class: 'campo', stile: 'min-width:180px' }, h('label', { for: 'kt-cod-' + p.numero }, t('Codice del transponder')),
          h('input', { id: 'kt-cod-' + p.numero, value: st.cod, autocomplete: 'off', onInput: e => { st.cod = e.target.value; }, stile: 'min-height:48px;font-size:18px' })),
        btn(t('Abbina'), () => { const cod = st.cod.trim(); if (cod) fai(() => T.abbinaTransponder(c.id, p.numero, cod)); }, { 'data-abbina': p.numero }),
        p.transponder ? btn(t('Togli'), () => fai(() => T.togliTransponder(c.id, p.numero)), { 'data-togli': p.numero }) : null,
        btn(t('Chiudi'), () => { st.apri = null; disegna(); })) : null);
  };
  return h('section', { class: 'kt-pan', id: 'kt-piloti' }, h('p', { class: 'kt-etic' }, t('TRANSPONDER · TEMPI UFFICIALI AL MILLESIMO')),
    err ? h('p', { role: 'alert', 'data-errore': '', stile: 'margin:0 0 8px;color:var(--stop);font-weight:600' }, err) : null,
    giri.map(riga),
    h('p', { class: 'testo2', stile: 'margin:10px 0 0;font-size:14px' }, t('Dai passaggi sul traguardo del decoder RACE RESULT della pista; le letture fantasma si scartano. Barrati: giri oltre 3 minuti (sosta ai box), non validi.')));
}

function paginaTransponder(main, slug) {
  metti(main, h('h1', { class: 'h-pag' }, t('Transponder')), h('p', { class: 'testo2' }, t('Carico…')));
  T.transponderPista(slug).then(l => {
    const righe = l.map(x => ({ codice: x.codice, kart: x.kart || '', attivo: x.attivo !== false, in_uso: !!x.in_uso }));
    let msg = null;
    const campo = (et, id, v, fn, mod) => h('div', { class: 'campo' }, h('label', { for: id }, et), h('input', { id, value: v, inputmode: mod || null, autocomplete: 'off', onInput: e => fn(e.target.value), stile: 'min-height:44px' }));
    const ridisegna = () => metti(main, h('h1', { class: 'h-pag' }, t('Transponder')),
      h('p', { class: 'testo2', stile: 'margin:0' }, t('Un transponder per kart: quando un turno è su quel kart, si abbina con «Dal kart». Senza kart: transponder da dare al pilota.')),
      h('section', { class: 'kt-pan', id: 'kt-transponder' }, h('p', { class: 'kt-etic' }, t('TRANSPONDER DELLA PISTA')),
        righe.map((r, i) => h('div', { 'data-riga': i, stile: 'display:grid;grid-template-columns:minmax(0,1.4fr) minmax(70px,.6fr) auto auto;gap:10px;align-items:end;padding:8px 0;border-top:1px solid var(--line)' },
          campo(t('Codice'), 'kt-c-' + i, r.codice, v => { r.codice = v; }), campo(t('Kart'), 'kt-k-' + i, r.kart, v => { r.kart = v; }, 'numeric'),
          h('label', { stile: 'display:flex;gap:8px;align-items:center;min-height:44px' }, h('input', { type: 'checkbox', checked: r.attivo, onChange: e => { r.attivo = e.target.checked; } }), t('attivo')),
          r.in_uso ? pill(t('in pista'), 'ok') : h('span'))),
        h('div', { stile: 'margin-top:12px' }, btn(t('+ Aggiungi un transponder'), () => { righe.push({ codice: '', kart: '', attivo: true }); ridisegna(); }))),
      msg ? h('p', { role: msg.err ? 'alert' : 'status', id: 'kt-esito', stile: msg.err ? 'color:var(--stop);font-weight:600' : '' }, msg.testo) : null,
      h('div', null, btn(t('Salva'), () => {
        const ok = righe.filter(r => r.codice.trim()).map(r => ({ codice: r.codice.trim(), kart: r.kart.trim() || null, uso: r.kart.trim() ? 'kart' : 'pilota', attivo: r.attivo }));
        T.impostaTransponder(slug, ok).then(() => { msg = { testo: t('Salvato') }; ridisegna(); }, e => { msg = { testo: e.message, err: true }; ridisegna(); });
      }, { pieno: true, id: 'kt-salva' })));
    ridisegna();
  }, e => metti(main, h('p', { role: 'alert' }, e.message)));
}

function paginaDecoder(main, slug) {
  ripeti(async () => {
    try {
      const l = await T.decoder(slug);
      metti(main, h('h1', { class: 'h-pag' }, t('Decoder')),
        l.length ? h('section', { class: 'kt-pan', id: 'kt-decoder' }, h('p', { class: 'kt-etic' }, t('DECODER DELLA PISTA')),
          l.map(d => h('div', { 'data-decoder': d.device_id, stile: 'display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--line)' },
            h('span', { stile: 'display:flex;flex-direction:column;gap:2px' }, h('b', null, d.nome || d.device_id), h('span', { class: 'testo2' }, d.device_id + (d.modalita === 'simulatore' ? ' · ' + t('simulatore') : ''))),
            h('span', { stile: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' },
              d.collegato_dal ? pill(t('collegato'), 'ok') : pill(t('non collegato'), 'stop'),
              h('span', null, t('ultimo passaggio') + ' ', h('span', { class: 'kt-num' }, ora(d.ultimo_passaggio))),
              h('span', null, t('passaggi oggi') + ' ', h('span', { class: 'kt-num' }, String(d.passaggi_oggi ?? '—')))))))
          : h('p', { class: 'testo2' }, t('Nessun decoder registrato su questa pista: lo registra KeiPRO.')));
    } catch (e) { metti(main, h('p', { role: 'alert' }, e.message)); }
  }, 5000);
}

function paginaCronometristi(main, slug) {
  let msg = null, email = '';
  const ridisegna = () => T.cronometristi(slug).then(r => {
    metti(main, h('h1', { class: 'h-pag' }, t('Cronometristi')),
      h('p', { class: 'testo2', stile: 'margin:0' }, t('Il cronometrista usa solo KeiTiming, non il banco. Si aggiunge con l’email del suo account KartLab Pro: se non ce l’ha, deve prima registrarsi.')),
      h('section', { class: 'kt-pan', id: 'kt-crono' }, h('p', { class: 'kt-etic' }, t('CRONOMETRISTI DELLA PISTA')),
        r.elenco.length ? r.elenco.map(x => h('div', { 'data-crono': x.email, stile: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--line)' },
          h('span', { stile: 'display:flex;flex-direction:column;gap:2px' }, h('b', null, x.nome || x.email), h('span', { class: 'testo2' }, (x.nome ? x.email + ' · ' : '') + t('dal') + ' ' + new Date(x.dal).toLocaleDateString(lingua() === 'en' ? 'en-GB' : 'it-IT'))),
          r.gestisci ? btn(t('Togli'), () => T.togliCronometrista(slug, x.utente).then(() => { msg = null; ridisegna(); }, e => { msg = { testo: e.message, err: true }; ridisegna(); }), { 'data-togli-crono': x.email }) : null))
          : h('p', { class: 'testo2', stile: 'margin:0' }, t('Nessun cronometrista.')),
        r.gestisci ? h('form', { id: 'kt-crono-form', stile: 'display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:12px', onSubmit: (e) => { e.preventDefault();
            T.aggiungiCronometrista(slug, email).then(() => { email = ''; msg = { testo: t('Aggiunto') }; ridisegna(); }, x => { msg = { testo: x.message, err: true }; ridisegna(); }); } },
          h('div', { class: 'campo', stile: 'min-width:260px;flex:1' }, h('label', { for: 'kt-crono-email' }, t('Email dell’account')),
            h('input', { id: 'kt-crono-email', type: 'email', value: email, autocomplete: 'off', onInput: e => { email = e.target.value; }, stile: 'min-height:44px' })),
          h('button', { type: 'submit', class: 'btn pieno', id: 'kt-crono-aggiungi' }, t('Aggiungi')))
          : h('p', { class: 'testo2', stile: 'margin:12px 0 0' }, t('Li aggiunge e li toglie il titolare o l’amministratore della pista.'))),
      msg ? h('p', { role: msg.err ? 'alert' : 'status', id: 'kt-crono-esito', stile: msg.err ? 'color:var(--stop);font-weight:600' : '' }, msg.testo) : null);
  }, e => metti(main, h('p', { role: 'alert' }, e.message)));
  metti(main, h('h1', { class: 'h-pag' }, t('Cronometristi')), h('p', { class: 'testo2' }, t('Carico…')));
  ridisegna();
}

// ───────── accesso: la stessa sessione del Manager; altrimenti si entra qui con lo stesso account ─────────
function paginaAccesso(main) {
  const f = h('form', { id: 'kt-accesso', class: 'kt-pan', stile: 'max-width:420px;display:flex;flex-direction:column;gap:12px', onSubmit: async (e) => {
    e.preventDefault(); const er = f.querySelector('[role=alert]'); er.textContent = '';
    try { await RM.accedi(f.email.value.trim(), f.password.value); disegna(); } catch (x) { er.textContent = x.message; } } },
    h('p', { class: 'testo2', stile: 'margin:0' }, t('Accedi con l’account KeiPaddock.')),
    h('div', { class: 'campo' }, h('label', { for: 'kt-email' }, t('Email')), h('input', { id: 'kt-email', name: 'email', type: 'email', autocomplete: 'username', required: true, stile: 'min-height:44px' })),
    h('div', { class: 'campo' }, h('label', { for: 'kt-pw' }, t('Password')), h('input', { id: 'kt-pw', name: 'password', type: 'password', autocomplete: 'current-password', required: true, stile: 'min-height:44px' })),
    h('p', { role: 'alert', stile: 'margin:0;color:var(--stop);font-weight:600' }),
    h('button', { type: 'submit', class: 'btn pieno grande' }, t('Entra')));
  metti(main, h('h1', { class: 'h-pag' }, 'KeiTiming'), f);
}

async function disegna() {
  clearInterval(st.timer);
  const main = h('main', { class: 'kt-main', id: 'kt-main' });
  const r = percorso();
  if (REALE && !RM.sessioneAttiva()) { metti(radice, barra(null), main); return paginaAccesso(main); }
  let pista = null;
  if (r.pista) { if (!st.piste) st.piste = await T.piste().catch(() => []); pista = st.piste.find(p => p.slug === r.pista) || { slug: r.pista, nome: r.pista }; }
  metti(radice, barra(pista), main);
  if (!pista) return paginaPiste(main);
  if (r.cosa === 'c' && r.id) return paginaCorsa(main, pista.slug, r.id);
  if (r.cosa === 'transponder') return paginaTransponder(main, pista.slug);
  if (r.cosa === 'decoder') return paginaDecoder(main, pista.slug);
  if (r.cosa === 'cronometristi') return paginaCronometristi(main, pista.slug);
  return paginaOggi(main, pista.slug);
}
window.addEventListener('hashchange', () => { st.apri = null; disegna(); });
document.title = 'KeiTiming';
if (REALE) RM.suCambioSessione(s => { if (!s) { clearInterval(st.timer); disegna(); } });   // SESSIONE-FINITA-01: accesso scaduto, si torna alla pagina di accesso invece di restare fermi
(REALE ? RM.ripristina(false) : Promise.resolve()).finally(disegna);
