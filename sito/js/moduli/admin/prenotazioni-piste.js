// PRENOTAZIONI-DIR-01 (Salvo, 27/12/2026: «noi come vediamo le prenotazioni?») · Piste › Prenotazioni.
// Legge keipaddock.prenotazioni_direzione: tutte le piste, da dove arriva ogni prenotazione e la quota. Mai nomi o telefoni dei clienti.
import { h, ICONE, schedeTab, tabella, stato } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { testa, riquadri, num } from './_kp.js';

const PERIODI = [['prossime', 'Da oggi in poi'], ['mese', 'Questo mese'], ['scorso', 'Mese scorso'], ['90', 'Ultimi 90 giorni']];
const GRUPPI = [['keipaddock', 'KeiPaddock'], ['keipro', 'Altri canali KeiPRO'], ['online', 'Canali online della pista'], ['mano', 'Inserite dalla pista']];
const NOMI = { ikerbs: 'KeiPaddock', portale: 'KeiPaddock', cassa: 'Cassa', telefono: 'Telefono', whatsapp: 'WhatsApp della pista', sito: 'Sito della pista', social: 'Social della pista', google: 'Google della pista',
  'qr-circuito': 'QR della pista', operatori: 'Operatori turistici', campagne: 'Campagne KeiPRO', 'qr-keipro': 'QR KeiPRO', kartlabpro: 'App KartLab Pro' };
const KEIPRO = ['operatori', 'campagne', 'qr-keipro', 'kartlabpro'];
const COLORE = { 'In attesa': 'dec', Confermata: 'ok', Arrivata: 'ok', 'In pista': 'ok', Completata: 'ok', 'Mancata presentazione': 'warn' };
const st = { periodo: 'prossime', gruppo: '', circuito: '' };

export const gruppoOrigine = (r) => r.keipaddock ? 'keipaddock' : r.a_mano ? 'mano' : KEIPRO.includes(r.origine) ? 'keipro' : 'online';
const eur = (c) => c === null || c === undefined ? '—' : (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const origine = (r) => (NOMI[r.origine] || r.origine || 'Non indicata') + (r.a_mano && !['cassa', 'telefono', 'whatsapp'].includes(r.origine) ? ' · scritta dalla pista' : '');
function date(periodo, oggi) {
  const primo = oggi.slice(0, 8) + '01', fine = (m) => M.piuGiorni(M.piuGiorni(m, 31).slice(0, 8) + '01', -1);
  if (periodo === 'mese') return [primo, fine(primo)];
  if (periodo === 'scorso') { const ultimo = M.piuGiorni(primo, -1); return [ultimo.slice(0, 8) + '01', ultimo]; }
  return periodo === '90' ? [M.piuGiorni(oggi, -89), oggi] : [oggi, M.piuGiorni(oggi, 365)];
}
/** La quota matura dopo il turno; un dato mancante si vede, non vale zero. */
function quota(r) {
  if (r.quota_cent !== null && r.quota_cent !== undefined) return eur(r.quota_cent);
  if (!r.keipaddock) return '—';
  if (r.manca) return h('span', { class: 'na', stile: 'display:inline-block;max-width:170px;white-space:normal' }, 'Manca: ' + r.manca);
  return r.esito === 'prenotata' || r.stato === 'In attesa' ? h('span', { class: 'na' }, 'Dopo il turno') : '—';
}

export default {
  id: 'prenotazioni-piste', titolo: 'Prenotazioni', icona: ICONE.partner, gruppo: 'Persone',
  render(c) {
    const T = testa('Piste', 'Prenotazioni delle piste', 'Tutte le prenotazioni, con l’origine e la nostra quota. Nomi e telefoni dei clienti li vede solo la pista.');
    if (!(c.sessione && c.sessione.interno === 'dir')) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Le prenotazioni di tutte le piste le vede solo la Direzione.'));
    const [dal, al] = date(st.periodo, c.F.oggi()), d = c.F.prenotazioniPiste(dal, al);
    const guscio = (...x) => h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:20px' }, T, schedeTab(PERIODI, st.periodo, (x_) => { st.periodo = x_; c.ridisegna(); }), ...x);
    if (d === undefined) return guscio(h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (d === null) return guscio(h('p', { class: 'nota-ruolo' }, 'Prenotazioni non lette dal database. Ricarica la pagina.'));
    const pista = c.pista || st.circuito;   // il selettore della pista in alto vince sul filtro
    const delle = d.righe.filter(r => !pista || r.circuito_id === pista), righe = delle.filter(r => !st.gruppo || gruppoOrigine(r) === st.gruppo);
    if (st.periodo !== 'prossime') righe.reverse();   // nel passato prima le più recenti
    const conta = (l, g) => l.filter(r => gruppoOrigine(r) === g).length, somma = (l) => l.reduce((s, r) => s + (r.quota_cent || 0), 0);
    const mancano = delle.filter(r => r.manca).length, kp = conta(delle, 'keipaddock');
    const circuiti = [...new Map(d.righe.map(r => [r.circuito_id, r.circuito]))].sort((a, b) => a[1].localeCompare(b[1], 'it'));
    const scelta = (id, et, v, opz, on) => h('div', { class: 'campo compatto' }, h('label', { for: id }, et),
      h('select', { id, onChange: e => { on(e.target.value); c.ridisegna(); } }, opz.map(([k, t]) => h('option', { value: k, selected: k === v ? true : null }, t))));
    const esclusi = d.dimostrative ? h('p', { class: 'piccolo' }, 'Escluse ' + num(d.dimostrative) + ' prenotazioni dimostrative.') : null;
    if (!d.righe.length) return guscio(h('p', { class: 'testo2', 'data-vuoto': '' }, 'Nessuna prenotazione in questo periodo.'), esclusi);
    return guscio(
      riquadri([['Prenotazioni', num(delle.length)], ['Da KeiPaddock', num(kp), delle.length ? Math.round(kp / delle.length * 100) + '% del totale' : null],
        ['Inserite dalla pista', num(conta(delle, 'mano'))], ['Quota maturata', eur(somma(delle)), mancano ? num(mancano) + ' da risolvere, fuori dal conto' : 'IVA esclusa']]),
      pista ? null : h('div', { 'data-per-pista': '' }, tabella([{ t: 'Pista', v: x => x[1] }, { t: 'Totale', num: true, v: x => num(d.righe.filter(r => r.circuito_id === x[0]).length) },
        ...GRUPPI.map(([g, t]) => ({ t, num: true, v: x => num(conta(d.righe.filter(r => r.circuito_id === x[0]), g)) })),
        { t: 'Quota', num: true, v: x => eur(somma(d.righe.filter(r => r.circuito_id === x[0]))) }], circuiti, { etichetta: 'Prenotazioni per pista' })),
      h('div', { class: 'kp-filtri' }, c.pista ? null : scelta('pp-pista', 'Pista', st.circuito, [['', 'Tutte le piste'], ...circuiti], v => { st.circuito = v; }),
        scelta('pp-origine', 'Origine', st.gruppo, [['', 'Tutte le origini'], ...GRUPPI], v => { st.gruppo = v; }), h('span', { class: 'piccolo kp-conta', 'data-conta': '' }, num(righe.length) + ' in elenco')),
      righe.length ? h('div', { 'data-elenco': '' }, tabella([{ t: 'Turno', v: r => M.dataBreve(r.data) + ' ' + r.ora }, { t: 'Pista', v: r => r.circuito }, { t: 'Servizio', v: r => r.servizio + ' · ' + num(r.piloti) + (r.piloti === 1 ? ' pilota' : ' piloti') },
        { t: 'Origine', v: r => r.keipaddock ? h('b', null, origine(r)) : origine(r) }, { t: 'Stato', v: r => stato(COLORE[r.stato] || 'neu', r.stato) }, { t: 'Valore', num: true, v: r => eur(r.valore_cent) }, { t: 'Quota', num: true, v: quota }],
      righe.slice(0, 300), { etichetta: 'Elenco delle prenotazioni' }), righe.length > 300 ? h('p', { class: 'piccolo' }, 'Mostrate le prime 300: scegli una pista o un’origine.') : null)
        : h('p', { class: 'testo2' }, 'Nessuna prenotazione con questi filtri.'),
      esclusi, h('p', { class: 'piccolo' }, 'La quota si calcola sul prezzo pagato dal pilota, IVA compresa, delle prenotazioni arrivate da KeiPaddock e svolte. Quelle scritte a mano dalla pista non entrano.'));
  },
};
