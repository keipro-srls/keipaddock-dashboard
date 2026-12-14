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
export const STATI = { bozza: 'Bozza', inviato: 'Inviato', firmato: 'Firmato' };
const cent = (v) => Math.round(v * 100) / 100;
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
  else if (d.piano === 'lancio' && !lancioAperto(lancioFirmati, listino)) e.piano = 'Piano lancio esaurito: già ' + listino.lancio_max + ' contratti lancio firmati';
  d.decorrenza = String((q && q.decorrenza) || '');
  if (!dataValida(d.decorrenza)) e.decorrenza = 'Scegli la data di decorrenza';
  d.maggiorenne = !!(q && q.maggiorenne === true);
  if (!d.maggiorenne) e.maggiorenne = 'Serve la conferma della maggiore età: senza, il contratto non si genera';
  return { ok: !Object.keys(e).length, errori: e, dati: d };
}

// ───────── Composizione → blocchi di core/contratto-pdf.js (stesso impaginato A4 del Contratto Paddocker)
/**
 * @param x { dati (normalizzati o null per il modello vuoto), piste: [{id, nome}], codice, stato: 'bozza'|'inviato'|'firmato', data (ISO),
 *            listino (valori della versione del contratto; vuoto = quello di partenza), versione }
 */
export function componi(x) {
  const d = x.dati || {}, L = { ...LISTINO_BASE(), ...(x.listino || {}) }, V = (v, seg) => (v === null || v === undefined || v === '' ? seg : String(v));
  const nome = V(d.nome, '[ragione sociale o nome e cognome]');
  const nomiPiste = (d.piste || []).map(id => ((x.piste || []).find(p => String(p.id) === String(id)) || {}).nome || id);
  const r = d.piano ? riepilogo(d.piano, L) : null, piani = pianiDi(L);
  const codice = x.codice || 'KP-PRO-' + String(x.data || '').slice(0, 4) + '-[da assegnare]';
  const statoRiga = x.stato === 'firmato' ? 'Firmato' : x.stato === 'inviato' ? 'Inviato · firma in Direzione' : 'Bozza · non inviare · firma in Direzione dopo l\'ok di Salvo';
  const P = (t) => ({ k: 'p', t });
  const cf = d.codice_fiscale ? (d.codice_fiscale.length === 11 ? 'P.IVA ' : 'C.F. ') + d.codice_fiscale : null;
  const B = [];
  B.push({ k: 'occhiello', t: '— Contratto di adesione · Modello unico per i professionisti' },
    { k: 'titolo', t: 'Contratto Professionista KeiPaddock' },
    { k: 'sotto', t: 'tra KeiPRO S.r.l.s. e ' + nome },
    { k: 'fascia', celle: [['Codice', codice], ['Listino', 'v' + V(x.versione, '[N]') + ' · ' + dataIt(x.data)], ['Stato', statoRiga], ['Pagine', '{PAGINE}'], ['Allegati', 'A · Piani e prezzi']] },
    { k: 'sez', t: '— Dati del contratto' },
    { k: 'tab', col: [160, 321.9], testa: true, righe: [['Campo', 'Valore'],
      ['Professionista', nome], ['P.IVA o C.F.', V(cf, '[_____]')], ['Indirizzo', V(d.indirizzo, '[_____]')],
      ['PEC o email · telefono', d.contatto ? d.contatto + ' · ' + V(d.telefono, '[_____]') : '[_____]'],
      ['Ruoli', d.ruoli && d.ruoli.length ? d.ruoli.map(nomeRuolo).join(' · ') : RUOLI.map(([, n]) => '☐ ' + n).join('  ')],
      ['Piste in cui lavora', nomiPiste.length ? nomiPiste.join(' · ') : '[piste affiliate scelte]'],
      ['Piano', r ? r.nome + ' · ' + euro(r.importo) + ' + IVA per ' + r.periodo : '[Mensile / Annuale / Annuale lancio]'],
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
    P('2.1 Le condizioni di questo Contratto sono stabilite da KeiPaddock e sono le stesse per tutti i professionisti: non si negoziano singolarmente.'),
    { k: 'art', t: 'Art. 3 · Corrispettivo e pagamento' },
    P('3.1 Per il profilo il Professionista paga a KeiPRO l\'importo del Piano scelto, più IVA, secondo l\'Allegato A.'),
    P('3.2 Il pagamento è anticipato: per il Piano mensile prima di ogni mese, per i Piani annuali prima di ogni anno.'),
    P('3.3 Non sono previsti periodi gratuiti né sconti, salvo il Piano Annuale lancio, riservato ai primi ' + L.lancio_max + ' contratti lancio firmati.'),
    { k: 'art', t: 'Art. 4 · Nessuna commissione' },
    P('4.1 KeiPRO non trattiene commissioni sul lavoro del Professionista.'),
    P('4.2 Il rapporto economico tra il Professionista e il pilota è diretto: KeiPRO non ne è parte e non ne risponde.'),
    { k: 'art', t: 'Art. 5 · Durata e rinnovo' }, P(DA_VALIDARE),
    { k: 'art', t: 'Art. 6 · Recesso' }, P(DA_VALIDARE),
    { k: 'art', t: 'Art. 7 · Trattamento dei dati personali' }, P(DA_VALIDARE),
    { k: 'art', t: 'Art. 8 · Legge applicabile e foro competente' }, P(DA_VALIDARE));
  B.push({ k: 'pagina' }, { k: 'titoloAll', t: 'Firme', primo: true },
    P('Letto, confermato e sottoscritto. La data è quella in cui le Parti firmano davvero.'),
    { k: 'linee', sopra: ['Luogo', 'Data'], h: 39.3 },
    { k: 'firmatari', box: [{ ruolo: 'Per KeiPRO S.r.l.s.', nome: 'Salvatore Patinella', qualifica: 'Amministratore unico' },
      { ruolo: 'Il Professionista', nome, qualifica: d.ruoli && d.ruoli.length ? d.ruoli.map(nomeRuolo).join(' · ') : '[ruolo]' }] });
  B.push({ k: 'pagina' }, { k: 'occhiello', t: '— Allegato A · Parte integrante del Contratto' },
    { k: 'titoloAll', t: 'Piani e prezzi', primo: true },
    P('Importi IVA esclusa, pagati in anticipo. Aliquota IVA ' + L.iva + '%. Listino KeiPaddock per i professionisti, versione ' + V(x.versione, '[N]') + '.'),
    { k: 'tab', col: [150, 80, 90, 90, 71.9], testa: true, destra: [2, 3], centro: [4], righe: [['Piano', 'Periodo', 'Imponibile', 'Totale con IVA', 'Scelta'],
      ...piani.map(p => { const q = riepilogo(p.id, L); return [q.nome + (p.id === 'lancio' ? '\nprimi ' + L.lancio_max + ' contratti' : ''), 'per ' + q.periodo, euro(q.importo), euro(q.totale), d.piano === p.id ? '☒' : '☐']; })] },
    { k: 'linee', sotto: ['Firma KeiPRO', 'Firma del Professionista'] });
  return {
    blocchi: B, nomeDoc: 'Contratto Professionista', pista: nome, soggetto: 'Contratto Professionista KeiPaddock',
    stato: STATI[x.stato] || 'Bozza', rif: codice,
    piede: ['KeiPRO S.r.l.s. · Sede legale Piazza Bellipanni 32, 90015 Cefalù (PA) · Capitale sociale € 1.000,00 i.v.',
      'C.F. e P.IVA 07464540827', 'Riservato · ' + codice + ' · Sigle ______ ______'],
    filigrana: x.stato === 'firmato' || x.stato === 'inviato' ? null : 'BOZZA',
    titoloPdf: codice + ' · Contratto Professionista KeiPaddock · ' + (x.dati ? nome : 'Modello') + (x.stato === 'bozza' || !x.stato ? ' (bozza)' : ''),
  };
}
