// PADDOCK-DASHBOARD-01 · Coda di approvazioni (Salvo, 10/12/2026, punto 5).
// Pagamenti in uscita, contratti, cambi di prezzo e pubblicazioni restano in attesa finché Salvo non decide con un tocco.
// Il registro tiene chi l'ha chiesto, quando e cosa ha deciso Salvo. Nel prodotto: keipaddock.approvazioni
// (migrazione 20261210090000), dove la decisione la può scrivere solo la Direzione e nessuna riga si cancella.
import { h, stato, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { testa, conSchede, riquadri } from './_kp.js';

let ultimo = '';
const ST = { in_attesa: ['dec', 'In attesa'], approvata: ['ok', 'Approvata'], rifiutata: ['stop', 'Rifiutata'] };

function decidi(c, a, approva) {
  return conferma({ titolo: (approva ? 'Approvare' : 'Rifiutare') + ' «' + a.titolo + '»?', etichetta: approva ? 'Approva' : 'Rifiuta',
    azione: a.tipoNome + ' · ' + a.titolo, perimetro: a.pistaNome || 'KeiPRO',
    conseguenze: [approva ? 'La richiesta passa a chi l’ha fatta, che può procedere.' : 'La richiesta si chiude: chi l’ha fatta riceve il motivo.', 'La decisione resta nel registro e non si può cancellare.'],
    responsabilita: 'Direzione · la decisione è tua e porta il tuo nome', campoMotivo: approva ? null : 'Motivo del rifiuto' }).then(r => {
    if (!r) return;
    const e = c.F.decidiApprovazione(c.sessione, a.id, approva, r.motivo || '');
    ultimo = e && e.ok ? (approva ? 'Approvata' : 'Rifiutata') + ': ' + a.titolo + ' · registrata nel registro' : 'Non registrata: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
  });
}

export default {
  id: 'approvazioni', titolo: 'Approvazioni', icona: 'm5 12 5 5 9-10', gruppo: 'Direzione',
  render(c) {
    const tutte = c.F.approvazioni ? c.F.approvazioni(c.sessione) : null;
    if (tutte === undefined) return h('div', { class: 'kp' }, testa('Direzione ed Economia', 'Approvazioni'), h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (tutte === null) return h('div', { class: 'kp' }, testa('Direzione ed Economia', 'Approvazioni'),
      h('p', { class: 'nota-ruolo' }, 'La coda non è stata letta dal database. Ricarica la pagina; se resta così, avvisa 1 Sviluppo.'));
    const lista = c.pista ? tutte.filter(a => !a.pista || a.pista === c.pista) : tutte;
    const aperte = lista.filter(a => a.stato === 'in_attesa'), chiuse = lista.filter(a => a.stato !== 'in_attesa');
    const decide = puoAdmin(c.sessione, 'approvazioni.decidi');
    return h('div', { class: 'kp', 'data-approvazioni': String(aperte.length) },
      testa('Direzione ed Economia', 'Approvazioni', 'Pagamenti in uscita, contratti, cambi di prezzo e pubblicazioni aspettano qui la decisione di Salvo.'),
      ultimo ? esito(ultimo) : null,
      riquadri([['In attesa', String(aperte.length)], ['Decise', String(chiuse.length)]]),
      conSchede(c, 'approvazioni', [
        { id: 'coda', t: 'In attesa · ' + aperte.length, render: () => aperte.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
          aperte.map(a => h('div', { class: 'riga', 'data-approvazione': a.id },
            h('span', { class: 'etichetta bordo' }, a.tipoNome),
            h('div', { class: 'c' }, h('span', { class: 'tt' }, a.titolo), h('span', { class: 'st' }, 'Chiesto da ' + a.chi + ' · ' + a.quando + (a.pistaNome ? ' · ' + a.pistaNome : '')), a.dettaglio ? h('span', { class: 'nota' }, a.dettaglio) : null),
            decide ? h('div', { class: 'azioni-riga' },
              h('button', { class: 'btn', type: 'button', 'data-rifiuta': a.id, onClick: () => decidi(c, a, false) }, 'Rifiuta'),
              h('button', { class: 'btn pieno', type: 'button', 'data-approva': a.id, onClick: () => decidi(c, a, true) }, 'Approva')) : stato('dec', 'In attesa'))))
          : h('p', { class: 'kp-vuoto' }, 'Niente in attesa.') },
        { id: 'registro', t: 'Registro', render: () => tabella([
          { t: 'Richiesta', v: a => h('span', null, h('b', null, a.tipoNome), ' · ', a.titolo) },
          { t: 'Chi l’ha chiesta', v: a => a.chi + ' · ' + a.quando },
          { t: 'Decisione', v: a => stato(...ST[a.stato]) },
          { t: 'Quando', v: a => a.decisaIl || '—' },
          { t: 'Motivo', v: a => a.motivo || '—' },
        ], lista, { etichetta: 'Registro delle approvazioni' }) },
      ]));
  },
};
