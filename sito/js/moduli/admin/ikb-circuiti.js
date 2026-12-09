// KeiPaddock · KeiPaddock › Circuiti (Salvo, 08/12/2026 22:29: «mi deve poter far creare nuovi profili piste, accendere o
// spegnere i servizi per ikerbs»; «passalo a reale»).
// Dati veri su keipaddock.com, con le funzioni già in produzione e controllate dal database (comune.e_admin):
//   · nuovo circuito: comune.crea_organizzazione + comune.crea_circuito (nasce in «bozza», non visibile su KeiPaddock);
//   · visibile su KeiPaddock sì/no: comune.imposta_stato_circuito (attivo ↔ sospeso), con il motivo;
//   · moduli Rental e Partner accesi/spenti: comune.imposta_modulo, con il motivo (Campionati non ancora disponibile).
// Ogni cambio finisce nel registro del database (comune._registra). I servizi del listino li configura il circuito nel suo
// Manager; KeiPRO li approva in Catalogo (decisione 6: KeiPRO non cambia i servizi di un circuito senza delega).
import { h, stato, tabella, conferma, esito } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import * as L from '../../core/kartlab-lettura.js';
import * as RM from '../../core/remoto.js';
import { testa, riquadri, num } from './_kp.js';

const ICONA = 'M4 20V8l8-5 8 5v12M9 20v-6h6v6';
const st = { dati: null, inCorso: false, errore: '', esito: '', nuovo: false, err: '', invio: false, piste: null, q: '', pubblici: {} };
const MODULI = [['rental', 'Rental'], ['partner', 'Partner'], ['campionati', 'Campionati']];
const STATO_C = { bozza: ['dec', 'Bozza · non visibile'], attivo: ['ok', 'Visibile su KeiPaddock'], sospeso: ['stop', 'Sospeso'] };

const DEMO = {
  circuiti: [{ id: 'demo-1', slug: 'triscina', nome: 'Circuito di esempio', nome_breve: 'Esempio', stato: 'attivo', pista_id: 'triscina', organizzazione_id: 'o1', creato: '2026-11-29T10:00:00Z' },
    { id: 'demo-2', slug: 'pista-nuova', nome: 'Pista in preparazione', nome_breve: 'Nuova', stato: 'bozza', pista_id: null, organizzazione_id: 'o2', creato: '2026-12-08T10:00:00Z' }],
  org: [{ id: 'o1', nome: 'Circuito di esempio srl', stato: 'attiva' }, { id: 'o2', nome: 'Pista in preparazione', stato: 'bozza' }],
  moduli: [{ organizzazione_id: 'o1', modulo: 'rental', stato: 'attivo' }],
};

function carica(c) {
  if (st.inCorso) return; st.inCorso = true; st.errore = '';
  const fatto = (d) => { st.dati = d; st.inCorso = false; setTimeout(() => c.ridisegna(), 0); };   // mai ridisegnare dentro render
  if (L.stato() !== 'pronta') { fatto({ demo: true, ...DEMO }); return; }
  Promise.all([
    L.leggiTabella('comune.circuiti', 'id,slug,nome,nome_breve,stato,pista_id,organizzazione_id,creato,luogo_erogazione', 'creato.asc'),
    L.leggiTabella('comune.organizzazioni', 'id,nome,stato,tipo', 'creato.asc'),
    L.leggiTabella('comune.org_moduli', 'organizzazione_id,modulo,stato,dal'),
  ]).then(([circuiti, org, moduli]) => fatto({ demo: false, circuiti, org, moduli }), e => { st.errore = e.message; st.inCorso = false; c.ridisegna(); });
}
const ricarica = (c) => { st.dati = null; carica(c); };
const slugDa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

async function azione(c, cosa, fn) {
  const r = await conferma(cosa);
  if (!r) return;
  try { await fn(r.motivo); st.esito = cosa.fatto; ricarica(c); } catch (e) { st.errore = e.message; c.ridisegna(); }
}

function schedaCircuito(c, x, d, puo) {
  const org = d.org.find(o => o.id === x.organizzazione_id) || {};
  const mod = (m) => (d.moduli.find(r => r.organizzazione_id === x.organizzazione_id && r.modulo === m) || {}).stato || 'non_attivo';
  const [sk, sp] = STATO_C[x.stato] || ['neu', x.stato];
  const reale = !d.demo && puo;
  const perimetro = x.nome + ' (' + x.slug + ')';
  const visibile = x.stato === 'attivo';
  return h('section', { class: 'kp-dettaglio', 'aria-label': 'Circuito ' + x.nome, 'data-circuito': x.slug },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, x.nome), stato(sk, sp)),
    h('dl', { class: 'kp-campi' },
      h('dt', null, 'Indirizzo su KeiPaddock'), h('dd', null, 'ikerbs.com · ' + x.slug),
      h('dt', null, 'Pista KartLab'), h('dd', null, x.pista_id || h('span', { class: 'na' }, 'Non collegata')),
      h('dt', null, 'Organizzazione'), h('dd', null, (org.nome || '—') + (org.stato ? ' · ' + org.stato : ''))),
    h('div', { class: 'kp-interruttori', role: 'group', 'aria-label': 'Servizi di ' + x.nome },
      h('div', { class: 'kp-int' }, h('span', null, h('b', null, 'Visibile su KeiPaddock'), h('span', { class: 'piccolo' }, visibile ? 'I piloti trovano la pagina del circuito' : 'La pagina non compare su KeiPaddock')),
        h('button', { class: 'btn' + (visibile ? '' : ' pieno'), type: 'button', disabled: reale ? null : true, 'aria-pressed': visibile ? 'true' : 'false',
          onClick: () => azione(c, { titolo: visibile ? 'Togli ' + x.nome + ' da KeiPaddock?' : 'Metti ' + x.nome + ' su KeiPaddock?', etichetta: visibile ? 'Sospendi' : 'Rendi visibile',
            azione: visibile ? 'sospendere il circuito su KeiPaddock' : 'rendere visibile il circuito su KeiPaddock', perimetro, campoMotivo: 'Motivo',
            conseguenze: [visibile ? 'la pagina e le prenotazioni online del circuito non sono più raggiungibili' : 'la pagina del circuito compare su KeiPaddock con i servizi approvati'],
            responsabilita: 'Direzione KeiPRO', fatto: (visibile ? 'Sospeso: ' : 'Visibile su KeiPaddock: ') + x.nome },
            (motivo) => RM.rpc('imposta_stato_circuito', { p_circuito: x.id, p_stato: visibile ? 'sospeso' : 'attivo', p_motivo: motivo }, { schema: 'comune' })) },
          visibile ? 'Sospendi' : 'Rendi visibile')),
      MODULI.map(([m, t]) => { const on = mod(m) === 'attivo', bloccato = m === 'campionati';
        return h('div', { class: 'kp-int' }, h('span', null, h('b', null, t), h('span', { class: 'piccolo' }, bloccato ? 'Non ancora disponibile' : on ? 'Acceso' : mod(m) === 'sospeso' ? 'Spento' : 'Mai acceso')),
          h('button', { class: 'btn' + (on ? '' : ' pieno'), type: 'button', disabled: reale && !bloccato ? null : true, 'aria-pressed': on ? 'true' : 'false',
            onClick: () => azione(c, { titolo: (on ? 'Spegni ' : 'Accendi ') + t + ' per ' + x.nome + '?', etichetta: on ? 'Spegni' : 'Accendi',
              azione: (on ? 'spegnere' : 'accendere') + ' il servizio ' + t, perimetro: (org.nome || x.nome), campoMotivo: 'Motivo',
              conseguenze: [on ? 'il servizio smette di funzionare per tutti i circuiti di questa organizzazione' : 'il servizio si attiva per questa organizzazione'],
              responsabilita: 'Direzione KeiPRO', fatto: t + (on ? ' spento' : ' acceso') + ': ' + x.nome },
              (motivo) => RM.rpc('imposta_modulo', { p_org: x.organizzazione_id, p_modulo: m, p_attivo: !on, p_motivo: motivo }, { schema: 'comune' })) },
            on ? 'Spegni' : 'Accendi')); })),
    h('p', { class: 'piccolo' }, 'Listino e servizi li configura il circuito dal suo KeiPaddock Manager; quelli nuovi li approvi in Piste e prodotti › Catalogo.'));
}

function nuovoCircuito(c, d, puo) {
  const reale = !d.demo && puo;
  if (reale && !st.piste) { st.piste = 'carico'; L.leggiTabella('piste', 'id,nome,localita', 'nome.asc').then(p => { st.piste = p || []; c.ridisegna(); }, () => { st.piste = []; c.ridisegna(); }); }
  const elenco = Array.isArray(st.piste) ? st.piste : [];
  const invia = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const nome = String(f.get('nome') || '').trim(), breve = String(f.get('breve') || '').trim() || nome, slug = slugDa(f.get('slug') || nome), pista = String(f.get('pista') || '') || null;
    st.err = '';
    if (nome.length < 2) { st.err = 'Scrivi il nome del circuito'; c.ridisegna(); return; }
    if (slug.length < 2) { st.err = 'L’indirizzo deve avere almeno 2 lettere o numeri'; c.ridisegna(); return; }
    if (d.circuiti.some(x => x.slug === slug)) { st.err = 'L’indirizzo «' + slug + '» è già usato'; c.ridisegna(); return; }
    const ok = await conferma({ titolo: 'Crei il profilo di ' + nome + '?', etichetta: 'Crea', azione: 'creare un nuovo circuito su KeiPaddock, in bozza',
      perimetro: nome + ' · ikerbs.com · ' + slug, conseguenze: ['nasce in bozza: non è visibile finché non premi «Rendi visibile»', 'l’indirizzo ' + slug + ' poi non si cambia più'],
      responsabilita: 'Direzione KeiPRO' });
    if (!ok) return;
    st.invio = true; c.ridisegna();
    try {
      const org = await RM.rpc('crea_organizzazione', { p_nome: nome, p_tipo: 'circuito' }, { schema: 'comune' });
      await RM.rpc('crea_circuito', { p_org: org, p_slug: slug, p_pista: pista, p_nome: nome, p_nome_breve: breve }, { schema: 'comune' });
      st.nuovo = false; st.esito = 'Creato in bozza: ' + nome; ricarica(c);
    } catch (er) { st.err = er.message; }
    st.invio = false; c.ridisegna();
  };
  return h('form', { class: 'kp-dettaglio', onSubmit: invia, 'aria-label': 'Nuovo circuito' },
    h('div', { class: 'kp-dettaglio-testa' }, h('h3', { class: 'h-sez' }, 'Nuovo circuito'), h('button', { class: 'btn', type: 'button', onClick: () => { st.nuovo = false; c.ridisegna(); } }, 'Chiudi')),
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Nome'), h('input', { name: 'nome', required: true, maxlength: '120', autocomplete: 'off' })),
    h('label', { class: 'kp-campo' }, h('span', null, 'Nome breve'), h('input', { name: 'breve', maxlength: '40', autocomplete: 'off' })),
    h('label', { class: 'kp-campo' }, h('span', null, 'Indirizzo su KeiPaddock (lascia vuoto: dal nome)'), h('input', { name: 'slug', maxlength: '40', autocomplete: 'off', pattern: '[a-z0-9-]*' })),
    h('label', { class: 'kp-campo kp-campo-largo' }, h('span', null, 'Pista KartLab (tracciato e dati)'),
      h('select', { name: 'pista' }, [h('option', { value: '' }, st.piste === 'carico' ? 'Carico le piste…' : 'Nessuna per ora')].concat(elenco.map(p => h('option', { value: p.id }, p.nome + (p.localita ? ' · ' + p.localita : '')))))),
    !reale ? h('p', { class: 'piccolo' }, d.demo ? 'Si crea con i dati veri, su keipaddock.com.' : 'Il tuo ruolo non crea circuiti.') : null,
    st.err ? h('p', { class: 'avviso', role: 'alert' }, st.err) : null,
    h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'submit', disabled: reale && !st.invio ? null : true }, st.invio ? 'Creo…' : 'Crea in bozza')));
}

export default {
  id: 'ikb-circuiti', titolo: 'KeiPaddock · Circuiti', breve: 'KeiPaddock', icona: ICONA, gruppo: 'KeiPaddock',
  render(c) {
    const puo = puoAdmin(c.sessione, 'ikb.circuiti');
    if (!st.dati && !st.inCorso) carica(c);
    const d = st.dati;
    const corpo = !d ? h('p', { class: 'kp-vuoto', role: 'status' }, st.errore ? '' : 'Carico i circuiti…')
      : [riquadri([['Circuiti', num(d.circuiti.length)], ['Visibili su KeiPaddock', num(d.circuiti.filter(x => x.stato === 'attivo').length)], ['In bozza', num(d.circuiti.filter(x => x.stato === 'bozza').length)], ['Sospesi', num(d.circuiti.filter(x => x.stato === 'sospeso').length)]]),
        st.nuovo ? nuovoCircuito(c, d, puo) : h('div', { class: 'kp-azioni' }, h('button', { class: 'btn pieno', type: 'button', onClick: () => { st.nuovo = true; st.err = ''; st.esito = ''; c.ridisegna(); } }, 'Nuovo circuito')),
        d.circuiti.length ? d.circuiti.map(x => schedaCircuito(c, x, d, puo)) : h('p', { class: 'kp-vuoto' }, 'Nessun circuito.')];
    return h('div', { class: 'kp kp-klp', 'data-gruppo': 'ikb-circuiti' },
      testa('KeiPaddock', 'Circuiti', 'Crea i profili delle piste e decidi cosa è acceso su KeiPaddock.'),
      d && d.demo ? h('p', { class: 'piccolo' }, 'Dati dimostrativi: i circuiti veri si gestiscono su keipaddock.com.') : null,
      st.esito ? esito(st.esito) : null,
      st.errore ? h('div', { class: 'avviso', role: 'alert' }, 'Non riesco: ' + st.errore + ' ', h('button', { class: 'btn', type: 'button', onClick: () => { st.errore = ''; ricarica(c); } }, 'Riprova')) : null,
      corpo);
  },
};
