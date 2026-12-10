// KeiPaddock · Squadra: chi lavora in KeiPRO, con quale ruolo, e cosa vede ogni ruolo.
// La matrice si calcola da permessi.js, la stessa regola che decide il menu: non può raccontare una cosa diversa.
// Marketing e Commerciale: reparti attivi dal 10/12/2026 (PADDOCK-DASHBOARD-01).
import { h, tabella } from '../../core/ui.js';
import { RUOLI_INTERNI, SEZIONI_ADMIN, vistaAdmin } from '../../core/permessi.js';
import { SQUADRA, RUOLI_PROPOSTI } from '../../dati/ecosistema-demo.js';
import { ICONE_KP, testa } from './_kp.js';

const NOMI = { 'control-room': 'Control Room', approvazioni: 'Approvazioni', 'resa-piste': 'Resa delle piste', sagome: 'QR, roll-up e banner', ecosistema: 'Stato dell’ecosistema', home: 'Decisioni', persone: 'Persone e partner', partner: 'Circuiti', soldi: 'Soldi', economia: 'Gare e KeiPaddock', prezzi: 'Prezzi e regole', social: 'Social',
  comunicazioni: 'Comunicazioni', squadra: 'Squadra', catalogo: 'Catalogo', operativita: 'Operatività', conformita: 'Conformità', configurazione: 'Configurazione' };
const PAROLA = { completa: 'Tutto', lettura: 'Lettura', parziale: 'In parte' };

export default {
  id: 'squadra', titolo: 'Squadra', icona: ICONE_KP.squadra, gruppo: 'Sistema',
  render() {
    const ruoli = Object.keys(RUOLI_INTERNI);
    const coperti = SQUADRA.filter(x => x.nome).length;
    const cella = (r, sez) => { const v = vistaAdmin({ interno: r }, sez); return v ? h('span', { class: 'kp-acc ' + v }, PAROLA[v]) : h('span', { class: 'kp-acc no' }, 'No'); };
    return h('div', { class: 'kp' },
      testa('Squadra · KeiPRO srls', coperti === 1 ? '1 persona, ' + (SQUADRA.length - 1) + ' posti da definire' : coperti + ' persone',
        'Ogni dipendente entra in KeiPaddock con un suo account e vede solo le aree del suo ruolo. Nel dubbio l’accesso è negato.'),
      tabella([
        { t: 'Persona', v: r => r.nome ? h('b', null, r.nome) : h('span', { class: 'na' }, 'Nessuno') },
        { t: 'Ruolo', v: r => (RUOLI_INTERNI[r.ruolo] || RUOLI_PROPOSTI[r.ruolo]).nome },
        { t: 'Area', v: r => r.area },
        { t: 'Stato', v: r => r.stato },
      ], SQUADRA),
      h('section', { class: 'kp-blocco', 'aria-labelledby': 'kp-matr' },
        h('h2', { class: 'h-blk', id: 'kp-matr' }, 'Cosa vede ogni ruolo'),
        h('p', { class: 'piccolo' }, 'Calcolata dalle regole di accesso in uso. Nel prodotto le stesse regole le applica il database.'),
        tabella([{ t: 'Area', v: sez => h('b', null, NOMI[sez] || sez) }].concat(ruoli.map(r => ({ t: RUOLI_INTERNI[r].nome, v: sez => cella(r, sez) }))), SEZIONI_ADMIN)),
      !Object.keys(RUOLI_PROPOSTI).length ? null : h('section', { class: 'kp-blocco', 'aria-labelledby': 'kp-prop-r' },
        h('h2', { class: 'h-blk', id: 'kp-prop-r' }, 'Ruoli proposti, non attivi'),
        Object.values(RUOLI_PROPOSTI).map(r => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, r.nome), h('span', { class: 'st' }, 'Vedrebbe: ' + r.vede.map(x => NOMI[x] || x).join(', ')), h('span', { class: 'nota' }, r.sotto)))),
        h('p', { class: 'piccolo' }, 'Entrano nelle regole di accesso solo dopo l’approvazione della Direzione.')));
  },
};
