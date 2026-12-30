// KeiPaddock Manager · Valore da KeiPaddock (concept IKB-00 · keipaddock.valore_ikerbs). Cosa ha portato KeiPaddock al circuito nel mese e quanto costa.
// Stessi numeri del riepilogo di KeiPaddock: nessun secondo conto. Solo codici dei piloti, mai nomi. Lo vede il Titolare e chi ha «rapporti».
import { h, ICONE, riga, sezione } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { testata } from './_voce.js';

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const nomeMese = (m) => MESI[+m.slice(5, 7) - 1].replace(/^./, x => x.toUpperCase()) + ' ' + m.slice(0, 4);
const eur = (c) => (c == null ? '—' : (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
const st = { mese: null, chiesti: new Set() };

function kpi(etichetta, valore, sotto, attr) {
  return h('div', Object.assign({ class: 'kpi-ik' }, attr || {}), h('span', { class: 'kpi-ik-e' }, etichetta), h('b', { class: 'num kpi-ik-v' }, valore), sotto ? h('span', { class: 'piccolo' }, sotto) : null);
}

export default {
  id: 'valore', titolo: 'Valore da KeiPaddock', icona: ICONE.valore,
  render(c) {
    if (!c.F.ikbValore) return h('div', null, testata(c, 'valore', 'Valore da KeiPaddock'), h('p', { class: 'nota-ruolo' }, 'Non ancora collegato in questa modalità.'));
    if (c.F.gareCaricate && !c.F.gareCaricate()) { c.F.preparaGare().then(() => c.ridisegna()); }
    const oggi = c.F.oggi(), corrente = oggi.slice(0, 7), precedente = M.piuGiorni(corrente + '-01', -1).slice(0, 7);
    const mese = st.mese || corrente;
    const m = c.F.ikbValore(c.sessione, c.pid, mese);
    if (!m && c.F.caricaValore && !st.chiesti.has(c.pid + ':' + mese)) {   // modalità reale: il mese si carica alla prima richiesta, una volta sola
      st.chiesti.add(c.pid + ':' + mese); c.F.caricaValore(c.pid, mese).catch(() => {}).then(() => c.ridisegna());
      return h('div', null, testata(c, 'valore', 'Valore da KeiPaddock'), h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    }
    if (!m) return h('div', null, testata(c, 'valore', 'Valore da KeiPaddock'), h('p', { class: 'nota-ruolo' }, 'Lo vedono il Titolare e chi ha il permesso «rapporti».'));
    const pcts = (m.percentuali || []).length ? m.percentuali.map(p => String(p).replace('.', ',') + '%').join(' e ') : null;
    const g = m.gare, online = !!(g && g.pagati);   // il pagamento online delle gare è spento al lancio: senza quote pagate online le sue voci non compaiono
    const scelta = h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': 'Mese' }, [[corrente, nomeMese(corrente)], [precedente, nomeMese(precedente)]].map(([k, t]) =>
      h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': mese === k ? 'true' : 'false', 'data-mese': k, onClick: () => { st.mese = k; c.ridisegna(); } }, t)));
        return h('div', { stile: 'display:flex;flex-direction:column;gap:18px' },
      testata(c, 'valore', 'Valore da KeiPaddock', nomeMese(mese) + ' · cosa ti ha portato KeiPaddock e cosa costa', scelta),
      h('div', { class: 'kpi-ik-griglia' },
        kpi('Prenotazioni KeiPaddock', String(m.prenotazioni), m.svolte + (m.svolte === 1 ? ' svolta' : ' svolte') + ' · ' + m.noShow + ' no-show · ' + m.disdette + (m.disdette === 1 ? ' disdetta' : ' disdette'), { 'data-kpi': 'prenotazioni' }),
        kpi('Piloti portati', String(m.piloti), 'nei turni e nelle gare svolti', { 'data-kpi': 'piloti' }),
        kpi('Valore di turni e gare', eur(m.baseCent), 'IVA compresa · incassato da te in pista', { 'data-kpi': 'valore' }),
        kpi('Quota KeiPaddock', eur(m.quotaCent), (pcts ? pcts + ' su turni e gare svolti' : 'niente di svolto') + ' · + IVA ' + m.ivaPct + '%', { 'data-kpi': 'quota' })),
      online ? h('div', { class: 'kpi-ik-griglia' },
        kpi('Gare · quote pagate', String(g.pagati), 'iscrizioni pagate online su KeiPaddock', { 'data-kpi': 'gare' }),
        kpi('Incassato per te', eur(g.lordo_cent), 'IVA inclusa · pagato dai piloti a KeiPRO'),
        kpi('Commissione KeiPaddock', eur(g.quota_cent + g.iva_cent), g.pct + '% sul senza IVA (' + eur(g.quota_cent) + ') + IVA (' + eur(g.iva_cent) + ')'),
        kpi('Netto per te', eur(g.netto_cent), g.versamenti ? 'da versare ' + eur(g.versamenti.daVersareCent) + (g.versamenti.prossima ? ' entro il ' + M.dataBreve(g.versamenti.prossima) : '') + ' · cadenza ' + g.versamenti.frequenza : 'versato con la cadenza concordata', { 'data-kpi': 'netto' })) : null,
      h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Come si calcola')),
        [['Turni svolti da prenotazioni KeiPaddock', String(m.svolte - (m.gareSvolte || 0))], ['Iscrizioni alle gare pagate in pista', String(m.gareSvolte || 0)], ['Assenti alle gare', 'esclusi se li segni entro 12 ore dall’inizio'], ['No-show e disdette', 'esclusi, nessuna quota'], ['Clienti arrivati da cassa, telefono o QR', 'nessuna quota'],
          ['Video on-board', 'incassati da KeiPaddock, non entrano nel conto'], ['Percentuale su turni e gare', pcts || 'Non impostata']].concat(online ? [['Gare: quote pagate online', g.pct + '% sul senza IVA + IVA, trattenuta dal versamento'], ['Gare: disdette e gare annullate', 'rimborsate, nessuna commissione']] : []).map(([t, v]) =>
          h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, t)), h('b', null, v)))),
      h('section', { class: 'sez' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Stato del mese')),
        riga({ titolo: m.chiuso ? 'Mese chiuso' : 'Mese aperto', sotto: m.chiuso ? 'KeiPRO emette la fattura della quota a inizio mese.' : 'Si chiude dopo la fine del mese, quando sono passate le 12 ore dell’ultimo turno o dell’ultima gara.',
          st: m.chiuso ? 'ok' : 'dec', stParola: m.chiuso ? 'Chiuso' : 'Aperto' }),
        (m.anomalie || []).length ? riga({ titolo: m.anomalie.length + (m.anomalie.length === 1 ? ' prenotazione da sistemare' : ' prenotazioni da sistemare'), sotto: [...new Set(m.anomalie.map(a => a.motivo))].join(' · '), nota: 'Restano fuori dal conto finché non sono chiarite: mai a zero.', st: 'warn', stParola: 'Anomalie' }) : null,
        m.segnalazioniAperte ? riga({ titolo: m.segnalazioniAperte + ' segnalazioni Rental aperte', sotto: 'No-show con tempi registrati: le chiarisce KeiPRO con te.', st: 'warn', stParola: 'Da chiarire' }) : null),
      m.righe.length ? sezione('Turni e gare del mese', m.righe.map(r => riga({ tipo: (r.tipo === 'gara' ? 'Gara · ' : '') + M.dataBreve(r.data) + ' · ' + r.ora, titolo: r.piloti + (r.piloti === 1 ? ' pilota' : ' piloti') + (r.esito === 'svolta_automatica' ? ' · svolta (non segnata)' : ' · presentati'),
        sotto: 'Codice pilota ' + (r.codice || '—') + ' · ' + eur(r.prezzoCent) + (r.tipo === 'gara' ? ' a iscrizione' : ' a pilota') + ', IVA compresa · totale ' + eur(r.baseCent), nota: 'Quota ' + eur(r.quotaCent) + ' (' + r.pct + '%)' })), m.righe.length) : null,
      h('p', { class: 'piccolo' }, 'Dei piloti vedi solo il codice: nomi e contatti restano nella prenotazione. Cifre dimostrative nella demo.'));
  },
};
