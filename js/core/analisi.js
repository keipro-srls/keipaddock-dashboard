// PISTA-01 · analisi della sessione (Salvo, 08/12/2026 18:57): per ogni pilota, a fine turno o Mini GP, cosa ha fatto bene,
// cosa no, cosa migliorare. Solo dai giri che la pista ha ricevuto dal telefono: ogni frase nasce da un numero vero, niente
// promesse di decimi. Il dettaglio curva per curva resta nell'app del pilota (Salvo 18:59: «controlla meglio nella tua applicazione»).

const PERSO = 2000;      // un giro oltre 2 s dal migliore è un giro perso (traffico, errore, bandiera)
const VICINO = 500;      // entro mezzo secondo dal migliore: giro buono

export function tempo(ms) {
  if (ms == null) return '—';
  const m = Math.floor(ms / 60000), s = (ms % 60000) / 1000;
  return (m ? m + ':' + s.toFixed(3).padStart(6, '0') : s.toFixed(3)).replace('.', ',');
}
export const delta = (ms) => (ms / 1000).toFixed(3).replace('.', ',') + ' s';
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;

/**
 * giri: tempi in ms nell'ordine in cui sono stati fatti. o: { tipo: 'turno'|'minigp', bestGruppo, pos, quanti }.
 * Il primo giro (uscita dai box o partenza da fermo) non entra nei conti quando ce ne sono almeno 3.
 */
export function analizza(giri, o = {}) {
  const tutti = (giri || []).map(Number).filter(x => x > 0);
  const salta = tutti.length >= 3 ? 1 : 0;
  const conti = tutti.slice(salta).map((t, i) => ({ t, n: i + 1 + salta }));
  const r = { giri: tutti.length, best: null, giroBest: null, media: null, bene: [], male: [], migliora: [], poco: false };
  if (tutti.length < 3) {
    r.poco = true;
    if (tutti.length) { r.best = Math.min(...tutti); r.giroBest = tutti.indexOf(r.best) + 1; }
    r.migliora.push('Troppo pochi giri per un’analisi vera: ne servono almeno 3 completi. Al prossimo turno resta in pista fino alla bandiera.');
    return r;
  }
  const best = Math.min(...conti.map(x => x.t)), giroBest = conti.find(x => x.t === best).n;
  const persi = conti.filter(x => x.t > best + PERSO), puliti = conti.filter(x => x.t <= best + PERSO);
  const buoni = puliti.filter(x => x.t <= best + VICINO).length;
  const mediaPuliti = media(puliti.map(x => x.t));
  Object.assign(r, { best, giroBest, media: Math.round(mediaPuliti), persi: persi.length, buoni });

  // cosa hai fatto bene
  r.bene.push('Giro migliore ' + tempo(best) + ' al giro ' + giroBest + '.');
  if (o.quanti > 1 && o.pos === 1) r.bene.push(o.tipo === 'minigp' ? 'Hai vinto il Mini GP.' : 'Sei stato il più veloce del turno.');
  if (buoni >= 3) r.bene.push(buoni + ' giri entro mezzo secondo dal tuo migliore: il ritmo c’è.');
  const meta = Math.floor(puliti.length / 2);
  if (meta >= 2) {
    const prima = Math.min(...puliti.slice(0, meta).map(x => x.t)), dopo = Math.min(...puliti.slice(meta).map(x => x.t));
    if (dopo < prima - 100) r.bene.push('Sei cresciuto giro dopo giro: nella seconda parte hai trovato ' + delta(prima - dopo) + ' sul tuo migliore.');
    const ultimi = puliti.slice(-3).map(x => x.t), primi = puliti.slice(0, -3).map(x => x.t);
    if (primi.length >= 2 && media(ultimi) > media(primi) + 300) r.male.push('Negli ultimi giri sei calato: ' + delta(media(ultimi) - media(primi)) + ' a giro rispetto a prima.');
  }

  // cosa non è andato
  if (persi.length) r.male.unshift(persi.length + (persi.length === 1 ? ' giro perso' : ' giri persi') + ' (giro ' + persi.map(x => x.n).join(', ') + '): oltre 2 secondi sopra il tuo migliore. Traffico, errore o bandiera.');
  if (mediaPuliti - best > VICINO) r.male.push('Nei giri puliti perdi in media ' + delta(mediaPuliti - best) + ' rispetto al tuo migliore: il giro veloce ce l’hai, devi ripeterlo.');
  if (!r.male.length) r.male.push('Niente da segnalare: turno pulito, senza giri persi.');

  // cosa puoi migliorare
  if (o.quanti > 1 && o.bestGruppo && best > o.bestGruppo) r.migliora.push('Dal più veloce ' + (o.tipo === 'minigp' ? 'del Mini GP' : 'del turno') + ' ti separano ' + delta(best - o.bestGruppo) + ' sul giro migliore.');
  r.migliora.push(buoni >= 3
    ? 'Prossimo turno: parti dal tuo ' + tempo(best) + ' e cerca di abbassarlo, senza perdere la costanza.'
    : 'Prossimo turno: obiettivo 3 giri di fila entro mezzo secondo dal tuo ' + tempo(best) + '.');
  r.migliora.push('Vuoi vedere dove perdi, curva per curva? Controlla meglio nella tua app KartLab, in Analisi › Confronta.');
  return r;
}
