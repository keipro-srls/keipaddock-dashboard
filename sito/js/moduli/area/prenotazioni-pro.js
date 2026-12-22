// PRO-RICHIESTE-01 (Salvo, 22/12/2026: «lo stesso manager adattato alle loro esigenze»): le Prenotazioni del team o del professionista.
// Una riga per richiesta, come nella Giornata della pista: chi, quando, dove, telefono, WhatsApp, Conferma e Rifiuta. Il pilota legge la risposta nel suo paddock.
// La stessa pagina la apre la Direzione (pid). Chi può lo decide il database (keipaddock.pro_richieste_elenco, pro_richiesta_rispondi).
import { h } from '../../core/ui.js';
import * as RM from '../../core/remoto.js';
import { CONFIG } from '../../config.js';

const reale = () => CONFIG.modo === 'reale';
const S = { chi: null, l: null, err: '', apri: null, stato: '', testo: '', esito: '', ok: false, invio: false };
export function azzeraPrenotazioni() { Object.assign(S, { chi: null, l: null, err: '', apri: null, stato: '', testo: '', esito: '', ok: false, invio: false }); }

/* dati dimostrativi, in memoria */
const tra = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('sv-SE');
const DEMO = [
  { id: 'r1', tipo: 'giornata', data: tra(4), pista: 'Circuito Internazionale Triscina', servizio: 'Assistenza meccanica', prezzo: 70, unita: 'a prenotazione', piloti: 2, minori: true, messaggio: 'Abbiamo due KZ2, ci serve una mano per la giornata.', nome: 'Luca Bianchi', telefono: '3330000001', email: 'luca@demo.it', stato: 'In attesa', risposta: null, creato: new Date().toISOString() },
  { id: 'r2', tipo: 'contatto', data: null, pista: null, servizio: null, prezzo: null, unita: null, piloti: 1, minori: false, messaggio: 'Lavorate anche sui motori OK?', nome: 'Marco Verdi', telefono: '3330000002', email: 'marco@demo.it', stato: 'In attesa', risposta: null, creato: new Date().toISOString() },
];
export const demoAttese = () => DEMO.filter(x => x.stato === 'In attesa').length;
async function rpc(nome, a) {
  if (reale()) return RM.rpc(nome, a, { schema: 'keipaddock' });
  if (nome === 'pro_richieste_elenco') return JSON.parse(JSON.stringify(DEMO));
  const x = DEMO.find(z => z.id === a.p_id); if (x.tipo === 'contatto' && !a.p_risposta.trim()) return { ok: false, motivo: 'Scrivi la risposta' };
  Object.assign(x, { stato: a.p_stato, risposta: a.p_risposta.trim() || null }); return { ok: true };
}
async function carica(c, pid) {
  const chi = S.chi; let l = null, err = '';
  try { l = await rpc('pro_richieste_elenco', { p_id: pid || null }); } catch (e) { err = e.message; }
  if (S.chi !== chi) return;   // nel frattempo si è aperta la pagina di un altro
  S.l = l || (S.l && err ? S.l : null); S.err = err; c.ridisegna();
}

const giorno = (d) => new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long' });
const euro = (v) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
/** Numero per wa.me: con il prefisso scritto dal pilota, altrimenti quello italiano per i cellulari. */
export const perWhatsApp = (t) => /^\+/.test(t) ? t.slice(1) : /^00/.test(t) ? t.slice(2) : /^3\d{8,9}$/.test(t) ? '39' + t : null;
const STATI = { Confermata: ['ok', 'Confermata'], Rifiutata: ['no', 'Rifiutata'], Annullata: ['', 'Annullata dal pilota'], Risposta: ['ok', 'Risposto'] };

/** pid: la scheda aperta dalla Direzione; senza, la propria. d: i dati di «Oggi», con i turni presi dalle piste. */
export function vPrenotazioniPro(c, pid, d) {
  if (S.chi !== (pid || 'mio')) { azzeraPrenotazioni(); S.chi = pid || 'mio'; carica(c, pid); }
  if (!S.l) return [S.err ? h('p', { class: 'errore', role: 'alert' }, 'Prenotazioni non lette: ' + S.err) : h('p', { role: 'status' }, 'Carico…')];
  const rd = () => c.ridisegna(), oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const apri = (q, stato) => { S.apri = q.id; S.stato = stato; S.testo = ''; S.esito = ''; rd(); const t = document.getElementById('pp-testo'); if (t) t.focus(); };
  const manda = async (q) => {
    if (S.invio) return; S.invio = true; S.esito = ''; rd();
    let r; try { r = await rpc('pro_richiesta_rispondi', { p_id: q.id, p_stato: S.stato, p_risposta: S.testo }); } catch (e) { r = { ok: false, motivo: e.message }; }
    S.invio = false; S.ok = !!(r && r.ok);
    if (S.ok) { S.esito = { Confermata: 'Confermata a ', Rifiutata: 'Rifiutata a ', Risposta: 'Risposta inviata a ' }[S.stato] + q.nome + '. La legge nel suo paddock.'; S.apri = null; await carica(c, pid); c.cambiata && c.cambiata(); rd(); }
    else { S.esito = (r && r.motivo) || 'Non salvato'; rd(); }
  };
  const modulo = (q) => h('div', { class: 'pp-modulo', 'data-rispondi': S.stato },
    h('div', { class: 'campo' }, h('label', { for: 'pp-testo' }, S.stato === 'Risposta' ? 'La tua risposta' : S.stato === 'Rifiutata' && q.stato === 'Confermata' ? 'Il motivo, lo legge il pilota' : 'Messaggio per il pilota (facoltativo)'),
      h('textarea', { id: 'pp-testo', rows: 3, maxlength: 1000, onInput: e => { S.testo = e.target.value; } }, S.testo)),
    S.esito && !S.ok ? h('p', { class: 'errore', role: 'alert' }, S.esito) : null,
    h('div', { class: 'ar-chips' }, h('button', { type: 'button', class: 'btn pieno', 'data-manda': '', disabled: S.invio ? true : null, onClick: () => manda(q) }, { Confermata: 'Conferma la giornata', Rifiutata: 'Rifiuta', Risposta: 'Invia la risposta' }[S.stato]),
      h('button', { type: 'button', class: 'btn', onClick: () => { S.apri = null; S.esito = ''; rd(); } }, 'Annulla')));
  const riga = (q) => {
    const wa = perWhatsApp(q.telefono), st = STATI[q.stato], attesa = q.stato === 'In attesa', passata = q.data && q.data < oggi;
    const cosa = q.tipo === 'contatto' ? 'Messaggio' : [giorno(q.data), q.pista || 'pista da concordare', q.piloti + (q.piloti > 1 ? ' piloti' : ' pilota')].join(' · ');
    return h('article', { class: 'pp-riga', 'data-richiesta': q.id, 'data-stato': q.stato },
      h('div', { class: 'pp-testa' }, h('h3', null, q.nome), st ? h('span', { class: st[0] || null }, st[1]) : passata ? h('span', { class: 'no' }, 'Giorno passato') : null),
      h('p', { class: 'pp-cosa' }, cosa),
      q.servizio ? h('p', null, q.servizio + (q.prezzo != null ? ' · ' + (Number(q.prezzo) > 0 ? euro(q.prezzo) + (q.unita === 'a pilota' ? ' a pilota' : '') : 'compreso') : '')) : null,
      q.minori ? h('p', null, 'Tra i piloti ci sono minori.') : null,
      q.messaggio ? h('p', { class: 'pp-msg' }, q.messaggio) : null,
      q.risposta ? h('p', { class: 'piccolo' }, 'La tua risposta: ' + q.risposta) : null,
      S.apri === q.id ? modulo(q) : h('div', { class: 'ar-chips' },
        attesa && q.tipo === 'giornata' && !passata ? h('button', { type: 'button', class: 'btn pieno', 'data-conferma': '', onClick: () => apri(q, 'Confermata') }, 'Conferma') : null,
        attesa && q.tipo === 'contatto' ? h('button', { type: 'button', class: 'btn pieno', 'data-risposta': '', onClick: () => apri(q, 'Risposta') }, 'Rispondi') : null,
        q.tipo === 'giornata' && (attesa || (q.stato === 'Confermata' && !passata)) ? h('button', { type: 'button', class: 'btn', 'data-rifiuta': '', onClick: () => apri(q, 'Rifiutata') }, attesa ? 'Rifiuta' : 'Ritira la conferma') : null,
        q.stato === 'Annullata' ? null : [h('a', { class: 'btn', href: 'tel:' + q.telefono }, 'Chiama'),
          wa ? h('a', { class: 'btn', href: 'https://wa.me/' + wa, target: '_blank', rel: 'noopener' }, 'WhatsApp') : null]));
  };
  const attesa = S.l.filter(q => q.stato === 'In attesa'), programma = S.l.filter(q => q.stato === 'Confermata' && q.data >= oggi).sort((a, b) => a.data.localeCompare(b.data));
  const archivio = S.l.filter(q => !attesa.includes(q) && !programma.includes(q)), turni = ((d && d.calendario) || []).filter(b => !b.giornata);
  const sez = (tit, n, ...x) => h('section', { class: 'ar-sez', 'data-gruppo': tit }, h('div', { class: 'ar-sez-tit' }, h('h2', null, tit), n ? h('span', null, String(n)) : null), ...x);
  return [
    S.esito && (S.ok || !S.apri) ? h('p', { class: S.ok ? 'esito' : 'errore', role: S.ok ? 'status' : 'alert' }, S.esito) : null,
    S.err ? h('p', { class: 'errore', role: 'alert' }, 'Elenco non aggiornato: ' + S.err) : null,
    sez('Da gestire', attesa.length, attesa.length ? attesa.map(riga) : h('p', { class: 'ar-vuoto' }, 'Nessuna richiesta da gestire. Quando un pilota ti scrive o ti chiede una giornata dalla tua pagina, compare qui.')),
    sez('Giornate confermate', programma.length, programma.length ? programma.map(riga) : h('p', { class: 'ar-vuoto' }, 'Nessuna giornata confermata.')),
    turni.length ? sez('Turni prenotati dalle piste', turni.length, h('div', { class: 'ar-lista' }, turni.map(b => h('div', { class: 'ar-riga' }, h('span', null, h('b', null, b.servizio + (b.qta > 1 ? ' × ' + b.qta : '')), h('small', null, [giorno(b.data) + (b.ora ? ' ' + b.ora : ''), b.pista, b.pilota].filter(Boolean).join(' · '))), h('span', { class: 'dx' }, h('small', null, b.stato)))))) : null,
    archivio.length ? h('details', { class: 'pp-archivio' }, h('summary', null, 'Archivio (' + archivio.length + ')'), archivio.map(riga)) : null,
  ];
}
