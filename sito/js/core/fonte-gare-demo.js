// KeiPaddock · Gare · fonte dimostrativa in memoria, caricata solo quando si apre la sezione Gare.
// Nel prodotto: keipaddock.ikerbs_gare, ikerbs_gara, ikerbs_iscrivi_gara (migrazione 20261201130000). Stesse regole: core/gare.js.
import * as GR from './gare.js';
import { puoPartner } from './permessi.js';
import { GARE_DEMO, CAMPIONATI_DEMO } from '../dati/gare-demo.js';
let X = null;
export const collega = (x) => { X = x; };
function gareStato() {
  if (!X.stato.gare) {
    const G = X.stato.gare = { elenco: GARE_DEMO.map(g => ({ ...X.copia(g), id: 'gara-' + g.slug })), iscrizioni: [], n: 0 };
    // iscritti dimostrativi (nomi inventati, licenze fittizie): servono al Manager per presenze, licenze e quote
    const CUP = ['Andrea Russo', 'Federica Bruno', 'Simone Caruso', 'Alessio Gallo', 'Matteo Amato', 'Valentina Leone', 'Noemi Catalano', 'Francesca Riggio', 'Marco Lombardo', 'Giorgio Sciortino', 'Elena Marino', 'Pietro La Rosa'];
    G.campionati = CAMPIONATI_DEMO.map(k => ({ ...X.copia(k), id: 'camp-' + k.slug }));
    G.avvisi = [];
    for (const g of G.elenco) for (let k = 1; k <= (g.occupatiDemo || 0); k++) {
      const n = String(k).padStart(2, '0'), sq = g.tipo === 'squadre', cup = !!g.campionato;
      // nei campionati gli stessi piloti (nomi inventati) corrono tutte le prove: la classifica li somma
      G.iscrizioni.push({ id: 'isc-' + g.slug + '-' + n, gara: g.id, pilota: cup ? 'demo-cup-' + n : 'demo-' + g.slug + '-' + n, codice: 'G-' + g.slug.slice(0, 2).toUpperCase() + 'D' + n,
        squadra: sq ? 'Squadra Demo ' + n : null, piloti: sq ? ['Pilota Demo ' + n + 'A', 'Pilota Demo ' + n + 'B'] : cup ? [CUP[k - 1]] : ['Pilota Demo ' + n],
        categoria: g.categorie && g.categorie.length ? g.categorie[k % g.categorie.length] : null, licenza: g.licenza_aci ? String(400000 + k * 37) : null,
        licenza_stato: g.licenza_aci ? (k % 3 ? 'da_verificare' : 'verificata') : 'non_richiesta', quota_cent: g.quota_cent, aliquota_iva: g.aliquota_iva, stato: 'iscritta', creata: X.oggi() + ' 08:00',
        codice_pilota: 'D' + g.slug.slice(0, 2).toUpperCase().replace(/[^A-Z]/g, 'X') + n + 'K', pagamento_stato: 'pagato', pagato_il: X.oggi() });
    }
    // risultati inventati delle prove già corse: posizione = permutazione deterministica dei 12 piloti
    for (const g of G.elenco.filter(x => x.risultatiDemo)) G.iscrizioni.filter(i => i.gara === g.id).forEach((i, idx) => { i.stato = 'presente'; i.posizione = ((5 * (idx + 1) + 3 * g.prova) % 12) + 1; });
    G.elenco.forEach(g => { delete g.occupatiDemo; delete g.risultatiDemo; g.versione = 1; });
  }
  return X.stato.gare;
}
const attiva = (i) => i.stato === 'iscritta' || i.stato === 'presente' || (i.stato === 'in_attesa' && i.scade > Date.now());
const occupati = (g) => gareStato().iscrizioni.filter(i => i.gara === g.id && attiva(i)).length;
function docGara(g, dettaglio) {
  const s = X.tutteSedi().find(x => x.id === g.sede);
  const d = { id: g.id, slug: g.slug, titolo: g.titolo, sottotitolo: g.sottotitolo || null, tipo: g.tipo, giorno: g.giorno, inizio: g.inizio, circuito: s.nome, circuito_slug: s.portale.slug,
    mezzo: g.mezzo, licenza_aci: g.licenza_aci, categorie: g.categorie || [], formula: g.formula || null, posti: g.posti, occupati: occupati(g), quota_cent: g.quota_cent, unita: g.unita,
    squadra_min: g.squadra_min || null, squadra_max: g.squadra_max || null, stato: null, in_evidenza: !!g.in_evidenza, immagine: g.immagine || null,
    campionato: g.campionato || null, prova: g.prova || null, formato: g.formato || 'libero', sws: g.sws || {}, aci: g.aci || {} };
  d.stato = GR.statoEffettivo({ ...g, ...d, stato: g.stato }, X.adesso());
  if (dettaglio) Object.assign(d, { descrizione: g.descrizione || null, programma: g.programma || [], regole: g.regole || [] });
  return X.copia(d);
}
const circuitoVisibile = (sedeId) => { const s = X.tutteSedi().find(x => x.id === sedeId); return !!(s && s.portale && s.portale.pubblicato && !X.sospesa(s)); };
const garaVisibile = (g) => { const s = X.tutteSedi().find(x => x.id === g.sede); return !!(s && s.portale && s.portale.pubblicato && !X.sospesa(s)) && ['in_arrivo', 'aperta', 'chiusa'].includes(g.stato) && g.giorno >= X.oggi(); };
export function gare() {
  return gareStato().elenco.filter(garaVisibile).map(g => docGara(g, false))
    .sort((a, b) => (b.in_evidenza - a.in_evidenza) || a.giorno.localeCompare(b.giorno) || a.titolo.localeCompare(b.titolo));
}
export function gara(slug) { const g = gareStato().elenco.find(x => x.slug === slug); return g && garaVisibile(g) ? docGara(g, true) : null; }
export function iscriviGara(slug, r) {
  const a = X.account(); if (!a) return { ok: false, motivo: 'Per iscriverti serve l’accesso con il tuo account' };
  if (profilo().congelato) return motivoCongelato();
  const G = gareStato(), g = G.elenco.find(x => x.slug === slug);
  if (!g || !garaVisibile(g)) return { ok: false, motivo: 'Gara non trovata' };
  const v = GR.verificaIscrizione({ ...g, occupati: occupati(g) }, r, { adesso: X.adesso(), giaIscritto: G.iscrizioni.some(i => i.gara === g.id && i.pilota === a.id && (i.stato === 'iscritta' || i.stato === 'presente')) });
  const attesa = G.iscrizioni.find(i => i.gara === g.id && i.pilota === a.id && i.stato === 'in_attesa' && i.scade > Date.now());
  if (attesa && v.ok) return { ok: true, id: attesa.id, codice: attesa.codice, codice_pilota: attesa.codice_pilota, paga_online: true, quota_cent: attesa.quota_cent, unita: g.unita, licenza_stato: attesa.licenza_stato, ripresa: true, gara: docGara(g, false) };
  if (!v.ok) return v;
  const codice = 'G-' + 'DEMO' + String(++G.n).padStart(2, '0');
  // il pagamento online conferma l'iscrizione: intanto il posto resta tenuto per pochi minuti
  const i = { id: 'isc-' + G.n, gara: g.id, pilota: a.id, codice, codice_pilota: 'KPDEMO', squadra: g.tipo === 'squadre' ? String(r.squadra).trim() : null, piloti: v.nomi, categoria: r.categoria || null,
    licenza: g.licenza_aci ? r.licenza : null, licenza_stato: g.licenza_aci ? 'da_verificare' : 'non_richiesta', quota_cent: g.quota_cent, aliquota_iva: g.aliquota_iva,
    stato: 'in_attesa', pagamento_stato: 'in_attesa', scade: Date.now() + 15 * 60000, creata: X.oggi() + ' ' + X.ora() };
  G.iscrizioni.push(i);
  return { ok: true, id: i.id, codice, codice_pilota: i.codice_pilota, paga_online: true, quota_cent: i.quota_cent, unita: g.unita, licenza_stato: i.licenza_stato, gara: docGara(g, false) };
}
export function mieIscrizioni() {
  const a = X.account(); if (!a) return [];
  const G = gareStato();
  return G.iscrizioni.filter(i => i.pilota === a.id && i.stato !== 'scaduta').map(i => { const g = G.elenco.find(x => x.id === i.gara);
    return X.copia({ id: i.id, codice: i.codice, stato: i.stato, squadra: i.squadra, piloti: i.piloti, categoria: i.categoria, licenza_stato: i.licenza_stato, quota_cent: i.quota_cent, saldata: !!i.saldata, pagamento_stato: i.pagamento_stato,
      gara: docGara(g, false), annullabile: GR.annullabile(g, i, X.adesso(), X.disdettaOre()) }); }).sort((x, y) => y.gara.giorno.localeCompare(x.gara.giorno));
}
export function annullaIscrizione(id) {
  const a = X.account(), G = gareStato(), i = G.iscrizioni.find(x => x.id === id);
  if (!a || !i || i.pilota !== a.id) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (i.stato === 'in_attesa') { i.stato = 'annullata_pilota'; i.pagamento_stato = 'scaduto'; return { ok: true, rimborso: false }; }
  if (i.stato !== 'iscritta') return { ok: false, motivo: 'Iscrizione non più annullabile' };
  const g = G.elenco.find(x => x.id === i.gara);
  if (!GR.annullabile(g, i, X.adesso(), X.disdettaOre())) return { ok: false, motivo: 'Da KeiPaddock si annulla fino a ' + X.disdettaOre() + ' ore prima della gara: contatta il Paddocker' };
  const pagata = i.pagamento_stato === 'pagato';
  i.stato = 'annullata_pilota'; if (pagata) i.pagamento_stato = 'da_rimborsare';
  return { ok: true, rimborso: pagata };
}

// ---------- profilo congelato (Salvo, 1/12/2026): assente a una gara finché la quota non è saldata; solo gare
const daSaldare = (uid) => gareStato().iscrizioni.filter(i => i.pilota === uid && i.stato === 'assente' && !i.saldata && i.pagamento_stato !== 'pagato').map(i => {
  const g = gareStato().elenco.find(x => x.id === i.gara), s = X.tutteSedi().find(x => x.id === g.sede);
  return { iscrizione: i.id, codice: i.codice, gara: g.titolo, giorno: g.giorno, circuito: s.nome, quota_cent: i.quota_cent }; });
export function profilo() { const a = X.account(); if (!a) return null; const d = daSaldare(a.id); return { congelato: d.length > 0, da_saldare: X.copia(d) }; }
export function motivoCongelato() {
  const p = profilo(), d = p.da_saldare[0];
  return { ok: false, congelato: true, da_saldare: p.da_saldare, motivo: 'Profilo sospeso: risulta da saldare la quota di ' + d.gara + ' al ' + d.circuito + '. Quando il circuito registra il pagamento, il profilo torna attivo.' };
}
/** Solo demo e prove: il circuito segna l'esito (nel prodotto: segna_iscrizione e segna_quota_saldata dal Manager). */
export function segnaDemo(id, campi) { const i = gareStato().iscrizioni.find(x => x.id === id); if (i) Object.assign(i, campi); return !!i; }

// ---------- KeiPaddock Manager · Gare (stesse regole di keipaddock.salva_gara, iscritti_gara, segna_iscrizione, segna_quota_saldata)
const sediDi = (pid) => X.tutteSedi().filter(s => s.partnerId === pid).map(s => s.id);
function contesto(sessione, pid, azione) {
  const ctx = X.ctx(sessione, pid); if (!ctx) throw new Error('negato');
  if (azione && !puoPartner(ctx, azione)) return null;
  return ctx;
}
const nascondiNomi = (ctx) => ctx.tipo === 'delega' && !(ctx.permessi || []).includes('dati_personali');
export function gareCircuito(sessione, pid) {
  contesto(sessione, pid);
  const sedi = sediDi(pid);
  return gareStato().elenco.filter(g => sedi.includes(g.sede)).map(g => ({ ...docGara(g, true), stato_salvato: g.stato, versione: g.versione, aliquota_iva: g.aliquota_iva ?? null }))
    .sort((a, b) => b.giorno.localeCompare(a.giorno));
}
export function iscrittiGara(sessione, pid, id) {
  const ctx = contesto(sessione, pid), g = gareStato().elenco.find(x => x.id === id);
  if (!g || !sediDi(pid).includes(g.sede)) return [];
  const nasc = nascondiNomi(ctx);
  return X.copia(gareStato().iscrizioni.filter(i => i.gara === id).map(i => ({ id: i.id, codice: i.codice, squadra: nasc ? null : i.squadra, piloti: nasc ? [] : i.piloti, categoria: i.categoria,
    licenza: nasc ? null : i.licenza, licenza_stato: i.licenza_stato, stato: i.stato, quota_cent: i.quota_cent, saldata: !!i.saldata, creata: i.creata,
    codice_pilota: i.codice_pilota || null, pagamento_stato: i.pagamento_stato || null, versato: !!i.versato, posizione: i.posizione || null, esito: i.esito || null, sws: i.sws || {}, aci: i.aci || {} }))).filter(i => i.stato !== 'scaduta');
}
const SLUG = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'gara';
/** Controlli dello schema (vincoli della tabella keipaddock.gare): stesso esito, mai un salvataggio a metà. */
function valida(g) {
  if (!g.titolo || g.titolo.trim().length < 3 || g.titolo.trim().length > 80) return 'Il titolo va da 3 a 80 caratteri';
  if (!['rental', 'agonistica', 'squadre'].includes(g.tipo)) return 'Scegli il tipo di gara';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g.giorno || '')) return 'Scegli il giorno';
  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(g.inizio || '')) return 'Ora di inizio non valida';
  if (g.posti != null && !(Number.isInteger(g.posti) && g.posti >= 1 && g.posti <= 500)) return 'I posti vanno da 1 a 500';
  if (g.quota_cent != null && !(Number.isInteger(g.quota_cent) && g.quota_cent > 0)) return 'La quota deve essere maggiore di zero';
  if (g.tipo === 'squadre' && !(g.squadra_min >= 2 && g.squadra_max <= 12 && g.squadra_min <= g.squadra_max)) return 'Piloti per squadra: minimo e massimo tra 2 e 12';
  if (g.tipo === 'agonistica' && !(g.licenza_aci && g.mezzo === 'proprio')) return 'Le gare agonistiche si corrono con il proprio kart e la licenza ACI Sport';
  if (g.stato === 'aperta' && g.quota_cent == null) return 'Per aprire le iscrizioni serve la quota';
  if (g.stato === 'aperta' && g.tipo === 'agonistica' && !(g.categorie || []).length) return 'Per aprire le iscrizioni di un’agonistica servono le categorie';
  return null;
}
/** Demo: la locandina resta in memoria nel browser (nessun caricamento vero). */
export function locandinaGara(sessione, pid, g, file) {
  const ctx = contesto(sessione, pid, 'catalogo.modifica'); if (!ctx) return { ok: false, motivo: 'Non autorizzato' };
  const x = gareStato().elenco.find(y => y.id === g.id); if (!x) return { ok: false, motivo: 'Gara non trovata' };
  x.immagine = file ? URL.createObjectURL(file) : null; return { ok: true };
}
export function salvaGara(sessione, pid, d) {
  if (!contesto(sessione, pid, 'catalogo.modifica')) return { ok: false, motivo: 'Permesso negato: serve il permesso del catalogo' };
  const G = gareStato(), sedi = sediDi(pid);
  let g = d.id ? G.elenco.find(x => x.id === d.id) : null;
  if (d.id && (!g || !sedi.includes(g.sede))) return { ok: false, motivo: 'Gara non trovata' };
  if (g && d.versione != null && d.versione !== g.versione) return { ok: false, conflitto: true, motivo: 'La gara è stata modificata da un altro utente: ricarica' };
  if (g && d.posti != null && d.posti < occupati(g)) return { ok: false, motivo: 'Ci sono già ' + occupati(g) + ' iscritti: i posti non possono scendere sotto' };
  const campi = ['titolo', 'sottotitolo', 'tipo', 'giorno', 'inizio', 'descrizione', 'formula', 'mezzo', 'licenza_aci', 'categorie', 'programma', 'regole', 'posti', 'quota_cent', 'aliquota_iva', 'squadra_min', 'squadra_max', 'stato', 'formato', 'sws', 'aci'];
  const nuovo = g ? { ...g } : { id: null, sede: sedi[0], slug: null, inizio: '09:00', categorie: [], programma: [], regole: [], stato: 'bozza', versione: 0, licenza_aci: false };
  for (const k of campi) if (k in d) nuovo[k] = d[k];
  if (!g) { if (['tipo', 'mezzo', 'licenza_aci'].some(k => k in d) === false) return { ok: false, motivo: 'Scegli il tipo di gara' }; }
  else for (const k of ['tipo', 'mezzo', 'licenza_aci', 'squadra_min', 'squadra_max']) nuovo[k] = g[k];   // fissati alla creazione (come nel database)
  nuovo.unita = nuovo.tipo === 'squadre' ? 'squadra' : 'pilota';
  if (d.sws !== undefined && (typeof d.sws !== 'object' || Array.isArray(d.sws) || d.sws === null)) return { ok: false, motivo: 'Dati SWS non validi' };
  if (d.aci !== undefined && (typeof d.aci !== 'object' || Array.isArray(d.aci) || d.aci === null)) return { ok: false, motivo: 'Dati ACI non validi' };
  if (!g && d.campionato_id) { const k = (G.campionati || []).find(x => x.id === d.campionato_id && sedi.includes(x.sede)); if (!k) return { ok: false, motivo: 'Campionato non trovato' }; nuovo.campionato = k.slug; nuovo.prova = d.prova; }
  if (nuovo.campionato && nuovo.tipo === 'squadre' && !['sws', 'aci'].includes(nuovo.formato)) return { ok: false, motivo: 'Le gare a squadre non entrano nei campionati' };
  const err = valida(nuovo); if (err) return { ok: false, motivo: 'Dati della gara non validi: ' + err };
  if (!g) {
    let slug = SLUG(nuovo.titolo + '-' + nuovo.giorno.slice(0, 4)), k = 2; const base = slug;
    while (G.elenco.some(x => x.slug === slug)) slug = base + '-' + k++;
    nuovo.slug = slug; nuovo.id = 'gara-' + slug; nuovo.versione = 1; G.elenco.push(nuovo); g = nuovo;
  } else {
    const vecchio = { giorno: g.giorno, inizio: g.inizio, stato: g.stato };
    Object.assign(g, nuovo); g.versione += 1;
    // avvisi agli iscritti (come il trigger keipaddock._gara_avvisi): nell'account subito, email «da inviare»
    const s0 = X.tutteSedi().find(x => x.id === g.sede);
    if (g.stato === 'annullata' && vecchio.stato !== 'annullata')
      G.iscrizioni.filter(i => i.gara === g.id && i.stato === 'iscritta' && i.pagamento_stato === 'pagato').forEach(i => G.avvisi.push({ id: 'avv-' + (G.avvisi.length + 1), pilota: i.pilota, tipo: 'gara_annullata', titolo: g.titolo + ': gara annullata',
        testo: s0.nome + ' ha annullato la gara del ' + vecchio.giorno.split('-').reverse().join('/') + '. La quota pagata ti viene rimborsata.', creato: X.oggi(), letto: false, email: 'da_inviare' }));
    else if (g.stato !== 'annullata' && (g.giorno !== vecchio.giorno || g.inizio !== vecchio.inizio))
      G.iscrizioni.filter(i => i.gara === g.id && i.stato === 'iscritta').forEach(i => G.avvisi.push({ id: 'avv-' + (G.avvisi.length + 1), pilota: i.pilota, tipo: 'gara_spostata', titolo: g.titolo + ': nuovo orario',
        testo: s0.nome + ' ha spostato la gara: ora è il ' + g.giorno.split('-').reverse().join('/') + ' alle ' + g.inizio + '. Se non puoi più esserci, puoi annullare fino a 2 ore prima e ti rimborsiamo.', creato: X.oggi(), letto: false, email: 'da_inviare' }));
  }
  if (g.stato === 'annullata') G.iscrizioni.filter(i => i.gara === g.id && (i.stato === 'iscritta' || i.stato === 'in_attesa')).forEach(i => {
    if (i.stato === 'in_attesa') { i.stato = 'scaduta'; i.pagamento_stato = 'scaduto'; } else { i.stato = 'annullata_circuito'; if (i.pagamento_stato === 'pagato') i.pagamento_stato = 'da_rimborsare'; } });
  return { ok: true, id: g.id, versione: g.versione, stato: g.stato };
}
export function segnaIscrizione(sessione, pid, id, stato, licenza) {
  if (!contesto(sessione, pid, 'prenotazione.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const G = gareStato(), i = G.iscrizioni.find(x => x.id === id), g = i && G.elenco.find(x => x.id === i.gara);
  if (!i || !sediDi(pid).includes(g.sede)) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (stato && (!['presente', 'assente'].includes(stato) || !['iscritta', 'presente', 'assente'].includes(i.stato))) return { ok: false, motivo: 'Esito non ammesso' };
  if (stato && X.oggi() < g.giorno) return { ok: false, motivo: 'La gara non è ancora iniziata' };
  if (licenza && (!['verificata', 'non_valida'].includes(licenza) || i.licenza_stato === 'non_richiesta')) return { ok: false, motivo: 'Verifica della licenza non ammessa' };
  if (stato) { if (stato === 'assente' && i.stato !== 'assente') i.assenteAl = X.adesso(); i.stato = stato; }
  if (licenza) i.licenza_stato = licenza;
  return { ok: true, stato: i.stato, licenza_stato: i.licenza_stato };
}
export function segnaQuotaSaldata(sessione, pid, id) {
  if (!contesto(sessione, pid, 'prenotazione.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const G = gareStato(), i = G.iscrizioni.find(x => x.id === id), g = i && G.elenco.find(x => x.id === i.gara);
  if (!i || !sediDi(pid).includes(g.sede)) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (i.stato !== 'assente' || i.pagamento_stato === 'pagato') return { ok: false, motivo: 'Solo per chi risulta assente con la quota non pagata' };
  if (i.saldata) return { ok: true, gia: true };
  i.saldata = true;
  return { ok: true };
}

/** Gare del mese per «Valore da KeiPaddock»: solo iscrizioni presenti, quota sul senza IVA (stessa formula di keipaddock.valore_ikerbs). */
export function valoreGare(sedeId, mese, R) {
  const G = gareStato(), pct = R.quotaGarePct;
  const pag = G.iscrizioni.filter(i => { const g = G.elenco.find(x => x.id === i.gara); return g.sede === sedeId && g.giorno.startsWith(mese) && i.pagamento_stato === 'pagato'; });
  const t = { pagati: pag.length, lordo_cent: 0, imponibile_cent: 0, quota_cent: 0, iva_cent: 0, netto_cent: 0, pct, anomalie: 0 };
  for (const i of pag) { const g = G.elenco.find(x => x.id === i.gara); const r = GR.rigaVersamento(i.quota_cent, i.aliquota_iva ?? g.aliquota_iva, pct, R.ivaQuotaPct);
    t.lordo_cent += r.lordoCent; t.imponibile_cent += r.imponibileCent; t.quota_cent += r.commissioneCent; t.iva_cent += r.ivaCent; t.netto_cent += r.nettoCent; }
  t.versamenti = versamentiCircuito(sedeId, R);
  return t;
}

/** QUOTA-GARE-01: iscrizioni da pagare in pista, per il conto del mese (come keipaddock._gare_in_pista). Quelle pagate online stanno nei versamenti. */
export function gareInPista(sedeId, mese) {
  const G = gareStato();
  return G.iscrizioni.filter(i => i.pagamento_stato === 'in_attesa' && !['in_attesa', 'scaduta'].includes(i.stato)).map(i => ({ i, g: G.elenco.find(x => x.id === i.gara) }))
    .filter(({ g }) => g.sede === sedeId && g.giorno.startsWith(mese))
    .map(({ i, g }) => ({ id: i.id, data: g.giorno, ora: g.inizio || '09:00', codice: i.codice_pilota || null, stato: i.stato, assenteAl: i.assenteAl ?? null, piloti: i.piloti.length, quotaCent: i.quota_cent ?? null, aliquota: i.aliquota_iva ?? null }));
}

/** Pagamento simulato in modalità test (nel prodotto: Stripe e keipaddock.ikerbs_gara_pagata dal server). Nessun addebito. */
export function pagaIscrizioneTest(id) {
  const a = X.account(), G = gareStato(), i = G.iscrizioni.find(x => x.id === id);
  if (!a || !i || i.pilota !== a.id) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (i.pagamento_stato === 'pagato') return { ok: true, gia: true };
  const g = G.elenco.find(x => x.id === i.gara);
  const altri = G.iscrizioni.filter(x => x.gara === g.id && x !== i && attiva(x)).length;
  if (i.stato === 'in_attesa' && (i.scade > Date.now() || g.posti == null || altri < g.posti)) { i.stato = 'iscritta'; i.pagamento_stato = 'pagato'; i.pagato_il = X.oggi(); return { ok: true }; }
  i.stato = 'scaduta'; i.pagamento_stato = 'da_rimborsare';
  return { ok: false, rimborso: true, motivo: 'Posto non più disponibile: il pagamento sarà rimborsato' };
}
/** Versamenti alla pista (nel prodotto keipaddock.versamenti_circuito): da versare, cadenza, scadenza entro il giorno della gara. */
export function versamentiCircuito(sedeId, R) {
  const G = gareStato();
  const pagate = G.iscrizioni.filter(i => { const g = G.elenco.find(x => x.id === i.gara); return g.sede === sedeId && i.pagamento_stato === 'pagato' && !i.versamento && !i.versato; });
  const righe = pagate.map(i => { const g = G.elenco.find(x => x.id === i.gara); return { ...GR.rigaVersamento(i.quota_cent, i.aliquota_iva ?? g.aliquota_iva, R.quotaGarePct, R.ivaQuotaPct), giorno: g.giorno }; });
  const scade = righe.length ? righe.map(r => r.giorno).sort()[0] : null;
  return { frequenza: (G.frequenze || {})[sedeId] || 'bisettimanale', prossima: scade, daVersareCent: righe.reduce((n, r) => n + r.nettoCent, 0), piloti: righe.length };
}

// ---------- KeiPaddock · Direzione: versamenti alle piste e rimborsi (stesse regole di keipaddock.prepara_versamento, segna_versato, segna_rimborso)
const sedeDiGara = (i) => gareStato().elenco.find(x => x.id === i.gara);
const ALFA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function versamentiDirezione(R) {
  const G = gareStato(); G.versamenti = G.versamenti || [];
  const sedi = [...new Set(G.elenco.map(g => g.sede))];
  const circuiti = sedi.map(id => { const s = X.tutteSedi().find(x => x.id === id); return { sede: id, circuito: s.nome, ...versamentiCircuito(id, R),
    versamenti: X.copia(G.versamenti.filter(v => v.sede === id)).reverse() }; });
  const rimborsi = G.iscrizioni.filter(i => i.pagamento_stato === 'da_rimborsare').map(i => { const g = sedeDiGara(i); const s = X.tutteSedi().find(x => x.id === g.sede);
    return { id: i.id, codice: i.codice, codice_pilota: i.codice_pilota, pilota: i.piloti[0], gara: g.titolo, circuito: s.nome, quota_cent: i.quota_cent, versata: !!i.versamento }; });
  return { circuiti, rimborsi };
}
export function impostaFrequenza(sedeId, frequenza) {
  if (!['settimanale', 'bisettimanale', 'mensile'].includes(frequenza)) return { ok: false, motivo: 'Cadenza non valida' };
  const G = gareStato(); G.frequenze = G.frequenze || {}; G.frequenze[sedeId] = frequenza; return { ok: true };
}
export function preparaVersamento(sedeId, R) {
  const G = gareStato(); G.versamenti = G.versamenti || [];
  const delCircuito = (i) => sedeDiGara(i).sede === sedeId;
  const pagate = G.iscrizioni.filter(i => delCircuito(i) && i.pagamento_stato === 'pagato' && !i.versamento);
  const daCompensare = G.iscrizioni.filter(i => delCircuito(i) && i.versamento && ['da_rimborsare', 'rimborsato'].includes(i.pagamento_stato) && !i.compensata);
  if (!pagate.length && !daCompensare.length) return { ok: false, motivo: 'Nessuna quota da versare' };
  const riga = (i) => { const g = sedeDiGara(i); return { iscrizione: i.codice, codice_pilota: i.codice_pilota, pilota: i.piloti[0], squadra: i.squadra, gara: g.titolo, giorno: g.giorno,
    ...GR.rigaVersamento(i.quota_cent, i.aliquota_iva ?? g.aliquota_iva, R.quotaGarePct, R.ivaQuotaPct) }; };
  const righe = pagate.map(riga), comp = daCompensare.reduce((n, i) => n + riga(i).nettoCent, 0);
  const somma = (k) => righe.reduce((n, r) => n + r[k], 0);
  let codice; do { codice = 'V-' + X.oggi().replace(/-/g, '') + '-' + Array.from({ length: 4 }, () => ALFA[Math.floor(Math.random() * ALFA.length)]).join(''); } while (G.versamenti.some(v => v.codice === codice));
  const s = X.tutteSedi().find(x => x.id === sedeId), breve = s.nome.split(' · ')[0];
  const codici = [...new Set(righe.map(r => r.codice_pilota))].join(' ');
  let causale = 'KeiPaddock gare ' + breve + ' ' + codice + ' ' + righe.length + ' piloti paganti: ' + codici;
  if (causale.length > 140) causale = ('KeiPaddock gare ' + breve + ' ' + codice + ' ' + righe.length + ' piloti paganti, codici in distinta: ' + codici).slice(0, 137) + '...';
  const v = { id: 'vers-' + (G.versamenti.length + 1), sede: sedeId, codice, creato: X.oggi(), n_piloti: righe.length, lordo_cent: somma('lordoCent'), imponibile_cent: somma('imponibileCent'),
    commissione_cent: somma('commissioneCent'), iva_cent: somma('ivaCent'), compensazioni_cent: comp, netto_cent: somma('nettoCent') - comp, causale, righe,
    scade: righe.map(r => r.giorno).sort()[0] || X.oggi(), stato: 'da_versare', versato_il: null, riferimento: null };
  G.versamenti.push(v);
  pagate.forEach(i => { i.versamento = v.id; }); daCompensare.forEach(i => { i.compensata = v.id; });
  return { ok: true, id: v.id, codice, netto_cent: v.netto_cent, causale };
}
export function segnaVersato(id, rif) {
  const G = gareStato(), v = (G.versamenti || []).find(x => x.id === id);
  if (!v || v.stato !== 'da_versare') return { ok: false, motivo: 'Versamento non trovato o già versato' };
  if (String(rif || '').trim().length < 4) return { ok: false, motivo: 'Serve il riferimento del bonifico' };
  v.stato = 'versato'; v.versato_il = X.oggi(); v.riferimento = String(rif).trim();
  G.iscrizioni.filter(i => i.versamento === v.id).forEach(i => { i.versato = true; });
  return { ok: true };
}
export function segnaRimborso(id, rif) {
  const i = gareStato().iscrizioni.find(x => x.id === id);
  if (!i || i.pagamento_stato !== 'da_rimborsare') return { ok: false, motivo: 'Nessun rimborso da registrare' };
  i.pagamento_stato = 'rimborsato'; i.rimborso_rif = rif || null; return { ok: true };
}

// ---------- avvisi del pilota
export function mieiAvvisi() { const a = X.account(); return a ? X.copia((gareStato().avvisi || []).filter(v => v.pilota === a.id)).reverse() : []; }
export function avvisoLetto(id) { const a = X.account(), v = (gareStato().avvisi || []).find(x => x.id === id && a && x.pilota === a.id); if (v) v.letto = true; return { ok: !!v }; }

// ---------- campionati (stesse regole di keipaddock.ikerbs_campionato)
function docCampionato(k, R) {
  const G = gareStato(), s = X.tutteSedi().find(x => x.id === k.sede);
  const prove = G.elenco.filter(g => g.campionato === k.slug && g.stato !== 'bozza').sort((a, b) => a.prova - b.prova);
  const risultati = G.iscrizioni.filter(i => i.stato === 'presente' && i.posizione && prove.some(g => g.id === i.gara))
    .map(i => ({ pilota: i.pilota, nome: i.piloti[0], prova: prove.find(g => g.id === i.gara).prova, posizione: i.posizione }));
  return { slug: k.slug, titolo: k.titolo, stagione: k.stagione, descrizione: k.descrizione, punti: k.punti, scarti: k.scarti, stato: k.stato, formato: k.formato || 'libero', sws: k.sws || {}, aci: k.aci || {}, circuito: s.nome, circuito_slug: s.portale.slug,
    prove: prove.map(g => ({ ...docGara(g, false), svolta: G.iscrizioni.some(i => i.gara === g.id && i.posizione) })), classifica: GR.classificaCampionato(risultati, k.punti, k.scarti) };
}
export function campionati() { return (gareStato().campionati || []).filter(k => ['pubblicato', 'concluso'].includes(k.stato) && circuitoVisibile(k.sede)).map(k => { const d = docCampionato(k); return { slug: d.slug, titolo: d.titolo, stagione: d.stagione, circuito: d.circuito, prove: d.prove.length, svolte: d.prove.filter(p => p.svolta).length }; }); }
export function campionato(slug) { const k = (gareStato().campionati || []).find(x => x.slug === slug && ['pubblicato', 'concluso'].includes(x.stato) && circuitoVisibile(x.sede)); return k ? X.copia(docCampionato(k)) : null; }
export function campionatiCircuito(sessione, pid) { contesto(sessione, pid); const sedi = sediDi(pid); return X.copia((gareStato().campionati || []).filter(k => sedi.includes(k.sede)).map(k => ({ id: k.id, ...docCampionato(k), storia: k.storia || [] }))); }
/** Crea o modifica un campionato (stesse regole di keipaddock.salva_campionato): l'organizzatore decide e cambia i punti; ogni cambio resta nello storico. */
export function salvaCampionato(sessione, pid, d) {
  if (!contesto(sessione, pid, 'catalogo.modifica')) return { ok: false, motivo: 'Permesso negato: serve il permesso del catalogo' };
  const G = gareStato(), sedi = sediDi(pid);
  const punti = d.punti === undefined ? undefined : (Array.isArray(d.punti) ? d.punti.map(x => (String(x).trim() === '' ? NaN : Number(x))) : []);
  if (punti !== undefined) { const m = GR.verificaPunti(punti); if (m) return { ok: false, motivo: m }; }
  if (d.scarti !== undefined && !(Number.isInteger(d.scarti) && d.scarti >= 0 && d.scarti <= 5)) return { ok: false, motivo: 'Si possono scartare da 0 a 5 risultati' };
  const traccia = (k, prima) => { if (!prima || String(prima.punti) !== String(k.punti) || prima.scarti !== k.scarti)
    (k.storia = k.storia || []).unshift({ quando: X.oggi(), punti_prima: prima ? prima.punti : null, punti_dopo: [...k.punti], scarti_prima: prima ? prima.scarti : null, scarti_dopo: k.scarti }); };
  if (d.id) {
    const k = G.campionati.find(x => x.id === d.id && sedi.includes(x.sede));
    if (!k) return { ok: false, motivo: 'Campionato non trovato' };
    if (k.stato === 'concluso' && (punti !== undefined || d.scarti !== undefined)) return { ok: false, motivo: 'Campionato concluso: il punteggio non si cambia più' };
    if (d.titolo !== undefined && String(d.titolo).trim().length < 3) return { ok: false, motivo: 'Dati del campionato non validi' };
    const prima = { punti: [...k.punti], scarti: k.scarti };
    if (d.titolo !== undefined) k.titolo = String(d.titolo).trim();
    if (d.descrizione !== undefined) k.descrizione = d.descrizione;   // CAMP-ANNUNCIA-01
    if (punti !== undefined) k.punti = punti;
    if (d.scarti !== undefined) k.scarti = d.scarti;
    if (d.stato) k.stato = d.stato;
    if (d.formato) k.formato = d.formato; if (d.sws) k.sws = d.sws; if (d.aci) k.aci = d.aci;
    traccia(k, prima); return { ok: true, id: k.id };
  }
  if (!d.titolo || d.titolo.trim().length < 3) return { ok: false, motivo: 'Dati del campionato non validi: il titolo va da 3 a 80 caratteri' };
  const slug = SLUG(d.titolo); if (G.campionati.some(k => k.slug === slug)) return { ok: false, motivo: 'Indirizzo già usato' };
  const k = { id: 'camp-' + slug, slug, sede: sedi[0], titolo: d.titolo.trim(), stagione: d.stagione, descrizione: d.descrizione || null, punti: punti || [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
    scarti: d.scarti || 0, stato: d.stato || 'pubblicato', storia: [], formato: d.formato || 'libero', sws: d.sws || {}, aci: d.aci || {} };
  traccia(k, null); G.campionati.push(k); return { ok: true, id: k.id };
}
export function assegnaProva(sessione, pid, garaId, campId, prova) {
  if (!contesto(sessione, pid, 'catalogo.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const G = gareStato(), g = G.elenco.find(x => x.id === garaId), k = G.campionati.find(x => x.id === campId);
  if (!g || !k || g.sede !== k.sede) return { ok: false, motivo: 'Gara o campionato non trovati' };
  if (g.tipo === 'squadre' && !['sws', 'aci'].includes(g.formato)) return { ok: false, motivo: 'Le gare a squadre non entrano nei campionati' };
  if (G.elenco.some(x => x !== g && x.campionato === k.slug && x.prova === prova)) return { ok: false, motivo: 'C’è già una prova con questo numero' };
  g.campionato = k.slug; g.prova = prova; return { ok: true };
}
export function segnaPosizione(sessione, pid, id, posizione) {
  if (!contesto(sessione, pid, 'prenotazione.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const G = gareStato(), i = G.iscrizioni.find(x => x.id === id), g = i && G.elenco.find(x => x.id === i.gara);
  if (!i || !sediDi(pid).includes(g.sede)) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (i.stato !== 'presente') return { ok: false, motivo: 'La posizione si registra solo per i presenti' };
  if (!(Number.isInteger(posizione) && posizione >= 1 && posizione <= 500)) return { ok: false, motivo: 'Posizione non valida' };
  if (G.iscrizioni.some(x => x !== i && x.gara === i.gara && x.posizione === posizione)) return { ok: false, motivo: 'La posizione ' + posizione + ' è già assegnata' };
  i.posizione = posizione; return { ok: true };
}

// ---------- KPD-SWS-01 (stesse regole di keipaddock.crea_campionato_sws e segna_esito_gara, migrazione 20261211090000)
/** Campionato in Formato SWS con tutte le tappe: o tutto o niente. */
export function creaCampionatoSws(sessione, pid, d) { return creaCampionatoFormato(sessione, pid, 'sws', d); }
/** KPD-ACI-01: come keipaddock.crea_campionato_formato (sws o aci). */
export function creaCampionatoFormato(sessione, pid, formato, d) {
  if (!['sws', 'aci'].includes(formato)) return { ok: false, motivo: 'Formato non ammesso' };
  if (!contesto(sessione, pid, 'catalogo.modifica')) return { ok: false, motivo: 'Permesso negato: serve il permesso del catalogo' };
  const tappe = Array.isArray(d.tappe) ? d.tappe : [];
  if (tappe.length < 1 || tappe.length > 20) return { ok: false, motivo: 'Le tappe vanno da 1 a 20' };
  const G = gareStato(), copia = X.copia({ elenco: G.elenco, campionati: G.campionati });
  const r = salvaCampionato(sessione, pid, { ...d.campionato, formato });
  if (!r.ok) return r;
  for (let n = 0; n < tappe.length; n++) {
    const e = salvaGara(sessione, pid, { ...tappe[n], formato, campionato_id: r.id, prova: n + 1 });
    if (!e.ok) { G.elenco = copia.elenco; G.campionati = copia.campionati; return { ok: false, motivo: 'Tappa ' + (n + 1) + ': ' + e.motivo }; }
  }
  return { ok: true, id: r.id, tappe: tappe.length };
}
export function segnaEsitoGara(sessione, pid, id, esito, sws) {
  if (!contesto(sessione, pid, 'prenotazione.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const G = gareStato(), i = G.iscrizioni.find(x => x.id === id), g = i && G.elenco.find(x => x.id === i.gara);
  if (!i || !sediDi(pid).includes(g.sede)) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (esito && !['classificato', 'dnf', 'dsq'].includes(esito)) return { ok: false, motivo: 'Esito non ammesso' };
  if (['dnf', 'dsq'].includes(esito) && i.stato !== 'presente') return { ok: false, motivo: 'DNF e DSQ si segnano solo per i presenti' };
  if (esito) { i.esito = esito; if (esito !== 'classificato') i.posizione = null; }
  if (sws) i.sws = { ...(i.sws || {}), ...sws };
  return { ok: true };
}
/** Solo demo e prove: iscritti presenti con posizione in una gara (per i risultati SWS e le esportazioni). */
export function iscrittiProvaDemo(garaId, elenco) {
  const G = gareStato();
  elenco.forEach((x, n) => G.iscrizioni.push({ id: 'isc-prova-' + garaId + '-' + n, gara: garaId, codice: 'KPG-P' + String(n + 1).padStart(3, '0'), pilota: 'demo-' + n, piloti: x.piloti, squadra: x.squadra || null,
    licenza: null, licenza_stato: 'non_richiesta', stato: 'presente', quota_cent: 3500, pagamento_stato: 'pagato', creata: X.oggi(), posizione: x.posizione || null, esito: x.esito || null, sws: x.sws || {}, aci: x.aci || {}, categoria: x.categoria || null }));
  return true;
}
/** KPD-ACI-01: come keipaddock.segna_aci_gara: numero, qualifica, manche, Prefinale, Finale, giri; solo presenti e gare in formato ACI. */
export function segnaAciGara(sessione, pid, id, aci) {
  if (!contesto(sessione, pid, 'prenotazione.modifica')) return { ok: false, motivo: 'Permesso negato' };
  const G = gareStato(), i = G.iscrizioni.find(x => x.id === id), g = i && G.elenco.find(x => x.id === i.gara);
  if (!i || !sediDi(pid).includes(g.sede)) return { ok: false, motivo: 'Iscrizione non trovata' };
  if (!aci || typeof aci !== 'object' || Array.isArray(aci)) return { ok: false, motivo: 'Dati ACI non validi' };
  if (g.formato !== 'aci') return { ok: false, motivo: 'La gara non è in formato ACI' };
  if (i.stato !== 'presente') return { ok: false, motivo: 'I risultati si segnano solo per i presenti' };
  i.aci = { ...(i.aci || {}), ...aci }; return { ok: true };
}

// ISCRITTI-CAMP-01: stesse regole di keipaddock.iscritti_campionato e nuove_iscrizioni (demo: il numero di gara non c'è, resta null)
export function iscrittiCampionato(sessione, pid, kid) {
  const nasc = nascondiNomi(contesto(sessione, pid)); const sedi = sediDi(pid), G = gareStato();
  const k = (G.campionati || []).find(x => x.id === kid && sedi.includes(x.sede)); if (!k) return null;
  const tappe = G.elenco.filter(g => g.campionato === k.slug), per = new Map();
  for (const i of G.iscrizioni.filter(i => i.stato !== 'scaduta' && tappe.some(g => g.id === i.gara))) {
    const t = tappe.find(g => g.id === i.gara), chi = i.pilota || i.codice;
    if (!per.has(chi)) per.set(chi, { numero: i.numero ?? null, nome: nasc ? null : (i.piloti[0] || '') + (i.squadra ? ' · ' + i.squadra : ''), categoria: i.categoria || null, nel_campionato: false, dal: i.creata, tappe: [] });
    const r = per.get(chi); r.tappe.push({ prova: t.prova || null, giorno: t.giorno, stato: i.stato }); if (i.creata < r.dal) r.dal = i.creata;
  }
  return X.copia([...per.values()].map(r => ({ ...r, tappe: r.tappe.sort((a, b) => (a.prova || 99) - (b.prova || 99) || a.giorno.localeCompare(b.giorno)) }))
    .sort((a, b) => (a.numero ?? 1e4) - (b.numero ?? 1e4) || (a.nome || '').localeCompare(b.nome || '')));
}
let vistoDemo = {};
export function nuoveIscrizioni(sessione, pid) {
  const nasc = nascondiNomi(contesto(sessione, pid)); const sedi = sediDi(pid), G = gareStato(), dal = vistoDemo[pid] || '';
  return X.copia(G.iscrizioni.filter(i => i.stato !== 'scaduta' && (i.creata || '') > dal).map(i => ({ i, g: G.elenco.find(x => x.id === i.gara) })).filter(x => x.g && sedi.includes(x.g.sede))
    .sort((a, b) => (b.i.creata || '').localeCompare(a.i.creata || '')).slice(0, 50)
    .map(({ i, g }) => ({ quando: i.creata, gara: g.id, titolo: g.titolo, giorno: g.giorno, nome: nasc ? null : (i.squadra ? i.squadra + ' · ' : '') + (i.piloti[0] || ''), categoria: i.categoria || null, stato: i.stato })));
}
export function segnaIscrizioniViste(sessione, pid) { contesto(sessione, pid); vistoDemo[pid] = X.oggi() + ' ' + X.ora(); return { ok: true }; }
