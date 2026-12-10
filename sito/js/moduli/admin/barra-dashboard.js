// PADDOCK-DASHBOARD-01 · barra in alto della Dashboard: selettore della pista e ricerca globale (⌘K / Ctrl K).
// Sta nel modulo dell'Admin, così la pagina pubblica non si scarica questo codice (T7).
// La ricerca cerca solo tra le pagine che il ruolo può vedere (vociRicerca, da permessi.js) e tra le piste del selettore.
// Dal 10/12/2026 (Salvo, punto 4 di «cosa manca per essere top») anche tra piloti (nome o email) e team, solo se il ruolo vede «Piloti e team»:
// si leggono una volta all'apertura della ricerca, con la stessa lettura delle voci Utenti e Team.
import { h, icona, ICONE } from '../../core/ui.js';
import * as L from '../../core/kartlab-lettura.js';
import { apriDaRicerca } from './kartlab.js';

export function creaBarraDashboard({ F, ss, disegna, t }) {
  const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const st = { aperta: false, q: '', sel: 0, voci: [], persone: null, chiesto: false };
  const vedePersone = () => st.voci.some(v => v.href === '#/admin/klp-persone');
  function caricaPersone() {
    if (st.chiesto || !vedePersone()) return;
    st.chiesto = true;
    Promise.all([L.leggiVoce('utenti').catch(() => null), L.leggiVoce('team').catch(() => null)]).then(([u, tm]) => {
      const piloti = (Array.isArray(u && u.dati) ? u.dati : []).filter(r => r.nome || r.email).map(r => ({ tipo: 'Pilota', titolo: r.nome || r.email,
        sotto: [r.email, r.piano].filter(Boolean).join(' · '), href: '#/admin/klp-persone', apri: ['utenti', r.email ? 'email' : 'nome', r.email || r.nome] }));
      const td = tm && tm.dati, elenco = Array.isArray(td) ? td : (td && Array.isArray(td.team_elenco) ? td.team_elenco : []);
      const team = elenco.filter(r => r.nome).map(r => ({ tipo: 'Team', titolo: r.nome, sotto: [r.livello != null ? 'livello ' + r.livello : null, r.posti != null ? r.posti + ' posti' : null].filter(Boolean).join(' · ') || 'Team',
        href: '#/admin/klp-persone', apri: ['team', 'nome', r.nome] }));
      st.persone = piloti.concat(team);
      if (st.aperta) { disegna(); focoCampo(); }
    });
  }
  const piste = () => { try { return F.pisteDashboard ? F.pisteDashboard() : []; } catch { return []; } };
  const pistaScelta = () => { const id = ss.get('kpm-pista'); return id ? piste().find(p => p.id === id) || null : null; };
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const focoCampo = () => document.getElementById('paletta-q')?.focus();

  function apri() { st.aperta = true; st.q = ''; st.sel = 0; caricaPersone(); disegna(); }
  function chiudi(senzaDisegno) { if (!st.aperta) return; st.aperta = false; if (senzaDisegno) return; disegna(); document.querySelector('[data-cerca]')?.focus(); }
  function risultati() {
    const q = norm(st.q).trim();
    const p = piste().map(x => ({ tipo: 'Pista', titolo: x.nome, sotto: 'Filtra la Dashboard su questa pista', pista: x.id, href: '#/admin/control-room' }));
    const persone = q.length >= 2 ? (st.persone || []).filter(v => norm(v.titolo + ' ' + v.sotto).includes(q)) : [];
    return (q ? st.voci.concat(p).filter(v => norm(v.titolo + ' ' + v.sotto).includes(q)).slice(0, 6).concat(persone.slice(0, 10)) : st.voci.slice(0, 12));
  }
  function vai(v) {
    st.aperta = false; if (v.pista) ss.set('kpm-pista', v.pista);
    if (v.apri) apriDaRicerca('klp-persone', ...v.apri);
    if (location.hash === v.href) disegna(); else location.hash = v.href;
  }

  function selettorePista() {
    const att = pistaScelta();
    return h('div', { class: 'sel-pista' }, h('label', { for: 'sel-pista' }, t('Pista')),
      h('select', { id: 'sel-pista', 'data-sel-pista': '', 'aria-label': t('Pista'), onChange: e => { ss.set('kpm-pista', e.target.value || null); disegna(); } },
        h('option', { value: '' }, t('Tutte le piste')),
        piste().map(p => h('option', { value: p.id, selected: att && att.id === p.id ? true : null }, p.nome))));
  }
  function pulsanteRicerca() {
    return h('button', { type: 'button', class: 'cerca cerca-apri', 'data-cerca': '', 'aria-label': t('Ricerca globale'), 'aria-haspopup': 'dialog', 'aria-keyshortcuts': 'Meta+K Control+K', onClick: apri },
      icona(ICONE.cerca, 16, { spessore: '2' }), h('span', { class: 'cerca-testo' }, t('Cerca pagine, piste e piloti')), h('kbd', null, MAC ? '⌘K' : 'Ctrl K'));
  }
  function paletta() {
    const ris = risultati(); if (st.sel >= ris.length) st.sel = Math.max(0, ris.length - 1);
    const lista = h('ul', { class: 'paletta-lista', role: 'listbox', id: 'paletta-ris', 'aria-label': t('Risultati') },
      ris.length ? ris.map((v, i) => h('li', { role: 'option', id: 'pr-' + i, 'aria-selected': i === st.sel ? 'true' : 'false', 'data-risultato': v.href, onClick: () => vai(v) },
        h('span', { class: 'pr-tipo' }, v.tipo), h('span', { class: 'pr-t' }, v.titolo), h('span', { class: 'pr-s' }, v.sotto)))
        : h('li', { class: 'pr-vuoto' }, t('Nessun risultato nel perimetro del tuo ruolo')));
    const campo = h('input', { id: 'paletta-q', type: 'search', value: st.q, autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'paletta-ris',
      'aria-activedescendant': ris.length ? 'pr-' + st.sel : null, placeholder: vedePersone() ? t('Cerca pagine, piste, piloti e team') : t('Cerca pagine e piste'),
      onInput: e => { st.q = e.target.value; st.sel = 0; const pos = e.target.selectionStart; disegna(); const n = document.getElementById('paletta-q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } },
      onKeydown: e => {
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && ris.length) { e.preventDefault(); st.sel = (st.sel + (e.key === 'ArrowDown' ? 1 : -1) + ris.length) % ris.length; disegna(); focoCampo(); }
        else if (e.key === 'Enter' && ris[st.sel]) { e.preventDefault(); vai(ris[st.sel]); }
        else if (e.key === 'Escape') { e.preventDefault(); chiudi(); }
      } });
    queueMicrotask(focoCampo);
    return h('div', { class: 'paletta-velo', 'data-paletta': '', onClick: e => { if (e.target === e.currentTarget) chiudi(); } },
      h('div', { class: 'paletta', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('Ricerca globale') },
        h('div', { class: 'paletta-campo' }, icona(ICONE.cerca, 18, { spessore: '2' }), h('label', { class: 'vh', for: 'paletta-q' }, t('Cerca')), campo, h('kbd', null, 'Esc')),
        lista, h('p', { class: 'piccolo paletta-nota' }, vedePersone() && st.chiesto && !st.persone ? t('Carico piloti e team…') : t('Cerca solo tra le pagine che il tuo ruolo può vedere.'))));
  }
  return { pistaScelta, selettorePista, pulsanteRicerca, paletta, chiudi,
    aperta: () => st.aperta, alterna: () => (st.aperta ? chiudi() : apri()), impostaVoci: (v) => { st.voci = v; } };
}
