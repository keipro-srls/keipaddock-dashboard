// KeiPaddock Manager · Gare (concept IKB-00 · database 20261201130000). Il circuito crea la gara, apre e chiude le iscrizioni,
// vede gli iscritti, verifica le licenze ACI, segna presenti e assenti dal giorno della gara e registra le quote saldate.
// Un assente con la quota da saldare ha il profilo KeiPaddock congelato finché la quota non è registrata (Salvo, 1/12/2026).
import { h, ICONE, conferma, riga, sezione } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as M from '../../core/motore.js';
import * as GR from '../../core/gare.js';
import { testata, setEsito, pulisci } from './_voce.js';
import { crea, cr, chiudiCrea, pannelloTappa, etichettaCampionato } from './sws.js';
import { pannelloAci, etichettaAci } from './aci.js';

const TIPI = [['rental', 'Rental · kart del circuito'], ['agonistica', 'Agonistica · kart proprio e licenza ACI'], ['squadre', 'A squadre · kart del circuito']];
const NOME_TIPO = { rental: 'Rental', agonistica: 'Agonistica', squadre: 'A squadre' };
const STATO = {
  bozza: ['neu', 'Bozza'], in_arrivo: ['dec', 'Iscrizioni in arrivo'], aperta: ['ok', 'Iscrizioni aperte'], chiusa: ['neu', 'Iscrizioni chiuse'],
  annullata: ['stop', 'Annullata'], svolta: ['neu', 'Svolta'],
};
const ISCR = { iscritta: ['dec', 'Iscritto'], presente: ['ok', 'Presente'], assente: ['warn', 'Assente'], annullata_pilota: ['neu', 'Annullata dal pilota'], annullata_circuito: ['neu', 'Annullata dal circuito'] };
const LIC = { da_verificare: 'Licenza da verificare', verificata: 'Licenza verificata', non_valida: 'Licenza non valida' };
const eu = (cent) => (cent == null ? 'Non impostata' : (cent / 100).toFixed(2).replace('.', ',').replace(',00', '') + ' €');
const st = { bozza: null, errore: '', filtro: 'tutti', dove: null };

/** Locandina dell'evento (Salvo 11/12): la vedono i piloti sulla pagina della gara, nell'elenco delle gare e nella pagina del circuito. */
function locandina(c, g, puo) {
  const url = GR.urlLocandina(g.immagine, c.F.urlBase && c.F.urlBase());
  const carica = async (file) => {
    if (!file) return;
    if (!GR.LOCANDINA.tipi.includes(file.type)) { setEsito('gare', 'La locandina deve essere JPG, PNG o WebP'); return c.ridisegna(); }
    if (file.size > GR.LOCANDINA.maxMb * 1048576) { setEsito('gare', 'La locandina supera ' + GR.LOCANDINA.maxMb + ' MB: riducila e riprova'); return c.ridisegna(); }
    setEsito('gare', 'Carico la locandina…'); c.ridisegna();
    let r; try { r = await c.F.locandinaGara(c.sessione, c.pid, g, file); } catch (e) { r = { ok: false, motivo: e.message }; }
    setEsito('gare', r && r.ok ? 'Locandina caricata: la vedono i piloti su KeiPaddock' : 'Locandina non caricata: ' + ((r && r.motivo) || '')); c.ridisegna();
  };
  const togli = async () => { let r; try { r = await c.F.locandinaGara(c.sessione, c.pid, g, null); } catch (e) { r = { ok: false, motivo: e.message }; }
    setEsito('gare', r && r.ok ? 'Locandina tolta' : 'Non tolta: ' + ((r && r.motivo) || '')); c.ridisegna(); };
  return h('section', { class: 'sez', 'data-locandina': '' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Locandina dell’evento')),
    h('div', { stile: 'display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start' },
      url ? h('img', { src: url, alt: 'Locandina di ' + g.titolo, id: 'gm-locandina-img', stile: 'width:200px;max-height:280px;object-fit:contain;border-radius:14px;background:var(--bg2,#f2f2f7)' })
        : h('div', { stile: 'width:200px;height:250px;border-radius:14px;display:flex;align-items:center;justify-content:center;text-align:center;padding:12px;background:var(--bg2,#f2f2f7)', class: 'piccolo' }, 'Nessuna locandina: sulla pagina della gara va una foto del kart'),
      h('div', { stile: 'display:flex;flex-direction:column;gap:8px;max-width:420px' },
        h('p', { class: 'testo2' }, 'Va sulla pagina della gara, nell’elenco delle gare e nella pagina del circuito su KeiPaddock. JPG, PNG o WebP, fino a ' + GR.LOCANDINA.maxMb + ' MB; meglio verticale.'),
        puo ? h('label', { class: 'btn pieno', for: 'gm-locandina', stile: 'align-self:flex-start;cursor:pointer' }, url ? 'Cambia la locandina' : 'Carica la locandina') : null,
        puo ? h('input', { id: 'gm-locandina', type: 'file', accept: GR.LOCANDINA.tipi.join(','), stile: 'position:absolute;width:1px;height:1px;opacity:0', onChange: e => carica(e.target.files[0]) }) : null,
        puo && url ? h('button', { class: 'btn', id: 'gm-locandina-togli', stile: 'align-self:flex-start', onClick: togli }, 'Togli la locandina') : null)));
}
function nuovaBozza(c) {
  return { tipo: 'rental', titolo: '', sottotitolo: '', giorno: M.piuGiorni(c.F.oggi(), 30), inizio: '09:00', formula: '', posti: '', quota: '', aliquota_iva: '22',
    categorie: '', squadra_min: '2', squadra_max: '4', descrizione: '', programma: '', regole: '' };
}
function daGara(g) {
  return { id: g.id, versione: g.versione, tipo: g.tipo, titolo: g.titolo, sottotitolo: g.sottotitolo || '', giorno: g.giorno, inizio: g.inizio, formula: g.formula || '',
    posti: g.posti == null ? '' : String(g.posti), quota: g.quota_cent == null ? '' : String(g.quota_cent / 100).replace('.', ','), aliquota_iva: g.aliquota_iva == null ? '' : String(g.aliquota_iva),
    categorie: (g.categorie || []).join(', '), squadra_min: String(g.squadra_min || 2), squadra_max: String(g.squadra_max || 4), descrizione: g.descrizione || '',
    programma: (g.programma || []).map(([q, x]) => q + ' · ' + x).join('\n'), regole: (g.regole || []).join('\n') };
}
/** Dalla bozza ai campi della funzione salva_gara. Un campo vuoto resta «non impostato», mai zero. */
function inGara(b, nuova) {
  const num = (x) => (String(x).trim() === '' ? null : Number(String(x).replace(',', '.')));
  const quota = num(b.quota);
  const d = { titolo: b.titolo.trim(), sottotitolo: b.sottotitolo.trim() || null, giorno: b.giorno, inizio: b.inizio, formula: b.formula.trim() || null,
    posti: num(b.posti), quota_cent: quota == null || Number.isNaN(quota) ? null : Math.round(quota * 100), aliquota_iva: num(b.aliquota_iva),
    categorie: b.categorie.split(',').map(x => x.trim()).filter(Boolean), descrizione: b.descrizione.trim() || null,
    programma: b.programma.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const [q, ...r] = x.split('·'); return r.length ? [q.trim(), r.join('·').trim()] : ['', q.trim()]; }),
    regole: b.regole.split('\n').map(x => x.trim()).filter(Boolean) };
  if (nuova) Object.assign(d, { tipo: b.tipo, mezzo: b.tipo === 'agonistica' ? 'proprio' : 'circuito', licenza_aci: b.tipo === 'agonistica',
    squadra_min: b.tipo === 'squadre' ? num(b.squadra_min) : null, squadra_max: b.tipo === 'squadre' ? num(b.squadra_max) : null });
  else Object.assign(d, { id: b.id, versione: b.versione });
  return d;
}

export default {
  id: 'gare', titolo: 'Gare e campionati', icona: ICONE.bandiera,
  render(c) {
    if (!c.F.gareCircuito) return h('div', null, testata(c, 'gare', 'Gare e campionati'), h('p', { class: 'nota-ruolo' }, 'Le gare non sono ancora collegate in questa modalità.'));
    if (c.F.gareCaricate && !c.F.gareCaricate()) { c.F.preparaGare().then(() => c.ridisegna()); return h('div', null, testata(c, 'gare', 'Gare e campionati'), h('p', { class: 'testo2', role: 'status' }, 'Caricamento delle gare…')); }
    // l'esito di un'azione resta sulla schermata dove è nato: cambiando gara o aprendo una scheda nuova si cancella
    const dove = c.pid + '/' + (c.id || '') + (st.bozza ? '/bozza' : '');
    if (st.dove && st.dove !== dove && !st.tieni) pulisci();
    st.dove = dove; st.tieni = false;
    const gare = c.F.gareCircuito(c.sessione, c.pid);
    const puoCrea = puoPartner(c.ctx, 'catalogo.modifica'), puoSegna = puoPartner(c.ctx, 'prenotazione.modifica');
    if (cr.passo > 0 && puoCrea) return crea(c, { editorPunti, testata,   // KPD-SWS-01: «Crea» → campionato o tappa, formato libero o SWS
      apriGaraLibera: () => { st.bozza = nuovaBozza(c); st.errore = ''; c.ridisegna(); },
      apriCampionatoLibero: () => { nuovoCamp.aperto = true; c.ridisegna(); requestAnimationFrame(() => document.getElementById('gc-titolo')?.focus()); } });
    if (c.id === 'nuova' || st.bozza) return scheda(c, puoCrea);
    if (c.id) { const g = gare.find(x => x.id === c.id); return g ? dettaglio(c, g, puoCrea, puoSegna) : h('div', null, testata(c, 'gare', 'Gara non trovata'), h('a', { class: 'btn', href: '#/p/' + c.pid + '/gare' }, 'Tutte le gare e i campionati')); }
    const oggi = c.F.oggi();
    const r1 = (g) => riga({ tipo: M.dataBreve(g.giorno) + ' · ' + (g.formato === 'sws' ? 'Formato SWS ' + ((g.sws || {}).categoria === 'endurance' ? 'Endurance' : 'Sprint') + ((g.sws || {}).valida === false ? ' · non valida SWS' : '') : g.formato === 'aci' ? 'Formato ACI · ' + NOME_TIPO[g.tipo] : NOME_TIPO[g.tipo]), titolo: g.titolo + (g.sottotitolo ? ' · ' + g.sottotitolo : ''),
      sotto: [g.posti != null ? g.occupati + ' su ' + g.posti + (g.unita === 'squadra' ? ' squadre' : ' piloti') : g.occupati + ' iscritti · posti non impostati', g.quota_cent == null ? 'quota non impostata' : 'quota ' + eu(g.quota_cent) + (g.unita === 'squadra' ? ' a squadra' : ' a pilota') + ', pagata online'].join(' · '),
      st: STATO[g.stato_salvato === 'aperta' && g.stato === 'chiusa' ? 'chiusa' : g.stato_salvato][0], stParola: STATO[g.stato_salvato === 'aperta' && g.stato === 'chiusa' ? 'chiusa' : g.stato_salvato][1],
      azione: 'Apri', onAzione: () => c.vai('#/p/' + c.pid + '/gare/' + g.id), attr: { 'data-gara-m': g.slug } });
    const prossime = gare.filter(g => g.giorno >= oggi && g.stato_salvato !== 'annullata').sort((a, b) => a.giorno.localeCompare(b.giorno));
    const passate = gare.filter(g => g.giorno < oggi || g.stato_salvato === 'annullata');
    return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      testata(c, 'gare', 'Gare e campionati', 'iscrizioni da KeiPaddock', puoCrea ? h('button', { class: 'btn pieno', id: 'gm-crea', onClick: () => { chiudiCrea(); cr.passo = 1; st.errore = ''; c.ridisegna(); } }, 'Crea') : null),
      h('p', { class: 'testo2' }, 'I piloti si iscrivono e pagano la quota online su KeiPaddock: il pagamento conferma l’iscrizione. KeiPRO ti versa le quote meno la commissione con la cadenza concordata, e comunque entro il giorno della gara. Il giorno della gara segna presenti e assenti.'),
      sezione('In programma', prossime.map(r1), prossime.length),
      sezione('Passate e annullate', passate.map(r1), passate.length),
      campionatiSez(c, puoCrea));
  },
};

// ---------- scheda: nuova gara o modifica ----------
function scheda(c, puo) {
  if (!puo) return h('div', null, testata(c, 'gare', 'Nuova gara'), h('p', { class: 'nota-ruolo' }, 'Per creare o modificare le gare serve il permesso del catalogo.'));
  const b = st.bozza || (st.bozza = nuovaBozza(c));
  const nuova = !b.id;
  const campo = (id, et, k, opz = {}) => h('div', { class: 'campo' }, h('label', { for: id }, et + (opz.facolt ? ' (facoltativo)' : '')),
    opz.area ? h('textarea', { id, rows: opz.righe || 3, onInput: e => { b[k] = e.target.value; } }, b[k])
      : h('input', { id, type: opz.tipo || 'text', value: b[k], inputmode: opz.im || null, onInput: e => { b[k] = e.target.value; } }),
    opz.nota ? h('span', { class: 'piccolo' }, opz.nota) : null);
  const chiudi = () => { st.bozza = null; st.errore = ''; c.vai('#/p/' + c.pid + '/gare' + (b.id ? '/' + b.id : '')); };
  const salva = (stato) => {
    const d = inGara(b, nuova); if (stato) d.stato = stato;
    Promise.resolve(c.F.salvaGara(c.sessione, c.pid, d)).then(r => {
      if (!r || !r.ok) { st.errore = (r && r.motivo) || 'Non salvata'; c.ridisegna(); requestAnimationFrame(() => document.getElementById('gm-errore')?.focus()); return; }
      setEsito('gare', (nuova ? 'Gara creata' : 'Gara salvata') + ' · ' + d.titolo + (stato === 'aperta' ? ' · iscrizioni aperte su KeiPaddock' : ''));
      st.bozza = null; st.errore = ''; st.tieni = true; c.vai('#/p/' + c.pid + '/gare/' + r.id);
    });
  };
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px;max-width:760px' },
    testata(c, 'gare', nuova ? 'Nuova gara' : 'Modifica · ' + b.titolo),
    nuova ? h('fieldset', { class: 'campo' }, h('legend', null, 'Tipo di gara'),
      h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': 'Tipo di gara' }, TIPI.map(([k, t]) =>
        h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': b.tipo === k ? 'true' : 'false', 'data-tipo-m': k, onClick: () => { b.tipo = k; c.ridisegna(); } }, t))),
      h('span', { class: 'piccolo' }, 'Il tipo non si cambia dopo la creazione.'))
      : h('p', { class: 'testo2' }, NOME_TIPO[b.tipo] + ' · il tipo non si cambia dopo la creazione.'),
    campo('gm-titolo', 'Titolo', 'titolo'),
    campo('gm-sotto', 'Sottotitolo', 'sottotitolo', { facolt: true, nota: 'Es. «Tappa 4 di 6».' }),
    h('div', { class: 'griglia2' }, campo('gm-giorno', 'Giorno', 'giorno', { tipo: 'date' }), campo('gm-inizio', 'Inizio', 'inizio', { tipo: 'time' })),
    h('div', { class: 'griglia2' }, campo('gm-posti', b.tipo === 'squadre' ? 'Squadre ammesse' : 'Posti', 'posti', { im: 'numeric', facolt: true }),
      campo('gm-quota', 'Quota d’iscrizione (€, IVA inclusa)', 'quota', { im: 'decimal', facolt: true, nota: 'Il pilota la paga online su KeiPaddock. Senza quota la gara non si apre.' })),
    campo('gm-iva', 'Aliquota IVA della quota (%)', 'aliquota_iva', { im: 'decimal', nota: 'Serve a calcolare la commissione sul senza IVA e il netto che ti versiamo.' }),
    b.tipo === 'squadre' && nuova ? h('div', { class: 'griglia2' }, campo('gm-min', 'Piloti per squadra · minimo', 'squadra_min', { im: 'numeric' }), campo('gm-max', 'Piloti per squadra · massimo', 'squadra_max', { im: 'numeric' })) : null,
    b.tipo === 'agonistica' ? campo('gm-cat', 'Categorie', 'categorie', { nota: 'Separate da virgola, es. «KZ2, KZ2 Master». Servono per aprire le iscrizioni.' }) : null,
    campo('gm-formula', 'Formula', 'formula', { facolt: true, nota: 'Es. «Qualifica e due manche».' }),
    campo('gm-desc', 'Descrizione', 'descrizione', { area: true, facolt: true }),
    campo('gm-prog', 'Programma', 'programma', { area: true, righe: 5, facolt: true, nota: 'Una riga per voce: «9:00 · Accrediti».' }),
    campo('gm-regole', 'Regolamento in breve', 'regole', { area: true, righe: 4, facolt: true, nota: 'Una regola per riga.' }),
    st.errore ? h('p', { class: 'avviso', role: 'alert', id: 'gm-errore', tabindex: '-1' }, st.errore) : null,
    h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { class: 'btn pieno', id: 'gm-salva', onClick: () => salva(null) }, nuova ? 'Salva come bozza' : 'Salva'),
      nuova ? h('button', { class: 'btn', id: 'gm-apri', onClick: () => salva('aperta') }, 'Salva e apri le iscrizioni') : null,
      h('button', { class: 'btn', onClick: chiudi }, 'Annulla')));
}

// ---------- dettaglio della gara: stato, iscritti, presenze, licenze, quote ----------
function dettaglio(c, g, puoCrea, puoSegna) {
  const isc = c.F.iscrittiGara(c.sessione, c.pid, g.id);
  const camps = c.F.campionatiCircuito ? c.F.campionatiCircuito(c.sessione, c.pid) : [];
  const giornoGara = c.F.oggi() >= g.giorno;
  const cambiaStato = async (nuovo, titolo, etichetta, conseguenze) => {
    const ok = await conferma({ titolo, etichetta, azione: titolo.replace('?', '').toLowerCase(), perimetro: g.titolo + ' · ' + M.dataBreve(g.giorno), conseguenze, responsabilita: 'circuito' });
    if (!ok) return;
    const r = await c.F.salvaGara(c.sessione, c.pid, { id: g.id, versione: g.versione, stato: nuovo });
    setEsito('gare', r && r.ok ? etichetta + ' · ' + g.titolo : 'Non riuscito: ' + ((r && r.motivo) || '')); c.ridisegna();
  };
  const segna = async (i, stato, lic) => {
    if (stato === 'assente') {
      const ok = await conferma({ titolo: 'Segnare assente?', etichetta: 'Segna assente', azione: 'segnare che ' + (i.squadra || i.piloti[0] || 'l’iscritto') + ' non si è presentato',
        perimetro: g.titolo + ' · ' + i.codice, conseguenze: i.pagamento_stato === 'pagato' ? ['la quota è già pagata online: nessun rimborso per l’assenza, resta nel versamento'] : ['il profilo KeiPaddock di chi ha iscritto ' + (i.squadra ? 'la squadra' : 'il pilota') + ' resta sospeso finché non registri la quota saldata (' + eu(i.quota_cent) + ')'], responsabilita: 'circuito' });
      if (!ok) return;
    }
    const r = await c.F.segnaIscrizione(c.sessione, c.pid, i.id, stato, lic, g.id);
    setEsito('gare', r && r.ok ? i.codice + ' · ' + (stato === 'presente' ? 'presente' : stato === 'assente' ? 'assente' : LIC[lic].toLowerCase()) : 'Non registrato: ' + ((r && r.motivo) || '')); c.ridisegna();
  };
  const saldata = async (i) => {
    const ok = await conferma({ titolo: 'Quota saldata?', etichetta: 'Registra quota saldata', azione: 'registrare che la quota è stata pagata al circuito', perimetro: g.titolo + ' · ' + i.codice + ' · ' + eu(i.quota_cent),
      conseguenze: ['il profilo KeiPaddock del pilota torna attivo se non ha altre quote in sospeso'], responsabilita: 'circuito' });
    if (!ok) return;
    const r = await c.F.segnaQuotaSaldata(c.sessione, c.pid, i.id, g.id);
    setEsito('gare', r && r.ok ? i.codice + ' · quota saldata · profilo del pilota di nuovo attivo' : 'Non registrata: ' + ((r && r.motivo) || '')); c.ridisegna();
  };
  const rigaIscr = (i) => {
    const chi = i.squadra ? i.squadra + ' · ' + i.piloti.join(', ') : (i.piloti[0] || 'Pilota (dato non visibile)');
    const PAG = { pagato: 'pagato online', in_attesa: 'pagamento in corso', da_rimborsare: 'da rimborsare', rimborsato: 'rimborsato' };
    const sotto = [i.codice, i.codice_pilota ? 'pilota ' + i.codice_pilota : null, i.categoria, i.licenza ? 'licenza ' + i.licenza : null, i.licenza_stato !== 'non_richiesta' ? LIC[i.licenza_stato] : null].filter(Boolean).join(' · ');
    const nota = [i.pagamento_stato ? eu(i.quota_cent) + ' ' + (PAG[i.pagamento_stato] || '') + (i.pagamento_stato === 'pagato' ? (i.versato ? ' · versato' : ' · da versare') : '') : null,
      i.stato === 'assente' && i.pagamento_stato !== 'pagato' ? (i.saldata ? 'Quota saldata: profilo del pilota attivo.' : 'Quota da saldare: profilo KeiPaddock del pilota sospeso.') : null].filter(Boolean).join(' · ') || null;
    const btn = (t, f, pieno, attr) => h('button', Object.assign({ class: 'btn' + (pieno ? ' pieno' : ''), onClick: f }, attr || {}), t);
    const attivo = ['iscritta', 'presente', 'assente'].includes(i.stato);
    const azioni = [
      puoSegna && i.licenza_stato === 'da_verificare' ? [btn('Licenza verificata', () => segna(i, null, 'verificata'), false, { 'data-lic-ok': i.id }), btn('Non valida', () => segna(i, null, 'non_valida'))] : null,
      puoSegna && attivo && giornoGara && i.stato !== 'presente' ? btn('Presente', () => segna(i, 'presente'), true, { 'data-presente': i.id }) : null,
      puoSegna && attivo && giornoGara && i.stato !== 'assente' ? btn('Assente', () => segna(i, 'assente'), false, { 'data-assente': i.id }) : null,
      puoSegna && i.stato === 'assente' && !i.saldata && i.pagamento_stato !== 'pagato' ? btn('Quota saldata', () => saldata(i), true, { 'data-saldata': i.id }) : null,
      puoSegna && i.stato === 'presente' ? h('label', { class: 'campo compatto', stile: 'flex-direction:row;align-items:center;gap:6px' }, h('span', null, 'Arrivo'),
        h('input', { type: 'number', min: 1, max: 500, inputmode: 'numeric', stile: 'width:5.5em', value: i.posizione || '', 'data-posizione': i.id, 'aria-label': 'Posizione di arrivo di ' + (i.squadra || i.piloti[0] || i.codice),
          onChange: async (e) => { const n = Number(e.target.value); const r = await c.F.segnaPosizione(c.sessione, c.pid, i.id, n, g.id); setEsito('gare', r && r.ok ? i.codice + ' · arrivo ' + n + '°' : 'Non registrato: ' + ((r && r.motivo) || '')); c.ridisegna(); } })) : null,
    ].flat().filter(Boolean);
    return h('div', { 'data-iscritto': i.id, 'data-stato-isc': i.stato, stile: 'display:flex;flex-direction:column;gap:6px' },
      riga({ tipo: i.squadra ? 'Squadra' : 'Pilota', titolo: chi, sotto, nota, st: ISCR[i.stato][0], stParola: ISCR[i.stato][1] }),
      azioni.length ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, azioni) : null);
  };
  const attivi = isc.filter(i => ['iscritta', 'presente', 'assente'].includes(i.stato)), annullati = isc.filter(i => !['iscritta', 'presente', 'assente'].includes(i.stato));
  const daSaldare = isc.filter(i => i.stato === 'assente' && !i.saldata).length, daVerificare = isc.filter(i => i.licenza_stato === 'da_verificare' && i.stato !== 'annullata_pilota' && i.stato !== 'annullata_circuito').length;
  const ss = g.stato_salvato;
  const fatti = [['Giorno', M.dataBreve(g.giorno) + ' · ' + g.inizio], ['Tipo', NOME_TIPO[g.tipo] + (g.tipo === 'squadre' ? ' · da ' + g.squadra_min + ' a ' + g.squadra_max + ' piloti' : '')],
    ['Iscritti', g.occupati + (g.posti != null ? ' su ' + g.posti : ' · posti non impostati')], ['Quota d’iscrizione', g.quota_cent == null ? 'Non impostata' : eu(g.quota_cent) + (g.unita === 'squadra' ? ' a squadra' : ' a pilota') + ' · pagata online'],
    g.categorie.length ? ['Categorie', g.categorie.join(' · ')] : null, ['Su KeiPaddock', '#/portale/gare/' + g.slug]].filter(Boolean);
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
    testata(c, 'gare', g.titolo, (g.formato === 'sws' ? 'Formato SWS · ' : g.formato === 'aci' ? 'Formato ACI · ' : '') + NOME_TIPO[g.tipo] + ' · ' + STATO[ss][1].toLowerCase(), h('a', { class: 'btn', href: '#/p/' + c.pid + '/gare' }, 'Tutte le gare e i campionati')),
    h('dl', { class: 'kvs' }, fatti.map(([k, v]) => h('div', { class: 'kv' }, h('dt', null, k), h('dd', null, k === 'Su KeiPaddock' ? h('a', { href: v, target: '_blank', rel: 'noopener' }, 'Pagina pubblica della gara') : v)))),
    daVerificare || daSaldare ? h('p', { class: 'avviso-info', 'data-da-fare': '' }, [daVerificare ? daVerificare + (daVerificare === 1 ? ' licenza da verificare' : ' licenze da verificare') : null, daSaldare ? daSaldare + (daSaldare === 1 ? ' quota da saldare' : ' quote da saldare') : null].filter(Boolean).join(' · ')) : null,
    puoCrea ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
      ['bozza', 'in_arrivo'].includes(ss) ? h('button', { class: 'btn pieno', id: 'gm-apri-isc', onClick: () => cambiaStato('aperta', 'Aprire le iscrizioni?', 'Iscrizioni aperte', ['la gara compare su KeiPaddock e i piloti possono iscriversi', 'la quota si paga online: KeiPRO te la versa meno la commissione, entro il giorno della gara']) }, 'Apri le iscrizioni') : null,
      ss === 'bozza' ? h('button', { class: 'btn', onClick: () => cambiaStato('in_arrivo', 'Annunciare la gara?', 'Gara annunciata', ['la gara compare su KeiPaddock con «Iscrizioni in arrivo», senza modulo']) }, 'Annuncia su KeiPaddock') : null,
      ss === 'aperta' ? h('button', { class: 'btn', id: 'gm-chiudi-isc', onClick: () => cambiaStato('chiusa', 'Chiudere le iscrizioni?', 'Iscrizioni chiuse', ['nessuna nuova iscrizione; gli iscritti restano']) }, 'Chiudi le iscrizioni') : null,
      !['annullata', 'svolta'].includes(ss) ? h('button', { class: 'btn', onClick: () => { st.bozza = daGara(g); st.errore = ''; c.ridisegna(); } }, 'Modifica') : null,
      !['annullata', 'svolta'].includes(ss) ? h('button', { class: 'btn', id: 'gm-annulla', onClick: () => cambiaStato('annullata', 'Annullare la gara?', 'Gara annullata', ['tutte le iscrizioni diventano «annullata dal circuito» e le quote pagate vengono rimborsate ai piloti', 'avvisa tu gli iscritti: KeiPaddock non manda ancora messaggi']) }, 'Annulla la gara') : null) : null,
    puoCrea && g.tipo !== 'squadre' && camps.length ? h('div', { class: 'campo compatto', stile: 'flex-direction:row;align-items:center;gap:8px;flex-wrap:wrap' },
      h('label', { for: 'gm-camp' }, 'Campionato'),
      h('select', { id: 'gm-camp', onChange: e => { st.camp = e.target.value; } }, h('option', { value: '' }, g.campionato ? '—' : 'Nessuno'), camps.map(k => h('option', { value: k.id, selected: g.campionato === k.slug ? true : null }, k.titolo))),
      h('label', { for: 'gm-prova' }, 'Prova n.'), h('input', { id: 'gm-prova', type: 'number', min: 1, max: 50, stile: 'width:4.5em', value: g.prova || '', onInput: e => { st.prova = Number(e.target.value); } }),
      h('button', { class: 'btn', id: 'gm-assegna', onClick: async () => { const camp = st.camp || (camps.find(k => k.slug === g.campionato) || {}).id; const r = await c.F.assegnaProva(c.sessione, c.pid, g.id, camp, st.prova || g.prova);
        setEsito('gare', r && r.ok ? 'Gara assegnata al campionato' : 'Non assegnata: ' + ((r && r.motivo) || '')); c.ridisegna(); } }, 'Assegna')) : null,
    g.campionato ? h('p', { class: 'testo2' }, 'Prova ' + g.prova + ' del campionato: segna presenti e posizione di arrivo, la classifica si calcola da sola.') : null,
    !giornoGara && attivi.length ? h('p', { class: 'testo2' }, 'Presenti e assenti si segnano dal giorno della gara. Le licenze si possono verificare da subito.') : null,
    locandina(c, g, puoCrea),
    g.formato === 'sws' ? pannelloTappa(c, g, isc, puoCrea, puoSegna) : null,
    g.formato === 'aci' ? pannelloAci(c, g, isc, puoCrea, puoSegna) : null,
    sezione('Iscritti', attivi.map(rigaIscr), attivi.length),
    annullati.length ? sezione('Annullate', annullati.map(rigaIscr), annullati.length) : null);
}

// ---------- campionati del circuito ----------
// Il punteggio lo decide l'organizzatore (Salvo, 1/12/2026): «uno mette 50 al primo, l'altro 25». Si cambia anche a stagione in corso:
// la classifica si ricalcola su tutte le prove già corse e ogni cambio resta nello storico (keipaddock.campionati_storia).
const PRONTO = Object.fromEntries(GR.PUNTEGGI_PRONTI.map(([k, , p]) => [k, p]));
const nuovoCamp = { aperto: false, titolo: '', stagione: '', punti: PRONTO.classico.map(String), scarti: '1', errore: '' };
const ed = { id: null, punti: [], scarti: '0', errore: '' };   // editor del punteggio di un campionato esistente
const numeri = (p) => p.map(x => (String(x).trim() === '' ? NaN : Number(x)));
const ord = (n) => n + '°';
const elenco = (p) => (p || []).join(' · ');

/** Editor della tabella dei punti: tabelle pronte da cui partire, un campo per posizione, risultati scartati. Lo usa sia il nuovo campionato sia la modifica. */
function editorPunti(c, x, pref) {
  const msg = () => {
    const m = GR.verificaPunti(numeri(x.punti)), el = document.getElementById(pref + '-msg'); if (el) { el.textContent = m || ''; el.hidden = !m; }
    // la tabella pronta resta segnata solo finché i punti coincidono; altrimenti «Personalizzato»
    const ora = GR.PUNTEGGI_PRONTI.find(([, , p]) => String(p) === String(numeri(x.punti)));
    document.querySelectorAll('#' + pref + '-ed [role="radio"]').forEach(b => b.setAttribute('aria-checked', (b.dataset.pronto ? ora && ora[0] === b.dataset.pronto : !ora) ? 'true' : 'false'));
  };
  const scelto = GR.PUNTEGGI_PRONTI.find(([, , p]) => String(p) === String(numeri(x.punti)));
  return h('div', { class: 'gp-editor', id: pref + '-ed', stile: 'display:flex;flex-direction:column;gap:12px' },
    h('fieldset', { class: 'campo' }, h('legend', null, 'Parti da una tabella pronta'),
      h('div', { class: 'filtri', role: 'radiogroup', 'aria-label': 'Tabella dei punti pronta' },
        GR.PUNTEGGI_PRONTI.map(([k, t, p]) => h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': scelto && scelto[0] === k ? 'true' : 'false', 'data-pronto': k,
          onClick: () => { x.punti = p.map(String); x.errore = ''; c.ridisegna(); } }, t)),
        h('button', { type: 'button', class: 'filtro', role: 'radio', 'aria-checked': scelto ? 'false' : 'true', 'aria-disabled': 'true', tabindex: '-1' }, 'Personalizzato')),
      h('span', { class: 'piccolo' }, 'Poi cambia i punti di ogni posizione come preferisci.')),
    h('fieldset', { class: 'campo' }, h('legend', null, 'Punti per posizione di arrivo'),
      h('div', { stile: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px' },
        x.punti.map((v, i) => h('label', { class: 'gp-pos', stile: 'display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600', 'data-pos': i + 1 }, ord(i + 1),
          h('input', { id: pref + '-pos-' + (i + 1), type: 'text', inputmode: 'numeric', value: v, 'aria-label': 'Punti al ' + ord(i + 1) + ' classificato',
            onInput: e => { x.punti[i] = e.target.value.replace(/[^0-9]/g, ''); if (e.target.value !== x.punti[i]) e.target.value = x.punti[i]; msg(); } })))),
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { type: 'button', class: 'btn', id: pref + '-aggiungi', 'aria-disabled': x.punti.length >= 50 ? 'true' : null,
          onClick: () => { if (x.punti.length < 50) { x.punti.push('0'); c.ridisegna(); requestAnimationFrame(() => document.getElementById(pref + '-pos-' + x.punti.length)?.focus()); } } }, 'Aggiungi posizione'),
        h('button', { type: 'button', class: 'btn', id: pref + '-togli', 'aria-disabled': x.punti.length <= 1 ? 'true' : null,
          onClick: () => { if (x.punti.length > 1) { x.punti.pop(); c.ridisegna(); } } }, 'Togli l’ultima')),
      h('span', { class: 'piccolo' }, 'Dopo l’ultima posizione premiata si prendono 0 punti. Chi arriva dopo non può prendere più punti di chi lo precede.')),
    h('div', { class: 'campo', stile: 'max-width:280px' }, h('label', { for: pref + '-scarti' }, 'Risultati peggiori scartati'),
      h('input', { id: pref + '-scarti', type: 'text', inputmode: 'numeric', value: x.scarti, onInput: e => { x.scarti = e.target.value.replace(/[^0-9]/g, ''); } }),
      h('span', { class: 'piccolo' }, 'Da 0 a 5. Il pilota tiene sempre almeno un risultato.')),
    h('p', { class: 'avviso', id: pref + '-msg', role: 'status', hidden: !GR.verificaPunti(numeri(x.punti)) }, GR.verificaPunti(numeri(x.punti)) || ''),
    x.errore ? h('p', { class: 'avviso', role: 'alert', id: pref + '-errore', tabindex: '-1' }, x.errore) : null);
}

function storiaPunti(k) {
  const s = (k.storia || []).slice(0, 5);
  if (!s.length) return null;
  return h('div', { 'data-storia-punti': '' }, h('h3', { class: 'h-blk', stile: 'font-size:15px' }, 'Cambi di punteggio'),
    h('ul', { class: 'testo2', stile: 'margin:6px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px' }, s.map(r => h('li', null,
      M.dataBreve(String(r.quando).slice(0, 10)) + ' · ' + (r.punti_prima ? 'punti ' + elenco(r.punti_prima) + ' → ' + elenco(r.punti_dopo) : 'creato con punti ' + elenco(r.punti_dopo))
      + (r.scarti_prima != null && r.scarti_prima !== r.scarti_dopo ? ' · scarti ' + r.scarti_prima + ' → ' + r.scarti_dopo : r.punti_prima ? '' : ' · scarti ' + r.scarti_dopo)))));
}

function campionatiSez(c, puoCrea) {
  const camps = c.F.campionatiCircuito ? c.F.campionatiCircuito(c.sessione, c.pid) : [];
  const scarti = (v) => (String(v).trim() === '' ? 0 : Number(v));
  const salvaNuovo = async () => {
    const m = GR.verificaPunti(numeri(nuovoCamp.punti));
    if (m) { nuovoCamp.errore = m; c.ridisegna(); return; }
    const r = await c.F.salvaCampionato(c.sessione, c.pid, { titolo: nuovoCamp.titolo, stagione: Number(nuovoCamp.stagione) || Number(c.F.oggi().slice(0, 4)),
      punti: numeri(nuovoCamp.punti), scarti: scarti(nuovoCamp.scarti), stato: 'pubblicato' });
    if (r && r.ok) { Object.assign(nuovoCamp, { aperto: false, titolo: '', errore: '', punti: PRONTO.classico.map(String), scarti: '1' }); setEsito('gare', 'Campionato creato: assegna le gare come prove'); } else nuovoCamp.errore = (r && r.motivo) || 'Non creato';
    c.ridisegna();
  };
  const salvaPunti = async (k) => {
    const p = numeri(ed.punti), m = GR.verificaPunti(p);
    if (m) { ed.errore = m; c.ridisegna(); return; }
    const svolte = k.prove.filter(x => x.svolta).length;
    if (svolte) {
      const ok = await conferma({ titolo: 'Cambiare il punteggio?', etichetta: 'Cambia il punteggio', azione: 'usare i punti ' + elenco(p) + (scarti(ed.scarti) ? ' con ' + scarti(ed.scarti) + ' scarti' : ' senza scarti'),
        perimetro: k.titolo + ' · ' + svolte + (svolte === 1 ? ' prova già corsa' : ' prove già corse'),
        conseguenze: ['la classifica pubblica su KeiPaddock si ricalcola subito su tutte le prove già corse', 'il cambio resta nello storico del campionato'], responsabilita: 'circuito organizzatore' });
      if (!ok) return;
    }
    const r = await c.F.salvaCampionato(c.sessione, c.pid, { id: k.id, punti: p, scarti: scarti(ed.scarti) });
    if (r && r.ok) { ed.id = null; ed.errore = ''; setEsito('gare', 'Punteggio salvato · ' + k.titolo + ' · classifica ricalcolata'); }
    else { ed.errore = (r && r.motivo) || 'Non salvato'; requestAnimationFrame(() => document.getElementById('gp-errore')?.focus()); }
    c.ridisegna();
  };
  const scheda = (k) => {
    const aperto = ed.id === k.id, concluso = k.stato === 'concluso';
    const testa = k.classifica.length ? 'In testa: ' + k.classifica[0].pilota + ' · ' + k.classifica[0].punti + ' punti' : 'Nessuna prova ancora corsa';
    return h('div', { class: 'pannello', stile: 'padding:14px;display:flex;flex-direction:column;gap:12px', 'data-campionato-m': k.slug },
      h('div', { stile: 'display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap' },
        h('div', { stile: 'display:flex;flex-direction:column;gap:2px;min-width:0' },
          h('span', { class: 'piccolo' }, 'Stagione ' + k.stagione + ' · ' + k.prove.length + (k.prove.length === 1 ? ' prova' : ' prove') + (concluso ? ' · concluso' : k.stato === 'bozza' ? ' · bozza' : '')),
          h('b', null, k.titolo), etichettaCampionato(k), etichettaAci(k), h('span', { class: 'testo2' }, testa),
          h('span', { class: 'testo2', 'data-punti-attuali': '' }, 'Punti ' + elenco(k.punti) + ' · ' + (k.scarti ? 'scarta ' + k.scarti + (k.scarti === 1 ? ' risultato' : ' risultati') : 'nessuno scarto'))),
        puoCrea && !aperto && !concluso ? h('button', { class: 'btn', 'data-modifica-punti': k.slug, onClick: () => { Object.assign(ed, { id: k.id, punti: k.punti.map(String), scarti: String(k.scarti), errore: '' }); c.ridisegna(); } }, 'Punteggio') : null),
      concluso ? h('p', { class: 'piccolo' }, 'Campionato concluso: il punteggio non si cambia più.') : null,
      aperto ? h('div', { stile: 'display:flex;flex-direction:column;gap:12px;border-top:1px solid var(--line);padding-top:12px' },
        editorPunti(c, ed, 'gp'),
        h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pieno', id: 'gp-salva', onClick: () => salvaPunti(k) }, 'Salva il punteggio'),
          h('button', { class: 'btn', onClick: () => { ed.id = null; ed.errore = ''; c.ridisegna(); } }, 'Annulla'))) : null,
      storiaPunti(k));
  };
  return h('section', { class: 'sez', 'data-campionati-m': '' },
    h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Campionati'), puoCrea && !nuovoCamp.aperto ? h('button', { class: 'btn', id: 'gm-nuovo-camp', onClick: () => { nuovoCamp.aperto = true; c.ridisegna(); } }, 'Nuovo campionato') : null),
    h('p', { class: 'testo2' }, 'Il punteggio lo decidi tu: quanti punti a ogni posizione e quanti risultati peggiori scartare. Puoi cambiarlo anche a stagione in corso: la classifica su KeiPaddock si ricalcola da sola.'),
    nuovoCamp.aperto ? h('div', { class: 'pannello', stile: 'padding:14px;display:flex;flex-direction:column;gap:12px;max-width:760px' },
      h('div', { class: 'griglia2' }, ...[['gc-titolo', 'Titolo', 'titolo'], ['gc-stagione', 'Stagione', 'stagione']].map(([id, et, k]) =>
        h('div', { class: 'campo' }, h('label', { for: id }, et), h('input', { id, value: nuovoCamp[k], inputmode: k === 'stagione' ? 'numeric' : null, onInput: e => { nuovoCamp[k] = e.target.value; } })))),
      editorPunti(c, nuovoCamp, 'gc'),
      h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn pieno', id: 'gc-salva', onClick: salvaNuovo }, 'Crea il campionato'), h('button', { class: 'btn', onClick: () => { nuovoCamp.aperto = false; nuovoCamp.errore = ''; c.ridisegna(); } }, 'Annulla'))) : null,
    camps.length ? h('div', { stile: 'display:flex;flex-direction:column;gap:10px' }, camps.map(scheda))
      : h('p', { class: 'testo2' }, 'Nessun campionato. Un campionato raccoglie più gare (le prove) e somma i punti in una classifica unica.'));
}
