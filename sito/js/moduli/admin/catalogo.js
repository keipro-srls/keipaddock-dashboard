// Catalogo · tavola 08 · decisione 7 (curatela), §3.2, flusso «Approvazione di un servizio».
// Prima pubblicazione sempre con revisione umana; nessun intervento sui prezzi del partner.
import { h, riga, stato, sezione } from '../../core/ui.js';
import { ICONE } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { sezioneAdmin } from './_sezione.js';

const verifiche = {};

export default {
  id: 'catalogo', titolo: 'Catalogo', icona: ICONE.catalogo, decisioni: '7',
  render: sezioneAdmin({ id: 'catalogo', titolo: 'Catalogo', decisioni: '7', aperte: 'E (terzo cerchio)',
    note: { ass: ['Assistenza ·', 'Sola lettura: servizi, modelli e tassonomia. Nessuna approvazione.'] },
    schede: [
      { id: 'appr', t: 'Approvazioni', render: (c) => {
        const voci = c.F.serviziDaApprovare(c.sessione);
        return sezione('Servizi da approvare', voci.map(s => {
          const v = verifiche[s.id] || (verifiche[s.id] = { modello: false, condizioni: false, sicurezza: false });
          const tutte = v.modello && v.condizioni && v.sicurezza;
          const nome = c.F.nomePartner(s.partnerId);
          const blocco = h('div', { class: 'pannello', stile: 'padding:14px 16px;display:flex;flex-direction:column;gap:8px', 'data-servizio': s.id },
            h('span', { class: 'piccolo' }, nome + ' · modello «' + s.modello + '»' + (s.prima ? ' · prima pubblicazione' : '')),
            h('b', { stile: 'font-size:15px;font-weight:600' }, s.nome),
            h('span', { class: 'piccolo' }, 'Controlli automatici (informativi): ' + s.controlli),
            c.piena && puoAdmin(c.sessione, 'catalogo.approva') ? [
              h('fieldset', { stile: 'border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:6px' },
                h('legend', { class: 'piccolo', stile: 'font-weight:600' }, 'Revisione umana: tre verifiche'),
                [['modello', 'Conforme al modello e alla tassonomia'], ['condizioni', 'Condizioni economiche complete (prezzo mancante ≠ gratuito)'], ['sicurezza', 'Requisiti di sicurezza dichiarati dal circuito']].map(([k, t]) =>
                  h('label', { stile: 'display:flex;gap:8px;align-items:center;min-height:32px' }, h('input', { type: 'checkbox', checked: v[k], onChange: (e) => { v[k] = e.target.checked; c.ridisegna(); } }), t))),
              h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
                h('button', { class: 'btn pieno', 'aria-disabled': tutte ? 'false' : 'true', title: tutte ? '' : 'Completa le tre verifiche umane',
                  onClick: () => { if (!tutte) return; c.agisci({ titolo: 'Approvare e pubblicare «' + s.nome + '»?', etichetta: 'Approva e pubblica', azione: 'approvare la prima pubblicazione del servizio',
                    perimetro: nome + ' · servizio «' + s.nome + '»', conseguenze: ['il servizio diventa pubblicabile nella pagina del circuito', 'la revisione non autorizza da sola l’apertura pubblica (tappa 12)'],
                    responsabilita: 'Amministratore (tappa 8)' }, 'catalogo.approva', nome + ' · ' + s.nome, 'Servizio approvato').then(ok => { if (ok) { c.F.approvaServizio(s.id); c.ridisegna(); } }); } }, 'Approva e pubblica'),
                h('button', { class: 'btn', onClick: () => c.agisci({ titolo: 'Rifiutare «' + s.nome + '»?', etichetta: 'Invia il rifiuto', azione: 'rifiutare la pubblicazione con un motivo',
                  perimetro: nome + ' · servizio «' + s.nome + '»', conseguenze: ['il partner riceve il motivo e può correggere'], responsabilita: 'Amministratore', campoMotivo: 'Motivo del rifiuto' }, 'catalogo.rifiuta', nome + ' · ' + s.nome, 'Rifiuto inviato').then(ok => { if (ok) { c.F.rifiutaServizio(s.id, 'Da correggere'); c.ridisegna(); } }) }, 'Rifiuta con motivo'))] : null);
          return blocco;
        }), voci.length);
      } },
      { id: 'tass', t: 'Tassonomia', render: (c) => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        (c.F.tassonomia ? c.F.tassonomia(c.sessione) : []).map(x => riga({ tipo: x.cerchio, titolo: x.voci.length ? x.voci.join(' · ') : 'Nessuna voce', sotto: x.nota || 'Tassonomia versionata · ancorata al motorsport', st: x.voci.length ? null : 'warn', stParola: x.voci.length ? null : 'Decisione aperta' })),
        !c.F.tassonomia ? h('p', { class: 'nota-ruolo' }, 'Tassonomia non ancora collegata al database: si vede solo nell’anteprima dimostrativa.') : null,
        h('p', { class: 'piccolo' }, 'Nomi della tassonomia ed elenco dei casi sensibili da confermare. Nessuna approvazione automatica per i casi sensibili.')) },
      { id: 'mod', t: 'Modelli', render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        [['Noleggio a turni', 'Unità singola'], ['Prove libere', 'Capacità'], ['Gruppo', 'Capacità con referente'], ['Corso', 'Persona']].map(([m, r]) => riga({ tipo: 'Modello di servizio', titolo: m, sotto: 'Tipo di risorsa: ' + r + ' · prezzo uguale su tutti i canali, congelato alla prenotazione' }))) },
    ] }),
};
