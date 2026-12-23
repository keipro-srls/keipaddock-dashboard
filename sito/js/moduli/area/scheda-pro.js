// SCHEDA-PRO-01 (Salvo 14/12/2026 21:43): «https://keipaddock.com/#/area-pro questa deve essere la pagina che si apre da Manager».
// manager.keipaddock.com/#/area/pro/scheda: il professionista crea e modifica la sua pagina pubblica (stesse funzioni del database di
// keipaddock.com: professionista_mio, professionista_salva_mio; foto e logo nel bucket «professionisti»). Senza scheda è l'affiliazione.
import { h } from '../../core/ui.js';
import * as RM from '../../core/remoto.js';
import { CONFIG } from '../../config.js';
import { logoPng } from '../../core/logo-png.js';
import { attivita, cambiaAttivita } from '../../core/attivita.js';
import { PISTE_DEMO } from '../../dati/piste-demo.js';
import { scegliPiste, statoPiste } from './scegli-piste.js';

const reale = () => CONFIG.modo === 'reale';
const TIPI = { meccanico: 'Meccanico', preparatore: 'Motorista e preparatore', team: 'Team con kart da competizione', coach: 'Coach di guida', foto: 'Foto e video' };
const STATI = { 'In attesa': ['Affiliazione in verifica', 'La Direzione KeiPaddock controlla la tua scheda. Quando ti approva compari su KeiPaddock.'],
  Approvato: ['Affiliato a KeiPaddock', 'I piloti ti trovano su KeiPaddock e ti chiedono la giornata.'], Rifiutato: ['Affiliazione non accettata', ''], Sospeso: ['Affiliazione sospesa', ''] };
const servVuoto = () => ({ id: '', nome: '', descrizione: '', prezzo: '', unita: 'a prenotazione', per: 'tutti', capacitaGiorno: '3' });
const vuoto = (email) => ({ attivita: ['meccanico'], nome: '', telefono: '', email: email || '', zona: '', regione: 'Sicilia', descrizione: '', sito: '', instagram: '', consenso: false, piste: [], servizi: [servVuoto()], palmares: [], foto: [], logo: null });
const daPro = (p) => ({ attivita: attivita(p).slice(), nome: p.nome, telefono: p.telefono || '', email: p.email || '', zona: p.zona || '', regione: p.regione || '', descrizione: p.descrizione || '', sito: p.sito || '', instagram: p.instagram || '', consenso: true,
  piste: (p.piste_dettaglio || []).map(x => x.id), servizi: (p.servizi || []).map(s => ({ ...s, prezzo: String(s.prezzo ?? '').replace('.', ','), capacitaGiorno: String(s.capacitaGiorno ?? '') })),
  palmares: (p.palmares || []).map(x => ({ anno: x.anno ? String(x.anno) : '', titolo: x.titolo })), foto: (p.foto || []).slice(), logo: p.logo || null });
const DEMO_PRO = { id: 'pr1', tipo: 'meccanico', nome: 'Officina Rossi', telefono: '3330000000', email: 'officina@demo.it', zona: 'Trapani', regione: 'Sicilia', descrizione: 'Assistenza in pista per kart a noleggio e privati.',
  sito: null, instagram: null, stato: 'Approvato', slug: 'officina-rossi', piste: ['p13'], piste_dettaglio: [{ id: 'p13', nome: 'Circuito Internazionale Triscina' }],
  servizi: [{ id: 's1', nome: 'Assistenza meccanica', descrizione: '', prezzo: 70, unita: 'a prenotazione', per: 'tutti', capacitaGiorno: 3 }], palmares: [], foto: [], logo: null };

const S = { pid: null, propria: false, carico: false, pro: null, f: null, piste: null, cerca: statoPiste(), esito: '', ok: false, invio: false, foto: '' };
export function azzeraScheda() { S.carico = false; S.cerca = statoPiste(); S.pro = null; S.f = null; S.piste = null; S.esito = ''; }
const salvataDemo = (d) => ({ ...JSON.parse(JSON.stringify(DEMO_PRO)), ...d, tipo: d.attivita[0], piste_dettaglio: PISTE_DEMO.filter(x => d.piste.includes(x.id)) });
async function rpc(nome, arg = {}) {
  if (reale()) return RM.rpc(nome, arg, { schema: 'keipaddock' });
  if (nome === 'professionista_mio') return S.demoSalvato || JSON.parse(JSON.stringify(DEMO_PRO));
  if (nome === 'professionisti_direzione') return [S.demoSalvato || JSON.parse(JSON.stringify(DEMO_PRO))];
  if (nome === 'professionista_modifica') { S.demoSalvato = salvataDemo(arg.d); return { ok: true }; }
  if (nome === 'professionista_salva_mio') { S.demoSalvato = salvataDemo(arg.d); return { ok: true }; }
  if (nome === 'piste_da_scegliere') return PISTE_DEMO;
  return null;
}
/** La propria scheda oppure, per la Direzione, quella di S.pid (CALENDARIO-PRO-01: «modificabile come per le piste»). */
const leggi = async () => { if (!S.pid) return rpc('professionista_mio'); if (S.propria) return ((await rpc('area_pro_di', { p_id: S.pid })) || {}).scheda; const p = ((await rpc('professionisti_direzione')) || []).find(x => x.id === S.pid); if (!p) throw new Error('Professionista non trovato'); return p; };
async function carica(c, email) {
  S.carico = true;
  try { S.pro = await leggi(); } catch (e) { S.esito = e.message; S.pro = null; }
  S.f = S.pro ? daPro(S.pro) : vuoto(email);
  c.ridisegna(); leggiPiste(c);
}
/** PISTE-SCELTE-01: tutte le piste del catalogo; quelle già scelte si vedono anche se l'elenco non si legge. */
async function leggiPiste(c) {
  S.piste = null; try { S.piste = (await rpc('piste_da_scegliere')) || []; } catch { S.piste = false; }
  c.ridisegna();
}
async function salva(c) {
  const f = S.f; S.ok = false;
  const err = (t) => { S.esito = t; c.ridisegna(); };
  if (!f.nome.trim()) return err('Scrivi il nome.');
  if ((!S.pid || S.propria) && f.telefono.replace(/\D/g, '').length < 6) return err('Scrivi il telefono: lo vede solo KeiPaddock.');
  if (!f.consenso) return err('Serve il consenso al trattamento dei dati.');
  const servizi = f.servizi.filter(s => String(s.nome).trim() || String(s.prezzo).trim());
  if (servizi.some(s => !String(s.nome).trim() || !/^\d{1,4}([.,]\d{1,2})?$/.test(String(s.prezzo).trim()))) return err('Ogni servizio ha un nome e un prezzo (0 se è compreso).');
  if (S.invio) return; S.invio = true; S.esito = 'Salvo…'; c.ridisegna();
  const d = { ...f, servizi: servizi.map(s => ({ ...s, prezzo: String(s.prezzo).trim() })), palmares: f.palmares.filter(x => String(x.titolo).trim()) };
  let r; try { r = await (S.pid ? rpc('professionista_modifica', { p_id: S.pid, d: { ...d, ...(S.pro.aggiornato ? { aggiornato: S.pro.aggiornato } : {}) } }) : rpc('professionista_salva_mio', { d })); } catch (e) { r = { ok: false, motivo: e.message }; }
  S.invio = false;
  if (!r || !r.ok) return err((r && r.motivo) || 'Salvataggio non riuscito');
  S.ok = true; S.esito = r.nuovo ? 'Affiliazione inviata: la Direzione KeiPaddock la controlla. Intanto carica foto e logo.' : 'Salvato: la pagina pubblica è già aggiornata.';
  try { S.pro = await leggi(); S.f = daPro(S.pro); } catch { /* resta il modulo */ }
  c.ridisegna(); c.cambiata && c.cambiata();
}
async function riduci(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.85));
}
async function caricaFoto(c, files, logo) {
  S.foto = 'Carico…'; c.ridisegna();
  try {
    if (!reale()) throw new Error('Nella demo le foto non si caricano');
    const t = await RM.tokenFresco(); if (!t || !S.pro) throw new Error('Accedi di nuovo');
    for (const fl of [...files].slice(0, logo ? 1 : 10 - S.f.foto.length)) {
      const nome = S.pro.id + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + (logo ? '.png' : '.jpg');
      const r = await fetch(CONFIG.supabase.url + '/storage/v1/object/professionisti/' + nome, { method: 'POST', headers: { apikey: CONFIG.supabase.chiave, Authorization: 'Bearer ' + t, 'Content-Type': logo ? 'image/png' : 'image/jpeg' }, body: await (logo ? logoPng(fl) : riduci(fl)) });
      if (!r.ok) throw new Error('Foto non caricata (' + r.status + ')');
      const u = CONFIG.supabase.url + '/storage/v1/object/public/professionisti/' + nome; if (logo) S.f.logo = u; else S.f.foto.push(u);
    }
    S.foto = ''; await salva(c);
  } catch (e) { S.foto = e.message; c.ridisegna(); }
}

/** La pagina «La tua pagina»: la stessa di keipaddock.com/#/area-pro, nel Manager. */
export function vSchedaPro(c, email, solo, pid = null) {   // solo: 'profilo' | 'servizi' (gestionale del professionista); senza, tutto (affiliazione)
  if (S.pid !== pid) { azzeraScheda(); S.pid = pid; } S.propria = !!c.propria;   // la Direzione apre quella di un altro
  if (!S.carico) carica(c, email);
  if (pid && S.carico && !S.pro && S.esito) return [h('p', { class: 'errore', role: 'alert' }, 'Scheda non letta: ' + S.esito)];
  if (!S.f) return [h('p', { role: 'status' }, 'Carico la tua scheda…')];
  const f = S.f, p = S.pro, st = p && STATI[p.stato], rd = () => c.ridisegna();
  const campo = (k, et, tipo, ac) => h('div', { class: 'campo' }, h('label', { for: 'sp-' + k }, et), h('input', { id: 'sp-' + k, type: tipo || 'text', autocomplete: ac || null, value: f[k] || '', onInput: e => { f[k] = e.target.value; } }));
  const chip = (on, t, fn, extra) => h('button', { type: 'button', class: on ? 'btn pieno' : 'btn', 'aria-pressed': String(on), onClick: fn, ...(extra || {}) }, t);
  const due = (...x) => h('div', { class: 'ar-due' }, ...x);
  const servizio = (s, i) => h('div', { class: 'ar-carta ar-serv', 'data-servizio': String(i) },
    due(h('div', { class: 'campo' }, h('label', { for: 'sps-n' + i }, 'Servizio'), h('input', { id: 'sps-n' + i, value: s.nome, placeholder: 'es. Assistenza per la giornata', onInput: e => { s.nome = e.target.value; } })),
      h('div', { class: 'campo' }, h('label', { for: 'sps-p' + i }, 'Prezzo in euro (0 se compreso)'), h('input', { id: 'sps-p' + i, inputmode: 'decimal', value: s.prezzo, onInput: e => { s.prezzo = e.target.value; } }))),
    h('div', { class: 'campo' }, h('label', { for: 'sps-d' + i }, 'Cosa comprende (facoltativo)'), h('textarea', { id: 'sps-d' + i, rows: 3, maxlength: 400, placeholder: 'Cosa è incluso, cosa si paga a parte, chi risponde dei danni', onInput: e => { s.descrizione = e.target.value; } }, s.descrizione || '')),
    due(h('div', { class: 'campo' }, h('label', { for: 'sps-c' + i }, 'Quanti al giorno'), h('input', { id: 'sps-c' + i, inputmode: 'numeric', value: s.capacitaGiorno, onInput: e => { s.capacitaGiorno = e.target.value; } })), h('span')),
    h('div', { class: 'ar-chips' }, [['a prenotazione', 'Per prenotazione'], ['a pilota', 'Per pilota']].map(([v, t]) => chip(s.unita === v, t, () => { s.unita = v; rd(); }))),
    h('div', { class: 'ar-chips' }, [['tutti', 'Per tutti'], ['kart-proprio', 'Chi ha il suo kart'], ['noleggio', 'Chi noleggia']].map(([v, t]) => chip(s.per === v, t, () => { s.per = v; rd(); }))),
    f.servizi.length > 1 ? h('button', { type: 'button', class: 'btn-testo', onClick: () => { f.servizi.splice(i, 1); rd(); } }, 'Togli il servizio') : null);
  const vedi = (k) => !solo || solo === k;
  return [
    !vedi('profilo') ? null : st ? h('div', { class: 'ar-carta', 'data-stato-pro': p.stato }, h('b', null, st[0]), h('p', { class: 'piccolo' }, p.motivo ? 'Motivo: ' + p.motivo : st[1]),
      p.stato === 'Approvato' && p.slug ? h('a', { href: 'https://keipaddock.com/#/professionisti/' + p.slug, target: '_blank', rel: 'noopener', 'data-pagina-pubblica': '' }, 'Guarda la tua pagina pubblica') : null)
      : h('p', { class: 'ar-stato' }, '29 € + IVA al mese oppure 290 € + IVA all’anno, nessuna commissione: i piloti ti trovano, ti chiedono la giornata e pagano te, in pista. Se hai KartLab Factory o KartLab Engine la pagina è inclusa.'),
    !vedi('profilo') ? null : h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, 'Che cosa fai'), h('span', null, 'anche più di una')), h('div', { class: 'ar-chips', role: 'group', 'aria-label': 'Che cosa fai', 'data-attivita': '' },
      Object.entries(TIPI).map(([k, t]) => { const on = f.attivita.includes(k); return chip(on, (on ? '✓ ' : '') + t, () => { f.attivita = cambiaAttivita(f.attivita, k); rd(); }); }))),
    !vedi('profilo') ? null : h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, 'Chi sei')), h('div', { class: 'ar-form' }, campo('nome', 'Nome o nome del team', '', 'organization'),
      due(campo('telefono', 'Telefono (lo vede solo KeiPaddock)', 'tel', 'tel'), campo('email', 'Email (facoltativa)', 'email', 'email')),
      due(campo('zona', 'Città o zona'), campo('regione', 'Regione')), campo('descrizione', 'Due righe per i piloti'),
      due(campo('sito', 'Sito (https://…)', 'url'), campo('instagram', 'Instagram, es. teambianchi')))),
    !vedi('profilo') ? null : h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, 'Dove lavori')), h('p', { class: 'piccolo' }, 'I piloti leggono in quali piste ti trovano. Il turno in pista si prenota sempre dalla pista.'),
      scegliPiste({ elenco: S.piste, scelte: f.piste, note: (p && p.piste_dettaglio) || [], stato: S.cerca, riprova: () => { rd(); leggiPiste(c); } })),
    !vedi('servizi') ? null : h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, 'I tuoi servizi')), f.servizi.map(servizio),
      f.servizi.length < 12 ? h('button', { type: 'button', class: 'btn', onClick: () => { f.servizi.push(servVuoto()); rd(); } }, '+ Un altro servizio') : null),
    !vedi('profilo') ? null : h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, 'Palmarès'), h('span', null, 'facoltativo')),
      f.palmares.map((x, i) => h('div', { class: 'ar-pal' }, h('input', { inputmode: 'numeric', placeholder: 'Anno', 'aria-label': 'Anno', value: x.anno, onInput: e => { x.anno = e.target.value; } }),
        h('input', { placeholder: 'es. Campione regionale KZ2', 'aria-label': 'Risultato', value: x.titolo, onInput: e => { x.titolo = e.target.value; } }),
        h('button', { type: 'button', class: 'btn-testo', onClick: () => { f.palmares.splice(i, 1); rd(); } }, 'Togli'))),
      f.palmares.length < 30 ? h('button', { type: 'button', class: 'btn', onClick: () => { f.palmares.push({ anno: '', titolo: '' }); rd(); } }, '+ Un risultato') : null),
    !vedi('profilo') ? null : h('section', { class: 'ar-sez' }, h('div', { class: 'ar-sez-tit' }, h('h2', null, 'Foto e logo')), p ? [
      h('div', { class: 'ar-foto' }, f.foto.map((u, i) => h('figure', null, h('img', { src: u, alt: '' }), h('button', { type: 'button', 'aria-label': 'Togli la foto', onClick: () => { f.foto.splice(i, 1); salva(c); } }, '✕')))),
      h('div', { class: 'ar-chips' }, h('label', { class: 'btn' }, '+ Foto', h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onChange: e => e.target.files.length && caricaFoto(c, e.target.files, false) })),
        h('label', { class: 'btn' }, f.logo ? 'Cambia il logo' : '+ Logo', h('input', { type: 'file', accept: 'image/*', hidden: true, onChange: e => e.target.files.length && caricaFoto(c, e.target.files, true) })),
        f.logo ? h('img', { src: f.logo, alt: 'Il tuo logo', class: 'ar-logo-pro' }) : null),
      S.foto ? h('p', { class: 'piccolo', role: 'status' }, S.foto) : null] : h('p', { class: 'piccolo' }, 'Le carichi dopo aver inviato l’affiliazione.')),
    p ? null : h('label', { class: 'ar-consenso' }, h('input', { type: 'checkbox', checked: f.consenso ? true : null, onChange: e => { f.consenso = e.target.checked; } }),
      h('span', null, 'Acconsento al trattamento dei dati per l’affiliazione (', h('a', { href: 'https://keipaddock.com/privacy/', target: '_blank', rel: 'noopener' }, 'informativa'), ')')),
    S.esito ? h('p', { class: S.ok ? 'esito' : 'errore', role: S.ok ? 'status' : 'alert' }, S.esito) : null,
    h('p', null, h('button', { type: 'button', class: 'btn pieno', 'data-salva-pro': '', onClick: () => salva(c) }, p ? 'Salva' : 'Invia l’affiliazione')),
  ];
}
