// PISTA-01 · turni e Mini GP dal Manager. Un solo database: in «reale» le funzioni dello schema comune
// (migrazione 20261208120000 di karting-lab-sicilia), le stesse che usa il telefono del pilota in KartLab Rental.
// In «demo» tutto resta in memoria e i telefoni sono simulati (giri accelerati), segnati come tali.
// Il turno si paga alla cassa: qui c'è solo il prezzo del listino della pista. Il pilota ha sempre l'account KartLab.
import { CONFIG } from '../config.js';
import { rpc } from './remoto.js';

const REALE = CONFIG.modo === 'reale';
const C = (nome, arg) => rpc(nome, arg, { schema: 'comune' });
export const demoAttivo = !REALE;

// ───────── demo in memoria ─────────
const LISTINO_DEMO = [
  { categoria: 'Bambini', durata_min: 8, prezzo_cent: 1200 }, { categoria: '300', durata_min: 10, prezzo_cent: 1500 },
  { categoria: '300', durata_min: 15, prezzo_cent: 2000 }, { categoria: '450', durata_min: 10, prezzo_cent: 2000 },
  { categoria: '450', durata_min: 15, prezzo_cent: 2700 }];
const demo = { listini: {}, listiniGP: {}, corse: [], ev: 1 };
const nuovoId = () => 'd' + Math.random().toString(36).slice(2, 10);
const codice = () => String(10000 + Math.floor(Math.random() * 90000));
const listinoDemo = (k) => demo.listini[k] || (demo.listini[k] = LISTINO_DEMO.map(x => ({ ...x })));
const NOMI_DEMO = ['Mario Rossi', 'Giulia Neri'];
const tempoGiro = (n, g) => 38000 + ((n * 173 + g * 311) % 1900);

/* i telefoni simulati: il cliente scrive il codice dopo 2 s, parte dopo 4 s; un giro ogni 1,5 s, 6 giri (demo accelerata) */
function avanza(g) {
  const ora = Date.now(), dt = (ora - g.t0) / 1000;
  if (g.tipo === 'turno') {
    g.piloti.forEach((p, i) => { if (g.corsa === 'attesa' && dt > 2 + i && !p.connesso) { p.connesso = true; if (p.nome === 'Cliente') p.nome = NOMI_DEMO[0]; } });
    if (g.corsa === 'attesa' && dt > 4) { g.corsa = 'in_pista'; g.via_il = new Date().toISOString(); }
    if (g.corsa === 'in_pista') {
      const giri = Math.min(Math.floor((ora - Date.parse(g.via_il)) / 1500), 6);
      for (const p of g.piloti) {
        const t = Array.from({ length: giri }, (_, i) => tempoGiro(p.numero, i + 1));
        p.giri = giri; p.best_ms = giri ? Math.min(...t) : null;
        if (giri >= 6) { p.arrivato = true; p.tempo_ms = null; }
      }
      if (giri >= 6) { g.corsa = 'da_confermare'; g.finita_il = new Date().toISOString(); g.arrivo = { giri, best_ms: Math.min(...g.piloti.map(p => p.best_ms)) }; }
    }
    return;
  }
  for (const [i, p] of g.piloti.entries()) {
    if (dt > 1 + i) p.connesso = true;
    if (dt > 3 + i * 1.5) p.pronto = true;
  }
  if (g.corsa === 'verde' && ora - Date.parse(g.verde_il) > 2500) {
    g.corsa = 'in_gara'; g.via_il = new Date(Date.parse(g.verde_il) + 2000).toISOString();
    if (g.piloti[2]) g.piloti[2].falsa_partenza_ms = 900;
  }
  if (g.corsa === 'in_gara') {
    const trascorso = ora - Date.parse(g.via_il);
    const fine = g.giri || 3; // a tempo, nella demo: 3 giri
    for (const p of g.piloti) {
      let s = 0, giri = 0, best = null;
      while (giri < fine) { const t = tempoGiro(p.numero, giri + 1) / 12; if (s + t > trascorso) break; s += t; giri++; best = Math.min(best || 1e9, tempoGiro(p.numero, giri)); }
      p.giri_fatti = giri; p.best_ms = best;
      if (giri >= fine && !p.arrivato) { p.arrivato = true; p.tempo_ms = Array.from({ length: fine }, (_, k) => tempoGiro(p.numero, k + 1)).reduce((a, b) => a + b, 0); }
    }
    if (g.piloti.every(p => p.arrivato)) { g.corsa = 'da_confermare'; g.finita_il = new Date().toISOString(); }
  }
}
function classificaDemo(g) {
  const ev = g.eventi.filter(e => !e.annullato);
  const l = g.piloti.map(p => {
    const mie = ev.filter(e => e.numero === p.numero);
    const pen_s = mie.filter(e => e.tipo === 'secondi').reduce((a, e) => a + e.valore, 0);
    const pen_g = mie.filter(e => e.tipo === 'giro').reduce((a, e) => a + e.valore, 0);
    const giri = Math.max((g.tipo === 'turno' ? p.giri : p.giri_fatti) || 0, 0) - pen_g;
    return { numero: p.numero, nome: p.nome, connesso: !!p.connesso, pronto: !!p.pronto, giri: Math.max(giri, 0), tempo_ms: p.tempo_ms || null,
      totale_ms: p.tempo_ms ? p.tempo_ms + pen_s * 1000 : null, best_ms: p.best_ms || null, squalificato: mie.some(e => e.tipo === 'nera'),
      penalita: mie.filter(e => e.tipo !== 'avvertimento').map(e => ({ id: e.id, tipo: e.tipo, valore: e.valore, motivo: e.motivo })),
      falsa_partenza_ms: p.falsa_partenza_ms || null, arrivato: !!p.arrivato, minorenne: !!p.minorenne, genitore_ok: !!p.genitore_ok, genitore_nome: p.genitore_nome || null };
  });
  l.sort((a, b) => (a.squalificato - b.squalificato) || (g.tipo === 'turno' ? (a.best_ms ?? 1e12) - (b.best_ms ?? 1e12) : 0) || (b.giri - a.giri) || ((a.totale_ms ?? 1e12) - (b.totale_ms ?? 1e12)) || (a.numero - b.numero));
  return l.map((p, i) => ({ ...p, pos: i + 1,
    distacco_ms: i && p.giri === l[0].giri && p.totale_ms != null && l[0].totale_ms != null ? p.totale_ms - l[0].totale_ms : null,
    giri_dietro: i && p.giri < l[0].giri ? l[0].giri - p.giri : null }));
}
function statoDemo(g) {
  avanza(g);
  const band = [...g.eventi].reverse().find(e => e.numero == null && !e.annullato);
  return { id: g.id, tipo: g.tipo, nome: g.nome, codice: g.codice, corsa: g.corsa, categoria: g.categoria, durata_min: g.durata_min, kart: g.kart,
    prezzo_cent: g.prezzo_cent, giri: g.giri, giri_allineamento: g.giri_allineamento, verde_il: g.verde_il, via_il: g.via_il, finita_il: g.finita_il,
    bandiera: band ? band.tipo : null, piloti: g.corsa === 'confermata' ? g.risultati : classificaDemo(g),
    tutti_pronti: g.piloti.every(p => p.pronto), risultati: g.risultati || null };
}
const trova = (id) => { const g = demo.corse.find(x => x.id === id); if (!g) throw new Error('Corsa non trovata'); return g; };

// ───────── API ─────────
/* Mini GP: prezzo a pilota per kart, deciso dalla pista (Salvo, 08/12/2026 17:28) */
const listinoGPDemo = (k) => demo.listiniGP[k] || (demo.listiniGP[k] = [...new Set(listinoDemo(k).map(x => x.categoria))].map((categoria, i) => ({ categoria, prezzo_cent: 2000 + i * 500 })));
export const listinoGP = (slug) => REALE ? C('listino_minigp_pista', { p_slug: slug }) : Promise.resolve(listinoGPDemo(slug).map(x => ({ ...x })));
export const impostaListinoGP = (slug, righe) => REALE ? C('imposta_listino_minigp', { p_slug: slug, p_righe: righe })
  : Promise.resolve((demo.listiniGP[slug] = righe.map(x => ({ ...x }))).length);
export const listino = (slug) => REALE ? C('listino_pista', { p_slug: slug }) : Promise.resolve(listinoDemo(slug).map(x => ({ ...x })));
export const impostaListino = (slug, righe) => REALE ? C('imposta_listino', { p_slug: slug, p_righe: righe })
  : Promise.resolve((demo.listini[slug] = righe.map(x => ({ ...x }))).length);

/** Turno: un cliente (nomi vuoti, quanti 1) o un gruppo di amici con un solo codice (nomi uno per riga, o quanti sono). */
export async function creaTurno(slug, categoria, durata, kart, nomi, quanti) {
  const gruppo = !!(String(nomi || '').trim() || (quanti || 1) > 1);
  if (REALE) return C('crea_turno', gruppo
    ? { p_slug: slug, p_categoria: categoria, p_durata_min: durata, p_kart: kart || null, p_nomi: nomi || null, p_quanti: quanti || null }
    : { p_slug: slug, p_categoria: categoria, p_durata_min: durata, p_kart: kart || null });
  const l = listinoDemo(slug).find(x => x.categoria === categoria && x.durata_min === durata);
  let n = String(nomi || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (!n.length && (quanti || 1) > 1) n = Array.from({ length: quanti }, (_, i) => 'Pilota ' + (i + 1));
  if (n.length > 20) throw new Error('Da 1 a 20 piloti');
  const g = { id: nuovoId(), slug, tipo: 'turno', nome: 'Turno ' + categoria + ' · ' + durata + ' min', codice: codice(), corsa: 'attesa', categoria, durata_min: durata,
    kart: kart || null, prezzo_cent: l ? l.prezzo_cent : null, t0: Date.now(), piloti: n.length ? n.map((x, i) => ({ numero: i + 1, nome: x.slice(0, 40) })) : [{ numero: 1, nome: 'Cliente' }],
    eventi: [], creato: new Date().toISOString() };
  demo.corse.unshift(g);
  return { id: g.id, codice: g.codice, prezzo_cent: g.prezzo_cent, piloti: g.piloti.length };
}
/** Mini GP a giri (giri) o a tempo (durata in minuti, giri ignorati). */
export async function creaMiniGP(slug, nomi, quanti, categoria, giri, durata) {
  if (REALE) return C('crea_minigp', durata
    ? { p_slug: slug, p_nomi: nomi || '', p_quanti: quanti || null, p_categoria: categoria || null, p_giri: null, p_durata_min: durata }
    : { p_slug: slug, p_nomi: nomi || '', p_quanti: quanti || null, p_categoria: categoria || null, p_giri: giri });
  let l = String(nomi || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (!l.length) l = Array.from({ length: quanti || 0 }, (_, i) => 'Pilota ' + (i + 1));
  if (l.length < 2 || l.length > 40) throw new Error('Da 2 a 40 piloti');
  const g = { id: nuovoId(), slug, tipo: 'minigp', nome: 'Mini GP', codice: codice(), corsa: 'attesa', categoria, giri: durata ? null : giri, durata_min: durata || null, giri_allineamento: 2, t0: Date.now(),
    prezzo_cent: (listinoGPDemo(slug).find(x => x.categoria === categoria) || {}).prezzo_cent ?? null,
    piloti: l.map((n, i) => ({ numero: i + 1, nome: n.slice(0, 40) })), eventi: [], creato: new Date().toISOString() };
  demo.corse.unshift(g);
  return { id: g.id, codice: g.codice, piloti: l.length, giri_allineamento: 2, prezzo_cent: g.prezzo_cent };
}
export async function oggi(slug) {
  if (REALE) return (await C('oggi_banco', { p_slug: slug })) || [];
  return demo.corse.filter(g => g.slug === slug && g.corsa !== 'annullata').map(g => { const s = statoDemo(g);
    return { id: g.id, tipo: g.tipo, codice: g.codice, corsa: s.corsa, categoria: g.categoria, durata_min: g.durata_min, kart: g.kart, prezzo_cent: g.prezzo_cent,
      giri: g.giri, via_il: s.via_il, finita_il: s.finita_il, piloti: g.piloti.length, nome: g.tipo === 'turno' && g.piloti.length === 1 ? g.piloti[0].nome : null,
      arrivo: g.tipo === 'turno' && g.piloti.length === 1 ? (g.arrivo || (g.piloti[0].giri ? { giri: g.piloti[0].giri, best_ms: g.piloti[0].best_ms } : null)) : null,
      entrati: g.piloti.filter(p => p.connesso).length, best_ms: g.piloti.some(p => p.best_ms) ? Math.min(...g.piloti.filter(p => p.best_ms).map(p => p.best_ms)) : null,
      serve_ok_genitore: g.piloti.some(p => p.minorenne && !p.genitore_ok) }; })
    .sort((a, b) => (b.corsa === 'da_confermare') - (a.corsa === 'da_confermare'));
}
export const stato = (id) => REALE ? C('stato_corsa', { p_gara: id }) : Promise.resolve(statoDemo(trova(id)));
export async function bandieraVerde(id) {
  if (REALE) return C('bandiera_verde', { p_gara: id });
  const g = trova(id); if (g.corsa !== 'attesa') throw new Error('La gara non è in attesa del via');
  g.corsa = 'verde'; g.verde_il = new Date().toISOString(); g.eventi.push({ id: demo.ev++, tipo: 'libera', numero: null, il: g.verde_il, chi: 'Tu (demo)' });
}
export async function bandiera(id, tipo) {
  if (REALE) return C('bandiera', { p_gara: id, p_tipo: tipo });
  trova(id).eventi.push({ id: demo.ev++, tipo, numero: null, il: new Date().toISOString(), chi: 'Tu (demo)' });
}
// PISTA-BANDIERE-TURNO (Salvo, 15/12/2026): «Su tutta la pista» e registro (migrazione 20261215180000 di karting-lab-sicilia).
/* corse in pista adesso: turni partiti, Mini GP con la verde o in gara, Mini GP in allineamento con qualcuno dentro (come _corse_in_pista) */
const inPistaDemo = (slug) => demo.corse.filter(g => g.slug === slug && (avanza(g), ['in_pista', 'verde', 'in_gara'].includes(g.corsa)
  || (g.tipo === 'minigp' && g.corsa === 'attesa' && g.piloti.some(p => p.connesso))));
export const corseInPista = (slug) => REALE ? C('corse_in_pista', { p_slug: slug }) : Promise.resolve(inPistaDemo(slug).length);
/** La stessa bandiera a tutti i turni e Mini GP in pista sul circuito (es. incidente). Torna { corse: quante l'hanno ricevuta }. */
export async function bandieraPista(slug, tipo) {
  if (REALE) return C('bandiera_pista', { p_slug: slug, p_tipo: tipo });
  if (!['gialla', 'rossa', 'scacchi', 'libera'].includes(tipo)) throw new Error('bandiera non valida');
  const l = inPistaDemo(slug), lotto = nuovoId(), il = new Date().toISOString();
  l.forEach(g => g.eventi.push({ id: demo.ev++, tipo, numero: null, il, chi: 'Tu (demo)', lotto }));
  return { corse: l.length, lotto: l.length ? lotto : null };
}
/** Registro delle bandiere della corsa, dalla più recente: tipo, il, chi, su_tutta_pista. */
export const registroBandiere = (id) => REALE ? C('registro_bandiere', { p_gara: id })
  : Promise.resolve(trova(id).eventi.filter(e => e.numero == null && ['gialla', 'rossa', 'scacchi', 'libera'].includes(e.tipo)).slice().reverse()
    .map(e => ({ id: e.id, tipo: e.tipo, il: e.il || null, annullato: !!e.annullato, su_tutta_pista: !!e.lotto, chi: e.chi || 'Tu (demo)' })));
export async function penalita(id, numero, tipo, valore, motivo) {
  if (REALE) return C('penalita', { p_gara: id, p_numero: numero, p_tipo: tipo, p_valore: valore ?? null, p_motivo: motivo || null });
  trova(id).eventi.push({ id: demo.ev++, tipo, numero, valore: ['secondi', 'giro'].includes(tipo) ? (valore || 1) : null, motivo: motivo || null });
}
export async function togliEvento(id, evento) {
  if (REALE) return C('togli_evento', { p_evento: evento });
  const e = trova(id).eventi.find(x => x.id === evento); if (e) e.annullato = true;
}
export async function okGenitore(id, numero, genitore) {
  if (REALE) return C('ok_genitore', { p_gara: id, p_numero: numero, p_genitore: genitore || null });
  const p = trova(id).piloti.find(x => x.numero === numero); if (p) { p.genitore_ok = true; p.genitore_nome = genitore || null; }
}
/** Analisi della sessione (PISTA-01): i giri di ogni pilota, solo per il banco della pista. */
export async function analisi(id) {
  if (REALE) return C('analisi_corsa', { p_gara: id });
  const g = trova(id); avanza(g);
  return { id: g.id, tipo: g.tipo, nome: g.nome, categoria: g.categoria, durata_min: g.durata_min, giri: g.giri, kart: g.kart, via_il: g.via_il, finita_il: g.finita_il,
    corsa: g.corsa, pista: null, piloti: g.piloti.map(p => ({ numero: p.numero, nome: p.nome,
      giri_ms: Array.from({ length: g.tipo === 'turno' ? (p.giri || 0) : (p.giri_fatti || 0) }, (_, i) => tempoGiro(p.numero, i + 1) + (i === 0 ? 4200 : 0) + (i === 3 ? 2600 : 0)) })) };
}
export async function conferma(id) {
  if (REALE) return C('conferma_corsa', { p_gara: id });
  const g = trova(id); avanza(g);
  if (g.corsa === 'confermata') return g.risultati;
  if (!['in_pista', 'in_gara', 'da_confermare'].includes(g.corsa)) throw new Error('Niente da confermare');
  g.risultati = classificaDemo(g); g.corsa = 'confermata'; g.finita_il = g.finita_il || new Date().toISOString();
  return g.risultati;
}
/** Il banco chiude il Mini GP quando vuole: scacchi a tutti i telefoni, classifica del momento da confermare. */
export async function finisci(id) {
  if (REALE) return C('finisci_corsa', { p_gara: id });
  const g = trova(id); avanza(g);
  if (g.tipo !== 'minigp' || !['verde', 'in_gara'].includes(g.corsa)) throw new Error('Niente da finire');
  g.eventi.push({ id: demo.ev++, numero: null, tipo: 'scacchi', annullato: false });
  g.corsa = 'da_confermare'; g.finita_il = new Date().toISOString();
  return { corsa: 'da_confermare' };
}
export async function annulla(id) {
  if (REALE) return C('annulla_corsa', { p_gara: id });
  const g = trova(id); if (g.corsa !== 'confermata') g.corsa = 'annullata';
}
export const nomeCliente = (id, nome) => REALE ? C('nome_corsa', { p_gara: id, p_nome: nome }) : Promise.resolve((trova(id).piloti[0].nome = nome));

// ───────── clienti della pista: chi ha corso qui con un turno o un Mini GP (solo nome, mai email o telefono) ─────────
const CLIENTI_DEMO = [
  { utente: 'u1', nome: 'Mario Rossi', corse: 7, ultima: '2026-12-06', best_ms: 38104 },
  { utente: 'u2', nome: 'Giulia Neri', corse: 3, ultima: '2026-11-29', best_ms: 38877 },
  { utente: 'u3', nome: 'Luca Bianchi', corse: 1, ultima: '2026-11-15', best_ms: 41210 },
  { utente: 'u4', nome: 'Sara Costa', corse: 2, ultima: '2026-12-01', best_ms: 39950 }];
export async function clienti(slug, cerca) {
  if (REALE) return (await C('clienti_pista', { p_slug: slug, p_cerca: cerca || null })) || [];
  const q = String(cerca || '').trim().toLowerCase();
  return CLIENTI_DEMO.filter(x => !q || x.nome.toLowerCase().includes(q)).sort((a, b) => b.ultima.localeCompare(a.ultima));
}
export async function storico(slug, utente) {
  if (REALE) return (await C('storico_cliente', { p_slug: slug, p_utente: utente })) || [];
  const c = CLIENTI_DEMO.find(x => x.utente === utente); if (!c) return [];
  return Array.from({ length: Math.min(c.corse, 5) }, (_, i) => ({ gara: utente + i, tipo: i % 3 === 2 ? 'minigp' : 'turno', giorno: c.ultima, categoria: '300',
    durata_min: i % 3 === 2 ? null : 10, kart: String(3 + i), corsa: 'confermata', giri: 9, best_ms: c.best_ms + i * 137, pos: i % 3 === 2 ? 2 : null, piloti: i % 3 === 2 ? 6 : 1 }));
}

// ───────── KEITIMING-01 · transponder RACE RESULT (migrazione 20261218120000 di karting-lab-sicilia) ─────────
// Tempi ufficiali al millesimo dai passaggi dell'Ubidium sul traguardo. Se nel database le funzioni non ci sono ancora,
// le chiamate falliscono e il Manager resta com'era (il pannello non compare).
const TR_DEMO = Array.from({ length: 10 }, (_, i) => ({ codice: 'MK' + (10001 + i), kart: String(i + 1), uso: 'kart', attivo: true, note: null }));
const trDemo = (k) => demo.transponder[k] || (demo.transponder[k] = TR_DEMO.map(x => ({ ...x })));
demo.transponder = {}; demo.abbinati = {};
export async function transponderPista(slug) {
  if (REALE) return (await C('transponder_pista', { p_slug: slug })) || [];
  return trDemo(slug).map(t => ({ ...t, in_uso: Object.entries(demo.abbinati).find(([, v]) => v.slug === slug && v.codice === t.codice) ? { gara: 'demo' } : null }));
}
export async function impostaTransponder(slug, righe) {
  if (REALE) return C('imposta_transponder', { p_slug: slug, p_righe: righe });
  const l = trDemo(slug);
  for (const r of righe) { const x = l.find(t => t.codice === r.codice); if (x) Object.assign(x, r); else l.push({ uso: 'kart', attivo: true, note: null, kart: null, ...r }); }
  const kart = l.filter(t => t.kart && t.attivo).map(t => t.kart);
  if (new Set(kart).size !== kart.length) throw new Error('Due transponder attivi sullo stesso kart');
  return righe.length;
}
/** Abbina un transponder al pilota della corsa; senza transponder prende quello montato sul kart del turno. */
export async function abbinaTransponder(id, numero, transponder) {
  if (REALE) return C('abbina_transponder', { p_gara: id, p_numero: numero, p_transponder: transponder || null });
  const g = trova(id), l = trDemo(g.slug);
  const t = transponder ? l.find(x => x.codice === transponder.trim() && x.attivo) : l.find(x => x.kart && x.kart === String(g.kart || '').trim() && x.attivo);
  if (!t) throw new Error(transponder ? 'Transponder sconosciuto ' + transponder : 'Nessun transponder sul kart ' + (g.kart || '?'));
  const altro = Object.entries(demo.abbinati).find(([k, v]) => v.codice === t.codice && v.slug === g.slug && k !== id + '-' + numero);
  if (altro) { const ga = demo.corse.find(x => x.id === altro[0].split('-')[0]); if (ga && ['attesa', 'in_pista', 'verde', 'in_gara'].includes(ga.corsa)) throw new Error('Transponder in uso in un’altra corsa'); delete demo.abbinati[altro[0]]; }
  demo.abbinati[id + '-' + numero] = { slug: g.slug, codice: t.codice, dal: Date.now() };
  return { gara: id, numero, transponder: t.codice };
}
export async function togliTransponder(id, numero) {
  if (REALE) return C('togli_transponder', { p_gara: id, p_numero: numero });
  delete demo.abbinati[id + '-' + numero];
}
/** Giri dai transponder: [{numero, nome, transponder, giri:[{n, ms, valido}], fatti, best_ms}] */
export async function giriTransponder(id) {
  if (REALE) return (await C('giri_transponder', { p_gara: id })) || [];
  const g = trova(id); avanza(g);
  return g.piloti.map(p => {
    const a = demo.abbinati[id + '-' + p.numero];
    /* come nel database: Mini GP dal via (prima del via solo allineamento), turno dall'abbinamento; nel turno il 4° giro è una sosta ai box (non valido) */
    const da = a ? (g.tipo === 'minigp' ? (g.via_il ? Math.max(a.dal, Date.parse(g.via_il)) : null) : a.dal) : null;
    const n = da ? Math.min(Math.floor((Date.now() - da) / 1500), g.tipo === 'minigp' ? (g.giri || 8) : 8) : 0;
    const giri = Array.from({ length: n }, (_, i) => { const nv = g.tipo === 'turno' && i === 3; const ms = tempoGiro(p.numero, i + 1) + 7 + p.numero * 41;
      return { n: i + 1, ms: nv ? 205100 : ms, valido: !nv }; });
    const ok = giri.filter(x => x.valido).map(x => x.ms);
    return { numero: p.numero, nome: p.nome, transponder: a ? a.codice : null, giri, fatti: n, best_ms: ok.length ? Math.min(...ok) : null };
  });
}
/** Classifica dai transponder: Mini GP per giri e tempo totale, turno per giro migliore. [{pos, numero, nome, transponder, giri, totale_ms, best_ms, distacco_ms, giri_dietro}] */
export async function classificaTransponder(id) {
  if (REALE) return (await C('classifica_transponder', { p_gara: id })) || [];
  const g = trova(id), gp = g.tipo === 'minigp';
  const l = (await giriTransponder(id)).filter(t => t.transponder).map(t => ({ numero: t.numero, nome: t.nome, transponder: t.transponder, giri: t.fatti,
    totale_ms: t.giri.length ? t.giri.reduce((a, x) => a + x.ms, 0) : null, best_ms: t.best_ms }));
  l.sort((a, b) => gp ? (b.giri - a.giri) || ((a.totale_ms ?? 1e12) - (b.totale_ms ?? 1e12)) : ((a.best_ms ?? 1e12) - (b.best_ms ?? 1e12)) || (a.numero - b.numero));
  const f = l[0];
  return l.map((x, i) => ({ ...x, pos: i + 1,
    distacco_ms: !i ? null : gp ? (x.giri === f.giri ? x.totale_ms - f.totale_ms : null) : (x.best_ms != null ? x.best_ms - f.best_ms : null),
    giri_dietro: i && gp && x.giri < f.giri ? f.giri - x.giri : null }));
}

// ───────── formati ─────────
export const euro = (c) => c == null ? 'prezzo non nel listino' : (c / 100).toFixed(2).replace('.', ',') + ' €';
/** tempo al millesimo: 38,412 oppure 9:41,203 */
export function tempo(ms) {
  if (ms == null) return '—';
  const m = Math.floor(ms / 60000), s = (ms % 60000) / 1000;
  return (m ? m + ':' + s.toFixed(3).padStart(6, '0') : s.toFixed(3)).replace('.', ',');
}
export const distacco = (ms) => ms == null ? '—' : '+' + tempo(ms);
