// Dati dimostrativi del gestionale 0.2: sedi, catalogo kart e moto, configurazione, prenotazioni, contatti, gradimento e reputazione.
// Nessun dato reale. Nomi «Cliente Demo NN-x», recapiti fittizi (+39 000…, example.com), marche e modelli «Demo».
// Le prenotazioni sono generate dal motore stesso (js/core/motore.js): nessuna supera capacità, blocchi o compatibilità.
// Lo storico parte dalla data di attivazione del partner: prima non esistono dati KeiPaddock (mai mostrati come zero).

import * as M from '../core/motore.js';
import { prezzoTurni } from './config-demo.js';

const OGGI = '2026-11-29';
const FINE = M.piuGiorni(OGGI, 21);

function prng(seme) { let a = seme >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const scegli = (r, lista) => lista[Math.floor(r() * lista.length)];
function pesato(r, coppie) { const tot = coppie.reduce((n, [, p]) => n + p, 0); let x = r() * tot; for (const [v, p] of coppie) { if ((x -= p) < 0) return v; } return coppie[0][0]; }


// ---------- Provenienze: gruppo «keipro» solo per i canali che KeiPRO gestisce; il resto è del circuito (Salvo, 30/12/2026: il link KeiPaddock sulla scheda Google è un canale KeiPRO)
export const PROVENIENZE = [
  { id: 'cassa', nome: 'Cassa', gruppo: 'circuito', riserva: true, tecnica: false },
  { id: 'telefono', nome: 'Telefono', gruppo: 'circuito', riserva: true, tecnica: false },
  { id: 'whatsapp', nome: 'WhatsApp del circuito', gruppo: 'circuito', riserva: true, tecnica: false },
  { id: 'sito', nome: 'Sito del circuito', gruppo: 'circuito', tecnica: true },
  { id: 'social', nome: 'Social del circuito', gruppo: 'circuito', tecnica: true },
  { id: 'google', nome: 'Link KeiPaddock sulla scheda Google', gruppo: 'keipro', tecnica: true },
  { id: 'qr-circuito', nome: 'QR del circuito', gruppo: 'circuito', tecnica: true },
  { id: 'portale', nome: 'Portale KeiPaddock', gruppo: 'keipro', tecnica: true, nota: 'Pagina pubblica del circuito su KeiPaddock raggiunta dai canali KeiPRO; nessun marketplace prima della decisione E' },
  { id: 'operatori', nome: 'Operatori turistici', gruppo: 'keipro', tecnica: true, nota: 'Link e QR dei rapporti con gli operatori professionali (9.8)' },
  { id: 'campagne', nome: 'Campagne KeiPRO', gruppo: 'keipro', tecnica: true },
  { id: 'qr-keipro', nome: 'QR KeiPRO', gruppo: 'keipro', tecnica: true, nota: 'QR di prenotazione KeiPaddock forniti da KeiPRO; il QR in pista di KartLab Pro è un servizio distinto' },
  { id: 'kartlabpro', nome: 'App KartLab Pro', gruppo: 'keipro', tecnica: true },
  { id: 'ikerbs', nome: 'KeiPaddock', gruppo: 'keipro', tecnica: true, manuale: false, nota: 'Prenotazione con account su keipaddock.com e app: il turno si paga in pista; genera la quota mensile (IKB-01)' },
];
const PESI_PROV = [['cassa', 26], ['telefono', 14], ['whatsapp', 10], ['sito', 9], ['social', 5], ['google', 8], ['qr-circuito', 2], ['portale', 9], ['operatori', 7], ['campagne', 4], ['qr-keipro', 4], ['kartlabpro', 2]];

const TIPOLOGIE = [
  { id: 'kart-adulto', nome: 'Kart adulto', categoria: 'Kart', risorsa: 'pista', classe: 'noleggio' },
  { id: 'kart-biposto', nome: 'Kart biposto', categoria: 'Kart', risorsa: 'pista', classe: 'noleggio' },
  { id: 'kart-junior', nome: 'Kart junior', categoria: 'Kart', risorsa: 'pista', classe: 'junior' },
  { id: 'kart-racing', nome: 'Kart racing', categoria: 'Kart', risorsa: 'pista', classe: 'racing' },
  { id: 'minimoto', nome: 'Minimoto', categoria: 'Moto', risorsa: 'mini', classe: 'minimoto' },
  { id: 'pit-bike', nome: 'Pit bike', categoria: 'Moto', risorsa: 'mini', classe: 'moto' },
  { id: 'minigp', nome: 'MiniGP', categoria: 'Moto', risorsa: 'mini', classe: 'moto' },
];

function trad(it, en, sicurezza) {
  return { it, en: { testo: en, stato: sicurezza ? 'da validare' : 'automatica', nota: sicurezza ? 'Condizioni e istruzioni di sicurezza: traduzione da validare prima della pubblicazione' : 'Traduzione automatica dimostrativa, da verificare' } };
}
const MODELLI = [
  { id: 'm1', nome: 'Kart noleggio 390', tipologia: 'kart-adulto', marca: 'Marca Demo A', modello: 'RK-390', motore: '4 tempi', cilindrata: 390, potenza: '9 cv (dimostrativo)', eta: 14, altezza: 150, esperienza: 'Principiante',
    flotta: 12, fuoriServizio: 0, etichette: ['Più richiesto'], descrizione: trad('Kart da noleggio per adulti, stabile e facile da guidare.', 'Rental kart for adults, stable and easy to drive.'),
    sicurezza: trad('Casco omologato e sottocasco forniti. Scarpe chiuse obbligatorie.', 'Approved helmet and balaclava provided. Closed shoes required.', true) },
  { id: 'm2', nome: 'Kart biposto 390', tipologia: 'kart-biposto', marca: 'Marca Demo A', modello: 'RK-390 Duo', motore: '4 tempi', cilindrata: 390, potenza: '9 cv (dimostrativo)', eta: 18, altezza: 160, esperienza: 'Principiante',
    flotta: 2, fuoriServizio: 0, etichette: ['Famiglie'], descrizione: trad('Guida un adulto, accanto un passeggero.', 'An adult drives with a passenger alongside.'), sicurezza: trad('Il passeggero rispetta i requisiti indicati dal circuito.', 'The passenger meets the requirements set by the circuit.', true) },
  { id: 'm3', nome: 'Kart junior 200', tipologia: 'kart-junior', marca: 'Marca Demo B', modello: 'JR-200', motore: '4 tempi', cilindrata: 200, potenza: '5,5 cv (dimostrativo)', eta: 8, altezza: 125, esperienza: 'Principiante',
    flotta: 8, fuoriServizio: 0, etichette: ['Bambini'], descrizione: trad('Kart per ragazzi con velocità limitata.', 'Kart for kids with limited speed.'), sicurezza: trad('Turni separati dagli adulti.', 'Sessions separate from adults.', true) },
  { id: 'm4', nome: 'Kart racing 125', tipologia: 'kart-racing', marca: 'Marca Demo C', modello: 'RC-125', motore: '2 tempi', cilindrata: 125, potenza: '15 cv (dimostrativo)', eta: 16, altezza: 160, esperienza: 'Esperto',
    flotta: 6, fuoriServizio: 1, etichette: ['Esperti'], descrizione: trad('Kart da competizione per piloti con esperienza.', 'Racing kart for experienced drivers.'), sicurezza: trad('Briefing obbligatorio e tuta consigliata.', 'Mandatory briefing; race suit recommended.', true) },
  { id: 'm5', nome: 'Minimoto 50', tipologia: 'minimoto', marca: 'Marca Demo D', modello: 'MM-50', motore: '2 tempi', cilindrata: 50, potenza: '3 cv (dimostrativo)', eta: 6, altezza: 115, esperienza: 'Principiante',
    flotta: 6, fuoriServizio: 0, etichette: ['Bambini'], descrizione: trad('La prima moto per i più piccoli.', 'The first bike for the little ones.'), sicurezza: trad('Protezioni complete fornite.', 'Full protective gear provided.', true) },
  { id: 'm6', nome: 'Pit bike 125', tipologia: 'pit-bike', marca: 'Marca Demo E', modello: 'PB-125', motore: '4 tempi', cilindrata: 125, potenza: '10 cv (dimostrativo)', eta: 12, altezza: 145, esperienza: 'Intermedio',
    flotta: 4, fuoriServizio: 0, etichette: [], descrizione: trad('Pit bike agile per la pista corta.', 'Agile pit bike for the short track.'), sicurezza: trad('Abbigliamento tecnico obbligatorio.', 'Technical gear required.', true) },
  { id: 'm7', nome: 'MiniGP 160', tipologia: 'minigp', marca: 'Marca Demo F', modello: 'GP-160', motore: '4 tempi', cilindrata: 160, potenza: '14 cv (dimostrativo)', eta: 10, altezza: 140, esperienza: 'Intermedio',
    flotta: 3, fuoriServizio: 0, etichette: ['Novità'], descrizione: trad('Moto da velocità in scala per imparare le traiettorie.', 'Scaled racing bike to learn racing lines.'), sicurezza: trad('Briefing obbligatorio.', 'Mandatory briefing.', true) },
];
const vis = (pubblica) => ({ gestionale: true, pubblica, canali: pubblica ? ['portale', 'sito', 'google'] : [], operatori: pubblica, stato: pubblica ? 'Pubblicato' : 'Bozza' });
const SERVIZI = [
  { id: 'sv1', nome: 'Noleggio kart · 10 minuti', tipologia: 'kart-adulto', risorsa: 'pista', tipoRisorsa: 'Unità singola', durata: 10, intervallo: 5, capacita: 10, riservaCassa: 2, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv1', 1) }, { id: 'v2', nome: '2 turni', turni: 2, prezzo: prezzoTurni('sv1', 2) }, { id: 'v3', nome: '3 turni', turni: 3, prezzo: prezzoTurni('sv1', 3) }] },
  { id: 'sv2', nome: 'Prove libere · 10 minuti', tipologia: 'kart-racing', risorsa: 'pista', tipoRisorsa: 'Capacità', durata: 10, intervallo: 5, capacita: 5, riservaCassa: 0, online: false, stato: 'Bozza',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv2', 1) }] },
  { id: 'sv3', nome: 'Gruppo · 2 turni', tipologia: 'kart-adulto', risorsa: 'pista', tipoRisorsa: 'Capacità', durata: 10, intervallo: 5, capacita: 10, riservaCassa: 0, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '2 turni', turni: 2, prezzo: prezzoTurni('sv3', 2) }] },
  { id: 'sv4', nome: 'Junior · 8 minuti', tipologia: 'kart-junior', risorsa: 'pista', tipoRisorsa: 'Unità singola', durata: 8, intervallo: 7, capacita: 8, riservaCassa: 1, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv4', 1) }, { id: 'v2', nome: '2 turni', turni: 2, prezzo: prezzoTurni('sv4', 2) }] },
  { id: 'sv5', nome: 'Biposto · 10 minuti', tipologia: 'kart-biposto', risorsa: 'pista', tipoRisorsa: 'Unità singola', durata: 10, intervallo: 5, capacita: 2, riservaCassa: 0, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv5', 1) }] },
  { id: 'sv6', nome: 'Kart racing · 15 minuti', tipologia: 'kart-racing', risorsa: 'pista', tipoRisorsa: 'Unità singola', durata: 15, intervallo: 15, capacita: 5, riservaCassa: 0, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv6', 1) }] },
  { id: 'sv7', nome: 'Minimoto bambini · 10 minuti', tipologia: 'minimoto', risorsa: 'mini', tipoRisorsa: 'Unità singola', durata: 10, intervallo: 5, capacita: 6, riservaCassa: 1, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv7', 1) }] },
  { id: 'sv8', nome: 'Pit bike · 15 minuti', tipologia: 'pit-bike', risorsa: 'mini', tipoRisorsa: 'Unità singola', durata: 15, intervallo: 15, capacita: 4, riservaCassa: 0, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv8', 1) }] },
  { id: 'sv9', nome: 'MiniGP · 15 minuti', tipologia: 'minigp', risorsa: 'mini', tipoRisorsa: 'Unità singola', durata: 15, intervallo: 15, capacita: 3, riservaCassa: 0, online: true, stato: 'Pubblicato',
    varianti: [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoTurni('sv9', 1) }] },
];
const MODELLI_SERVIZI = { m1: ['sv1', 'sv3'], m2: ['sv5'], m3: ['sv4'], m4: ['sv2', 'sv6'], m5: ['sv7'], m6: ['sv8'], m7: ['sv9'] };

function configurazione(n, nomeSede, conMini) {
  return {
    generali: { nomeCommerciale: nomeSede, email: 'info@circuito-demo-' + n + '.example', telefono: '+39 000 000 00' + n, indirizzo: 'Via Demo ' + Number(n), cap: '00000', comune: 'Comune Demo ' + n, provincia: 'XX', nazione: 'Italia',
      sito: 'https://circuito-demo-' + n + '.example', fuso: 'Europe/Rome' },
    circuito: { id: 'circ-demo-' + n, fonte: 'Catalogo circuiti condiviso (PISTE-01)', nome: 'Circuito Demo ' + n, lat: 37.6 + Number(n) / 100, lon: 12.7 + Number(n) / 100, tracciato: 'Tracciato approvato (dimostrativo)' },
    grafica: { logo: null, copertina: null, foto: [] },
    prenotazioni: { passo: 15, orarioPreselezionato: 'prossimo', piloti: 1, turni: 1, tipologia: 'kart-adulto', provenienza: 'cassa', vista: 'fasce', intervalloTimeline: 15,
      regole: { restrizioni: 'Avvisa l’operatore', noshow: 'Avvisa dopo 2 mancate presentazioni', vip: 'Evidenzia nella prenotazione' },
      marcatori: ['VIP', 'Prima volta', 'Gruppo aziendale', 'Attenzione'], tag: ['Compleanno', 'Turista', 'Pilota KartLab Pro', 'Pagamento in pista'],
      campi: { email: true, noteCliente: true, notePrenotazione: true, occasione: true, tag: true }, aggiornamento: 60, conferma: 'manuale' },
    notifiche: Object.fromEntries(['conferma', 'promemoria', 'modifica', 'cancellazione', 'ringraziamento', 'gestore'].map(k => [k, { email: true, whatsapp: k !== 'gestore', sms: false }])),
    tracciamenti: { provenienze: PROVENIENZE.map(p => ({ ...p })),
      campagne: [{ id: 'c1', nome: 'Inverno in pista (dimostrativa)', canale: 'campagne', stato: 'Bozza' }],
      qr: [{ id: 'q1', nome: 'QR reception', provenienza: 'qr-circuito', stato: 'In attesa della decisione B' }, { id: 'q2', nome: 'QR hotel convenzionato', provenienza: 'qr-keipro', stato: 'In attesa della decisione B' }],
      integrazioni: [{ nome: 'Collegamento scheda Google', stato: 'Non configurato', nota: 'KEI-GOOGLE-01: dipende da B, F e dall’autorizzazione del proprietario della scheda' },
        { nome: 'Tracciamenti pubblicitari', stato: 'Non attivi', nota: 'Nessun tracciamento reale nella versione dimostrativa' }] },
    orari: { chiusura: [1], chiusure: [], fasce: [{ id: 'mat', nome: 'Mattina', da: '10:00', a: '13:00' }, { id: 'pom', nome: 'Pomeriggio', da: '15:00', a: '19:00' }, { id: 'sera', nome: 'Sera', da: '20:30', a: '23:00', giorni: [0, 5, 6] }] },
    mini: conMini,
  };
}

function nuovaSede(pid, k, nomeSede, conMini, attivazione) {
  const n = pid.slice(1);
  const id = pid + '-s' + k;
  const risorse = [{ id: 'pista', nome: 'Pista principale', limite: 10, nota: 'Limite di sicurezza: confermato dal Titolare' }];
  if (conMini) risorse.push({ id: 'mini', nome: 'Pista minimoto', limite: 6, nota: 'Limite di sicurezza: confermato dal Titolare' });
  const tipologie = TIPOLOGIE.filter(t => conMini || t.categoria === 'Kart').map(t => ({ ...t }));
  const modelli = MODELLI.filter(m => tipologie.some(t => t.id === m.tipologia)).map(m => ({ ...JSON.parse(JSON.stringify(m)), id: id + '-' + m.id, servizi: MODELLI_SERVIZI[m.id].map(s => id + '-' + s),
    visibilita: vis(true), immagini: [], video: '', }));
  const servizi = SERVIZI.filter(s => tipologie.some(t => t.id === s.tipologia)).map(s => ({ ...JSON.parse(JSON.stringify(s)), id: id + '-' + s.id }));
  return { id, partnerId: pid, nome: nomeSede, attivazione, cfg: configurazione(n, nomeSede, conMini), risorse, tipologie, modelli, servizi,
    blocchi: [], riduzioni: [], clienti: [], prenotazioni: [], contatti: [], feedback: [], coupon: null, recensioni: null };
}

// ---------- Clienti dimostrativi
const PREFISSI = [['+39', 'it', 80], ['+44', 'en', 6], ['+49', 'en', 5], ['+33', 'en', 4], ['+1', 'en', 3], ['+41', 'en', 2]];
function cliente(sede, k, r) {
  const n = sede.partnerId.slice(1), suf = sede.id.endsWith('s1') ? '' : 'N';
  const pf = pesato(r, PREFISSI.map(([p, l, w]) => [[p, l], w]));
  return { id: sede.id + '-c' + k, nome: 'Cliente Demo ' + n + '-' + suf + (k + 1), prefisso: pf[0], telefono: '000 000 ' + String(1000 + k).slice(-4), email: 'cliente.demo.' + n + suf.toLowerCase() + '-' + k + '@example.com',
    lingua: pf[1], note: '', marcatori: [], consensi: { servizio: true, commerciali: false }, tag: [] };
}

let contatore = 0;
function aggiungi(sede, b) { const pr = { comunicazione: { esito: 'consegnato', lingua: 'it' }, note: '', tag: [], occasione: null, ...b, id: b.id || sede.id + '-x' + (++contatore) }; sede.prenotazioni.push(pr); M.invalida(sede); return pr; }
function prezzoDi(sede, idSv, turni) { const sv = M.servizio(sede, idSv); const v = sv.varianti.find(x => x.turni === turni) || sv.varianti[0]; return v ? v.prezzo : null; }

// ---------- Oggi: stessa situazione della versione 0.1 (turni 10:00–11:15 del noleggio), ora generata dal motore
function oggiDemo(sede, pid) {
  const n = pid.slice(1), s = (x) => sede.id + '-' + x;
  const sv1 = s('sv1'), base = { data: OGGI, tipologia: 'kart-adulto', risorsa: 'pista', turni: 1 };
  const cl = (k) => sede.clienti[k] ? sede.clienti[k].id : null;
  const principale = sede.id.endsWith('-s1');
  const ins = (o) => { if (!principale) delete o.id; return aggiungi(sede, { ...base, servizio: sv1, prezzo: prezzoDi(sede, sv1, o.turni || 1), creata: '2026-11-28', ...o }); };
  // 10:00 completo (10), 10:15 7 occupati, 10:30 4, 10:45 completo, 11:00 2 con un kart in meno, 11:15 completo
  ins({ id: pid + '-b3', ora: '10:00', piloti: 2, stato: 'Confermata', cliente: cl(2), provenienza: { tecnica: 'cassa' } });
  ins({ ora: '10:00', piloti: 4, stato: 'Confermata', cliente: cl(5), provenienza: { tecnica: 'portale' } });
  ins({ ora: '10:00', piloti: 4, stato: 'Confermata', cliente: cl(6), provenienza: { tecnica: 'operatori' }, tag: ['Turista'] });
  ins({ id: pid + '-b1', ora: '10:15', piloti: 3, stato: 'In attesa', blocco: true, priorita: 'P1', cliente: cl(0), provenienza: { tecnica: 'portale' } });
  ins({ ora: '10:15', piloti: 4, stato: 'Confermata', cliente: cl(7), provenienza: { tecnica: 'telefono' } });
  ins({ ora: '10:30', piloti: 4, stato: 'Confermata', cliente: cl(8), provenienza: { tecnica: 'google' } });
  ins({ id: pid + '-b2', servizio: s('sv3'), prezzo: prezzoDi(sede, s('sv3'), 2), ora: '10:30', turni: 2, piloti: 8, stato: 'In attesa', blocco: false, priorita: 'P2', cliente: cl(1), provenienza: { tecnica: 'whatsapp' }, occasione: 'Compleanno' });
  ins({ ora: '10:45', piloti: 6, stato: 'Confermata', cliente: cl(9), provenienza: { tecnica: 'campagne' } });
  ins({ ora: '10:45', piloti: 4, stato: 'Confermata', cliente: cl(10), provenienza: { tecnica: 'cassa', dichiarata: 'operatori' }, note: 'Dichiara di arrivare dall’hotel convenzionato' });
  ins({ id: pid + '-b4', ora: '11:00', piloti: 1, stato: 'Confermata', priorita: 'P2', cliente: cl(3), provenienza: { tecnica: 'portale' }, comunicazione: { esito: 'sconosciuto', lingua: 'it' } });
  ins({ ora: '11:00', piloti: 1, stato: 'Confermata', cliente: null, provenienza: { tecnica: 'cassa' } });
  sede.riduzioni.push({ risorsa: 'pista', data: OGGI, ora: '11:00', n: 1, motivo: 'manutenzione' });
  ins({ ora: '11:15', piloti: 10, stato: 'Confermata', cliente: cl(11), provenienza: { tecnica: 'sito' }, servizio: s('sv3'), prezzo: prezzoDi(sede, s('sv3'), 2), turni: 2, occasione: 'Evento aziendale', tag: ['Gruppo aziendale'] });
  if (sede.risorse.length > 1) {
    ins({ servizio: s('sv7'), tipologia: 'minimoto', risorsa: 'mini', prezzo: prezzoDi(sede, s('sv7'), 1), ora: '15:00', piloti: 4, stato: 'Confermata', cliente: cl(12), provenienza: { tecnica: 'qr-keipro' }, tag: ['Turista'] });
    ins({ servizio: s('sv9'), tipologia: 'minigp', risorsa: 'mini', prezzo: prezzoDi(sede, s('sv9'), 1), ora: '16:00', piloti: 2, stato: 'In attesa', blocco: true, priorita: 'P3', cliente: cl(13), provenienza: { tecnica: 'kartlabpro' } });
  }
  ins({ servizio: s('sv4'), tipologia: 'kart-junior', prezzo: prezzoDi(sede, s('sv4'), 1), ora: '12:00', piloti: 5, stato: 'Confermata', cliente: cl(14), provenienza: { tecnica: 'social' }, occasione: 'Compleanno', tag: ['Compleanno'] });
  sede.blocchi.push({ id: sede.id + '-k1', risorsa: 'pista', data: OGGI, da: '18:00', a: '18:30', motivo: 'Manutenzione dell’asfalto', tipo: 'Manutenzione' });
  // Martedì 1/12: un kart riparato dopo le conferme → conflitto da gestire, nessun annullamento silenzioso
  const mar = M.piuGiorni(OGGI, 2);
  ins({ data: mar, ora: '16:00', piloti: 8, stato: 'Confermata', cliente: cl(15), provenienza: { tecnica: 'operatori' }, servizio: s('sv1'), turni: 1 });
  sede.riduzioni.push({ risorsa: 'pista', data: mar, ora: '16:00', n: 3, motivo: 'tre kart in officina dopo le conferme' });
  sede.blocchi.push({ id: sede.id + '-k2', risorsa: 'pista', data: M.piuGiorni(OGGI, 5), da: '20:30', a: '23:00', motivo: 'Evento privato', tipo: 'Evento' });
}

// ---------- Storico e prossime settimane
function genera(sede, seme, scala) {
  const r = prng(seme);
  const npool = Math.round(420 * scala);
  for (let k = 0; k < npool; k++) sede.clienti.push(cliente(sede, k, r));
  // un gruppo di clienti abituali
  const abituali = sede.clienti.slice(16, 16 + Math.round(30 * scala));
  oggiDemo(sede, sede.partnerId);
  const pubblicati = sede.servizi.filter(s => s.stato === 'Pubblicato' && s.id.endsWith('sv3') === false);
  let progressivo = 0;
  for (let d = sede.attivazione; d <= FINE; d = M.piuGiorni(d, 1)) {
    if (d === OGGI) continue;
    if (!M.aperto(sede, d)) continue;
    const mese = Number(d.slice(5, 7)), g = M.giornoSett(d);
    const stag = mese >= 6 && mese <= 9 ? 1.6 : mese === 10 ? 1.1 : mese === 12 ? 0.9 : 0.75;
    const fine = g === 0 || g === 6 ? 1.7 : g === 5 ? 1.2 : 0.8;
    const futuro = d > OGGI;
    const attese = Math.round((futuro ? 0.55 * Math.max(0.2, 1 - M.giorniTra(OGGI, d) / 25) : 1) * 15 * stag * fine * scala * (0.75 + r() * 0.5));
    for (let i = 0; i < attese; i++) {
      const sv = scegli(r, pubblicati.concat(pubblicati.filter(x => x.tipologia === 'kart-adulto')));
      const gr = M.grigliaGiorno(sede, d);
      if (!gr.length) break;
      const cel = scegli(r, gr);
      const turni = sv.varianti.length > 1 && r() < 0.35 ? sv.varianti[1].turni : 1;
      const piloti = Math.max(1, Math.min(sv.capacita, pesato(r, [[1, 30], [2, 30], [3, 15], [4, 12], [6, 6], [8, 4]])));
      const prov = pesato(r, PESI_PROV);
      const ora = M.hhmm(cel.m);
      if (!M.verifica(sede, { data: d, servizio: sv.id, piloti, turni, ora, canale: prov }).ok) continue;
      const anon = prov === 'cassa' && r() < 0.3;
      const cl = anon ? null : (r() < 0.22 ? scegli(r, abituali) : scegli(r, sede.clienti));
      const statoP = futuro ? (r() < 0.12 ? 'In attesa' : 'Confermata') : pesato(r, [['Completata', 88], ['Mancata presentazione', 4], ['Cancellata', 8]]);
      const b = aggiungi(sede, { id: sede.id + '-g' + (++progressivo), data: d, ora, servizio: sv.id, tipologia: sv.tipologia, risorsa: sv.risorsa, piloti, turni, stato: statoP, blocco: statoP === 'In attesa' ? true : undefined,
        priorita: statoP === 'In attesa' ? 'P3' : undefined, cliente: cl ? cl.id : null, provenienza: { tecnica: prov, dichiarata: prov === 'cassa' && r() < 0.06 ? 'operatori' : null },
        prezzo: prezzoDi(sede, sv.id, turni), creata: M.piuGiorni(d, -Math.floor(r() * 9)), occasione: r() < 0.06 ? scegli(r, ['Compleanno', 'Evento aziendale', 'Addio al celibato', 'Anniversario']) : null,
        comunicazione: { esito: r() < 0.03 ? 'sconosciuto' : 'consegnato', lingua: cl ? cl.lingua : 'it' } });
      if (!futuro && b.stato === 'Completata' && cl && r() < 0.18) sede.feedback.push({ data: d, prenotazione: b.id, voto: pesato(r, [[10, 34], [9, 26], [8, 16], [7, 9], [6, 6], [5, 4], [3, 3], [1, 2]]) });
    }
    // contatti senza prenotazione (lead) e richieste informative
    const lead = Math.round(r() * 3 * stag * scala);
    for (let i = 0; i < lead; i++) {
      const cl = scegli(r, sede.clienti);
      sede.contatti.push({ id: sede.id + '-l' + d + i, data: d, canale: pesato(r, [['whatsapp', 40], ['telefono', 25], ['portale', 15], ['operatori', 8], ['sito', 12]]), cliente: cl.id, esito: d > OGGI ? 'Aperto' : pesato(r, [['Aperto', 25], ['Non interessato', 45], ['Richiamare', 30]]) });
    }
  }
  sede.coupon = { generati: Math.round(60 * scala), usati: Math.round(19 * scala), nota: 'Predisposto: condizioni economiche (decisione D) e comunicazioni commerciali non ancora approvate' };
  sede.recensioni = recensioni(r, sede.attivazione);
}

function recensioni(r, attivazione) {
  const mesi = [];
  for (let y = 2025, m = 6; y < 2026 || (y === 2026 && m <= 11); m === 12 ? (y++, m = 1) : m++) mesi.push(y + '-' + String(m).padStart(2, '0'));
  const serie = (prima, dopo, mediaPrima, mediaDopo) => mesi.map(mm => { const post = mm >= attivazione.slice(0, 7);
    const n = Math.max(0, Math.round((post ? dopo : prima) * (0.6 + r() * 0.8)));
    return { mese: mm, n, media: n ? Math.round(((post ? mediaDopo : mediaPrima) + (r() - 0.5) * 0.5) * 10) / 10 : null }; });
  return {
    attivazione,
    google: { stato: 'Non collegato', serie: serie(3, 7, 4.1, 4.5), base: { n: 214, media: 4.2 } },
    tripadvisor: { stato: 'Non collegato', serie: serie(1, 1.6, 4.0, 4.3), base: { n: 61, media: 4.0 } },
    elenco: [
      { fonte: 'Google', data: '2026-11-24', voto: 5, autore: 'Recensore Demo 1', testo: 'Testo dimostrativo: personale disponibile, turni puntuali, prenotazione semplice.' },
      { fonte: 'Google', data: '2026-11-18', voto: 4, autore: 'Recensore Demo 2', testo: 'Testo dimostrativo: bella pista, attesa breve alla cassa.' },
      { fonte: 'Tripadvisor', data: '2026-11-09', voto: 5, autore: 'Recensore Demo 3', testo: 'Demo text: great fun with the family, easy online booking.' },
      { fonte: 'Google', data: '2026-10-30', voto: 3, autore: 'Recensore Demo 4', testo: 'Testo dimostrativo: kart da migliorare, personale cortese.' },
      { fonte: 'Google', data: '2026-10-12', voto: 5, autore: 'Recensore Demo 5', testo: 'Testo dimostrativo: ottima organizzazione per il compleanno.' },
      { fonte: 'Tripadvisor', data: '2026-09-21', voto: 4, autore: 'Recensore Demo 6', testo: 'Testo dimostrativo: tracciato tecnico, prezzi chiari.' },
    ],
  };
}

// ---------- Personale (come 0.1)
function personale(n) { return [{ nome: 'Titolare Demo ' + n, ruolo: 'Titolare', permessi: '—' }, { nome: 'Operatore Demo ' + n, ruolo: 'Operatore', permessi: 'riapertura' }]; }

/** Gestionale dimostrativo di un partner: una o più sedi indipendenti. */
export function gestionaleDemo(pid, nomeCircuito, attivazione, opz = {}) {
  const n = pid.slice(1);
  const sedi = [nuovaSede(pid, 1, nomeCircuito + (opz.seconda ? ' · Pista kart e moto' : ''), opz.mini !== false, attivazione)];
  if (opz.seconda) sedi.push(nuovaSede(pid, 2, nomeCircuito + ' · Kartodromo Nord', false, attivazione));
  if (!opz.inAttivazione) sedi.forEach((s, i) => genera(s, Number(n) * 97 + i * 13, (opz.scala || 1) * (i ? 0.5 : 1)));
  else sedi.forEach(s => { s.recensioni = recensioni(prng(Number(n)), '2099-12'); s.recensioni.attivazione = null; s.coupon = { generati: null, usati: null, nota: 'Partner in attivazione: nessun dato' }; });
  return { nomeCircuito, personale: personale(n), sedi };
}
