// Configurazione di partenza di una sede (BASE-SEDE-01, 10/12/2026): le sedi vere create dalla Dashboard hanno solo dati generali e orari.
// Le voci che mancano si completano con questi valori (gli stessi di Pergusa in produzione), così ogni pagina del Manager si apre.
// Si salvano nel database solo quando il gestore salva la sede. Nessun invio, campagna o tracciamento reale è attivo.
export const CFG_BASE = {
 "mini": false,
 "grafica": {
  "foto": [],
  "logo": null,
  "copertina": null
 },
 "notifiche": {
  "gestore": {
   "sms": false,
   "email": true,
   "whatsapp": false
  },
  "conferma": {
   "sms": false,
   "email": true,
   "whatsapp": true
  },
  "modifica": {
   "sms": false,
   "email": true,
   "whatsapp": true
  },
  "promemoria": {
   "sms": false,
   "email": true,
   "whatsapp": true
  },
  "cancellazione": {
   "sms": false,
   "email": true,
   "whatsapp": true
  },
  "ringraziamento": {
   "sms": false,
   "email": true,
   "whatsapp": true
  }
 },
 "prenotazioni": {
  "tag": [
   "Compleanno",
   "Turista",
   "Pilota KartLab Pro",
   "Pagamento in pista"
  ],
  "campi": {
   "tag": true,
   "email": true,
   "occasione": true,
   "noteCliente": true,
   "notePrenotazione": true
  },
  "passo": 15,
  "turni": 1,
  "vista": "fasce",
  "piloti": 1,
  "regole": {
   "vip": "Evidenzia nella prenotazione",
   "noshow": "Avvisa dopo 2 mancate presentazioni",
   "restrizioni": "Avvisa l’operatore"
  },
  "conferma": "manuale",
  "marcatori": [
   "VIP",
   "Prima volta",
   "Gruppo aziendale",
   "Attenzione"
  ],
  "tipologia": "kart-390",
  "provenienza": "cassa",
  "aggiornamento": 60,
  "intervalloTimeline": 15,
  "orarioPreselezionato": "prossimo"
 },
 "tracciamenti": {
  "qr": [],
  "campagne": [],
  "provenienze": [
   {
    "id": "cassa",
    "nome": "Cassa",
    "gruppo": "circuito",
    "riserva": true,
    "tecnica": false
   },
   {
    "id": "telefono",
    "nome": "Telefono",
    "gruppo": "circuito",
    "riserva": true,
    "tecnica": false
   },
   {
    "id": "whatsapp",
    "nome": "WhatsApp del circuito",
    "gruppo": "circuito",
    "riserva": true,
    "tecnica": false
   },
   {
    "id": "sito",
    "nome": "Sito del circuito",
    "gruppo": "circuito",
    "tecnica": true
   },
   {
    "id": "social",
    "nome": "Social del circuito",
    "gruppo": "circuito",
    "tecnica": true
   },
   {
    "id": "google",
    "nome": "Link KeiPaddock sulla scheda Google",
    "gruppo": "keipro",
    "tecnica": true
   },
   {
    "id": "qr-circuito",
    "nome": "QR del circuito",
    "gruppo": "circuito",
    "tecnica": true
   },
   {
    "id": "portale",
    "nome": "Portale KeiPaddock",
    "gruppo": "keipro",
    "tecnica": true
   },
   {
    "id": "operatori",
    "nome": "Operatori turistici",
    "gruppo": "keipro",
    "tecnica": true
   },
   {
    "id": "campagne",
    "nome": "Campagne KeiPRO",
    "gruppo": "keipro",
    "tecnica": true
   },
   {
    "id": "qr-keipro",
    "nome": "QR KeiPRO",
    "gruppo": "keipro",
    "tecnica": true
   },
   {
    "id": "kartlabpro",
    "nome": "App KartLab Pro",
    "gruppo": "keipro",
    "tecnica": true
   },
   {
    "id": "ikerbs",
    "nome": "KeiPaddock",
    "gruppo": "keipro",
    "manuale": false,
    "tecnica": true
   }
  ],
  "integrazioni": [
   {
    "nome": "Collegamento scheda Google",
    "nota": "KEI-GOOGLE-01",
    "stato": "Non configurato"
   }
  ]
 }
};
