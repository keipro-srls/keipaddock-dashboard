// Amministrazione e controllo (0.3): tutto ciò che non serve ogni giorno, in un posto solo e senza intralciare la pista.
// Catalogo completo, configurazione della sede, personale e autorizzazioni, attrezzature, dashboard, reputazione,
// valore generato da KeiPRO, notifiche e integrazioni: le funzioni della 0.2 restano tutte, raggiungibili quando servono.
// Le sezioni seguono le autorizzazioni; un prezzo mancante non diventa mai zero.
import { h, ICONE, riga, stato, conferma, esito, icona } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import { testata, nessunDato } from './_voce.js';
import vistaCatalogo from './viste/catalogo.js';
import dashboard from './viste/dashboard.js';
import vistaKeipro from './viste/keipro.js';
import vistaReputazione from './viste/reputazione.js';
import vistaSede from './viste/sede.js';
import vistaAttrezzature from './viste/attrezzature.js';
import vistaPagina from './viste/pagina.js';
import vistaRichiesteServizi from './viste/richieste-servizi.js';

const SEZIONI = [
  ['cat', 'Catalogo completo', 'Kart e moto, servizi e listini, servizi aggiuntivi, tipologie, archivio'],
  ['richieste', 'Richieste dei servizi', 'Ristorante, hotel, eventi…: le richieste dei piloti da confermare'],
  ['pagina', 'Pagina su KeiPaddock', 'Descrizione, posizione e foto della pista sul portale; pubblicazione'],
  ['sede', 'Configurazione sede', 'Dati generali, grafica della pagina, regole delle prenotazioni, tracciamenti'],
  ['pers', 'Personale e autorizzazioni', 'Chi lavora in pista e cosa può fare'],
  ['attrezzature', 'Attrezzature', 'Action camera, mentoniere e altre unità, con lo storico'],
  ['dashboard', 'Dashboard statistica', 'Andamento di prenotazioni, presenze e valore'],
  ['reputazione', 'Centro reputazione', 'Recensioni verificate, gradimento e risposte'],
  ['keipro', 'Valore generato da KeiPRO', 'Turni ed extra arrivati dai canali KeiPRO'],
  ['not', 'Notifiche', 'Conferme, promemoria e avvisi al Paddocker'],
  ['int', 'Integrazioni', 'Collegamenti autorizzati e loro stato'],
];

// Schede raggruppate come le Impostazioni del Manager di TheFork (Salvo, 09/12/2026): titolo con icona e voci sotto.
const GRUPPI = [
  ['pista', 'Profilo della pista', [['Pagina su KeiPaddock', 'pagina'], ['Richieste dei servizi', 'richieste'], ['Dati generali', 'sede'], ['Grafica della pagina', 'sede'], ['Regole delle prenotazioni', 'sede'], ['Tracciamenti', 'sede']]],
  ['mezzi', 'Catalogo e prezzi', [['Kart, servizi e listini', 'cat'], ['Servizi aggiuntivi', 'cat'], ['Attrezzature', 'attrezzature']]],
  ['calendario', 'Calendario', [['Settimana tipo', 'cal-settimana'], ['Chiusure, eventi e gare', 'cal-speciali']]],
  ['clienti', 'Utenti', [['Personale e autorizzazioni', 'pers'], ['Deleghe a KeiPRO', 'pers']]],
  ['valore', 'Rendimento', [['Dashboard statistica', 'dashboard'], ['Valore generato da KeiPRO', 'keipro'], ['Centro reputazione', 'reputazione']]],
  ['comunicazioni', 'Comunicazione e strumenti', [['Notifiche', 'not'], ['Integrazioni', 'int']]],
];

// Deleghe a KeiPRO (decisione 6, modalità reale): le propone KeiPRO, le decide e le revoca il Titolare. Le verifica il database a ogni azione.
let esitoDeleghe = '';
function delegheKeipro(c) {
  const lista = c.F.delegheCircuito(c.pid);
  const fatto = (r, testo) => { esitoDeleghe = r.ok ? testo : 'Il server ha rifiutato: ' + r.errore; c.ridisegna(); };
  const NOMI = { prenotazione: 'prenotazioni', calendario: 'calendario', catalogo: 'catalogo', dati_personali: 'dati personali dei clienti' };
  return h('section', { class: 'colonna', stile: 'gap:8px', 'aria-label': 'Deleghe a KeiPRO' },
    h('h2', { class: 'h-blk' }, 'Deleghe a KeiPRO'),
    esitoDeleghe ? esito(esitoDeleghe) : null,
    lista.length ? lista.map(x => riga({ tipo: 'Delega · ' + x.tipo.replace('_', ' '), titolo: x.nome,
      sotto: 'Può: ' + (x.permessi || []).map(p => NOMI[p] || p).join(', ') + (x.scadenza ? ' · fino al ' + String(x.scadenza).slice(0, 10).split('-').reverse().join('/') : ''),
      st: x.stato === 'attiva' ? 'ok' : x.stato === 'proposta' ? 'dec' : 'neu', stParola: x.stato === 'proposta' ? 'Da decidere' : x.stato[0].toUpperCase() + x.stato.slice(1), attr: { 'data-delega-partner': x.stato },
      azione: x.stato === 'proposta' ? 'Approva' : x.stato === 'attiva' ? 'Revoca' : null, pieno: x.stato === 'proposta',
      onAzione: async () => {
        if (x.stato === 'proposta') {
          const ok = await conferma({ titolo: 'Approvare la delega a KeiPRO?', etichetta: 'Approva', azione: 'permettere a KeiPRO di agire per conto del circuito', perimetro: (x.permessi || []).map(p => NOMI[p] || p).join(', '),
            conseguenze: ['KeiPRO agisce solo in questo perimetro e fino alla scadenza', 'vedi ogni azione nel registro; puoi revocarla quando vuoi'], responsabilita: 'Titolare' });
          if (ok) fatto(await c.F.decidiDelega(x.id, true, c.pid), 'Delega approvata');
        } else {
          const r = await conferma({ titolo: 'Revocare la delega?', etichetta: 'Revoca', azione: 'togliere subito la delega a KeiPRO', perimetro: x.nome, conseguenze: ['vale subito, anche se KeiPRO sta lavorando'], responsabilita: 'Titolare', campoMotivo: 'Motivo' });
          if (r) fatto(await c.F.revocaDelega(x.id, r.motivo, c.pid), 'Delega revocata');
        }
      } })) : h('p', { class: 'piccolo' }, 'Nessuna delega: KeiPRO non può agire per conto del circuito.'),
    lista.some(x => x.stato === 'proposta') ? h('button', { class: 'btn-testo', stile: 'align-self:flex-start', onClick: async () => {
      for (const x of lista.filter(y => y.stato === 'proposta')) fatto(await c.F.decidiDelega(x.id, false, c.pid), 'Proposta rifiutata');
    } }, 'Rifiuta le proposte') : null);
}

export default {
  id: 'gestione', titolo: 'Amministrazione', icona: ICONE.gestione,
  render(c) {
    const d = c.dati;
    if (!d || !d.sede) return h('div', null, testata(c, 'gestione', 'Amministrazione'), nessunDato(c));
    const titolare = c.ctx.tipo === 'membro' && c.ctx.ruolo === 'titolare';
    const visibili = SEZIONI.filter(([id]) => ['cat', 'attrezzature'].includes(id) ? true : id === 'pers' ? titolare : ['sede', 'not', 'int', 'pagina', 'richieste'].includes(id) ? c.ctx.tipo === 'membro' : puoPartner(c.ctx, 'rapporti.vedi'));
    const sez = visibili.find(x => x[0] === c.id);
    const visti = new Set();
    if (!sez) return h('div', { class: 'colonna' },
      testata(c, 'gestione', 'Amministrazione', 'ufficio'),
      h('p', { class: 'piccolo' }, 'Per il lavoro di tutti i giorni usa Pista, Calendario, Prenotazioni e Mezzi e prezzi.'),
      h('div', { class: 'amm-schede' }, GRUPPI.map(([icon, titolo, voci]) => {
        const vv = voci.filter(([, dove]) => dove.startsWith('cal') ? puoPartner(c.ctx, 'calendario.configura') || c.ctx.tipo === 'membro' : visibili.some(x => x[0] === dove));
        if (!vv.length) return null;
        return h('section', { class: 'amm-scheda' }, h('h2', null, icona(ICONE[icon] || ICONE.gestione, 20), titolo),
          vv.map(([et, dove]) => {
            const primo = !dove.startsWith('cal') && !visti.has(dove) && visti.add(dove);
            return h('a', { href: '#/p/' + c.pid + (dove.startsWith('cal') ? '/calendario/' + dove.slice(4) : '/gestione/' + dove), 'data-amm': primo ? dove : null }, et);
          }));
      })));
    let corpo;
    const [id, titolo] = sez;
    if (id === 'cat') corpo = vistaCatalogo(c);
    else if (id === 'attrezzature') corpo = vistaAttrezzature(c);
    else if (id === 'dashboard') corpo = dashboard(c);
    else if (id === 'keipro') corpo = vistaKeipro(c);
    else if (id === 'reputazione') corpo = vistaReputazione(c);
    else if (id === 'pagina') corpo = vistaPagina(c);
    else if (id === 'richieste') corpo = vistaRichiesteServizi(c);
    else if (id === 'sede') corpo = vistaSede(c);
    else if (id === 'not') corpo = vistaSede(c, 'not');
    else if (id === 'int') corpo = h('div', { class: 'colonna' },
      h('p', { class: 'nota-ruolo' }, 'Nessuna integrazione esterna è attiva nella demo. Ogni collegamento si attiva solo con l’autorizzazione del Titolare e di KeiPRO.'),
      (d.sede.cfg.tracciamenti.integrazioni || []).map(x => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, x.nome), h('span', { class: 'st' }, x.nota)), stato('neu', x.stato))));
    else corpo = h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
      d.personale.map(p => riga({ tipo: p.ruolo, titolo: p.nome, sotto: 'Permessi aggiuntivi: ' + p.permessi + ' · credenziali personali' })),
      h('p', { class: 'piccolo' }, 'Attribuire i ruoli spetta al Titolare e non è mai delegabile a KeiPRO.'),
      c.F.delegheCircuito ? delegheKeipro(c) : null);
    return h('div', { class: 'colonna' },
      h('a', { class: 'btn-testo', href: '#/p/' + c.pid + '/gestione', stile: 'align-self:flex-start' }, '← Amministrazione'),
      testata(c, 'gestione', titolo, 'amministrazione'), corpo);
  },
};
