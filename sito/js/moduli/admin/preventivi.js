// KeiPaddock · Soldi › Preventivi: team, Factory e KeiPaddock per le piste (Salvo, 08/12/2026 22:59).
// Si salvano in keipaddock.preventivi (migrazione 20261208230000) con le funzioni salva_preventivo e preventivi_elenco:
// solo Direzione e Amministrazione, ogni salvataggio nel registro. Un preventivo non si cancella: cambia stato.
// Listini usati (decisi, nessun prezzo nuovo qui):
//   · Team: Pro 14,90 € al mese IVA inclusa; semestrale ne paghi 5, annuale ne paghi 10; nessuno sconto finché non lo si scrive
//     (Salvo, 28/12/2026: «Zero sconti a meno che non li decida io»); i preventivi salvati prima tengono i loro;
//     Magazzino Plus 24,90 € al mese (listino del 12/11), lo paga il team (stessa logica del Box, js/admin-preventivo.js).
//   · Factory: listino non ancora deciso → prezzo concordato scritto a mano (Salvo, 08/12/2026 23:0x).
//   · KeiPaddock piste: quota sui turni 15% del prezzo pagato dal pilota (10% per le prime piste, es. Triscina) più IVA, quota gare
//     10%; turni pagati in pista, totale mensile delle prenotazioni svolte, addebito SEPA; nessuna quota sui no-show;
//     Programma piste: QR in pista e pagina su KeiPaddock. Canone del Manager: da decidere (non si scrive un numero).
import { h, stato, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as L from '../../core/kartlab-lettura.js';
import * as RM from '../../core/remoto.js';
import { testa, conSchede, num } from './_kp.js';

const ICONA = 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6';
const PRO = 14.90, MAG = 24.90, PAGATI = { 1: 1, 3: 3, 6: 5, 12: 10 }, SC_PILOTI_PRIMA = 30, IVA = 22;
const DUR = [[1, 'Mensile'], [3, 'Trimestrale'], [6, 'Semestrale'], [12, 'Annuale']];
const TIPI = { team: 'Team', factory: 'Factory', ikerbs: 'KeiPaddock piste' };
const STATI_P = { bozza: ['neu', 'Bozza'], inviato: ['dec', 'Inviato'], accettato: ['ok', 'Accettato'], rifiutato: ['stop', 'Non accettato'] };
const st = { elenco: null, box: null, inCorso: false, errore: '', esito: '', aperto: null };

const r2 = (x) => Math.round(x * 100 + 1e-6) / 100;
const eur = (x) => (x === null || x === undefined || isNaN(x)) ? '—' : x.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const n0 = (v, min, max, d) => { const x = parseFloat(String(v).replace(',', '.')); return isNaN(x) ? d : Math.max(min, Math.min(max, x)); };
const durNome = (m) => (DUR.find(d => d[0] === m) || [0, m + ' mesi'])[1];

/** Calcolo: stesso per l'anteprima, il salvataggio, il testo e la stampa. */
export function calcola(tipo, d) {
  if (tipo === 'team') {
    const piloti = Math.round(n0(d.piloti, 0, 99, 0)), mesi = PAGATI[d.mesi] ? +d.mesi : 12, pagano = d.chi === 'piloti';
    const sc = pagano ? n0(d.scPil, 0, 90, d.scPil === undefined ? SC_PILOTI_PRIMA : 0) : n0(d.sconto, 0, 90, 0), scMag = n0(d.scMag, 0, 90, d.scMag === undefined ? 20 : 0), un = r2(PRO * PAGATI[mesi]), unSc = r2(un * (1 - sc / 100));
    const pilotiTot = r2(unSc * piloti), mag = d.mag ? r2(r2(MAG * PAGATI[mesi]) * (1 - scMag / 100)) : 0;
    const righe = [[piloti + ' piloti · KartLab Pro ' + durNome(mesi).toLowerCase() + (pagano ? (sc ? ' · pagano i piloti con il codice del team (−' + sc + '%)' : ' · pagano i piloti') : sc ? ' · sconto team ' + sc + '%' : ''), pilotiTot]];
    if (d.mag) righe.push(['Magazzino Plus ' + durNome(mesi).toLowerCase() + ' · lo paga il team' + (scMag ? ' (sconto ' + scMag + '%)' : ''), mag]);
    return { righe, totale: r2(pilotiTot + mag), nota: pagano ? 'Ogni pilota paga ' + eur(unSc) + ' ' + (mesi === 1 ? 'al mese' : 'per ' + mesi + ' mesi') + ', IVA inclusa.' : 'Prezzi IVA inclusa.' };
  }
  if (tipo === 'factory') {
    const prezzo = d.prezzo === '' || d.prezzo === undefined ? null : n0(d.prezzo, 0, 1e6, null), mesi = Math.round(n0(d.mesi, 1, 36, 12)), piloti = Math.round(n0(d.piloti, 0, 99, 0));
    return { righe: [['KartLab Pro Factory · ' + mesi + ' mesi' + (piloti ? ' · ' + piloti + ' piloti' : ''), prezzo]], totale: prezzo, nota: 'Prezzo concordato con il team, IVA inclusa. Il listino Factory non è ancora pubblicato.' };
  }
  const pct = n0(d.pct, 0, 50, 15), turni = Math.round(n0(d.turni, 0, 100000, 0)), medio = n0(d.medio, 0, 10000, 0);
  const quota = r2(turni * medio * pct / 100), conIva = r2(quota * (1 + IVA / 100));
  return { righe: [['Quota KeiPaddock sui turni prenotati e svolti: ' + pct + '% del prezzo pagato dal pilota, più IVA', null], ['Quota sulle iscrizioni alle gare: 10%, più IVA', null],
      ['Programma piste: QR in pista e pagina del circuito su KeiPaddock', 'incluso'], ['KeiPaddock Manager (canone)', 'da definire']],
    stima: turni && medio ? { turni, medio, quota, conIva } : null, totale: null,
    nota: 'I turni si pagano in pista. A fine mese il totale delle prenotazioni svolte; addebito SEPA. Nessuna quota sui piloti che non si presentano.' };
}

function testoWa(p) {
  const c = calcola(p.tipo, p.dati || {});
  const r = c.righe.map(([t, v]) => '• ' + t + (typeof v === 'number' ? ': ' + eur(v) : v ? ': ' + v : '')).join('\n');
  return 'Buongiorno' + (p.destinatario ? ' ' + p.destinatario : '') + ',\nle invio la proposta KeiPRO per ' + p.soggetto + ' (' + TIPI[p.tipo] + ').\n\n' + r +
    (typeof c.totale === 'number' ? '\n\nTotale: ' + eur(c.totale) : '') + (c.stima ? '\n\nStima con ' + num(c.stima.turni) + ' turni al mese a ' + eur(c.stima.medio) + ': ' + eur(c.stima.quota) + ' + IVA = ' + eur(c.stima.conIva) + ' al mese.' : '') +
    '\n\n' + c.nota + (p.note ? '\n\n' + p.note : '') + '\n\nCordiali saluti,\nKeiPRO srls';
}
const linkWa = (tel, t) => { let d = String(tel || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d && d.length <= 10) d = '39' + d; return 'https://wa.me/' + d + '?text=' + encodeURIComponent(t); };

function carica(c) {
  if (st.inCorso) return; st.inCorso = true;
  const fine = () => { st.inCorso = false; setTimeout(() => c.ridisegna(), 0); };   // mai ridisegnare dentro render
  if (L.stato() !== 'pronta') { st.elenco = [{ id: 'demo', tipo: 'team', soggetto: 'Team di esempio', destinatario: 'Mario', stato: 'bozza', dati: { piloti: 6, mesi: 12, chi: 'team', sconto: 0, scPil: 0, scMag: 0 }, aggiornato: new Date().toISOString(), demo: true }]; st.box = []; fine(); return; }
  Promise.all([RM.rpc('preventivi_elenco'), L.leggiVoce('preventivo').then(r => r.dati, () => [])])
    .then(([e, b]) => { st.elenco = e || []; st.box = b || []; }, e => { st.errore = e.message; }).then(fine);
}

function editor(c, tipo, p, puo) {
  const reale = L.stato() === 'pronta' && puo;
  const d = p.dati;
  const campo = (k, t, opz = {}) => h('label', { class: 'kp-campo' + (opz.largo ? ' kp-campo-largo' : '') }, h('span', null, t),
    opz.sel ? h('select', { onChange: e => { d[k] = opz.num ? +e.target.value : e.target.value; c.ridisegna(); } }, opz.sel.map(([v, tt]) => h('option', { value: v, selected: String(d[k]) === String(v) ? true : null }, tt)))
      : h('input', { value: d[k] === undefined || d[k] === null ? '' : d[k], inputmode: opz.num ? 'decimal' : null, onChange: e => { d[k] = e.target.value; c.ridisegna(); } }));
  const camp = (k, t, largo) => h('label', { class: 'kp-campo' + (largo ? ' kp-campo-largo' : '') }, h('span', null, t), h('input', { value: p[k] || '', onChange: e => { p[k] = e.target.value; } }));
  const calc = calcola(tipo, d);
  const salva = async (nuovoStato) => {
    st.errore = '';
    if (!p.soggetto || p.soggetto.trim().length < 2) { st.errore = 'Scrivi il nome del ' + (tipo === 'ikerbs' ? 'circuito' : 'team'); c.ridisegna(); return; }
    if (tipo === 'factory' && typeof calc.totale !== 'number') { st.errore = 'Scrivi il prezzo concordato'; c.ridisegna(); return; }
    if (nuovoStato && nuovoStato !== 'bozza') {
      const ok = await conferma({ titolo: 'Segni il preventivo come «' + STATI_P[nuovoStato][1] + '»?', etichetta: 'Conferma', azione: 'cambiare lo stato del preventivo',
        perimetro: TIPI[tipo] + ' · ' + p.soggetto, conseguenze: ['resta nello storico dei preventivi; non si cancella'], responsabilita: c.sessione.nome || 'KeiPRO' });
      if (!ok) return;
    }
    try {
      const r = await RM.rpc('salva_preventivo', { p_id: p.id || null, doc: { tipo, soggetto: p.soggetto, destinatario: p.destinatario || '', telefono: p.telefono || '', email: p.email || '', note: p.note || '',
        dati: d, totale_cent: typeof calc.totale === 'number' ? Math.round(calc.totale * 100) : null, stato: nuovoStato || p.stato || 'bozza' } });
      Object.assign(p, r); st.esito = 'Preventivo salvato: ' + p.soggetto + ' · ' + STATI_P[p.stato][1]; st.elenco = null; carica(c);
    } catch (e) { st.errore = e.message; c.ridisegna(); }
  };
  const campiTipo = tipo === 'team' ? [campo('piloti', 'Piloti', { num: true }), campo('mesi', 'Durata', { sel: DUR, num: true }),
      campo('chi', 'Chi paga', { sel: [['team', 'Il team'], ['piloti', 'I piloti']] }),
      d.chi === 'piloti' ? campo('scPil', 'Sconto del codice del team %', { num: true }) : campo('sconto', 'Sconto team %', { num: true }),
      campo('mag', 'Magazzino Plus', { sel: [['', 'No'], ['1', 'Sì']] }), d.mag ? campo('scMag', 'Sconto Magazzino %', { num: true }) : null]
    : tipo === 'factory' ? [campo('prezzo', 'Prezzo concordato € (IVA inclusa)', { num: true }), campo('mesi', 'Mesi', { num: true }), campo('piloti', 'Piloti', { num: true })]
    : [campo('pct', 'Quota sui turni %', { sel: [[15, '15%'], [10, '10% (prime piste)']], num: true }), campo('turni', 'Turni al mese (stima)', { num: true }), campo('medio', 'Prezzo medio del turno €', { num: true })];
  return h('section', { class: 'kp-dettaglio', 'aria-label': 'Preventivo ' + TIPI[tipo] },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, (p.id ? 'Preventivo · ' : 'Nuovo preventivo · ') + TIPI[tipo]), p.stato ? stato(...STATI_P[p.stato] || ['neu', p.stato]) : null,
      h('button', { class: 'btn', type: 'button', onClick: () => { st.aperto = null; c.ridisegna(); } }, 'Chiudi')),
    tipo === 'factory' ? h('p', { class: 'piccolo' }, 'Il listino Factory non è ancora deciso: scrivi il prezzo concordato con il team.') : null,
    h('div', { class: 'kp-filtri' }, camp('soggetto', tipo === 'ikerbs' ? 'Circuito' : 'Team', true), camp('destinatario', 'Referente'), camp('telefono', 'Telefono'), camp('email', 'Email')),
    h('div', { class: 'kp-filtri' }, campiTipo.filter(Boolean)),
    tabella([{ t: 'Voce', v: r => r[0] }, { t: 'Importo', num: true, v: r => typeof r[1] === 'number' ? eur(r[1]) : (r[1] || '—') }], calc.righe, { etichetta: 'Voci del preventivo' }),
    typeof calc.totale === 'number' ? h('p', { class: 'kp-totale' }, 'Totale ', h('b', null, eur(calc.totale))) : null,
    calc.stima ? h('p', { class: 'kp-totale' }, 'Stima al mese: ', h('b', null, eur(calc.stima.quota) + ' + IVA = ' + eur(calc.stima.conIva))) : null,
    h('p', { class: 'piccolo' }, calc.nota),
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Note per il cliente'), h('textarea', { rows: '3', onChange: e => { p.note = e.target.value; } }, p.note || '')),
    st.errore ? h('p', { class: 'avviso', role: 'alert' }, st.errore) : null,
    !reale ? h('p', { class: 'piccolo' }, L.stato() !== 'pronta' ? 'Si salva con i dati veri, su keipaddock.com.' : 'Il tuo ruolo non salva preventivi.') : null,
    h('div', { class: 'kp-azioni' },
      h('button', { class: 'btn pieno', type: 'button', disabled: reale ? null : true, onClick: () => salva(p.stato || 'bozza') }, 'Salva'),
      p.id ? ['inviato', 'accettato', 'rifiutato'].filter(s => s !== p.stato).map(s => h('button', { class: 'btn', type: 'button', disabled: reale ? null : true, onClick: () => salva(s) }, 'Segna «' + STATI_P[s][1] + '»')) : null,
      p.telefono ? h('a', { class: 'btn', href: linkWa(p.telefono, testoWa({ ...p, tipo, dati: d })), target: '_blank', rel: 'noopener' }, 'WhatsApp') : null,
      h('button', { class: 'btn', type: 'button', onClick: () => window.print() }, 'Stampa o PDF')),
    h('pre', { class: 'kp-stampa', 'aria-hidden': 'true' }, testoWa({ ...p, tipo, dati: d })));
}

function scheda(c, tipo, puo) {
  const lista = (st.elenco || []).filter(p => p.tipo === tipo);
  const apri = (p) => { st.aperto = { tipo, p: JSON.parse(JSON.stringify(p)) }; st.esito = ''; st.errore = ''; c.ridisegna(); };
  const nuovo = () => apri({ tipo, soggetto: '', dati: tipo === 'team' ? { piloti: 4, mesi: 12, chi: 'team', sconto: 0, scPil: 0, scMag: 0 } : tipo === 'factory' ? { mesi: 12, prezzo: '' } : { pct: 15, turni: '', medio: '' } });
  const aperto = st.aperto && st.aperto.tipo === tipo ? st.aperto.p : null;
  return h('div', { 'data-voce': 'prev-' + tipo },
    aperto ? editor(c, tipo, aperto, puo) : h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'button', onClick: nuovo }, 'Nuovo preventivo ' + TIPI[tipo])),
    lista.length ? tabella([{ t: 'Aggiornato', v: p => new Date(p.aggiornato).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }) }, { t: tipo === 'ikerbs' ? 'Circuito' : 'Team', v: p => p.soggetto },
      { t: 'Referente', v: p => p.destinatario || '—' }, { t: 'Totale', num: true, v: p => typeof p.totale_cent === 'number' ? eur(p.totale_cent / 100) : '—' },
      { t: 'Stato', v: p => stato(...(STATI_P[p.stato] || ['neu', p.stato])) }], lista, { etichetta: 'Preventivi ' + TIPI[tipo], onRiga: apri })
      : h('p', { class: 'kp-vuoto' }, 'Nessun preventivo ' + TIPI[tipo] + ' salvato.'),
    tipo === 'team' && st.box && st.box.length ? h('div', { class: 'kp-blocco' }, h('h3', { class: 'h-sez' }, 'Dal Box di KartLab Pro · ' + st.box.length),
      tabella([{ t: 'Creato', v: p => new Date(p.creato).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }) }, { t: 'Team', v: p => p.team || '—' }, { t: 'Per', v: p => p.destinatario || '—' }, { t: 'Stato', v: p => p.stato || '—' }], st.box, { etichetta: 'Preventivi team dal Box' })) : null);
}

export default {
  id: 'preventivi', titolo: 'Preventivi', icona: ICONA, gruppo: 'Soldi',
  render(c) {
    const puo = puoAdmin(c.sessione, 'preventivi.salva');
    if (!st.elenco && !st.inCorso) carica(c);
    return h('div', { class: 'kp kp-klp', 'data-gruppo': 'preventivi' },
      testa('Soldi', 'Preventivi', 'Team, Factory e KeiPaddock per le piste: prepari, salvi, mandi su WhatsApp o stampi.'),
      st.elenco && st.elenco.some(p => p.demo) ? h('p', { class: 'piccolo' }, 'Dati dimostrativi: i preventivi veri si salvano su keipaddock.com.') : null,
      st.esito ? esito(st.esito) : null,
      !st.elenco ? h('p', { class: 'kp-vuoto', role: 'status' }, st.errore ? 'Non riesco a leggere i preventivi: ' + st.errore : 'Carico i preventivi…')
        : conSchede(c, 'preventivi', Object.keys(TIPI).map(t => ({ id: t, t: TIPI[t], render: (cc) => scheda(cc, t, puo) }))));
  },
};
