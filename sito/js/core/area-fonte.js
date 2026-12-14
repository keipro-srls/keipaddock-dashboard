// AREA-02 · dati delle schermate della Direzione per l'area unica di piste, professionisti e scout.
// Con l'accesso vero chiama le funzioni del database (keipaddock.scout_segnalazioni_elenco, scout_movimenti_elenco, partner_destinatari,
// documenti_partner_*, che ricontrollano i permessi); senza, una copia dimostrativa in memoria con le stesse regole.
import * as RM from './remoto.js';
import { CONFIG } from '../config.js';

const reale = () => CONFIG.modo === 'reale';
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const id = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const D = {
  dest: { pista: [{ id: '00000000-0000-0000-0000-0000000000a1', nome: 'Circuito Internazionale Triscina' }, { id: '00000000-0000-0000-0000-0000000000a2', nome: 'Kartodromo Gilles Villeneuve' }],
    professionista: [{ id: '00000000-0000-0000-0000-0000000000b1', nome: 'Officina Rossi', stato: 'Approvato' }],
    scout: [{ id: '00000000-0000-0000-0000-0000000000c1', nome: 'Mario Scout', codice: 'SC-001', stato: 'Attivo' }] },
  segnalazioni: [{ id: '00000000-0000-0000-0000-0000000000d1', scout_id: '00000000-0000-0000-0000-0000000000c1', scout: 'SC-001', scout_nome: 'Mario Scout', pista: 'Kartodromo Etna', citta: 'Catania', referente: 'Gino', contatto: '333 0000000', nota: 'Interessati al QR Rental', stato: 'segnalata', motivo: null, creato: '2026-12-10T09:00:00Z' }],
  movimenti: [], documenti: [],
};
const copia = (x) => JSON.parse(JSON.stringify(x));
const nomeDest = (per, d) => (D.dest[per].find(x => x.id === d) || {}).nome || null;
const demo = {
  segnalazioni: async () => copia(D.segnalazioni),
  statoSegnalazione: async (sid, stato, motivo) => {
    const g = D.segnalazioni.find(x => x.id === sid); if (!g) return { ok: false, motivo: 'Segnalazione inesistente' };
    if (stato === 'persa' && String(motivo || '').trim().length < 3) return { ok: false, motivo: 'Scrivi perché è persa' };
    Object.assign(g, { stato, motivo: String(motivo || '').trim() || null }); return { ok: true };
  },
  movimenti: async () => copia(D.movimenti.map(m => ({ ...m, pista: (D.segnalazioni.find(g => g.id === m.segnalazione_id) || {}).pista || null }))),
  aggiungiMovimento: async (q) => {
    if (!D.dest.scout.some(s => s.id === q.scout)) return { ok: false, motivo: 'Scout inesistente' };
    if (!(q.importo_cent > 0)) return { ok: false, motivo: 'Importo non valido' };
    if (String(q.descrizione || '').trim().length < 2) return { ok: false, motivo: 'Scrivi la descrizione' };
    if (q.segnalazione && !D.segnalazioni.some(g => g.id === q.segnalazione && g.scout_id === q.scout)) return { ok: false, motivo: 'La pista scelta non è di questo Scout' };
    const s = D.dest.scout.find(x => x.id === q.scout);
    D.movimenti.unshift({ id: id(), scout_id: q.scout, scout: s.codice, scout_nome: s.nome, tipo: q.tipo, descrizione: q.descrizione.trim(), importo_cent: q.importo_cent, competenza: q.competenza || oggi(), segnalazione_id: q.segnalazione || null, creato: new Date().toISOString() });
    return { ok: true };
  },
  destinatari: async (per) => copia(D.dest[per] || []),
  documenti: async (per) => copia(D.documenti.filter(d => d.per === per).map(d => ({ ...d, destinatario_nome: nomeDest(per, d.destinatario) }))),
  aggiungiDocumento: async (d) => {
    if (!D.dest[d.per] || !D.dest[d.per].some(x => x.id === d.destinatario)) return { ok: false, motivo: 'Scegli il destinatario' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data || '')) return { ok: false, motivo: 'Scrivi la data del documento' };
    if (d.url && !/^https:\/\//.test(d.url)) return { ok: false, motivo: 'Il collegamento al PDF deve iniziare con https://' };
    D.documenti.unshift({ id: id(), ...d, creato: new Date().toISOString() }); return { ok: true };
  },
  pagata: async (did, v) => { const d = D.documenti.find(x => x.id === did); if (!d) return { ok: false, motivo: 'Documento inesistente' }; d.pagata = v; return { ok: true }; },
  rimuovi: async (did) => { const i = D.documenti.findIndex(x => x.id === did); if (i < 0) return { ok: false, motivo: 'Documento inesistente' }; D.documenti.splice(i, 1); return { ok: true }; },
};
const vero = {
  segnalazioni: () => RM.rpc('scout_segnalazioni_elenco', { p_scout: null }),
  statoSegnalazione: (sid, stato, motivo, circuito) => RM.rpc('scout_segnalazione_stato', { p_id: sid, p_stato: stato, p_motivo: motivo || null, p_circuito: circuito || null }),
  movimenti: () => RM.rpc('scout_movimenti_elenco', { p_scout: null }),
  aggiungiMovimento: (q) => RM.rpc('scout_movimento_aggiungi', { p_scout: q.scout, p_tipo: q.tipo, p_descrizione: q.descrizione, p_importo_cent: q.importo_cent, p_competenza: q.competenza, p_segnalazione: q.segnalazione || null }),
  destinatari: (per) => RM.rpc('partner_destinatari', { p_per: per }),
  documenti: (per) => RM.rpc('documenti_partner_elenco', { p_per: per }),
  aggiungiDocumento: (d) => RM.rpc('documento_partner_aggiungi', { d }),
  pagata: (did, v) => RM.rpc('documento_partner_pagata', { p_id: did, p_pagata: v }),
  rimuovi: (did) => RM.rpc('documento_partner_rimuovi', { p_id: did }),
};
const F = () => (reale() ? vero : demo);
const rifiuto = (e) => ({ ok: false, motivo: e && e.message ? e.message : 'Errore' });
export const segnalazioni = () => F().segnalazioni();
export const statoSegnalazione = (...a) => F().statoSegnalazione(...a).catch(rifiuto);
export const movimenti = () => F().movimenti();
export const aggiungiMovimento = (q) => F().aggiungiMovimento(q).catch(rifiuto);
export const destinatari = (per) => F().destinatari(per);
export const documenti = (per) => F().documenti(per);
export const aggiungiDocumento = (d) => F().aggiungiDocumento(d).catch(rifiuto);
export const pagata = (did, v) => F().pagata(did, v).catch(rifiuto);
export const rimuovi = (did) => F().rimuovi(did).catch(rifiuto);
