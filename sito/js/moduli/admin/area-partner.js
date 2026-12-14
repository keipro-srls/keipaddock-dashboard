// AREA-02 (Salvo 14/12/2026 18:50): schermate della Direzione per l'area unica keipaddock.com/#/area.
// Scout › «Piste segnalate e commissioni»: avanza le segnalazioni, registra commissioni maturate, pagate o stornate.
// Piste, Professionisti e Scout › «Fatture e documenti»: fatture, note di credito e altri documenti che il partner vede nella sua area.
// Solo Direzione e Amministratore; il database ricontrolla (keipaddock._esigi_dir). Nessun invio: il partner li legge nell'area.
import { h, stato, conferma } from '../../core/ui.js';
import * as AF from '../../core/area-fonte.js';
import { testa } from './_kp.js';

const dir = (c) => c.sessione && ['dir', 'adm'].includes(c.sessione.interno);
const box = 'display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:16px;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.06)';
const euro = (c) => c == null ? '—' : (c / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const data = (d) => d ? new Date(String(d).slice(0, 10) + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const centesimi = (t) => { const s = String(t || '').trim().replace(/\./g, '').replace(',', '.'); if (!/^\d+(\.\d{1,2})?$/.test(s)) return null; return Math.round(Number(s) * 100); };
const campo = (id, et, el) => h('div', { class: 'campo' }, h('label', { for: id }, et), el);
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

// ───────── Scout › Piste segnalate e commissioni
const FASI = [['segnalata', 'Segnalata'], ['contattata', 'Contattata'], ['demo', 'Demo fatta'], ['trattativa', 'In trattativa'], ['firmata', 'Firmata'], ['persa', 'Persa']];
const TON = { segnalata: 'neu', contattata: 'dec', demo: 'dec', trattativa: 'dec', firmata: 'ok', persa: 'stop' };
const S = { seg: undefined, mov: undefined, scout: undefined, filtro: '', esito: '', errore: '', m: { scout: '', tipo: 'maturata', descrizione: '', importo: '', competenza: '', segnalazione: '' } };
function caricaS(c) {
  const get = (k, fn) => { if (S[k] === undefined) { S[k] = null; fn().then(r => { S[k] = r || []; c.ridisegna(); }, e => { S[k] = false; S.errore = e.message; c.ridisegna(); }); } };
  get('seg', AF.segnalazioni); get('mov', AF.movimenti); get('scout', () => AF.destinatari('scout'));
}
const ricaricaS = (c) => { S.seg = S.mov = undefined; caricaS(c); c.ridisegna(); };
const esitoS = (c, r, ok) => { if (r && r.ok) { S.esito = ok; S.errore = ''; ricaricaS(c); } else { S.esito = ''; S.errore = 'Non salvato: ' + ((r && r.motivo) || 'errore'); c.ridisegna(); } };
async function cambiaFase(c, g, f) {
  let motivo = null;
  if (f === 'persa') { const r = await conferma({ titolo: 'Segnare «' + g.pista + '» come persa?', etichetta: 'Segna come persa', azione: 'la pista esce dalle trattative dello Scout ' + g.scout, perimetro: 'questa segnalazione', conseguenze: ['lo Scout vede «Persa» e il motivo nella sua area'], campoMotivo: true }); if (!r) return; motivo = r.motivo || r; }
  esitoS(c, await AF.statoSegnalazione(g.id, f, typeof motivo === 'string' ? motivo : null), '«' + g.pista + '»: ' + FASI.find(x => x[0] === f)[1]);
}
function schedaSeg(c, g) {
  return h('article', { 'data-segnalazione': g.pista, stile: box },
    h('div', { stile: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center' },
      h('b', { stile: 'font-size:17px' }, g.pista + (g.citta ? ' · ' + g.citta : '')), stato(TON[g.stato], FASI.find(x => x[0] === g.stato)[1])),
    h('span', { class: 'testo2' }, 'Scout ' + g.scout + (g.scout_nome ? ' · ' + g.scout_nome : '') + ' · segnalata il ' + data(g.creato)),
    g.referente || g.contatto ? h('span', null, [g.referente, g.contatto].filter(Boolean).join(' · ')) : null,
    g.nota ? h('span', { class: 'testo2' }, 'Nota: ' + g.nota) : null,
    g.stato === 'persa' && g.motivo ? h('span', { class: 'testo2' }, 'Motivo: ' + g.motivo) : null,
    h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap', role: 'group', 'aria-label': 'A che punto è' }, FASI.map(([f, t]) => h('button', { class: f === g.stato ? 'btn pieno' : 'btn', type: 'button',
      'aria-pressed': String(f === g.stato), 'data-fase': f, disabled: f === g.stato ? true : null, onClick: () => cambiaFase(c, g, f) }, t))));
}
function moduloMov(c) {
  const m = S.m, sc = S.scout || [], segDi = (S.seg || []).filter(g => g.scout_id === m.scout);
  const salva = async () => {
    const imp = centesimi(m.importo);
    if (!m.scout) return esitoS(c, { ok: false, motivo: 'Scegli lo Scout' });
    if (!imp) return esitoS(c, { ok: false, motivo: 'Importo non valido (es. 43,50)' });
    const r = await AF.aggiungiMovimento({ scout: m.scout, tipo: m.tipo, descrizione: m.descrizione, importo_cent: imp, competenza: m.competenza || oggi(), segnalazione: m.segnalazione || null });
    if (r && r.ok) Object.assign(S.m, { descrizione: '', importo: '', segnalazione: '' });
    esitoS(c, r, 'Movimento registrato: lo Scout lo vede nella sua area');
  };
  return h('section', { stile: box + ';max-width:760px', 'data-nuovo-movimento': '' }, h('h2', { class: 'h-blk' }, 'Registra un movimento'),
    campo('mv-scout', 'Scout', h('select', { id: 'mv-scout', onChange: e => { m.scout = e.target.value; m.segnalazione = ''; c.ridisegna(); } },
      h('option', { value: '' }, 'Scegli…'), sc.map(s => h('option', { value: s.id, selected: s.id === m.scout ? true : null }, s.codice + ' · ' + s.nome)))),
    h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap', role: 'group', 'aria-label': 'Tipo di movimento' }, [['maturata', 'Commissione maturata'], ['pagata', 'Pagamento allo Scout'], ['stornata', 'Storno']].map(([v, t]) =>
      h('button', { type: 'button', class: m.tipo === v ? 'btn pieno' : 'btn', 'aria-pressed': String(m.tipo === v), 'data-tipo-mov': v, onClick: () => { m.tipo = v; c.ridisegna(); } }, t))),
    campo('mv-desc', 'Descrizione (la vede lo Scout)', h('input', { id: 'mv-desc', value: m.descrizione, maxlength: 200, placeholder: 'es. Commissione dicembre · Pista del Sole', onInput: e => { m.descrizione = e.target.value; } })),
    h('div', { stile: 'display:grid;grid-template-columns:1fr 1fr;gap:10px' },
      campo('mv-imp', 'Importo in euro', h('input', { id: 'mv-imp', inputmode: 'decimal', value: m.importo, placeholder: '43,50', onInput: e => { m.importo = e.target.value; } })),
      campo('mv-data', 'Data di competenza', h('input', { id: 'mv-data', type: 'date', value: m.competenza || oggi(), onInput: e => { m.competenza = e.target.value; } }))),
    segDi.length ? campo('mv-seg', 'Pista collegata (facoltativa)', h('select', { id: 'mv-seg', onChange: e => { m.segnalazione = e.target.value; } },
      h('option', { value: '' }, 'Nessuna'), segDi.map(g => h('option', { value: g.id, selected: g.id === m.segnalazione ? true : null }, g.pista)))) : null,
    h('div', null, h('button', { class: 'btn pieno', type: 'button', id: 'mv-salva', onClick: salva }, 'Registra')));
}
export const scoutPiste = {
  id: 'scout-piste', titolo: 'Piste segnalate e commissioni', icona: 'M4 19h16M7 16V9M12 16V5M17 16v-4', gruppo: 'Persone',
  render(c) {
    const T = testa('Scout', 'Piste segnalate e commissioni', 'Le piste che gli Scout segnalano dalla loro area e le commissioni che vedono maturare. Ogni passo che segni qui lo Scout lo vede su keipaddock.com/#/area.');
    if (!dir(c)) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Le vede solo la Direzione.'));
    caricaS(c);
    if (S.seg === null || S.mov === null || S.scout === null) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
    if (S.seg === false || S.mov === false) return h('div', { class: 'kp' }, T, h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database: ' + S.errore));
    const segs = S.seg.filter(g => !S.filtro || g.stato === S.filtro);
    const tot = (k) => S.mov.filter(m => m.tipo === k).reduce((t, m) => t + m.importo_cent, 0);
    return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:14px;max-width:960px' }, T,
      S.esito ? h('p', { class: 'esito', role: 'status' }, S.esito) : null, S.errore ? h('p', { class: 'errore', role: 'alert' }, S.errore) : null,
      h('div', { class: 'numeri kp-num' }, [['Segnalate', S.seg.length], ['In corso', S.seg.filter(g => !['firmata', 'persa'].includes(g.stato)).length], ['Firmate', S.seg.filter(g => g.stato === 'firmata').length],
        ['Maturate', euro(tot('maturata') - tot('stornata'))], ['Pagate', euro(tot('pagata'))]].map(([l, v]) => h('div', null, h('span', { class: 'piccolo' }, l), h('span', { class: 'v' }, String(v))))),
      h('h2', { class: 'h-blk' }, 'Piste segnalate'),
      h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap', role: 'group', 'aria-label': 'Filtra per fase' }, [['', 'Tutte'], ...FASI].map(([f, t]) =>
        h('button', { type: 'button', class: S.filtro === f ? 'btn pieno' : 'btn', 'aria-pressed': String(S.filtro === f), onClick: () => { S.filtro = f; c.ridisegna(); } }, t))),
      segs.length ? segs.map(g => schedaSeg(c, g)) : h('p', { class: 'testo2' }, S.seg.length ? 'Nessuna pista in questa fase.' : 'Ancora nessuna pista segnalata dagli Scout.'),
      h('h2', { class: 'h-blk' }, 'Commissioni'),
      moduloMov(c),
      S.mov.length ? h('div', { stile: box, 'data-movimenti': '' }, S.mov.map(m => h('div', { stile: 'display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)' },
        h('span', null, h('b', null, m.descrizione), h('span', { class: 'testo2', stile: 'display:block' }, m.scout + ' · ' + data(m.competenza) + (m.pista ? ' · ' + m.pista : ''))),
        h('span', { stile: 'text-align:right' }, h('b', null, (m.tipo === 'stornata' ? '−' : '') + euro(m.importo_cent)), h('span', { class: 'testo2', stile: 'display:block' }, { maturata: 'Maturata', pagata: 'Pagata', stornata: 'Stornata' }[m.tipo])))))
        : h('p', { class: 'testo2' }, 'Nessun movimento registrato.'),
      h('p', { class: 'testo2' }, 'Un errore non si cancella: si corregge con uno «Storno» dello stesso importo.'));
  },
};

// ───────── Fatture e documenti (piste, professionisti, scout)
const DOC = {};
const TIPI = [['fattura', 'Fattura'], ['nota_credito', 'Nota di credito'], ['altro', 'Altro documento']];
function documenti(per, idSez, blocco, chi) {
  const st = DOC[per] = { l: undefined, dest: undefined, esito: '', errore: '', f: { destinatario: '', tipo: 'fattura', numero: '', data: '', descrizione: '', importo: '', pagata: 'no', url: '' } };
  const carica = (c) => {
    if (st.l === undefined) { st.l = null; AF.documenti(per).then(r => { st.l = r || []; c.ridisegna(); }, e => { st.l = false; st.errore = e.message; c.ridisegna(); }); }
    if (st.dest === undefined) { st.dest = null; AF.destinatari(per).then(r => { st.dest = r || []; c.ridisegna(); }, e => { st.dest = false; st.errore = e.message; c.ridisegna(); }); }
  };
  const esito = (c, r, ok) => { if (r && r.ok) { st.esito = ok; st.errore = ''; st.l = undefined; carica(c); } else { st.esito = ''; st.errore = 'Non salvato: ' + ((r && r.motivo) || 'errore'); } c.ridisegna(); };
  const salva = async (c) => {
    const f = st.f, imp = f.importo.trim() ? centesimi(f.importo) : null;
    if (f.importo.trim() && imp == null) return esito(c, { ok: false, motivo: 'Importo non valido (es. 145,00)' });
    const r = await AF.aggiungiDocumento({ per, destinatario: f.destinatario, tipo: f.tipo, numero: f.numero.trim(), data: f.data || oggi(), descrizione: f.descrizione.trim(), importo_cent: imp, pagata: f.tipo === 'fattura' ? f.pagata === 'si' : null, url: f.url.trim() });
    if (r && r.ok) Object.assign(st.f, { numero: '', descrizione: '', importo: '', url: '' });
    esito(c, r, 'Documento registrato: il destinatario lo vede nella sua area');
  };
  return {
    id: idSez, titolo: 'Fatture e documenti', icona: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6', gruppo: 'Persone',
    render(c) {
      const T = testa(blocco, 'Fatture e documenti', 'Fatture KeiPRO, note di credito e altri documenti per ' + chi + '. Li vedono nella loro area su keipaddock.com/#/area. Il PDF si carica dove tieni le fatture e qui si incolla il collegamento.');
      if (!dir(c)) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2' }, 'Li vede solo la Direzione.'));
      carica(c);
      if (st.l === null || st.dest === null) return h('div', { class: 'kp' }, T, h('p', { class: 'testo2', role: 'status' }, 'Caricamento…'));
      if (st.l === false || st.dest === false) return h('div', { class: 'kp' }, T, h('p', { class: 'nota-ruolo' }, 'Elenco non letto dal database: ' + st.errore));
      const f = st.f, p = idSez;
      return h('div', { class: 'kp', stile: 'display:flex;flex-direction:column;gap:14px;max-width:960px' }, T,
        st.esito ? h('p', { class: 'esito', role: 'status' }, st.esito) : null, st.errore ? h('p', { class: 'errore', role: 'alert' }, st.errore) : null,
        h('section', { stile: box + ';max-width:760px', 'data-nuovo-documento': per }, h('h2', { class: 'h-blk' }, 'Nuovo documento'),
          campo(p + '-dest', 'Per', h('select', { id: p + '-dest', onChange: e => { f.destinatario = e.target.value; } }, h('option', { value: '' }, 'Scegli…'),
            st.dest.map(d => h('option', { value: d.id, selected: d.id === f.destinatario ? true : null }, (d.codice ? d.codice + ' · ' : '') + d.nome)))),
          h('div', { stile: 'display:flex;gap:6px;flex-wrap:wrap', role: 'group', 'aria-label': 'Tipo di documento' }, TIPI.map(([v, t]) => h('button', { type: 'button', class: f.tipo === v ? 'btn pieno' : 'btn', 'aria-pressed': String(f.tipo === v), onClick: () => { f.tipo = v; c.ridisegna(); } }, t))),
          h('div', { stile: 'display:grid;grid-template-columns:1fr 1fr;gap:10px' },
            campo(p + '-num', 'Numero', h('input', { id: p + '-num', value: f.numero, maxlength: 40, placeholder: '12/2026', onInput: e => { f.numero = e.target.value; } })),
            campo(p + '-data', 'Data', h('input', { id: p + '-data', type: 'date', value: f.data || oggi(), onInput: e => { f.data = e.target.value; } }))),
          campo(p + '-desc', 'Descrizione (facoltativa)', h('input', { id: p + '-desc', value: f.descrizione, maxlength: 200, placeholder: 'es. Canone Paddock Live, dicembre', onInput: e => { f.descrizione = e.target.value; } })),
          h('div', { stile: 'display:grid;grid-template-columns:1fr 1fr;gap:10px' },
            campo(p + '-imp', 'Importo in euro (facoltativo)', h('input', { id: p + '-imp', inputmode: 'decimal', value: f.importo, placeholder: '145,00', onInput: e => { f.importo = e.target.value; } })),
            f.tipo === 'fattura' ? campo(p + '-pag', 'Pagata', h('select', { id: p + '-pag', onChange: e => { f.pagata = e.target.value; } }, [['no', 'Da pagare'], ['si', 'Pagata']].map(([v, t]) => h('option', { value: v, selected: f.pagata === v ? true : null }, t)))) : h('span')),
          campo(p + '-url', 'Collegamento al PDF (https://…, facoltativo)', h('input', { id: p + '-url', type: 'url', value: f.url, placeholder: 'https://drive.google.com/…', onInput: e => { f.url = e.target.value; } })),
          h('div', null, h('button', { class: 'btn pieno', type: 'button', id: p + '-salva', onClick: () => salva(c) }, 'Registra il documento'))),
        st.l.length ? h('div', { stile: box, 'data-documenti': per }, st.l.map(d => h('div', { 'data-documento': d.numero || d.id, stile: 'display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--line)' },
          h('span', null, h('b', null, (TIPI.find(t => t[0] === d.tipo) || [, 'Documento'])[1] + (d.numero ? ' n. ' + d.numero : '') + ' · ' + (d.destinatario_nome || 'destinatario non trovato')),
            h('span', { class: 'testo2', stile: 'display:block' }, data(d.data) + (d.descrizione ? ' · ' + d.descrizione : '') + (d.importo_cent != null ? ' · ' + euro(d.importo_cent) : ''))),
          h('span', { stile: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' },
            d.tipo === 'fattura' ? stato(d.pagata ? 'ok' : 'dec', d.pagata ? 'Pagata' : 'Da pagare') : null,
            d.url ? h('a', { href: d.url, target: '_blank', rel: 'noopener', class: 'btn' }, 'Apri') : null,
            d.tipo === 'fattura' ? h('button', { type: 'button', class: 'btn', 'data-segna-pagata': '', onClick: async () => esito(c, await AF.pagata(d.id, !d.pagata), d.pagata ? 'Segnata da pagare' : 'Segnata pagata') }, d.pagata ? 'Segna da pagare' : 'Segna pagata') : null,
            h('button', { type: 'button', class: 'btn', stile: 'color:var(--stop,#B42318)', onClick: async () => { const ok = await conferma({ titolo: 'Togliere questo documento?', etichetta: 'Togli', azione: 'il documento sparisce dall\'area di ' + (d.destinatario_nome || 'chi lo riceveva'), perimetro: 'solo questo documento', conseguenze: ['il PDF resta dove l\'hai caricato'] }); if (ok) esito(c, await AF.rimuovi(d.id), 'Documento tolto'); } }, 'Togli')))))
          : h('p', { class: 'testo2' }, 'Nessun documento registrato.'));
    },
  };
}
export const documentiPiste = documenti('pista', 'documenti-piste', 'Piste', 'le piste');
export const documentiPro = documenti('professionista', 'documenti-pro', 'Professionisti', 'i professionisti');
export const documentiScout = documenti('scout', 'documenti-scout', 'Scout', 'gli Scout');
