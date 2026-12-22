// PREN-SEMPLICE-01 (Salvo 22/12/2026: «dobbiamo semplificare questa pagina») · La giornata in un colpo d'occhio:
// chi arriva, a che ora, cosa fare adesso. Modello: il gestionale del ristorante di Salvo (una riga per prenotazione, data al centro,
// note sotto, WhatsApp). I filtri restano in Elenco; posti per orario e timeline a un tocco in fondo.
import { h, stato, icona, ICONE } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';
import * as M from '../../../core/motore.js';
import { vista, ST_PRENOTAZIONE } from '../_voce.js';
import { avvisi } from './fasce.js';
import { azioneRapida } from './elenco.js';
import { eAnnullata, eNuova, parolaStato, apri, minutiInAttesa } from '../avvisi.js';
import { iniziaDa } from '../nuova.js';

const PRIMI = 6;            // orari liberi mostrati prima di «Tutti gli orari»
const tutti = {};           // sede → elenco degli orari aperto

function giorno(c) {
  const v = vista(c), oggi = c.F.oggi();
  const vai = (d) => { v.data = d; c.ridisegna(); };
  const nome = v.data === oggi ? 'Oggi' : v.data === M.piuGiorni(oggi, 1) ? 'Domani' : v.data === M.piuGiorni(oggi, -1) ? 'Ieri' : null;
  return h('div', { class: 'pg-giorno', role: 'group', 'aria-label': 'Giornata' },
    h('button', { class: 'btn', 'aria-label': 'Giorno precedente', onClick: () => vai(M.piuGiorni(v.data, -1)) }, '‹'),
    h('h2', { class: 'pg-data', 'aria-live': 'polite' }, nome ? h('b', null, nome) : null, h('span', null, M.dataLunga(v.data))),
    h('button', { class: 'btn', 'aria-label': 'Giorno successivo', onClick: () => vai(M.piuGiorni(v.data, 1)) }, '›'),
    h('label', { class: 'vh', for: 'nav-data' }, 'Scegli la data dal calendario'),
    h('input', { id: 'nav-data', type: 'date', class: 'data-in', value: v.data, onChange: e => { if (e.target.value) vai(e.target.value); } }),
    v.data !== oggi ? h('button', { class: 'btn-testo', onClick: () => vai(oggi) }, 'Torna a oggi') : null);
}

const cifre = (cl) => ((cl.prefisso || '') + (cl.telefono || '')).replace(/\D/g, '');

function rigaPrenotazione(c, b) {
  const sede = c.dati.sede, scaduta = b.stato === 'In attesa' && minutiInAttesa(b) > 30, sv = M.servizio(sede, b.servizio);
  const cl = b.mascherato ? null : sede.clienti.find(x => x.id === b.cliente), tel = cl && cl.telefono ? (cl.prefisso + ' ' + cl.telefono).trim() : '';
  const fonte = (sede.cfg.tracciamenti.provenienze.find(p => p.id === b.provenienza.tecnica) || {}).nome;
  const note = avvisi(c, b).concat(b.note ? ['Note: ' + b.note] : []);
  const azione = !eAnnullata(b) && (b.stato === 'In attesa' || b.stato === 'Confermata') ? azioneRapida(c, b, { senzaApri: true }) : null;
  return h('li', { class: 'pg-riga' + (eAnnullata(b) ? ' annullata' : '') + (b.stato === 'In attesa' ? ' attesa' : '') + (scaduta ? ' attesa-scaduta' : ''), 'data-prenotazione': b.id,
    'data-cerca': [c.F.nomeCliente(sede, b), tel, tel.replace(/\s/g, ''), b.note || '', sv.nome].join(' ').toLowerCase() },
    h('button', { class: 'pg-nome', onClick: () => apri(c, b) }, eNuova(b) ? h('span', { class: 'badge-nuova' }, 'NUOVA') : null, h('b', null, c.F.nomeCliente(sede, b)), fonte ? h('span', { class: 'pg-fonte' }, fonte) : null),
    h('span', { class: 'pg-tel' }, tel ? h('a', { href: 'tel:+' + cifre(cl) }, tel) : null),
    h('span', { class: 'pg-piloti' }, String(b.piloti), h('span', { class: 'pg-solo-tel' }, b.piloti === 1 ? ' pilota' : ' piloti')),
    h('b', { class: 'pg-ora' }, b.ora),
    h('span', { class: 'pg-cosa' }, sv.nome + (b.turni > 1 ? ' · ' + b.turni + ' turni' : '')),
    h('span', { class: 'pg-stato' }, stato(scaduta ? 'stop' : ST_PRENOTAZIONE[b.stato] || 'neu', parolaStato(b))),
    h('span', { class: 'pg-azioni' }, azione, tel && !eAnnullata(b) ? h('a', { class: 'btn', href: 'https://wa.me/' + cifre(cl), target: '_blank', rel: 'noopener', 'aria-label': 'WhatsApp a ' + c.F.nomeCliente(sede, b) }, 'WhatsApp') : null),
    note.length ? h('p', { class: 'pg-note' }, note.join(' · ')) : null);
}

/** Cerca nella giornata mentre si scrive: nasconde le righe, senza ridisegnare la pagina. */
function cerca(e) {
  const q = e.target.value.trim().toLowerCase(), pg = e.target.closest('.pg');
  let n = 0; pg.querySelectorAll('.pg-riga').forEach(r => { r.hidden = !!q && !r.dataset.cerca.includes(q); if (!r.hidden) n++; });
  pg.querySelector('.pg-niente').hidden = n > 0;
}

function orariLiberi(c) {
  const v = vista(c), sede = c.dati.sede, oggi = c.F.oggi();
  if (v.data < oggi) return null;
  const adesso = v.data === oggi ? M.min(c.F.ora()) : -1, una = sede.risorse.length === 1;
  const liberi = M.grigliaGiorno(sede, v.data).filter(x => x.m > adesso).map(x => {
    const celle = sede.risorse.map(r => M.cella(sede, v.data, r.id, x.m)).filter(q => !q.blocco && !q.conflitto && q.liberi > 0);
    return celle.length ? { ora: M.hhmm(x.m), resto: una && celle[0].usati ? celle[0].liberi : null } : null;
  }).filter(Boolean);
  if (!liberi.length) return h('p', { class: 'testo2' }, 'Nessun orario libero in questa giornata.');
  const k = sede.id + v.data, mostra = tutti[k] ? liberi : liberi.slice(0, PRIMI), puo = puoPartner(c.ctx, 'prenotazione.nuova');
  const testo = (o) => [h('b', null, o.ora), o.resto ? h('span', null, o.resto === 1 ? '1 posto' : o.resto + ' posti') : null];
  return h('section', { class: 'sez', 'data-orari-liberi': liberi.length },
    h('h2', { class: 'h-blk' }, puo ? 'Orari liberi: tocca per prenotare' : 'Orari liberi'),
    h('div', { class: 'pg-orari' },
      mostra.map(o => puo ? h('button', { class: 'pg-orario', 'data-orario': o.ora, onClick: () => { iniziaDa(sede, oggi, v.data, o.ora); c.vai('#/p/' + c.pid + '/nuova'); } }, testo(o))
        : h('span', { class: 'pg-orario', 'data-orario': o.ora }, testo(o))),
      liberi.length > PRIMI ? h('button', { class: 'btn-testo', 'aria-expanded': tutti[k] ? 'true' : 'false', onClick: () => { tutti[k] = !tutti[k]; c.ridisegna(); } }, tutti[k] ? 'Mostra meno' : 'Tutti gli orari (' + liberi.length + ')') : null));
}

export default function vistaGiornata(c) {
  const v = vista(c), sede = c.dati.sede;
  const lista = M.delGiorno(sede, v.data).slice().sort((a, b) => a.ora.localeCompare(b.ora) || a.id.localeCompare(b.id));
  const attive = lista.filter(b => !eAnnullata(b)), conflitti = M.conflitti(sede, v.data);
  const aperta = M.fasce(sede, v.data).length > 0, piloti = attive.reduce((n, b) => n + b.piloti, 0);
  const conto = (n, t) => h('span', null, h('b', null, String(n)), ' ' + t);
  return h('div', { class: 'colonna pg' },
    giorno(c),
    conflitti.length ? h('div', { class: 'nota-ruolo avviso-box', role: 'alert' }, icona(ICONE.info, 18, { spessore: '2' }),
      h('span', null, h('b', null, conflitti.length === 1 ? '1 conflitto da gestire: ' : conflitti.length + ' conflitti da gestire: '), conflitti.map(x => x.ora + ' · ' + x.motivo).join(' · '))) : null,
    lista.length ? h('section', { class: 'sez' },
      h('div', { class: 'pg-barra' },
        h('label', { class: 'vh', for: 'pg-cerca' }, 'Cerca nella giornata'), h('input', { id: 'pg-cerca', type: 'search', placeholder: 'Cerca nome o telefono', autocomplete: 'off', onInput: cerca }),
        h('p', { class: 'pg-conti' }, conto(attive.filter(b => b.stato === 'In attesa').length, 'da confermare'), conto(attive.filter(b => ['Arrivata', 'In pista', 'Completata'].includes(b.stato)).length, 'arrivate'), conto(piloti, piloti === 1 ? 'pilota' : 'piloti'))),
      h('div', { class: 'pg-tabella' },
        h('div', { class: 'pg-testa', 'aria-hidden': 'true' }, ['Nome', 'Telefono', 'Piloti', 'Ora', 'Servizio', 'Stato', 'Azioni'].map(t => h('span', null, t))),
        h('ul', { class: 'pg-lista' }, lista.map(b => rigaPrenotazione(c, b)))),
      h('p', { class: 'pg-niente testo2', role: 'status', hidden: true }, 'Nessuna prenotazione con questo nome o telefono.'))
      : h('div', { class: 'pg-vuoto' }, h('b', null, aperta ? 'Nessuna prenotazione' : 'Pista chiusa in questa giornata'),
        h('span', null, aperta ? 'Quando qualcuno prenota lo trovi qui.' : 'Giorni e orari si cambiano dal Calendario.')),
    aperta ? orariLiberi(c) : null);
}
