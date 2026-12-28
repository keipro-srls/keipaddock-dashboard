// Direzione ed Economia › Calendario pagamenti (Salvo, 10/12/2026: «in economia mi serve un calendario con i pagamenti dei piloti abbonati»).
// Fonte: karting.abbonamenti (la stessa voce «Abbonamenti» del Box, sola lettura). Nessuna scrittura, nessuna chiamata a Stripe.
// Regole:
//   · solo abbonamenti pagati: pagamento vero (livemode), prezzo noto e maggiore di zero, niente omaggi (intervallo «omaggio» o «manuale-…»);
//   · prossimo addebito = fine del periodo pagato; poi si ripete ogni «durata_mesi» mesi (previsto, non garantito);
//   · disdetto a fine periodo: nessun addebito, il giorno di fine compare come «Termina»;
//   · in ritardo (past_due): Stripe non è riuscito ad addebitare, compare in evidenza;
//   · incassato: dal 10/12 (migrazione 20261210150000) i pagamenti VERI letti da Stripe ogni 15 minuti (keipaddock.pagamenti), con rimborsi
//     e pagamenti non riusciti; se lo storico non si legge si torna alla stima di prima (l'addebito che ha aperto il periodo in corso);
//   · provenienza (28/12, migrazione 20261228090000): da dove è partito il pagamento, KeiPaddock o KartLab; un rinnovo tiene quella del suo
//     abbonamento; se non si sa resta «Non nota». Vale solo per i pagamenti veri, non per i rinnovi previsti;
//   · un importo che non si legge resta «Importo non letto», mai zero.
import { h, stato, tabella } from '../../core/ui.js';
import * as L from '../../core/kartlab-lettura.js';
import { testa, riquadri } from './_kp.js';

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'];
const PIANI = { pro: 'Pro', racing: 'Racing', base: 'Base', plus: 'Plus', rental: 'Rental', pass: 'Pass 24H', pass24: 'Pass 24H' };
const TIPI = {
  previsto: { st: 'neu', parola: 'Previsto' },
  incassato: { st: 'ok', parola: 'Incassato' },
  ritardo: { st: 'warn', parola: 'In ritardo' },
  termina: { st: 'neu', parola: 'Termina' },
  verifica: { st: 'dec', parola: 'Da verificare' },
  nonriuscito: { st: 'warn', parola: 'Non riuscito' },
  rimborsato: { st: 'neu', parola: 'Rimborsato' },
};
const DA = { keipaddock: 'KeiPaddock', kartlab: 'KartLab' };
const ATTIVI = ['active', 'trialing', 'past_due'];
const st = { mese: null, lettura: null, chiesto: false, esito: '' };

const eur = (cent) => cent == null ? null : (cent / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const giorno = (d) => d.toISOString().slice(0, 10);
const nomeMese = (m) => { const [a, n] = m.split('-').map(Number); return MESI[n - 1] + ' ' + a; };
const spostaMese = (m, k) => { const [a, n] = m.split('-').map(Number); const d = new Date(Date.UTC(a, n - 1 + k, 1)); return d.toISOString().slice(0, 7); };
/** Stessa data k mesi dopo (31 gennaio + 1 mese = ultimo giorno di febbraio, come Stripe). */
function piuMesi(iso, k) {
  const d = new Date(iso), g = d.getUTCDate();
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, 1, d.getUTCHours(), d.getUTCMinutes()));
  const ultimo = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(g, ultimo));
  return t;
}
const pagato = (a) => a.livemode !== false && a.prezzo_cent !== 0 && a.intervallo !== 'omaggio' && !String(a.stripe_subscription || '').startsWith('manuale-');

/** Gli eventi di un mese («AAAA-MM») ricavati dagli abbonamenti. Esportata per le prove. */
export function eventiMese(abbonamenti, mese, oggi, reali) {
  const inizio = new Date(mese + '-01T00:00:00Z'), fine = new Date(Date.UTC(inizio.getUTCFullYear(), inizio.getUTCMonth() + 1, 1));
  const dentro = (d) => d >= inizio && d < fine;
  const ev = [];
  for (const a of abbonamenti || []) {
    if (!pagato(a) || !ATTIVI.includes(a.stato) || !a.fine_periodo) continue;
    const base = { email: a.email, piano: PIANI[a.piano] || a.piano || '—', importo: a.prezzo_cent ?? null, mesi: a.durata_mesi || null, team: a.team || null, fondatore: a.fondatore_numero || null };
    const fp = new Date(a.fine_periodo);
    // l'addebito che ha aperto il periodo in corso
    if (!reali && a.stato !== 'trialing' && a.durata_mesi) { const d = piuMesi(a.fine_periodo, -a.durata_mesi); if (dentro(d)) ev.push({ ...base, data: giorno(d), tipo: 'incassato', stima: true }); }
    if (a.disdetta_a_fine) { if (dentro(fp)) ev.push({ ...base, data: giorno(fp), tipo: 'termina' }); continue; }
    if (a.stato === 'past_due') { if (dentro(fp)) ev.push({ ...base, data: giorno(fp), tipo: 'ritardo' }); continue; }
    if (!a.durata_mesi) { if (dentro(fp)) ev.push({ ...base, data: giorno(fp), tipo: 'previsto' }); continue; }
    for (let k = 0; k < 60; k++) {   // al massimo 5 anni avanti
      const d = k === 0 ? fp : piuMesi(a.fine_periodo, k * a.durata_mesi);
      if (d >= fine) break;
      if (dentro(d)) ev.push({ ...base, data: giorno(d), tipo: d < new Date(oggi + 'T00:00:00Z') && k === 0 ? 'verifica' : 'previsto' });   // data passata ma ancora attivo: rinnovo non ancora arrivato da Stripe
    }
  }
  // pagamenti veri di Stripe (keipaddock.pagamenti): incassati, non riusciti e rimborsati, nel giorno di Roma
  for (const p of reali || []) {
    const data = new Date(p.quando).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    if (data.slice(0, 7) !== mese) continue;
    const base = { email: p.email || null, piano: PIANI[p.piano] || p.piano || (p.tipo === 'pass' ? 'Pass 24H' : '—'), importo: p.importo_cent, mesi: null, team: null, commissioni: p.commissioni_cent ?? null, vero: true, da: p.da };
    if (p.esito === 'fallito') { ev.push({ ...base, data, tipo: 'nonriuscito', motivo: p.motivo_fallito || null }); continue; }
    ev.push({ ...base, data, tipo: 'incassato' });
    if (p.rimborsato_cent > 0) ev.push({ ...base, data, tipo: 'rimborsato', importo: p.rimborsato_cent });
  }
  return ev.sort((x, y) => x.data.localeCompare(y.data) || String(x.email).localeCompare(String(y.email)));
}

/** Somma degli importi; null se anche uno solo non si legge (mai un totale falso). */
const somma = (ev) => ev.length && ev.every(e => e.importo != null) ? ev.reduce((s, e) => s + e.importo, 0) : (ev.length ? null : 0);

function griglia(ev, mese, oggi) {
  const [a, n] = mese.split('-').map(Number);
  const primo = (new Date(Date.UTC(a, n - 1, 1)).getUTCDay() + 6) % 7;   // lunedì = 0
  const giorni = new Date(Date.UTC(a, n, 0)).getUTCDate();
  const celle = [];
  for (let i = 0; i < primo; i++) celle.push(h('div', { class: 'cp-cella vuota', 'aria-hidden': 'true' }));
  for (let g = 1; g <= giorni; g++) {
    const data = mese + '-' + String(g).padStart(2, '0'), suoi = ev.filter(e => e.data === data);
    celle.push(h('div', { class: 'cp-cella' + (data === oggi ? ' oggi' : '') + (suoi.length ? ' piena' : ''), 'data-giorno': data },
      h('span', { class: 'cp-num' }, String(g), data === oggi ? h('span', { class: 'cp-oggi' }, 'oggi') : null),
      suoi.map(e => h('span', { class: 'cp-ev cp-' + e.tipo, title: TIPI[e.tipo].parola + ' · ' + e.email + ' · ' + e.piano + (e.importo != null ? ' · ' + eur(e.importo) : '') },
        h('b', null, e.importo != null ? eur(e.importo) : 'Importo non letto'), h('span', null, e.email)))));
  }
  return h('div', { class: 'cp-griglia', role: 'grid', 'aria-label': 'Calendario di ' + nomeMese(mese) },
    GIORNI.map(d => h('div', { class: 'cp-dow', role: 'columnheader' }, d)), celle);
}

/** Incassi veri da Stripe mese per mese (keipaddock.incassi_mesi), con «Aggiorna da Stripe». */
function incassiVeri(c) {
  if (!c.F.incassiMesi) return null;
  const d = c.F.incassiMesi();
  const aggiorna = async (b) => {
    b.disabled = true; st.esito = 'Leggo Stripe…'; c.ridisegna();
    try { const r = await c.F.aggiornaCassa(); st.esito = 'Stripe letto: ' + r.letti + ' pagamenti controllati.'; } catch (e) { st.esito = 'Stripe non letto: ' + e.message; }
    c.ridisegna();
  };
  const testaBlk = h('div', { class: 'cp-testa-incassi' }, h('h2', { class: 'h-blk' }, 'Incassi veri da Stripe'),
    d && d.letto_il ? h('span', { class: 'piccolo' }, 'letto alle ' + new Date(d.letto_il).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' })
      + ' del ' + new Date(d.letto_il).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit' })) : null,
    h('button', { class: 'btn', 'data-cp-aggiorna': '', onClick: (e) => aggiorna(e.currentTarget) }, 'Aggiorna da Stripe'));
  if (d === undefined || d === null) return h('section', { class: 'kp-blocco', 'data-cp-incassi': 'carica' }, testaBlk, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
  if (d.errore) return h('section', { class: 'kp-blocco', 'data-cp-incassi': 'errore' }, testaBlk, h('p', { class: 'nota-ruolo' }, 'Incassi non letti: ' + d.errore));
  const mesi = (d.mesi || []).slice(-6).reverse();
  const netto = (m) => m.lordo_cent == null || m.commissioni_cent == null ? null : m.lordo_cent - (m.rimborsi_cent || 0) - m.commissioni_cent;
  return h('section', { class: 'kp-blocco', 'data-cp-incassi': String(mesi.length) }, testaBlk,
    st.esito ? h('p', { class: 'esito', role: 'status' }, st.esito) : null,
    d.errore_lettura ? h('p', { class: 'nota-ruolo' }, 'Ultimo tentativo non riuscito: ' + d.errore_lettura + '. I numeri sono quelli della lettura precedente.') : null,
    d.demo ? h('p', { class: 'nota-ruolo' }, 'Numeri dimostrativi.') : null,
    mesi.length ? tabella([
      { t: 'Mese', v: m => nomeMese(m.mese) },
      { t: 'Pagamenti', num: true, v: m => String(m.pagati) },
      { t: 'Incassato', num: true, v: m => eur(m.lordo_cent) || '—' },
      // undefined: il database non ha ancora la provenienza
      ...(mesi.some(m => m.da_keipaddock !== undefined) ? [{ t: 'Da KeiPaddock', num: true, v: m => m.da_keipaddock ? m.da_keipaddock + ' · ' + eur(m.da_keipaddock_cent) : 'Nessuno' }] : []),
      { t: 'Rimborsi', num: true, v: m => eur(m.rimborsi_cent) || '—' },
      { t: 'Commissioni Stripe', num: true, v: m => m.commissioni_cent == null ? h('span', { class: 'na' }, 'Non tutte lette') : eur(m.commissioni_cent) },
      { t: 'Netto', num: true, v: m => netto(m) == null ? h('span', { class: 'na' }, 'Non calcolabile') : h('b', null, eur(netto(m))) },
      { t: 'Non riusciti', num: true, v: m => String(m.falliti) },
    ], mesi, { etichetta: 'Incassi mese per mese' }) : h('p', { class: 'testo2' }, 'Nessun pagamento letto da Stripe.'));
}

export default {
  id: 'calendario-pagamenti', titolo: 'Calendario pagamenti', icona: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h2M14 13h2M8 16h2',
  render(c) {
    const oggi = c.F.oggi();
    if (!st.mese) st.mese = oggi.slice(0, 7);
    if (!st.chiesto) {
      st.chiesto = true;
      L.leggiVoce('abbonamenti').then(r => { st.lettura = r; }, e => { st.lettura = { errore: e.message }; }).then(() => c.ridisegna());
    }
    const testaPag = testa('Direzione ed Economia', 'Calendario pagamenti',
      'Quando pagano i piloti abbonati: rinnovi previsti, addebiti in ritardo e abbonamenti che finiscono. Gli importi sono quelli dell’abbonamento su Stripe.');
    const r = st.lettura;
    if (!r) return h('div', { class: 'kp', 'data-calendario-pagamenti': '' }, testaPag, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (r.errore) return h('div', { class: 'kp', 'data-calendario-pagamenti': '' }, testaPag, h('p', { class: 'nota-ruolo' }, 'Abbonamenti non letti: ' + r.errore));

    // pagamenti veri di Stripe: undefined = in caricamento, { errore } = non letti (si torna alla stima)
    const reali = c.F.pagamentiMese ? c.F.pagamentiMese(st.mese) : null;
    const realiOk = Array.isArray(reali) ? reali : null;
    const ev = eventiMese(r.dati, st.mese, oggi, realiOk);
    const conto = (t) => ev.filter(e => e.tipo === t);
    const prev = conto('previsto'), inc = conto('incassato'), rit = ev.filter(e => ['ritardo', 'verifica', 'nonriuscito'].includes(e.tipo)), ter = conto('termina'), rimb = conto('rimborsato');
    const n = (x, uno, tanti) => x.length + ' ' + (x.length === 1 ? uno : tanti);
    const cambia = (k) => { st.mese = spostaMese(st.mese, k); c.ridisegna(); };
    const comm = !inc.length ? 0 : inc.every(e => e.commissioni != null) ? inc.reduce((t, e) => t + e.commissioni, 0) : null;
    const lordo = somma(inc), rimborsi = rimb.length ? somma(rimb) : 0;
    const conDa = !!realiOk && realiOk.some(p => p.da !== undefined), daKp = inc.filter(e => e.da === 'keipaddock'), nonNoti = inc.filter(e => !e.da);
    const netto = realiOk && lordo != null && comm != null && rimborsi != null ? lordo - rimborsi - comm : null;

    return h('div', { class: 'kp cp', 'data-calendario-pagamenti': st.mese },
      testaPag,
      r.demo ? h('p', { class: 'nota-ruolo' }, 'Dati dimostrativi: entra con l’account KartLab Pro per vedere gli abbonamenti veri.') : null,
      incassiVeri(c),
      h('div', { class: 'cp-mese' },
        h('button', { class: 'btn', 'data-mese-prima': '', 'aria-label': 'Mese prima', onClick: () => cambia(-1) }, '‹'),
        h('h2', { class: 'h-blk', 'aria-live': 'polite' }, nomeMese(st.mese)),
        h('button', { class: 'btn', 'data-mese-dopo': '', 'aria-label': 'Mese dopo', onClick: () => cambia(1) }, '›'),
        st.mese !== oggi.slice(0, 7) ? h('button', { class: 'btn', onClick: () => { st.mese = oggi.slice(0, 7); c.ridisegna(); } }, 'Oggi') : null),
      reali === undefined ? h('p', { class: 'testo2', role: 'status' }, 'Leggo i pagamenti di Stripe…') : null,
      reali && reali.errore ? h('p', { class: 'nota-ruolo', 'data-cp-stima': '' }, 'Storico di Stripe non letto (' + reali.errore + '): «Incassati» è una stima dagli abbonamenti.') : null,
      h('div', { 'data-cp-numeri': '' }, riquadri([
        ['Incassati', eur(lordo), realiOk ? n(inc, 'pagamento', 'pagamenti') + ' su Stripe' : n(inc, 'addebito', 'addebiti') + ' stimati dagli abbonamenti'],
        ['Netto', eur(netto), realiOk ? 'dopo rimborsi (' + (eur(rimborsi) || '—') + ') e commissioni (' + (eur(comm) || 'non tutte lette') + ')' : 'solo con lo storico di Stripe'],
        ...(conDa ? [['Da KeiPaddock', eur(somma(daKp)), n(daKp, 'pagamento', 'pagamenti') + ' su ' + inc.length + (nonNoti.length ? ' · ' + nonNoti.length + ' di provenienza non nota' : '')]] : []),
        ['Previsti', eur(somma(prev)), n(prev, 'rinnovo', 'rinnovi') + ' da oggi in poi'],
        ['Non riusciti o da verificare', eur(somma(rit)), n(rit, 'addebito', 'addebiti')],
        ['Terminano', String(ter.length), 'disdetti, nessun rinnovo'],
      ])),
      griglia(ev, st.mese, oggi),
      ev.length ? tabella([
        { t: 'Giorno', v: e => e.data.split('-').reverse().join('/') },
        { t: 'Pilota', v: e => e.email || '—' },
        { t: 'Piano', v: e => e.piano + (e.mesi ? ' · ' + (e.mesi === 1 ? 'mensile' : e.mesi === 12 ? 'annuale' : e.mesi + ' mesi') : '') + (e.team ? ' · team' : '') },
        ...(conDa ? [{ t: 'Partito da', v: e => !e.vero ? '—' : DA[e.da] || h('span', { class: 'na' }, 'Non nota') }] : []),
        { t: 'Importo', num: true, v: e => e.importo != null ? eur(e.importo) : h('span', { class: 'na' }, 'Importo non letto') },
        { t: 'Stato', v: e => h('span', null, stato(TIPI[e.tipo].st, TIPI[e.tipo].parola), e.motivo ? h('span', { class: 'piccolo' }, ' · ' + e.motivo) : null) },
      ], ev, { etichetta: 'Pagamenti di ' + nomeMese(st.mese) }) : h('p', { class: 'testo2' }, 'Nessun pagamento di abbonati in ' + nomeMese(st.mese) + '.'),
      h('p', { class: 'piccolo' }, 'Incassato, Non riuscito e Rimborsato: i pagamenti veri letti da Stripe ogni 15 minuti. Previsto: il rinnovo che Stripe tenterà quel giorno; i mesi più avanti sono una proiezione e cambiano se il pilota disdice o cambia piano. ',
        conDa ? 'Partito da: il sito da cui il pilota ha aperto il pagamento; un rinnovo tiene quello del suo abbonamento. ' : null,
        'Da verificare: la data è passata ma il rinnovo non risulta ancora. Omaggi e pagamenti di prova non compaiono.'));
  },
};
