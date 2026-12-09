// Partner · tavole 06 e 07 · decisioni 4, 5, 6; flussi 7.1; D1–D4 (§5.5).
// Soggetto giuridico, partner, struttura e accordo restano entità distinte.
import { h, icona, ICONE, stato, valore, notaRuolo, tabella, schedeTab, conferma, esito, accessoNegato, riga } from '../../core/ui.js';
import { vistaAdmin, puoAdmin, vedeDatiPersonaliAdmin } from '../../core/permessi.js';

const VITA = { eser: ['In esercizio', 'var(--ok)'], att: ['In attivazione', 'var(--dec)'], sosp: ['Sospeso', 'var(--warn)'], bozza: ['Bozza', 'var(--ink2)'] };
const PACCHI = { act: 'Attivato', att: 'Autorizzato, in attivazione', auth: 'Autorizzato, non attivo', susp: 'Sospeso', no: 'Non autorizzato' };
const ST_TAPPA = { done: ['ok', 'Completata'], run: ['dec', 'In corso'], todo: ['neu', 'Da fare'], na: ['neu', 'Non applicabile'], block: ['warn', 'Bloccata'] };
const PROV = 'ripartizione Direzione / Amministratore provvisoria (incongruenza 13.5)';
const dataIt = d => d ? d.split('-').reverse().join('/') : '—';

let filtro = 'all', filtroPacco = '', scheda = 'riep', ultimoEsito = '', nuovo = null, ultimoId = null;
// Modalità reale: le stesse schermate, ma ogni azione la esegue il database (migrazione 5) e l'esito è quello del server.
const reale = (c) => !c.F.demo;
async function esegui(c, promessa, fatto) {
  const r = await promessa;
  ultimoEsito = r && r.ok ? fatto + ' · registrato dal database' : 'Il server ha rifiutato: ' + ((r && r.errore) || 'errore sconosciuto');
  c.ridisegna();
}
const campo = (id, etichetta, attr = {}) => h('div', { class: 'campo' }, h('label', { for: id }, etichetta), h('input', { id, ...attr }));
const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };

const pacchi = (p) => h('span', { stile: 'display:flex;gap:4px;flex-wrap:wrap' },
  Object.entries(p.pacchetti).map(([n, s]) => h('span', { class: 'pacco ' + s, title: n + ': ' + PACCHI[s] }, n, h('span', { class: 'vh' }, ': ' + PACCHI[s]))));
const vita = (p) => h('span', { class: 'vita' }, h('i', { stile: 'background:' + VITA[p.vita][1] }), VITA[p.vita][0]);

function elenco(c) {
  const { sessione, F } = c;
  const tutti = F.partnerElenco(sessione);
  if (sessione.interno === 'tec') {
    return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      h('h1', { class: 'h-pag' }, 'Partner'),
      notaRuolo('Tecnico ·', 'Solo identificativo e stato tecnico (D4). Nessun dato anagrafico, accordo o delega.'),
      tabella([{ t: 'Identificativo', v: r => r.id.toUpperCase() }, { t: 'Partner', v: r => r.nome }, { t: 'Stato tecnico', v: r => r.statoTecnico },
        { t: 'Incidente aperto', v: r => r.incidente ? h('a', { class: 'btn-testo', href: '#/admin/operativita' }, 'Sì · apri Operatività') : 'No' }], tutti));
  }
  const vis = tutti.filter(p => (filtro === 'all' || p.vita === filtro) && (!filtroPacco || p.pacchetti[filtroPacco] !== 'no'));
  const f = (v, l, n) => h('button', { class: 'filtro', 'aria-pressed': filtro === v ? 'true' : 'false', onClick: () => { filtro = v; c.ridisegna(); } }, l, n !== undefined ? h('span', null, String(n)) : null);
  const fp = (n) => h('button', { class: 'filtro', 'aria-pressed': filtroPacco === n ? 'true' : 'false', onClick: () => { filtroPacco = filtroPacco === n ? '' : n; c.ridisegna(); } }, n);
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
    h('div', { stile: 'display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap' },
      h('div', null, h('p', { class: 'data' }, 'Decisioni 4, 5, 6 · ' + tutti.length + (reale(c) ? ' partner' : ' partner dimostrativi')), h('h1', { class: 'h-pag' }, 'Partner')),
      puoAdmin(sessione, 'partner.crea') ? h('button', { class: 'btn pieno', onClick: () => { nuovo = { passo: 1 }; c.ridisegna(); } }, 'Nuovo partner') : null),
    sessione.interno === 'ass' ? notaRuolo('Assistenza ·', 'Elenco e scheda in sola lettura, senza dati personali. Agisce solo con una delega valida.') : null,
    ultimoEsito ? esito(ultimoEsito) : null,
    nuovo ? creaPartner(c) : null,
    h('div', { class: 'filtri' }, f('all', 'Tutti', tutti.length), f('eser', 'In esercizio', tutti.filter(p => p.vita === 'eser').length),
      f('att', 'In attivazione', tutti.filter(p => p.vita === 'att').length), f('sosp', 'Sospesi', tutti.filter(p => p.vita === 'sosp').length), fp('Hub'), fp('Rental'), fp('Eventi')),
    tabella([
      { t: 'Partner', v: r => h('span', null, h('b', { stile: 'font-weight:600' }, r.nome), h('br'), h('span', { class: 'piccolo' }, r.soggetti.map(s => s.denominazione).join(' · '))) },
      { t: 'Stato', v: r => vita(r) },
      { t: 'Pacchetti', v: r => pacchi(r) },
      { t: 'Accordo', v: r => h('span', { stile: r.accordo.tipo === 'ok' ? '' : 'color:var(--warn);font-weight:600' }, r.accordo.validita) },
      { t: 'Deleghe', v: r => r.deleghe.length ? String(r.deleghe.length) + (r.deleghe.some(d => d.scadenza && d.scadenza <= '2026-11-30') ? ' · in scadenza' : ' attiva') : '—' },
    ], vis, { onRiga: r => c.vai('#/admin/partner/' + r.id) }));
}

function creaPartner(c) {
  // D1: ricerca preventiva per codice fiscale o partita IVA, riuso senza duplicati, creazione in stato Bozza.
  const { sessione, F } = c;
  const campo = h('input', { id: 'd1-cf', inputmode: 'text', autocomplete: 'off', placeholder: 'Codice fiscale o partita IVA' });
  const risultato = h('div', { 'aria-live': 'polite' });
  const cerca = async () => {
    const q = campo.value.trim().toUpperCase();
    risultato.replaceChildren();
    if (!q) return;
    if (reale(c)) return cercaReale(c, q, risultato);
    const trovato = F.partnerElenco(sessione).flatMap(p => p.soggetti.map(s => ({ s, p }))).find(x => x.s.codiceFiscale === q);
    if (trovato) risultato.append(riga({ tipo: 'Soggetto giuridico esistente', titolo: trovato.s.denominazione, sotto: 'Già collegato a ' + trovato.p.nome + '. Si riutilizza l’anagrafica: nessun duplicato, nessun trasferimento automatico dei consensi.' }));
    else risultato.append(riga({ tipo: 'Nessun soggetto trovato', titolo: 'Si crea un nuovo soggetto giuridico', sotto: 'Il partner nasce in stato Bozza, non visibile al pubblico.',
      azione: 'Crea in Bozza', pieno: true, onAzione: async () => {
        const ok = await conferma({ titolo: 'Creare il partner in Bozza?', etichetta: 'Crea in Bozza', azione: 'creare soggetto giuridico e partner in stato Bozza',
          perimetro: 'nuovo partner · nessuna struttura pubblicata', conseguenze: ['il partner non è visibile al pubblico', 'i pacchetti restano non autorizzati finché la Direzione non li autorizza con un accordo valido'],
          responsabilita: 'KeiPRO (al lancio la creazione è riservata a KeiPRO) · ' + PROV });
        if (!ok) return;
        F.registra(sessione, 'partner.crea', 'nuovo partner in Bozza', q);
        ultimoEsito = 'Partner creato in Bozza · registrato nel registro delle azioni · simulazione dei dati dimostrativi';
        nuovo = null; c.ridisegna();
      } }));
  };
  return h('section', { class: 'pannello', stile: 'padding:16px;display:flex;flex-direction:column;gap:12px', 'aria-label': 'Nuovo partner' },
    h('h2', { class: 'h-blk' }, 'Nuovo partner · passo 1 di 9: ricerca del soggetto giuridico'),
    h('div', { class: 'campo' }, h('label', { for: 'd1-cf' }, 'Codice fiscale o partita IVA'), campo),
    h('div', { stile: 'display:flex;gap:8px' }, h('button', { class: 'btn pieno', onClick: cerca }, 'Cerca'), h('button', { class: 'btn', onClick: () => { nuovo = null; c.ridisegna(); } }, 'Annulla')),
    risultato,
    h('p', { class: 'piccolo' }, 'Passi successivi (D1): marchio, sede, luogo di erogazione e responsabile del servizio · accordo e date di validità · invito al responsabile con autenticazione rafforzata · pacchetti autorizzati dalla Direzione · attivazione assistita.'));
}

/** D1 nella modalità reale: ricerca nel database, riuso del soggetto, creazione in Bozza con le regole del server. */
async function cercaReale(c, q, risultato) {
  let trovati;
  try { trovati = await c.F.cercaSoggetto(q); } catch (e) { risultato.append(esito('Ricerca non riuscita: ' + e.message)); return; }
  if (trovati.length) trovati.forEach(x => risultato.append(riga({ tipo: 'Soggetto giuridico esistente', titolo: x.denominazione,
    sotto: (x.partner_nome ? 'Già collegato a ' + x.partner_nome + ' (' + x.partner_stato + '). ' : '') + 'Creando un partner si riutilizza l’anagrafica: nessun duplicato, nessun trasferimento dei consensi.' })));
  else risultato.append(riga({ tipo: 'Nessun soggetto trovato', titolo: 'Si crea un nuovo soggetto giuridico', sotto: 'Il partner nasce in stato Bozza, non visibile al pubblico.' }));
  risultato.append(h('div', { class: 'colonna', stile: 'gap:8px' },
    campo('d1-nome', 'Nome del partner (come lo vedrà il pubblico)', { autocomplete: 'off' }),
    trovati.length ? null : campo('d1-den', 'Denominazione del soggetto giuridico', { autocomplete: 'off' }),
    h('button', { class: 'btn pieno', id: 'd1-crea', stile: 'align-self:flex-start', onClick: async () => {
      const nome = val('d1-nome'), den = trovati.length ? trovati[0].denominazione : val('d1-den');
      if (nome.length < 2 || den.length < 2) { ultimoEsito = 'Servono il nome del partner e la denominazione del soggetto'; c.ridisegna(); return; }
      const ok = await conferma({ titolo: 'Creare il partner in Bozza?', etichetta: 'Crea in Bozza', azione: 'creare il partner in stato Bozza' + (trovati.length ? ' riusando il soggetto esistente' : ' con un nuovo soggetto giuridico'),
        perimetro: nome + ' · nessuna struttura pubblicata', conseguenze: ['il partner non è visibile al pubblico', 'i pacchetti restano non autorizzati finché la Direzione non li autorizza con un accordo valido'], responsabilita: 'KeiPRO · ' + PROV });
      if (!ok) return;
      nuovo = null;
      await esegui(c, c.F.creaPartner({ nome, denominazione: den, codice: /^\d{11}$/.test(q.replace(/^IT/, '')) ? null : q, partitaIva: /^(IT)?\d{11}$/.test(q.replace(/\W/g, '')) ? q : null }), 'Partner creato in Bozza');
    } }, 'Crea in Bozza')));
}

/** Modalità reale · riepilogo: registrazione dell'accordo e autorizzazione dei pacchetti (tappe 1 e 2, solo Direzione per i pacchetti). */
function azioniRiepilogo(c, p) {
  const { sessione } = c;
  if (!['dir', 'adm'].includes(sessione.interno)) return null;
  const a = p.accordo;
  return h('section', { class: 'pannello', stile: 'padding:16px;display:flex;flex-direction:column;gap:10px', 'aria-label': 'Accordo e pacchetti' },
    h('h2', { class: 'h-blk' }, 'Registra o aggiorna l’accordo'),
    h('div', { class: 'griglia2' }, campo('acc-rif', 'Riferimento', { value: a.rif !== '—' ? a.rif : '' }),
      h('div', { class: 'campo' }, h('label', { for: 'acc-stato' }, 'Stato registrato'), h('select', { id: 'acc-stato' },
        ['bozza', 'inviato', 'firmato', 'in_vigore', 'in_scadenza', 'scaduto', 'risolto'].map(s => h('option', { value: s, selected: s === a.stato || null }, s.replace('_', ' '))))),
      campo('acc-dal', 'Valido dal', { type: 'date', value: a.dal || '' }), campo('acc-al', 'Valido fino al (vuoto = senza scadenza)', { type: 'date', value: a.al || '' })),
    h('button', { class: 'btn', id: 'acc-salva', stile: 'align-self:flex-start', onClick: () => {
      if (!val('acc-rif')) { ultimoEsito = 'Serve il riferimento dell’accordo'; c.ridisegna(); return; }
      esegui(c, c.F.registraAccordo(p.id, { rif: val('acc-rif'), stato: val('acc-stato'), dal: val('acc-dal'), al: val('acc-al') }), 'Accordo registrato');
    } }, 'Registra l’accordo'),
    sessione.interno === 'dir' ? h('div', { class: 'filtri' }, Object.entries({ hub: 'Hub', rental: 'Rental', eventi: 'Eventi' }).filter(([k]) => !(p.pacchettiDb[k] || {}).autorizzato)
      .map(([k, n]) => h('button', { class: 'btn', 'data-autorizza': k, onClick: async () => {
        const ok = await conferma({ titolo: 'Autorizzare il pacchetto ' + n + '?', etichetta: 'Autorizza', azione: 'autorizzare il pacchetto ' + n, perimetro: p.nome,
          conseguenze: ['il pacchetto si può attivare; nulla si apre al pubblico senza le tappe successive'], responsabilita: 'Direzione, con accordo in vigore' });
        if (ok) esegui(c, c.F.autorizzaPacchetto(p.id, k), 'Pacchetto ' + n + ' autorizzato');
      } }, 'Autorizza ' + n))) : null);
}

/** Modalità reale · tappe: completare o dichiarare non applicabile; le regole (blocchi, approvazioni umane, chi decide) le applica il server. */
function azioniTappa(c, p, t) {
  if (!['dir', 'adm'].includes(c.sessione.interno) || ['done', 'na'].includes(t.stato)) return null;
  const vai = async (st) => {
    const r = await conferma({ titolo: (st === 'completata' ? 'Completare' : 'Dichiarare non applicabile') + ' la tappa ' + t.n + '?', etichetta: st === 'completata' ? 'Completa' : 'Conferma',
      azione: st === 'completata' ? 'completare la tappa «' + t.nome + '»' : 'dichiarare non applicabile la tappa «' + t.nome + '»', perimetro: p.nome,
      conseguenze: [t.umana ? 'approvazione umana: resta registrato chi approva' : 'la verifica la fa il database prima di accettare'], responsabilita: t.chi,
      campoMotivo: st === 'non_applicabile' ? 'Perché non si applica' : undefined });
    if (r) esegui(c, c.F.aggiornaTappa(p.id, t.n, st, r.motivo), 'Tappa ' + t.n + ' aggiornata');
  };
  return h('span', { class: 'filtri' }, h('button', { class: 'btn', 'data-completa': t.n, onClick: () => vai('completata') }, 'Completa'),
    ![1, 2, 12].includes(t.n) ? h('button', { class: 'btn-testo', onClick: () => vai('non_applicabile') }, 'Non applicabile') : null);
}

/** Modalità reale · deleghe: KeiPRO propone, il responsabile del partner decide dal suo gestionale; la Direzione può revocare. */
function deleghReali(c, p) {
  const { sessione } = c;
  const puoProporre = ['dir', 'adm', 'ass'].includes(sessione.interno);
  const tra30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const perm = [['prenotazione', 'Prenotazioni'], ['calendario', 'Calendario'], ['catalogo', 'Catalogo'], ['dati_personali', 'Dati personali dei clienti']];
  return h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
    p.deleghe.length ? p.deleghe.map(d => h('div', { class: 'riga', 'data-delega': d.stato },
      h('div', { class: 'c' }, h('span', { class: 'tipo' }, d.tipo), h('span', { class: 'tt' }, d.nome),
        h('span', { class: 'st' }, 'Permessi: ' + d.perimetro), h('span', { class: 'nota' }, d.scadenza ? 'Scade il ' + dataIt(d.scadenza) : 'Senza scadenza')),
      stato(d.valida ? 'ok' : d.stato === 'proposta' ? 'dec' : 'neu', d.valida ? 'Attiva' : d.stato === 'proposta' ? 'Da approvare dal partner' : d.stato[0].toUpperCase() + d.stato.slice(1)),
      d.valida ? h('a', { class: 'btn pieno', href: '#/p/' + (d.circuito || (p.strutture[0] && p.strutture[0].id)) + '/oggi' }, 'Agisci con la delega') : null,
      sessione.interno === 'dir' && ['proposta', 'attiva'].includes(d.stato) ? h('button', { class: 'btn-testo', onClick: async () => {
        const r = await conferma({ titolo: 'Revocare la delega?', etichetta: 'Revoca', azione: 'revocare la delega «' + d.nome + '»', perimetro: p.nome, conseguenze: ['vale subito, anche nelle sessioni aperte'], responsabilita: 'Direzione', campoMotivo: 'Motivo' });
        if (r) esegui(c, c.F.revocaDelega(d.id, r.motivo), 'Delega revocata');
      } }, 'Revoca') : null)) : h('p', { class: 'testo2' }, 'Nessuna delega. KeiPRO non può agire per conto di questo partner.'),
    puoProporre ? h('section', { class: 'pannello', stile: 'padding:16px;display:flex;flex-direction:column;gap:10px', 'aria-label': 'Proponi una delega' },
      h('h2', { class: 'h-blk' }, 'Proponi una delega'),
      campo('del-nome', 'Nome', { placeholder: 'es. Attivazione assistita' }),
      h('div', { class: 'campo' }, h('label', { for: 'del-tipo' }, 'Tipo'), h('select', { id: 'del-tipo' }, [['per_conto', 'Per conto del partner'], ['assistenza_tecnica', 'Assistenza tecnica'], ['piattaforma', 'Piattaforma']].map(([v, n]) => h('option', { value: v }, n)))),
      h('fieldset', { class: 'campo' }, h('legend', null, 'Permessi'), perm.map(([v, n]) => h('label', { class: 'spunta' }, h('input', { type: 'checkbox', name: 'del-perm', value: v }), ' ' + n))),
      campo('del-scad', 'Scadenza (al massimo un anno)', { type: 'date', value: tra30 }),
      h('button', { class: 'btn pieno', id: 'del-proponi', stile: 'align-self:flex-start', onClick: () => {
        const permessi = [...document.querySelectorAll('input[name="del-perm"]:checked')].map(x => x.value);
        if (!val('del-nome') || !permessi.length) { ultimoEsito = 'Servono un nome e almeno un permesso'; c.ridisegna(); return; }
        esegui(c, c.F.proponiDelega(p.id, { nome: val('del-nome'), tipo: val('del-tipo'), permessi, scadenza: val('del-scad') + 'T23:59:00+01:00' }), 'Delega proposta: la decide il responsabile del partner');
      } }, 'Proponi al partner')) : null,
    h('p', { class: 'piccolo' }, 'Mai delegabili: cambio del Titolare e attribuzione dei ruoli; accettazione di condizioni; limiti operativi e di sicurezza; apertura e chiusura della pista; variazioni dei prezzi.'));
}

/** Modalità reale · sospensioni D3: chi decide lo stabilisce il server; nessuna riapre da sola. */
function sospensioniReali(c, p) {
  const { sessione } = c;
  const ST = { programmata: ['dec', 'Programmata'], attiva: ['warn', 'Attiva'], in_verifica: ['warn', 'Fine prevista passata · da verificare'], ripristinata: ['ok', 'Ripristinata'] };
  const tipi = [['operativa', 'Operativa · prenotazioni online sospese', 'responsabile del partner o KeiPRO con delega «calendario»'],
    ['sicurezza', 'Di sicurezza', 'Direzione o Amministratore'], ['amministrativa', 'Amministrativa', 'solo la Direzione']];
  return h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
    h('p', { class: 'testo2' }, 'Tre misure distinte: le prenotazioni online sospese non significano struttura chiusa. Una sospensione non si riapre mai in automatico alla scadenza.'),
    p.sospensioni.map(s => riga({ tipo: 'Sospensione ' + s.tipo, titolo: s.motivo, sotto: 'Perimetro: ' + s.perimetro + (s.riferimento ? ' ' + s.riferimento : '') + ' · dal ' + new Date(s.dal).toLocaleString('it-IT') + (s.verifica ? ' · verifica: ' + s.verifica : ''),
      st: (ST[s.stato] || ST.attiva)[0], stParola: (ST[s.stato] || ST.attiva)[1], attr: { 'data-sospensione': s.stato },
      azione: s.stato !== 'ripristinata' ? 'Ripristina con verifica' : null, onAzione: async () => {
        const r = await conferma({ titolo: 'Ripristinare?', etichetta: 'Ripristina', azione: 'ripristinare dopo aver verificato le condizioni', perimetro: p.nome, conseguenze: ['le prenotazioni online riprendono nel perimetro'], responsabilita: 'chi può decidere questo tipo di sospensione', campoMotivo: 'Verifica svolta' });
        if (r) esegui(c, c.F.ripristinaSospensione(s.id, r.motivo), 'Sospensione ripristinata');
      } })),
    ['dir', 'adm', 'ass'].includes(sessione.interno) ? tipi.map(([tipo, titolo, chi]) => riga({ tipo: 'D3', titolo, sotto: 'Decide: ' + chi + '. Gli impegni esistenti restano gestibili.',
      azione: 'Sospendi con motivo', onAzione: async () => {
        const r = await conferma({ titolo: 'Sospensione ' + tipo + ' di ' + p.nome + '?', etichetta: 'Sospendi', azione: 'sospendere (' + titolo.toLowerCase() + ')', perimetro: p.nome + ' · intero partner',
          conseguenze: ['vale subito', tipo === 'amministrativa' ? 'la pagina pubblica sparisce e il partner può solo leggere' : 'le nuove prenotazioni online si fermano; la pagina resta', 'non si riapre da sola'],
          responsabilita: chi, campoMotivo: 'Motivo' });
        if (r) esegui(c, c.F.sospendi(p.id, { tipo, motivo: r.motivo }), 'Sospensione applicata');
      } })) : null);
}

function schedaPartner(c, p) {
  const { sessione, F } = c;
  const vista = vistaAdmin(sessione, 'partner');
  const piena = vista === 'completa';
  const deleghe = F.deleghePartner(p.id);
  const tabs = [['riep', 'Riepilogo'], ['att', 'Attivazione'], ['del', 'Deleghe'], ['sosp', 'Sospensioni']];
  const agisci = async (opz, azione, done) => {
    const r = await conferma(opz);
    if (!r) return;
    F.registra(sessione, azione, p.nome, r.motivo || '');
    ultimoEsito = done + ' · registrata nel registro delle azioni · simulazione dei dati dimostrativi';
    c.ridisegna();
  };
  let corpo;
  if (scheda === 'riep') {
    const pers = vedeDatiPersonaliAdmin(sessione);
    corpo = h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      h('div', { class: 'griglia2' },
        h('section', { class: 'pannello', stile: 'padding:16px;display:flex;flex-direction:column;gap:8px' },
          h('h2', { class: 'h-blk' }, 'Soggetti giuridici'), h('p', { class: 'piccolo' }, 'Più soggetti possono operare nella stessa struttura (D1).'),
          p.soggetti.map(s => h('div', null, h('b', { stile: 'font-weight:600' }, s.denominazione), h('br'),
            h('span', { class: 'piccolo' }, 'Codice fiscale: ' + (pers ? valore(s.codiceFiscale) : 'nascosto per il tuo ruolo') + ' · ' + s.tipo)))),
        h('section', { class: 'pannello', stile: 'padding:16px;display:flex;flex-direction:column;gap:8px' },
          h('h2', { class: 'h-blk' }, 'Struttura e accordo'),
          p.strutture.map(s => h('div', null, h('b', { stile: 'font-weight:600' }, s.nome), h('br'), h('span', { class: 'piccolo' }, s.luogo))),
          h('div', null, h('span', { class: 'piccolo' }, 'Accordo ' + p.accordo.rif + ' · stato registrato: ' + (p.accordo.registrato ? 'sì' : 'no')), h('br'),
            h('span', { stile: p.accordo.tipo === 'ok' ? '' : 'color:var(--warn);font-weight:600' }, 'Validità effettiva: ' + p.accordo.validita)))),
      h('section', { class: 'sez' }, h('h2', { class: 'h-blk' }, 'Pacchetti: autorizzazione e attivazione'),
        tabella([{ t: 'Pacchetto', v: r => h('span', { class: 'pacco ' + r[1] }, r[0]) }, { t: 'Stato', v: r => PACCHI[r[1]] },
          { t: 'Chi decide', v: r => r[1] === 'no' ? 'Direzione, con accordo valido' : '—' }], Object.entries(p.pacchetti))),
      reale(c) ? azioniRiepilogo(c, p) : null);
  } else if (scheda === 'att') {
    if (reale(c) ? p.vita === 'eser' : p.vita !== 'att') corpo = h('div', { class: 'vuoto' }, h('span', { class: 'ok' }, icona(ICONE.spunta, 14, { spessore: '2.8' })), h('span', null, h('b', null, 'Attivazione completata'), h('span', { class: 'piccolo' }, 'In esercizio dal ' + dataIt(p.dal) + '. Le dodici tappe sono chiuse.')));
    else {
      const T = F.tappe(sessione, p.id);
      corpo = h('div', { stile: 'display:flex;flex-direction:column;gap:12px' },
        h('div', { class: 'barra-tappe', 'aria-label': 'Avanzamento delle dodici tappe (solo informativo)' },
          T.map(t => h('i', { title: t.n + '. ' + t.nome + ' · ' + ST_TAPPA[t.stato][1], stile: 'background:' + ({ done: 'var(--ink)', run: 'var(--dec)', na: 'var(--line2)' }[t.stato] || 'transparent') + ';' + (['todo', 'block'].includes(t.stato) ? 'border:1.5px dashed var(--line2)' : '') }))),
        h('p', { class: 'piccolo' }, 'La percentuale di completamento è solo informativa: non sostituisce le verifiche. Approvazione umana obbligatoria per le tappe 1, 2, 8, 10 e 12.'),
        h('div', { class: 'tappe' }, T.map(t => h('div', { class: 'tappa', 'data-tappa': t.n },
          h('span', { class: 'n' }, String(t.n)),
          h('span', null, h('b', { stile: 'font-weight:600' }, t.nome), t.umana ? h('span', { class: 'piccolo' }, ' · approvazione umana') : null, h('br'), h('span', { class: 'piccolo' }, t.condizione)),
          h('span', { class: 'piccolo chi-t' }, t.chi),
          h('span', { class: 'piccolo blocca' }, 'Blocca: ' + t.blocca),
          stato(ST_TAPPA[t.stato][0], ST_TAPPA[t.stato][1]),
          t.perche ? h('span', { class: 'perche' }, t.perche) : null,
          reale(c) ? azioniTappa(c, p, t) : null))),
        piena && !reale(c) && puoAdmin(sessione, 'comunicazioni.fase') ? h('div', null, h('button', { class: 'btn pieno', onClick: () => agisci({
          titolo: 'Autorizzare il passaggio alla fase 1?', etichetta: 'Autorizza la fase 1', azione: 'autorizzare il passaggio alla fase 1 delle comunicazioni di servizio',
          perimetro: p.nome + ' · solo comunicazioni di servizio, verifiche della tappa 7 superate',
          conseguenze: ['partono le comunicazioni di servizio previste dalla fase 1', 'restano validi interruttori, consensi e fascia di silenzio; nessuna comunicazione commerciale'],
          responsabilita: 'Direzione · ' + PROV, provvisorio: 'nomi e contenuto delle fasi 0–4 ancora da fissare' }, 'comunicazioni.fase', 'Passaggio alla fase 1 autorizzato') }, 'Autorizza il passaggio alla fase 1')) : null);
    }
  } else if (scheda === 'del' && reale(c)) {
    corpo = deleghReali(c, p);
  } else if (scheda === 'sosp' && reale(c)) {
    corpo = sospensioniReali(c, p);
  } else if (scheda === 'del') {
    corpo = h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
      deleghe.length ? deleghe.map(d => {
        const valida = d.stato === 'attiva' && (!d.scadenza || d.scadenza >= sessione.oggi);
        return h('div', { class: 'riga' },
          h('div', { class: 'c' }, h('span', { class: 'tipo' }, d.tipo), h('span', { class: 'tt' }, d.nome),
            h('span', { class: 'st' }, d.perimetro + ' · concessa da ' + d.concessaDa), h('span', { class: 'nota' }, d.scadenza ? 'Scade il ' + dataIt(d.scadenza) : 'Fino al termine dell’attivazione')),
          stato(valida ? 'ok' : 'warn', valida ? 'Attiva' : 'Non valida'),
          valida && ['dir', 'adm', 'ass'].includes(sessione.interno) ? h('button', { class: 'btn pieno', onClick: () => { F.registra(sessione, 'delega.inizio', p.nome, d.nome); c.avviaDelega(d); } }, 'Agisci con la delega') : null);
      }) : h('p', { class: 'testo2' }, 'Nessuna delega. KeiPRO non può agire per conto di questo partner.'),
      h('p', { class: 'piccolo' }, 'Mai delegabili: cambio del Titolare e attribuzione dei ruoli; accettazione di condizioni; conferma dei limiti operativi e di sicurezza; variazioni economiche oltre i limiti; cancellazioni ed esportazioni massive. Scadenza e revoca non cancellano lo storico.'));
  } else {
    corpo = h('div', { stile: 'display:flex;flex-direction:column;gap:8px' },
      h('p', { class: 'testo2' }, 'Tre misure distinte: le prenotazioni online sospese non significano struttura chiusa. Una sospensione non si riapre mai in automatico alla scadenza.'),
      riga({ tipo: 'D3 · Sospensione operativa', titolo: 'Prenotazioni online sospese', sotto: 'Decide il responsabile del partner oppure KeiPRO con delega valida. Impegni esistenti gestibili, indirizzo pubblico stabile.',
        st: p.vita === 'sosp' ? 'warn' : null, stParola: p.vita === 'sosp' ? 'Sospesa dal ' + dataIt(p.dal) : null,
        azione: piena && puoAdmin(sessione, 'partner.proponi_sospensione') && p.vita !== 'sosp' ? 'Proponi una sospensione' : null,
        onAzione: () => agisci({ titolo: 'Proporre una sospensione di ' + p.nome + '?', etichetta: 'Invia la proposta', azione: 'proporre una sospensione operativa',
          perimetro: p.nome + ' · partner, struttura, pacchetto o servizio', conseguenze: ['nessun effetto finché la sospensione non è decisa', 'quando decisa, gli impegni esistenti restano gestibili'], responsabilita: 'decide il responsabile del partner o KeiPRO con delega valida' }, 'partner.proponi_sospensione', 'Proposta di sospensione inviata') }),
      riga({ tipo: 'Sospensione amministrativa', titolo: 'Ragioni amministrative o contrattuali', sotto: 'Decide la Direzione. Gli impegni esistenti non si cancellano.',
        azione: piena && puoAdmin(sessione, 'partner.sospensione_amministrativa') ? 'Proponi alla Direzione' : null,
        onAzione: () => agisci({ titolo: 'Proporre una sospensione amministrativa?', etichetta: 'Invia alla Direzione', azione: 'proporre una sospensione amministrativa', perimetro: p.nome + ' · intero partner', conseguenze: ['nessun effetto finché la Direzione non decide'], responsabilita: 'decide la Direzione' }, 'partner.sospensione_amministrativa', 'Proposta di sospensione amministrativa') }),
      riga({ tipo: 'Sospensione di sicurezza', titolo: 'Rischio di sicurezza', sotto: 'Applicazione immediata dell’Amministratore, sempre rivista singolarmente dalla Direzione.',
        azione: piena && puoAdmin(sessione, 'partner.sospensione_sicurezza') ? 'Applica con motivo' : null,
        onAzione: () => agisci({ titolo: 'Applicare una sospensione di sicurezza?', etichetta: 'Applica e manda in revisione', azione: 'sospendere subito per un rischio di sicurezza', perimetro: p.nome + ' · perimetro indicato con il motivo',
          conseguenze: ['si applica subito nel perimetro indicato', 'la Direzione la rivede sempre, singolarmente: mai approvata in blocco'], responsabilita: 'Amministratore, con revisione della Direzione · ' + PROV, campoMotivo: 'Motivo della sospensione' }, 'partner.sospensione_sicurezza', 'Sospensione di sicurezza applicata e inviata in revisione') }));
  }
  return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
    h('a', { class: 'btn-testo', href: '#/admin/partner', stile: 'align-self:flex-start' }, '← Tutti i partner'),
    h('div', { stile: 'display:flex;gap:12px;align-items:center;flex-wrap:wrap' }, h('h1', { class: 'h-pag' }, p.nome), vita(p), pacchi(p)),
    sessione.interno === 'ass' ? notaRuolo('Assistenza ·', 'Scheda in sola lettura, senza dati personali. Le azioni per conto del partner richiedono una delega valida.') : null,
    ultimoEsito ? esito(ultimoEsito) : null,
    schedeTab(tabs, scheda, (id) => { scheda = id; ultimoEsito = ''; c.ridisegna(); }),
    corpo);
}

export default {
  id: 'partner', titolo: 'Partner', icona: ICONE.partner, decisioni: '4, 5, 6',
  render(c) {
    if (c.id !== ultimoId) { scheda = 'riep'; ultimoEsito = ''; ultimoId = c.id; }
    if (!c.id) { return elenco(c); }
    const p = c.F.partnerElenco(c.sessione).find(x => x.id === c.id);
    if (!p) return accessoNegato('Partner non trovato', 'Il partner non esiste oppure non rientra nel tuo perimetro.');
    if (c.sessione.interno === 'tec') return elenco(c);
    return schedaPartner(c, p);
  },
};
