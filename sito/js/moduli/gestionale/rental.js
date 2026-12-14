// RNT-02 · modulo Pista del Rental dentro KeiPaddock Manager › Pista (Oggi). Nessun gestionale nuovo, nessun database nuovo:
// turno della pista, piloti arrivati dal QR del kart (account obbligatorio, lo stesso di KartLab Pro), conferma dell'addetto
// quando il pilota ha pagato in pista, riserva alla cassa con il codice cliente, battito dei telefoni, classifica del turno e
// della giornata con numero del kart e nickname. Schermo al box: #/p/<circuito>/schermo (a tutto schermo, si aggiorna da solo).
import { h, riga, sezione, conferma as chiedi, stato as statoUi, esito } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as R from '../../core/rental.js';
import { testata } from './_voce.js';

const ORIGINE = { qr: 'QR del kart', cassa: 'Cassa', ikerbs: 'Prenotazione KeiPaddock' };
const ora = (iso) => { try { return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' }); } catch { return '—'; } };
const secondiDa = (iso) => iso ? Math.round((Date.now() - new Date(iso).getTime()) / 1000) : null;
let timer = null, ultimoEsito = '';

function statoRiga(r) {
  if (r.stato === 'in_attesa') return ['dec', 'In attesa del via libera'];
  if (r.sessione === 'salvata') return ['neu', 'Turno salvato'];
  if (r.sessione === 'aperta') {
    const s = secondiDa(r.battito_il);
    if (s != null && s > 90) return ['warn', 'Telefono muto da ' + s + ' s'];
    return ['ok', 'In pista'];
  }
  return ['ok', 'Confermato · aspetta il VIA'];
}
function battito(r) {
  const b = r.battito; if (!b) return null;
  const v = [b.giri != null ? b.giri + (b.giri === 1 ? ' giro' : ' giri') : null, b.best_ms ? 'migliore ' + R.f3(b.best_ms) : null,
    b.batteria != null ? 'batteria ' + b.batteria + '%' : null, b.precisione_m != null ? 'GPS ±' + b.precisione_m + ' m' : null,
    b.gps_fermo_s != null && b.gps_fermo_s > 10 ? 'GPS fermo da ' + b.gps_fermo_s + ' s' : null].filter(Boolean);
  return v.join(' · ');
}

/** Sezione «Turno Rental» nella pagina Pista. Si disegna subito e si riempie dal database; si aggiorna ogni 5 secondi. */
export function sezioneRental(c) {
  const box = h('section', { class: 'sez', id: 'rental-pista', 'aria-live': 'polite', 'aria-busy': 'true' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Turno Rental'), h('span', { class: 'piccolo' }, 'KeiBox Rental · il turno si paga in pista')),
    h('p', { class: 'testo2' }, 'Carico il turno…'));
  const puo = puoPartner(c.ctx, 'rental.turno');
  clearInterval(timer);
  let mio = null; /* ogni sezione ferma solo il proprio aggiornamento quando esce dalla pagina */
  const carica = async () => {
    if (mio && !document.body.contains(box)) { clearInterval(mio); return; }
    let v;
    try { v = await R.turnoVivo(c.pid); } catch (e) { disegna(box, c, null, e.message, puo); return; }
    disegna(box, c, v, null, puo);
  };
  queueMicrotask(carica);
  timer = mio = setInterval(carica, 5000);
  return box;
}

async function agisci(box, c, fn, fatto) {
  try { await fn(); ultimoEsito = fatto; } catch (e) { ultimoEsito = 'Non riuscito: ' + e.message; }
  const v = await R.turnoVivo(c.pid).catch(() => null);
  disegna(box, c, v, null, puoPartner(c.ctx, 'rental.turno'));
}

function disegna(box, c, v, errore, puo) {
  const testa = box.firstChild;
  const figli = [testa];
  if (ultimoEsito) { figli.push(esito(ultimoEsito)); ultimoEsito = ''; }
  if (R.demoAttivo) figli.push(h('p', { class: 'piccolo' }, 'Dati dimostrativi: piloti e tempi inventati.'));
  if (errore) { figli.push(h('p', { class: 'testo2', role: 'alert' }, 'Turno Rental non disponibile: ' + errore)); box.replaceChildren(...figli); box.setAttribute('aria-busy', 'false'); return; }
  const t = v && v.turno;
  if (!t) {
    let durata = 10;
    figli.push(h('p', { class: 'testo2' }, 'Nessun turno aperto. Apri il turno: i piloti inquadrano il QR del loro kart ed entrano con il loro account.'));
    if (puo) figli.push(h('div', { class: 'azioni-rapide' },
      h('div', { class: 'campo compatto' }, h('label', { for: 'rt-durata' }, 'Durata (minuti)'),
        h('input', { id: 'rt-durata', type: 'number', min: '3', max: '120', value: '10', inputmode: 'numeric', onInput: (e) => { durata = parseInt(e.target.value, 10) || 10; } })),
      h('button', { class: 'btn pieno grande', id: 'rt-apri', onClick: () => agisci(box, c, () => R.apriTurno(c.pid, new Date().toISOString(), durata), 'Turno aperto: i piloti possono inquadrare il QR del kart') }, 'Apri il turno'),
      h('a', { class: 'btn grande', href: '#/p/' + c.pid + '/schermo', id: 'rt-schermo' }, 'Schermo al box')));
    box.replaceChildren(...figli); box.setAttribute('aria-busy', 'false'); return;
  }
  const righe = v.righe || [], attesa = righe.filter(r => r.stato === 'in_attesa').length;
  figli.push(h('div', { class: 'numeri', 'data-turno': t.stato },
    h('div', null, h('span', { class: 'piccolo' }, 'Turno'), h('span', { class: 'v' }, ora(t.inizio)), h('span', { class: 'piccolo' }, t.durata_min + ' minuti · ' + (t.stato === 'in_pista' ? 'in pista' : 'aperto'))),
    h('div', null, h('span', { class: 'piccolo' }, 'Piloti'), h('span', { class: 'v' }, String(righe.length)), h('span', { class: 'piccolo' }, attesa + ' in attesa del via libera')),
    h('div', null, h('span', { class: 'piccolo' }, 'In pista'), h('span', { class: 'v' }, String(righe.filter(r => r.sessione === 'aperta').length)), h('span', { class: 'piccolo' }, 'telefoni con il VIA'))));
  figli.push(...righe.map(r => {
    const [st, parola] = statoRiga(r);
    const az = r.stato === 'in_attesa' && puo
      ? h('button', { class: 'btn pieno', 'data-conferma': r.id, onClick: () => agisci(box, c, () => R.conferma(c.pid, r.id, null), 'Kart ' + (r.kart || '—') + ' · ' + r.nickname + ': via libera') }, 'Pagato · via libera')
      : null;
    const togli = puo && r.sessione == null ? h('button', { class: 'btn', 'data-togli': r.id, onClick: async () => {
      const x = await chiedi({ titolo: 'Togliere ' + r.nickname + ' dal turno?', etichetta: 'Togli dal turno', azione: 'togliere il pilota dal turno', perimetro: 'Kart ' + (r.kart || '—') + ' · turno delle ' + ora(t.inizio),
        conseguenze: ['se non è ancora partito, il suo via libera per questo turno si annulla', 'i giri già fatti restano suoi'], responsabilita: 'personale del circuito', campoMotivo: 'Motivo' });
      if (x) agisci(box, c, () => R.togli(c.pid, r.id, x.motivo), r.nickname + ' tolto dal turno');
    } }, 'Togli') : null;
    return h('div', { class: 'riga', 'data-riga': r.id },
      h('div', { class: 'c' }, h('span', { class: 'tipo' }, 'Kart ' + (r.kart || '—') + ' · ' + (ORIGINE[r.origine] || r.origine) + (r.prenotazione_rif ? ' ' + r.prenotazione_rif : '')),
        h('span', { class: 'tt' }, r.nickname), battito(r) ? h('span', { class: 'st' }, battito(r)) : null),
      statoUi(st, parola), az, togli);
  }));
  if (!righe.length) figli.push(h('p', { class: 'testo2' }, 'Ancora nessun pilota: i piloti inquadrano il QR del loro kart.'));
  if (puo) {
    let cod = '', kart = '';
    figli.push(h('form', { class: 'azioni-rapide', id: 'rt-cassa', onSubmit: (e) => { e.preventDefault();
      agisci(box, c, async () => { const x = await R.aggiungi(c.pid, t.id, cod.trim().toUpperCase(), kart.trim() || null); if (x && x.esito === 'codice_sconosciuto') throw new Error('codice cliente sconosciuto'); }, 'Pilota aggiunto dalla cassa con il via libera'); } },
      h('div', { class: 'campo compatto' }, h('label', { for: 'rt-cod' }, 'Codice cliente'), h('input', { id: 'rt-cod', maxlength: '6', autocomplete: 'off', onInput: (e) => { cod = e.target.value; } })),
      h('div', { class: 'campo compatto' }, h('label', { for: 'rt-kart' }, 'Kart'), h('input', { id: 'rt-kart', maxlength: '3', inputmode: 'numeric', onInput: (e) => { kart = e.target.value; } })),
      h('button', { class: 'btn grande', type: 'submit' }, 'Aggiungi dalla cassa')));
    figli.push(h('div', { class: 'azioni-rapide' },
      t.stato === 'aperto' ? h('button', { class: 'btn pieno grande', id: 'rt-verde', onClick: () => agisci(box, c, () => R.cambiaStato(c.pid, t.id, 'in_pista'), 'Bandiera verde: turno in pista') }, 'Bandiera verde') : null,
      h('button', { class: 'btn grande', id: 'rt-chiudi', onClick: async () => {
        const x = await chiedi({ titolo: 'Chiudere il turno delle ' + ora(t.inizio) + '?', etichetta: 'Chiudi il turno', azione: 'chiudere il turno Rental', perimetro: c.F.nomePartner(c.pid) + ' · turno delle ' + ora(t.inizio),
          conseguenze: ['i telefoni ancora in pista salvano il turno da soli a fine turno', 'si può aprire il turno successivo'], responsabilita: 'personale del circuito' });
        if (x) agisci(box, c, () => R.cambiaStato(c.pid, t.id, 'chiuso'), 'Turno chiuso');
      } }, 'Chiudi il turno'),
      h('a', { class: 'btn grande', href: '#/p/' + c.pid + '/schermo', id: 'rt-schermo' }, 'Schermo al box')));
  }
  box.replaceChildren(...figli); box.setAttribute('aria-busy', 'false');
}

// ───────── Schermo al box: classifica del turno e della giornata, a tutto schermo ─────────
let timerSchermo = null;
function tabellaClassifica(titolo, l, id) {
  return h('section', { class: 'sez schermo-tab', id },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, titolo)),
    l.length ? h('table', { class: 'dati schermo-dati' },
      h('thead', null, h('tr', null, h('th', { scope: 'col', class: 'num' }, 'Pos.'), h('th', { scope: 'col', class: 'num' }, 'Kart'), h('th', { scope: 'col' }, 'Pilota'), h('th', { scope: 'col', class: 'num' }, 'Migliore'))),
      h('tbody', null, l.map(r => h('tr', null, h('td', { class: 'num' }, r.pos ? String(r.pos) : '—'), h('td', { class: 'num' }, r.kart || '—'), h('td', null, r.nickname), h('td', { class: 'num' }, R.f3(r.best_ms))))))
      : h('p', { class: 'testo2' }, 'Ancora nessun tempo.'));
}
export default {
  id: 'schermo', titolo: 'Schermo al box', icona: 'M4 5h16v11H4zM9 20h6M12 16v4', nascosta: true,
  render(c) {
    const box = h('div', { class: 'schermo-box', 'aria-live': 'polite' }, h('p', { class: 'testo2' }, 'Carico la classifica…'));
    clearInterval(timerSchermo);
    let mio = null;
    const carica = async () => {
      if (mio && !document.body.contains(box)) { clearInterval(mio); return; }
      try {
        const v = await R.turnoVivo(c.pid), t = v && v.turno;
        const ct = t ? await R.classificaTurno(c.pid, t.id) : [], cg = await R.classificaGiorno(c.pid);
        box.replaceChildren(
          h('p', { class: 'data' }, t ? 'Turno delle ' + ora(t.inizio) + ' · ' + (t.stato === 'in_pista' ? 'in pista' : 'aperto') : 'Nessun turno aperto'),
          tabellaClassifica('Classifica del turno', ct, 'cl-turno'), tabellaClassifica('Migliori della giornata', cg, 'cl-giorno'),
          h('p', { class: 'piccolo' }, 'Tempi dal GPS del telefono (KeiBox Rental): personali e informativi, non sono cronometraggio ufficiale.' + (R.demoAttivo ? ' Dati dimostrativi.' : '')));
      } catch (e) { box.replaceChildren(h('p', { class: 'testo2', role: 'alert' }, 'Classifica non disponibile: ' + e.message)); }
    };
    queueMicrotask(carica);
    timerSchermo = mio = setInterval(carica, 10000);
    return h('div', { stile: 'display:flex;flex-direction:column;gap:18px' }, testata(c, 'schermo', 'Classifica', 'Schermo al box'), box,
      h('div', { class: 'azioni-rapide' }, h('a', { class: 'btn grande', href: '#/p/' + c.pid + '/oggi' }, 'Torna alla pista'),
        h('button', { class: 'btn grande', onClick: () => { const el = document.documentElement; if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); } }, 'A tutto schermo')));
  },
};
