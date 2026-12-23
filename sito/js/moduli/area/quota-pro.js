// QUOTA-PRO-02 (Salvo, 23/12/2026: «29 + iva per tutti i professionisti senza commissioni. chi prende factory e engine ha la pagina inclusa»).
// La quota della pagina nel Manager del professionista: si paga e si gestisce su Stripe, qui si legge lo stato (keipaddock.pro_quota).
// pid = la seconda scheda dello stesso account (c.propria) oppure quella aperta dalla Direzione, che vede lo stato ma non paga per conto di nessuno. Funzione del server: supabase/functions/quota-professionisti.
import { h } from '../../core/ui.js';
import * as RM from '../../core/remoto.js';
import { CONFIG } from '../../config.js';

const reale = () => CONFIG.modo === 'reale';
const S = { chi: undefined, q: null, err: '', invio: '', esito: '', ok: false, visto: '' };
const PIANI = [['mensile', 'Mensile', '29 €', 'al mese + IVA', '35,38 € IVA compresa, ogni mese'], ['annuale', 'Annuale', '290 €', 'all’anno + IVA', '353,80 € IVA compresa, una volta l’anno']];
const DEMO = { stato: 'da_pagare', con: null, abbonamenti: 0, piano: null, fine: null, disdetta: false, aperta: true };   // dati dimostrativi, in memoria
const giorno = (d) => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

async function server(corpo) {
  const r = await fetch(String(CONFIG.supabase.url).replace(/\/$/, '') + '/functions/v1/quota-professionisti', { method: 'POST',
    headers: { Authorization: 'Bearer ' + await RM.tokenFresco(), apikey: CONFIG.supabase.chiave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.errore || 'Non riuscito. Riprova.');
  return d;
}
async function carica(c, pid) {
  const chi = S.chi; let q = null, err = '';
  await null;   // mai ridisegnare mentre si sta disegnando
  try { q = reale() ? await RM.rpc('pro_quota', pid ? { p_id: pid } : {}, { schema: 'keipaddock' }) : { ...DEMO }; if (!q) err = 'risposta vuota'; } catch (e) { err = e.message; }
  if (S.chi !== chi) return;   // nel frattempo si è aperta la pagina di un altro
  S.q = q; S.err = err; c.ridisegna();
}
/* di ritorno da Stripe: si rilegge l'abbonamento, poi lo stato */
async function rientro(c, pid, dopo) {
  S.invio = 'aggiorna'; S.esito = ''; c.ridisegna();
  try {
    if (reale()) await server({ azione: 'aggiorna' });
    await carica(c, pid);
    const si = S.q && (S.q.stato === 'pagata' || S.q.stato === 'inclusa');
    S.ok = dopo !== 'pagata' || si;
    S.esito = dopo !== 'pagata' ? 'Aggiornato.' : si ? 'Pagamento ricevuto. Grazie.' : 'Stripe non ha ancora confermato il pagamento. Non pagare di nuovo: riapri questa pagina tra qualche minuto.';
  } catch (e) { S.ok = false; S.esito = 'Non riesco a leggere Stripe adesso. ' + (dopo === 'pagata' ? 'Non pagare di nuovo: riapri questa pagina tra qualche minuto.' : 'Riprova tra poco.'); }
  S.invio = ''; c.ridisegna();
}
async function vai(c, pid, chiave, corpo) {
  if (S.invio) return;
  S.invio = chiave; S.esito = ''; c.ridisegna();
  if (!reale()) { Object.assign(DEMO, corpo.azione === 'paga' ? { stato: 'pagata', piano: corpo.piano, abbonamenti: 1, fine: new Date(Date.now() + (corpo.piano === 'annuale' ? 365 : 30) * 864e5).toISOString() } : corpo.cosa === 'disdici' ? { disdetta: true } : {});
    S.invio = ''; S.ok = true; S.esito = 'Dati dimostrativi: su Stripe non è successo niente.'; carica(c, pid); return; }
  try { location.href = (await server({ ...corpo, scheda: pid || null })).url; } catch (e) { S.ok = false; S.esito = e.message; S.invio = ''; c.ridisegna(); }
}

/** dopo: 'pagata' | 'annullata' | 'aggiorna' quando si torna da Stripe. */
export function vQuotaPro(c, pid, dopo) {
  const chi = pid || 'mia', guarda = !!pid && !c.propria;
  if (S.chi !== chi) { Object.assign(S, { chi, q: null, err: '', invio: '', esito: '', ok: false, visto: '' }); if (!dopo || dopo === 'annullata') carica(c, pid); }
  if (dopo && S.visto !== dopo) {
    S.visto = dopo; history.replaceState(history.state, '', location.pathname + location.search + '#/pro/' + (pid ? 'di/' + encodeURIComponent(pid) + '/' : '') + 'quota');   // ricaricando la pagina non si ripete il messaggio
    if (dopo === 'annullata') { S.ok = true; S.esito = 'Non hai pagato niente. Puoi riprovare quando vuoi.'; } else setTimeout(() => rientro(c, pid, dopo));
  }
  const esito = S.esito ? h('p', { class: S.ok ? 'esito' : 'errore', role: S.ok ? 'status' : 'alert' }, S.esito) : null;
  if (S.err) return [esito, h('p', { class: 'errore', role: 'alert' }, 'Non riesco a leggere la quota: ' + S.err), h('button', { class: 'btn', type: 'button', onClick: () => { S.err = ''; S.q = null; carica(c, pid); c.ridisegna(); } }, 'Riprova')];
  if (!S.q) return [esito, h('p', { role: 'status' }, S.invio === 'aggiorna' ? 'Controllo il pagamento…' : 'Carico…')];
  const q = S.q, fermo = !!S.invio || null;
  const carta = (tit, ...x) => h('section', { class: 'ar-carta qp-carta', 'data-quota': q.stato }, h('h2', null, tit), ...x);
  const tasto = (cosa, t, k) => h('button', { class: 'btn', type: 'button', disabled: fermo, 'data-gestisci-quota': k, onClick: () => vai(c, pid, k, { azione: 'gestisci', cosa }) }, S.invio === k ? 'Apro Stripe…' : t);
  const gestisci = (rotto) => guarda ? null : h('div', { class: 'qp-tasti' }, tasto('carta', rotto ? 'Aggiorna la carta' : 'Cambia carta', 'carta'), tasto('', 'Ricevute', 'ricevute'), q.disdetta ? null : tasto('disdici', 'Disdici', 'disdici'));
  if (q.stato === 'inclusa') return [esito, carta('La tua pagina è inclusa', h('p', null, { factory: 'Hai KartLab Factory attivo: la pagina su KeiPaddock è compresa, non devi pagare la quota.',
    engine: 'Hai KartLab Engine attivo: la pagina su KeiPaddock è compresa, non devi pagare la quota.' }[q.con] || 'Non devi pagare la quota.'),
    q.abbonamenti ? [h('p', { class: 'errore' }, q.disdetta ? 'L’abbonamento della quota è già disdetto e non si rinnova.' : 'Hai ancora un abbonamento della quota attivo. Se non lo vuoi più, disdicilo: non serve.'), gestisci()] : null)];
  if (q.stato === 'pagata') return [esito, carta('Quota pagata', h('p', null, 'Piano ' + (q.piano === 'annuale' ? 'annuale, 290 € + IVA all’anno.' : 'mensile, 29 € + IVA al mese.') + (q.fine ? (q.disdetta ? ' Hai disdetto: la quota vale fino al ' : ' Si rinnova il ') + giorno(q.fine) + '.' : '')), gestisci())];
  if (q.stato === 'non_riuscito') return [esito, carta('Pagamento non riuscito', h('p', { class: 'errore' }, 'L’ultimo rinnovo non è andato a buon fine. Controlla la carta: Stripe riprova da solo.'), gestisci(true))];
  if (q.stato === 'non_dovuta') return [esito, carta('Nessuna quota da pagare', h('p', null, 'La quota si paga solo quando la pagina è approvata.'))];
  return [esito, h('p', { class: 'qp-intro' }, 'Un prezzo solo per la tua pagina su KeiPaddock, senza commissioni su quello che incassi in pista. Con KartLab Factory o KartLab Engine è inclusa.'),
    h('div', { class: 'qp-piani', 'data-quota': q.stato }, PIANI.map(([k, t, p, u, tot]) => h('section', { class: 'ar-carta qp-carta', 'data-piano': k }, h('h2', null, t), h('p', { class: 'qp-prezzo' }, h('b', null, p), ' ', u), h('p', { class: 'piccolo' }, tot),
      q.aperta && !guarda ? h('button', { class: 'btn pieno', type: 'button', disabled: fermo, 'data-paga': k, onClick: () => vai(c, pid, k, { azione: 'paga', piano: k }) }, S.invio === k ? 'Apro Stripe…' : 'Paga con Stripe') : null))),
    h('p', { class: 'piccolo' }, guarda ? 'La quota la paga il professionista dal suo Manager.' : q.aperta ? 'Si rinnova da sola. La disdici da questa pagina e resta valida fino alla fine del periodo pagato. Su Stripe ti chiediamo i dati per la fattura: partita IVA, codice fiscale, codice SDI o PEC.'
      : 'Il pagamento online non è ancora attivo: per ora non devi fare niente.')].flat();
}
