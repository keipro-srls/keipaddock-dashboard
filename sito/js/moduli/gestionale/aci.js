// KeiPaddock Manager · Gare e campionati → «Crea» nel formato basato sul RDSK ACI 2026 (KPD-ACI-01, Salvo 11/12/2026).
// Tipo di manifestazione, formato, classi e tappe → bozza precompilata e modificabile, avvisi, promemoria, bozza di RPG in PDF, risultati in PDF e CSV.
// Le regole stanno in core/aci_2026.js. Nessun logo ACI Sport: solo la dicitura e la nota che il regolamento va approvato da ACI.
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import * as A from '../../core/aci_2026.js';
import { setEsito } from './_voce.js';
import { cr, chiudiCrea, caricaPdf, scarica, nomeFile } from './sws.js';

const N = (x) => (String(x ?? '').trim() === '' ? null : Number(String(x).replace(',', '.')));
const radio = (nome, valore, opzioni, onScegli, pref) => h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': nome },
  opzioni.map(([k, t, sotto]) => h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': valore === k ? 'true' : 'false', 'data-crea': pref + '-' + k, onClick: () => onScegli(k),
    stile: 'display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:56px' }, h('b', null, t), sotto ? h('span', { stile: 'font-size:13px' }, sotto) : null)));
const lunghezzaPista = (c) => { const p = c.F.pistaCircuito ? c.F.pistaCircuito(c.pid) : null; return (p && p.lunghezza) || (c.dati && c.dati.sede && c.dati.sede.portale && c.dati.sede.portale.lunghezza) || ''; };
const sprintAgonistica = () => cr.manif === 'agonistica' && cr.aciFormato === 'sprint';

// ---------- passi 3 e 4 del flusso «Crea» ----------
export function passiAci(c, editorPunti) {
  const out = [];
  out.push(h('fieldset', { class: 'campo' }, h('legend', null, '3 · Formato ACI Sport'),
    h('p', { class: 'piccolo', stile: 'margin:0 0 8px' }, A.ACI.nota),
    h('p', { class: 'testo2', stile: 'margin:6px 0' }, 'Tipo di manifestazione'),
    radio('Tipo di manifestazione', cr.manif, Object.entries(A.ACI.manifestazioni).map(([k, m]) => [k, m.etichetta, m.sotto]), k => { cr.manif = k; cr.classi = []; cr.bozza = null; c.ridisegna(); }, 'manif'),
    h('p', { class: 'testo2', stile: 'margin:12px 0 6px' }, 'Formato'),
    radio('Formato ACI', cr.aciFormato, Object.entries(A.ACI.formati).map(([k, f]) => [k, f.etichetta, f.sotto]), k => { cr.aciFormato = k; cr.bozza = null; c.ridisegna(); }, 'aciformato'),
    cr.manif ? h('fieldset', { class: 'campo', stile: 'margin-top:12px' }, h('legend', null, 'Classi (RDSK 2026, massa minima)'),
      h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 12px' }, A.classiPer(cr.manif).map(k => h('label', { stile: 'display:flex;gap:8px;align-items:center;min-height:40px' },
        h('input', { type: 'checkbox', 'data-classe': k.k, checked: cr.classi.includes(k.k) ? true : null, onChange: e => { cr.classi = e.target.checked ? [...cr.classi, k.k] : cr.classi.filter(x => x !== k.k); cr.bozza = null; } }),
        h('span', null, k.nome + (k.massa ? ' · ' + k.massa + ' kg' : ''))))) ) : null,
    cr.cosa === 'campionato' ? h('div', { class: 'campo', stile: 'max-width:240px;margin-top:10px' }, h('label', { for: 'aci-ntappe' }, 'Numero di tappe (1-' + A.ACI.tappeMax + ')'),
      h('input', { id: 'aci-ntappe', type: 'number', min: 1, max: A.ACI.tappeMax, inputmode: 'numeric', value: cr.tappe, onInput: e => { cr.tappe = e.target.value; } })) : null,
    cr.manif && cr.aciFormato ? h('div', { stile: 'margin-top:12px' }, h('button', { class: 'btn pieno', id: 'aci-genera', onClick: () => genera(c) }, cr.bozza ? 'Rigenera la bozza' : 'Genera la bozza')) : null,
    cr.errore && !cr.bozza ? h('p', { class: 'avviso', role: 'alert' }, cr.errore) : null));
  if (cr.bozza) out.push(bozza(c, editorPunti));
  return out;
}
function genera(c) {
  if (!cr.classi.length) { cr.errore = 'Scegli almeno una classe'; c.ridisegna(); return; }
  const tot = cr.cosa === 'campionato' ? Math.max(1, Math.min(A.ACI.tappeMax, Number(cr.tappe) || 1)) : 1;
  const anno = Number(c.F.oggi().slice(0, 4)) + 1, lung = lunghezzaPista(c);
  const titolo = (cr.manif === 'ridotto' ? 'Serie Rental ' : 'Trofeo ') + c.F.nomePartner(c.pid) + ' ' + anno;
  cr.bozza = { titolo, stagione: String(anno), punti: A.ACI.punti.tabella.map(String), scarti: String(tot > 1 ? Math.min(A.ACI.scartiPredefiniti, tot - 1) : 0), premi: '',
    tappe: Array.from({ length: tot }, (_, i) => ({ titolo: titolo + (tot > 1 ? ' · prova ' + (i + 1) : ''), giorno: M.piuGiorni(c.F.oggi(), 60 + i * 28), giorni: '1', inizio: '08:00',
      quota: '', posti: '34', lunghezza: lung ? String(lung) : '', capienza: '', aci: A.propostaTappa(cr.manif, cr.aciFormato, cr.classi) })) };
  cr.errore = ''; cr.passo = 4; c.ridisegna();
}
function bozza(c, editorPunti) {
  const b = cr.bozza, camp = cr.cosa === 'campionato';
  const campo = (obj, k, id, et, opz = {}) => h('div', { class: 'campo' }, h('label', { for: id }, et),
    h('input', { id, type: opz.tipo || 'text', inputmode: opz.im || null, value: obj[k] ?? '', onInput: e => { obj[k] = e.target.value; if (opz.vivo) aggiorna(); } }), opz.nota ? h('span', { class: 'piccolo' }, opz.nota) : null);
  return h('section', { class: 'sez', 'data-aci-bozza': '' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, '4 · Bozza ' + (camp ? 'del campionato' : 'della gara') + ' · ' + A.ACI.manifestazioni[cr.manif].etichetta + ' ' + A.ACI.formati[cr.aciFormato].etichetta)),
    h('p', { class: 'testo2' }, 'Precompilata con il RDSK 2026 e modificabile. Gli avvisi non bloccano: il Regolamento Particolare di Gara lo approva ACI Sport.'),
    camp ? h('div', { class: 'griglia2' }, campo(b, 'titolo', 'aci-titolo', 'Titolo della serie'), campo(b, 'stagione', 'aci-stagione', 'Stagione', { im: 'numeric' })) : null,
    camp ? h('div', { class: 'campo', stile: 'max-width:320px' }, h('label', { for: 'aci-scarti' }, 'Risultati scartati in classifica'),
      h('input', { id: 'aci-scarti', type: 'number', min: 0, max: 5, value: b.scarti, onInput: e => { b.scarti = e.target.value; } }), h('span', { class: 'piccolo' }, 'Si sommano i migliori risultati: tutte le prove meno gli scarti.')) : null,
    h('details', { class: 'pannello', stile: 'padding:12px' }, h('summary', null, 'Tabella punti (modificabile)'),
      h('p', { class: 'avviso', stile: 'margin:8px 0' }, 'Tabella provvisoria: va trascritta dall’art. 15 del Campionato Italiano e confrontata con l’originale (nel PDF è un’immagine).'),
      editorPunti(c, b, 'acp'), h('p', { class: 'piccolo' }, 'Punti solo a chi ha percorso almeno il 50% della distanza; classe non costituita al 50%.')),
    campo(b, 'premi', 'aci-premi', 'Premi', { nota: 'Facoltativo. Senza: premi d’onore ai primi tre di ogni classe.' }),
    h('div', { 'data-aci-promemoria': '', class: 'pannello', stile: 'padding:12px' }, h('b', null, 'Adempimenti dell’organizzatore'),
      h('ul', { stile: 'margin:6px 0 0;padding-left:18px' }, A.promemoria(camp && b.tappe.length > 1).map(p => h('li', null, p.testo)))),
    h('div', { stile: 'display:flex;flex-direction:column;gap:12px' }, b.tappe.map((t, i) => schedaTappa(t, i, campo))),
    cr.errore ? h('p', { class: 'avviso', role: 'alert', id: 'aci-errore', tabindex: '-1' }, cr.errore) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn', id: 'aci-rpg-bozza', onClick: () => pdfRpg(c, datiRpg(c, b.tappe[0], 0)) }, 'Bozza di RPG (PDF)'),
      h('button', { class: 'btn pieno', id: 'aci-salva', 'aria-disabled': cr.salvo ? 'true' : null, onClick: () => salva(c) }, cr.salvo ? 'Salvataggio…' : camp ? 'Crea il campionato in bozza' : 'Crea la gara in bozza')),
    h('p', { class: 'piccolo' }, A.ACI.nota));
}
const tappaVerifica = (t) => ({ aci: t.aci, classi: cr.classi, lunghezza: N(t.lunghezza), capienza: N(t.capienza) });
function avvisiBox(avvisi, id) {
  return h('div', { id, 'data-aci-avvisi': '', role: 'status' }, avvisi.length ? h('div', { class: 'avviso' }, h('b', null, 'Da controllare'),
    h('ul', { stile: 'margin:4px 0 0;padding-left:18px' }, avvisi.map(a => h('li', null, a)))) : h('p', { class: 'avviso-ok', stile: 'margin:0' }, 'Nessun avviso sul formato'));
}
function tabellaDistanze(t, i) {
  const righe = A.distanzeInGiri(t.aci, N(t.lunghezza));
  return h('div', { id: 'aci-dist-' + i, 'data-aci-distanze': '' }, h('div', { class: 'tabella-scorre' }, h('table', { class: 'tab' },
    h('thead', null, h('tr', null, ['Classe', 'Manche', 'Prefinale', 'Finale'].map(x => h('th', null, x)))),
    h('tbody', null, righe.map(r => h('tr', { 'data-aci-classe': r.k }, h('td', null, r.nome), ['manche', 'prefinale', 'finale'].map(s => h('td', null,
      h('input', { type: 'number', min: 1, step: 1, value: r[s].km, 'aria-label': r.nome + ' · ' + s + ' in km', id: 'aci-t' + i + '-' + r.k + '-' + s, stile: 'width:5em',
        onInput: e => { t.aci.distanze[r.k][s] = N(e.target.value); aggiorna(); } }), ' km · ', h('b', { 'data-giri': s }, r[s].giri == null ? '— giri' : r[s].giri + ' giri')))))))),
    h('p', { class: 'piccolo' }, 'Giri = distanza ÷ lunghezza della pista, per difetto (le distanze del regolamento sono massime). ' + Object.values(A.ACI.distanze).filter((d, j, a) => a.indexOf(d) === j).map(d => d.fonte).filter((x, j, a) => a.indexOf(x) === j).join('; ') + '.'));
}
function programmaBox(t, i) {
  const n = cr.classi.length ? 0 : 0;
  return h('details', { class: 'pannello', stile: 'padding:12px', id: 'aci-prog-' + i, open: i === 0 ? true : null, 'data-aci-programma': '' }, h('summary', null, 'Programma della giornata' + (n ? '' : '')),
    h('ol', { stile: 'margin:6px 0 0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:2px' },
      A.programma(cr.manif, cr.aciFormato, t.aci, cr.classi, t.inizio, { batterie: batterieDi(t).servono === true }).map(([o, x]) => h('li', null, h('b', { stile: 'font-variant-numeric:tabular-nums' }, o), ' ', x))));
}
const batterieDi = (t) => A.batterie(N(t.posti) || 0, N(t.capienza), !!t.aci.recuperi);
/** Aggiorna giri, programma e avvisi senza ridisegnare la pagina. */
function aggiorna() {
  const b = cr.bozza; if (!b) return;
  b.tappe.forEach((t, i) => {
    const d = document.getElementById('aci-dist-' + i); if (d) d.querySelectorAll('tr[data-aci-classe]').forEach(tr => {
      const r = A.distanzeInGiri(t.aci, N(t.lunghezza)).find(x => x.k === tr.dataset.aciClasse);
      if (r) tr.querySelectorAll('b[data-giri]').forEach(el => { const g = r[el.dataset.giri].giri; el.textContent = g == null ? '— giri' : g + ' giri'; });
    });
    const p = document.getElementById('aci-prog-' + i); if (p) { const aperto = p.open; const nuovo = programmaBox(t, i); nuovo.open = aperto; p.replaceWith(nuovo); }
    const a = document.getElementById('aci-avv-' + i); if (a) a.replaceWith(avvisiBox(A.verificaTappa(cr.manif, cr.aciFormato, tappaVerifica(t)), 'aci-avv-' + i));
    const ch = document.getElementById('aci-chiude-' + i); if (ch) ch.textContent = testoChiusura(t);
  });
}
const testoChiusura = (t) => { const x = A.chiusuraIscrizioni(t.giorno, t.giorni); return x ? 'Chiusura iscrizioni: entro le ' + x.ora + ' del ' + M.dataBreve(x.giorno) : ''; };
function schedaTappa(t, i, campo) {
  const v = t.aci, p = 'aci-t' + i;
  const val = (k, et, opz = {}) => h('div', { class: 'campo compatto' }, h('label', { for: p + '-' + k }, et),
    h('input', { id: p + '-' + k, type: 'number', min: 0, inputmode: 'numeric', value: v[k] ?? '', onInput: e => { v[k] = N(e.target.value); aggiorna(); } }));
  const spunta = (k, et) => h('label', { stile: 'display:flex;gap:8px;align-items:center;min-height:44px' }, h('input', { type: 'checkbox', id: p + '-' + k, checked: v[k] ? true : null, onChange: e => { v[k] = e.target.checked; aggiorna(); } }), et);
  const formato = sprintAgonistica()
    ? [h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' },
        val('qualifica', 'Qualifiche (minuti)'), val('giriQualifica', 'Giri cronometrati minimi'), val('maxKart', 'Kart per turno di qualifica'), val('manche', 'Manche')),
       h('div', { stile: 'display:flex;gap:16px;flex-wrap:wrap' }, spunta('recuperi', 'Batterie con recuperi (capienza − 6 + 6 dai recuperi)'), spunta('gomme_limite', A.ACI.gomme.testo)),
       tabellaDistanze(t, i)]
    : [h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' },
        val('durata', 'Durata (minuti)'), cr.aciFormato === 'endurance' ? val('cambioMin', 'Cambio pilota · da (min)') : null, cr.aciFormato === 'endurance' ? val('cambioMax', 'Cambio pilota · a (min)') : null,
        cr.aciFormato === 'endurance' ? val('guidaMin', 'Guida minima a pilota (min)') : null),
       h('div', { stile: 'display:flex;gap:16px;flex-wrap:wrap' }, spunta('kart_forniti', 'Kart forniti dall’organizzatore (Serie Rental)'), spunta('gomme_limite', A.ACI.gomme.testo)),
       h('p', { class: 'piccolo' }, 'Classifica per giri percorsi nel tempo stabilito.')];
  return h('div', { class: 'pannello', stile: 'padding:14px;display:flex;flex-direction:column;gap:10px', 'data-aci-tappa': i + 1 },
    h('b', null, cr.cosa === 'campionato' ? 'Prova ' + (i + 1) : 'Gara'),
    campo(t, 'titolo', p + '-titolo', 'Titolo'),
    h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' },
      campo(t, 'giorno', p + '-giorno', 'Data (giorno di gara)', { tipo: 'date', vivo: true }),
      h('div', { class: 'campo' }, h('label', { for: p + '-giorni' }, 'Durata'), h('select', { id: p + '-giorni', onChange: e => { t.giorni = e.target.value; aggiorna(); } },
        [['1', '1 giorno'], ['2', '2 giorni']].map(([k, x]) => h('option', { value: k, selected: t.giorni === k ? true : null }, x)))),
      campo(t, 'inizio', p + '-inizio', 'Inizio', { tipo: 'time', vivo: true }), campo(t, 'quota', p + '-quota', 'Quota (€)', { im: 'decimal' }),
      campo(t, 'posti', p + '-posti', cr.aciFormato === 'endurance' ? 'Squadre ammesse' : 'Posti', { im: 'numeric', vivo: true }),
      campo(t, 'lunghezza', p + '-lunghezza', 'Lunghezza pista (m)', { im: 'decimal', vivo: true }),
      campo(t, 'capienza', p + '-capienza', 'Capienza (kart)', { im: 'numeric', vivo: true, nota: 'dal certificato di omologazione' })),
    h('p', { class: 'piccolo', id: 'aci-chiude-' + i, stile: 'margin:0' }, testoChiusura(t)),
    formato,
    h('div', { class: 'piccolo' }, 'Licenze: ' + cr.classi.map(k => { const x = A.classe(k); return x.nome + ' ' + x.licenza; }).join(' · ') + '. Il pilota dichiara la licenza all’iscrizione.'),
    programmaBox(t, i),
    avvisiBox(A.verificaTappa(cr.manif, cr.aciFormato, tappaVerifica(t)), 'aci-avv-' + i));
}
function tipoGara() {
  if (cr.aciFormato === 'endurance') return { tipo: 'squadre', mezzo: cr.manif === 'ridotto' ? 'circuito' : 'proprio', licenza_aci: cr.manif === 'agonistica' };
  return cr.manif === 'agonistica' ? { tipo: 'agonistica', mezzo: 'proprio', licenza_aci: true } : { tipo: 'rental', mezzo: 'circuito', licenza_aci: false };
}
function inGara(t, n, tot) {
  const q = N(t.quota), tg = tipoGara(), b = cr.bozza;
  return { titolo: t.titolo.trim(), sottotitolo: (tot > 1 ? 'Prova ' + n + ' di ' + tot + ' · ' : '') + A.ACI.nome, ...tg, giorno: t.giorno, inizio: t.inizio, posti: N(t.posti),
    quota_cent: q == null || Number.isNaN(q) ? null : Math.round(q * 100), aliquota_iva: 22,
    squadra_min: tg.tipo === 'squadre' ? A.ACI.endurance.squadraMin : null, squadra_max: tg.tipo === 'squadre' ? A.ACI.endurance.squadraMax : null,
    categorie: cr.classi.map(k => A.classe(k).nome), formula: A.ACI.formati[cr.aciFormato].etichetta + ' · ' + A.ACI.manifestazioni[cr.manif].etichetta,
    programma: A.programma(cr.manif, cr.aciFormato, t.aci, cr.classi, t.inizio, { batterie: batterieDi(t).servono === true }), regole: [A.ACI.nota],
    formato: 'aci', aci: { versione: A.ACI.versione, manifestazione: cr.manif, formato: cr.aciFormato, classi: cr.classi, ...t.aci, giorni: Number(t.giorni) || 1,
      lunghezza: N(t.lunghezza), capienza: N(t.capienza), punti: b.punti.map(Number), scarti: N(b.scarti) || 0, premi: b.premi || '' } };
}
async function salva(c) {
  if (cr.salvo) return;
  const b = cr.bozza, camp = cr.cosa === 'campionato', tot = b.tappe.length;
  const vuote = b.tappe.findIndex(t => !t.titolo.trim() || !t.giorno);
  if (vuote >= 0) { cr.errore = 'Prova ' + (vuote + 1) + ': servono titolo e data'; c.ridisegna(); return; }
  cr.salvo = true; cr.errore = ''; c.ridisegna();
  let r;
  try {
    if (camp) r = await c.F.creaCampionatoFormato(c.sessione, c.pid, 'aci', { campionato: { titolo: b.titolo.trim(), stagione: Number(b.stagione) || Number(c.F.oggi().slice(0, 4)),
      punti: b.punti.map(Number), scarti: Math.max(0, Math.min(5, Number(b.scarti) || 0)), stato: 'bozza', aci: { versione: A.ACI.versione, manifestazione: cr.manif, formato: cr.aciFormato, classi: cr.classi } },
      tappe: b.tappe.map((t, i) => inGara(t, i + 1, tot)) });
    else r = await c.F.salvaGara(c.sessione, c.pid, inGara(b.tappe[0], 1, 1));
  } catch (e) { r = { ok: false, motivo: e.message }; }
  cr.salvo = false;
  if (!r || !r.ok) { cr.errore = (r && r.motivo) || 'Non salvato'; c.ridisegna(); requestAnimationFrame(() => document.getElementById('aci-errore')?.focus()); return; }
  setEsito('gare', camp ? 'Campionato ACI creato in bozza · ' + tot + (tot === 1 ? ' prova' : ' prove') : 'Gara ACI creata in bozza');
  chiudiCrea();
  const nk = camp && r.id ? (c.F.campionatiCircuito(c.sessione, c.pid) || []).find(x => x.id === r.id) : null;   // CAMP-PAGINA-01: si apre la pagina del campionato
  const dove = camp ? '#/p/' + c.pid + '/gare' + (nk ? '/campionato/' + nk.slug : '') : '#/p/' + c.pid + '/gare/' + r.id;
  if (location.hash === dove) c.ridisegna(); else c.vai(dove);
}

// ---------- RPG ----------
function datiRpg(c, t, i, g = null) {
  const b = cr.bozza || {}, x = g ? g.aci : null;
  return { titolo: g ? g.titolo : t.titolo, organizzatore: c.F.nomePartner(c.pid), circuito: g ? (g.circuito || c.F.nomePartner(c.pid)) : c.F.nomePartner(c.pid),
    giorno: g ? g.giorno : t.giorno, giorni: g ? x.giorni : t.giorni, inizio: g ? g.inizio : t.inizio, manif: g ? x.manifestazione : cr.manif, formato: g ? x.formato : cr.aciFormato,
    classi: g ? x.classi : cr.classi, v: g ? x : { ...t.aci, punti: (b.punti || []).map(Number), scarti: N(b.scarti) }, lunghezza: g ? x.lunghezza : N(t.lunghezza), capienza: g ? x.capienza : N(t.capienza),
    quota: g ? (g.quota_cent ? (g.quota_cent / 100).toFixed(2).replace('.', ',') : '') : t.quota, premi: g ? x.premi : b.premi,
    serie: g ? !!g.campionato : cr.cosa === 'campionato' && (b.tappe || []).length > 1, tappe: g ? (g.tappeTot || 1) : (b.tappe || []).length };
}
export async function rpgDoc(d) {
  const { jsPDF } = await caricaPdf();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), W = 210, m = 18, L = W - 2 * m; let y = 20;
  const riga = (t, opz = {}) => { doc.setFont('helvetica', opz.b ? 'bold' : 'normal'); doc.setFontSize(opz.s || 10.5); for (const l of doc.splitTextToSize(String(t), L - (opz.r || 0))) { if (y > 280) { doc.addPage(); y = 20; } doc.text(l, m + (opz.r || 0), y); y += (opz.s || 10.5) * 0.48; } };
  doc.setTextColor(20); riga('BOZZA DI REGOLAMENTO PARTICOLARE DI GARA', { b: true, s: 16 }); y += 2;
  riga(d.titolo, { b: true, s: 13 }); riga(A.ACI.nome + ' · da sottoporre all’approvazione di ACI Sport', { s: 10 }); y += 4;
  for (const [tit, righe] of A.rpg(d)) { y += 2; riga(tit, { b: true, s: 12 }); y += 1; for (const r of righe) { riga(r, { r: 2 }); y += 1; } }
  y += 6; doc.setTextColor(110); riga(A.ACI.nota, { s: 9 }); riga('Riferimenti: ' + A.ACI.riferimenti.join(' · ') + '. Generato da KeiPaddock Manager. Nessun logo ACI Sport.', { s: 9 });
  const n = doc.getNumberOfPages(); for (let k = 1; k <= n; k++) { doc.setPage(k); doc.setFontSize(8); doc.setTextColor(140); doc.text('Bozza · pagina ' + k + ' di ' + n, W - m, 290, { align: 'right' }); }
  return doc;
}
async function pdfRpg(c, d, g = null) {
  try { const doc = await rpgDoc(d); scarica(doc.output('blob'), g ? nomeFile(g, 'pdf').replace('SWS_', 'RPG_') : 'RPG_bozza_' + (d.giorno || '') + '.pdf', 'application/pdf'); }
  catch (e) { setEsito('gare', 'PDF non creato: ' + e.message); c.ridisegna(); }
}

// ---------- dettaglio di una gara ACI ----------
export function pannelloAci(c, g, isc, puoCrea, puoSegna) {
  const x = g.aci || {}, attivi = isc.filter(i => ['iscritta', 'presente'].includes(i.stato));
  const perClasse = {}; for (const i of attivi) { const k = (A.classe(i.categoria) || {}).k || i.categoria; perClasse[k] = (perClasse[k] || 0) + 1; }
  const avvisi = A.verificaTappa(x.manifestazione, x.formato, { aci: x, classi: x.classi || [], lunghezza: x.lunghezza, capienza: x.capienza }, attivi.length ? perClasse : null);
  const ch = A.chiusuraIscrizioni(g.giorno, x.giorni);
  const tappe = g.campionato ? c.F.gareCircuito(c.sessione, c.pid).filter(y => y.campionato === g.campionato) : [g];
  const presenti = isc.filter(i => i.stato === 'presente');
  const salvaAci = async (i, dati) => { const r = await c.F.segnaAciGara(c.sessione, c.pid, i.id, dati, g.id); setEsito('gare', r && r.ok ? (i.piloti[0] || i.codice) + ' · salvato' : 'Non registrato: ' + ((r && r.motivo) || '')); c.ridisegna(); };
  const esito = async (i, e) => { const r = await c.F.segnaEsitoGara(c.sessione, c.pid, i.id, e, null, g.id); setEsito('gare', r && r.ok ? (i.piloti[0] || i.codice) + ' · ' + e.toUpperCase().replace('CLASSIFICATO', 'classificato') : 'Non registrato: ' + ((r && r.motivo) || '')); c.ridisegna(); };
  const inp = (i, k, et, w = '5em') => h('input', { type: 'text', value: Array.isArray((i.aci || {})[k]) ? i.aci[k].join(' / ') : ((i.aci || {})[k] ?? ''), 'aria-label': et + ' · ' + (i.piloti[0] || i.codice), stile: 'width:' + w,
    disabled: puoSegna ? null : true, onChange: e => salvaAci(i, { [k]: k === 'manche' ? e.target.value.split('/').map(s => N(s)).filter(n => n != null) : (['numero', 'prefinale', 'giri'].includes(k) ? N(e.target.value) : e.target.value.trim()) }) });
  return h('section', { class: 'sez', 'data-aci-dettaglio': '' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, A.ACI.nome + (g.prova ? ' · prova ' + g.prova : ''))),
    h('p', { class: 'piccolo' }, A.ACI.nota),
    h('dl', { class: 'kvs' }, [['Manifestazione', (A.ACI.manifestazioni[x.manifestazione] || {}).etichetta || '—'], ['Formato', (A.ACI.formati[x.formato] || {}).etichetta || '—'],
      ['Classi', (x.classi || []).map(k => (A.classe(k) || { nome: k }).nome).join(', ') || '—'], ['Chiusura iscrizioni', ch ? ch.ora + ' del ' + M.dataBreve(ch.giorno) : '—'],
      ['Pista', (x.lunghezza ? x.lunghezza + ' m' : 'lunghezza mancante') + (x.capienza ? ' · capienza ' + x.capienza : '')]].map(([k, v]) => h('div', { class: 'kv' }, h('dt', null, k), h('dd', null, v)))),
    x.formato === 'sprint' && x.manifestazione === 'agonistica' ? h('div', { class: 'tabella-scorre' }, h('table', { class: 'tab', 'data-aci-distanze': '' },
      h('thead', null, h('tr', null, ['Classe', 'Manche', 'Prefinale', 'Finale'].map(t => h('th', null, t)))),
      h('tbody', null, A.distanzeInGiri(x, x.lunghezza).map(r => h('tr', null, h('td', null, r.nome), ['manche', 'prefinale', 'finale'].map(s => h('td', null, r[s].km + ' km · ' + (r[s].giri ?? '—') + ' giri'))))))) : null,
    attivi.length ? h('div', { 'data-aci-classi': '' }, h('b', null, 'Costituzione delle classi'), h('ul', { stile: 'margin:4px 0 0;padding-left:18px' }, (x.classi || []).map(k => {
      const n = perClasse[k] || 0, r = A.costituzione(k, n); return h('li', null, (A.classe(k) || { nome: k }).nome + ' · ' + n + ' kart · ' + (r.avviso || 'costituita')); }))) : null,
    h('div', { id: 'aci-avv-dett' }, avvisiBox(avvisi, 'aci-avv-dett-in')),
    h('div', { class: 'pannello', stile: 'padding:12px', 'data-aci-promemoria': '' }, h('b', null, 'Adempimenti dell’organizzatore'),
      h('ul', { stile: 'margin:6px 0 0;padding-left:18px' }, A.promemoria(!!g.campionato).map(p => h('li', null, p.testo)))),
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn', id: 'aci-rpg', onClick: () => pdfRpg(c, datiRpg(c, null, 0, { ...g, tappeTot: tappe.length }), g) }, 'Bozza di RPG (PDF)')),
    presenti.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:8px' }, h('h3', { class: 'h-blk', stile: 'font-size:16px' }, 'Risultati'),
      h('div', { class: 'tabella-scorre' }, h('table', { class: 'tab', 'data-aci-risultati': '' },
        h('thead', null, h('tr', null, ['Classe', 'N.', 'Pilota', 'Qualifica', 'Manche', 'Prefinale', 'Giri', 'Esito', 'Punti'].map(t => h('th', null, t)))),
        h('tbody', null, presenti.map(i => {
          const k = (A.classe(i.categoria) || {}).k, stessa = presenti.filter(y => y.categoria === i.categoria), primo = Math.max(0, ...stessa.map(y => N((y.aci || {}).giri) || 0));
          const fatt = A.costituzione(k, stessa.length).fattore, pt = i.esito && i.esito !== 'classificato' ? 0 : A.puntiGara(i.posizione, N((i.aci || {}).giri) || 0, primo, fatt, x.punti || undefined);
          return h('tr', { 'data-aci-iscritto': i.id }, h('td', null, (A.classe(i.categoria) || { nome: i.categoria || '—' }).nome), h('td', null, inp(i, 'numero', 'Numero di gara', '3.5em')),
            h('td', null, i.squadra ? i.squadra + ' · ' + i.piloti.join(', ') : i.piloti[0] || i.codice), h('td', null, inp(i, 'qualifica', 'Tempo di qualifica', '6em')),
            h('td', null, inp(i, 'manche', 'Piazzamenti di manche (es. 1 / 3)')), h('td', null, inp(i, 'prefinale', 'Posizione in Prefinale', '3.5em')), h('td', null, inp(i, 'giri', 'Giri in Finale', '3.5em')),
            h('td', null, h('select', { 'aria-label': 'Esito di ' + (i.piloti[0] || i.codice), disabled: puoSegna ? null : true, 'data-aci-esito': i.id, onChange: e => esito(i, e.target.value) },
              [['classificato', 'Classificato'], ['dnf', 'Non classificato'], ['dsq', 'Squalificato']].map(([v, t]) => h('option', { value: v, selected: (i.esito || 'classificato') === v ? true : null }, t)))),
            h('td', { class: 'num' }, String(pt)));
        })))),
      h('p', { class: 'piccolo' }, 'La posizione in Finale si segna dall’elenco degli iscritti. Punti solo con almeno il 50% dei giri del primo della classe; classe non costituita al 50%.'),
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'btn pieno', id: 'aci-pdf', onClick: () => pdfRisultati(c, g, presenti) }, 'Risultati in PDF'),
        h('button', { class: 'btn', id: 'aci-csv', onClick: () => scarica(A.csv(A.righeRisultati(presenti)), nomeFile(g, 'csv').replace('SWS_', 'ACI_'), 'text/csv;charset=utf-8') }, 'Risultati in CSV'),
        g.campionato ? h('button', { class: 'btn', id: 'aci-camp-csv', onClick: () => scarica(csvCampionato(c, g, tappe), 'ACI_classifica_' + g.campionato + '.csv', 'text/csv;charset=utf-8') }, 'Classifica di campionato (CSV)') : null))
      : h('p', { class: 'testo2' }, 'I risultati compaiono quando segni i presenti, dal giorno della gara.'));
}
function csvCampionato(c, g, tappe) {
  const x = g.aci || {}, ris = [];
  for (const t of tappe) { const pr = c.F.iscrittiGara(c.sessione, c.pid, t.id).filter(i => i.stato === 'presente');
    for (const i of pr) { const stessa = pr.filter(y => y.categoria === i.categoria), primo = Math.max(0, ...stessa.map(y => N((y.aci || {}).giri) || 0));
      ris.push({ pilota: (i.categoria || '') + ' · ' + (i.squadra || i.piloti[0] || i.codice), punti: i.esito && i.esito !== 'classificato' ? 0 : A.puntiGara(i.posizione, N((i.aci || {}).giri) || 0, primo, A.costituzione((A.classe(i.categoria) || {}).k, stessa.length).fattore, x.punti || undefined) }); } }
  const cl = A.classificaCampionato(ris, tappe.length, x.scarti ?? A.ACI.scartiPredefiniti);
  return '﻿' + ['posizione;classe e pilota;punti;risultati contati;prove', ...cl.map((r, n) => [n + 1, r.pilota, r.punti, r.contati, r.prove].join(';'))].join('\r\n');
}
async function pdfRisultati(c, g, presenti) {
  try {
    const { jsPDF } = await caricaPdf(), doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' }), m = 14; let y = 18;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('Risultati · ' + g.titolo, m, y); y += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text((g.circuito || c.F.nomePartner(c.pid)) + ' · ' + g.giorno.split('-').reverse().join('/') + ' · ' + A.ACI.nome, m, y); y += 8;
    const col = [['Classe', 34], ['N.', 12], ['Nome', 34], ['Cognome', 40], ['Licenza', 28], ['Qualifica', 26], ['Manche', 26], ['Prefinale', 22], ['Finale', 20], ['Giri', 16]];
    const r = (celle, b) => { let x = m; doc.setFont('helvetica', b ? 'bold' : 'normal'); celle.forEach((t, k) => { doc.text(String(t ?? ''), x, y); x += col[k][1]; }); y += 6; };
    doc.setFillColor(240, 240, 240); doc.rect(m - 2, y - 4.5, 262, 6.5, 'F'); r(col.map(x => x[0]), true);
    for (const x of A.righeRisultati(presenti)) { if (y > 195) { doc.addPage(); y = 18; } r([x.classe, x.numero, x.nome, x.cognome, x.licenza, x.qualifica, x.manche, x.prefinale, x.finale, x.giri]); }
    y += 4; doc.setFontSize(8.5); doc.setTextColor(110); doc.text(A.ACI.nota, m, y);
    scarica(doc.output('blob'), nomeFile(g, 'pdf').replace('SWS_', 'ACI_'), 'application/pdf');
  } catch (e) { setEsito('gare', 'PDF non creato: ' + e.message); c.ridisegna(); }
}
export function etichettaAci(k) {
  if (k.formato !== 'aci') return null;
  const x = k.aci || {};
  return h('span', { class: 'piccolo', 'data-aci-camp': k.slug }, 'Formato ACI · ' + ((A.ACI.manifestazioni[x.manifestazione] || {}).etichetta || '') + ' ' + ((A.ACI.formati[x.formato] || {}).etichetta || ''));
}
