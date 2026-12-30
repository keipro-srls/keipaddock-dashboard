// KeiPaddock · Account e prodotti (ACCOUNT-PRODOTTI-01, Salvo 30/12/2026: «devo avere la possibilità di gestire tutti gli account ed
// accendere e spegnere dei prodotti … senza passare ogni volta da te»; «lo devo fare io»). Solo Direzione.
// Si cerca un account, si apre e ogni prodotto ha la sua riga: stato, perché, fino a quando, accendi o spegni. In fondo si sposta
// quello che serve su un altro account. Le azioni partono dopo la conferma, senza passare da Approvazioni: decide già chi approverebbe.
// Chi paga su Stripe non si spegne da qui: l'addebito continuerebbe.
import { h, stato, conferma, esito, notaRuolo } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { F, reale } from '../../core/account-fonte.js';
import { testa, chip } from './_kp.js';

const NOMI = { pro: 'KartLab Pro', rental: 'KartLab Rental', engine: 'KartLab Engine', factory: 'KartLab Factory', scheda: 'Professionista', scout: 'Scout' };
const st = { q: '', prodotto: '', elenco: undefined, giro: 0, id: null, a: undefined, officine: null, msg: '', err: '', dove: '', lavoro: false, sp: null, modi: {} };

const giorno = (x) => { const d = new Date(/^\d{4}-\d\d-\d\d$/.test(x || '') ? x + 'T12:00:00' : x); return !x || isNaN(d) ? '—' : d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric' }); };
const perCampo = (x) => { const d = new Date(x); return !x || isNaN(d) ? '' : /^\d{4}-\d\d-\d\d$/.test(x) ? x : d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); };
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const traUnAnno = () => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); };
const euro = (c) => (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const chi = (a) => a.nome ? a.nome + ' (' + a.email + ')' : a.email;
const campo = (id, t, ctl) => h('label', { class: 'kp-campo', for: id }, h('span', null, t), ctl);
const linkStripe = (s) => h('a', { href: 'https://dashboard.stripe.com/subscriptions/' + encodeURIComponent(s.id), target: '_blank', rel: 'noopener' }, 'Apri in Stripe');

function render(c) {
  const ses = c.sessione, puo = puoAdmin(ses, 'account.prodotti'), ridisegna = c.ridisegna;
  if (!puo) return notaRuolo('Riservato ·', 'gli account li gestisce solo la Direzione.');
  if ((c.id || null) !== st.id) Object.assign(st, { id: c.id || null, a: undefined, msg: '', err: '', sp: null, modi: {} });
  return h('div', { class: 'kp kp-klp', 'data-account-prodotti': '' },
    testa('Direzione', 'Account e prodotti', 'Cerca una persona, apri il suo account e decidi quali prodotti ha. Le modifiche valgono subito dopo la conferma.'),
    reale() ? null : notaRuolo('Demo ·', 'account inventati, nessuna modifica vera.'),
    st.id ? account(c, ridisegna) : ricerca(c, ridisegna));
}

// ───────── Ricerca
function ricerca(c, ridisegna) {
  const lista = h('div', { 'data-elenco-account': '', 'aria-live': 'polite' });
  const mostra = () => lista.replaceChildren(...elenco());
  const cerca = () => { const n = ++st.giro; F.cerca(st.q, st.prodotto).then(d => { if (n === st.giro) { st.elenco = d || []; mostra(); } }, e => { if (n === st.giro) { st.elenco = { errore: e.message }; mostra(); } }); };
  let timer = 0;
  cerca(); mostra();
  function elenco() {
    if (st.elenco === undefined) return [h('p', { class: 'piccolo' }, 'Carico gli account…')];
    if (st.elenco.errore) return [h('p', { class: 'avviso', role: 'alert' }, 'Ricerca non riuscita: ' + st.elenco.errore)];
    if (!st.elenco.length) return [h('p', { class: 'piccolo' }, 'Nessun account trovato. Chi non c’è deve prima registrarsi su keipaddock.com.')];
    return [h('p', { class: 'piccolo' }, st.q || st.prodotto ? st.elenco.length + (st.elenco.length === 1 ? ' account' : ' account trovati') + (st.elenco.length >= 40 ? ': i più recenti, scrivi di più per restringere' : '') : 'Ultimi iscritti'),
      h('ul', { class: 'ap-elenco' }, st.elenco.map(a => h('li', null, h('a', { href: '#/admin/account-prodotti/' + encodeURIComponent(a.id), 'data-account': a.email },
        h('span', { class: 'ap-chi' }, h('b', null, a.nome || a.email), h('span', { class: 'piccolo' }, [a.nome ? a.email : null, a.telefono, 'iscritto il ' + giorno(a.creato)].filter(Boolean).join(' · '))),
        h('span', { class: 'kp-chips' }, a.sospeso ? stato('stop', 'Sospeso') : null, a.prodotti.length ? a.prodotti.map(p => chip(NOMI[p])) : h('span', { class: 'piccolo' }, 'Nessun prodotto'))))))];
  }
  return h('div', { class: 'kp-blocco' },
    h('form', { class: 'kp-filtri', role: 'search', onSubmit: e => { e.preventDefault(); clearTimeout(timer); cerca(); } },
      campo('ap-q', 'Nome, email, telefono o team', h('input', { id: 'ap-q', type: 'search', value: st.q, autocomplete: 'off', maxlength: '120', onInput: e => { st.q = e.target.value; clearTimeout(timer); timer = setTimeout(cerca, 300); } })),
      campo('ap-p', 'Prodotto', h('select', { id: 'ap-p', onChange: e => { st.prodotto = e.target.value; cerca(); } }, [['', 'Tutti'], ...Object.entries(NOMI)].map(([k, t]) => h('option', { value: k, selected: st.prodotto === k ? true : null }, t))))),
    lista);
}

// ───────── Un account
function account(c, ridisegna) {
  const id = st.id, indietro = h('a', { class: 'btn', href: '#/admin/account-prodotti' }, '← Tutti gli account');
  const leggi = () => Promise.all([F.scheda(id), F.officine()]).then(([a, o]) => { if (st.id === id) { st.a = a; st.officine = o || []; ridisegna(); } }, e => { if (st.id === id) { st.a = { errore: e.message }; ridisegna(); } });
  if (st.a === undefined) { st.a = null; leggi(); }
  if (!st.a) return h('div', { class: 'kp-blocco' }, h('div', null, indietro), h('p', { class: 'piccolo' }, 'Carico l’account…'));
  if (st.a.errore) return h('div', { class: 'kp-blocco' }, h('div', null, indietro), h('p', { class: 'avviso', role: 'alert' }, 'Account non letto: ' + st.a.errore), h('div', null, h('button', { class: 'btn', onClick: () => { st.a = undefined; ridisegna(); } }, 'Riprova')));
  const a = st.a, no = st.lavoro ? true : null;

  const sbaglio = (dove, m) => { Object.assign(st, { err: m, dove, msg: '' }); ridisegna(); };
  async function fai(dove, titolo, conseguenze, fn, fatto) {
    if (st.lavoro) return;
    if (!await conferma({ titolo, etichetta: 'Conferma', azione: titolo.replace(/\?$/, ''), perimetro: chi(a) + (reale() ? '' : ' · demo'), conseguenze: conseguenze.filter(Boolean), responsabilita: c.sessione.nome || 'Direzione' })) return;
    Object.assign(st, { lavoro: true, err: '', msg: '' }); ridisegna();
    try { await fn(); Object.assign(st, { msg: fatto, modi: {}, sp: null }); } catch (e) { Object.assign(st, { err: e.message || 'Errore', dove }); }
    st.lavoro = false; await leggi();
  }
  const errore = (dove) => st.err && st.dove === dove ? h('p', { class: 'avviso', role: 'alert' }, st.err) : null;
  const bottone = (t, onClick, pieno) => h('button', { class: 'btn' + (pieno ? ' pieno' : ''), type: 'button', disabled: no, onClick }, t);
  const valida = (v) => !v ? 'Scegli fino a quando.' : v < oggi() ? 'La data è già passata: scegli da oggi in poi.' : null;
  /** Data e pulsante: accende, o cambia la scadenza di quello che è già acceso. */
  function conData(dove, etichetta, valore, onVai, obbligatoria = true) {
    const i = h('input', { id: 'ap-' + dove, type: 'date', min: oggi(), value: valore || '' });
    return h('div', { class: 'kp-filtri' }, campo('ap-' + dove, obbligatoria ? 'Fino al' : 'Fino al (vuoto = senza scadenza)', i),
      bottone(etichetta, () => { const e = !i.value && !obbligatoria ? null : valida(i.value); if (e) return sbaglio(dove, e); onVai(i.value || null); }, true));
  }
  const prodotto = (id, nome, st_, perche, ...comandi) => h('section', { class: 'kp-prodotto ap-prodotto', 'data-prodotto': id, 'aria-label': nome },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, nome), st_), perche ? h('p', { class: 'ap-perche' }, perche) : null, ...comandi, errore(id));
  const acceso = (on) => on ? stato('ok', 'Acceso') : stato('neu', 'Spento');
  const finoA = (x) => x ? ' fino al ' + giorno(x) : ', senza scadenza';

  // Pro
  const p = a.pro, sPro = a.stripe.find(s => s.piano !== 'rental'), sRen = a.stripe.find(s => s.piano === 'rental');
  const pagaStripe = (s) => ['Paga su Stripe' + (s.prezzo_cent != null ? ' ' + euro(s.prezzo_cent) + (s.intervallo === 'year' ? ' l’anno' : s.intervallo === 'month' ? ' al mese' : '') : '') + '. ' + (s.disdetta ? 'Ha già disdetto: finisce il ' : 'Si rinnova il ') + giorno(s.fino)
    + '. Da qui non si spegne: l’addebito continuerebbe. Prima si disdice su Stripe. ', linkStripe(s)];
  const percheTesto = { admin: 'È un amministratore di KartLab: ha sempre tutto.', omaggio: 'Omaggio' + finoA(p.fino) + '.', pagato_fuori: 'Pagato fuori da Stripe' + (p.prezzo_cent ? ' (' + euro(p.prezzo_cent) + ')' : '') + finoA(p.fino) + '.',
    beta: 'Beta tester' + finoA(p.fino) + '.', team: 'Arriva dal team «' + p.team + '»: si toglie da Factory.', prova: 'Prova gratuita di 14 giorni, fino al ' + giorno(p.fino) + '.' };
  const spegniPro = () => fai('pro', 'Spegnere KartLab Pro?', [p.via === 'prova' ? 'la prova gratuita finisce adesso' : 'passa subito al piano gratuito', 'turni, giri e setup restano salvati', p.via === 'pagato_fuori' ? 'ha pagato fuori da Stripe: il rimborso, se serve, è a parte' : null,
    a.rental.via === 'pro' ? 'si spegne anche il Rental che era compreso nel Pro' : null], () => F.pro(id, false), 'KartLab Pro spento');
  const accendiPro = (f) => fai('pro', (['omaggio', 'pagato_fuori'].includes(p.via) ? 'Cambiare la scadenza di KartLab Pro?' : 'Accendere KartLab Pro?'), ['Pro completo fino al ' + giorno(f) + ', poi si spegne da solo', p.via === 'pagato_fuori' || (a.pro_spento && a.pro_spento.prezzo_cent) ? 'il prezzo già pagato resta scritto' : 'gratis: nessun addebito', 'il Rental è compreso'], () => F.pro(id, true, f), 'KartLab Pro acceso fino al ' + giorno(f));
  const mioPro = ['omaggio', 'pagato_fuori'].includes(p.via);
  const rigaPro = prodotto('pro', NOMI.pro, acceso(p.acceso), sPro ? pagaStripe(sPro) : p.acceso ? percheTesto[p.via] : a.pro_spento ? 'Spento da qui. Era attivo fino al ' + giorno(a.pro_spento.fino) + (a.pro_spento.prezzo_cent ? ', pagato ' + euro(a.pro_spento.prezzo_cent) + ' fuori da Stripe' : '') + '.' : 'Ha il piano gratuito.',
    sPro || p.via === 'admin' ? null : conData('pro', mioPro ? 'Cambia scadenza' : p.via === 'prova' ? 'Dai il Pro' : 'Accendi', mioPro ? perCampo(p.fino) : a.pro_spento ? perCampo(a.pro_spento.fino) : traUnAnno(), accendiPro),
    p.acceso && !sPro && !['admin', 'team'].includes(p.via) ? h('div', null, bottone(p.via === 'prova' ? 'Ferma la prova' : 'Spegni', spegniPro)) : null);

  // Rental
  const r = a.rental, VIA = { admin: 'È un amministratore di KartLab: ha sempre tutto.', pro: 'Compreso in KartLab Pro' + (r.fino ? ', fino al ' + giorno(r.fino) : '') + '.', pass: 'Pass 24H pagato, fino al ' + giorno(r.fino) + '.', primo_daily: 'Prime 24 ore incluse dal QR della pista.', omaggio: 'Omaggio' + finoA(r.fino) + '.',
    campionato: 'Compreso nel giorno di gara del campionato.', primo_turno: 'Non ha ancora girato: il primo turno è incluso per tutti.', abbonamento_rental: 'Abbonamento Rental attivo.' };
  const o = r.omaggio;
  const rigaRental = prodotto('rental', NOMI.rental, r.via === 'primo_turno' ? stato('neu', 'Solo il primo turno') : acceso(r.acceso), sRen ? pagaStripe(sRen) : [r.acceso ? VIA[r.via] || 'Acceso.' : 'Vede solo i tempi, senza analisi.', o && r.via !== 'omaggio' ? ' Ha anche un omaggio fino al ' + giorno(o.fino) + '.' : ''],
    r.via === 'admin' || sRen || r.via === 'pro' ? null : o ? null : conData('rental', 'Accendi', traUnAnno(), f => fai('rental', 'Accendere KartLab Rental?', ['tutte le analisi del Rental su ogni pista, fino al ' + giorno(f), 'gratis: nessun addebito'], () => F.rental(id, true, f), 'KartLab Rental acceso fino al ' + giorno(f))),
    o ? h('div', null, bottone(r.via === 'omaggio' ? 'Spegni' : 'Togli l’omaggio', () => fai('rental', 'Spegnere l’omaggio di KartLab Rental?', ['i turni restano salvati', r.via === 'omaggio' ? null : 'il Rental resta acceso per l’altro motivo indicato'], () => F.rental(id, false), 'Omaggio Rental spento'))) : null);

  // Engine
  const E = a.engine, me = st.modi.engine || (st.modi.engine = { aperto: false, modo: 'nuova', nome: '', officina: '', ruolo: 'titolare' });
  const collegaEngine = () => {
    const i = h('input', { id: 'ap-eng-fino', type: 'date', min: oggi(), value: traUnAnno() }), nuova = me.modo === 'nuova', libere = (st.officine || []).filter(x => !E.some(e => e.officina === x.id));
    return h('div', { class: 'kp-dettaglio' },
      h('div', { class: 'kp-azioni', role: 'group', 'aria-label': 'Quale officina' }, [['nuova', 'Officina nuova'], ['esiste', 'Officina che esiste già']].map(([k, t]) => h('button', { class: 'btn', type: 'button', 'aria-pressed': me.modo === k ? 'true' : 'false', onClick: () => { me.modo = k; ridisegna(); } }, (me.modo === k ? '✓ ' : '') + t))),
      h('div', { class: 'kp-filtri' }, nuova ? [campo('ap-eng-nome', 'Nome dell’officina', h('input', { id: 'ap-eng-nome', type: 'text', maxlength: '80', value: me.nome, onInput: e => { me.nome = e.target.value; } })), campo('ap-eng-fino', 'Fino al (vuoto = senza scadenza)', i)]
        : [campo('ap-eng-off', 'Officina', h('select', { id: 'ap-eng-off', onChange: e => { me.officina = e.target.value; } }, [{ id: '', nome: 'Scegli…' }, ...libere].map(x => h('option', { value: x.id, selected: me.officina === x.id ? true : null }, x.nome)))),
          campo('ap-eng-ruolo', 'Ruolo', h('select', { id: 'ap-eng-ruolo', onChange: e => { me.ruolo = e.target.value; } }, [['titolare', 'Titolare'], ['collaboratore', 'Collaboratore']].map(([k, t]) => h('option', { value: k, selected: me.ruolo === k ? true : null }, t))))],
      bottone(nuova ? 'Crea e accendi' : 'Collega', () => {
        const nome = me.nome.trim();
        if (nuova && nome.length < 2) return sbaglio('engine', 'Scrivi il nome dell’officina.');
        if (nuova && i.value && valida(i.value)) return sbaglio('engine', valida(i.value));
        if (!nuova && !me.officina) return sbaglio('engine', 'Scegli l’officina.');
        const off = nuova ? nome : libere.find(x => x.id === me.officina).nome;
        fai('engine', nuova ? 'Creare «' + off + '» con Engine acceso?' : 'Collegare l’account a «' + off + '»?', nuova ? ['l’account è il titolare', 'Engine' + finoA(i.value), 'nessun addebito parte da qui'] : ['entra come ' + me.ruolo + ' e vede motori e clienti dell’officina', 'la scadenza dell’officina non cambia'],
          () => F.engineCollega(id, nuova ? { nome, fino: i.value } : { officina: me.officina, ruolo: me.ruolo }), nuova ? 'Officina «' + off + '» creata con Engine acceso' : 'Account collegato a «' + off + '»');
      }, true)));
  };
  const rigaEngine = prodotto('engine', NOMI.engine, acceso(E.some(e => e.attiva)), E.length ? null : 'Non è in nessuna officina.',
    ...E.map(e => { const dove = 'engine-' + e.officina, altri = e.persone.filter(x => x.email !== a.email);
      return h('div', { class: 'ap-voce', 'data-officina': e.nome }, h('div', { class: 'kp-dettaglio-testa' }, h('b', null, e.nome), e.attiva ? stato('ok', 'Accesa') : e.accesa ? stato('stop', 'Scaduta') : stato('neu', 'Spenta')),
        h('p', { class: 'ap-perche' }, (e.ruolo === 'titolare' ? 'Titolare' : 'Collaboratore') + '. ' + (e.fino ? (e.attiva ? 'Attiva fino al ' : 'Scadenza ') + giorno(e.fino) : 'Senza scadenza') + '.' + (altri.length ? ' Ci entrano anche: ' + altri.map(x => x.email).join(', ') + '.' : '')),
        conData(dove, e.attiva ? 'Cambia scadenza' : 'Accendi', e.fino && e.fino >= oggi() ? e.fino : e.fino ? traUnAnno() : '', f => fai(dove, e.attiva ? 'Cambiare la scadenza di «' + e.nome + '»?' : 'Accendere Engine su «' + e.nome + '»?', ['Engine' + finoA(f || e.fino), 'vale per tutte le persone dell’officina', 'nessun addebito parte da qui'], () => F.engineAccendi(e.officina, true, f), 'Engine acceso su «' + e.nome + '»' + finoA(f || e.fino)), !!e.fino),
        h('div', { class: 'kp-azioni' }, e.accesa ? bottone('Spegni', () => fai(dove, 'Spegnere Engine su «' + e.nome + '»?', ['nessuno dell’officina entra più' + (altri.length ? ', nemmeno ' + altri.map(x => x.email).join(', ') : ''), 'motori, clienti e lavori restano salvati', e.fino ? 'la scadenza del ' + giorno(e.fino) + ' resta scritta' : null], () => F.engineAccendi(e.officina, false), 'Engine spento su «' + e.nome + '»')) : null,
          altri.length ? bottone('Togli questo account', () => fai(dove, 'Togliere l’account da «' + e.nome + '»?', ['non entra più nell’officina', 'l’officina resta agli altri'], () => F.engineScollega(id, e.officina), 'Account tolto da «' + e.nome + '»')) : null), errore(dove)); }),
    me.aperto ? collegaEngine() : h('div', null, bottone(E.length ? 'Aggiungi a un’altra officina' : 'Dai Engine a questo account', () => { me.aperto = true; ridisegna(); }, !E.length)));

  // Factory
  const T = a.team, mf = st.modi.factory || (st.modi.factory = { aperto: false, nome: '' }), RUOLO = { manager: 'Team manager', meccanico: 'Meccanico', pilota: 'Pilota' };
  const nuovoTeam = () => { const i = h('input', { id: 'ap-fac-fino', type: 'date', min: oggi(), value: traUnAnno() });
    return h('div', { class: 'kp-dettaglio' }, h('div', { class: 'kp-filtri' }, campo('ap-fac-nome', 'Nome del team', h('input', { id: 'ap-fac-nome', type: 'text', maxlength: '60', value: mf.nome, onInput: e => { mf.nome = e.target.value; } })), campo('ap-fac-fino', 'Fino al (vuoto = senza scadenza)', i),
      bottone('Crea e accendi', () => { const nome = mf.nome.trim(); if (nome.length < 2) return sbaglio('factory', 'Scrivi il nome del team.'); if (i.value && valida(i.value)) return sbaglio('factory', valida(i.value));
        fai('factory', 'Creare «' + nome + '» con Factory acceso?', ['l’account è il team manager', 'Factory' + finoA(i.value), 'nessun addebito parte da qui'], () => F.teamNuovo(a, nome, i.value), 'Team «' + nome + '» creato con Factory acceso'); }, true))); };
  const rigaFactory = prodotto('factory', NOMI.factory, acceso(T.some(t => t.attivo)), T.length ? null : 'Non è in nessun team.',
    ...T.map(t => { const dove = 'factory-' + t.id; return h('div', { class: 'ap-voce', 'data-team-account': t.nome }, h('div', { class: 'kp-dettaglio-testa' }, h('b', null, t.nome), t.attivo ? stato('ok', 'Acceso') : t.factory ? stato('stop', 'Scaduto') : stato('neu', 'Factory spento')),
      h('p', { class: 'ap-perche' }, (RUOLO[t.ruolo] || t.ruolo) + '. ' + (t.factory ? 'Factory' + finoA(t.fino) + '.' : 'Team normale.') + (t.stripe ? ' Il team ha un abbonamento su Stripe: Factory si spegne, l’addebito no. Prima si disdice su Stripe.' : '')),
      t.stripe ? null : conData(dove, t.attivo ? 'Cambia scadenza' : 'Accendi Factory', t.attivo ? perCampo(t.fino) : traUnAnno(), f => fai(dove, t.attivo ? 'Cambiare la scadenza di Factory su «' + t.nome + '»?' : 'Accendere Factory su «' + t.nome + '»?', ['Factory' + finoA(f), 'vale per tutte le persone del team', 'nessun addebito parte da qui'], () => F.factory(t, true, f), 'Factory acceso su «' + t.nome + '»' + finoA(f)), false),
      t.factory && !t.stripe ? h('div', null, bottone('Spegni', () => fai(dove, 'Spegnere Factory su «' + t.nome + '»?', ['il team torna al team normale, i dati restano', 'vale per tutte le persone del team'], () => F.factory(t, false), 'Factory spento su «' + t.nome + '»'))) : null, errore(dove)); }),
    mf.aperto ? nuovoTeam() : h('div', { class: 'kp-azioni' }, bottone('Crea un team per questo account', () => { mf.aperto = true; ridisegna(); }), h('a', { href: '#/admin/klp-persone' }, 'Persone e piloti dei team')));

  // Schede professionista, piste, Scout
  const rigaSchede = prodotto('scheda', 'Schede professionista', a.schede.length ? stato('ok', a.schede.length === 1 ? '1 scheda' : a.schede.length + ' schede') : stato('neu', 'Nessuna'), a.schede.length ? null : 'Si crea o si collega da Professionisti.',
    ...a.schede.map(s => h('div', { class: 'ap-voce ap-riga', 'data-scheda-pro': s.nome }, h('span', null, h('b', null, s.nome), ' ', h('span', { class: 'piccolo' }, s.stato)),
      bottone('Scollega', () => fai('scheda', 'Scollegare «' + s.nome + '» dall’account?', ['la pagina pubblica resta com’è', 'l’account non la modifica più e le richieste dei piloti arrivano alla Direzione'], () => F.schedaScollega(s.id), 'Scheda «' + s.nome + '» scollegata')))),
    h('div', null, h('a', { href: '#/admin/professionisti-dir' }, 'Apri Professionisti')));
  const rigaPiste = a.piste.length ? prodotto('piste', 'Piste', stato('ok', a.piste.length === 1 ? '1 pista' : a.piste.length + ' piste'), a.piste.map(x => x.nome + ' (' + x.ruolo + ')').join(', ') + '.', h('div', null, h('a', { href: '#/admin/ikb-circuiti' }, 'Gestisci le piste'))) : null;
  const s = a.scout, rigaScout = prodotto('scout', 'Manager Scout', !s.disponibile ? stato('neu', 'Non ancora pubblicato') : s.codice ? s.acceso ? stato('ok', 'Acceso') : stato('neu', 'Spento') : stato('neu', 'Non è uno Scout'),
    !s.disponibile ? 'Si accende dalla sezione Scout quando il Manager Scout è online.' : s.codice ? s.codice + (s.nome ? ' · ' + s.nome : '') + (s.stato ? ' · ' + s.stato : '') + '.' : 'Si crea dalla sezione Scout, sullo stesso account.',
    h('div', null, h('a', { href: s.disponibile ? '#/admin/scout/account/' + encodeURIComponent(a.email) : '#/admin/scout' }, s.disponibile ? 'Gestisci lo Scout' : 'Apri Scout')));

  // Account: accesso
  const vivoStripe = a.stripe.filter(x => !x.disdetta), accesso = (az, tit, cons, fatto) => fai('accesso', tit, cons, () => F.accesso(id, az), fatto);
  const testata = h('section', { class: 'kp-prodotto', 'aria-label': 'Account', 'data-scheda-account': a.email },
    h('div', { class: 'kp-dettaglio-testa' }, h('h2', { class: 'h-blk' }, a.nome || a.email), a.sospeso ? stato('stop', 'Sospeso') : a.confermato ? stato('ok', 'Attivo') : stato('dec', 'Email da confermare')),
    h('p', { class: 'ap-perche' }, [a.email, a.telefono, 'iscritto il ' + giorno(a.creato), a.ultimo_accesso ? 'ultimo accesso ' + giorno(a.ultimo_accesso) : 'mai entrato'].filter(Boolean).join(' · ')),
    a.interno ? h('p', { class: 'piccolo' }, 'Account interno KeiPRO: accesso e sospensione si gestiscono da Squadra e ruoli.') : h('div', { class: 'kp-azioni' },
      a.confermato ? null : bottone('Conferma l’email', () => accesso('conferma', 'Confermare l’email a mano?', ['l’account entra senza aprire il link ricevuto'], 'Email confermata')),
      bottone('Manda il link per la password', () => accesso('reset', 'Mandare il link per una nuova password?', ['parte subito una mail a ' + a.email], 'Link per la nuova password mandato a ' + a.email)),
      a.sospeso ? bottone('Riattiva l’account', () => accesso('riattiva', 'Riattivare l’account?', ['entra di nuovo in tutte le app con i prodotti che ha'], 'Account riattivato'))
        : bottone('Sospendi l’account', () => vivoStripe.length ? sbaglio('accesso', 'Ha un abbonamento che si rinnova su Stripe: sospenderlo non ferma l’addebito. Prima disdicilo su Stripe, poi sospendi.') : accesso('sospendi', 'Sospendere l’account?', ['non entra più in nessuna app né su KeiPaddock', 'dati e prodotti restano, si può riattivare', E.length || a.schede.length ? 'officine e schede restano come sono' : null], 'Account sospeso'))),
    errore('accesso'));

  return h('div', { class: 'kp-blocco' }, h('div', null, indietro), st.msg ? esito(st.msg) : null, st.lavoro ? h('p', { class: 'piccolo', role: 'status' }, 'Salvo…') : null, testata,
    h('h2', { class: 'h-blk' }, 'Prodotti'), h('div', { class: 'ap-prodotti' }, rigaPro, rigaRental, rigaEngine, rigaFactory, rigaSchede, rigaScout, rigaPiste), sposta(a, fai, errore, sbaglio, ridisegna, no));
}

// ───────── Sposta su un altro account
function sposta(a, fai, errore, sbaglio, ridisegna, no) {
  const voci = [...a.engine.map(e => ({ cosa: 'engine', id: e.officina, t: 'Engine · ' + e.nome })), ...a.schede.map(s => ({ cosa: 'scheda', id: s.id, t: 'Scheda professionista · ' + s.nome })),
    ...a.team.filter(t => t.ruolo !== 'pilota').map(t => ({ cosa: 'team', id: t.id, t: 'Team · ' + t.nome })),
    ...(['omaggio', 'pagato_fuori'].includes(a.pro.via) ? [{ cosa: 'pro', t: 'KartLab Pro fino al ' + giorno(a.pro.fino) }] : []), ...(a.rental.omaggio ? [{ cosa: 'rental', t: 'Omaggio KartLab Rental fino al ' + giorno(a.rental.omaggio.fino) }] : [])];
  const chiave = (v) => v.cosa + ':' + (v.id || '');
  const testo = h('p', { class: 'ap-perche' }, 'Serve quando una persona si è registrata con un’altra email. Turni, giri e profilo restano dove sono; abbonamenti Stripe e pass non si spostano.');
  if (!voci.length) return h('section', { class: 'kp-prodotto', 'data-sposta': '' }, h('h2', { class: 'h-blk' }, 'Sposta su un altro account'), h('p', { class: 'ap-perche' }, 'Questo account non ha niente da spostare. Per portare qui un prodotto, apri l’account che ce l’ha adesso.'));
  const s = st.sp || (st.sp = { scelte: new Set(voci.map(chiave)), a: null, q: '', lascia: false });
  let timer = 0, giro = 0; const ris = h('div', { class: 'kp-azioni', role: 'status' });
  const q = h('input', { id: 'ap-sp-q', type: 'search', autocomplete: 'off', maxlength: '120', value: s.q, onInput: () => { s.q = q.value; clearTimeout(timer); const n = ++giro, t = q.value.trim(); ris.replaceChildren(); if (t.length < 2) return;
    timer = setTimeout(() => F.cerca(t, null).then(d => { if (n !== giro) return; const L = (d || []).filter(x => x.id !== a.id && !x.sospeso).slice(0, 6);
      ris.replaceChildren(...(L.length ? L.map(x => h('button', { class: 'btn', type: 'button', 'data-destinazione': x.email, onClick: () => { s.a = x; ridisegna(); } }, chi(x))) : [h('span', { class: 'piccolo' }, 'Nessun altro account trovato.')])); }, e => { if (n === giro) ris.replaceChildren(h('span', { class: 'piccolo' }, 'Ricerca non riuscita: ' + e.message)); }), 300); } });
  const spunta = (id, t, on, cambia) => h('label', { class: 'kp-campo kp-campo-spunta', for: id }, h('input', { id, type: 'checkbox', checked: on ? true : null, onChange: e => { cambia(e.target.checked); ridisegna(); } }), h('span', null, t));
  const scelte = voci.filter(v => s.scelte.has(chiave(v))), condivisi = scelte.some(v => ['engine', 'team'].includes(v.cosa));
  return h('section', { class: 'kp-prodotto', 'data-sposta': '', 'aria-label': 'Sposta su un altro account' }, h('h2', { class: 'h-blk' }, 'Sposta su un altro account'), testo,
    h('fieldset', { class: 'ap-scelte' }, h('legend', null, 'Che cosa'), voci.map((v, i) => spunta('ap-sp-' + i, v.t, s.scelte.has(chiave(v)), on => { if (on) s.scelte.add(chiave(v)); else s.scelte.delete(chiave(v)); }))),
    s.a ? h('div', { class: 'ap-riga', 'data-scelto': s.a.email }, h('span', null, 'Va a ', h('b', null, chi(s.a))), h('button', { class: 'btn', type: 'button', onClick: () => { s.a = null; ridisegna(); } }, 'Cambia')) : h('div', null, campo('ap-sp-q', 'A quale account (nome o email)', q), ris),
    condivisi ? spunta('ap-sp-lascia', 'Engine e team restano aperti anche da questo account', s.lascia, on => { s.lascia = on; }) : null,
    errore('sposta'),
    h('div', null, h('button', { class: 'btn pieno', type: 'button', disabled: no, onClick: () => {
      if (!scelte.length) return sbaglio('sposta', 'Scegli che cosa spostare.');
      if (!s.a) return sbaglio('sposta', 'Cerca e scegli l’account di arrivo.');
      const dest = s.a;
      fai('sposta', 'Spostare su ' + dest.email + '?', [...scelte.map(v => v.t + (s.lascia && ['engine', 'team'].includes(v.cosa) ? ': si aggiunge, resta anche qui' : ': passa di là')), 'le scadenze non cambiano', 'se una voce non passa, non si sposta niente'],
        () => F.sposta(a.id, dest.id, scelte.map(v => v.id ? { cosa: v.cosa, id: v.id } : { cosa: v.cosa }), s.lascia), 'Spostato su ' + dest.email + ': ' + scelte.map(v => v.t).join(', '));
    } }, 'Sposta')));
}

export default { id: 'account-prodotti', titolo: 'Account e prodotti', gruppo: 'Persone', icona: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12-5M15 18h7M19 15v6', render };
