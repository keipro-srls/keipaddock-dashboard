// PADDOCK-DASHBOARD-01 · Coda di approvazioni (Salvo, 10/12/2026, punto 5).
// Pagamenti in uscita, contratti, cambi di prezzo e pubblicazioni restano in attesa finché Salvo non decide con un tocco.
// Il registro tiene chi l'ha chiesto, quando e cosa ha deciso Salvo. Nel prodotto: keipaddock.approvazioni
// (migrazione 20261210090000), dove la decisione la può scrivere solo la Direzione e nessuna riga si cancella.
import { h, stato, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { testa, conSchede, riquadri } from './_kp.js';
import * as L from '../../core/kartlab-lettura.js';

/* MIGRA-BOX-01 Fase B: una richiesta con «azione» (Edge Function di KartLab Pro) si esegue qui, subito dopo l'ok della Direzione,
   con l'accesso di chi approva. L'esito va nel registro (keipaddock.registra_esito); se fallisce si può riprovare, se riesce non si riesegue. */
async function esegui(c, a) {
  const s = c.sessione;
  if (L.stato() !== 'pronta') {   // dati dimostrativi: nessuna chiamata, solo la simulazione dell'esito
    await c.F.registraEsito(s, a.id, true, { simulata: true }); return 'Eseguita (simulazione dei dati dimostrativi): ' + a.titolo;
  }
  try {
    // RENTAL-OMAGGIO-01: una richiesta può portare una funzione del database (solo quelle ammesse in RPC_SCRITTURA) al posto dell'Edge Function
    const d = a.azione.rpc ? await L.funzione(a.azione.rpc, a.azione.args || {}) : await L.edge(a.azione.fn, a.azione.corpo);
    // RENTAL-OMAGGIO-02: una funzione che dà o toglie un accesso deve confermare la scrittura; senza conferma non è «eseguita»
    if (a.azione.rpc && !(d && d.ok === true)) throw new Error('il database non ha confermato la scrittura');
    if (a.azione.poi && a.azione.poi.rpc) await L.funzione(a.azione.poi.rpc, a.azione.poi.args || {});
    await c.F.registraEsito(s, a.id, true, { risposta: d && typeof d === 'object' ? Object.fromEntries(Object.entries(d).slice(0, 8)) : d });
    return 'Eseguita: ' + a.titolo;
  } catch (e) {
    await c.F.registraEsito(s, a.id, false, { errore: e.message });
    return 'Approvata ma non eseguita: ' + e.message + '. Puoi riprovare da Registro.';
  }
}
const statoEsecuzione = (a) => !a.azione ? '—' : a.eseguita ? 'Eseguita il ' + a.eseguita : a.esito && a.esito.ok === false ? 'Non eseguita: ' + ((a.esito.dati && a.esito.dati.errore) || 'errore') : a.stato === 'approvata' ? 'Da eseguire' : '—';

let ultimo = '';
const ST = { in_attesa: ['dec', 'In attesa'], approvata: ['ok', 'Approvata'], rifiutata: ['stop', 'Rifiutata'] };

function decidi(c, a, approva) {
  return conferma({ titolo: (approva ? 'Approvare' : 'Rifiutare') + ' «' + a.titolo + '»?', etichetta: approva ? 'Approva' : 'Rifiuta',
    azione: a.tipoNome + ' · ' + a.titolo, perimetro: a.pistaNome || 'KeiPRO',
    conseguenze: [approva ? (a.azione ? 'L’azione su KartLab Pro parte subito, con il tuo accesso.' : 'La richiesta passa a chi l’ha fatta, che può procedere.') : 'La richiesta si chiude: chi l’ha fatta riceve il motivo.', 'La decisione resta nel registro e non si può cancellare.'],
    responsabilita: 'Direzione · la decisione è tua e porta il tuo nome', campoMotivo: approva ? null : 'Motivo del rifiuto' }).then(async r => {
    if (!r) return;
    const e = c.F.decidiApprovazione(c.sessione, a.id, approva, r.motivo || '');
    ultimo = e && e.ok ? (approva ? 'Approvata' : 'Rifiutata') + ': ' + a.titolo + ' · registrata nel registro' : 'Non registrata: ' + ((e && e.motivo) || 'errore');
    c.ridisegna();
    if (e && e.ok && approva && a.azione) {
      ultimo = 'Approvata: eseguo «' + a.titolo + '»…'; c.ridisegna();
      try { if (e.attesa) await e.attesa; ultimo = await esegui(c, { ...a, stato: 'approvata' }); } catch (x) { ultimo = 'Decisione non registrata: ' + x.message; }
      c.ridisegna();
    }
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
          { t: 'Esecuzione', v: a => decide && a.azione && a.stato === 'approvata' && !a.eseguita
            ? h('span', null, statoEsecuzione(a), ' ', h('button', { class: 'btn', type: 'button', 'data-riprova': a.id, onClick: async () => { ultimo = await esegui(c, a); c.ridisegna(); } }, 'Esegui ora'))
            : statoEsecuzione(a) },
        ], lista, { etichetta: 'Registro delle approvazioni' }) },
      ]));
  },
};
