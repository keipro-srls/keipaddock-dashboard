// Registro dei moduli del gestionale del partner (T7: si carica solo nel gestionale): l'architettura modulare del Manager.
// Ogni modulo dichiara id, titolo, icona e render(ctx). Il guscio costruisce la navigazione
// filtrando i moduli con le regole di permessi.js: aggiungere una sezione = aggiungere un modulo qui.

import oggi from './gestionale/oggi.js';
import prenotazioni from './gestionale/prenotazioni.js';
import calendario from './gestionale/calendario.js';
import clienti from './gestionale/clienti.js';
import gestione from './gestionale/gestione.js';
import nuova from './gestionale/nuova.js';
import sicurezza from './gestionale/sicurezza.js';
import mezzi from './gestionale/mezzi.js';
import esiti from './gestionale/esiti.js';
import gare from './gestionale/gare.js';
import valore from './gestionale/valore.js';
import resa from './gestionale/resa.js';
import andamento from './gestionale/andamento.js';   // GESTIONALI-01
import schermo from './gestionale/rental.js';
import corse from './gestionale/corse.js';
import accesso from './gestionale/accesso.js';
import facile from './gestionale/facile.js';
import professionisti from './gestionale/professionisti.js';
import { CONFIG } from '../config.js';
import { DESCRIZIONI } from './gestionale/_descrizioni.js';

// Demo: Pergusa (Manager completo per Sandro) si aggiunge solo qui, quando si apre il Manager
if (CONFIG.modo === 'demo') {
  const [F, P] = await Promise.all([import('../core/fonte.js'), import('../dati/pergusa-demo.js')]);
  F.aggiungiGestionale('p14', P.pergusa());
}

// 0.3: operatività quotidiana prima (Pista, Calendario, Prenotazioni, Mezzi e prezzi), poi amministrazione e controllo.
// «Nuova» resta una pagina raggiungibile dai pulsanti, non una voce del menu.
facile.gruppo = 'Inizia qui';
professionisti.gruppo = 'Operatività';
accesso.gruppo = corse.gruppo = oggi.gruppo = calendario.gruppo = prenotazioni.gruppo = esiti.gruppo = gare.gruppo = mezzi.gruppo = 'Operatività';
gestione.gruppo = valore.gruppo = resa.gruppo = andamento.gruppo = clienti.gruppo = sicurezza.gruppo = 'Amministrazione e controllo';
nuova.nascosta = true;
for (const m of [facile, professionisti, oggi, corse, accesso, calendario, prenotazioni, esiti, gare, mezzi, gestione, valore, resa, andamento, clienti, sicurezza, nuova, schermo]) m.desc = DESCRIZIONI[m.id] || null;
export const MODULI_GESTIONALE = [facile, oggi, corse, accesso, calendario, prenotazioni, esiti, gare, mezzi, professionisti, gestione, valore, resa, andamento, clienti, sicurezza, nuova, schermo];
