// RNT-02 · turno della pista del Rental per il modulo Pista di KeiPaddock Manager.
// Un solo database: in «reale» si chiamano le funzioni dello schema comune (migrazione 20261201120000 di karting-lab-sicilia),
// gli stessi dati che usano rental.kartlabpro.com e il KeiBox Rental. Nessuna tabella del Manager per il Rental.
// In «demo» tutto resta in memoria: piloti e tempi dimostrativi, segnati come tali.
// Il turno si paga in pista: qui non c'è nessun importo. In classifica solo numero del kart e nickname.
import { CONFIG } from '../config.js';
import { rpc } from './remoto.js';

const REALE = CONFIG.modo === 'reale';
const C = (nome, arg) => rpc(nome, arg, { schema: 'comune' });

// ───────── demo ─────────
const demo = { turni: {}, storico: {} };
const PILOTI_DEMO = [['7', 'Anna.R'], ['12', 'SuperMario'], ['3', 'Kimi 2010'], ['14', 'Luca 3']];
const uid = () => Math.random().toString(36).slice(2, 10);
function demoTurno(circuito) { return demo.turni[circuito] || null; }
function demoBattito(t) {
  /* i kart confermati girano dalla bandiera verde: un giro ogni 3 secondi (demo accelerata), tempi dimostrativi attorno ai 49 s */
  if (!t || t.stato !== 'in_pista') return;
  for (const r of t.righe) {
    if (r.stato !== 'confermato') continue;
    r.sessione = r.sessione || 'aperta';
    const giri = Math.floor((Date.now() - t.verde) / 3000), k = parseInt(r.kart, 10) || 1;
    const tempi = Array.from({ length: giri }, (_, g) => 48000 + ((k * 137 + (g + 1) * 311) % 2200));
    r.battito = { giri, best_ms: giri ? Math.min(...tempi) : null, ultimo_ms: giri ? tempi[giri - 1] : null, batteria: Math.max(5, 80 - giri) };
    r.battito_il = new Date().toISOString();
  }
}
function classificaDa(righe) {
  const l = righe.filter(r => r.stato !== 'tolto').map(r => ({ kart: r.kart, nickname: r.nickname, best_ms: (r.battito || {}).best_ms || null, giri: (r.battito || {}).giri || 0,
    stato: r.sessione === 'salvata' ? 'salvato' : r.sessione ? 'in_pista' : r.stato }));
  l.sort((a, b) => (a.best_ms ?? 1e9) - (b.best_ms ?? 1e9) || String(a.kart).localeCompare(String(b.kart)));
  let pos = 0, prec = null;
  l.forEach((x, i) => { if (x.best_ms == null) { x.pos = null; return; } if (x.best_ms !== prec) pos = i + 1; prec = x.best_ms; x.pos = pos; });
  return l;
}

// ───────── interfaccia (sempre asincrona) ─────────
export const demoAttivo = !REALE;

export async function turnoVivo(circuito) {
  if (REALE) return C('turno_pista_vivo', { p_circuito: circuito });
  const t = demoTurno(circuito); demoBattito(t);
  return t ? { turno: { id: t.id, inizio: t.inizio, durata_min: t.durata_min, stato: t.stato }, righe: t.righe.filter(r => r.stato !== 'tolto').map(r => ({ ...r })) } : { turno: null };
}
export async function apriTurno(circuito, inizio, durata) {
  if (REALE) return C('apri_turno_pista', { p_circuito: circuito, p_inizio: inizio, p_durata: durata });
  if (demoTurno(circuito)) throw new Error('C’è già un turno aperto: chiudilo prima di aprirne un altro');
  const t = { id: uid(), inizio, durata_min: durata, stato: 'aperto', righe: [] };
  /* demo: i piloti arrivano dal QR del kart, in attesa del via libera */
  PILOTI_DEMO.forEach(([k, n], i) => t.righe.push({ id: uid(), kart: k, nickname: n, origine: i === 3 ? 'ikerbs' : 'qr', prenotazione_rif: i === 3 ? 'IKB-DEMO-1' : null, stato: 'in_attesa', sessione: null, battito: null, battito_il: null }));
  demo.turni[circuito] = t; return t.id;
}
export async function cambiaStato(circuito, turno, stato) {
  if (REALE) return C('cambia_stato_turno', { p_turno: turno, p_stato: stato });
  const t = demoTurno(circuito); if (!t || t.id !== turno) throw new Error('turno inesistente');
  const ok = (t.stato === 'aperto' && ['in_pista', 'chiuso', 'annullato'].includes(stato)) || (t.stato === 'in_pista' && stato === 'chiuso');
  if (!ok) throw new Error('Passaggio non ammesso');
  t.stato = stato; if (stato === 'in_pista') t.verde = Date.now();
  if (stato === 'chiuso' || stato === 'annullato') {
    t.righe.forEach(r => { if (r.sessione) r.sessione = 'salvata'; });
    (demo.storico[circuito] = demo.storico[circuito] || []).push(t); delete demo.turni[circuito];
  }
  return stato;
}
export async function conferma(circuito, riga, kart) {
  if (REALE) return C('conferma_pilota', { p_riga: riga, p_kart: kart || null });
  const t = demoTurno(circuito), r = t && t.righe.find(x => x.id === riga);
  if (!r) throw new Error('riga inesistente');
  if (kart) { if (t.righe.some(x => x.id !== riga && x.kart === kart && x.stato !== 'tolto')) throw new Error('kart già assegnato in questo turno'); r.kart = kart; }
  r.stato = 'confermato'; return { esito: 'confermato' };
}
export async function aggiungi(circuito, turno, codice, kart) {
  if (REALE) return C('aggiungi_pilota_turno', { p_turno: turno, p_codice: codice, p_kart: kart || null });
  const t = demoTurno(circuito);
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(String(codice || '').toUpperCase())) return { esito: 'codice_sconosciuto' };
  if (kart && t.righe.some(x => x.kart === kart && x.stato !== 'tolto')) throw new Error('kart già assegnato in questo turno');
  t.righe.push({ id: uid(), kart: kart || null, nickname: 'Pilota ' + codice.slice(0, 2).toUpperCase(), origine: 'cassa', stato: 'confermato', sessione: null, battito: null });
  return { esito: 'confermato' };
}
export async function togli(circuito, riga, motivo) {
  if (REALE) return C('togli_pilota_turno', { p_riga: riga, p_motivo: motivo });
  const r = demoTurno(circuito).righe.find(x => x.id === riga); r.stato = 'tolto'; r.tolto_motivo = motivo;
}
export async function classificaTurno(circuito, turno) {
  if (REALE) return C('classifica_turno', { p_turno: turno });
  const t = demoTurno(circuito) || (demo.storico[circuito] || []).find(x => x.id === turno);
  return t ? classificaDa(t.righe) : [];
}
export async function classificaGiorno(circuito) {
  if (REALE) return C('classifica_giorno', { p_circuito: circuito, p_giorno: null });
  const tutti = [...(demo.storico[circuito] || []), ...(demoTurno(circuito) ? [demoTurno(circuito)] : [])].flatMap(t => t.righe);
  const per = {};
  for (const r of tutti) { const b = r.battito && r.battito.best_ms; if (!b || r.stato === 'tolto') continue; const k = r.nickname; if (!per[k] || b < per[k].best_ms) per[k] = { kart: r.kart, nickname: k, best_ms: b, turni: 0 }; per[k].turni++; }
  return classificaDa(Object.values(per).map(x => ({ ...x, stato: 'salvato', battito: { best_ms: x.best_ms, giri: 0 } })));
}

/** Tempo al millesimo: 48.640 oppure 1:02.305. Un dato mancante resta «—», mai zero. */
export function f3(ms) {
  if (ms == null || !isFinite(ms)) return '—';
  const s = ms / 1000, m = Math.floor(s / 60);
  return m > 0 ? m + ':' + (s % 60).toFixed(3).padStart(6, '0') : s.toFixed(3);
}
