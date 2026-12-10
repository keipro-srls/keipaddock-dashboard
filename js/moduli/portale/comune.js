// Portale pubblico dimostrativo · guscio comune (macrofase 8 e 11). Mobile first, italiano e inglese, nessuno script esterno.
// Identità KeiPaddock (GRA-IKB-01 e concept approvato da Salvo, 30/11/2026): css/ikerbs.css. L'Admin KeiPaddock resta con KEI-GRA-09.1.
import { h } from '../../core/ui.js';
import { lingua, cambiaLingua } from '../../core/lingua.js';
import * as M from '../../core/motore.js';

/** Passaggi di stato tra le schermate del portale (es. il giorno scelto nel calendario). Solo in memoria. */
export const passaggio = {};
export const L = (it, en) => (lingua() === 'en' ? en : it);
export const T = (o) => (o ? (lingua() === 'en' ? o.en || o.it : o.it) : '');
export const tempo = (ms) => { const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, k = ms % 1000; return m + ':' + String(s).padStart(2, '0') + '.' + String(k).padStart(3, '0'); };
export const euro = (v) => v === null || v === undefined ? L('Prezzo non disponibile', 'Price not available') : v.toLocaleString(lingua() === 'en' ? 'en-GB' : 'it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
export const prezzoP = (p) => !p ? L('Prezzo non disponibile', 'Price not available') : p.modo === 'importo' ? euro(p.euro) : p.modo === 'gratuito' ? L('Gratuito', 'Free') : L('Su richiesta', 'On request');
const MESI = { it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const GG = { it: ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
export const nomeMese = (m) => MESI[lingua()][m - 1];
export const dataEstesa = (s) => { const d = M.dataObj(s); return GG[lingua()][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI[lingua()][d.getUTCMonth()]; };

const ss = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* non disponibile */ } } };
const scuro = () => document.documentElement.dataset.tema === 'scuro';
const NS = 'http://www.w3.org/2000/svg';
function svg(d, size = 18) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
  for (const x of [].concat(d)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', x); s.append(p); }
  return s;
}
const SOLE = ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'];
const LUNA = 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z';
export const logoIkerbs = (alt = 'KeiPaddock') => h('img', { src: 'assets/logo/logo-C-' + (scuro() ? 'scuro' : 'chiaro') + '.svg', alt, width: 180, height: 26 });

/** Colonne del footer: stesse voci del concept (IKB-00), solo percorsi del portale. */
const COLONNE = () => [
  [L('Esplora', 'Explore'), [[L('Circuiti vicino a te', 'Circuits near you'), '#/portale'], [L('Prove libere con il tuo kart', 'Practice with your own kart'), '#/portale/kart-proprio'],
    [L('Gare', 'Races'), '#/portale/gare'], [L('Gruppi ed eventi', 'Groups and events'), '#/portale/gruppi'], [L('Regala un turno', 'Gift a session'), '#/portale/regala']]],
  [L('Per i piloti', 'For drivers'), [[L('Servizi al pilota', 'Driver services'), '#/portale/servizi'], ['KartLab Pro', '#/portale/app'], ['KartLab Pro Rental', '#/portale/app/rental'],
    [L('I tuoi biglietti', 'Your tickets'), '#/portale/mie']]],
  [L('Per i circuiti', 'For circuits'), [['KeiPaddock Manager', '#/'], [L('Porta il tuo circuito su KeiPaddock', 'Bring your circuit to KeiPaddock'), '#/portale/piste'],
    [L('Prenota una demo', 'Book a demo'), '#/portale/piste/demo']]],
  [L('Affiliati', 'Affiliates'), [[L('Programma piste', 'Circuit programme'), '#/portale/piste'], [L('Affiliati scout', 'Scout affiliates'), '#/portale/scout']]],
  ['KeiPRO', [[L('Chi siamo', 'About us'), '#/portale/keipro'], [L('Contatti', 'Contacts'), '#/portale/contatti']]],
];

export function piede() {
  const legale = h('div', { class: 'ik-foot-leg' },
    h('span', null, '© 2026 KeiPRO srls · Piazza Bellipanni 32, 90015 Cefalù (PA) · P.IVA 07464540827'),
    h('nav', { 'aria-label': L('Note legali', 'Legal') }, [[L('Privacy', 'Privacy'), '#/portale/privacy'], [L('Termini', 'Terms'), '#/portale/termini'], ['Cookie', '#/portale/cookie']].map(([t, u]) => h('a', { href: u }, t))),
    h('span', null, L('Italia', 'Italy')));
  return h('footer', { class: 'ik-foot' }, h('div', { class: 'ik-foot-in' },
    h('div', { class: 'ik-foot-testa' }, h('a', { class: 'ik-marchio', href: '#/portale', 'aria-label': 'KeiPaddock, home' }, logoIkerbs('')),
      h('p', null, L('Trovi il circuito, prenoti il turno e lo paghi in pista.', 'Find the circuit, book the session and pay at the track.'))),
    h('div', { class: 'ik-foot-col' }, COLONNE().map(([tit, voci]) => h('section', { class: 'ik-fc' },
      h('h2', null, h('button', { type: 'button', 'aria-expanded': 'false', onClick: (e) => { const b = e.currentTarget; b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); } }, tit, svg('M6 9l6 6 6-6', 16))),
      h('ul', null, voci.map(([t, u]) => h('li', null, h('a', { href: u }, t))))))),
    h('p', { class: 'ik-foot-nota' }, L('Il turno si paga in pista, al circuito. Online si pagano le quote delle gare e i servizi di KeiPaddock, come il video on-board. Prezzi IVA inclusa.',
      'The session is paid at the track. Race entry fees and KeiPaddock services, such as the on-board video, are paid online. Prices include VAT.')),
    h('p', { class: 'ik-foot-servizio' }, L('KeiPaddock è un servizio di KeiPRO srls', 'KeiPaddock is a service of KeiPRO srls')),
    legale));
}

export function guscio(c, contenuto, opz = {}) {
  const acc = c.F.account();
  const voce = (id, t, u) => h('a', { href: u, 'aria-current': opz.attiva === id ? 'page' : null }, t);
  return h('div', { class: 'portale', lang: lingua() },
    h('header', { class: 'p-testata' },
      h('a', { class: 'ik-marchio', href: '#/portale', 'aria-label': 'KeiPaddock, home' }, logoIkerbs('')),
      h('nav', { class: 'p-nav', 'aria-label': L('Principale', 'Main') },
        voce('piste', L('Esplora', 'Explore'), '#/portale'),
        voce('gare', L('Gare', 'Races'), '#/portale/gare'),
        voce('servizi', L('Servizi', 'Services'), '#/portale/servizi'),
        voce('regala', L('Regala', 'Gift'), '#/portale/regala'),
        voce('account', acc ? L('Il mio account', 'My account') : L('Accedi', 'Sign in'), '#/portale/account')),
      h('div', { class: 'ik-testata-dx' },
        h('button', { type: 'button', class: 'ik-tema', 'aria-label': scuro() ? L('Passa al tema chiaro', 'Switch to light theme') : L('Passa al tema scuro', 'Switch to dark theme'),
          onClick: () => { ss.set('kpm-tema', scuro() ? 'chiaro' : 'scuro'); c.ridisegna(); } }, svg(scuro() ? SOLE : LUNA)),
        h('button', { class: 'btn-testo lingua p-lingua', onClick: () => { cambiaLingua(lingua() === 'it' ? 'en' : 'it'); c.ridisegna(); }, 'aria-label': L('EN · Language: English', 'IT · Lingua: italiano') }, lingua() === 'it' ? 'EN' : 'IT'))),
    h('main', { class: 'p-pagina', id: 'contenuto', tabindex: '-1' }, contenuto),
    piede());
}

/** Tracciato disegnato dalla linea centrale (decimetri, y verso nord). */
export function disegnoTracciato(punti, etichetta) {
  const NS = 'http://www.w3.org/2000/svg';
  const xs = punti.map(p => p[0]), ys = punti.map(p => -p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 120;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`);
  svg.setAttribute('class', 'tracciato'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', etichetta);
  const d = punti.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + (-p[1])).join(' ') + ' Z';
  for (const [cls, w] of [['t-asfalto', 90], ['t-linea', 14]]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); p.setAttribute('stroke-width', w); svg.append(p); }
  const s = document.createElementNS(NS, 'circle'); s.setAttribute('cx', punti[0][0]); s.setAttribute('cy', -punti[0][1]); s.setAttribute('r', 55); s.setAttribute('class', 't-via'); svg.append(s);
  return svg;
}

export function passi(n, di, titoli) {
  return h('ol', { class: 'p-passi', 'aria-label': L('Passo ', 'Step ') + n + L(' di ', ' of ') + di },
    titoli.map((t, i) => h('li', { 'aria-current': i + 1 === n ? 'step' : null, class: i + 1 < n ? 'fatto' : '' }, h('span', null, String(i + 1)), t)));
}

/** Stili della prenotazione, delle pagine, delle gare e del Manager: si caricano alla prima rotta che li usa (peso iniziale T7). */
let plus = null;
export function cssPlus() {
  if (plus) return plus;
  plus = new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/ikerbs-plus.css'; l.onload = l.onerror = () => ok(); document.head.append(l); });
  return plus;
}

/**
 * Accesso del pilota con l'account di KartLab Pro (stesso account, nessun nuovo dato). Demo: accesso simulato.
 * Sito vero: modulo email e password, solo se Salvo ha acceso CONFIG.accountPiloti; altrimenti lo dice in chiaro.
 */
const acc = { errore: '', invio: false };
export function accessoPilota(c, { id = 'acc-pil', idDemo, dopo, etichettaDemo } = {}) {
  if (c.F.accediAccountDemo) return h('button', { type: 'button', class: 'btn pieno grande', id: idDemo || id + '-demo', stile: 'align-self:flex-start', onClick: () => { c.F.accediAccountDemo(); if (dopo) dopo(); else c.ridisegna(); } }, etichettaDemo || L('Accedi (demo)', 'Sign in (demo)'));
  if (!(c.F.pilotiAttivi && c.F.pilotiAttivi())) return h('p', { class: 'nota-ruolo' }, L('Gli account dei piloti non sono ancora attivi.', 'Driver accounts are not active yet.'));
  const invia = async (e) => {
    e.preventDefault(); if (acc.invio) return;
    const f = e.target; acc.invio = true; acc.errore = '';
    const r = await c.F.accediPilota(f.elements.email.value.trim(), f.elements.password.value);
    acc.invio = false;
    if (!r.ok) { acc.errore = r.motivo || L('Accesso non riuscito', 'Sign-in failed'); c.ridisegna(); requestAnimationFrame(() => document.getElementById(id + '-errore')?.focus()); return; }
    if (dopo) dopo(); else c.ridisegna();
  };
  const campo = (nome, et, tipo, auto) => h('div', { class: 'ik-campo' }, h('label', { class: 'ik-campo-l', for: id + '-' + nome }, et),
    h('input', { id: id + '-' + nome, name: nome, type: tipo, autocomplete: auto, required: true, 'aria-required': 'true', 'aria-invalid': acc.errore ? 'true' : null }));
  return h('form', { class: 'ik-accesso', 'data-accesso-pilota': '', stile: 'display:flex;flex-direction:column;gap:10px;max-width:420px', onSubmit: invia, novalidate: true },
    campo('email', L('Email', 'Email'), 'email', 'email'),
    campo('password', L('Password', 'Password'), 'password', 'current-password'),
    acc.errore ? h('p', { class: 'avviso', role: 'alert', id: id + '-errore', tabindex: '-1' }, acc.errore) : null,
    h('button', { type: 'submit', class: 'btn pieno grande', id: id + '-entra' }, L('Accedi', 'Sign in')),
    h('p', { class: 'piccolo' }, L('Usa l’account di KartLab Pro: è lo stesso. Non ti chiediamo dati fiscali.', 'Use your KartLab Pro account: it is the same one. We don’t ask for tax details.')));
}
