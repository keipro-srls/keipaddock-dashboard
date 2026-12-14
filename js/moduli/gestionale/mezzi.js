// Mezzi e prezzi (0.3): l'operatività quotidiana sul catalogo senza aprire schede.
// Il gestore vede un mezzo con foto, quantità, prezzo, durata e stato, e li cambia con un tocco.
// Sotto resta il modello approvato: tipologia, modello, flotta, servizio e variante commerciale sono distinti,
// ma è KeiPaddock a crearli e collegarli. Un mezzo tolto dalla disponibilità resta nel catalogo con il suo storico.
// I prezzi nuovi valgono per le prenotazioni nuove: quelle prese tengono il prezzo concordato (congelato sulla prenotazione).
import { h, ICONE, conferma, stato } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as M from '../../core/motore.js';
import { testata, nessunDato, agisci, setEsito } from './_voce.js';

const st = { bozza: null, prezzo: null, durata: null };
const num = (v) => Math.max(0, Number(String(v).replace(',', '.')) || 0);
const euroIn = (v) => { const t = String(v == null ? '' : v).trim().replace(',', '.'); return t === '' || isNaN(Number(t)) ? null : Math.round(Number(t) * 100) / 100; };
const prezzoIn = (v) => { const e = euroIn(v); return e === null ? null : { modo: 'importo', euro: e }; };
const euroTesto = (p) => M.prezzoTesto(p) || 'Prezzo da impostare';

/** Stato operativo del mezzo, sempre con una parola che dice cosa succede ai clienti. */
export function statoMezzo(sede, m) {
  if (m.archiviato) return ['neu', 'Archiviato'];
  if (m.attivo === false) return ['neu', 'Disattivato'];
  const vs = m.visibilita ? m.visibilita.stato : 'Bozza';
  if (vs === 'In revisione KeiPRO') return ['dec', 'In revisione KeiPRO'];
  if (vs === 'Bozza' || vs === 'Ritirato') return ['neu', vs === 'Bozza' ? 'Bozza · non in vendita' : 'Ritirato'];
  if (!M.disponibili(m)) return ['warn', 'Fuori servizio'];
  const sv = sede.servizi.filter(s => (m.servizi || []).includes(s.id) && s.stato === 'Pubblicato');
  if (!sv.length) return ['warn', 'Nessun turno attivo'];
  return ['ok', 'Prenotabile'];
}
const turnoPrincipale = (sede, m) => sede.servizi.find(s => (m.servizi || []).includes(s.id) && !['Archiviato'].includes(s.stato)) || null;
function foto(m, cat) {
  const i = (m.immagini || [])[0];
  return i ? h('img', { class: 'mz-foto', src: i.url, alt: m.nome }) : h('div', { class: 'mz-foto vuota', role: 'img', 'aria-label': 'Nessuna foto' }, h('span', null, cat === 'Moto' ? 'Moto' : 'Kart'), h('span', { class: 'piccolo' }, 'Foto da caricare'));
}

/** Prenotazioni future che superano i mezzi dopo una riduzione: restano valide e vanno in «Da gestire». */
function oltreIMezzi(c, sede, tip) {
  let n = 0; const oggi = c.F.oggi();
  for (let d = oggi; d <= M.piuGiorni(oggi, 30); d = M.piuGiorni(d, 1)) n += M.conflitti(sede, d).filter(k => /^Mezzi «/.test(k.motivo) && k.prenotazioni.some(id => (sede.prenotazioni.find(b => b.id === id) || {}).tipologia === tip)).length;
  return n;
}

function schedaMezzo(c, sede, m, mod, prezzi) {
  const t = M.tipologia(sede, m.tipologia) || { nome: '—', categoria: '' };
  const [sk, sp] = statoMezzo(sede, m);
  const sv = turnoPrincipale(sede, m);
  const tutti = sede.servizi.filter(s => (m.servizi || []).includes(s.id) && s.stato !== 'Archiviato');
  const varPrima = sv && sv.varianti[0];
  const togli = async () => {
    if (!M.disponibili(m)) return;
    const r = await conferma({ titolo: 'Togliere un «' + m.nome + '» dalla disponibilità?', etichetta: 'Togli un mezzo', azione: 'mettere fuori servizio un mezzo: da ' + M.disponibili(m) + ' a ' + (M.disponibili(m) - 1) + ' disponibili',
      perimetro: sede.nome + ' · ' + m.nome, conseguenze: ['il mezzo resta nel catalogo con il suo storico; lo rimetti in servizio con «Aggiungi un mezzo»', 'le prenotazioni già prese restano valide: se servono più mezzi di quelli rimasti, il turno va in «Da gestire»'],
      responsabilita: 'personale del circuito' });
    if (!r) return;
    c.F.scriviSede(c.pid, s => { const x = s.modelli.find(y => y.id === m.id); x.fuoriServizio = Math.min(x.flotta, (x.fuoriServizio || 0) + 1); });
    agisci(c, 'mezzi', 'catalogo.disponibilita', m.nome + ' · un mezzo fuori servizio', 'Mezzo tolto dalla disponibilità');
    const n = oltreIMezzi(c, c.dati.sede, m.tipologia);
    if (n) setEsito('mezzi', 'Mezzo tolto dalla disponibilità · ' + n + (n === 1 ? ' turno ha' : ' turni hanno') + ' più prenotazioni che mezzi: nessuna è stata annullata, li trovi in Pista › Da gestire');
    c.ridisegna();
  };
  const aggiungi = () => {
    c.F.scriviSede(c.pid, s => { const x = s.modelli.find(y => y.id === m.id); if (x.fuoriServizio > 0) x.fuoriServizio--; else x.flotta = (x.flotta || 0) + 1; });
    agisci(c, 'mezzi', 'catalogo.disponibilita', m.nome + ' · un mezzo in più', m.fuoriServizio > 0 ? 'Mezzo rimesso in servizio' : 'Mezzo aggiunto alla flotta');
    c.ridisegna();
  };
  const editorPrezzo = st.prezzo && st.prezzo.id === m.id ? h('div', { class: 'mz-editor', 'data-editor-prezzo': m.id },
    tutti.map(s => h('fieldset', { class: 'mz-fs' }, h('legend', { class: 'piccolo' }, s.nome),
      s.varianti.map((v, i) => h('div', { class: 'mz-var' }, h('label', { for: 'pz-' + s.id + '-' + i }, v.nome),
        h('input', { id: 'pz-' + s.id + '-' + i, inputmode: 'decimal', placeholder: 'Prezzo €', value: st.prezzo.valori[s.id + '|' + i] ?? '', onInput: e => { st.prezzo.valori[s.id + '|' + i] = e.target.value; } }), h('span', { class: 'piccolo' }, '€ a pilota'))))),
    h('p', { class: 'piccolo' }, 'Il nuovo prezzo vale per le prenotazioni nuove. Quelle già prese tengono il prezzo concordato. Vuoto = prezzo da impostare, mai zero.'),
    h('div', { class: 'mz-az' }, h('button', { class: 'btn pieno grande', onClick: () => {
      const vecchio = tutti.map(s => s.varianti.map(v => euroTesto(v.prezzo)).join(' / ')).join(' · ');
      c.F.scriviSede(c.pid, s => { for (const x of s.servizi.filter(y => tutti.some(z => z.id === y.id))) x.varianti = x.varianti.map((v, i) => ({ ...v, prezzo: (st.prezzo.valori[x.id + '|' + i] ?? '') === '' ? null : prezzoIn(st.prezzo.valori[x.id + '|' + i]) })); });
      const prese = sede.prenotazioni.filter(b => tutti.some(s => s.id === b.servizio) && b.data >= c.F.oggi() && !['Cancellata', 'Rifiutata'].includes(b.stato)).length;
      agisci(c, 'mezzi', 'prezzi.varia', m.nome + ' · da ' + vecchio, 'Prezzo aggiornato per le prenotazioni nuove' + (prese ? ' · ' + prese + ' prenotazioni già prese tengono il prezzo concordato' : ''));
      st.prezzo = null; c.ridisegna(); } }, 'Salva il prezzo'), h('button', { class: 'btn grande', onClick: () => { st.prezzo = null; c.ridisegna(); } }, 'Annulla'))) : null;
  const editorDurata = st.durata && st.durata.id === m.id && sv ? h('div', { class: 'mz-editor', 'data-editor-durata': m.id },
    h('div', { class: 'mz-var' }, h('label', { for: 'dz-' + m.id }, 'Durata del turno'), h('input', { id: 'dz-' + m.id, type: 'number', min: '1', inputmode: 'numeric', value: st.durata.v, onInput: e => { st.durata.v = e.target.value; } }), h('span', { class: 'piccolo' }, 'minuti')),
    h('p', { class: 'piccolo' }, 'Cambia il turno «' + sv.nome + '»' + (sede.modelli.filter(x => (x.servizi || []).includes(sv.id)).length > 1 ? ', usato anche da altri mezzi' : '') + '. Le prenotazioni già prese tengono la durata concordata; orari e disponibilità si ricalcolano da soli.'),
    h('div', { class: 'mz-az' }, h('button', { class: 'btn pieno grande', onClick: () => {
      const d = Math.round(num(st.durata.v)); if (d < 1) return;
      c.F.scriviSede(c.pid, s => { const x = s.servizi.find(y => y.id === sv.id);
        for (const b of s.prenotazioni) if (b.servizio === x.id && b.durata == null) { b.durata = x.durata; b.intervallo = x.intervallo; }
        if (!/^\d+ ?min/.test(x.nome)) x.nome = x.nome.replace(/\d+ minuti/, d + ' minuti'); x.durata = d; });
      agisci(c, 'mezzi', 'catalogo.modifica', sv.nome + ' · durata ' + sv.durata + ' → ' + d + ' min', 'Durata aggiornata per le prenotazioni nuove'); st.durata = null; c.ridisegna(); } }, 'Salva la durata'),
      h('button', { class: 'btn grande', onClick: () => { st.durata = null; c.ridisegna(); } }, 'Annulla'))) : null;
  return h('article', { class: 'mz-card', 'data-mezzo': m.id },
    foto(m, t.categoria),
    h('div', { class: 'mz-corpo' },
      h('div', { class: 'mz-r1' }, h('span', { class: 'piccolo' }, t.categoria + ' · ' + t.nome), stato(sk, sp)),
      h('h3', { class: 'mz-nome' }, m.nome),
      h('span', { class: 'piccolo' }, [m.marca, m.modello].filter(Boolean).join(' ') || 'Marca e modello da indicare'),
      h('div', { class: 'mz-num' },
        h('div', null, h('span', { class: 'piccolo' }, 'Disponibili'), h('b', { class: 'mz-v', 'data-disponibili': '' }, String(M.disponibili(m))), h('span', { class: 'piccolo' }, 'su ' + (m.flotta || 0) + (m.fuoriServizio ? ' · ' + m.fuoriServizio + ' fuori servizio' : ''))),
        h('div', null, h('span', { class: 'piccolo' }, 'Prezzo del turno'), h('b', { class: 'mz-v', 'data-prezzo': '' }, varPrima ? euroTesto(varPrima.prezzo) : '—'), h('span', { class: 'piccolo' }, varPrima ? varPrima.nome + (varPrima.prezzo && varPrima.prezzo.modo === 'importo' ? ' · a pilota' : '') : 'nessun turno')),
        h('div', null, h('span', { class: 'piccolo' }, 'Durata'), h('b', { class: 'mz-v' }, sv ? sv.durata + ' min' : '—'), h('span', { class: 'piccolo' }, sv ? sv.stato === 'Pubblicato' ? 'turno attivo' : 'turno: ' + sv.stato.toLowerCase() : ''))),
      mod ? h('div', { class: 'mz-az' },
        h('button', { class: 'btn grande', onClick: togli, 'aria-disabled': M.disponibili(m) ? 'false' : 'true' }, '− Togli un mezzo'),
        h('button', { class: 'btn grande', onClick: aggiungi }, '+ Aggiungi un mezzo')) : null,
      h('div', { class: 'mz-az' },
        prezzi && tutti.length ? h('button', { class: 'btn', onClick: () => { st.durata = null; st.prezzo = { id: m.id, valori: Object.fromEntries(tutti.flatMap(s => s.varianti.map((v, i) => [s.id + '|' + i, v.prezzo && v.prezzo.modo === 'importo' ? String(v.prezzo.euro).replace('.', ',') : '']))) }; c.ridisegna(); } }, 'Prezzo') : null,
        mod && sv ? h('button', { class: 'btn', onClick: () => { st.prezzo = null; st.durata = { id: m.id, v: sv.durata }; c.ridisegna(); } }, 'Durata') : null,
        h('button', { class: 'btn', onClick: () => { st.bozza = bozzaDa(sede, m); st.prezzo = st.durata = null; c.ridisegna(); } }, 'Scheda completa')),
      editorPrezzo, editorDurata));
}

// ---------- Scheda completa: configurazione iniziale e aggiornamenti. Un solo inserimento alimenta gestionale e pagina pubblica.
const ESPERIENZA = ['Principiante', 'Intermedio', 'Esperto'];
function bozzaDa(sede, m) {
  if (!m) {
    const t0 = sede.tipologie.find(t => t.categoria === 'Kart' && !t.propri) || sede.tipologie[0];
    return { nuovo: true, categoria: 'Kart', tipologia: t0 ? t0.id : 'nuova', nuovaTip: '', marca: '', modello: '', nome: '', descrizione: '', immagini: [], video: '', motore: '', cilindrata: '', potenza: '', eta: '', altezza: '',
      esperienza: 'Principiante', requisiti: '', sicurezza: '', quantita: '', turno: 'nuovo', durata: '10', prezzo: '', varianti: [], pubblica: true, online: true };
  }
  const t = M.tipologia(sede, m.tipologia) || {}; const sv = turnoPrincipale(sede, m);
  return { nuovo: false, id: m.id, categoria: t.categoria || 'Kart', tipologia: m.tipologia, nuovaTip: '', marca: m.marca || '', modello: m.modello || '', nome: m.nome, descrizione: m.descrizione ? m.descrizione.it : '',
    immagini: (m.immagini || []).slice(), video: m.video || '', motore: m.motore || '', cilindrata: m.cilindrata ?? '', potenza: m.potenza || '', eta: m.eta ?? '', altezza: m.altezza ?? '', esperienza: m.esperienza || 'Principiante',
    requisiti: m.requisiti || '', sicurezza: m.sicurezza ? m.sicurezza.it : '', quantita: m.flotta, turno: sv ? sv.id : 'nuovo', durata: sv ? sv.durata : '10',
    prezzo: sv && sv.varianti[0].prezzo && sv.varianti[0].prezzo.modo === 'importo' ? String(sv.varianti[0].prezzo.euro).replace('.', ',') : '',
    varianti: sv ? sv.varianti.slice(1).map(v => ({ nome: v.nome, turni: v.turni, prezzo: v.prezzo && v.prezzo.modo === 'importo' ? String(v.prezzo.euro).replace('.', ',') : '' })) : [],
    pubblica: !m.visibilita || m.visibilita.pubblica !== false, online: sv ? sv.online : true };
}
const campo = (id, et, input, nota) => h('div', { class: 'campo' }, h('label', { for: id }, et), input, nota ? h('span', { class: 'piccolo' }, nota) : null);
const inp = (b, k, id, at = {}) => h('input', { id, value: b[k] == null ? '' : String(b[k]), onInput: e => { b[k] = e.target.value; }, ...at });
const txt = (b, k, id) => h('textarea', { id, onInput: e => { b[k] = e.target.value; } }, b[k] || '');

// CAT-MODELLI-01: i modelli di kart del catalogo KeiPRO (Dashboard › Catalogo › Modelli) compilano la scheda; si può sempre scrivere a mano.
function dalCatalogo(c, b, dis) {
  if (!b.nuovo || b.categoria !== 'Kart' || !c.F.catalogoModelli) return null;
  const cat = c.F.catalogoModelli();
  const kart = cat && cat.kart ? cat.kart.filter(k => k.attivo) : [];
  if (!kart.length) return null;
  return campo('sc-cat', 'Dal catalogo KeiPRO', h('select', { id: 'sc-cat', disabled: dis, onChange: e => {
    const k = kart.find(x => x.id === e.target.value); if (!k) return;
    Object.assign(b, { marca: k.marca, modello: k.modello, nome: b.nome || k.marca + ' ' + k.modello, motore: k.motore || '', cilindrata: k.cilindrata ?? '', potenza: k.potenza || '',
      eta: k.eta_min ?? '', altezza: k.altezza_min ?? '' });
    if (b.tipologia === 'nuova' && !b.nuovaTip) b.nuovaTip = k.marca + ' ' + k.modello;
    c.ridisegna(); } },
    h('option', { value: '' }, 'Scegli un modello oppure scrivi a mano…'), kart.map(k => h('option', { value: k.id }, k.marca + ' ' + k.modello + (k.cilindrata ? ' · ' + k.cilindrata + ' cc' : '')))),
    'Compila marca, modello, motore, cilindrata, età e altezza minime: puoi correggere tutto prima di salvare.');
}

export function schedaCompleta(c, sede, mod, prezzi) {
  const b = st.bozza;
  const tipCat = sede.tipologie.filter(t => t.categoria === b.categoria && !t.propri && !t.archiviata);
  const svTip = sede.servizi.filter(s => s.tipologia === b.tipologia && s.stato !== 'Archiviato');
  const errori = [];
  const salva = () => {
    errori.length = 0;
    if (!b.nome.trim()) errori.push('il nome commerciale');
    if (b.tipologia === 'nuova' && !b.nuovaTip.trim()) errori.push('il nome della nuova tipologia');
    if (b.turno === 'nuovo' && !(num(b.durata) >= 1)) errori.push('la durata del turno');
    if (String(b.quantita).trim() === '') errori.push('la quantità disponibile');
    if (errori.length) { st.errore = 'Manca ' + errori.join(', ') + '.'; c.ridisegna(); return; }
    st.errore = '';
    let titolo = '';
    c.F.scriviSede(c.pid, s => {
      const n = Date.now().toString(36);
      let tip = b.tipologia;
      if (tip === 'nuova') {
        const simile = s.tipologie.find(t => t.categoria === b.categoria && !t.propri);
        tip = s.id + '-t' + n;
        s.tipologie.push({ id: tip, nome: b.nuovaTip.trim(), categoria: b.categoria, risorsa: simile ? simile.risorsa : s.risorse[0].id, classe: simile ? simile.classe : 'tp-' + n });
      }
      const tipo = s.tipologie.find(t => t.id === tip);
      const ris = s.risorse.find(r => r.id === tipo.risorsa) || s.risorse[0];
      const varianti = [{ id: 'v1', nome: '1 turno', turni: 1, prezzo: prezzoIn(b.prezzo) }].concat(b.varianti.filter(v => v.nome.trim()).map((v, i) => ({ id: 'v' + (i + 2), nome: v.nome.trim(), turni: Math.max(1, Math.round(num(v.turni)) || 1), prezzo: prezzoIn(v.prezzo) })));
      let svId = b.turno;
      const pubblicaOra = b.pubblica;
      if (svId === 'nuovo') {
        svId = s.id + '-sv' + n;
        s.servizi.push({ id: svId, nome: b.nome.trim() + ' · ' + Math.round(num(b.durata)) + ' minuti', tipologia: tip, risorsa: ris.id, tipoRisorsa: 'Unità singola', durata: Math.round(num(b.durata)), intervallo: 5,
          capacita: ris.limite, riservaCassa: 0, online: !!b.online, stato: pubblicaOra ? 'Pubblicato' : 'Bozza', giaPubblicato: pubblicaOra || undefined, varianti });
      } else if (prezzi) {
        const x = s.servizi.find(y => y.id === svId);
        if (x) { const d = Math.round(num(b.durata)); if (d >= 1 && d !== x.durata) { for (const p of s.prenotazioni) if (p.servizio === x.id && p.durata == null) { p.durata = x.durata; p.intervallo = x.intervallo; } x.durata = d; }
          x.varianti = varianti; x.online = !!b.online; }
      }
      const desc = { it: b.descrizione.trim(), en: { testo: '', stato: 'automatica', nota: 'Traduzione gestita da KeiPaddock, in coda' } };
      const sic = { it: b.sicurezza.trim(), en: { testo: '', stato: 'da validare', nota: 'Condizioni e istruzioni di sicurezza: traduzione da validare prima della pubblicazione' } };
      const base = { nome: b.nome.trim(), tipologia: tip, marca: b.marca.trim(), modello: b.modello.trim(), motore: b.motore.trim(), cilindrata: b.cilindrata === '' ? null : num(b.cilindrata), potenza: b.potenza.trim(),
        eta: b.eta === '' ? null : num(b.eta), altezza: b.altezza === '' ? null : num(b.altezza), esperienza: b.esperienza, requisiti: b.requisiti.trim(), immagini: b.immagini.slice(), video: b.video.trim() };
      if (b.nuovo) {
        s.modelli.push({ id: s.id + '-mz' + n, nuovoInSessione: true, ...base, flotta: Math.round(num(b.quantita)), fuoriServizio: 0, etichette: [], descrizione: desc, sicurezza: sic, servizi: [svId], attivo: true,
          visibilita: { gestionale: true, pubblica: !!b.pubblica, canali: b.pubblica ? ['portale'] : [], operatori: false, stato: pubblicaOra ? 'Pubblicato' : 'Bozza' } });
        titolo = pubblicaOra ? 'Mezzo inserito e pubblicato: compare nella pagina del circuito' : 'Mezzo inserito in bozza';
      } else {
        const x = s.modelli.find(y => y.id === b.id);
        const prima = x.descrizione && x.descrizione.it; const primaS = x.sicurezza && x.sicurezza.it;
        Object.assign(x, base, { flotta: Math.round(num(b.quantita)), fuoriServizio: Math.min(x.fuoriServizio || 0, Math.round(num(b.quantita))) });
        if (prima !== desc.it) x.descrizione = desc; if (primaS !== sic.it) x.sicurezza = sic;
        if (!(x.servizi || []).includes(svId)) x.servizi = (x.servizi || []).concat(svId);
        x.visibilita.pubblica = !!b.pubblica;
        if (b.pubblica && ['Bozza', 'Ritirato'].includes(x.visibilita.stato)) x.visibilita.stato = 'Pubblicato';
        titolo = 'Scheda del mezzo aggiornata · la pagina del circuito si aggiorna da sola';
      }
    });
    agisci(c, 'mezzi', 'catalogo.modifica', 'mezzo ' + b.nome.trim(), titolo);
    chiudiScheda(c);
  };
  const sez = (t, ...f) => h('fieldset', { class: 'pannello sc-sez' }, h('legend', { class: 'h-blk' }, t), ...f);
  const dis = !mod || null;
  return h('div', { class: 'colonna scheda-completa', 'data-scheda-completa': '' },
    h('button', { class: 'btn-testo', stile: 'align-self:flex-start', onClick: () => chiudiScheda(c) }, '← Mezzi e prezzi'),
    h('h2', { class: 'h-sez' }, b.nuovo ? 'Nuovo mezzo' : 'Scheda di ' + b.nome),
    h('p', { class: 'piccolo' }, 'Inserisci le informazioni una volta sola: KeiPaddock le usa nel gestionale e nella pagina pubblica del circuito, con la traduzione in inglese.'),
    st.errore ? h('p', { class: 'avviso', role: 'alert' }, st.errore) : null,
    sez('Che mezzo è',
      h('div', { class: 'filtri', role: 'group', 'aria-label': 'Categoria' }, ['Kart', 'Moto'].map(k => h('button', { type: 'button', class: 'filtro', 'aria-pressed': b.categoria === k ? 'true' : 'false', disabled: !b.nuovo || dis,
        onClick: () => { b.categoria = k; const t = sede.tipologie.find(x => x.categoria === k && !x.propri); b.tipologia = t ? t.id : 'nuova'; b.turno = 'nuovo'; c.ridisegna(); } }, k))),
      h('div', { class: 'griglia2' },
        campo('sc-tip', 'Tipologia', h('select', { id: 'sc-tip', disabled: dis, onChange: e => { b.tipologia = e.target.value; b.turno = 'nuovo'; c.ridisegna(); } },
          tipCat.map(t => h('option', { value: t.id, selected: t.id === b.tipologia ? true : null }, t.nome)), h('option', { value: 'nuova', selected: b.tipologia === 'nuova' ? true : null }, 'Nuova tipologia…')),
          'Regole del catalogo comune: compatibilità in pista ereditata dalla categoria; si cambia in Amministrazione › Catalogo completo.'),
        b.tipologia === 'nuova' ? campo('sc-ntip', 'Nome della nuova tipologia', inp(b, 'nuovaTip', 'sc-ntip', { disabled: dis })) : null,
        dalCatalogo(c, b, dis),
        campo('sc-nome', 'Nome commerciale', inp(b, 'nome', 'sc-nome', { disabled: dis })),
        campo('sc-marca', 'Marca', inp(b, 'marca', 'sc-marca', { disabled: dis })),
        campo('sc-mod', 'Modello', inp(b, 'modello', 'sc-mod', { disabled: dis }))),
      campo('sc-desc', 'Descrizione', txt(b, 'descrizione', 'sc-desc'))),
    sez('Foto e video',
      campo('sc-img', 'Fotografie', h('input', { id: 'sc-img', type: 'file', accept: 'image/*', multiple: true, disabled: dis, onChange: e => { b.immagini = b.immagini.concat([...e.target.files].map(f => ({ nome: f.name, url: URL.createObjectURL(f) }))); c.ridisegna(); } }),
        'Nella demo le foto restano solo su questo dispositivo.'),
      b.immagini.length ? h('div', { class: 'miniature' }, b.immagini.map((i, k) => h('div', { class: 'mini' }, h('img', { src: i.url, alt: i.nome }), mod ? h('button', { class: 'btn-testo', onClick: () => { b.immagini.splice(k, 1); c.ridisegna(); } }, 'Togli') : null))) : null,
      campo('sc-video', 'Video (indirizzo YouTube)', inp(b, 'video', 'sc-video', { type: 'url', placeholder: 'https://www.youtube.com/watch?v=…', disabled: dis }))),
    sez('Caratteristiche e requisiti',
      h('div', { class: 'griglia2' },
        campo('sc-mot', 'Motorizzazione', inp(b, 'motore', 'sc-mot', { placeholder: 'es. 4 tempi', disabled: dis })),
        campo('sc-cc', 'Cilindrata (cc)', inp(b, 'cilindrata', 'sc-cc', { type: 'number', min: '0', inputmode: 'numeric', disabled: dis })),
        campo('sc-cv', 'Potenza', inp(b, 'potenza', 'sc-cv', { placeholder: 'es. 9 cv', disabled: dis })),
        campo('sc-esp', 'Esperienza richiesta', h('select', { id: 'sc-esp', disabled: dis, onChange: e => { b.esperienza = e.target.value; } }, ESPERIENZA.map(x => h('option', { value: x, selected: x === b.esperienza ? true : null }, x)))),
        campo('sc-eta', 'Età minima (anni)', inp(b, 'eta', 'sc-eta', { type: 'number', min: '0', inputmode: 'numeric', disabled: dis })),
        campo('sc-alt', 'Altezza minima (cm)', inp(b, 'altezza', 'sc-alt', { type: 'number', min: '0', inputmode: 'numeric', disabled: dis }))),
      campo('sc-req', 'Requisiti di guida', txt(b, 'requisiti', 'sc-req')),
      campo('sc-sic', 'Condizioni di sicurezza', txt(b, 'sicurezza', 'sc-sic'))),
    sez('Quantità, turno e prezzo',
      h('div', { class: 'griglia2' },
        campo('sc-q', 'Quantità disponibile', inp(b, 'quantita', 'sc-q', { type: 'number', min: '0', inputmode: 'numeric', disabled: dis })),
        campo('sc-turno', 'Turno', h('select', { id: 'sc-turno', disabled: dis, onChange: e => { b.turno = e.target.value; const x = sede.servizi.find(s => s.id === b.turno); if (x) { const n = bozzaDa(sede, { ...sede.modelli[0], servizi: [x.id] }); Object.assign(b, { durata: n.durata, prezzo: n.prezzo, varianti: n.varianti, online: x.online }); } c.ridisegna(); } },
          h('option', { value: 'nuovo', selected: b.turno === 'nuovo' ? true : null }, 'Un turno suo, con durata e prezzo qui sotto'), svTip.map(s => h('option', { value: s.id, selected: s.id === b.turno ? true : null }, 'Turno esistente · ' + s.nome))),
          b.turno === 'nuovo' ? null : 'Durata e prezzo cambiano il turno esistente per tutti i mezzi collegati.'),
        campo('sc-dur', 'Durata del turno (minuti)', inp(b, 'durata', 'sc-dur', { type: 'number', min: '1', inputmode: 'numeric', disabled: (!prezzi && b.turno !== 'nuovo') || dis })),
        campo('sc-prezzo', 'Prezzo di un turno (€ a pilota, IVA inclusa)', inp(b, 'prezzo', 'sc-prezzo', { inputmode: 'decimal', placeholder: 'es. 25', disabled: (!prezzi && !b.nuovo) || dis }), 'Vuoto = prezzo da impostare, mai zero.')),
      h('div', { class: 'campo' }, h('span', { class: 'campo-l' }, 'Varianti commerciali (facoltative)'),
        b.varianti.map((v, i) => h('div', { class: 'mz-var' },
          h('input', { 'aria-label': 'Nome della variante', value: v.nome, placeholder: 'es. 2 turni', onInput: e => { v.nome = e.target.value; } }),
          h('input', { 'aria-label': 'Turni compresi', type: 'number', min: '1', value: String(v.turni), onInput: e => { v.turni = e.target.value; } }),
          h('input', { 'aria-label': 'Prezzo in euro', inputmode: 'decimal', value: v.prezzo, placeholder: 'Prezzo €', onInput: e => { v.prezzo = e.target.value; } }),
          h('button', { class: 'btn-testo', onClick: () => { b.varianti.splice(i, 1); c.ridisegna(); } }, 'Togli'))),
        mod ? h('button', { class: 'btn', stile: 'align-self:flex-start', onClick: () => { b.varianti.push({ nome: (b.varianti.length + 2) + ' turni', turni: b.varianti.length + 2, prezzo: '' }); c.ridisegna(); } }, '+ Variante') : null)),
    sez('Visibilità',
      h('label', { class: 'spunta' }, h('input', { type: 'checkbox', id: 'sc-pub', checked: b.pubblica ? true : null, disabled: dis, onChange: e => { b.pubblica = e.target.checked; } }), 'Nella pagina pubblica del circuito su KeiPaddock'),
      h('label', { class: 'spunta' }, h('input', { type: 'checkbox', id: 'sc-onl', checked: b.online ? true : null, disabled: dis, onChange: e => { b.online = e.target.checked; } }), 'Prenotabile online'),
      h('p', { class: 'piccolo' }, 'La prima pubblicazione passa dalla revisione umana di KeiPRO. Dopo l’approvazione il mezzo compare da solo nella pagina del circuito.')),
    mod ? h('div', { class: 'mz-az' }, h('button', { class: 'btn pieno grande', id: 'sc-salva', onClick: salva }, b.nuovo ? 'Inserisci il mezzo' : 'Salva la scheda'), h('button', { class: 'btn grande', onClick: () => chiudiScheda(c) }, 'Annulla')) : null);
}
function chiudiScheda(c) { st.bozza = null; st.errore = ''; if (c.id) c.vai('#/p/' + c.pid + '/mezzi'); else c.ridisegna(); }

export default {
  id: 'mezzi', titolo: 'Mezzi e prezzi', icona: ICONE.mezzi,
  render(c) {
    const d = c.dati;
    if (!d || !d.sede) return h('div', null, testata(c, 'mezzi', 'Mezzi e prezzi'), nessunDato(c));
    const sede = d.sede;
    const mod = puoPartner(c.ctx, 'catalogo.modifica'), prezzi = puoPartner(c.ctx, 'prezzi.varia');
    if (c.id === 'nuovo' && !st.bozza && puoPartner(c.ctx, 'catalogo.modifica')) { st.bozza = bozzaDa(sede, null); st.errore = ''; }
    if (st.bozza && (st.bozza.nuovo || sede.modelli.some(m => m.id === st.bozza.id))) return h('div', { class: 'colonna' }, testata(c, 'mezzi', 'Mezzi e prezzi', 'scheda completa'), schedaCompleta(c, sede, mod, prezzi));
    st.bozza = null;
    const mezzi = sede.modelli.filter(m => !m.archiviato);
    const turni = sede.servizi.filter(s => s.stato !== 'Archiviato');
    const attivaTurno = async (s, attiva) => {
      if (!attiva) {
        const prese = sede.prenotazioni.filter(b => b.servizio === s.id && b.data >= c.F.oggi() && M.VALIDE.concat(['In attesa']).includes(b.stato)).length;
        const r = await conferma({ titolo: 'Disattivare «' + s.nome + '»?', etichetta: 'Disattiva', azione: 'togliere il turno dalla vendita su tutti i canali', perimetro: sede.nome + ' · ' + s.nome,
          conseguenze: [prese ? 'le ' + prese + ' prenotazioni già prese restano valide' : 'non ci sono prenotazioni future', 'il turno resta nel catalogo con il suo storico: lo riattivi quando vuoi'], responsabilita: 'personale del circuito' });
        if (!r) return;
      }
      c.F.scriviSede(c.pid, x => { const v = x.servizi.find(y => y.id === s.id); if (attiva) { v.stato = v.statoPrima || (v.giaPubblicato ? 'Pubblicato' : 'Bozza'); } else { v.statoPrima = v.stato === 'Disattivato' ? v.statoPrima : v.stato; if (v.stato === 'Pubblicato') v.giaPubblicato = true; v.stato = 'Disattivato'; } });
      agisci(c, 'mezzi', 'catalogo.modifica', s.nome, attiva ? 'Turno riattivato' : 'Turno disattivato: non si vende più, le prenotazioni già prese restano'); c.ridisegna();
    };
    return h('div', { class: 'colonna mezzi-pagina' },
      testata(c, 'mezzi', 'Mezzi e prezzi', 'quantità, prezzi e durate', mod ? h('button', { class: 'btn pieno grande', id: 'mz-nuovo', onClick: () => { st.bozza = bozzaDa(sede, null); st.errore = ''; c.ridisegna(); } }, '+ Nuovo mezzo') : null),
      h('div', { class: 'mz-griglia' }, mezzi.map(m => schedaMezzo(c, sede, m, mod, prezzi))),
      h('section', { class: 'sez', 'aria-labelledby': 'tit-turni' }, h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk', id: 'tit-turni' }, 'Turni e listini'), h('span', { class: 'piccolo' }, String(turni.length))),
        turni.map(s => { const t = M.tipologia(sede, s.tipologia) || { nome: '—' }; const att = s.stato !== 'Disattivato';
          return h('div', { class: 'riga', 'data-turno-sv': s.id },
            h('div', { class: 'c' }, h('span', { class: 'tipo' }, t.nome + ' · ' + s.durata + ' min'), h('span', { class: 'tt' }, s.nome), h('span', { class: 'st' }, s.varianti.map(v => v.nome + ': ' + euroTesto(v.prezzo)).join(' · ')),
              h('span', { class: 'nota' }, s.stato === 'Pubblicato' ? (s.online ? 'In vendita in pista e online' : 'In vendita in pista, non online') : s.stato === 'Disattivato' ? 'Disattivato: non si vende' : s.stato)),
            mod ? h('button', { class: 'btn', onClick: () => attivaTurno(s, !att) }, att ? 'Disattiva' : 'Riattiva') : null); })),
      h('p', { class: 'piccolo' }, 'Catalogo completo, tipologie, servizi aggiuntivi e archivio: Amministrazione › Catalogo completo.'));
  },
};
