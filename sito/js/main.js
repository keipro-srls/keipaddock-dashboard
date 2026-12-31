// KeiPaddock Manager · guscio, navigazione e instradamento.
// Due aree nello stesso gestionale, con moduli e permessi distinti (RENTAL-01: «un'unica area gestionale»):
//   #/admin/<sezione>[/<id>]   KeiPaddock Admin, otto sezioni (macrofase 7)
//   #/p/<partner>/<voce>       gestionale del partner, cinque voci + Nuova e Sicurezza (macrofase 6)

import { h, icona, ICONE, accessoNegato } from './core/ui.js';
import { RUOLI_INTERNI, RUOLI_PARTNER, vedeSezioneAdmin, ruoloInternoValido, vedeVoceGestionale } from './core/permessi.js';
import { CONFIG } from './config.js';
import { avviaTabelleOrdinabili } from './core/ordina-tabelle.js';
// «reale» cambia solo la fonte dei dati e l'accesso.
const REALE = CONFIG.modo === 'reale';
// PORTALE-01 (Salvo, 10/12/2026): il portale pubblico è keipaddock.com; i vecchi indirizzi #/portale/… del Manager vero ci rimandano.
// Solo nel sito vero (non nella demo né nelle prove) e solo sul dominio del Manager.
export function rimandoPortale(hash) {
  const p = String(hash || '').replace(/^#\/portale\/?/, '').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  const s = (x) => encodeURIComponent(x || '');
  if (p[0] === 'c' && p[1]) return '/circuito/' + s(p[1]) + (p[2] === 'prenota' ? '/prenota' : '');
  if (p[0] === 'p' && p[1]) return '/prenotazione/?c=' + s(p[1]);
  if (p[0] === 'gare') return p[1] && p[1] !== 'campionato' ? '/gara/?g=' + s(p[1]) : '/gare/';
  return { mie: '/prenotazioni/', account: '/prenotazioni/', privacy: '/privacy/', termini: '/termini/', cookie: '/cookie/', keipro: '/chi-siamo/', piste: '/piste/', app: '/app/' }[p[0]] || '/';
}
if (REALE && /^manager\.keipaddock\.com$/.test(location.hostname) && /^#\/portale(\/|$)/.test(location.hash)) location.replace('https://keipaddock.com' + rimandoPortale(location.hash));
// PADDOCK-DASHBOARD-01 (Salvo, 10/12/2026): manager.keipaddock.com è solo per gli affiliati (#/p/…).
// L'area interna #/admin vive solo su dashboard.keipaddock.com (vedi sotto per keipaddock.com/admin).
// MANAGER-SEPARATO-01 (Salvo, 10/12/2026 15:32: «manager.keipaddock.com mi riporta su dashboard. Non va bene»; 15:28: «manager e
// dashboard devono essere due cose distinte e separate»): il Manager non porta mai alla Dashboard. Un vecchio indirizzo #/admin
// sul Manager torna alla pagina iniziale del Manager (le piste dell'utente).
const MANAGER = typeof location !== 'undefined' && location.hostname === 'manager.keipaddock.com';
if (MANAGER && /^#\/?admin/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
if (MANAGER) window.addEventListener('hashchange', () => { if (/^#\/?admin/.test(location.hash)) location.replace('#/'); });
// PADDOCK-DASHBOARD-01: l'interno di KeiPRO vive su dashboard.keipaddock.com. manager.keipaddock.com resta per le piste (#/p/…).
const VERSO_DASHBOARD = (() => { const d = CONFIG.dashboard; if (!d || !d.attiva || typeof location === 'undefined') return null;
  if (/^(www\.)?keipaddock\.com$/.test(location.hostname) && /\/admin(\/|$)/.test(location.pathname)) return d.url + '/' + (location.hash || '#/admin/control-room');
  return null; })();
if (VERSO_DASHBOARD) { location.replace(VERSO_DASHBOARD); await new Promise(() => {}); }
// T7: Admin e gestionale si caricano solo quando servono
/** Sezione in errore: messaggio leggibile, errore registrato (console e registro locale della sessione, per l'assistenza). */
function erroreSezione(mod, e) {
  console.error('[KeiPaddock Manager] errore in «' + (mod && mod.titolo) + '»', e);
  try { const l = JSON.parse(sessionStorage.getItem('kp-errori') || '[]'); l.unshift({ quando: new Date().toISOString(), sezione: mod && mod.id, errore: String(e && e.message || e), dove: String(e && e.stack || '').split('\n').slice(0, 3).join(' | ') }); sessionStorage.setItem('kp-errori', JSON.stringify(l.slice(0, 20))); } catch { /* registro non disponibile */ }
  return h('div', { class: 'colonna', role: 'alert', 'data-errore-sezione': mod && mod.id },
    h('h1', { class: 'h-pag' }, (mod && mod.titolo) || 'Sezione'),
    h('p', { class: 'avviso' }, 'Qualcosa non va, ricarica la pagina. Se succede ancora, scrivici: l’errore è stato registrato.'),
    h('p', { class: 'piccolo', 'data-errore-dettaglio': '', stile: 'user-select:all' }, 'Dettaglio per l’assistenza: ' + String(e && e.message || e).slice(0, 200)),
    h('button', { class: 'btn pieno', stile: 'align-self:flex-start', onClick: () => location.reload() }, 'Ricarica'));
}
let MODULI_ADMIN = null, MODULI_GESTIONALE = null, accesso = null, RA = null;
const inArrivo = {};
const caricaArea = (area) => inArrivo[area] || (inArrivo[area] =
  area === 'admin' ? import('./moduli/registro-admin.js').then(r => { MODULI_ADMIN = r.MODULI_ADMIN; RA = r; })
  : area === 'gestionale' ? import('./moduli/registro-gestionale.js').then(r => { MODULI_GESTIONALE = r.MODULI_GESTIONALE; })
  : import('./moduli/accesso.js').then(a => { accesso = a.default; }));
// fuori dalla pagina pubblica l'area giusta si scarica insieme ai dati, non dopo
const areaDi = (hash) => /^#\/?admin/.test(hash) ? 'admin' : /^#\/?p\//.test(hash) ? 'gestionale' : /^#\/?portale/.test(hash) ? null : 'accesso';
if (areaDi(location.hash)) { caricaArea(areaDi(location.hash)); if (!REALE) caricaArea('accesso'); }
// T7: dati dimostrativi solo nella demo
const F = REALE ? await import('./core/fonte-reale.js') : await import('./core/fonte.js');
const RM = REALE ? await import('./core/remoto.js') : null;
if (REALE) document.body.classList.add('reale');
import { t, lingua, cambiaLingua, LINGUE } from './core/lingua.js';
import portaleHome, { impostaTipo, impostaPiloti } from './moduli/portale/home.js';
import portaleCircuito from './moduli/portale/circuito.js';
import { cssPlus } from './moduli/portale/comune.js';
import { renderArea, azzeraArea } from './moduli/area/area.js';
import { renderGestionale } from './moduli/area/gestionali.js';   // GESTIONALI-01   // AREA-04: manager.keipaddock.com/#/area
// T7: la prenotazione si scarica solo quando serve
let portalePrenota = null, portalePagine = null, portaleGare = null;
const PAGINE = ['servizi', 'app', 'piste', 'gruppi', 'scout', 'keipro', 'contatti', 'privacy', 'termini', 'cookie'];
import portalePrenotazione from './moduli/portale/prenotazione.js';
import { regala, verificaBuono, areaPersonale } from './moduli/portale/altre.js';
import portaleMie from './moduli/portale/mie.js';

// Demo privata: banda fissa su ogni schermata (direttiva Direzione 29/11/2026)
// Punti di vista della demo, senza ricaricare.
const VISTE = [['cliente', 'Cliente', 'Cliente', null, '#/portale'], ['gestore', 'Paddocker · Triscina', 'Triscina', 'tittri', '#/p/p13/oggi'], ['pergusa', 'Paddocker · Pergusa', 'Pergusa', 'titper', '#/p/p14/corse'], ['direzione', 'Direzione KeiPRO', 'KeiPRO', 'dir', '#/admin/ecosistema']];
const srcQr = (q) => { let t = String(q || '').trim(); if (/;base64,/.test(t)) return t; if (t.startsWith('data:')) t = t.slice(t.indexOf(',') + 1);
  try { if (/%3C/i.test(t)) t = decodeURIComponent(t); } catch { /* in chiaro */ } return 'data:image/svg+xml,' + encodeURIComponent(t); };   // QR TOTP di Supabase: SVG grezzo o data URI
function vistaAttiva() { if ((location.hash || '').startsWith('#/portale')) return 'cliente'; const p = sessione && sessione.id; return p === 'tittri' ? 'gestore' : p === 'titper' ? 'pergusa' : p === 'dir' ? 'direzione' : ''; }
function passaA(id, prof, dest) { if (prof && !(sessione && sessione.id === prof)) { ss.set('kpm-profilo', prof); ss.set('kpm-delega', null); sessione = caricaSessione(); } location.hash = dest; disegna(); }
function banda() {
  if (REALE) return null;
  const att = vistaAttiva();
  return h('div', { class: 'banda-demo', role: 'note' },
    h('span', { class: 'bd-testo' }, 'Demo · dati dimostrativi', h('span', null, ' · nessuna transazione, nessun messaggio reale')),
    h('nav', { class: 'bd-viste', 'aria-label': 'Punto di vista della demo' }, VISTE.map(([id, nome, breve, prof, dest]) =>
      h('button', { type: 'button', 'data-vista': id, 'aria-label': nome, 'aria-pressed': att === id ? 'true' : 'false', onClick: () => passaA(id, prof, dest) }, h('span', { class: 'bd-lungo' }, nome), h('span', { class: 'bd-breve', 'aria-hidden': 'true' }, breve)))));
}
function portale(parti) {
  const c = { F, ridisegna: disegna };
  let v;
  if (parti[1] === 'c' && parti[3] === 'prenota') {
    if (!portalePrenota) { Promise.all([import('./moduli/portale/prenota.js'), cssPlus()]).then(([m]) => { portalePrenota = m.default; disegna(); }); return; }
    v = portalePrenota(c, parti[2]);
  }
  else if (PAGINE.includes(parti[1])) {
    if (!portalePagine) { Promise.all([import('./moduli/portale/pagine.js'), cssPlus()]).then(([m]) => { portalePagine = m; disegna(); }); return; }
    const P = portalePagine;
    v = parti[1] === 'servizi' ? P.servizi(c) : parti[1] === 'app' ? P.app(c, parti[2]) : parti[1] === 'piste' ? P.piste(c, parti[2]) : parti[1] === 'gruppi' ? P.gruppi(c, impostaPiloti) : parti[1] === 'keipro' ? P.keipro(c) : ['termini', 'privacy', 'cookie'].includes(parti[1]) ? P.legale(c, parti[1]) : P.inPreparazione(c, parti[1]);
  }
  else if (parti[1] === 'gare') {
    if (!portaleGare) { Promise.all([import('./moduli/portale/gare.js'), F.preparaGare ? F.preparaGare() : null, cssPlus()]).then(([m]) => { portaleGare = m; disegna(); }); return; }
    v = parti[2] === 'campionato' ? portaleGare.campionatoPagina(c, parti[3]) : parti[2] ? portaleGare.dettaglio(c, parti[2]) : portaleGare.elenco(c);
  }
  else if (parti[1] === 'kart-proprio') { impostaTipo('kart-proprio'); v = portaleHome(c); }
  else if (parti[1] === 'c') { cssPlus(); v = portaleCircuito(c, parti[2]); }   // la testata con la foto vive in portale-plus.css (Salvo, 10/12/2026: senza, il velo copriva tutta la pagina)
  else if (parti[1] === 'p') v = portalePrenotazione(c, parti[2]);
  else if (parti[1] === 'regala') v = regala(c);
  else if (parti[1] === 'buono') v = verificaBuono(c);
  else if (parti[1] === 'account') v = areaPersonale(c);
  else if (parti[1] === 'mie') v = portaleMie(c);
  else v = portaleHome(c);
  document.title = 'KeiPaddock · demo del portale';
  app.append(...[banda(), v].filter(Boolean));
}

const app = document.getElementById('app');
const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* storage non disponibile */ } } };

let sessione = null;
// Manager reale: ricarica la sede ogni minuto per vedere subito le prenotazioni nuove e gli annullamenti (senza ridisegnare mentre si scrive)
if (REALE) setInterval(() => {
  const p = (location.hash || '').split('/'); if (p[1] !== 'p' || !p[2] || !F.caricaSede || document.hidden) return;
  F.caricaSede(p[2]).then(() => { const a = document.activeElement; if (!(a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName)) && !document.querySelector('dialog[open]')) disegna(); }).catch(() => {});
}, 60000);
let sessioneReale = null, erroreServer = null, passoAccesso = { fase: 'credenziali', errore: '' };
let altroAperto = false;

function caricaSessione() {
  if (REALE) return sessioneReale;
  const id = ss.get('kpm-profilo');
  if (!id) return null;
  const pr = F.profili().find(x => x.id === id);
  if (!pr) return null;
  return { id: pr.id, nome: pr.nome, interno: pr.interno, membri: pr.membri, oggi: F.oggi(), delegaAttiva: JSON.parse(ss.get('kpm-delega') || 'null') };
}
export function entra(idProfilo) { ss.set('kpm-profilo', idProfilo); ss.set('kpm-delega', null); sessione = caricaSessione(); location.hash = '#/'; disegna(); }
function esci() { if (REALE) { RM.esci(); sessioneReale = null; }
  ss.set('kpm-profilo', null); ss.set('kpm-delega', null); sessione = null; azzeraArea(); location.hash = '#/'; disegna(); }
// SESSIONE-FINITA-01: se l'accesso scade mentre si lavora si torna alla pagina di accesso, con il motivo
if (REALE) RM.suCambioSessione(s => {
  if (s || !sessioneReale) return;
  sessioneReale = null; sessione = null; azzeraArea(); passoAccesso = { fase: 'credenziali', errore: 'L’accesso è scaduto: entra di nuovo.' }; disegna();
});
function avviaDelega(delega) { ss.set('kpm-delega', JSON.stringify({ id: delega.id, partnerId: delega.partnerId, nome: delega.nome, scadenza: delega.scadenza })); sessione = caricaSessione(); location.hash = '#/p/' + delega.partnerId + '/oggi'; }
function terminaDelega() {
  if (REALE) { location.hash = '#/admin/partner'; return; }   // nella modalità reale la delega la verifica il server a ogni azione
  const pid = sessione.delegaAttiva && sessione.delegaAttiva.partnerId; ss.set('kpm-delega', null); sessione = caricaSessione(); location.hash = '#/admin/partner/' + (pid || ''); }

function tema() {
  const salvato = ss.get('kpm-tema');
  const t = salvato || (matchMedia('(prefers-color-scheme: dark)').matches ? 'scuro' : 'chiaro');
  document.documentElement.dataset.tema = t;
  return t;
}
function cambiaTema() { ss.set('kpm-tema', tema() === 'scuro' ? 'chiaro' : 'scuro'); tema(); disegna(); }

function percorso() {
  const parti = (location.hash.replace(/^#\/?/, '').split('?')[0] || '').split('/').filter(Boolean).map(decodeURIComponent);
  return parti;
}
function rottaPredefinita() {
  // DIR-MANAGER-01: sul Manager (manager.keipaddock.com) la Direzione entra nelle piste come amministratore, non nell'interno
  if (MANAGER) return '#/area';   // PROVA-REALE-01: sul Manager si entra dalla scelta (una sola pista e nient'altro: dritto alla pista)
  if (REALE && !CONFIG.soloAdmin && ruoloInternoValido(sessione.interno) && sessione.membri.length) return '#/p/' + sessione.membri[0].partnerId + '/mezzi';
  // AREA-04 (Salvo 14/12 19:42): sul Manager entrano tutti; chi non ha una pista va ai suoi risultati (professionista, Scout, KartLabber)
  if (MANAGER) return sessione.membri.length ? '#/p/' + sessione.membri[0].partnerId + '/oggi' : '#/area';   // sul Manager mai l'interno
  if (ruoloInternoValido(sessione.interno)) return REALE && !CONFIG.soloAdmin ? '#/admin/' + (vedeSezioneAdmin(sessione, 'partner') ? 'partner' : 'catalogo') : (conP0() ? '#/admin/home' : CONFIG.variante === 'piste' ? '#/admin/ikb-circuiti' : '#/admin/control-room');   // Dashboard: si apre la Control Room; P0: Decisioni
  if (sessione.membri.length) return '#/p/' + sessione.membri[0].partnerId + '/oggi';
  return '#/negato';
}

function favicon(href) { const l = document.querySelector('link[rel="icon"]'); if (l && l.getAttribute('href') !== href) l.setAttribute('href', href); }
const MARCHIO_KEIPADDOCK = CONFIG.marchio && CONFIG.marchio.gestionale === 'KeiPaddock Manager';
const logo = (tipo) => { const scuro = document.documentElement.dataset.tema === 'scuro';
  return 'assets/logo/' + (tipo === 'sim' ? 'simbolo' : 'logo') + '-C-' + (scuro ? 'scuro' : 'chiaro') + '.svg'; };
const logoKeipaddock = () => logo('logo');
function cssArea() { if (!document.querySelector('link[data-area]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/area.css'; l.dataset.area = ''; document.head.append(l); } }

function voceNav(m, attiva, href, conta) {
  return h('a', { class: 'voce', href, 'aria-current': attiva ? 'page' : null, 'aria-label': t(m.titolo), title: m.desc || null, 'data-blocco': m.n || null },
    m.n ? h('span', { class: 'num-blocco', 'aria-hidden': 'true' }, m.n) : icona(m.icona), h('span', { class: 'et' }, t(m.titolo)),
    conta && conta.n ? h('span', { class: 'conta ' + (conta.lvl >= 3 ? 'stop' : conta.lvl === 2 ? 'warn' : '') }, String(conta.n)) : null);
}

// MENU-ACCORDION-01 (Salvo, 18/12/2026 07:05: «le piste, i professionisti ecc ecc mettili in accordion»): nella Dashboard ogni blocco con più
// sezioni si apre a fisarmonica e mostra le sue sezioni. Il blocco della pagina aperta è sempre aperto; la freccia apre e chiude gli altri
// senza cambiare pagina. Lo stato resta in memoria finché la pagina è aperta. Con la barra a icone (tablet) le sezioni non si mostrano.
const blocchiAperti = new Set(), blocchiChiusi = new Set();
function voceFisarmonica(v, attivo, sez) {
  const id = v.m.id, aperto = attivo ? !blocchiChiusi.has(id) : blocchiAperti.has(id), idSotto = 'fis-' + id;
  const gira = (e) => { e.preventDefault(); e.stopPropagation();
    if (attivo) { blocchiChiusi.has(id) ? blocchiChiusi.delete(id) : blocchiChiusi.add(id); } else { blocchiAperti.has(id) ? blocchiAperti.delete(id) : blocchiAperti.add(id); }
    disegna(); };
  return h('div', { class: 'fis' + (aperto ? ' aperta' : ''), 'data-fisarmonica': id },
    h('div', { class: 'fis-testa' }, voceNav(v.m, attivo, v.href, aperto ? null : v.conta),
      h('button', { class: 'fis-freccia', type: 'button', 'aria-expanded': aperto ? 'true' : 'false', 'aria-controls': idSotto,
        'aria-label': (aperto ? 'Chiudi ' : 'Apri ') + t(v.m.titolo), onClick: gira },
        icona('M6 9l6 6 6-6', 16))),
    aperto ? h('div', { class: 'fis-sotto', id: idSotto, role: 'group', 'aria-label': 'Sezioni di ' + t(v.m.titolo) },
      v.sezioni.map(s => h('a', { class: 'fis-voce', href: s.href, 'aria-current': s.id === sez ? 'true' : null, 'data-sezione': s.id },
        h('span', { class: 'et' }, t(s.titolo)), s.conta ? h('span', { class: 'conta ' + (s.conta.lvl >= 3 ? 'stop' : s.conta.lvl === 2 ? 'warn' : '') }, String(s.conta.n)) : null))) : null);
}

// ADMIN-PISTE-01b (Salvo, 13/12/2026 10:47: «fallo comunicare con dashboard»): stesso database, quindi ogni cambio fatto in
// admin.keipaddock.com si vede subito nella Dashboard e viceversa; in più un collegamento diretto fra i due indirizzi.
function ponteAdmin(area) {
  if (area !== 'admin' || !sessione || !ruoloInternoValido(sessione.interno)) return null;
  const suAdmin = CONFIG.variante === 'piste';
  if (!suAdmin && !vedeSezioneAdmin(sessione, 'ikb-circuiti')) return null;
  const qui = typeof location !== 'undefined' ? location.search : '';
  const href = suAdmin ? (REALE ? 'https://dashboard.keipaddock.com/#/admin/control-room' : location.pathname + qui.replace(/[?&]piste=1/, '').replace(/^&/, '?') + '#/admin/control-room')
    : (REALE ? 'https://admin.keipaddock.com/#/admin/ikb-circuiti' : location.pathname + (qui ? qui + '&' : '?') + 'piste=1#/admin/ikb-circuiti');
  return h('a', { class: 'ponte', href, 'data-ponte': suAdmin ? 'dashboard' : 'admin' }, icona(ICONE.partner), h('span', { class: 'pt' }, suAdmin ? 'Dashboard dell’ecosistema' : 'Gestione piste (Admin)'));
}

function contatori() {
  if (!vedeSezioneAdmin(sessione, 'home') || REALE) return {};   // i conteggi della Home sono ancora dimostrativi
  const lv = { dec: 1, warn: 2, sec: 3, stop: 4 };
  const out = {};
  for (const v of F.vociHome(sessione, conP0())) {
    if (v.sez === 'home') continue;
    const c = out[v.sez] || (out[v.sez] = { n: 0, lvl: 0 }); c.n++; c.lvl = Math.max(c.lvl, lv[v.st] || 0);
  }
  return out;
}
const conP0 = () => !REALE && new URLSearchParams(location.search).get('scenario') === 'p0';   // scenario solo dimostrativo

function disegna() {
  tema(); lingua();
  app.replaceChildren();
  const parti = percorso();
  if ((CONFIG.soloAdmin || CONFIG.variante === 'piste') && parti.length && parti[0] !== 'admin') { location.replace(CONFIG.variante === 'piste' ? '#/admin/ikb-circuiti' : '#/admin/control-room'); return; }   // keipaddock.com: solo l'interno
  // portale: scorre con la pagina; gestionale: a pannelli
  document.body.classList.toggle('p-doc', parti[0] === 'portale');
  // identità KeiPaddock nel portale e nel Manager; l'Admin resta KeiPaddock
  document.body.classList.toggle('ikm', parti[0] === 'p');
  document.body.classList.remove('host');
  if (parti[0] === 'p' || (parti[0] === 'portale' && parti[1] === 'mie')) cssPlus();
  favicon('assets/favicon.svg');
  if (parti[0] === 'portale') { portale(parti); return; }
  const serve = parti[0] === 'admin' ? (MODULI_ADMIN ? null : 'admin') : parti[0] === 'p' ? (MODULI_GESTIONALE ? null : 'gestionale') : null;
  const serveAccesso = !REALE && !accesso;
  if (serve || serveAccesso) {
    Promise.all([serve && caricaArea(serve), serveAccesso && caricaArea('accesso')]).then(disegna, e => { app.replaceChildren(accessoNegato('Gestionale non caricato', 'Controlla la connessione e ricarica la pagina. (' + e.message + ')', false)); });
    return;
  }
  sessione = sessione || caricaSessione();
  if (!sessione) { app.append(...[banda(), REALE ? accessoReale() : accesso.render({ profili: F.profili(), entra, logo })].filter(Boolean)); document.title = 'Accesso · KeiPaddock Manager'; return; }
  if (!parti.length) { location.replace(rottaPredefinita()); return; }
  if (['pro', 'scout', 'kartlabber'].includes(parti[0])) {   // GESTIONALI-01: il gestionale di professionista, Scout e KartLabber
    if (CONFIG.soloAdmin || CONFIG.variante === 'piste') { location.replace('#/admin/control-room'); return; }
    document.body.classList.add('ikm'); cssPlus(); cssArea();
    app.append(...renderGestionale({ tipo: parti[0], parti, sessione, ridisegna: disegna, esci, logo: logoKeipaddock(), banda: banda() }));
    document.title = 'KeiPaddock Manager'; return;
  }
  if (parti[0] === 'area') {   // AREA-04: i risultati di piste, professionisti, Scout e KartLabber; la Direzione «vede tutto»
    if (CONFIG.soloAdmin || CONFIG.variante === 'piste') { location.replace('#/admin/control-room'); return; }
    document.body.classList.add('ikm'); cssArea();
    app.append(...renderArea({ parti, sessione, ridisegna: disegna, esci, logo: logoKeipaddock(), dir: ['dir', 'adm'].includes(sessione.interno) && ruoloInternoValido(sessione.interno) }));
    document.title = 'I tuoi risultati · KeiPaddock Manager'; return;
  }

  let area, voci, attiva, contenuto, titoloPag, ctxPartner = null, pid = null, gCorrente = null;
  if (parti[0] === 'admin') {
    area = 'admin';
    const sez = parti[1] || (REALE && !CONFIG.soloAdmin ? 'home' : RA.SEZIONE_INIZIALE);
    if (!RA.inVariante(sez)) { location.replace('#/admin/' + RA.SEZIONE_INIZIALE); return; }   // ADMIN-PISTE-01: su admin.keipaddock.com solo le piste
    const mod = MODULI_ADMIN.find(m => m.id === sez);
    const cont = contatori();
    const vede = (id) => vedeSezioneAdmin(sessione, id) && (!REALE || SEZIONI_ADMIN_REALI.includes(id)) && RA.inVariante(id);
    voci = RA.vociAree(vede, cont); attiva = (RA.areaDi(sez) || {}).id;
    if (!ruoloInternoValido(sessione.interno)) contenuto = accessoNegato('Ruolo non riconosciuto', 'Il ruolo «' + String(sessione.interno).slice(0, 24) + '» non è tra quelli previsti dalla matrice D4. Nel dubbio l’accesso è negato: nessuna sezione nel menu, nessun dato e nessuna azione.', false);
    else if (REALE && !SEZIONI_ADMIN_REALI.includes(sez)) contenuto = accessoNegato('Sezione non ancora collegata al database', 'Qui si usano solo le sezioni collegate ai dati veri. Le altre restano nell’anteprima con i dati dimostrativi.', false);
    else if (!mod || !vedeSezioneAdmin(sessione, sez)) contenuto = accessoNegato('Sezione non disponibile per il tuo ruolo', 'Questa sezione non fa parte del perimetro del ruolo ' + RUOLI_INTERNI[sessione.interno].nome + '. Anche gli accessi diretti all’indirizzo sono negati.');
    else { const pista = pistaScelta(); contenuto = h('div', null, RA.schedeArea(sez, vede), mod.render({ sessione, F, id: parti[2], vai: (h_) => { location.hash = h_; }, ridisegna: disegna, avviaDelega, conP0: conP0(), pista: pista && pista.id, nomePista: pista && pista.nome })); titoloPag = mod.titolo; }
    barra().impostaVoci(RA.vociRicerca(vede));
  } else if (parti[0] === 'p') {
    area = 'partner';
    pid = parti[1]; const voce = parti[2] || 'oggi';
    const g = F.gestionale(sessione, pid);
    ctxPartner = g && g.ctx;
    gCorrente = g;
    voci = ctxPartner ? MODULI_GESTIONALE.filter(m => vedeVoceGestionale(ctxPartner, m.id) && !(m.soloSe && !m.soloSe(g.dati)) && !(g.dati && g.dati.soloRental && !['oggi', 'schermo'].includes(m.id)) && !(REALE && m.id === 'esiti' && !F.ikbEsiti)).map(m => ({ m, href: '#/p/' + pid + '/' + m.id, conta: m.conta && g.dati ? m.conta(g.dati, F.oggi()) : null })) : [];
    attiva = voce;
    // blocco 1 del pacchetto 11/12: nuove prenotazioni e annullamenti dal portale → suono e notifica del browser
    { const mp = MODULI_GESTIONALE.find(m => m.id === 'prenotazioni'); if (mp && mp.osserva && g && g.dati && g.dati.sede) try { mp.osserva(pid, g.dati.sede, F.nomePartner(pid)); } catch (e) { console.error(e); } }
    const mod = MODULI_GESTIONALE.find(m => m.id === voce);
    if (!ctxPartner) contenuto = accessoNegato('Circuito fuori dal tuo perimetro', 'Puoi vedere solo i circuiti di cui fai parte, oppure quelli per cui KeiPRO ha una delega valida e attiva. I dati degli altri partner restano isolati.', true);
    else if (!mod || !vedeVoceGestionale(ctxPartner, voce)) contenuto = accessoNegato('Voce non disponibile', 'Questa voce non rientra nelle tue autorizzazioni per questo circuito.', true);
    else { titoloPag = mod.titolo;
      // KPD-PACCHETTO-11/12 blocco 1: un componente in errore non lascia mai la pagina bianca
      try { contenuto = mod.render({ sessione, F, ctx: ctxPartner, pid, dati: g.dati, id: parti[3], sotto: parti[4], sotto2: parti[5], vai: (x) => { location.hash = x; }, ridisegna: disegna }); }
      catch (e) { contenuto = erroreSezione(mod, e); } }
  } else {
    area = 'nessuna'; voci = [];
    contenuto = accessoNegato('Nessun accesso', 'Il profilo non ha ruoli riconosciuti in KeiPaddock. Nel dubbio l’accesso è negato.', false);
  }
  document.title = (titoloPag ? titoloPag + ' · ' : '') + (area === 'partner' ? 'KeiPaddock Manager' : 'KeiPaddock');

  // ═══ HOST-01 (Salvo 12/12/2026, «qui hai il gestionale di Airbnb… fallo su tutte le piste»): il Manager delle piste come il gestionale host di Airbnb.
  // In alto quattro schede (Oggi, Calendario, La tua pista, Prenotazioni), la pista a destra e il «Menu» con tutto il resto; sul telefono la barra in basso.
  if (area === 'partner') { app.append(...gusciHost({ voci, attiva, contenuto, pid, g: gCorrente, ctxPartner, titoloPag })); return; }

  // ---------- barra laterale
  const chiN = ruoloInternoValido(sessione.interno) ? RUOLI_INTERNI[sessione.interno] : sessione.membri[0] ? { nome: RUOLI_PARTNER[sessione.membri[0].ruolo].nome, sotto: F.nomePartner(sessione.membri[0].partnerId), ini: sessione.membri[0].ruolo === 'titolare' ? 'T' : 'O' } : { nome: 'Ruolo non riconosciuto', sotto: 'nessun accesso', ini: '?' };
  const lato = h('nav', { class: 'lato', 'aria-label': area === 'admin' ? 'Sezioni dell’Admin' : 'Sezioni del gestionale' },
    area === 'partner'
      ? h('div', { class: 'marchio' }, h('img', { class: 'logo', src: logoKeipaddock(), alt: 'KeiPaddock', width: 153, height: 22 }), h('img', { class: 'sim', src: logo('sim'), alt: 'KeiPaddock' }), h('span', { class: 'ikm-sotto' }, 'Manager'))
      : h('div', { class: 'marchio' }, h('img', { class: 'logo', src: logo('logo'), alt: 'KeiPaddock' }), h('img', { class: 'sim', src: logo('sim'), alt: 'KeiPaddock' })),
    area === 'partner' && ctxPartner ? h('div', { class: 'gruppo-et' }, F.nomePartner(pid)) : null,
    voci.filter(v => !v.m.nascosta).map((v, i, l) => [v.m.gruppo && (i === 0 || l[i - 1].m.gruppo !== v.m.gruppo) ? h('div', { class: 'gruppo-et' }, t(v.m.gruppo)) : null,
      area === 'admin' && v.sezioni && v.sezioni.length > 1 ? voceFisarmonica(v, v.m.id === attiva, (parti[1] || '')) : voceNav(v.m, v.m.id === attiva || (v.m.id === 'prenotazioni' && attiva === 'nuova'), v.href, v.conta)]),
    altriGestionali(area, pid),
    ponteAdmin(area),
    h('div', { class: 'chi' }, h('span', { class: 'ini', 'aria-hidden': 'true' }, chiN.ini),
      h('span', { class: 't' }, h('b', { stile: 'font-weight:600' }, chiN.nome), h('br'), h('span', null, chiN.sotto || '')),
      h('button', { class: 'btn-testo lingua', onClick: () => { const att = LINGUE.filter(l => l.attiva); const i = att.findIndex(l => l.id === lingua()); cambiaLingua(att[(i + 1) % att.length].id); disegna(); }, 'aria-label': lingua().toUpperCase() + ' · lingua dell’interfaccia: ' + (LINGUE.find(l => l.id === lingua()) || {}).nome + '. Cambia lingua', title: t('Lingua') }, lingua().toUpperCase()),
      h('button', { class: 'btn-testo', onClick: cambiaTema, 'aria-label': 'Cambia tema chiaro o scuro', title: t('Tema') }, icona(ICONE.tema, 18)),
      h('button', { class: 'btn-testo', onClick: esci, 'aria-label': 'Esci', title: 'Esci' }, icona(ICONE.esci, 18))));

  // ---------- testata
  const testata = h('header', { class: 'testata' },
    area === 'partner' ? h('img', { class: 'sim', src: logo('sim'), alt: 'KeiPaddock Manager' }) : h('img', { class: 'sim', src: logo('sim'), alt: 'KeiPaddock' }),
    h('b', { class: 'tit-tel' }, titoloPag || (area === 'partner' ? 'KeiPaddock Manager' : 'KeiPaddock')),
    area === 'admin' ? barra().selettorePista() : null,
    area === 'admin' ? barra().pulsanteRicerca()
      : h('label', { class: 'cerca' }, icona(ICONE.cerca, 16, { spessore: '2' }),
        h('input', { readonly: true, 'aria-disabled': 'true', 'aria-label': t('Ricerca globale · da implementare'), placeholder: t('Ricerca globale · da implementare'), title: 'La ricerca globale cercherà solo nel perimetro del ruolo (D4)' })),
    h('button', { class: 'btn-testo lingua-tel', onClick: () => { const att = LINGUE.filter(l => l.attiva); const i = att.findIndex(l => l.id === lingua()); cambiaLingua(att[(i + 1) % att.length].id); disegna(); }, 'aria-label': lingua().toUpperCase() + ' · cambia lingua' }, lingua().toUpperCase()),
    h('span', { class: 'chip-demo', 'data-modo': REALE ? 'reale' : 'demo' }, REALE ? 'Dati reali' : t('Dati dimostrativi')));

  const fasce = [];
  if (erroreServer) fasce.push(h('div', { class: 'fascia-p0', role: 'alert' }, h('b', { stile: 'font-weight:600' }, 'Il server non ha accettato l’operazione'), h('span', null, erroreServer),
    h('button', { class: 'btn', onClick: () => { erroreServer = null; disegna(); } }, 'Ho capito')));
  if (ctxPartner && ctxPartner.tipo === 'delega') {
    const d = ctxPartner.delega;
    fasce.push(h('div', { class: 'fascia-delega', role: 'status' },
      h('span', null, h('b', { stile: 'font-weight:600' }, 'Stai agendo per conto di ' + F.nomePartner(pid)), ' · delega «' + d.nome + '» · ' + (d.scadenza ? 'scade il ' + d.scadenza.split('-').reverse().join('/') : 'fino al termine dell’attivazione') + ' · il partner vede ogni azione'),
      h('button', { onClick: terminaDelega }, 'Termina')));
  }
  if (area === 'admin' && conP0() && parti[1] && parti[1] !== 'home' && ruoloInternoValido(sessione.interno)) {
    fasce.push(h('div', { class: 'fascia-p0', role: 'alert' }, icona('M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 8v5M12 16h.01', 18, { spessore: '2' }),
      h('b', { stile: 'font-weight:600' }, 'Incidente P0 in corso'), h('span', null, 'Circuito Demo 08 · prenotazioni online non raggiungibili da 25 minuti'),
      h('a', { class: 'btn pieno', href: '#/admin/operativita' }, 'Apri l’incidente')));
  }

  if (gCorrente && gCorrente.dati && gCorrente.dati.sedi.length > 1) {
    const sd = gCorrente.dati;
    fasce.push(h('div', { class: 'fascia-sede', role: 'region', 'aria-label': 'Sede operativa' },
      h('label', { for: 'sel-sede' }, t('Sede')),
      h('select', { id: 'sel-sede', onChange: e => { F.scegliSede(pid, e.target.value); disegna(); } }, sd.sedi.map(s => h('option', { value: s.id, selected: sd.sede && s.id === sd.sede.id ? true : null }, s.nome))),
      h('span', { class: 'piccolo' }, 'Configurazione, catalogo, calendario e prenotazioni di ogni sede sono indipendenti.')));
  }
  if (area === 'admin' && pistaScelta() && !['control-room', 'approvazioni', 'resa-piste'].includes(parti[1] || 'control-room'))
    fasce.push(h('div', { class: 'fascia-sede', role: 'status', 'data-pista-non-filtrata': '' }, h('span', null, h('b', { stile: 'font-weight:600' }, pistaScelta().nome), ' · questa pagina mostra ancora tutte le piste: il filtro vale per Control Room, Approvazioni e Resa delle piste.')));
  const pagina = h('main', { class: 'pagina', id: 'contenuto', tabindex: '-1' }, contenuto);
  const corpo = h('div', { class: 'corpo' }, testata, fasce, pagina, barraBasso(area, voci, attiva));
  app.append(...[banda(), h('a', { class: 'vh', href: '#contenuto' }, 'Vai al contenuto'), h('div', { class: 'guscio' }, lato, corpo)].filter(Boolean));
  if (altroAperto) app.append(foglioAltro(area, voci));
  if (area === 'admin' && barra().aperta()) app.append(barra().paletta());
  if (area === 'admin' && REALE && sessione.interno === 'dir' && !F.pisteDashboard().length && F.caricaResaPiste && !pisteChieste) {   // le piste del selettore arrivano con la resa del mese
    pisteChieste = true; F.caricaResaPiste(F.oggi().slice(0, 7)).catch(() => {}).then(disegna);
  }
}

const SCHEDE_HOST = [['oggi', 'Oggi'], ['calendario', 'Calendario'], ['facile', 'La tua pista'], ['prenotazioni', 'Prenotazioni']];
let menuHost = false;
function gusciHost({ voci, attiva, contenuto, pid, g, ctxPartner }) {
  const schede = SCHEDE_HOST.map(([id, t_]) => voci.find(v => v.m.id === id) && [id, t_]).filter(Boolean);
  const sede = g && g.dati && g.dati.sede, slug = sede && sede.portale && sede.portale.pubblicato && sede.portale.slug;
  const ora = F.oggi(), mese = ora.slice(0, 7);
  const delMese = sede ? (sede.prenotazioni || []).filter(b => String(b.data || '').slice(0, 7) === mese && !['Cancellata', 'Rifiutata'].includes(b.stato)) : [];
  const piste = (sessione.membri || []);
  const scegli = piste.length > 1 ? h('label', { class: 'host-pista' }, h('span', { class: 'vh' }, 'Pista'),
    h('select', { 'aria-label': 'Pista', 'data-host-pista': '', onChange: e => { location.hash = '#/p/' + e.target.value + '/' + (attiva || 'oggi'); } },
      piste.map(m => [m.partnerId, F.nomePartner(m.partnerId) || 'Pista']).sort((a, b) => String(a[1]).localeCompare(String(b[1]))).map(([id, n]) => h('option', { value: id, selected: id === pid ? true : null }, n))))
    : h('span', { class: 'host-pista-nome' }, F.nomePartner(pid) || '');
  const testata = h('header', { class: 'host-testa' },
    h('a', { class: 'host-logo', href: '#/p/' + pid + '/oggi', 'aria-label': 'KeiPaddock Manager, Oggi' }, h('img', { src: logoKeipaddock(), alt: 'KeiPaddock', width: 153, height: 22 }), h('span', null, 'Manager')),
    h('nav', { class: 'host-schede', 'aria-label': 'Sezioni principali' }, schede.map(([id, t_]) => { const v = voci.find(x => x.m.id === id); return h('a', { href: '#/p/' + pid + '/' + id, 'aria-current': attiva === id || (id === 'prenotazioni' && attiva === 'nuova') ? 'page' : null }, t(t_),
      v && v.conta && v.conta.n ? h('span', { class: 'conta ' + (v.conta.lvl >= 3 ? 'stop' : v.conta.lvl === 2 ? 'warn' : '') }, String(v.conta.n)) : null); })),
    h('div', { class: 'host-destra' }, scegli,
      slug ? h('a', { class: 'host-mostra', href: 'https://keipaddock.com/#pista-' + slug, target: '_blank', rel: 'noopener' }, 'Vedi la pagina') : null,
      h('button', { class: 'host-menu-btn', type: 'button', 'aria-label': 'Menu', 'aria-haspopup': 'dialog', 'aria-expanded': String(menuHost), 'data-host-menu': '', onClick: () => { menuHost = !menuHost; disegna(); } },
        icona('M3 6h18M3 12h18M3 18h18', 18, { spessore: '2' }), h('span', { class: 'host-ini', 'aria-hidden': 'true' }, String((sessione.nome || '?')[0]).toUpperCase()))));
  const altre = voci.filter(v => !v.m.nascosta && !SCHEDE_HOST.some(([id]) => id === v.m.id));
  const menu = menuHost ? h('div', { class: 'host-velo', onClick: e => { if (e.target === e.currentTarget) { menuHost = false; disegna(); } } },
    h('aside', { class: 'host-menu', role: 'dialog', 'aria-label': 'Menu' },
      h('div', { class: 'host-menu-testa' }, h('h2', null, 'Area Paddocker'), h('button', { class: 'host-chiudi', type: 'button', 'aria-label': 'Chiudi il menu', onClick: () => { menuHost = false; disegna(); } }, '✕')),
      h('div', { class: 'host-carte' },
        h('a', { class: 'host-carta', href: '#/p/' + pid + '/prenotazioni', onClick: () => { menuHost = false; } }, h('b', null, 'Prenotazioni'), h('span', null, new Date(ora).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })), h('strong', null, String(delMese.length))),
        h('a', { class: 'host-carta', href: slug ? 'https://keipaddock.com/#pista-' + slug : '#/p/' + pid + '/facile', target: slug ? '_blank' : null, rel: slug ? 'noopener' : null }, h('b', null, 'La pagina della pista'), h('span', null, slug ? 'keipaddock.com' : 'non ancora online'), h('strong', null, slug ? 'Apri' : '—')),
        h('a', { class: 'host-carta', href: '#/p/' + pid + '/andamento', 'data-host-risultati': '', onClick: () => { menuHost = false; } }, h('b', null, 'Andamento e fatture'), h('span', null, 'obiettivi, mesi, contratto con KeiPRO'), h('strong', null, 'Apri'))),
      h('nav', { class: 'host-voci', 'aria-label': 'Altre sezioni' }, altre.map((v, i, l) => [v.m.gruppo && (i === 0 || l[i - 1].m.gruppo !== v.m.gruppo) ? h('div', { class: 'host-gruppo' }, t(v.m.gruppo)) : null,
        h('a', { class: 'host-voce', href: v.href, 'aria-current': v.m.id === attiva ? 'page' : null, onClick: () => { menuHost = false; } }, icona(v.m.icona, 22), h('span', null, t(v.m.titolo)),
          v.conta && v.conta.n ? h('span', { class: 'conta ' + (v.conta.lvl >= 3 ? 'stop' : v.conta.lvl === 2 ? 'warn' : '') }, String(v.conta.n)) : null)])),
      h('div', { class: 'host-fondo' },
        h('button', { class: 'host-voce', type: 'button', onClick: () => { menuHost = false; const att = LINGUE.filter(l => l.attiva); const i = att.findIndex(l => l.id === lingua()); cambiaLingua(att[(i + 1) % att.length].id); disegna(); } }, icona('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', 22), h('span', null, t('Lingua') + ' · ' + lingua().toUpperCase())),
        h('button', { class: 'host-voce', type: 'button', onClick: () => { menuHost = false; cambiaTema(); } }, icona(ICONE.tema, 22), h('span', null, t('Tema'))),
        h('button', { class: 'host-voce', type: 'button', onClick: esci }, icona(ICONE.esci, 22), h('span', null, 'Esci'))))) : null;
  const fasce = [];
  if (erroreServer) fasce.push(h('div', { class: 'fascia-p0', role: 'alert' }, h('b', { stile: 'font-weight:600' }, 'Il server non ha accettato l’operazione'), h('span', null, erroreServer),
    h('button', { class: 'btn', onClick: () => { erroreServer = null; disegna(); } }, 'Ho capito')));
  if (ctxPartner && ctxPartner.tipo === 'delega') fasce.push(h('div', { class: 'fascia-delega', role: 'status' }, h('span', null, h('b', { stile: 'font-weight:600' }, 'Stai agendo per conto di ' + F.nomePartner(pid))), h('button', { onClick: terminaDelega }, 'Termina')));
  if (g && g.dati && g.dati.sedi.length > 1) fasce.push(h('div', { class: 'fascia-sede', role: 'region', 'aria-label': 'Sede operativa' }, h('label', { for: 'sel-sede' }, t('Sede')),
    h('select', { id: 'sel-sede', onChange: e => { F.scegliSede(pid, e.target.value); disegna(); } }, g.dati.sedi.map(s => h('option', { value: s.id, selected: g.dati.sede && s.id === g.dati.sede.id ? true : null }, s.nome)))));
  const basso = h('nav', { class: 'host-basso', 'aria-label': 'Sezioni principali' },
    schede.map(([id, t_]) => h('a', { href: '#/p/' + pid + '/' + id, 'aria-current': attiva === id ? 'page' : null }, icona((voci.find(v => v.m.id === id) || { m: {} }).m.icona || ICONE.altro, 22), t(t_))),
    h('button', { type: 'button', 'data-host-menu': '', onClick: () => { menuHost = true; disegna(); } }, icona('M3 6h18M3 12h18M3 18h18', 22, { spessore: '2' }), 'Menu'));
  document.body.classList.add('host');
  return [banda(), h('a', { class: 'vh', href: '#contenuto' }, 'Vai al contenuto'), testata, fasce.length ? h('div', { class: 'host-fasce' }, fasce) : null,
    h('main', { class: 'host-pagina pagina', id: 'contenuto', tabindex: '-1', 'data-voce': attiva }, contenuto), basso, menu].filter(Boolean);
}

// ═══ PADDOCK-DASHBOARD-01 · selettore della pista e ricerca globale (Cmd+K): codice nel modulo dell'Admin (T7: la pagina pubblica non pesa di più)
let pisteChieste = false, DB = null;
const barra = () => DB || (RA && (DB = RA.creaBarraDashboard({ F, ss, disegna, t })));
const pistaScelta = () => (barra() ? barra().pistaScelta() : null);
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K') && /^#\/?admin/.test(location.hash) && sessione && barra()) { e.preventDefault(); barra().alterna(); }
});

function altriGestionali(area, pid) {
  // Un utente può essere membro di più partner: passaggio rapido, solo tra i propri
  const miei = (sessione.membri || []).filter(m => m.partnerId !== pid);
  if (!miei.length || area !== 'partner') return null;
  return [h('div', { class: 'gruppo-et' }, 'Altri circuiti'), miei.map(m => h('a', { class: 'voce', href: '#/p/' + m.partnerId + '/oggi' }, icona(ICONE.partner), h('span', { class: 'et' }, F.nomePartner(m.partnerId))))];
}

function barraBasso(area, voci, attiva) {
  // Smartphone: Admin = Oggi, Persone, Soldi, Messaggi, Altro; Gestionale: Pista, Turni e Mini GP, Calendario, Prenotazioni, Altro.
  const princ = area === 'admin' ? RA.PRINCIPALI : ['corse', 'oggi', 'calendario', 'prenotazioni'];
  const prima = voci.filter(v => princ.includes(v.m.id));
  const resto = voci.filter(v => !princ.includes(v.m.id) && !v.m.nascosta);
  if (!voci.length) return null;
  return h('nav', { class: 'barra-basso', 'aria-label': 'Sezioni principali' },
    prima.map(v => h('a', { href: v.href, 'aria-current': v.m.id === attiva ? 'page' : null }, icona(v.m.icona, 22), t(v.m.breve || v.m.titolo),
      v.conta && v.conta.n ? h('span', { class: 'conta ' + (v.conta.lvl >= 3 ? 'stop' : v.conta.lvl === 2 ? 'warn' : '') }, String(v.conta.n)) : null)),
    resto.length ? h('button', { onClick: () => { altroAperto = true; disegna(); }, 'aria-current': resto.some(v => v.m.id === attiva) ? 'page' : null, 'aria-haspopup': 'dialog' }, icona(ICONE.altro, 22, { spessore: '3' }), t('Altro'),
      (() => { const n = resto.reduce((a, v) => a + (v.conta ? v.conta.n : 0), 0); const l = Math.max(0, ...resto.map(v => v.conta ? v.conta.lvl : 0));
        return n ? h('span', { class: 'conta ' + (l >= 3 ? 'stop' : l === 2 ? 'warn' : '') }, String(n)) : null; })()) : null);
}

function foglioAltro(area, voci) {
  const princ = area === 'admin' ? RA.PRINCIPALI : ['corse', 'oggi', 'calendario', 'prenotazioni'];
  const chiudi = () => { altroAperto = false; disegna(); };
  return h('div', { class: 'foglio-altro', role: 'dialog', 'aria-label': 'Altre sezioni' },
    voci.filter(v => !princ.includes(v.m.id) && !v.m.nascosta).map(v => h('a', { class: 'voce', href: v.href, onClick: () => { altroAperto = false; } }, icona(v.m.icona), h('span', { class: 'et', stile: 'display:inline' }, t(v.m.titolo)))),
    h('button', { class: 'btn', onClick: chiudi, stile: 'margin-top:8px' }, 'Chiudi'));
}

window.addEventListener('hashchange', () => { altroAperto = false; menuHost = false; if (DB) DB.chiudi(true); aggiorna(); if (document.body.classList.contains('p-doc')) window.scrollTo(0, 0); document.getElementById('contenuto')?.focus({ preventScroll: true }); });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => disegna());

// ═══ Modalità reale: accesso con l'account KartLab Pro ═══
// Admin reale: solo le sezioni collegate al database (D1–D4).
// Le altre lavorano ancora su dati dimostrativi e nella modalità reale non compaiono.
const SEZIONI_ADMIN_REALI = [...(CONFIG.dashboardDb ? ['approvazioni'] : []), 'control-room', 'account-prodotti', 'whatsapp', 'visite-sito', 'prenotazioni-piste', 'sagome', 'catalogo', 'partner', 'ikb-circuiti', 'preventivi', 'klp-oggi', 'klp-persone', 'klp-soldi', 'klp-comunicazione', 'klp-sito', 'klp-piste', 'klp-tecnica', 'resa-piste', 'calendario-pagamenti', 'tentativi-pagamento', 'professionisti-dir', 'richieste-piste', 'contratti-paddocker', 'scout', 'contratti-professionisti', 'scout-piste', 'documenti-piste', 'documenti-pro', 'documenti-scout', 'klp-kartlabber', 'box-kartlab', 'listini'];
if (REALE) F.suAggiornamento(e => { if (e && e.errore) erroreServer = e.errore; disegna(); });
async function aggiorna() {
  if (REALE) {
    try { await F.prepara(percorso(), !!sessioneReale); }
    catch (e) { erroreServer = 'Dati non caricati: ' + e.message; }
  }
  disegna();
}
async function costruisciSessione(r) {
  const s = RM.sessioneAttiva();
  const [circuiti, interno] = await Promise.all([F.caricaCircuiti(), RM.rpc('ruolo_interno').catch(() => null)]);
  sessioneReale = { id: s.utente.id, nome: s.utente.email, interno: interno || null, oggi: F.oggi(), delegaAttiva: null,
    membri: circuiti.map(c => ({ partnerId: c.circuito_id, ruolo: ['titolare', 'amministratore'].includes(c.ruolo) ? 'titolare' : c.ruolo === 'cassa' ? 'cassa' : 'operatore', permessi: [] })) };
  sessione = sessioneReale; if (!r || location.hash.length < 3) location.replace(rottaPredefinita()); aggiorna();   // TORNA-INDIETRO: l'accesso non resta nella cronologia
}
// TORNA-INDIETRO (Salvo, 16/12/2026 19:25): «una volta che sono loggato non devo uscire dall'applicazione». Dalla prima pagina del
// Manager il tasto indietro del telefono o del browser non porta più fuori: la prima voce della cronologia ha un segno e, appena ci si
// arriva o la si tocca, si aggiunge una voce uguale davanti (Chrome conta solo le voci nate da un tocco). Si esce con «Esci» o chiudendo.
if (MANAGER && !window.KINDIETRO_SPENTO) {
  try { if (!history.state) history.replaceState({ kpmPrimo: 1 }, ''); } catch (e) { /* cronologia non disponibile */ }
  const guardia = () => { try { if (sessione && history.state && history.state.kpmPrimo) history.pushState({ kpm: 1 }, ''); } catch (e) { /* niente */ } };
  document.addEventListener('pointerdown', guardia, true);
  document.addEventListener('keydown', guardia, true);
  window.addEventListener('popstate', guardia);
}
function accessoReale() {
  const st = passoAccesso;
  const err = st.errore ? h('p', { class: 'avviso', role: 'alert' }, st.errore) : null;
  const vai = async (fn) => { st.errore = ''; try { await fn(); } catch (e) { st.errore = e.message; } disegna(); };
  let corpo;
  if (st.fase === 'credenziali') corpo = h('form', { class: 'colonna', onSubmit: (e) => { e.preventDefault(); const f = e.target;
      vai(async () => { await RM.accedi(f.email.value.trim(), f.password.value); if (CONFIG.secondoFattore === false) return costruisciSessione(); st.fase = RM.fattoriTotp().length ? 'codice' : 'attiva'; if (st.fase === 'attiva') st.qr = await RM.iscriviTotp(); }); } },
    h('div', { class: 'campo' }, h('label', { for: 'acc-email' }, 'Email dell’account KartLab Pro'), h('input', { id: 'acc-email', name: 'email', type: 'email', autocomplete: 'username', required: true })),
    h('div', { class: 'campo' }, h('label', { for: 'acc-pw' }, 'Password'), h('input', { id: 'acc-pw', name: 'password', type: 'password', autocomplete: 'current-password', required: true })),
    err, h('button', { class: 'btn pieno grande', type: 'submit' }, 'Accedi'));
  else if (st.fase === 'attiva') corpo = h('form', { class: 'colonna', onSubmit: (e) => { e.preventDefault(); const c = e.target.codice.value; vai(async () => { await RM.verificaCodice(c, st.qr.id); await costruisciSessione(); }); } },
    h('p', null, 'Per gestire il circuito serve la seconda autenticazione. Inquadra il codice con un’app di autenticazione (per esempio quella del telefono), poi scrivi il codice a 6 cifre.'),
    st.qr && st.qr.qr ? h('img', { src: srcQr(st.qr.qr), alt: 'Codice QR per l’app di autenticazione', width: 180, height: 180, stile: 'background:#fff;padding:8px' }) : null,
    st.qr && st.qr.segreto ? h('p', { class: 'piccolo' }, 'Se non puoi inquadrarlo, inserisci questa chiave: ', h('code', null, st.qr.segreto)) : null,
    h('div', { class: 'campo' }, h('label', { for: 'acc-cod' }, 'Codice a 6 cifre'), h('input', { id: 'acc-cod', name: 'codice', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', required: true })),
    err, h('button', { class: 'btn pieno grande', type: 'submit' }, 'Attiva e accedi'));
  else corpo = h('form', { class: 'colonna', onSubmit: (e) => { e.preventDefault(); const c = e.target.codice.value; vai(async () => { await RM.verificaCodice(c); await costruisciSessione(); }); } },
    h('div', { class: 'campo' }, h('label', { for: 'acc-cod' }, 'Codice a 6 cifre dell’app di autenticazione'), h('input', { id: 'acc-cod', name: 'codice', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', required: true })),
    err, h('button', { class: 'btn pieno grande', type: 'submit' }, 'Verifica'),
    h('button', { class: 'btn-testo', type: 'button', onClick: () => vai(async () => { await RM.rpc('chiedi_recupero_fattore'); st.errore = 'Richiesta registrata: la Direzione KeiPRO verificherà la tua identità prima di sbloccare l’accesso.'; }) }, 'Ho perso il telefono'));
  return h('main', { class: 'accesso-reale colonna', id: 'contenuto' }, MARCHIO_KEIPADDOCK ? h('img', { class: 'logo', src: logoKeipaddock(), alt: 'KeiPaddock', width: 229, height: 33 }) : h('img', { class: 'logo', src: logo('logo'), alt: 'KeiPaddock' }),
    MARCHIO_KEIPADDOCK ? h('p', { class: 'piccolo', 'data-marchio-accesso': '' }, 'KeiPaddock Manager') : null, h('h1', { class: 'h-pag' }, 'Accesso al gestionale'), corpo);
}

avviaTabelleOrdinabili();   // tutte le tabelle ordinabili toccando l'intestazione (Salvo, 10/12/2026)
REALE && await RM.ripristina(CONFIG.secondoFattore) ? costruisciSessione(1).catch(esci) : aggiorna();
