// Economia · tavola 11 · decisioni 12 e 13. Un dato mancante non diventa mai zero; nessun valore preimpostato (decisione D aperta).
import { h, riga, tabella, ICONE, conferma } from '../../core/ui.js';
import { sezioneAdmin } from './_sezione.js';
import { euro, intero } from '../../core/motore.js';
import * as IK from '../../core/regole-portale.js';
import * as RS from '../../core/resa.js';
import { riquadri } from './_kp.js';

// IKB-01 · Quote KeiPaddock del mese: per circuito, sulle prenotazioni KeiPaddock svolte (presentato o svolta automatica).
// Nessuna fattura e nessun addebito SEPA: chiusura del mese e file per il commercialista. Stesse regole di keipaddock.chiudi_riepilogo.
const statoQ = { mese: null, dettaglio: '', esito: '' };
const mesiPrima = (oggi, n) => Array.from({ length: n }, (_, i) => { const d = new Date(Date.UTC(+oggi.slice(0, 4), +oggi.slice(5, 7) - 1 - i, 1)); return d.toISOString().slice(0, 7); });
const NOMI_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const nomeMese = (m) => NOMI_MESI[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4);
const eur = (cent) => IK.euroCent(cent) + ' €';
function quoteKeipaddock(c) {
  if (c.F.gareCaricate && !c.F.gareCaricate()) { c.F.preparaGare().then(() => c.ridisegna()); return h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'); }
  const mesi = mesiPrima(c.F.oggi(), 3);
  if (!statoQ.mese) statoQ.mese = mesi[1];
  const dati = c.F.ikbRiepilogo(c.sessione, statoQ.mese);
  const puoChiudere = ['dir', 'adm'].includes(c.sessione.interno);
  const chiudi = async (m) => {
    const ok = await conferma({ titolo: 'Chiudere ' + nomeMese(m.mese) + ' per ' + m.circuito + '?', etichetta: 'Chiudi il mese', azione: 'bloccare le righe del mese e calcolare l’impronta',
      perimetro: m.circuito + ' · ' + nomeMese(m.mese) + ' · totale ' + eur(m.totaleCent), conseguenze: ['dopo la chiusura le prenotazioni del mese non si correggono più: una rettifica va nel mese successivo', 'nessuna fattura e nessun addebito SEPA partono da qui'], responsabilita: 'Direzione KeiPRO' });
    if (!ok) return;
    const r = await c.F.ikbChiudi(c.sessione, m.sede, m.mese);
    statoQ.esito = r.ok ? 'Mese chiuso · ' + m.circuito + ' · ' + eur(r.totaleCent) + ' · registrato nel registro delle azioni' : 'Non chiuso: ' + r.motivo;
    c.ridisegna();
  };
  const scarica = () => {
    const testo = c.F.ikbCSV(c.sessione, statoQ.mese);
    const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + testo], { type: 'text/csv;charset=utf-8' })), download: 'quote-keipaddock-' + statoQ.mese + '.csv' });
    document.body.append(a); a.click(); a.remove();
    statoQ.esito = 'File per la fattura scaricato · solo i mesi chiusi, nessun dato dei piloti'; c.ridisegna();
  };
  const tot = dati.reduce((a, m) => ({ q: a.q + m.quotaCent, i: a.i + m.ivaCent, t: a.t + m.totaleCent }), { q: 0, i: 0, t: 0 });
  const chiusi = dati.filter(m => m.stato !== 'aperto');
  const det = dati.find(m => m.sede === statoQ.dettaglio);
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px', 'data-quote-keipaddock': statoQ.mese },
    h('p', { class: 'testo2' }, 'Il pilota prenota il turno o si iscrive alla gara su KeiPaddock e paga in pista. A fine mese KeiPRO fattura al circuito la quota: percentuale del prezzo pagato dal pilota, IVA compresa, per ogni pilota presentato e per ogni iscrizione alle gare, più IVA sulla quota. Nessuna quota su no-show e disdette. Qui si prepara solo il riepilogo: nessuna fattura, nessun addebito SEPA.'),
    h('div', { class: 'filtri-riga' }, h('div', { class: 'campo compatto' }, h('label', { for: 'qi-mese' }, 'Mese'),
      h('select', { id: 'qi-mese', onChange: e => { statoQ.mese = e.target.value; statoQ.dettaglio = ''; statoQ.esito = ''; c.ridisegna(); } }, mesi.map(m => h('option', { value: m, selected: m === statoQ.mese ? true : null }, nomeMese(m)))))),
    statoQ.esito ? h('p', { class: 'esito', role: 'status' }, statoQ.esito) : null,
    riga({ tipo: 'Totale di ' + nomeMese(statoQ.mese), titolo: 'Quote ' + eur(tot.q) + ' + IVA ' + eur(tot.i) + ' = ' + eur(tot.t), sotto: dati.length + ' circuiti · ' + chiusi.length + ' chiusi' }),
    h('div', { 'data-quote': '' }, tabella([
      { t: 'Circuito', v: m => m.circuito },
      { t: 'Prenotazioni svolte', num: true, v: m => String(m.svolte) + (m.automatiche ? ' · ' + m.automatiche + ' automatiche' : '') },
      { t: 'Piloti', num: true, v: m => String(m.piloti) },
      { t: 'Turni e gare, IVA compresa', num: true, v: m => eur(m.baseCent) },
      { t: '%', num: true, v: m => m.percentuali.length ? m.percentuali.join(' + ') + '%' : '—' },
      { t: 'Quota', num: true, v: m => eur(m.quotaCent) },
      { t: 'IVA', num: true, v: m => eur(m.ivaCent) },
      { t: 'Totale', num: true, v: m => h('b', null, eur(m.totaleCent)) },
      { t: 'Da risolvere', v: m => [m.anomalie.length ? m.anomalie.length + ' anomalie' : null, m.segnalazioniAperte ? m.segnalazioniAperte + ' segnalazioni Rental' : null].filter(Boolean).join(' · ') || '—' },
      { t: 'Stato', v: m => m.stato === 'aperto' ? (m.chiudibile ? 'Aperto' : 'In corso') : m.stato === 'chiuso' ? 'Chiuso' : 'Esportato' },
      { t: '', v: m => h('div', { stile: 'display:flex;gap:6px' },
        h('button', { class: 'btn', 'data-dettaglio': m.sede, onClick: () => { statoQ.dettaglio = statoQ.dettaglio === m.sede ? '' : m.sede; c.ridisegna(); } }, 'Righe'),
        puoChiudere && m.stato === 'aperto' ? h('button', { class: 'btn pieno', 'data-chiudi-mese': m.sede, 'aria-disabled': m.chiudibile && !m.anomalie.length && !m.segnalazioniAperte ? 'false' : 'true',
          onClick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') === 'false') chiudi(m); else { statoQ.esito = 'Non si chiude: ' + (!m.chiudibile ? 'il mese non è finito da almeno 12 ore' : m.anomalie.length ? 'ci sono anomalie da risolvere' : 'ci sono segnalazioni Rental aperte'); c.ridisegna(); } } }, 'Chiudi il mese') : null) },
    ], dati)),
    puoChiudere ? h('button', { class: 'btn pieno', stile: 'align-self:flex-start', id: 'qi-csv', 'aria-disabled': chiusi.length ? 'false' : 'true', onClick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') === 'false') scarica(); } }, 'Scarica il file per la fattura (CSV)') : null,
    det ? h('section', { class: 'sez', 'data-righe': det.sede }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, det.circuito + ' · ' + nomeMese(det.mese)), h('span', { class: 'piccolo' }, det.righe.length + ' righe')),
      tabella([{ t: 'Turno o gara', v: r => (r.tipo === 'gara' ? 'Gara · ' : '') + r.data.split('-').reverse().join('/') + ' ' + r.ora }, { t: 'Codice pilota', v: r => r.codice || '—' }, { t: 'Esito', v: r => IK.ESITI[r.esito][0] },
        { t: 'Piloti', num: true, v: r => String(r.piloti) }, { t: 'Prezzo', num: true, v: r => eur(r.prezzoCent) }, { t: 'Totale', num: true, v: r => eur(r.baseCent) },
        { t: '%', num: true, v: r => r.pct + '%' }, { t: 'Quota', num: true, v: r => eur(r.quotaCent) }], det.righe),
      det.anomalie.map(a => riga({ tipo: 'Anomalia', titolo: a.motivo, sotto: a.data.split('-').reverse().join('/') + ' ' + a.ora + ' · la riga resta fuori finché non si risolve: un dato mancante non vale zero', st: 'warn', stParola: 'Da risolvere' })),
      h('p', { class: 'piccolo' }, 'Percentuali: ' + (det.condizioni.map(x => x.pct + '% dal ' + x.dal.split('-').reverse().join('/') + (x.al ? ' al ' + x.al.split('-').reverse().join('/') : '') + ' (' + x.motivo + ')').join(' · ') || 'nessuna impostata')
        + (det.impronta ? ' · impronta ' + det.impronta.slice(0, 12) + '…' : ''))) : null,
    h('p', { class: 'piccolo' }, 'Regole (Salvo, 30/11 e 30/12/2026): esito entro 12 ore, poi la prenotazione vale come svolta; quota sul prezzo pagato, IVA compresa, per persona nei turni e per iscrizione nelle gare; 10% per 12 mesi ai primi 10 circuiti, poi 15%; IVA 22% sulla quota. Il video si paga online e non entra nella quota.'));
}

// PADDOCK-RESA-01 · Resa delle piste (keipaddock.resa_piste). Salvo, 09/12/2026 17:12: «solo il resoconto generale,
// poi cliccando mi si apre il dettaglio; le condizioni commerciali nella scheda dedicata alla pista» (Oggi › KeiPaddock).
const statoR = { mese: null, aperta: null, chiesti: new Set() };
const eurR = (cent) => (cent == null ? 'Da impostare' : IK.euroCent(cent) + ' €');
const pctR = (v) => (v == null ? 'Da impostare' : String(v).replace('.', ',') + '%');
export function resaPiste(c) {
  const mesi = RS.mesiIndietro(c.F.oggi(), 12);
  if (!statoR.mese) statoR.mese = mesi[0];
  const d = c.F.resaPiste ? c.F.resaPiste(c.sessione, statoR.mese) : null;
  if (!d && c.F.caricaResaPiste && !statoR.chiesti.has(statoR.mese)) {   // modalità reale: il mese si carica alla prima richiesta
    statoR.chiesti.add(statoR.mese); c.F.caricaResaPiste(statoR.mese).catch(() => {}).then(() => c.ridisegna());
    return h('p', { class: 'testo2', role: 'status' }, 'Caricamento…');
  }
  if (!d || !Array.isArray(d.piste)) return h('p', { class: 'nota-ruolo' }, 'Non disponibile.');
  const sceltaMese = h('div', { class: 'filtri-riga' }, h('div', { class: 'campo compatto' }, h('label', { for: 'rs-mese' }, 'Mese'),
    h('select', { id: 'rs-mese', onChange: e => { statoR.mese = e.target.value; c.ridisegna(); } }, mesi.map(m => h('option', { value: m, selected: m === statoR.mese ? true : null }, nomeMese(m))))));
  const sp = Object.assign({ circuito_id: 'senza', nome: 'Senza pista', senza: true }, d.senza_pista || {});
  const aperta = statoR.aperta === 'senza' ? sp : d.piste.find(p => p.circuito_id === statoR.aperta);
  if (aperta) return dettaglioResa(c, aperta, d, sceltaMese);
  statoR.aperta = null;
  const resa = (p) => (p.incasso_cent || 0);
  const piste = d.piste.filter(p => !c.pista || p.circuito_id === c.pista).sort((a, b) => resa(b) - resa(a) || a.nome.localeCompare(b.nome, 'it'));   // selettore della pista in alto
  const somma = (k) => d.piste.reduce((s, p) => s + (p[k] || 0), 0);
  const daImpostare = d.piste.filter(p => p.quota_cent == null).length;
  const apri = (id) => { statoR.aperta = id; c.ridisegna(); };
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px', 'data-resa-piste': statoR.mese },
    sceltaMese,
    riquadri([['Incasso KeiPRO', eurR(somma('incasso_cent') + (sp.incasso_cent || 0))], ['Alle piste', eurR(somma('quota_cent')), daImpostare ? daImpostare + (daImpostare === 1 ? ' pista' : ' piste') + ' da impostare' : null],
      ['Pass 24 ore', String(somma('pass') + (sp.pass || 0))], ['Rental nuovi', String(somma('rental_nuovi') + (sp.rental_nuovi || 0))], ['Privati nuovi', String(somma('privati_nuovi') + (sp.privati_nuovi || 0))]]),
    h('div', { stile: 'display:flex;flex-direction:column;gap:8px', 'data-resa-elenco': '' },
      piste.map((p, i) => riga({ tipo: resa(p) > 0 ? '#' + (i + 1) : 'Pista', titolo: p.nome,
        sotto: 'Incasso KeiPRO ' + eurR(p.incasso_cent) + ' · alla pista ' + eurR(p.quota_cent),
        st: p.pct_pass == null ? 'dec' : null, stParola: p.pct_pass == null ? '% pass da impostare' : null,
        azione: 'Dettaglio', onAzione: () => apri(p.circuito_id), attr: { 'data-pista': p.circuito_id } })),
      c.pista ? null : riga({ tipo: 'Senza QR', titolo: 'Senza pista', sotto: 'Arrivati da sito o app senza QR: tutto a KeiPRO · incasso ' + eurR(sp.incasso_cent),
        azione: 'Dettaglio', onAzione: () => apri('senza'), attr: { 'data-senza-pista': '' } })),
    h('p', { class: 'piccolo' }, 'Aggiornato alle ' + String(d.aggiornato).slice(11, 16) + '. Incasso KeiPRO: pass del mese più abbonamenti attivi in quota mensile, come in Incassi.'));
}
function dettaglioResa(c, p, d, sceltaMese) {
  const R = d.regole || RS.REGOLE;
  const rq = (p.qr_rental_cent ?? R.quota_rental_cent ?? 500), pq = (p.qr_privato_cent ?? R.quota_privato_cent ?? 500);   // QUOTE-QR-01: importi della pista
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px', 'data-resa-dettaglio': p.circuito_id },
    h('div', null, h('button', { class: 'btn', type: 'button', 'data-indietro': '', onClick: () => { statoR.aperta = null; c.ridisegna(); } }, '← Tutte le piste')),
    h('h2', { class: 'h-sez' }, p.nome + ' · ' + nomeMese(statoR.mese)),
    sceltaMese,
    riquadri([['Pass 24 ore', String(p.pass), 'incasso ' + eurR(p.pass_cent)], ['Rental', p.rental_nuovi + (p.rental_nuovi === 1 ? ' nuovo' : ' nuovi'), p.rental_attivi + (p.rental_attivi === 1 ? ' attivo' : ' attivi')],
      ['Privati', p.privati_nuovi + (p.privati_nuovi === 1 ? ' nuovo' : ' nuovi'), p.privati_attivi + (p.privati_attivi === 1 ? ' attivo' : ' attivi')], ['Incasso KeiPRO', eurR(p.incasso_cent)]]),
    p.senza ? h('p', { class: 'testo2' }, 'Piloti arrivati senza il QR di una pista: nessuna quota da riconoscere.') :
      h('div', { 'data-resa-quote': '' }, tabella([
        { t: 'Voce', v: r => r[0] }, { t: 'Regola', v: r => r[1] }, { t: 'Quota alla pista', num: true, v: r => r[2] }], [
        ['Pass 24 ore', pctR(p.pct_pass) + ' di ' + eurR(p.pass_cent), eurR(p.quota_pass_cent)],
        ['Abbonamenti Rental nuovi', p.rental_nuovi + ' × ' + IK.euroCent(rq) + ' €', eurR(p.quota_rental_cent)],
        ['Abbonamenti Privati nuovi', p.privati_nuovi + ' × ' + IK.euroCent(pq) + ' €', eurR(p.quota_privati_cent)],
        [h('b', null, 'Totale del mese'), '', h('b', null, eurR(p.quota_cent))]])),
    p.senza ? null : h('p', { class: 'piccolo' }, 'Le condizioni commerciali della pista (percentuale sui pass e importi del QR) si impostano nella sua scheda: ',
      h('a', { href: '#/admin/ikb-circuiti', 'data-vai-scheda': '', onClick: () => { window.__kpScheda = p.circuito_id; } }, 'Oggi › KeiPaddock › ' + p.nome), '.'));
}

// 0.2 · Turni venduti da KeiPRO: vista aggregata per circuito, sede, periodo e canale. Nessun dato personale, nessuna commissione (decisione D).
const PLURALI = { turno: 'turni', ora: 'ore', treno: 'treni', giornata: 'giornate', 'turno a noleggio': 'turni a noleggio', 'giornata di prove libere': 'giornate di prove libere' };
const ORD_ST = ['prenotato', 'confermato', 'presentato', 'servito', 'mancata presentazione', 'annullato'];
const filtroKp = { periodo: 'tutto', circuito: '', canale: '' };
function turniKeipro(c) {
  const tutte = c.F.keiproAggregato(c.sessione);
  const circuiti = [...new Map(tutte.map(r => [r.partner, r.circuito])).entries()];
  const oggi = c.F.oggi();
  const giorno = (n) => new Date(new Date(oggi + 'T12:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10);
  const [da, a] = filtroKp.periodo === 'tutto' ? ['0000', '9999'] : filtroKp.periodo === 'futuro' ? [oggi, '9999'] : filtroKp.periodo === 'mese' ? [oggi.slice(0, 8) + '01', oggi.slice(0, 8) + '31'] : [giorno(-(Number(filtroKp.periodo) - 1)), oggi];
  const righe = tutte.filter(r => r.data >= da && r.data <= a && (!filtroKp.circuito || r.partner === filtroKp.circuito) && (!filtroKp.canale || r.canale === filtroKp.canale));
  const nomeCirc = (circuiti.find(x => x[0] === filtroKp.circuito) || [, ''])[1];
  const dett = c.F.venditeKeipro(c.sessione, { da, a }).filter(r => (!filtroKp.circuito || r.circuito.startsWith(nomeCirc)) && (!filtroKp.canale || r.provenienza === filtroKp.canale));
  const piv = new Map();
  for (const r of dett) { const voce = r.tipo === 'turno' ? 'Turni (tutti i servizi)' : r.voce; const k = [r.circuito, voce, r.stato].join('|'); const g = piv.get(k) || { circuito: r.circuito, voce, stato: r.stato, unitaNome: r.tipo === 'turno' ? 'turni' : r.unitaNome, n: 0, unita: 0, valore: 0, senza: 0, ordine: r.tipo === 'turno' ? 0 : 1 }; g.n++; g.unita += r.unita; if (r.valore === null) g.senza++; else g.valore += r.valore; piv.set(k, g); }
  const conta = (tipo, st) => dett.filter(r => r.tipo === tipo && r.stato === st).reduce((n, r) => n + r.unita, 0);
  const gruppi = new Map();
  for (const r of righe) { const k = r.sedeId; const g = gruppi.get(k) || { circuito: r.circuito, sede: r.sede, kp: 0, tot: 0, dv: 0, valKp: 0 }; g.tot += r.turni; if (r.attribuzione === 'keipro') { g.kp += r.turni; g.valKp += r.valore || 0; } if (r.attribuzione === 'da verificare') g.dv += r.turni; gruppi.set(k, g); }
  const perCanale = new Map();
  for (const r of righe.filter(x => x.attribuzione === 'keipro')) perCanale.set(r.canale, (perCanale.get(r.canale) || 0) + r.turni);
  const nomi = { portale: 'Portale KeiPaddock', operatori: 'Operatori turistici', campagne: 'Campagne KeiPRO', 'qr-keipro': 'QR KeiPRO', kartlabpro: 'App KartLab Pro' };
  const sel = (id, et, v, opz, on) => h('div', { class: 'campo compatto' }, h('label', { for: id }, et), h('select', { id, onChange: e => { on(e.target.value); c.ridisegna(); } }, opz.map(([k, t]) => h('option', { value: k, selected: k === v ? true : null }, t))));
  const tot = [...gruppi.values()].reduce((a, g) => ({ kp: a.kp + g.kp, tot: a.tot + g.tot }), { kp: 0, tot: 0 });
  return h('div', { stile: 'display:flex;flex-direction:column;gap:12px' },
    h('div', { class: 'filtri-riga' },
      sel('ak-per', 'Periodo', filtroKp.periodo, [['mese', 'Questo mese'], ['futuro', 'Da oggi in poi'], ['30', 'Ultimi 30 giorni'], ['90', 'Ultimi 90 giorni'], ['tutto', 'Dall’attivazione']], v => { filtroKp.periodo = v; }),
      sel('ak-circ', 'Circuito', filtroKp.circuito, [['', 'Tutti i circuiti']].concat(circuiti), v => { filtroKp.circuito = v; }),
      sel('ak-can', 'Canale', filtroKp.canale, [['', 'Tutti i canali']].concat(Object.entries(nomi)), v => { filtroKp.canale = v; })),
    riga({ tipo: 'Totale nel perimetro scelto', titolo: intero(tot.kp) + ' turni venduti da KeiPRO su ' + intero(tot.tot) + (tot.tot ? ' · ' + Math.round(tot.kp / tot.tot * 100) + '%' : ''), sotto: 'Solo prenotazioni valide da canali KeiPRO rilevati tecnicamente; i dichiarati restano «da verificare».' }),
    tabella([{ t: 'Circuito', v: r => r.circuito }, { t: 'Sede', v: r => r.sede }, { t: 'Turni KeiPRO', num: true, v: r => intero(r.kp) }, { t: 'Turni totali', num: true, v: r => intero(r.tot) },
      { t: 'Incidenza', num: true, v: r => r.tot ? Math.round(r.kp / r.tot * 100) + '%' : '—' }, { t: 'Da verificare', num: true, v: r => String(r.dv) }, { t: 'Valore dei servizi KeiPRO', num: true, v: r => euro(r.valKp) }], [...gruppi.values()]),
    tabella([{ t: 'Canale KeiPRO', v: r => nomi[r[0]] || r[0] }, { t: 'Turni venduti', num: true, v: r => intero(r[1]) }], [...perCanale.entries()].sort((a, b) => b[1] - a[1])),
    h('h2', { class: 'h-blk' }, 'Misurazione in simulazione (T8): turni ed extra prenotati tramite KeiPaddock'),
    h('p', { class: 'piccolo' }, 'Ogni riga conta una volta sola, nello stato più avanzato raggiunto: un turno servito non compare anche tra i presentati. Presentati e serviti li certifica il gestore alla chiusura della giornata.'),
    h('div', { class: 'numeri', 'data-t8': '' }, ['prenotato', 'confermato', 'presentato', 'servito'].map(st => h('div', null, h('span', { class: 'piccolo' }, st.charAt(0).toUpperCase() + st.slice(1) + ' · unità turno'), h('span', { class: 'v' }, intero(conta('turno', st))), h('span', { class: 'piccolo' }, 'extra: ' + intero(conta('extra', st)))))),
    h('div', { 'data-vendite': '' }, tabella([{ t: 'Circuito', v: r => r.circuito }, { t: 'Voce', v: r => r.voce }, { t: 'Stato', v: r => r.stato }, { t: 'Righe', num: true, v: r => String(r.n) },
      { t: 'Unità', num: true, v: r => intero(r.unita) + ' ' + (r.unita === 1 ? (r.unitaNome || '') : (PLURALI[r.unitaNome] || r.unitaNome || '')) }, { t: 'Valore dimostrativo', num: true, v: r => euro(r.valore) + (r.senza ? ' · ' + r.senza + ' senza prezzo' : '') }],
      [...piv.values()].sort((x, y) => x.circuito.localeCompare(y.circuito) || x.ordine - y.ordine || x.voce.localeCompare(y.voce) || ORD_ST.indexOf(x.stato) - ORD_ST.indexOf(y.stato)))),
    h('p', { class: 'piccolo' }, 'Provenienza: il filtro «Canale» restringe la tabella a un solo canale KeiPRO; senza filtro le righe sommano tutti i canali KeiPRO.'),
    h('p', { class: 'piccolo' }, 'Valori ai prezzi pubblici dei circuiti e degli extra, dal file di configurazione dimostrativo. Nessuna quota, commissione, fattura o ricavo KeiPRO in questa vista: il modello economico è la decisione D, sospesa. Cassa manuale, QR KartLab Pro e KeiBox non generano quote. Circuiti in attivazione: nessun dato.'));
}


// Versamenti gare alle piste (decisione di Salvo 1/12/2026): quota pagata online meno commissione 10% sul senza IVA più IVA,
// bonifico a cadenza concordata e comunque entro il giorno della gara; causale con numero e codici dei piloti paganti; distinta.
const statoV = { esito: '', aperto: '' };
const CADENZE = [['settimanale', 'Settimanale'], ['bisettimanale', 'Ogni due settimane'], ['mensile', 'Mensile']];
function versamentiGare(c) {
  if (!c.F.versamentiDirezione) return h('p', { class: 'nota-ruolo' }, 'Versamenti non ancora collegati in questa modalità.');
  if (c.F.gareCaricate && !c.F.gareCaricate()) { c.F.preparaGare().then(() => c.ridisegna()); return h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'); }
  const puo = ['dir', 'adm'].includes(c.sessione.interno);
  if (!puo) return h('p', { class: 'nota-ruolo' }, 'Versamenti e rimborsi li gestisce la Direzione.');
  const d = c.F.versamentiDirezione(c.sessione), oggi = c.F.oggi();
  const fatto = (t) => { statoV.esito = t; c.ridisegna(); };
  const prepara = async (k) => {
    const ok = await conferma({ titolo: 'Preparare il versamento a ' + k.circuito + '?', etichetta: 'Prepara il versamento', azione: 'creare la distinta con tutte le quote pagate e non ancora versate',
      perimetro: k.circuito + ' · ' + k.piloti + ' piloti · netto ' + eur(k.daVersareCent), conseguenze: ['le quote entrano in questa distinta e non possono finire in un’altra', 'il bonifico lo fai tu dalla banca: qui si registra solo il riferimento'], responsabilita: 'Direzione KeiPRO' });
    if (!ok) return;
    const r = await c.F.preparaVersamento(c.sessione, k.sede);
    statoV.aperto = r.ok ? r.id : statoV.aperto; fatto(r.ok ? 'Versamento ' + r.codice + ' preparato · netto ' + eur(r.netto_cent) : 'Non preparato: ' + r.motivo);
  };
  const versato = async (v) => {
    const r0 = await conferma({ titolo: 'Bonifico eseguito?', etichetta: 'Registra il bonifico', azione: 'registrare che il bonifico è partito', perimetro: v.codice + ' · ' + eur(v.netto_cent),
      conseguenze: ['il circuito vede il versamento come eseguito'], responsabilita: 'Direzione KeiPRO', campoMotivo: 'Riferimento del bonifico (CRO o TRN)' });
    if (!r0) return;
    const r = await c.F.segnaVersato(c.sessione, v.id, r0.motivo);
    fatto(r.ok ? 'Bonifico registrato · ' + v.codice : 'Non registrato: ' + r.motivo);
  };
  const rimborso = async (x) => {
    const r0 = await conferma({ titolo: 'Rimborso eseguito?', etichetta: 'Registra il rimborso', azione: 'registrare il rimborso al pilota', perimetro: x.codice + ' · ' + x.pilota + ' · ' + eur(x.quota_cent),
      conseguenze: x.versata ? ['la quota era già stata versata alla pista: si compensa sul prossimo versamento'] : ['la quota non era ancora stata versata'], responsabilita: 'Direzione KeiPRO', campoMotivo: 'Riferimento del rimborso' });
    if (!r0) return;
    const r = await c.F.segnaRimborso(c.sessione, x.id, r0.motivo);
    fatto(r.ok ? 'Rimborso registrato · ' + x.codice : 'Non registrato: ' + r.motivo);
  };
  const distinta = (v) => h('div', { class: 'pannello', stile: 'padding:14px;display:flex;flex-direction:column;gap:10px', 'data-distinta': v.codice },
    h('div', { class: 'kv' }, h('span', null, 'Causale'), h('b', { 'data-causale': '' }, v.causale)),
    tabella([{ t: 'Codice pilota', v: r => r.codice_pilota || '—' }, { t: 'Pilota', v: r => r.pilota + (r.squadra ? ' · ' + r.squadra : '') }, { t: 'Gara', v: r => r.gara },
      { t: 'Pagato', num: true, v: r => eur(r.lordoCent ?? r.lordo_cent) }, { t: 'Commissione', num: true, v: r => eur(r.commissioneCent ?? r.commissione_cent) }, { t: 'IVA', num: true, v: r => eur(r.ivaCent ?? r.iva_cent) }, { t: 'Alla pista', num: true, v: r => eur(r.nettoCent ?? r.netto_cent) }], v.righe),
    h('div', { class: 'kvs' }, [['Pagato dai piloti', v.lordo_cent], ['Commissione KeiPaddock', v.commissione_cent], ['IVA sulla commissione', v.iva_cent], ['Compensazioni di rimborsi', v.compensazioni_cent], ['Da bonificare', v.netto_cent]]
      .map(([k, x]) => h('div', { class: 'kv' }, h('span', null, k), h('b', null, (k === 'Compensazioni di rimborsi' && x ? '− ' : '') + eur(x))))));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
    statoV.esito ? h('p', { class: 'esito', role: 'status' }, statoV.esito) : null,
    h('p', { class: 'testo2' }, 'Le quote di gara le pagano i piloti online a KeiPRO. Alla pista va la quota meno la commissione (10% sul senza IVA più IVA), con la cadenza concordata e comunque entro il giorno della gara. La causale porta il numero dei piloti paganti e i loro codici; la distinta il dettaglio.'),
    d.circuiti.map(k => h('section', { class: 'sez', 'data-versamenti': k.sede },
      h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, k.circuito)),
      riga({ tipo: 'Da versare', titolo: eur(k.daVersareCent) + ' · ' + k.piloti + (k.piloti === 1 ? ' pilota pagante' : ' piloti paganti'),
        sotto: k.prossima ? 'Entro il ' + k.prossima.split('-').reverse().join('/') + ' · cadenza ' + k.frequenza : 'Nessuna quota in attesa',
        st: k.prossima && k.prossima <= oggi ? 'warn' : null, stParola: k.prossima && k.prossima <= oggi ? 'Scade oggi o è scaduto' : null,
        azione: k.piloti ? 'Prepara il versamento' : null, pieno: true, onAzione: () => prepara(k), attr: { 'data-da-versare': k.sede } }),
      h('label', { class: 'campo compatto', stile: 'flex-direction:row;align-items:center;gap:8px' }, h('span', null, 'Cadenza concordata'),
        h('select', { 'data-cadenza': k.sede, onChange: e => { const r = c.F.impostaFrequenza(c.sessione, k.sede, e.target.value); fatto(r.ok ? 'Cadenza aggiornata · ' + k.circuito : r.motivo); } },
          CADENZE.map(([v, t]) => h('option', { value: v, selected: k.frequenza === v ? true : null }, t)))),
      k.versamenti.map(v => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        riga({ tipo: v.codice + ' · ' + v.n_piloti + ' piloti', titolo: 'Netto ' + eur(v.netto_cent), sotto: v.stato === 'versato' ? 'Versato il ' + String(v.versato_il).slice(0, 10).split('-').reverse().join('/') + ' · ' + v.riferimento : 'Da bonificare entro il ' + String(v.scade).slice(0, 10).split('-').reverse().join('/'),
          st: v.stato === 'versato' ? 'ok' : 'dec', stParola: v.stato === 'versato' ? 'Versato' : 'Da versare', azione: statoV.aperto === v.id ? 'Chiudi la distinta' : 'Distinta', onAzione: () => { statoV.aperto = statoV.aperto === v.id ? '' : v.id; c.ridisegna(); }, attr: { 'data-versamento': v.codice } }),
        statoV.aperto === v.id ? distinta(v) : null,
        v.stato === 'da_versare' ? h('button', { class: 'btn pieno', stile: 'align-self:flex-start', 'data-versato': v.codice, onClick: () => versato(v) }, 'Registra il bonifico') : null)))),
    h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Rimborsi ai piloti'), h('span', { class: 'piccolo' }, String(d.rimborsi.length))),
      d.rimborsi.length ? d.rimborsi.map(x => riga({ tipo: x.circuito + ' · ' + x.gara, titolo: x.pilota + ' · ' + eur(x.quota_cent), sotto: x.codice + (x.codice_pilota ? ' · pilota ' + x.codice_pilota : '') + (x.versata ? ' · già versata alla pista: si compensa' : ''),
        st: 'warn', stParola: 'Da rimborsare', azione: 'Registra il rimborso', onAzione: () => rimborso(x), attr: { 'data-rimborso': x.codice } })) : h('p', { class: 'testo2' }, 'Nessun rimborso da fare.')),
    h('p', { class: 'piccolo' }, 'Demo: nessun bonifico e nessun rimborso partono da qui. Le coordinate bancarie non si inseriscono in KeiPaddock.'));
}

export default {
  id: 'economia', titolo: 'Economia', icona: ICONE.economia, decisioni: '12, 13',
  render: sezioneAdmin({ id: 'economia', titolo: 'Economia', decisioni: '12, 13', aperte: 'D (modello economico); valori da fissare in Direzione',
    schede: [
      { id: 'keipro', t: 'Turni venduti da KeiPRO', render: (c) => turniKeipro(c) },
      { id: 'quote', t: 'Quote KeiPaddock', render: (c) => quoteKeipaddock(c) },
      { id: 'resa', t: 'Resa delle piste', visibile: (x) => ['dir', 'adm'].includes(x && x.interno), render: (c) => resaPiste(c) },
      { id: 'versamenti', t: 'Versamenti gare', render: (c) => versamentiGare(c) },
      { id: 'costi', t: 'Costi', render: () => tabella([{ t: 'Famiglia di costo', v: r => r }, { t: 'Monetari', num: true, v: () => 'Non impostato' }, { t: 'Interni valorizzati', num: true, v: () => 'Non impostato' }, { t: 'Investimenti', num: true, v: () => '—' }],
        ['Sviluppo iniziale', 'Acquisizione e attivazione', 'Gestione ricorrente', 'Costi marginali']) },
      { id: 'soglie', t: 'Budget e soglie', render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        ['Informativa', 'Attenzione', 'Intervento', 'Riserva per le comunicazioni necessarie', 'Limite assoluto'].map((l, i) => riga({ tipo: 'Livello ' + (i + 1) + ' di 5', titolo: l, sotto: 'Soglia: da fissare in Direzione' + (i === 4 ? ' · mai superato in automatico' : ''), st: i === 1 ? 'warn' : null, stParola: i === 1 ? 'Raggiunto (dimostrativo)' : null }))) },
      { id: 'rapp', t: 'Rapporti', render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        ['Valore per il partner', 'Ricavi KeiPRO (maturati, fatturati, incassati)', 'Margine di contribuzione', 'Redditività per partner', 'Redditività per pacchetto', 'Risultato operativo della piattaforma'].map(t => riga({ tipo: 'Grandezza economica', titolo: t, sotto: 'Dati insufficienti · qualità della base storica: da valutare (A–D)' }))) },
      { id: 'sim', t: 'Simulatore', render: () => tabella([{ t: 'Scenario', v: r => r + (r === 1 ? ' circuito' : ' circuiti') }, { t: 'Costi', num: true, v: () => 'Valori da impostare' }, { t: 'Ricavi', num: true, v: () => 'Valori da impostare' }], [1, 10, 50, 100, 500]) },
    ] }),
};
