// GESTIONALI-01 (Salvo 14/12/2026 21:52-22:03): «Io voglio vedere il gestionale del Manager… la stessa cosa per lo Scout, per il KartLabber, per la pista».
// Professionista (#/pro/<scheda>), Scout (#/scout/<scheda>) e KartLabber (#/kartlabber/<scheda>) hanno un gestionale come quello della pista:
// (PRO-RICHIESTE-01, Salvo 22/12/2026: «lo stesso manager adattato alle loro esigenze»: le quattro schede sono quelle della pista, Servizi sta nel Menu.)
// schede in alto, Menu a destra, barra in basso sul telefono. Stesse funzioni del database dell'area (permessi decisi lì).
import { h, icona, ICONE } from '../../core/ui.js';
import { AREA } from './area.js';
import { vSchedaPro } from './scheda-pro.js';
import { vCalendarioPro } from './calendario-pro.js';
import { vPrenotazioniPro } from './prenotazioni-pro.js';
import { vQuotaPro } from './quota-pro.js';

const G = {
  pro: { fn: 'area_pro', nome: 'Professionista', titolo: 'Area Professionista',
    schede: [['oggi', 'Oggi', ICONE.home || 'M3 11 12 4l9 7v9h-6v-6H9v6H3z'], ['calendario', 'Calendario', 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4'], ['pagina', 'La tua pagina', 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5'], ['prenotazioni', 'Prenotazioni', ICONE.prenotazioni]],
    menu: [['servizi', 'Servizi', 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z'], ['guadagni', 'Guadagni e visite', 'M4 19h16M7 16V9M12 16V5M17 16v-4'], ['quota', 'Quota', 'M3 6h18v12H3zM3 10h18M7 15h4'], ['contratto', 'Contratto e fatture', 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6']] },
  scout: { fn: 'area_scout', nome: 'Scout', titolo: 'Manager Scout',
    schede: [['oggi', 'Oggi', 'M3 11 12 4l9 7v9h-6v-6H9v6H3z'], ['link', 'Il tuo link', 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1'], ['piste', 'Le tue piste', 'M4 19h16M6 15l4-8 4 5 4-7'], ['commissioni', 'Commissioni', 'M4 19h16M7 16V9M12 16V5M17 16v-4']],
    menu: [['segnala', 'Segnala una pista', 'M12 5v14M5 12h14'], ['accordo', 'Il tuo accordo', 'M7 3h7l5 5v13H7zM14 3v5h5'], ['documenti', 'Documenti', 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6']] },
  kartlabber: { fn: 'area_kartlabber', nome: 'KartLabber', titolo: 'Area KartLabber',
    schede: [['oggi', 'Oggi', 'M3 11 12 4l9 7v9h-6v-6H9v6H3z'], ['piloti', 'I tuoi piloti', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'], ['pagamenti', 'Pagamenti', 'M3 7h18v10H3zM3 11h18']],
    menu: [] },
};
let menuAperto = false;

function corpo(tipo, sez, d, c, email, pid, base, dopo) {
  const A = AREA;
  if (tipo === 'pro') {
    if (sez === 'pagina') return vSchedaPro(c, email, 'profilo', pid);
    if (sez === 'servizi') return vSchedaPro(c, email, 'servizi', pid);
    if (sez === 'calendario') return vCalendarioPro(c, pid);
    if (sez === 'prenotazioni') return vPrenotazioniPro(c, pid, d);
    if (sez === 'quota') return vQuotaPro(c, pid, dopo);
    return A.vPro(d, { oggi: ['stato', 'attesa', 'numeri', 'prossime'], guadagni: ['guadagni', 'visite'], contratto: ['contratto', 'documenti'] }[sez] || ['stato', 'attesa', 'numeri', 'prossime'], base);
  }
  if (tipo === 'scout') return A.vScout(d, true, c, { oggi: ['stato', 'numeri', 'arrivi'], link: ['link', 'arrivi'], piste: ['piste', 'segnala'], segnala: ['segnala'], commissioni: ['numeri', 'commissioni'], accordo: ['accordo'], documenti: ['documenti'] }[sez] || ['stato', 'numeri', 'arrivi']);
  return A.vKartlabber(d, { oggi: ['stato', 'numeri'], piloti: ['piloti'], pagamenti: ['pagamenti'] }[sez] || ['stato', 'numeri']);
}

/** #/pro/<scheda> · #/scout/<scheda> · #/kartlabber/<scheda> */
export function renderGestionale({ tipo, parti, sessione, ridisegna, esci, logo, banda }) {
  // #/pro/di/<id>/<scheda>: la Direzione apre il gestionale di un professionista, come fa con le piste (il permesso lo dà il database)
  const pid = tipo === 'pro' && parti[1] === 'di' && parti[2] ? parti[2] : null, propria = !!pid && !['dir', 'adm'].includes(sessione.interno),   // DUE-SCHEDE-01: la seconda scheda dello stesso account
    base = '#/' + tipo + '/' + (pid ? 'di/' + encodeURIComponent(pid) + '/' : ''), chiesta = pid ? parti[3] : parti[1];
  const g = G[tipo], tutte = [...g.schede, ...g.menu], sez = tutte.some(([k]) => k === chiesta) ? chiesta : 'oggi';
  const kd = pid ? 'tutti:pro:' + pid : tipo, c = { ridisegna, propria, cambiata: () => { delete AREA.ST.dati[kd]; } };
  AREA.carica(kd, pid ? 'area_pro_di' : g.fn, pid ? { p_id: pid } : {}, c);
  const d = AREA.ST.dati[kd];
  const titolo = (tutte.find(([k]) => k === sez) || [])[1];
  const nome = d && !d.errore ? (tipo === 'pro' ? (d.scheda || {}).nome : tipo === 'scout' ? (d.scheda || {}).nome : d.nome) : '';
  const slug = tipo === 'pro' && d && d.scheda && d.scheda.stato === 'Approvato' && d.scheda.slug;
  const attese = tipo === 'pro' && d && Number(d.richieste_attesa) || 0, conta = (k) => k === 'prenotazioni' && attese ? h('span', { class: 'pg-conta', 'data-attese': '', 'aria-label': attese + ' da gestire' }, String(attese)) : null;
  const chiudi = () => { menuAperto = false; };
  const testata = h('header', { class: 'host-testa' },
    h('a', { class: 'host-logo', href: base + 'oggi', 'aria-label': 'KeiPaddock Manager, Oggi' }, h('img', { src: logo, alt: 'KeiPaddock', width: 153, height: 22 }), h('span', null, 'Manager')),
    h('nav', { class: 'host-schede', 'aria-label': 'Sezioni principali' }, g.schede.map(([k, t]) => h('a', { href: base + k, 'aria-current': sez === k ? 'page' : null, 'data-scheda-g': k }, t, conta(k)))),
    h('div', { class: 'host-destra' }, h('span', { class: 'host-pista-nome' }, nome || g.nome),
      slug ? h('a', { class: 'host-mostra', href: 'https://keipaddock.com/#/professionisti/' + slug, target: '_blank', rel: 'noopener', 'data-vedi-pagina': '' }, 'Vedi la pagina') : null,
      h('button', { class: 'host-menu-btn', type: 'button', 'aria-label': 'Menu', 'aria-haspopup': 'dialog', 'aria-expanded': String(menuAperto), 'data-host-menu': '', onClick: () => { menuAperto = !menuAperto; ridisegna(); } },
        icona('M3 6h18M3 12h18M3 18h18', 18, { spessore: '2' }), h('span', { class: 'host-ini', 'aria-hidden': 'true' }, String((sessione.nome || '?')[0]).toUpperCase()))));
  const menu = menuAperto ? h('div', { class: 'host-velo', onClick: e => { if (e.target === e.currentTarget) { chiudi(); ridisegna(); } } },
    h('aside', { class: 'host-menu', role: 'dialog', 'aria-label': 'Menu' },
      h('div', { class: 'host-menu-testa' }, h('h2', null, g.titolo), h('button', { class: 'host-chiudi', type: 'button', 'aria-label': 'Chiudi il menu', onClick: () => { chiudi(); ridisegna(); } }, '✕')),
      h('nav', { class: 'host-voci', 'aria-label': 'Altre sezioni' }, [...g.schede, ...g.menu].map(([k, t, ic]) => h('a', { class: 'host-voce', href: base + k, 'aria-current': sez === k ? 'page' : null, onClick: chiudi, 'data-voce-g': k }, icona(ic, 22), h('span', null, t), conta(k)))),
      h('div', { class: 'host-fondo' },
        h('a', { class: 'host-voce', href: '#/area', onClick: chiudi, 'data-cambia': '' }, icona('M4 7h13l-3-3M20 17H7l3 3', 22), h('span', null, 'Cambia area')),
        h('button', { class: 'host-voce', type: 'button', onClick: () => { chiudi(); esci(); } }, icona(ICONE.esci, 22), h('span', null, 'Esci'))))) : null;
  const contenuto = !d ? [h('p', { role: 'status' }, 'Carico…')]
    : d.errore ? [h('p', { class: 'errore', role: 'alert' }, 'Non riesco a leggere i tuoi dati: ' + d.errore), h('p', null, h('a', { href: '#/area' }, 'Torna alla scelta'))]
    : corpo(tipo, sez, d, c, sessione.nome, pid, base, pid ? parti[4] : parti[2]);
  const basso = h('nav', { class: 'host-basso', 'aria-label': 'Sezioni principali' },
    g.schede.map(([k, t, ic]) => h('a', { href: base + k, 'aria-current': sez === k ? 'page' : null }, icona(ic, 22), t, conta(k))),
    h('button', { type: 'button', 'data-host-menu': '', onClick: () => { menuAperto = true; ridisegna(); } }, icona('M3 6h18M3 12h18M3 18h18', 22, { spessore: '2' }), 'Menu'));
  document.body.classList.add('host');
  return [banda, h('a', { class: 'vh', href: '#contenuto' }, 'Vai al contenuto'), testata,
    h('main', { class: 'host-pagina pagina ar-g', id: 'contenuto', tabindex: '-1', 'data-voce': sez, 'data-gestionale': tipo }, pid && !propria ? h('p', { class: 'ar-prova', 'data-per-conto': '' }, 'Stai modificando la scheda di ' + (nome || 'un professionista') + '. ', h('a', { href: '#/area/tutti/pro/' + encodeURIComponent(pid) }, 'Torna all’elenco')) : null,
      h('h1', { class: 'ar-g-tit' }, titolo), ...contenuto), basso, menu].filter(Boolean);
}
