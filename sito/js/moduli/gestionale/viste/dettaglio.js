// Scheda della prenotazione: apre dallo stesso sistema da fasce orarie, timeline, elenco e Oggi.
// Le azioni seguono le autorizzazioni (puoPartner). Nessun annullamento silenzioso, nessun provvedimento automatico per mancata presentazione.
import { h, conferma, stato } from '../../../core/ui.js';
import { finestra } from '../../../core/finestra.js';
import { puoPartner } from '../../../core/permessi.js';
import { testoAnnullata } from '../avvisi.js';
import * as M from '../../../core/motore.js';
import { agisci, ST_PRENOTAZIONE } from '../_voce.js';

const NOMI_EXTRA = { gomme: 'Gomme', kart: 'Noleggio kart', box: 'Box', tenda: 'Tenda', coach: 'Coach', fotografo: 'Fotografo', camera: 'Action camera', mentoniera: 'Mentoniera' };
/** Extra della prenotazione con consegna e restituzione delle attrezzature (11.8, 11.9). */
export function righeExtra(c, b, chiudi) {
  const sede = c.dati.sede, ex = b.extra || [];
  if (!ex.length) return null;
  const puo = puoPartner(c.ctx, 'extra.consegna');
  return h('div', { class: 'colonna', stile: 'gap:6px' }, h('b', { class: 'h-blk' }, 'Extra'), ex.map(e => {
    const att = { camera: 'Action camera', mentoniera: 'Mentoniera' }[e.id];
    const libere = att ? sede.attrezzature.filter(u => u.tipo === att && u.stato === 'disponibile') : [];
    return h('div', { class: 'riga extra-riga', 'data-extra': e.id }, h('div', { class: 'c' }, h('span', { class: 'tt' }, (e.nome || NOMI_EXTRA[e.id] || e.id) + ' × ' + e.qta + (e.incassa === 'Professionista · in pista' ? ' · si paga a ' + (e.fornitore || 'professionista') : '')),
      h('span', { class: 'st' }, e.fornitore + ' · incassa: ' + e.incassa + ' · stato: ' + e.stato + (e.unitaAssegnata ? ' · unità ' + e.unitaAssegnata : '') + (e.servito ? ' · servito' : ''))),
      puo && att && e.stato === 'prenotato' && ['Confermata', 'Arrivata', 'In pista'].includes(b.stato) ? h('div', { class: 'filtri' },
        h('select', { 'aria-label': 'Unità da consegnare', id: 'un-' + e.id }, libere.map(u => h('option', { value: u.id }, u.id + ' · ' + u.qr))),
        h('button', { class: 'btn pieno', 'aria-disabled': libere.length ? 'false' : 'true', onClick: () => { const sel = document.getElementById('un-' + e.id); if (!sel || !sel.value) return;
          const r = c.F.consegnaExtra(c.pid, b.id, e.id, sel.value, c.sessione.nome); if (r.ok) { agisci(c, 'prenotazioni', 'extra.consegna', b.id + ' · ' + sel.value, 'Consegna registrata'); chiudi && chiudi(); c.ridisegna(); } } }, 'Consegna')) : null,
      puo && att && e.stato === 'consegnato' ? h('div', { class: 'filtri' },
        h('select', { 'aria-label': 'Esito del controllo', id: 'ck-' + e.id }, [['ok', 'Controllo superato'], ['da controllare', 'Da controllare dopo'], ['guasta', 'Danno: guasta']].map(([v, t]) => h('option', { value: v }, t))),
        h('button', { class: 'btn pieno', onClick: () => { const v = document.getElementById('ck-' + e.id).value; const r = c.F.ritiraExtra(c.pid, b.id, e.id, v, c.sessione.nome);
          if (r.ok) { agisci(c, 'prenotazioni', 'extra.restituzione', b.id + ' · ' + v, v === 'guasta' ? 'Restituzione con danno: eccezione aperta, nessun addebito automatico' : 'Restituzione registrata'); chiudi && chiudi(); c.ridisegna(); } } }, 'Ritira')) : null);
  }));
}

/**
 * Kart assegnati all'arrivo (T6, decisione 10): un kart non va a due prenotazioni sovrapposte; le sessioni Rental partite su quei kart
 * si collegano alla prenotazione e non si contano due volte. In modalità reale il server ricontrolla anche i kart già in pista.
 */
export function righeKart(c, b, chiudi) {
  const sede = c.dati.sede;
  if (!['Confermata', 'Arrivata', 'In pista'].includes(b.stato)) return null;
  const tip = M.tipologia(sede, b.tipologia);
  if (tip && tip.propri) return null;
  const puo = puoPartner(c.ctx, 'prenotazione.modifica');
  const attuali = b.kart || [];
  const fine = (x) => M.min(x.ora) + M.durataEffettiva(sede, x);
  const assegna = () => {
    const el = document.getElementById('kart-' + b.id); if (!el) return;
    const lista = [...new Set(el.value.split(/[\s,;]+/).map(x => x.replace(/^0+/, '')).filter(Boolean))];
    const err = document.getElementById('kart-err-' + b.id);
    const dire = (m) => { if (err) err.textContent = m; };
    if (lista.some(x => !/^[0-9]{1,3}$/.test(x))) return dire('Scrivi solo i numeri dei kart, separati da virgole.');
    if (lista.length > b.piloti) return dire('Più kart che piloti: al massimo ' + b.piloti + '.');
    const doppio = lista.find(k => sede.prenotazioni.some(x => x.id !== b.id && x.data === b.data && ['Confermata', 'Arrivata', 'In pista'].includes(x.stato) && (x.kart || []).includes(k)
      && M.min(x.ora) < fine(b) && M.min(b.ora) < fine(x)));
    if (doppio) return dire('Il kart ' + doppio + ' è già assegnato a un turno sovrapposto.');
    c.F.scriviSede(c.pid, s => { const x = s.prenotazioni.find(y => y.id === b.id); x.kart = lista; });
    agisci(c, 'prenotazioni', 'prenotazione.kart', b.id + ' · ' + (lista.join(', ') || 'nessuno'), lista.length ? 'Kart assegnati: ' + lista.join(', ') : 'Kart tolti');
    chiudi && chiudi(); c.ridisegna();
  };
  return h('div', { class: 'colonna', stile: 'gap:6px', 'data-kart': b.id }, h('b', { class: 'h-blk' }, 'Kart assegnati'),
    h('span', { class: 'piccolo' }, attuali.length ? attuali.join(', ') : 'Nessun kart assegnato') ,
    b.rental ? h('span', { class: 'piccolo' }, b.rental + (b.rental === 1 ? ' sessione Rental collegata' : ' sessioni Rental collegate') + ': non si contano due volte') : null,
    puo ? h('div', { class: 'filtri' },
      h('label', { class: 'vh', for: 'kart-' + b.id }, 'Numeri dei kart'),
      h('input', { id: 'kart-' + b.id, inputmode: 'numeric', placeholder: 'es. 7, 8', value: attuali.join(', ') }),
      h('button', { class: 'btn pieno', onClick: assegna }, 'Assegna')) : null,
    h('span', { class: 'piccolo', role: 'alert', id: 'kart-err-' + b.id }));
}

export function apriPrenotazione(c, id) {
  const sede = c.dati.sede, b = sede.prenotazioni.find(x => x.id === id);
  if (!b) return;
  const sv = M.servizio(sede, b.servizio), tip = M.tipologia(sede, b.tipologia), cl = sede.clienti.find(x => x.id === b.cliente);
  const prov = sede.cfg.tracciamenti.provenienze;
  const pv = (x) => { const p = prov.find(y => y.id === x); return p ? p.nome : '—'; };
  const att = M.attribuzione(sede, b);
  const riga = (k, v) => v === null || v === undefined || v === '' ? null : h('div', { class: 'kv' }, h('span', null, k), h('b', null, v));
  const cambia = async (nuovo, azione, done, opz = {}) => {
    const r = opz.silenzioso ? true : await conferma({ titolo: opz.titolo || 'Segnare come «' + nuovo + '»?', etichetta: opz.etichetta || nuovo, azione: opz.azione || 'cambiare lo stato della prenotazione',
      perimetro: c.F.nomePartner(c.pid) + ' · ' + sede.nome + ' · ' + M.dataBreve(b.data) + ' ' + b.ora + ' · ' + b.piloti + ' piloti',
      conseguenze: opz.conseguenze || [], responsabilita: c.ctx.tipo === 'delega' ? 'KeiPRO per conto del partner, con delega valida' : 'personale del circuito', campoMotivo: opz.motivo });
    if (!r) return;
    c.F.scriviSede(c.pid, s => { const x = s.prenotazioni.find(y => y.id === b.id); x.stato = nuovo; if (nuovo === 'Confermata') x.blocco = undefined; if (r.motivo) x.motivo = r.motivo;
      if (x.vista_il === null) x.vista_il = new Date().toISOString();   // come il trigger keipaddock._prenotazione_stato
      if (['Cancellata', 'Rifiutata'].includes(nuovo)) { x.annullata_il = new Date().toISOString(); x.annullata_da = c.ctx.tipo === 'delega' ? 'KeiPRO' : (c.ctx.ruolo || '').replace(/^./, m => m.toUpperCase()); } });
    agisci(c, 'prenotazioni', azione, b.id, done); c.ridisegna();
  };
  const verif = b.stato === 'In attesa' ? M.verifica(sede, { ...b, escludi: b.id, canale: null }) : null;
  const azioni = [];
  if (b.stato === 'In attesa' && puoPartner(c.ctx, 'prenotazione.conferma')) azioni.push({ t: 'Conferma', pieno: true, disabilitato: !verif.ok, onClick: (ch) => { ch(); cambia('Confermata', 'prenotazione.conferma', 'Prenotazione confermata', { conseguenze: ['i posti si sottraggono dalla disponibilità di tutti i canali', 'il prezzo resta quello in vigore, congelato alla conferma'] }); } });
  if (b.stato === 'In attesa' && puoPartner(c.ctx, 'prenotazione.alternative')) azioni.push({ t: 'Proponi alternative', onClick: (ch) => { ch(); c.vai('#/p/' + c.pid + '/prenotazioni/' + b.id); } });
  if (b.stato === 'Confermata' && puoPartner(c.ctx, 'prenotazione.modifica')) azioni.push({ t: 'Arrivata', pieno: true, onClick: (ch) => { ch(); cambia('Arrivata', 'prenotazione.arrivo', 'Arrivo registrato', { silenzioso: true }); } });
  if (b.stato === 'Arrivata' && puoPartner(c.ctx, 'prenotazione.modifica')) azioni.push({ t: 'In pista', pieno: true, onClick: (ch) => { ch(); cambia('In pista', 'prenotazione.in_pista', 'Partenza registrata', { silenzioso: true }); } });
  if (b.stato === 'In pista' && puoPartner(c.ctx, 'prenotazione.modifica')) azioni.push({ t: 'Completata', pieno: true, onClick: (ch) => { ch(); cambia('Completata', 'prenotazione.completata', 'Servizio erogato', { silenzioso: true }); } });
  if (b.stato === 'Confermata' && puoPartner(c.ctx, 'prenotazione.modifica')) azioni.push({ t: 'Mancata presentazione', onClick: (ch) => { ch(); cambia('Mancata presentazione', 'prenotazione.mancata_presentazione', 'Mancata presentazione registrata', { conseguenze: ['nessun provvedimento automatico verso il cliente', 'i posti tornano disponibili'] }); } });
  if (['In attesa', 'Confermata'].includes(b.stato) && puoPartner(c.ctx, 'prenotazione.cancella')) azioni.push({ t: 'Cancella', onClick: (ch) => { ch(); cambia('Cancellata', 'prenotazione.cancella', 'Prenotazione cancellata', { titolo: 'Cancellare la prenotazione?', etichetta: 'Cancella', azione: 'cancellare la prenotazione', motivo: 'Motivo della cancellazione', conseguenze: ['i posti tornano disponibili su tutti i canali', 'il cliente va avvisato: l’esito della comunicazione si traccia a parte'] }); } });
  if (b.modifica && b.modifica.stato === 'richiesta' && puoPartner(c.ctx, 'prenotazione.modifica')) {
    azioni.unshift({ t: 'Accetta la modifica', pieno: true, onClick: (ch) => { const r = c.F.applicaModifica(c.pid, b.id, true); ch(); if (r.ok) agisci(c, 'prenotazioni', 'prenotazione.modifica_applicata', b.id, 'Modifica applicata'); else agisci(c, 'prenotazioni', 'prenotazione.modifica_non_applicabile', b.id, 'Modifica non applicabile: ' + r.motivo + '. Proponi alternative'); c.ridisegna(); } },
      { t: 'Rifiuta la modifica', onClick: (ch) => { c.F.applicaModifica(c.pid, b.id, false); ch(); agisci(c, 'prenotazioni', 'prenotazione.modifica_rifiutata', b.id, 'Modifica rifiutata: resta valida l’originale'); c.ridisegna(); } });
  }
  let chiudiF = null;
  chiudiF = finestra({ titolo: (b.mascherato ? 'Prenotazione' : c.F.nomeCliente(sede, b)), sotto: M.dataLunga(b.data) + ' · ' + b.ora + '–' + M.hhmm(M.min(b.ora) + M.durataEffettiva(sede, b)),
    corpo: h('div', { class: 'kvs' },
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, stato(ST_PRENOTAZIONE[b.stato] || 'neu', b.stato === 'Cancellata' ? 'Annullata' : b.stato),
        ['Cancellata', 'Rifiutata'].includes(b.stato) ? h('span', { class: 'piccolo', 'data-annullata-info': '' }, testoAnnullata(b)) : null, b.comunicazione && b.comunicazione.esito === 'sconosciuto' ? stato('warn', 'Comunicazione: esito sconosciuto') : null),
      verif && !verif.ok ? h('p', { role: 'alert', class: 'avviso' }, verif.motivo + '. Un gruppo non si conferma mai solo in parte.') : null,
      riga('Servizio', sv.nome), riga('Tipologia mezzo', tip.nome), b.modello ? riga('Mezzo scelto', (sede.modelli.find(m => m.id === b.modello) || { nome: '—' }).nome) : null, riga('Risorsa', M.risorsa(sede, b.risorsa).nome), riga('Piloti', String(b.piloti)), riga('Turni', String(b.turni)), b.durata != null && b.durata !== sv.durata ? riga('Durata concordata', b.durata + ' min') : null,
      riga('Prezzo congelato', M.prezzoTesto(b.prezzo) ? M.prezzoTesto(b.prezzo) + (b.prezzo.modo === 'importo' ? ' a pilota' : '') : 'Prezzo mancante'),
      riga('Provenienza tecnica', pv(b.provenienza.tecnica)), riga('Provenienza dichiarata', b.provenienza.dichiarata ? pv(b.provenienza.dichiarata) : null),
      riga('Attribuzione', att === 'keipro' ? 'KeiPRO (canale rilevato)' : att === 'da verificare' ? 'Da verificare: solo dichiarata' : 'Circuito'),
      !b.mascherato && cl ? riga('Telefono', cl.prefisso + ' ' + cl.telefono) : null, !b.mascherato && cl ? riga('Email', cl.email) : null,
      riga('Lingua delle comunicazioni', b.comunicazione && b.comunicazione.lingua === 'en' ? 'Inglese' : 'Italiano'),
      riga('Occasione', b.occasione), riga('Marcatori e tag', (b.tag || []).join(', ')), riga('Note', b.note), riga('Motivo', b.motivo),
      b.modifica && b.modifica.stato === 'richiesta' ? h('p', { class: 'avviso' }, 'Modifica richiesta dal cliente: ' + M.dataBreve(b.modifica.data) + ' ' + b.modifica.ora + ' · ' + b.modifica.piloti + ' piloti. L’originale resta valida finché non accetti.') : null,
      righeKart(c, b, () => chiudiF && chiudiF()),
      righeExtra(c, b, () => chiudiF && chiudiF())),
    azioni });
}
