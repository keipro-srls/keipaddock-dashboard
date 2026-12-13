// KPD-ACI-01 · «Formato basato sul RDSK ACI 2026» — UNICO punto da aggiornare quando ACI pubblica nuove versioni.
// KeiPaddock è uno strumento per l'organizzatore, non un organizzatore ACI: nessun logo ACI Sport, il regolamento va approvato da ACI.
// Fonti lette (caricate da Salvo l'11/12/2026): RDSK Norme Generali 2026 v14, RDSK Tecnico 2026 v12, Campionato Italiano ACI Karting KZN 2026 v5.
// Dove una regola viene dalla decisione di Salvo e non da quei PDF, la chiave «fonte» lo dice. Funzioni pure: Manager, RPG e prove.

export const ACI = {
  versione: 'aci_2026',
  nome: 'Formato basato sul RDSK ACI 2026',
  nota: 'Formato basato sul RDSK ACI 2026. KeiPaddock è uno strumento per l’organizzatore, non un organizzatore ACI: il regolamento particolare va approvato da ACI Sport.',
  riferimenti: ['RDSK Norme Generali 2026 v14', 'RDSK Tecnico 2026 v12', 'Campionato Italiano ACI Karting KZN 2026 v5', 'Campionato Italiano ACI Karting 2026 v7 (citato, non caricato)'],
  tappeMax: 20,
  // NG art. 1 e 1.1
  manifestazioni: {
    agonistica: { etichetta: 'Agonistica', sotto: 'gara nazionale, serie, trofeo di marca · licenze ACI da conduttore' },
    ridotto: { etichetta: 'Ridotto contenuto agonistico', sotto: 'Rental (kart da noleggio CE max 15 CV) o Easy Race · licenza Promo Karting o K Giornaliera' },
  },
  formati: {
    sprint: { etichetta: 'Sprint', sotto: 'massimo 30 minuti, un solo pilota per kart', maxMin: 30 },
    endurance: { etichetta: 'Endurance', sotto: 'da 30 minuti a 24 ore, cambio pilota ammesso', minMin: 30, maxMin: 24 * 60 },
  },
  // RDSK Tecnico v12, tabella delle masse; licenze: NG tabella licenze + decisione di Salvo. massa null = da regolamento della serie o del trofeo di marca.
  classi: [
    { k: 'mini-u10', nome: 'Mini Gr.3 U10', massa: 110, licenza: 'Nazionale Mini', mini: true, dist: 'mini' },
    { k: 'mini', nome: 'Mini Gr.3', massa: 110, licenza: 'Nazionale Mini', mini: true, dist: 'mini' },
    { k: 'oknj', nome: 'OK-NJ', massa: 145, licenza: 'Nazionale G', dist: 'oknj' },
    { k: 'okn', nome: 'OK-N', massa: 150, licenza: 'Nazionale F/E', dist: 'okn' },
    { k: 'okn-master', nome: 'OK-N Master', massa: 160, licenza: 'Nazionale F/E', dist: 'okn' },
    { k: 'kz2', nome: 'KZ2', massa: 175, licenza: 'Nazionale E', dist: 'kz2' },
    { k: 'kzn-under', nome: 'KZN Under', massa: 178, licenza: 'Nazionale E', dist: 'kzn' },
    { k: 'kzn-over', nome: 'KZN Over', massa: 180, licenza: 'Nazionale E', dist: 'kzn' },
    { k: 'kzn-rookie', nome: 'KZN Rookie', massa: 180, licenza: 'Nazionale E', dist: 'kzn' },
    { k: 'legend-100', nome: 'Legend 100', massa: 150, licenza: 'Nazionale E', dist: 'okn' },
    { k: 'legend-125-aria', nome: 'Legend 125 aria', massa: 160, licenza: 'Nazionale E', dist: 'kz2' },
    { k: 'legend-125-acqua', nome: 'Legend 125 acqua', massa: 170, licenza: 'Nazionale E', dist: 'kz2' },
    { k: 'x30', nome: 'X30', massa: null, licenza: 'Nazionale F/E', dist: 'okn' },
    { k: 'rotax', nome: 'Rotax', massa: null, licenza: 'Nazionale F/E', dist: 'okn' },
    { k: 'rok', nome: 'ROK', massa: null, licenza: 'Nazionale F/E', dist: 'okn' },
    { k: 'easy-kart', nome: 'Easy Kart', massa: null, licenza: 'Nazionale F/E', dist: 'okn' },
    { k: 'rental', nome: 'Rental', massa: null, licenza: 'Promo Karting o K Giornaliera', ridotto: true },
    { k: 'easy-race-1', nome: 'Easy Race Gruppo 1', massa: null, licenza: 'Easy Race o K Giornaliera', ridotto: true },
    { k: 'easy-race-2', nome: 'Easy Race Gruppo 2', massa: null, licenza: 'Easy Race o K Giornaliera', ridotto: true },
    { k: 'easy-race-3', nome: 'Easy Race Gruppo 3', massa: null, licenza: 'Easy Race o K Giornaliera', ridotto: true },
  ],
  // Distanze proposte in km: manche, prefinale, finale. KZ2/OK-N/OK-NJ/Mini dalla decisione di Salvo (Campionato Italiano v7, non caricato);
  // KZN dal Campionato Italiano KZN 2026 v5 artt. 12-14 (distanze massime 16/18/20 km, diverse dalla tabella di Salvo: 18/20/22).
  distanze: {
    kz2: { manche: 18, prefinale: 20, finale: 22, fonte: 'decisione di Salvo (CI v7)' },
    kzn: { manche: 16, prefinale: 18, finale: 20, fonte: 'CI KZN 2026 v5 artt. 12-14' },
    okn: { manche: 15, prefinale: 20, finale: 22, fonte: 'decisione di Salvo (CI v7)' },
    oknj: { manche: 15, prefinale: 20, finale: 20, fonte: 'decisione di Salvo (CI v7)' },
    mini: { manche: 12, prefinale: 12, finale: 12, fonte: 'decisione di Salvo (CI v7)' },
  },
  qualifiche: { minuti: 6, maxMinutiNG: 10, giriMin: 3, maxKartTurno: 36,
    fonte: '6 minuti e 36 kart: CI KZN v5 art. 11; massimo 10 minuti: NG art. 15.3; 3 giri cronometrati: decisione di Salvo, non trovata nei PDF caricati' },
  costituzione: { min: 6, minAbbinata: 3, ridotto: 0.5 },        // NG art. 11
  recuperiPosti: 6,                                              // NG art. 15.4: finale = capienza − 6 + i primi 6 dei recuperi
  puntiDistanzaMin: 0.5,                                         // NG art. 25.3 e 26: classificati con almeno il 50% dei giri del primo
  // Tabella punti del Campionato Italiano art. 15: nel PDF è un'immagine e non è stata letta. Provvisoria, va trascritta e confrontata.
  punti: { tabella: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1], daVerificare: true },
  scartiPredefiniti: 2,                                          // classifica: migliori N = tutte meno 2
  gomme: { slick: 8, rain: 8, testo: 'Massimo 8 slick e 8 rain a evento, punzonate (4 anteriori + 4 posteriori per tipo)' },
  tassaSerie: 500,                                               // NG art. 1.1
  endurance: { squadraMin: 2, squadraMax: 4, proposta: { durata: 120, cambioMin: 20, cambioMax: 40, guidaMin: 30 } },
};

const num = (x) => (x === '' || x == null ? NaN : Number(String(x).replace(',', '.')));
export const classe = (k) => ACI.classi.find(c => c.k === k || c.nome === k) || null;
export const classiPer = (manif) => ACI.classi.filter(c => (manif === 'ridotto') === !!c.ridotto);
const dd = (x, n) => { const z = new Date(x + 'T12:00:00Z'); z.setUTCDate(z.getUTCDate() + n); return z.toISOString().slice(0, 10); };
const it = (x) => (x ? x.split('-').reverse().join('/') : '—');

/** Giri da una distanza in km sulla pista: si arrotonda per difetto (le distanze del regolamento sono massime). */
export function giri(km, lunghezzaM) {
  const k = num(km), l = num(lunghezzaM);
  return k > 0 && l > 0 ? Math.max(1, Math.floor(k * 1000 / l)) : null;
}

/** Valori proposti per una tappa. */
export function propostaTappa(manif, formato, classi) {
  if (formato === 'endurance' || manif === 'ridotto') return { ...ACI.endurance.proposta, kart_forniti: manif === 'ridotto', gomme_limite: false, giorni: 1 };
  const dist = {};
  for (const k of classi) { const c = classe(k), d = c && c.dist && ACI.distanze[c.dist]; if (d) dist[k] = { manche: d.manche, prefinale: d.prefinale, finale: d.finale }; }
  return { qualifica: ACI.qualifiche.minuti, giriQualifica: ACI.qualifiche.giriMin, maxKart: ACI.qualifiche.maxKartTurno, manche: 2, recuperi: true, distanze: dist, gomme_limite: true, giorni: 1 };
}

/** Chiusura delle iscrizioni (NG art. 7.4): 1 giorno → 08:00 del giorno di gara; 2 giorni → 08:00 del sabato (il giorno prima). */
export function chiusuraIscrizioni(giorno, giorni) {
  if (!giorno) return null;
  return { giorno: Number(giorni) === 2 ? dd(giorno, -1) : giorno, ora: '08:00' };
}

/** Distanze di ogni classe in km e in giri. */
export function distanzeInGiri(v, lunghezzaM) {
  return Object.entries(v.distanze || {}).map(([k, d]) => ({ k, nome: (classe(k) || { nome: k }).nome,
    manche: { km: d.manche, giri: giri(d.manche, lunghezzaM) }, prefinale: { km: d.prefinale, giri: giri(d.prefinale, lunghezzaM) }, finale: { km: d.finale, giri: giri(d.finale, lunghezzaM) } }));
}

/** Programma della giornata (Sprint agonistica): libere non ufficiali, libere ufficiali, qualifiche, eventuali batterie e recuperi, Prefinale, Finale. */
export function programma(manif, formato, v, classi, inizio, { batterie = false } = {}) {
  const [h, m] = String(inizio || '08:00').split(':').map(Number);
  let t = h * 60 + m; const ora = () => String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  const nomi = classi.map(k => (classe(k) || { nome: k }).nome), out = [], passo = (voce, min) => { out.push([ora(), voce]); t += min; };
  if (formato === 'endurance' || manif === 'ridotto') {
    passo('Verifiche sportive e tecniche', 60); passo('Briefing obbligatorio', 20); passo('Prove libere', 20); passo('Qualifiche cronometrate', 15);
    passo('Partenza · ' + (num(v.durata) || 0) + ' minuti, cambio pilota ogni ' + v.cambioMin + '-' + v.cambioMax + ' minuti, almeno ' + v.guidaMin + ' minuti di guida a pilota', num(v.durata) || 0);
    passo('Bandiera a scacchi · classifica per giri percorsi nel tempo stabilito', 15); passo('Premiazione', 0);
    return out;
  }
  passo('Verifiche sportive e tecniche', 90); passo('Prove libere non ufficiali', 30);
  for (const n of nomi) passo('Prove libere ufficiali · ' + n, 12);
  passo('Briefing obbligatorio', 20);
  for (const n of nomi) passo('Qualifiche cronometrate · ' + n + ' · ' + v.qualifica + ' minuti', (num(v.qualifica) || 6) + 6);
  if (batterie) { for (const n of nomi) passo('Batterie · ' + n, 20); if (v.recuperi) for (const n of nomi) passo('Recuperi · ' + n, 15); }
  for (let i = 1; i <= (num(v.manche) || 0); i++) for (const n of nomi) passo('Manche ' + i + ' · ' + n, 20);
  for (const n of nomi) passo('Prefinale · ' + n, 25);
  for (const n of nomi) passo('Finale · ' + n, 30);
  passo('Premiazione', 0);
  return out;
}

/** Costituzione della classe (NG art. 11). n = kart verificati (o iscritti, prima delle verifiche). */
export function costituzione(k, n) {
  const c = classe(k) || {}, C = ACI.costituzione;
  if (c.mini) return n >= C.min ? { stato: 'costituita', fattore: 1 } : { stato: 'mini-ridotta', fattore: C.ridotto, avviso: 'Classe Mini sempre costituita, ma sotto i 6 kart il punteggio è al 50%' };
  if (n >= C.min) return { stato: 'costituita', fattore: 1 };
  if (n >= C.minAbbinata) return { stato: 'abbinare', fattore: C.ridotto, avviso: 'classe non costituita: abbinare, punteggio al 50%' };
  return { stato: 'non-ammessa', fattore: 0, avviso: 'classe non costituita: abbinare a un’altra classe con la stessa partenza per arrivare almeno a 3 kart, punteggio al 50%; altrimenti non corre' };
}

/** Batterie (NG art. 15.4): servono se i verificati superano la capienza. Con i recuperi in Finale vanno capienza − 6 più i primi 6 dei recuperi. */
export function batterie(n, capienza, recuperi = true) {
  const c = num(capienza);
  if (!(c > 0)) return { servono: null, avviso: 'Manca la capienza della pista (dal certificato di omologazione): batterie e recuperi non calcolabili' };
  if (n <= c) return { servono: false, finale: n };
  return { servono: true, batterie: Math.max(2, Math.ceil(n / c)), finaleDirette: recuperi ? c - ACI.recuperiPosti : c, daRecuperi: recuperi ? ACI.recuperiPosti : 0, recuperi: recuperi ? (n - (c - ACI.recuperiPosti) > c ? 2 : 1) : 0 };
}

/**
 * Avvisi della bozza. t = { aci: valori, classi, lunghezza, capienza, giorno }; iscrittiPerClasse facoltativo { k: n }.
 * Gli avvisi non bloccano: il regolamento lo approva ACI.
 */
export function verificaTappa(manif, formato, t, iscrittiPerClasse = null) {
  const v = t.aci || {}, a = [], F = ACI.formati[formato];
  if (!t.classi || !t.classi.length) a.push('Scegli almeno una classe');
  if (formato === 'sprint' && manif === 'agonistica') {
    if (!(num(t.lunghezza) > 0)) a.push('Manca la lunghezza della pista: le distanze non si possono convertire in giri');
    if (num(v.qualifica) > ACI.qualifiche.maxMinutiNG) a.push('Le qualifiche durano al massimo ' + ACI.qualifiche.maxMinutiNG + ' minuti (NG art. 15.3)');
    if (num(v.maxKart) > ACI.qualifiche.maxKartTurno) a.push('In qualifica al massimo ' + ACI.qualifiche.maxKartTurno + ' kart per turno');
    for (const d of distanzeInGiri(v, t.lunghezza)) if (num(t.lunghezza) > 0 && d.finale.giri && t.minutiGiro) {
      const min = d.finale.giri * t.minutiGiro; if (min > F.maxMin) a.push(d.nome + ': la Finale supera i 30 minuti di una gara Sprint');
    }
  } else {
    if (formato === 'endurance' && !(num(v.durata) >= ACI.formati.endurance.minMin && num(v.durata) <= ACI.formati.endurance.maxMin)) a.push('Una gara Endurance dura da 30 minuti a 24 ore');
    if (formato === 'sprint' && num(v.durata) > ACI.formati.sprint.maxMin) a.push('Una gara Sprint dura al massimo 30 minuti');
    if (num(v.cambioMin) > num(v.cambioMax)) a.push('Il cambio pilota: il minimo non può superare il massimo');
  }
  if (iscrittiPerClasse) for (const k of t.classi || []) { const r = costituzione(k, iscrittiPerClasse[k] || 0); if (r.avviso) a.push((classe(k) || { nome: k }).nome + ': ' + r.avviso); }
  return a;
}

/** Promemoria dell'organizzatore (NG artt. 1.1 e 2). serie = campionato in più tappe. */
export function promemoria(serie) {
  const p = [['calendario', 'Iscrizione al Calendario Sportivo Nazionale ACI']];
  if (serie) p.push(['tassa', 'Tassa di istituzione della Serie: ' + ACI.tassaSerie + ' €']);
  p.push(['titolate', 'Nessuna sovrapposizione con le gare titolate ACI: almeno una settimana di distanza nella stessa zona o in quelle confinanti']);
  p.push(['ufficiali', 'Ufficiali di gara, cronometraggio e servizio medico']);
  return p.map(([k, testo]) => ({ k, testo }));
}

/** Penalità di una manche (0 al primo, 2 al secondo, 3 al terzo, poi +1). Non partito = partecipanti + 1; squalificato = partecipanti + 2. */
export function penalita(pos, partecipanti, esito = null) {
  if (esito === 'dns') return partecipanti + 1;
  if (esito === 'dsq') return partecipanti + 2;
  return pos === 1 ? 0 : pos;
}

/** Punti di una gara: solo ai classificati con almeno il 50% dei giri del primo; classe non costituita al 50%. */
export function puntiGara(pos, giriFatti, giriPrimo, fattore = 1, tabella = ACI.punti.tabella) {
  if (!(pos >= 1) || !(giriPrimo > 0) || giriFatti < giriPrimo * ACI.puntiDistanzaMin) return 0;
  return (tabella[pos - 1] || 0) * fattore;
}

/** Classifica di campionato: somma dei migliori N risultati per pilota. risultati = [{ pilota, punti }], N = migliori da contare. */
export function classificaCampionato(risultati, prove, scarti = ACI.scartiPredefiniti) {
  const n = Math.max(1, prove - scarti), per = {};
  for (const r of risultati) (per[r.pilota] = per[r.pilota] || []).push(r.punti);
  return Object.entries(per).map(([pilota, pp]) => { const s = [...pp].sort((a, b) => b - a); return { pilota, punti: s.slice(0, n).reduce((x, y) => x + y, 0), contati: Math.min(n, s.length), prove: s.length }; })
    .sort((a, b) => b.punti - a.punti || a.pilota.localeCompare(b.pilota));
}

/** Righe dei risultati per l'esportazione. iscritti con { categoria, piloti, aci: { qualifica, manche:[...], prefinale, finale, giri } }. */
export function righeRisultati(iscritti) {
  return iscritti.filter(i => i.stato === 'presente').map(i => {
    const [nome, ...cogn] = String(i.piloti[0] || '').split(' '), r = i.aci || {};
    return { classe: (classe(i.categoria) || { nome: i.categoria || '—' }).nome, numero: r.numero || '', nome, cognome: cogn.join(' '), squadra: i.squadra || '', licenza: i.licenza || '',
      qualifica: r.qualifica || '', manche: (r.manche || []).join(' / '), prefinale: r.prefinale || '', finale: i.esito === 'dsq' ? 'DSQ' : i.esito === 'dnf' ? 'NC' : (i.posizione || r.finale || ''), giri: r.giri || '' };
  });
}
export function csv(righe) {
  const testa = ['classe', 'numero', 'nome', 'cognome', 'squadra', 'licenza', 'qualifica', 'manche', 'prefinale', 'finale', 'giri'];
  const q = (x) => { const s = String(x ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + [testa.join(';'), ...righe.map(r => testa.map(k => q(r[k])).join(';'))].join('\r\n');
}

/** Contenuto della bozza di Regolamento Particolare di Gara: sezioni [titolo, righe]. */
export function rpg({ titolo, organizzatore, circuito, giorno, giorni, inizio, manif, formato, classi, v, lunghezza, capienza, quota, premi, serie, tappe }) {
  const ch = chiusuraIscrizioni(giorno, giorni), S = [];
  S.push(['1 · Organizzazione', [organizzatore + ' organizza «' + titolo + '», ' + ACI.manifestazioni[manif].etichetta.toLowerCase() + ', formato ' + ACI.formati[formato].etichetta + '.',
    'Circuito: ' + circuito + (lunghezza ? ' · lunghezza ' + lunghezza + ' m' : '') + (capienza ? ' · capienza ' + capienza + ' kart' : ' · capienza: dal certificato di omologazione'),
    'Data: ' + it(giorno) + (Number(giorni) === 2 ? ' (gara su 2 giorni, dal ' + it(dd(giorno, -1)) + ')' : '') + (serie ? ' · prova di una Serie di ' + tappe + ' gare' : ''),
    'La manifestazione si svolge secondo il RSN, il RDSK 2026 (Norme Generali v14 e Tecnico v12) e il presente regolamento.']]);
  S.push(['2 · Programma orario', programma(manif, formato, v, classi, inizio, { batterie: false }).map(([o, x]) => o + '  ' + x)]);
  S.push(['3 · Classi ammesse', classi.map(k => { const c = classe(k) || { nome: k }; return c.nome + ' · massa minima ' + (c.massa ? c.massa + ' kg' : 'da regolamento di marca') + ' · licenza ' + c.licenza; })]);
  if (formato === 'sprint' && manif === 'agonistica') {
    S.push(['4 · Distanze', distanzeInGiri(v, lunghezza).map(d => d.nome + ' · manche ' + d.manche.km + ' km (' + (d.manche.giri ?? '—') + ' giri) · Prefinale ' + d.prefinale.km + ' km (' + (d.prefinale.giri ?? '—') + ' giri) · Finale ' + d.finale.km + ' km (' + (d.finale.giri ?? '—') + ' giri)')]);
    S.push(['5 · Qualifiche, batterie e manche', ['Qualifiche cronometrate di ' + v.qualifica + ' minuti, minimo ' + v.giriQualifica + ' giri cronometrati (giro di uscita, ' + v.giriQualifica + ' giri, giro di rientro), massimo ' + v.maxKart + ' kart per turno. Chi ha meno di ' + v.giriQualifica + ' giri perde il miglior tempo.',
      'Batterie solo se i verificati superano la capienza della pista' + (v.recuperi ? '; con i recuperi vanno in Finale i migliori in numero pari alla capienza meno 6, più i primi 6 dei recuperi.' : '.'),
      v.manche > 0 ? v.manche + ' manche di qualificazione. Penalità: 0 al primo, 2 al secondo, 3 al terzo, poi +1 a posizione; non partito: partecipanti + 1; squalificato: partecipanti + 2.' : 'Nessuna manche: griglia della Prefinale dai tempi di qualifica.',
      'Prefinale e Finale: vince chi copre i giri previsti nel minor tempo; sono classificati i conduttori con almeno il 50% dei giri del primo.']]);
  } else {
    S.push(['4 · Gara', ['Durata ' + v.durata + ' minuti' + (formato === 'endurance' ? ', squadre di ' + ACI.endurance.squadraMin + '-' + ACI.endurance.squadraMax + ' piloti, cambio pilota ogni ' + v.cambioMin + '-' + v.cambioMax + ' minuti, almeno ' + v.guidaMin + ' minuti di guida a pilota' : '') + '.',
      'Classifica per giri percorsi nel tempo stabilito; sono classificati i conduttori con almeno il 50% dei giri del primo.',
      v.kart_forniti ? 'Kart forniti dall’organizzatore (kart da noleggio certificati CE, massimo 15 CV), assegnati per sorteggio.' : 'Kart dei concorrenti, conformi al RDSK Tecnico 2026.']]);
  }
  S.push(['6 · Costituzione delle classi', ['Una classe è costituita con almeno 6 kart verificati. Da 3 a 5 kart corre solo se abbinata a un’altra classe con la stessa partenza, con punteggio al 50%. Mini Gr.3 sempre costituita, ma sotto i 6 kart il punteggio è al 50%.']]);
  S.push(['7 · Iscrizioni', ['Chiusura: entro le ' + (ch ? ch.ora + ' del ' + it(ch.giorno) : '08:00 del giorno di gara') + '.' + (quota ? ' Quota: ' + quota + ' €.' : ''),
    'Ogni conduttore dichiara all’iscrizione il grado di licenza richiesto dalla sua classe.']]);
  if (v.gomme_limite) S.push(['8 · Pneumatici', [ACI.gomme.testo + '.']]);
  S.push(['9 · Punteggi e premi', ['Punti solo a chi ha percorso almeno il 50% della distanza. Tabella punti: ' + (v.punti || ACI.punti.tabella).join(', ') + (ACI.punti.daVerificare ? ' (PROVVISORIA: da trascrivere dall’art. 15 del Campionato Italiano e confrontare con l’originale).' : '.'),
    serie ? 'Classifica di campionato: somma dei migliori ' + Math.max(1, tappe - (v.scarti ?? ACI.scartiPredefiniti)) + ' risultati su ' + tappe + '.' : 'Gara singola: nessuna classifica di campionato.',
    premi ? 'Premi: ' + premi : 'Premi d’onore ai primi tre di ogni classe.']]);
  S.push(['10 · Adempimenti dell’organizzatore', promemoria(serie).map(p => p.testo)]);
  return S;
}
