// KeiPaddock · Persone e partner: un'anagrafica per tutto l'ecosistema.
// Un solo account KeiPRO per pilota (KartLab Pro, Rental, KeiPaddock); circuiti del Programma piste (ingresso in videochiamata);
// partner commerciali, scout, operatori turistici e servizi al pilota. Contatti visibili solo a chi vede i dati personali (D4).
import { h, tabella, conferma, esito } from '../../core/ui.js';
import { vedeDatiPersonaliAdmin, puoAdmin } from '../../core/permessi.js';
import { PILOTI, NUMERI_PERSONE, FASI_PROGRAMMA, CIRCUITI_PROGRAMMA, PARTNER_COMMERCIALI } from '../../dati/ecosistema-demo.js';
import { ICONE_KP, num, testa, riquadri, conSchede, chip, sola, DEMO } from './_kp.js';

const st = { cerca: '', prodotto: '', fasi: {}, esito: '' };

function piloti(c) {
  const dati = vedeDatiPersonaliAdmin(c.sessione);
  const q = st.cerca.trim().toLowerCase();
  const lista = PILOTI.filter(p => (!q || (p.nome + ' ' + p.cod).toLowerCase().includes(q)) && (!st.prodotto || p.prodotti.includes(st.prodotto)));
  return h('div', { class: 'kp-col' },
    riquadri([['Account KeiPRO', num(NUMERI_PERSONE.account), 'uno per pilota, per tutte le app'], ['Usano più prodotti', num(NUMERI_PERSONE.piuProdotti)], ['Team', num(NUMERI_PERSONE.team)], ['Partner e scout', num(NUMERI_PERSONE.partner)]]),
    h('div', { class: 'kp-filtri' },
      h('label', { class: 'kp-campo' }, h('span', null, 'Cerca'), h('input', { id: 'kp-cerca', type: 'search', value: st.cerca, placeholder: 'Nome o codice pilota', onInput: e => { st.cerca = e.target.value; c.ridisegna(); setTimeout(() => { const x = document.getElementById('kp-cerca'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 0); } })),
      h('label', { class: 'kp-campo' }, h('span', null, 'Prodotto'), h('select', { id: 'kp-prod', onChange: e => { st.prodotto = e.target.value; c.ridisegna(); } },
        [['', 'Tutti'], ['KartLab Pro', 'KartLab Pro'], ['Rental', 'KartLab Pro Rental'], ['KeiPaddock', 'KeiPaddock']].map(([v, t]) => h('option', { value: v, selected: st.prodotto === v ? true : null }, t))))),
    tabella([
      { t: 'Pilota', v: r => h('span', { class: 'kp-cella' }, h('b', null, r.nome), h('span', { class: 'piccolo' }, r.cod + (dati ? ' · ' + r.email : ''))) },
      { t: 'Prodotti', v: r => h('span', { class: 'kp-chips' }, r.prodotti.map(x => chip(x))) },
      { t: 'Piano', v: r => r.piano },
      { t: 'Arrivato da', v: r => r.origine },
      { t: 'Ultima attività', v: r => r.ultima },
    ], lista),
    lista.length ? null : h('div', { class: 'vuoto' }, h('b', null, 'Nessun pilota trovato')),
    dati ? null : sola('vedi codici e prodotti, non i contatti dei piloti (D4).'));
}

function programma(c) {
  const puo = puoAdmin(c.sessione, 'persone.avanza_programma');
  const fase = (x) => st.fasi[x.id] || x.fase;
  const avanza = async (x) => {
    const i = FASI_PROGRAMMA.findIndex(f => f[0] === fase(x)), dopo = FASI_PROGRAMMA[i + 1];
    const ok = await conferma({ titolo: 'Portare ' + x.nome + ' a «' + dopo[1] + '»?', etichetta: 'Avanza', azione: 'spostare il circuito alla fase successiva del Programma piste', perimetro: x.nome,
      conseguenze: dopo[0] === 'attivo' ? ['il circuito ottiene QR in pista e pagina su KeiPaddock', 'l’attivazione vera passa da Partner › tappe'] : ['la fase cambia nel Programma piste'], responsabilita: 'KeiPRO', provvisorio: 'Simulazione con dati dimostrativi.' });
    if (!ok) return;
    st.fasi[x.id] = dopo[0]; c.F.registra(c.sessione, 'programma.fase', x.nome, dopo[1]); st.esito = x.nome + ' → ' + dopo[1]; c.ridisegna();
  };
  return h('div', { class: 'kp-col' },
    st.esito ? esito(st.esito + ' · registrata nel registro delle azioni') : null,
    h('p', { class: 'kp-sotto' }, 'Programma piste: QR in pista e pagina del circuito su KeiPaddock. L’ingresso si fa tutto in videochiamata, senza incontri in pista.'),
    h('div', { class: 'kp-pipeline', role: 'list' }, FASI_PROGRAMMA.map(([id, nome]) => {
      const qui = CIRCUITI_PROGRAMMA.filter(x => fase(x) === id);
      return h('section', { class: 'kp-fase', role: 'listitem', 'aria-label': nome, 'data-fase': id },
        h('h3', { class: 'kp-fase-t' }, nome, h('span', { class: 'n' }, String(qui.length))),
        qui.length ? qui.map(x => h('article', { class: 'kp-circ', 'data-circuito-programma': x.id },
          h('b', null, x.nome), h('span', { class: 'piccolo' }, x.regione + ' · da ' + x.da),
          h('span', { class: 'kp-prossimo' }, x.prossimo + (x.quando ? ' · ' + x.quando : '')),
          puo && id !== 'attivo' ? h('button', { class: 'btn', onClick: () => avanza(x) }, 'Avanza') : null))
          : h('p', { class: 'piccolo kp-vuota' }, 'Nessun circuito'));
    })),
    h('p', { class: 'piccolo' }, 'Circuiti dimostrativi. Il governo dei partner attivi (tappe, deleghe, sospensioni) resta in ', h('a', { href: '#/admin/partner' }, 'Circuiti'), '.'));
}

function partner() {
  return h('div', { class: 'kp-col' },
    tabella([{ t: 'Partner', v: r => h('b', null, r.nome) }, { t: 'Tipo', v: r => r.tipo }, { t: 'Cosa fa', v: r => h('span', { class: 'piccolo' }, r.ruolo) }, { t: 'Stato', v: r => r.stato }], PARTNER_COMMERCIALI),
    h('p', { class: 'piccolo' }, 'Ruoli presi dal Documento ponte e dalle decisioni di Salvo; scout, operatore turistico e servizi sono esempi. Contratti e percentuali non si decidono qui.'));
}

export default {
  id: 'persone', titolo: 'Persone e partner', breve: 'Persone', icona: ICONE_KP.persone, gruppo: 'Persone',
  render(c) {
    return h('div', { class: 'kp' },
      testa('Persone · dati dimostrativi', 'Piloti, circuiti e partner in un solo posto', DEMO),
      ...conSchede(c, 'persone', [
        { id: 'piloti', t: 'Piloti', render: piloti },
        { id: 'programma', t: 'Programma piste', render: programma },
        { id: 'partner', t: 'Partner e scout', render: partner },
      ]));
  },
};
