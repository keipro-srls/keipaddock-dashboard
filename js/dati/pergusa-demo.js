// Demo · Kartodromo Gilles Villeneuve (Pergusa) per Sandro, 8/12/2026. Si carica solo nel Manager della demo
// (non pesa sulla pagina pubblica). Tracciato approvato KartLab Pro, un punto su dieci; traguardo e senso da verificare il 17/12.
import { gestionaleDemo } from './sedi.js';
import { arricchisci, PUBBLICI } from './portale-demo.js';

export const TRACCIATO = [[-313,-65],[-237,-130],[-161,-196],[-85,-261],[-9,-326],[67,-391],[146,-452],[239,-474],[299,-397],[334,-303],[392,-228],[492,-232],[586,-207],[668,-149],[711,-65],[639,-8],[543,-35],[452,-77],[360,-116],[274,-166],[224,-253],[139,-269],[58,-209],[-20,-147],[-95,-81],[-171,-15],[-226,63],[-147,102],[-61,51],[21,-6],[109,-53],[207,-46],[302,-15],[396,18],[391,88],[293,109],[194,122],[95,132],[1,166],[-81,223],[-171,264],[-269,263],[-334,338],[-393,417],[-475,473],[-545,432],[-493,347],[-428,272],[-444,195],[-522,253],[-598,314],[-657,251],[-595,175],[-519,110],[-443,45],[-366,-20]];

export function pergusa() {
  PUBBLICI['p14-s1'] = { slug: 'pergusa', regione: 'Sicilia', provincia: 'EN', lat: 37.4904488, lon: 14.3021389, tracciato: TRACCIATO, lunghezza: 557.4, larghezza: 'non disponibile',
    senso: 'antiorario (da verificare in pista)', fonte: 'Tracciato approvato KartLab Pro · traguardo da verificare il 17/12/2026', omologazione: 'non disponibile',
    descrizione: { it: 'Kartodromo vicino al lago di Pergusa (Enna): 557 metri, 14 curve e sei tornanti.', en: 'Kart track near Lake Pergusa (Enna): 557 metres, 14 corners and six hairpins.' } };
  const g = gestionaleDemo('p14', 'Kartodromo Gilles Villeneuve', '2026-12-08', { scala: 0.4, mini: false });
  g.sedi.forEach((s, k) => arricchisci(s, 140 + k));
  return g;
}
