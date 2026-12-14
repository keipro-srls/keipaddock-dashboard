// Registro dei moduli di KeiPaddock, il gestionale interno dell'ecosistema KeiPRO (T7: si carica solo nell'area Admin).
// Ogni modulo dichiara id, titolo, icona e render(ctx). Il guscio costruisce la navigazione filtrando i moduli
// con le regole di permessi.js: aggiungere una sezione = aggiungere un modulo qui.
// Dal 1/12/2026 (Salvo): Oggi su tutto l'ecosistema, Persone e partner, Soldi, Prezzi, Social e Squadra; le sezioni
// dell'Admin di prima restano, raggruppate e con nomi più chiari. Poi il gruppo KartLab Pro: le voci del Box in sola lettura.

import ecosistema from './admin/ecosistema.js';
import home from './admin/home.js';
import persone from './admin/persone.js';
import partner from './admin/partner.js';
import soldi from './admin/soldi.js';
import economia from './admin/economia.js';
import prezzi from './admin/prezzi.js';
import social from './admin/social.js';
import comunicazioni from './admin/comunicazioni.js';
import squadra from './admin/squadra.js';
import catalogo from './admin/catalogo.js';
import operativita from './admin/operativita.js';
import conformita from './admin/conformita.js';
import configurazione from './admin/configurazione.js';
import { MODULI_KLP } from './admin/kartlab.js';
import ikbCircuiti from './admin/ikb-circuiti.js';
import preventivi from './admin/preventivi.js';
import resaPisteSez from './admin/resa-piste.js';
import calendarioPagamenti from './admin/calendario-pagamenti.js';
import sagome from './admin/sagome.js';
import controlRoom from './admin/control-room.js';
import approvazioni from './admin/approvazioni.js';
import professionistiDir from './admin/professionisti.js';
import richiestePiste from './admin/richieste-piste.js';
import contrattiPaddocker from './admin/contratti-paddocker.js';
import scout from './admin/scout.js';
import contrattiProfessionisti from './admin/contratti-professionisti.js';
import listini from './admin/listini.js';
import { h, ICONE } from '../core/ui.js';
import { ICONE_KP } from './admin/_kp.js';
import { CONFIG } from '../config.js';

// Stile delle sezioni di KeiPaddock: solo nell'area Admin, così le pagine pubbliche di KeiPaddock non pesano di più (T7)
if (typeof document !== 'undefined' && !document.querySelector('link[data-kp]')) {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/keipaddock.css'; l.dataset.kp = ''; document.head.append(l);
}

const g = (m, gruppo, titolo) => ({ ...m, gruppo, titolo: titolo || m.titolo });

export const MODULI_ADMIN = [
  controlRoom, approvazioni, ecosistema, g(home, undefined, 'Decisioni'),
  persone, g(partner, 'Persone', 'Circuiti'), professionistiDir, richiestePiste, contrattiPaddocker, scout, contrattiProfessionisti, listini,
  soldi, g(economia, 'Soldi', 'Gare e KeiPaddock'), resaPisteSez, g(calendarioPagamenti, 'Soldi'), prezzi,
  social, g(comunicazioni, 'Comunicazione'), sagome, ...MODULI_KLP, ikbCircuiti, preventivi,
  squadra, g(operativita, 'Sistema'), g(catalogo, 'Sistema'), g(conformita, 'Sistema'), g(configurazione, 'Sistema'),
];

/* ═════════ Una sola Dashboard (PADDOCK-DASHBOARD-01, Salvo 10/12/2026) ═════════
   Control Room in prima pagina e cinque blocchi. Ogni sezione di prima ha un posto, e uno solo:
   stessi indirizzi #/admin/<sezione> e stessi permessi; cambia solo come si raggiungono.
   La prova «nessuna pagina persa» (tests/dashboard.spec.js) controlla che ogni sezione di permessi.js stia in un blocco. */
const IC_CR = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 12l4-4M12 7v1M7 12h1M16 12h1';
const AREE_DASHBOARD = [
  { id: 'b0', n: '0', titolo: 'Control Room', breve: 'Control', icona: IC_CR,
    sezioni: [['control-room', 'Control Room'], ['ecosistema', 'Stato dell’ecosistema'], ['home', 'Decisioni e anomalie']] },
  { id: 'b1', n: '1', titolo: 'Direzione ed Economia', breve: 'Economia', icona: ICONE_KP.soldi,
    sezioni: [['approvazioni', 'Approvazioni'], ['klp-soldi', 'Abbonamenti'], ['calendario-pagamenti', 'Calendario pagamenti'], ['soldi', 'Entrate e quote'], ['resa-piste', 'Resa delle piste'], ['economia', 'Gare e KeiPaddock'], ['preventivi', 'Preventivi']] },
  { id: 'b2', n: '2', titolo: 'Prodotti e Hardware', breve: 'Prodotti', icona: ICONE.catalogo,
    sezioni: [['klp-oggi', 'KartLab Pro'], ['klp-piste', 'Piste e gare'], ['klp-tecnica', 'Telai, motori e sistema'], ['ikb-circuiti', 'KeiPaddock e Manager'], ['catalogo', 'Catalogo']] },
  { id: 'b3', n: '3', titolo: 'Partner e Commerciale', breve: 'Piste', icona: ICONE.partner,
    sezioni: [['partner', 'Piste e partner'], ['persone', 'Programma piste'], ['professionisti-dir', 'Professionisti'], ['richieste-piste', 'Richieste delle piste'], ['contratti-paddocker', 'Contratti Paddocker'], ['scout', 'Scout'], ['contratti-professionisti', 'Contratti Professionisti'], ['listini', 'Listini'], ['prezzi', 'Piani e prezzi'], ['sagome', 'QR, roll-up e banner']] },
  { id: 'b4', n: '4', titolo: 'Piloti, Comunicazioni, Marketing ed Eventi', breve: 'Messaggi', icona: ICONE_KP.social,
    sezioni: [['klp-persone', 'Piloti e team'], ['klp-comunicazione', 'Posta e messaggi'], ['comunicazioni', 'Avvisi e libreria'], ['social', 'Social'], ['klp-sito', 'Sito e blog']] },
  { id: 'b5', n: '5', titolo: 'Configurazione, Sicurezza, Legale e Privacy', breve: 'Sistema', icona: ICONE_KP.squadra,
    sezioni: [['squadra', 'Squadra e ruoli'], ['configurazione', 'Configurazione'], ['operativita', 'Incidenti e qualità'], ['conformita', 'Privacy e conformità']] },
];
/* ═════════ admin.keipaddock.com · gestione delle piste (ADMIN-PISTE-01, Salvo 13/12/2026 10:23) ═════════
   «La gestione mia delle piste deve lavorare su una branca dedicata solo a quello. Dashboard comprende tutto l'ecosistema.»
   Stesse sezioni e stessi permessi della Dashboard, solo quelle delle piste: profili, servizi e moduli, Rental, condizioni,
   Manager come amministratore, richieste, professionisti, catalogo KeiPRO, QR e grafica, resoconti economici per pista. */
const AREE_PISTE = [
  { id: 'p1', n: '1', titolo: 'Piste', breve: 'Piste', icona: ICONE.partner,
    sezioni: [['ikb-circuiti', 'Piste, servizi e nuovi profili'], ['partner', 'Contratti e stato'], ['contratti-paddocker', 'Contratti Paddocker'], ['scout', 'Scout'], ['listini', 'Listini'], ['richieste-piste', 'Richieste delle piste'], ['sagome', 'QR, roll-up e banner']] },
  { id: 'p2', n: '2', titolo: 'Servizi ed eventi KeiPRO', breve: 'Servizi', icona: ICONE.catalogo,
    sezioni: [['catalogo', 'Catalogo dei servizi'], ['professionisti-dir', 'Professionisti'], ['contratti-professionisti', 'Contratti Professionisti']] },
  { id: 'p3', n: '3', titolo: 'Resoconti economici', breve: 'Soldi', icona: ICONE_KP.soldi,
    sezioni: [['resa-piste', 'Resa di ogni pista'], ['calendario-pagamenti', 'Calendario pagamenti'], ['preventivi', 'Preventivi']] },
];
export const VARIANTE_PISTE = CONFIG.variante === 'piste';
export const AREE_ADMIN = VARIANTE_PISTE ? AREE_PISTE : AREE_DASHBOARD;
export const SEZIONE_INIZIALE = VARIANTE_PISTE ? 'ikb-circuiti' : 'control-room';
/** Telefono: barra in basso Control Room · Economia · Piste · Messaggi · Altro (admin: Piste · Servizi · Soldi). */
export const PRINCIPALI = VARIANTE_PISTE ? ['p1', 'p2', 'p3'] : ['b0', 'b1', 'b3', 'b4'];
/** Nella variante delle piste: la sezione appartiene a admin.keipaddock.com? */
export const inVariante = (sez) => !VARIANTE_PISTE || AREE_PISTE.some(a => a.sezioni.some(([id]) => id === sez));
export const areaDi = (sez) => AREE_ADMIN.find(a => a.sezioni.some(([id]) => id === sez));

/** Voci del menu: le aree con almeno una sezione visibile; il link apre la prima sezione visibile. */
export function vociAree(vede, cont) {
  return AREE_ADMIN.map(a => {
    const ok = a.sezioni.filter(([id]) => MODULI_ADMIN.some(m => m.id === id) && vede(id));
    if (!ok.length) return null;
    const n = ok.reduce((t, [id]) => t + (cont[id] ? cont[id].n : 0), 0), lvl = Math.max(0, ...ok.map(([id]) => cont[id] ? cont[id].lvl : 0));
    return { m: { id: a.id, n: a.n, titolo: a.titolo, breve: a.breve, icona: a.icona }, href: '#/admin/' + ok[0][0], conta: n ? { n, lvl } : null };
  }).filter(Boolean);
}

/** Schede dell'area sopra la sezione aperta (solo se l'area ne ha più di una visibile). */
export function schedeArea(sez, vede) {
  const a = areaDi(sez); if (!a) return null;
  const ok = a.sezioni.filter(([id]) => MODULI_ADMIN.some(m => m.id === id) && vede(id));
  if (ok.length < 2) return null;
  // n.b.: i titoli delle schede sono quelli del blocco, non quelli dei moduli
  return h('nav', { class: 'kp-area', 'aria-label': 'Schede di ' + a.titolo },
    ok.map(([id, t]) => h('a', { href: '#/admin/' + id, 'aria-current': id === sez ? 'page' : null }, t)));
}

/** Voci per la ricerca globale (Cmd+K): solo le sezioni che il ruolo vede. */
export function vociRicerca(vede) {
  return AREE_ADMIN.flatMap(a => a.sezioni.filter(([id]) => MODULI_ADMIN.some(m => m.id === id) && vede(id))
    .map(([id, t]) => ({ tipo: 'Pagina', titolo: t, sotto: 'Blocco ' + a.n + ' · ' + a.titolo, href: '#/admin/' + id })));
}
export { creaBarraDashboard } from './admin/barra-dashboard.js';
