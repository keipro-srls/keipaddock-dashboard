// Conformità · tavola 12 · decisione 14. Il sistema registra e applica, non decide. Nessuna cancellazione automatica prima della validazione legale.
import { h, riga, ICONE } from '../../core/ui.js';
import { sezioneAdmin } from './_sezione.js';

export default {
  id: 'conformita', titolo: 'Conformità', icona: ICONE.conformita, decisioni: '14',
  render: sezioneAdmin({ id: 'conformita', titolo: 'Conformità', decisioni: '14', aperte: 'verifiche legali (ruoli nel trattamento, informative, conservazione)',
    note: { tec: ['Tecnico ·', 'Solo le violazioni dei dati assegnate.'] },
    schede: [
      { id: 'rich', t: 'Richieste degli interessati', visibile: s => s.interno !== 'tec', render: () => riga({ tipo: 'Richiesta di accesso', titolo: 'RQ-DEMO-1 · scade tra 6 giorni', sotto: 'Verifica dell’identità proporzionata → titolare competente → esecuzione → evidenze. Nessun dato personale in elenco.', st: 'dec', stParola: 'In corso' }) },
      { id: 'cons', t: 'Consensi', visibile: s => s.interno !== 'tec', render: () => riga({ tipo: 'Matrice di consenso', titolo: 'Per finalità, soggetto e canale', sotto: 'Nessun trasferimento di consensi tra prodotti, partner o finalità.' }) },
      { id: 'cons2', t: 'Conservazione', visibile: s => s.interno !== 'tec', render: () => riga({ tipo: 'Cancellazione automatica', titolo: 'Non attiva', sotto: 'Si attiva solo dopo la validazione delle regole di conservazione.', st: 'neu', stParola: 'Spenta' }) },
      { id: 'viol', t: 'Violazioni dei dati', render: () => riga({ tipo: 'Registro delle violazioni', titolo: 'Nessuna violazione registrata', st: 'ok', stParola: 'Nessuna' }) },
      { id: 'evid', t: 'Evidenze', visibile: s => s.interno !== 'tec', render: () => riga({ tipo: 'Integrità', titolo: 'Evidenze inalterabili', sotto: 'Registro protetto dalle alterazioni: soluzione tecnica nella macrofase 10.', st: 'dec', stParola: 'Da realizzare' }) },
    ] }),
};
