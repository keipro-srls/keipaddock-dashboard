// Dashboard › Catalogo › Modelli (CAT-MODELLI-01, Salvo 12/12/2026 07:25: «mi devi dare la possibilità di aggiungere modelli»,
// «tutti e due»: kart e servizi). Dati veri: keipaddock.catalogo_modelli, direzione_salva_kart, direzione_salva_servizio_modello
// (solo Direzione, con motivo e registro). Niente si cancella: un modello si archivia e si può riattivare.
// Senza collegamento al database la scheda lavora su un elenco dimostrativo in memoria, dichiarato come tale.
import { h, conferma, esito, stato } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as L from '../../core/kartlab-lettura.js';
import * as RM from '../../core/remoto.js';
import { MODULI, STRUTTURE_BASE } from '../../core/strutture.js';

const MOTORI = ['4 tempi', '2 tempi', 'Elettrico'];
const CLASSI = [['noleggio', 'Noleggio'], ['junior', 'Junior / bambini'], ['biposto', 'Biposto'], ['racing', 'Racing']];
const RISORSE = [['Unità singola', 'Unità singola · un kart, un pilota'], ['Capacità', 'Capacità · più piloti nello stesso turno'], ['Capacità con referente', 'Capacità con referente · gruppi'], ['Persona', 'Persona · istruttore o coach']];
const DEMO = { kart: [{ id: 'sodi-rt10-390', marca: 'Sodi', modello: 'RT10 390', motore: '4 tempi', cilindrata: 390, classe: 'noleggio', eta_min: 14, altezza_min: 150, attivo: true }],
  servizi: [['noleggio-a-turni', 'Noleggio a turni', 'Unità singola'], ['prove-libere', 'Prove libere', 'Capacità'], ['gruppo', 'Gruppo', 'Capacità con referente'], ['corso', 'Corso', 'Persona']]
    .map(([id, nome, tipo_risorsa]) => ({ id, nome, tipo_risorsa, attivo: true })), strutture: STRUTTURE_BASE };
const st = { dati: null, demo: false, errore: '', esito: '', apri: null, bozza: null, invio: false };

function carica(c) {
  st.dati = 'carico'; st.errore = '';
  if (L.stato() !== 'pronta') { st.demo = true; st.dati = JSON.parse(JSON.stringify(DEMO)); return; }
  st.demo = false;
  RM.rpc('catalogo_modelli', {}, { schema: 'keipaddock' }).then(d => { st.dati = d || { kart: [], servizi: [] }; c.ridisegna(); }, e => { st.dati = null; st.errore = e.message; c.ridisegna(); });
}
const LISTA = { kart: 'kart', servizi: 'servizi', strutture: 'strutture' };
const RPC = { kart: 'direzione_salva_kart', servizi: 'direzione_salva_servizio_modello', strutture: 'direzione_salva_struttura' };
const COSA = { kart: 'il modello di kart', servizi: 'il modello di servizio', strutture: 'il servizio della pista' };
const nuovaBozza = (tipo, x) => tipo === 'strutture'
  ? { tipo, id: x ? x.id : '', nome: x ? x.nome : '', modulo: x ? x.modulo : 'generica', descrizione: x ? x.descrizione || '' : '', attivo: x ? x.attivo : true }
  : tipo === 'kart'
  ? { tipo, id: x ? x.id : '', marca: x ? x.marca : '', modello: x ? x.modello : '', motore: x ? x.motore || '' : '4 tempi', cilindrata: x && x.cilindrata != null ? String(x.cilindrata) : '',
      potenza: x ? x.potenza || '' : '', classe: x ? x.classe : 'noleggio', eta_min: x && x.eta_min != null ? String(x.eta_min) : '', altezza_min: x && x.altezza_min != null ? String(x.altezza_min) : '', note: x ? x.note || '' : '', attivo: x ? x.attivo : true }
  : { tipo, id: x ? x.id : '', nome: x ? x.nome : '', tipo_risorsa: x ? x.tipo_risorsa : 'Capacità', descrizione: x ? x.descrizione || '' : '', attivo: x ? x.attivo : true };

function controlla(b) {
  const intero = (v, a, z) => v.trim() === '' || (/^\d+$/.test(v.trim()) && +v >= a && +v <= z);
  if (b.tipo === 'kart') {
    if (!b.marca.trim() || !b.modello.trim()) return 'Servono marca e modello';
    if (!intero(b.cilindrata, 1, 1000)) return 'Cilindrata: un numero intero di cc';
    if (!intero(b.eta_min, 3, 99)) return 'Età minima: tra 3 e 99 anni';
    if (!intero(b.altezza_min, 80, 220)) return 'Altezza minima: tra 80 e 220 cm';
  } else if (!b.nome.trim()) return 'Serve il nome del modello';
  return '';
}

async function salva(c, b, attivo, testo) {
  const err = controlla(b); if (err) { st.errore = err; c.ridisegna(); return; }
  const ok = await conferma({ titolo: testo.titolo, etichetta: testo.etichetta, azione: testo.azione, perimetro: 'Catalogo KeiPRO · modelli', conseguenze: testo.conseguenze,
    responsabilita: 'Direzione KeiPRO', campoMotivo: 'Motivo' });
  if (!ok) return;
  const doc = { ...b, attivo }; delete doc.tipo;
  if (st.demo) {
    const elenco = st.dati[LISTA[b.tipo]] || (st.dati[LISTA[b.tipo]] = []);
    const id = doc.id || (b.tipo === 'kart' ? doc.marca + '-' + doc.modello : doc.nome).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const nuovo = { ...doc, id, cilindrata: doc.cilindrata ? +doc.cilindrata : null, eta_min: doc.eta_min ? +doc.eta_min : null, altezza_min: doc.altezza_min ? +doc.altezza_min : null };
    const i = elenco.findIndex(x => x.id === id); if (i >= 0) elenco[i] = nuovo; else elenco.push(nuovo);
    st.esito = testo.fatto + ' (dimostrativo: nulla è stato salvato)'; st.apri = null; st.errore = ''; c.ridisegna(); return;
  }
  st.invio = true; c.ridisegna();
  try {
    await RM.rpc(RPC[b.tipo], { doc, p_motivo: ok.motivo }, { schema: 'keipaddock' });
    st.esito = testo.fatto; st.apri = null; st.errore = ''; carica(c);
  } catch (e) { st.errore = /duplicate|unique/i.test(e.message) ? 'Esiste già un modello con questo nome' : 'Non salvato: ' + e.message; }
  st.invio = false; c.ridisegna();
}

const campo = (et, input) => h('label', { class: 'kp-campo', stile: 'display:flex;flex-direction:column;gap:4px;min-width:140px' }, h('span', { class: 'piccolo' }, et), input);
const inp = (b, k, at = {}) => h('input', { value: b[k], autocomplete: 'off', onChange: e => { b[k] = e.target.value; }, ...at });
const sel = (b, k, opz) => h('select', { onChange: e => { b[k] = e.target.value; } }, opz.map(([v, t]) => h('option', { value: v, selected: v === b[k] ? true : null }, t)));

function modulo(c, b) {
  const nuovo = !b.id;
  const campi = b.tipo === 'strutture'
    ? [campo('Nome', inp(b, 'nome', { maxlength: '60', placeholder: 'Es. Ristorante', 'data-campo': 'nome' })),
       campo('Cosa chiede il pilota', sel(b, 'modulo', Object.entries(MODULI).map(([k, v]) => [k, v.it]))), campo('Descrizione', inp(b, 'descrizione', { maxlength: '500' }))]
    : b.tipo === 'kart'
    ? [campo('Marca', inp(b, 'marca', { maxlength: '60', placeholder: 'Es. Sodi', 'data-campo': 'marca' })), campo('Modello', inp(b, 'modello', { maxlength: '80', placeholder: 'Es. RT10 390', 'data-campo': 'modello' })),
       campo('Motore', sel(b, 'motore', [['', '—'], ...MOTORI.map(m => [m, m])])), campo('Cilindrata (cc)', inp(b, 'cilindrata', { inputmode: 'numeric' })),
       campo('Potenza', inp(b, 'potenza', { maxlength: '40', placeholder: 'Es. 9 CV' })), campo('Classe', sel(b, 'classe', CLASSI)),
       campo('Età minima (anni)', inp(b, 'eta_min', { inputmode: 'numeric' })), campo('Altezza minima (cm)', inp(b, 'altezza_min', { inputmode: 'numeric' })),
       campo('Note', inp(b, 'note', { maxlength: '500' }))]
    : [campo('Nome', inp(b, 'nome', { maxlength: '60', placeholder: 'Es. Mini GP', 'data-campo': 'nome' })), campo('Tipo di risorsa', sel(b, 'tipo_risorsa', RISORSE)),
       campo('Descrizione', inp(b, 'descrizione', { maxlength: '500' }))];
  const cosa = COSA[b.tipo];
  return h('div', { class: 'pannello', 'data-modulo-modello': b.tipo, stile: 'padding:14px 16px;display:flex;flex-direction:column;gap:10px' },
    h('b', null, (nuovo ? 'Aggiungi ' : 'Modifica ') + cosa),
    h('div', { stile: 'display:flex;flex-wrap:wrap;gap:10px' }, campi),
    st.errore ? h('p', { class: 'avviso', role: 'alert' }, st.errore) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn pieno', type: 'button', disabled: st.invio ? true : null, 'data-salva-modello': '', onClick: () => salva(c, b, b.attivo,
        { titolo: (nuovo ? 'Aggiungi ' : 'Salvi ') + cosa + '?', etichetta: nuovo ? 'Aggiungi' : 'Salva', azione: (nuovo ? 'aggiungere ' : 'modificare ') + cosa + ' nel catalogo KeiPRO',
          conseguenze: [b.tipo === 'strutture' ? 'le piste lo scelgono nel Manager › Pagina su KeiPaddock e i piloti lo vedono e lo chiedono' : 'le piste lo vedono nel loro Manager quando aggiungono un mezzo o un servizio'], fatto: nuovo ? 'Modello aggiunto' : 'Modello salvato' }) }, st.invio ? 'Salvo…' : nuovo ? 'Aggiungi' : 'Salva'),
      !nuovo ? h('button', { class: 'btn', type: 'button', 'data-archivia-modello': '', onClick: () => salva(c, b, !b.attivo, b.attivo
        ? { titolo: 'Archivi ' + cosa + '?', etichetta: 'Archivia', azione: 'archiviare ' + cosa, conseguenze: ['non si propone più alle piste', 'le schede che lo usano già non cambiano'], fatto: 'Modello archiviato' }
        : { titolo: 'Riattivi ' + cosa + '?', etichetta: 'Riattiva', azione: 'riattivare ' + cosa, conseguenze: ['torna a essere proposto alle piste'], fatto: 'Modello riattivato' }) }, b.attivo ? 'Archivia' : 'Riattiva') : null,
      h('button', { class: 'btn', type: 'button', onClick: () => { st.apri = null; st.errore = ''; c.ridisegna(); } }, 'Annulla')));
}

function elenco(c, tipo, voci, puo) {
  const titolo = { kart: 'Modelli di kart', servizi: 'Modelli di servizio', strutture: 'Servizi della pista (ristorante, hotel…)' }[tipo];
  const aperto = st.apri && st.apri.startsWith(tipo + ':');
  return h('section', { stile: 'display:flex;flex-direction:column;gap:8px', 'data-elenco-modelli': tipo },
    h('div', { stile: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap' },
      h('h2', { class: 'h-sez', stile: 'margin:0' }, titolo + ' · ' + voci.filter(x => x.attivo).length),
      puo ? h('button', { class: 'btn pieno', type: 'button', 'data-nuovo-modello': tipo, onClick: () => { st.apri = tipo + ':'; st.bozza = nuovaBozza(tipo); st.errore = ''; st.esito = ''; c.ridisegna(); } },
        { kart: 'Aggiungi un kart', servizi: 'Aggiungi un servizio', strutture: 'Aggiungi un servizio della pista' }[tipo]) : null),
    aperto && st.apri === tipo + ':' ? modulo(c, st.bozza) : null,
    voci.length ? voci.map(x => st.apri === tipo + ':' + x.id ? modulo(c, st.bozza)
      : h('div', { class: 'pannello', 'data-modello': x.id, stile: 'padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap' + (x.attivo ? '' : ';opacity:.6') },
        h('span', { stile: 'display:flex;flex-direction:column;gap:2px' },
          h('b', null, tipo === 'kart' ? x.marca + ' ' + x.modello : x.nome),
          tipo === 'strutture' ? h('span', { class: 'piccolo' }, (MODULI[x.modulo] || MODULI.generica).it + (x.descrizione ? ' · ' + x.descrizione : '')) :
          h('span', { class: 'piccolo' }, tipo === 'kart'
            ? [x.motore, x.cilindrata ? x.cilindrata + ' cc' : null, x.potenza, (CLASSI.find(k => k[0] === x.classe) || [])[1], x.eta_min ? 'da ' + x.eta_min + ' anni' : null, x.altezza_min ? 'da ' + x.altezza_min + ' cm' : null].filter(Boolean).join(' · ') || 'Nessun dettaglio'
            : x.tipo_risorsa + (x.descrizione ? ' · ' + x.descrizione : ''))),
        h('span', { stile: 'display:flex;gap:8px;align-items:center' }, x.attivo ? null : stato('dec', 'Archiviato'),
          puo ? h('button', { class: 'btn', type: 'button', 'data-modifica-modello': x.id, onClick: () => { st.apri = tipo + ':' + x.id; st.bozza = nuovaBozza(tipo, x); st.errore = ''; st.esito = ''; c.ridisegna(); } }, 'Modifica') : null)))
      : h('p', { class: 'kp-vuoto' }, { kart: 'Nessun modello di kart. Aggiungi il primo: le piste lo ritrovano in Mezzi e prezzi.', servizi: 'Nessun modello di servizio.', strutture: 'Nessun servizio della pista.' }[tipo]));
}

export function vistaModelli(c) {
  if (st.dati === null && !st.errore) carica(c);
  const puo = puoAdmin(c.sessione, 'catalogo.approva');
  if (st.dati === 'carico') return h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico i modelli…');
  if (!st.dati) return h('div', { class: 'avviso', role: 'alert' }, 'Non riesco a leggere i modelli: ' + st.errore + ' ', h('button', { class: 'btn', type: 'button', onClick: () => { st.errore = ''; carica(c); c.ridisegna(); } }, 'Riprova'));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:20px', 'data-catalogo-modelli': '' },
    st.demo ? h('p', { class: 'nota-ruolo' }, 'Dati dimostrativi: i modelli veri si vedono e si salvano su dashboard.keipaddock.com.') : null,
    st.esito ? esito(st.esito) : null,
    !puo ? h('p', { class: 'nota-ruolo' }, 'Sola lettura: i modelli li aggiunge la Direzione.') : null,
    elenco(c, 'kart', st.dati.kart || [], puo),
    elenco(c, 'servizi', st.dati.servizi || [], puo),
    elenco(c, 'strutture', st.dati.strutture || [], puo),
    h('p', { class: 'piccolo' }, 'Le piste ritrovano i modelli di kart nel loro Manager (Mezzi e prezzi › Nuovo mezzo) per compilare la scheda; possono sempre scriverne uno a mano. Archiviare un modello non cambia le schede che lo usano già. I servizi della pista (ristorante, hotel, eventi…) le piste li scelgono in Pagina su KeiPaddock; i piloti li vedono e, se prenotabili, li chiedono con l’account.'));
}
