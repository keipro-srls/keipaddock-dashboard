// KeiPaddock · KeiPaddock › Circuiti (Salvo, 08/12/2026 22:29: «mi deve poter far creare nuovi profili piste, accendere o
// spegnere i servizi per KeiPaddock»; «passalo a reale»).
// Dati veri su keipaddock.com, con le funzioni già in produzione e controllate dal database (comune.e_admin):
//   · nuovo circuito: comune.crea_organizzazione + comune.crea_circuito (nasce in «bozza», non visibile su KeiPaddock);
//   · visibile su KeiPaddock sì/no: comune.imposta_stato_circuito (attivo ↔ sospeso), con il motivo;
//   · moduli Rental e Partner accesi/spenti: comune.imposta_modulo, con il motivo (Campionati non ancora disponibile).
// Ogni cambio finisce nel registro del database (comune._registra). I servizi del listino li configura il circuito nel suo
// Manager; KeiPRO li approva in Catalogo (decisione 6: KeiPRO non cambia i servizi di un circuito senza delega).
import { h, stato, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as L from '../../core/kartlab-lettura.js';
import * as RM from '../../core/remoto.js';
import { testa, riquadri, num } from './_kp.js';
import { graficaPista } from './sagome.js';
import { bloccoScheda as contrattiPista } from './contratti-paddocker.js';   // CONTRATTI-PADDOCKER-01
import { livelloDi, etichettaLivello, PIANI } from '../../core/livello.js';   // LIVELLI-01

const ICONA = 'M4 20V8l8-5 8 5v12M9 20v-6h6v6';
const st = { dati: null, inCorso: false, errore: '', esito: '', nuovo: false, err: '', invio: false, piste: null, q: '', pubblici: {} };
const MODULI = [['rental', 'Rental'], ['partner', 'Partner'], ['campionati', 'Campionati']];
const STATO_C = { bozza: ['dec', 'Bozza · non visibile'], attivo: ['ok', 'Visibile su KeiPaddock'], sospeso: ['stop', 'Sospeso'], eliminato: ['stop', 'Eliminata'] };

const DEMO = {
  circuiti: [{ id: 'demo-3', slug: 'pista-chiusa', nome: 'Pista chiusa', nome_breve: 'Chiusa', stato: 'eliminato', pista_id: null, organizzazione_id: 'o2', creato: '2026-12-01T10:00:00Z' }, { id: 'demo-1', slug: 'triscina', nome: 'Circuito di esempio', nome_breve: 'Esempio', stato: 'attivo', pista_id: 'triscina', organizzazione_id: 'o1', creato: '2026-11-29T10:00:00Z' },
    { id: 'demo-2', slug: 'pista-nuova', nome: 'Pista in preparazione', nome_breve: 'Nuova', stato: 'bozza', pista_id: null, organizzazione_id: 'o2', creato: '2026-12-08T10:00:00Z' }],
  org: [{ id: 'o1', nome: 'Circuito di esempio srl', stato: 'attiva' }, { id: 'o2', nome: 'Pista in preparazione', stato: 'bozza' }],
  moduli: [{ organizzazione_id: 'o1', modulo: 'rental', stato: 'attivo' }],
  rental: [{ circuito_id: 'demo-1', attivo: false, kart_modello: null, note: null }],
};

function carica(c) {
  if (st.inCorso) return; st.inCorso = true; st.errore = '';
  const fatto = (d) => { st.dati = d; st.inCorso = false; setTimeout(() => c.ridisegna(), 0); };   // mai ridisegnare dentro render
  if (L.stato() !== 'pronta') { fatto({ demo: true, ...DEMO }); return; }
  Promise.all([
    L.leggiTabella('comune.circuiti', 'id,slug,nome,nome_breve,stato,pista_id,organizzazione_id,creato,luogo_erogazione', 'creato.asc'),
    L.leggiTabella('comune.organizzazioni', 'id,nome,stato,tipo', 'creato.asc'),
    L.leggiTabella('comune.org_moduli', 'organizzazione_id,modulo,stato,dal'),
    L.leggiTabella('comune.rental_config', 'circuito_id,attivo,kart_modello,note').catch(() => null),   // RENTAL-PISTA-01
  ]).then(([circuiti, org, moduli, rental]) => fatto({ demo: false, circuiti, org, moduli, rental }), e => { st.errore = e.message; st.inCorso = false; c.ridisegna(); });
}
const ricarica = (c) => { st.dati = null; carica(c); };
const slugDa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

async function azione(c, cosa, fn) {
  const r = await conferma(cosa);
  if (!r) return;
  try { await fn(r.motivo); st.esito = cosa.fatto; ricarica(c); } catch (e) { st.errore = e.message; c.ridisegna(); }
}

// LIVELLI-01 (Salvo 17/12/2026) · Livello del Manager: Paddock o Paddock Live. Lo decide la Direzione da qui, con motivo,
// nel registro (keipaddock.imposta_livello_pista). Salvo 17/12 07:07: «il piano lo decido io da dashboard».
const stL = { apri: null, err: '', esito: '' };
function livelloScheda(c, x) {
  if (!c.F.livelloPista || !['dir', 'adm'].includes(c.sessione.interno)) return null;
  const l = livelloDi(c, x.id);
  const puo = c.sessione.interno === 'dir' && c.F.impostaLivelloPista && l !== undefined && l !== null;
  const aperto = stL.apri === x.id;
  const scegli = async (piano) => {
    const ok = await conferma({ titolo: PIANI[piano] + ' per ' + x.nome + '?', etichetta: 'Imposta', azione: 'impostare il livello del Manager della pista',
      perimetro: x.nome + ' · ' + PIANI[piano], responsabilita: 'Direzione KeiPRO', campoMotivo: 'Contratto o motivo',
      conseguenze: piano === 'paddock_live' ? ['la pista apre le iscrizioni online, crea gare SWS e ACI, usa bandiere e classifica live', 'le sue gare in corso compaiono nell’elenco su keipaddock.com, senza tempi']
        : ['niente iscrizioni online, formati SWS e ACI, bandiere e classifica live: nel Manager restano chiusi con il lucchetto', 'le gare già aperte restano aperte e si possono chiudere o annullare'] });
    if (!ok) return;
    const r = await c.F.impostaLivelloPista(c.sessione, x.id, piano, ok.motivo);
    if (r && r.ok) { stL.apri = null; stL.err = ''; stL.esito = 'Livello salvato · ' + x.nome; }
    else stL.err = 'Non salvato: ' + ((r && r.motivo) || 'errore');
    c.ridisegna();
  };
  return h('div', { class: 'kp-livello', 'data-livello': x.slug || x.id, stile: 'display:flex;flex-direction:column;gap:8px;padding-top:12px' },
    h('h4', { class: 'h-blk' }, 'Livello del Manager'),
    stL.esito === 'Livello salvato · ' + x.nome ? esito(stL.esito) : null,
    h('dl', { class: 'kp-campi' }, h('dt', null, 'Livello'), h('dd', { 'data-livello-pista': x.slug || x.id }, l && !l.piano ? h('span', { class: 'na' }, 'Da impostare · funzioni Live chiuse') : etichettaLivello(l))),
    aperto ? h('div', { class: 'kp-azioni', role: 'group', 'aria-label': 'Livello per ' + x.nome },
      Object.keys(PIANI).map(k => h('button', { class: 'btn' + (l && l.piano === k ? '' : ' pieno'), type: 'button', 'data-scegli-livello': k, disabled: l && l.piano === k ? true : null, onClick: () => scegli(k) }, PIANI[k])),
      h('button', { class: 'btn', type: 'button', onClick: () => { stL.apri = null; stL.err = ''; c.ridisegna(); } }, 'Annulla'))
      : puo ? h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-imposta-livello': x.slug || x.id, onClick: () => { stL.apri = x.id; stL.err = ''; stL.esito = ''; c.ridisegna(); } }, l.piano ? 'Cambia il livello' : 'Imposta il livello')) : null,
    stL.err && aperto ? h('p', { class: 'avviso', role: 'alert' }, stL.err) : null,
    l === null ? h('p', { class: 'piccolo' }, 'Livello non letto dal database: ricarica la pagina.') : null,
    h('p', { class: 'piccolo' }, 'Paddock 49 € al mese + IVA · Paddock Live 99 € al mese + IVA. Lo decide la Direzione da qui: il contratto non lo cambia da solo.'));
}

// PADDOCK-RESA-01 · Condizioni commerciali della pista (Salvo, 09/12/2026 17:12: «le condizioni commerciali le dobbiamo
// inserire nella scheda dedicata alla pista»). Percentuale sui pass 24 ore dal contratto (keipaddock.imposta_pct_pass, solo
// Direzione, con data di decorrenza e motivo, nel registro); 5 € per ogni abbonamento Rental e Privato nuovo arrivato dal QR
// della pista: regola KeiPRO uguale per tutte, si legge da keipaddock.resa_regole().
const stC = { chiesto: '', err: '', apri: null, esito: '', apriQr: null };
function datiResa(c) {
  const mese = c.F.oggi().slice(0, 7);
  let d = null; try { d = c.F.resaPiste ? c.F.resaPiste(c.sessione, mese) : null; } catch (e) { return { negato: true }; }
  if (d && !Array.isArray(d.piste)) return { d: null, mese, guasto: true };   // risposta inattesa: la scheda resta usabile
  if (!d && c.F.caricaResaPiste && stC.chiesto !== mese) { stC.chiesto = mese; c.F.caricaResaPiste(mese).then(() => c.ridisegna(), (e) => { stC.err = e.message; c.ridisegna(); }); }
  return { d, mese };
}
const eurC = (cent) => (cent == null ? '—' : (cent / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
function condizioni(c, x, demo) {
  const { d, mese, negato, guasto } = datiResa(c);
  if (negato) return null;   // il ruolo non vede le condizioni economiche
  const riga = d && d.piste.find(p => p.circuito_id === x.id);
  const R = (d && d.regole) || { quota_rental_cent: 500, quota_privato_cent: 500 };
  const puo = !demo && !guasto && c.sessione.interno === 'dir';
  const pct = riga ? riga.pct_pass : null;
  const aperto = stC.apri === x.id;
  // QUOTE-QR-01 (Salvo 13/12 21:57): importi del QR modificabili per pista; senza importi della pista vale la regola KeiPRO
  const qrR = riga && riga.qr_rental_cent != null ? riga.qr_rental_cent : R.quota_rental_cent;
  const qrP = riga && riga.qr_privato_cent != null ? riga.qr_privato_cent : R.quota_privato_cent;
  const apertoQr = stC.apriQr === x.id;
  const salvaQr = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const cent = (k) => { const t = String(f.get(k) || '').trim().replace(',', '.'); const v = Number(t); return t === '' || !(v >= 0 && v <= 1000) || Math.round(v * 100) !== v * 100 ? null : Math.round(v * 100); };
    const rc = cent('rental'), pc = cent('privato'), dal = String(f.get('dal') || '');
    if (rc == null || pc == null) { stC.err = 'Importi non validi: da 0 a 1.000 €, al massimo due decimali'; c.ridisegna(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dal)) { stC.err = 'Scegli da quando vale'; c.ridisegna(); return; }
    const ok = await conferma({ titolo: 'Importi del QR per ' + x.nome + '?', etichetta: 'Imposta', azione: 'registrare gli importi alla pista per ogni abbonamento nuovo dal suo QR',
      perimetro: x.nome + ' · Rental ' + eurC(rc) + ' · Privato ' + eurC(pc) + ' · dal ' + dal.split('-').reverse().join('/'),
      conseguenze: ['vale per gli abbonamenti nati da quel giorno in poi; quelli già nati restano con l\'importo di allora', 'la pista lo vede nel suo Manager, in Resa della pista'],
      responsabilita: 'Direzione KeiPRO', campoMotivo: 'Contratto o motivo' });
    if (!ok) return;
    const r = await c.F.impostaQuoteQr(c.sessione, x.id, rc, pc, dal, ok.motivo);
    if (r && r.ok) { stC.apriQr = null; stC.err = ''; stC.esito = 'Condizioni salvate · ' + x.nome + ' · registrate nel registro delle azioni'; if (c.F.caricaResaPiste) await c.F.caricaResaPiste(mese).catch(() => {}); }
    else stC.err = 'Non salvate: ' + ((r && r.motivo) || 'errore');
    c.ridisegna();
  };
  const salva = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const v = Number(String(f.get('pct') || '').replace(',', '.')), dal = String(f.get('dal') || '');
    if (String(f.get('pct') || '').trim() === '' || !(v >= 0 && v <= 100)) { stC.err = 'Percentuale non valida: da 0 a 100'; c.ridisegna(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dal)) { stC.err = 'Scegli da quando vale'; c.ridisegna(); return; }
    const ok = await conferma({ titolo: String(v).replace('.', ',') + '% sui pass per ' + x.nome + '?', etichetta: 'Imposta', azione: 'registrare la percentuale della pista sui pass 24 ore',
      perimetro: x.nome + ' · dal ' + dal.split('-').reverse().join('/'), conseguenze: ['vale per i pass venduti da quel giorno in poi', 'la pista la vede nel suo Manager, in Resa della pista'],
      responsabilita: 'Direzione KeiPRO', campoMotivo: 'Contratto o motivo' });
    if (!ok) return;
    const r = await c.F.impostaPctPass(c.sessione, x.id, v, dal, ok.motivo);
    if (r && r.ok) { stC.apri = null; stC.err = ''; stC.esito = 'Condizioni salvate · ' + x.nome + ' · registrate nel registro delle azioni'; if (c.F.caricaResaPiste) await c.F.caricaResaPiste(mese).catch(() => {}); }
    else stC.err = 'Non salvate: ' + ((r && r.motivo) || 'errore');
    c.ridisegna();
  };
  return h('div', { class: 'kp-condizioni', 'data-condizioni': x.slug, stile: 'display:flex;flex-direction:column;gap:8px;padding-top:12px' },
    h('h4', { class: 'h-blk' }, 'Condizioni commerciali'),
    stC.esito && stC.esito.endsWith(x.nome + ' · registrate nel registro delle azioni') ? esito(stC.esito) : null,
    h('dl', { class: 'kp-campi' },
      h('dt', null, 'Percentuale sui pass 24 ore'), h('dd', { 'data-pct-pista': x.slug }, demo ? h('span', { class: 'na' }, 'Con i dati veri') : guasto ? h('span', { class: 'na' }, 'Non disponibile') : !d ? 'Carico…' : pct == null ? h('span', { class: 'na' }, 'Da impostare') : String(pct).replace('.', ',') + '%'),
      h('dt', null, 'Per ogni abbonamento Rental nuovo dal QR'), h('dd', { 'data-qr-rental': x.slug }, eurC(qrR) + ' alla pista'),
      h('dt', null, 'Per ogni abbonamento Privato nuovo dal QR'), h('dd', { 'data-qr-privato': x.slug }, eurC(qrP) + ' alla pista')),
    aperto ? h('form', { class: 'kp-azioni', onSubmit: salva, 'aria-label': 'Percentuale sui pass per ' + x.nome },
      h('label', { class: 'kp-campo' }, h('span', null, '% sui pass'), h('input', { name: 'pct', type: 'number', min: '0', max: '100', step: '0.5', inputmode: 'decimal', value: pct == null ? '' : String(pct), required: true, stile: 'width:90px' })),
      h('label', { class: 'kp-campo' }, h('span', null, 'Vale dal'), h('input', { name: 'dal', type: 'date', value: mese + '-01', required: true })),
      h('button', { class: 'btn pieno', type: 'submit' }, 'Salva'),
      h('button', { class: 'btn', type: 'button', onClick: () => { stC.apri = null; stC.err = ''; c.ridisegna(); } }, 'Annulla'))
      : apertoQr ? h('form', { class: 'kp-azioni', onSubmit: salvaQr, 'aria-label': 'Importi del QR per ' + x.nome, 'data-form-qr': x.slug },
        h('label', { class: 'kp-campo' }, h('span', null, 'Rental €'), h('input', { name: 'rental', type: 'number', min: '0', max: '1000', step: '0.01', inputmode: 'decimal', value: String(qrR / 100), required: true, stile: 'width:90px' })),
        h('label', { class: 'kp-campo' }, h('span', null, 'Privato €'), h('input', { name: 'privato', type: 'number', min: '0', max: '1000', step: '0.01', inputmode: 'decimal', value: String(qrP / 100), required: true, stile: 'width:90px' })),
        h('label', { class: 'kp-campo' }, h('span', null, 'Vale dal'), h('input', { name: 'dal', type: 'date', value: c.F.oggi(), required: true })),
        h('button', { class: 'btn pieno', type: 'submit' }, 'Salva'),
        h('button', { class: 'btn', type: 'button', onClick: () => { stC.apriQr = null; stC.err = ''; c.ridisegna(); } }, 'Annulla'))
      : puo ? h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-imposta-pct': x.slug, onClick: () => { stC.apri = x.id; stC.apriQr = null; stC.err = ''; stC.esito = ''; c.ridisegna(); } }, pct == null ? 'Imposta la percentuale' : 'Cambia la percentuale'),
        c.F.impostaQuoteQr ? h('button', { class: 'btn', type: 'button', 'data-imposta-qr': x.slug, onClick: () => { stC.apriQr = x.id; stC.apri = null; stC.err = ''; stC.esito = ''; c.ridisegna(); } }, 'Cambia gli importi del QR') : null) : null,
    (aperto || apertoQr) && stC.err ? h('p', { class: 'avviso', role: 'alert' }, stC.err) : (!aperto && stC.err && !d ? h('p', { class: 'piccolo' }, 'Condizioni non caricate: ' + stC.err) : null),
    h('p', { class: 'piccolo' }, 'Percentuale e importi del QR li imposta la Direzione dal contratto, con la data da cui valgono; senza importi della pista vale la regola KeiPRO (' + eurC(R.quota_rental_cent) + '). Quanto ha prodotto la pista: Soldi › Resa delle piste.'),
    quotaPrenotazioni(c, x, demo));
}

// Quota KeiPaddock sulle prenotazioni del portale (Direzione 10/12/2026 punto 3): percentuale sul prezzo pagato, IVA compresa, per ogni pilota
// presentato, fatturata alla pista a fine mese. La imposta la Direzione dal contratto, con periodo (dal, fino al facoltativo) e motivo.
const stQ = { apri: null, err: '', esito: '' };
function quotaPrenotazioni(c, x, demo) {
  if (!c.F.condizioniQuota || c.sessione.interno !== 'dir') return null;   // condizioni economiche: solo Direzione, come la Resa delle piste
  const cond = c.F.condizioniQuota(x.id);
  const puo = !demo && !guasto(cond) && c.sessione.interno === 'dir';   // come la percentuale sui pass: con i dati dimostrativi non si imposta
  const aperto = stQ.apri === x.id;
  const testo = (q) => String(q.pct).replace('.', ',') + '% dal ' + q.dal.split('-').reverse().join('/') + (q.al ? ' al ' + q.al.split('-').reverse().join('/') : '') + (q.motivo ? ' · ' + q.motivo : '');
  const salva = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const v = Number(String(f.get('pct') || '').replace(',', '.')), dal = String(f.get('dal') || ''), al = String(f.get('al') || '');
    if (String(f.get('pct') || '').trim() === '' || !(v >= 0 && v <= 100)) { stQ.err = 'Percentuale non valida: da 0 a 100'; c.ridisegna(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dal)) { stQ.err = 'Scegli da quando vale'; c.ridisegna(); return; }
    if (al && al < dal) { stQ.err = 'La fine viene prima dell’inizio'; c.ridisegna(); return; }
    const ok = await conferma({ titolo: String(v).replace('.', ',') + '% sulle prenotazioni per ' + x.nome + '?', etichetta: 'Imposta', azione: 'registrare la quota KeiPaddock sulle prenotazioni del portale',
      perimetro: x.nome + ' · dal ' + dal.split('-').reverse().join('/') + (al ? ' al ' + al.split('-').reverse().join('/') : ' senza scadenza'),
      conseguenze: ['vale sui turni dei piloti presentati in quel periodo, calcolata sul prezzo pagato, IVA compresa', 'un periodo che si sovrappone a uno già registrato viene rifiutato', 'nessuna fattura parte da qui'],
      responsabilita: 'Direzione KeiPRO', campoMotivo: 'Contratto o motivo' });
    if (!ok) return;
    const r = await c.F.impostaQuotaPrenotazioni(c.sessione, x.id, v, dal, al || null, ok.motivo);
    if (r && r.ok) { stQ.apri = null; stQ.err = ''; stQ.esito = 'Quota salvata · ' + x.nome; } else stQ.err = 'Non salvata: ' + ((r && r.motivo) || 'errore');
    c.ridisegna();
  };
  return h('div', { 'data-quota-prenotazioni': x.slug, stile: 'display:flex;flex-direction:column;gap:8px;padding-top:8px' },
    stQ.esito === 'Quota salvata · ' + x.nome ? esito(stQ.esito) : null,
    h('dl', { class: 'kp-campi' }, h('dt', null, 'Quota sulle prenotazioni (portale)'),
      h('dd', { 'data-quota-pista': x.slug }, cond === undefined ? 'Carico…' : guasto(cond) ? h('span', { class: 'na' }, 'Non disponibile: ' + cond.errore)
        : cond.length ? cond.map(testo).join(' · ') : h('span', { class: 'na' }, 'Da impostare'))),
    aperto ? h('form', { class: 'kp-azioni', onSubmit: salva, 'aria-label': 'Quota sulle prenotazioni per ' + x.nome },
      h('label', { class: 'kp-campo' }, h('span', null, '% sul turno'), h('input', { name: 'pct', type: 'number', min: '0', max: '100', step: '0.5', inputmode: 'decimal', required: true, stile: 'width:90px' })),
      h('label', { class: 'kp-campo' }, h('span', null, 'Vale dal'), h('input', { name: 'dal', type: 'date', value: c.F.oggi().slice(0, 7) + '-01', required: true })),
      h('label', { class: 'kp-campo' }, h('span', null, 'Fino al (facoltativo)'), h('input', { name: 'al', type: 'date' })),
      h('button', { class: 'btn pieno', type: 'submit' }, 'Salva'),
      h('button', { class: 'btn', type: 'button', onClick: () => { stQ.apri = null; stQ.err = ''; c.ridisegna(); } }, 'Annulla'))
      : puo ? h('div', { class: 'kp-azioni' }, h('button', { class: 'btn', type: 'button', 'data-imposta-quota': x.slug, onClick: () => { stQ.apri = x.id; stQ.err = ''; stQ.esito = ''; c.ridisegna(); } },
        cond && cond.length ? 'Aggiungi un periodo' : 'Imposta la quota')) : null,
    aperto && stQ.err ? h('p', { class: 'avviso', role: 'alert' }, stQ.err) : null,
    h('p', { class: 'piccolo' }, 'Percentuale sul prezzo pagato dal pilota, IVA compresa, per ogni pilota presentato, fatturata alla pista a fine mese. Niente quota su disdette e mancate presentazioni.'));
}
const guasto = (cond) => !!(cond && !Array.isArray(cond) && cond.errore);

// Grafica della pista (Salvo, 09/12/2026 17:43: «qui inserisci la sezione grafica, con roll-up modificabile e qr modificabile.
// oltre al roll up fai lo stesso con i banner»): lo stesso editor di Messaggi › Sagome e roll-up, con il QR della pista già
// pronto (kartlabpro.com/p/<pista>?f=<fonte>). Si aprono una alla volta; i file si scaricano, niente si stampa o si invia da qui.
const stG = { aperta: null };
function grafica(c, x) {
  const aperta = stG.aperta === x.slug;
  return h('div', { class: 'kp-grafica-blocco', 'data-grafica-pista': x.slug, stile: 'display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--line)' },
    h('div', { class: 'kp-int', stile: 'border-bottom:0;padding:0' },
      h('span', null, h('b', null, 'Grafica della pista'), h('span', { class: 'piccolo' }, 'Banner pista 150 × 70 (Pro, Rental, KeiPaddock), roll-up 85 × 200 e banner 300 × 100 con il QR di ' + x.nome + ': testi, sponsor e QR modificabili')),
      h('button', { class: 'btn' + (aperta ? '' : ' pieno'), type: 'button', 'aria-expanded': aperta ? 'true' : 'false', 'data-apri-grafica': x.slug,
        onClick: () => { stG.aperta = aperta ? null : x.slug; c.ridisegna(); } }, aperta ? 'Chiudi' : 'Apri banner e roll-up')),
    aperta ? graficaPista(x.slug, x.nome, x) : null);
}

const stA = { aperte: new Set(), q: '', filtro: 'tutti' };
/** Riassunto delle condizioni nella riga chiusa: solo quello che c'è, «da impostare» se manca (mai zero inventato). */
function riassuntoCondizioni(c, x) {
  const { d, negato, guasto } = datiResa(c);
  if (negato || guasto || !d) return null;
  const riga = d.piste.find(p => p.circuito_id === x.id);
  const pct = riga ? riga.pct_pass : null;
  return h('span', { class: pct == null ? 'kp-circ-dec' : null, 'data-riassunto-pct': x.slug }, ' · % pass ' + (pct == null ? 'da impostare' : String(pct).replace('.', ',') + '%'));
}
const FILTRI_C = [['tutti', 'Tutti', () => true], ['attivo', 'Visibili', x => x.stato === 'attivo'], ['bozza', 'In bozza', x => x.stato === 'bozza'], ['sospeso', 'Sospesi', x => x.stato === 'sospeso']];
function elencoCircuiti(c, d, puo) {
  const q = stA.q.trim().toLowerCase();
  const f = (FILTRI_C.find(r => r[0] === stA.filtro) || FILTRI_C[0])[2];
  const lista = d.circuiti.filter(x => f(x) && (!q || (x.nome + ' ' + x.slug).toLowerCase().includes(q)));
  const tutteAperte = lista.length && lista.every(x => stA.aperte.has(x.id));
  return [
    h('div', { class: 'kp-circ-filtri', role: 'search' },
      h('label', { class: 'kp-campo' }, h('span', null, 'Cerca una pista'),
        h('input', { type: 'search', value: stA.q, placeholder: 'Nome o indirizzo', 'data-cerca-circuito': '',
          onInput: (e) => { stA.q = e.target.value; const pos = e.target.selectionStart; c.ridisegna(); const n = document.querySelector('[data-cerca-circuito]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} } } })),
      h('div', { class: 'kp-azioni', role: 'group', 'aria-label': 'Filtra i circuiti' },
        FILTRI_C.map(([id, t, fn]) => h('button', { class: 'btn' + (stA.filtro === id ? ' pieno' : ''), type: 'button', 'aria-pressed': stA.filtro === id ? 'true' : 'false', 'data-filtro-circuiti': id,
          onClick: () => { stA.filtro = id; c.ridisegna(); } }, t + ' ' + d.circuiti.filter(fn).length)),
        lista.length > 1 ? h('button', { class: 'btn', type: 'button', 'data-apri-tutti': '', onClick: () => { tutteAperte ? lista.forEach(x => stA.aperte.delete(x.id)) : lista.forEach(x => stA.aperte.add(x.id)); c.ridisegna(); } },
          tutteAperte ? 'Chiudi tutti' : 'Apri tutti') : null)),
    lista.length ? lista.map(x => schedaCircuito(c, x, d, puo)) : h('p', { class: 'kp-vuoto' }, q ? 'Nessun circuito con «' + stA.q.trim() + '».' : 'Nessun circuito in questo filtro.')];
}
function schedaCircuito(c, x, d, puo) {
  const org = d.org.find(o => o.id === x.organizzazione_id) || {};
  const mod = (m) => (d.moduli.find(r => r.organizzazione_id === x.organizzazione_id && r.modulo === m) || {}).stato || 'non_attivo';
  const [sk, sp] = STATO_C[x.stato] || ['neu', x.stato];
  const reale = !d.demo && puo;
  const perimetro = x.nome + ' (' + x.slug + ')';
  const visibile = x.stato === 'attivo';
  if (window.__kpScheda === x.id) { window.__kpScheda = null; stA.aperte.add(x.id); setTimeout(() => document.querySelector('[data-circuito="' + x.slug + '"]')?.scrollIntoView({ block: 'start' }), 0); }
  // CIRCUITI-ACCORDION-01 (Salvo 18/12/2026 08:03: «appena abbiamo 20 piste che facciamo?»): ogni circuito è una riga chiusa con il riassunto;
  // si apre toccandola e mostra la scheda completa di prima.
  const aperta = stA.aperte.has(x.id), idCorpo = 'circ-' + x.slug;
  const accesi = MODULI.filter(([m]) => mod(m) === 'attivo').map(([, t]) => t);
  const testaRiga = h('button', { class: 'kp-circ-testa', type: 'button', 'aria-expanded': aperta ? 'true' : 'false', 'aria-controls': idCorpo, 'data-apri-circuito': x.slug,
      onClick: () => { aperta ? stA.aperte.delete(x.id) : stA.aperte.add(x.id); c.ridisegna(); } },
    h('span', { class: 'kp-circ-nome' }, h('b', null, x.nome), h('span', { class: 'piccolo' }, x.slug + ' · ' + (org.nome || '—'))),
    h('span', { class: 'kp-circ-servizi piccolo' }, accesi.length ? accesi.join(' · ') : 'Nessun servizio acceso', riassuntoCondizioni(c, x)),
    stato(sk, sp),
    h('span', { class: 'kp-circ-freccia', 'aria-hidden': 'true' }, aperta ? '▴' : '▾'));
  if (!aperta) return h('section', { class: 'kp-dettaglio kp-circ chiusa', 'aria-label': 'Circuito ' + x.nome, 'data-circuito': x.slug }, testaRiga);
  return h('section', { class: 'kp-dettaglio kp-circ', 'aria-label': 'Circuito ' + x.nome, 'data-circuito': x.slug, id: idCorpo },
    testaRiga,
    h('dl', { class: 'kp-campi' },
      h('dt', null, 'Indirizzo su KeiPaddock'), h('dd', null, 'keipaddock.com/circuito/' + x.slug),
      h('dt', null, 'Pista KartLab'), h('dd', null, x.pista_id || h('span', { class: 'na' }, 'Non collegata')),
      h('dt', null, 'Organizzazione'), h('dd', null, (org.nome || '—') + (org.stato ? ' · ' + org.stato : ''))),
    h('div', { class: 'kp-interruttori', role: 'group', 'aria-label': 'Servizi di ' + x.nome },
      h('div', { class: 'kp-int' }, h('span', null, h('b', null, 'Visibile su KeiPaddock'), h('span', { class: 'piccolo' }, visibile ? 'I piloti trovano la pagina del circuito' : 'La pagina non compare su KeiPaddock')),
        h('button', { class: 'btn' + (visibile ? '' : ' pieno'), type: 'button', disabled: reale ? null : true, 'aria-pressed': visibile ? 'true' : 'false',
          onClick: () => azione(c, { titolo: visibile ? 'Togli ' + x.nome + ' da KeiPaddock?' : 'Metti ' + x.nome + ' su KeiPaddock?', etichetta: visibile ? 'Sospendi' : 'Rendi visibile',
            azione: visibile ? 'sospendere il circuito su KeiPaddock' : 'rendere visibile il circuito su KeiPaddock', perimetro, campoMotivo: 'Motivo',
            conseguenze: [visibile ? 'la pagina e le prenotazioni online del circuito non sono più raggiungibili' : 'la pagina del circuito compare su KeiPaddock con i servizi approvati'],
            responsabilita: 'Direzione KeiPRO', fatto: (visibile ? 'Sospeso: ' : 'Visibile su KeiPaddock: ') + x.nome },
            (motivo) => RM.rpc('imposta_stato_circuito', { p_circuito: x.id, p_stato: visibile ? 'sospeso' : 'attivo', p_motivo: motivo }, { schema: 'comune' })) },
          visibile ? 'Sospendi' : 'Rendi visibile')),
      MODULI.map(([m, t]) => { const on = mod(m) === 'attivo', bloccato = m === 'campionati';
        return h('div', { class: 'kp-int' }, h('span', null, h('b', null, t), h('span', { class: 'piccolo' }, bloccato ? 'Non ancora disponibile' : on ? 'Acceso' : mod(m) === 'sospeso' ? 'Spento' : 'Mai acceso')),
          h('button', { class: 'btn' + (on ? '' : ' pieno'), type: 'button', disabled: reale && !bloccato ? null : true, 'aria-pressed': on ? 'true' : 'false',
            onClick: () => azione(c, { titolo: (on ? 'Spegni ' : 'Accendi ') + t + ' per ' + x.nome + '?', etichetta: on ? 'Spegni' : 'Accendi',
              azione: (on ? 'spegnere' : 'accendere') + ' il servizio ' + t, perimetro: (org.nome || x.nome), campoMotivo: 'Motivo',
              conseguenze: [on ? 'il servizio smette di funzionare per tutti i circuiti di questa organizzazione' : 'il servizio si attiva per questa organizzazione'],
              responsabilita: 'Direzione KeiPRO', fatto: t + (on ? ' spento' : ' acceso') + ': ' + x.nome },
              (motivo) => RM.rpc('imposta_modulo', { p_org: x.organizzazione_id, p_modulo: m, p_attivo: !on, p_motivo: motivo }, { schema: 'comune' })) },
            on ? 'Spegni' : 'Accendi')); }),
      rentalPista(c, x, d, reale, mod('rental') === 'attivo')),
    apriNelManager(c, x, d.demo, puo),
    livelloScheda(c, x),
    condizioni(c, x, d.demo),
    contrattiPista(c, x),
    grafica(c, x),
    h('p', { class: 'piccolo' }, 'Listino, orari e pagina su KeiPaddock si configurano nel Manager della pista: la Direzione ci entra come amministratore, il gestore con i permessi «catalogo» e «prezzi» (le sue voci nuove le approvi in Catalogo).'),
    eliminaPista(c, x, reale, perimetro));
}

// ADMIN-ELIMINA-01 (Salvo, 13/12/2026 10:47: «dammi la possibilità in admin di cancellare le piste»): comune.elimina_circuito.
// La pista sparisce da KeiPaddock, dal QR e dagli elenchi; prenotazioni, pagamenti, turni e registro restano e si ripristina.
function eliminaPista(c, x, reale, perimetro) {
  return h('div', { class: 'kp-azioni', 'data-elimina': x.slug },
    h('button', { class: 'btn', type: 'button', stile: 'color:var(--stop, #B42318)', disabled: reale ? null : true,
      onClick: () => azione(c, { titolo: 'Eliminare ' + x.nome + '?', etichetta: 'Elimina la pista', azione: 'eliminare la pista', perimetro, campoMotivo: 'Motivo',
        conseguenze: ['la pista sparisce da KeiPaddock, dal QR, dall’Admin e dalla Dashboard; il Rental della pista si spegne',
          'prenotazioni, pagamenti, turni e registro restano salvati: si ripristina da «Piste eliminate»'],
        responsabilita: 'Direzione KeiPRO', fatto: 'Eliminata: ' + x.nome },
        (motivo) => RM.rpc('elimina_circuito', { p_circuito: x.id, p_motivo: motivo }, { schema: 'comune' })) }, 'Elimina la pista'));
}
function pisteEliminate(c, d, puo) {
  const el = d.circuiti.filter(x => x.stato === 'eliminato');
  if (!el.length) return null;
  const reale = !d.demo && puo;
  return h('details', { class: 'kp-sez', 'data-eliminate': el.length },
    h('summary', null, 'Piste eliminate (' + el.length + ')'),
    el.map(x => h('div', { class: 'kp-int' }, h('span', null, h('b', null, x.nome), h('span', { class: 'piccolo' }, x.slug + ' · i dati restano salvati')),
      h('button', { class: 'btn', type: 'button', disabled: reale ? null : true,
        onClick: () => azione(c, { titolo: 'Ripristinare ' + x.nome + '?', etichetta: 'Ripristina', azione: 'ripristinare la pista', perimetro: x.nome + ' (' + x.slug + ')', campoMotivo: 'Motivo',
          conseguenze: ['la pista torna tra i circuiti come «sospesa»: per rimetterla su KeiPaddock usa «Rendi visibile»'], responsabilita: 'Direzione KeiPRO', fatto: 'Ripristinata: ' + x.nome },
          (motivo) => RM.rpc('ripristina_circuito', { p_circuito: x.id, p_motivo: motivo }, { schema: 'comune' })) }, 'Ripristina'))));
}

// RENTAL-PISTA-01 (Salvo, 13/12/2026 9:34, «1»): il Rental della singola pista (comune.rental_config: attivo e modello dei kart)
// si accende da qui con comune.configura_rental, che controlla i permessi e scrive nel registro. Serve il modulo Rental
// dell'organizzazione acceso. Finché l'apertura commerciale è spenta il Rental resta in collaudo: solo i piloti di prova.
function rentalPista(c, x, d, reale, moduloOn) {
  if (!Array.isArray(d.rental) && !d.demo) return h('div', { class: 'kp-int' }, h('span', null, h('b', null, 'Rental su questa pista'), h('span', { class: 'piccolo' }, 'Impostazione non leggibile da questo account')));
  const r = (d.rental || []).find(z => z.circuito_id === x.id);
  const on = !!(r && r.attivo);
  const dice = !moduloOn ? 'Prima accendi il modulo Rental qui sopra' : !r ? 'Pista senza impostazione Rental: va preparata nel database' : on ? 'Acceso' + (r.kart_modello ? ' · ' + r.kart_modello : '') + ' · QR kartlabpro.com/p/' + x.slug : 'Spento: il QR dice «non è ancora attivo»';
  return h('div', { class: 'kp-int', 'data-rental-pista': x.slug },
    h('span', null, h('b', null, 'Rental su questa pista'), h('span', { class: 'piccolo' }, dice)),
    h('button', { class: 'btn' + (on ? '' : ' pieno'), type: 'button', disabled: reale && r && (moduloOn || on) ? null : true, 'aria-pressed': on ? 'true' : 'false',
      onClick: () => azione(c, { titolo: (on ? 'Spegni' : 'Accendi') + ' il Rental a ' + x.nome + '?', etichetta: on ? 'Spegni' : 'Accendi',
        azione: (on ? 'spegnere' : 'accendere') + ' il noleggio con KartLab Rental su questa pista', perimetro: x.nome + ' (' + x.slug + ')',
        campoMotivo: on ? 'Motivo' : 'Modello dei kart a noleggio (es. Sodi 390 4T)',
        conseguenze: [on ? 'dal QR della pista il noleggio torna «non ancora attivo»' : 'dal QR della pista si entra nel noleggio; finché l’apertura commerciale è spenta, solo i piloti di prova'],
        responsabilita: 'Direzione KeiPRO', fatto: 'Rental ' + (on ? 'spento' : 'acceso') + ': ' + x.nome },
        (testo) => RM.rpc('configura_rental', { p_circuito: x.id, p_attivo: !on, p_kart_modello: on ? (r.kart_modello || null) : (String(testo || '').trim() || null), p_note: on ? String(testo || '') : (r.note || null) }, { schema: 'comune' })) },
      on ? 'Spegni' : 'Accendi'));
}

// DIR-MANAGER-01 (Salvo, 10/12/2026 15:14): «qui su dashboard creo solo la pista», poi si entra nel Manager come amministratore.
// La Dashboard crea la pista e la sua sede vuota (keipaddock.direzione_salva_sede, versione 0); tutto il resto si fa nel Manager.
const MANAGER = 'https://manager.keipaddock.com/';
async function preparaSede(id, motivo) {
  if (!id) return;
  const d = await RM.rpc('direzione_sede', { p_circuito: id }, { schema: 'keipaddock' });
  if (d && d.versione === 0) await RM.rpc('direzione_salva_sede', { p_circuito: id, p_versione: 0, doc: {}, p_motivo: motivo }, { schema: 'keipaddock' });
}
const stM = { apre: null, err: {} };
function apriNelManager(c, x, demo, puo) {
  const dove = (demo ? '#/p/' : MANAGER + '#/p/') + encodeURIComponent(x.id) + '/mezzi';
  const apri = async () => {
    stM.apre = x.id; stM.err[x.id] = ''; c.ridisegna();
    try { if (!demo) await preparaSede(x.id, 'Prima apertura nel Manager'); window.open(dove, demo ? '_self' : '_blank', 'noopener'); }
    catch (e) { stM.err[x.id] = 'Non riesco a preparare la pista: ' + e.message; }
    stM.apre = null; c.ridisegna();
  };
  return h('div', { class: 'kp-int', 'data-manager-pista': x.slug, stile: 'border-top:1px solid var(--line);padding-top:12px' },
    h('span', null, h('b', null, 'Listino e pagina su KeiPaddock'), h('span', { class: 'piccolo' }, stM.err[x.id] || 'Kart, turni, prezzi, orari e pubblicazione: nel Manager della pista, dove entri come amministratore.')),
    h('button', { class: 'btn pieno', type: 'button', disabled: puo && stM.apre !== x.id ? null : true, 'data-apri-manager': x.slug, onClick: apri }, stM.apre === x.id ? 'Apro…' : 'Apri nel Manager'));
}

function nuovoCircuito(c, d, puo) {
  const reale = !d.demo && puo;
  if (reale && !st.piste) { st.piste = 'carico'; L.leggiTabella('piste', 'id,nome,localita', 'nome.asc').then(p => { st.piste = p || []; c.ridisegna(); }, () => { st.piste = []; c.ridisegna(); }); }
  const elenco = Array.isArray(st.piste) ? st.piste : [];
  const invia = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const nome = String(f.get('nome') || '').trim(), breve = String(f.get('breve') || '').trim() || nome, slug = slugDa(f.get('slug') || nome), pista = String(f.get('pista') || '') || null;
    st.err = '';
    if (nome.length < 2) { st.err = 'Scrivi il nome del circuito'; c.ridisegna(); return; }
    if (slug.length < 2) { st.err = 'L’indirizzo deve avere almeno 2 lettere o numeri'; c.ridisegna(); return; }
    if (d.circuiti.some(x => x.slug === slug)) { st.err = 'L’indirizzo «' + slug + '» è già usato'; c.ridisegna(); return; }
    const ok = await conferma({ titolo: 'Crei il profilo di ' + nome + '?', etichetta: 'Crea', azione: 'creare un nuovo circuito su KeiPaddock, in bozza',
      perimetro: nome + ' · keipaddock.com/circuito/' + slug, conseguenze: ['nasce in bozza: non è visibile finché non premi «Rendi visibile»', 'l’indirizzo ' + slug + ' poi non si cambia più'],
      responsabilita: 'Direzione KeiPRO' });
    if (!ok) return;
    st.invio = true; c.ridisegna();
    try {
      const org = await RM.rpc('crea_organizzazione', { p_nome: nome, p_tipo: 'circuito' }, { schema: 'comune' });
      const id = await RM.rpc('crea_circuito', { p_org: org, p_slug: slug, p_pista: pista, p_nome: nome, p_nome_breve: breve }, { schema: 'comune' });
      await preparaSede(id, 'Creazione del circuito dalla Dashboard');   // DIR-MANAGER-01: la sede serve al Manager
      st.nuovo = false; st.esito = 'Creato in bozza: ' + nome; ricarica(c);
    } catch (er) { st.err = er.message; }
    st.invio = false; c.ridisegna();
  };
  return h('form', { class: 'kp-dettaglio', onSubmit: invia, 'aria-label': 'Nuovo circuito' },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, 'Nuovo circuito'), h('button', { class: 'btn', type: 'button', onClick: () => { st.nuovo = false; c.ridisegna(); } }, 'Chiudi')),
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Nome'), h('input', { name: 'nome', required: true, maxlength: '120', autocomplete: 'off' })),
    h('label', { class: 'kp-campo' }, h('span', null, 'Nome breve'), h('input', { name: 'breve', maxlength: '40', autocomplete: 'off' })),
    h('label', { class: 'kp-campo' }, h('span', null, 'Indirizzo su KeiPaddock (lascia vuoto: dal nome)'), h('input', { name: 'slug', maxlength: '40', autocomplete: 'off', pattern: '[a-z0-9-]*' })),
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Pista KartLab (tracciato e dati)'),
      h('select', { name: 'pista' }, [h('option', { value: '' }, st.piste === 'carico' ? 'Carico le piste…' : 'Nessuna per ora')].concat(elenco.map(p => h('option', { value: p.id }, p.nome + (p.localita ? ' · ' + p.localita : '')))))),
    !reale ? h('p', { class: 'piccolo' }, d.demo ? 'Si crea con i dati veri, su keipaddock.com.' : 'Il tuo ruolo non crea circuiti.') : null,
    st.err ? h('p', { class: 'avviso', role: 'alert' }, st.err) : null,
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'submit', disabled: reale && !st.invio ? null : true }, st.invio ? 'Creo…' : 'Crea in bozza')));
}

// KPD-MAPPA-01: un circuito visibile senza coordinate non compare sulla mappa di keipaddock.com: qui l'elenco «da completare».
function daCompletare(c, d) {
  const visibili = d.circuiti.filter(x => x.stato === 'attivo');
  if (d.demo) return null;
  for (const x of visibili) if (!(x.slug in st.pubblici)) {
    st.pubblici[x.slug] = 'carico';
    RM.rpc('pubblico_sede', { p_slug: x.slug }, { schema: 'keipaddock' }).then(doc => { const p = (doc && doc.portale) || {}; st.pubblici[x.slug] = { lat: Number(p.lat) || null, lon: Number(p.lon) || null }; c.ridisegna(); },
      () => { st.pubblici[x.slug] = { errore: true }; c.ridisegna(); });
  }
  const mancano = visibili.filter(x => { const p = st.pubblici[x.slug]; return p && p !== 'carico' && !p.errore && (p.lat == null || p.lon == null); });
  return h('section', { class: 'kp-sez', 'data-mappa-da-completare': mancano.length },
    h('h2', { class: 'h-blk' }, 'Mappa di keipaddock.com · da completare'),
    mancano.length ? h('ul', null, mancano.map(x => h('li', null, x.nome + ' · senza coordinate: non compare sulla mappa. Si completano dalla posizione della pista nel catalogo.')))
      : h('p', { class: 'piccolo' }, visibili.some(x => st.pubblici[x.slug] === 'carico') ? 'Controllo le coordinate…' : 'Tutti i circuiti visibili hanno le coordinate e compaiono sulla mappa.'));
}

export default {
  id: 'ikb-circuiti', titolo: 'KeiPaddock · Circuiti', breve: 'KeiPaddock', icona: ICONA, gruppo: 'KeiPaddock',
  render(c) {
    const puo = puoAdmin(c.sessione, 'ikb.circuiti');
    if (!st.dati && !st.inCorso) carica(c);
    const d0 = st.dati;
    const d = d0 && { ...d0, circuiti: d0.circuiti.filter(x => x.stato !== 'eliminato') };   // ADMIN-ELIMINA-01
    const corpo = !d ? h('p', { class: 'kp-vuoto', role: 'status' }, st.errore ? '' : 'Carico i circuiti…')
      : [riquadri([['Circuiti', num(d.circuiti.length)], ['Visibili su KeiPaddock', num(d.circuiti.filter(x => x.stato === 'attivo').length)], ['In bozza', num(d.circuiti.filter(x => x.stato === 'bozza').length)], ['Sospesi', num(d.circuiti.filter(x => x.stato === 'sospeso').length)]]),
        st.nuovo ? nuovoCircuito(c, d, puo) : h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'button', onClick: () => { st.nuovo = true; st.err = ''; st.esito = ''; c.ridisegna(); } }, 'Nuovo circuito')),
        daCompletare(c, d),
        d.circuiti.length ? elencoCircuiti(c, d, puo) : h('p', { class: 'kp-vuoto' }, 'Nessun circuito.'),
        pisteEliminate(c, d0, puo)];
    return h('div', { class: 'kp kp-klp', 'data-gruppo': 'ikb-circuiti' },
      testa('KeiPaddock', 'Circuiti', 'Crea i profili delle piste e decidi cosa è acceso su KeiPaddock.'),
      d && d.demo ? h('p', { class: 'piccolo' }, 'Dati dimostrativi: i circuiti veri si gestiscono su keipaddock.com.') : null,
      st.esito ? esito(st.esito) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, 'Non riesco: ' + st.errore + ' ', h('button', { class: 'btn', type: 'button', onClick: () => { st.errore = ''; ricarica(c); } }, 'Riprova')) : null,
      corpo);
  },
};
