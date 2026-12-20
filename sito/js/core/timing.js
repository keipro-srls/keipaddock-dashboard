// KeiTiming · dati (Salvo, 18/12/2026: «un KeiTiming collegato a KeiPaddock, un'entità a sé»).
// Stesso database e stesso accesso del Manager: funzioni dello schema comune (migrazione 20261218120000 di karting-lab-sicilia).
// Le corse sono quelle di PISTA-01 (turni, Mini GP, gare); i transponder, gli abbinamenti e i giri sono di KeiTiming.
// In demo tutto resta in memoria: alla prima apertura una pista con un turno sul kart 5 e un Mini GP già partiti.
import { CONFIG } from '../config.js';
import { rpc } from './remoto.js';
import * as K from './corse.js';

const REALE = CONFIG.modo === 'reale';
const C = (nome, arg) => rpc(nome, arg, { schema: 'comune' });
export const demoAttivo = !REALE;
export { transponderPista, impostaTransponder, abbinaTransponder, togliTransponder, giriTransponder, classificaTransponder, tempo, distacco } from './corse.js';

const PISTA_DEMO = 'triscina';
const semina = {};
/* demo: un turno sul kart 5 (transponder dal kart) e un Mini GP di 3 piloti con la verde data, sulla pista aperta */
function seminaDemo(slug = PISTA_DEMO) {
  return semina[slug] || (semina[slug] = (async () => {
    const t = await K.creaTurno(slug, '300', 10, '5');
    await K.abbinaTransponder(t.id, 1, null);
    const g = await K.creaMiniGP(slug, 'Mario Rossi\nGiulia Neri\nLuca Bianchi', null, '300', 10);
    for (const [n, tr] of [[1, 'MK10001'], [2, 'MK10002'], [3, 'MK10003']]) await K.abbinaTransponder(g.id, n, tr);
    await K.bandieraVerde(g.id);
  })());
}

/** Le piste dove posso usare KeiTiming: [{ id, slug, nome, decoder, transponder }] */
export async function piste() {
  if (REALE) return (await C('timing_piste')) || [];
  await seminaDemo();
  return [{ id: 'demo', slug: PISTA_DEMO, nome: 'Circuito Internazionale di Triscina', decoder: 1, transponder: 10 }];
}
/** Le corse di oggi della pista: [{ id, tipo, nome, codice, corsa, kart, categoria, giri, durata_min, via_il, piloti, abbinati }] */
export async function oggi(slug) {
  if (REALE) return (await C('timing_oggi', { p_slug: slug })) || [];
  await seminaDemo(slug);
  const l = await K.oggi(slug);
  return Promise.all(l.map(async x => ({ id: x.id, tipo: x.tipo, nome: x.tipo === 'turno' ? 'Turno · kart ' + (x.kart || '—') : 'Mini GP', codice: x.codice, corsa: x.corsa,
    kart: x.kart, categoria: x.categoria, giri: x.giri, durata_min: x.durata_min, via_il: x.via_il, piloti: x.piloti,
    abbinati: (await K.giriTransponder(x.id)).filter(t => t.transponder).length })));
}
/** Una corsa: { id, tipo, nome, codice, corsa, kart, categoria, giri, via_il, slug, iscritti: [{ numero, nome }] } */
export async function corsa(id) {
  if (REALE) return C('timing_corsa', { p_gara: id });
  const g = await K.stato(id).catch(() => null);
  if (!g) throw new Error('Corsa non trovata nei dati dimostrativi di questa pagina');
  return { id: g.id, tipo: g.tipo, nome: g.tipo === 'turno' ? 'Turno · kart ' + (g.kart || '—') : 'Mini GP', codice: g.codice, corsa: g.corsa, kart: g.kart,
    categoria: g.categoria, giri: g.giri, durata_min: g.durata_min, via_il: g.via_il, finita_il: g.finita_il,
    iscritti: (g.piloti || []).map(p => ({ numero: p.numero, nome: p.nome })).sort((a, b) => a.numero - b.numero) };
}
/** Decoder della pista: [{ device_id, nome, modalita, attivo, collegato_dal, ultima_connessione, ultimo_passaggio, passaggi_oggi }] */
export async function decoder(slug) {
  if (REALE) return (await C('timing_decoder', { p_slug: slug })) || [];
  const ora = Date.now();
  return [{ device_id: 'UBI-DEMO', nome: 'Ubidium · traguardo', modalita: 'reale', attivo: true, collegato_dal: new Date(ora - 2 * 3600e3).toISOString(),
    ultima_connessione: new Date(ora - 2 * 3600e3).toISOString(), ultimo_passaggio: new Date(ora - 3000).toISOString(), passaggi_oggi: 412 }];
}

// Cronometristi della pista: li aggiunge e li toglie il titolare o l'amministratore, con l'email dell'account KartLab Pro.
const cronoDemo = [{ utente: 'demo-1', nome: 'Paolo Cronometrista', email: 'paolo@esempio.it', dal: new Date().toISOString() }];
/** { gestisci, elenco: [{ utente, nome, email, dal }] } */
export async function cronometristi(slug) {
  if (REALE) return C('timing_cronometristi', { p_slug: slug });
  return { gestisci: true, elenco: cronoDemo.map(x => ({ ...x })) };
}
export async function aggiungiCronometrista(slug, email) {
  if (REALE) return C('timing_aggiungi_cronometrista', { p_slug: slug, p_email: email });
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('email non valida');
  if (e.endsWith('@nessuno.it')) throw new Error('nessun account con questa email: il cronometrista deve prima registrarsi su KartLab Pro');
  if (!cronoDemo.find(x => x.email === e)) cronoDemo.push({ utente: 'demo-' + (cronoDemo.length + 1), nome: null, email: e, dal: new Date().toISOString() });
}
export async function togliCronometrista(slug, utente) {
  if (REALE) return C('timing_togli_cronometrista', { p_slug: slug, p_utente: utente });
  const i = cronoDemo.findIndex(x => x.utente === utente); if (i >= 0) cronoDemo.splice(i, 1);
}
