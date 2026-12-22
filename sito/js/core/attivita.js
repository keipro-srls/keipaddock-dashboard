// PIU-ATTIVITA-01 (Salvo 22/12/2026, «un team può fare più cose»): le attività di una scheda, la prima è il «tipo» di sempre.
export const attivita = (p) => (p.attivita && p.attivita.length ? p.attivita : [p.tipo]);
export const nomiAttivita = (p, nomi) => attivita(p).map(k => nomi[k] || k).join(', ');
/** Aggiunge o toglie un'attività; ne resta sempre almeno una. */
export const cambiaAttivita = (l, k) => (!l.includes(k) ? [...l, k] : l.length > 1 ? l.filter(x => x !== k) : l);
