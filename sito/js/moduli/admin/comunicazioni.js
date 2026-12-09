// Comunicazioni · tavola 10 · decisione 10, §3.3. Fasi 0–4, interruttori gerarchici, nessuna comunicazione commerciale al lancio.
import { h, riga, ICONE } from '../../core/ui.js';
import { sezioneAdmin } from './_sezione.js';

const LIV = ['Piattaforma', 'Canale', 'Partner', 'Servizio', 'Modello'];
export default {
  id: 'comunicazioni', titolo: 'Comunicazioni', icona: ICONE.comunicazioni, decisioni: '10',
  render: sezioneAdmin({ id: 'comunicazioni', titolo: 'Comunicazioni', decisioni: '10', aperte: 'B (mittenti, domini); nomi delle fasi 0–4',
    note: { ass: ['Assistenza ·', 'Storico e anomalie per partner. Niente interruttori, fornitori o budget.'], tec: ['Tecnico ·', 'Fornitori e qualità dei mittenti, senza contenuti dei messaggi.'] },
    schede: [
      { id: 'anom', t: 'Anomalie', visibile: s => s.interno !== 'tec', render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        riga({ tipo: 'Circuito Demo 03 · WhatsApp', titolo: 'Invii con esito sconosciuto', sotto: 'Ultime 24 ore · stato «esito sconosciuto» tracciato separatamente', st: 'warn', stParola: 'Sopra soglia' })) },
      { id: 'lib', t: 'Libreria', visibile: s => ['dir', 'adm'].includes(s.interno), render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        [['Conferma della prenotazione', 'it · en · v3'], ['Proposta di alternative', 'it · en · v2'], ['Promemoria del turno', 'it · en · v1']].map(([t, v]) => riga({ tipo: 'Modello di servizio', titolo: t, sotto: v + ' · campi personalizzabili delimitati e controllati dal server' })),
        riga({ tipo: 'Comunicazioni commerciali', titolo: 'Disattivate al lancio', st: 'neu', stParola: 'Spente' })) },
      { id: 'int', t: 'Interruttori', visibile: s => ['dir', 'adm'].includes(s.interno), render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        h('p', { class: 'piccolo' }, 'Interruttori gerarchici: un livello spento spegne tutti quelli sotto. Fascia di silenzio 21:00–08:00 con le sole eccezioni urgenti.'),
        LIV.map((l, i) => riga({ tipo: 'Livello ' + (i + 1), titolo: l, st: 'ok', stParola: 'Acceso' }))) },
      { id: 'forn', t: 'Fornitori', visibile: s => ['dir', 'adm', 'tec'].includes(s.interno), render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        riga({ tipo: 'Canale principale', titolo: 'WhatsApp Business Platform', sotto: 'Account e credenziali sotto il controllo di KeiPRO. Categorie e tariffe Meta da verificare sulle fonti ufficiali.', st: 'warn', stParola: 'Esiti incerti' }),
        riga({ tipo: 'Supporto documentale', titolo: 'Email', sotto: 'Mittente da definire (decisione B)', st: 'dec', stParola: 'Da decidere' })) },
    ] }),
};
