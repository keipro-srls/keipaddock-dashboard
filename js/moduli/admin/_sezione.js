// Struttura comune delle sezioni 08–13: intestazione, nota di ruolo, schede, esito.
import { h, notaRuolo, schedeTab, esito, conferma } from '../../core/ui.js';
import { vistaAdmin } from '../../core/permessi.js';

const statoSchede = {};
let esitoUltimo = { sez: null, t: '' };

export function sezioneAdmin({ id, titolo, decisioni, schede, note = {}, aperte }) {
  return (c) => {
    const vista = vistaAdmin(c.sessione, id);
    const disponibili = schede.filter(s => !s.visibile || s.visibile(c.sessione));
    let attiva = statoSchede[id];
    if (!disponibili.find(s => s.id === attiva)) attiva = disponibili[0] && disponibili[0].id;
    const sch = disponibili.find(s => s.id === attiva);
    const agisci = async (opz, azione, perimetro, done) => {
      const r = await conferma(opz);
      if (!r) return false;
      c.F.registra(c.sessione, azione, perimetro, r.motivo || '');
      esitoUltimo = { sez: id, t: done + ' · registrata nel registro delle azioni · simulazione dei dati dimostrativi' };
      c.ridisegna(); return true;
    };
    const diretta = (azione, perimetro, done) => { c.F.registra(c.sessione, azione, perimetro); esitoUltimo = { sez: id, t: done + ' · registrata nel registro delle azioni' }; c.ridisegna(); };
    const nota = note[c.sessione.interno];
    const out = h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      h('div', null, h('p', { class: 'data' }, 'Decisioni ' + decisioni + (aperte ? ' · dipende da: ' + aperte : '')), h('h1', { class: 'h-pag' }, titolo)),
      nota ? notaRuolo(nota[0], nota[1]) : null,
      esitoUltimo.sez === id && esitoUltimo.t ? esito(esitoUltimo.t) : null,
      disponibili.length > 1 ? schedeTab(disponibili.map(s => [s.id, s.t]), attiva, (x) => { statoSchede[id] = x; esitoUltimo = { sez: null, t: '' }; c.ridisegna(); }) : null,
      sch ? sch.render({ ...c, vista, agisci, diretta, piena: vista === 'completa' }) : null);
    return out;
  };
}
