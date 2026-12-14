// PADDOCK-DASHBOARD-01 · Control Room, la prima pagina della Dashboard (Salvo, 10/12/2026).
// Incassi, abbonati paganti, resa delle piste, funnel del QR Rental e cose in attesa di approvazione,
// filtrati sulla pista scelta in alto. Solo letture: le azioni restano nelle loro sezioni.
// Regole: un dato mancante non diventa mai zero («Non collegato» o «Non disponibile»); i numeri economici solo alla Direzione.
import { h, stato } from '../../core/ui.js';
import { vedeNumeriEconomici, vedeSezioneAdmin } from '../../core/permessi.js';
import { testa, riquadri, barra } from './_kp.js';

const chiesti = new Set();
const eur = (cent) => cent === null || cent === undefined ? null : (cent / 100).toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' €';
const somma = (righe, k) => righe.some(r => r[k] !== null && r[k] !== undefined) ? righe.reduce((s, r) => s + (r[k] || 0), 0) : null;
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const nomeMese = (m) => MESI[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4);

/** Dati della resa del mese, con il caricamento alla prima richiesta nella modalità reale. */
function resaMese(c, mese) {
  let d = null;
  try { d = c.F.resaPiste ? c.F.resaPiste(c.sessione, mese) : null; } catch { return { negato: true }; }
  if (!d && c.F.caricaResaPiste && !chiesti.has(mese)) { chiesti.add(mese); c.F.caricaResaPiste(mese).catch(() => {}).then(() => c.ridisegna()); return { inCorso: true }; }
  return d && Array.isArray(d.piste) ? d : null;
}

/** Incassato vero del mese da Stripe (keipaddock.incassi_mesi): solo senza pista scelta, perché Stripe non sa da quale pista arriva un pagamento. */
function incassatoStripe(c, mese, pista) {
  if (pista || !c.F.incassiMesi) return [];
  const d = c.F.incassiMesi();
  if (!d || d.errore) return [['Incassato su Stripe', null, d && d.errore ? 'non letto' : 'caricamento…']];
  const m = (d.mesi || []).find(x => x.mese === mese);
  if (!m) return [['Incassato su Stripe', eur(0), 'nessun pagamento questo mese']];
  const netto = m.commissioni_cent == null ? null : m.lordo_cent - (m.rimborsi_cent || 0) - m.commissioni_cent;
  return [['Incassato su Stripe', eur(m.lordo_cent), m.pagati + ' pagamenti' + (netto == null ? '' : ' · netto ' + eur(netto)) + (m.falliti ? ' · ' + m.falliti + ' non riusciti' : '')]];
}

function blocco(titolo, attr, ...figli) {
  return h('section', { class: 'kp-blocco cr-blocco', ...attr }, h('h2', { class: 'h-blk' }, titolo), ...figli);
}

export default {
  id: 'control-room', titolo: 'Control Room', icona: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 12l4-4',
  render(c) {
    const s = c.sessione, mese = c.F.oggi().slice(0, 7);
    const pista = c.pista || '';
    const nomePista = pista ? (c.nomePista || 'Pista scelta') : 'Tutte le piste';
    const economici = vedeNumeriEconomici(s);
    const parti = [testa('Control Room · ' + nomeMese(mese), nomePista,
      'La prima pagina di KeiPRO: cosa entra, cosa rende ogni pista e cosa aspetta una decisione.')];

    if (!economici) {
      parti.push(h('p', { class: 'nota-ruolo', 'data-cr-senza-numeri': '' }, 'Incassi, resa delle piste e approvazioni li vede solo la Direzione. Dal menu trovi le sezioni del tuo reparto.'));
      return h('div', { class: 'kp cr', 'data-control-room': pista || 'tutte' }, parti);
    }

    // ---------- Numeri del mese, dalla resa delle piste (keipaddock.resa_piste nel prodotto)
    const d = resaMese(c, mese);
    if (d && d.inCorso) parti.push(h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    else if (!d || d.negato) parti.push(h('p', { class: 'nota-ruolo' }, 'Numeri del mese non disponibili.'));
    else {
      const piste = pista ? d.piste.filter(p => p.circuito_id === pista) : d.piste;
      const sp = !pista && d.senza_pista ? [d.senza_pista] : [];
      const tutte = piste.concat(sp);
      const incasso = somma(tutte, 'incasso_cent');
      const daImpostare = piste.filter(p => p.pct_pass == null || p.quota_cent == null).length;
      const note = daImpostare ? daImpostare + (daImpostare === 1 ? ' pista' : ' piste') + ' con condizioni da impostare' : null;
      // Quota alle piste e resa netta: con anche una sola pista da impostare il totale non è noto e non si calcola (mai zero al posto del mancante)
      const allePiste = daImpostare ? null : somma(piste, 'quota_cent');
      const noteSomma = somma(piste.filter(p => p.quota_cent != null), 'quota_cent');
      const attivi = somma(tutte, 'rental_attivi'), privati = somma(tutte, 'privati_attivi');
      const abbonati = attivi === null && privati === null ? null : (attivi || 0) + (privati || 0);
      parti.push(h('div', { 'data-cr-numeri': '' }, riquadri([
        ['Incassi del mese', eur(incasso), 'pass e abbonamenti in quota mensile'],
        ['Abbonati paganti', abbonati === null ? null : abbonati.toLocaleString('it-IT'), abbonati === null ? null : 'Rental ' + (attivi ?? '—') + ' · Privati ' + (privati ?? '—')],
        ['Resa netta KeiPRO', incasso === null || allePiste === null ? null : eur(incasso - allePiste), note || 'dopo le quote alle piste'],
        ['Alle piste', eur(allePiste), note ? note + (noteSomma ? ' · ' + eur(noteSomma) + ' sulle altre' : '') : null],
        ...incassatoStripe(c, mese, pista),
      ])));

      // ---------- Resa delle piste (le prime cinque; il dettaglio resta nel blocco 1)
      const ord = piste.slice().sort((a, b) => (b.incasso_cent || 0) - (a.incasso_cent || 0)).slice(0, 5);
      const max = Math.max(0, ...ord.map(p => p.incasso_cent || 0));
      parti.push(blocco('Resa delle piste', { 'data-cr-resa': '' },
        ord.length ? ord.map(p => barra(p.nome, p.incasso_cent, max, (eur(p.incasso_cent) || 'Non disponibile') + ' · % sui pass ' + (p.pct_pass == null ? 'da impostare' : p.pct_pass + '%')))
          : h('p', { class: 'kp-vuoto' }, 'Nessuna pista in questo filtro.'),
        h('p', { class: 'piccolo' }, h('a', { href: '#/admin/resa-piste' }, 'Apri Resa delle piste'), ' · percentuali e quote vengono dal contratto di ogni pista: se mancano restano «da impostare».')));

      // ---------- Funnel del QR Rental: scansioni → primo turno → pagamenti
      const pagamenti = somma(tutte, 'rental_nuovi');
      const sc = c.F.funnelQr ? c.F.funnelQr(s, mese, pista) : null;   // scansioni e primi turni: ancora da collegare
      const tetto = Math.max(1, sc && sc.scansioni || 0, pagamenti || 0);
      parti.push(blocco('Funnel del QR Rental', { 'data-cr-funnel': '' },
        barra('Scansioni del QR', sc ? sc.scansioni : null, tetto, sc ? String(sc.scansioni) : 'Non collegato'),
        barra('Primo turno', sc ? sc.primoTurno : null, tetto, sc ? String(sc.primoTurno) : 'Non collegato'),
        barra('Pagamenti Rental dal QR', pagamenti, tetto, pagamenti === null ? 'Non disponibile' : String(pagamenti)),
        sc ? null : h('p', { class: 'piccolo' }, 'Scansioni e primi turni arriveranno dal conteggio dei QR (comune.attribuzioni): finché non è collegato si legge «Non collegato», mai zero.')));
    }

    // ---------- In attesa di Salvo
    if (vedeSezioneAdmin(s, 'approvazioni')) {
      const coda = c.F.approvazioni ? c.F.approvazioni(s) : null;
      if (coda === undefined) parti.push(blocco('In attesa di approvazione', { 'data-cr-coda': 'carica' }, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…')));
      else {
      const aperte = coda ? coda.filter(a => a.stato === 'in_attesa' && (!pista || !a.pista || a.pista === pista)) : null;
      parti.push(blocco('In attesa di approvazione', { 'data-cr-coda': aperte ? String(aperte.length) : 'non-collegata' },
        aperte === null ? h('p', { class: 'kp-vuoto' }, 'Coda non letta dal database: riprova più tardi.')
          : aperte.length ? aperte.slice(0, 4).map(a => h('a', { class: 'riga cr-att', href: '#/admin/approvazioni' },
              h('span', { class: 'etichetta bordo' }, a.tipoNome), h('span', { class: 'c' }, h('span', { class: 'tt' }, a.titolo), h('span', { class: 'st' }, 'Chiesto da ' + a.chi + ' · ' + a.quando)), stato('dec', 'In attesa')))
          : h('p', { class: 'kp-vuoto' }, 'Niente in attesa.'),
        aperte && aperte.length > 4 ? h('p', { class: 'piccolo' }, h('a', { href: '#/admin/approvazioni' }, 'Altre ' + (aperte.length - 4))) : null));
      }
    }
    return h('div', { class: 'kp cr', 'data-control-room': pista || 'tutte' }, parti);
  },
};
