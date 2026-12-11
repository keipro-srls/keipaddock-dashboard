// KeiPaddock Manager · «La tua pista» (Salvo 11/12/2026: «deve essere molto, molto più semplice: la deve usare anche chi non sa usare il telefono»).
// Una pagina sola, quattro riquadri grandi: Foto e logo · Noleggio kart · Con il proprio kart · Orari.
// Ogni cosa si salva con un tocco. Dietro le quinte crea e aggiorna gli stessi dati delle pagine dettagliate
// (tipologia, mezzo, servizio, fasce, orari): le pagine di prima restano per chi vuole i dettagli.
// Salvo 11/12/2026: «noi diamo i dettami, loro si arrangiano»: la pista pubblica da sola, senza approvazione KeiPRO (KeiPRO può ritirare dopo).
import { h } from '../../core/ui.js';
import * as M from '../../core/motore.js';
import * as A from '../../core/accesso.js';
import { puoPartner } from '../../core/permessi.js';
import { testata, setEsito } from './_voce.js';
import * as I from '../../core/immagini.js';

const st = { aperto: null, b: null, caricando: null, anteprima: {} };
const nid = (s, p) => s.id + '-' + p + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
const num = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const GIORNI = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Gio'], [5, 'Ven'], [6, 'Sab'], [0, 'Dom']];
const STILE = {
  box: 'background:var(--card,#fff);border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)',
  tit: 'font-size:22px;font-weight:600;margin:0',
  grande: 'min-height:56px;padding:0 26px;font-size:18px;border-radius:999px',
  campo: 'display:flex;flex-direction:column;gap:6px;font-size:16px;font-weight:600',
  input: 'min-height:52px;font-size:20px;padding:0 14px;border-radius:14px',
};
const fatto = (c, testo) => { setEsito('facile', testo); c.ridisegna(); };

/** Stato di un servizio in parole semplici. */
function statoSv(sv) {
  if (!sv) return ['neu', 'Spento'];
  if ((sv.stato === 'Pubblicato' || sv.stato === 'In revisione KeiPRO') && sv.online !== false) return ['ok', 'Online'];
  return ['neu', 'Spento'];
}
const pill = ([k, t]) => h('span', { class: 'stato ' + k, 'data-facile-stato': t, stile: 'font-size:15px;padding:6px 12px;border-radius:999px;font-weight:600;background:' + (k === 'ok' ? '#E3F7E8;color:#1B7A32' : k === 'warn' ? '#FFF4D6;color:#8A5A00' : '#EEE;color:#555') }, t);
const campo = (et, input, nota) => h('label', { stile: STILE.campo }, et, input, nota ? h('span', { class: 'piccolo', stile: 'font-weight:400' }, nota) : null);
const inp = (obj, k, opz = {}) => h('input', { type: opz.tipo || 'text', inputmode: opz.im || null, value: obj[k] ?? '', placeholder: opz.ph || null, 'data-f': opz.id || k, stile: STILE.input + (opz.largo ? '' : ';max-width:260px'),
  onInput: e => { obj[k] = e.target.value; } });

// ---------- 1 · Foto e logo
function fotoLogo(c, sede, puo) {
  const gr = sede.cfg.grafica || {};
  // KPD-MIGRA-01: anteprima subito (st.anteprima), prima ancora del caricamento; resta finché il server non conferma
  const foto = (st.anteprima || {}).foto || (sede.portale || {}).foto || (gr.copertina || {}).url, logo = (st.anteprima || {}).logo || (sede.portale || {}).logo || (gr.logo || {}).url;
  const carica = async (k, f) => {
    if (!f) return;
    const formato = k === 'foto' ? 'copertina' : 'logo';
    let pronto;
    try { pronto = await I.prepara(f, formato); } catch (e) { return fatto(c, e.message); }
    if (!pronto) return;                                              // ritaglio annullato
    st.anteprima = { ...(st.anteprima || {}), [k]: pronto.anteprima }; st.caricando = k; c.ridisegna();
    try {
      const url = await c.F.caricaFotoCircuito(c.pid, formato, pronto.file);
      await c.F.scriviSede(c.pid, s => { s.cfg.grafica = s.cfg.grafica || { foto: [] }; s.cfg.grafica[formato] = { nome: f.name, url }; s.portale[k === 'foto' ? 'foto' : 'logo'] = url; });
      delete st.anteprima[k];                                         // da qui si vede quella salvata sul server
      st.caricando = null; fatto(c, k === 'foto' ? 'Foto cambiata: la vedono subito i piloti su KeiPaddock' : 'Logo cambiato: lo vedono subito i piloti su KeiPaddock');
    } catch (e) { st.caricando = null; delete st.anteprima[k]; fatto(c, 'Non caricata: ' + e.message); }
  };
  const bottone = (k, et) => puo ? h('label', { class: 'btn pieno', stile: STILE.grande + ';display:inline-flex;align-items:center;cursor:pointer;align-self:flex-start', for: 'fac-' + k },
    st.caricando === k ? 'Carico…' : et, h('input', { id: 'fac-' + k, type: 'file', accept: I.ACCETTA, stile: 'position:absolute;width:1px;height:1px;opacity:0', onChange: e => { const f = e.target.files[0]; e.target.value = ''; carica(k, f); } })) : null;
  return h('section', { stile: STILE.box, 'data-facile': 'foto' },
    h('h2', { stile: STILE.tit }, '1 · Foto e logo'),
    h('div', { stile: 'display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start' },
      h('div', { stile: 'display:flex;flex-direction:column;gap:10px' },
        foto ? h('img', { src: foto, alt: 'Foto della pista', stile: 'width:280px;height:170px;object-fit:cover;border-radius:16px' }) : h('div', { stile: 'width:280px;height:170px;border-radius:16px;background:#EEE;display:flex;align-items:center;justify-content:center;color:#666' }, 'Nessuna foto'),
        bottone('foto', foto ? 'Cambia la foto' : 'Metti la foto')),
      h('div', { stile: 'display:flex;flex-direction:column;gap:10px' },
        logo ? h('img', { src: logo, alt: 'Logo', stile: 'width:170px;height:170px;object-fit:contain;border-radius:16px;background:#F5F5F7' }) : h('div', { stile: 'width:170px;height:170px;border-radius:16px;background:#EEE;display:flex;align-items:center;justify-content:center;color:#666' }, 'Nessun logo'),
        bottone('logo', logo ? 'Cambia il logo' : 'Metti il logo'))),
    h('p', { class: 'piccolo' }, 'La foto e il logo li vedono i piloti su KeiPaddock. Va bene qualsiasi foto, anche dall’iPhone: la sistemiamo noi, tu scegli solo cosa far vedere.'));
}

// ---------- 2 · Noleggio kart
const servizioNoleggio = (sede) => sede.servizi.find(v => !A.eAccesso(v) && !((M.tipologia(sede, v.tipologia) || {}).propri) && !v.archiviato && v.stato !== 'Archiviato');
function noleggio(c, sede, puo) {
  const sv = servizioNoleggio(sede), mz = sv ? sede.modelli.find(m => (m.servizi || []).includes(sv.id)) : null;
  const apri = () => { st.aperto = 'noleggio'; st.b = { kart: mz ? mz.nome : (sv ? (M.tipologia(sede, sv.tipologia) || {}).nome : '') || '', durata: String(sv ? sv.durata : 10), prezzo: sv && sv.varianti[0] && sv.varianti[0].prezzo ? String(sv.varianti[0].prezzo.euro ?? '') : '',
    quanti: String(mz ? mz.flotta : sv ? sv.capacita : 10), eta: mz && mz.eta ? String(mz.eta) : '', altezza: mz && mz.altezza ? String(mz.altezza) : '' }; c.ridisegna(); };
  const sintesi = sv ? h('p', { stile: 'font-size:20px;margin:0' }, (mz ? mz.nome : sv.nome) + ' · turni da ' + sv.durata + ' minuti · ' + (sv.varianti[0] && sv.varianti[0].prezzo && sv.varianti[0].prezzo.euro != null ? sv.varianti[0].prezzo.euro + ' € a pilota' : 'prezzo da mettere'))
    : h('p', { stile: 'font-size:18px;margin:0;color:#555' }, 'Non hai ancora il noleggio online.');
  const aperto = st.aperto === 'noleggio' && st.b;
  return h('section', { stile: STILE.box, 'data-facile': 'noleggio' },
    h('div', { stile: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap' }, h('h2', { stile: STILE.tit }, '2 · Noleggio kart'), pill(statoSv(sv))),
    aperto ? formNoleggio(c, sede, sv, mz) : sintesi,
    !aperto && puo ? h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
      h('button', { class: 'btn pieno', id: 'fac-nol-modifica', stile: STILE.grande, onClick: apri }, sv ? 'Cambia' : 'Metti online il noleggio'),
      sv ? interruttore(c, sv, 'fac-nol-online') : null) : null);
}
function formNoleggio(c, sede, sv, mz) {
  const b = st.b;
  const salva = () => {
    const durata = num(b.durata), prezzo = num(b.prezzo), quanti = num(b.quanti);
    if (!String(b.kart).trim()) return fatto(c, 'Scrivi il nome del kart (es. SODI Sport 390)');
    if (!(durata > 0)) return fatto(c, 'Scrivi quanti minuti dura un turno');
    if (!(prezzo > 0)) return fatto(c, 'Scrivi il prezzo di un turno');
    if (!(quanti > 0)) return fatto(c, 'Scrivi quanti kart hai');
    c.F.scriviSede(c.pid, s => {
      const pista = s.risorse.find(r => /pista|tracciato/i.test(r.nome || '')) || s.risorse[0];
      let v = sv && s.servizi.find(x => x.id === sv.id), t = v && M.tipologia(s, v.tipologia), m = mz && s.modelli.find(x => x.id === mz.id);
      if (!t) { t = { id: nid(s, 't'), nome: b.kart.trim(), categoria: 'Kart', risorsa: pista.id, classe: 'tp-' + Date.now() }; s.tipologie.push(t); }
      if (!v) { v = { id: nid(s, 'sv'), tipologia: t.id, risorsa: t.risorsa || pista.id, riservaCassa: 0, intervallo: 5, tipoRisorsa: 'Unità singola', stato: 'Pubblicato', online: true, varianti: [] }; s.servizi.push(v); }
      Object.assign(v, { nome: b.kart.trim() + ' · ' + durata + ' minuti', durata, capacita: Math.min(quanti, (M.risorsa(s, v.risorsa) || pista).limite || quanti),
        varianti: [{ id: (v.varianti[0] || {}).id || 'v1', nome: '1 turno', turni: 1, prezzo: { modo: 'importo', euro: prezzo } }] });
      if (!m) { m = { id: nid(s, 'mz'), nome: b.kart.trim(), marca: '', modello: '', tipologia: t.id, servizi: [v.id], attivo: true, immagini: [], etichette: [], requisiti: '', video: '', motore: '', potenza: '', esperienza: 'Principiante', fuoriServizio: 0,
        descrizione: { it: '', en: { stato: 'automatica', testo: '', nota: '' } }, sicurezza: { it: '', en: { stato: 'da validare', testo: '', nota: '' } }, visibilita: { stato: 'Pubblicato', canali: ['portale'], pubblica: true, operatori: false, gestionale: true }, nuovoInSessione: true }; s.modelli.push(m); }
      Object.assign(m, { nome: b.kart.trim(), flotta: quanti, eta: num(b.eta) || null, altezza: num(b.altezza) || null, cilindrata: (b.kart.match(/(\d{2,3})/) || [])[1] ? Number(b.kart.match(/(\d{2,3})/)[1]) : m.cilindrata || null });
      if (!(m.servizi || []).includes(v.id)) m.servizi = [...(m.servizi || []), v.id];
    });
    st.aperto = null; st.b = null;
    fatto(c, sv ? 'Noleggio aggiornato: è già online' : 'Noleggio online: i piloti lo vedono e prenotano');
  };
  return h('div', { stile: 'display:flex;flex-direction:column;gap:14px' },
    campo('Che kart hai?', inp(b, 'kart', { ph: 'es. SODI Sport 390', id: 'kart', largo: true })),
    h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap' },
      campo('Minuti di un turno', inp(b, 'durata', { im: 'numeric', id: 'durata' })),
      campo('Prezzo a pilota (€)', inp(b, 'prezzo', { im: 'decimal', id: 'prezzo' })),
      campo('Quanti kart hai', inp(b, 'quanti', { im: 'numeric', id: 'quanti' }))),
    h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap' },
      campo('Età minima (facoltativa)', inp(b, 'eta', { im: 'numeric', id: 'eta' })),
      campo('Altezza minima in cm (facoltativa)', inp(b, 'altezza', { im: 'numeric', id: 'altezza' }))),
    h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
      h('button', { class: 'btn pieno', id: 'fac-nol-salva', stile: STILE.grande, onClick: salva }, sv ? 'Salva' : 'Metti online'),
      h('button', { class: 'btn', stile: STILE.grande, onClick: () => { st.aperto = null; st.b = null; c.ridisegna(); } }, 'Annulla')));
}
/** Acceso / spento con un tocco. Accendere la prima volta = richiesta a KeiPRO. */
function interruttore(c, sv, id) {
  const acceso = sv.online !== false && (sv.stato === 'Pubblicato' || sv.stato === 'In revisione KeiPRO');
  return h('button', { class: 'btn', id, stile: STILE.grande, role: 'switch', 'aria-checked': String(acceso), onClick: () => {
    c.F.scriviSede(c.pid, s => { const v = s.servizi.find(x => x.id === sv.id); if (acceso) v.online = false; else { v.online = true; v.stato = 'Pubblicato'; v.giaPubblicato = true; } });
    fatto(c, acceso ? 'Spento: i piloti non lo vedono più' : 'Acceso: i piloti lo vedono e prenotano');
  } }, acceso ? 'Spegni' : 'Accendi');
}

// ---------- 3 · Con il proprio kart
function proprio(c, sede, puo) {
  const sv = sede.servizi.find(v => A.eAccesso(v) && !v.archiviato);
  const fasce = sv ? sv.fasce || [] : [];
  const aperto = st.aperto === 'proprio' && st.b;
  const apri = () => { st.aperto = 'proprio'; const g = fasce.find(f => /giornata/i.test(f.nome)) || fasce[0], m = fasce.find(f => f !== g);
    st.b = { giornata: g && A.prezzoFascia(g) != null ? String(A.prezzoFascia(g)) : '', mezza: m && A.prezzoFascia(m) != null ? String(A.prezzoFascia(m)) : '', posti: String(sv ? sv.capacita : 20),
      da: g ? g.inizio : ((sede.cfg.orari.fasce || [])[0] || {}).da || '09:00', a: g ? g.fine : ((sede.cfg.orari.fasce || []).slice(-1)[0] || {}).a || '18:00', mezzaFine: m ? m.fine : '13:00' }; c.ridisegna(); };
  const salva = () => {
    const b = st.b, pg = num(b.giornata), pm = num(b.mezza), posti = num(b.posti);
    if (!(pg > 0)) return fatto(c, 'Scrivi il prezzo della giornata intera');
    if (!(posti > 0)) return fatto(c, 'Scrivi quanti piloti al massimo in un giorno');
    c.F.scriviSede(c.pid, s => {
      const pista = s.risorse.find(r => /pista|tracciato/i.test(r.nome || '')) || s.risorse[0];
      if (!s.tipologie.find(t => t.id === 'kart-proprio')) s.tipologie.push({ id: 'kart-proprio', nome: 'Kart proprio', categoria: 'Kart', risorsa: pista.id, classe: 'racing', propri: true });
      let v = sv && s.servizi.find(x => x.id === sv.id);
      if (!v) { v = A.nuovoServizio({ id: nid(s, 'sv'), nome: 'Prove libere con il tuo kart', tipologia: 'kart-proprio', risorsa: pista.id, riservaCassa: 0, online: true, stato: 'Pubblicato', varianti: [] }, s.cfg.orari.fasce); s.servizi.push(v); }
      const giorni = GIORNI.map(([g]) => g).filter(g => !(s.cfg.orari.chiusura || []).includes(g));
      const vecchie = v.fasce || [], fg = vecchie.find(f => /giornata/i.test(f.nome)) || {}, fm = vecchie.find(f => f !== fg && /mezza|mattina/i.test(f.nome)) || {};
      v.fasce = [{ ...fg, id: fg.id || 'giornata', nome: 'Giornata intera', inizio: b.da, fine: b.a, giorni: fg.giorni || giorni, posti: null, prezzo: { modo: 'importo', euro: pg } }];
      if (pm > 0) v.fasce.push({ ...fm, id: fm.id || 'mezza', nome: 'Mezza giornata', inizio: b.da, fine: b.mezzaFine || '13:00', giorni: fm.giorni || giorni, posti: null, prezzo: { modo: 'importo', euro: pm } });
      v.varianti = v.fasce.map(f => ({ id: f.id, nome: f.nome, turni: 1, prezzo: f.prezzo }));
      Object.assign(v, { capacitaModo: 'giorno', capacita: posti, durata: Math.max(1, A.minuti(v.fasce[0])) });
    });
    st.aperto = null; st.b = null;
    fatto(c, sv ? 'Prezzi e orari salvati: sono già online' : 'Aperto: i piloti con il loro kart possono prenotare');
  };
  const b = st.b;
  return h('section', { stile: STILE.box, 'data-facile': 'proprio' },
    h('div', { stile: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap' }, h('h2', { stile: STILE.tit }, '3 · Chi viene con il suo kart'), pill(statoSv(sv))),
    aperto ? h('div', { stile: 'display:flex;flex-direction:column;gap:14px' },
      h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap' },
        campo('Giornata intera (€ a pilota)', inp(b, 'giornata', { im: 'decimal', id: 'giornata' })),
        campo('Mezza giornata (€) · facoltativa', inp(b, 'mezza', { im: 'decimal', id: 'mezza' })),
        campo('Piloti al massimo in un giorno', inp(b, 'posti', { im: 'numeric', id: 'posti' }))),
      h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap' },
        campo('Dalle', inp(b, 'da', { tipo: 'time', id: 'da' })), campo('Alle', inp(b, 'a', { tipo: 'time', id: 'a' })),
        campo('La mezza giornata finisce alle', inp(b, 'mezzaFine', { tipo: 'time', id: 'mezzaFine' }))),
      h('p', { class: 'piccolo' }, 'Categorie, requisiti e gruppi restano quelli proposti: li cambi, se serve, in Accesso pista.'),
      h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
        h('button', { class: 'btn pieno', id: 'fac-pro-salva', stile: STILE.grande, onClick: salva }, sv ? 'Salva' : 'Apri ai kart dei piloti'),
        h('button', { class: 'btn', stile: STILE.grande, onClick: () => { st.aperto = null; st.b = null; c.ridisegna(); } }, 'Annulla')))
      : h('p', { stile: 'font-size:20px;margin:0' + (sv ? '' : ';color:#555;font-size:18px') }, sv ? fasce.map(f => f.nome + ' ' + (A.prezzoFascia(f) != null ? A.prezzoFascia(f) + ' €' : '—')).join(' · ') : 'I piloti con il loro kart non possono ancora prenotare.'),
    !aperto && puo ? h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
      h('button', { class: 'btn pieno', id: 'fac-pro-modifica', stile: STILE.grande, onClick: apri }, sv ? 'Cambia' : 'Apri ai kart dei piloti'),
      sv ? interruttore(c, sv, 'fac-pro-online') : null) : null);
}

// ---------- 4 · Orari
function orari(c, sede, puo) {
  const o = sede.cfg.orari || { fasce: [], chiusura: [] };
  const aperto = st.aperto === 'orari' && st.b;
  const testo = () => { const g = GIORNI.filter(([n]) => !(o.chiusura || []).includes(n)).map(([, t]) => t).join(' '); return (g || 'Nessun giorno') + ' · ' + ((o.fasce || []).filter(f => !f.giorni).map(f => f.da + '–' + f.a).join(', ') || 'orari da mettere'); };
  const apri = () => { const f = (o.fasce || []).filter(x => !x.giorni); st.aperto = 'orari'; st.b = { aperti: GIORNI.map(([g]) => g).filter(g => !(o.chiusura || []).includes(g)), mDa: (f[0] || {}).da || '09:00', mA: (f[0] || {}).a || '13:00', pDa: (f[1] || {}).da || '15:00', pA: (f[1] || {}).a || '19:00', pomeriggio: f.length > 1 || !f.length }; c.ridisegna(); };
  const salva = () => {
    const b = st.b; if (!b.aperti.length) return fatto(c, 'Scegli almeno un giorno di apertura');
    c.F.scriviSede(c.pid, s => { const altre = (s.cfg.orari.fasce || []).filter(x => x.giorni);   // fasce speciali (es. sera solo nel weekend) restano
      s.cfg.orari.fasce = [{ id: 'mat', nome: 'Mattina', da: b.mDa, a: b.mA }, ...(b.pomeriggio ? [{ id: 'pom', nome: 'Pomeriggio', da: b.pDa, a: b.pA }] : []), ...altre];
      s.cfg.orari.chiusura = GIORNI.map(([g]) => g).filter(g => !b.aperti.includes(g)); });
    st.aperto = null; st.b = null; fatto(c, 'Orari salvati: i turni seguono i nuovi orari');
  };
  const b = st.b;
  return h('section', { stile: STILE.box, 'data-facile': 'orari' },
    h('h2', { stile: STILE.tit }, '4 · Quando sei aperto'),
    aperto ? h('div', { stile: 'display:flex;flex-direction:column;gap:14px' },
      h('div', { role: 'group', 'aria-label': 'Giorni di apertura', stile: 'display:flex;gap:8px;flex-wrap:wrap' }, GIORNI.map(([g, t]) => {
        const on = b.aperti.includes(g);
        return h('button', { type: 'button', 'aria-pressed': String(on), 'data-giorno': g, stile: 'min-width:64px;min-height:56px;border-radius:16px;border:0;font-size:18px;font-weight:600;cursor:pointer;' + (on ? 'background:#0A84FF;color:#fff' : 'background:#EEE;color:#333'),
          onClick: () => { b.aperti = on ? b.aperti.filter(x => x !== g) : [...b.aperti, g]; c.ridisegna(); } }, t); })),
      h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end' }, campo('Mattina dalle', inp(b, 'mDa', { tipo: 'time', id: 'mDa' })), campo('alle', inp(b, 'mA', { tipo: 'time', id: 'mA' }))),
      h('label', { stile: 'display:flex;gap:10px;align-items:center;font-size:18px' }, h('input', { type: 'checkbox', checked: b.pomeriggio ? true : null, stile: 'width:26px;height:26px', onChange: e => { b.pomeriggio = e.target.checked; c.ridisegna(); } }), 'Aperto anche il pomeriggio'),
      b.pomeriggio ? h('div', { stile: 'display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end' }, campo('Pomeriggio dalle', inp(b, 'pDa', { tipo: 'time', id: 'pDa' })), campo('alle', inp(b, 'pA', { tipo: 'time', id: 'pA' }))) : null,
      h('div', { stile: 'display:flex;gap:10px;flex-wrap:wrap' },
        h('button', { class: 'btn pieno', id: 'fac-ora-salva', stile: STILE.grande, onClick: salva }, 'Salva gli orari'),
        h('button', { class: 'btn', stile: STILE.grande, onClick: () => { st.aperto = null; st.b = null; c.ridisegna(); } }, 'Annulla')))
      : h('p', { stile: 'font-size:20px;margin:0' }, testo()),
    !aperto && puo ? h('button', { class: 'btn pieno', id: 'fac-ora-modifica', stile: STILE.grande + ';align-self:flex-start', onClick: apri }, 'Cambia gli orari') : null);
}

function pagina(c) {
  const sede = c.dati && c.dati.sede;
  if (!sede) return h('div', null, testata(c, 'facile', 'La tua pista'), h('p', { class: 'testo2' }, 'Dati del circuito non disponibili.'));
  const puoCat = puoPartner(c.ctx, 'catalogo.modifica'), puoSede = puoPartner(c.ctx, 'sede.configura'), puoOrari = puoPartner(c.ctx, 'calendario.configura');
  return h('div', { stile: 'display:flex;flex-direction:column;gap:18px;max-width:860px', 'data-facile-pagina': '' },
    testata(c, 'facile', 'La tua pista', 'Le cose principali, in un posto solo. Tocca «Cambia», scrivi, salva.'),
    fotoLogo(c, sede, puoSede), noleggio(c, sede, puoCat), proprio(c, sede, puoCat), orari(c, sede, puoOrari),
    h('p', { class: 'piccolo' }, 'Per i dettagli (più kart, extra, calendari separati, gruppi) ci sono le pagine Mezzi e prezzi, Calendario e Accesso pista.'));
}

export default { id: 'facile', titolo: 'La tua pista', icona: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', render(c) { return pagina(c); } };
