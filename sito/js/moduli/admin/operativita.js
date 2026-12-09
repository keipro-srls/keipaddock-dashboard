// Operatività · tavola 09 · decisioni 8 (incidenti), 9 (assistenza), 11 (qualità e sicurezza).
import { h, riga, sezione, ICONE, conferma } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { sezioneAdmin } from './_sezione.js';

const FASI = ['Rilevazione', 'Presa in carico', 'Contenimento', 'Risoluzione tecnica', 'Assegnazione delle conseguenze', 'Risoluzione delle conseguenze', 'Chiusura definitiva'];

export default {
  id: 'operativita', titolo: 'Operatività', icona: ICONE.operativita, decisioni: '8, 9, 11',
  render: sezioneAdmin({ id: 'operativita', titolo: 'Operatività', decisioni: '8, 9, 11', aperte: 'orari di presidio; 13.5',
    note: { ass: ['Assistenza ·', 'Incidenti, assistenza e qualità. Nessun dato personale senza motivo registrato.'], tec: ['Tecnico ·', 'Incidenti, assistenza di livello 3 e sicurezza tecnica.'] },
    schede: [
      { id: 'inc', t: 'Incidenti', render: (c) => {
        const xs = c.F.incidenti(c.sessione).concat(c.conP0 ? [{ id: 'INC-DEMO-0', p: 'P0', partnerId: 'p08', titolo: 'Prenotazioni online non raggiungibili da 25 minuti', fase: 'Contenimento', causa: 'Ipotizzata: da confermare', st: 'stop' }] : []);
        return sezione('Incidenti aperti', xs.sort((a, b) => a.p.localeCompare(b.p)).map(i => riga({ tipo: i.p + ' · ' + c.F.nomePartner(i.partnerId), titolo: i.titolo,
          sotto: 'Fase: ' + i.fase + ' (' + (FASI.indexOf(i.fase) + 1) + ' di 7) · ' + i.causa, nota: 'Causa ipotizzata e confermata restano distinte; risoluzione tecnica e risoluzione delle conseguenze sono stati separati.',
          st: i.st, stParola: i.p === 'P0' ? 'Fermo · P0' : i.fase,
          azione: i.fase === 'Rilevazione' && puoAdmin(c.sessione, 'incidente.prendi_in_carico') ? 'Prendi in carico' : null,
          onAzione: () => { c.F.aggiornaIncidente(i.id, { fase: 'Presa in carico' }); c.diretta('incidente.prendi_in_carico', i.id, 'Incidente preso in carico'); } })), xs.length);
      } },
      { id: 'ass', t: 'Assistenza', render: (c) => {
        const xs = c.F.assistenza(c.sessione);
        return h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
          h('p', { class: 'piccolo' }, 'Livelli 0–3, coda unica. Priorità all’autonomia del partner. Nessun impegno 24 ore su 24.'),
          sezione('Coda dell’assistenza', xs.map(a => riga({ tipo: 'Livello ' + a.livello + ' · ' + c.F.nomePartner(a.partnerId), titolo: a.titolo, sotto: a.stato,
            st: a.stato === 'Aperta' ? 'dec' : 'ok', stParola: a.stato === 'Aperta' ? 'Aperta' : 'Risolta',
            azione: a.stato === 'Aperta' && puoAdmin(c.sessione, 'assistenza.prendi_in_carico') ? 'Prendi in carico' : null,
            onAzione: () => { c.F.aggiornaAssistenza(a.id, { stato: 'Presa in carico' }); c.diretta('assistenza.prendi_in_carico', a.id, 'Richiesta presa in carico'); } })), xs.length));
      } },
      { id: 'rental', t: 'Segnalazioni Rental', render: (c) => {
        // IKB-01: il circuito ha segnato no-show, ma il Rental ha registrato tempi per quel pilota in quel turno. Nessun addebito automatico: decide una persona.
        const xs = c.F.ikbSegnalazioni(c.sessione);
        const decidi = async (x, decisione) => {
          const r = await conferma({ titolo: decisione === 'corretta_presentato' ? 'Correggere in «presentato»?' : 'Confermare il no-show?', etichetta: decisione === 'corretta_presentato' ? 'Correggi in presentato' : 'Conferma il no-show',
            azione: decisione === 'corretta_presentato' ? 'considerare il pilota presentato: la prenotazione entra nella quota del mese' : 'lasciare il no-show: nessuna quota', perimetro: x.circuito + ' · ' + x.data.split('-').reverse().join('/') + ' ' + x.ora + ' · pilota ' + (x.codice || '—'),
            conseguenze: ['la decisione resta nella storia della prenotazione e nel registro delle azioni'], responsabilita: 'Direzione o Amministratore KeiPRO', campoMotivo: 'Nota per il circuito' });
          if (!r) return;
          const e = c.F.ikbChiudiSegnalazione(c.sessione, x.id, decisione, r.motivo);
          c.diretta('segnalazione.rental', x.circuito + ' · ' + x.data, e.ok ? 'Segnalazione chiusa' : 'Non chiusa: ' + e.motivo);
        };
        const puo = ['dir', 'adm'].includes(c.sessione.interno);
        return h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
          h('p', { class: 'piccolo' }, 'Dove c’è il Rental, i tempi registrati sono la prova del nove: un no-show con tempi dello stesso pilota nello stesso turno apre una segnalazione. Nessun addebito automatico.'),
          sezione('Segnalazioni aperte', xs.filter(x => x.stato === 'aperta').map(x => h('div', { 'data-segnalazione': x.id, stile: 'display:flex;flex-direction:column;gap:6px' },
            riga({ tipo: x.circuito + ' · ' + x.data.split('-').reverse().join('/') + ' ' + x.ora, titolo: 'No-show segnato, ma il Rental ha registrato ' + x.turni.length + (x.turni.length === 1 ? ' turno' : ' turni'),
              sotto: 'Pilota ' + (x.codice || '—') + ' · ' + x.turni.map(t => 'dalle ' + t.ora + ', ' + t.giri + ' giri').join(' · '), st: 'warn', stParola: 'Da decidere' }),
            puo ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pieno', onClick: () => decidi(x, 'corretta_presentato') }, 'Correggi in presentato'), h('button', { class: 'btn', onClick: () => decidi(x, 'confermato_no_show') }, 'Conferma il no-show')) : null)),
            xs.filter(x => x.stato === 'aperta').length),
          sezione('Chiuse', xs.filter(x => x.stato !== 'aperta').map(x => riga({ tipo: x.circuito + ' · ' + x.data.split('-').reverse().join('/') + ' ' + x.ora, titolo: x.stato === 'corretta_presentato' ? 'Corretta in presentato' : x.stato === 'confermato_no_show' ? 'No-show confermato' : 'Archiviata', sotto: x.nota + ' · ' + (x.chiusaDa || ''), st: 'ok', stParola: 'Chiusa' })), xs.filter(x => x.stato !== 'aperta').length));
      } },
      { id: 'qual', t: 'Qualità e sicurezza', render: () => h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
        riga({ tipo: 'Controlli informativi', titolo: 'Nessuna anomalia nelle ultime 24 ore', sotto: 'Tre flussi distinti: controlli informativi, protezioni autorizzate, provvedimenti umani.', st: 'ok', stParola: 'Regolare' }),
        riga({ tipo: 'Protezione autorizzata', titolo: 'Tentativi di accesso anomali bloccati', sotto: 'Nessuna sanzione automatica, nessun punteggio né classifica dei partner.', st: 'ok', stParola: 'Attiva' })) },
    ] }),
};
