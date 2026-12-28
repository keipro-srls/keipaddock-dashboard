// KeiPaddock Manager · Gare e campionati → «Crea» e Formato SWS (KPD-SWS-01, Salvo 11/12/2026).
// 1 Cosa creare (campionato o tappa singola) · 2 Formato (libero o SWS) · 3 SWS: Sprint o Endurance, numero di tappe · 4 Bozza precompilata e modificabile.
// Le regole stanno in core/sws_2027.js. «Formato SWS» è solo testo: nessun logo, nessun collegamento automatico con sodiwseries.com.
import { h } from '../../core/ui.js';
import { liveDi, chiusoLive } from '../../core/livello.js';   // LIVELLI-01
import * as M from '../../core/motore.js';
import * as S from '../../core/sws_2027.js';
import { setEsito } from './_voce.js';
import { passiAci } from './aci.js';
import { puoPartner } from '../../core/permessi.js';
import * as RG from '../../core/sws_triscina_2026.js';

export const cr = { reg: null, regDoc: null, regTesto: null, passo: 0, cosa: null, formato: null, categoria: null, tappe: '6', bozza: null, errore: '', salvo: false };
export const chiudiCrea = () => Object.assign(cr, { reg: null, regDoc: null, regTesto: null, manif: null, aciFormato: null, classi: [], passo: 0, cosa: null, formato: null, categoria: null, tappe: '6', bozza: null, errore: '', salvo: false });

const sceltaRadio = (nome, valore, opzioni, onScegli, pref) => h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': nome },
  opzioni.map(([k, t, sotto]) => h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': valore === k ? 'true' : 'false', 'data-crea': pref + '-' + k, onClick: () => onScegli(k),
    stile: 'display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:56px' }, h('b', null, t), sotto ? h('span', { stile: 'font-size:13px' }, sotto) : null)));
const N = (x) => (String(x).trim() === '' ? null : Number(String(x).replace(',', '.')));

function nuovaTappa(c, cat, n, tot, base) {
  const v = S.propostaTappa(cat);
  return { titolo: (base || 'Formato SWS ' + S.SWS[cat].etichetta) + (tot > 1 ? ' · tappa ' + n : ''), giorno: M.piuGiorni(c.F.oggi(), 30 + (n - 1) * 14), inizio: cat === 'endurance' ? '15:00' : '18:00',
    quota: '', posti: cat === 'endurance' ? String(S.SWS.endurance.squadreMin * 2) : '20', kart: 'SODI Rental', squadra_min: String(S.SWS.endurance.squadraMin), squadra_max: '4', sws: v };
}
/** Bozza dal regolamento della pista scelto (modificabile e salvabile dalla pista, sempre dentro i limiti SWS). */
function bozzaRegolamento(c) {
  const t = RG.daTesto(cr.regDoc, cr.regTesto); if (t.errore) { cr.errore = t.errore; return; }
  const R = cr.regDoc = t.r, camp = cr.cosa === 'campionato';
  const date = R.prove.length ? R.prove : Array.from({ length: camp ? Math.max(1, Math.min(S.SWS.tappeMax, Number(cr.tappe) || 1)) : 1 }, (_, i) => M.piuGiorni(c.F.oggi(), 30 + i * 14));
  const da = camp || !R.prove.length ? 1 : RG.prossimaDi(R, c.F.oggi()), n = camp ? date.length : 1, tot = date.length;
  const tappa = (k) => ({ titolo: RG.titoloDi(R, k, camp || R.prove.length ? tot : 1), giorno: date[k - 1], inizio: R.inizio || '16:30', quota: R.quota == null ? '' : String(R.quota), posti: '', kart: R.kart || 'SODI Rental',
    squadra_min: '2', squadra_max: '4', sws: { ...R.sws }, reg: true });
  cr.bozza = { titolo: R.titolo + ' ' + R.stagione, stagione: String(R.stagione), punti: (R.punti.length ? R.punti : [25]).map(String), scarti: String(R.scarti || 0),
    spunte: cr.bozza ? cr.bozza.spunte : { partner: false, kart_sodi: true }, tappe: Array.from({ length: n }, (_, i) => tappa(da + i)) };
  cr.passo = 4; cr.errore = '';
}
const sedeDi = (c) => (c.dati && c.dati.sede) || null;
function scegliRegolamento(c, k) {
  cr.reg = k === 'sws' ? null : k; cr.bozza = null;
  const anno = Number(c.F.oggi().slice(0, 4)) + (c.F.oggi().slice(5, 7) >= '10' ? 1 : 0), sede = sedeDi(c);
  cr.regDoc = k === 'sws' ? null : k === 'nuovo' ? RG.nuovo(anno) : RG.perPista(sede && sede.cfg.regolamentiSws, c.F.nomePartner(c.pid)).find(r => r.id === k);
  cr.regTesto = cr.regDoc ? RG.inTesto(cr.regDoc) : null;
}
function generaBozza(c) {
  if (cr.regDoc && cr.categoria === 'sprint') return bozzaRegolamento(c);
  const cat = cr.categoria, tot = cr.cosa === 'campionato' ? Math.max(1, Math.min(S.SWS.tappeMax, Number(cr.tappe) || 1)) : 1;
  const anno = Number(c.F.oggi().slice(0, 4)) + (c.F.oggi().slice(5, 7) >= '10' ? 1 : 0);
  const titolo = 'Formato SWS ' + S.SWS[cat].etichetta + ' ' + anno;
  cr.bozza = { titolo, stagione: String(anno), punti: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1].map(String), scarti: '0', spunte: { partner: false, kart_sodi: false },
    tappe: Array.from({ length: tot }, (_, i) => nuovaTappa(c, cat, i + 1, tot, cr.cosa === 'campionato' ? titolo : null)) };
  cr.passo = 4; cr.errore = '';
}

/** Il flusso «Crea». editorPunti e azioni per il formato libero arrivano da gare.js (un solo editor dei punti). */
export function crea(c, { editorPunti, apriGaraLibera, apriCampionatoLibero, testata }) {
  const passi = [];
  passi.push(h('fieldset', { class: 'campo' }, h('legend', null, '1 · Cosa creare'),
    sceltaRadio('Cosa creare', cr.cosa, [['campionato', 'Campionato', 'più tappe, una classifica'], ['tappa', 'Tappa singola', 'una gara']], k => { cr.cosa = k; cr.passo = Math.max(cr.passo, 2); cr.bozza = null; c.ridisegna(); }, 'cosa')));
  if (cr.cosa) passi.push(h('fieldset', { class: 'campo' }, h('legend', null, '2 · Formato'),
    sceltaRadio('Formato', cr.formato, [['libero', 'Libero', 'come oggi: regole e punti li decidi tu'], ['sws', 'SWS – Sodi W Series', 'regole SWS 2027 già compilate' + (liveDi(c) ? '' : ' · Paddock Live')], ['aci', 'ACI Sport', 'formato basato sul RDSK ACI 2026' + (liveDi(c) ? '' : ' · Paddock Live')]], k => {
      cr.formato = k; cr.bozza = null;
      if (k === 'libero') { const cosa = cr.cosa; chiudiCrea(); if (cosa === 'tappa') apriGaraLibera(); else apriCampionatoLibero(); return; }
      cr.passo = 3; c.ridisegna();
    }, 'formato')));
  // LIVELLI-01: SWS e ACI hanno il codice tappa KeiBox, quindi servono Paddock Live (il database lo rifiuta comunque)
  const chiuso = ['sws', 'aci'].includes(cr.formato) && !liveDi(c);
  if (chiuso) passi.push(chiusoLive(c, cr.formato === 'aci' ? 'Formato ACI Sport con il codice tappa KeiBox' : 'Formato SWS con il codice tappa KeiBox', 'crea-' + cr.formato));
  if (cr.formato === 'aci' && !chiuso) passi.push(...passiAci(c, editorPunti));
  if (cr.formato === 'sws' && !chiuso) {
    passi.push(h('fieldset', { class: 'campo' }, h('legend', null, '3 · Formato SWS'),
      sceltaRadio('Categoria SWS', cr.categoria, [['sprint', 'Sprint', 'individuale, dai ' + S.SWS.sprint.etaMin + ' anni'], ['endurance', 'Endurance', 'a squadre, almeno ' + S.SWS.endurance.garaMinMin + ' minuti']], k => { cr.categoria = k; cr.bozza = null; c.ridisegna(); }, 'cat'),
      cr.cosa === 'campionato' ? h('div', { class: 'campo', stile: 'max-width:240px;margin-top:10px' }, h('label', { for: 'sws-ntappe' }, 'Numero di tappe (1-' + S.SWS.tappeMax + ')'),
        h('input', { id: 'sws-ntappe', type: 'number', min: 1, max: S.SWS.tappeMax, inputmode: 'numeric', value: cr.tappe, onInput: e => { cr.tappe = e.target.value; } })) : null,
      cr.categoria === 'sprint' ? h('div', { stile: 'margin-top:12px' }, h('div', { class: 'piccolo', stile: 'font-weight:600;margin-bottom:6px' }, 'Regolamento'),
        sceltaRadio('Regolamento', cr.reg || 'sws', [['sws', 'Solo regole SWS 2027', 'la bozza standard del formato'],
          ...RG.perPista((sedeDi(c) || { cfg: {} }).cfg.regolamentiSws, c.F.nomePartner(c.pid)).map(r => [r.id, r.nome, r.sotto || 'regolamento della pista']),
          ['nuovo', 'Nuovo regolamento della pista', 'parti dalle regole SWS 2027 e scrivi il tuo']], k => { scegliRegolamento(c, k); c.ridisegna(); }, 'reg')) : null,
      cr.categoria ? h('div', { stile: 'margin-top:12px' }, h('button', { class: 'btn pieno', id: 'sws-genera', onClick: () => { generaBozza(c); c.ridisegna(); } }, cr.bozza ? 'Rigenera la bozza' : 'Genera la bozza')) : null,
      h('p', { class: 'piccolo', stile: 'margin-top:8px' }, S.SWS.notaMarchio)));
  }
  if (cr.bozza && cr.formato === 'sws' && !chiuso) passi.push(bozza(c, editorPunti));
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px;max-width:900px', 'data-sws-crea': '' },
    testata(c, 'gare', 'Crea', 'gara o campionato'),
    passi,
    h('div', null, h('button', { class: 'btn', id: 'sws-annulla', onClick: () => { chiudiCrea(); c.ridisegna(); } }, 'Annulla')));
}

// ---------- 4 · bozza precompilata e modificabile ----------
/** Campo di testo lungo della bozza (KPD-CAMP-02, Salvo 12/12/2026: «manca il campo descrizione dell'evento»). */
function testoLungo(obj, k, id, et, nota, max) {
  return h('div', { class: 'campo' }, h('label', { for: id }, et),
    h('textarea', { id, rows: k === 'regole' ? 6 : 4, maxlength: max, onInput: e => { obj[k] = e.target.value; } }, obj[k] ?? ''),
    h('span', { class: 'piccolo' }, nota));
}
function bozza(c, editorPunti) {
  const b = cr.bozza, cat = cr.categoria, camp = cr.cosa === 'campionato';
  const campo = (obj, k, id, et, opz = {}) => h('div', { class: 'campo' + (opz.compatto ? ' compatto' : '') }, h('label', { for: id }, et),
    h('input', { id, type: opz.tipo || 'text', inputmode: opz.im || null, value: obj[k] ?? '', min: opz.min ?? null, onInput: e => { obj[k] = e.target.value; if (opz.vivo) aggiornaAvvisi(); } }),
    opz.nota ? h('span', { class: 'piccolo' }, opz.nota) : null);
  const spunte = h('fieldset', { class: 'campo' }, h('legend', null, 'Controlli SWS (obbligatori per la classifica SWS)'),
    S.SWS.spunte.map(([k, et]) => h('label', { stile: 'display:flex;gap:10px;align-items:center;min-height:44px' },
      h('input', { type: 'checkbox', id: 'sws-' + k, checked: b.spunte[k] ? true : null, onChange: e => { b.spunte[k] = e.target.checked; aggiornaAvvisi(); } }), h('span', null, et))),
    h('span', { class: 'piccolo' }, 'Senza le due spunte la bozza si salva lo stesso, ma resta segnata «non valida SWS».'));
  const tappe = b.tappe.map((t, i) => schedaTappa(t, i, cat, campo));
  return h('section', { class: 'sez', 'data-sws-bozza': '' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, '4 · Bozza ' + (camp ? 'del campionato' : 'della tappa') + ' · Formato SWS ' + S.SWS[cat].etichetta)),
    h('p', { class: 'testo2' }, 'Tutto è precompilato con le regole SWS 2027 e si può cambiare. Se un valore esce dai limiti SWS la tappa si salva lo stesso, ma non conta per la classifica SWS.'),
    camp ? h('div', { class: 'griglia2' }, campo(b, 'titolo', 'sws-titolo', 'Titolo del campionato'), campo(b, 'stagione', 'sws-stagione', 'Stagione', { im: 'numeric' })) : null,
    testoLungo(b, 'descrizione', 'sws-descr', 'Descrizione dell’evento', 'La leggono i piloti nella pagina della gara' + (camp ? ' e del campionato' : '') + ' su keipaddock.com. Al massimo 1.200 caratteri.', 1200),
    testoLungo(b, 'regole', 'sws-regole', 'Regole della pista (una per riga)', 'Si aggiungono alle regole SWS in ogni tappa.', 4000),
    spunte,
    regoleSws(cat),
    cr.regDoc ? editorRegolamento(c) : null,
    camp ? h('details', { class: 'pannello', stile: 'padding:12px' }, h('summary', null, 'Punti del campionato interno (schema KeiPaddock, modificabile)'), editorPunti(c, b, 'swp'),
      h('p', { class: 'piccolo' }, 'In più, nei risultati di ogni tappa, una colonna informativa «punti SWS stimati»: vincitore 1.000 più il numero dei partecipanti, ultimo il numero dei partecipanti.')) : null,
    h('div', { stile: 'display:flex;flex-direction:column;gap:12px' }, tappe),
    cr.errore ? h('p', { class: 'avviso', role: 'alert', id: 'sws-errore', tabindex: '-1' }, cr.errore) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn pieno', id: 'sws-salva', 'aria-disabled': cr.salvo ? 'true' : null, onClick: () => salva(c) }, cr.salvo ? 'Salvataggio…' : camp ? 'Crea il campionato in bozza' : 'Crea la tappa in bozza')),
    h('p', { class: 'piccolo' }, S.SWS.notaMarchio + ' La pubblicazione su sodiwseries.com e il caricamento dei risultati restano manuali.'));
}
/** Il regolamento della pista, modificabile: si applica alle tappe e la pista lo salva per le prossime volte. I limiti SWS restano quelli di Sodi (avvisi su ogni tappa). */
function editorRegolamento(c) {
  const R = cr.regDoc, T = cr.regTesto, puoSalvare = puoPartner(c.ctx, 'sede.configura');
  const campo = (obj, k, id, et, opz = {}) => h('div', { class: 'campo' + (opz.compatto ? ' compatto' : '') }, h('label', { for: id }, et),
    opz.area ? h('textarea', { id, rows: opz.righe || 4, onInput: e => { obj[k] = e.target.value; } }, obj[k] ?? '')
      : h('input', { id, type: opz.tipo || 'text', inputmode: opz.im || null, value: obj[k] ?? '', onInput: e => { obj[k] = opz.num ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value; } }),
    opz.nota ? h('span', { class: 'piccolo' }, opz.nota) : null);
  return h('details', { class: 'pannello', stile: 'padding:14px', open: true, 'data-sws-regolamento': R.id },
    h('summary', null, 'Regolamento della pista · ' + R.nome + ' · modificabile'),
    h('p', { class: 'piccolo', stile: 'margin:8px 0' }, 'Lo decide la pista, dentro le regole SWS di Sodi: se un valore esce dai limiti SWS, la tappa resta salvabile ma non conta per la classifica SWS.'),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px' },
      campo(R, 'nome', 'reg-nome', 'Nome del regolamento'), campo(R, 'titolo', 'reg-titolo', 'Titolo delle gare'), campo(R, 'stagione', 'reg-stagione', 'Stagione', { im: 'numeric' }),
      campo(R, 'quota', 'reg-quota', 'Prezzo (€)', { im: 'decimal' }), campo(R, 'kart', 'reg-kart', 'Kart'), campo(R, 'inizio', 'reg-inizio', 'Inizio', { tipo: 'time' }),
      campo(R.sws, 'libere', 'reg-libere', 'Prove libere (min)', { im: 'numeric', num: true }), campo(R.sws, 'qualifica', 'reg-qualifica', 'Qualifica (min)', { im: 'numeric', num: true }),
      campo(R.sws, 'giri', 'reg-giri', 'Gara (giri)', { im: 'numeric', num: true }), campo(R.sws, 'finale', 'reg-finale', 'Gara (min)', { im: 'numeric', num: true }),
      campo(R, 'scarti', 'reg-scarti', 'Risultati scartati', { im: 'numeric', num: true })),
    h('div', { class: 'griglia2', stile: 'margin-top:10px' },
      campo(T, 'categorie', 'reg-categorie', 'Categorie', { area: true, nota: 'Una per riga: «Junior Pro · da 15 a 25 anni».' }),
      campo(T, 'prove', 'reg-prove', 'Date delle prove', { area: true, nota: 'Una per riga, 19/12/2026. Vuoto: le date le scegli tappa per tappa.' }),
      campo(T, 'punti', 'reg-punti', 'Punti di gara (dal 1°)', { nota: 'Separati da virgola.' }), campo(T, 'bonusQualifica', 'reg-bonus', 'Bonus qualifica (dal 1°)', { nota: 'Separati da virgola; si segna a mano.' }),
      campo(T, 'programma', 'reg-programma', 'Orari', { area: true, righe: 6, nota: 'Una riga per voce: «16:30 · Qualifica Pro».' }),
      campo(T, 'regole', 'reg-regole', 'Regole', { area: true, righe: 6, nota: 'Una regola per riga: vanno sulla pagina della gara.' })),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px' },
      h('button', { class: 'btn pieno', id: 'reg-applica', onClick: () => { bozzaRegolamento(c); c.ridisegna(); } }, 'Applica alle tappe'),
      puoSalvare ? h('button', { class: 'btn', id: 'reg-salva', onClick: () => salvaRegolamento(c) }, 'Salva il regolamento della pista') : null),
    puoSalvare ? null : h('p', { class: 'piccolo' }, 'Salvare il regolamento della pista per le prossime volte spetta al titolare.'));
}
function salvaRegolamento(c) {
  const t = RG.daTesto(cr.regDoc, cr.regTesto); if (t.errore) { cr.errore = t.errore; c.ridisegna(); return; }
  const R = cr.regDoc = t.r; if (!String(R.nome || '').trim()) { cr.errore = 'Dai un nome al regolamento'; c.ridisegna(); return; }
  c.F.scriviSede(c.pid, s => { const l = (s.cfg.regolamentiSws || []).filter(x => x.id !== R.id); l.push(RG.copia(R)); s.cfg.regolamentiSws = l; });
  cr.reg = R.id; setEsito('gare', 'Regolamento «' + R.nome + '» salvato per la pista: lo ritrovi in Crea → SWS → Sprint'); c.ridisegna();
}
function regoleSws(cat) {
  const R = cat === 'endurance'
    ? ['Squadre da ' + S.SWS.endurance.squadraMin + ' a ' + S.SWS.endurance.squadraMax + ' piloti, minimo ' + S.SWS.endurance.squadreMin + ' squadre.', 'Gara di almeno ' + S.SWS.endurance.garaMinMin + ' minuti, non divisibile. Una sola gara al giorno per squadra.',
       'Ghost driver: la squadra prende il 90% dei punti, poi il 5% in meno per ogni ghost in più.', 'Bonus durata SWS calcolato da solo (2-3 ore = +10 punti).']
    : ['Gara individuale, dai ' + S.SWS.sprint.etaMin + ' anni (Junior Cup 7-14: in arrivo).', 'Gara di almeno ' + S.SWS.sprint.garaMinMin + ' minuti (' + S.SWS.sprint.garaMinIndoor + ' se la pista è indoor), escluse prove libere e qualifiche.',
       'Minimo ' + S.SWS.sprint.pilotiMin + ' piloti con account SWS: chi non ce l’ha entra come «ghost».', 'Alla classifica SWS contano al massimo ' + S.SWS.sprint.risultatiGiornoMax + ' risultati al giorno per pilota.'];
  return h('details', { class: 'pannello', stile: 'padding:12px', open: true }, h('summary', null, 'Regole SWS 2027 · ' + S.SWS[cat].etichetta), h('ul', { class: 'testo2', stile: 'margin:8px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px' }, R.map(r => h('li', null, r))));
}
const tappaPerVerifica = (t) => ({ sws: t.sws, posti: N(t.posti), squadra_min: N(t.squadra_min), squadra_max: N(t.squadra_max) });
function avvisiBox(avvisi, id) {
  return h('div', { id, 'data-sws-avvisi': '', role: 'status' }, avvisi.length ? h('div', { class: 'avviso', stile: 'display:flex;flex-direction:column;gap:4px' },
    h('b', null, S.AVVISO_NON_VALIDA), h('ul', { stile: 'margin:0;padding-left:18px' }, avvisi.map(a => h('li', null, a)))) : h('p', { class: 'avviso-ok', stile: 'margin:0' }, 'Valida per la classifica SWS'));
}
/** Aggiorna gli avvisi senza ridisegnare la pagina (i campi non perdono il fuoco). */
function aggiornaAvvisi() {
  const b = cr.bozza; if (!b) return;
  b.tappe.forEach((t, i) => { const el = document.getElementById('sws-avv-' + i); if (el) el.replaceWith(avvisiBox(S.verificaTappa(cr.categoria, tappaPerVerifica(t), b.spunte), 'sws-avv-' + i)); });
}
function schedaTappa(t, i, cat, campo) {
  const v = t.sws, p = 'sws-t' + i;
  const val = (k, id, et, opz = {}) => h('div', { class: 'campo compatto' }, h('label', { for: id }, et),
    h('input', { id, type: 'number', min: 0, inputmode: 'numeric', value: v[k] ?? '', onInput: e => { v[k] = e.target.value === '' ? '' : Number(e.target.value); aggiornaAvvisi(); } }), opz.nota ? h('span', { class: 'piccolo' }, opz.nota) : null);
  const formato = cat === 'endurance'
    ? h('div', { class: 'griglia2' }, val('durata', p + '-durata', 'Durata della gara (minuti)'), val('guidaMin', p + '-guida', 'Guida minima per pilota (minuti)'),
        val('cambioMin', p + '-cmin', 'Cambio pilota · da (minuti)'), val('cambioMax', p + '-cmax', 'Cambio pilota · a (minuti)'),
        campo(t, 'squadra_min', p + '-smin', 'Piloti per squadra · minimo', { im: 'numeric', vivo: true }), campo(t, 'squadra_max', p + '-smax', 'Piloti per squadra · massimo', { im: 'numeric', vivo: true }))
    : h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' }, val('libere', p + '-libere', 'Prove libere (min)'), val('qualifica', p + '-qualifica', 'Qualifica (min)'), val('finale', p + '-finale', t.reg && v.giri ? 'Gara (min, ' + v.giri + ' giri)' : 'Finale (min)'),
        h('label', { stile: 'display:flex;gap:8px;align-items:center;min-height:44px' }, h('input', { type: 'checkbox', id: p + '-indoor', checked: v.indoor ? true : null, onChange: e => { v.indoor = e.target.checked; aggiornaAvvisi(); } }), 'Pista indoor'));
  return h('div', { class: 'pannello', stile: 'padding:14px;display:flex;flex-direction:column;gap:10px', 'data-sws-tappa': i + 1 },
    h('b', null, cr.cosa === 'campionato' ? 'Tappa ' + (i + 1) : 'Tappa'),
    campo(t, 'titolo', p + '-titolo', 'Titolo'),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' },
      campo(t, 'giorno', p + '-giorno', 'Data', { tipo: 'date' }), campo(t, 'inizio', p + '-inizio', 'Inizio', { tipo: 'time' }),
      campo(t, 'quota', p + '-quota', 'Prezzo (€) · lo decide la pista', { im: 'decimal' }), campo(t, 'posti', p + '-posti', cat === 'endurance' ? 'Squadre ammesse' : 'Posti', { im: 'numeric', vivo: true }),
      campo(t, 'kart', p + '-kart', 'Kart usati')),
    formato,
    avvisiBox(S.verificaTappa(cat, tappaPerVerifica(t), cr.bozza.spunte), 'sws-avv-' + i));
}
/** Regole scritte dalla pista nella bozza: una per riga, righe vuote tolte. */
function regolePista() { return String(cr.bozza.regole || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30); }
function inGara(t, cat, spunte, n, tot) {
  const q = N(t.quota), tipo = S.SWS[cat].tipo;
  const valori = { ...t.sws }; for (const k of Object.keys(valori)) if (valori[k] === '') delete valori[k];
  const avvisi = S.verificaTappa(cat, tappaPerVerifica(t), spunte);
  return { titolo: t.titolo.trim(), sottotitolo: tot > 1 ? 'Tappa ' + n + ' di ' + tot + ' · Formato SWS' : 'Formato SWS ' + S.SWS[cat].etichetta, tipo, mezzo: 'circuito', licenza_aci: false,
    giorno: t.giorno, inizio: t.inizio, posti: N(t.posti), quota_cent: q == null || Number.isNaN(q) ? null : Math.round(q * 100), aliquota_iva: 22,
    squadra_min: tipo === 'squadre' ? N(t.squadra_min) : null, squadra_max: tipo === 'squadre' ? N(t.squadra_max) : null,
    formula: t.reg ? cr.regDoc.nome + ' · Formato SWS Sprint' : 'Formato SWS ' + S.SWS[cat].etichetta,
    descrizione: (cr.bozza.descrizione || '').trim() || null,
    programma: t.reg && cr.regDoc.programma.length ? cr.regDoc.programma : S.programma(cat, t.sws, t.inizio),
    regole: [...regolePista(), ...(t.reg ? cr.regDoc.regole : []), S.SWS.notaMarchio],
    ...(t.reg && cr.regDoc.categorie.length ? { categorie: cr.regDoc.categorie.map(([k]) => k) } : {}),
    formato: 'sws', sws: { versione: S.SWS.versione, categoria: cat, ...valori, kart: t.kart, ...spunte, valida: avvisi.length === 0, ...(t.reg ? { regolamento: cr.regDoc.id } : {}) } };
}
async function salva(c) {
  if (cr.salvo) return;
  const b = cr.bozza, cat = cr.categoria, camp = cr.cosa === 'campionato', tot = b.tappe.length;
  const vuote = b.tappe.findIndex(t => !t.titolo.trim() || !t.giorno);
  if (vuote >= 0) { cr.errore = 'Tappa ' + (vuote + 1) + ': servono titolo e data'; c.ridisegna(); return; }
  cr.salvo = true; cr.errore = ''; c.ridisegna();
  let r;
  try {
    if (camp) r = await c.F.creaCampionatoSws(c.sessione, c.pid, { campionato: { titolo: b.titolo.trim(), descrizione: (b.descrizione || '').trim() || null, stagione: Number(b.stagione) || Number(c.F.oggi().slice(0, 4)), punti: b.punti.map(Number), scarti: Number(b.scarti) || 0,
      stato: 'bozza', sws: { versione: S.SWS.versione, categoria: cat, ...b.spunte, ...(b.tappe[0] && b.tappe[0].reg ? { regolamento: cr.regDoc.id } : {}) } }, tappe: b.tappe.map((t, i) => inGara(t, cat, b.spunte, i + 1, tot)) });
    else r = await c.F.salvaGara(c.sessione, c.pid, inGara(b.tappe[0], cat, b.spunte, 1, 1));
  } catch (e) { r = { ok: false, motivo: e.message }; }
  cr.salvo = false;
  if (!r || !r.ok) { cr.errore = (r && r.motivo) || 'Non salvato'; c.ridisegna(); requestAnimationFrame(() => document.getElementById('sws-errore')?.focus()); return; }
  const nonValide = b.tappe.filter(t => S.verificaTappa(cat, tappaPerVerifica(t), b.spunte).length).length;
  setEsito('gare', (camp ? 'Campionato in Formato SWS creato in bozza · ' + tot + (tot === 1 ? ' tappa' : ' tappe') : 'Tappa in Formato SWS creata in bozza') + (nonValide ? ' · ' + nonValide + ' non valide SWS' : ''));
  chiudiCrea();
  const nk = camp && r.id ? (c.F.campionatiCircuito(c.sessione, c.pid) || []).find(x => x.id === r.id) : null;   // CAMP-PAGINA-01: si apre la pagina del campionato
  const dove = camp ? '#/p/' + c.pid + '/gare' + (nk ? '/campionato/' + nk.slug : '') : '#/p/' + c.pid + '/gare/' + r.id;
  if (location.hash === dove) c.ridisegna(); else c.vai(dove);
}

// ---------- dettaglio di una tappa SWS: validità, promemoria, risultati, esportazione ----------
export function pannelloTappa(c, g, isc, puoCrea, puoSegna) {
  const s = g.sws || {}, cat = s.categoria === 'endurance' ? 'endurance' : 'sprint';
  const spunte = { partner: !!s.partner, kart_sodi: !!s.kart_sodi };
  const avvisi = S.verificaTappa(cat, { sws: s, posti: g.posti, squadra_min: g.squadra_min, squadra_max: g.squadra_max }, spunte, isc.filter(i => ['iscritta', 'presente'].includes(i.stato)).length ? isc.filter(i => ['iscritta', 'presente'].includes(i.stato)) : null);
  const oggi = c.F.oggi(), prom = S.promemoria(g, oggi);
  const salvaSws = async (extra, esito) => {
    const r = await c.F.salvaGara(c.sessione, c.pid, { id: g.id, versione: g.versione, sws: { ...s, ...extra } });
    setEsito('gare', r && r.ok ? esito : 'Non salvato: ' + ((r && r.motivo) || '')); c.ridisegna();
  };
  const presenti = isc.filter(i => i.stato === 'presente');
  const righe = S.righeRisultati(cat, g, isc);
  const tappeGiorno = c.F.gareCircuito(c.sessione, c.pid).filter(x => x.formato === 'sws' && x.giorno === g.giorno && (x.sws || {}).categoria === s.categoria).map(x => ({ iscritti: x.id === g.id ? isc : c.F.iscrittiGara(c.sessione, c.pid, x.id) }));
  const giorno = S.controlliGiorno(cat, tappeGiorno);
  const esito = async (i, e, extra) => { const r = await c.F.segnaEsitoGara(c.sessione, c.pid, i.id, e, extra, g.id); setEsito('gare', r && r.ok ? i.codice + ' · ' + (e ? e.toUpperCase().replace('CLASSIFICATO', 'classificato') : 'salvato') : 'Non registrato: ' + ((r && r.motivo) || '')); c.ridisegna(); };
  return h('section', { class: 'sez', 'data-sws-tappa-dettaglio': '' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Formato SWS · ' + S.SWS[cat].etichetta + (g.prova ? ' · tappa ' + g.prova : ''))),
    h('p', { class: 'piccolo' }, S.SWS.notaMarchio),
    avvisiBox(avvisi, 'sws-avv-dett'),
    h('dl', { class: 'kvs' }, (cat === 'endurance'
      ? [['Durata', s.durata + ' minuti'], ['Cambio pilota', 'ogni ' + s.cambioMin + '-' + s.cambioMax + ' minuti'], ['Guida minima', s.guidaMin + ' minuti a pilota'], ['Kart', s.kart || '—']]
      : [['Prove libere', (s.libere ?? '—') + ' minuti'], ['Qualifica', (s.qualifica ?? '—') + ' minuti'], ['Finale', (s.finale ?? '—') + ' minuti' + (s.indoor ? ' · pista indoor' : '')], ['Kart', s.kart || '—']])
      .map(([k, v]) => h('div', { class: 'kv' }, h('dt', null, k), h('dd', null, v)))),
    prom.length ? h('div', { 'data-sws-promemoria': '', stile: 'display:flex;flex-direction:column;gap:8px' }, prom.map(p => h('div', { class: p.scaduto ? 'avviso' : 'avviso-info', stile: 'display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap' },
      h('span', null, (p.scaduto ? 'In ritardo · ' : 'Promemoria · ') + p.testo), puoCrea ? h('button', { class: 'btn', 'data-sws-fatto': p.k, onClick: () => salvaSws({ [p.k]: oggi }, p.k === 'pubblicata_il' ? 'Segnata come pubblicata su sodiwseries.com' : 'Risultati segnati come caricati') }, 'Fatto') : null))) : null,
    giorno.length ? h('div', { class: 'avviso' }, h('b', null, 'Limiti del giorno SWS'), h('ul', { stile: 'margin:4px 0 0;padding-left:18px' }, giorno.map(x => h('li', null, x)))) : null,
    presenti.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' }, h('h3', { class: 'h-blk', stile: 'font-size:16px' }, 'Risultati SWS'),
      h('div', { class: 'tabella-scorre' }, h('table', { class: 'tab', 'data-sws-risultati': '' },
        h('thead', null, h('tr', null, ['Pos.', cat === 'endurance' ? 'Squadra' : 'Pilota', 'Soprannome', 'Esito', cat === 'endurance' ? 'Ghost' : 'Ghost', 'Punti SWS stimati'].map(t => h('th', null, t)))),
        h('tbody', null, presenti.map(i => {
          const r = righe.find(x => x.piloti === i.piloti) || {};
          return h('tr', { 'data-sws-iscritto': i.id },
            h('td', null, i.esito === 'dnf' ? 'DNF' : i.esito === 'dsq' ? 'DSQ' : i.posizione || '—'),
            h('td', null, i.squadra ? i.squadra + ' · ' + i.piloti.join(', ') : i.piloti[0] || i.codice),
            h('td', null, cat === 'endurance' ? '—' : h('input', { type: 'text', value: (i.sws || {}).soprannome || '', 'aria-label': 'Soprannome di ' + (i.piloti[0] || i.codice), disabled: puoSegna ? null : true, stile: 'width:9em',
              onChange: e => esito(i, null, { soprannome: e.target.value.trim() }) })),
            h('td', null, h('select', { 'aria-label': 'Esito di ' + (i.squadra || i.piloti[0] || i.codice), disabled: puoSegna ? null : true, 'data-sws-esito': i.id, onChange: e => esito(i, e.target.value, null) },
              [['classificato', 'Classificato'], ['dnf', 'DNF'], ['dsq', 'DSQ']].map(([k, t]) => h('option', { value: k, selected: (i.esito || 'classificato') === k ? true : null }, t)))),
            h('td', null, cat === 'endurance'
              ? h('input', { type: 'number', min: 0, max: 10, value: (i.sws || {}).ghost_n || 0, 'aria-label': 'Piloti ghost della squadra ' + i.squadra, stile: 'width:4.5em', disabled: puoSegna ? null : true, onChange: e => esito(i, null, { ghost_n: Number(e.target.value) || 0 }) })
              : h('input', { type: 'checkbox', checked: (i.sws || {}).ghost ? true : null, 'aria-label': (i.piloti[0] || i.codice) + ' senza account SWS (ghost)', disabled: puoSegna ? null : true, onChange: e => esito(i, null, { ghost: e.target.checked }) })),
            h('td', { class: 'num' }, r.punti == null ? '—' : String(r.punti)));
        })))),
      h('p', { class: 'piccolo' }, 'La posizione si segna dall’elenco degli iscritti qui sotto. I punti SWS stimati sono solo informativi: li assegna Sodi. Ghost = pilota senza account SWS.'),
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'btn pieno', id: 'sws-pdf', onClick: () => esportaPdf(c, g, cat, righe) }, 'Esporta PDF · prova del risultato'),
        h('button', { class: 'btn', id: 'sws-csv', onClick: () => scarica(S.csv(cat, g, righe), nomeFile(g, 'csv'), 'text/csv;charset=utf-8') }, 'Esporta CSV per sodiwseries.com')))
      : h('p', { class: 'testo2' }, 'I risultati SWS e l’esportazione compaiono quando segni i presenti, dal giorno della gara.'));
}
export const nomeFile = (g, ext) => 'SWS_' + g.slug + '_' + g.giorno + '.' + ext;
export function scarica(testo, nome, tipo) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(testo instanceof Blob ? testo : new Blob([testo], { type: tipo })); a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
let jspdf = null;
export const caricaPdf = () => jspdf || (jspdf = new Promise((ok, ko) => { if (window.jspdf) return ok(window.jspdf); const s = document.createElement('script'); s.src = new URL('../../vendor/jspdf.umd.min.js', import.meta.url).href; s.onload = () => ok(window.jspdf); s.onerror = ko; document.head.append(s); }));
/** PDF «prova del risultato»: data, gara, circuito, e per ogni riga posizione, nome, cognome e soprannome (o nome completo della squadra) ed esito. */
export async function pdfRisultati(c, g, cat, righe) {
  const { jsPDF } = await caricaPdf();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, m = 16;
  let y = 20;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('Prova del risultato · Formato SWS ' + S.SWS[cat].etichetta, m, y); y += 9;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
  const giorno = g.giorno.split('-').reverse().join('/');
  for (const r of [g.titolo + (g.prova ? ' · tappa ' + g.prova : ''), (g.circuito || c.F.nomePartner(c.pid)) + ' · ' + giorno + ' · ' + g.inizio, 'Partecipanti: ' + righe.length + (cat === 'endurance' ? ' squadre' : ' piloti')]) { doc.text(r, m, y); y += 6; }
  y += 4;
  const col = cat === 'endurance' ? [['Pos.', 16], ['Squadra', 64], ['Piloti', 78], ['Ghost', 20]] : [['Pos.', 16], ['Nome', 44], ['Cognome', 50], ['Soprannome', 44], ['Ghost', 24]];
  const riga = (celle, grassetto) => { let x = m; doc.setFont('helvetica', grassetto ? 'bold' : 'normal'); celle.forEach((t, k) => { doc.text(doc.splitTextToSize(String(t), col[k][1] - 2)[0] || '', x, y); x += col[k][1]; }); y += 7; };
  doc.setFillColor(240, 240, 240); doc.rect(m - 2, y - 5, W - 2 * m + 4, 7, 'F'); riga(col.map(x => x[0]), true);
  for (const r of righe) {
    if (y > 275) { doc.addPage(); y = 20; }
    const pos = r.esito === 'DNF' || r.esito === 'DSQ' ? r.esito : r.posizione || '—';
    riga(cat === 'endurance' ? [pos, r.squadra, r.piloti.join(', '), r.ghostN || 0] : [pos, r.nome, r.cognome, r.soprannome, r.ghost ? 'sì' : 'no']);
    doc.setDrawColor(225, 225, 225); doc.line(m - 2, y - 5, W - m + 2, y - 5);
  }
  y += 6; doc.setFontSize(9); doc.setTextColor(110);
  for (const t of ['Documento generato da KeiPaddock Manager il ' + c.F.oggi().split('-').reverse().join('/') + '. Da allegare al caricamento manuale su sodiwseries.com.', S.SWS.notaMarchio])
    doc.splitTextToSize(t, W - 2 * m).forEach(l => { doc.text(l, m, y); y += 5; });
  return doc;
}
async function esportaPdf(c, g, cat, righe) {
  try { const doc = await pdfRisultati(c, g, cat, righe); scarica(doc.output('blob'), nomeFile(g, 'pdf'), 'application/pdf'); }
  catch (e) { setEsito('gare', 'PDF non creato: ' + e.message); c.ridisegna(); }
}

/** Etichetta del campionato nella lista: formato e validità. */
export function etichettaCampionato(k) {
  if (k.formato !== 'sws') return null;
  const s = k.sws || {}, ok = s.partner && s.kart_sodi;
  return h('span', { class: 'piccolo', 'data-sws-camp': k.slug }, 'Formato SWS ' + (s.categoria === 'endurance' ? 'Endurance' : 'Sprint') + (ok ? '' : ' · non valida SWS (mancano i controlli SWS)'));
}
