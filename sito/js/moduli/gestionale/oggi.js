// Oggi · homepage del gestionale (decisione 3): fasce permanente, urgente e contestuale; coda «Da gestire» P0–P4.
// Modalità Pista, Cassa, Ufficio: suggerite, cambiabili, senza effetto sulle autorizzazioni (§4.1).
// 0.2: legge dal motore delle prenotazioni; la Dashboard statistica resta distinta (Gestione › Dashboard).
import { h, ICONE, riga, sezione, conferma } from '../../core/ui.js';
import { puoPartner, vedeVoceGestionale } from '../../core/permessi.js';
import { icona } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import { testata, nessunDato, agisci } from './_voce.js';
import { apriPrenotazione } from './viste/dettaglio.js';
import { fuoriOrario } from './calendario.js';
import { sezioneRental } from './rental.js';
import { paginaCorse, inPistaOra } from './corse.js';
import { bloccoNuove, annullateRecenti, testoAnnullata, eNuova, minutiInAttesa, apri } from './avvisi.js';

const PRIO = { P0: 'stop', P1: 'warn', P2: 'dec', P3: 'neu', P4: 'neu' };

/** Coda «Da gestire»: richieste in attesa, comunicazioni con esito sconosciuto, conflitti di capacità. */
export function codaDaGestire(c, voce, ambito = 'oggi') {
  const sede = c.dati.sede, oggi = c.F.oggi(), fino = M.piuGiorni(oggi, ambito === 'oggi' ? 0 : 14);
  const voci = [];
  for (const b of sede.prenotazioni) {
    if (b.data < oggi || b.data > fino) continue;
    const comm = b.comunicazione && b.comunicazione.esito === 'sconosciuto' && M.VALIDE.includes(b.stato);
    if (b.stato !== 'In attesa' && !comm) continue;
    voci.push({ b, p: b.priorita || (comm ? 'P2' : 'P3') });
  }
  const confl = [];
  for (let d = oggi; d <= M.piuGiorni(oggi, 7); d = M.piuGiorni(d, 1)) for (const k of M.conflitti(sede, d)) confl.push({ d, k });
  voci.sort((a, b) => a.p.localeCompare(b.p) || (a.b.data + a.b.ora).localeCompare(b.b.data + b.b.ora));
  const modifiche = sede.prenotazioni.filter(b => b.modifica && b.modifica.stato === 'richiesta' && b.data >= oggi);
  const op = (sede.operativo || {})[oggi];
  const daRicollocare = op && op.stato === 'chiusa' ? M.delGiorno(sede, oggi).filter(b => b.ora >= op.ora && (M.VALIDE.includes(b.stato) || b.stato === 'In attesa') && b.stato !== 'Completata') : [];
  const fuori = fuoriOrario(sede, oggi, ambito === 'oggi' ? 14 : 60).filter(b => !daRicollocare.includes(b));
  const righe = [
    ...fuori.map(b => riga({ tipo: 'P1 · Fuori dal calendario', titolo: M.servizio(sede, b.servizio).nome + ' · ' + M.dataBreve(b.data) + ' · turno ' + b.ora, sotto: c.F.nomeCliente(sede, b) + ' · ' + b.piloti + (b.piloti === 1 ? ' partecipante' : ' partecipanti'),
      nota: (sede.cfg.orari.motivi || {})[b.data] ? 'Giorno chiuso: ' + sede.cfg.orari.motivi[b.data] + '. ' : 'Il calendario non prevede più questo orario. ' + 'La prenotazione resta valida: avvisa il cliente o proponi un’alternativa.', st: 'warn', stParola: 'Da ricollocare',
      azione: 'Apri', onAzione: () => apriPrenotazione(c, b.id), attr: { 'data-fuori-orario': b.id } })),
    ...daRicollocare.map(b => riga({ tipo: 'P1 · Pista chiusa alle ' + op.ora, titolo: M.servizio(sede, b.servizio).nome + ' · turno ' + b.ora, sotto: c.F.nomeCliente(sede, b) + ' · ' + b.piloti + (b.piloti === 1 ? ' partecipante' : ' partecipanti'),
      nota: 'Prenotazione ancora valida: avvisa il cliente, proponi un’alternativa o annulla con motivo. Nessun annullamento automatico.', st: 'warn', stParola: 'Da ricollocare',
      azione: 'Apri', onAzione: () => apriPrenotazione(c, b.id), attr: { 'data-ricollocare': b.id } })),
    ...modifiche.map(b => riga({ tipo: 'P2 · Richiesta di modifica del cliente', titolo: M.servizio(sede, b.servizio).nome + ' · ' + M.dataBreve(b.data) + ' ' + b.ora + ' → ' + M.dataBreve(b.modifica.data) + ' ' + b.modifica.ora,
      sotto: c.F.nomeCliente(sede, b) + ' · ' + b.modifica.piloti + ' piloti', nota: 'L’originale resta valida finché non accetti. Modifica applicata in modo atomico, solo se c’è posto.', st: 'dec', stParola: 'Modifica richiesta',
      azione: 'Apri', onAzione: () => apriPrenotazione(c, b.id), attr: { 'data-modifica': b.id } })),
    ...confl.map(({ d, k }) => riga({ tipo: 'P1 · Conflitto di capacità', titolo: M.risorsa(sede, k.risorsa).nome + ' · ' + M.dataBreve(d) + ' · turno ' + k.ora, sotto: k.motivo, nota: 'Le prenotazioni confermate non si annullano in silenzio: proponi alternative o ripristina la capacità.',
      st: 'warn', stParola: 'Conflitto', azione: 'Apri la timeline', onAzione: () => { c.vai('#/p/' + c.pid + '/prenotazioni/timeline'); }, attr: { 'data-conflitto': d + '-' + k.ora } })),
    ...voci.slice(0, 40).map(({ b, p }) => {
      const comm = b.stato !== 'In attesa';
      const v = b.stato === 'In attesa' ? M.verifica(sede, { ...b, escludi: b.id }) : { ok: true };
      const pieno = b.stato === 'In attesa' && v.ok;
      const attesa = minutiInAttesa(b), scaduta = b.stato === 'In attesa' && attesa > 30;
      return riga({ tipo: (eNuova(b) ? 'NUOVA · ' : '') + p + ' · ' + (sede.cfg.tracciamenti.provenienze.find(x => x.id === b.provenienza.tecnica) || { nome: '—' }).nome,
        titolo: M.servizio(sede, b.servizio).nome + ' · ' + (b.data === oggi ? 'turno ' : M.dataBreve(b.data) + ' · turno ') + b.ora + (b.modello ? ' · ' + nomeMezzo(sede, b) : ''),
        sotto: c.F.nomeCliente(sede, b) + ' · ' + b.piloti + (b.piloti === 1 ? ' partecipante' : ' partecipanti'),
        nota: comm ? 'L’esito della comunicazione è distinto dallo stato della prenotazione.' : (!v.ok ? v.motivo + '. Un gruppo non si conferma mai solo in parte.' : ''),
        st: scaduta ? 'stop' : b.stato === 'In attesa' ? 'warn' : PRIO[p], stParola: comm ? 'Comunicazione: esito sconosciuto' : scaduta ? 'In attesa da ' + attesa + ' min' : b.stato, grande: b.stato === 'In attesa',
        azione: pieno && puoPartner(c.ctx, 'prenotazione.conferma') ? 'Conferma' : (b.stato === 'In attesa' && puoPartner(c.ctx, 'prenotazione.alternative') ? 'Proponi alternative' : 'Prendi in carico'),
        pieno,
        onAzione: () => {
          if (pieno) { c.F.scriviSede(c.pid, s => { const x = s.prenotazioni.find(y => y.id === b.id); x.stato = 'Confermata'; x.blocco = undefined; }); agisci(c, voce, 'prenotazione.conferma', b.id, 'Prenotazione confermata'); }
          else if (b.stato === 'In attesa') { c.vai('#/p/' + c.pid + '/prenotazioni/' + b.id); return; }
          else { c.F.scriviSede(c.pid, s => { s.prenotazioni.find(y => y.id === b.id).comunicazione.esito = 'presa in carico'; }); agisci(c, voce, 'prenotazione.presa_in_carico', b.id, 'Presa in carico'); }
          c.ridisegna();
        }, attr: { 'data-prenotazione': b.id, class: 'riga' + (b.stato === 'In attesa' ? ' attesa' : '') + (scaduta ? ' attesa-scaduta' : '') + (eNuova(b) ? ' nuova' : '') } });
    })];
  return sezione('Da gestire', righe, voci.length + confl.length + modifiche.length + daRicollocare.length + fuori.length);
}

/** Prossima apertura programmata dal calendario (non dalla chiusura operativa di oggi). */
export function prossimaApertura(c, sede) {
  const oggi = c.F.oggi(), ora = c.F.ora(), op = (sede.operativo || {})[oggi];
  for (let k = 0; k <= 90; k++) {
    const d = M.piuGiorni(oggi, k);
    const f = M.fasce(sede, d);
    if (!f.length) continue;
    if (k === 0 && (op || f.every(x => x.a <= ora))) continue;
    return { data: d, ora: f.map(x => x.da).sort()[0] };
  }
  return null;
}

export default {
  id: 'oggi', titolo: 'Pista', icona: ICONE.pista,
  render(c) {
    const d = c.dati;
    /* RNT-02: KeiPaddock Manager «solo Rental» (collaudo privato): turno della pista e schermo al box */
    /* PISTA-01: sul database comune (solo Pista) la pagina Oggi è il banco di turni e Mini GP; il Rental RNT-02 resta sotto */
    if (d && d.soloRental) return h('div', { stile: 'display:flex;flex-direction:column;gap:28px' }, paginaCorse({ ...c, id: undefined }), sezioneRental(c));
    if (!d || !d.sede) return h('div', null, testata(c, 'oggi', 'Pista'), nessunDato(c));
    const sede = d.sede, oggi = c.F.oggi(), ora = c.F.ora();
    const giorno = M.delGiorno(sede, oggi);
    const prossima = giorno.filter(b => M.occupa(b) && b.ora >= ora).sort((a, b) => a.ora.localeCompare(b.ora))[0];
    const prossimoTurno = M.grigliaGiorno(sede, oggi).find(x => x.m >= M.min(ora));
    const vend = M.vendibili(sede, oggi, ora);
    const op = (sede.operativo || {})[oggi];
    const calAperto = M.aperto(sede, oggi);
    const fasceOggi = M.fasce(sede, oggi);
    const pa = prossimaApertura(c, sede);
    const rimaste = giorno.filter(b => b.ora >= ora && (M.VALIDE.includes(b.stato) || b.stato === 'In attesa') && b.stato !== 'Completata');
    const [parola, cls, sotto] = op && op.stato === 'aperta' ? ['Aperta', 'ok', 'Aperta alle ' + op.ora + ' da ' + op.chi]
      : op && op.stato === 'chiusa' ? ['Chiusa', 'stop', 'Chiusa alle ' + op.ora + ' · ' + op.motivo]
      : calAperto ? ['Da aprire', 'dec', 'Oggi in calendario: ' + fasceOggi.map(f => f.da + '–' + f.a).join(', ')]
      : ['Chiusa da calendario', 'neu', 'Oggi non è un giorno di apertura'];
    const apri = async () => {
      const r = await conferma({ titolo: 'Aprire la pista?', etichetta: 'Apri la pista', azione: 'avviare l’attività in pista per oggi', perimetro: sede.nome + ' · ' + M.dataLunga(oggi),
        conseguenze: [calAperto ? 'i turni di oggi seguono il calendario' : 'oggi il calendario è chiuso: l’apertura vale per la pista, le vendite online restano quelle del calendario', 'restano attive le procedure di sicurezza e degli imprevisti'], responsabilita: 'personale del circuito' });
      if (!r) return;
      c.F.scriviSede(c.pid, s => { s.operativo = s.operativo || {}; s.operativo[oggi] = { stato: 'aperta', ora, chi: c.sessione.nome }; });
      agisci(c, 'oggi', 'pista.apri', sede.nome + ' · ' + M.dataBreve(oggi) + ' ' + ora, 'Pista aperta'); c.ridisegna();
    };
    const chiudi = async () => {
      const r = await conferma({ titolo: 'Chiudere la pista per oggi?', etichetta: 'Chiudi la pista', azione: 'fermare l’attività e le vendite di oggi', perimetro: sede.nome + ' · ' + M.dataLunga(oggi) + ' dalle ' + ora,
        conseguenze: ['nessuna prenotazione viene annullata' + (rimaste.length ? ': le ' + rimaste.length + ' rimaste di oggi vanno in «Da gestire» per avvisare i clienti o proporre un’alternativa' : ''), 'da adesso niente vendite nuove per oggi, su tutti i canali', 'i giorni successivi restano prenotabili secondo il calendario'],
        responsabilita: 'personale del circuito', campoMotivo: 'Motivo della chiusura' });
      if (!r) return;
      c.F.scriviSede(c.pid, s => { s.operativo = s.operativo || {}; s.operativo[oggi] = { stato: 'chiusa', ora, chi: c.sessione.nome, motivo: r.motivo }; });
      agisci(c, 'oggi', 'pista.chiudi', sede.nome + ' · ' + M.dataBreve(oggi) + ' ' + ora + ' · ' + r.motivo, 'Pista chiusa · nessuna prenotazione annullata'); c.ridisegna();
    };
    const puoA = puoPartner(c.ctx, 'pista.apri'), puoC = puoPartner(c.ctx, 'pista.chiudi');
    return h('div', { stile: 'display:flex;flex-direction:column;gap:18px' },
      testata(c, 'oggi', 'Pista', M.dataLunga(oggi) + ' · ' + ora),
      bloccoNuove(c),
      h('section', { class: 'pista-stato st-bordo-' + cls, 'aria-labelledby': 'tit-pista', 'data-pista': op ? op.stato : calAperto ? 'da-aprire' : 'chiusa-calendario' },
        h('div', { class: 'ps-testo' }, h('span', { class: 'piccolo', id: 'tit-pista' }, 'Stato della pista'), h('b', { class: 'ps-v' }, parola), h('span', { class: 'piccolo' }, sotto),
          h('span', { class: 'piccolo' }, pa ? 'Prossima apertura programmata: ' + (pa.data === oggi ? 'oggi' : M.dataLunga(pa.data)) + ' alle ' + pa.ora : 'Nessuna apertura nei prossimi 90 giorni'),
          h('span', { class: 'piccolo' }, 'Aprire o chiudere la pista vale per oggi. Le prenotazioni dei giorni futuri seguono il calendario.')),
        h('div', { class: 'ps-az' },
          puoA && !(op && op.stato === 'aperta') ? h('button', { class: 'btn pieno grande', id: 'ps-apri', onClick: apri }, op && op.stato === 'chiusa' ? 'Riapri la pista' : 'Apri la pista') : null,
          puoC && !(op && op.stato === 'chiusa') ? h('button', { class: 'btn grande', id: 'ps-chiudi', onClick: chiudi }, 'Chiudi la pista') : null,
          h('a', { class: 'btn grande', href: '#/p/' + c.pid + '/calendario' }, 'Calendario'))),
      sezioneRental(c), /* RNT-02: turno Rental, KeiBox Rental e classifica (schema comune) */
      h('div', { class: 'numeri' },
        h('div', null, h('span', { class: 'piccolo' }, 'Prossimo turno'), h('span', { class: 'v' }, prossimoTurno && !(op && op.stato === 'chiusa') ? M.hhmm(prossimoTurno.m) : '—'), h('span', { class: 'piccolo' }, 'secondo il calendario')),
        h('div', null, h('span', { class: 'piccolo' }, 'Vendibili ora'), h('span', { class: 'v' }, op && op.stato === 'chiusa' ? '0' : String(vend)), h('span', { class: 'piccolo' }, 'posti nei turni di oggi')),
        h('div', null, h('span', { class: 'piccolo' }, 'Prenotazioni di oggi'), h('span', { class: 'v' }, String(giorno.filter(b => M.VALIDE.includes(b.stato) || b.stato === 'In attesa').length)), h('span', { class: 'piccolo' }, rimaste.length + ' ancora da fare'))),
      vedeVoceGestionale(c.ctx, 'corse') ? inPistaOra(c) : null, /* HOME-IN-PISTA: i turni in corso anche in home */
      comandiRapidi(c),
      prossima && !(op && op.stato === 'chiusa') ? h('button', { class: 'riga prossima', onClick: () => apriPrenotazione(c, prossima.id) },
        h('span', { class: 'c' }, h('span', { class: 'tipo' }, 'Prossimo in pista'), h('span', { class: 'tt' }, prossima.ora + ' · ' + c.F.nomeCliente(sede, prossima)),
          h('span', { class: 'st' }, prossima.piloti + ' piloti · ' + nomeMezzo(sede, prossima) + ' · ' + M.servizio(sede, prossima.servizio).nome))) : null,
      ...annullateRecenti(sede, oggi).map(b => h('button', { class: 'riga prossima annullata', 'data-annullata': b.id, onClick: () => apri(c, b) },
        h('span', { class: 'c' }, h('span', { class: 'tipo' }, 'ANNULLATA'), h('span', { class: 'tt' }, (b.data === oggi ? '' : M.dataBreve(b.data) + ' · ') + b.ora + ' · ' + c.F.nomeCliente(sede, b)),
          h('span', { class: 'st' }, testoAnnullata(b))))),
      consegneDiOggi(c),
      codaDaGestire(c, 'oggi'));
  },
};
export const nomeMezzo = (sede, b) => { const m = b.modello && sede.modelli.find(x => x.id === b.modello); return m ? m.nome : M.tipologia(sede, b.tipologia).nome; };

/** Consegne e restituzioni delle attrezzature della giornata (11.8, 11.9). */
export function consegneDiOggi(c) {
  const sede = c.dati.sede, oggi = c.F.oggi();
  const lista = M.delGiorno(sede, oggi).filter(b => (b.extra || []).some(e => ['camera', 'mentoniera'].includes(e.id) && ['prenotato', 'consegnato'].includes(e.stato)) && !['Cancellata', 'Rifiutata'].includes(b.stato));
  if (!lista.length) return null;
  return sezione('Consegne e restituzioni di oggi', lista.map(b => { const e = b.extra.filter(x => ['camera', 'mentoniera'].includes(x.id));
    return riga({ tipo: b.ora + ' · ' + c.F.nomeCliente(sede, b), titolo: e.map(x => (x.id === 'camera' ? 'Action camera' : 'Mentoniera') + ' · ' + x.stato).join(' · '), sotto: b.stato === 'In attesa' ? 'Prima conferma la prenotazione' : 'Consegna con l’unità scansionata, ritiro con il controllo dello stato',
      azione: 'Apri', onAzione: () => apriPrenotazione(c, b.id), attr: { 'data-consegna': b.id } }); }), lista.length);
}

// COMANDI-01 (Salvo 15/12/2026 07:50): «qui dobbiamo creare una sezione tipo comandi rapidi dove mettiamo questo» (Turni e Mini GP).
// In Oggi, tutto quello che il banco fa più spesso, a un tocco: i due grandi (Nuovo turno, Mini GP) e le tessere. Ogni comando compare
// solo se la voce che apre è permessa a chi è entrato (stesse regole del Menu).
function comandiRapidi(c) {
  const p = '#/p/' + c.pid + '/', ok = (v) => vedeVoceGestionale(c.ctx, v);
  const grande = (id, href, tit, sotto, pieno) => h('a', { id, href, class: 'cr-grande' + (pieno ? ' pieno' : '') }, h('b', null, tit), h('span', null, sotto));
  const tessera = (id, href, ic, tit, sotto) => h('a', { id, href, class: 'ikm-tessera' }, icona(ic, 22), h('span', null, h('b', null, tit), h('span', null, sotto)));
  const tessere = [
    ok('nuova') && tessera('cr-nuova', p + 'nuova', ICONE.nuova, 'Nuova prenotazione', 'Per telefono o al banco'),
    ok('prenotazioni') && tessera('cr-prenotazioni', p + 'prenotazioni', ICONE.prenotazioni || ICONE.calendario, 'Prenotazioni', 'Da confermare, di oggi e dei prossimi giorni'),
    ok('corse') && tessera('cr-clienti', p + 'corse/clienti', ICONE.clienti, 'Clienti della pista', 'Cerca per nome, storico e giro migliore'),
    ok('corse') && tessera('cr-listino', p + 'corse/listino', ICONE.mezzi, 'Listino', 'Kart, durate e prezzi · si paga alla cassa'),
    ok('mezzi') && tessera('cr-mezzi', p + 'mezzi', ICONE.mezzi, 'Mezzi e prezzi', 'Kart, attrezzature e tariffe'),
    ok('sicurezza') && tessera('cr-sicurezza', p + 'sicurezza', ICONE.sicurezza || ICONE.mezzi, 'Sicurezza e imprevisti', 'Ferma la pista, riduci i posti'),
  ].filter(Boolean);
  return h('section', { class: 'comandi-rapidi', 'aria-labelledby': 'tit-comandi' }, h('h2', { id: 'tit-comandi', class: 'h-blk' }, 'Comandi rapidi'),
    ok('corse') ? h('div', { class: 'cr-due' }, grande('corse-nuovo-turno', p + 'corse/turno', 'Nuovo turno', 'Un cliente, un kart, un codice', true),
      grande('corse-nuovo-gp', p + 'corse/minigp', 'Mini GP', 'Gara fra amici, un codice per tutti', false)) : null,
    tessere.length ? h('div', { class: 'cr-tessere' }, tessere) : null);
}
