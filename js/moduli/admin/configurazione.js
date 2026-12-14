// Configurazione · tavola 13 · decisioni 2 e 15. Ogni parametro con fonte, predefinito, intervallo, livello e versione.
import { h, tabella, riga, ICONE, valore } from '../../core/ui.js';
import { RUOLI_INTERNI } from '../../core/permessi.js';
import { sezioneAdmin } from './_sezione.js';

const PARAM = [
  { n: 'Fascia di silenzio delle comunicazioni', v: '21:00–08:00', f: 'Struttura funzionale §3.3', l: 'Piattaforma', ver: 'v1', tec: false },
  { n: 'Orario della chiusura automatica della giornata', v: null, f: 'Direzione (valore da fissare)', l: 'Piattaforma', ver: '—', tec: false },
  { n: 'Limite delle variazioni economiche dell’Operatore', v: null, f: 'Direzione (valore da fissare)', l: 'Partner', ver: '—', tec: false },
  { n: 'Rilascio automatico della riserva prima del turno', v: null, f: 'Motore delle prenotazioni', l: 'Servizio', ver: '—', tec: true },
  { n: 'Durata del blocco temporaneo di una richiesta', v: null, f: 'Motore delle prenotazioni', l: 'Piattaforma', ver: '—', tec: true },
];

export default {
  id: 'configurazione', titolo: 'Configurazione', icona: ICONE.configurazione, decisioni: '2, 15',
  render: sezioneAdmin({ id: 'configurazione', titolo: 'Configurazione', decisioni: '2, 15', aperte: 'macrofase 10; nomi dei cinque livelli',
    note: { ass: ['Assistenza ·', 'Parametri in sola lettura.'], tec: ['Tecnico ·', 'Parametri tecnici e registro delle proprie azioni. Vedere un parametro non autorizza a modificarlo.'] },
    schede: [
      { id: 'par', t: 'Parametri', render: (c) => tabella([{ t: 'Parametro', v: r => r.n }, { t: 'Valore', v: r => valore(r.v) }, { t: 'Fonte', v: r => r.f }, { t: 'Livello', v: r => r.l }, { t: 'Versione', v: r => r.ver }],
        PARAM.filter(p => c.sessione.interno !== 'tec' || p.tec)) },
      { id: 'merc', t: 'Mercati', visibile: s => ['dir', 'adm'].includes(s.interno), render: () => riga({ tipo: 'Mercato al lancio', titolo: 'Italia · euro · Europe/Rome · italiano e inglese', sotto: 'L’inglese non autorizza altri mercati. Ogni mercato si valida a sé.', st: 'ok', stParola: 'Attivo' }) },
      { id: 'ruoli', t: 'Ruoli interni', visibile: s => ['dir', 'adm'].includes(s.interno), render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        Object.entries(RUOLI_INTERNI).map(([k, r]) => riga({ tipo: 'Ruolo interno', titolo: r.nome, sotto: k === 'dir' ? 'Oggi Salvo ricopre Direzione e Amministratore' : 'Autenticazione rafforzata richiesta (macrofase 10)' })),
        riga({ tipo: 'Agenti IA', titolo: 'Nessuno attivato', sotto: 'In futuro: identità dedicata, sola lettura.', st: 'neu', stParola: 'Non attivi' })) },
      { id: 'reg', t: 'Registro delle azioni', visibile: s => ['dir', 'adm', 'tec'].includes(s.interno), render: (c) => {
        const xs = c.F.registro(c.sessione);
        return xs.length ? tabella([{ t: 'Quando', v: r => r.quando }, { t: 'Chi', v: r => r.chi }, { t: 'Azione', v: r => r.azione }, { t: 'Perimetro', v: r => r.perimetro }, { t: 'Delega', v: r => r.delega || '—' }], xs)
          : h('p', { class: 'testo2' }, 'Nessuna azione registrata in questa sessione dimostrativa.');
      } },
    ] }),
};
