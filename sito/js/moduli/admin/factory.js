// KeiPaddock · KartLab Pro › Piloti e team › Factory (DASH-FACTORY-01, Salvo 22/12/2026: «devo poterlo creare da dashboard.keipaddock.com»).
// Un modulo solo: crea il team, accende Factory, scadenza e massimo dei piloti. Sotto, i team Factory con persone e piloti.
// Stesse funzioni del Box (karting.admin_factory*, Edge Function team-spazio), stessi dati. Qui le azioni partono subito dopo la
// conferma, senza passare da Approvazioni: le può fare solo la Direzione, cioè chi le approverebbe (permesso «klp.factory»).
// TEAM-VISIBILE-01: in fondo, per tutti i team (anche senza Factory), l'interruttore «Visibile su KeiPaddock» (keipaddock.team_vetrina).
import { h, stato, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin, vedeDatiPersonaliAdmin } from '../../core/permessi.js';
import * as L from '../../core/kartlab-lettura.js';

const RUOLI = [['manager', 'Team manager'], ['meccanico', 'Meccanico'], ['pilota', 'Pilota']];
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const vuoto = () => ({ modo: 'nuovo', team: '', nome: '', email: '', fine: '', max: '5', nota: '' });
const st = { mod: vuoto(), aperto: null, msg: '', err: '', dove: '', lavoro: false };

const giorno = (x) => { const d = new Date(x); return !x || isNaN(d) ? '—' : d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric' }); };
/* la data del campo nel fuso di Roma: la fine è salvata alle 23:59 */
const perCampo = (x) => { const d = new Date(x); return !x || isNaN(d) ? '' : d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); };
const fineIso = (v) => v ? new Date(v + 'T23:59:00').toISOString() : null;
const intero = (v) => v === '' || v == null ? null : Number(v);
const passata = (v) => !!v && new Date(v + 'T23:59:00') < new Date();
const maxErrato = (v) => { const n = intero(v); return n !== null && (!Number.isInteger(n) || n < 1 || n > 200); };
function statoTeam(t) {
  if (!t.factory) return stato('neu', 'Spento');
  if (!t.attivo) return stato('stop', 'Scaduto il ' + giorno(t.fine));
  const g = t.fine ? Math.ceil((new Date(t.fine) - Date.now()) / 864e5) : null;
  return g !== null && g <= 30 ? stato('dec', 'Scade tra ' + g + (g === 1 ? ' giorno' : ' giorni')) : stato('ok', 'Attivo');
}
const campo = (id, t, ctl) => h('label', { class: 'kp-campo', for: id }, h('span', null, t), ctl);
const inp = (id, tipo, valore, extra = {}) => h('input', { id, name: id, type: tipo, value: valore == null ? '' : String(valore), ...extra });

/** Campo email con la ricerca degli iscritti: aggiorna solo il suo elenco, così non si perde quello che si sta scrivendo. */
function cercaIscritto(id, etichetta, valore, onScelta) {
  let timer = 0, giro = 0;
  const ris = h('div', { class: 'kp-azioni', role: 'status', 'data-risultati': id });
  const el = inp(id, 'text', valore, { autocomplete: 'off', placeholder: 'nome o email', maxlength: '200' });
  el.addEventListener('input', () => {
    onScelta(el.value.trim()); clearTimeout(timer); const q = el.value.trim(), n = ++giro;
    ris.replaceChildren(); if (q.length < 2 || L.stato() !== 'pronta') return;
    timer = setTimeout(() => L.leggiRpc('admin_cerca_utenti', { p_q: q }).then(d => {
      if (n !== giro) return;
      ris.replaceChildren(...((d || []).length ? d.map(u => h('button', { class: 'btn', type: 'button', onClick: () => { giro++; el.value = u.email; onScelta(u.email); ris.replaceChildren(h('span', { class: 'piccolo' }, 'Scelto: ' + (u.nome || u.email))); } }, (u.nome ? u.nome + ' · ' : '') + u.email))
        : [h('span', { class: 'piccolo' }, 'Nessun iscritto trovato: deve prima registrarsi su kartlabpro.com.')]));
    }, e => { if (n === giro) ris.replaceChildren(h('span', { class: 'piccolo' }, 'Ricerca non riuscita: ' + e.message)); }), 300);
  });
  return h('div', null, campo(id, etichetta, el), ris);
}
const errore = (dove) => st.err && st.dove === dove ? h('p', { class: 'avviso', role: 'alert' }, st.err) : null;

export function voceFactory(c, x, rileggi, vetrina) {
  const s = c.sessione, dati = vedeDatiPersonaliAdmin(s), T = Array.isArray(x.dati) ? x.dati : [];
  const puo = puoAdmin(s, 'klp.factory') && L.stato() === 'pronta', no = puo && !st.lavoro ? null : true;
  const sbaglio = (dove, m) => { st.err = m; st.dove = dove; st.msg = ''; c.ridisegna(); };
  async function fai(dove, titolo, conseguenze, fn, fatto) {
    if (st.lavoro) return;
    const ok = await conferma({ titolo, etichetta: 'Conferma', azione: titolo.replace(/\?$/, ''), perimetro: 'KartLab Pro · dati veri · Factory', conseguenze, responsabilita: s.nome || 'KeiPRO' });
    if (!ok) { c.ridisegna(); return; }
    st.lavoro = true; st.err = ''; st.msg = ''; c.ridisegna();
    try { await fn(); st.msg = fatto; } catch (e) { st.err = e.message; st.dove = dove; }
    st.lavoro = false; rileggi();
  }
  const f = st.mod, F = T.filter(t => t.factory), altri = T.filter(t => !t.factory);

  function accendi(e) {
    e.preventDefault();
    const nuovo = f.modo === 'nuovo', nome = f.nome.trim(), scelto = altri.find(t => t.id === f.team);
    if (nuovo && (nome.length < 2 || nome.length > 60)) return sbaglio('nuovo', 'Scrivi il nome del team, da 2 a 60 caratteri.');
    if (nuovo && T.some(t => (t.nome || '').trim().toLowerCase() === nome.toLowerCase())) return sbaglio('nuovo', 'C’è già un team con questo nome: scegli «Un team che esiste già» o cambia nome.');
    if (nuovo && f.email && !EMAIL.test(f.email)) return sbaglio('nuovo', 'Scegli il team manager dall’elenco o scrivi la sua email completa.');
    if (!nuovo && !scelto) return sbaglio('nuovo', 'Scegli il team.');
    if (passata(f.fine)) return sbaglio('nuovo', 'La scadenza è già passata.');
    if (maxErrato(f.max)) return sbaglio('nuovo', 'I piloti massimi vanno da 1 a 200.');
    const chi = nuovo ? nome : scelto.nome, imp = { p_attivo: true, p_fine: fineIso(f.fine), p_piloti: intero(f.max), p_nota: f.nota.trim() || null };
    fai('nuovo', nuovo ? 'Creare «' + chi + '» con Factory acceso?' : 'Accendere Factory su «' + chi + '»?',
      [nuovo ? 'team manager: ' + (f.email || 'tu, con il tuo account') : null, f.fine ? 'Factory fino al ' + giorno(imp.p_fine) : 'Factory senza scadenza', imp.p_piloti ? 'al massimo ' + imp.p_piloti + ' piloti' : 'piloti senza limite'].filter(Boolean),
      async () => {
        let id = nuovo ? null : scelto.id;
        if (nuovo) { const d = await L.edge('team-spazio', { azione: 'admin_crea_team', nome, manager_email: f.email || null, livello: 0, posti: 0, nota: f.nota.trim() || null }); id = d && d.team;
          if (!id) throw new Error('KartLab Pro non ha confermato la creazione del team: ricarica la pagina e controlla prima di riprovare.'); }
        try { await L.funzione('admin_factory_imposta', { p_team: id, ...imp }); }
        catch (er) {
          if (!nuovo) throw er;
          Object.assign(f, { modo: 'esiste', team: id });   // il team c'è già: non va creato una seconda volta
          throw new Error('Il team «' + chi + '» è stato creato, ma Factory non si è acceso: ' + er.message + '. Riprova da qui: il team è già scelto.');
        }
        st.mod = vuoto(); st.aperto = id;
      }, (nuovo ? 'Team «' + chi + '» creato e Factory acceso' : 'Factory acceso su «' + chi + '»') + '. Il team manager entra su factory.kartlabpro.com con il suo account.');
  }
  const segui = (k) => ({ onInput: (e) => { f[k] = e.target.value; } });
  const modulo = h('form', { class: 'kp-dettaglio', onSubmit: accendi, 'aria-label': 'Nuovo team Factory', novalidate: true },
    h('h3', { class: 'h-sez' }, 'Nuovo team Factory'),
    h('div', { class: 'kp-azioni', role: 'group', 'aria-label': 'Quale team' }, [['nuovo', 'Un team nuovo'], ['esiste', 'Un team che esiste già']].map(([k, t]) =>
      h('button', { class: 'btn', type: 'button', 'aria-pressed': f.modo === k ? 'true' : 'false', onClick: () => { f.modo = k; st.err = ''; c.ridisegna(); } }, (f.modo === k ? '✓ ' : '') + t))),
    h('div', { class: 'kp-filtri' },
      f.modo === 'nuovo' ? [campo('fx-nome', 'Nome del team', inp('fx-nome', 'text', f.nome, { maxlength: '60', ...segui('nome') })),
        cercaIscritto('fx-manager', 'Team manager (vuoto = tu)', f.email, v => { f.email = v; })]
        : campo('fx-team', 'Team', h('select', { id: 'fx-team', onChange: e => { f.team = e.target.value; } }, [h('option', { value: '' }, 'Scegli il team…')].concat(altri.map(t =>
          h('option', { value: t.id, selected: f.team === t.id ? true : null }, t.nome + (dati && t.manager ? ' · ' + t.manager : '') + (t.dal ? ' (spento)' : '')))))),
      campo('fx-fine', 'Fino al (vuoto = senza scadenza)', inp('fx-fine', 'date', f.fine, segui('fine'))),
      campo('fx-max', 'Piloti massimi (vuoto = senza limite)', inp('fx-max', 'number', f.max, { min: '1', max: '200', ...segui('max') })),
      campo('fx-nota', 'Nota interna', inp('fx-nota', 'text', f.nota, { maxlength: '200', ...segui('nota') }))),
    errore('nuovo'),
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'submit', disabled: no }, st.lavoro ? 'Salvo…' : f.modo === 'nuovo' ? 'Crea il team e accendi Factory' : 'Accendi Factory')),
    puo ? null : h('p', { class: 'piccolo' }, L.stato() !== 'pronta' ? 'Si fa con i dati veri, su dashboard.keipaddock.com.' : 'Factory lo gestisce solo la Direzione.'));

  function scheda(t) {
    const P = t.piloti || [], PE = t.persone || [], pieno = !!t.max && t.piloti_attivi >= t.max, id = 'fx-' + t.id + '-';
    const salva = (e) => {
      e.preventDefault(); const el = e.target.elements, on = el[id + 'on'].checked, fine = el[id + 'fine'].value, max = el[id + 'max'].value, nota = el[id + 'nota'].value.trim();
      if (on && passata(fine) && fine !== perCampo(t.fine)) return sbaglio(t.id, 'La scadenza è già passata.');
      if (maxErrato(max)) return sbaglio(t.id, 'I piloti massimi vanno da 1 a 200.');
      fai(t.id, on ? 'Salvare le impostazioni di «' + t.nome + '»?' : 'Spegnere Factory su «' + t.nome + '»?',
        on ? [fine ? 'Factory fino al ' + giorno(fineIso(fine)) : 'Factory senza scadenza', max ? 'al massimo ' + max + ' piloti' : 'piloti senza limite'] : ['il team torna al team normale, i dati restano', (vetrina.d || []).some(v => v.id === t.id && v.visibile && !v.blocco) ? 'resta visibile su KeiPaddock: si toglie da «Team su KeiPaddock», in fondo alla pagina' : null].filter(Boolean),
        () => L.funzione('admin_factory_imposta', { p_team: t.id, p_attivo: on, p_fine: fineIso(fine), p_piloti: intero(max), p_nota: nota || null }), 'Salvato · ' + t.nome);
    };
    let em = '', pilEm = '';
    const aggiungi = (e) => {
      e.preventDefault(); const r = e.target.elements[id + 'ruolo'].value;
      if (!EMAIL.test(em)) return sbaglio(t.id, 'Cerca la persona per nome o email e sceglila dall’elenco.');
      fai(t.id, 'Aggiungere ' + em + ' a «' + t.nome + '»?', ['entra come ' + RUOLI.find(z => z[0] === r)[1].toLowerCase()],
        () => L.funzione('admin_factory_membro', { p_team: t.id, p_email: em, p_ruolo: r, p_pilota: null }), 'Persona aggiunta · ' + em);
    };
    const nuovoPilota = (e) => {
      e.preventDefault(); const el = e.target.elements, nome = el[id + 'pnome'].value.trim(), cat = el[id + 'pcat'].value.trim();
      if (!nome) return sbaglio(t.id, 'Scrivi il nome del pilota.');
      if (pilEm && !EMAIL.test(pilEm)) return sbaglio(t.id, 'Scegli l’account del pilota dall’elenco, o lascia vuoto.');
      const corpo = { azione: 'admin_aggiungi_pilota', team: t.id, nome }; if (pilEm) corpo.email = pilEm; if (cat) corpo.categoria = cat;
      fai(t.id, 'Aggiungere il pilota ' + nome + ' a «' + t.nome + '»?', ['si crea anche il suo kart nel team', pilEm ? 'collegato all’account ' + pilEm : 'senza account'], () => L.edge('team-spazio', corpo), 'Pilota aggiunto · ' + nome);
    };
    return h('section', { class: 'kp-dettaglio', 'data-team': t.id, 'aria-label': t.nome },
      h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, t.nome), h('button', { class: 'btn', type: 'button', onClick: () => { st.aperto = null; st.err = ''; c.ridisegna(); } }, 'Chiudi')),
      h('form', { onSubmit: salva, 'aria-label': 'Impostazioni Factory', novalidate: true },
        h('div', { class: 'kp-filtri' },
          h('label', { class: 'kp-campo kp-campo-spunta', for: id + 'on' }, h('span', null, 'Factory acceso'), h('input', { id: id + 'on', name: id + 'on', type: 'checkbox', checked: true })),
          campo(id + 'fine', 'Fino al (vuoto = senza scadenza)', inp(id + 'fine', 'date', perCampo(t.fine))),
          campo(id + 'max', 'Piloti massimi (vuoto = senza limite)', inp(id + 'max', 'number', t.max, { min: '1', max: '200' })),
          campo(id + 'nota', 'Nota interna', inp(id + 'nota', 'text', t.nota, { maxlength: '200' }))),
        errore(t.id), h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'submit', disabled: no }, 'Salva'))),
      h('div', { class: 'kp-blocco' }, h('h4', { class: 'kp-sotto-tit' }, 'Persone con accesso · ' + PE.length),
        PE.length ? tabella([{ t: 'Persona', v: r => r.nome || (dati && r.email) || '—' }, ...(dati ? [{ t: 'Email', v: r => r.email || '—' }] : []), { t: 'Ruolo', v: r => (RUOLI.find(z => z[0] === r.ruolo) || [, r.ruolo])[1] },
          { t: 'Togli', v: r => h('button', { class: 'btn', type: 'button', disabled: no, 'aria-label': 'Togli ' + (r.nome || 'la persona'), onClick: () => fai(t.id, 'Togliere ' + (r.nome || (dati && r.email) || 'la persona') + ' da «' + t.nome + '»?', ['perde subito l’accesso al team'], () => L.funzione('admin_factory_togli', { p_team: t.id, p_user: r.user_id }), 'Persona tolta') }, 'Togli') }], PE, { etichetta: 'Persone di ' + t.nome }) : h('p', { class: 'kp-vuoto' }, 'Nessuna persona.'),
        h('form', { onSubmit: aggiungi, 'aria-label': 'Aggiungi una persona', novalidate: true }, h('div', { class: 'kp-filtri' }, cercaIscritto(id + 'cerca', 'Aggiungi una persona', '', v => { em = v; }),
          campo(id + 'ruolo', 'Ruolo', h('select', { id: id + 'ruolo', name: id + 'ruolo' }, RUOLI.filter(r => r[0] !== 'pilota').map(([k, n]) => h('option', { value: k, selected: k === 'meccanico' ? true : null }, n)))),
          h('button', { class: 'btn', type: 'submit', disabled: no }, 'Aggiungi')))),
      h('div', { class: 'kp-blocco' }, h('h4', { class: 'kp-sotto-tit' }, 'Piloti · ' + (t.piloti_attivi || 0) + (t.max ? ' su ' + t.max : '')),
        P.length ? tabella([{ t: 'Pilota', v: r => r.nome }, { t: 'Categoria', v: r => r.categoria || '—' }, { t: 'Stato', v: r => r.riferimento ? stato('neu', 'Riferimento') : r.attivo ? stato('ok', 'Attivo') : stato('dec', 'In pausa') },
          { t: 'Cambia', v: r => r.riferimento ? '—' : h('button', { class: 'btn', type: 'button', disabled: no || (!r.attivo && pieno) ? true : null, 'aria-label': (r.attivo ? 'Metti in pausa ' : 'Attiva ') + r.nome,
            onClick: () => fai(t.id, (r.attivo ? 'Mettere in pausa ' : 'Attivare ') + r.nome + '?', [r.attivo ? 'libera il posto, i suoi dati restano' : 'occupa un posto del team'], () => L.funzione('admin_factory_pilota', { p_pilota: r.id, p_attivo: !r.attivo }), r.attivo ? 'Pilota in pausa' : 'Pilota attivato') }, r.attivo ? 'Metti in pausa' : 'Attiva') }], P, { etichetta: 'Piloti di ' + t.nome }) : h('p', { class: 'kp-vuoto' }, 'Nessun pilota.'),
        pieno ? h('p', { class: 'piccolo' }, 'Limite raggiunto: alza i piloti massimi o metti un pilota in pausa.')
          : h('form', { onSubmit: nuovoPilota, 'aria-label': 'Aggiungi un pilota', novalidate: true }, h('div', { class: 'kp-filtri' }, campo(id + 'pnome', 'Nome e cognome del pilota', inp(id + 'pnome', 'text', '', { maxlength: '60' })),
            campo(id + 'pcat', 'Categoria (es. KZ2)', inp(id + 'pcat', 'text', '', { maxlength: '40' })), cercaIscritto(id + 'pemail', 'Account del pilota (facoltativo)', '', v => { pilEm = v; }), h('button', { class: 'btn', type: 'submit', disabled: no }, 'Aggiungi pilota')))));
  }

  function suKeiPaddock() {
    const V = vetrina.d;
    const cambia = (t) => fai('vetrina', (t.visibile ? 'Togliere «' : 'Mostrare «') + t.nome + (t.visibile ? '» da KeiPaddock?' : '» su KeiPaddock?'),
      [t.visibile ? 'sparisce dalla pagina Team di keipaddock.com' : t.blocco ? 'comparirà solo quando si risolve: ' + t.blocco : 'compare nella pagina Team di keipaddock.com',
        !t.visibile && t.nota ? 'era fuori perché: ' + t.nota : null, t.visibile && t.scheda ? 'la sua scheda in Professionisti resta: si toglie da Professionisti' : null, 'Factory, piloti e giri non cambiano'].filter(Boolean),
      () => L.funzione('admin_team_vetrina_imposta', { p_team: t.id, p_visibile: !t.visibile }), t.nome + (t.visibile ? ' non è più su KeiPaddock' : t.blocco ? ' è attivo per KeiPaddock' : ' è su KeiPaddock') + '.');
    return h('section', { class: 'kp-blocco', 'data-vetrina': '', 'aria-label': 'Team su KeiPaddock' }, h('h3', { class: 'h-sez' }, 'Team su KeiPaddock' + (V ? ' · ' + V.filter(t => t.visibile && !t.blocco).length + ' su ' + V.length : '')),
      h('p', { class: 'piccolo' }, 'Chi compare nella pagina Team di keipaddock.com. Spegnere Factory non toglie il team da qui.'), errore('vetrina'),
      vetrina.errore ? h('p', { class: 'avviso', role: 'alert' }, 'Non riesco a leggere chi è visibile: ' + vetrina.errore) : !V ? h('p', { class: 'kp-vuoto', role: 'status' }, 'Carico i team…')
        : tabella([{ t: 'Team', v: t => t.nome },
          { t: 'Visibile su KeiPaddock', v: t => h('label', { stile: 'display:inline-flex;align-items:center;gap:10px;min-height:44px;cursor:pointer' },
            h('input', { type: 'checkbox', role: 'switch', checked: t.visibile ? true : null, disabled: no, stile: 'width:22px;height:22px;flex:none;accent-color:var(--ink)', 'aria-label': 'Visibile su KeiPaddock · ' + t.nome, onClick: e => { e.preventDefault(); cambia(t); } }),
            !t.visibile ? stato('neu', 'Non visibile') : t.blocco ? stato('dec', 'Non compare') : stato('ok', 'Visibile')) },
          { t: 'Perché', v: t => (t.visibile ? t.blocco : t.nota) || '—' }], V, { etichetta: 'Team su KeiPaddock' }));
  }

  const aperto = F.find(t => t.id === st.aperto);
  return h('div', { 'data-voce': 'factory' }, st.msg ? esito(st.msg) : null,
    aperto ? scheda(aperto) : modulo,
    h('div', { class: 'kp-blocco' }, h('h3', { class: 'h-sez' }, 'Team con Factory · ' + F.length),
      F.length ? tabella([{ t: 'Team', v: t => t.nome }, { t: 'Stato', v: statoTeam }, { t: 'Fino al', v: t => t.fine ? giorno(t.fine) : 'Senza scadenza' }, { t: 'Piloti', num: true, v: t => (t.piloti_attivi || 0) + (t.max ? ' / ' + t.max : '') }, { t: 'Nota', v: t => t.nota || '—' }], F,
        { etichetta: 'Team con Factory', onRiga: t => { st.aperto = t.id; st.err = ''; st.msg = ''; c.ridisegna(); } }) : h('p', { class: 'kp-vuoto' }, 'Nessun team con Factory.'),
      F.length ? h('p', { class: 'piccolo' }, 'Tocca un team per scadenza, persone e piloti.') : null),
    suKeiPaddock());
}
