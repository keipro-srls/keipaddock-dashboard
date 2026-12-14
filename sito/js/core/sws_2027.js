// KPD-SWS-01 · Regole del «Formato SWS» (Sodi W Series), stagione 2027 — UNICO punto da aggiornare quando Sodi cambia il regolamento.
// SWS e Sodi W Series sono marchi di Sodikart / 3MK Events. KeiPaddock non è affiliato a Sodikart: qui c'è solo il formato, nessun logo,
// nessun collegamento automatico con sodiwseries.com (pubblicazione e caricamento dei risultati restano manuali).
// Decisione di Salvo dell'11/12/2026. Funzioni pure: le usano il Manager (bozze, avvisi, esportazioni) e le prove.

export const SWS = {
  versione: 'sws_2027',
  nome: 'Formato SWS',
  notaMarchio: 'SWS e Sodi W Series sono marchi di Sodikart / 3MK Events. KeiPaddock non è affiliato a Sodikart.',
  tappeMax: 20,
  promemoria: { pubblicaGiorniPrima: 3, risultatiGiorniDopo: 10 },
  spunte: [
    ['partner', 'La pista è partner o organizzatore approvato SWS'],
    ['kart_sodi', 'Si usano solo kart SODI Rental'],
  ],
  sprint: {
    etichetta: 'Sprint',
    tipo: 'rental',                       // gara individuale con i kart del circuito
    etaMin: 15,                           // Junior Cup 7-14: opzione futura
    garaMinMin: 10, garaMinIndoor: 8,     // minuti di gara (escluse libere e qualifiche)
    pilotiMin: 6,                         // piloti con account SWS; gli altri sono «ghost»
    risultatiGiornoMax: 3,                // risultati per pilota al giorno che contano per la classifica SWS
    proposta: { libere: 8, qualifica: 8, finale: 15, indoor: false },
  },
  endurance: {
    etichetta: 'Endurance',
    tipo: 'squadre',
    squadraMin: 2, squadraMax: 10, squadreMin: 6,
    garaMinMin: 60,                       // una gara non divisibile
    gareGiornoMax: 1,                     // una sola gara al giorno per squadra
    proposta: { durata: 120, cambioMin: 20, cambioMax: 30, guidaMin: 20 },
    ghost: { primo: 0.90, ogniAltro: 0.05 },   // la squadra prende il 90% con un ghost, poi il 5% in meno per ogni ghost in più
    // bonus durata dei punti SWS: [da minuti, a minuti (escluso), punti]. Fonte: decisione dell'11/12 («2-3 ore = +10»); le altre fasce si aggiungono qui.
    bonusDurata: [[120, 180, 10]],
  },
  // punti stimati: vincitore 1.000 più il numero dei partecipanti, ultimo il numero dei partecipanti; in mezzo, in proporzione
  punti: { vincitore: 1000 },
};

const num = (x) => (x === '' || x == null ? NaN : Number(String(x).replace(',', '.')));

/** Valori proposti di una tappa nuova. */
export function propostaTappa(categoria) {
  const c = SWS[categoria];
  return categoria === 'endurance' ? { ...c.proposta } : { ...c.proposta };
}

/** Programma leggibile della tappa dai valori SWS (va nel campo «programma» della gara). */
export function programma(categoria, v, inizio) {
  const [h, m] = String(inizio || '09:00').split(':').map(Number);
  let t = h * 60 + m; const ora = () => String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  const out = [];
  if (categoria === 'endurance') {
    out.push([ora(), 'Partenza · ' + v.durata + ' minuti, cambio pilota ogni ' + v.cambioMin + '-' + v.cambioMax + ' minuti, almeno ' + v.guidaMin + ' minuti di guida a pilota']);
    t += Number(v.durata) || 0; out.push([ora(), 'Bandiera a scacchi']);
    return out;
  }
  for (const [k, et] of [['libere', 'Prove libere'], ['qualifica', 'Qualifica'], ['finale', 'Finale']]) if (Number(v[k]) > 0) { out.push([ora(), et + ' · ' + v[k] + ' minuti']); t += Number(v[k]) + 5; }
  return out;
}

/**
 * Controlli SWS di una tappa. Ritorna gli avvisi (vuoto = valida). Ogni campo si può cambiare:
 * se esce dai limiti la tappa resta salvabile ma «non sarà valida per la classifica SWS».
 * t = { sws: {...valori}, posti, squadra_min, squadra_max }, camp = { spunte }, iscritti facoltativo (per piloti/squadre presenti)
 */
export function verificaTappa(categoria, t, spunte = {}, iscritti = null) {
  const c = SWS[categoria], v = t.sws || {}, a = [];
  if (!c) return ['Categoria SWS non scelta'];
  for (const [k, et] of SWS.spunte) if (!spunte[k]) a.push('Manca la spunta «' + et + '»');
  if (categoria === 'sprint') {
    const min = v.indoor ? c.garaMinIndoor : c.garaMinMin;
    if (!(num(v.finale) >= min)) a.push('La gara deve durare almeno ' + min + ' minuti' + (v.indoor ? ' (pista indoor)' : '') + ', escluse prove libere e qualifiche');
    if (t.posti != null && t.posti !== '' && num(t.posti) < c.pilotiMin) a.push('Servono almeno ' + c.pilotiMin + ' posti: minimo ' + c.pilotiMin + ' piloti con account SWS');
    if (iscritti) { const conto = iscritti.filter(i => !(i.sws && i.sws.ghost)).length; if (conto < c.pilotiMin) a.push('Piloti con account SWS: ' + conto + ' su ' + c.pilotiMin + ' minimi (gli altri sono ghost)'); }
  } else {
    if (!(num(v.durata) >= c.garaMinMin)) a.push('La gara deve durare almeno ' + c.garaMinMin + ' minuti, senza interruzioni');
    if (num(t.squadra_min) < c.squadraMin || num(t.squadra_max) > c.squadraMax || num(t.squadra_min) > num(t.squadra_max)) a.push('Ogni squadra va da ' + c.squadraMin + ' a ' + c.squadraMax + ' piloti');
    if (t.posti != null && t.posti !== '' && num(t.posti) < c.squadreMin) a.push('Minimo ' + c.squadreMin + ' squadre');
    if (iscritti && iscritti.length < c.squadreMin) a.push('Minimo ' + c.squadreMin + ' squadre: ne sono iscritte ' + iscritti.length);
    if (num(v.cambioMin) > num(v.cambioMax)) a.push('Il cambio pilota: il minimo non può superare il massimo');
    if (!(num(v.guidaMin) > 0)) a.push('Indica la durata minima di guida per pilota');
  }
  return a;
}
export const AVVISO_NON_VALIDA = 'Questa tappa non sarà valida per la classifica SWS';

/** Punti SWS stimati (solo informativi): vincitore 1000 + N, ultimo N, in mezzo in proporzione. Endurance: ghost e bonus durata. */
export function puntiStimati(categoria, posizione, partecipanti, { ghost = 0, durata = 0 } = {}) {
  const n = Number(partecipanti), p = Number(posizione);
  if (!(n >= 1 && p >= 1 && p <= n)) return null;
  let pt = n === 1 ? SWS.punti.vincitore + n : n + SWS.punti.vincitore * (n - p) / (n - 1);
  if (categoria === 'endurance') {
    const g = SWS.endurance.ghost; if (ghost > 0) pt *= Math.max(0, g.primo - g.ogniAltro * (ghost - 1));
    const b = SWS.endurance.bonusDurata.find(([da, a]) => durata >= da && durata < a); if (b) pt += b[2];
  }
  return Math.round(pt);
}

/** Promemoria della tappa: pubblicare su sodiwseries.com entro 3 giorni prima, caricare i risultati entro 10 giorni. */
export function promemoria(t, oggi) {
  const g = t.giorno, sws = t.sws || {}, d = (x, n) => { const z = new Date(x + 'T12:00:00Z'); z.setUTCDate(z.getUTCDate() + n); return z.toISOString().slice(0, 10); };
  const out = [], it = (x) => x.split('-').reverse().join('/');
  const entroPub = d(g, -SWS.promemoria.pubblicaGiorniPrima), entroRis = d(g, SWS.promemoria.risultatiGiorniDopo);
  if (!sws.pubblicata_il) out.push({ k: 'pubblicata_il', testo: 'Pubblica la gara su sodiwseries.com entro il ' + it(entroPub), entro: entroPub, scaduto: oggi > entroPub, attivo: true });
  if (!sws.risultati_il && oggi >= g) out.push({ k: 'risultati_il', testo: 'Carica i risultati su sodiwseries.com entro il ' + it(entroRis), entro: entroRis, scaduto: oggi > entroRis, attivo: true });
  return out.filter(x => x.attivo);
}

/** Risultati della tappa per l'esportazione: posizione, nome, cognome, soprannome (o nome completo della squadra), esito, ghost, punti stimati. */
export function righeRisultati(categoria, t, iscritti) {
  const presenti = iscritti.filter(i => i.stato === 'presente');
  const n = presenti.length;
  const ordinati = [...presenti].sort((a, b) => (a.esito === 'dsq') - (b.esito === 'dsq') || (a.esito === 'dnf') - (b.esito === 'dnf') || (a.posizione || 999) - (b.posizione || 999));
  return ordinati.map(i => {
    const ghost = categoria === 'endurance' ? (i.sws && Number(i.sws.ghost_n)) || 0 : 0;
    const [nome, ...cogn] = String(i.piloti[0] || '').trim().split(/\s+/);
    const esito = i.esito === 'dnf' ? 'DNF' : i.esito === 'dsq' ? 'DSQ' : i.posizione ? String(i.posizione) : '—';
    return { posizione: i.esito === 'dnf' || i.esito === 'dsq' ? null : i.posizione || null, esito, squadra: i.squadra || '', piloti: i.piloti, nome: nome || '', cognome: cogn.join(' '),
      soprannome: (i.sws && i.sws.soprannome) || '', ghost: !!(i.sws && i.sws.ghost), ghostN: ghost,
      punti: (!i.esito || i.esito === 'classificato') && i.posizione ? puntiStimati(categoria, i.posizione, n, { ghost, durata: Number((t.sws || {}).durata) || 0 }) : null };
  });
}

/** CSV dei risultati (separatore «;», UTF-8 con BOM per Excel). Le colonne vanno confrontate con il modello di caricamento di sodiwseries.com. */
export function csv(categoria, t, righe) {
  const q = (x) => { const s = String(x ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const testa = categoria === 'endurance' ? ['data', 'gara', 'posizione', 'esito', 'squadra', 'piloti', 'ghost'] : ['data', 'gara', 'posizione', 'esito', 'nome', 'cognome', 'soprannome', 'ghost'];
  const corpo = righe.map(r => (categoria === 'endurance' ? [t.giorno, t.titolo, r.posizione ?? '', r.esito === 'DNF' || r.esito === 'DSQ' ? r.esito : '', r.squadra, r.piloti.join(' / '), r.ghostN]
    : [t.giorno, t.titolo, r.posizione ?? '', r.esito === 'DNF' || r.esito === 'DSQ' ? r.esito : '', r.nome, r.cognome, r.soprannome, r.ghost ? 'sì' : 'no']).map(q).join(';'));
  return '﻿' + [testa.join(';'), ...corpo].join('\r\n') + '\r\n';
}

/** Controlli sui risultati del giorno: al massimo 3 risultati SWS per pilota (Sprint), una gara per squadra (Endurance). */
export function controlliGiorno(categoria, tappeDelGiorno) {
  const conta = new Map(), lim = categoria === 'endurance' ? SWS.endurance.gareGiornoMax : SWS.sprint.risultatiGiornoMax, out = [];
  for (const { iscritti } of tappeDelGiorno) for (const i of iscritti.filter(x => x.stato === 'presente')) {
    const k = categoria === 'endurance' ? (i.squadra || '').toLowerCase() : (i.codice_pilota || i.piloti[0] || '').toLowerCase(); if (!k) continue;
    conta.set(k, (conta.get(k) || 0) + 1);
  }
  for (const [k, n] of conta) if (n > lim) out.push((categoria === 'endurance' ? 'La squadra «' + k + '» ha ' + n + ' gare oggi: per SWS ne conta una' : k + ' ha ' + n + ' risultati oggi: per SWS ne contano al massimo ' + lim));
  return out;
}
