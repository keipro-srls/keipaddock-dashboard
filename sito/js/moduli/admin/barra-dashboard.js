// PADDOCK-DASHBOARD-01 · barra in alto della Dashboard: selettore della pista e ricerca globale (⌘K / Ctrl K).
// Sta nel modulo dell'Admin, così la pagina pubblica non si scarica questo codice (T7).
// La ricerca cerca solo tra le pagine che il ruolo può vedere (vociRicerca, da permessi.js) e tra le piste del selettore.
import { h, icona, ICONE } from '../../core/ui.js';

export function creaBarraDashboard({ F, ss, disegna, t }) {
  const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  const st = { aperta: false, q: '', sel: 0, voci: [] };
  const piste = () => { try { return F.pisteDashboard ? F.pisteDashboard() : []; } catch { return []; } };
  const pistaScelta = () => { const id = ss.get('kpm-pista'); return id ? piste().find(p => p.id === id) || null : null; };
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const focoCampo = () => document.getElementById('paletta-q')?.focus();

  function apri() { st.aperta = true; st.q = ''; st.sel = 0; disegna(); }
  function chiudi(senzaDisegno) { if (!st.aperta) return; st.aperta = false; if (senzaDisegno) return; disegna(); document.querySelector('[data-cerca]')?.focus(); }
  function risultati() {
    const q = norm(st.q).trim();
    const p = piste().map(x => ({ tipo: 'Pista', titolo: x.nome, sotto: 'Filtra la Dashboard su questa pista', pista: x.id, href: '#/admin/control-room' }));
    return (q ? st.voci.concat(p).filter(v => norm(v.titolo + ' ' + v.sotto).includes(q)) : st.voci).slice(0, 12);
  }
  function vai(v) { st.aperta = false; if (v.pista) ss.set('kpm-pista', v.pista); if (location.hash === v.href) disegna(); else location.hash = v.href; }

  function selettorePista() {
    const att = pistaScelta();
    return h('div', { class: 'sel-pista' }, h('label', { for: 'sel-pista' }, t('Pista')),
      h('select', { id: 'sel-pista', 'data-sel-pista': '', 'aria-label': t('Pista'), onChange: e => { ss.set('kpm-pista', e.target.value || null); disegna(); } },
        h('option', { value: '' }, t('Tutte le piste')),
        piste().map(p => h('option', { value: p.id, selected: att && att.id === p.id ? true : null }, p.nome))));
  }
  function pulsanteRicerca() {
    return h('button', { type: 'button', class: 'cerca cerca-apri', 'data-cerca': '', 'aria-label': t('Ricerca globale'), 'aria-haspopup': 'dialog', 'aria-keyshortcuts': 'Meta+K Control+K', onClick: apri },
      icona(ICONE.cerca, 16, { spessore: '2' }), h('span', { class: 'cerca-testo' }, t('Cerca pagine e piste')), h('kbd', null, MAC ? '⌘K' : 'Ctrl K'));
  }
  function paletta() {
    const ris = risultati(); if (st.sel >= ris.length) st.sel = Math.max(0, ris.length - 1);
    const lista = h('ul', { class: 'paletta-lista', role: 'listbox', id: 'paletta-ris', 'aria-label': t('Risultati') },
      ris.length ? ris.map((v, i) => h('li', { role: 'option', id: 'pr-' + i, 'aria-selected': i === st.sel ? 'true' : 'false', 'data-risultato': v.href, onClick: () => vai(v) },
        h('span', { class: 'pr-tipo' }, v.tipo), h('span', { class: 'pr-t' }, v.titolo), h('span', { class: 'pr-s' }, v.sotto)))
        : h('li', { class: 'pr-vuoto' }, t('Nessun risultato nel perimetro del tuo ruolo')));
    const campo = h('input', { id: 'paletta-q', type: 'search', value: st.q, autocomplete: 'off', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'paletta-ris',
      'aria-activedescendant': ris.length ? 'pr-' + st.sel : null, placeholder: t('Cerca pagine e piste'),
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
        lista, h('p', { class: 'piccolo paletta-nota' }, t('Cerca solo tra le pagine che il tuo ruolo può vedere.'))));
  }
  return { pistaScelta, selettorePista, pulsanteRicerca, paletta, chiudi,
    aperta: () => st.aperta, alterna: () => (st.aperta ? chiudi() : apri()), impostaVoci: (v) => { st.voci = v; } };
}
