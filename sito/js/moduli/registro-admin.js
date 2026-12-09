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
import sagome from './admin/sagome.js';
import { h, ICONE } from '../core/ui.js';
import { ICONE_KP } from './admin/_kp.js';

// Stile delle sezioni di KeiPaddock: solo nell'area Admin, così le pagine pubbliche di KeiPaddock non pesano di più (T7)
if (typeof document !== 'undefined' && !document.querySelector('link[data-kp]')) {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/keipaddock.css'; l.dataset.kp = ''; document.head.append(l);
}

const g = (m, gruppo, titolo) => ({ ...m, gruppo, titolo: titolo || m.titolo });

export const MODULI_ADMIN = [
  ecosistema, g(home, undefined, 'Decisioni'),
  persone, g(partner, 'Persone', 'Circuiti'),
  soldi, g(economia, 'Soldi', 'Gare e KeiPaddock'), prezzi,
  social, g(comunicazioni, 'Comunicazione'), sagome, ...MODULI_KLP, ikbCircuiti, preventivi,
  squadra, g(operativita, 'Sistema'), g(catalogo, 'Sistema'), g(conformita, 'Sistema'), g(configurazione, 'Sistema'),
];

/* ═════════ Sei aree (Salvo, 1/12/2026 21:46: «semplificazione delle varie aree») ═════════
   Il menu ha sei voci; dentro ogni area le schede in alto portano alle sezioni. I dati veri prima, i dimostrativi dopo.
   Le sezioni restano quelle di sempre (stessi indirizzi #/admin/<sezione> e stessi permessi): cambia solo come si raggiungono. */
export const AREE_ADMIN = [
  { id: 'a-oggi', titolo: 'Oggi', icona: ICONE_KP.ecosistema, sezioni: [['klp-oggi', 'KartLab Pro'], ['ikb-circuiti', 'KeiPaddock'], ['ecosistema', 'Ecosistema'], ['home', 'Decisioni']] },
  { id: 'a-persone', titolo: 'Persone', icona: ICONE_KP.persone, sezioni: [['klp-persone', 'Piloti e team'], ['partner', 'Circuiti'], ['persone', 'Programma e partner']] },
  { id: 'a-soldi', titolo: 'Soldi', icona: ICONE_KP.soldi, sezioni: [['klp-soldi', 'Abbonamenti'], ['preventivi', 'Preventivi'], ['soldi', 'Entrate e quote'], ['economia', 'Gare e KeiPaddock'], ['prezzi', 'Prezzi']] },
  { id: 'a-messaggi', titolo: 'Messaggi', icona: ICONE_KP.social, sezioni: [['klp-comunicazione', 'Piloti'], ['klp-sito', 'Sito e blog'], ['social', 'Social'], ['sagome', 'Sagome e roll-up'], ['comunicazioni', 'Avvisi ai partner']] },
  { id: 'a-piste', titolo: 'Piste e prodotti', breve: 'Piste', icona: ICONE.catalogo, sezioni: [['klp-piste', 'Piste e gare'], ['klp-tecnica', 'Telai e motori'], ['catalogo', 'Catalogo']] },
  { id: 'a-sistema', titolo: 'Sistema', icona: ICONE_KP.squadra, sezioni: [['squadra', 'Squadra'], ['operativita', 'Operatività'], ['conformita', 'Conformità'], ['configurazione', 'Configurazione']] },
];
export const areaDi = (sez) => AREE_ADMIN.find(a => a.sezioni.some(([id]) => id === sez));

/** Voci del menu: le aree con almeno una sezione visibile; il link apre la prima sezione visibile. */
export function vociAree(vede, cont) {
  return AREE_ADMIN.map(a => {
    const ok = a.sezioni.filter(([id]) => MODULI_ADMIN.some(m => m.id === id) && vede(id));
    if (!ok.length) return null;
    const n = ok.reduce((t, [id]) => t + (cont[id] ? cont[id].n : 0), 0), lvl = Math.max(0, ...ok.map(([id]) => cont[id] ? cont[id].lvl : 0));
    return { m: { id: a.id, titolo: a.titolo, breve: a.breve, icona: a.icona }, href: '#/admin/' + ok[0][0], conta: n ? { n, lvl } : null };
  }).filter(Boolean);
}

/** Schede dell'area sopra la sezione aperta (solo se l'area ne ha più di una visibile). */
export function schedeArea(sez, vede) {
  const a = areaDi(sez); if (!a) return null;
  const ok = a.sezioni.filter(([id]) => MODULI_ADMIN.some(m => m.id === id) && vede(id));
  if (ok.length < 2) return null;
  return h('nav', { class: 'kp-area', 'aria-label': 'Schede di ' + a.titolo },
    ok.map(([id, t]) => h('a', { href: '#/admin/' + id, 'aria-current': id === sez ? 'page' : null }, t)));
}
