// CONTRATTI-PRO-01 (Salvo, 13/12/2026) · «Contratto Professionista KeiPaddock».
// Come i contratti Paddocker: questionario → PDF, regole uguali per tutti dettate dalla piattaforma («come Apple»).
// Il questionario dà solo l'anagrafica e le scelte (ruoli, piste, piano, decorrenza, maggiore età); prezzi e clausole stanno
// qui e non si cambiano dal questionario. Durata, rinnovo, recesso, privacy e foro restano segnaposto evidenziati
// «[DA VALIDARE – Direzione/legale]»: nessuna condizione inventata. Il PDF (A4) si disegna con core/contratto-pdf.js.
// I controlli di formato (P.IVA, codice fiscale, email, telefono) e i formati sono quelli dei contratti Paddocker.
import { partitaIvaValida, codiceFiscaleValido, emailValida, telefonoValido, euro, dataIt } from './contratto-paddocker.js';

export { euro, dataIt };

export const RUOLI = [['coach', 'Coach'], ['meccanico', 'Meccanico'], ['telemetrista', 'Telemetrista'], ['preparatore', 'Preparatore']];

/** LISTINI-01: listino versionato (keipaddock.listini, tipo «professionista»), modificabile dalla Direzione in Listini.
 *  Questi sono i valori di partenza (Salvo, 12/12/2026), uguali alla versione 1 del database. Importi + IVA, anticipati. */
export const LISTINO_BASE = () => ({ mensile: 29, annuale: 290, lancio: 246.5, lancio_max: 10, iva: 22 });
export const VOCI_LISTINO = [['mensile', 'Piano mensile', '€ + IVA al mese'], ['annuale', 'Piano annuale', '€ + IVA all\'anno'],
  ['lancio', 'Annuale di lancio', '€ + IVA all\'anno'], ['lancio_max', 'Contratti di lancio disponibili', 'contratti firmati'], ['iva', 'Aliquota IVA', '%']];
const NOMI = { mensile: ['Mensile', 'mese'], annuale: ['Annuale', 'anno'], lancio: ['Annuale lancio', 'anno'] };
/** Piani con i prezzi del listino L. */
export const pianiDi = (L = LISTINO_BASE()) => Object.keys(NOMI).map(id => ({ id, nome: NOMI[id][0], importo: Number(L[id]), periodo: NOMI[id][1] }));
export const PIANI = pianiDi();
/** Il piano lancio vale per i primi N contratti lancio firmati (N = lancio_max del listino). */
export const LANCIO_MAX = LISTINO_BASE().lancio_max;
export const IVA = LISTINO_BASE().iva;
export const DA_VALIDARE = '[DA VALIDARE – Direzione/legale]';

export const CAMPI = [
  ['nome', 'Ragione sociale o nome e cognome'], ['codice_fiscale', 'Partita IVA o codice fiscale'], ['indirizzo', 'Indirizzo'],
  ['contatto', 'PEC o email'], ['telefono', 'Telefono'],
];

const solo = (s) => String(s || '').replace(/\s+/g, '').toUpperCase();
const dataValida = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v + 'T12:00:00Z'));
export const nomePiano = (id) => (NOMI[id] || [id])[0];
export const nomeRuolo = (id) => (RUOLI.find(r => r[0] === id) || [])[1] || id;
export const codiceContratto = (anno, n) => 'KP-PRO-' + anno + '-' + String(n).padStart(3, '0');
export const lancioAperto = (firmati, L = LISTINO_BASE()) => Number(firmati) < Number(L.lancio_max);
export const STATI = { Bozza: 'Bozza', Approvato: 'Approvato da Salvo', 'Per la firma': 'Per la firma' };

// ───────── CONTRATTI-ALLINEATI-01: «Condizioni del testo» versionate (keipaddock.contratti_pro_condizioni), come il Contratto Paddocker.
// Null = ancora da validare: nel PDF resta il segnaposto e il contratto non si approva.
export const PUNTI = [[1, 'Artt. 5–8 (durata, rinnovo, recesso, dati personali e foro) validati con il legale', 'Salvo · legale']];
export const condizioniBase = () => ({ durata_mesi: null, rinnovo_mesi: null, recesso_giorni: null, foro: null, privacy: null, punti: PUNTI.map(([n]) => ({ n, chiuso: false })) });
const vuoto = (v) => v === null || v === undefined || String(v).trim() === '';
export function mancanti(c) {
  const out = [];
  if (!c) return [{ dove: 'Condizioni', cosa: 'non lette' }];
  if (vuoto(c.durata_mesi)) out.push({ dove: 'Art. 5.1', cosa: 'Durata iniziale' });
  if (vuoto(c.rinnovo_mesi)) out.push({ dove: 'Art. 5.2', cosa: 'Durata del rinnovo' });
  if (vuoto(c.recesso_giorni)) out.push({ dove: 'Art. 6.1', cosa: 'Preavviso di recesso' });
  if (vuoto(c.privacy)) out.push({ dove: 'Art. 7', cosa: 'Testo sul trattamento dei dati personali (dal legale)' });
  if (vuoto(c.foro)) out.push({ dove: 'Art. 8.2', cosa: 'Foro competente' });
  (c.punti || []).filter(x => !x.chiuso).forEach(x => out.push({ dove: 'Punto ' + x.n, cosa: (PUNTI.find(p => p[0] === x.n) || [])[1] || '' }));
  return out;
}
export const condizioniComplete = (c) => mancanti(c).length === 0;
/** Si approva solo con le condizioni del testo complete (stesso controllo di keipaddock.contratto_pro_stato). */
export const approvabile = (k) => !!k && condizioniComplete(k.condizioni);
const cent = (v) => Math.round(v * 100) / 100;
/** PRO-SCONTO-01: prezzo scontato, arrotondato al centesimo. */
export const scontato = (importo, sconto) => Math.round(importo * (100 - (sconto || 0))) / 100;
export const pct = (v) => String(v).replace('.', ',') + '%';
/** Descrizione dello sconto di un contratto (vuota senza sconto). */
export const testoSconto = (d) => (d && d.sconto > 0 ? 'sconto del ' + pct(d.sconto) + ' ' + (d.sconto_mesi ? 'per i primi ' + d.sconto_mesi + (d.sconto_mesi === 1 ? ' mese' : ' mesi') : 'per tutta la durata del Contratto') : '');
export const riepilogo = (piano, L = LISTINO_BASE()) => { const p = pianiDi(L).find(x => x.id === piano); if (!p) return null;
  const iva = cent(p.importo * Number(L.iva) / 100); return { ...p, aliquota: Number(L.iva), iva, totale: cent(p.importo + iva) }; };

/**
 * Controllo del questionario. `piste` = id delle piste affiliate scegliibili; `lancioFirmati` = contratti lancio già firmati.
 * Restituisce { ok, errori: {campo: messaggio}, dati: normalizzati }.
 */
export function controlla(q, { piste = [], lancioFirmati = 0, listino = LISTINO_BASE() } = {}) {
  const e = {}, d = {};
  const t = (k) => String((q && q[k]) || '').trim().replace(/\s+/g, ' ');
  CAMPI.forEach(([k, et]) => { d[k] = t(k); if (!d[k]) e[k] = 'Scrivi ' + et.charAt(0).toLowerCase() + et.slice(1); });
  ['nome', 'indirizzo'].forEach(k => { if (d[k].length > 160) e[k] = 'Al massimo 160 caratteri'; });
  d.codice_fiscale = solo(d.codice_fiscale).replace(/^IT(?=\d{11}$)/, '');
  if (d.codice_fiscale && !(partitaIvaValida(d.codice_fiscale) || codiceFiscaleValido(d.codice_fiscale))) e.codice_fiscale = 'Partita IVA (11 cifre) o codice fiscale (16 caratteri) non valido';
  d.contatto = d.contatto.toLowerCase();
  if (d.contatto && !emailValida(d.contatto)) e.contatto = 'Indirizzo PEC o email non valido';
  if (d.telefono && !telefonoValido(d.telefono)) e.telefono = 'Telefono non valido';
  d.ruoli = RUOLI.map(r => r[0]).filter(r => (q && q.ruoli || []).includes(r));
  if (!d.ruoli.length) e.ruoli = 'Scegli almeno un ruolo';
  const ammesse = new Set(piste.map(String));
  d.piste = [...new Set((q && q.piste || []).map(String))].filter(p => ammesse.has(p));
  if (!d.piste.length) e.piste = 'Scegli almeno una pista';
  d.piano = String((q && q.piano) || '');
  if (!NOMI[d.piano]) e.piano = 'Scegli il piano';
  else if (d.piano === 'lancio' && !lancioAperto(lancioFirmati, listino)) e.piano = 'Piano lancio esaurito: già ' + listino.lancio_max + ' contratti lancio approvati';
  // PREZZI-SARTORIALI-01 (Salvo 14/12): prezzo di questo professionista; vuoto = quello del listino
  const pz = q && q.prezzo !== undefined && q.prezzo !== null && String(q.prezzo).trim() !== '' ? Number(String(q.prezzo).replace(',', '.')) : null;
  d.prezzo = pz;
  if (pz !== null && (!(pz > 0 && pz <= 100000) || Math.abs(pz * 100 - Math.round(pz * 100)) > 1e-6)) e.prezzo = 'Prezzo da 0,01 a 100.000 €, al massimo due decimali';
  // PRO-SCONTO-01 (Salvo 14/12): sconto sul prezzo del piano, come l'art. 7.3 del Contratto Paddocker (mesi solo sul piano mensile)
  const num = (v) => (v === null || v === undefined || String(v).trim() === '' ? null : Number(String(v).replace(',', '.')));
  d.sconto = num(q && q.sconto); if (d.sconto === null) d.sconto = 0;
  if (!Number.isFinite(d.sconto) || d.sconto < 0 || d.sconto > 100 || Math.round(d.sconto * 10) !== d.sconto * 10) e.sconto = 'Sconto tra 0 e 100%, al massimo un decimale';
  d.sconto_mesi = d.sconto > 0 ? num(q && q.sconto_mesi) : null;
  if (d.sconto_mesi !== null && (!Number.isInteger(d.sconto_mesi) || d.sconto_mesi < 1 || d.sconto_mesi > 120)) e.sconto_mesi = 'Mesi da 1 a 120, o vuoto per tutta la durata';
  else if (d.sconto_mesi !== null && d.piano && d.piano !== 'mensile') e.sconto_mesi = 'Con un piano annuale lo sconto vale per tutta la durata: lascia vuoti i mesi';
  d.decorrenza = String((q && q.decorrenza) || '');
  if (!dataValida(d.decorrenza)) e.decorrenza = 'Scegli la data di decorrenza';
  d.maggiorenne = !!(q && q.maggiorenne === true);
  if (!d.maggiorenne) e.maggiorenne = 'Serve la conferma della maggiore età: senza, il contratto non si genera';
  return { ok: !Object.keys(e).length, errori: e, dati: d };
}

// ───────── Composizione → blocchi di core/contratto-pdf.js (stesso impaginato A4 del Contratto Paddocker)
/**
 * @param x { dati (normalizzati o null per il modello vuoto), piste: [{id, nome}], codice, revisione, stato: 'Bozza'|'Approvato'|'Per la firma', data (ISO), cond (condizioni del testo),
 *            listino (valori della versione del contratto; vuoto = quello di partenza), versione }
 */
/** PREZZI-SARTORIALI-01: listino con il prezzo scelto per questo contratto (dati.prezzo) al posto di quello del suo piano. */
export const listinoDi = (L, dati) => (dati && dati.prezzo !== null && dati.prezzo !== undefined && dati.piano ? { ...L, [dati.piano]: Number(dati.prezzo) } : L);
export function componi(x) {
  const d = x.dati || {}, L = listinoDi({ ...LISTINO_BASE(), ...(x.listino || {}) }, d), sart = d.prezzo !== null && d.prezzo !== undefined, sc = d.sconto > 0 ? d.sconto : 0, V = (v, seg) => (v === null || v === undefined || v === '' ? seg : String(v));
  const nome = V(d.nome, '[ragione sociale o nome e cognome]');
  const nomiPiste = (d.piste || []).map(id => ((x.piste || []).find(p => String(p.id) === String(id)) || {}).nome || id);
  const r = d.piano ? riepilogo(d.piano, L) : null, piani = pianiDi(L);
  const codice = x.codice || 'KP-PRO-' + String(x.data || '').slice(0, 4) + '-[da assegnare]';
  const statoRiga = x.stato === 'Per la firma' ? 'Per la firma in Direzione' : x.stato === 'Approvato' ? 'Approvato da Salvo' : 'Bozza · non inviare · firma in Direzione dopo l\'ok di Salvo';
  const C = x.cond || condizioniBase(), X = (v, seg) => V(v, seg);
  const P = (t) => ({ k: 'p', t });
  const cf = d.codice_fiscale ? (d.codice_fiscale.length === 11 ? 'P.IVA ' : 'C.F. ') + d.codice_fiscale : null;
  const B = [];
  B.push({ k: 'occhiello', t: '— Contratto di adesione · Modello unico per i professionisti' },
    { k: 'titolo', t: 'Contratto Professionista KeiPaddock' },
    { k: 'sotto', t: 'tra KeiPRO S.r.l.s. e ' + nome },
    { k: 'fascia', celle: [['Codice', codice + (x.revisione ? ' · Rev. ' + x.revisione : '')], ['Listino', 'v' + V(x.versione, '[N]') + ' · ' + dataIt(x.data)], ['Stato', statoRiga], ['Pagine', '{PAGINE}'], ['Allegati', 'A · Piani e prezzi']] },
    { k: 'sez', t: '— Dati del contratto' },
    { k: 'tab', col: [160, 321.9], testa: true, righe: [['Campo', 'Valore'],
      ['Professionista', nome], ['P.IVA o C.F.', V(cf, '[_____]')], ['Indirizzo', V(d.indirizzo, '[_____]')],
      ['PEC o email · telefono', d.contatto ? d.contatto + ' · ' + V(d.telefono, '[_____]') : '[_____]'],
      ['Ruoli', d.ruoli && d.ruoli.length ? d.ruoli.map(nomeRuolo).join(' · ') : RUOLI.map(([, n]) => '☐ ' + n).join('  ')],
      ['Piste in cui lavora', nomiPiste.length ? nomiPiste.join(' · ') : '[piste affiliate scelte]'],
      ['Piano', r ? r.nome + ' · ' + euro(r.importo) + ' + IVA per ' + r.periodo + (sc ? ' · ' + testoSconto(d) + ': ' + euro(scontato(r.importo, sc)) + ' + IVA per ' + r.periodo : '') : '[Mensile / Annuale / Annuale lancio]'],
      ['Decorrenza', d.decorrenza ? dataIt(d.decorrenza) : '[GG/MM/AAAA]'],
      ['Maggiore età', d.maggiorenne ? '☒ Confermata dal Professionista' : '☐ Da confermare']] },
    { k: 'sez', t: '— Le parti' },
    { k: 'parti', box: [
      { nome: 'KeiPRO S.r.l.s.', righe: ['Sede legale in Piazza Bellipanni 32, 90015 Cefalù (PA)', 'C.F. e P.IVA 07464540827', 'che offre KeiPaddock come proprio servizio', 'in persona dell\'amministratore unico Salvatore Patinella'], seguito: 'di seguito «KeiPRO»' },
      { nome, righe: [V(cf, 'P.IVA o C.F. [_____]'), 'Indirizzo ' + V(d.indirizzo, '[_____]'), V(d.contatto, '[PEC o email]'), 'Telefono ' + V(d.telefono, '[_____]')], seguito: 'di seguito il «Professionista»' }] },
    P('Il Professionista dichiara di essere maggiorenne. KeiPRO e il Professionista sono di seguito indicati come «Parti».'),
    { k: 'art', t: 'Art. 1 · Oggetto' },
    P('1.1 KeiPRO pubblica e mantiene sul portale keipaddock.com il profilo professionale del Professionista, nei ruoli indicati nei Dati del contratto.'),
    P('1.2 Il profilo è visibile ai piloti delle piste indicate nei Dati del contratto.'),
    { k: 'art', t: 'Art. 2 · Regole uguali per tutti' },
    P('2.1 Le condizioni di questo Contratto sono stabilite da KeiPaddock e sono le stesse per tutti i professionisti: non si negoziano singolarmente'
      + (sart || sc ? ', salvo il prezzo' + (sc ? ' e lo sconto' : '') + ' del Piano indicati nell\'Allegato A.' : '.')),
    { k: 'art', t: 'Art. 3 · Corrispettivo e pagamento' },
    P('3.1 Per il profilo il Professionista paga a KeiPRO l\'importo del Piano scelto, più IVA, secondo l\'Allegato A.'),
    P('3.2 Il pagamento è anticipato: per il Piano mensile prima di ogni mese, per i Piani annuali prima di ogni anno.'),
    sc && r ? P('3.3 Al Professionista è riconosciuto uno sconto del ' + pct(sc) + ' sul prezzo del Piano scelto, ' + (d.sconto_mesi ? 'per i primi ' + d.sconto_mesi + (d.sconto_mesi === 1 ? ' mese' : ' mesi') + ' dalla decorrenza' : 'per tutta la durata del Contratto, rinnovi compresi')
        + ': il prezzo scontato è di ' + euro(scontato(r.importo, sc)) + ' per ' + r.periodo + ', oltre all\'IVA di legge, come indicato nell\'Allegato A' + (d.sconto_mesi ? '; finito il periodo si applica il prezzo dell\'Allegato A' : '') + '. Non sono previsti periodi gratuiti.')
      : sart ? P('3.3 Il prezzo del Piano scelto è quello concordato e indicato nell\'Allegato A. Non sono previsti periodi gratuiti.')
      : P('3.3 Non sono previsti periodi gratuiti né sconti, salvo il Piano Annuale lancio, riservato ai primi ' + L.lancio_max + ' contratti lancio firmati.'),
    { k: 'art', t: 'Art. 4 · Nessuna commissione' },
    P('4.1 KeiPRO non trattiene commissioni sul lavoro del Professionista.'),
    P('4.2 Il rapporto economico tra il Professionista e il pilota è diretto: KeiPRO non ne è parte e non ne risponde.'),
    // CONTRATTI-ALLINEATI-01: testo proposto alla Direzione, valori dalle «Condizioni del testo» (segnaposto finché non validati)
    { k: 'art', t: 'Art. 5 · Durata e rinnovo' },
    P('5.1 Il Contratto decorre dalla data indicata nei Dati del contratto e ha durata di ' + X(C.durata_mesi, '[12]') + ' mesi.'),
    P('5.2 Alla scadenza si rinnova tacitamente per periodi di ' + X(C.rinnovo_mesi, '[12]') + ' mesi, salvo recesso ai sensi dell\'art. 6.'),
    { k: 'art', t: 'Art. 6 · Recesso' },
    P('6.1 Ciascuna Parte può recedere in qualsiasi momento con preavviso scritto di ' + X(C.recesso_giorni, '[30]') + ' giorni, inviato per PEC o email.'),
    { k: 'art', t: 'Art. 7 · Trattamento dei dati personali' },
    P(vuoto(C.privacy) ? DA_VALIDARE : String(C.privacy).trim()),
    { k: 'art', t: 'Art. 8 · Legge applicabile e foro competente' },
    P('8.1 Il Contratto è regolato dalla legge italiana.'),
    P('8.2 Per ogni controversia relativa al Contratto è competente in via esclusiva il Foro di ' + X(C.foro, '[da confermare]') + '.'));
  B.push({ k: 'pagina' }, { k: 'titoloAll', t: 'Firme', primo: true },
    P('Letto, confermato e sottoscritto. La data è quella in cui le Parti firmano davvero.'),
    { k: 'linee', sopra: ['Luogo', 'Data'], h: 39.3 },
    { k: 'firmatari', box: [{ ruolo: 'Per KeiPRO S.r.l.s.', nome: 'Salvatore Patinella', qualifica: 'Amministratore unico' },
      { ruolo: 'Il Professionista', nome, qualifica: d.ruoli && d.ruoli.length ? d.ruoli.map(nomeRuolo).join(' · ') : '[ruolo]' }] });
  B.push({ k: 'pagina' }, { k: 'occhiello', t: '— Allegato A · Parte integrante del Contratto' },
    { k: 'titoloAll', t: 'Piani e prezzi', primo: true },
    P('Importi IVA esclusa, pagati in anticipo. Aliquota IVA ' + L.iva + '%. Listino KeiPaddock per i professionisti, versione ' + V(x.versione, '[N]') + '.'
      + (sc && r ? ' Per questo Contratto: ' + testoSconto(d) + ' sul Piano ' + r.nome + ', prezzo scontato ' + euro(scontato(r.importo, sc)) + ' + IVA (' + euro(scontato(r.importo, sc) + Math.round(scontato(r.importo, sc) * Number(L.iva)) / 100) + ') per ' + r.periodo + ' (art. 3.3).' : '')),
    { k: 'tab', col: [150, 80, 90, 90, 71.9], testa: true, destra: [2, 3], centro: [4], righe: [['Piano', 'Periodo', 'Imponibile', 'Totale con IVA', 'Scelta'],
      ...piani.map(p => { const q = riepilogo(p.id, L); return [q.nome + (p.id === 'lancio' ? '\nprimi ' + L.lancio_max + ' contratti' : ''), 'per ' + q.periodo, euro(q.importo), euro(q.totale), d.piano === p.id ? '☒' : '☐']; })] },
    { k: 'linee', sotto: ['Firma KeiPRO', 'Firma del Professionista'] });
  return {
    blocchi: B, nomeDoc: 'Contratto Professionista', pista: nome, soggetto: 'Contratto Professionista KeiPaddock',
    stato: STATI[x.stato] || 'Bozza', rif: codice,
    piede: ['KeiPRO S.r.l.s. · Sede legale Piazza Bellipanni 32, 90015 Cefalù (PA) · Capitale sociale € 1.000,00 i.v.',
      'C.F. e P.IVA 07464540827', 'Riservato · ' + codice + ' · Sigle ______ ______'],
    filigrana: x.stato === 'Approvato' || x.stato === 'Per la firma' ? null : 'BOZZA',
    titoloPdf: codice + ' · Contratto Professionista KeiPaddock · ' + (x.dati ? nome : 'Modello') + (x.stato === 'Bozza' || !x.stato ? ' (bozza)' : ''),
  };
}
