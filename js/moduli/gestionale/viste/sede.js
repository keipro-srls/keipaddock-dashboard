// Configurazione della sede (direttiva 0.2 n. 8): autonoma per ogni sede, anche con più circuiti della stessa azienda.
// Niente scheda Lingue: le lingue sono di KeiPaddock (direttiva n. 9). I controlli obbligatori non si disattivano.
// Notifiche e tracciamenti sono predisposti: nessun invio, servizio esterno o tracciamento reale.
import { h, notaRuolo, schedeTab, stato } from '../../../core/ui.js';
import { puoPartner } from '../../../core/permessi.js';
import * as M from '../../../core/motore.js';
import { agisci, menu } from '../_voce.js';
import * as I from '../../../core/immagini.js';

const st = { scheda: 'gen', bozza: null };
const copia = (x) => JSON.parse(JSON.stringify(x));
const GIORNI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
const EVENTI = [['conferma', 'Conferme'], ['promemoria', 'Promemoria'], ['modifica', 'Modifiche'], ['cancellazione', 'Cancellazioni'], ['ringraziamento', 'Ringraziamenti'], ['gestore', 'Notifiche operative al Paddocker']];

const campo = (id, et, input, nota) => h('div', { class: 'campo' }, h('label', { for: id }, et), input, nota ? h('span', { class: 'piccolo' }, nota) : null);
const spunta = (t, v, on, dis) => h('label', { class: 'spunta' + (dis ? ' disab' : '') }, h('input', { type: 'checkbox', checked: v ? true : null, disabled: dis ? true : null, onChange: e => on(e.target.checked) }), t);

export default function vistaSede(c, solo) {
  if (solo) st.scheda = solo; else if (st.scheda === 'not') st.scheda = 'gen';
  const sede = c.dati.sede;
  const puo = puoPartner(c.ctx, 'sede.configura');
  if (!st.bozza || st.bozza._sede !== sede.id) st.bozza = { ...copia(sede.cfg), _sede: sede.id };
  const b = st.bozza, dis = !puo || null;
  const inp = (id, ogg, k, at = {}) => h('input', { id, value: ogg[k] === null || ogg[k] === undefined ? '' : String(ogg[k]), disabled: dis, onChange: e => { ogg[k] = at.type === 'number' ? Number(e.target.value) : e.target.value; }, ...at });
  let corpo;
  if (st.scheda === 'gen') {
    const g = b.generali, ci = b.circuito;
    corpo = [
      h('div', { class: 'pannello circuito-condiviso' },
        h('div', { class: 'r1' }, h('b', null, ci.nome), stato('neu', ci.fonte)),
        h('div', { class: 'kv' }, h('span', null, 'Latitudine e longitudine'), h('b', null, ci.lat != null && ci.lon != null ? Number(ci.lat).toFixed(5) + ', ' + Number(ci.lon).toFixed(5) : 'Dal catalogo piste: vedi Pagina su KeiPaddock')),
        h('div', { class: 'kv' }, h('span', null, 'Tracciato'), h('b', null, ci.tracciato)),
        ci.lat == null || ci.lon == null ? null : h('div', { stile: 'display:flex;gap:12px;flex-wrap:wrap' },
          h('a', { class: 'btn', href: 'https://www.openstreetmap.org/?mlat=' + ci.lat + '&mlon=' + ci.lon + '#map=17/' + ci.lat + '/' + ci.lon, target: '_blank', rel: 'noopener noreferrer' }, 'Mappa'),
          h('a', { class: 'btn', href: 'https://www.google.com/maps/@' + ci.lat + ',' + ci.lon + ',300m/data=!3m1!1e3', target: '_blank', rel: 'noopener noreferrer' }, 'Satellite'),
          puo ? h('button', { class: 'btn', onClick: () => { agisci(c, 'gestione', 'circuito.proponi_correzione', ci.id, 'Correzione proposta al catalogo condiviso'); c.ridisegna(); } }, 'Proponi una correzione') : null),
        h('p', { class: 'piccolo' }, 'Nome, posizione e tracciato vengono dal catalogo circuiti condiviso (PISTE-01): una sola anagrafica per tutti i prodotti KeiPRO, nessun duplicato. Mappa e satellite si aprono fuori dal Manager.')),
      h('div', { class: 'griglia2' },
        campo('sd-nome', 'Nome commerciale della sede', inp('sd-nome', g, 'nomeCommerciale')), campo('sd-mail', 'Email', inp('sd-mail', g, 'email', { type: 'email' })),
        campo('sd-tel', 'Telefono', inp('sd-tel', g, 'telefono', { type: 'tel' })), campo('sd-web', 'Sito web', inp('sd-web', g, 'sito', { type: 'url' })),
        campo('sd-ind', 'Indirizzo', inp('sd-ind', g, 'indirizzo')), campo('sd-cap', 'CAP', inp('sd-cap', g, 'cap', { inputmode: 'numeric' })),
        campo('sd-com', 'Comune', inp('sd-com', g, 'comune')), campo('sd-prov', 'Provincia', inp('sd-prov', g, 'provincia')),
        campo('sd-naz', 'Nazione', inp('sd-naz', g, 'nazione')), campo('sd-fuso', 'Fuso orario', h('select', { id: 'sd-fuso', disabled: dis, onChange: e => { g.fuso = e.target.value; } }, ['Europe/Rome'].map(f => h('option', { value: f, selected: true }, f + ' · mercato Italia al lancio'))))),
    ];
  } else if (st.scheda === 'graf') {
    const gr = b.grafica;
    // 11/12/2026: le immagini si caricano davvero (bucket pubblico «circuiti»); prima restavano un «blob:» del solo browser che le aveva scelte
    const carica = async (k, files) => {
      // KPD-MIGRA-01: ogni foto (anche HEIC dell'iPhone, PNG grandi) diventa WebP ridimensionato; copertina e logo con il ritaglio
      const lista = [...files], errs = []; st.errori = null;
      if (!lista.length) return c.ridisegna();
      const pronte = [];
      for (const f of lista) {
        try { const p = await I.prepara(f, k === 'foto' ? 'foto' : k, { conRitaglio: k !== 'foto' }); if (p) pronte.push({ nome: f.name, ...p }); }
        catch (e) { errs.push(f.name + ': ' + e.message); }
      }
      if (errs.length) st.errori = errs;
      if (!pronte.length) return c.ridisegna();
      // anteprima subito, prima del caricamento
      if (k === 'foto') gr.foto = pronte.map(p => ({ nome: p.nome, url: p.anteprima })); else gr[k] = { nome: pronte[0].nome, url: pronte[0].anteprima };
      st.caricando = true; c.ridisegna();
      try {
        const fatte = []; for (const p of pronte) fatte.push({ nome: p.nome, url: await c.F.caricaFotoCircuito(c.pid, k, p.file) });
        if (k === 'foto') gr.foto = fatte; else gr[k] = fatte[0];
        // la copertina è la foto pubblica del circuito su keipaddock.com: si salva subito (titolare)
        if (k === 'copertina') c.F.scriviSede(c.pid, x => { x.portale.foto = fatte[0].url; x.cfg.grafica = { ...(x.cfg.grafica || { foto: [] }), copertina: fatte[0] }; });
        if (k === 'logo') c.F.scriviSede(c.pid, x => { x.portale.logo = fatte[0].url; x.cfg.grafica = { ...(x.cfg.grafica || { foto: [] }), logo: fatte[0] }; });
      } catch (e) { st.errori = [...errs, 'Immagine non caricata: ' + e.message]; }
      st.caricando = false; c.ridisegna();
    };
    const file = (id, et, k) => campo(id, et, h('input', { id, type: 'file', accept: I.ACCETTA, disabled: dis || st.caricando || null, onChange: e => { const f = [...e.target.files]; e.target.value = ''; carica(k, f); } }));
    corpo = [
      notaRuolo('', 'Il circuito personalizza logo, copertina e foto dentro il modello comune: struttura, navigazione, leggibilità e componenti non cambiano. L’identità KeiPaddock resta vincolante (decisione 2). La copertina è la foto del circuito su KeiPaddock: si pubblica appena la carichi.'),
      h('div', { class: 'griglia2' }, file('sd-logo', 'Logo della sede', 'logo'), file('sd-cop', 'Immagine di copertina', 'copertina')),
      campo('sd-foto', 'Materiali fotografici', h('input', { id: 'sd-foto', type: 'file', accept: I.ACCETTA, multiple: true, disabled: dis || st.caricando || null, onChange: e => { const f = [...e.target.files]; e.target.value = ''; carica('foto', f); } })),
      st.caricando ? h('p', { class: 'piccolo', role: 'status' }, 'Carico le immagini…') : null,
      h('div', { class: 'anteprima-sede' }, gr.copertina ? h('img', { class: 'cop', src: gr.copertina.url, alt: 'Copertina' }) : h('div', { class: 'cop vuota' }, 'Nessuna copertina'),
        h('div', { class: 'ap-testa' }, gr.logo ? h('img', { class: 'lg', src: gr.logo.url, alt: 'Logo della sede' }) : h('span', { class: 'lg vuota' }, 'Logo'), h('b', null, b.generali.nomeCommerciale))),
      (gr.foto || []).length ? h('div', { class: 'miniature' }, gr.foto.map(f => h('img', { src: f.url, alt: f.nome }))) : null,
    ];
  } else if (st.scheda === 'pren') {
    const p = b.prenotazioni, o = b.orari;
    corpo = [
      h('p', { class: 'nota-ruolo' }, 'Giorni, orari, attività, chiusure, eventi e gare si impostano in un solo posto: ', h('a', { href: '#/p/' + c.pid + '/calendario' }, 'Calendario'), '.'),
      h('h3', { class: 'h-blk' }, 'Valori predefiniti del modulo rapido'),
      h('div', { class: 'griglia2' },
        campo('pr-ora', 'Orario preselezionato', h('select', { id: 'pr-ora', disabled: dis, onChange: e => { p.orarioPreselezionato = e.target.value; } }, [['prossimo', 'Il primo orario disponibile'], ['nessuno', 'Nessuno: lo sceglie l’operatore']].map(([v, t]) => h('option', { value: v, selected: v === p.orarioPreselezionato ? true : null }, t)))),
        campo('pr-tip', 'Tipologia mezzo predefinita', h('select', { id: 'pr-tip', disabled: dis, onChange: e => { p.tipologia = e.target.value; } }, sede.tipologie.map(t => h('option', { value: t.id, selected: t.id === p.tipologia ? true : null }, t.nome)))),
        campo('pr-pil', 'Numero piloti predefinito', inp('pr-pil', p, 'piloti', { type: 'number', min: '1' })), campo('pr-tur', 'Numero turni predefinito', inp('pr-tur', p, 'turni', { type: 'number', min: '1' })),
        campo('pr-prov', 'Provenienza predefinita', h('select', { id: 'pr-prov', disabled: dis, onChange: e => { p.provenienza = e.target.value; } }, b.tracciamenti.provenienze.filter(x => x.riserva).map(x => h('option', { value: x.id, selected: x.id === p.provenienza ? true : null }, x.nome)))),
        campo('pr-vista', 'Visualizzazione predefinita', h('select', { id: 'pr-vista', disabled: dis, onChange: e => { p.vista = e.target.value; } }, [['fasce', 'Fasce orarie'], ['timeline', 'Timeline'], ['elenco', 'Elenco'], ['gestire', 'Da gestire']].map(([v, t]) => h('option', { value: v, selected: v === p.vista ? true : null }, t)))),
        campo('pr-int', 'Intervallo della timeline', h('select', { id: 'pr-int', disabled: dis, onChange: e => { p.intervalloTimeline = Number(e.target.value); } }, [15, 30, 60].map(v => h('option', { value: v, selected: v === p.intervalloTimeline ? true : null }, v + ' minuti'))), 'Le celle di vendita restano di ' + p.passo + ' minuti.'),
        campo('pr-agg', 'Aggiornamento automatico', h('select', { id: 'pr-agg', disabled: dis, onChange: e => { p.aggiornamento = Number(e.target.value); } }, [[30, 'Ogni 30 secondi'], [60, 'Ogni minuto'], [0, 'Solo manuale']].map(([v, t]) => h('option', { value: v, selected: v === p.aggiornamento ? true : null }, t))))),
      h('h3', { class: 'h-blk' }, 'Regole clienti'),
      h('div', { class: 'griglia2' },
        menu('rg-res', 'Clienti con restrizioni', p.regole.restrizioni, [['Avvisa l’operatore', 'Avvisa l’operatore'], ['Richiedi conferma del Titolare', 'Richiedi conferma del Titolare']], v => { p.regole.restrizioni = v; }, { disabled: !puo }),
        menu('rg-ns', 'Clienti no-show', p.regole.noshow, [['Avvisa dopo 2 mancate presentazioni', 'Avvisa dopo 2 mancate presentazioni'], ['Avvisa dopo 3 mancate presentazioni', 'Avvisa dopo 3 mancate presentazioni']], v => { p.regole.noshow = v; }, { disabled: !puo }),
        menu('rg-vip', 'Clienti VIP', p.regole.vip, [['Evidenzia nella prenotazione', 'Evidenzia nella prenotazione'], ['Nessuna evidenza', 'Nessuna evidenza']], v => { p.regole.vip = v; }, { disabled: !puo })),
      h('p', { class: 'piccolo' }, 'Le regole avvisano: nessun provvedimento automatico verso il cliente.'),
      h('div', { class: 'griglia2' },
        campo('pr-mar', 'Marcatori personalizzati', h('input', { id: 'pr-mar', value: p.marcatori.join(', '), disabled: dis, onChange: e => { p.marcatori = e.target.value.split(',').map(x => x.trim()).filter(Boolean); } }), 'Separati da virgole'),
        campo('pr-tag', 'Tag rapidi', h('input', { id: 'pr-tag', value: p.tag.join(', '), disabled: dis, onChange: e => { p.tag = e.target.value.split(',').map(x => x.trim()).filter(Boolean); } }), 'Separati da virgole')),
      h('div', { class: 'campo' }, h('label', null, 'Visibilità dei campi nel modulo rapido'), h('div', { class: 'filtri' },
        [['email', 'Email'], ['noteCliente', 'Note sul cliente'], ['notePrenotazione', 'Note sulla prenotazione'], ['occasione', 'Occasioni speciali'], ['tag', 'Marcatori e tag']].map(([k, t]) => spunta(t, p.campi[k], v => { p.campi[k] = v; }, !puo)))),
      h('h3', { class: 'h-blk' }, 'Impostazioni di conferma e controlli obbligatori'),
      h('div', { class: 'pannello bloccati' },
        spunta('Conferma del Paddocker: nessuna conferma automatica al lancio (§3.1)', true, () => {}, true),
        spunta('Limite di sicurezza della pista: mai superato', true, () => {}, true),
        spunta('Gruppi confermati solo per intero', true, () => {}, true),
        spunta('Informativa privacy e consensi distinti', true, () => {}, true),
        spunta('Autorizzazioni verificate dal server a ogni azione', true, () => {}, true),
        h('p', { class: 'piccolo' }, 'Controlli obbligatori di sicurezza, privacy e autorizzazione: non si disattivano.')),
    ];
  } else if (st.scheda === 'not') {
    const n = b.notifiche;
    corpo = [
      h('p', { class: 'nota-ruolo' }, 'Canali predisposti, invii reali disattivati. WhatsApp principale ed email di supporto; SMS non previsto al lancio (§3.3). Fascia di silenzio 21:00–08:00. Le comunicazioni commerciali restano disattivate al lancio.'),
      h('div', { class: 'tab-scroll' }, h('table', { class: 'dati' },
        h('thead', null, h('tr', null, ['Messaggio', 'WhatsApp', 'Email', 'SMS'].map(t => h('th', { scope: 'col' }, t)))),
        h('tbody', null, EVENTI.map(([k, t]) => h('tr', null, h('td', null, t),
          h('td', null, spunta('Attivo', n[k].whatsapp, v => { n[k].whatsapp = v; }, !puo || k === 'gestore')), h('td', null, spunta('Attivo', n[k].email, v => { n[k].email = v; }, !puo)),
          h('td', null, spunta('Non al lancio', false, () => {}, true))))))),
      h('p', { class: 'piccolo' }, 'Il messaggio di ringraziamento dopo il servizio richiede la validazione di base giuridica, canale e categoria (decisione 13). Modelli in italiano e inglese gestiti da KeiPaddock.'),
    ];
  } else {
    const t = b.tracciamenti;
    corpo = [
      h('p', { class: 'nota-ruolo' }, 'Provenienza tecnica, dichiarata, attribuzione commerciale e incrementalità restano distinte. Nessun dato personale nei parametri; nessun tracciamento reale o servizio esterno attivo.'),
      h('div', { class: 'tab-scroll' }, h('table', { class: 'dati' }, h('thead', null, h('tr', null, ['Provenienza', 'Gruppo', 'Rilevazione', 'Riserva per la cassa'].map(x => h('th', { scope: 'col' }, x)))),
        h('tbody', null, t.provenienze.map(p => h('tr', null, h('td', null, p.nome), h('td', null, p.gruppo === 'keipro' ? 'KeiPRO' : 'Circuito'), h('td', null, p.tecnica ? 'Dal link o dal QR' : 'Inserimento manuale'), h('td', null, p.riserva ? 'Sì' : 'No')))))),
      h('h3', { class: 'h-blk' }, 'Campagne'), t.campagne.map(x => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, x.nome), h('span', { class: 'st' }, 'Canale: Campagne KeiPRO')), stato('neu', x.stato))),
      h('h3', { class: 'h-blk' }, 'QR code'), t.qr.map(x => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, x.nome), h('span', { class: 'st' }, 'Per uso e posizione, mai riassegnati; stampa dopo la verifica degli indirizzi definitivi')), stato('dec', x.stato))),
      h('h3', { class: 'h-blk' }, 'Integrazioni autorizzate'), t.integrazioni.map(x => h('div', { class: 'riga' }, h('div', { class: 'c' }, h('span', { class: 'tt' }, x.nome), h('span', { class: 'st' }, x.nota)), stato('neu', x.stato))),
    ];
  }
  const salva = () => {
    const errori = [];
    if (b.prenotazioni.piloti < 1 || b.prenotazioni.turni < 1) errori.push('piloti e turni predefiniti: almeno 1');
    if (errori.length) { st.errori = errori; c.ridisegna(); return; }
    st.errori = null;
    const nuovo = copia(b); delete nuovo._sede;
    c.F.scriviSede(c.pid, s => { const orari = s.cfg.orari; s.cfg = nuovo; s.cfg.orari = orari; s.nome = nuovo.generali.nomeCommerciale || s.nome; });
    agisci(c, 'gestione', 'sede.configura', sede.nome, 'Configurazione della sede salvata'); st.bozza = null; c.ridisegna();
  };
  return h('div', { class: 'colonna' },
    !puo ? notaRuolo('', 'Sola lettura: la configurazione della sede spetta al Titolare e non è delegabile.') : null,
    h('p', { class: 'piccolo' }, 'Configurazione indipendente di ' + sede.nome + '. Le altre sedi della stessa azienda hanno la propria.'),
    solo ? null : schedeTab([['gen', 'Generali'], ['graf', 'Grafica'], ['pren', 'Prenotazioni'], ['trac', 'Tracciamenti']], st.scheda, x => { st.scheda = x; c.ridisegna(); }),
    st.errori ? h('p', { role: 'alert', class: 'avviso' }, 'Da correggere: ' + st.errori.join(' · ')) : null,
    h('div', { class: 'colonna' }, corpo),
    puo ? h('div', { stile: 'display:flex;gap:8px;flex-wrap:wrap' }, h('button', { class: 'btn pieno grande', onClick: salva }, 'Salva la configurazione'), h('button', { class: 'btn grande', onClick: () => { st.bozza = null; st.errori = null; c.ridisegna(); } }, 'Annulla le modifiche')) : null);
}
