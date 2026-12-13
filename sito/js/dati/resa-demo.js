// PADDOCK-RESA-01 · dati dimostrativi: pass 24 ore e abbonamenti arrivati dai QR delle piste della demo.
// Cifre inventate e sempre uguali (generatore con seme fisso). Nessun pilota: solo istante, tipo e importo.
const PISTE = { p01: { seme: 11, pct: [{ dal: '2026-01-01', pct: 15 }] }, p02: { seme: 23, pct: [{ dal: '2026-01-01', pct: 10 }] },
  p13: { seme: 37, pct: [{ dal: '2026-06-01', pct: 12 }] }, p14: { seme: 41, pct: [] } };   // Pergusa: percentuale «da impostare»
const PREZZI = { rental: [[990, 1], [2970, 3], [4950, 6], [9900, 12]], privato: [[1490, 1], [3990, 3], [14900, 12]] };

function rnd(seme) { let s = seme >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const ddmm = (d) => d.toISOString().slice(0, 10);

function movimenti(seme, oggi) {
  const r = rnd(seme), out = [], fine = new Date(oggi + 'T00:00:00Z');
  for (let d = new Date(Date.UTC(+oggi.slice(0, 4), 0, 1)); d <= fine; d = new Date(d.getTime() + 86400000)) {
    const g = ddmm(d), festivo = [0, 6].includes(d.getUTCDay()), estate = d.getUTCMonth() >= 4 && d.getUTCMonth() <= 9;
    const ora = () => String(9 + Math.floor(r() * 9)).padStart(2, '0') + ':' + String(Math.floor(r() * 60)).padStart(2, '0');
    const nPass = Math.floor(r() * (festivo ? 6 : 2) * (estate ? 1.6 : 0.8));
    for (let i = 0; i < nPass; i++) out.push({ tipo: 'pass', istante: g + 'T' + ora(), importo_cent: 490, mensile_cent: null, fine: null });
    for (const tipo of ['rental', 'privato']) {
      if (r() < (tipo === 'rental' ? 0.09 : 0.05) * (festivo ? 2 : 1)) {
        const [p, mesi] = PREZZI[tipo][Math.floor(r() * PREZZI[tipo].length)];
        const chiuso = r() < 0.2 ? ddmm(new Date(d.getTime() + mesi * 30 * 86400000)) : null;
        out.push({ tipo, istante: g + 'T' + ora(), importo_cent: p, mensile_cent: p / mesi, fine: chiuso && chiuso < oggi ? chiuso + 'T00:00' : null });
      }
    }
  }
  // oggi qualcosa c'è sempre, prima dell'ora della demo
  out.push({ tipo: 'pass', istante: oggi + 'T08:12', importo_cent: 490, mensile_cent: null, fine: null },
    { tipo: 'rental', istante: oggi + 'T08:47', importo_cent: 990, mensile_cent: 990, fine: null });
  return out;
}

export function resaDemo(oggi) {
  const piste = {};
  for (const [pid, p] of Object.entries(PISTE)) piste[pid] = { mov: movimenti(p.seme, oggi), condizioni: p.pct.slice() };
  return { piste, senzaPista: movimenti(97, oggi).filter(m => m.tipo !== 'pass') };   // arrivati da sito o portale: tutto a KeiPRO
}
