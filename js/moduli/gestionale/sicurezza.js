// Sicurezza · decisione 11: fermare in due tempi (perimetro → conferma); riapertura con verifiche, mai automatica.
// La sicurezza fisica resta dei soggetti competenti del circuito.
// I fermi stanno nella sede (sede.fermi): in modalità reale li applica e li riapre il server (keipaddock.ferma_sicurezza / riapri_sicurezza).
import { h, ICONE, conferma, riga } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import { testata, agisci } from './_voce.js';

const PERIMETRI = [['risorsa', 'Pista'], ['servizio', 'Servizio'], ['struttura', 'Intera struttura']];
const scelta = { perimetro: 'risorsa', riferimento: '' };

/** Nome leggibile del perimetro di un fermo. */
function etichetta(sede, f) {
  if (f.perimetro === 'struttura') return 'Intera struttura';
  if (f.perimetro === 'risorsa') { const r = (sede.risorse || []).find(x => x.id === f.riferimento); return 'Pista · ' + (r ? r.nome : f.riferimento); }
  const s = (sede.servizi || []).find(x => x.id === f.riferimento); return 'Servizio · ' + (s ? s.nome : f.riferimento);
}

export default {
  id: 'sicurezza', titolo: 'Sicurezza', icona: ICONE.sicurezza,
  render(c) {
    const sede = c.dati && c.dati.sede;
    if (!sede) return h('div', null, testata(c, 'sicurezza', 'Sicurezza'));
    const attivi = (sede.fermi || []).filter(f => !f.riaperto);
    const opzioni = scelta.perimetro === 'risorsa' ? (sede.risorse || []).map(r => [r.id, r.nome])
      : scelta.perimetro === 'servizio' ? (sede.servizi || []).filter(s => !['Archiviato'].includes(s.stato)).map(s => [s.id, s.nome]) : [];
    if (scelta.perimetro !== 'struttura' && !opzioni.some(([id]) => id === scelta.riferimento)) scelta.riferimento = opzioni.length ? opzioni[0][0] : '';
    const nuovo = { perimetro: scelta.perimetro, riferimento: scelta.perimetro === 'struttura' ? null : scelta.riferimento };
    const giaFermo = attivi.some(f => f.perimetro === nuovo.perimetro && (f.riferimento || null) === nuovo.riferimento);
    const per = ([v, t]) => h('button', { class: 'filtro', 'aria-pressed': scelta.perimetro === v ? 'true' : 'false', onClick: () => { scelta.perimetro = v; c.ridisegna(); } }, t);
    const riapri = async (f) => {
      const ok = await conferma({ titolo: 'Riaprire dopo le verifiche?', etichetta: 'Riapri', azione: 'riaprire il perimetro fermato', perimetro: etichetta(sede, f),
        conseguenze: ['la riapertura non è automatica: chi riapre dichiara di aver svolto le verifiche', 'le prenotazioni online riprendono nel perimetro'], responsabilita: 'Titolare o Operatore con il permesso «riapertura»', campoMotivo: 'Verifiche svolte' });
      if (!ok) return;
      c.F.scriviSede(c.pid, s => { const x = (s.fermi || []).find(y => y.id === f.id); if (x) x.riaperto = { verifiche: ok.motivo, ora: c.F.ora() }; });
      agisci(c, 'sicurezza', 'sicurezza.riapri', etichetta(sede, f), 'Riapertura registrata'); c.ridisegna();
    };
    const ferma = async () => {
      const r = await conferma({ titolo: 'Fermare per sicurezza: ' + etichetta(sede, nuovo) + '?', etichetta: 'Ferma adesso', azione: 'fermare subito per un rischio di sicurezza', perimetro: c.F.nomePartner(c.pid) + ' · ' + etichetta(sede, nuovo),
        conseguenze: ['si fermano subito le nuove prenotazioni online del perimetro', 'la pagina pubblica non invita a venire in pista', 'KeiPRO riceve l’avviso P0'], responsabilita: 'personale del circuito', campoMotivo: 'Motivo' });
      if (!r) return;
      c.F.scriviSede(c.pid, s => { s.fermi = s.fermi || []; s.fermi.push({ id: 'nuovo-' + Date.now().toString(36), ...nuovo, motivo: r.motivo, dal: c.F.oggi() + ' ' + c.F.ora(), chi: c.sessione && c.sessione.nome }); });
      agisci(c, 'sicurezza', 'sicurezza.ferma', etichetta(sede, nuovo), 'Fermo per sicurezza applicato'); c.ridisegna();
    };
    return h('div', { stile: 'display:flex;flex-direction:column;gap:18px;max-width:760px' },
      testata(c, 'sicurezza', 'Sicurezza'),
      attivi.map(f => riga({ tipo: 'Fermo per sicurezza', titolo: 'Perimetro: ' + etichetta(sede, f), sotto: 'Dalle ' + (f.dal ? String(f.dal).slice(-5) : c.F.ora()) + ' · motivo: ' + f.motivo + '. Le nuove prenotazioni online del perimetro sono ferme; gli impegni esistenti restano gestibili.',
        st: 'stop', stParola: 'Fermo', azione: puoPartner(c.ctx, 'sicurezza.riapri') ? 'Riapri con verifiche' : null, onAzione: () => riapri(f), attr: { 'data-fermo': f.perimetro } })),
      puoPartner(c.ctx, 'sicurezza.ferma') ? [
        h('div', { class: 'campo' }, h('label', null, '1 · Perimetro'), h('div', { class: 'filtri', role: 'group', 'aria-label': 'Perimetro' }, PERIMETRI.map(per))),
        opzioni.length > 1 ? h('div', { class: 'campo' }, h('label', { for: 'sic-rif' }, scelta.perimetro === 'risorsa' ? 'Quale pista' : 'Quale servizio'),
          h('select', { id: 'sic-rif', onChange: e => { scelta.riferimento = e.target.value; c.ridisegna(); } }, opzioni.map(([id, n]) => h('option', { value: id, selected: id === scelta.riferimento || null }, n)))) : null,
        giaFermo ? h('p', { class: 'piccolo' }, 'Questo perimetro è già fermo.') :
        h('button', { class: 'btn pieno grande', id: 'sic-ferma', stile: 'background:var(--stop);border-color:var(--stop);color:#FFFFFF;align-self:flex-start', onClick: ferma }, '2 · Ferma per sicurezza')] : null,
      h('p', { class: 'piccolo' }, 'Fermo per sicurezza, prenotazioni online sospese e struttura chiusa sono tre stati distinti. KeiPRO non certifica l’idoneità della pista.'));
  },
};
