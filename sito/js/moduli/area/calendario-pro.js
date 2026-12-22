// CALENDARIO-PRO-01 (Salvo, 22/12/2026: «deve essere modificabile come per le piste. anche loro devono avere il loro calendario»).
// Il mese del professionista: prenotazioni dei piloti, giorni in cui non lavora, piste in cui si trova, impegni suoi.
// Lo stesso calendario lo apre la Direzione (pid). Chi può lo decide il database (keipaddock.professionista_calendario*).
import { h } from '../../core/ui.js';
import * as RM from '../../core/remoto.js';
import { CONFIG } from '../../config.js';

const reale = () => CONFIG.modo === 'reale';
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const data = (s) => new Date(s + 'T12:00:00');
const oggi = () => iso(new Date());
const lungo = (s) => data(s).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const vuoto = () => ({ tipo: '', al: '', circuito_id: '', ora: '', titolo: '', id: null });
const S = { chi: null, mese: null, giorno: null, dati: null, chiesto: '', err: '', esito: '', f: vuoto(), invio: false };
export function azzeraCalendario() { Object.assign(S, { chi: null, mese: null, giorno: null, dati: null, chiesto: '', err: '', esito: '', f: vuoto(), invio: false }); }

/* dati dimostrativi, in memoria */
let demoN = 0; const DEMO = [];
function demo(nome, a) {
  const tra = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  if (nome === 'professionista_calendario') return { id: 'pr1', nome: 'Officina Rossi', piste: [{ id: 'p13', nome: 'Circuito Internazionale Triscina' }],
    voci: DEMO.filter(v => v.data >= a.p_dal && v.data <= a.p_al), prenotazioni: [{ data: tra(2), ora: '10:00', pista: 'Circuito Internazionale Triscina', pilota: 'Luca Bianchi', servizio: 'Assistenza meccanica', qta: 1, stato: 'Confermata' }].filter(v => v.data >= a.p_dal && v.data <= a.p_al) };
  if (nome === 'professionista_calendario_togli') { DEMO.splice(DEMO.findIndex(v => v.id === a.p_voce), 1); return { ok: true }; }
  const d = a.d; if (d.tipo === 'impegno' && !d.titolo.trim()) return { ok: false, motivo: 'Scrivi l’impegno' };
  if (d.id) { Object.assign(DEMO.find(v => v.id === d.id), { ora: d.ora, titolo: d.titolo }); return { ok: true }; }
  for (let g = d.data; g <= (d.al || d.data);) { DEMO.push({ id: 'v' + (++demoN), data: g, tipo: d.tipo, circuito_id: d.circuito_id || null, pista: d.circuito_id ? 'Circuito Internazionale Triscina' : null, ora: d.ora || null, titolo: d.titolo || null }); const x = data(g); x.setDate(x.getDate() + 1); g = iso(x); }
  return { ok: true, prenotazioni: 0 };
}
const rpc = async (nome, a) => reale() ? RM.rpc(nome, a, { schema: 'keipaddock' }) : demo(nome, a);

/** Le settimane intere (lunedì-domenica) che coprono il mese. */
function griglia(mese) {
  const [y, m] = mese.split('-').map(Number), primo = new Date(y, m - 1, 1, 12), ultimo = new Date(y, m, 0, 12);
  const d = new Date(primo); d.setDate(d.getDate() - (d.getDay() + 6) % 7); const l = [];
  while (d <= ultimo || l.length % 7) { l.push(iso(d)); d.setDate(d.getDate() + 1); }
  return l;
}
async function carica(c, pid) {
  const l = griglia(S.mese), chiave = (pid || '') + S.mese; S.chiesto = chiave;
  let r, err = ''; try { r = await rpc('professionista_calendario', { p_id: pid || null, p_dal: l[0], p_al: l[l.length - 1] }); } catch (e) { err = e.message; }
  if (S.chiesto !== chiave) return;   // nel frattempo si è cambiato mese
  S.dati = r || null; S.err = err; c.ridisegna();
}

/** pid: la scheda aperta dalla Direzione; senza, la propria. */
export function vCalendarioPro(c, pid) {
  if (S.chi !== (pid || 'mio')) { azzeraCalendario(); S.chi = pid || 'mio'; S.giorno = oggi(); S.mese = S.giorno.slice(0, 7); }
  if (S.chiesto !== (pid || '') + S.mese) { S.dati = null; carica(c, pid); }
  const rd = () => c.ridisegna(), D = S.dati, voci = (D && D.voci) || [], pren = (D && D.prenotazioni) || [], f = S.f;
  const sposta = (n) => { const x = data(S.mese + '-01'); x.setMonth(x.getMonth() + n); S.mese = iso(x).slice(0, 7); S.giorno = S.mese === oggi().slice(0, 7) ? oggi() : S.mese + '-01'; S.f = vuoto(); S.esito = ''; rd(); };
  const del = (g) => ({ v: voci.filter(x => x.data === g), p: pren.filter(x => x.data === g) });
  const cella = (g) => {
    const { v, p } = del(g), chiuso = v.some(x => x.tipo === 'chiuso'), piste = v.filter(x => x.tipo === 'pista'), imp = v.filter(x => x.tipo === 'impegno');
    const righe = [p.length ? ['pren', p.length + (p.length === 1 ? ' turno' : ' turni')] : null, chiuso ? ['no', 'Non lavoro'] : null, ...(chiuso ? [] : piste.map(x => ['pista', x.pista])), ...imp.map(x => ['imp', (x.ora ? x.ora + ' ' : '') + x.titolo])].filter(Boolean);
    return h('button', { type: 'button', class: 'cp-g' + (g.slice(0, 7) !== S.mese ? ' fuori' : '') + (g < oggi() ? ' passato' : '') + (g === oggi() ? ' oggi' : '') + (chiuso ? ' chiuso' : ''), 'data-giorno': g, 'aria-pressed': String(S.giorno === g),
      'aria-label': lungo(g) + (righe.length ? ': ' + righe.map(r => r[1]).join(', ') : ''), onClick: () => { S.giorno = g; S.f = vuoto(); S.esito = ''; rd(); } },
      h('b', null, String(Number(g.slice(8)))), righe.slice(0, 3).map(([k, t]) => h('span', { class: 'cp-' + k }, t)), righe.length > 3 ? h('span', { class: 'cp-piu' }, '+' + (righe.length - 3)) : null);
  };
  const manda = async (nome, a, fatto) => {
    if (S.invio) return; S.invio = true; S.esito = ''; rd();
    let r; try { r = await rpc(nome, { p_id: pid || null, ...a }); } catch (e) { r = { ok: false, motivo: e.message }; }
    S.invio = false;
    if (r && r.ok) { S.ok = true; S.f = vuoto(); S.esito = r.prenotazioni ? 'Salvato. Attenzione: in quei giorni ' + (r.prenotazioni === 1 ? 'c’è già 1 prenotazione, che resta valida.' : 'ci sono già ' + r.prenotazioni + ' prenotazioni, che restano valide.') : fatto; await carica(c, pid); }
    else { S.ok = false; S.esito = (r && r.motivo) || 'Non salvato'; rd(); }
  };
  const g = S.giorno, G = del(g), passato = g < oggi(), chiuso = G.v.some(x => x.tipo === 'chiuso');
  const apri = (tipo) => { S.f = { ...vuoto(), tipo, circuito_id: tipo === 'pista' && D.piste.length === 1 ? D.piste[0].id : '' }; S.esito = ''; rd(); };
  const campo = (k, et, tipo, extra = {}) => h('div', { class: 'campo' }, h('label', { for: 'cp-' + k }, et), h('input', { id: 'cp-' + k, type: tipo, value: f[k] || '', onInput: e => { f[k] = e.target.value; }, ...extra }));
  const modulo = !f.tipo ? null : h('div', { class: 'cp-modulo', 'data-modulo': f.tipo },
    f.tipo === 'pista' ? h('div', { class: 'campo' }, h('label', { for: 'cp-circuito_id' }, 'In quale pista'), h('select', { id: 'cp-circuito_id', onChange: e => { f.circuito_id = e.target.value; } },
      h('option', { value: '' }, 'Scegli…'), D.piste.map(x => h('option', { value: x.id, selected: f.circuito_id === x.id ? true : null }, x.nome)))) : null,
    f.tipo === 'impegno' ? [campo('titolo', 'Che cosa', 'text', { maxlength: 120, placeholder: 'es. Revisione motore' }), campo('ora', 'Ora (facoltativa)', 'time')] : campo('al', 'Fino al (facoltativo)', 'date', { min: g }),
    h('p', { class: 'piccolo' }, { chiuso: 'I piloti non possono prenotare.', pista: 'Quel giorno i piloti prenotano solo in quella pista.', impegno: 'Un appunto privato: sul sito non si vede.' }[f.tipo]),
    h('div', { class: 'ar-chips' }, h('button', { type: 'button', class: 'btn pieno', 'data-salva-voce': '', disabled: S.invio ? true : null, onClick: () => manda('professionista_calendario_salva', { d: { ...f, data: g } }, 'Salvato.') }, 'Salva'),
      h('button', { type: 'button', class: 'btn', onClick: () => { S.f = vuoto(); rd(); } }, 'Annulla')));
  const togli = (x, et) => h('button', { type: 'button', class: 'btn-testo', 'data-togli-voce': x.id, onClick: () => manda('professionista_calendario_togli', { p_voce: x.id }, 'Tolto.') }, et);
  const voce = (x) => h('div', { class: 'ar-riga' }, h('span', null, h('b', null, x.tipo === 'chiuso' ? 'Non lavoro' : x.tipo === 'pista' ? x.pista : x.titolo), h('small', null, x.tipo === 'chiuso' ? 'I piloti non possono prenotare' : x.tipo === 'pista' ? (chiuso ? 'Non vale: il giorno è chiuso' : 'Si prenota solo qui') : (x.ora ? x.ora + ' · ' : '') + 'Impegno privato')),
    h('span', { class: 'dx cp-az' }, x.tipo === 'impegno' ? h('button', { type: 'button', class: 'btn-testo', onClick: () => { S.f = { ...vuoto(), tipo: 'impegno', id: x.id, ora: x.ora || '', titolo: x.titolo }; S.esito = ''; rd(); } }, 'Modifica') : null, x.tipo !== 'impegno' && passato ? null : togli(x, x.tipo === 'chiuso' ? 'Riapri' : 'Togli')));
  return [
    h('div', { class: 'cp-testa' }, h('h2', { 'aria-live': 'polite' }, data(S.mese + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })),
      h('div', { class: 'ar-chips' }, h('button', { type: 'button', class: 'btn', 'aria-label': 'Mese prima', 'data-mese': '-1', onClick: () => sposta(-1) }, '‹'), h('button', { type: 'button', class: 'btn', onClick: () => { S.mese = oggi().slice(0, 7); S.giorno = oggi(); S.f = vuoto(); rd(); } }, 'Oggi'), h('button', { type: 'button', class: 'btn', 'aria-label': 'Mese dopo', 'data-mese': '1', onClick: () => sposta(1) }, '›'))),
    S.err ? h('p', { class: 'errore', role: 'alert' }, 'Calendario non letto: ' + S.err) : null,
    h('div', { class: 'cp-due' },
      h('div', null, h('div', { class: 'cp-sett', 'aria-hidden': 'true' }, ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(x => h('span', null, x))),
        h('div', { class: 'cp-mese' + (D ? '' : ' attesa'), 'data-calendario-pro': D ? 'pronto' : 'attesa' }, griglia(S.mese).map(cella))),
      h('section', { class: 'cp-dett', 'data-dettaglio': g }, h('h3', null, lungo(g)),
        !D ? (S.err ? null : h('p', { role: 'status' }, 'Carico…')) : [
          G.p.length || G.v.length ? h('div', { class: 'ar-lista' }, G.p.map(b => h('div', { class: 'ar-riga' }, h('span', null, h('b', null, (b.ora ? b.ora + ' · ' : '') + b.servizio + (b.qta > 1 ? ' × ' + b.qta : '')), h('small', null, [b.pilota, b.pista].filter(Boolean).join(' · '))), h('span', { class: 'dx' }, h('small', null, b.stato)))), G.v.map(voce))
            : h('p', { class: 'piccolo' }, passato ? 'Niente in questo giorno.' : D.piste.length ? 'Libero: i piloti possono prenotare in tutte le piste scelte.' : 'Niente in programma.'),
          modulo || h('div', { class: 'cp-azioni' }, passato || chiuso ? null : h('button', { type: 'button', class: 'btn', 'data-apri': 'chiuso', onClick: () => apri('chiuso') }, 'Non lavoro'),
            passato || chiuso || !D.piste.length ? null : h('button', { type: 'button', class: 'btn', 'data-apri': 'pista', onClick: () => apri('pista') }, 'Sono in pista'),
            h('button', { type: 'button', class: 'btn', 'data-apri': 'impegno', onClick: () => apri('impegno') }, 'Impegno')),
          S.esito ? h('p', { class: S.ok ? 'esito' : 'errore', role: S.ok ? 'status' : 'alert' }, S.esito) : null])),
  ];
}
