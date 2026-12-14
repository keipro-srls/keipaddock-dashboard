// PADDOCK-RESA-01 · Quanto produce ogni pista (Salvo, 09/12/2026). Calcolo della demo: stesse regole e stessa forma dei dati
// delle funzioni del database (keipaddock.resa_pista, keipaddock.resa_piste, migrazione 20261209130000). Nel prodotto conta solo il database.
// Un dato mancante non diventa mai zero: senza percentuale la quota dei pass e il totale restano null («da impostare»).

export const REGOLE = { quota_rental_cent: 500, quota_privato_cent: 500, quota_su: 'abbonamento nuovo attribuito alla pista', stagione: 'anno solare' };
export const TIPI = { pass: 'Pass 24 ore', rental: 'Abbonamento Rental', privato: 'Abbonamento Privato' };

/** Percentuale in vigore in un giorno: condizioni [{dal, pct}] → numero o null */
export function pctDel(condizioni, giorno) {
  const c = (condizioni || []).filter(x => x.pct != null && x.dal <= giorno).sort((a, b) => (a.dal < b.dal ? 1 : -1))[0];
  return c ? c.pct : null;
}
/** QUOTE-QR-01: importi del QR in vigore in un giorno: condizioni [{dal, qr: {rental, privato}}] → { rental, privato } in centesimi. */
export function qrDel(condizioni, giorno) {
  const c = (condizioni || []).filter(x => x.qr && x.dal <= giorno).sort((a, b) => (a.dal < b.dal ? 1 : -1))[0];
  return c ? { rental: c.qr.rental, privato: c.qr.privato } : { rental: REGOLE.quota_rental_cent, privato: REGOLE.quota_privato_cent };
}

/** Un periodo [da, a) su movimenti { tipo, istante 'YYYY-MM-DDTHH:MM', importo_cent, mensile_cent, fine }. */
export function periodo(mov, condizioni, da, a, senzaPista) {
  const dentro = (m) => m.istante >= da && m.istante < a;
  const attivo = (m) => m.istante < a && (!m.fine || m.fine >= da);
  const pass = mov.filter(m => m.tipo === 'pass' && dentro(m));
  const passCent = pass.some(m => m.importo_cent == null) ? null : pass.reduce((s, m) => s + m.importo_cent, 0);
  const quotaPass = pass.some(m => m.importo_cent == null || pctDel(condizioni, m.istante.slice(0, 10)) == null) ? null
    : Math.round(pass.reduce((s, m) => s + m.importo_cent * pctDel(condizioni, m.istante.slice(0, 10)) / 100, 0));
  const n = (tipo, f) => mov.filter(m => m.tipo === tipo && f(m)).length;
  const r = { pass: pass.length, pass_cent: passCent,
    rental_nuovi: n('rental', dentro), rental_attivi: n('rental', attivo), privati_nuovi: n('privato', dentro), privati_attivi: n('privato', attivo) };
  const abbMese = Math.round(mov.filter(m => m.tipo !== 'pass' && attivo(m)).reduce((s, m) => s + (m.mensile_cent || 0), 0));
  r.quota_pass_cent = senzaPista ? 0 : quotaPass;
  const qSum = (tipo, k) => mov.filter(m => m.tipo === tipo && dentro(m)).reduce((s, m) => s + qrDel(condizioni, m.istante.slice(0, 10))[k], 0);
  r.quota_rental_cent = senzaPista ? 0 : qSum('rental', 'rental');
  r.quota_privati_cent = senzaPista ? 0 : qSum('privato', 'privato');
  const qa = qrDel(condizioni, piuGiorno(a.slice(0, 10), -1));
  r.qr_rental_cent = senzaPista ? null : qa.rental; r.qr_privato_cent = senzaPista ? null : qa.privato;
  r.quota_cent = senzaPista ? 0 : quotaPass == null ? null : quotaPass + r.quota_rental_cent + r.quota_privati_cent;
  r.incasso_cent = passCent == null ? null : passCent + abbMese;
  return r;
}

const piuGiorno = (g, n) => new Date(Date.UTC(+g.slice(0, 4), +g.slice(5, 7) - 1, +g.slice(8, 10) + n)).toISOString().slice(0, 10);
const meseDopo = (m) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 1)); return d.toISOString().slice(0, 7); };

/** Forma di keipaddock.resa_pista: oggi, mese, stagione, ultimi 20 acquisti (solo data, ora e tipo). */
export function resaPista(mov, condizioni, oggi, ora) {
  const adesso = oggi + 'T' + ora, fatti = mov.filter(m => m.istante <= adesso);
  const m0 = oggi.slice(0, 7), s0 = oggi.slice(0, 4);
  const qo = qrDel(condizioni, oggi);
  return { aggiornato: adesso, regole: { ...REGOLE, quota_rental_cent: qo.rental, quota_privato_cent: qo.privato }, pct_pass: pctDel(condizioni, oggi),
    oggi: periodo(fatti, condizioni, oggi, piuGiorno(oggi, 1)),
    mese: periodo(fatti, condizioni, m0 + '-01', meseDopo(m0) + '-01'),
    stagione: periodo(fatti, condizioni, s0 + '-01-01', (+s0 + 1) + '-01-01'),
    ultimi: fatti.slice().sort((a, b) => (a.istante < b.istante ? 1 : -1)).slice(0, 20).map(m => ({ istante: m.istante, tipo: m.tipo })) };
}

/** Riga di keipaddock.resa_piste per un mese 'YYYY-MM'. */
export function resaMese(mov, condizioni, mese, oggi, ora, senzaPista) {
  const fatti = mov.filter(m => m.istante <= oggi + 'T' + ora);
  return periodo(fatti, condizioni, mese + '-01', meseDopo(mese) + '-01', senzaPista);
}
export const mesiIndietro = (oggi, n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(+oggi.slice(0, 4), +oggi.slice(5, 7) - 1 - i, 1)).toISOString().slice(0, 7));
