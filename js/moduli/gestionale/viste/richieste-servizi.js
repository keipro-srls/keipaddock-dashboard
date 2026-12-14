// Manager › Amministrazione › Richieste dei servizi (SERVIZI-PISTA-01, Salvo 12/12/2026 07:45: ristoranti e servizi delle piste,
// «vederli e prenotarli»). Le richieste dei piloti con l'account (tavolo, camera, evento…): la pista conferma o rifiuta con una
// risposta che il pilota vede in «Le mie prenotazioni». Nessun pagamento passa da KeiPaddock: si paga alla pista.
import { h, conferma, esito, stato } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';

const STATO = { Nuova: 'att', Confermata: 'ok', Rifiutata: 'dec', Annullata: 'dec' };
const st = { esito: '', errore: '' };
const dataIt = (d) => { const [a, m, g] = String(d).slice(0, 10).split('-'); return g + '/' + m + '/' + a; };
const dettagli = (q) => [dataIt(q.giorno), q.ora, q.notti ? q.notti + (q.notti === 1 ? ' notte' : ' notti') : null, q.persone ? q.persone + (q.persone === 1 ? ' persona' : ' persone') : null].filter(Boolean).join(' · ');

export default function vistaRichiesteServizi(c) {
  if (!c.F.richiesteStrutture) return h('p', { class: 'kp-vuoto' }, 'Le richieste dei servizi si vedono con i dati veri.');
  const elenco = c.F.richiesteStrutture((c.dati.sede && c.dati.sede.id) || c.pid);
  const puo = puoPartner(c.ctx, 'prenotazione.modifica');
  const decidi = async (q, stato) => {
    const ok = await conferma({ titolo: (stato === 'Confermata' ? 'Confermi ' : 'Rifiuti ') + q.struttura_nome + '?', etichetta: stato === 'Confermata' ? 'Conferma' : 'Rifiuta',
      azione: (stato === 'Confermata' ? 'confermare' : 'rifiutare') + ' la richiesta del pilota', perimetro: q.struttura_nome + ' · ' + dettagli(q),
      conseguenze: ['il pilota vede la risposta in «Le mie prenotazioni»', 'il servizio si paga alla pista'], responsabilita: 'Pista', campoMotivo: 'Risposta al pilota' });
    if (!ok) return;
    try {
      const r = await c.F.decidiRichiestaStruttura((c.dati.sede && c.dati.sede.id) || c.pid, q.id, stato, ok.motivo || '');
      if (r && r.ok === false) { st.errore = r.motivo; st.esito = ''; } else { st.esito = stato === 'Confermata' ? 'Richiesta confermata' : 'Richiesta rifiutata'; st.errore = ''; }
    } catch (e) { st.errore = 'Non salvato: ' + e.message; }
    c.ridisegna();
  };
  if (elenco === undefined) return h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico le richieste…');
  if (elenco === null) return h('p', { class: 'avviso', role: 'alert' }, 'Non riesco a leggere le richieste: riprova tra poco.');
  return h('div', { class: 'colonna', 'data-richieste-servizi': '' },
    st.esito ? esito(st.esito) : null,
    st.errore ? h('p', { class: 'avviso', role: 'alert' }, st.errore) : null,
    elenco.length ? elenco.map(q => h('div', { class: 'pannello', 'data-richiesta': q.id, stile: 'padding:12px 14px;display:flex;flex-direction:column;gap:6px' },
      h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' }, h('b', null, q.struttura_nome), stato(STATO[q.stato] || 'dec', q.stato)),
      h('span', null, dettagli(q)),
      h('span', { class: 'piccolo' }, [q.contatto && q.contatto.nome, q.contatto && q.contatto.telefono, q.contatto && q.contatto.email].filter(Boolean).join(' · ') || 'Contatto non indicato'),
      q.note ? h('span', { class: 'piccolo' }, 'Note: ' + q.note) : null,
      q.risposta ? h('span', { class: 'piccolo' }, 'Risposta: ' + q.risposta) : null,
      puo && q.stato === 'Nuova' ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'btn pieno', type: 'button', 'data-conferma-richiesta': q.id, onClick: () => decidi(q, 'Confermata') }, 'Conferma'),
        h('button', { class: 'btn', type: 'button', 'data-rifiuta-richiesta': q.id, onClick: () => decidi(q, 'Rifiutata') }, 'Rifiuta')) : null))
      : h('p', { class: 'kp-vuoto' }, 'Nessuna richiesta. I piloti chiedono i servizi prenotabili della «Pagina su KeiPaddock».'));
}
