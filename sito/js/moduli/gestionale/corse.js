// PISTA-01 · Turni e Mini GP dal banco (bozze approvate da Salvo l'08/12/2026). Pochi tocchi, niente da spiegare:
// Oggi → «Nuovo turno» (kart, durata, codice grande) o «Mini GP» (nomi, kart, giri, un codice per tutti).
// Il turno lo chiude il sistema: al banco resta solo «Confermi?». Nel Mini GP il banco vede le righe verdi, dà la verde
// (il via vero lo dà il semaforo della pista), le bandiere, le penalità, e conferma la classifica: solo allora va ai piloti.
// Dati dal database comune (core/corse.js); in demo telefoni simulati. Il pagamento resta alla cassa.
import { h, icona, ICONE } from '../../core/ui.js';
import * as K from '../../core/corse.js';
import { CONFIG } from '../../config.js';
import { analizza, tempo as tempoA, delta } from '../../core/analisi.js';
import { testata } from './_voce.js';
import { liveDi, chiusoLive } from '../../core/livello.js';   // LIVELLI-01: bandiere e classifica live solo con Paddock Live

const st = { timer: null, pen: null, ignora: {}, messaggio: '', sel: {}, pista: null, esitoPista: null };
const slugDi = (c) => (c.dati && c.dati.slug) || c.pid;
const vai = (c, x) => c.vai('#/p/' + c.pid + '/corse' + (x ? '/' + x : ''));
const ora = (iso) => { try { return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }); } catch { return '—'; } };
const num = (t, extra = '') => h('span', { class: 'num', stile: 'font-size:' + (extra || '34px') }, t);
const btn = (testo, onClick, opz = {}) => h('button', Object.assign({ type: 'button', class: 'btn' + (opz.pieno ? ' pieno' : ''), onClick,
  stile: 'min-height:56px;padding:0 22px;font-size:18px;border-radius:999px' + (opz.stile ? ';' + opz.stile : '') }, opz.attr || {}), testo);
const chip = (testo, sel, onClick, attr = {}) => h('button', Object.assign({ type: 'button', 'aria-pressed': sel ? 'true' : 'false', onClick,
  stile: 'min-height:60px;border-radius:14px;font:inherit;font-size:18px;font-weight:' + (sel ? 700 : 600) + ';cursor:pointer;padding:6px 12px;' +
    (sel ? 'background:var(--ink);color:var(--on-ink);border:0' : 'background:var(--bg);color:var(--ink);border:1px solid var(--line2)') }, attr), testo);
const pannello = (figli, stile = '') => h('section', { stile: 'background:var(--bg);border-radius:20px;padding:20px 24px;' + stile }, figli);
const etichetta = (t) => h('h2', { stile: 'margin:0 0 12px;font-size:17px;font-weight:600;color:var(--ink);letter-spacing:-.01em' }, t);
const pill = (t, tipo) => h('span', { stile: 'font-size:14px;font-weight:600;border-radius:999px;padding:4px 12px;white-space:nowrap;background:var(--' + tipo + '-bg);color:var(--' + tipo + ')' }, t);

const metti = (box, ...x) => box.replaceChildren(...x.flat(Infinity).filter(v => v != null && v !== false));
/** Ripete la lettura finché la pagina resta aperta. */
function ripeti(box, ms, fn) {
  clearTimeout(st.timer);
  let primo = true;
  const giro = async () => {
    if (!primo && !document.body.contains(box)) return;   // pagina lasciata: si smette
    primo = false;
    try { await fn(); } catch (e) { metti(box, h('p', { class: 'testo2', role: 'alert' }, 'Non riesco a leggere i dati: ' + e.message)); }
    st.timer = setTimeout(giro, ms);
  };
  giro();
}
async function fai(c, azione, poi) {
  try { await azione(); } catch (e) { st.messaggio = e.message; c.ridisegna(); return; }
  if (poi) poi(); else c.ridisegna();
}
const avviso = () => null; // gli errori li mostra paginaCorse in cima alla pagina

// ───────── In pista ora, anche nella home del Manager ─────────
// HOME-IN-PISTA (Salvo 16/12/2026 19:25): «se ho un cliente che sta facendo un turno e torno nella home per aprire un altro turno,
// devo vedere i turni che ci sono in essere in quel momento». Stessi dati e stesso aggiornamento di Turni e Mini GP › Oggi.
function bloccoDaConfermare(c, x) {
  return h('section', { 'data-da-confermare': x.id, stile: 'background:var(--ok-bg);border-radius:20px;padding:18px 22px;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap' },
    h('div', { stile: 'display:flex;align-items:center;gap:14px' }, icona(ICONE.bandiera, 30, { colore: 'var(--ok)', spessore: '2' }),
      h('div', null,
        h('div', { stile: 'font-size:21px;font-weight:700' }, x.tipo === 'turno' ? 'Turno finito · ' + (x.piloti > 1 ? x.piloti + ' amici' : (x.nome || 'Cliente')) + (x.kart ? ' · kart ' + x.kart : '') : 'Mini GP finito · ' + x.piloti + ' piloti'),
        h('div', { stile: 'font-size:16px;color:var(--ok)' }, x.tipo === 'turno'
          ? (x.piloti > 1 ? 'migliore del gruppo ' + K.tempo(x.best_ms) : x.arrivo ? (x.arrivo.giri || 0) + ' giri · migliore ' + K.tempo(x.arrivo.best_ms) : 'tempo scaduto') + ' · ' + K.euro(x.prezzo_cent) + (x.piloti > 1 ? ' a testa · ' + K.euro(x.prezzo_cent * x.piloti) + ' in tutto' : '')
          : 'classifica da guardare e confermare' + (x.prezzo_cent != null ? ' · ' + K.euro(x.prezzo_cent) + ' a pilota' : '')))),
    x.tipo === 'turno'
      ? btn('Confermi?', () => fai(c, () => K.conferma(x.id), () => vai(c, x.id)), { pieno: true, attr: { 'data-conferma': x.id }, stile: 'min-width:180px;font-weight:700' })
      : btn('Apri la classifica', () => vai(c, x.id), { pieno: true }));
}
const pannelloInPista = (c, inCorso) => pannello([etichetta('In pista ora'),
  inCorso.length ? inCorso.map(x => rigaCorsa(c, x)) : h('p', { class: 'testo2', stile: 'margin:4px 0' }, 'Nessun turno in pista.')]);
const IN_CORSO = ['attesa', 'in_pista', 'verde', 'in_gara'];
/** Per la home (Pista): turni da confermare e turni in pista ora, aggiornati ogni 3 secondi. */
export function inPistaOra(c) {
  const box = h('div', { id: 'home-in-pista', stile: 'display:flex;flex-direction:column;gap:14px', 'aria-live': 'polite' }, h('p', { class: 'testo2' }, 'Carico i turni…'));
  ripeti(box, 3000, async () => {
    const l = await K.oggi(slugDi(c));
    metti(box, l.filter(x => x.corsa === 'da_confermare').map(x => bloccoDaConfermare(c, x)), pannelloInPista(c, l.filter(x => IN_CORSO.includes(x.corsa))));
  });
  return box;
}

// ───────── Oggi ─────────
function oggi(c) {
  const box = h('div', { id: 'corse-oggi', stile: 'display:flex;flex-direction:column;gap:20px', 'aria-live': 'polite' }, h('p', { class: 'testo2' }, 'Carico…'));
  ripeti(box, 3000, async () => {
    const l = await K.oggi(slugDi(c));
    const daConf = l.filter(x => x.corsa === 'da_confermare');
    const inCorso = l.filter(x => IN_CORSO.includes(x.corsa));
    const fatti = l.filter(x => x.corsa === 'confermata');
    metti(box, 
      avviso(),
      daConf.map(x => bloccoDaConfermare(c, x)),
      h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px' },
        h('a', { id: 'corse-nuovo-turno', href: '#/p/' + c.pid + '/corse/turno', stile: 'text-decoration:none;min-height:130px;border-radius:24px;background:var(--ink);color:var(--on-ink);display:flex;flex-direction:column;justify-content:center;padding:0 28px;gap:4px' },
          h('span', { stile: 'font-size:32px;font-weight:700;letter-spacing:-.02em' }, 'Nuovo turno'), h('span', { stile: 'font-size:16px;opacity:.75' }, 'Un cliente, un kart, un codice')),
        h('a', { id: 'corse-nuovo-gp', href: '#/p/' + c.pid + '/corse/minigp', stile: 'text-decoration:none;min-height:130px;border-radius:24px;background:var(--bg);color:var(--ink);border:2px solid var(--ink);display:flex;flex-direction:column;justify-content:center;padding:0 28px;gap:4px' },
          h('span', { stile: 'font-size:32px;font-weight:700;letter-spacing:-.02em' }, 'Mini GP'), h('span', { stile: 'font-size:16px;color:var(--ink2)' }, 'Gara fra amici, un codice per tutti'))),
      pannelloInPista(c, inCorso),
      fatti.length ? pannello([etichetta('Fatti oggi'), fatti.map(x => h('a', { href: '#/p/' + c.pid + '/corse/' + x.id, stile: 'display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line);color:var(--ink);text-decoration:none' },
        h('span', null, (x.tipo === 'turno' ? 'Turno · ' + (x.nome || 'Cliente') + (x.kart ? ' · kart ' + x.kart : '') : 'Mini GP · ' + x.piloti + ' piloti')),
        h('span', { class: 'testo2' }, ora(x.finita_il) + ' · riepilogo')))]) : null,
      h('div', { class: 'ikm-tessere' },
        h('a', { href: '#/p/' + c.pid + '/corse/clienti', id: 'corse-clienti', class: 'ikm-tessera' }, icona(ICONE.clienti, 22), h('span', null, h('b', null, 'Clienti della pista'), h('span', null, 'Cerca per nome, storico e giro migliore'))),
        h('a', { href: '#/p/' + c.pid + '/corse/listino', id: 'corse-listino', class: 'ikm-tessera' }, icona(ICONE.mezzi, 22), h('span', null, h('b', null, 'Listino'), h('span', null, 'Kart, durate e prezzi · si paga alla cassa'))),
        h('a', { href: urlTiming(slugDi(c)), id: 'corse-keitiming-link', class: 'ikm-tessera' }, icona(ICONE.bandiera, 22), h('span', null, h('b', null, 'KeiTiming'), h('span', null, 'Cronometraggio con i transponder · abbinamenti, giri e classifiche')))));
  });
  return box;
}
function rigaCorsa(c, x) {
  let destra;
  if (x.tipo === 'turno' && x.corsa === 'in_pista' && x.via_il) {
    const resta = Math.max(0, x.durata_min * 60000 - (Date.now() - Date.parse(x.via_il)));
    destra = [h('span', { class: 'testo2' }, 'mancano'), num(Math.floor(resta / 60000) + ':' + String(Math.floor(resta / 1000) % 60).padStart(2, '0')), pill('in pista', 'ok')];
  } else if (x.corsa === 'attesa') destra = [num(x.codice, '30px'), pill(x.serve_ok_genitore ? 'serve l’ok del genitore' : 'da avviare', 'warn')];
  else destra = [pill(x.corsa === 'verde' ? 'bandiera verde' : 'in gara', 'ok')];
  return h('a', { href: '#/p/' + c.pid + '/corse/' + x.id, 'data-corsa': x.id, stile: 'display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:12px 0;border-top:1px solid var(--line);color:var(--ink);text-decoration:none' },
    h('span', { stile: 'display:flex;align-items:center;gap:16px' },
      x.tipo === 'turno' ? num(x.kart || '—', '30px') : icona(ICONE.bandiera, 26),
      h('span', { stile: 'font-size:18px;font-weight:600' }, x.tipo === 'turno' ? (x.piloti > 1 ? 'Turno di gruppo · ' + (x.entrati || 0) + ' su ' + x.piloti + ' entrati' : x.corsa === 'attesa' && (!x.nome || x.nome === 'Cliente') ? 'In attesa del codice' : x.nome) : 'Mini GP · ' + x.piloti + ' piloti'),
      h('span', { class: 'testo2' }, x.tipo === 'turno' ? [x.categoria, x.durata_min + ' minuti'].filter(Boolean).join(' · ') : [x.categoria, x.durata_min ? x.durata_min + ' minuti' : x.giri + ' giri'].filter(Boolean).join(' · '))),
    h('span', { stile: 'display:flex;align-items:center;gap:14px' }, destra));
}

// ───────── Nuovo turno ─────────
function nuovoTurno(c) {
  const box = h('div', { id: 'corse-turno', stile: 'display:flex;flex-direction:column;gap:20px' }, h('p', { class: 'testo2' }, 'Carico il listino…'));
  const s = st.sel;
  K.listino(slugDi(c)).then(l => {
    const cat = [...new Set(l.map(x => x.categoria))];
    const disegna = () => {
      if (!cat.includes(s.cat)) s.cat = cat[0];
      const durate = l.filter(x => x.categoria === s.cat);
      if (!durate.some(x => x.durata_min === s.dur)) s.dur = durate[0] && durate[0].durata_min;
      const scelta = durate.find(x => x.durata_min === s.dur);
      metti(box, 
        avviso(),
        !l.length ? h('p', { class: 'testo2' }, 'Il listino è vuoto: ', h('a', { href: '#/p/' + c.pid + '/corse/listino' }, 'scrivi prima kart, durate e prezzi'), '.') : null,
        h('div', { class: 'ikm-due' }, h('div', { class: 'ikm-scelte' },
        pannello([etichetta('Kart'), h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px' },
          cat.map(k => chip(k, k === s.cat, () => { s.cat = k; disegna(); }, { 'data-cat': k })))]),
        pannello([etichetta('Durata'), h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px' },
          durate.map(x => chip([h('span', { stile: 'display:block' }, x.durata_min + ' minuti'), h('span', { stile: 'display:block;font-weight:400;opacity:.8' }, K.euro(x.prezzo_cent))],
            x.durata_min === s.dur, () => { s.dur = x.durata_min; disegna(); }, { 'data-dur': x.durata_min })))]),
        pannello([etichetta('Chi gira'), h('div', { class: 'ik-seg', role: 'group', 'aria-label': 'Chi gira' },
            h('button', { type: 'button', 'aria-pressed': !s.gruppo ? 'true' : 'false', 'aria-checked': !s.gruppo ? 'true' : 'false', 'data-chi': 'uno', onClick: () => { s.gruppo = false; disegna(); } }, 'Un cliente'),
            h('button', { type: 'button', 'aria-pressed': s.gruppo ? 'true' : 'false', 'aria-checked': s.gruppo ? 'true' : 'false', 'data-chi': 'gruppo', onClick: () => { s.gruppo = true; disegna(); } }, 'Gruppo di amici')),
          s.gruppo ? h('div', { stile: 'margin-top:14px' }, h('label', { for: 'ct-nomi', stile: 'display:block;margin-bottom:6px' }, 'Nome e cognome, uno per riga (oppure solo quanti sono)'),
            h('textarea', { id: 'ct-nomi', rows: '4', placeholder: 'Mario Rossi\nLuca Bianchi', autocomplete: 'off', onInput: e => { s.gnomi = e.target.value; totale(); }, stile: 'width:100%;max-width:520px;box-sizing:border-box;border:1px solid var(--line2);border-radius:14px;padding:10px 14px;font:inherit;font-size:18px;background:var(--bg);color:var(--ink)' }, s.gnomi || ''),
            h('div', { stile: 'display:flex;align-items:center;gap:10px;margin-top:8px' }, h('label', { for: 'ct-quanti' }, 'Senza nomi, quanti sono:'),
              h('input', { id: 'ct-quanti', inputmode: 'numeric', value: s.gquanti || '', onInput: e => { s.gquanti = parseInt(e.target.value, 10) || null; totale(); }, stile: 'width:80px;height:48px;border-radius:12px;border:1px solid var(--line2);font:inherit;font-size:20px;text-align:center;background:var(--bg);color:var(--ink)' })),
            h('p', { class: 'testo2', stile: 'margin:8px 0 0' }, 'Tutti scrivono lo stesso codice e toccano il loro nome. Ognuno gira per conto suo: niente gara.')) : null])),
        h('aside', { class: 'ikm-riepilogo', 'aria-label': 'Riepilogo del turno' },
          h('div', { class: 'ikm-riep-tit' }, scelta ? s.cat + ' · ' + scelta.durata_min + ' minuti' : 'Scegli kart e durata'),
          scelta ? h('div', { id: 'ct-totale', class: 'num', stile: 'font-size:56px' }, K.euro(scelta.prezzo_cent)) : null,
          h('div', { id: 'ct-dett', class: 'testo2' }, 'si paga alla cassa'),
          h('label', { for: 'ct-kart', stile: 'font-size:15px;font-weight:600;margin-top:6px' }, s.gruppo ? 'Kart, se è uno solo' : 'Numero del kart, se lo sai'),
          h('input', { id: 'ct-kart', inputmode: 'numeric', maxlength: '4', value: s.kart || '', onInput: e => { s.kart = e.target.value.replace(/[^0-9A-Za-z]/g, ''); },
            stile: 'width:100%;box-sizing:border-box;height:56px;border-radius:14px;border:1px solid var(--line2);font:inherit;font-size:24px;text-align:center;background:var(--bg);color:var(--ink)' }),
          btn('Crea il turno', () => fai(c, async () => {
          const r = await K.creaTurno(slugDi(c), s.cat, s.dur, s.kart || null, s.gruppo ? (s.gnomi || '') : null, s.gruppo ? (s.gquanti || null) : null);
          s.kart = ''; s.gnomi = ''; s.gquanti = null; vai(c, r.id);
        }, () => {}), { pieno: true, attr: { id: 'ct-crea', disabled: scelta ? null : true }, stile: 'min-height:64px;font-size:20px;font-weight:700;width:100%' }))));
      totale();
    };
    // Gruppo: il totale è il prezzo a testa per quanti girano (nomi scritti, se no il numero).
    const totale = () => {
      const scelta = l.find(x => x.categoria === s.cat && x.durata_min === s.dur);
      const tot = box.querySelector('#ct-totale'), dett = box.querySelector('#ct-dett'), b = box.querySelector('#ct-crea');
      if (!scelta || !tot) return;
      const nomi = (s.gnomi || '').split('\n').map(x => x.trim()).filter(Boolean).length;
      const n = s.gruppo ? (nomi || s.gquanti || 0) : 1;
      const p = scelta.prezzo_cent;
      if (s.gruppo && n > 1) {
        tot.textContent = K.euro(p * n);
        dett.textContent = n + ' piloti × ' + K.euro(p) + ' · si paga alla cassa';
      } else {
        tot.textContent = K.euro(p);
        dett.textContent = s.gruppo ? K.euro(p) + ' a testa · scrivi chi gira · si paga alla cassa' : 'si paga alla cassa';
      }
      if (b) b.textContent = 'Crea il turno · ' + tot.textContent;
    };
    disegna();
  }, e => metti(box, h('p', { role: 'alert' }, 'Listino non disponibile: ' + e.message)));
  return box;
}

// ───────── Listino ─────────
function listino(c) {
  const box = h('div', { id: 'corse-listino', stile: 'display:flex;flex-direction:column;gap:16px' }, h('p', { class: 'testo2' }, 'Carico…'));
  Promise.all([K.listino(slugDi(c)), K.listinoGP(slugDi(c))]).then(([l, lgp]) => {
    const righe = l.map(x => ({ ...x }));
    const gp = {}; for (const x of lgp) gp[x.categoria] = x.prezzo_cent;
    const euroCampo = (v) => v == null ? '' : (v / 100).toFixed(2).replace('.', ',');
    const centesimi = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : Math.round(n * 100); };
    const disegna = () => metti(box, 
      avviso(),
      h('p', { class: 'testo2', stile: 'margin:0' }, 'I prezzi li decide la pista; il cliente paga alla cassa.'),
      pannello([etichetta('TURNI · UNA RIGA PER KART E DURATA'), righe.map((r, i) => h('div', { 'data-riga-listino': i, stile: 'display:grid;grid-template-columns:minmax(0,1.5fr) minmax(64px,.7fr) minmax(100px,1fr) auto;gap:10px;align-items:end;padding:8px 0;border-top:1px solid var(--line)' },
        campo('Kart', 'li-cat-' + i, r.categoria, v => { r.categoria = v; }),
        campo('Minuti', 'li-dur-' + i, r.durata_min, v => { r.durata_min = parseInt(v, 10) || null; }, 'numeric'),
        campo('Prezzo €', 'li-prz-' + i, euroCampo(r.prezzo_cent), v => { r.prezzo_cent = centesimi(v); }, 'decimal'),
        h('button', { type: 'button', class: 'btn', 'aria-label': 'Togli la riga', onClick: () => { righe.splice(i, 1); disegna(); } }, '−'))),
        h('div', { stile: 'display:flex;gap:10px;margin-top:12px;flex-wrap:wrap' },
          btn('+ Aggiungi una riga', () => { righe.push({ categoria: (righe[righe.length - 1] || {}).categoria || '', durata_min: 10, prezzo_cent: null }); disegna(); }),
          )]),
      /* Mini GP: un prezzo a pilota per ogni kart del listino (vuoto = nessun prezzo, mai zero) */
      pannello([etichetta('MINI GP · PREZZO A PILOTA'),
        h('p', { class: 'testo2', stile: 'margin:0 0 6px' }, 'Uno per kart, uguale a giri o a tempo. Lascia vuoto se quel kart non fa Mini GP a prezzo fisso.'),
        [...new Set(righe.map(r => (r.categoria || '').trim()).filter(Boolean).concat(Object.keys(gp)))].map((k, i) =>
          h('div', { 'data-riga-gp': k, stile: 'display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:10px;align-items:end;padding:8px 0;border-top:1px solid var(--line)' },
            h('div', { stile: 'font-size:18px;font-weight:600;padding-bottom:12px' }, k),
            campo('Prezzo a pilota €', 'li-gp-' + i, euroCampo(gp[k]), v => { gp[k] = centesimi(v); }, 'decimal')))]),
      h('div', null, btn('Salva il listino', () => {
        const ok = righe.filter(r => r.categoria && r.categoria.trim() && r.durata_min && r.prezzo_cent != null);
        const cat = new Set(ok.map(r => r.categoria.trim()));
        /* LASCARI-DEMO-07: le formule che stanno solo nel listino Mini GP (es. «GP1 · 10 giri») non si perdono salvando i turni */
        const formule = new Set(lgp.map(x => x.categoria).filter(k => !l.some(x => x.categoria === k)));
        const okGP = Object.entries(gp).filter(([k, v]) => v != null && (cat.has(k) || formule.has(k) || !ok.length)).map(([categoria, prezzo_cent]) => ({ categoria, prezzo_cent }));
        fai(c, async () => {
          await K.impostaListino(slugDi(c), ok.map(r => ({ categoria: r.categoria.trim(), durata_min: r.durata_min, prezzo_cent: r.prezzo_cent })));
          await K.impostaListinoGP(slugDi(c), okGP);
        }, () => { vai(c, ''); });
      }, { pieno: true, attr: { id: 'li-salva' }, stile: 'min-height:64px;font-size:20px;font-weight:700' })));
    disegna();
  }, e => metti(box, h('p', { role: 'alert' }, 'Listino non disponibile: ' + e.message)));
  return box;
}
function campo(et, id, v, onv, mode) {
  return h('div', { class: 'campo' }, h('label', { for: id }, et),
    h('input', { id, value: v == null ? '' : String(v), inputmode: mode || null, onInput: e => onv(e.target.value), stile: 'min-height:48px;font-size:18px;width:100%;box-sizing:border-box;min-width:0' }));
}

// ───────── Clienti della pista: ricerca per nome, storico su questa pista ─────────
const dataIt = (d) => { try { return new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return d || '—'; } };
function clientiPista(c) {
  const s = st.sel;
  const box = h('div', { id: 'corse-cli', stile: 'display:flex;flex-direction:column;gap:16px' });
  const elenco = h('div', { id: 'cli-elenco', 'aria-live': 'polite' }, h('p', { class: 'testo2' }, 'Carico…'));
  let t = null;
  const cerca = () => K.clienti(slugDi(c), s.cli || '').then(l => metti(elenco,
    l.length ? pannello(l.map(x => h('div', { stile: 'border-top:1px solid var(--line)' },
      h('button', { type: 'button', 'data-cliente': x.utente, onClick: () => { s.cliAperto = s.cliAperto === x.utente ? null : x.utente; cerca(); },
        stile: 'width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 0;background:none;border:0;font:inherit;color:var(--ink);cursor:pointer;text-align:left' },
        h('span', { stile: 'font-size:19px;font-weight:600' }, x.nome),
        h('span', { class: 'testo2', stile: 'display:flex;gap:16px;flex-wrap:wrap;justify-content:flex-end' },
          h('span', null, x.corse + (x.corse === 1 ? ' uscita' : ' uscite')), h('span', null, 'ultima ' + dataIt(x.ultima)), h('span', null, 'migliore ' + K.tempo(x.best_ms)))),
      s.cliAperto === x.utente ? storicoCliente(c, x) : null)))
      : h('p', { class: 'testo2' }, s.cli ? 'Nessun cliente con questo nome su questa pista.' : 'Ancora nessun cliente: compaiono dopo il primo turno o Mini GP.')),
    e => metti(elenco, h('p', { role: 'alert' }, 'Non riesco a leggere i clienti: ' + e.message)));
  metti(box,
    h('p', { class: 'testo2', stile: 'margin:0' }, 'Chi ha girato qui con un turno o un Mini GP. Solo nome e tempi su questa pista: niente email né telefono.'),
    h('div', null, h('label', { for: 'cli-cerca', class: 'vh' }, 'Cerca per nome'),
      h('input', { id: 'cli-cerca', type: 'search', placeholder: 'Cerca per nome', value: s.cli || '', autocomplete: 'off',
        onInput: e => { s.cli = e.target.value; clearTimeout(t); t = setTimeout(cerca, 250); },
        stile: 'width:100%;max-width:520px;box-sizing:border-box;min-height:56px;border-radius:14px;border:1px solid var(--line2);padding:0 16px;font:inherit;font-size:19px' })),
    elenco);
  cerca();
  return box;
}
function storicoCliente(c, x) {
  const d = h('div', { 'data-storico': x.utente, stile: 'padding:0 0 14px' }, h('p', { class: 'testo2' }, 'Carico lo storico…'));
  K.storico(slugDi(c), x.utente).then(l => metti(d, l.map(r => h('div', { stile: 'display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 12px;margin-top:6px;border-radius:12px;background:var(--surf)' },
    h('span', null, dataIt(r.giorno) + ' · ' + (r.tipo === 'minigp' ? 'Mini GP' + (r.pos ? ' · ' + r.pos + '° su ' + r.piloti : '') : 'Turno' + (r.durata_min ? ' ' + r.durata_min + ' min' : '')) + (r.categoria ? ' · ' + r.categoria : '') + (r.kart ? ' · kart ' + r.kart : '')),
    h('span', null, (r.giri != null ? r.giri + ' giri · ' : '') + 'migliore ' + K.tempo(r.best_ms))))), e => metti(d, h('p', { role: 'alert' }, e.message)));
  return d;
}

// ───────── Nuovo Mini GP ─────────
/* Nuovo Mini GP (ridisegnato l'08/12/2026, Salvo «sistema la configurazione del mini gp»): una colonna leggibile su tablet,
   quanti piloti con il contatore e i nomi solo se servono, kart, giri o tempo in un controllo a due metà, riepilogo e tasto in fondo. */
const RIGA = 'display:flex;align-items:center;gap:14px;flex-wrap:wrap';
const tondo = (aria, testo, onClick, dis) => h('button', { type: 'button', class: 'btn', 'aria-label': aria, onClick, disabled: dis ? true : null,
  stile: 'width:64px;height:64px;border-radius:999px;font-size:28px;font-weight:600;padding:0;flex:none;display:inline-flex;align-items:center;justify-content:center' }, testo);
function contatore(id, valore, unita, meno, piu, extra) {
  return h('div', { stile: RIGA },
    tondo(meno[0], '−', meno[1], meno[2]),
    h('span', { stile: 'display:inline-flex;align-items:baseline;gap:8px;min-width:150px;justify-content:center' },
      h('span', { id, class: 'num', stile: 'font-size:56px;line-height:1' }, String(valore)), h('span', { stile: 'font-size:20px;font-weight:600' }, unita)),
    tondo(piu[0], '+', piu[1], piu[2]), extra || null);
}
function nuovoGP(c) {
  const s = st.sel; s.giri = s.giri || 15; s.minuti = s.minuti || 10; s.quanti = s.quanti || 4;
  const box = h('div', { id: 'corse-gp', stile: 'display:flex;flex-direction:column;gap:16px;max-width:760px' }, h('p', { class: 'testo2' }, 'Carico…'));
  Promise.all([K.listino(slugDi(c)), K.listinoGP(slugDi(c)).catch(() => [])]).then(([l, lgp]) => {
    const cat = [...new Set(l.map(x => x.categoria).concat(lgp.map(x => x.categoria)))];
    if (cat.length && !cat.includes(s.gcat)) s.gcat = cat[0];
    /* Una formula con i giri nel nome («GP1 · 10 giri») li imposta quando la si sceglie; restano modificabili */
    const giriDi = (k) => { const m = /(\d+)\s*giri\b/i.exec(k); return m ? Math.min(200, Math.max(1, Number(m[1]))) : null; };
    const nomi = () => String(s.nomi || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const disegna = () => {
      const n = nomi().length, conNomi = n > 0, piloti = conNomi ? n : s.quanti;
      const ok = piloti >= 2 && piloti <= 40;
      const prezzo = (lgp.find(x => x.categoria === s.gcat) || {}).prezzo_cent;
      const fine = s.aTempo ? s.minuti + (s.minuti === 1 ? ' minuto' : ' minuti') : s.giri + (s.giri === 1 ? ' giro' : ' giri');
      metti(box,
        avviso(),
        pannello([etichetta('1 · PILOTI'),
          conNomi
            ? h('p', { id: 'gp-dai-nomi', stile: 'margin:0;font-size:20px;font-weight:600' }, n + (n === 1 ? ' pilota' : ' piloti') + ' dai nomi scritti sotto')
            : contatore('gp-quanti', s.quanti, 'piloti', ['Un pilota in meno', () => { s.quanti = Math.max(2, s.quanti - 1); disegna(); }, s.quanti <= 2],
                ['Un pilota in più', () => { s.quanti = Math.min(40, s.quanti + 1); disegna(); }, s.quanti >= 40]),
          s.nomiAperti || conNomi
            ? h('div', { stile: 'margin-top:14px' },
                h('label', { for: 'gp-nomi', stile: 'display:block;margin-bottom:6px;font-weight:600' }, 'Nomi, uno per riga'),
                h('textarea', { id: 'gp-nomi', rows: String(Math.min(Math.max(n + 1, 4), 10)), placeholder: 'Mario Rossi\nGiulia Neri',
                  /* COLLAUDO-PERGUSA D9 (15/12/2026): il conteggio dei piloti si aggiorna a ogni nome, non solo passando da 0 a 1 */
                  onInput: e => { const prima = nomi().length; s.nomi = e.target.value; if (nomi().length !== prima) { const pos = e.target.selectionStart; disegna(); const t = document.getElementById('gp-nomi'); if (t) { t.focus(); const p = Math.min(pos == null ? t.value.length : pos, t.value.length); t.setSelectionRange(p, p); } } },
                  stile: 'width:100%;box-sizing:border-box;border:1px solid var(--line2);border-radius:14px;padding:12px 14px;font:inherit;font-size:19px;line-height:1.5' }, s.nomi || ''),
                h('p', { class: 'testo2', stile: 'margin:6px 0 0' }, 'Sul telefono ognuno tocca il suo nome.'))
            : h('p', { stile: 'margin:12px 0 0' }, h('button', { type: 'button', id: 'gp-nomi-apri', class: 'btn', onClick: () => { s.nomiAperti = true; disegna(); const t = document.getElementById('gp-nomi'); if (t) t.focus(); },
                stile: 'min-height:48px;padding:0 18px;border-radius:999px;font-size:16px' }, 'Scrivi i nomi (facoltativo)'),
                h('span', { class: 'testo2', stile: 'margin-left:10px' }, 'senza nomi: Pilota 1, Pilota 2…'))]),
        cat.length ? pannello([etichetta('2 · KART'), h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' },
          cat.map(k => chip(k, k === s.gcat, () => { s.gcat = k; const g = giriDi(k); if (g) { s.giri = g; s.aTempo = false; } disegna(); }, { 'data-gcat': k })))]) : null,
        pannello([etichetta((cat.length ? '3' : '2') + ' · COME FINISCE'),
          h('div', { role: 'group', 'aria-label': 'Come finisce', stile: 'display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px;border-radius:16px;background:var(--surf);margin-bottom:16px' },
            ['giri', 'tempo'].map(m => { const sel = m === 'tempo' ? !!s.aTempo : !s.aTempo;
              return h('button', { type: 'button', 'data-modo': m, 'aria-pressed': sel ? 'true' : 'false', onClick: () => { s.aTempo = m === 'tempo'; disegna(); },
                stile: 'min-height:56px;border:0;border-radius:12px;font:inherit;font-size:18px;cursor:pointer;' + (sel ? 'background:var(--bg);color:var(--ink);font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,.12)' : 'background:transparent;color:var(--ink2);font-weight:600') },
                m === 'giri' ? 'A giri' : 'A tempo'); })),
          s.aTempo
            ? contatore('gp-minuti', s.minuti, 'minuti', ['Un minuto in meno', () => { s.minuti = Math.max(1, s.minuti - 1); disegna(); }, s.minuti <= 1],
                ['Un minuto in più', () => { s.minuti = Math.min(60, s.minuti + 1); disegna(); }, s.minuti >= 60])
            : contatore('gp-giri', s.giri, 'giri', ['Un giro in meno', () => { s.giri = Math.max(1, s.giri - 1); disegna(); }, s.giri <= 1],
                ['Un giro in più', () => { s.giri = Math.min(200, s.giri + 1); disegna(); }, s.giri >= 200]),
          h('p', { class: 'testo2', stile: 'margin:12px 0 0' }, s.aTempo
            ? 'Dal via. Finito il tempo, ognuno chiude al passaggio successivo sul traguardo. Prima, i giri di allineamento.'
            : 'Più i giri di allineamento, decisi dalla lunghezza della pista.')]),
        h('div', { id: 'gp-riepilogo', stile: 'position:sticky;bottom:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 20px;border-radius:20px;background:var(--surf);box-shadow:0 -6px 20px rgba(0,0,0,.08)' },
          h('div', null,
            h('div', { stile: 'font-size:20px;font-weight:700' }, [piloti + ' piloti', s.gcat, fine].filter(Boolean).join(' · ')),
            h('div', { id: 'gp-prezzo', stile: 'font-size:17px;margin-top:2px' }, prezzo != null
              ? [K.euro(prezzo) + ' a pilota · ', h('b', null, 'totale ' + K.euro(prezzo * piloti)), ' alla cassa']
              : ['Prezzo del Mini GP non nel listino · ', h('a', { href: '#/p/' + c.pid + '/corse/listino' }, 'scrivilo')]),
            h('div', { class: 'testo2' }, ok ? 'Il codice e il QR compaiono subito dopo.' : 'Servono da 2 a 40 piloti.')),
          btn('Crea il Mini GP', () => fai(c, async () => {
            const r = await K.creaMiniGP(slugDi(c), s.nomi || '', conNomi ? null : s.quanti, s.gcat || null, s.giri, s.aTempo ? s.minuti : null);
            s.nomi = ''; s.nomiAperti = false; vai(c, r.id);
          }, () => {}), { pieno: true, attr: { id: 'gp-crea', disabled: ok ? null : true }, stile: 'min-height:64px;min-width:220px;font-size:20px;font-weight:700' })));
    };
    disegna();
  }, e => metti(box, h('p', { role: 'alert' }, e.message)));
  return box;
}

// ───────── Una corsa: codice, gara, classifica ─────────
// QR accanto al codice (Salvo, 08/12/2026: «sia il codice che il QR», il codice resta in primo piano). Il QR apre KartLab Rental
// con il codice già scritto (…/app-rental/?codice=12345). La libreria si carica solo qui, non nella pagina pubblica (peso T7).
export const LINK_QR = (cod) => 'https://kartlabpro.com/app-rental/?codice=' + encodeURIComponent(cod);
const qrCache = {};
function qrCodice(cod) {
  const img = h('img', { id: 'corsa-qr', alt: 'QR: apre KartLab Rental con il codice ' + cod, width: 150, height: 150,
    stile: 'width:150px;height:150px;background:#FFFFFF;border-radius:12px;padding:8px;box-sizing:content-box;visibility:hidden' });
  const metti_ = (u) => { img.src = u; img.style.visibility = 'visible'; img.dataset.link = LINK_QR(cod); };
  if (qrCache[cod]) metti_(qrCache[cod]);
  else import('../../vendor/qrcode.js').then(({ default: qrcode }) => {
    const q = qrcode(0, 'M'); q.addData(LINK_QR(cod)); q.make();
    const svg = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    qrCache[cod] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); metti_(qrCache[cod]);
  }).catch(() => { img.remove(); });   // senza QR resta il codice, che basta
  return img;
}
function codiceGrande(g) {
  return h('section', { stile: 'background:var(--ink);color:var(--on-ink);border-radius:20px;padding:26px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center' },
    h('span', { stile: 'font-size:16px;opacity:.75' }, g.tipo === 'turno'
      ? [g.categoria, g.durata_min && g.durata_min + ' minuti', g.kart && 'kart ' + g.kart, K.euro(g.prezzo_cent)].filter(Boolean).join(' · ')
      : ['Mini GP', g.piloti.length + ' piloti', g.categoria, g.giri + ' giri'].filter(Boolean).join(' · ')),
    h('span', { stile: 'font-size:15px;font-weight:600;letter-spacing:.08em;opacity:.75' }, g.tipo === 'turno' ? 'CODICE DEL TURNO' : 'UN CODICE PER TUTTI'),
    h('div', { stile: 'display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:22px' },
      h('span', { id: 'corsa-codice', class: 'num', stile: 'font-size:clamp(90px,14vw,150px);line-height:.9;letter-spacing:.04em' }, g.codice),
      qrCodice(g.codice)),
    h('ol', { stile: 'margin:6px 0 0;padding-left:22px;text-align:left;font-size:18px;line-height:1.6' },
      h('li', null, 'Apri KartLab Rental ed entra con il tuo account'), h('li', null, 'Tocca «Ho un codice» e scrivi ' + g.codice),
      /* senza nomi scritti dal banco il pilota entra con il nome del suo account, senza scegliere (15/12/2026) */
      g.piloti.some(p => !p.connesso && !/^Pilota \d+$/.test(p.nome || '')) && g.piloti.length > 1 ? h('li', null, 'Tocca il tuo nome') : null, h('li', null, 'Premi VIA · telefono sul volante')));
}
function corsa(c) {
  const box = h('div', { id: 'corsa', stile: 'display:flex;flex-direction:column;gap:18px', 'aria-live': 'polite' }, h('p', { class: 'testo2' }, 'Carico…'));
  ripeti(box, 1500, async () => {
    /* registro e «su tutta la pista» vengono da una migrazione a parte (20261215180000): se manca, il Manager resta com'era */
    const [g, reg, nPista, tr] = await Promise.all([K.stato(c.id), K.registroBandiere(c.id).catch(() => null),
      st.pista === c.id ? K.corseInPista(slugDi(c)).catch(() => null) : null,
      /* KEITIMING-01: senza la migrazione dei transponder il pannello non compare */
      K.giriTransponder(c.id).catch(() => null)]);
    g._reg = reg; g._nPista = nPista; g._tr = tr;
    metti(box, ...[avviso(), ...(g.tipo === 'turno' ? vistaTurno(c, g) : vistaGP(c, g)), rigaTiming(c, g),
    g.corsa === 'confermata' || g.corsa === 'da_confermare' ? h('a', { id: 'corsa-analisi', class: 'btn pieno', href: '#/p/' + c.pid + '/corse/analisi-' + g.id,
      stile: 'align-self:flex-start;min-height:56px;padding:0 22px;font-size:18px;border-radius:999px;display:inline-flex;align-items:center' }, 'Analisi della sessione · stampa per i piloti') : null].filter(Boolean)); });
  return box;
}
function vistaTurno(c, g) {
  if (g.piloti.length > 1) return vistaGruppo(c, g);
  const p = g.piloti[0] || {};
  if (g.corsa === 'confermata' || g.corsa === 'da_confermare') return [
    pannello([etichetta(g.corsa === 'confermata' ? 'RIEPILOGO DEL TURNO · CONFERMATO' : 'TURNO FINITO'),
      h('div', { stile: 'display:flex;gap:28px;flex-wrap:wrap;align-items:baseline' },
        h('span', { stile: 'font-size:24px;font-weight:700' }, p.nome || 'Cliente'),
        h('span', null, 'kart ', num(g.kart || '—', '28px')), h('span', null, num(String(p.giri || 0), '28px'), ' giri'),
        h('span', null, 'migliore ', num(K.tempo(p.best_ms), '28px')), h('span', { class: 'testo2' }, K.euro(g.prezzo_cent)))]),
    registroBox(g._reg),
    g.corsa === 'da_confermare' ? h('div', null, btn('Confermi?', () => fai(c, () => K.conferma(g.id)), { pieno: true, attr: { 'data-conferma': g.id }, stile: 'min-height:64px;font-size:20px;font-weight:700' }))
      : condividi(g, 'Turno a ' + nomePista(c) + ' · ' + (p.nome || '') + ' · ' + (p.giri || 0) + ' giri · migliore ' + K.tempo(p.best_ms))];
  const out = [codiceGrande(g)];
  if (p.minorenne && !p.genitore_ok) out.push(okGenitore(c, g, p));
  out.push(h('p', { stile: 'margin:0;font-size:18px' }, g.corsa === 'in_pista' ? ['In pista dalle ', ora(g.via_il), ' · ', p.nome || ''] : p.connesso ? (p.nome || 'Il cliente') + ' è entrato: aspetto il VIA.' : 'Aspetto che il cliente scriva il codice.'));
  if (g.corsa === 'in_pista') out.push(pannelloBandiere(c, g, 'BANDIERE · sul telefono di chi è in questo turno'));
  out.push(h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
    g.corsa === 'in_pista' ? btn('Chiudi adesso', () => fai(c, () => K.conferma(g.id))) : null,
    btn('Annulla il turno', () => fai(c, () => K.annulla(g.id), () => vai(c, '')), { attr: { id: 'corsa-annulla' } })));
  return out;
}
/* turno di gruppo: un codice, i nomi, ognuno gira per conto suo; ordine per giro migliore, niente gara */
function vistaGruppo(c, g) {
  const finito = g.corsa === 'confermata' || g.corsa === 'da_confermare';
  const righe = g.piloti.map(p => h('div', { 'data-amico': p.numero, stile: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 12px;margin-top:6px;border-radius:12px;background:' + (p.connesso ? 'var(--ok-bg)' : 'var(--surf)') },
    h('span', { stile: 'font-size:18px;font-weight:600' }, (finito && p.best_ms ? p.pos + '. ' : '') + p.nome),
    p.minorenne && !p.genitore_ok ? okGenitore(c, g, p)
      : h('span', { class: 'testo2' }, !p.connesso ? 'non ancora entrato' : !finito && !liveDi(c) ? 'in pista · tempi a fine turno' : [String(p.giri || 0), ' giri · migliore ', K.tempo(p.best_ms)].join(''))));
  const out = finito ? [] : [codiceGrande(g)];
  out.push(pannello([etichetta(finito ? (g.corsa === 'confermata' ? 'TURNO DI GRUPPO · CONFERMATO' : 'TURNO DI GRUPPO FINITO') : 'IN PISTA · ' + g.piloti.length + ' AMICI'), righe]));
  if (g.corsa === 'in_pista') out.push(pannelloBandiere(c, g, 'BANDIERE · su tutti i telefoni del turno'));
  if (finito) out.push(registroBox(g._reg));
  if (g.corsa === 'da_confermare') out.push(h('div', null, btn('Confermi?', () => fai(c, () => K.conferma(g.id)), { pieno: true, attr: { 'data-conferma': g.id }, stile: 'min-height:64px;font-size:20px;font-weight:700' })));
  else if (g.corsa === 'confermata') out.push(condividi(g, 'Turno a ' + nomePista(c) + '\n' + g.piloti.filter(p => p.best_ms).map(p => p.pos + '. ' + p.nome + ' · migliore ' + K.tempo(p.best_ms)).join('\n')));
  else out.push(h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
    g.corsa === 'in_pista' ? btn('Chiudi adesso', () => fai(c, () => K.conferma(g.id))) : null,
    btn('Annulla il turno', () => fai(c, () => K.annulla(g.id), () => vai(c, '')), { attr: { id: 'corsa-annulla' } })));
  return out;
}
function okGenitore(c, g, p) {
  return h('section', { 'data-ok-genitore': p.numero, stile: 'background:var(--warn-bg);border-radius:16px;padding:14px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap' },
    h('span', { stile: 'color:var(--warn);font-weight:600;flex:1 1 280px' }, (p.nome || 'Il pilota') + ' è minorenne: serve l’ok del genitore, dato a voce a te.'),
    h('label', { for: 'og-' + p.numero, class: 'vh' }, 'Nome del genitore (facoltativo)'),
    h('input', { id: 'og-' + p.numero, placeholder: 'Nome del genitore (facoltativo)', value: st.sel['og' + p.numero] || '', onInput: e => { st.sel['og' + p.numero] = e.target.value; }, stile: 'min-height:48px;border-radius:12px;border:1px solid var(--line2);padding:0 12px;font:inherit' }),
    btn('Ok del genitore', () => fai(c, () => K.okGenitore(g.id, p.numero, st.sel['og' + p.numero] || null)), { pieno: true }));
}
/* senza telefoni in pista la corsa non parte né arriva: il banco la può sempre annullare (Salvo, 08/12 16:43) */
function annullaGP(c, g) {
  return h('div', null, btn('Annulla il Mini GP', () => { if (confirm('Annullo il Mini GP? Non entra nei clienti né nella classifica.')) fai(c, () => K.annulla(g.id), () => vai(c, '')); },
    { attr: { id: 'gp-annulla' } }), h('p', { class: 'testo2', stile: 'margin:8px 0 0' },
    g.corsa === 'attesa' ? 'Se i piloti non entrano con il codice, annulla e rifallo.' : 'Il Mini GP finisce da solo quando tutti i telefoni passano il traguardo all’ultimo giro; poi «Conferma risultati». Se i kart non sono partiti con il telefono, annullalo.'));
}
function vistaGP(c, g) {
  const out = [];
  const testaGara = h('div', { stile: 'display:flex;gap:20px;align-items:baseline;flex-wrap:wrap' },
    h('span', { stile: 'font-size:20px;font-weight:700' }, 'Mini GP · codice ', num(g.codice, '28px')),
    g.via_il && g.durata_min ? h('span', { 'data-gp-tempo': '' }, ...(() => { const r = Date.parse(g.via_il) + g.durata_min * 60000 - Date.now();
      return r > 0 ? ['mancano ', num(Math.floor(r / 60000) + ':' + String(Math.floor(r / 1000) % 60).padStart(2, '0'), '28px')] : [num('ultimo giro', '28px')]; })())
      : g.via_il ? h('span', null, 'giro ', num(Math.min(Math.max(0, ...g.piloti.map(p => p.giri || 0)) + 1, g.giri) + ' / ' + g.giri, '28px')) : null,
    g.durata_min ? pill('a tempo · ' + g.durata_min + ' min', 'dec') : null,
    g.prezzo_cent != null ? pill(K.euro(g.prezzo_cent) + ' a pilota', 'ok') : null,
    g.bandiera && g.bandiera !== 'libera' ? pill('bandiera ' + g.bandiera, g.bandiera === 'gialla' ? 'warn' : g.bandiera === 'rossa' ? 'stop' : 'dec') : null);
  if (g.corsa === 'attesa') {
    out.push(codiceGrande(g));
    out.push(pannello([etichetta('ALLINEAMENTO · ' + (g.giri_allineamento || 1) + (g.giri_allineamento === 1 ? ' giro' : ' giri') + ' per agganciare GPS e traguardo'),
      g.piloti.map(p => h('div', { 'data-pilota': p.numero, stile: 'display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 12px;margin-top:6px;border-radius:12px;background:' + (p.pronto ? 'var(--ok-bg)' : 'var(--surf)') },
        h('span', { stile: 'font-size:18px;font-weight:600' }, p.nome),
        p.minorenne && !p.genitore_ok ? okGenitore(c, g, p) : pill(p.pronto ? 'pronto' : p.connesso ? 'in allineamento' : 'non ancora entrato', p.pronto ? 'ok' : p.connesso ? 'dec' : 'warn'))),
      g.tutti_pronti ? h('p', { id: 'gp-pronti', stile: 'margin:12px 0 0;font-size:20px;font-weight:700;color:var(--ok)' }, 'Tutti pronti') : null]));
    out.push(h('div', null, btn('Bandiera verde', () => fai(c, () => K.bandieraVerde(g.id)), { pieno: true, attr: { id: 'gp-verde' }, stile: 'min-height:72px;font-size:22px;font-weight:700;background:var(--ok);border-color:var(--ok)' }),
      h('p', { class: 'testo2', stile: 'margin:8px 0 0' }, 'Poi il via lo dà il semaforo della pista: il sistema lo capisce dalla partenza dei kart.')));
    out.push(annullaGP(c, g));
    return out;
  }
  out.push(testaGara);
  if (g.corsa === 'verde') out.push(h('p', { stile: 'margin:0;font-size:20px;font-weight:700' }, 'Bandiera verde: aspetto il via dal semaforo…'));
  for (const p of g.piloti.filter(p => p.falsa_partenza_ms && !st.ignora[g.id + '-' + p.numero] && !(p.penalita || []).some(x => x.motivo === 'falsa partenza')) )
    if (g.corsa !== 'confermata') out.push(h('section', { 'data-falsa': p.numero, stile: 'background:var(--warn-bg);border-radius:16px;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap' },
      h('span', { stile: 'color:var(--warn);font-size:17px' }, h('b', null, p.nome), ' si è mosso ' + (p.falsa_partenza_ms / 1000).toFixed(1).replace('.', ',') + ' s prima del gruppo. Falsa partenza?'),
      h('span', { stile: 'display:flex;gap:10px' }, btn('+5 s alla fine', () => fai(c, () => K.penalita(g.id, p.numero, 'secondi', 5, 'falsa partenza')), { pieno: true }),
        btn('Ignora', () => { st.ignora[g.id + '-' + p.numero] = true; c.ridisegna(); }))));
  const tab = h('section', { id: 'gp-classifica', stile: 'background:var(--bg);border-radius:20px;padding:6px 20px 14px;overflow-x:auto' }, h('div', { stile: 'min-width:560px' },
    h('div', { stile: 'display:grid;grid-template-columns:50px minmax(0,1fr) 60px 110px 110px 130px;gap:10px;padding:12px 0 6px;font-size:13px;font-weight:600;color:var(--ink3)' },
      ['POS', 'PILOTA', 'GIRI', 'TEMPO', 'DISTACCO', ''].map(t => h('span', null, t))),
    g.piloti.map(p => [h('div', { 'data-pos': p.pos, stile: 'display:grid;grid-template-columns:50px minmax(0,1fr) 60px 110px 110px 130px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)' },
      num(String(p.pos), '28px'),
      h('span', { stile: 'font-size:18px;font-weight:600;display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, p.nome,
        (p.penalita || []).map(x => pill(nomePen(x), x.tipo === 'nera' || x.tipo === 'drive_through' ? 'stop' : 'warn'))),
      h('span', null, String(p.giri || 0)), h('span', null, K.tempo(p.totale_ms)),
      h('span', null, p.giri_dietro ? p.giri_dietro + (p.giri_dietro === 1 ? ' giro' : ' giri') : K.distacco(p.distacco_ms)),
      g.corsa === 'confermata' ? h('span') : h('button', { type: 'button', class: 'btn', 'data-penalita': p.numero, onClick: () => { st.pen = st.pen === p.numero ? null : p.numero; c.ridisegna(); }, stile: 'min-height:44px;border-radius:999px' }, 'Penalità')),
      st.pen === p.numero && g.corsa !== 'confermata' ? pannelloPenalita(c, g, p) : null])),
    h('p', { class: 'testo2', stile: 'margin:10px 0 0;font-size:14px' }, 'Ordine: più giri, a parità il tempo totale dal via. Tempi dal GPS del telefono: indicativi.'));
  if (g.corsa === 'in_gara' || g.corsa === 'verde') {
    out.push(h('div', { stile: 'display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start' }, h('div', { stile: 'flex:999 1 560px;min-width:0' },
      liveDi(c) ? tab : chiusoLive(c, 'Classifica live durante la gara · con Paddock la vedi a fine gara', 'classifica')),
      pannelloBandiere(c, g, 'BANDIERE · su tutti i telefoni', 'A fine giri la bandiera a scacchi parte da sola sui telefoni.')));
  } else { out.push(tab); if (g.corsa === 'da_confermare' || g.corsa === 'confermata') out.push(registroBox(g._reg)); }
  if (g.corsa === 'da_confermare' || g.corsa === 'in_gara') out.push(h('div', null, btn('Conferma risultati', () => fai(c, () => K.conferma(g.id)),
    { pieno: true, attr: { id: 'gp-conferma' }, stile: 'min-height:72px;font-size:22px;font-weight:700' }),
    h('p', { class: 'testo2', stile: 'margin:8px 0 0' }, 'Fino alla conferma i piloti non vedono la classifica ufficiale.')));
  /* il banco chiude quando vuole (Salvo, 08/12 16:51: «mettimi un tasto finisci mini gp») */
  if (g.corsa === 'verde' || g.corsa === 'in_gara') out.push(h('div', null, btn('Finisci il Mini GP', () => fai(c, () => K.finisci(g.id)),
    { pieno: true, attr: { id: 'gp-finisci' }, stile: 'min-height:72px;font-size:22px;font-weight:700;background:var(--ink);color:var(--on-ink)' }),
    h('p', { class: 'testo2', stile: 'margin:8px 0 0' }, 'Bandiera a scacchi su tutti i telefoni; poi controlli la classifica e la confermi.')));
  if (g.corsa !== 'confermata') out.push(annullaGP(c, g));
  if (g.corsa === 'confermata') out.push(condividi(g, 'Mini GP a ' + nomePista(c) + '\n' + g.piloti.map(p => p.pos + '. ' + p.nome + ' · ' + (p.giri_dietro ? p.giri_dietro + ' giri' : p.pos === 1 ? K.tempo(p.totale_ms) : K.distacco(p.distacco_ms))).join('\n')));
  return out;
}
const nomePen = (x) => x.tipo === 'secondi' ? '+' + x.valore + ' s' : x.tipo === 'giro' ? '−' + x.valore + (x.valore === 1 ? ' giro' : ' giri') : x.tipo === 'drive_through' ? 'drive-through' : x.tipo === 'nera' ? 'bandiera nera' : x.tipo;
// Bandiere (PISTA-BANDIERE-TURNO, Salvo 15/12/2026): lo stesso pannello nel turno e nel Mini GP; «Su tutta la pista» manda la bandiera
// a tutti i turni e Mini GP in pista sul circuito (incidente); sotto, il registro: chi l'ha data e quando.
const BANDIERE = [['gialla', 'Gialla', 'background:#FFD60A;color:#1D1D1F;border:0'], ['rossa', 'Rossa', 'background:#B0242B;color:#fff;border:0'],
  ['scacchi', 'A scacchi', 'background:repeating-conic-gradient(#1D1D1F 0 25%,#fff 0 50%) 0 0/24px 24px;color:#1D1D1F;border:2px solid #1D1D1F'],
  ['libera', 'Pista libera · togli bandiera', '']];
const NOME_BANDIERA = { gialla: 'Gialla', rossa: 'Rossa', scacchi: 'A scacchi', libera: 'Pista libera' };
function pannelloBandiere(c, g, titolo, nota) {
  if (!liveDi(c)) return h('aside', { 'aria-label': 'Bandiere', 'data-pannello-bandiere': g.tipo, stile: 'flex:1 1 240px' }, chiusoLive(c, 'Bandiere dal Manager', 'bandiere'));
  const aperto = st.pista === g.id, esito = st.esitoPista && st.esitoPista.gara === g.id && Date.now() - Date.parse(st.esitoPista.il) < 20000 ? st.esitoPista : null;
  const n = g._nPista;
  return h('aside', { 'aria-label': 'Bandiere', 'data-pannello-bandiere': g.tipo, stile: 'flex:1 1 240px;background:var(--bg);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:10px' },
    etichetta(titolo),
    BANDIERE.map(([t, testo, stile]) => bottoneBandiera(c, g, t, testo, stile)),
    g._reg ? [
      h('button', { type: 'button', id: 'band-pista', 'aria-expanded': aperto ? 'true' : 'false', onClick: () => { st.pista = aperto ? null : g.id; st.esitoPista = null; c.ridisegna(); },
        stile: 'min-height:56px;border-radius:16px;font:inherit;font-size:18px;font-weight:700;cursor:pointer;background:var(--ink);color:var(--on-ink);border:0;margin-top:6px' },
        aperto ? 'Su tutta la pista · chiudi' : 'Su tutta la pista'),
      aperto ? h('div', { 'data-bandiere-pista': '', stile: 'display:flex;flex-direction:column;gap:10px;border:2px solid var(--ink);border-radius:16px;padding:12px' },
        h('p', { stile: 'margin:0;font-size:16px;font-weight:600' }, n == null ? 'Va a tutti i turni e i Mini GP in pista adesso.'
          : 'Va a ' + (n === 1 ? '1 corsa' : n + ' corse') + ' in pista adesso: tutti i turni e i Mini GP.'),
        BANDIERE.map(([t, testo, stile]) => bottoneBandiera(c, g, t, testo, stile, true))) : null] : null,
    esito ? h('p', { role: 'status', 'data-esito-pista': '', stile: 'margin:0;font-size:16px;font-weight:600;color:var(--ok)' },
      NOME_BANDIERA[esito.tipo] + ' su ' + (esito.corse === 1 ? '1 corsa' : esito.corse + ' corse') + ' alle ' + ora(esito.il)) : null,
    nota ? h('p', { class: 'testo2', stile: 'margin:0;font-size:14px' }, nota) : null,
    registroBox(g._reg, true));
}
function registroBox(reg, dentro) {
  if (!reg || !reg.length) return null;
  const oraS = (iso) => { try { return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Rome' }); } catch { return '—'; } };
  const righe = reg.slice(0, 8).map(x => h('li', { 'data-registro': x.tipo, stile: 'padding:6px 0;border-top:1px solid var(--line);font-size:15px;line-height:1.35' + (x.annullato ? ';opacity:.5;text-decoration:line-through' : '') },
    h('b', null, oraS(x.il) + ' · ' + (NOME_BANDIERA[x.tipo] || x.tipo)), h('br'),
    h('span', { class: 'testo2' }, x.chi + (x.su_tutta_pista ? ' · su tutta la pista' : ''))));
  const corpo = [h('h3', { stile: 'margin:6px 0 4px;font-size:15px;font-weight:600' }, 'Registro bandiere'),
    h('ol', { id: 'registro-bandiere', stile: 'list-style:none;margin:0;padding:0' }, righe),
    reg.length > 8 ? h('p', { class: 'testo2', stile: 'margin:4px 0 0;font-size:14px' }, 'e altre ' + (reg.length - 8) + ' prima') : null];
  return dentro ? h('div', null, corpo) : pannello(corpo);
}
function bottoneBandiera(c, g, tipo, testo, stile, pista) {
  const attiva = !pista && g.bandiera === tipo;
  const azione = pista ? () => fai(c, async () => { const r = await K.bandieraPista(slugDi(c), tipo);
    st.esitoPista = { gara: g.id, tipo, corse: (r && r.corse) || 0, il: new Date().toISOString() }; st.pista = null; }) : () => fai(c, () => K.bandiera(g.id, tipo));
  return h('button', { type: 'button', [pista ? 'data-bandiera-pista' : 'data-bandiera']: tipo, 'aria-pressed': attiva ? 'true' : 'false', onClick: azione,
    stile: 'min-height:' + (tipo === 'libera' ? 52 : 68) + 'px;border-radius:16px;font:inherit;font-size:20px;font-weight:700;cursor:pointer;' + (stile || 'background:var(--bg);color:var(--ink);border:1px solid var(--line2)') + (attiva ? ';outline:4px solid var(--az);outline-offset:2px' : '') },
    tipo === 'scacchi' ? h('span', { stile: 'background:#fff;padding:2px 10px;border-radius:8px' }, testo) : testo);
}
function pannelloPenalita(c, g, p) {
  const k = 'sec' + p.numero; st.sel[k] = st.sel[k] || 5;
  return h('div', { 'data-pannello-penalita': p.numero, stile: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 0 12px' },
    h('label', { for: 'pen-s-' + p.numero, class: 'vh' }, 'Secondi'),
    h('input', { id: 'pen-s-' + p.numero, inputmode: 'numeric', value: String(st.sel[k]), onInput: e => { st.sel[k] = parseInt(e.target.value, 10) || 5; }, stile: 'width:64px;min-height:44px;border-radius:10px;border:1px solid var(--line2);text-align:center;font:inherit;font-size:18px' }),
    [['secondi', 'secondi aggiunti'], ['giro', 'Giro tolto'], ['drive_through', 'Drive-through'], ['nera', 'Bandiera nera'], ['avvertimento', 'Avvertimento']].map(([t, et]) =>
      h('button', { type: 'button', class: 'btn', 'data-tipo': t, onClick: () => fai(c, () => K.penalita(g.id, p.numero, t, t === 'secondi' ? st.sel[k] : t === 'giro' ? 1 : null), () => { st.pen = null; c.ridisegna(); }), stile: 'min-height:44px;border-radius:999px' }, et)),
    (p.penalita || []).map(x => h('button', { type: 'button', class: 'btn', onClick: () => fai(c, () => K.togliEvento(g.id, x.id)), stile: 'min-height:44px;border-radius:999px' }, 'Togli ' + nomePen(x))));
}
function condividi(g, testo) {
  return h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
    btn('Stampa', () => window.print(), { attr: { id: 'corsa-stampa' } }),
    h('a', { id: 'corsa-whatsapp', class: 'btn', href: 'https://wa.me/?text=' + encodeURIComponent(testo), target: '_blank', rel: 'noopener', stile: 'min-height:56px;padding:0 22px;font-size:18px;border-radius:999px;display:inline-flex;align-items:center' }, 'Manda su WhatsApp'));
}
const nomePista = (c) => (c.dati && c.dati.nomeCircuito) || c.F.nomePartner(c.pid) || 'la pista';

// ───────── KEITIMING-01 · collegamento a KeiTiming (Salvo, 18/12/2026: «un keiTiming collegato a KeiPaddock, un'entità a sé») ─────────
// Abbinamenti, giri, classifiche, transponder e decoder si gestiscono in KeiTiming (/timing/), con lo stesso accesso.
// Qui solo una riga con il giro migliore dai transponder e il tasto per aprire la corsa in KeiTiming.
const demoQ = () => (CONFIG.modo === 'reale' ? '' : '?demo');
export const urlTiming = (slug, gara) => 'timing/' + demoQ() + '#/p/' + encodeURIComponent(slug) + (gara ? '/c/' + gara : '');
function rigaTiming(c, g) {
  if (!g._tr || g.corsa === 'annullata') return null;
  const ok = g._tr.filter(t => t.best_ms != null), best = ok.length ? ok.reduce((a, t) => (t.best_ms < a.best_ms ? t : a)) : null;
  const abbinati = g._tr.filter(t => t.transponder).length;
  return h('div', { id: 'corsa-keitiming', class: 'pannello', stile: 'padding:14px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap' },
    h('span', { stile: 'display:flex;flex-direction:column;gap:2px' }, h('b', { stile: 'font-size:16px' }, 'Tempi KeiTiming'),
      h('span', { class: 'testo2' }, abbinati ? abbinati + (abbinati === 1 ? ' pilota' : ' piloti') + ' con transponder' : 'Nessun transponder abbinato')),
    h('span', { stile: 'display:flex;gap:14px;align-items:center;flex-wrap:wrap' },
      best ? h('span', null, 'migliore ', h('span', { 'data-tr-best': '' }, num(K.tempo(best.best_ms), '24px')), g._tr.length > 1 ? h('span', { class: 'testo2' }, ' · ' + (best.nome || 'Pilota ' + best.numero)) : null) : null,
      h('a', { id: 'corsa-apri-keitiming', class: 'btn pieno', href: urlTiming(slugDi(c), g.id), stile: 'min-height:48px;border-radius:999px;display:inline-flex;align-items:center' }, 'Apri in KeiTiming')));
}

const VISTE = { turno: ['Nuovo turno', nuovoTurno], minigp: ['Mini GP', nuovoGP], listino: ['Listino', listino], clienti: ['Clienti della pista', clientiPista] };
// ───────── Analisi della sessione (PISTA-01, Salvo 08/12/2026 18:57) ─────────
// Una scheda per pilota: cosa ha fatto bene, cosa no, cosa migliorare. Si stampa tutta o una alla volta (o «Salva come PDF»).
const CSS_ANALISI = `@media print {
  html.stampa-analisi body * { visibility: hidden; }
  html.stampa-analisi #analisi, html.stampa-analisi #analisi * { visibility: visible; }
  html.stampa-analisi #analisi { position: absolute; left: 0; top: 0; width: 100%; }
  html.stampa-analisi .an-nostampa { display: none !important; }
  html.stampa-analisi .an-scheda { break-after: page; border: 1px solid #ccc; }
  html.stampa-analisi .an-scheda:last-of-type { break-after: auto; }
  html.stampa-analisi[data-solo] .an-scheda:not(.an-solo) { display: none !important; }
}`;
function paginaAnalisi(c) {
  if (!document.getElementById('css-analisi')) document.head.append(h('style', { id: 'css-analisi' }, CSS_ANALISI));
  const id = c.id.replace(/^analisi-/, '');
  const box = h('div', { id: 'analisi', stile: 'display:flex;flex-direction:column;gap:18px' }, h('p', { class: 'testo2' }, 'Preparo l’analisi…'));
  const stampa = (numero) => {
    const r = document.documentElement; r.classList.add('stampa-analisi');
    document.querySelectorAll('.an-scheda').forEach(x => x.classList.toggle('an-solo', String(numero) === x.dataset.analisi));
    if (numero != null) r.dataset.solo = numero; else delete r.dataset.solo;
    const via = () => { r.classList.remove('stampa-analisi'); delete r.dataset.solo; window.removeEventListener('afterprint', via); };
    window.addEventListener('afterprint', via); window.print(); setTimeout(via, 1500);
  };
  Promise.all([K.analisi(id), K.stato(id).catch(() => null)]).then(([a, s]) => {
    const pos = {}; ((s && s.piloti) || []).forEach(p => { pos[p.numero] = p.pos; });
    const righe = (a.piloti || []).map(p => ({ ...p, r: null }));
    const bestDi = (g) => { const v = (g || []).filter(x => x > 0); const x = v.length >= 3 ? v.slice(1) : v; return x.length ? Math.min(...x) : null; };
    const bests = righe.map(p => bestDi(p.giri_ms)).filter(x => x != null);
    const bestGruppo = bests.length ? Math.min(...bests) : null;
    righe.forEach(p => { p.r = analizza(p.giri_ms, { tipo: a.tipo, quanti: righe.length, pos: pos[p.numero] || (bestDi(p.giri_ms) === bestGruppo ? 1 : null), bestGruppo }); });
    const quando = (() => { try { return new Date(a.finita_il || a.via_il || Date.now()).toLocaleString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }); } catch { return ''; } })();
    const pista = a.pista || nomePista(c);
    const lista = (tit, voci, colore) => h('div', { class: 'an-blocco' }, h('h3', { stile: 'margin:0 0 6px;font-size:17px;color:' + colore }, tit),
      h('ul', { stile: 'margin:0;padding-left:20px;font-size:16px;line-height:1.5' }, voci.map(v => h('li', null, v))));
    const scheda = (p) => {
      const r = p.r, g = (p.giri_ms || []).filter(x => x > 0);
      return h('article', { class: 'an-scheda', 'data-analisi': p.numero, stile: 'background:var(--bg);border-radius:20px;padding:22px 26px;display:flex;flex-direction:column;gap:14px' },
        h('header', { stile: 'display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:flex-start' },
          h('div', null, h('div', { class: 'testo2', stile: 'font-size:14px' }, [pista, quando].filter(Boolean).join(' · ')),
            h('div', { stile: 'font-size:26px;font-weight:700' }, p.nome || 'Pilota'),
            h('div', { class: 'testo2' }, [a.tipo === 'minigp' ? 'Mini GP' : 'Turno', a.categoria, a.durata_min && a.durata_min + ' min', a.kart && 'kart ' + a.kart].filter(Boolean).join(' · '))),
          h('div', { stile: 'display:flex;gap:22px;flex-wrap:wrap' },
            h('div', null, h('div', { class: 'testo2', stile: 'font-size:13px' }, 'MIGLIORE'), num(tempoA(r.best), '30px')),
            h('div', null, h('div', { class: 'testo2', stile: 'font-size:13px' }, 'GIRI'), num(String(r.giri), '30px')),
            righe.length > 1 && pos[p.numero] ? h('div', null, h('div', { class: 'testo2', stile: 'font-size:13px' }, 'POSIZIONE'), num(pos[p.numero] + '° di ' + righe.length, '30px')) : null)),
        g.length ? h('div', { class: 'an-giri', stile: 'display:flex;flex-wrap:wrap;gap:6px' }, g.map((t, i) => h('span', {
          stile: 'font-variant-numeric:tabular-nums;font-size:14px;padding:4px 9px;border-radius:8px;' + (t === r.best ? 'background:var(--ok-bg);color:var(--ok);font-weight:700' : r.best && t > r.best + 2000 ? 'background:var(--warn-bg);color:var(--warn)' : 'background:var(--surf)') },
          (i + 1) + ' · ' + tempoA(t)))) : h('p', { class: 'testo2', stile: 'margin:0' }, 'Nessun giro arrivato dal telefono.'),
        h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px' },
          r.poco ? null : lista('Cosa hai fatto bene', r.bene, 'var(--ok)'),
          r.poco ? null : lista('Cosa non è andato', r.male, 'var(--stop)'),
          lista('Cosa puoi migliorare', r.migliora, 'var(--ink)')),
        h('footer', { class: 'testo2', stile: 'font-size:13px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap' },
          h('span', null, 'Tempi dal GPS del telefono: indicativi. Il primo giro (uscita o partenza) non entra nei conti.'),
          h('button', { type: 'button', class: 'btn an-nostampa', 'data-stampa': p.numero, onClick: () => stampa(p.numero), stile: 'min-height:44px;border-radius:999px' }, 'Stampa solo questa')));
    };
    metti(box,
      h('div', { class: 'an-nostampa', stile: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' },
        btn(righe.length > 1 ? 'Stampa tutte (' + righe.length + ')' : 'Stampa', () => stampa(null), { pieno: true, attr: { id: 'analisi-stampa' } }),
        h('a', { class: 'btn', href: '#/p/' + c.pid + '/corse/' + id, stile: 'min-height:56px;padding:0 22px;font-size:18px;border-radius:999px;display:inline-flex;align-items:center' }, '‹ Torna alla sessione'),
        h('span', { class: 'testo2' }, 'Per il PDF scegli «Salva come PDF» nella finestra di stampa. Una pagina per pilota.')),
      righe.length ? righe.map(scheda) : h('p', { class: 'testo2' }, 'Nessun pilota in questa sessione.'));
  }, e => metti(box, h('p', { role: 'alert' }, 'Analisi non disponibile: ' + e.message)));
  return box;
}

export function paginaCorse(c) {
  const [titolo, fn] = !c.id ? ['Oggi', oggi] : /^analisi-/.test(c.id) ? ['Analisi della sessione', paginaAnalisi] : VISTE[c.id] || ['Corsa', corsa];
  const msg = st.messaggio; st.messaggio = '';
  const corpo = fn(c);
  if (msg) corpo.prepend(h('p', { role: 'alert', stile: 'margin:0;color:var(--stop);font-weight:600' }, msg));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:18px;max-width:1180px' },
    testata(c, 'corse', titolo, c.id ? 'Turni e Mini GP' : 'Turni e Mini GP', c.id ? h('a', { href: '#/p/' + c.pid + '/corse', class: 'btn' }, '‹ Oggi') : null),
    K.demoAttivo ? h('p', { class: 'testo2', stile: 'margin:0' }, 'Dati dimostrativi: i telefoni dei piloti sono simulati.') : null,
    corpo);
}

export default {
  id: 'corse', titolo: 'Turni e Mini GP', icona: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M9.5 2h5M12 2v3',
  render(c) { return paginaCorse(c); },
};
