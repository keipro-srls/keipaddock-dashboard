// ACCOUNT-PRODOTTI-01 · fonte della sezione «Account e prodotti». Con l'accesso vero chiama le funzioni del database
// (keipaddock.account_*, che ricontrollano tutto e valgono solo per la Direzione) e quelle che il Box usa già per Rental, Factory e accessi.
// Senza, una copia dimostrativa in memoria con le stesse regole: nomi e indirizzi sono inventati.
import * as RM from './remoto.js';
import * as L from './kartlab-lettura.js';
import { CONFIG } from '../config.js';

export const reale = () => CONFIG.modo === 'reale';
const MOTIVO = 'Dashboard · Account e prodotti';
const fine = (g) => g ? new Date(g + 'T23:59:00').toISOString() : null;

const vero = {
  cerca: (q, prodotto) => RM.rpc('account_cerca', { p_q: q || null, p_prodotto: prodotto || null }),
  scheda: (id) => RM.rpc('account_scheda', { p_utente: id }),
  officine: () => RM.rpc('account_officine'),
  pro: (id, acceso, fino) => RM.rpc('account_pro', { p_utente: id, p_acceso: acceso, p_fino: fino || null, p_motivo: MOTIVO }),
  rental: (id, acceso, fino) => acceso ? RM.rpc('omaggio_rental_concedi', { p_utente: id, p_fino: fino, p_motivo: MOTIVO }, { schema: 'comune' })
    : RM.rpc('omaggio_rental_revoca', { p_utente: id, p_motivo: MOTIVO }, { schema: 'comune' }),
  engineAccendi: (officina, acceso, fino) => RM.rpc('account_engine_accendi', { p_officina: officina, p_acceso: acceso, p_fino: fino || null }),
  engineCollega: (id, q) => RM.rpc('account_engine_collega', { p_utente: id, p_officina: q.officina || null, p_nome: q.nome || null, p_ruolo: q.ruolo || 'titolare', p_fino: q.fino || null }),
  engineScollega: (id, officina) => RM.rpc('account_engine_scollega', { p_utente: id, p_officina: officina }),
  factory: (t, acceso, fino) => L.funzione('admin_factory_imposta', { p_team: t.id, p_attivo: acceso, p_fine: acceso ? fine(fino) : t.fino || null, p_piloti: t.piloti || null, p_nota: t.nota || null }),
  async teamNuovo(a, nome, fino) {
    const d = await L.edge('team-spazio', { azione: 'admin_crea_team', nome, manager_email: a.email, livello: 0, posti: 0, nota: null });
    if (!d || !d.team) throw new Error('KartLab Pro non ha confermato la creazione del team: ricarica la pagina e controlla prima di riprovare');
    try { await L.funzione('admin_factory_imposta', { p_team: d.team, p_attivo: true, p_fine: fine(fino), p_piloti: null, p_nota: null }); }
    catch (e) { throw new Error('Il team è stato creato ma Factory non si è acceso (' + e.message + '): accendilo dalla riga del team'); }
  },
  async schedaScollega(id) { const r = await RM.rpc('professionista_collega', { p_id: id, p_email: '' }); if (!r || !r.ok) throw new Error((r && r.motivo) || 'Scheda non scollegata'); },
  sposta: (da, a, voci, lascia) => RM.rpc('account_sposta', { p_da: da, p_a: a, p_voci: voci, p_lascia: !!lascia }),
  accesso: (id, azione) => L.edge('admin-utenti', { azione, user_id: id }),
};

// ───────── Demo
const tra = (g) => new Date(Date.now() + g * 864e5).toISOString();
const giorno = (g) => tra(g).slice(0, 10);
const base = (x) => ({ telefono: null, creato: tra(-90), ultimo_accesso: tra(-2), confermato: true, sospeso: false, interno: false, stripe: [], pro: { acceso: false, via: null }, pro_spento: null,
  rental: { acceso: false, via: 'free', fino: null, omaggio: null }, engine: [], team: [], schede: [], piste: [], scout: { disponibile: false }, ...x });
const D = { officine: [{ id: 'o1', nome: 'Officina Esempio', attiva: true, fino: giorno(17) }, { id: 'o2', nome: 'Motori Demo', attiva: false, fino: null }], n: 0,
  membri: [{ officina: 'o1', utente: 'a1', ruolo: 'titolare' }],
  account: [
    base({ id: 'a1', nome: 'Carlo Esempio', email: 'officina@esempio.it', schede: [{ id: 's1', nome: 'Officina Esempio', slug: 'officina-esempio', stato: 'Approvato' }, { id: 's2', nome: 'Esempio Sport', slug: 'esempio-sport', stato: 'Approvato' }] }),
    base({ id: 'a2', nome: 'Carlo Esempio', email: 'carlo@esempio.it', telefono: '333 000 0001', creato: tra(-1), pro: { acceso: true, via: 'prova', fino: tra(13) }, rental: { acceso: true, via: 'primo_turno', fino: null, omaggio: null } }),
    base({ id: 'a3', nome: 'Pilota Abbonata', email: 'abbonata@esempio.it', stripe: [{ id: 'sub_esempio', piano: 'pro', stato: 'active', fino: tra(12), prezzo_cent: 1490, intervallo: 'month', disdetta: false }], pro: { acceso: true, via: 'stripe', fino: tra(12) }, rental: { acceso: true, via: 'pro', fino: tra(12), omaggio: null } }),
    base({ id: 'a4', nome: 'Team Manager Demo', email: 'manager@esempio.it', team: [{ id: 't1', nome: 'Team Demo', ruolo: 'manager', factory: true, attivo: true, fino: tra(60), piloti: 5, nota: null, stripe: false }] }),
  ] };
const copia = (x) => JSON.parse(JSON.stringify(x));
const no = (m) => { throw new Error(m); };
const prendi = (id) => D.account.find(a => a.id === id) || no('Account non trovato');
const vivo = (o) => o.attiva && (!o.fino || o.fino >= giorno(0));
const vista = (a) => ({ ...copia(a), engine: D.membri.filter(m => m.utente === a.id).map(m => { const o = D.officine.find(x => x.id === m.officina);
  return { officina: o.id, nome: o.nome, ruolo: m.ruolo, attiva: vivo(o), accesa: o.attiva, fino: o.fino, persone: D.membri.filter(x => x.officina === o.id).map(x => ({ email: prendi(x.utente).email, ruolo: x.ruolo })) }; }) });
const prodotti = (a) => { const v = vista(a); return [v.pro.acceso && v.pro.via !== 'prova' && 'pro', (v.rental.omaggio || v.rental.via === 'abbonamento_rental') && 'rental', v.engine.some(e => e.attiva) && 'engine', v.team.some(t => t.attivo) && 'factory', v.schede.length && 'scheda'].filter(Boolean); };
const demo = {
  async cerca(q, p) { const t = (q || '').toLowerCase().trim(); return D.account.filter(a => [a.nome, a.email, a.telefono].join(' ').toLowerCase().includes(t)).map(a => ({ id: a.id, nome: a.nome, email: a.email, telefono: a.telefono, creato: a.creato, sospeso: a.sospeso, prodotti: prodotti(a) }))
    .filter(a => !p || a.prodotti.includes(p)).sort((x, y) => y.creato.localeCompare(x.creato)); },
  async scheda(id) { return vista(prendi(id)); },
  async officine() { return copia(D.officine); },
  async pro(id, on, fino) { const a = prendi(id); if (a.stripe.length) no('Ha un abbonamento pagato su Stripe: si cambia o si disdice da Stripe, altrimenti l\'addebito continua');
    a.pro = on ? { acceso: true, via: 'omaggio', fino: fine(fino), prezzo_cent: 0 } : { acceso: false, via: null }; },
  async rental(id, on, fino) { const a = prendi(id); a.rental = on ? { acceso: true, via: 'omaggio', fino: fine(fino), omaggio: { fino: fine(fino) } } : { acceso: false, via: 'free', fino: null, omaggio: null }; },
  async engineAccendi(id, on, fino) { const o = D.officine.find(x => x.id === id), f = fino || o.fino; if (on && f && f < giorno(0)) no('La scadenza è già passata: scegli una data da oggi in poi'); Object.assign(o, { attiva: on, fino: f }); },
  async engineCollega(id, q) { let o = q.officina; if (!o) { if (D.officine.some(x => x.nome.toLowerCase() === q.nome.trim().toLowerCase())) no('C\'è già un\'officina con questo nome: scegli «Officina che esiste già»'); o = 'on' + (++D.n); D.officine.push({ id: o, nome: q.nome, attiva: true, fino: q.fino || null }); }
    if (D.membri.some(m => m.officina === o && m.utente === id)) no('È già in questa officina'); D.membri.push({ officina: o, utente: id, ruolo: q.ruolo || 'titolare' }); },
  async engineScollega(id, o) { const m = D.membri.find(x => x.officina === o && x.utente === id); if (m.ruolo === 'titolare' && !D.membri.some(x => x !== m && x.officina === o && x.ruolo === 'titolare')) no('È l\'unico titolare: prima aggiungi un altro titolare, o spegni Engine'); D.membri.splice(D.membri.indexOf(m), 1); },
  async factory(t, on, fino) { for (const a of D.account) for (const x of a.team) if (x.id === t.id) Object.assign(x, { factory: on, attivo: on, fino: on ? fine(fino) : x.fino }); },
  async teamNuovo(a, nome, fino) { prendi(a.id).team.push({ id: 'tn' + (++D.n), nome, ruolo: 'manager', factory: true, attivo: true, fino: fine(fino), piloti: null, nota: null, stripe: false }); },
  async schedaScollega(id) { for (const a of D.account) a.schede = a.schede.filter(s => s.id !== id); },
  async sposta(da, a, voci, lascia) { const x = prendi(da), y = prendi(a);
    for (const v of voci) {
      if (v.cosa === 'scheda') { y.schede.push(x.schede.find(s => s.id === v.id)); x.schede = x.schede.filter(s => s.id !== v.id); }
      if (v.cosa === 'team') { y.team.push(copia(x.team.find(t => t.id === v.id))); if (!lascia) x.team = x.team.filter(t => t.id !== v.id); }
      if (v.cosa === 'engine') { const m = D.membri.find(z => z.officina === v.id && z.utente === da); if (lascia) D.membri.push({ ...m, utente: a }); else m.utente = a; }
      if (v.cosa === 'pro') { y.pro = x.pro; x.pro = { acceso: false, via: null }; }
      if (v.cosa === 'rental') { y.rental = x.rental; x.rental = { acceso: false, via: 'free', fino: null, omaggio: null }; }
    } },
  async accesso(id, az) { const a = prendi(id); if (az === 'sospendi') a.sospeso = true; if (az === 'riattiva') a.sospeso = false; if (az === 'conferma') a.confermato = true; },
};
export const F = new Proxy({}, { get: (_, k) => (...x) => (reale() ? vero : demo)[k](...x) });
