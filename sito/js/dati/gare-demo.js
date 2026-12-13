// KeiPaddock · Gare dimostrative. Il Memorial è vero (Trofeo KartLab Pro, Triscina, 19/9/2027): iscrizioni in arrivo, nessuna quota inventata.
// Le altre gare sono di prova, su circuiti dimostrativi: quote e posti sono valori dimostrativi, non listini.
import { OGGI } from './demo.js';

/** Campionato dimostrativo: tre prove già corse (risultati inventati) e la quarta in calendario. */
export const CAMPIONATI_DEMO = [
  { slug: 'rental-cup-2026', sede: 'p01-s1', titolo: 'Rental Cup 2026', stagione: 2026, punti: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], scarti: 1, stato: 'pubblicato',
    descrizione: 'Sei prove con i kart del circuito, sorteggiati all’arrivo. Conta il pilota, non il mezzo. La prova peggiore non conta.' },
];

export const GARE_DEMO = [
  { slug: 'sprint-oggi-demo', sede: 'p13-s1', titolo: 'Rental Sprint', sottotitolo: 'Gara di prova di oggi', tipo: 'rental', giorno: OGGI, inizio: '09:00',
    mezzo: 'circuito', licenza_aci: false, categorie: [], formula: 'Qualifica e finale', posti: 12, occupatiDemo: 6, quota_cent: 3500, aliquota_iva: 22, unita: 'pilota', stato: 'aperta', immagine: 'cordolo.jpg',
    descrizione: 'Gara dimostrativa in corso oggi: serve a provare presenze, assenze e quote saldate in KeiPaddock Manager.',
    programma: [['9:00', 'Accrediti'], ['9:30', 'Qualifica'], ['10:30', 'Finale e podio']], regole: ['Kart sorteggiati all’arrivo.'] },
  { slug: 'memorial', sede: 'p13-s1', titolo: '1° Trofeo KartLab Pro', sottotitolo: 'Memorial Enzo Patinella', tipo: 'agonistica', giorno: '2027-09-19', inizio: '09:00',
    mezzo: 'proprio', licenza_aci: true, categorie: [], formula: 'Gara ufficiale ACI Sport', posti: null, quota_cent: null, unita: 'pilota', stato: 'in_arrivo', in_evidenza: true, immagine: 'kart-curva.jpg',
    descrizione: 'La prima edizione del Trofeo KartLab Pro, dedicata a Enzo Patinella. Una giornata di gara vera, con classifiche ufficiali e la telemetria di ogni giro.',
    programma: [['Sabato 18', 'Prove libere e verifiche tecniche'], ['Domenica 19 · mattina', 'Warm up e qualifiche'], ['Domenica 19 · pomeriggio', 'Prefinali, finali e premiazione']],
    regole: ['Categorie, regolamento particolare e quote saranno pubblicati all’apertura delle iscrizioni.', 'Serve la licenza ACI Sport valida per il 2027.', 'Ogni pilota riceve i propri giri su KartLab Pro.'] },
  ...[['09-19', 1], ['10-17', 2], ['11-14', 3]].map(([d, n]) => ({ slug: 'rental-cup-prova-' + n, sede: 'p01-s1', titolo: 'Rental Cup', sottotitolo: 'Prova ' + n + ' di 6', tipo: 'rental', giorno: '2026-' + d, inizio: '09:00',
    mezzo: 'circuito', licenza_aci: false, categorie: [], formula: 'Qualifica e due manche', posti: 24, occupatiDemo: 12, quota_cent: 4500, aliquota_iva: 22, unita: 'pilota', stato: 'svolta', immagine: 'pista-mare.jpg',
    campionato: 'rental-cup-2026', prova: n, risultatiDemo: true, programma: [], regole: [] })),
  { slug: 'rental-cup-demo', sede: 'p01-s1', titolo: 'Rental Cup', sottotitolo: 'Prova 4 di 6', campionato: 'rental-cup-2026', prova: 4, tipo: 'rental', giorno: '2026-12-12', inizio: '09:00',
    mezzo: 'circuito', licenza_aci: false, categorie: [], formula: 'Qualifica e due manche', posti: 24, occupatiDemo: 17, quota_cent: 4500, aliquota_iva: 22, unita: 'pilota', stato: 'aperta', immagine: 'pista-mare.jpg',
    descrizione: 'Kart uguali per tutti, sorteggiati all’arrivo: vince chi guida meglio. Punti validi per la classifica della Rental Cup.',
    programma: [['9:00', 'Accrediti e pesatura'], ['9:30', 'Briefing'], ['10:00', 'Prove libere · 8 minuti'], ['10:20', 'Qualifica · 8 minuti'], ['11:00', 'Gara 1 · 15 giri'], ['11:45', 'Gara 2 · griglia invertita'], ['12:30', 'Podio']],
    regole: ['Età minima 14 anni, sotto i 18 serve il consenso di un genitore.', 'Zavorra fino a 80 kg pilota compreso, fornita dal circuito.', 'Casco e sottocasco in prestito.'] },
  { slug: 'due-ore-demo', sede: 'p02-s1', titolo: '2 Ore', sottotitolo: 'Endurance a squadre', tipo: 'squadre', giorno: '2027-01-09', inizio: '14:00',
    mezzo: 'circuito', licenza_aci: false, categorie: [], formula: '2 ore, cambi pilota obbligatori', posti: 14, occupatiDemo: 9, quota_cent: 12000, aliquota_iva: 22, unita: 'squadra', squadra_min: 2, squadra_max: 4, stato: 'aperta', immagine: 'kart-tramonto.jpg',
    descrizione: 'Da due a quattro piloti, un kart, due ore. Strategia dei cambi, ritmo costante e un box da gestire insieme.',
    programma: [['14:00', 'Accrediti squadre'], ['14:30', 'Briefing e sorteggio kart'], ['15:00', 'Qualifica · 10 minuti'], ['15:30', 'Partenza stile Le Mans'], ['17:30', 'Bandiera a scacchi e podio']],
    regole: ['Almeno 4 cambi pilota, nessun pilota oltre 40 minuti di fila.', 'Peso medio di squadra compensato con zavorra.', 'Ogni squadra riceve il giro migliore di ciascun pilota.'] },
  { slug: 'trofeo-inverno-demo', sede: 'p01-s1', titolo: 'Trofeo d’Inverno KZ', sottotitolo: 'Gara regionale', tipo: 'agonistica', giorno: '2027-01-24', inizio: '08:30',
    mezzo: 'proprio', licenza_aci: true, categorie: ['KZ2', 'KZ2 Master', 'KZN Under', 'KZN Over'], formula: 'Qualifica, prefinale e finale', posti: 60, occupatiDemo: 38, quota_cent: 9000, aliquota_iva: 22, unita: 'pilota', stato: 'aperta', immagine: 'kart-muso.jpg',
    descrizione: 'Il freddo d’inverno, le marce e la pista di casa. Quattro categorie a cambio per aprire la stagione.',
    programma: [['Sabato 23', 'Verifiche tecniche e prove libere'], ['Domenica 24 · 8:30', 'Warm up'], ['9:30', 'Qualifiche'], ['13:00', 'Prefinali'], ['15:30', 'Finali e premiazione']],
    regole: ['Licenza ACI Sport e certificato medico validi.', 'Transponder personale o a noleggio in pista.', 'Pneumatici: un treno di slick punzonato.'] },
];
