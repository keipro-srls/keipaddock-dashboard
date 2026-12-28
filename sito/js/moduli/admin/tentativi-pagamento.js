// TENTATIVI-01 (Salvo, 28/12/2026: «come faccio a vedere se qualcuno ha provato a fare dei pagamenti in questi giorni?») · Economia › Tentativi di pagamento.
// Legge keipaddock.tentativi_pagamento: chi ha aperto Pro, Rental o Pass 24H da KeiPaddock, dal sito o dalle app, e com'è finita.
import { h, schedeTab, tabella, stato } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { ICONE_KP, testa, riquadri, num } from './_kp.js';

const PERIODI = [['7', 'Ultimi 7 giorni'], ['30', 'Ultimi 30 giorni'], ['90', 'Ultimi 90 giorni']];
const PRODOTTI = { pro: 'Pro', rental: 'Rental', pass: 'Pass 24H', quota: 'Quota professionisti', altro: 'Non noto' };
const ESITI = { 'non pagato': ['warn', 'Non pagato'], fallito: ['warn', 'Non riuscito'], 'in corso': ['dec', 'In corso'], pagato: ['ok', 'Pagato'], prova: ['neu', 'Prova nostra'] };
const st = { periodo: '7', esito: '' };

const eur = (c) => (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const quando = (t) => new Date(t).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/** 'pro-12-fondatore', '12', 'mensile', 'pass24' → parole. */
export function pianoLeggibile(prodotto, piano) {
  if (prodotto === 'pass') return '';
  const m = /^(?:[a-z]+-)?(\d+)/.exec(piano || ''), d = m ? { 1: 'mensile', 12: 'annuale' }[m[1]] || m[1] + ' mesi' : piano || '';
  return d + (/fondatore/.test(piano || '') ? (d ? ', ' : '') + 'FONDATORE' : '');
}
export function numeroWa(t) {
  let n = String(t || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
  if (!n) return null;
  if (n[0] === '+') n = n.slice(1); else if (/^3\d{8,9}$/.test(n)) n = '39' + n;
  return n.length >= 10 ? n : null;
}

export default {
  id: 'tentativi-pagamento', titolo: 'Tentativi di pagamento', icona: ICONE_KP.soldi, gruppo: 'Soldi',
  render(c) {
    const T = testa('Direzione ed Economia', 'Tentativi di pagamento', 'Chi ha aperto il pagamento di Pro, Rental o Pass 24H, da KeiPaddock, dal sito o dalle app, e com’è finita.');
    const al = c.F.oggi(), d = c.F.tentativiPagamento(M.piuGiorni(al, 1 - Number(st.periodo)), al);
    const guscio = (...x) => h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:20px' }, T, schedeTab(PERIODI, st.periodo, (p) => { st.periodo = p; c.ridisegna(); }), ...x);
    if (d === undefined) return guscio(h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (d === null) return guscio(h('p', { class: 'nota-ruolo' }, 'Tentativi non letti dal database. Ricarica la pagina.'));
    const nota = h('p', { class: 'piccolo' }, 'Le aperture dal tasto dentro l’app e dal Rental arrivano da Stripe circa 24 ore dopo. Da dove parte il pagamento si sa dal 28 dicembre 2026.');
    if (!d.length) return guscio(h('p', { class: 'testo2', 'data-vuoto': '' }, 'Nessuno ha aperto un pagamento in questo periodo.'), nota);
    const veri = d.filter(r => r.esito !== 'prova'), conta = (...e) => veri.filter(r => e.includes(r.esito)).length;
    const righe = d.filter(r => !st.esito || r.esito === st.esito);
    const chi = (r) => h('div', { stile: 'min-width:170px' }, h('b', null, r.nome || r.email || 'Senza account'), r.nome && r.email ? h('div', { class: 'piccolo' }, r.email) : null);
    const esito = (r) => h('div', null, stato(...(ESITI[r.esito] || ['neu', r.esito])), r.pagato_il ? h('div', { class: 'piccolo' }, 'il ' + quando(r.pagato_il)) : r.mail_il && r.esito !== 'prova' ? h('div', { class: 'piccolo' }, 'Mail inviata il ' + quando(r.mail_il)) : null);
    const scrivi = (r) => {
      if (r.esito === 'pagato' || r.esito === 'prova') return '—';
      const wa = numeroWa(r.telefono);
      return wa ? h('a', { class: 'btn', href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener' }, 'WhatsApp') : r.email ? h('a', { class: 'btn', href: 'mailto:' + r.email }, 'Email') : '—';
    };
    return guscio(
      riquadri([['Persone', num(new Set(veri.map(r => r.user_id || r.ultimo)).size)], ['Non pagati', num(conta('non pagato', 'fallito'))], ['Pagati', num(conta('pagato'))], ['In corso', num(conta('in corso')), 'aperti nell’ultima ora']]),
      h('div', { class: 'kp-filtri' }, h('div', { class: 'campo compatto' }, h('label', { for: 'tp-esito' }, 'Esito'),
        h('select', { id: 'tp-esito', onChange: e => { st.esito = e.target.value; c.ridisegna(); } }, [['', 'Tutti'], ...Object.entries(ESITI).map(([k, v]) => [k, v[1]])].map(([k, t]) => h('option', { value: k, selected: k === st.esito ? true : null }, t)))),
        h('span', { class: 'piccolo kp-conta' }, num(righe.length) + ' in elenco')),
      righe.length ? h('div', { 'data-tentativi': '' }, tabella([{ t: 'Ultima volta', v: r => quando(r.ultimo) }, { t: 'Chi', v: chi },
        { t: 'Cosa', v: r => h('div', null, PRODOTTI[r.prodotto] || r.prodotto, h('div', { class: 'piccolo' }, [pianoLeggibile(r.prodotto, r.piano), r.importo_cent ? eur(r.importo_cent) : ''].filter(Boolean).join(' · '))) },
        { t: 'Volte', num: true, v: r => num(r.volte) }, { t: 'Da dove', v: r => ({ keipaddock: 'KeiPaddock', kartlab: 'KartLab' })[r.da] || h('span', { class: 'na' }, 'Non noto') },
        { t: 'Esito', v: esito }, { t: 'Scrivigli', v: scrivi }], righe, { etichetta: 'Tentativi di pagamento' })) : h('p', { class: 'testo2' }, 'Nessun tentativo con questo esito.'),
      nota);
  },
};
