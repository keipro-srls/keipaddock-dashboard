// + Nuova · modulo rapido di inserimento (direttive 0.2 n. 3 e 4; decisione 6 del gestionale).
// Ordine: data → tipologia di mezzo → servizio → piloti → turni → orario (menu a discesa coerente con il motore).
// La capacità non si supera mai; un gruppo non si conferma mai solo in parte; l'inserimento anonimo alla cassa resta.
import { h, ICONE, conferma } from '../../core/ui.js';
import { puoPartner } from '../../core/permessi.js';
import * as M from '../../core/motore.js';
import { linguaDaPrefisso } from '../../core/lingua.js';
import { testata, nessunDato, agisci, vista, setEsito } from './_voce.js';

const PREFISSI = [['+39', 'Italia +39'], ['+44', 'Regno Unito +44'], ['+49', 'Germania +49'], ['+33', 'Francia +33'], ['+34', 'Spagna +34'], ['+41', 'Svizzera +41'], ['+43', 'Austria +43'], ['+31', 'Paesi Bassi +31'], ['+1', 'Stati Uniti e Canada +1']];
const OCCASIONI = ['Compleanno', 'Evento aziendale', 'Addio al celibato o nubilato', 'Anniversario', 'Gita scolastica', 'Primo turno in assoluto'];
const bozze = {};
let progressivo = 0;

function nuovaBozza(sede, oggi) {
  const p = sede.cfg.prenotazioni;
  const tip = sede.tipologie.find(t => t.id === p.tipologia) ? p.tipologia : sede.tipologie[0].id;
  return { stato: 'Confermata', data: oggi, tipologia: tip, servizio: null, piloti: p.piloti, turni: p.turni, ora: '', oraManuale: false, provenienza: p.provenienza, dichiarata: '', anonimo: !!(sede.cfg.tracciamenti.provenienze.find(x => x.id === p.provenienza) || {}).riserva && p.provenienza === 'cassa',
    clienteId: null, cerca: '', nome: '', prefisso: '+39', telefono: '', email: '', noteCliente: '', note: '', tag: [], occasione: '', com: { whatsapp: true, email: false, lingua: 'auto' } };
}

/** Dalla giornata: un tocco su un orario libero apre il modulo con giorno e ora già scelti. */
export function iniziaDa(sede, oggi, data, ora) {
  if (!sede.tipologie.length) return;
  Object.assign(bozze[sede.id] || (bozze[sede.id] = nuovaBozza(sede, oggi)), { data, ora, oraManuale: true });
}

export default {
  id: 'nuova', titolo: 'Nuova', icona: ICONE.nuova,
  render(c) {
    const d = c.dati;
    if (!d || !d.sede) return h('div', null, testata(c, 'nuova', 'Nuova prenotazione'), nessunDato(c));
    if (!puoPartner(c.ctx, 'prenotazione.nuova')) return h('div', null, testata(c, 'nuova', 'Nuova prenotazione'), h('p', { class: 'testo2' }, 'Inserimento non disponibile con questa delega.'));
    // BASE-SEDE-01: pista appena aperta, ancora senza kart né turni
    if (!d.sede.tipologie.length || !d.sede.servizi.length) return h('div', null, testata(c, 'nuova', 'Nuova prenotazione'),
      h('p', { class: 'testo2', 'data-senza-listino': '' }, 'Prima di prenotare servono kart e turni: aggiungili in Mezzi e prezzi.'),
      h('a', { class: 'btn pieno', href: '#/p/' + c.pid + '/mezzi/nuovo' }, 'Aggiungi il primo kart'));
    const sede = d.sede, oggi = c.F.oggi(), cfg = sede.cfg.prenotazioni;
    const b = bozze[sede.id] || (bozze[sede.id] = nuovaBozza(sede, oggi));
    const agg = () => c.ridisegna();
    const set = (k, v) => { b[k] = v; agg(); };

    // ---- catalogo della sede: tipologie e servizi prenotabili
    const servTip = sede.servizi.filter(s => s.tipologia === b.tipologia && s.stato === 'Pubblicato');
    if (!servTip.find(s => s.id === b.servizio)) b.servizio = servTip[0] ? servTip[0].id : null;
    const sv = M.servizio(sede, b.servizio);
    const turniPossibili = sv ? [...new Set(sv.varianti.map(v => v.turni))] : [1];
    if (!turniPossibili.includes(b.turni)) b.turni = turniPossibili[0];
    const variante = sv ? sv.varianti.find(v => v.turni === b.turni) : null;

    // ---- orari dal motore
    const q = { data: b.data, servizio: b.servizio, piloti: b.piloti, turni: b.turni, canale: b.provenienza, dopo: b.data === oggi ? c.F.ora() : null };
    const ora = sv ? M.orari(sede, q) : [];
    if (b.ora && !ora.find(o => o.ora === b.ora)) b.ora = '';
    if (!b.ora && !b.oraManuale && cfg.orarioPreselezionato === 'prossimo') { const p = ora.find(o => o.ok); if (p) b.ora = p.ora; }
    const verifica = sv && b.ora ? M.verifica(sede, { ...q, ora: b.ora }) : null;

    // ---- cliente
    const clienteSel = sede.clienti.find(x => x.id === b.clienteId);
    const trovati = b.cerca.trim().length >= 2 && !d.mascherato ? sede.clienti.filter(x => (x.nome + ' ' + x.telefono + ' ' + x.email).toLowerCase().includes(b.cerca.trim().toLowerCase())).slice(0, 5) : [];
    const storico = clienteSel ? sede.prenotazioni.filter(x => x.cliente === clienteSel.id) : [];
    const mancate = storico.filter(x => x.stato === 'Mancata presentazione').length;
    const visite = storico.filter(x => x.stato === 'Completata').length;
    const manuale = (sede.cfg.tracciamenti.provenienze.find(p => p.id === b.provenienza) || {}).riserva;
    const datiCliente = (b.anonimo && b.provenienza === 'cassa') || clienteSel || (b.nome.trim() && (b.telefono.trim() || b.email.trim()));
    const ok = !!(sv && b.ora && verifica && verifica.ok && datiCliente);
    const lingua = b.com.lingua === 'auto' ? linguaDaPrefisso(clienteSel ? clienteSel.prefisso : b.prefisso) : b.com.lingua;
    const totale = variante && variante.prezzo ? (variante.prezzo.modo === 'importo' ? M.prezzoTesto({ modo: 'importo', euro: variante.prezzo.euro * b.piloti }) : M.prezzoTesto(variante.prezzo)) : 'Prezzo mancante';

    const chip = (attivo, testo, onClick, dis) => h('button', { type: 'button', class: 'filtro', 'aria-pressed': attivo ? 'true' : 'false', 'aria-disabled': dis ? 'true' : null, onClick: () => { if (!dis) onClick(); } }, testo);
    const campo = (id, et, input, nota) => h('div', { class: 'campo' }, h('label', { for: id }, et), input, nota ? h('span', { class: 'piccolo' }, nota) : null);
    const giorni = [[oggi, 'Oggi'], [M.piuGiorni(oggi, 1), 'Domani'], [M.piuGiorni(oggi, 2), M.dataLunga(M.piuGiorni(oggi, 2)).split(' ').slice(0, 2).join(' ')], [M.piuGiorni(oggi, 3), M.dataLunga(M.piuGiorni(oggi, 3)).split(' ').slice(0, 2).join(' ')]];

    const conferma_ = async () => {
      if (!ok) return;
      const r = await conferma({ titolo: b.stato === 'Confermata' ? 'Confermare la prenotazione?' : 'Registrare la richiesta in attesa?', etichetta: b.stato === 'Confermata' ? 'Conferma' : 'Registra in attesa',
        azione: b.stato === 'Confermata' ? 'registrare e confermare la prenotazione' : 'registrare la richiesta con il blocco temporaneo dei posti',
        perimetro: c.F.nomePartner(c.pid) + ' · ' + sede.nome + ' · ' + sv.nome + ' · ' + M.dataBreve(b.data) + ' ' + b.ora + ' · ' + b.piloti + (b.piloti === 1 ? ' pilota' : ' piloti') + ' · ' + b.turni + (b.turni === 1 ? ' turno' : ' turni'),
        conseguenze: ['i posti si sottraggono dalla disponibilità di tutti i canali', 'il prezzo resta quello del listino in vigore, congelato alla conferma', 'nessun messaggio reale: invii predisposti, disattivati nella versione dimostrativa'], responsabilita: c.ctx.tipo === 'delega' ? 'KeiPRO per conto del partner, con delega valida' : 'personale del circuito' });
      if (!r) return;
      let creata = null;
      c.F.scriviSede(c.pid, s => {
        // il server verifica di nuovo al momento della scrittura: prevale la prima operazione valida
        if (!M.verifica(s, { ...q, ora: b.ora }).ok) return;
        let cid = b.anonimo ? null : b.clienteId;
        if (!b.anonimo && !cid) { cid = s.id + '-cn' + (++progressivo); s.clienti.push({ id: cid, nome: b.nome.trim(), prefisso: b.prefisso, telefono: b.telefono.trim(), email: b.email.trim(), lingua, note: b.noteCliente, marcatori: [], consensi: { servizio: true, commerciali: false }, tag: [] }); }
        creata = { id: s.id + '-n' + (++progressivo), data: b.data, ora: b.ora, servizio: sv.id, tipologia: sv.tipologia, risorsa: sv.risorsa, piloti: b.piloti, turni: b.turni, stato: b.stato, blocco: b.stato === 'In attesa' ? true : undefined,
          priorita: b.stato === 'In attesa' ? 'P3' : undefined, cliente: cid, aMano: true, provenienza: { tecnica: b.provenienza, dichiarata: b.dichiarata || null }, prezzo: variante.prezzo, creata: oggi,
          note: b.note, tag: b.tag.slice(), occasione: b.occasione || null, comunicazione: { esito: 'non inviata (dimostrativo)', lingua, canali: Object.keys(b.com).filter(k => b.com[k] === true) } };
        s.prenotazioni.push(creata);
      });
      if (!creata) { setEsito('nuova', 'Posti non più disponibili: un’altra operazione valida è arrivata prima. Scegli un altro orario.'); c.ridisegna(); return; }
      agisci(c, 'prenotazioni', 'prenotazione.nuova', sv.nome + ' · ' + M.dataBreve(b.data) + ' ' + b.ora, b.stato === 'Confermata' ? 'Prenotazione confermata' : 'Richiesta registrata in attesa');
      vista(c).data = b.data;
      bozze[sede.id] = nuovaBozza(sede, oggi); bozze[sede.id].data = b.data; bozze[sede.id].tipologia = b.tipologia;
      c.vai('#/p/' + c.pid + '/prenotazioni/giornata');
    };

    const form = h('div', { class: 'nuova-form' },
      // 1 · quando e cosa
      h('div', { class: 'blocco-form' },
        h('div', { class: 'campo' }, h('label', null, 'Data'), h('div', { class: 'filtri' }, giorni.map(([v, t]) => chip(b.data === v, t, () => { b.data = v; b.ora = ''; b.oraManuale = false; agg(); })),
          h('label', { class: 'vh', for: 'n-data' }, 'Calendario completo'), h('input', { id: 'n-data', type: 'date', class: 'data-in', value: b.data, min: oggi, onChange: e => { if (e.target.value) { b.data = e.target.value; b.ora = ''; b.oraManuale = false; agg(); } } }))),
        h('div', { class: 'campo' }, h('label', null, 'Tipologia mezzo'), h('div', { class: 'filtri', role: 'group', 'aria-label': 'Tipologia mezzo' },
          sede.tipologie.filter(t => sede.servizi.some(s => s.tipologia === t.id && s.stato === 'Pubblicato')).map(t => chip(b.tipologia === t.id, t.nome + (t.propri ? '' : ' · ' + M.flotta(sede, t.id)), () => { b.tipologia = t.id; b.servizio = null; b.ora = ''; b.oraManuale = false; agg(); })))),
        h('div', { class: 'griglia2' },
          campo('n-sv', 'Servizio', h('select', { id: 'n-sv', onChange: e => { b.servizio = e.target.value; b.ora = ''; b.oraManuale = false; agg(); } },
            servTip.map(s => h('option', { value: s.id, selected: s.id === b.servizio ? true : null }, s.nome))), sv ? 'Durata ' + sv.durata + ' min · intervallo tecnico ' + sv.intervallo + ' min · ' + M.risorsa(sede, sv.risorsa).nome : 'Nessun servizio pubblicato per questa tipologia'),
          campo('n-stato', 'Stato prenotazione', h('select', { id: 'n-stato', onChange: e => set('stato', e.target.value) },
            [['Confermata', 'Confermata'], ['In attesa', 'In attesa (blocco temporaneo dei posti)']].map(([v, t]) => h('option', { value: v, selected: b.stato === v ? true : null }, t))))),
        h('div', { class: 'campo' }, h('label', { for: 'n-part' }, 'Numero piloti'), h('div', { class: 'filtri' },
          [1, 2, 3, 4, 5, 6, 8, 10].map(n => chip(b.piloti === n, String(n), () => { b.piloti = n; agg(); })),
          h('input', { id: 'n-part', class: 'num-in', type: 'number', min: '1', max: '60', value: String(b.piloti), inputmode: 'numeric', 'aria-label': 'Quantità personalizzata', onChange: e => { b.piloti = Math.max(1, Math.min(60, Number(e.target.value) || 1)); agg(); } }))),
        h('div', { class: 'campo' }, h('label', null, 'Numero turni'), h('div', { class: 'filtri', role: 'group', 'aria-label': 'Numero turni' },
          turniPossibili.map(n => { const vv = sv ? sv.varianti.find(x => x.turni === n) : null; if (!vv) return h('span', { class: 'testo2' }, 'Prima pubblica un turno in Mezzi e prezzi'); return chip(b.turni === n, n + (n === 1 ? ' turno' : ' turni') + ' · ' + (M.prezzoTesto(vv.prezzo) || 'Prezzo mancante'), () => { b.turni = n; agg(); }); }))),
        h('div', { class: 'griglia2' },
          campo('n-ora', 'Orario', h('select', { id: 'n-ora', onChange: e => { b.ora = e.target.value; b.oraManuale = true; agg(); } },
            h('option', { value: '', selected: !b.ora ? true : null }, ora.length ? 'Scegli l’orario' : 'Nessun orario: sede chiusa'),
            ora.map(o => h('option', { value: o.ora, selected: o.ora === b.ora ? true : null, disabled: o.ok ? null : true }, o.ora + ' · ' + (o.ok ? o.liberi + ' liberi' : o.motivo.split(' · ')[0])))),
            'Gli orari seguono servizio, mezzo, piloti, turni, durata, capacità, calendario e compatibilità.'),
          campo('n-prov', 'Provenienza', h('select', { id: 'n-prov', onChange: e => { b.provenienza = e.target.value; if (e.target.value !== 'cassa') b.anonimo = false; if (!(sede.cfg.tracciamenti.provenienze.find(p => p.id === e.target.value) || {}).riserva) b.dichiarata = ''; agg(); } },
            sede.cfg.tracciamenti.provenienze.filter(p => p.manuale !== false).map(p => h('option', { value: p.id, selected: p.id === b.provenienza ? true : null }, p.nome + (p.gruppo === 'keipro' ? ' · canale KeiPRO' : '')))),
            manuale ? 'Inserimento manuale: può usare la riserva per la cassa.' : 'Canale online: la riserva per la cassa resta esclusa.')),
        manuale ? campo('n-dich', 'Provenienza dichiarata dal cliente (facoltativa)', h('select', { id: 'n-dich', onChange: e => set('dichiarata', e.target.value) },
          [['', 'Nessuna']].concat(sede.cfg.tracciamenti.provenienze.filter(p => p.gruppo === 'keipro' && p.manuale !== false).map(p => [p.id, p.nome])).map(([v, t]) => h('option', { value: v, selected: v === b.dichiarata ? true : null }, t))),
          'Il dichiarato non si attribuisce da solo a KeiPRO: resta «da verificare».') : null,
        verifica && !verifica.ok ? h('p', { role: 'alert', class: 'avviso' }, verifica.motivo + '. Un gruppo non si conferma mai solo in parte: scegli un altro orario o proponi alternative.') : null),
      // 2 · cliente
      h('div', { class: 'blocco-form' },
        h('div', { class: 'sez-tit' }, h('h2', { class: 'h-blk' }, 'Cliente'),
          b.provenienza === 'cassa' ? h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: b.anonimo ? true : null, onChange: e => set('anonimo', e.target.checked) }), 'Cliente anonimo alla cassa') : null),
        b.anonimo ? h('p', { class: 'piccolo' }, 'Nessun dato personale: il turno vale per chi si presenta alla cassa.') : [
          d.mascherato ? h('p', { class: 'piccolo' }, 'Con questa delega i dati dei clienti esistenti non sono visibili: inserisci solo ciò che il cliente comunica ora.') :
            h('div', { class: 'campo' }, h('label', { for: 'n-cerca' }, 'Ricerca cliente esistente'), h('input', { id: 'n-cerca', type: 'search', value: b.cerca, placeholder: 'Nome, telefono o email', onInput: e => { b.cerca = e.target.value; } , onChange: e => { b.cerca = e.target.value; agg(); } }),
              trovati.length ? h('div', { class: 'suggerimenti' }, trovati.map(x => h('button', { type: 'button', class: 'riga', onClick: () => { b.clienteId = x.id; b.cerca = ''; b.com.lingua = 'auto'; agg(); } },
                h('span', { class: 'c' }, h('span', { class: 'tt' }, x.nome), h('span', { class: 'st' }, x.prefisso + ' ' + x.telefono + ' · ' + x.email))))) : null),
          clienteSel ? h('div', { class: 'riga cliente-sel' }, h('div', { class: 'c' }, h('span', { class: 'tipo' }, 'Cliente esistente'), h('span', { class: 'tt' }, clienteSel.nome),
            h('span', { class: 'st' }, clienteSel.prefisso + ' ' + clienteSel.telefono + ' · ' + clienteSel.email + ' · ' + visite + (visite === 1 ? ' visita' : ' visite')),
            mancate >= 2 ? h('span', { class: 'nota avviso' }, 'Regola clienti no-show: ' + mancate + ' mancate presentazioni · ' + sede.cfg.prenotazioni.regole.noshow + '. Nessun provvedimento automatico.') : null,
            clienteSel.marcatori.includes('VIP') ? h('span', { class: 'nota' }, 'Cliente VIP · ' + sede.cfg.prenotazioni.regole.vip) : null),
            h('button', { type: 'button', class: 'btn', onClick: () => set('clienteId', null) }, 'Cambia')) :
            [h('div', { class: 'griglia2' },
              campo('n-nome', 'Nome e cognome', h('input', { id: 'n-nome', autocomplete: 'off', value: b.nome, onChange: e => set('nome', e.target.value) })),
              h('div', { class: 'campo' }, h('label', { for: 'n-tel' }, 'Telefono'), h('div', { class: 'tel' },
                h('select', { id: 'n-pref', 'aria-label': 'Prefisso internazionale', onChange: e => set('prefisso', e.target.value) }, PREFISSI.map(([v, t]) => h('option', { value: v, selected: v === b.prefisso ? true : null }, t))),
                h('input', { id: 'n-tel', type: 'tel', inputmode: 'tel', autocomplete: 'off', value: b.telefono, onChange: e => set('telefono', e.target.value) })))),
            cfg.campi.email ? campo('n-mail', 'Email', h('input', { id: 'n-mail', type: 'email', autocomplete: 'off', value: b.email, onChange: e => set('email', e.target.value) })) : null,
            !datiCliente ? h('p', { class: 'piccolo' }, 'Per un cliente identificato servono il nome e un recapito. Alla cassa puoi scegliere «Cliente anonimo».') : null]],
        h('details', { class: 'dettagli' }, h('summary', null, 'Note, marcatori e occasioni'),
          cfg.campi.noteCliente && !b.anonimo ? campo('n-notecl', 'Note sul cliente', h('textarea', { id: 'n-notecl', onChange: e => set('noteCliente', e.target.value) }, b.noteCliente)) : null,
          cfg.campi.notePrenotazione ? campo('n-note', 'Note sulla prenotazione', h('textarea', { id: 'n-note', onChange: e => set('note', e.target.value) }, b.note)) : null,
          cfg.campi.tag ? h('div', { class: 'campo' }, h('label', null, 'Marcatori e tag'), h('div', { class: 'filtri' }, cfg.marcatori.concat(cfg.tag).map(t => chip(b.tag.includes(t), t, () => { b.tag = b.tag.includes(t) ? b.tag.filter(x => x !== t) : b.tag.concat(t); agg(); })))) : null,
          cfg.campi.occasione ? campo('n-occ', 'Occasione speciale', h('select', { id: 'n-occ', onChange: e => set('occasione', e.target.value) }, [['', 'Nessuna']].concat(OCCASIONI.map(o => [o, o])).map(([v, t]) => h('option', { value: v, selected: v === b.occasione ? true : null }, t)))) : null),
        h('details', { class: 'dettagli' }, h('summary', null, 'Comunicazioni · ' + (lingua === 'en' ? 'in inglese' : 'in italiano')),
          h('div', { class: 'filtri' },
            h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: b.com.whatsapp ? true : null, onChange: e => { b.com.whatsapp = e.target.checked; agg(); } }), 'Conferma e promemoria via WhatsApp'),
            h('label', { class: 'spunta' }, h('input', { type: 'checkbox', checked: b.com.email ? true : null, onChange: e => { b.com.email = e.target.checked; agg(); } }), 'via email'),
            h('label', { class: 'spunta disab' }, h('input', { type: 'checkbox', disabled: true }), 'SMS · non previsto al lancio')),
          campo('n-ling', 'Lingua del cliente', h('select', { id: 'n-ling', onChange: e => { b.com.lingua = e.target.value; agg(); } },
            [['auto', 'Automatica dal prefisso (' + (linguaDaPrefisso(clienteSel ? clienteSel.prefisso : b.prefisso) === 'en' ? 'inglese' : 'italiano') + ')'], ['it', 'Italiano'], ['en', 'Inglese']].map(([v, t]) => h('option', { value: v, selected: b.com.lingua === v ? true : null }, t)))),
          h('p', { class: 'piccolo' }, 'Solo comunicazioni di servizio. Le comunicazioni commerciali non sono attive al lancio. Nessun invio reale nella versione dimostrativa.'))));

    const riepilogo = h('aside', { class: 'riepilogo pannello', 'aria-label': 'Riepilogo' },
      h('p', { class: 'data' }, 'Riepilogo'),
      h('b', { class: 'rp-tit' }, sv ? sv.nome : '—'),
      h('span', null, M.dataLunga(b.data) + (b.ora ? ' · ' + b.ora : '')),
      h('span', null, b.piloti + (b.piloti === 1 ? ' pilota' : ' piloti') + ' · ' + b.turni + (b.turni === 1 ? ' turno' : ' turni') + ' · ' + M.tipologia(sede, b.tipologia).nome),
      h('span', { class: 'rp-tot' }, 'Totale: ' + totale), h('span', { class: 'piccolo' }, 'Prezzi del circuito, IVA inclusa, congelati alla conferma. Si paga in pista.'),
      verifica ? h('span', { class: 'piccolo' }, verifica.ok ? 'Disponibili ' + verifica.liberi + ' posti in tutti i turni scelti.' : verifica.motivo) : null,
      h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px' },
        h('button', { class: 'btn pieno grande', 'aria-disabled': ok ? 'false' : 'true', onClick: conferma_ }, b.stato === 'Confermata' ? 'Conferma' : 'Registra in attesa'),
        h('button', { class: 'btn grande', onClick: () => { bozze[sede.id] = nuovaBozza(sede, oggi); agg(); } }, 'Ricomincia')));

    return h('div', { stile: 'display:flex;flex-direction:column;gap:16px' },
      testata(c, 'nuova', 'Nuova prenotazione', 'inserimento rapido'), h('div', { class: 'nuova-griglia' }, form, riepilogo));
  },
};
