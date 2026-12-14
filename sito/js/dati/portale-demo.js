// Dati dimostrativi del portale (macrofase 11) sopra le sedi del gestionale: stesso inventario, stesse prenotazioni.
// Extra (11.4–11.8) e attrezzature (11.9) sono risorse dell'inventario unico della sede; recensioni verificate (11.11) legate a
// prenotazioni servite; classifiche (11.12) nel formato di KartLab Pro, tempi al millesimo, minori senza nome.
// Il tracciato di Triscina è una copia dimostrativa della versione APPROVATA in KartLab Pro (27/10/2026, 1238,6 m):
// nel prodotto si legge dalla tabella dei tracciati, non si copia (11.3). Prezzi solo da config-demo.js.
import * as M from '../core/motore.js';
import { PREZZI_EXTRA, prezzoTurni } from './config-demo.js';

// Linea centrale di Triscina in decimetri (un punto ogni 10 m circa), asse y verso nord.
export const TRACCIATO_TRISCINA = [[321,700],[385,623],[449,547],[513,470],[578,394],[643,318],[707,242],[771,165],[835,89],[899,11],[963,-65],[1027,-141],[1090,-218],[1150,-298],[1167,-394],[1126,-485],[1071,-568],[1013,-649],[956,-731],[900,-814],[842,-895],[780,-974],[709,-1044],[633,-1109],[559,-1175],[483,-1239],[402,-1298],[307,-1326],[208,-1321],[113,-1290],[29,-1237],[-32,-1158],[-77,-1069],[-119,-979],[-158,-887],[-198,-795],[-237,-703],[-265,-608],[-235,-515],[-193,-426],[-208,-328],[-279,-262],[-378,-248],[-475,-229],[-567,-189],[-647,-130],[-723,-65],[-796,3],[-870,70],[-938,143],[-1005,217],[-1066,296],[-1054,390],[-964,422],[-870,389],[-785,337],[-695,293],[-607,246],[-518,202],[-426,163],[-334,123],[-246,77],[-159,27],[-76,-29],[-6,-100],[11,-195],[-13,-292],[0,-390],[49,-477],[93,-567],[122,-662],[149,-758],[194,-847],[273,-907],[370,-911],[450,-853],[504,-770],[542,-677],[573,-582],[599,-486],[612,-387],[579,-296],[499,-237],[411,-189],[325,-138],[246,-77],[184,0],[133,86],[67,161],[-9,225],[-88,286],[-178,329],[-273,358],[-358,409],[-394,500],[-362,593],[-296,668],[-226,738],[-218,833],[-281,910],[-370,953],[-468,944],[-546,883],[-597,797],[-643,709],[-731,670],[-820,711],[-871,795],[-853,892],[-809,982],[-760,1068],[-682,1130],[-593,1175],[-500,1213],[-406,1246],[-310,1273],[-212,1274],[-126,1224],[-56,1152],[7,1075],[72,999],[138,924],[201,847],[264,769]];

/** Tracciati inventati per i circuiti dimostrativi: forme chiuse, dichiaratamente non reali. */
function tracciatoSintetico(seme, lunghezza) {
  const pts = [];
  for (let i = 0; i < 120; i++) {
    const t = i / 120 * Math.PI * 2;
    const r = 1 + 0.28 * Math.sin(3 * t + seme) + 0.14 * Math.cos(5 * t + seme * 2);
    pts.push([Math.round(Math.cos(t) * r * 900 * (1 + 0.4 * Math.sin(seme))), Math.round(Math.sin(t) * r * 600)]);
  }
  return pts;
}

function prng(seme) { let a = seme >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const EXTRA = [
  { id: 'gomme', nome: { it: 'Gomme consegnate in pista', en: 'Tyres delivered trackside' }, per: 'kart-proprio', capacitaGiorno: 20, condizioni: { it: 'Solo mescole ammesse dal regolamento della pista. Consegna al box il giorno del turno.', en: 'Only compounds allowed by the track rules. Delivered to your pit on the day.' }, mescole: ['Mescola demo A (prove libere)', 'Mescola demo B (pioggia)'] },
  { id: 'kart', nome: { it: 'Noleggio kart per le prove libere', en: 'Kart hire for practice' }, per: 'kart-proprio', capacitaGiorno: 4, condizioni: { it: 'Kart del circuito per le prove libere, distinto dal turno Rental. Requisiti verificati in pista.', en: 'Circuit kart for practice, separate from the Rental session. Requirements checked trackside.' } },
  { id: 'box', nome: { it: 'Box', en: 'Pit garage' }, per: 'kart-proprio', capacitaGiorno: 8, condizioni: { it: 'Box numerato con corrente, per la giornata.', en: 'Numbered garage with power, for the day.' } },
  { id: 'tenda', nome: { it: 'Tenda nel paddock', en: 'Paddock tent' }, per: 'kart-proprio', capacitaGiorno: 6, condizioni: { it: 'Spazio tenda senza corrente.', en: 'Tent space without power.' } },
  { id: 'coach', nome: { it: 'Coach', en: 'Coach' }, per: 'tutti', capacitaGiorno: 3, condizioni: { it: 'Professionista abilitato sul circuito. Richiesta da confermare dal professionista.', en: 'Professional enabled at the circuit. Request to be confirmed by the professional.' } },
  { id: 'fotografo', nome: { it: 'Fotografo', en: 'Photographer' }, per: 'tutti', capacitaGiorno: 3, condizioni: { it: 'Foto consegnate nel canale privato. Persone riprese e minori secondo le liberatorie.', en: 'Photos delivered privately. People filmed and minors under the releases.' } },
  { id: 'camera', nome: { it: 'Action camera (video on-board)', en: 'Action camera (onboard video)' }, per: 'tutti', attrezzatura: 'Action camera', condizioni: { it: 'Cauzione mostrata prima della conferma. Una mancata restituzione apre un’eccezione, mai un addebito automatico.', en: 'Deposit shown before confirming. A missing return opens a case, never an automatic charge.' } },
  { id: 'mentoniera', nome: { it: 'Mentoniera per la camera', en: 'Chin mount for the camera' }, per: 'tutti', attrezzatura: 'Mentoniera', condizioni: { it: 'Supporto soggetto a verifica di sicurezza e ai regolamenti della pista (dimostrativo).', en: 'Mount subject to safety check and track rules (demo).' } },
].map(x => ({ ...x, ...PREZZI_EXTRA[x.id] }));

function attrezzature(sede, pref) {
  const u = [];
  const add = (tipo, n, stato, nota) => { const id = pref + '-' + (tipo === 'Action camera' ? 'CAM' : 'MNT') + String(u.filter(x => x.tipo === tipo).length + 1).padStart(2, '0');
    u.push({ id, qr: 'QR-' + id, tipo, proprietario: 'KeiPRO', posizione: sede.nome, stato, storico: [{ quando: '2026-11-01 09:00', da: null, a: 'disponibile', chi: 'KeiPRO', nota: 'Ingresso in inventario (dimostrativo)' }].concat(stato !== 'disponibile' ? [{ quando: '2026-11-27 18:10', da: 'disponibile', a: stato, chi: 'Addetto Demo', nota }] : []) }); };
  for (let i = 0; i < 4; i++) add('Action camera', 1, 'disponibile');
  add('Action camera', 1, 'guasta', 'Lente graffiata');
  for (let i = 0; i < 4; i++) add('Mentoniera', 1, 'disponibile');
  add('Mentoniera', 1, 'da controllare', 'Cinghia da verificare');
  return u;
}

function classifica(r, nomePista) {
  const cat = [{ id: 'rental', nome: 'Rental · kart a noleggio', base: 58000 }, { id: 'kz2', nome: 'KZ2 · kart proprio', base: 49500 }, { id: 'x30', nome: 'X30 Senior · kart proprio', base: 52300 }];
  return cat.map(c => ({ ...c, configurazione: 'Pista completa', righe: Array.from({ length: 10 }, (_, i) => {
    const minore = c.id === 'rental' ? r() < 0.2 : r() < 0.1, consenso = minore ? r() < 0.4 : true;
    return { pos: i + 1, pilota: minore && !consenso ? null : 'Pilota Demo ' + String.fromCharCode(65 + i) + '.', minore, tempo: c.base + i * 180 + Math.floor(r() * 170), data: '2026-' + String(6 + Math.floor(r() * 5)).padStart(2, '0') + '-' + String(1 + Math.floor(r() * 27)).padStart(2, '0') };
  }) }));
}

const TESTI = [[5, 'Organizzazione impeccabile, turni puntuali e prenotazione semplicissima.'], [4, 'Bella pista, attesa breve. Il box era un po’ stretto.'], [5, 'Great track, easy booking in English.'], [2, 'Kart lento e poca assistenza al rientro. Speriamo migliori.'], [4, 'Il coach è stato utile, consiglio il video on-board.'], [3, 'Tutto regolare, prezzi chiari, ma il paddock era affollato.']];
function recensioni(sede, r) {
  const servite = sede.prenotazioni.filter(b => b.stato === 'Completata' && b.cliente).slice(-60);
  return TESTI.map(([voto, testo], i) => { const b = servite[Math.floor(r() * servite.length)] || null;
    return { id: sede.id + '-rv' + i, prenotazione: b ? b.id : null, voto, testo: testo + ' (testo dimostrativo)', mese: b ? b.data.slice(0, 7) : '2026-11', verificata: true, autore: 'Pilota Demo ' + (i + 1),
      risposta: voto <= 2 ? 'Grazie della segnalazione: abbiamo sostituito i kart della flotta noleggio. (risposta dimostrativa del circuito)' : null, segnalata: false }; });
}

// Foto dimostrative (concept IKB-00): nel reale arrivano dalla grafica caricata dal circuito
const FOTO = { triscina: 'assets/portale/foto/pista-mare.jpg', 'circuito-demo-01': 'assets/portale/foto/kart-curva.jpg', 'circuito-demo-02': 'assets/portale/foto/pista-costa.jpg' };
export const PUBBLICI = {
  'p13-s1': { slug: 'triscina', regione: 'Sicilia', provincia: 'TP', lat: 37.5876, lon: 12.7905, tracciato: TRACCIATO_TRISCINA, lunghezza: 1238.6, larghezza: 'non disponibile', senso: 'antiorario (dimostrativo)',
    fonte: 'Tracciato approvato KartLab Pro · versione del 27/10/2026 · copia dimostrativa', omologazione: 'non disponibile', descrizione: { it: 'Circuito internazionale nella Sicilia occidentale, a pochi minuti dal mare di Selinunte.', en: 'International circuit in western Sicily, minutes from the sea at Selinunte.' } },
  'p01-s1': { slug: 'circuito-demo-01', regione: 'Sicilia', provincia: 'PA', lat: 38.05, lon: 13.35, tracciato: tracciatoSintetico(1.3), lunghezza: 980, larghezza: '8 m (dimostrativo)', senso: 'orario',
    fonte: 'Tracciato inventato per la demo', omologazione: 'non disponibile', descrizione: { it: 'Circuito dimostrativo con pista kart e pista minimoto.', en: 'Demo circuit with kart and minimoto tracks.' } },
  'p02-s1': { slug: 'circuito-demo-02', regione: 'Sicilia', provincia: 'CT', lat: 37.45, lon: 15.0, tracciato: tracciatoSintetico(2.7), lunghezza: 1110, larghezza: '9 m (dimostrativo)', senso: 'antiorario',
    fonte: 'Tracciato inventato per la demo', omologazione: 'non disponibile', descrizione: { it: 'Circuito dimostrativo per noleggio e prove libere.', en: 'Demo circuit for rental and practice.' } },
};

/** Aggiunge alla sede i dati del portale. Le sedi non elencate restano fuori dal portale (tappa 12 non completata). */
export function arricchisci(sede, seme) {
  const pub = PUBBLICI[sede.id];
  const r = prng(seme);
  // prove libere con kart proprio, una giornata: servizio pubblicato del catalogo, prezzo dal file di configurazione
  if (!sede.tipologie.find(t => t.id === 'kart-proprio')) {
    sede.tipologie.push({ id: 'kart-proprio', nome: 'Kart proprio', categoria: 'Kart', risorsa: 'pista', classe: 'racing', propri: true });
    sede.servizi.push({ id: sede.id + '-pl1', nome: 'Prove libere con kart proprio', tipologia: 'kart-proprio', risorsa: 'pista', tipoRisorsa: 'Capacità', durata: 165, intervallo: 15, capacita: 8, riservaCassa: 0, online: true, stato: 'Pubblicato', unita: 'giornata di prove libere',
      varianti: [{ id: 'v1', nome: 'Mezza giornata', turni: 1, prezzo: prezzoTurni('pl1', 1) }], giornataIntera: { prezzo: prezzoTurni('pl1', 2) } });
  }
  sede.extra = EXTRA.map(x => ({ ...x, attivo: true }));
  sede.attrezzature = attrezzature(sede, sede.id.replace('-s1', '').toUpperCase());
  sede.professionisti = [{ id: sede.id + '-pr1', tipo: 'coach', nome: 'Coach Demo 1', abilitato: true }, { id: sede.id + '-pr2', tipo: 'fotografo', nome: 'Fotografo Demo 1', abilitato: true }, { id: sede.id + '-pr3', tipo: 'coach', nome: 'Coach Demo 2', abilitato: false }];
  sede.chiusure = [];
  sede.portale = pub ? { ...pub, pubblicato: true, foto: FOTO[pub.slug] || null, classifiche: classifica(r), recensioniVerificate: recensioni(sede, r) } : { pubblicato: false };
  if (pub) { sede.cfg.circuito.lat = pub.lat; sede.cfg.circuito.lon = pub.lon; }
  // SERVIZI-PISTA-01: servizi della pista di esempio sul primo circuito dimostrativo
  if (pub && pub.slug === 'circuito-demo-01') sede.portale.strutture = [
    { id: 'st-ris', tipo: 'ristorante', nome: 'Ristorante del Paddock', descrizione: 'Cucina siciliana a bordo pista (esempio)', orari: '12:00–15:00 · 19:30–23:00', prenotabile: true },
    { id: 'st-bar', tipo: 'bar', nome: 'Bar della pista', orari: 'Negli orari della pista', prenotabile: false },
    { id: 'st-hot', tipo: 'hotel', nome: 'Hotel convenzionato (esempio)', descrizione: 'A 5 minuti dalla pista', prenotabile: true }];
  return sede;
}

/** Disponibilità di un extra in una giornata: capienza dell'inventario meno gli extra già prenotati. */
export function extraLiberi(sede, idExtra, data, escludi) {
  const x = sede.extra.find(e => e.id === idExtra);
  if (!x || !x.attivo) return 0;
  const cap = x.attrezzatura ? sede.attrezzature.filter(u => u.tipo === x.attrezzatura && ['disponibile', 'prenotata', 'consegnata', 'in carica'].includes(u.stato)).length
    : x.id === 'coach' || x.id === 'fotografo' ? sede.professionisti.filter(p => p.tipo === x.id && p.abilitato).length * x.capacitaGiorno : x.capacitaGiorno;
  const usati = M.delGiorno(sede, data).filter(b => b.id !== escludi && (M.occupa(b) || b.stato === 'In attesa')).reduce((n, b) => n + (b.extra || []).filter(e => e.id === idExtra && e.stato !== 'annullato').reduce((k, e) => k + e.qta, 0), 0);
  return Math.max(0, cap - usati);
}
