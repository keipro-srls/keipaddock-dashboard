(function(){
"use strict";
var SB_URL="https://kueahvxirppyjhfpmxii.supabase.co";
var SB_KEY="sb_publishable_PJDGlXFH-iT9u4RnIJrWRw_ROTpo6t1";
var POSTI=50;
var sb=null, USER=null, VIEW="panoramica", CACHE={};
var $=function(s,r){return (r||document).querySelector(s);};
var app=$("#app");
function esc(t){ return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function dt(x,ora){ if(!x) return "–"; var d=new Date(x); if(isNaN(d)) return esc(x); return d.toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"})+(ora?" "+d.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}):""); }
function eur(c){ return c==null?"–":(c/100).toLocaleString("it-IT",{style:"currency",currency:"EUR"}); }
function toast(t,ko){ var e=document.createElement("div"); e.className="toast"+(ko?" ko":""); e.textContent=t; document.body.appendChild(e); setTimeout(function(){e.remove();},ko?5200:2600); }
function db(){ return (window.KBOX_SBPROVA||sb).schema("karting"); } /* KBOX_SBPROVA: solo per i test */
window.KBOX_CLI=function(){ return window.KBOX_SBPROVA||sb; }; /* RENTAL-LANCIO: il client del Box per js/admin-rental.js */
window.KBOXDB=db; window.toast=toast; window.KBOXUSER=function(){ return USER; }; window.KBOXWA=function(m){ return waBox(m); }; window.KBOXNEWS=function(m){ return newsBox(m); };
function must(r){ if(r.error) throw r.error; return r.data; }
function errTxt(e){ var m=(e&&(e.message||e.details))||String(e); if(/permission|row-level|RLS|policy/i.test(m)) return "Permesso negato dal database: "+m; return m; }

/* ---------------- entità gestite ---------------- */
var STATI_MSG=["nuovo","letto","risposto","archiviato"], STATI_RIC=["nuova","in lavorazione","fatta","scartata"];
var ENT={
  fondatori:{t:"fondatori",pk:"numero",titolo:"Piloti fondatori",sub:"Chi ha pagato il posto da fondatore. Il nome compare sul sito solo se “Mostra” è acceso.",ord:["numero",true],
    cerca:["nome","email","categoria"],
    col:[["numero","#","num"],["nome","Nome"],["categoria","Categoria"],["mostra","Sul sito","sw"],["email","Email"],["importo_cent","Importo","eur"],["livemode","Modalità","mode"],["created_at","Data","dt"]],
    campi:[["nome","Nome mostrato"],["categoria","Categoria"],["email","Email"],["mostra","Mostra il nome sul sito","bool"],["livemode","Pagamento vero (live)","bool"],["stripe_session","Sessione Stripe","ro"],["stripe_subscription","Abbonamento Stripe","ro"],["importo_cent","Importo in centesimi","num"]],
    nuovo:false},
  abbonamenti:{t:"abbonamenti",pk:"stripe_subscription",titolo:"Abbonamenti",sub:"Aggiornati da Stripe a ogni rinnovo, disdetta o pagamento fallito.",ord:["updated_at",false],
    cerca:["email","stato","stripe_customer"],
    col:[["email","Email"],["piano","Livello"],["stato","Stato","stato"],["prezzo_cent","Prezzo","eur"],["durata_mesi","Mesi","num"],["fine_periodo","Rinnovo","dt"],["disdetta_a_fine","Disdetto","bool"],["fondatore_numero","Fondatore","num"],["livemode","Modalità","mode"]],
    campi:[["email","Email"],["stato","Stato","ro"],["prezzo_cent","Prezzo (centesimi)","ro"],["fine_periodo","Fine periodo","ro"],["disdetta_a_fine","Disdetto a fine periodo","ro"],["fondatore_numero","Numero fondatore","num"],["stripe_customer","Cliente Stripe","ro"],["stripe_subscription","Abbonamento Stripe","ro"]],
    nuovo:false},
  messaggi:{t:"messaggi",pk:"id",titolo:"Messaggi",sub:"Arrivano dal modulo “Scrivici” del sito. Copia anche nella casella kartlabpro@gmail.com.",ord:["created_at",false],
    cerca:["nome","cognome","email","oggetto","messaggio","citta"],filtro:["stato",STATI_MSG],
    col:[["stato","Stato","stato"],["created_at","Arrivato","dtt"],["nome","Da","nomecog"],["motivo","Motivo"],["oggetto","Oggetto","lung"],["citta","Città"]],
    campi:[["_msg","","msg"],["stato","Stato","sel",STATI_MSG],["nota","Nota interna","txt"]],
    nuovo:false,apri:function(r){ if(r.stato==="nuovo"){ r.stato="letto"; db().from("messaggi").update({stato:"letto"}).eq("id",r.id).then(function(){ conta(); }); } }},
  richieste:{t:"richieste",pk:"id",titolo:"Segnalazioni",sub:"Piste, telai o gomme che i piloti chiedono di aggiungere dall'app.",ord:["created_at",false],
    cerca:["tipo","nome","dettagli"],filtro:["stato",STATI_RIC],
    col:[["stato","Stato","stato"],["created_at","Data","dt"],["tipo","Tipo"],["nome","Cosa","lung"],["dettagli","Dettagli","lung"]],
    campi:[["tipo","Tipo","ro"],["nome","Cosa","ro"],["dettagli","Dettagli","ro"],["doc","Dati inviati","json"],["stato","Stato","sel",STATI_RIC]],
    nuovo:false},
  piste:{t:"cat_piste",pk:"id",titolo:"Catalogo piste",sub:"Le piste che vedono tutti i piloti nell'app. Spegni “Approvata” per nasconderne una senza cancellarla.",ord:["nome",true],
    cerca:["nome","citta","paese","regione","id"],filtro:["paese",null],
    col:[["approvato","Approvata","sw"],["nome","Nome"],["citta","Città"],["regione","Regione"],["paese","Paese"],["lunghezza_m","Lungh. m","num"],["omologazione","Omologazione","lung"]],
    campi:[["id","Codice (es. pista-del-lago-it)","idnew"],["nome","Nome"],["citta","Città"],["paese","Paese (IT, FR…)"],["regione","Regione"],["lat","Latitudine","num"],["lon","Longitudine","num"],["coord_precisione","Precisione coordinate"],["lunghezza_m","Lunghezza (m)","num"],["larghezza_m","Larghezza (m)"],["senso","Senso (orario/antiorario)"],["omologazione","Omologazione"],["valida_fino","Omologazione valida fino","date"],["sito","Sito web","l"],["fonte","Fonte","l"],["note","Note","txt"],["approvato","Approvata (visibile nell'app)","bool"]],
    nuovo:{approvato:true,paese:"IT"}},
  telai:{t:"cat_telai",pk:"id",titolo:"Catalogo telai",sub:"Marche e modelli di telaio. I dati tecnici sono in formato JSON.",ord:["marca",true],
    cerca:["marca","modello","id"],
    col:[["approvato","Approvato","sw"],["marca","Marca"],["modello","Modello"],["categorie","Categorie","arr"],["fonte","Fonte","lung"]],
    campi:[["id","Codice","idnew"],["marca","Marca"],["modello","Modello"],["categorie","Categorie (separate da virgola)","arr"],["dati","Dati tecnici (JSON)","json"],["fonte","Fonte","l"],["approvato","Approvato (visibile nell'app)","bool"]],
    nuovo:{approvato:true,dati:{}}},
  motori:{t:"cat_motori",pk:"id",titolo:"Catalogo motori",sub:"Motori con i dati base usati per carburazione e manutenzione.",ord:["marca",true],
    cerca:["marca","modello","categoria","id"],
    col:[["approvato","Approvato","sw"],["marca","Marca"],["modello","Modello"],["categoria","Categoria"],["fonte","Fonte","lung"]],
    campi:[["id","Codice","idnew"],["marca","Marca"],["modello","Modello"],["categoria","Categoria"],["dati","Dati tecnici (JSON)","json"],["fonte","Fonte","l"],["approvato","Approvato (visibile nell'app)","bool"]],
    nuovo:{approvato:true,dati:{}}},
  gare:{t:"eventi",pk:"id",titolo:"Gare",sub:"Il calendario che i piloti vedono in “Gare”. “Verificata” vuol dire controllata su una fonte ufficiale.",ord:["data_inizio",true],
    cerca:["titolo","serie","pista_nome","citta","regione","organizzatore"],filtro:["regione",null],dopo:true,
    col:[["pubblicato","Pubblicata","sw"],["data_inizio","Data","dt"],["titolo","Gara","lung"],["pista_nome","Pista"],["regione","Regione"],["categorie","Categorie","arr"],["verificato","Verificata","bool"]],
    campi:[["id","Codice (es. 2026-11-08-finale-trofeo)","idnew"],["titolo","Titolo","l"],["serie","Serie / campionato"],["zona","Zona"],["tipo","Tipo (gara, endurance, prove libere…)"],["livello","Livello"],["data_inizio","Data inizio","date"],["data_fine","Data fine","date"],["pista_id","Codice pista (dal catalogo)"],["pista_nome","Nome pista"],["citta","Città"],["regione","Regione"],["lat","Latitudine","num"],["lon","Longitudine","num"],["organizzatore","Organizzatore","l"],["categorie","Categorie (separate da virgola)","arr"],["stato","Stato (confermato/provvisorio/annullato)"],["fonte","Fonte","l"],["note","Note","txt"],["verificato","Verificata su fonte ufficiale","bool"],["pubblicato","Pubblicata nell'app","bool"]],
    nuovo:{pubblicato:true,verificato:false,stato:"confermato",categorie:[]}},
  codici:{t:"beta_codici",pk:"codice",titolo:"Codici beta",sub:"Chi attiva un codice ha il livello indicato gratis per i giorni indicati. Link da mandare: kartlabpro.com/app/?beta=CODICE",ord:["created_at",false],
    cerca:["codice","note"],
    col:[["attivo","Attivo","sw"],["codice","Codice"],["livello","Livello","num"],["giorni","Giorni","num"],["usati","Usati","num"],["max_usi","Massimo","num"],["note","Note","lung"]],
    campi:[["codice","Codice (maiuscole e numeri, es. BETA2026)","idup"],["livello","Livello (2 Base, 3 Racing, 4 Pro)","num"],["giorni","Giorni gratis","num"],["max_usi","Quante persone possono usarlo","num"],["usati","Già usato da","ro"],["attivo","Attivo","bool"],["note","Note","l"]],
    nuovo:{attivo:true,livello:4,giorni:90,max_usi:5}},
  blog:{t:"blog",pk:"id",titolo:"Blog",sub:"Gli articoli del blog del sito (kartlabpro.com/blog/). Quando ne pubblichi uno, va online e su Google entro un'ora. Nel testo: una riga vuota tra i paragrafi, ## per un titolo, - per un elenco, **parola** per il grassetto, [testo](https://…) per un link.",ord:["pubblicato_il",false],
    cerca:["titolo","descrizione","categoria","slug"],
    col:[["pubblicato","Pubblicato","sw"],["pubblicato_il","Data","dt"],["titolo","Titolo","lung"],["categoria","Categoria"]],
    campi:[["slug","Indirizzo (es. pressione-gomme-kart: diventa kartlabpro.com/blog/pressione-gomme-kart/)","idnew"],["titolo","Titolo (quello che si vede su Google, max 120)","l"],["descrizione","Descrizione per Google (20-170 caratteri)","l"],["categoria","Categoria","sel",["Gomme","Telemetria","Setup","Strategia","Piste","Motore","Guida","Novità"]],["copertina","Foto di copertina","sel",["/img/hero-1.webp","/img/hero-2.webp","/img/hero-3.webp","/img/box.webp","/img/volante.webp","/img/pressione.webp","/img/pilota.webp","/img/telefono.webp","/img/telefono-2.webp"]],["testo","Testo dell'articolo","txt"],["pubblicato","Pubblicato sul sito","bool"],["pubblicato_il","Pubblicato il","ro"]],
    nuovo:{pubblicato:false,categoria:"Gomme",copertina:"/img/hero-1.webp",testo:""}},
  classifiche:{t:"classifiche",pk:"id",titolo:"Classifiche",sub:"Classifiche per categoria. Se la categoria è di minorenni, i piloti vanno scritti solo con le iniziali.",ord:["serie",true],
    cerca:["serie","categoria","zona"],
    col:[["pubblicato","Pubblicata","sw"],["serie","Serie"],["zona","Zona"],["categoria","Categoria"],["anno","Anno","num"],["aggiornata_al","Aggiornata al"],["minori","Minori","bool"]],
    campi:[["id","Codice","idnew"],["serie","Serie"],["zona","Zona"],["categoria","Categoria"],["anno","Anno","num"],["aggiornata_al","Aggiornata al"],["righe","Classifica","righe"],["minori","Categoria di minorenni (solo iniziali)","bool"],["fonte","Fonte","l"],["verificato","Verificata","bool"],["pubblicato","Pubblicata nell'app","bool"]],
    nuovo:{pubblicato:true,verificato:false,minori:false,righe:[],anno:new Date().getFullYear()}}
};
var MENU=[["panoramica","Panoramica"],["videochiamate","📞 Videochiamate"],["sep"],["beta","Beta tester"],["codici","Codici beta"],["sep"],["news","News e notifiche"],["email","📤 Email inviate"],["blog","Blog"],["social","Social (FB e IG)"],["whatsapp","WhatsApp"],["sep"],["prodotti","Pro e Rental"],["fondatori","Fondatori"],["abbonamenti","Abbonamenti"],["team","Team"],["factory","Factory"],["preventivo","Preventivo team"],["amici","Invita un amico"],["powered","Powered by"],["affiliazioni","Affiliazioni QR"],["scout","KLP Scout"],["chat","Chat piloti"],["campione","Chiedi al campione"],["messaggi","Messaggi"],["lead","📥 Contatti Meta"],["richieste","Segnalazioni"],["sep"],["gare","Gare"],["classifiche","Classifiche"],["piste","Piste"],["tracciati","Tracciati piste"],["pistecoda","Piste segnalate"],["gokart","Go-kart dei piloti"],["telai","Telai"],["motori","Motori"],["sep"],["pagine","Pagine del sito"],["statistiche","Statistiche"],["sessioni","Sessioni in pista"],["utenti","Utenti"],["sistema","Sistema"]];
/* Box semplice (2/11/2026): 7 voci nel menu, dentro ogni voce le pagine di prima come schede in alto. */
var GRUPPI=[["oggi","Oggi",["panoramica"]],["persone","Persone",["utenti","beta","team","factory","scout","videochiamate","whatsapp","lead","messaggi","chat","richieste"]],["comunica","Comunicazione",["social","blog","news","email","campione"]],["pagamenti","Pagamenti",["prodotti","fondatori","abbonamenti","preventivo","codici","amici","powered","affiliazioni"]],["pistegare","Piste e gare",["gare","classifiche","piste","tracciati","pistecoda"]],["catalogo","Catalogo",["gokart","telai","motori"]],["sito","Sito e sistema",["pagine","statistiche","sessioni","sistema"]]];
/* BOX-UI-01 (30/11/2026, passo 1.1): menu stile Impostazioni con un'icona per sezione; le sezioni in SCHEDE si aprono su una griglia di schede.
   Si accendono una alla volta, con l'ok di Direzione: Oggi (la sua pagina) e Persone chiusi il 30/11 (BOX-UI-01 §1.2), poi Comunicazione (§2).
   Tre livelli, uguali in menu, schede e «Da fare»:
   «u» urgente = qualcuno aspetta una risposta (rosso, conta nel menu);
   «a» da gestire = lavoro normale (grigio, non conta nel menu);
   novità = solo una riga di testo nella scheda, si azzera aprendo la pagina (come prima). */
var SCHEDE=["persone","comunica"];
/* icone: una famiglia sola, a linee, monocromatica (colore del testo); la sezione attiva è rossa (BOX-UI-01 §1.2) */
var ICO={oggi:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',persone:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.8 2.7 2.6 3 5.2"/>',comunica:'<path d="M4 5h16v11H9l-5 4z"/>',pagamenti:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.5h18M7 15h4"/>',pistegare:'<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>',catalogo:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3.5v6M12 14.5v6M3.5 12h6M14.5 12h6"/>',sito:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',altro:'<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>'};
function ico(g){ return '<span class="bxa-ico" aria-hidden="true"><svg viewBox="0 0 24 24">'+(ICO[g]||"")+'</svg></span>'; }
var CHEV='<svg class="chev" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5l5 5-5 5"/></svg>', INDIETRO='<svg viewBox="0 0 8 13" aria-hidden="true"><path d="M6.5 1.5l-5 5 5 5"/></svg>';
/* navigazione da telefono (BOX-UI-01 §1.2, approvata da Direzione): barra in basso fissa con Oggi, Persone, Comunicazione, Pagamenti e Altro.
   Il menu a sinistra del computer resta com'è: la barra c'è solo sotto gli 860 px (css/box-ridisegno.css). */
var NAVB=true;
var ALTRO=["pistegare","catalogo","sito"];
/* stato condiviso dei conteggi: lo riempie conta() con letture già usate dal Box */
var STATO={O:{},B:{},chat:null,lead:null,pronto:false,wa:null};
function plur(n,a,b){ return n+" "+(n===1?a:b); }
function vociPersone(){ var B=STATO.B||{}, O=STATO.O||{}, L=[], add=function(p,l,n,t,s){ n=+n||0; if(n>0) L.push({p:p,l:l,n:n,t:t(n),s:s||""}); };
  add("videochiamate","u",B.videochiamate,function(n){ return plur(n,"videochiamata da confermare","videochiamate da confermare"); },"richieste dai piloti");
  add("messaggi","u",B.messaggi,function(n){ return plur(n,"messaggio da leggere","messaggi da leggere"); },"dal modulo del sito");
  add("chat","u",STATO.chat,function(n){ return plur(n,"conversazione da leggere","conversazioni da leggere"); },"chat con i piloti");
  add("richieste","a",B.richieste,function(n){ return plur(n,"segnalazione nuova","segnalazioni nuove"); },"piste, telai, gomme mancanti");
  add("lead","a",STATO.lead,function(n){ return plur(n,"contatto Meta da chiamare","contatti Meta da chiamare"); },"mai contattati");
  add("whatsapp","a",STATO.wa&&STATO.wa.n,function(n){ return plur(n,"contatto WhatsApp da scrivere","contatti WhatsApp da scrivere"); },"messaggio pronto nella pagina WhatsApp");
  return L; }
/* voci di Comunicazione (BOX-UI-01 §2): post non pubblicati (urgente); post da approvare, notizie da mandare, mail non consegnate, domande al campione (da gestire) */
function vociComunica(){ var O=STATO.O||{}, L=[], add=function(p,l,n,t,s,x){ n=+n||0; if(n>0) L.push(Object.assign({p:p,l:l,n:n,t:t(n),s:s||""},x||{})); };
  (O.social_errori||[]).forEach(function(x){ L.push({p:"social",l:"u",n:1,t:(CANALI[x.canale]||x.canale)+" non pubblicato: "+(x.testo||"storia"),s:corto(x.errore||""),post:[x.id]}); });
  add("social","a",STATO.soc,function(n){ return plur(n,"post da approvare","post da approvare"); },"in bozza");
  add("news","a",STATO.newsB,function(n){ return plur(n,"notizia in bozza da mandare","notizie in bozza da mandare"); },"");
  add("email","a",STATO.mail&&STATO.mail.ko,function(n){ return plur(n,"mail non consegnata nelle ultime 24 ore","mail non consegnate nelle ultime 24 ore"); },"rimbalzate, spam o non partite");
  add("campione","a",BADGE.campione,function(n){ return plur(n,"domanda al campione","domande al campione"); },"senza risposta");
  return L; }
/* altre voci di «Da fare»: pagamenti in sospeso (urgenti) */
function vociAltre(O){ var L=[]; O=O||{};
  if(+O.pagamenti_problemi>0) L.push({p:"abbonamenti",l:"u",n:+O.pagamenti_problemi,t:plur(+O.pagamenti_problemi,"pagamento in sospeso","pagamenti in sospeso"),s:"carta rifiutata: Stripe riprova"});
  return L; }
function vociTutte(){ var L=vociAltre(STATO.O).concat(vociComunica(),vociPersone()); return L.filter(function(x){ return x.l==="u"; }).concat(L.filter(function(x){ return x.l!=="u"; })); }
function somma(L,l){ return L.reduce(function(a,x){ return a+(x.l===l?x.n:0); },0); }
/* schede di Persone: [nome dell'unità, da dove viene il numero grande]. Numeri operativi dove il dato esiste; i totali solo dove non c'è niente da gestire */
/* una lettura in più non deve mai bloccare il resto: se manca o sbaglia, vale null */
/* account sintetici del collaudo Rental (RENTAL-01c): fuori da tutti i conteggi del Box, come da numeri_home */
function collaudo(email){ return /^kartlabpro\+collaudo-.*@gmail\.com$/i.test(String(email||"").trim()); }
function sicura(f){ try{ return Promise.resolve(f()).then(function(x){ return x; },function(){ return null; }); }catch(e){ return Promise.resolve(null); } }
function nowIso(){ return new Date().toISOString(); }
function contaQ(t,f){ return function(){ var q=db().from(t).select("*",{count:"exact",head:true}); if(f) q=f(q); return q.then(function(r){ return r&&!r.error&&typeof r.count==="number"?r.count:null; }); }; }
var SCHEDA={
  utenti:["iscritti",function(){ return STATO.pronto?STATO.O.iscritti_tot:undefined; }],
  beta:["attivi",contaQ("beta",function(q){ return q.gt("scade_il",nowIso()); })],
  team:["nell'app",contaQ("team",function(q){ return q.not("nascosto","is",true); })],
  factory:["team attivi",contaQ("team",function(q){ return q.eq("factory",true).or("factory_fine.is.null,factory_fine.gt."+nowIso()); })],
  scout:["attivi",contaQ("scout",function(q){ return q.eq("attivo",true); })],
  videochiamate:["in programma",function(){ return db().rpc("vc_admin_lista").then(function(r){ var L=r&&!r.error?r.data:null; return Array.isArray(L)?L.filter(function(x){ return x.stato==="confermata"&&new Date(x.quando)>new Date(); }).length:null; }); }],
  whatsapp:["da scrivere",function(){ return waConta(); }],
  lead:["da chiamare",function(){ return STATO.pronto?STATO.lead:undefined; }],
  messaggi:["da leggere",function(){ return STATO.pronto?(+STATO.B.messaggi||0):undefined; }],
  chat:["conversazioni da leggere",function(){ return STATO.pronto?STATO.chat:undefined; }],
  social:["da approvare",function(){ return STATO.pronto?(+STATO.soc||0):undefined; }],
  blog:["articoli pubblicati",contaQ("blog",function(q){ return q.eq("pubblicato",true); })],
  news:["da mandare",function(){ return STATO.pronto?(+STATO.newsB||0):undefined; }],
  email:["partite nelle ultime 24 ore",function(){ return STATO.pronto&&STATO.mail?STATO.mail.sent:undefined; }],
  campione:["da rispondere",function(){ return STATO.pronto?(+BADGE.campione||0):undefined; }],
  richieste:["aperte",contaQ("richieste",function(q){ return q.in("stato",["nuova","in lavorazione"]); })]};
/* il numero grande è già la cosa da gestire: niente doppione nel pallino, basta il punto */
var STESSO={whatsapp:1,lead:1,messaggi:1,chat:1,news:1,campione:1,social:"a"};
function stesso(x){ return STESSO[x.p]===1||STESSO[x.p]===x.l; }
var NOVITA_T={utenti:["nuovo","nuovi"],beta:["nuovo","nuovi"],team:["nuovo","nuovi"],scout:["nuovo","nuovi"]};
/* nota breve sotto il numero quando il pallino ha un numero suo */
var NOTA_B={videochiamate:["da confermare","da confermare"],richieste:["nuova","nuove"],social:["non pubblicato","non pubblicati"],email:["non consegnata","non consegnate"]};
/* il conto di WhatsApp chiede 7 letture: si fa solo quando serve (Persone, Oggi) e vale 2 minuti */
function waConta(){ var w=STATO.wa; if(w&&w.n!=null&&Date.now()-w.t<120000) return w.n;
  if(w&&w.p) return w.p;
  var p=sicura(function(){ return waLeggi().then(function(R0){ if(!R0[0]||R0[0].error) return null; return waDaScrivere(waUtenti(R0)); }); }).then(function(n){ STATO.wa={t:Date.now(),n:n}; ogFare(); riempiSchede(document,false); return n; });
  STATO.wa={t:0,n:null,p:p}; return p; }
function sezione(m,G){
  m.innerHTML='<section class="bxa-sez" id="sez-'+G[0]+'"><h1>'+esc(G[1])+'</h1><div class="bxa-griglia">'
    +G[2].map(function(p){ var s=SCHEDA[p]||[""]; return '<button type="button" class="bxa-t" data-sv="'+p+'" id="sch-'+p+'"><span class="k">'+esc(nomeV(p))+'</span><span class="bxa-v" data-cnt="'+p+'">—</span><span class="u">'+esc(s[0])+'</span><span class="nota" data-pn="'+p+'" hidden></span><span class="bxa-pal" data-pal="'+p+'" hidden></span></button>'; }).join("")+'</div></section>';
  m.querySelectorAll(".bxa-t[data-sv]").forEach(function(b){ b.onclick=function(){ vai(b.dataset.sv); }; });
  riempiSchede(m,true);
  if(G[0]==="comunica"&&window.prodottiComunica) window.prodottiComunica(m.querySelector(".bxa-sez")||m);
}
function riempiSchede(m,tutte){ m=m||document;
  m.querySelectorAll("[data-cnt]").forEach(function(e){ var p=e.dataset.cnt, f=SCHEDA[p]&&SCHEDA[p][1]; if(!f) return;
    var v; try{ v=f(); }catch(x){ return; }
    var metti=function(n){ if(n===undefined) return; e.textContent=n==null?"—":Number(n).toLocaleString("it-IT"); e.classList.toggle("zero",+n===0); };
    if(v&&typeof v.then==="function"){ if(tutte) v.then(metti,function(){}); } else metti(v); });
  var V={}; vociPersone().concat(vociComunica()).forEach(function(x){ var v=V[x.p];
    if(!v||(v.l==="a"&&x.l==="u")) V[x.p]=Object.assign({},x); else if(v.l===x.l){ v.n+=x.n; v.t=x.t; } });
  m.querySelectorAll("[data-pal]").forEach(function(e){ var x=V[e.dataset.pal]; e.hidden=!x; if(!x) return; e.className="bxa-pal lv-"+x.l+(stesso(x)?" punto":""); e.textContent=stesso(x)?"":(x.n>99?"99+":x.n); e.setAttribute("aria-label",x.t); });
  m.querySelectorAll("[data-pn]").forEach(function(e){ var p=e.dataset.pn, x=V[p], nv=+(STATO.B||{})[p]||0, t="";
    if(x&&!stesso(x)) t=NOTA_B[p]?plur(x.n,NOTA_B[p][0],NOTA_B[p][1]):x.t; else if(NOVITA_T[p]&&nv) t=plur(nv,NOVITA_T[p][0],NOVITA_T[p][1]);
    e.textContent=t; e.hidden=!t; e.className="nota"+(x&&x.l==="u"&&!stesso(x)?" lv-u":""); });
}
function gruppoDi(v){ for(var i=0;i<GRUPPI.length;i++){ if(GRUPPI[i][2].indexOf(v)>=0) return GRUPPI[i]; } return GRUPPI[0]; }
function nomeV(v){ var x=MENU.filter(function(m){ return m[0]===v; })[0]; return x?x[1].replace(/^[^A-Za-zÀ-ú]+/,""):v; }

/* ---------------- accesso ---------------- */
function login(msg){ document.body.classList.remove("bxa");
  app.innerHTML='<div class="acc"><form id="lg" novalidate><div class="kb"></div><div class="in"><a class="marchio" href="https://kartlabpro.com/" target="_blank" rel="noopener"><svg class="logo-kl" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 921 124" role="img" aria-label="KartLab Pro"><rect x="0" y="0" width="176.08" height="124.00" rx="19.84" fill="#262B2F"/><g transform="translate(26.31 16.12)"><g transform="scale(0.16684) translate(-140 -230)"><path d="M400 258H535L475 385L660 258H840L590 425L755 595L598 612L445 455L357 632L215 640Z" fill="#FFFFFF"/><path d="M235.0 678.0 L359.6 664.8 L286.0 745.0 L165.0 757.0 Z" fill="#E31B23"/><path d="M359.6 664.8 L484.2 651.6 L407.0 733.0 L286.0 745.0 Z" fill="#FFFFFF"/><path d="M484.2 651.6 L608.8 638.4 L528.0 721.0 L407.0 733.0 Z" fill="#E31B23"/><path d="M608.8 638.4 L733.4 625.2 L649.0 709.0 L528.0 721.0 Z" fill="#FFFFFF"/><path d="M733.4 625.2 L858.0 612.0 L770.0 697.0 L649.0 709.0 Z" fill="#E31B23"/></g></g><path d="M209.50270032315476 26.52725236363637H220.1017814152271V53.57664227999767L247.68614072424822 26.52725236363637H261.2609890629907L235.5155870412377 51.470200296399696L261.2609890629907 78.7870749090909H247.15117133158842L227.8922731958355 58.85946503251323L220.1017814152271 66.38247211679172V78.7870749090909H209.50270032315476Z" fill="currentColor"/><path d="M263.94 78.79L294.46 26.53L324.99 78.79L312.72 78.79L294.46 47.53L276.20 78.79Z" fill="currentColor"/><path d="M337.2961888417285 26.52725236363637H363.87748053951253Q369.8958862069353 26.52725236363637 374.3093836963787 27.781086877682785Q378.7228811858221 29.0349213917292 381.6317772584097 31.408848071657076Q384.5406733309974 33.78277475158495 385.96168578025004 37.1932046297912Q387.38269822950264 40.60363450799745 387.38269822950264 44.91682523631711Q387.38269822950264 47.82572130890479 386.6805509016366 50.45041489164195Q385.9784035737706 53.07510847437911 384.5239555374768 55.2818572191008Q383.06950750118295 57.488605963822486 380.8627587564613 59.21053869644623Q378.65601001173957 60.93247142906997 375.6802427650694 62.06928138847205L387.0483423590902 78.7870749090909H374.07533458709L364.24527199696615 63.94167426278136H363.944351713595L347.8952699338009 63.90823867574012V78.7870749090909H337.2961888417285ZM364.1449652358424 54.746887826441Q367.1541680695538 54.746887826441 369.41107019483735 54.044740498575Q371.6679723201209 53.34259317070901 373.1892915304972 52.07204086314198Q374.7106107408735 50.80148855557495 375.4629114493014 48.979249061827495Q376.21521215772924 47.15700956808004 376.21521215772924 44.91682523631711Q376.21521215772924 40.53676333391497 373.2060093240178 38.14611886046647Q370.1968064903064 35.75547438701798 364.1449652358424 35.75547438701798H347.8952699338009V54.746887826441Z" fill="currentColor"/><path d="M419.8499906700261 35.822345561100455H400.5576569472319V26.52725236363637H449.7414054848926V35.822345561100455H430.44907176209847V78.7870749090909H419.8499906700261Z" fill="currentColor"/><path d="M465.22341970846725 26.52725236363637H475.8225008005396V69.49198171162682H506.2154494210247V78.7870749090909H465.22341970846725Z" fill="currentColor"/><path d="M513.94 78.79L544.47 26.53L574.99 78.79L562.73 78.79L544.47 47.53L526.21 78.79Z" fill="currentColor"/><path d="M587.2994228429894 26.52725236363637H615.2181380224229Q620.3337828397323 26.52725236363637 624.1287219689127 27.6139089424766Q627.9236610980932 28.700565521316825 630.4313301261861 30.606393982667374Q632.9389991542789 32.51222244401792 634.159398081284 35.13691602675508Q635.3797970082892 37.76160960949224 635.3797970082892 40.80424803024487Q635.3797970082892 45.786150499389294 632.2368518264129 49.53093624800792Q635.8478952268665 51.670813818647126 637.6199813400522 55.08124369685338Q639.3920674532377 58.49167357505962 639.3920674532377 62.83829989042052Q639.3920674532377 66.48277887791542 638.1716685262326 69.42511053754434Q636.9512695992274 72.36744219717326 634.4603183646552 74.45716638725062Q631.969367130083 76.54689057732797 628.1744280009025 77.66698274320945Q624.3794888717221 78.7870749090909 619.2304084673714 78.7870749090909H587.2994228429894ZM619.2972796414539 46.588604588379Q620.6681387101446 46.588604588379 621.9721266047529 46.68891134950271Q624.2123109365158 44.549033778863496 624.2123109365158 41.807315641482006Q624.2123109365158 38.9652907429768 621.9888443982735 37.410535945559246Q619.7653778600312 35.855781148141695 615.4856227187528 35.855781148141695H597.8985039350617V46.588604588379ZM619.4978931637013 69.5588528857093Q623.7776483049797 69.5588528857093 626.001114843222 67.71989559844123Q628.2245813814643 65.88093831117315 628.2245813814643 62.53737960704938Q628.2245813814643 59.19382090292561 626.001114843222 57.321428028616296Q623.7776483049797 55.44903515430698 619.4978931637013 55.44903515430698H597.8985039350617V69.5588528857093Z" fill="currentColor"/><path d="M668.4158287843841 26.52725236363637H695.966752506364Q701.9851581737867 26.52725236363637 706.3986556632301 27.831240258244645Q710.8121531526734 29.135228152852918 713.7210492252611 31.592743800383886Q716.6299452978488 34.050259447914854 718.0509577471014 37.59443167428606Q719.471970196354 41.13860390065725 719.471970196354 45.585536977141864Q719.471970196354 49.76498535729658 718.0676755406221 53.309157583667776Q716.6633808848901 56.85332981003897 713.771202605823 59.44458780573489Q710.8790243267559 62.03584580143081 706.4655268373126 63.49029383772465Q702.0520293478692 64.94474187401849 696.0336236804463 64.94474187401849L679.0149098764564 64.91130628697726V78.7870749090909H668.4158287843841ZM696.2342372026939 55.749955437678125Q699.2434400364052 55.749955437678125 701.5003421616888 55.03109031629151Q703.7572442869723 54.312225194904904 705.2785634973486 52.991519506776015Q706.7998827077249 51.670813818647126 707.5521834161527 49.781703150817194Q708.3044841245807 47.89259248298727 708.3044841245807 45.585536977141864Q708.3044841245807 40.93799037840982 705.2785634973486 38.3467323827139Q702.2526428701166 35.75547438701798 696.2342372026939 35.75547438701798H679.0149098764564V55.749955437678125Z" fill="#E31B23"/><path d="M735.2214691162586 26.52725236363637H761.8027608140426Q767.8211664814653 26.52725236363637 772.2346639709087 27.781086877682785Q776.6481614603521 29.0349213917292 779.5570575329398 31.408848071657076Q782.4659536055275 33.78277475158495 783.88696605478 37.1932046297912Q785.3079785040327 40.60363450799745 785.3079785040327 44.91682523631711Q785.3079785040327 47.82572130890479 784.6058311761667 50.45041489164195Q783.9036838483007 53.07510847437911 782.4492358120069 55.2818572191008Q780.994787775713 57.488605963822486 778.7880390309913 59.21053869644623Q776.5812902862697 60.93247142906997 773.6055230395995 62.06928138847205L784.9736226336203 78.7870749090909H772.0006148616201L762.1705522714961 63.94167426278136H761.8696319881251L745.8205502083309 63.90823867574012V78.7870749090909H735.2214691162586ZM762.0702455103725 54.746887826441Q765.0794483440839 54.746887826441 767.3363504693674 54.044740498575Q769.593252594651 53.34259317070901 771.1145718050273 52.07204086314198Q772.6358910154036 50.80148855557495 773.3881917238314 48.979249061827495Q774.1404924322593 47.15700956808004 774.1404924322593 44.91682523631711Q774.1404924322593 40.53676333391497 771.1312895985479 38.14611886046647Q768.1220867648365 35.75547438701798 762.0702455103725 35.75547438701798H745.8205502083309V54.746887826441Z" fill="#E31B23"/><path d="M798.9510354403393 52.50670349467807Q798.9510354403393 46.588604588379 801.1243485980197 41.673573293317055Q803.2976617557001 36.75854199825511 807.2263432330456 33.231087565404536Q811.155024710391 29.703633132553954 816.6551787786746 27.76436908416217Q822.1553328469582 25.825105035770385 828.8424502552058 25.825105035770385Q835.4961320764121 25.825105035770385 841.0130039382163 27.76436908416217Q846.5298758000205 29.703633132553954 850.4585572773659 33.231087565404536Q854.3872387547113 36.75854199825511 856.5605519123918 41.673573293317055Q858.7338650700723 46.588604588379 858.7338650700723 52.50670349467807Q858.7338650700723 58.45823798801838 856.5605519123918 63.42342266364218Q854.3872387547113 68.38860733926597 850.4585572773659 71.96621515267842Q846.5298758000205 75.54382296609084 841.0130039382163 77.53324039504449Q835.4961320764121 79.52265782399813 828.8424502552058 79.52265782399813Q822.1553328469582 79.52265782399813 816.6551787786746 77.53324039504449Q811.155024710391 75.54382296609084 807.2263432330456 71.96621515267842Q803.2976617557001 68.38860733926597 801.1243485980197 63.42342266364218Q798.9510354403393 58.45823798801838 798.9510354403393 52.50670349467807ZM809.5501165324116 52.50670349467807Q809.5501165324116 56.55240952666783 811.0045645687055 59.79566146966789Q812.4590126049993 63.038913412667945 815.0502706006953 65.32925112499272Q817.6415285963911 67.61958883731751 821.1689830292416 68.8567055578433Q824.6964374620923 70.0938222783691 828.8424502552058 70.0938222783691Q832.9884630483192 70.0938222783691 836.5159174811698 68.8567055578433Q840.0433719140204 67.61958883731751 842.6179121161957 65.32925112499272Q845.192452318371 63.038913412667945 846.6636181481855 59.79566146966789Q848.134783978 56.55240952666783 848.134783978 52.50670349467807Q848.134783978 48.46099746268831 846.6636181481855 45.25118110672949Q845.192452318371 42.04136475077067 842.6179121161957 39.81789821252836Q840.0433719140204 37.59443167428606 836.5159174811698 36.42418612784273Q832.9884630483192 35.25394058139941 828.8424502552058 35.25394058139941Q824.6964374620923 35.25394058139941 821.1689830292416 36.42418612784273Q817.6415285963911 37.59443167428606 815.0502706006953 39.81789821252836Q812.4590126049993 42.04136475077067 811.0045645687055 45.25118110672949Q809.5501165324116 48.46099746268831 809.5501165324116 52.50670349467807Z" fill="#E31B23"/><text x="873.1" y="52" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="30" letter-spacing="1" fill="currentColor">TM</text></svg></a><h1>Box di controllo</h1><p>Entra con lo stesso account che usi nell\'app.</p>'
   +'<label>Email<input name="e" type="email" autocomplete="username" required></label><label>Password<input name="p" type="password" autocomplete="current-password" required></label>'
   +'<p class="err" id="lgE">'+esc(msg||"")+'</p><button class="btn p" type="submit" style="justify-content:center;padding:11px">Entra</button></div></form></div>';
  $("#lg").addEventListener("submit",function(ev){ ev.preventDefault(); var f=ev.target; $("#lgE").textContent="";
    sb.auth.signInWithPassword({email:f.e.value.trim(),password:f.p.value}).then(function(r){ if(r.error){ $("#lgE").textContent=/invalid/i.test(r.error.message)?"Email o password sbagliate.":r.error.message; return; } avvia(r.data.user); }); });
}
function avvia(u){ window.KADMIN_ID=u&&u.id;
  USER=u;
  sb.schema("karting").rpc("is_admin").then(function(r){
    if(r.error||!r.data){ sb.auth.signOut(); login("Questo account non è amministratore di KartLab Pro."); return; }
    guscio(); vai(location.hash.replace("#","")||"panoramica");
  });
}
function guscio(){ document.body.classList.add("bxa"); document.body.classList.toggle("nav-basso",NAVB);
  app.innerHTML='<header class="top"><div class="in"><a class="marchio" href="https://kartlabpro.com/" target="_blank" rel="noopener"><svg class="logo-kl" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 921 124" role="img" aria-label="KartLab Pro"><rect x="0" y="0" width="176.08" height="124.00" rx="19.84" fill="#262B2F"/><g transform="translate(26.31 16.12)"><g transform="scale(0.16684) translate(-140 -230)"><path d="M400 258H535L475 385L660 258H840L590 425L755 595L598 612L445 455L357 632L215 640Z" fill="#FFFFFF"/><path d="M235.0 678.0 L359.6 664.8 L286.0 745.0 L165.0 757.0 Z" fill="#E31B23"/><path d="M359.6 664.8 L484.2 651.6 L407.0 733.0 L286.0 745.0 Z" fill="#FFFFFF"/><path d="M484.2 651.6 L608.8 638.4 L528.0 721.0 L407.0 733.0 Z" fill="#E31B23"/><path d="M608.8 638.4 L733.4 625.2 L649.0 709.0 L528.0 721.0 Z" fill="#FFFFFF"/><path d="M733.4 625.2 L858.0 612.0 L770.0 697.0 L649.0 709.0 Z" fill="#E31B23"/></g></g><path d="M209.50270032315476 26.52725236363637H220.1017814152271V53.57664227999767L247.68614072424822 26.52725236363637H261.2609890629907L235.5155870412377 51.470200296399696L261.2609890629907 78.7870749090909H247.15117133158842L227.8922731958355 58.85946503251323L220.1017814152271 66.38247211679172V78.7870749090909H209.50270032315476Z" fill="currentColor"/><path d="M263.94 78.79L294.46 26.53L324.99 78.79L312.72 78.79L294.46 47.53L276.20 78.79Z" fill="currentColor"/><path d="M337.2961888417285 26.52725236363637H363.87748053951253Q369.8958862069353 26.52725236363637 374.3093836963787 27.781086877682785Q378.7228811858221 29.0349213917292 381.6317772584097 31.408848071657076Q384.5406733309974 33.78277475158495 385.96168578025004 37.1932046297912Q387.38269822950264 40.60363450799745 387.38269822950264 44.91682523631711Q387.38269822950264 47.82572130890479 386.6805509016366 50.45041489164195Q385.9784035737706 53.07510847437911 384.5239555374768 55.2818572191008Q383.06950750118295 57.488605963822486 380.8627587564613 59.21053869644623Q378.65601001173957 60.93247142906997 375.6802427650694 62.06928138847205L387.0483423590902 78.7870749090909H374.07533458709L364.24527199696615 63.94167426278136H363.944351713595L347.8952699338009 63.90823867574012V78.7870749090909H337.2961888417285ZM364.1449652358424 54.746887826441Q367.1541680695538 54.746887826441 369.41107019483735 54.044740498575Q371.6679723201209 53.34259317070901 373.1892915304972 52.07204086314198Q374.7106107408735 50.80148855557495 375.4629114493014 48.979249061827495Q376.21521215772924 47.15700956808004 376.21521215772924 44.91682523631711Q376.21521215772924 40.53676333391497 373.2060093240178 38.14611886046647Q370.1968064903064 35.75547438701798 364.1449652358424 35.75547438701798H347.8952699338009V54.746887826441Z" fill="currentColor"/><path d="M419.8499906700261 35.822345561100455H400.5576569472319V26.52725236363637H449.7414054848926V35.822345561100455H430.44907176209847V78.7870749090909H419.8499906700261Z" fill="currentColor"/><path d="M465.22341970846725 26.52725236363637H475.8225008005396V69.49198171162682H506.2154494210247V78.7870749090909H465.22341970846725Z" fill="currentColor"/><path d="M513.94 78.79L544.47 26.53L574.99 78.79L562.73 78.79L544.47 47.53L526.21 78.79Z" fill="currentColor"/><path d="M587.2994228429894 26.52725236363637H615.2181380224229Q620.3337828397323 26.52725236363637 624.1287219689127 27.6139089424766Q627.9236610980932 28.700565521316825 630.4313301261861 30.606393982667374Q632.9389991542789 32.51222244401792 634.159398081284 35.13691602675508Q635.3797970082892 37.76160960949224 635.3797970082892 40.80424803024487Q635.3797970082892 45.786150499389294 632.2368518264129 49.53093624800792Q635.8478952268665 51.670813818647126 637.6199813400522 55.08124369685338Q639.3920674532377 58.49167357505962 639.3920674532377 62.83829989042052Q639.3920674532377 66.48277887791542 638.1716685262326 69.42511053754434Q636.9512695992274 72.36744219717326 634.4603183646552 74.45716638725062Q631.969367130083 76.54689057732797 628.1744280009025 77.66698274320945Q624.3794888717221 78.7870749090909 619.2304084673714 78.7870749090909H587.2994228429894ZM619.2972796414539 46.588604588379Q620.6681387101446 46.588604588379 621.9721266047529 46.68891134950271Q624.2123109365158 44.549033778863496 624.2123109365158 41.807315641482006Q624.2123109365158 38.9652907429768 621.9888443982735 37.410535945559246Q619.7653778600312 35.855781148141695 615.4856227187528 35.855781148141695H597.8985039350617V46.588604588379ZM619.4978931637013 69.5588528857093Q623.7776483049797 69.5588528857093 626.001114843222 67.71989559844123Q628.2245813814643 65.88093831117315 628.2245813814643 62.53737960704938Q628.2245813814643 59.19382090292561 626.001114843222 57.321428028616296Q623.7776483049797 55.44903515430698 619.4978931637013 55.44903515430698H597.8985039350617V69.5588528857093Z" fill="currentColor"/><path d="M668.4158287843841 26.52725236363637H695.966752506364Q701.9851581737867 26.52725236363637 706.3986556632301 27.831240258244645Q710.8121531526734 29.135228152852918 713.7210492252611 31.592743800383886Q716.6299452978488 34.050259447914854 718.0509577471014 37.59443167428606Q719.471970196354 41.13860390065725 719.471970196354 45.585536977141864Q719.471970196354 49.76498535729658 718.0676755406221 53.309157583667776Q716.6633808848901 56.85332981003897 713.771202605823 59.44458780573489Q710.8790243267559 62.03584580143081 706.4655268373126 63.49029383772465Q702.0520293478692 64.94474187401849 696.0336236804463 64.94474187401849L679.0149098764564 64.91130628697726V78.7870749090909H668.4158287843841ZM696.2342372026939 55.749955437678125Q699.2434400364052 55.749955437678125 701.5003421616888 55.03109031629151Q703.7572442869723 54.312225194904904 705.2785634973486 52.991519506776015Q706.7998827077249 51.670813818647126 707.5521834161527 49.781703150817194Q708.3044841245807 47.89259248298727 708.3044841245807 45.585536977141864Q708.3044841245807 40.93799037840982 705.2785634973486 38.3467323827139Q702.2526428701166 35.75547438701798 696.2342372026939 35.75547438701798H679.0149098764564V55.749955437678125Z" fill="#E31B23"/><path d="M735.2214691162586 26.52725236363637H761.8027608140426Q767.8211664814653 26.52725236363637 772.2346639709087 27.781086877682785Q776.6481614603521 29.0349213917292 779.5570575329398 31.408848071657076Q782.4659536055275 33.78277475158495 783.88696605478 37.1932046297912Q785.3079785040327 40.60363450799745 785.3079785040327 44.91682523631711Q785.3079785040327 47.82572130890479 784.6058311761667 50.45041489164195Q783.9036838483007 53.07510847437911 782.4492358120069 55.2818572191008Q780.994787775713 57.488605963822486 778.7880390309913 59.21053869644623Q776.5812902862697 60.93247142906997 773.6055230395995 62.06928138847205L784.9736226336203 78.7870749090909H772.0006148616201L762.1705522714961 63.94167426278136H761.8696319881251L745.8205502083309 63.90823867574012V78.7870749090909H735.2214691162586ZM762.0702455103725 54.746887826441Q765.0794483440839 54.746887826441 767.3363504693674 54.044740498575Q769.593252594651 53.34259317070901 771.1145718050273 52.07204086314198Q772.6358910154036 50.80148855557495 773.3881917238314 48.979249061827495Q774.1404924322593 47.15700956808004 774.1404924322593 44.91682523631711Q774.1404924322593 40.53676333391497 771.1312895985479 38.14611886046647Q768.1220867648365 35.75547438701798 762.0702455103725 35.75547438701798H745.8205502083309V54.746887826441Z" fill="#E31B23"/><path d="M798.9510354403393 52.50670349467807Q798.9510354403393 46.588604588379 801.1243485980197 41.673573293317055Q803.2976617557001 36.75854199825511 807.2263432330456 33.231087565404536Q811.155024710391 29.703633132553954 816.6551787786746 27.76436908416217Q822.1553328469582 25.825105035770385 828.8424502552058 25.825105035770385Q835.4961320764121 25.825105035770385 841.0130039382163 27.76436908416217Q846.5298758000205 29.703633132553954 850.4585572773659 33.231087565404536Q854.3872387547113 36.75854199825511 856.5605519123918 41.673573293317055Q858.7338650700723 46.588604588379 858.7338650700723 52.50670349467807Q858.7338650700723 58.45823798801838 856.5605519123918 63.42342266364218Q854.3872387547113 68.38860733926597 850.4585572773659 71.96621515267842Q846.5298758000205 75.54382296609084 841.0130039382163 77.53324039504449Q835.4961320764121 79.52265782399813 828.8424502552058 79.52265782399813Q822.1553328469582 79.52265782399813 816.6551787786746 77.53324039504449Q811.155024710391 75.54382296609084 807.2263432330456 71.96621515267842Q803.2976617557001 68.38860733926597 801.1243485980197 63.42342266364218Q798.9510354403393 58.45823798801838 798.9510354403393 52.50670349467807ZM809.5501165324116 52.50670349467807Q809.5501165324116 56.55240952666783 811.0045645687055 59.79566146966789Q812.4590126049993 63.038913412667945 815.0502706006953 65.32925112499272Q817.6415285963911 67.61958883731751 821.1689830292416 68.8567055578433Q824.6964374620923 70.0938222783691 828.8424502552058 70.0938222783691Q832.9884630483192 70.0938222783691 836.5159174811698 68.8567055578433Q840.0433719140204 67.61958883731751 842.6179121161957 65.32925112499272Q845.192452318371 63.038913412667945 846.6636181481855 59.79566146966789Q848.134783978 56.55240952666783 848.134783978 52.50670349467807Q848.134783978 48.46099746268831 846.6636181481855 45.25118110672949Q845.192452318371 42.04136475077067 842.6179121161957 39.81789821252836Q840.0433719140204 37.59443167428606 836.5159174811698 36.42418612784273Q832.9884630483192 35.25394058139941 828.8424502552058 35.25394058139941Q824.6964374620923 35.25394058139941 821.1689830292416 36.42418612784273Q817.6415285963911 37.59443167428606 815.0502706006953 39.81789821252836Q812.4590126049993 42.04136475077067 811.0045645687055 45.25118110672949Q809.5501165324116 48.46099746268831 809.5501165324116 52.50670349467807Z" fill="#E31B23"/><text x="873.1" y="52" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="30" letter-spacing="1" fill="currentColor">TM</text></svg><small>Box di controllo</small></a><button type="button" class="burger" id="burger" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span id="burgerT">Menu</span></button><div class="chi"><span>'+esc(USER.email)+'</span><a class="btn" href="https://kartlabpro.com/diretta/box/" target="_blank" rel="noopener" title="Diretta ai box: kart in pista sulla mappa (DIR-01)">Diretta</a><a class="btn" href="https://kartlabpro.com/app/" target="_blank" rel="noopener">App</a><button class="btn" id="esci" type="button">Esci</button></div></div><div class="kb"></div></header>'
   +'<div class="lay"><nav class="side" id="menu" aria-label="Sezioni"><div class="bxa-gr">'+GRUPPI.map(function(g){ return '<button type="button" data-v="'+g[2][0]+'" data-g="'+g[0]+'">'+ico(g[0])+'<span class="lb">'+g[1]+'</span><span class="n" data-n="'+g[0]+'" hidden></span>'+CHEV+'</button>'; }).join("")+(NAVB?'<button type="button" class="bxa-altro-b" id="bxaAltro" aria-expanded="false">'+ico("altro")+'<span class="lb">Altro</span></button>':'')+'</div><a class="ext" href="https://mail.google.com/mail/u/?authuser=kartlabpro@gmail.com" target="_blank" rel="noopener" title="Apre la casella kartlabpro@gmail.com in una nuova scheda">Gmail <span aria-hidden="true">↗</span></a></nav><main id="main"></main></div>'
   +'<div class="pan" id="pan" hidden></div>';
  $("#esci").onclick=function(){ sb.auth.signOut().then(function(){ login(); }); };
  $("#menu").addEventListener("click",function(e){ var ab=e.target.closest("#bxaAltro"); if(ab){ var on=!document.body.classList.contains("altro-on"); document.body.classList.toggle("altro-on",on); ab.setAttribute("aria-expanded",on?"true":"false"); return; }
    document.body.classList.remove("altro-on"); var b=e.target.closest("[data-v]"); if(b&&SCHEDE.indexOf(b.dataset.g)>=0){ chiudiMenu(); vai("sez-"+b.dataset.g); return; } if(b){ chiudiMenu(); var u=null; try{ u=localStorage.getItem("box-g-"+b.dataset.g); }catch(x){} vai(u&&gruppoDi(u)[0]===b.dataset.g?u:b.dataset.v); } });
  var bg=$("#burger"); function chiudiMenu(){ document.body.classList.remove("menu-on"); bg.setAttribute("aria-expanded","false"); }
  bg.onclick=function(){ var t=document.querySelector(".top"); if(t) document.documentElement.style.setProperty("--toph",t.getBoundingClientRect().height+"px"); var on=!document.body.classList.contains("menu-on"); document.body.classList.toggle("menu-on",on); bg.setAttribute("aria-expanded",on?"true":"false"); };
  document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&document.body.classList.contains("menu-on")){ chiudiMenu(); bg.focus(); } });
  /* barra in basso in prova: il foglio «Altro» si chiude toccando fuori o con Esc */
  document.addEventListener("click",function(e){ if(document.body.classList.contains("altro-on")&&!e.target.closest("#menu")){ document.body.classList.remove("altro-on"); var ab=document.getElementById("bxaAltro"); if(ab) ab.setAttribute("aria-expanded","false"); } });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&document.body.classList.contains("altro-on")){ document.body.classList.remove("altro-on"); var ab=document.getElementById("bxaAltro"); if(ab){ ab.setAttribute("aria-expanded","false"); ab.focus(); } } });
  conta();
}
function vai(v){ var SZ=/^sez-/.test(v)&&SCHEDE.indexOf(v.slice(4))>=0?v.slice(4):null;
  if(SZ){ VIEW=v; try{ history.replaceState(null,"","#"+v); }catch(e){} var GZ=GRUPPI.filter(function(g){ return g[0]===SZ; })[0];
    document.querySelectorAll("#menu [data-g]").forEach(function(b){ b.setAttribute("aria-current",b.dataset.g===SZ?"page":"false"); });
    var btz=document.getElementById("burgerT"); if(btz) btz.textContent=GZ[1]; window.scrollTo(0,0); vistoMenu(); sezione($("#main"),GZ); return; }
  if(!ENT[v]&&["panoramica","utenti","sistema","beta","news","whatsapp","statistiche","sessioni","chat","team","factory","amici","pagine","social","tracciati","preventivo","gokart","videochiamate","scout","lead","email","campione","pistecoda","prodotti","powered","affiliazioni"].indexOf(v)<0) v="panoramica"; VIEW=v; try{ history.replaceState(null,"","#"+v); }catch(e){}
  var G=gruppoDi(v); try{ localStorage.setItem("box-g-"+G[0],v); }catch(e){}
  visto(v);
  document.querySelectorAll("#menu [data-g]").forEach(function(b){ b.setAttribute("aria-current",b.dataset.g===G[0]?"page":"false"); });
  var bt=document.getElementById("burgerT"); if(bt) bt.textContent=G[1]; vistoMenu();
  var mm=$("#main"); mm.innerHTML=(SCHEDE.indexOf(G[0])>=0?'<button type="button" class="bxa-ind" data-sez="'+G[0]+'">'+INDIETRO+esc(G[1])+'</button>':'')+(G[2].length>1&&SCHEDE.indexOf(G[0])<0?'<div class="gtabs" role="tablist">'+G[2].map(function(x){ return '<button type="button" role="tab" data-sv="'+x+'" aria-selected="'+(x===v)+'">'+esc(nomeV(x))+'<sup class="tn" data-tn="'+x+'" hidden></sup></button>'; }).join("")+'</div>':'')+'<div id="vbody" class="v-'+v+(SCHEDE.indexOf(G[0])>=0?' bxa-int':'')+'"><div class="vuoto">Carico…</div></div>';
  mm.querySelectorAll("[data-sv]").forEach(function(b){ b.onclick=function(){ vai(b.dataset.sv); }; });
  var ind=mm.querySelector("[data-sez]"); if(ind) ind.onclick=function(){ vai("sez-"+ind.dataset.sez); };
  mostraBadge();
  var m=$("#vbody"); window.scrollTo(0,0);
  if(v==="videochiamate"){ vcBox(m); return; }
  if(v==="email"){ if(window.emailBox) window.emailBox(m); else m.innerHTML='<div class="vuoto">Modulo email non caricato</div>'; return; }
  if(v==="lead"){ if(window.leadBox) window.leadBox(m); else m.innerHTML='<div class="vuoto">Modulo contatti non caricato</div>'; return; }
  if(v==="pistecoda"){ if(window.pisteCodaBox){ window.pisteCodaBox(m); return; }
    /* aperto direttamente su #pistecoda: il modulo (defer) può arrivare dopo; si aspetta il caricamento della pagina */
    m.innerHTML='<div class="vuoto">Carico…</div>';
    var pcRiprova=function(){ if(VIEW!=="pistecoda") return; if(window.pisteCodaBox) window.pisteCodaBox(m); else m.innerHTML='<div class="vuoto">Modulo piste segnalate non caricato</div>'; };
    if(document.readyState==="complete") setTimeout(pcRiprova,0); else window.addEventListener("load",pcRiprova,{once:true});
    return; }
  if(v==="prodotti"||v==="powered"||v==="affiliazioni"){ var fz={prodotti:"prodottiBox",powered:"poweredBox",affiliazioni:"affiliazioniBox"}[v], vz=v; /* RENTAL-LANCIO: js/admin-rental.js */
    var apriR=function(){ if(VIEW!==vz) return; if(window[fz]) window[fz](m); else m.innerHTML='<div class="vuoto">Modulo Pro e Rental non caricato</div>'; };
    if(window[fz]||document.readyState==="complete") apriR(); else { m.innerHTML='<div class="vuoto">Carico…</div>'; window.addEventListener("load",apriR,{once:true}); }
    return; }
  if(v==="factory"){ var apriF=function(){ if(VIEW!=="factory") return; if(window.factoryBox) window.factoryBox(m); else m.innerHTML='<div class="vuoto">Modulo Factory non caricato</div>'; }; /* FACTORY-GESTIONE-01: js/admin-factory.js */
    if(window.factoryBox||document.readyState==="complete") apriF(); else { m.innerHTML='<div class="vuoto">Carico…</div>'; window.addEventListener("load",apriF,{once:true}); }
    return; }
  if(v==="scout"){ if(window.scoutBox) window.scoutBox(m); else m.innerHTML='<div class="vuoto">Modulo scout non caricato</div>'; return; }
  (v==="panoramica"?panoramica:v==="campione"?campioneBox:v==="utenti"?utenti:v==="sistema"?sistema:v==="beta"?betaTester:v==="news"?newsBox:v==="whatsapp"?waSez:v==="gokart"?gokartBox:v==="statistiche"?statistiche:v==="sessioni"?sessioni:v==="chat"?chatBox:v==="team"?teamBox:v==="amici"?amiciBox:v==="pagine"?pagineBox:v==="social"?socialBox:v==="preventivo"?function(m){ if(window.preventivoBox) window.preventivoBox(m); else m.innerHTML='<div class="vuoto">Modulo preventivo non caricato</div>'; }:v==="tracciati"?function(m){ if(window.tracciatiBox) window.tracciatiBox(m); else m.innerHTML='<div class="vuoto">Modulo tracciati non caricato</div>'; }:lista)(m,v); }
var NOMIP={home:"Home",pista:"In pista",piste:"Piste",linee:"Traiettorie",analisi:"Analisi",tel:"Confronta giri",storico:"Uscite",kart:"Il mio kart",setup:"Setup",manut:"Manutenzione",mag:"Magazzino",gom:"Gomme",cal:"Calendario",gare:"Gare",classifiche:"Classifiche",camp:"Campionato",costi:"Costi",profilo:"Profilo"};
/* Videochiamate one to one, come un'agenda: scegli il giorno, vedi tutti gli orari (9:00-20:30, ogni mezz'ora, 20 minuti).
   Tocchi un orario: crei un appuntamento (es. preso al telefono), chiudi l'orario o una fascia, o rispondi a una richiesta.
   Le richieste arrivano dall'app (karting.videochiamate); conferma = evento su Google Calendar di kartlabpro@gmail.com con link Meet. */
var VCST={g:null,ap:null,sel:false,S:{},GS:{}};
function vcBox(m){
  var STATI={richiesta:["Da rispondere","#E31B23"],confermata:["Confermata","#2a9d5c"],proposta:["Proposto altro orario","#C77700"],rifiutata:["Rifiutata","#9AA2A7"],annullata:["Annullata","#9AA2A7"],fatta:["Fatta","#9AA2A7"]};
  var z=function(n){ return String(n).padStart(2,"0"); };
  var hm=function(x){ var d=new Date(x); return z(d.getHours())+":"+z(d.getMinutes()); };
  var dq=function(x){ var d=new Date(x); return d.toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"})+" alle "+hm(d); };
  var loc=function(x){ var d=new Date(x); return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes()); };
  var g0=function(x){ var d=new Date(x); d.setHours(0,0,0,0); return d.getTime(); };
  Promise.all([db().rpc("vc_admin_lista"),db().rpc("vc_admin_chiusura",{p_azione:"lista"})]).then(function(RR){
    var r=RR[0], CH=(RR[1]&&RR[1].data)||[];
    if(r.error){ m.innerHTML='<h1>Videochiamate</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[], ora=Date.now();
    var attive=L.filter(function(x){ return ["richiesta","proposta","confermata"].indexOf(x.stato)>=0; });
    var daRisp=attive.filter(function(x){ return x.stato==="richiesta"&&new Date(x.quando)>ora; });
    var sosp=CH.filter(function(c){ return new Date(c.a)-ora>365*864e5; })[0];
    var chiusoA=function(t){ return CH.filter(function(c){ return new Date(c.da).getTime()<t+20*60e3&&new Date(c.a).getTime()>t; })[0]; };
    var appA=function(t){ return attive.filter(function(x){ var q=new Date(x.stato==="proposta"?x.proposta:x.quando).getTime(); return Math.abs(q-t)<30*60e3; })[0]; };
    var G=[]; for(var i=0;i<35;i++){ var d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+i); G.push(d.getTime()); }
    if(!VCST.g||G.indexOf(VCST.g)<0) VCST.g=G[0];
    var slots=function(g){ var S=[]; for(var h=9;h<=20;h++) for(var mi=0;mi<60;mi+=30){ var t=new Date(g); t.setHours(h,mi,0,0); S.push(t.getTime()); } return S; };
    var giornoChiuso=function(g){ return slots(g).every(function(t){ return !!chiusoA(t); }); };
    var btn=function(lab,attr,p){ return '<button type="button" class="btn'+(p?" p":"")+'" '+attr+'>'+lab+'</button>'; };
    /* pannello azioni di un orario */
    var pannello=function(t){
      var a=appA(t), c=chiusoA(t), h='<div class="vcpan">';
      if(a){ var S=STATI[a.stato]||[a.stato,"#999"], tel=String(a.telefono||"").replace(/[^0-9+]/g,""), wa=tel?"https://wa.me/"+(tel.indexOf("+")===0?tel.slice(1):(tel.length<=10?"39"+tel:tel)):"";
        h+='<p style="margin:0 0 6px"><b>'+esc(a.nome||"")+'</b> · <span style="color:'+S[1]+'">'+S[0]+'</span>'+(a.da_admin?' · preso da te':'')+'</p>'
          +'<p class="sub" style="margin:0 0 8px">'+[a.email,a.tipo,a.cronometro].filter(Boolean).map(esc).join(" · ")+(a.telefono?'<br>📞 '+esc(a.telefono)+(wa?' · <a href="'+wa+'" target="_blank" rel="noopener">WhatsApp</a>':''):'')+(a.note?'<br>«'+esc(a.note)+'»':'')+(a.stato==="proposta"?'<br>Aveva chiesto: '+esc(dq(a.quando)):'')+'</p>'
          +(a.link?'<p style="margin:0 0 8px"><a class="btn p" href="'+esc(a.link)+'" target="_blank" rel="noopener">Entra nella videochiamata</a></p>':'')
          +'<div class="vcrow">'+(a.stato==="richiesta"?btn("✅ Conferma",'data-vc="conferma" data-id="'+a.id+'"',1):'')
          +(a.stato==="confermata"?btn("Fatta",'data-vc="fatta" data-id="'+a.id+'"'):'')
          +'<input type="datetime-local" step="1800" data-vc-q="'+a.id+'" value="'+loc(t)+'">'
          +(a.stato==="confermata"?btn("📅 Sposta qui",'data-vc="'+(a.da_admin?"sposta":"proponi")+'" data-id="'+a.id+'"'):btn("📅 Proponi questo orario",'data-vc="proponi" data-id="'+a.id+'"'))
          +(a.stato==="richiesta"?btn("Rifiuta",'data-vc="rifiuta" data-id="'+a.id+'"'):btn("Annulla",'data-vc="annulla" data-id="'+a.id+'"'))+'</div>';
      } else if(c){
        h+='<p style="margin:0 0 8px">🔒 Chiuso dal '+esc(dq(c.da))+' al '+esc(dq(c.a))+(c.nota?' · '+esc(c.nota):'')+'</p>'+btn("Riapri tutto questo periodo",'data-vcc="togli" data-id="'+c.id+'"');
      } else {
        var fine=slots(g0(t)).filter(function(x){ return x>t; });
        h+='<p class="vck">Nuovo appuntamento alle '+hm(t)+'</p><div class="vcform">'
          +'<input id="vcnN" placeholder="Nome e cognome"><input id="vcnT" type="tel" placeholder="Telefono"><input id="vcnE" type="email" placeholder="Email (facoltativa: riceve l\'invito Google)"><input id="vcnX" placeholder="Note (facoltative)"></div>'
          +'<div class="vcrow">'+btn("Crea appuntamento",'data-vcn="'+t+'"',1)+'</div>'
          +'<p class="vck" style="margin-top:12px">Oppure chiudi</p><div class="vcrow">'+btn("🔒 Solo questo orario",'data-vcc="slot" data-t="'+t+'"')
          +'<span class="sub" style="margin:0">fino alle</span><select id="vccFino">'+fine.map(function(x){ return '<option value="'+(x+30*60e3)+'">'+hm(x+30*60e3)+'</option>'; }).join("")+'<option value="'+(g0(t)+21*3600e3)+'" selected>21:00 (fine giornata)</option></select>'+btn("🔒 Chiudi la fascia",'data-vcc="fascia" data-t="'+t+'"')+'</div>';
      }
      return h+'</div>';
    };
    var g=VCST.g, chG=giornoChiuso(g);
    var h='<h1>Videochiamate</h1><p class="sub">Scegli il giorno e tocca un orario: crei un appuntamento (anche preso al telefono), chiudi l\'orario o una fascia, rispondi alle richieste. Quando confermi, l\'evento con il link Meet va da solo sul Google Calendar di kartlabpro@gmail.com e il pilota riceve l\'invito.</p>'
      +(sosp?'<div class="box" style="border-left:5px solid #E31B23;margin-bottom:12px"><b>⛔ Prenotazioni sospese</b> per tutti. '+btn("Riapri le prenotazioni",'data-vcc="togli" data-id="'+sosp.id+'"',1)+'</div>':'')
      +(daRisp.length?'<div class="box" style="border-left:5px solid #E31B23;margin-bottom:12px"><b>'+daRisp.length+' da rispondere:</b> '+daRisp.map(function(x){ return '<button type="button" class="btn" data-vcgo="'+new Date(x.quando).getTime()+'">'+esc(dq(x.quando))+' · '+esc(x.nome||"")+'</button>'; }).join(" ")+'</div>':'')
      +'<div class="box vcblocco"><b>Chiudi in blocco</b><div class="vcrow">'+(sosp?'':btn("⛔ Sospendi tutte le prenotazioni",'data-vcc="tutto"'))
        +btn(VCST.sel?"✕ Esci dalla selezione":"☑ Seleziona più giorni e orari",'data-vcsel="1"'+(VCST.sel?' style="border-color:#E31B23"':''))
        +'<span class="sub" style="margin:0">oppure dal</span><input type="date" id="vcbDa" value="'+loc(Date.now()).slice(0,10)+'"><span class="sub" style="margin:0">al</span><input type="date" id="vcbA">'+btn("🔒 Chiudi i giorni",'data-vcc="range"')+'</div>'
        +(VCST.sel?'<p class="sub" style="margin:8px 0 0">Tocca i giorni da chiudere interi e/o gli orari del giorno aperto. Poi premi il tasto rosso.</p><div class="vcrow">'+btn("🔒 Chiudi i selezionati ("+(Object.keys(VCST.GS).length?Object.keys(VCST.GS).length+" giorni":"")+(Object.keys(VCST.GS).length&&Object.keys(VCST.S).length?" + ":"")+(Object.keys(VCST.S).length?Object.keys(VCST.S).length+" orari":"")+(!Object.keys(VCST.GS).length&&!Object.keys(VCST.S).length?"niente":"")+")",'data-vcc="selezione"',1)+'</div>':'')+'</div>'
      +'<div class="vcgg">'+G.map(function(d){ var n=attive.filter(function(x){ return g0(x.stato==="proposta"?x.proposta:x.quando)===d; }), rq=n.some(function(x){ return x.stato==="richiesta"; }), dd=new Date(d);
          return '<button type="button" data-vcg="'+d+'" aria-pressed="'+(d===g)+'"'+(giornoChiuso(d)?' class="ch"':VCST.GS[d]?' class="sel"':'')+'>'+(VCST.sel&&!giornoChiuso(d)?'<em>'+(VCST.GS[d]?'☑':'☐')+'</em>':'')+'<small>'+dd.toLocaleDateString("it-IT",{weekday:"short"})+'</small><b>'+dd.getDate()+'</b><small>'+dd.toLocaleDateString("it-IT",{month:"short"})+'</small><i>'+(giornoChiuso(d)?"🔒":n.length?(rq?"🔴":"🟢")+n.length:"")+'</i></button>'; }).join("")+'</div>'
      +'<div class="vcday"><h2 style="margin:0;text-transform:capitalize">'+new Date(g).toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})+'</h2>'
      +(chG?btn("🔓 Riapri la giornata",'data-vcc="riapriG"'):btn("🔒 Chiudi tutta la giornata",'data-vcc="giornoG"'))+'</div>'
      +'<div class="vcslots">'+slots(g).map(function(t){ var a=appA(t), c=chiusoA(t), past=t<ora, S=a?(STATI[a.stato]||[a.stato,"#999"]):null;
          var st=a?'<b style="color:'+S[1]+'">'+esc(a.nome||"")+'</b> <small>'+S[0]+'</small>':c?'<span class="sub" style="margin:0">🔒 Chiuso'+(c.nota?' · '+esc(c.nota):'')+'</span>':past?'<span class="sub" style="margin:0">–</span>':'<span style="color:#2a9d5c">Libero</span>';
          var sel=VCST.sel&&!a&&!c&&!past; return '<div class="vcsl'+(a?" ap":c?" chh":"")+(sel&&VCST.S[t]?" sel":"")+'"><button type="button" class="vct" data-vct="'+t+'"'+(sel?' data-vcs="1"':'')+' aria-expanded="'+(VCST.ap===t)+'"'+(past&&!a?" disabled":"")+'><span class="h">'+hm(t)+'</span><span class="s">'+st+'</span><span aria-hidden="true">'+(sel?(VCST.S[t]?"☑":"☐"):VCST.ap===t?"▾":"›")+'</span></button>'+(!VCST.sel&&VCST.ap===t?pannello(t):'')+'</div>'; }).join("")+'</div>'
      +(CH.filter(function(c){ return c!==sosp; }).length?'<h2 style="margin-top:18px">Periodi chiusi</h2><div class="tw"><table><thead><tr><th>Dal</th><th>Al</th><th>Nota</th><th></th></tr></thead><tbody>'+CH.filter(function(c){ return c!==sosp; }).map(function(c){ return '<tr><td>'+esc(dq(c.da))+'</td><td>'+esc(dq(c.a))+'</td><td>'+esc(c.nota||"")+'</td><td>'+btn("Riapri",'data-vcc="togli" data-id="'+c.id+'"')+'</td></tr>'; }).join("")+'</tbody></table></div>':'')
      +'<style>.vcgg{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px}.vcgg button{flex:0 0 58px;display:grid;justify-items:center;padding:6px 2px;border:1px solid var(--linea);border-radius:12px;background:var(--card);color:var(--fg);font:inherit;cursor:pointer}.vcgg button small{font-size:.7rem;opacity:.75;text-transform:capitalize}.vcgg button b{font-size:1.2rem}.vcgg button i{font-style:normal;font-size:.72rem;min-height:1em}.vcgg button[aria-pressed=true]{border-color:#E31B23;box-shadow:inset 0 0 0 2px #E31B23}.vcgg button.ch{opacity:.55}.vcgg button.sel,.vcsl.sel{border-color:#E31B23;background:rgba(225,37,27,.12)}.vcgg em{font-style:normal;font-size:.8rem}.vcblocco{margin-bottom:10px}.vcblocco input{min-width:0}'
      +'.vcday{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0}.vcslots{display:grid;gap:6px}.vcsl{border:1px solid var(--linea);border-radius:12px;overflow:hidden;background:var(--card)}.vcsl.ap{border-left:5px solid #E31B23}.vcsl.chh{opacity:.7}'
      +'.vct{width:100%;display:flex;align-items:center;gap:12px;padding:12px 14px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer}.vct:disabled{opacity:.4;cursor:default}.vct .h{font-weight:800;font-variant-numeric:tabular-nums;min-width:3.2em}.vct .s{flex:1;min-width:0}'
      +'.vcpan{padding:4px 14px 14px;border-top:1px solid var(--linea)}.vcrow{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.vcform{display:grid;grid-template-columns:1fr 1fr;gap:8px}.vcform input{width:100%;min-width:0}@media(max-width:560px){.vcform{grid-template-columns:1fr}}.vck{margin:6px 0;font-size:.75rem;text-transform:uppercase;letter-spacing:.07em;font-weight:800;opacity:.75}</style>';
    m.innerHTML=h;
    var sel=m.querySelector('.vcgg [aria-pressed=true]'); if(sel&&sel.scrollIntoView) sel.scrollIntoView({block:"nearest",inline:"center"});
    var rpc=function(n,a,b){ if(b) b.disabled=true; return db().rpc(n,a).then(function(x){ if(x.error){ alert(errTxt(x.error)); if(b) b.disabled=false; return; } VCST.ap=null; vcBox(m); }); };
    m.onclick=function(e){
      var b=e.target.closest("button"); if(!b) return;
      if(b.dataset.vcsel){ VCST.sel=!VCST.sel; VCST.S={}; VCST.GS={}; VCST.ap=null; vcBox(m); return; }
      if(b.dataset.vcg){ var dg=+b.dataset.vcg; if(VCST.sel&&!giornoChiuso(dg)){ if(VCST.GS[dg]) delete VCST.GS[dg]; else VCST.GS[dg]=1; } VCST.g=dg; VCST.ap=null; vcBox(m); return; }
      if(b.dataset.vcs){ var ts=+b.dataset.vct; if(VCST.S[ts]) delete VCST.S[ts]; else VCST.S[ts]=1; vcBox(m); return; }
      if(b.dataset.vcgo){ var tt=+b.dataset.vcgo; VCST.g=g0(tt); VCST.ap=tt-(tt%(30*60e3)); var dd=new Date(tt); dd.setMinutes(dd.getMinutes()<30?0:30,0,0); VCST.ap=dd.getTime(); vcBox(m); return; }
      if(b.dataset.vct){ var t=+b.dataset.vct; VCST.ap=VCST.ap===t?null:t; vcBox(m); return; }
      if(b.dataset.vcn){ var t2=+b.dataset.vcn, n=$("#vcnN").value.trim(); if(!n){ $("#vcnN").focus(); return; }
        rpc("vc_admin_crea",{p_quando:new Date(t2).toISOString(),p_nome:n,p_telefono:$("#vcnT").value,p_email:$("#vcnE").value,p_note:$("#vcnX").value},b); return; }
      if(b.dataset.vcc){ var az=b.dataset.vcc, P={p_azione:"aggiungi",p_da:null,p_a:null,p_nota:null,p_id:null};
        if(az==="selezione"){ var Lb=[], gs=Object.keys(VCST.GS).map(Number), ts2=Object.keys(VCST.S).map(Number).filter(function(t){ return gs.indexOf(g0(t))<0; }).sort(function(x,y){ return x-y; });
          gs.forEach(function(d){ Lb.push([d,d+864e5,"Giorno chiuso"]); });
          ts2.forEach(function(t){ var u=Lb[Lb.length-1]; if(u&&u[2]==="Fascia chiusa"&&u[1]===t) u[1]=t+30*60e3; else Lb.push([t,t+30*60e3,"Fascia chiusa"]); });
          if(!Lb.length){ alert("Seleziona prima i giorni o gli orari."); return; }
          b.disabled=true; Lb.reduce(function(pr,x){ return pr.then(function(){ return db().rpc("vc_admin_chiusura",{p_azione:"aggiungi",p_da:new Date(x[0]).toISOString(),p_a:new Date(x[1]).toISOString(),p_nota:x[2],p_id:null}); }); },Promise.resolve())
            .then(function(){ VCST.sel=false; VCST.S={}; VCST.GS={}; vcBox(m); }); return; }
        if(az==="range"){ var r1=$("#vcbDa").value, r2=$("#vcbA").value||r1; if(!r1) return; var fr=new Date(r2+"T00:00"); fr.setDate(fr.getDate()+1); P.p_da=new Date(r1+"T00:00").toISOString(); P.p_a=fr.toISOString(); P.p_nota="Giorni chiusi"; }
        else if(az==="togli"){ P.p_azione="togli"; P.p_id=+b.dataset.id; }
        else if(az==="tutto"){ P.p_da=new Date().toISOString(); P.p_a=new Date(Date.now()+5*365*864e5).toISOString(); P.p_nota="Prenotazioni sospese"; }
        else if(az==="slot"){ var s1=+b.dataset.t; P.p_da=new Date(s1).toISOString(); P.p_a=new Date(s1+30*60e3).toISOString(); P.p_nota="Orario chiuso"; }
        else if(az==="fascia"){ var s2=+b.dataset.t, f=+$("#vccFino").value; P.p_da=new Date(s2).toISOString(); P.p_a=new Date(f).toISOString(); P.p_nota="Fascia chiusa"; }
        else if(az==="giornoG"){ P.p_da=new Date(VCST.g).toISOString(); P.p_a=new Date(VCST.g+864e5).toISOString(); P.p_nota="Giorno chiuso"; }
        else if(az==="riapriG"){ var dent=CH.filter(function(c){ return new Date(c.da).getTime()<VCST.g+21*3600e3&&new Date(c.a).getTime()>VCST.g+9*3600e3; });
          var fuori=dent.filter(function(c){ return new Date(c.da).getTime()<VCST.g||new Date(c.a).getTime()>VCST.g+864e5; });
          if(fuori.length&&!confirm("Questa giornata fa parte di un periodo chiuso più lungo: lo riapro tutto?")) return;
          b.disabled=true; Promise.all(dent.map(function(c){ return db().rpc("vc_admin_chiusura",{p_azione:"togli",p_da:null,p_a:null,p_nota:null,p_id:c.id}); })).then(function(){ vcBox(m); }); return; }
        rpc("vc_admin_chiusura",P,b); return; }
      if(b.dataset.vc){ var id=+b.dataset.id, a2=b.dataset.vc, qv=(m.querySelector('[data-vc-q="'+id+'"]')||{}).value||"";
        if(a2==="annulla"&&!confirm("Annullo l'appuntamento? Se ha l'evento su Google Calendar, viene cancellato e la persona riceve l'avviso.")) return;
        rpc("vc_admin",{p_id:id,p_azione:a2,p_quando:(a2==="proponi"||a2==="sposta")&&qv?new Date(qv).toISOString():null,p_link:null,p_risposta:null},b); }
    };
  });
}
/* Invita un amico: chi ha portato chi, chi si è abbonato, premi da dare (1 mese di Pro a chi ha invitato, dal 25/11/2026) */
function amiciBox(m){
  db().rpc("admin_amici").then(function(r){
    if(r.error){ m.innerHTML='<h1>Invita un amico</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[], da=L.filter(function(x){ return x.abbonato&&!x.premiato_il; });
    m.innerHTML='<h1>Invita un amico</h1><p class="sub">Ogni pilota ha il suo link (kartlabpro.com/?amico=CODICE, lo trova in Profilo e in Il mio account). Quando un amico invitato si abbona, chi l\'ha invitato riceve 1 mese di Pro. Se chi ha invitato non paga, «Dai 1 mese di Pro» glielo attiva in omaggio. Se paga già, aggiungi il mese da Stripe e poi tocca «Segna come dato».</p>'
      +'<div class="kpi"><div><b>'+L.length+'</b><span>amici iscritti</span></div><div><b>'+L.filter(function(x){return x.abbonato;}).length+'</b><span>abbonati</span></div><div><b>'+da.length+'</b><span>premi da dare</span></div></div>'
      +(L.length?'<div class="tw"><table><thead><tr><th>Ha invitato</th><th>Amico</th><th>Iscritto</th><th>Stato</th><th></th></tr></thead><tbody>'+L.map(function(x){
        var az=x.premiato_il?'<span class="pill ok">premio dato il '+dt(x.premiato_il)+'</span>':!x.abbonato?'<span class="muted">aspetta l\'abbonamento</span>':x.invitante_paga?'<button class="btn" type="button" data-amfatto="'+esc(x.id)+'">Segna come dato</button>':'<button class="btn p" type="button" data-ampremio="'+esc(x.id)+'" data-u="'+esc(x.invitante)+'">Dai 1 mese di Pro</button>';
        return '<tr><td>'+esc(x.invitante_email||"–")+(x.invitante_paga?'<br><span class="muted">abbonato</span>':'')+'</td><td>'+esc(x.invitato_email||"–")+'</td><td class="nw">'+dt(x.creato)+'</td><td>'+(x.abbonato?'<span class="pill ok">abbonato</span>':'<span class="pill">iscritto</span>')+'</td><td>'+az+'<p class="esito" data-ames="'+esc(x.id)+'"></p></td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessun amico invitato ancora.</div>');
    m.onclick=function(e){ var b=e.target.closest("[data-ampremio],[data-amfatto]"); if(!b) return; var id=b.dataset.ampremio||b.dataset.amfatto, es=m.querySelector('[data-ames="'+id+'"]'); b.disabled=true;
      var fine=new Date(Date.now()+31*864e5).toISOString().slice(0,10);
      (b.dataset.ampremio?chiama({azione:"piano",user_id:b.dataset.u,piano:"pro",fino:fine}):Promise.resolve({ok:1})).then(function(x){
        if(x.err){ b.disabled=false; if(es) es.textContent=x.err; return; }
        return db().rpc("admin_amico_premiato",{p_id:id}).then(function(y){ if(y.error){ b.disabled=false; if(es) es.textContent=errTxt(y.error); return; } amiciBox(m); }); }); };
  });
}
/* team da contattare (karting.team_contatti): dati pubblici del team e pulsanti per scrivergli */
var TC_STATI=["da contattare","contattato","risposto","telefonata","accettato","codice creato","non interessato"];
/* esito: accettato (ha detto sì o ha già il codice), non accettato (non interessato), in corso (tutto il resto) */
function tcEsito(s){ return s==="accettato"||s==="codice creato"?"si":s==="non interessato"?"no":"attesa"; }
function tcMsg(r){ var c=(r.referente||"").split(" ")[0];
  /* 7/11/2026: primo contatto con il video per i team (link, non allegato) */
  return "Ciao"+(c?" "+c:"")+", sono Salvatore di KartLab Pro. Ti mando un video di 50 secondi sull'app che diamo ai team di kart: tutti i piloti in una pagina, i file del cronometro sul pilota giusto con un tocco e, a fine giornata, il report con il logo del vostro team da mandare a ogni pilota su WhatsApp.\n\nGuardalo qui: https://kartlabpro.com/video-team/?da=wa-team\n\nSe ti interessa lo impostiamo insieme sui tuoi piloti: 14 giorni di Pro inclusi.\n\nKartLab Pro. L'ingegnere a portata di mano."; }
function tcUrl(u,tipo){ u=String(u||"").trim(); if(!u) return "";
  if(tipo==="ig"){ var n=u.replace(/^https?:\/\/(www\.)?instagram\.com\//i,"").replace(/^@/,"").split(/[/?#]/)[0]; return n?"https://ig.me/m/"+encodeURIComponent(n):""; }
  if(tipo==="fb"){ if(!/^https?:\/\//i.test(u)) u="https://www.facebook.com/"+u.replace(/^@/,""); return u; }
  if(tipo==="wa"){ var d=u.replace(/\D/g,""); if(!d) return ""; if(d.length<=10) d="39"+d; return "https://wa.me/"+d; }
  if(!/^https?:\/\//i.test(u)) u="https://"+u; return u; }
function tcNorm(x){ return String(x||"").toLowerCase().replace(/[^a-z0-9]/g,""); }
function contattiTeam(m){
  var tcTeam=function(t){ return TMS.filter(function(x){ return tcNorm(x.nome)===tcNorm(t.nome); })[0]||null; };
  var box=document.createElement("section"); box.id="tcSez"; box.style.marginBottom="28px";
  var h1=m.querySelector("h1"); if(h1) h1.insertAdjacentElement("afterend",box); else m.prepend(box);
  box.innerHTML='<p class="muted">Carico i team da contattare…</p>';
  var F="tutti", RG="", Q="", ES="", SC=true; var conC=function(t){ return !!(t.telefono||t.whatsapp||t.email||t.facebook||t.instagram||t.sito); };
  try{ RG=localStorage.getItem("box-tc-reg")||""; }catch(e){}
  var TMS=[]; var caricaTm=function(){ return db().rpc("admin_team").then(function(x){ TMS=(x&&x.data)||[]; },function(){}); };
  Promise.all([db().from("team_contatti").select("*").order("telefono",{ascending:true,nullsFirst:false}).order("piloti",{ascending:false,nullsFirst:false}),caricaTm()]).then(function(RR){ var r=RR[0];
    if(r.error){ box.innerHTML='<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[];
    function disegna(){
      var REG=L.map(function(t){ return t.regione||"—"; }).filter(function(x,i,a){ return a.indexOf(x)===i; }).sort();
      var inReg=L.filter(function(t){ return !RG||(t.regione||"—")===RG; });
      var q=Q.trim().toLowerCase(), V=inReg.filter(function(t){ return (!SC||conC(t))&&(F==="tutti"||t.stato===F)&&(!ES||tcEsito(t.stato)===ES)&&(!q||((t.nome||"")+" "+(t.citta||"")+" "+(t.provincia||"")+" "+(t.referente||"")).toLowerCase().indexOf(q)>=0); }), n=function(s){ return inReg.filter(function(t){ return t.stato===s; }).length; };
      var oggi=new Date().toISOString().slice(0,10), nOggi=L.filter(function(t){ return t.ultimo_contatto&&String(t.ultimo_contatto).slice(0,10)===oggi; }).length;
      box.innerHTML='<details open><summary style="cursor:pointer"><h2 style="display:inline">Team da contattare ('+L.length+')</h2></summary>'
        +'<p class="sub">Team di tutta Italia con i contatti pubblici del team. Tocca WhatsApp: il messaggio con il link al video è già scritto, tu lo rileggi e lo mandi dal 352 204 1143. Su Facebook e Instagram il messaggio si copia da solo. Aggiorna lo stato quando rispondono.</p>'
        +'<div class="kpi" style="margin:0 0 12px"><div class="c'+(nOggi>=15?' r':'')+'"><small>Contattati oggi</small><b>'+nOggi+' / 15</b><span>'+(nOggi>=15?'basta per oggi: WhatsApp blocca chi scrive a troppi sconosciuti':'massimo 15 al giorno, uno alla volta')+'</span></div><div class="c"><small>Da contattare con WhatsApp</small><b>'+L.filter(function(t){ return t.stato==="da contattare"&&(t.whatsapp||t.telefono); }).length+'</b><span>su '+L.length+' team</span></div><div class="c g"><small>Hanno risposto</small><b>'+L.filter(function(t){ return ["risposto","telefonata","accettato","codice creato"].indexOf(t.stato)>=0; }).length+'</b><span>poi telefonata e prova</span></div></div>'
        +'<div class="bar" style="margin-bottom:10px"><select id="tcReg" aria-label="Regione"><option value="">Tutte le regioni ('+L.length+')</option>'+REG.map(function(r){ var c=L.filter(function(t){ return (t.regione||"—")===r; }).length; return '<option value="'+esc(r)+'"'+(r===RG?' selected':'')+'>'+esc(r)+' ('+c+')</option>'; }).join("")+'</select><select id="tcEs" aria-label="Esito"><option value="">Accettato o no: tutti</option><option value="si"'+(ES==="si"?' selected':'')+'>Hanno accettato ('+inReg.filter(function(t){ return tcEsito(t.stato)==="si"; }).length+')</option><option value="attesa"'+(ES==="attesa"?' selected':'')+'>In attesa ('+inReg.filter(function(t){ return tcEsito(t.stato)==="attesa"; }).length+')</option><option value="no"'+(ES==="no"?' selected':'')+'>Non hanno accettato ('+inReg.filter(function(t){ return tcEsito(t.stato)==="no"; }).length+')</option></select><label style="display:inline-flex;gap:6px;align-items:center;font-size:.9rem"><input type="checkbox" id="tcSC"'+(SC?' checked':'')+'> Solo con contatti ('+inReg.filter(conC).length+' su '+inReg.length+')</label><input type="search" id="tcQ" placeholder="Cerca team, città o referente" value="'+esc(Q)+'" aria-label="Cerca team"></div>'
        +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">'+["tutti"].concat(TC_STATI).map(function(s){ return '<button type="button" class="btn'+(F===s?' p':' g')+'" data-tcf="'+s+'">'+(s==="tutti"?"Tutti":s.charAt(0).toUpperCase()+s.slice(1))+' ('+(s==="tutti"?inReg.length:n(s))+')</button>'; }).join("")+'</div>'
        +'<div class="tw"><table><thead><tr><th>Team</th><th class="num">Piloti</th><th>Categorie</th><th>Contatti</th><th>Scrivi</th><th>Stato</th><th></th></tr></thead><tbody>'
        +V.map(function(t){ var wa=tcUrl(t.whatsapp||t.telefono,"wa"), fb=tcUrl(t.facebook,"fb"), ig=tcUrl(t.instagram,"ig"), si=tcUrl(t.sito,"sito");
          var cont=[t.telefono?'<span class="nw">📞 '+esc(t.telefono)+'</span>':'', t.email?esc(t.email):'', si?'<a href="'+esc(si)+'" target="_blank" rel="noopener">sito</a>':'', t.facebook?'<a href="'+esc(fb)+'" target="_blank" rel="noopener">Facebook</a>':'', t.instagram?'<a href="'+esc(tcUrl(t.instagram,"sito").replace(/^https:\/\/(?!.*instagram)/,"https://www.instagram.com/"))+'" target="_blank" rel="noopener">Instagram</a>':''].filter(Boolean).join(" · ")||'<span class="muted">da trovare</span>';
          var bt=function(u,et,k){ return u?'<a class="btn'+(k==="wa"?' p':'')+'" href="'+esc(k==="wa"?u+"?text="+encodeURIComponent(tcMsg(t)):u)+'" target="_blank" rel="noopener" data-tcgo="'+t.id+'" data-tck="'+k+'">'+et+'</a>':''; };
          return '<tr><td><b>'+esc(t.nome)+'</b>'+'<br><span class="muted">'+esc([t.citta,t.provincia,t.regione].filter(Boolean).join(" · ")||"")+'</span>'+(t.referente?'<br><span class="muted">'+esc(t.referente)+'</span>':'')+(t.note?'<br><span class="muted" style="font-size:.8rem">'+esc(t.note)+'</span>':'')+'</td>'
            +'<td class="num">'+(t.piloti==null?'–':t.piloti)+'</td><td style="font-size:.85rem;max-width:220px">'+esc(t.categorie||"–")+'</td><td style="font-size:.85rem;max-width:240px">'+cont+'</td>'
            +'<td style="white-space:nowrap">'+(bt(wa,"WhatsApp","wa")+' '+bt(fb,"Facebook","fb")+' '+bt(ig,"Instagram","ig")).trim()+(function(){ var tm=tcTeam(t); return tm&&tm.codice?'<br><span class="pill ok">Codice '+esc(tm.codice)+' · '+(tm.sconto||30)+'%</span>':'<br><button type="button" class="btn g" data-tccod="'+t.id+'" style="margin-top:6px">Crea codice</button>'; })()+'</td>'
            +'<td><select data-tcst="'+t.id+'" aria-label="Stato di '+esc(t.nome)+'">'+TC_STATI.map(function(s){ return '<option'+(s===t.stato?' selected':'')+'>'+s+'</option>'; }).join("")+'</select>'+(tcEsito(t.stato)==="si"?'<br><span class="pill ok">accettato</span>':tcEsito(t.stato)==="no"?'<br><span class="pill ko">non accettato</span>':'')+(t.ultimo_contatto?'<br><span class="muted" style="font-size:.8rem">ultimo contatto '+dt(t.ultimo_contatto)+'</span>':'')+'</td>'
            +'<td><button type="button" class="btn g" data-tced="'+t.id+'">Modifica</button></td></tr>'
            +'<tr data-tccodr="'+t.id+'" hidden><td colspan="7"><form class="box" data-tccodf="'+t.id+'" novalidate style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><div style="flex:1 1 260px"><b>Codice sconto per i piloti di '+esc(t.nome)+'</b><p class="muted" style="margin:4px 0 0;font-size:.85rem">Registra il team nel Box (manager: tu, finché non si iscrive il loro) e crea il codice su Stripe. Chi lo usa ha lo sconto per sempre.</p></div><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Codice<input name="codice" maxlength="20" value="'+esc(String(t.nome||"").toUpperCase().replace(/RACING|MOTORSPORT|MOTOSPORT|TEAM/g,"").replace(/[^A-Z0-9]/g,"").slice(0,20))+'" style="text-transform:uppercase"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Sconto %<input name="sconto" type="number" min="1" max="90" step="1" inputmode="numeric" style="width:80px"></label><button class="btn p" type="submit">Crea il codice</button><p class="esito" data-tccodes></p></form></td></tr>'
            +'<tr data-tcform="'+t.id+'" hidden><td colspan="7"><form class="box" data-tcf2="'+t.id+'" novalidate style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">'
            +[["referente","Referente"],["regione","Regione"],["provincia","Provincia"],["citta","Città"],["telefono","Telefono"],["whatsapp","WhatsApp (se diverso)"],["email","Email"],["facebook","Pagina Facebook (link)"],["instagram","Instagram (@nome o link)"],["sito","Sito"],["note","Note"]].map(function(c){ return '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">'+c[1]+'<input name="'+c[0]+'" value="'+esc(t[c[0]]||"")+'"></label>'; }).join("")
            +'<div style="display:flex;align-items:end"><button class="btn p" type="submit">Salva</button></div></form></td></tr>'; }).join("")
        +'</tbody></table></div><p class="muted" style="margin-top:8px;font-size:.85rem">Solo contatti pubblici del team (pagine ufficiali, sito, schede aziendali), mai profili personali. Su Facebook e Instagram il messaggio è copiato: incollalo nella chat che si apre.</p></details>';
      box.querySelectorAll("[data-tcf]").forEach(function(b){ b.onclick=function(){ F=b.dataset.tcf; disegna(); }; });
      var sc=box.querySelector("#tcSC"); if(sc) sc.onchange=function(){ SC=sc.checked; disegna(); }; var se=box.querySelector("#tcEs"); if(se) se.onchange=function(){ ES=se.value; disegna(); };
      var sr=box.querySelector("#tcReg"); if(sr) sr.onchange=function(){ RG=sr.value; try{ localStorage.setItem("box-tc-reg",RG); }catch(e){} disegna(); };
      var sq=box.querySelector("#tcQ"); if(sq){ sq.oninput=function(){ Q=sq.value; var pos=sq.selectionStart; disegna(); var s2=box.querySelector("#tcQ"); if(s2){ s2.focus(); try{ s2.setSelectionRange(pos,pos); }catch(e){} } }; }
      box.querySelectorAll("[data-tccod]").forEach(function(b){ b.onclick=function(){ var tr=box.querySelector('[data-tccodr="'+b.dataset.tccod+'"]'); tr.hidden=!tr.hidden; if(!tr.hidden){ var i=tr.querySelector("input"); if(i) i.focus(); } }; });
      box.querySelectorAll("[data-tccodf]").forEach(function(f){ f.onsubmit=function(e){ e.preventDefault(); var id=+f.dataset.tccodf, t=L.filter(function(x){ return x.id===id; })[0], b=f.querySelector("button"), es=f.querySelector("[data-tccodes]"), c=f.codice.value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
        if(c.length<4){ es.className="esito ko"; es.textContent="Il codice deve avere almeno 4 lettere o numeri."; return; } if(!(+f.sconto.value>=1&&+f.sconto.value<=90)){ es.className="esito ko"; es.textContent="Scrivi lo sconto, da 1 a 90: lo decide Salvo, non parte più da solo."; return; }
        b.disabled=true; es.className="esito"; es.textContent="Registro il team e creo il codice…";
        var inv=function(fn,corpo){ return sessioneFresca().then(function(s){ if(!s) throw new Error("Il tuo accesso è scaduto: esci e rientra nel Box."); return sb.functions.invoke(fn,{body:corpo,headers:{Authorization:"Bearer "+s.access_token}}); }).then(function(r){ var d=r&&r.data, er=(d&&d.errore)||(r&&r.error&&r.error.message); if(er) throw new Error(er); return d; }); };
        var tm=tcTeam(t), passo=tm?Promise.resolve(tm.id):inv("team-spazio",{azione:"admin_crea_team",nome:t.nome,manager_email:null,livello:0,posti:0,nota:"Da Team da contattare"}).then(function(d){ return d.team; });
        passo.then(function(tid){ return inv("stripe-team",{azione:"crea",team:tid,codice:c,sconto:+f.sconto.value}); }).then(function(d){
          var ora=new Date().toISOString(); return db().from("team_contatti").update({stato:"codice creato",aggiornato:ora}).eq("id",id).then(function(){ t.stato="codice creato"; toast("Codice "+d.codice+" attivo: "+d.sconto+"% per sempre"+(d.live?"":" (modalità di prova)")); return caricaTm(); }); })
        .then(function(){ disegna(); },function(x){ b.disabled=false; es.className="esito ko"; es.textContent=String(x&&x.message||x); caricaTm(); }); }; });
      box.querySelectorAll("[data-tced]").forEach(function(b){ b.onclick=function(){ var tr=box.querySelector('[data-tcform="'+b.dataset.tced+'"]'); tr.hidden=!tr.hidden; }; });
      box.querySelectorAll("[data-tcst]").forEach(function(s){ s.onchange=function(){ var id=+s.dataset.tcst; db().from("team_contatti").update({stato:s.value,aggiornato:new Date().toISOString()}).eq("id",id).then(function(x){ if(x.error){ toast(errTxt(x.error),true); return; } L.forEach(function(t){ if(t.id===id) t.stato=s.value; }); toast("Stato aggiornato"); }); }; });
      box.querySelectorAll("[data-tcgo]").forEach(function(a){ a.addEventListener("click",function(){ var id=+a.dataset.tcgo, t=L.filter(function(x){ return x.id===id; })[0]; if(!t) return;
        if(a.dataset.tck!=="wa"){ try{ navigator.clipboard.writeText(tcMsg(t)).then(function(){ toast("Messaggio copiato: incollalo nella chat"); },function(){}); }catch(e){} }
        var ora=new Date().toISOString(), up={ultimo_contatto:ora,aggiornato:ora}; if(t.stato==="da contattare") up.stato="contattato";
        db().from("team_contatti").update(up).eq("id",id).then(function(){ t.ultimo_contatto=ora; if(up.stato) t.stato=up.stato; setTimeout(disegna,400); }); }); });
      box.querySelectorAll("[data-tcf2]").forEach(function(f){ f.onsubmit=function(e){ e.preventDefault(); var id=+f.dataset.tcf2, up={aggiornato:new Date().toISOString()};
        ["referente","regione","provincia","citta","telefono","whatsapp","email","facebook","instagram","sito","note"].forEach(function(k){ up[k]=f[k].value.trim()||null; });
        db().from("team_contatti").update(up).eq("id",id).then(function(x){ if(x.error){ toast(errTxt(x.error),true); return; } L.forEach(function(t){ if(t.id===id) Object.assign(t,up); }); toast("Salvato"); disegna(); }); }; });
    }
    disegna();
  });
}
function teamBox(m){
  Promise.all([db().rpc("admin_team"), db().rpc("admin_lista_utenti").then(function(x){ return x; },function(){ return {data:[]}; }), db().rpc("admin_ruoli").then(function(x){ return x; },function(){ return {data:{}}; })]).then(function(RR){ var r=RR[0], RU=(RR[2]&&RR[2].data)||{};
    /* team manager registrati, per sceglierli dalla lista */
    var PL=((RR[1]&&RR[1].data)||[]).filter(function(u){ var t=(RU[u.user_id]||{}).tipo; return u.email&&t!=="team"&&t!=="admin"; }).sort(function(a,b){ var ta=(RU[a.user_id]||{}).tipo==="pilota_team"?0:1, tb=(RU[b.user_id]||{}).tipo==="pilota_team"?0:1; return ta-tb||String(a.nome||a.email).localeCompare(String(b.nome||b.email)); });
    /* elenco dei piloti registrati da spuntare (uno o più) per il team t */
    var scegliPiloti=function(t){ if(!PL.length) return '<p class="muted" style="margin:0;font-size:.85rem;flex:1 1 100%">Nessun pilota registrato da scegliere: scrivi i dati qui sotto.</p>';
      return '<fieldset style="flex:1 1 100%;border:1px solid var(--line);border-radius:10px;padding:10px;margin:0;min-width:0"><legend style="font-size:.8rem;color:var(--muted);padding:0 6px">Scegli uno o più piloti registrati</legend><input type="search" data-plq placeholder="Cerca per nome o email" aria-label="Cerca pilota" style="width:100%;margin-bottom:8px"><div data-pll style="display:grid;gap:2px;max-height:240px;overflow:auto">'
        +PL.map(function(u){ var x=RU[u.user_id]||{}, gia=x.team&&x.team===t.nome; return '<label data-plr="'+esc(((u.nome||"")+" "+u.email).toLowerCase())+'" style="display:flex;gap:10px;align-items:center;min-height:44px;font-size:.9rem;cursor:pointer'+(gia?';opacity:.5':'')+'"><input type="checkbox" name="pil" value="'+esc(u.email)+'" data-nome="'+esc(u.nome||u.email.split("@")[0])+'"'+(gia?' disabled':'')+' style="width:20px;height:20px"><span style="min-width:0;overflow-wrap:anywhere"><b>'+esc(u.nome||u.email.split("@")[0])+'</b> <span class="muted">'+esc(u.email)+'</span>'+(x.tipo==="pilota_team"?' <span class="pill in">pilota di un team</span>':'')+(gia?' <span class="muted">· già nel team</span>':x.team?' <span class="muted">· ora in '+esc(x.team)+'</span>':x.team_dichiarato?' <span class="muted">· dice: '+esc(x.team_dichiarato)+'</span>':'')+'</span></label>'; }).join("")
        +'</div><p class="muted" style="margin:6px 0 0;font-size:.8rem">Categoria, telaio, motore e logger che scrivi sotto valgono per tutti quelli spuntati. Oppure non spuntare nessuno e scrivi a mano un pilota nuovo.</p></fieldset>'; };
    var TM=((RR[1]&&RR[1].data)||[]).filter(function(u){ return (RU[u.user_id]||{}).tipo==="team"&&u.email; }).sort(function(a,b){ return String(a.nome||a.email).localeCompare(String(b.nome||b.email)); });
    if(r.error){ m.innerHTML='<h1>Team</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[], NL=["—","Base","Base","Racing","Pro"];
    m.innerHTML='<h1>Team</h1><p class="sub">I team creati nell\'app o da qui. Il livello lo dà l\'abbonamento Stripe del team (prezzo per pilota); qui puoi darlo in omaggio, per esempio a un team che prova l\'app a una gara.</p>'
      +'<details class="box" style="margin-bottom:16px"><summary style="cursor:pointer;font-weight:700">+ Crea un team</summary><form id="tmNew" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:12px" novalidate>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Nome del team<input name="nome" required minlength="2" maxlength="60" placeholder="es. Fronzilli Kart"></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Team manager<select name="mansel"><option value="">Io (admin)</option>'+(TM.length?'<optgroup label="Team manager registrati">'+TM.map(function(u){ var x=RU[u.user_id]||{}; return '<option value="'+esc(u.email)+'">'+esc((u.nome?u.nome+" · ":"")+u.email)+(x.team?' (ha già '+esc(x.team)+')':'')+'</option>'; }).join("")+'</optgroup>':'')+'<option value="*">Un altro: scrivo l\'email</option></select></label>'
      +'<label id="tmManL" hidden style="display:none;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Email del team manager<input name="manager" type="email" maxlength="200"></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Livello in omaggio<select name="livello">'+[0,1,2,3,4].map(function(i){ return '<option value="'+i+'">'+(i?"Team "+NL[i]:"Nessuno")+'</option>'; }).join("")+'</select></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Piloti<input name="posti" type="number" min="0" max="200" value="0" style="width:90px"></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Nota<input name="nota" maxlength="200" placeholder="es. prova al mondiale"></label>'
      +'<button class="btn p" type="submit">Crea il team</button><p class="esito" id="tmNewEs"></p></form><p class="muted" style="font-size:.85rem;margin:8px 0 0">Il team manager deve avere già un account. Poi aggiungi i piloti con «+ Pilota» sulla riga del team.</p></details>'
      +(L.length?'<div class="tw"><table><thead><tr><th>Team</th><th>Manager</th><th class="num">Persone</th><th class="num">Piloti</th><th class="num">Kart</th><th class="num">Turni</th><th>Livello</th><th></th></tr></thead><tbody>'+L.map(function(t){
        var EL=t.elenco||[], PE=t.persone||[], RL={manager:"Team manager",meccanico:"Meccanico",pilota:"Pilota",ospite:"Ospite"}, LG={alfano7:"Alfano 7",alfano6:"Alfano 6",mychron5:"MyChron 5",mychron5s:"MyChron 5S",mychron6:"MyChron 6",aim:"AiM",unipro:"UniPro",altro:"GPS",nessuno:"nessun logger"};
        var elenco='<tr data-tmv="'+esc(t.id)+'" hidden><td colspan="8"><div class="box" style="display:grid;gap:10px"><b>Piloti di '+esc(t.nome)+' ('+EL.length+')</b>'
          +(EL.length?'<div class="tw"><table><thead><tr><th>N°</th><th>Pilota</th><th>Account</th><th>Categoria</th><th>Kart</th><th>Logger</th><th class="num">Turni</th></tr></thead><tbody>'+EL.map(function(p){ var k=p.kart||{};
              return '<tr'+(p.attivo===false?' style="opacity:.5"':'')+'><td class="num">'+esc(p.numero||"–")+'</td><td><b>'+esc(p.nome)+'</b>'+(p.attivo===false?' <span class="muted">· non attivo</span>':'')+'</td><td>'+(p.email?esc(p.email):'<span class="pill wa">senza account</span>')+'</td><td>'+esc(p.categoria||k.categoria||"–")+'</td><td>'+esc([k.telaio,k.motore].filter(Boolean).join(" · ")||"–")+'</td><td>'+esc(LG[k.logger]||k.logger||"–")+'</td><td class="num">'+(k.turni||0)+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="muted" style="margin:0">Nessun pilota ancora: aggiungili con «+ Pilota».</p>')
          +(PE.length?'<div style="font-size:.88rem"><span class="muted">Persone con accesso:</span> '+PE.map(function(x){ return esc(x.email)+' <span class="muted">('+esc(RL[x.ruolo]||x.ruolo)+')</span>'; }).join(" · ")+'</div>':'')
          +'<form data-tmpassa="'+esc(t.id)+'" novalidate style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;border-top:1px solid var(--linea);padding-top:10px"><div style="flex:1 1 280px"><b>Passa il team al suo team manager</b><p class="muted" style="margin:4px 0 0;font-size:.85rem">Quando il team accetta: il manager si registra su kartlabpro.com, tu scrivi qui la sua email. Diventa lui il manager (con il pannello gratis dai 3 piloti abbonati) e tu resti nel team come meccanico.</p></div><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Email del team manager<input name="email" type="email" maxlength="200" placeholder="nome@esempio.it"></label><button class="btn p" type="submit">Passa il team</button><p class="esito" data-tmpassaes></p></form>'
          +'<form data-tmcod="'+esc(t.id)+'" novalidate style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;border-top:1px solid var(--linea);padding-top:10px"><div style="flex:1 1 280px"><b>Codice sconto per i piloti del team</b><p class="muted" style="margin:4px 0 0;font-size:.85rem">'+(t.codice?'Attivo: <b>'+esc(t.codice)+'</b> · '+(t.sconto||'?')+'% per sempre a chi lo usa':'Nessun codice ancora')+' · Piloti abbonati: <b>'+(t.piloti_abbonati||0)+'</b> su 3'+(t.pannello_fine&&new Date(t.pannello_fine)>new Date()?' · <span style="color:var(--ok);font-weight:700">pannello completo gratis</span> fino al '+dt(t.pannello_fine):' · con 3 il team manager ha il pannello completo gratis')+'</p></div>'
          +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Codice<input name="codice" maxlength="20" value="'+esc(t.codice||String(t.nome||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,20))+'" style="text-transform:uppercase;width:180px"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Sconto %<input name="sconto" type="number" min="1" max="90" step="1" inputmode="numeric" style="width:80px"></label><button class="btn p" type="submit">'+(t.codice?'Cambia codice':'Crea codice')+'</button><p class="esito" data-tmcodes style="flex-basis:100%;margin:0"></p></form>'
          +'</div></td></tr>';
        return '<tr><td><button type="button" class="tmnome" data-tmvb="'+esc(t.id)+'" aria-expanded="false" style="all:unset;cursor:pointer;font-weight:700;text-decoration:underline;text-underline-offset:3px;min-height:44px;display:inline-flex;align-items:center">'+esc(t.nome)+' ▸</button><br><span class="muted">dal '+dt(t.creato)+(t.stripe?' · Stripe':'')+(t.nota?' · '+esc(t.nota):'')+'</span></td><td>'+esc(t.manager||"–")+'</td><td class="num">'+t.membri+'</td><td class="num">'+t.piloti+'</td><td class="num">'+t.kart+'</td><td class="num">'+t.turni+'</td><td>'+(t.livello?'<span class="pill ok">Team '+NL[t.livello]+' · '+t.posti+' piloti</span>'+(t.fine?'<br><span class="muted">fino al '+dt(t.fine)+'</span>':''):'<span class="muted">nessuno</span>')+'</td><td style="white-space:nowrap"><button class="btn" type="button" data-tm="'+esc(t.id)+'">Modifica</button> <button class="btn p" type="button" data-tmp="'+esc(t.id)+'">+ Pilota</button></td></tr>'+elenco
          +'<tr data-tmpf="'+esc(t.id)+'" hidden><td colspan="8"><form class="box" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end" data-tmpform="'+esc(t.id)+'" novalidate><div data-plz="'+esc(t.id)+'" style="flex:1 1 100%;min-width:0"></div>'
          +'<label data-solo style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Nome e cognome<input name="nome" required maxlength="60"></label>'
          +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Numero<input name="numero" maxlength="6" style="width:80px"></label>'
          +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Categoria<input name="categoria" maxlength="40" placeholder="es. KZ2" style="width:110px"></label>'
          +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Telaio<input name="telaio" maxlength="60" placeholder="es. Birel ART S18"></label>'
          +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Motore<input name="motore" maxlength="60" placeholder="es. TM KZ10C"></label>'
          +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Logger<select name="logger"><option value="">—</option><option value="alfano7">Alfano 7</option><option value="alfano6">Alfano 6</option><option value="mychron5">MyChron 5</option><option value="mychron5s">MyChron 5S</option><option value="mychron6">MyChron 6</option><option value="aim">Altro AiM</option><option value="unipro">UniPro</option><option value="altro">Altro con GPS</option><option value="nessuno">Nessuno</option></select></label>'
          +'<label data-solo style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Email del pilota (facoltativa: se ha già un account lo collego)<input name="email" type="email" maxlength="200"></label>'
          +'<button class="btn p" type="submit" data-tmpb>Aggiungi pilota</button><p class="esito" data-tmpes></p></form></td></tr>'
          +'<tr data-tmf="'+esc(t.id)+'" hidden><td colspan="8"><form class="box" style="display:flex;gap:10px;flex-wrap:wrap;align-items:end" data-tmform="'+esc(t.id)+'" novalidate><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Livello<select name="livello">'+[0,1,2,3,4].map(function(i){ return '<option value="'+i+'"'+(i===t.livello?' selected':'')+'>'+(i?"Team "+NL[i]:"Nessuno")+'</option>'; }).join("")+'</select></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Piloti<input name="posti" type="number" min="0" max="200" value="'+(t.posti||0)+'" style="width:90px"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Fino al (vuoto = senza scadenza)<input name="fine" type="date" value="'+(t.fine?String(t.fine).slice(0,10):"")+'"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted);flex:1 1 200px">Nota<input name="nota" maxlength="120" value="'+esc(t.nota||"")+'" placeholder="es. omaggio mondiale"></label><button class="btn p" type="submit">Salva</button></form></td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessun team ancora: si creano dall\'app, menu Team.</div>');
    m.querySelectorAll("[data-tm]").forEach(function(b){ b.onclick=function(){ var r2=m.querySelector('[data-tmf="'+b.dataset.tm+'"]'); r2.hidden=!r2.hidden; }; });
    m.querySelectorAll("[data-tmvb]").forEach(function(b){ b.onclick=function(){ var r2=m.querySelector('[data-tmv="'+b.dataset.tmvb+'"]'); r2.hidden=!r2.hidden; b.setAttribute("aria-expanded",String(!r2.hidden)); b.lastChild.textContent=b.lastChild.textContent.replace(/[▸▾]$/,r2.hidden?"▸":"▾"); }; });
    /* BOX-TEAM-01 (Salvo, 22/12/2026: «box di controllo si è bloccato»): l'elenco dei piloti registrati si scrive solo quando si apre
       «+ Pilota». Prima era ripetuto dentro ogni team (38 team × 550 iscritti) e il browser si fermava. */
    var elencoPiloti=function(r2,id){ var z=r2.querySelector("[data-plz]"); if(!z||z.dataset.ok) return; z.dataset.ok="1";
      z.innerHTML=scegliPiloti(L.filter(function(x){ return String(x.id)===String(id); })[0]||{});
      var q=z.querySelector("[data-plq]"); if(q) q.oninput=function(){ var v=q.value.trim().toLowerCase(); z.querySelectorAll("[data-plr]").forEach(function(l){ l.style.display=v&&l.dataset.plr.indexOf(v)<0?"none":"flex"; }); }; };
    m.querySelectorAll("[data-tmp]").forEach(function(b){ b.onclick=function(){ var r2=m.querySelector('[data-tmpf="'+b.dataset.tmp+'"]'); r2.hidden=!r2.hidden; if(!r2.hidden){ elencoPiloti(r2,b.dataset.tmp); var i=r2.querySelector("input"); if(i) i.focus(); } }; });
    var fnTeam=function(corpo){ return sessioneFresca().then(function(s){ return sb.functions.invoke("team-spazio",{body:corpo,headers:s?{Authorization:"Bearer "+s.access_token}:{}}); }).then(function(r){
      if(r.error&&r.error.context&&r.error.context.json) return r.error.context.json().then(function(j){ return {err:j.errore||r.error.message}; },function(){ return {err:r.error.message}; });
      if(r.error) return {err:r.error.message}; if(r.data&&r.data.errore) return {err:r.data.errore}; return {ok:r.data||{}}; }); };
    var nf=m.querySelector("#tmNew"); if(nf) nf.mansel.onchange=function(){ var l=m.querySelector("#tmManL"), si=nf.mansel.value==="*"; l.hidden=!si; l.style.display=si?"flex":"none"; if(si) nf.manager.focus(); };
    if(nf) nf.onsubmit=function(e){ e.preventDefault(); var b=nf.querySelector("button"), es=m.querySelector("#tmNewEs");
      if(nf.nome.value.trim().length<2){ es.className="esito ko"; es.textContent="Scrivi il nome del team."; return; } if(nf.mansel.value==="*"&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nf.manager.value.trim())){ es.className="esito ko"; es.textContent="Scrivi l'email del team manager."; nf.manager.focus(); return; } b.disabled=true; es.className="esito"; es.textContent="Creo il team…";
      fnTeam({azione:"admin_crea_team",nome:nf.nome.value.trim(),manager_email:(nf.mansel.value==="*"?nf.manager.value.trim():nf.mansel.value)||null,livello:+nf.livello.value,posti:+nf.posti.value||0,nota:nf.nota.value.trim()||null}).then(function(x){ b.disabled=false;
        if(x.err){ es.className="esito ko"; es.textContent=x.err; return; } toast("Team creato"); teamBox(m); }); };
    m.querySelectorAll("[data-tmpform]").forEach(function(f){
      var spunt=function(){ return [].slice.call(f.querySelectorAll('input[name=pil]:checked')); };
      var agg=function(){ var n=spunt().length; f.querySelector("[data-tmpb]").textContent=n>1?"Aggiungi "+n+" piloti":"Aggiungi pilota"; f.querySelectorAll("[data-solo]").forEach(function(l){ l.style.display=n>0?"none":"flex"; }); f.numero.closest("label").style.display=n>1?"none":"flex"; };
      f.addEventListener("change",function(e){ if(e.target.name==="pil") agg(); });
      f.onsubmit=function(e){ e.preventDefault(); var b=f.querySelector("[data-tmpb]"), es=f.querySelector("[data-tmpes]"), S=spunt();
      if(S.length){ b.disabled=true; es.className="esito"; var ok=0, ko=[], comuni={};
        ["categoria","telaio","motore","logger"].forEach(function(k){ var v=f[k].value.trim(); if(v) comuni[k]=v; }); if(S.length===1&&f.numero.value.trim()) comuni.numero=f.numero.value.trim();
        var vai=function(i){ if(i>=S.length){ b.disabled=false; if(ko.length){ es.className="esito ko"; es.textContent=(ok?ok+" aggiunti. ":"")+"Non aggiunti: "+ko.join("; "); if(ok) setTimeout(function(){ teamBox(m); },2500); return; } toast(ok===1?"Pilota aggiunto":ok+" piloti aggiunti"); teamBox(m); return; }
          var x=S[i]; es.textContent="Aggiungo "+(i+1)+" di "+S.length+"…";
          fnTeam(Object.assign({azione:"admin_aggiungi_pilota",team:f.dataset.tmpform,nome:x.dataset.nome,email:x.value},comuni)).then(function(y){ if(y.err) ko.push(x.dataset.nome+" ("+y.err+")"); else ok++; vai(i+1); }); };
        vai(0); return; }
      if(!f.nome.value.trim()){ es.className="esito ko"; es.textContent="Scrivi il nome del pilota."; return; } b.disabled=true; es.className="esito"; es.textContent="Aggiungo il pilota…";
      var c={azione:"admin_aggiungi_pilota",team:f.dataset.tmpform}; ["nome","numero","categoria","telaio","motore","logger","email"].forEach(function(k){ var v=f[k].value.trim(); if(v) c[k]=v; });
      fnTeam(c).then(function(x){ b.disabled=false; if(x.err){ es.className="esito ko"; es.textContent=x.err; return; } toast("Pilota aggiunto"); teamBox(m); }); }; });
    m.querySelectorAll("[data-tmpassa]").forEach(function(f){ f.onsubmit=function(e){ e.preventDefault(); var b=f.querySelector("button"), es=f.querySelector("[data-tmpassaes]"), em=f.email.value.trim();
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ es.className="esito ko"; es.textContent="Scrivi l'email del team manager."; return; }
      if(f.dataset.ok!==em){ f.dataset.ok=em; es.className="esito"; es.textContent="Controlla l'email e tocca di nuovo «Passa il team» per confermare."; return; }
      b.disabled=true; es.className="esito"; es.textContent="Passo il team…";
      db().rpc("admin_team_passa",{p_team:f.dataset.tmpassa,p_email:em}).then(function(r){ b.disabled=false; if(r.error){ es.className="esito ko"; es.textContent=errTxt(r.error); return; } toast("Team passato a "+em); teamBox(m); }); }; });
    m.querySelectorAll("[data-tmcod]").forEach(function(f){ f.onsubmit=function(e){ e.preventDefault(); var b=f.querySelector("button"), es=f.querySelector("[data-tmcodes]"), c=f.codice.value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
      if(c.length<4){ es.className="esito ko"; es.textContent="Il codice deve avere almeno 4 lettere o numeri."; return; } if(!(+f.sconto.value>=1&&+f.sconto.value<=90)){ es.className="esito ko"; es.textContent="Scrivi lo sconto, da 1 a 90: lo decide Salvo, non parte più da solo."; return; }
      b.disabled=true; es.className="esito"; es.textContent="Creo il codice su Stripe…";
      sessioneFresca().then(function(s){ if(!s) return {error:{message:"Il tuo accesso è scaduto: esci e rientra nel Box."}}; return sb.functions.invoke("stripe-team",{body:{azione:"crea",team:f.dataset.tmcod,codice:c,sconto:+f.sconto.value},headers:{Authorization:"Bearer "+s.access_token}}); }).then(function(r){
        b.disabled=false; var d=r&&r.data, er=(d&&d.errore)||(r&&r.error&&r.error.message);
        if(er){ es.className="esito ko"; es.textContent=er; return; }
        toast("Codice "+d.codice+" attivo: "+d.sconto+"% per sempre"+(d.live?"":" (modalità di prova)")); teamBox(m); },function(x){ b.disabled=false; es.className="esito ko"; es.textContent=String(x&&x.message||x); }); }; });
    m.querySelectorAll("[data-tmform]").forEach(function(f){ f.onsubmit=function(e){ e.preventDefault(); var b=f.querySelector("button"); b.disabled=true;
      db().from("team").update({livello:+f.livello.value,posti:+f.posti.value||0,fine:f.fine.value?new Date(f.fine.value+"T23:59:00").toISOString():null,nota:f.nota.value.trim()||null}).eq("id",f.dataset.tmform).then(function(x){ b.disabled=false; if(x.error){ toast(errTxt(x.error),true); return; } toast("Team aggiornato"); teamBox(m); }); }; });
    contattiTeam(m);
  });
}
var CHU=null;
/* «Chiedi al campione» (13/11/2026): le domande dei piloti ad Angelo. Ogni due settimane se ne propongono 5, lui ne sceglie una.
   Prima che esca: messaggio al pilota per l'ok sul nome; minorenni solo iniziali. Nessun premio.
   ADM-01 (25/11/2026): messaggi nuovi, letti e risposti; apri una richiesta, rispondi dal Box, storico del pilota.
   La risposta il pilota la legge nell'app («Le tue domande»): nessuna notifica, email o WhatsApp parte da qui.
   Lettura e risposta usano le colonne della migrazione 20261125190000: finché non è applicata il Box resta in sola lettura. */
var CAMPF="attesa", CAMPD=null;
function campLetteLoc(){ try{ return JSON.parse(localStorage.getItem("box-camp-lette")||"{}")||{}; }catch(e){ return {}; } }
function campStato(x){ return x.risposta?"risposta":(x.letta_il||campLetteLoc()[x.id])?"letta":"nuova"; }
function campioneBox(m){
  m.innerHTML='<h1>Chiedi al campione</h1><p class="sub">Le domande che i piloti fanno ad Angelo dall\'app. Apri un messaggio per leggerlo, rispondere e vedere lo storico del pilota. Il flusso del video resta: «proposta» le 5 da mandargli, «scelta» quella di Angelo, «uscita» quando il video è fuori.</p><div id="campL"><p class="muted">Carico…</p></div>';
  db().rpc("admin_campione").then(function(r){
    var box=$("#campL"); if(!box) return;
    if(r.error){ box.innerHTML='<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[], COL=!L.length||("risposta" in L[0]);
    var ST=["nuova","proposta","scelta","uscita","scartata"], NV={nome:"nome e cognome",iniziali:"solo iniziali",nessuno:"nessun nome"};
    var ETI={nuova:["Nuovo","ko"],letta:["Letto","wa"],risposta:["Risposto","ok"]};
    function pill(x){ var s=ETI[campStato(x)]; return '<span class="pill '+s[1]+'">'+s[0]+'</span>'; }
    function attesa(x){ return !x.risposta&&x.stato!=="scartata"; }
    var F={attesa:["In attesa",attesa],nuova:["Nuovi",function(x){ return campStato(x)==="nuova"; }],letta:["Letti",function(x){ return campStato(x)==="letta"; }],risposta:["Risposti",function(x){ return !!x.risposta; }],tutte:["Tutti",function(){ return true; }]};
    function avviso(){ return COL?'':'<p class="sub" style="color:var(--warn)">Lettura e risposta non sono ancora attive nel database (manca l\'aggiornamento ADM-01). Puoi leggere i messaggi e gestire il video; lo stato «letto» resta solo su questo computer.</p>'; }
    function elenco(){ CAMPD=null;
      var vis=L.filter(F[CAMPF][1]);
      var nAtt=L.filter(attesa).length;
      box.innerHTML=avviso()
        +'<p class="sub" id="campRiep">'+(nAtt?'<b>'+nAtt+' in attesa di risposta</b>':'<b>Nessun messaggio in attesa.</b> Sei in pari.')+' · '+L.length+' in tutto</p>'
        +'<div class="gtabs" role="tablist" aria-label="Filtra i messaggi">'+Object.keys(F).map(function(k){ var n=L.filter(F[k][1]).length; return '<button type="button" role="tab" data-cf="'+k+'" aria-selected="'+(k===CAMPF)+'">'+F[k][0]+' ('+n+')</button>'; }).join("")+'</div>'
        +(vis.length?'<div class="tw"><table><thead><tr><th>Stato</th><th>Arrivato</th><th>Pilota</th><th>Domanda</th><th>Video</th></tr></thead><tbody>'
          +vis.map(function(x){ return '<tr data-cid="'+x.id+'" tabindex="0" style="cursor:pointer'+(campStato(x)==="nuova"?';font-weight:600':'')+'"><td>'+pill(x)+'</td><td>'+dt(x.created_at,1)+'</td><td><b>'+esc(x.nome||"–")+'</b><br><small class="muted">'+esc(x.email||"")+'</small></td><td style="min-width:240px;white-space:normal">'+esc(String(x.testo||"").slice(0,140))+(String(x.testo||"").length>140?"…":"")+'</td><td>'+esc(x.stato)+'</td></tr>'; }).join("")+'</tbody></table></div>'
          :'<div class="vuoto" id="campVuoto">'+(CAMPF==="attesa"||CAMPF==="nuova"?'Nessun messaggio nuovo. Quando un pilota scrive ad Angelo lo trovi qui.':'Nessun messaggio in questo elenco.')+'</div>');
      box.querySelectorAll("[data-cf]").forEach(function(b){ b.onclick=function(){ CAMPF=b.dataset.cf; elenco(); }; });
      box.querySelectorAll("[data-cid]").forEach(function(tr){ var ap=function(){ apri(+tr.dataset.cid); }; tr.onclick=ap; tr.onkeydown=function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); ap(); } }; });
    }
    function apri(id){ var x=L.filter(function(y){ return y.id===id; })[0]; if(!x) return elenco(); CAMPD=id;
      if(campStato(x)==="nuova"){
        if(COL){ var ora=new Date().toISOString(); x.letta_il=ora; db().from("domande_campione").update({letta_il:ora}).eq("id",id).then(function(z){ if(z.error){ x.letta_il=null; toast(errTxt(z.error),true); } conta(); }); }
        else { var lo=campLetteLoc(); lo[id]=1; try{ localStorage.setItem("box-camp-lette",JSON.stringify(lo)); }catch(e){} conta(); }
      }
      var storia=L.filter(function(y){ return y.user_id&&y.user_id===x.user_id; }).sort(function(a,b){ return new Date(a.created_at)-new Date(b.created_at); });
      box.innerHTML=avviso()+'<p><button type="button" class="btn" id="campInd">← Tutti i messaggi</button></p>'
        +'<div class="box" style="margin-bottom:14px"><p style="margin:0 0 6px">'+pill(x)+' <span class="muted">'+dt(x.created_at,1)+'</span></p>'
        +'<h2 style="margin:0 0 4px">'+esc(x.nome||"Pilota senza nome")+'</h2><p class="muted" style="margin:0 0 12px">'+esc(x.email||"")+(x.telefono?' · '+esc(x.telefono):'')+' · nel video: '+esc(NV[x.nome_video]||x.nome_video)+'</p>'
        +'<p id="campTesto" style="white-space:pre-wrap;font-size:1.05rem;margin:0 0 14px">'+esc(x.testo)+'</p>'
        +'<label style="display:block;font-weight:700;margin-bottom:6px" for="campRisp">Risposta</label>'
        +(x.risposta?'<p class="muted" style="margin:0 0 6px">Risposto il '+dt(x.risposta_il,1)+'. Puoi correggerla: il pilota vede l\'ultima versione.</p>':'')
        +'<textarea id="campRisp" rows="5" maxlength="2000" style="width:100%;box-sizing:border-box"'+(COL?'':' disabled')+' placeholder="Scrivi la risposta al pilota">'+esc(x.risposta||"")+'</textarea>'
        +'<p class="muted" style="margin:6px 0 10px;font-size:.85rem">Il pilota la legge nell\'app, in «Chiedi al campione › Le tue domande». Da qui non parte nessuna notifica.</p>'
        +'<button type="button" class="btn p" id="campInvia"'+(COL?'':' disabled')+'>'+(x.risposta?'Aggiorna la risposta':'Invia la risposta')+'</button>'
        +'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><label>Video <select data-cst="'+x.id+'" aria-label="Stato del video">'+ST.map(function(s){ return '<option'+(s===x.stato?" selected":"")+'>'+s+'</option>'; }).join("")+'</select></label>'
        +'<label>Nota <input data-cnt="'+x.id+'" value="'+esc(x.nota||"")+'" maxlength="120" placeholder="es. esce il 3/12" aria-label="Nota"></label></div></div>'
        +'<h2 style="font-size:1.05rem">Storico con '+esc(x.nome||"questo pilota")+' ('+storia.length+')</h2>'
        +'<div id="campStoria">'+storia.map(function(y){ return '<div class="box" style="padding:12px;margin-bottom:8px'+(y.id===x.id?';border-color:var(--k)':'')+'"><p style="margin:0 0 4px">'+pill(y)+' <span class="muted">'+dt(y.created_at,1)+'</span></p><p style="margin:0;white-space:pre-wrap"><b>Pilota:</b> '+esc(y.testo)+'</p>'+(y.risposta?'<p style="margin:8px 0 0;white-space:pre-wrap"><b>KartLab Pro:</b> '+esc(y.risposta)+' <small class="muted">'+dt(y.risposta_il,1)+'</small></p>':'')+'</div>'; }).join("")+'</div>';
      $("#campInd").onclick=elenco;
      var bi=$("#campInvia"); if(bi) bi.onclick=function(){ var t=$("#campRisp").value.trim(); if(!t){ toast("Scrivi la risposta",true); return; } bi.disabled=true;
        var upd={risposta:t,risposta_il:new Date().toISOString(),risposta_da:(USER&&USER.id)||null}; if(!x.letta_il) upd.letta_il=upd.risposta_il;
        db().from("domande_campione").update(upd).eq("id",x.id).then(function(z){ bi.disabled=false; if(z.error){ toast(errTxt(z.error),true); return; } Object.assign(x,upd); toast("Risposta salvata"); conta(); apri(x.id); }); };
      box.onchange=function(e){ var s=e.target.closest("[data-cst]"), n=e.target.closest("[data-cnt]"); var cid=s?s.dataset.cst:n?n.dataset.cnt:null; if(!cid) return;
        var upd=s?{stato:s.value}:{nota:n.value.trim()||null};
        db().from("domande_campione").update(upd).eq("id",cid).then(function(z){ if(z.error){ toast(errTxt(z.error),true); return; } Object.assign(x,upd); toast("Salvato"); conta(); }); };
      window.scrollTo(0,0);
    }
    box.onchange=null;
    if(CAMPD&&L.some(function(y){ return y.id===CAMPD; })) apri(CAMPD); else elenco();
  });
}
/* ADM-01: messaggi in attesa di risposta (non scartati). Prima della migrazione: le domande con stato «nuova». */
function contaCampione(){ try{
  return db().from("domande_campione").select("id",{count:"exact",head:true}).is("risposta",null).neq("stato","scartata").then(function(r){
    if(!r.error) return r.count||0;
    return db().from("domande_campione").select("id",{count:"exact",head:true}).eq("stato","nuova").then(function(z){ return z.error?0:(z.count||0); });
  },function(){ return 0; });
  }catch(e){ return Promise.resolve(0); } }
function chatBox(m){
  if(CHU) return chatFilo(m,CHU);
  db().rpc("admin_chat").then(function(r){
    if(r.error){ m.innerHTML='<h1>Chat piloti</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[];
    m.innerHTML='<h1>Chat piloti</h1><p class="sub">Le domande che i piloti fanno a "Chiedi a Max" nell\'app. Risponde l\'AI; quelle in evidenza chiedono una persona (pagamenti, account, "operatore") o l\'AI non ha potuto rispondere. Tocca una chat per leggerla e rispondere tu.</p>'
      +(L.length?'<div class="tw"><table><thead><tr><th>Pilota</th><th>Ultimo messaggio</th><th>Quando</th><th class="num">Messaggi</th><th>Stato</th></tr></thead><tbody>'+L.map(function(c){
        return '<tr class="riga" data-u="'+esc(c.user_id)+'" style="cursor:pointer"><td><b>'+esc(c.nome||"–")+'</b><br><span class="muted">'+esc(c.email||"")+'</span></td><td style="max-width:420px"><span class="muted">'+({utente:"Pilota",ai:"AI",staff:"Tu"}[c.ultimo_ruolo]||"")+':</span> '+esc(String(c.ultimo_testo||"").replace(/\[\[([^\]\n]+)\]\]\s*$/,function(_,x){ return "· "+x.split("|").join(" · "); }).slice(0,140))+'</td><td>'+dt(c.ultimo,true)+'</td><td class="num">'+c.n+'</td><td>'+(c.da_leggere?'<span class="pill wa">da guardare ('+c.da_leggere+')</span>':'<span class="pill ok">ok</span>')+'</td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessuna chat per ora.</div>');
    m.querySelectorAll("[data-u]").forEach(function(tr){ tr.onclick=function(){ CHU=tr.dataset.u; chatFilo(m,CHU); }; });
  });
}
function chatFilo(m,uid){
  Promise.all([db().from("chat_msg").select("id,ruolo,testo,created_at,letto_staff,meta").eq("user_id",uid).order("created_at",{ascending:true}).limit(300), db().rpc("admin_chat")]).then(function(R){
    if(R[0].error){ m.innerHTML='<div class="vuoto">'+esc(errTxt(R[0].error))+'</div>'; return; }
    var M=R[0].data||[], c=(R[1].data||[]).filter(function(x){ return x.user_id===uid; })[0]||{};
    /* 15/11/2026: la riga [[A|B|C]] di Max nell'app diventa pulsanti: qui la mostro come pulsanti grigi, non come testo */
    var f=function(t){ var pul=""; t=String(t||"").replace(/\n?\s*\[\[([^\]\n]+)\]\]\s*$/,function(_,x){ pul='<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px" title="Pulsanti di risposta che il pilota vede nell\'app">'+x.split("|").map(function(b){ return '<span style="border:1px solid var(--linea);border-radius:999px;padding:3px 10px;font-size:.82rem;color:var(--muted);background:var(--soft)">'+esc(b.trim())+'</span>'; }).join("")+'</div>'; return ""; });
      return esc(t).replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>")+pul; };
    m.innerHTML='<p><button class="btn" id="chIndietro" type="button">← Tutte le chat</button></p><h1>'+esc(c.nome||c.email||"Pilota")+'</h1><p class="sub">'+esc(c.email||"")+' · le tue risposte compaiono al pilota come "Staff KartLab".</p>'
      +'<div class="box" style="display:flex;flex-direction:column;gap:10px;max-height:60vh;overflow:auto" id="chFilo">'+M.map(function(x){ var u=x.ruolo==="utente";
        return '<div style="align-self:'+(u?"flex-start":"flex-end")+';max-width:85%;background:'+(u?"var(--soft)":x.ruolo==="staff"?"var(--k)":"var(--card)")+';color:'+(x.ruolo==="staff"?"#fff":"inherit")+';border:1px solid var(--linea);border-radius:12px;padding:9px 12px;font-size:.93rem;line-height:1.45;overflow-wrap:anywhere"><div class="muted" style="font-size:.72rem;font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px;'+(x.ruolo==="staff"?"color:#fff;opacity:.8":"")+'">'+({utente:"Pilota",ai:"AI",staff:"Tu · staff"}[x.ruolo])+' · '+dt(x.created_at,true)+(x.meta&&x.meta.errore?' · errore AI':'')+'</div>'+f(x.testo)+'</div>'; }).join("")+'</div>'
      +'<form id="chForm" class="box" style="margin-top:12px;display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap" novalidate><label style="flex:1 1 260px;display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Rispondi come staff<textarea id="chTxt" rows="3" maxlength="4000" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font:inherit;font-size:1rem;background:var(--card);color:var(--fg)"></textarea></label><button class="btn p" type="submit">Invia</button><span class="muted" id="chMsg" role="status"></span></form>';
    var fl=$("#chFilo"); fl.scrollTop=fl.scrollHeight;
    $("#chIndietro").onclick=function(){ CHU=null; chatBox(m); };
    var daLeggere=M.filter(function(x){ return x.ruolo==="utente"&&!x.letto_staff; }).map(function(x){ return x.id; });
    if(daLeggere.length) db().from("chat_msg").update({letto_staff:true}).in("id",daLeggere).then(function(){ conta(); });
    $("#chForm").onsubmit=function(e){ e.preventDefault(); var t=($("#chTxt").value||"").trim(); if(!t) return;
      var b=e.target.querySelector("button"); b.disabled=true; $("#chMsg").textContent="Invio…";
      db().from("chat_msg").insert({user_id:uid,ruolo:"staff",testo:t,letto_staff:true}).then(function(r){ b.disabled=false; if(r.error){ $("#chMsg").textContent=errTxt(r.error); return; } toast("Risposta inviata: il pilota la vede nella chat dell'app"); chatFilo(m,uid); }); };
  });
}
var SST={q:"",io:false,g:90,sel:{},mod:null,piste:null,cat:null,reg:""};
function sessioni(m){
  m.innerHTML='<h1>Sessioni in pista</h1><p class="sub">Caricamento…</p>';
  Promise.all([db().rpc("admin_sessioni",{p_giorni:SST.g}), SST.piste?{data:SST.piste}:db().from("piste").select("id,nome").order("nome"), SST.cat?{data:SST.cat}:db().from("cat_piste").select("nome,regione,paese").then(function(x){ return x; },function(){ return {data:[]}; })]).then(function(R){ if(!SST.cat&&R[2]&&!R[2].error) SST.cat=R[2].data||[];
    var r=R[0]; if(!SST.piste&&!(R[1]&&R[1].error)) SST.piste=R[1].data||[];
    if(r.error){ m.innerHTML='<h1>Sessioni in pista</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var A=r.data||[], byId={}; A.forEach(function(x){ byId[x.turno_id]=x; });
    Object.keys(SST.sel).forEach(function(k){ if(!byId[k]) delete SST.sel[k]; }); if(SST.mod&&!byId[SST.mod]) SST.mod=null;
    /* regione della pista dal catalogo (per nome); Pista del Lago e Triscina hanno ancora un codice vecchio: sono in Sicilia */
    var RG={}; (SST.cat||[]).forEach(function(c){ RG[String(c.nome||"").toLowerCase()]=c.regione||(c.paese&&c.paese!=="IT"?"Estero":""); });
    var regione=function(x){ var n=String(x.pista||"").toLowerCase(); if(RG[n]) return RG[n]; if(/lago|partinico|triscina|sole luna|siracusa|ragusa/.test(n)) return "Sicilia"; return "Non indicata"; };
    A.forEach(function(x){ x.regione=regione(x); });
    var t3=function(x){ if(x==null||!isFinite(+x)) return "–"; x=+x; if(x<60) return x.toFixed(2).replace(".",","); var m=Math.floor(x/60), r=(x-m*60).toFixed(2); if(+r>=60){ m++; r=(0).toFixed(2); } return m+":"+(+r<10?"0":"")+r.replace(".",","); };
    var prob=function(x){ var p=[]; if(!x.giri) p.push("nessun giro letto"); else { /* giro di uscita e di rientro sono giri a metà: ci sono e vanno bene. Problema solo se mancano giri */ if(x.giri_dichiarati&&x.giri<x.giri_dichiarati) p.push("letti "+x.giri+" giri su "+x.giri_dichiarati); if(!x.con_telemetria) p.push("senza telemetria"); if(x.best==null) p.push("nessun tempo"); } return p; };
    function disegna(){
      var Q=SST.q.toLowerCase();
      var L0=A.filter(function(x){ return SST.io||!x.admin; });
      var L=A.filter(function(x){ if(!SST.io&&x.admin) return false; if(SST.reg&&x.regione!==SST.reg) return false; return !Q||((x.email||"")+" "+(x.nome||"")+" "+(x.pista||"")+" "+(x.file_origine||"")).toLowerCase().indexOf(Q)>=0; });
      var pil={}, giri=0, np=0; L.forEach(function(x){ pil[x.user_id]=1; giri+=x.giri||0; if(prob(x).length) np++; });
      var sel=Object.keys(SST.sel), tutti=L.length&&L.every(function(x){ return SST.sel[x.turno_id]; });
      var h='<h1>Sessioni in pista</h1><p class="sub">I turni caricati dai piloti: pista, data, giri letti e giro migliore. Serve a vedere chi usa l\'app e se i file del logger vengono letti bene. Telemetria e setup restano privati del pilota.</p>'
        +'<div class="kpi">'
        +'<div class="c r"><small>Turni caricati</small><b>'+L.length+'</b><span>negli ultimi '+SST.g+' giorni</span></div>'
        +'<div class="c v"><small>Piloti</small><b>'+Object.keys(pil).length+'</b><span>hanno caricato almeno un turno</span></div>'
        +'<div class="c"><small>Giri</small><b>'+giri+'</b><span>in tutto</span></div>'
        +'<div class="c '+(np?"a":"v")+'"><small>Da controllare</small><b>'+np+'</b><span>file letti male o incompleti</span></div></div>'
        +(function(){ var G={}; L0.filter(function(x){ return !Q||((x.email||"")+" "+(x.nome||"")+" "+(x.pista||"")+" "+(x.file_origine||"")).toLowerCase().indexOf(Q)>=0; }).forEach(function(x){ var g=G[x.regione]=G[x.regione]||{r:x.regione,t:0,g:0,u:{},p:{},d:{}}; g.t++; g.g+=x.giri||0; g.u[x.user_id]=1; g.p[x.pista]=1; g.d[x.user_id+"|"+x.data+"|"+x.pista]=1; });
           var R=Object.keys(G).map(function(k){ return G[k]; }).sort(function(a,b){ return b.g-a.g; }); if(!R.length) return "";
           return '<h2 style="margin-top:6px">Per regione</h2><div class="tw" style="margin-bottom:12px"><table><thead><tr><th>Regione</th><th class="num">Uscite</th><th class="num">Turni</th><th class="num">Giri</th><th class="num">Piloti</th><th>Piste</th><th></th></tr></thead><tbody>'
             +R.map(function(g){ var on=SST.reg===g.r; return '<tr'+(on?' style="background:var(--soft)"':'')+'><td><b>'+esc(g.r)+'</b></td><td class="num">'+Object.keys(g.d).length+'</td><td class="num">'+g.t+'</td><td class="num"><b>'+g.g+'</b></td><td class="num">'+Object.keys(g.u).length+'</td><td><span class="muted" style="font-size:.85rem">'+esc(Object.keys(g.p).join(", "))+'</span></td><td><button type="button" class="btn '+(on?'p':'g')+'" data-sreg="'+esc(g.r)+'">'+(on?'✓ filtrato':'Solo questa')+'</button></td></tr>'; }).join("")
             +'</tbody></table></div>'+(SST.reg?'<p style="margin:-4px 0 12px"><b>Filtro regione: '+esc(SST.reg)+'</b> · <button type="button" class="btn g" data-sreg="">Mostra tutte le regioni</button></p>':''); })()
        +'<div class="bar"><input type="search" id="sq" placeholder="Cerca pilota, pista o file" value="'+esc(SST.q)+'" aria-label="Cerca sessioni"><select id="sg" aria-label="Periodo">'+[7,30,90,365,3650].map(function(n){return '<option value="'+n+'"'+(n===SST.g?' selected':'')+'>'+(n===3650?"tutte":"ultimi "+n+" giorni")+'</option>';}).join("")+'</select><label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="sio"'+(SST.io?" checked":"")+'> anche le mie</label></div>'
        +'<div class="box az" id="sAz" style="margin-bottom:12px;align-items:center"><b>'+(sel.length?sel.length+(sel.length===1?" sessione selezionata":" sessioni selezionate"):"Seleziona una o più sessioni con la casella a sinistra")+'</b><span class="sp"></span>'
          +'<button class="btn" type="button" id="sMod"'+(sel.length===1?'':' disabled')+'>Modifica</button>'
          +'<span id="sDelW"><button class="btn d" type="button" id="sDel"'+(sel.length?'':' disabled')+'>Elimina selezionate</button></span>'
          +(sel.length?'<button class="btn g" type="button" id="sNone">Togli selezione</button>':'')+'</div>'
        +(SST.mod?formMod(byId[SST.mod]):'')
        +(L.length?'<div class="tw"><table><thead><tr><th><input type="checkbox" id="sAll" aria-label="Seleziona tutte"'+(tutti?" checked":"")+'></th><th>Caricato</th><th>Pilota</th><th>Pista e turno</th><th class="num">Giri</th><th class="num">Migliore</th><th class="num">Media</th><th class="num">V max</th><th>File</th><th>Stato</th></tr></thead><tbody>'
          +L.map(function(x){ var p=prob(x);
            return '<tr'+(SST.sel[x.turno_id]?' style="background:var(--soft)"':'')+'><td><input type="checkbox" class="sCk" data-id="'+esc(x.turno_id)+'" aria-label="Seleziona"'+(SST.sel[x.turno_id]?" checked":"")+'></td><td>'+dt(x.caricato,true)+'</td><td><b>'+esc(x.nome||"–")+'</b>'+(x.admin?' <span class="pill">tu</span>':'')+'<br><span class="muted">'+esc(x.email||"")+'</span></td>'
              +'<td>'+esc(x.pista)+'<br><span class="muted">'+dt(x.data)+(x.ora?" "+esc(String(x.ora).slice(0,5)):"")+(x.telaio?" · "+esc(x.telaio):"")+'</span></td>'
              +'<td class="num">'+(x.giri_completi||0)+(x.giri_dichiarati?' / '+x.giri_dichiarati:'')+'</td><td class="num"><b>'+t3(x.best)+'</b></td><td class="num">'+t3(x.media)+'</td><td class="num">'+(x.vmax?Math.round(x.vmax)+" km/h":"–")+'</td>'
              +'<td><span class="muted" style="font-size:.8rem;word-break:break-all">'+esc(x.file_origine||"inserito a mano")+'</span></td>'
              +'<td>'+(p.length?'<span class="pill wa">'+esc(p.join(", "))+'</span>':'<span class="pill ok">ok</span>')+'</td></tr>'; }).join("")
          +'</tbody></table></div>':'<div class="vuoto">Nessun turno caricato nel periodo.</div>');
      m.innerHTML=h;
      var q=m.querySelector("#sq"); q.oninput=function(){ SST.q=q.value; var pos=q.selectionStart; disegna(); var n=m.querySelector("#sq"); n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} };
      m.querySelector("#sio").onchange=function(){ SST.io=this.checked; disegna(); };
      m.querySelector("#sg").onchange=function(){ SST.g=+this.value; sessioni(m); };
      m.querySelectorAll("[data-sreg]").forEach(function(b){ b.onclick=function(){ var r=b.dataset.sreg; SST.reg=(SST.reg===r||!r)?"":r; disegna(); }; });
      m.querySelectorAll(".sCk").forEach(function(c){ c.onchange=function(){ if(c.checked) SST.sel[c.dataset.id]=1; else delete SST.sel[c.dataset.id]; disegna(); }; });
      var all=m.querySelector("#sAll"); if(all) all.onchange=function(){ L.forEach(function(x){ if(all.checked) SST.sel[x.turno_id]=1; else delete SST.sel[x.turno_id]; }); disegna(); };
      var no=m.querySelector("#sNone"); if(no) no.onclick=function(){ SST.sel={}; SST.mod=null; disegna(); };
      m.querySelector("#sMod").onclick=function(){ SST.mod=Object.keys(SST.sel)[0]; disegna(); var f=m.querySelector("#sF"); if(f) f.scrollIntoView({block:"nearest"}); };
      m.querySelector("#sDel").onclick=function(){ var ids=Object.keys(SST.sel), giri=ids.reduce(function(a,k){ return a+((byId[k]&&byId[k].giri)||0); },0);
        m.querySelector("#sDelW").innerHTML='<span class="chiedi">Eliminare '+ids.length+(ids.length===1?" sessione":" sessioni")+' ('+giri+' giri e telemetria)? Non si torna indietro. <button class="btn d" type="button" id="sDel2">Sì, elimina</button><button class="btn g" type="button" id="sDel3">No</button></span>';
        m.querySelector("#sDel3").onclick=disegna;
        m.querySelector("#sDel2").onclick=function(){ this.disabled=true; this.textContent="Elimino…";
          db().rpc("admin_turni_elimina",{p_ids:ids}).then(function(r){ if(r.error){ toast(errTxt(r.error)); disegna(); return; } toast((r.data||0)+(r.data===1?" sessione eliminata":" sessioni eliminate")); SST.sel={}; SST.mod=null; sessioni(m); }); }; };
      var f=m.querySelector("#sF"); if(f){
        m.querySelector("#sFA").onclick=function(){ SST.mod=null; disegna(); };
        f.onsubmit=function(e){ e.preventDefault(); var b=f.querySelector("button[type=submit]"); b.disabled=true; m.querySelector("#sFE").textContent="";
          db().rpc("admin_turno_modifica",{p_id:SST.mod,p_data:f.d.value||null,p_ora:f.o.value||null,p_pista:f.p.value||null,p_telaio:f.t.value.trim()||null}).then(function(r){ b.disabled=false;
            if(r.error){ m.querySelector("#sFE").textContent=errTxt(r.error); return; } toast("Sessione aggiornata"); SST.mod=null; sessioni(m); }); };
      }
    }
    function formMod(x){ if(!x) return "";
      var pi=(SST.piste||[]), cur=pi.filter(function(p){ return p.nome===x.pista; })[0];
      var stessaUscita=A.filter(function(y){ return y.user_id===x.user_id&&y.data===x.data&&y.pista===x.pista; }).length;
      return '<form class="box" id="sF" novalidate style="margin-bottom:12px"><h2 style="margin-top:0">Modifica sessione · '+esc(x.nome||x.email||"")+'</h2>'
        +'<div class="az" style="flex-wrap:wrap;gap:12px">'
        +'<label class="l">Data<input type="date" name="d" value="'+esc(x.data||"")+'"></label>'
        +'<label class="l">Ora del turno<input type="time" name="o" value="'+esc(x.ora?String(x.ora).slice(0,5):"")+'"></label>'
        +'<label class="l">Pista<select name="p"><option value="">'+(cur?"":"(lascia com\'è) ")+'</option>'+pi.map(function(p){ return '<option value="'+esc(p.id)+'"'+(cur&&cur.id===p.id?" selected":"")+'>'+esc(p.nome)+'</option>'; }).join("")+'</select></label>'
        +'<label class="l" style="flex:1 1 240px">Telaio<input name="t" maxlength="120" value="'+esc(x.telaio||"")+'"></label></div>'
        +'<p class="muted" style="font-size:.82rem">Data, pista e telaio sono della giornata: cambiano per tutti i turni di quella uscita'+(stessaUscita>1?' (qui ne vedi '+stessaUscita+')':'')+'. L\'ora vale solo per questo turno.</p>'
        +'<p class="err" id="sFE"></p><div class="az"><button class="btn p" type="submit">Salva</button><button class="btn g" type="button" id="sFA">Annulla</button></div></form>';
    }
    disegna();
  });
}
/* pagine del sito: accese o spente. Una pagina spenta sparisce da menu e piè di pagina e chi la apre torna alla home */
/* Social: due viste. «Gestione» (riquadri con Approva, Ferma, Riprova) e «Riepilogo» (solo lettura, tutte le righe di social_piano). */
var SOC_VISTA_K="box-social-vista";
function socVista(){ try{ return localStorage.getItem(SOC_VISTA_K)==="riepilogo"?"riepilogo":"gestione"; }catch(e){ return "gestione"; } }
function socSwitch(m,att){
  return '<div class="srp-sw" role="tablist" aria-label="Vista"><button type="button" role="tab" data-sv="gestione" aria-selected="'+(att==="gestione")+'">Gestione</button><button type="button" role="tab" data-sv="riepilogo" aria-selected="'+(att==="riepilogo")+'">Riepilogo</button></div>';
}
function socSwitchBind(m){ [].slice.call(m.querySelectorAll("[data-sv]")).forEach(function(b){ b.onclick=function(){ try{ localStorage.setItem(SOC_VISTA_K,b.dataset.sv); }catch(e){} socialBox(m); }; }); }
/* Riepilogo: sola lettura. Nessuna scrittura su social_piano da qui. Tipologia e link al post ricavati da come social-pubblica pubblica ogni canale:
   ig_storia = storia; ig_post: più immagini = carosello (CAROUSEL), video = Reel (REELS), una immagine = post;
   fb: più immagini = carosello (post con più foto), video = video (/videos), link senza immagine = post con link, una immagine = post (/photos);
   tiktok: video = video, immagini = post. Link al post: solo Facebook, dall'id salvato in esito (post: pagina_post, foto: /photos, video: /videos). */
var SRP={periodo:"tutto",da:"",a:"",canale:"",tipo:"",stato:"",annullati:true};
try{ var _srp=JSON.parse(localStorage.getItem("box-social-riepilogo")||"null"); if(_srp) for(var _k in SRP) if(_k in _srp) SRP[_k]=_srp[_k]; }catch(e){}
function srpMedia(x){ return String(x.immagine||"").split(/\s*[,\n]\s*/).filter(Boolean); }
function srpVideo(u){ return /\.(mp4|mov|m4v|webm)($|\?)/i.test(u); }
function srpTipo(x){ var F=srpMedia(x), v=F.some(srpVideo);
  if(x.canale==="ig_storia") return "Storia";
  if(x.canale==="ig_post") return !F.length?"Non disponibile":v?"Reel":F.length>1?"Carosello":"Post";
  if(x.canale==="fb") return v?"Video":F.length>1?"Carosello":"Post";
  if(x.canale==="tiktok") return !F.length?"Non disponibile":v?"Video":F.length>1?"Carosello":"Post";
  return v?"Video":F.length>1?"Carosello":F.length?"Post":"Non disponibile"; }
function srpLinkPost(x){ var id=x.esito&&x.esito.id; if(x.stato!=="pubblicato"||x.canale!=="fb"||!id||!/^[0-9_]+$/.test(String(id))) return "";
  id=String(id); if(id.indexOf("_")>0){ var p=id.split("_"); return "https://www.facebook.com/"+p[0]+"/posts/"+p[1]; }
  var F=srpMedia(x); if(F.some(srpVideo)) return "https://www.facebook.com/watch/?v="+id;
  if(F.length===1&&!x.link) return "https://www.facebook.com/photo/?fbid="+id;
  return ""; }
function srpTitolo(x){ var t=String(x.testo||"").split("\n").map(function(s){ return s.trim(); }).filter(Boolean)[0]||"";
  if(t) return t; var F=srpMedia(x); return F.length?("File: "+F[0].split("/").pop()):"Non disponibile"; }
function socialRiepilogo(m){
  var CAN={fb:"Facebook",ig_post:"Instagram",ig_storia:"Storia Instagram",tiktok:"TikTok"}, ST={bozza:"Bozza",approvato:"Approvato",in_invio:"In invio",pubblicato:"Pubblicato",errore:"Errore",annullato:"Annullato"};
  var testa='<h1>Social (FB e IG)</h1>'+socSwitch(m,"riepilogo")+'<p class="sub">Tutte le pubblicazioni del piano social, passate e future, in qualsiasi stato. Solo consultazione: per approvare, fermare o riprovare usa «Gestione».</p>';
  m.innerHTML=testa+'<p class="sub">Caricamento…</p>'; socSwitchBind(m);
  var tutte=[], PAG=1000;
  (function pagina(da){ db().from("social_piano").select("id,quando,canale,stato,testo,immagine,link,esito,pubblicato_il").order("quando").order("id").range(da,da+PAG-1).then(function(r){
    if(r.error){ m.innerHTML=testa+'<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; socSwitchBind(m); return; }
    var d=r.data||[]; tutte=tutte.concat(d); if(d.length===PAG) pagina(da+PAG); else disegna();
  }); })(0);
  var salva=function(){ try{ localStorage.setItem("box-social-riepilogo",JSON.stringify(SRP)); }catch(e){} };
  var dt=function(d){ return d?new Date(d).toLocaleString("it-IT",{weekday:"short",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):""; };
  var giorno=function(s,fine){ if(!s) return null; var d=new Date(s+"T00:00:00"); if(fine) d.setDate(d.getDate()+1); return d.getTime(); };
  function filtra(L){ var ora=Date.now(), g=864e5, lo=null, hi=null;
    if(SRP.periodo==="futuri") lo=ora; else if(SRP.periodo==="passati") hi=ora;
    else if(SRP.periodo==="prossimi7"){ lo=ora; hi=ora+7*g; } else if(SRP.periodo==="ultimi7"){ lo=ora-7*g; hi=ora; } else if(SRP.periodo==="ultimi30"){ lo=ora-30*g; hi=ora; }
    else if(SRP.periodo==="date"){ lo=giorno(SRP.da); hi=giorno(SRP.a,true); }
    return L.filter(function(x){ var t=Date.parse(x.quando);
      if(lo!=null&&t<lo) return false; if(hi!=null&&t>=hi) return false;
      if(SRP.canale&&x.canale!==SRP.canale) return false; if(SRP.tipo&&srpTipo(x)!==SRP.tipo) return false;
      if(SRP.stato&&x.stato!==SRP.stato) return false; if(!SRP.annullati&&x.stato==="annullato"&&SRP.stato!=="annullato") return false; return true; }); }
  function opz(v,lista){ return lista.map(function(o){ return '<option value="'+esc(o[0])+'"'+(o[0]===v?" selected":"")+'>'+esc(o[1])+'</option>'; }).join(""); }
  function disegna(){
    var L=filtra(tutte), ora=Date.now(), conta=function(s){ return L.filter(function(x){ return x.stato===s; }).length; };
    var canali=Object.keys(tutte.reduce(function(a,x){ a[x.canale]=1; return a; },{})).sort(), tipi=Object.keys(tutte.reduce(function(a,x){ a[srpTipo(x)]=1; return a; },{})).sort(), stati=Object.keys(tutte.reduce(function(a,x){ a[x.stato]=1; return a; },{}));
    ["bozza","approvato","in_invio","pubblicato","errore","annullato"].forEach(function(s){ if(stati.indexOf(s)<0) stati.push(s); });
    var kpi=[["Totale",L.length,""],["Bozze",conta("bozza"),"wa"],["Approvate",conta("approvato"),"in"],["Pubblicate",conta("pubblicato"),"ok"],["Annullate",conta("annullato"),""],["Errori",conta("errore"),"ko"]].concat(conta("in_invio")?[["In invio",conta("in_invio"),"in"]]:[]);
    var h=testa
      +'<form class="box srp-f" id="srpF" novalidate>'
      +'<label>Periodo<select name="periodo">'+opz(SRP.periodo,[["tutto","Tutto"],["futuri","Solo future"],["passati","Solo passate"],["prossimi7","Prossimi 7 giorni"],["ultimi7","Ultimi 7 giorni"],["ultimi30","Ultimi 30 giorni"],["date","Dal… al…"]])+'</select></label>'
      +(SRP.periodo==="date"?'<label>Dal<input type="date" name="da" value="'+esc(SRP.da)+'"></label><label>Al<input type="date" name="a" value="'+esc(SRP.a)+'"></label>':'')
      +'<label>Canale<select name="canale">'+opz(SRP.canale,[["","Tutti"]].concat(canali.map(function(c){ return [c,CAN[c]||c]; })))+'</select></label>'
      +'<label>Tipologia<select name="tipo">'+opz(SRP.tipo,[["","Tutte"]].concat(tipi.map(function(t){ return [t,t]; })))+'</select></label>'
      +'<label>Stato<select name="stato">'+opz(SRP.stato,[["","Tutti"]].concat(stati.map(function(s){ return [s,ST[s]||s]; })))+'</select></label>'
      +'<label class="srp-ck"><input type="checkbox" name="annullati"'+(SRP.annullati?" checked":"")+'> Mostra annullate</label>'
      +'<button class="btn g" type="button" id="srpR">Azzera filtri</button></form>'
      +'<div class="srp-k">'+kpi.map(function(k){ return '<div class="srp-kc '+k[2]+'"><b>'+k[1]+'</b><span>'+esc(k[0])+'</span></div>'; }).join("")+'</div>'
      +'<p class="sub srp-n">'+(L.length===tutte.length?'Tutte le '+tutte.length+' righe del piano.':L.length+' righe su '+tutte.length+' con questi filtri.')+' Ordine cronologico: prima le passate, poi la riga «Adesso», poi le future.'+(L.some(function(x){ return Date.parse(x.quando)>=ora; })&&L.some(function(x){ return Date.parse(x.quando)<ora; })?' <a href="#" id="srpAd">Vai ad adesso ↓</a>':'')+'</p>';
    if(!L.length){ m.innerHTML=h+'<div class="vuoto">Nessuna pubblicazione con questi filtri.</div>'; return lega(); }
    var righe="", messo=false;
    L.forEach(function(x){ var fut=Date.parse(x.quando)>=ora;
      if(fut&&!messo){ messo=true; righe+='<tr class="srp-ora" id="srpOra"><td colspan="8"><span>Adesso · '+esc(dt(new Date(ora)))+'</span></td></tr>'; }
      var lp=srpLinkPost(x), err=x.esito&&x.esito.errore, t=String(x.testo||""), tit=srpTitolo(x);
      var pill=x.stato==="pubblicato"?"ok":x.stato==="errore"?"ko":x.stato==="approvato"||x.stato==="in_invio"?"in":x.stato==="bozza"?"wa":"";
      righe+='<tr class="'+(fut?"srp-fut":"srp-pas")+(x.stato==="annullato"?" srp-ann":"")+'" data-id="'+x.id+'">'
        +'<td data-l="Prevista"><span><span class="srp-q">'+esc(dt(x.quando))+'</span><small class="srp-pf">'+(fut?"Futura":"Passata")+'</small></span></td>'
        +'<td data-l="Canale">'+esc(CAN[x.canale]||x.canale||"Non disponibile")+'</td>'
        +'<td data-l="Tipologia">'+esc(srpTipo(x))+'</td>'
        +'<td data-l="Contenuto" class="srp-t"><div>'+(t&&t.trim()!==tit?'<details><summary>'+esc(tit)+'</summary><div class="srp-tt">'+esc(t)+'</div></details>':'<span>'+esc(tit)+'</span>')
          +(x.link?'<small class="srp-dest">Destinazione: <a href="'+esc(x.link)+'" target="_blank" rel="noopener">'+esc(x.link.replace(/^https?:\/\//,""))+'</a></small>':'')+'</div></td>'
        +'<td data-l="Stato"><span class="pill '+pill+'">'+esc(ST[x.stato]||x.stato||"Non disponibile")+'</span></td>'
        +'<td data-l="Pubblicata il">'+(x.pubblicato_il?esc(dt(x.pubblicato_il)):x.stato==="pubblicato"?"Non disponibile":"—")+'</td>'
        +'<td data-l="Post">'+(lp?'<a href="'+esc(lp)+'" target="_blank" rel="noopener">Apri il post ↗</a>':x.stato==="pubblicato"?'<span class="srp-no">Non disponibile</span>':"—")+'</td>'
        +'<td data-l="Errore" class="srp-e">'+(err?esc(err):'<span class="srp-no">—</span>')+'</td></tr>'; });
    if(!messo) righe+='<tr class="srp-ora" id="srpOra"><td colspan="8"><span>Adesso · '+esc(dt(new Date(ora)))+' · nessuna pubblicazione futura con questi filtri</span></td></tr>';
    m.innerHTML=h+'<div class="box srp-w"><table class="srp"><thead><tr><th>Prevista</th><th>Canale</th><th>Tipologia</th><th>Contenuto</th><th>Stato</th><th>Pubblicata il</th><th>Post</th><th>Errore</th></tr></thead><tbody>'+righe+'</tbody></table></div>';
    lega();
  }
  function lega(){ socSwitchBind(m); var f=m.querySelector("#srpF"); if(!f) return;
    f.onchange=function(){ SRP.periodo=f.periodo.value; SRP.canale=f.canale.value; SRP.tipo=f.tipo.value; SRP.stato=f.stato.value; SRP.annullati=f.annullati.checked; if(f.da) SRP.da=f.da.value; if(f.a) SRP.a=f.a.value; salva(); disegna(); };
    m.querySelector("#srpR").onclick=function(){ SRP={periodo:"tutto",da:"",a:"",canale:"",tipo:"",stato:"",annullati:true}; salva(); disegna(); };
    var ad=m.querySelector("#srpAd"); if(ad) ad.onclick=function(e){ e.preventDefault(); var o=m.querySelector("#srpOra"); if(o) o.scrollIntoView({block:"center"}); }; }
}
function socialBox(m){
  if(socVista()==="riepilogo") return socialRiepilogo(m);
  var CAN={fb:"Facebook (pagina)",ig_post:"Instagram · post",ig_storia:"Instagram · storia"}, ST={bozza:"Da approvare",approvato:"Approvato",in_invio:"In invio",pubblicato:"Pubblicato",errore:"Errore",annullato:"Annullato"};
  m.innerHTML='<h1>Social (FB e IG)</h1><p class="sub">Caricamento…</p>';
  Promise.all([db().from("social_piano").select("*").gte("quando",new Date(Date.now()-14*864e5).toISOString()).order("quando").limit(200),
    sessioneFresca().then(function(s){ return s?sb.functions.invoke("social-pubblica",{body:{azione:"stato"},headers:{Authorization:"Bearer "+s.access_token}}):{data:null}; }).catch(function(){ return {data:null}; })]).then(function(R){
    var r=R[0], st=(R[1]&&R[1].data)||{};
    if(r.error){ m.innerHTML='<h1>Social (FB e IG)</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[], daOk=L.filter(function(x){ return x.stato==="bozza"; }).length;
    var col=st.collegato?'<span style="color:var(--ok);font-weight:700">Collegato</span> · pagina <b>'+esc(st.pagina||"")+'</b>'+(st.instagram?' · Instagram <b>@'+esc(st.instagram)+'</b>':' · Instagram non collegato'):'<span style="color:var(--k);font-weight:700">Non collegato</span> · '+esc(st.nota||"");
    m.innerHTML='<h1>Social (FB e IG)</h1>'+socSwitch(m,"gestione")+'<p class="sub">Il calendario dei post per la pagina Facebook e per Instagram. Parte da solo, all\'ora segnata, solo quello che approvi qui. I gruppi Facebook restano a mano: Facebook non permette ai programmi di pubblicarci.</p>'
      +'<div class="box" style="margin-bottom:16px"><b>Meta</b><p style="margin:6px 0 0">'+col+'</p></div>'
      +(daOk?'<p><button class="btn p" type="button" id="soTutti">Approva tutti i '+daOk+' da approvare</button></p>':'')
      +(L.length?carte():'<div class="vuoto">Nessun post in calendario.</div>');
    /* un riquadro per post (canali dello stesso post insieme); pubblicati e annullati a tendina */
    function carte(){ var G=[], K={};
      L.forEach(function(x){ var k=(x.testo||"")+"|"+String(x.quando).slice(0,13)+"|"+(x.immagine||""); if(!K[k]){ K[k]={q:x.quando,testo:x.testo,img:x.immagine,link:x.link,v:[]}; G.push(K[k]); } K[k].v.push(x); });
      var fatto=function(g){ return g.v.every(function(x){ return x.stato==="pubblicato"||x.stato==="annullato"; }); };
      var A=G.filter(function(g){ return !fatto(g); }), F=G.filter(fatto).reverse();
      var q=function(d){ return new Date(d).toLocaleString("it-IT",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}); };
      var pill=function(x){ var c=x.stato==="pubblicato"?"ok":x.stato==="errore"?"ko":x.stato==="approvato"?"in":"wa"; return '<span class="pill '+c+'" title="'+esc(x.esito&&x.esito.errore||"")+'">'+esc((CAN[x.canale]||x.canale).replace("Instagram · ","IG ").replace("Facebook (pagina)","FB"))+' · '+esc(ST[x.stato]||x.stato)+'</span>'; };
      var ids=function(g,st){ return g.v.filter(function(x){ return x.stato===st; }).map(function(x){ return x.id; }).join(","); };
      var card=function(g){ var bz=ids(g,"bozza"), ap=ids(g,"approvato"), er=ids(g,"errore"), es=g.v.filter(function(x){ return x.stato==="errore"&&x.esito&&x.esito.errore; })[0];
        var az=(bz?'<button class="btn p" type="button" data-so="'+bz+'" data-st="approvato">Approva</button> <button class="btn g" type="button" data-so="'+bz+'" data-st="annullato">Annulla</button> ':'')
          +(ap?'<button class="btn g" type="button" data-so="'+ap+'" data-st="bozza">Ferma</button> ':'')+(er?'<button class="btn" type="button" data-so="'+er+'" data-st="approvato">Riprova</button>':'');
        var t=String(g.testo||""), corto=t.length>220;
        return '<div class="box wab sob">'+(g.img?'<a href="'+esc(g.img)+'" target="_blank" rel="noopener"><img src="'+esc(g.img)+'" alt="" loading="lazy"></a>':'<div></div>')
          +'<div style="min-width:0"><b>'+esc(q(g.q))+'</b><div class="sop">'+g.v.map(pill).join(" ")+'</div>'
          +(t?(corto?'<details class="sot"><summary>'+esc(t.slice(0,200))+'…</summary><div>'+esc(t)+'</div></details>':'<div class="sot">'+esc(t)+'</div>'):'<div class="muted">Storia</div>')
          +(g.link?'<small><a href="'+esc(g.link)+'" target="_blank" rel="noopener">'+esc(g.link)+'</a></small>':'')
          +(es?'<small style="display:block;color:var(--k)">'+esc(es.esito.errore)+'</small>':'')
          +(az?'<div class="az" style="margin-top:8px">'+az+'</div>':'')+'</div></div>'; };
      return (A.length?'<div class="wac">'+A.map(card).join("")+'</div>':'<div class="vuoto">Niente in arrivo.</div>')
        +(F.length?'<details class="box" style="margin-top:14px"><summary><b>Pubblicati e annullati ('+F.length+')</b></summary><div class="wac" style="margin-top:10px">'+F.map(card).join("")+'</div></details>':''); }
    var cambia=function(ids,s){ return db().from("social_piano").update({stato:s,aggiornato:new Date().toISOString()}).in("id",ids).select("id"); };
    [].slice.call(m.querySelectorAll("[data-so]")).forEach(function(b){ b.onclick=function(){ b.disabled=true; cambia(String(b.dataset.so).split(",").map(Number),b.dataset.st).then(function(x){ if(x.error){ b.disabled=false; toast(errTxt(x.error),true); return; } toast("Fatto"); socialBox(m); }); }; });
    socSwitchBind(m);
    var t=m.querySelector("#soTutti"); if(t) t.onclick=function(){ t.disabled=true; cambia(L.filter(function(x){ return x.stato==="bozza"; }).map(function(x){ return x.id; }),"approvato").then(function(x){ if(x.error){ t.disabled=false; toast(errTxt(x.error),true); return; } toast("Approvati"); socialBox(m); }); };
  });
}
function pagineBox(m){
  m.innerHTML='<h1>Pagine del sito</h1><p class="sub">Caricamento…</p>';
  db().from("sito_pagine").select("slug,nome,ordine,attiva,aggiornato").order("ordine").then(function(r){
    if(r.error){ m.innerHTML='<h1>Pagine del sito</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[];
    m.innerHTML='<h1>Pagine del sito</h1><p class="sub">Spegni una pagina per toglierla dal sito: sparisce da menu e piè di pagina, i link che la citano diventano testo normale e chi la apre torna alla home. Home, app, account, privacy e termini restano sempre accese. Per guardare una pagina spenta aggiungi <code>?anteprima</code> al suo indirizzo. Chi aveva già aperto il sito vede il cambio alla visita dopo.</p>'
      +'<div class="box" style="overflow-x:auto"><table><thead><tr><th>Pagina</th><th>Indirizzo</th><th>Stato</th><th></th></tr></thead><tbody>'
      +L.map(function(x){ return '<tr><td><b>'+esc(x.nome)+'</b></td><td><a href="https://kartlabpro.com/'+esc(x.slug)+'/?anteprima" target="_blank" rel="noopener">/'+esc(x.slug)+'/</a></td>'
        +'<td>'+(x.attiva?'<span style="color:var(--ok);font-weight:700">Accesa</span>':'<span style="color:var(--k);font-weight:700">Spenta</span>')+'</td>'
        +'<td style="text-align:right"><button class="btn'+(x.attiva?'':' p')+'" type="button" data-pg="'+esc(x.slug)+'" data-on="'+(x.attiva?0:1)+'">'+(x.attiva?'Spegni':'Accendi')+'</button></td></tr>'; }).join("")
      +'</tbody></table></div>';
    [].slice.call(m.querySelectorAll("[data-pg]")).forEach(function(b){ b.onclick=function(){ b.disabled=true; var on=b.dataset.on==="1";
      db().from("sito_pagine").update({attiva:on,aggiornato:new Date().toISOString()}).eq("slug",b.dataset.pg).select("slug").then(function(x){
        if(x.error||!(x.data||[]).length){ b.disabled=false; toast(x.error?errTxt(x.error):"Non ho potuto cambiarla: serve essere amministratore",true); return; }
        toast(on?"Pagina accesa":"Pagina spenta"); pagineBox(m); }); }; });
  });
}
var STP=30;
function statistiche(m){
  m.innerHTML='<h1>Statistiche</h1><p class="sub">Caricamento…</p>';
  db().rpc("admin_statistiche",{p_giorni:STP}).then(function(r){
    if(r.error){ m.innerHTML='<h1>Statistiche</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var d=r.data||{}, D=d.dati||{}, G=d.giorni||[], P=d.pagine||[], pr=d.provider||{}, tot=d.totale||0;
    var pc=function(a,b){ return b?Math.round(a*100/b)+"%":"–"; };
    var c=function(cl,t,n,sub){ return '<div class="c '+cl+'"><small>'+t+'</small><b>'+n+'</b><span>'+sub+'</span></div>'; };
    var mx=Math.max(1,...G.map(function(x){return Math.max(x.nuovi,x.attivi);}));
    var gr=G.map(function(x){ var dd=new Date(x.g+"T12:00:00"); return '<div class="col" title="'+dd.toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"})+': '+x.nuovi+' iscritti, '+x.attivi+' attivi"><div class="bn" style="height:'+(x.nuovi*100/mx)+'%"></div><div class="ba" style="height:'+(x.attivi*100/mx)+'%"></div></div>'; }).join("");
    var pm=Math.max(1,...P.map(function(x){return x.aperture;}));
    var h='<h1>Statistiche</h1><p class="sub">Piloti iscritti, senza contare gli admin. "Attivo" vuol dire che ha aperto l\'app quel giorno. Le pagine aperte si contano per tutti dal 19 ottobre 2026: prima solo per i beta tester.</p>'
      +'<div style="margin-bottom:14px"><label>Periodo <select id="stP">'+[7,30,90,365].map(function(n){return '<option value="'+n+'"'+(n===STP?' selected':'')+'>ultimi '+n+' giorni</option>';}).join("")+'</select></label></div>'
      +'<h2>Iscritti</h2><div class="kpi">'
      +c("r","Iscritti",tot,(d.nuovi_periodo||0)+" nel periodo")
      +c("v","Email confermata",d.confermati||0,pc(d.confermati||0,tot)+" degli iscritti")
      +c("","Con Google",pr.google||0,"con email e password: "+(pr.email||0))
      +'</div><h2>Attivi</h2><div class="kpi">'
      +c("v","Oggi",d.attivi_oggi||0,pc(d.attivi_oggi||0,tot)+" degli iscritti")
      +c("v","Ultimi 7 giorni",d.attivi_7||0,pc(d.attivi_7||0,tot)+" · hanno fatto accesso: "+(d.accessi_7||0))
      +c("v","Ultimi 30 giorni",d.attivi_30||0,pc(d.attivi_30||0,tot)+" degli iscritti")
      +c("a","Tornati",d.tornati||0,"aperta in almeno 2 giorni diversi")
      +'</div><div class="box" style="margin-bottom:22px"><b>Giorno per giorno</b><div class="grafico">'+gr+'</div><div class="leg"><span><i style="background:var(--k)"></i>Nuovi iscritti</span><span><i style="background:var(--ok)"></i>Piloti attivi</span><span>Tocca o passa su una colonna per i numeri</span></div></div>'
      +'<h2>Cosa usano</h2><div class="kpi">'
      +c("","Con un setup salvato",D.con_setup||0,pc(D.con_setup||0,tot)+" degli iscritti")
      +c("","Con uscite in pista",D.con_uscite||0,(D.uscite||0)+" uscite · "+(D.turni||0)+" turni")
      +c("","Con giri caricati",D.con_giri||0,(D.giri||0)+" giri in tutto")
      +'</div><div class="box"><b>Pagine più aperte nel periodo</b>'
      +(P.length?'<div style="overflow-x:auto"><table style="margin-top:8px"><thead><tr><th>Pagina</th><th style="width:40%;min-width:60px"></th><th class="num">Aperture</th><th class="num">Piloti</th></tr></thead><tbody>'+P.map(function(x){ return '<tr><td>'+esc(NOMIP[x.p]||x.p)+'</td><td><div class="barra"><i style="width:'+(x.aperture*100/pm)+'%"></i></div></td><td class="num">'+x.aperture+'</td><td class="num">'+x.piloti+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="muted">Ancora nessun dato.</p>')
      +'</div>';
    m.innerHTML=h+'<h2 style="margin-top:26px">Visite al sito</h2><p class="sub">Conteggio anonimo del sito pubblico (senza cookie, senza IP, senza l\'app). Una visita è la prima pagina aperta in una scheda; con il link <code>?da=</code> vedi quanti arrivano da ogni messaggio o post e quanti poi si iscrivono. Si conta dal 26 ottobre 2026.</p><div id="stV"><p class="muted">Carico…</p></div><h2 style="margin-top:26px">Da dove arrivano gli iscritti</h2><p class="sub">Il link con <code>?da=</code> da cui è arrivato chi si è registrato nel periodo, per esempio kartlabpro.com/?da=spot-pressioni. «Diretto» vuol dire senza un link tracciato.</p><div id="stO"><p class="muted">Carico…</p></div><h2 style="margin-top:26px">Download</h2><p class="sub">Quante volte sono stati scaricati l\'ebook e gli adesivi dalla pagina Download, senza contare gli admin. «Piloti» conta solo chi era registrato. Si conta dal 25 ottobre 2026.</p><div id="stD"><p class="muted">Carico…</p></div><h2 style="margin-top:26px">Il test "Trova il tuo livello"</h2><div id="stQ"><p class="muted">Carico…</p></div>';
    Promise.all([db().rpc("visite_stat",{p_giorni:STP}),db().rpc("origini_registrazioni",{p_giorni:STP})]).then(function(RR){ var el=document.getElementById("stV"), o=RR[0]; if(!el) return; if(o.error){ el.innerHTML='<div class="vuoto">'+esc(errTxt(o.error))+'</div>'; return; }
      var V=o.data||{}, IS={}; ((RR[1]&&RR[1].data)||[]).forEach(function(x){ IS[x.origine]=x.iscritti; });
      var tile=function(n,t){ return '<div class="box" style="flex:1 1 160px"><b style="font-size:1.8rem">'+n+'</b><div class="muted">'+t+'</div></div>'; };
      el.innerHTML='<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">'+tile(V.visite||0,"visite")+tile(V.pagine_viste||0,"pagine viste")+tile((V.mobile==null?"–":V.mobile+"%"),"da telefono")+'</div>'
        +((V.origini||[]).length?'<div class="box" style="overflow-x:auto;margin-bottom:12px"><table><thead><tr><th>Da dove</th><th class="num">Visite</th><th class="num">Iscritti</th><th class="num">Conversione</th></tr></thead><tbody>'+V.origini.map(function(x){ var i=IS[x.o]||0; return '<tr><td>'+esc(x.o)+'</td><td class="num">'+x.v+'</td><td class="num">'+i+'</td><td class="num">'+(x.v?Math.round(100*i/x.v)+"%":"–")+'</td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Ancora nessuna visita registrata nel periodo.</div>')
        +((V.pagine||[]).length?'<div class="box" style="overflow-x:auto"><table><thead><tr><th>Pagina</th><th class="num">Viste</th></tr></thead><tbody>'+V.pagine.map(function(x){ return '<tr><td>'+esc(x.p)+'</td><td class="num">'+x.v+'</td></tr>'; }).join("")+'</tbody></table></div>':''); });
    db().rpc("origini_registrazioni",{p_giorni:STP}).then(function(o){ var el=document.getElementById("stO"); if(!el) return; if(o.error){ el.innerHTML='<div class="vuoto">'+esc(errTxt(o.error))+'</div>'; return; } var L=o.data||[];
      el.innerHTML=L.length?'<div class="box" style="overflow-x:auto"><table><thead><tr><th>Link</th><th class="num">Iscritti</th><th class="num">Email confermata</th><th>Ultimo</th></tr></thead><tbody>'+L.map(function(x){ return '<tr><td>'+esc(x.origine)+'</td><td class="num">'+x.iscritti+'</td><td class="num">'+x.confermati+'</td><td>'+new Date(x.ultimo).toLocaleDateString("it-IT",{day:"numeric",month:"short"})+'</td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessun iscritto nel periodo.</div>'; });
    db().rpc("download_stat",{p_giorni:STP}).then(function(o){ var el=document.getElementById("stD"); if(!el) return; if(o.error){ el.innerHTML='<div class="vuoto">'+esc(errTxt(o.error))+'</div>'; return; } var L=o.data||[];
      var nome=function(f){ return f==="ebook"?"Ebook Il manuale del box":"Adesivo "+f.replace(/^adesivi-/,"").replace(/-/g," "); };
      el.innerHTML=L.length?'<div class="box" style="overflow-x:auto"><table><thead><tr><th>File</th><th class="num">Scaricati</th><th class="num">Piloti</th><th>Ultimo</th></tr></thead><tbody>'+L.map(function(x){ return '<tr><td>'+esc(nome(x.file))+'</td><td class="num">'+x.scaricati+'</td><td class="num">'+x.persone+'</td><td>'+new Date(x.ultimo).toLocaleDateString("it-IT",{day:"numeric",month:"short"})+'</td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessun download nel periodo.</div>'; });
    m.querySelector("#stP").onchange=function(){ STP=+this.value; statistiche(m); };
    db().rpc("admin_questionario",{p_giorni:STP}).then(function(q){ var el=m.querySelector("#stQ"); if(!el) return; if(q.error){ el.innerHTML='<p class="muted">'+esc(errTxt(q.error))+'</p>'; return; }
      var Q=q.data||{}, N={pilota:"Pilota",team:"Team manager o meccanico",genitore:"Genitore",poco:"Qualche volta l'anno",spesso:"1-3 volte al mese",sempre:"Ogni settimana o gare",alfano:"Alfano",mychron:"MyChron",unipro:"UniPro",altro:"Altro GPS",no:"Nessun logger",tempo:"Capire dove perde tempo",setup:"Setup e pressioni",ordine:"Manutenzione, gomme e costi",gare:"Gare e campionato",base:"Base",plus:"Base (ex Plus)",racing:"Racing",pro:"Pro",team_base:"Team Base",team_racing:"Team Racing",team_pro:"Team Pro"};
      var tab=function(tit,o){ var L=Object.keys(o||{}).map(function(k){ return [k,o[k]]; }).sort(function(a,b){ return b[1]-a[1]; }), mx=Math.max(1,...L.map(function(x){ return x[1]; }));
        return '<div class="box"><b>'+tit+'</b>'+(L.length?'<table style="margin-top:6px"><tbody>'+L.map(function(x){ return '<tr><td>'+esc(N[x[0]]||x[0])+'</td><td style="width:45%"><div class="barra"><i style="width:'+(x[1]*100/mx)+'%"></i></div></td><td class="num">'+x[1]+'</td></tr>'; }).join("")+'</tbody></table>':'<p class="muted">—</p>')+'</div>'; };
      el.innerHTML='<div class="kpi"><div class="c r"><small>Hanno fatto il test</small><b>'+(Q.totale||0)+'</b><span>persone diverse nel periodo</span></div><div class="c"><small>Con un account</small><b>'+(Q.con_account||0)+'</b><span>il test fatto da iscritti</span></div><div class="c v"><small>Poi hanno pagato</small><b>'+(Q.paganti||0)+'</b><span>abbonamento attivo</span></div></div>'
        +'<div class="due">'+tab("Chi sono",Q.chi)+tab("Livello consigliato",Q.consiglio)+tab("Che logger hanno",Q.logger)+tab("Quanto vanno in pista",Q.quanto)+'</div><div style="margin-top:16px">'+tab("Cosa cercano",Q.vuoi)+'</div>'; });
  });
}
function betaTester(m){
  Promise.all([db().rpc("admin_beta"), db().from("beta_codici").select("codice,usati,max_usi,attivo,giorni").order("created_at",{ascending:false}), db().from("richieste").select("id,nome,dettagli,stato,created_at,user_id,doc").eq("tipo","problema").order("created_at",{ascending:false}).limit(30), db().rpc("beta_whatsapp").then(function(x){return x;},function(){return {data:null};}), db().rpc("admin_contatti").then(function(x){return x;},function(){return {data:[]};})]).then(function(R){
    if(R[0].error){ m.innerHTML='<div class="vuoto">'+esc(errTxt(R[0].error))+'</div>'; return; }
    var U=R[0].data||[], C=(R[1].data||[]).filter(function(c){return c.attivo;}), G=R[2].data||[], oggi=Date.now();
    var dd=function(x){ return x?new Date(x).toLocaleDateString("it-IT",{day:"numeric",month:"short"}):"–"; };
    var fa=function(x){ if(!x) return '<span class="muted">mai</span>'; var g=Math.floor((oggi-new Date(x).getTime())/864e5); return g<=0?"oggi":g===1?"ieri":g+" giorni fa"; };
    var link=C[0]?"https://kartlabpro.com/app/?beta="+C[0].codice:"", GRP=(R[3]&&R[3].data)||"", TEL={}; ((R[4]&&R[4].data)||[]).forEach(function(c){ if(c.telefono) TEL[c.user_id]=c.telefono; });
    var INVITO=function(nome){ return "Ciao"+(nome?" "+nome:"")+"! Grazie per provare KartLab Pro. Entra nel gruppo dei beta tester su WhatsApp: qui ci scrivi problemi, idee e come va in pista, e ti rispondiamo direttamente. "+GRP; };
    /* numero per wa.me: solo cifre con il prefisso internazionale (se manca e sembra un cellulare italiano, aggiungo 39) */
    var waNum=function(t){ var n=String(t||"").replace(/^\+/,"").replace(/^00/,"").replace(/\D/g,""); if(/^3\d{8,9}$/.test(n)) n="39"+n; return n; };
    var invBtn=function(u){ if(!GRP) return ""; var t=TEL[u.user_id]; if(!t) return '<span class="muted" title="Non ha ancora messo il numero nell\'app">senza numero</span>';
      return '<a class="btn p" target="_blank" rel="noopener" href="https://wa.me/'+waNum(t)+'?text='+encodeURIComponent(INVITO((u.nome||"").split(" ")[0]))+'" title="Apre WhatsApp con l\'invito al gruppo già scritto per '+esc(t)+'">Invita nel gruppo</a>'; };
    m.innerHTML='<h1>Beta tester</h1><p class="sub">Chi sta provando l\'app, quanto la usa e cosa segnala. L\'uso delle pagine viene registrato solo per i beta tester.</p>'
      +'<form class="box" id="bAdd" style="margin-bottom:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:end" novalidate><div style="flex-basis:100%"><b>Aggiungi un beta tester a mano</b><br><span class="muted">Scrivi l\'email con cui si è registrato: ha subito il livello scelto, senza codice.</span></div>'
      +'<label style="display:flex;flex-direction:column;gap:4px;flex:2 1 220px;font-size:.8rem;color:var(--muted)">Email del pilota<input id="bEm" type="email" list="bEmL" autocomplete="off" placeholder="nome@email.it" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"></label><datalist id="bEmL"></datalist>'
      +'<label style="display:flex;flex-direction:column;gap:4px;flex:1 1 120px;font-size:.8rem;color:var(--muted)">Livello<select id="bLv" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"><option value="2">Base</option><option value="3">Racing</option><option value="4" selected>Pro</option></select></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;flex:0 1 110px;font-size:.8rem;color:var(--muted)">Giorni<input id="bGg" type="number" min="1" max="365" value="60" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"></label>'
      +'<button class="btn p" type="submit">Aggiungi</button><span id="bMsg" role="status" style="flex-basis:100%;font-size:.9rem"></span></form>'
      +(C.length?'<div class="box" style="margin-bottom:14px"><b>Link da mandare</b><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><code id="bLink" style="font-size:1rem">'+esc(link)+'</code><button type="button" class="btn" id="bCopy">Copia</button><span class="muted">'+C.map(function(c){ return esc(c.codice)+": "+c.usati+" su "+c.max_usi+" usati, "+c.giorni+" giorni"; }).join(" · ")+'</span></div><p class="muted" style="margin:6px 0 0">Chi apre il link e si registra (o accede) diventa beta tester. In alternativa scrive il codice toccando il piano in alto nell\'app.</p></div>':'<div class="vuoto">Nessun codice attivo: creane uno in “Codici beta”.</div>')
      +'<form class="box" id="bWaF" style="margin-bottom:14px;display:flex;flex-wrap:wrap;gap:8px;align-items:end" novalidate><div style="flex-basis:100%"><b>'+(GRP?'Cambia il link del gruppo WhatsApp':'Link del gruppo WhatsApp dei beta tester')+'</b><br><span class="muted">Su WhatsApp: apri il gruppo › tocca il nome › Invita tramite link › Copia link. Incollalo qui: in tabella compare «Invita nel gruppo» per ogni tester con il numero.</span></div><input id="bWaL" type="url" placeholder="https://chat.whatsapp.com/…" value="'+esc(GRP)+'" style="flex:1 1 260px;padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"><button class="btn p" type="submit">Salva</button><span id="bWaM" role="status" style="flex-basis:100%;font-size:.9rem"></span></form>'
      +(GRP?'<div class="box" style="margin-bottom:14px"><b>Gruppo WhatsApp dei beta tester</b><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><code id="bWa" style="font-size:1rem">'+esc(R[3].data)+'</code><button type="button" class="btn" id="bWaCopy">Copia link</button><button type="button" class="btn g" id="bWaInv">Copia invito</button><a class="btn g" href="'+esc(R[3].data)+'" target="_blank" rel="noopener">Apri</a></div><p class="muted" style="margin:6px 0 0">I beta tester lo vedono in cima alla Home dell\'app. «Copia invito» copia un messaggio pronto da mandare a chi attivi.</p></div>':'')
      +'<div class="tw"><table><thead><tr><th>Pilota</th><th>Scade</th><th>Ultima volta</th><th>Giorni d\'uso</th><th>Pagine più usate</th><th>Uscite · turni · giri</th><th>Segnalazioni</th><th></th></tr></thead><tbody>'
      +(U.length?U.map(function(u){ var P=Object.entries(u.pagine||{}).sort(function(a,b){return b[1]-a[1];}).slice(0,3).map(function(x){ return esc(NOMIP[x[0]]||x[0])+" "+x[1]; }).join(", "); var sc=Math.ceil((new Date(u.scade_il).getTime()-oggi)/864e5);
        return '<tr><td><b>'+esc(u.nome||"–")+'</b><br><span class="muted">'+esc(u.email||"")+'</span></td><td>'+(sc>0?'<span class="pill ok">'+sc+' gg</span>':'<span class="pill ko">scaduta</span>')+'<br><span class="muted">'+dd(u.scade_il)+'</span></td><td>'+fa(u.ultimo)+'</td><td>'+u.giorni_attivi+' <span class="muted">('+u.aperture+' aperture)</span></td><td>'+(P||'<span class="muted">–</span>')+'</td><td>'+u.uscite+' · '+u.turni+' · '+u.giri+'</td><td>'+(u.segnalazioni?'<b>'+u.segnalazioni+'</b>':'<span class="muted">0</span>')+'</td><td class="nw">'+invBtn(u)+' <button class="btn g" type="button" data-bpiu="'+u.user_id+'" title="Allunga di 30 giorni">+30 gg</button> <button class="btn g" type="button" data-btogli="'+u.user_id+'" title="Togli dai beta tester">Togli</button></td></tr>'; }).join(""):'<tr><td colspan="8" class="muted">Ancora nessun beta tester.</td></tr>')
      +'</tbody></table></div>'
      +'<h2 style="margin-top:22px">Ultime segnalazioni dei beta tester</h2>'
      +(G.length?'<div class="tw"><table><thead><tr><th>Quando</th><th>Chi</th><th>Pagina e tipo</th><th>Cosa dice</th><th>Telefono</th><th>Stato</th></tr></thead><tbody>'+G.map(function(g){ var u=U.filter(function(x){return x.user_id===g.user_id;})[0], d=g.doc||{};
        return '<tr><td>'+dd(g.created_at)+'</td><td>'+esc(u?(u.nome||u.email):"admin")+'</td><td>'+esc(g.nome||"")+'</td><td style="max-width:420px;white-space:pre-wrap">'+esc(g.dettagli||"")+'</td><td class="muted">'+esc((d.schermo||"")+" · "+(/iPhone|iPad/.test(d.dispositivo||"")?"iPhone":/Android/.test(d.dispositivo||"")?"Android":/Mac/.test(d.dispositivo||"")?"Mac":/Windows/.test(d.dispositivo||"")?"Windows":""))+'</td><td><select data-rs="'+esc(g.id)+'">'+STATI_RIC.map(function(x){ return '<option'+(x===g.stato?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessuna segnalazione per ora.</div>');
    var wcp=function(id,testo){ var b=$(id); if(!b) return; b.onclick=function(){ var t=testo(); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ b.textContent="Copiato ✓"; },function(){ var r=document.createRange(); r.selectNodeContents($("#bWa")); var sl=getSelection(); sl.removeAllRanges(); sl.addRange(r); b.textContent="Selezionato: copia a mano"; }); }; };
    wcp("#bWaCopy",function(){ return $("#bWa").textContent; });
    wcp("#bWaInv",function(){ return INVITO(""); });
    var wf=$("#bWaF"); if(wf) wf.onsubmit=function(e){ e.preventDefault(); var v=$("#bWaL").value.trim(), mm=$("#bWaM");
      if(v&&!/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(v)){ mm.textContent="Il link deve essere del tipo https://chat.whatsapp.com/…"; return; }
      mm.textContent="Salvo…"; db().rpc("admin_beta_whatsapp_set",{p:v}).then(function(r){ if(r.error){ mm.textContent=errTxt(r.error); return; } toast(v?"Link del gruppo salvato":"Link del gruppo tolto"); vai("beta"); }); };
    var cp=$("#bCopy"); if(cp) cp.onclick=function(){ var t=$("#bLink").textContent; (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ cp.textContent="Copiato ✓"; },function(){ var r=document.createRange(); r.selectNodeContents($("#bLink")); var sl=getSelection(); sl.removeAllRanges(); sl.addRange(r); }); };
    m.querySelectorAll("[data-rs]").forEach(function(sel){ sel.onchange=function(){ db().from("richieste").update({stato:sel.value}).eq("id",sel.dataset.rs).then(function(r){ if(!r.error) conta(); }); }; });
    /* beta tester aggiunti a mano: si cerca l'account per email tra gli utenti iscritti */
    db().rpc("admin_lista_utenti").then(function(r){ var L=r.data||[], dl=$("#bEmL"); if(dl) dl.innerHTML=L.map(function(u){ return '<option value="'+esc(u.email||"")+'">'+esc(u.nome||"")+'</option>'; }).join("");
      var f=$("#bAdd"); if(!f) return;
      f.onsubmit=function(e){ e.preventDefault(); var msg=$("#bMsg"), em=($("#bEm").value||"").trim().toLowerCase(), gg=Math.max(1,Math.min(365,parseInt($("#bGg").value,10)||60)), lv=+$("#bLv").value;
        var u=L.filter(function(x){ return (x.email||"").toLowerCase()===em; })[0];
        if(!em){ msg.textContent="Scrivi l'email del pilota."; return; }
        if(!u){ msg.innerHTML='<span style="color:var(--k)">Nessun account con questa email.</span> Fallo registrare su kartlabpro.com e poi riprova.'; return; }
        var old=U.filter(function(x){ return x.user_id===u.user_id; })[0], base=old&&new Date(old.scade_il)>new Date()?new Date(old.scade_il):new Date();
        var scade=new Date(base.getTime()+gg*864e5).toISOString();
        msg.textContent="Un attimo…";
        db().from("beta").upsert({user_id:u.user_id,email:u.email,livello:lv,scade_il:scade,attivato_il:old?undefined:new Date().toISOString(),note:"aggiunto a mano dal Box"},{onConflict:"user_id"}).then(function(r2){
          if(r2.error){ msg.innerHTML='<span style="color:var(--k)">'+esc(errTxt(r2.error))+'</span>'; return; }
          toast((u.nome||u.email)+": "+["","Base","Base","Racing","Pro"][lv]+" fino al "+new Date(scade).toLocaleDateString("it-IT")); vai("beta"); }); };
    });
    m.querySelectorAll("[data-bpiu]").forEach(function(b){ b.onclick=function(){ var u=U.filter(function(x){ return x.user_id===b.dataset.bpiu; })[0]; if(!u) return;
      var base=new Date(u.scade_il)>new Date()?new Date(u.scade_il):new Date(), sc=new Date(base.getTime()+30*864e5).toISOString(); b.disabled=true;
      db().from("beta").update({scade_il:sc}).eq("user_id",u.user_id).then(function(r){ b.disabled=false; if(r.error){ toast(errTxt(r.error),true); return; } toast("Beta fino al "+new Date(sc).toLocaleDateString("it-IT")); vai("beta"); }); }; });
    m.querySelectorAll("[data-btogli]").forEach(function(b){ b.onclick=function(){ if(b.dataset.ok!=="1"){ b.dataset.ok="1"; b.textContent="Sicuro?"; return; } b.disabled=true;
      db().from("beta").delete().eq("user_id",b.dataset.btogli).then(function(r){ if(r.error){ b.disabled=false; toast(errTxt(r.error),true); return; } toast("Tolto dai beta tester"); vai("beta"); }); }; });
  }); }
/* 11/11/2026 (Salvo): in Persone ogni scheda mostra in apice quante notifiche ha.
   Cose da fare (messaggi e richieste nuove, chat non lette, videochiamate da confermare) restano finché non le gestisci;
   le novità (iscritti, beta, team, scout, contatti Meta) contano da quando hai aperto quella scheda l'ultima volta. */
var BADGE={}, NOVITA=["utenti","beta","team","scout","lead"];
function visti(){ try{ return JSON.parse(localStorage.getItem("box-visti")||"{}")||{}; }catch(e){ return {}; } }
function visto(v){ if(NOVITA.indexOf(v)<0) return; var x=visti(); x[v]=new Date().toISOString(); try{ localStorage.setItem("box-visti",JSON.stringify(x)); }catch(e){} BADGE[v]=0; if(typeof USER!=="undefined"&&USER) conta(); }
function mostraBadge(){ document.querySelectorAll("[data-tn]").forEach(function(e){ var n=BADGE[e.dataset.tn]||0; e.textContent=n>99?"99+":(n||""); e.hidden=!n; e.setAttribute("aria-label",n?n+" da vedere":""); });
  if(document.querySelector("[data-cnt]")) riempiSchede(document,false);
  ogFare(); }
/* sul telefono la sezione aperta resta visibile nella barra da scorrere */
function vistoMenu(){ var ab=document.getElementById("bxaAltro"); if(ab){ var cur=document.querySelector('#menu [data-g][aria-current="page"]'); ab.setAttribute("aria-current",cur&&ALTRO.indexOf(cur.dataset.g)>=0?"page":"false"); } var b=document.querySelector('#menu [aria-current="page"]'); if(b&&b.scrollIntoView&&window.matchMedia&&window.matchMedia("(max-width:860px)").matches){ try{ b.scrollIntoView({block:"nearest",inline:"center"}); }catch(e){} } }
function conta(){
  Promise.all([
    db().rpc("admin_badge_persone",{p_visti:visti()})
    ,db().rpc("admin_oggi")
    ,contaCampione()
    /* BOX-UI-01: conversazioni (piloti diversi) con messaggi non letti, e contatti Meta mai contattati: solo letture */
    ,sicura(function(){ return db().from("chat_msg").select("user_id").eq("ruolo","utente").eq("letto_staff",false).limit(5000); })
    ,sicura(contaQ("lead_meta",function(q){ return q.is("mandato_il",null); }))
    /* Comunicazione: post in bozza in programma, notizie in bozza, mail delle ultime 24 ore (stessa lettura del riquadro «Mail · ultime 24 ore») */
    ,sicura(contaQ("social_piano",function(q){ return q.eq("stato","bozza").gte("quando",new Date(Date.now()-14*864e5).toISOString()); }))   /* stessa finestra della pagina Social (14 giorni) */
    ,sicura(contaQ("news",function(q){ return q.eq("stato_invio","bozza"); }))
    ,sicura(function(){ return db().rpc("admin_mail_24h"); })
  ]).then(function(r){ var O=(r[1]&&!r[1].error&&r[1].data)||{}, B=(r[0]&&!r[0].error&&r[0].data)||{};
    var CM=r[3]&&!r[3].error&&Array.isArray(r[3].data)?r[3].data:null;
    var M24=r[7]&&!r[7].error&&r[7].data?r[7].data:null;
    STATO={soc:r[5],newsB:r[6],mail:M24?{sent:+((M24.conti||{})["email.sent"])||0,ko:(M24.problemi||[]).filter(function(x){ return /bounced|complained|failed/.test(x.tipo); }).length}:null,wa:STATO.wa,O:O,B:B,chat:CM?Object.keys(CM.reduce(function(a,x){ a[x.user_id]=1; return a; },{})).length:null,lead:r[4],pronto:true};
    BADGE=Object.assign({},B,{campione:+r[2]||0}); mostraBadge();
    var T=vociTutte();
    [["persone",somma(vociPersone(),"u")],["comunica",somma(vociComunica(),"u")],["oggi",somma(T,"u")]].forEach(function(x){ var e=document.querySelector('[data-n="'+x[0]+'"]'); if(e){ e.textContent=x[1]>99?"99+":(x[1]||""); e.hidden=!x[1]; } }); });
}


/* home «Oggi»: videochiamate in programma (confermate, prossimi 7 giorni) e ricevute (da confermare o con altro orario proposto) */
function vcHome(el, giornoK, oggiK, domK, oraT){ if(!el) return;
  db().rpc("vc_admin_lista").then(function(r){ var L=(r&&r.data)||[], ora=Date.now();
    var fut=function(x){ var q=new Date(x.stato==="proposta"&&x.proposta?x.proposta:x.quando).getTime(); return q>ora-3600e3; };
    var ric=L.filter(function(x){ return (x.stato==="richiesta"||x.stato==="proposta")&&fut(x); }).sort(function(a,b){ return new Date(a.quando)-new Date(b.quando); });
    var pro=L.filter(function(x){ return x.stato==="confermata"&&fut(x)&&new Date(x.quando)-ora<7*864e5; }).sort(function(a,b){ return new Date(a.quando)-new Date(b.quando); });
    if(!ric.length&&!pro.length){ el.innerHTML=""; return; }
    var gg=function(d){ var gk=giornoK(d); return (gk===oggiK?"Oggi":gk===domK?"Domani":d.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"short"}))+" alle "+oraT(d); };
    var nuova=function(x){ return x.creata&&ora-new Date(x.creata)<24*3600e3; };
    var card=function(x,tipo){ var d=new Date(x.stato==="proposta"&&x.proposta?x.proposta:x.quando), min=Math.round((d-ora)/60e3), tra=min<=0?"in corso":min<90?"tra "+min+" min":"";
      var cl=tipo==="pro"?(giornoK(d)===oggiK?" oggi":""):" ric";
      var et=tipo==="pro"?"In programma · confermata":(x.stato==="proposta"?"Ricevuta · hai proposto un altro orario":"Ricevuta · da confermare");
      var dett=[x.tipo,x.cronometro].filter(Boolean).join(" · ");
      return '<div class="vcav'+cl+'"><span class="vcav-i">📞</span><div class="vcav-t"><small>'+esc(et)+(nuova(x)?' · <i>nuova</i>':'')+'</small><b>'+esc(gg(d))+(tra?' · '+tra:'')+'</b><span>con '+esc(x.nome||"")+(dett?' · '+esc(dett):'')+'</span></div><div class="vcav-b">'
        +(tipo==="pro"&&x.link?'<a class="btn p" href="'+esc(x.link)+'" target="_blank" rel="noopener">Entra in Meet</a>':'')
        +'<button class="btn'+(tipo==="ric"?' p':'')+'" type="button" data-vcvai>'+(tipo==="ric"?"Rispondi":"Dettagli")+'</button></div></div>'; };
    el.innerHTML='<div class="vcgrp">'
      +(ric.length?'<div class="vcg">Ricevute <span class="pill ko">'+ric.length+'</span></div>'+ric.map(function(x){ return card(x,"ric"); }).join(""):'')
      +(pro.length?'<div class="vcg">In programma <span class="pill ok">'+pro.length+'</span></div>'+pro.map(function(x){ return card(x,"pro"); }).join(""):'')
      +'</div><style>.vcgrp{margin:0 0 16px}.vcg{font-weight:800;margin:8px 0 6px;display:flex;gap:8px;align-items:center}.vcav{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 0 10px;padding:14px 18px;border-radius:14px;background:var(--card,#fff);border:2px solid #2a9d5c}.vcav.oggi{border-color:#E31B23;box-shadow:0 0 0 4px rgba(227,27,35,.12)}.vcav.ric{border-color:#C77700;box-shadow:0 0 0 4px rgba(199,119,0,.12)}.vcav-i{font-size:28px}.vcav-t{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:2px}.vcav-t small{font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#E31B23;font-size:.72rem}.vcav.ric .vcav-t small{color:#C77700}.vcav-t b{font-size:1.2rem}.vcav-t span{opacity:.8}.vcav-b{display:flex;gap:8px;flex-wrap:wrap}</style>';
    el.querySelectorAll("[data-vcvai]").forEach(function(b){ b.onclick=function(){ vai("videochiamate"); }; });
  }); }
/* ---------------- panoramica ---------------- */
/* «Oggi»: cosa è successo oggi, cosa fare, cosa esce sui social. Dati da karting.admin_oggi() (solo admin). */
var CANALI={fb:"FB",ig_post:"IG",ig_storia:"Storia",tiktok:"TikTok"};
function daFare(O){ var L=[];
  (O.social_errori||[]).forEach(function(x){ L.push({c:"ko",t:(CANALI[x.canale]||x.canale)+" non pubblicato: "+(x.testo||"storia"),s:x.errore||"",b:["Piano social","social"],ids:[x.id]}); });
  if(O.vc_richieste) L.push({c:"ko",t:O.vc_richieste+(O.vc_richieste===1?" videochiamata da confermare":" videochiamate da confermare"),s:"",b:["Apri","videochiamate"]});
  if(O.messaggi) L.push({c:"wa",t:O.messaggi+" messaggi da leggere",s:"dal modulo del sito",b:["Apri","messaggi"]});
  if(O.chat) L.push({c:"wa",t:O.chat+" messaggi in chat",s:"dai piloti",b:["Apri","chat"]});
  if(O.segnalazioni) L.push({c:"wa",t:O.segnalazioni+" segnalazioni aperte",s:"piste, telai, gomme mancanti",b:["Apri","richieste"]});
  if(O.pagamenti_problemi) L.push({c:"ko",t:O.pagamenti_problemi+" pagamenti in sospeso",s:"carta rifiutata: Stripe riprova",b:["Apri","abbonamenti"]});
  if(O.senza_giri) L.push({c:"wa",t:O.senza_giri+" iscritti senza giri da più di 2 giorni",s:"messaggio di aiuto su WhatsApp",b:["Apri","whatsapp"]});
  return L; }
function corto(t){ t=String(t||""); if(/URL ownership/i.test(t)) return "TikTok non accetta il link della foto (dominio non verificato per le foto)"; if(/Connection refused|tcp connect/i.test(t)) return "il sito non rispondeva quando TikTok ha preso il video"; return t.length>110?t.slice(0,107)+"…":t; }
function ogPan(tit,html){ var p=$("#pan"), chiudi=function(){ p.hidden=true; p.classList.remove("centro"); p.innerHTML=""; document.body.style.overflow=""; document.removeEventListener("keydown",kd); }, kd=function(e){ if(e.key==="Escape") chiudi(); };
  p.innerHTML='<div class="f" role="dialog" aria-modal="true" aria-label="'+esc(tit)+'"><div class="h"><b>'+esc(tit)+'</b><button class="btn" type="button" data-x>Chiudi</button></div><div class="kb"></div><div class="og-pan" id="ogP">'+html+'</div></div>';
  p.classList.add("centro"); p.hidden=false; document.body.style.overflow="hidden"; p.onclick=function(e){ if(e.target===p) chiudi(); }; p.querySelector("[data-x]").onclick=chiudi; document.addEventListener("keydown",kd); return {el:$("#ogP"),chiudi:chiudi}; }
function ogTab(cols,rows){ return '<div class="og-tw"><table class="og-tab"><thead><tr>'+cols.map(function(c){ return '<th>'+c+'</th>'; }).join("")+'</tr></thead><tbody>'+(rows.length?rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+c+'</td>'; }).join("")+'</tr>'; }).join(""):'<tr><td colspan="'+cols.length+'" class="og-v">Niente oggi.</td></tr>')+'</tbody></table></div>'; }
function ogDettaglio(cosa){
  var TIT={visite:"Visite di oggi",iscritti:"Nuovi iscritti (oggi e ieri)",turni:"Turni caricati oggi",incassi:"Incassi e pagamenti di oggi"};
  var P=ogPan(TIT[cosa]||"Dettagli",'<div class="vuoto">Carico…</div>');
  var ora=function(d){ return new Date(d).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}); };
  var gg=function(d){ var k=new Date(d).toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}), o=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}); return k===o?"oggi":"ieri"; };
  db().rpc("admin_oggi_dettaglio",{p_cosa:cosa}).then(function(r){
    if(r.error){ P.el.innerHTML='<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var d=r.data||{}, h="";
    if(cosa==="visite"){
      var mx=Math.max.apply(null,[1].concat((d.ore||[]).map(function(x){return x.v;}))), H={}; (d.ore||[]).forEach(function(x){ H[x.h]=x.v; });
      var nowH=new Date().getHours(), bar=""; for(var i=0;i<=nowH;i++){ var v=H[i]||0; bar+='<div class="og-b" title="'+i+':00 · '+v+' visite"><i style="height:'+Math.round(v*100/mx)+'%"></i><span>'+(i%3===0?i:"")+'</span></div>'; }
      h+='<p class="sub" style="margin:0 0 8px">'+d.tot+' visite · '+(d.tot?Math.round(d.tel*100/d.tot):0)+'% da telefono</p><div class="og-ore">'+bar+'</div>';
      h+='<h3>Da dove (link con ?da=)</h3>'+ogTab(["Fonte","Visite","Nuove","Telefono","In registrazione"],(d.fonti||[]).map(function(x){ return [esc(x.da),x.v,x.nuove,x.tel,x.reg?'<b>'+x.reg+'</b>':0]; }));
      h+='<h3>Pagine più viste</h3>'+ogTab(["Pagina","Visite"],(d.pagine||[]).map(function(x){ return [esc(x.p),x.v]; }));
      if((d.siti||[]).length) h+='<h3>Siti di provenienza</h3>'+ogTab(["Sito","Visite"],d.siti.map(function(x){ return [esc(x.s),x.v]; }));
    } else if(cosa==="iscritti"){
      var L=Array.isArray(d)?d:[]; var PROV={google:"Google",email:"email"};
      h+=L.length?L.map(function(x){ return '<div class="og-card"><b>'+esc(x.nome||"Pilota")+'</b> <span class="pill">'+gg(x.quando)+' '+ora(x.quando)+'</span><br><span class="og-mu">'+esc(x.email||"")+(x.telefono?' · '+esc(x.telefono):'')+'</span><br>'
        +'<span class="og-mu">'+(PROV[x.prov]||esc(x.prov))+(x.origine?' · da '+esc(x.origine):' · senza fonte')+' · '+(x.confermato?'email confermata':'email da confermare')+' · '+(x.turni?x.turni+' turni caricati':'nessun turno')+'</span>'
        +(x.telefono?'<div class="az" style="margin:8px 0 0"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/'+esc(String(x.telefono).replace(/\D/g,"").replace(/^(?!39)(3\d{8,9})$/,"39$1"))+'">WhatsApp</a></div>':'')+'</div>'; }).join(""):'<div class="vuoto">Nessun iscritto oggi e ieri.</div>';
    } else if(cosa==="turni"){
      var T=Array.isArray(d)?d:[]; var tm=function(s){ if(!s) return "–"; var m=Math.floor(s/60), r2=(s-m*60).toFixed(3); return (m?m+":"+(r2<10?"0":""):"")+r2.replace(".",","); };
      h+=ogTab(["Caricato","Pilota","Pista","Giorno in pista","Giri","Migliore"],T.map(function(x){ return [ora(x.quando),esc(x.pilota||""),esc(x.pista||"–"),x.data?new Date(x.data+"T12:00:00").toLocaleDateString("it-IT"):"–",x.giri,tm(x.best)]; }));
    } else if(cosa==="incassi"){
      var NP=function(s){ return esc(String(s||"").replace(/-/g," ").replace(/\b(\d+)\b/,"$1 mesi").replace(" fondatore"," · FONDATORE")); };
      h+='<h3>Pagamenti aperti su Stripe</h3><p class="sub" style="margin:0 0 6px">Chi ha toccato «Paga» ed è andato sulla pagina di Stripe. Se non paga, dopo 24 ore Stripe lo segna come abbandonato.</p>'+ogTab(["Ora","Piano","Da"],(d.aperti||[]).map(function(x){ return [ora(x.quando),NP(x.piano),x.tel?"telefono":"computer"]; }));
      h+='<h3>Hanno visto il riepilogo</h3>'+ogTab(["Ora","Piano","Da"],(d.visti||[]).map(function(x){ return [ora(x.quando),NP(x.piano),x.tel?"telefono":"computer"]; }));
      h+=(d.pagati?'<h3>Abbonamenti pagati</h3>'+ogTab(["Nome","Piano","Pagato","Ti arriva*"],d.pagati.map(function(x){ var c=x.importo||0; return [esc(x.nome||""),esc((x.piano==="pro"?"Pro":x.piano==="racing"?"Racing":x.piano||"")+(x.mesi>1?" · "+x.mesi+" mesi":" · mensile")+(x.fondatore?" · fondatore n. "+x.fondatore:"")),eur(c),c?eur(c-Math.round(c*0.015)-25):"–"]; })):'<h3>Nuovi fondatori</h3>'+ogTab(["#","Nome","Pagato","Ti arriva*"],(d.fondatori||[]).map(function(x){ var c=x.importo||0; return [x.numero,esc(x.nome||""),eur(c),c?eur(c-Math.round(c*0.015)-25):"–"]; })))+'<p class="sub" style="margin:4px 0 0">* stima dopo la commissione Stripe per carta europea (1,5% + 0,25 €). Con PayPal o carte non europee è un po\' di più.</p>';
      /* 11/11/2026 (1.12.2): importi in euro (Stripe li manda in centesimi), nome del pilota al posto dell'id,
         e le sessioni scadute senza utente (link aperti per controllo, nessun pilota) raccolte in una riga grigia */
      var EVT={"checkout.session.expired":"Non pagato","checkout.session.completed":"Pagato","customer.subscription.created":"Abbonamento creato","customer.subscription.updated":"Abbonamento aggiornato","customer.subscription.deleted":"Abbonamento chiuso","invoice.paid":"Fattura pagata","invoice.payment_failed":"Pagamento fallito","charge.refunded":"Rimborso"};
      var stDett=function(x){ var t=String(x.dettaglio||""), m=t.match(/importo=(\d+)\s*([a-z]{3})?/i), s=/con sconto/.test(t);
        if(!m && !/utente=/.test(t)) return esc(t);
        var chi=x.nome?esc(x.nome)+(x.admin?' <span class="pill">account di prova</span>':x.spazio?' <span class="pill">spazio team</span>':''):'<span class="og-mu">senza pilota</span>';
        return chi+(m?' · <b>'+eur(+m[1])+'</b>'+(m[2]&&m[2].toLowerCase()!=="eur"?" "+esc(m[2].toUpperCase()):""):"")+(s?' · con sconto':''); };
      var ST=d.stripe||[], stV=ST.filter(function(x){ return !(x.tipo==="checkout.session.expired" && !x.nome); }), stC=ST.length-stV.length;
      h+='<h3>Eventi Stripe di oggi</h3>'+ogTab(["Ora","Evento","Dettaglio"],stV.map(function(x){ return ['<span style="white-space:nowrap">'+ora(x.quando)+'</span>',esc(EVT[x.tipo]||x.tipo),stDett(x)]; }))
        +(stC?'<p class="sub og-mu" style="margin:6px 0 0">'+stC+(stC===1?" pagina di pagamento scaduta":" pagine di pagamento scadute")+' senza pilota: link aperti per controllo, nessun pagamento abbandonato.</p>':'');
    }
    P.el.innerHTML=h;
  });
}
function ogPost(ids,m){
  var P=ogPan("Post",'<div class="vuoto">Carico…</div>');
  db().from("social_piano").select("*").in("id",ids).order("quando").then(function(r){
    if(r.error){ P.el.innerHTML='<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var L=r.data||[], tx=(L.filter(function(x){ return x.testo; })[0]||{}).testo||"", img=(L.filter(function(x){ return x.immagine; })[0]||{}).immagine||"";
    var ST={approvato:"approvato, uscirà all'ora prevista",pubblicato:"pubblicato",errore:"errore",bozza:"bozza, da approvare",annullato:"annullato"};
    var media=String(img).split(/[,\n]/)[0].trim(), isV=/\.mp4($|\?)/i.test(media);
    var h=(media?(isV?'<video class="og-media" src="'+esc(media)+'" controls muted playsinline preload="metadata"></video>':'<img class="og-media" src="'+esc(media)+'" alt="">'):'')
      +'<h3>Canali</h3>'+L.map(function(x){ return '<div class="og-r"><span class="og-dot '+(x.stato==="errore"?"ko":x.stato==="pubblicato"?"ok":x.stato==="bozza"?"wa":"ok")+'"></span><span class="og-t"><b>'+(CANALI[x.canale]||esc(x.canale))+'</b> · '+new Date(x.quando).toLocaleString("it-IT",{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"})+' · '+(ST[x.stato]||esc(x.stato))
        +(x.stato==="errore"?'<small>'+esc(corto(x.esito&&x.esito.errore))+'</small>':'')+'</span>'+(x.stato==="errore"?'<button class="btn" type="button" data-rip="'+x.id+'">Riprova</button>':'')+'</div>'; }).join("")
      +'<h3>Testo</h3><div class="og-txt">'+esc(tx||"(storia: solo immagine)")+'</div>'
      +(L[0]&&L[0].link?'<p class="sub" style="margin:8px 0 0">Link: '+esc(L[0].link)+'</p>':'')
      +'<div class="az" style="margin:14px 0 0"><button class="btn" type="button" id="ogCp">Copia testo</button><button class="btn g" type="button" id="ogSo">Apri nel piano social →</button></div><p class="err" id="ogE"></p>';
    P.el.innerHTML=h;
    $("#ogSo").onclick=function(){ P.chiudi(); vai("social"); };
    $("#ogCp").onclick=function(){ try{ navigator.clipboard.writeText(tx); $("#ogCp").textContent="Copiato ✓"; }catch(e){} };
    P.el.querySelectorAll("[data-rip]").forEach(function(b){ b.onclick=function(){ b.disabled=true; b.textContent="…";
      db().from("social_piano").update({stato:"approvato",quando:new Date().toISOString(),esito:null,aggiornato:new Date().toISOString()}).eq("id",+b.dataset.rip).select("id").then(function(x){
        if(x.error||!(x.data||[]).length){ $("#ogE").textContent=x.error?errTxt(x.error):"Non salvato"; b.disabled=false; b.textContent="Riprova"; return; }
        b.textContent="In coda ✓"; b.title="Riparte entro 10 minuti"; panoramica(m); }); }; });
  });
}
/* grafici degli ultimi 14 giorni sopra «Da fare»: visite (in rosso la parte da Meta), iscritti, piloti nell'app, giri caricati */
function ogGrafici(prova){ var el=$("#ogGraf"); if(!el) return;
  (prova?Promise.resolve({data:prova}):db().rpc("admin_grafici",{p_giorni:14})).then(function(r){ if(r.error||!Array.isArray(r.data)){ el.hidden=true; return; }
    var D=r.data, n=D.length, gg=function(s){ var d=new Date(s+"T12:00:00"); return d.getDate()+"/"+(d.getMonth()+1); };
    var graf=function(tit,k,k2,leg){ var mx=Math.max(1,Math.max.apply(null,D.map(function(x){ return x[k]; }))), W=100/n, tot=D.reduce(function(a,x){ return a+x[k]; },0), media=k==="attivi";
      var bars=D.map(function(x,i){ var h=x[k]/mx*80, h2=k2?x[k2]/mx*80:0, o=i===n-1&&!k2?" oggi":"";
        return '<g><title>'+gg(x.g)+': '+x[k]+(k2?' ('+x[k2]+' da Meta)':'')+'</title><rect class="bx" x="'+(i*W+W*.12)+'" y="0" width="'+(W*.76)+'" height="80" opacity=".0"></rect>'
          +'<rect class="b'+o+'" x="'+(i*W+W*.12)+'" y="'+(80-h)+'" width="'+(W*.76)+'" height="'+h+'" rx="1"></rect>'
          +(h2?'<rect class="b m'+o+'" x="'+(i*W+W*.12)+'" y="'+(80-h2)+'" width="'+(W*.76)+'" height="'+h2+'" rx="1"></rect>':'')+'</g>'; }).join("");
      return '<div class="og-gc" data-k="'+k+'"'+(k2?' data-k2="'+k2+'"':'')+'><h3>'+tit+'<b>'+(media?Math.round(tot/n)+'<small style="font:600 .7rem var(--testo);color:var(--muted)"> al giorno</small>':tot.toLocaleString("it-IT"))+'</b></h3><p class="og-val" aria-live="polite">Passa o tocca una barra</p><svg viewBox="0 0 100 80" preserveAspectRatio="none" role="img" aria-label="'+tit+', ultimi '+n+' giorni">'+bars+'</svg><div class="ax"><span>'+gg(D[0].g)+'</span><span>oggi</span></div>'+(leg?'<div class="lg">'+leg+'</div>':'')+'</div>'; };
    el.innerHTML=graf("Visite","visite","meta",'<i></i>da Meta')+graf("Nuovi iscritti","iscritti")+graf("Piloti nell'app","attivi",null,"in media, persone diverse al giorno")+graf("Giri caricati","giri");
    /* numero del giorno: passando sopra o toccando una barra */
    el.querySelectorAll(".og-gc").forEach(function(c){ var sv=c.querySelector("svg"), v=c.querySelector(".og-val"), k=c.dataset.k, k2=c.dataset.k2, B=sv.querySelectorAll("rect.b:not(.m)");
      var mostra=function(e){ var R=sv.getBoundingClientRect(), x=((e.touches?e.touches[0].clientX:e.clientX)-R.left)/R.width, i=Math.max(0,Math.min(n-1,Math.floor(x*n))), d=D[i];
        v.innerHTML='<b>'+gg(d.g)+'</b> · '+d[k].toLocaleString("it-IT")+(k==="attivi"?" piloti":k==="giri"?" giri":k==="iscritti"?(d[k]===1?" iscritto":" iscritti"):" visite")+(k2?' · <span style="color:var(--k)">'+d[k2]+' da Meta</span>':'');
        B.forEach(function(b,j){ b.style.opacity=j===i?"1":".45"; }); };
      var via=function(){ v.textContent="Passa o tocca una barra"; B.forEach(function(b){ b.style.opacity=""; }); };
      sv.addEventListener("mousemove",mostra); sv.addEventListener("click",mostra); sv.addEventListener("touchstart",mostra,{passive:true}); sv.addEventListener("mouseleave",via); }); }); }
window.KOG_GRAF=ogGrafici;
/* solo per i test automatici: client finto e pagine WhatsApp e Social */
window.KBOX_PROVA=function(c){ sb=c; return {teamBox:teamBox,waBox:waBox,waSez:waSez,socialBox:socialBox,panoramica:panoramica,campioneBox:campioneBox,ogDettaglio:ogDettaglio,guscio:function(u){ USER=u||{id:"prova"}; guscio(); },vai:vai}; };
/* 6/11/2026: arco temporale della home del box. «Oggi» è la vista di sempre; gli altri periodi cambiano
   i 4 numeri in alto, i nuovi iscritti e da dove arrivano (con il confronto sul periodo uguale appena prima). */
var PERB=(function(){ try{ return JSON.parse(localStorage.getItem("box-periodo")||"null")||{k:"oggi"}; }catch(e){ return {k:"oggi"}; } })();
function perRange(){ var g=function(d){ return d.toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}); }, ora=new Date(), oggi=g(ora), meno=function(n){ return g(new Date(ora.getTime()-n*864e5)); };
  if(PERB.k==="ieri") return [meno(1),meno(1),"Ieri"];
  if(PERB.k==="7") return [meno(6),oggi,"Ultimi 7 giorni"];
  if(PERB.k==="30") return [meno(29),oggi,"Ultimi 30 giorni"];
  if(PERB.k==="mese") return [oggi.slice(0,8)+"01",oggi,"Questo mese"];
  if(PERB.k==="da"&&PERB.da&&PERB.a&&PERB.a>=PERB.da) return [PERB.da,PERB.a,"Dal "+new Date(PERB.da+"T12:00").toLocaleDateString("it-IT",{day:"numeric",month:"short"})+" al "+new Date(PERB.a+"T12:00").toLocaleDateString("it-IT",{day:"numeric",month:"short"})];
  return null; }
function perBar(){ var B=[["oggi","Oggi"],["ieri","Ieri"],["7","7 giorni"],["30","30 giorni"],["mese","Questo mese"],["da","Dal… al…"]];
  return '<div class="ogper" role="group" aria-label="Arco temporale">'+B.map(function(b){ return '<button type="button" class="btn'+(PERB.k===b[0]?' on':'')+'" data-per="'+b[0]+'">'+b[1]+'</button>'; }).join("")
    +(PERB.k==="da"?'<span class="ogperda"><input type="date" id="ogDa" value="'+esc(PERB.da||"")+'"><span class="sub" style="margin:0">al</span><input type="date" id="ogA" value="'+esc(PERB.a||"")+'"><button type="button" class="btn" id="ogPerOk">Mostra</button></span>':'')+'</div>'; }
function panoramica(m){
  var RG=perRange(), PGG=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}), PDA=RG?RG[0]:PGG, PA=RG?RG[1]:PGG; /* checkout e pagamenti non finiti seguono il filtro: «Oggi» = solo oggi */
  Promise.all([db().rpc("admin_oggi"), RG?db().rpc("admin_periodo",{p_da:RG[0],p_a:RG[1]}):Promise.resolve(null), db().rpc("admin_checkout_aperti_periodo",{p_da:PDA,p_a:PA}), db().rpc("admin_checkout_funnel",{p_da:PDA,p_a:PA}), db().rpc("admin_prove_scadenza"), db().rpc("admin_visitatori",RG?{p_da:RG[0],p_a:RG[1]}:{})]).then(function(RR){ var VU=RR[5]&&!RR[5].error&&RR[5].data?RR[5].data:{}; var PS=RR[4]&&!RR[4].error&&Array.isArray(RR[4].data)?RR[4].data:[]; var CF=RR[3]&&!RR[3].error&&RR[3].data&&typeof RR[3].data==="object"&&!Array.isArray(RR[3].data)?RR[3].data:null; var r=RR[0], PR=RR[1]&&!RR[1].error?RR[1].data:null, PRerr=RR[1]&&RR[1].error, CK=RR[2]&&!RR[2].error&&Array.isArray(RR[2].data)?RR[2].data:[];
    if(r.error){ m.innerHTML='<h1>Oggi</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var O=r.data||{}, ora=new Date();
    var oraT=function(d){ return new Date(d).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}); };
    var giornoK=function(d){ return new Date(d).toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}); };
    var oggiK=giornoK(ora), domK=giornoK(new Date(ora.getTime()+864e5));
    var k=function(lab,val,sub,det){ return '<button type="button" class="c og-c" data-det="'+det+'"><small>'+lab+'</small><b>'+val+'</b><span>'+sub+'</span><i class="og-piu">Dettagli →</i></button>'; };
    var eurT=function(c){ return (c/100).toLocaleString("it-IT",{style:"currency",currency:"EUR",maximumFractionDigits:0}); };
    var kp=function(lab,val,sub){ return '<div class="c og-c" style="cursor:default"><small>'+lab+'</small><b>'+val+'</b><span>'+sub+'</span></div>'; };
    var prima=function(a,b,f){ f=f||function(x){ return x; }; if(!b&&!a) return "come prima"; var d=a-b, pc=b?Math.round(d/b*100):null; return "prima "+f(b)+(pc!=null?" ("+(d>=0?"+":"")+pc+"%)":""); };
    var h='<h1>'+(RG?esc(RG[2]):'Oggi')+'</h1>'+perBar()+'<p class="sub">'+(RG?(PR?PR.giorni+(PR.giorni===1?" giorno":" giorni")+" · confronto con i "+PR.giorni+" giorni prima · ":""):ora.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})+' · ')+'aggiornato alle '+oraT(ora)+' <button class="btn g" type="button" id="ogAgg">Aggiorna</button></p><p class="og-sint" id="ogSint"></p>'
      +(PRerr?'<div class="vuoto">Periodo: '+esc(errTxt(PRerr))+'</div>':'')
      +'\u0000FARE\u0000<div id="vcHome"></div>'
      +(PR?'<div class="kpi og4">'
        +kp("Persone sul sito",(VU.periodo_con_stima?"≈ ":"")+(VU.periodo_stima||VU.periodo_unici_giorno||0),prima(VU.periodo_stima||VU.periodo_unici_giorno||0,VU.periodo_stima_prima||VU.periodo_unici_giorno_prima||0)+(VU.periodo_con_stima?" · ≈ = stima":""))
        +kp("Nuovi iscritti",PR.iscritti,prima(PR.iscritti,PR.iscritti_prima)+" · totale "+PR.iscritti_tot)
        +kp("Turni caricati",PR.turni,(PR.piloti?"da "+PR.piloti+(PR.piloti===1?" pilota":" piloti"):"nessun pilota")+" · "+prima(PR.turni,PR.turni_prima))
        +kp("Incassi effettivi",eurT(PR.incassi),prima(PR.incassi,PR.incassi_prima,eurT)+(PR.pagamenti_aperti?" · "+PR.pagamenti_aperti+" pagamenti aperti":""))
        +'</div>'
      :'<div class="kpi og4">'
      +k("Persone sul sito oggi",(VU.stima_oggi>VU.unici_oggi?"≈ "+VU.stima_oggi:(VU.unici_oggi||0)),"ieri "+(VU.stima_ieri>VU.unici_ieri?"≈ "+VU.stima_ieri:(VU.unici_ieri||0))+" · questo mese "+(VU.stima_mese>VU.unici_mese?"≈ "+VU.stima_mese:(VU.unici_mese||0))+(VU.stima_oggi>VU.unici_oggi||VU.stima_mese>VU.unici_mese?" · ≈ = stima":""),"visite")
      +k("Nuovi iscritti",O.iscritti_oggi||0,"ieri "+(O.iscritti_ieri||0)+" · totale "+(O.iscritti_tot||0),"iscritti")
      +k("Turni caricati",O.turni_oggi||0,O.piloti_oggi?"da "+O.piloti_oggi+(O.piloti_oggi===1?" pilota":" piloti"):"nessun pilota oggi","turni")
      +k("Incassi effettivi",eurT(O.incassi_oggi||0),O.pagamenti_aperti?O.pagamenti_aperti+(O.pagamenti_aperti===1?" pagamento aperto":" pagamenti aperti")+", da verificare":"nessun pagamento aperto","incassi")
      +'</div>')+'<div class="box og-piste" id="ogPiste"><h2>Piste più usate</h2><p class="sub">Carico…</p></div><details class="og-altro" id="ogAltro"'+(ogAltroAperto()?' open':'')+'><summary>Altre informazioni <span>grafici, social, prove, pagamenti, mail, fonti</span></summary><div class="og-graf" id="ogGraf"></div><div class="due">';
    var riga=function(c,t,sub,btn,ora_,att){ return '<div class="og-r'+(att?' og-cl" '+att:'"')+'>'+(ora_?'<span class="og-o">'+ora_+'</span>':'')+'<span class="og-dot '+c+'"></span><span class="og-t">'+t+(sub?'<small>'+sub+'</small>':'')+'</span>'+(btn||'')+'</div>'; };
    h=h.replace("\u0000FARE\u0000",'<div class="box og-fare" id="ogFare"></div>');
    // social: raggruppo i canali dello stesso post (stesso testo nella stessa ora)
    var S=O.social||[], P=[];
    S.forEach(function(x){ var d=new Date(x.quando), key=giornoK(d)+"|"+d.getHours()+"|"+(x.testo||"").slice(0,30);
      var p=P.filter(function(y){ return y.key===key || (y.g===giornoK(d) && Math.abs(y.d-d)<=20*60e3 && (!x.testo || !y.testo || y.testo.slice(0,30)===x.testo.slice(0,30))); })[0];
      if(!p){ p={key:key,g:giornoK(d),d:d,testo:x.testo,ch:[]}; P.push(p); } if(!p.testo&&x.testo) p.testo=x.testo; p.ch.push(x); });
    var sez={oggiF:[],oggiP:[],dom:[]};
    P.forEach(function(p){ var fatto=p.ch.every(function(c){ return c.stato==="pubblicato"||c.stato==="errore"; }); if(p.g===oggiK) (fatto?sez.oggiP:sez.oggiF).push(p); else if(p.g===domK) sez.dom.push(p); });
    var post=function(p){ var ko=p.ch.filter(function(c){ return c.stato==="errore"; }), pub=p.ch.filter(function(c){ return c.stato==="pubblicato"; }), att=p.ch.filter(function(c){ return c.stato!=="errore"&&c.stato!=="pubblicato"; });
      var chips=p.ch.map(function(c){ var t=oraT(c.quando); return '<span class="og-ch'+(c.stato==="errore"?' ko':'')+'">'+(CANALI[c.canale]||c.canale)+(t!==oraT(p.d)?' '+t:'')+'</span>'; }).join("");
      var st=ko.length&&!att.length&&!pub.length?"errore":ko.length?(pub.length?"pubblicato · ":"")+ko.length+" con errore":att.length?(att.every(function(c){return c.stato==="approvato";})?"approvato":att.map(function(c){return c.stato;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(", ")):"pubblicato";
      return riga(ko.length?"ko":att.length&&!att.every(function(c){return c.stato==="approvato";})?"wa":"ok",esc(p.testo||"Storia"),chips+' '+esc(st),'',oraT(p.d),'data-post="'+p.ch.map(function(c){return c.id;}).join(",")+'"'); };
    var hs=(sez.oggiF.length?'<div class="og-g">Oggi</div>'+sez.oggiF.map(post).join(""):'')+(sez.dom.length?'<div class="og-g">Domani</div>'+sez.dom.map(post).join(""):'')+(sez.oggiP.length?'<div class="og-g">Già uscito oggi</div>'+sez.oggiP.map(post).join(""):'');
    h+='<div class="box"><h2>In pubblicazione <button class="btn g" type="button" data-vai="social">Piano social →</button></h2>'+(hs||'<p class="sub" style="margin:0">Nessun post oggi e domani.</p>')+'</div>';
    var N=O.nuovi||[], No=N.filter(function(x){ return giornoK(x.quando)===oggiK; }), Ni=N.filter(function(x){ return giornoK(x.quando)!==oggiK; });
    var PROV={google:"Google",email:"email"};
    var hn=No.map(function(x){ return riga("ok",esc(x.nome||"Pilota"),"alle "+oraT(x.quando)+" · "+(PROV[x.prov]||x.prov)+(x.origine?" · da "+esc(x.origine):""),'','','data-det="iscritti"'); }).join("");
    if(!No.length){ var cp={}; Ni.forEach(function(x){ var k2=PROV[x.prov]||x.prov; cp[k2]=(cp[k2]||0)+1; }); hn='<p class="sub" style="margin:0">Nessuno oggi.'+(Ni.length?' Ieri: '+Ni.length+' ('+Object.keys(cp).map(function(k2){ return cp[k2]+" "+(k2==="Google"?"da Google":"con "+k2); }).join(", ")+').':'')+'</p>'; }
    if(PR){ var PN=PR.nuovi||[]; hn=PN.length?PN.map(function(x){ var d=new Date(x.quando); return riga("ok",esc(x.nome||"Pilota"),d.toLocaleDateString("it-IT",{day:"numeric",month:"short"})+" alle "+oraT(d)+" · "+(PROV[x.prov]||x.prov)+(x.origine?" · da "+esc(x.origine):""),'','',''); }).join("")+(PR.iscritti>PN.length?'<p class="sub" style="margin:6px 0 0">e altri '+(PR.iscritti-PN.length)+'</p>':''):'<p class="sub" style="margin:0">Nessun nuovo iscritto nel periodo.</p>'; }
    /* 6/11/2026: chi è arrivato al pagamento Stripe e non ha pagato (iscritti, ultimi 14 giorni) */
    var CKn=CK.filter(function(x){ return !x.pagato; });
    if(CF){ var per=RG?esc(RG[2].toLowerCase()):"oggi", st=function(lab,v,sub){ return '<div class="og-r" style="border-top:1px solid var(--linea)"><span class="og-t">'+lab+(sub?'<small>'+sub+'</small>':'')+'</span><b style="font:800 1.4rem var(--display)">'+v+'</b></div>'; };
      h+='<div class="box"><h2>Checkout · '+per+'</h2>'
        +st("Hanno aperto il piano",CF.piano_visto,"la pagina con prezzo e durata")
        +st("Sono andati al pagamento",CF.a_stripe,(CF.piani||[]).map(function(x){ return esc(String(x.piano).replace(/-/g," "))+" ("+x.n+")"; }).join(", "))
        +st("Persone iscritte arrivate al pagamento",CF.persone_stripe,"si conta da oggi 6/11")
        +st("Hanno pagato",CF.pagati,CF.pagati?eurT(CF.incasso):"")+'</div>'; }
    /* prove Pro che finiscono nei prossimi 7 giorni: chi ha giri, chi abbiamo già scritto */
    var PSg=PS.filter(function(x){ return x.turni>0; }), PSn=PS.length-PSg.length;
    h+='<div class="box" id="ogScad"></div>'; /* 11/11/2026: fine prova, messaggi WhatsApp pronti (js/admin-scadenze.js) */
    h+='<div class="box" id="ogMail"></div>'; /* 11/11/2026: mail delle ultime 24 ore dagli avvisi di Resend (js/admin-mail.js) */
    h+='<div class="box"><h2>Prove in scadenza (7 giorni)'+(PS.length?' <span class="pill">'+PS.length+'</span>':'')+'</h2>'+(PSg.length?PSg.map(function(x){ var f=new Date(x.fine+"T12:00"); return riga(x.pagato?"ok":x.scritto?"pr":"wa",esc(x.nome||"Pilota")+' <small style="display:inline">· '+esc(x.email||"")+'</small>',"finisce il "+f.toLocaleDateString("it-IT",{day:"numeric",month:"short"})+" · "+x.turni+" turni, "+x.giri+" giri"+(x.pagato?" · ha pagato":x.scritto?" · email con i suoi dati mandata il "+new Date(x.scritto).toLocaleDateString("it-IT",{day:"numeric",month:"short"}):" · da scrivere"),'','',''); }).join(""):'<p class="sub" style="margin:0">Nessuno con i giri.</p>')+(PSn?'<p class="sub" style="margin:8px 0 0">'+PSn+' senza giri caricati.</p>':'')+'</div>';
    h+='<div class="box"><h2>Pagamenti non finiti · '+(RG?esc(RG[2].toLowerCase()):'oggi')+(CKn.length?' <span class="pill ko">'+CKn.length+'</span>':'')+'</h2>'+(CK.length?CK.map(function(x){ var d=new Date(x.quando); return riga(x.pagato?"ok":"wa",esc(x.nome||"Pilota")+(x.email?' <small style="display:inline">· '+esc(x.email)+'</small>':''),esc(String(x.piano||"").replace(/-/g," "))+" · "+d.toLocaleDateString("it-IT",{day:"numeric",month:"short"})+" alle "+oraT(d)+(x.volte>1?" · "+x.volte+" volte":"")+(x.pagato?" · poi ha pagato":""),'','',''); }).join(""):'<p class="sub" style="margin:0">Nessuno in questo periodo. Si registra dal 6/11: chi apre il pagamento da iscritto.</p>')+'</div>';
    h+='<div class="box"><h2>Nuovi iscritti'+(PR?' · '+esc(RG[2].toLowerCase()):'')+' <button class="btn g" type="button" data-vai="utenti">Persone →</button></h2>'+hn+'</div>';
    var Fo=PR?(PR.fonti||[]):(O.fonti||[]);
    h+='<div class="box"><h2>Da dove arrivano '+(PR?esc(RG[2].toLowerCase()):'oggi')+' <button class="btn g" type="button" data-vai="statistiche">Statistiche →</button></h2>'+(Fo.length?Fo.map(function(x){ return riga(x.reg?"ok":"",esc(x.da),x.v+" visite · "+x.reg+" in registrazione"); }).join(""):'<p class="sub" style="margin:0">Ancora nessuna visita oggi.</p>')+'</div>';
    h+='</div></details>';
    STATO.O=O; OGM=m; m.innerHTML=h; ogSintesi(O); ogFare(); ogPiste(); ogGrafici(); if(window.prodottiOggi) window.prodottiOggi(m); /* RENTAL-LANCIO: Pro e Rental anche in Oggi */
    var dA=m.querySelector("#ogAltro"); if(dA) dA.addEventListener("toggle",function(){ try{ localStorage.setItem("box-og-altro",dA.open?"1":"0"); }catch(e){} }); if(window.scadenzeBox) window.scadenzeBox(document.getElementById("ogScad")); if(window.mailBox) window.mailBox(document.getElementById("ogMail"));
    m.querySelectorAll("[data-vai]").forEach(function(b){ b.onclick=function(e){ e.stopPropagation(); vai(b.dataset.vai); }; });
    vcHome(m.querySelector("#vcHome"), giornoK, oggiK, domK, oraT);
    m.querySelectorAll("[data-det]").forEach(function(b){ b.onclick=function(){ ogDettaglio(b.dataset.det); }; });
    m.querySelectorAll("[data-post]").forEach(function(b){ b.onclick=function(e){ if(e.target.closest("a,button")) return; ogPost(b.dataset.post.split(",").map(Number),m); }; });
    m.querySelectorAll("[data-vai2]").forEach(function(b){ b.onclick=function(e){ if(e.target.closest("a,button")) return; vai(b.dataset.vai2); }; });
    var ag=$("#ogAgg"); if(ag) ag.onclick=function(){ m.innerHTML='<div class="vuoto">Carico…</div>'; panoramica(m); conta(); };
    var salvaPer=function(){ try{ localStorage.setItem("box-periodo",JSON.stringify(PERB)); }catch(x){} m.innerHTML='<div class="vuoto">Carico…</div>'; panoramica(m); };
    m.querySelectorAll("[data-per]").forEach(function(b){ b.onclick=function(){ var kk=b.dataset.per; PERB=kk==="da"?{k:"da",da:PERB.da||"",a:PERB.a||""}:{k:kk}; salvaPer(); }; });
    var pok=$("#ogPerOk"); if(pok) pok.onclick=function(){ var a=$("#ogDa").value, b2=$("#ogA").value; if(!a||!b2||b2<a){ $("#ogA").focus(); return; } PERB={k:"da",da:a,a:b2}; salvaPer(); };
  });
}

/* BOX-UI-01: in cima a Oggi la sintesi: iscritti, abbonati paganti, ricavo ricorrente mensile (MRR) e disdette a fine periodo, contate solo sui paganti.
   Abbonamenti paganti = attivi o in prova, veri (livemode), con prezzo > 0. L'MRR non è un incasso: gli incassi effettivi sono nella scheda «Incassi effettivi». */
var OGM=null;
function ogAltroAperto(){ try{ return localStorage.getItem("box-og-altro")==="1"; }catch(e){ return false; } }
function ogSintesi(O){ if(!document.getElementById("ogSint")) return;
  db().from("abbonamenti").select("stato,prezzo_cent,durata_mesi,intervallo,livemode,disdetta_a_fine").then(function(r){ var el=document.getElementById("ogSint"); if(!el) return;
    var A=r&&!r.error&&Array.isArray(r.data)?r.data.filter(function(x){ return (x.stato==="active"||x.stato==="trialing")&&x.livemode&&(+x.prezzo_cent||0)>0; }):null;
    var mrr=A?A.reduce(function(s,x){ return s+(+x.prezzo_cent)/Math.max(+x.durata_mesi||(x.intervallo==="year"?12:1),1); },0)/100:null;
    var dis=A?A.filter(function(x){ return x.disdetta_a_fine; }).length:0;
    var n=function(v){ return '<b>'+(v==null?'—':Number(v).toLocaleString("it-IT"))+'</b>'; };
    el.innerHTML='<span class="og-s">'+n(O.iscritti_tot)+' iscritti</span><span class="og-s">'+n(A?A.length:null)+' abbonati paganti'+(dis?' <small>di cui '+dis+' '+(dis===1?'disdetto':'disdetti')+' a fine periodo</small>':'')+'</span><span class="og-s"><b>'+(mrr==null?'—':mrr.toLocaleString("it-IT",{style:"currency",currency:"EUR",maximumFractionDigits:0}))+'</b> ricavo ricorrente al mese <small>(MRR, non incassato)</small></span>'; }); }
/* «Da fare»: urgenti prima (rosso), poi da gestire (grigio). Le stesse voci danno i pallini del menu e delle schede */
function ogFare(){ var el=document.getElementById("ogFare"); if(!el) return; if(!STATO.wa) waConta();
  var L=vociTutte(), U=somma(L,"u"), A=somma(L,"a");
  /* una riga per voce, tutta toccabile, con la freccia come nelle Impostazioni (BOX-UI-01, semplificazione) */
  var riga=function(x,i){ return '<button type="button" class="og-r og-fr" data-fi="'+i+'" title="'+esc(x.s||"")+'"><span class="og-dot '+(x.l==="u"?"ko":"ag")+'"></span><span class="og-t">'+esc(x.t)+'</span>'+CHEV+'</button>'; };
  el.innerHTML='<h2>Da fare'+(U?' <span class="pill ko" title="urgenti">'+U+'</span>':'')+'</h2>'
    +(L.length?L.map(riga).join(""):'<p class="sub og-vuoto">Niente da fare adesso.</p>');
  var apri=function(x){ if(x.post&&OGM){ ogPost(x.post,OGM); return; } vai(x.p); };
  el.querySelectorAll("[data-fi]").forEach(function(r){ r.onclick=function(e){ var x=L[+r.dataset.fi]; if(!x) return; e.stopPropagation(); apri(x); }; }); }
/* «Piste più usate»: turni caricati negli ultimi 90 giorni per pista, dalla stessa lettura di Sito e sistema › Sessioni (admin_sessioni), senza gli admin */
function ogPiste(){ var el=document.getElementById("ogPiste"); if(!el) return;
  db().rpc("admin_sessioni",{p_giorni:90}).then(function(r){ var e2=document.getElementById("ogPiste"); if(!e2) return;
    var R=r&&!r.error&&Array.isArray(r.data)?r.data.filter(function(x){ return !x.admin; }):null;
    if(!R){ e2.innerHTML='<h2>Piste più usate</h2><p class="sub og-vuoto">Non riesco a leggere le sessioni'+(r&&r.error?': '+esc(errTxt(r.error)):'')+'.</p>'; return; }
    var P={}; R.forEach(function(x){ var k=x.pista||"–"; var p=P[k]=P[k]||{pista:k,turni:0,piloti:{}}; p.turni++; p.piloti[x.user_id]=1; });
    var L=Object.keys(P).map(function(k){ return {pista:k,turni:P[k].turni,piloti:Object.keys(P[k].piloti).length}; }).sort(function(a,b){ return b.turni-a.turni||a.pista.localeCompare(b.pista); }).slice(0,8);
    var mx=L.length?L[0].turni:1;
    e2.innerHTML='<h2>Piste più usate <small class="og-h2s">ultimi 90 giorni</small> <button class="btn g" type="button" data-vai="sessioni">Sessioni →</button></h2>'
      +(L.length?'<div class="og-tw"><table class="og-pt"><thead><tr><th>Pista</th><th class="n">Turni</th><th class="n">Piloti</th></tr></thead><tbody>'+L.map(function(x){ return '<tr><td>'+esc(x.pista)+'<div class="og-bar"><i style="width:'+Math.max(3,Math.round(x.turni/mx*100))+'%"></i></div></td><td class="n">'+x.turni.toLocaleString("it-IT")+'</td><td class="n">'+x.piloti.toLocaleString("it-IT")+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="sub og-vuoto">Nessun turno negli ultimi 90 giorni.</p>');
    var b=e2.querySelector("[data-vai]"); if(b) b.onclick=function(){ vai("sessioni"); }; }); }

/* ---------------- liste generiche ---------------- */
function cella(c,r){ var v=r[c[0]], t=c[2];
  if(t==="num") return '<td class="num">'+(v==null?"–":esc(v))+'</td>';
  if(t==="eur") return '<td class="num">'+eur(v)+'</td>';
  if(t==="dt") return '<td class="nw">'+dt(v)+'</td>';
  if(t==="dtt") return '<td class="nw">'+dt(v,true)+'</td>';
  if(t==="bool") return '<td>'+(v?'<span class="pill ok">sì</span>':'<span class="pill">no</span>')+'</td>';
  if(t==="mode") return '<td>'+(v?'<span class="pill ok">vero</span>':'<span class="pill wa">prova</span>')+'</td>';
  if(t==="arr") return '<td class="lung">'+esc((v||[]).join(", "))+'</td>';
  if(t==="lung") return '<td class="lung" title="'+esc(v)+'">'+esc(v)+'</td>';
  if(t==="nomecog") return '<td>'+esc((r.nome||"")+" "+(r.cognome||""))+'<br><span style="color:var(--muted);font-size:.82rem">'+esc(r.email||"")+'</span></td>';
  if(t==="sw") return '<td><label class="sw" title="'+esc(c[1])+'"><input type="checkbox" data-sw="'+c[0]+'"'+(v?" checked":"")+' aria-label="'+esc(c[1])+'"><i></i></label></td>';
  if(t==="stato"){ var cl={nuovo:"ko",nuova:"ko",letto:"in","in lavorazione":"in",risposto:"ok",fatta:"ok",archiviato:"",scartata:"",active:"ok",trialing:"in",past_due:"ko",unpaid:"ko",canceled:"",incomplete:"wa",incomplete_expired:""}[v]; var it={active:"attivo",trialing:"in prova",past_due:"in sospeso",unpaid:"non pagato",canceled:"chiuso",incomplete:"incompleto",incomplete_expired:"scaduto"}[v]||v; return '<td><span class="pill '+(cl||"")+'">'+esc(it||"–")+'</span></td>'; }
  return '<td>'+esc(v==null?"":v)+'</td>';
}
function lista(m,v){
  var E=ENT[v], st=CACHE[v+"_st"]||{q:"",f:"",dopo:!!E.dopo};
  var q=db().from(E.t).select("*").order(E.ord[0],{ascending:E.ord[1]}).limit(2000);
  q.then(function(r){
    if(r.error){ m.innerHTML='<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var rows=r.data||[]; CACHE[v]=rows;
    var fv=E.filtro?(E.filtro[1]||Array.from(new Set(rows.map(function(x){return x[E.filtro[0]];}).filter(Boolean))).sort()):null;
    m.innerHTML='<h1>'+E.titolo+'</h1><p class="sub">'+E.sub+'</p>'+(v==="abbonamenti"?'<div id="prove"></div>':'')+(v==="fondatori"?'<div id="postiT"></div>':'')+'<div class="bar"><input type="search" id="q" placeholder="Cerca" value="'+esc(st.q)+'" aria-label="Cerca">'
      +(fv?'<select id="fs" aria-label="Filtro"><option value="">Tutti</option>'+fv.map(function(x){ return '<option'+(x===st.f?" selected":"")+'>'+esc(x)+'</option>'; }).join("")+'</select>':'')
      +(E.dopo?'<label class="chiedi"><input type="checkbox" id="dopo"'+(st.dopo?" checked":"")+'> solo da oggi in poi</label>':'')
      +(E.nuovo?'<button class="btn p" type="button" id="add">'+(v==="piste"?"Nuova pista":"+ Aggiungi")+'</button>':'')
      +'<span class="conta" id="cnt"></span></div><div class="tw"><table><thead><tr>'+E.col.map(function(c){return '<th>'+esc(c[1])+'</th>';}).join("")+'</tr></thead><tbody id="tb"></tbody></table></div>';
    function disegna(){ var Q=st.q.toLowerCase(), oggi=new Date().toISOString().slice(0,10);
      var L=rows.filter(function(x){ if(st.f&&E.filtro&&x[E.filtro[0]]!==st.f) return false; if(E.dopo&&st.dopo&&(x.data_fine||x.data_inizio)<oggi) return false; if(!Q) return true; return E.cerca.some(function(k){ return String(x[k]==null?"":x[k]).toLowerCase().indexOf(Q)>=0; }); });
      $("#cnt").textContent=L.length+(L.length===1?" voce":" voci")+(L.length!==rows.length?" su "+rows.length:"");
      $("#tb").innerHTML=L.length?L.map(function(x){ return '<tr class="clic" data-pk="'+esc(x[E.pk])+'">'+E.col.map(function(c){return cella(c,x);}).join("")+'</tr>'; }).join(""):'<tr><td colspan="'+E.col.length+'"><div class="vuoto">Niente da mostrare.</div></td></tr>';
    }
    disegna(); if(v==="abbonamenti") prove(); if(v==="fondatori") postiTeam();
    $("#q").oninput=function(e){ st.q=e.target.value; CACHE[v+"_st"]=st; disegna(); };
    if($("#fs")) $("#fs").onchange=function(e){ st.f=e.target.value; CACHE[v+"_st"]=st; disegna(); };
    if($("#dopo")) $("#dopo").onchange=function(e){ st.dopo=e.target.checked; CACHE[v+"_st"]=st; disegna(); };
    if($("#add")) $("#add").onclick=function(){ if(v==="piste"&&window.nuovaPistaBox){ window.nuovaPistaBox(m); return; } scheda(v,null); }; /* ADM-02: le piste nuove passano solo da «Nuova pista» */
    $("#tb").addEventListener("change",function(e){ var s=e.target.closest("[data-sw]"); if(!s) return; var tr=s.closest("tr"), pk=tr.dataset.pk, val=s.checked, rec=rows.find(function(x){return String(x[E.pk])===pk;}); var upd={}; upd[s.dataset.sw]=val; if(E.t==="blog"){ upd.aggiornato=new Date().toISOString(); if(val&&rec&&!rec.pubblicato_il) upd.pubblicato_il=upd.aggiornato; }
      db().from(E.t).update(upd).eq(E.pk,rec[E.pk]).then(function(r){ if(r.error){ s.checked=!val; toast(errTxt(r.error),true); } else { rec[s.dataset.sw]=val; toast("Salvato"); } }); });
    $("#tb").addEventListener("click",function(e){ if(e.target.closest(".sw")) return; var tr=e.target.closest("tr[data-pk]"); if(!tr) return; var rec=rows.find(function(x){return String(x[E.pk])===tr.dataset.pk;}); if(rec){ if(E.apri) E.apri(rec); scheda(v,rec); } });
  });
}

/* posti fondatore: dal 06/12/2026 (Salvo) i 50 posti sono solo dei piloti, conteggio unico Pro + Rental, più le prenotazioni in corso
   (35 minuti mentre il pilota paga). I preventivi team restano qui come storico ma non prendono posti (posti_fondatori: team = 0, piloti_team).
   Il contatore su /prezzi/ usa la stessa rpc posti_fondatori. */
function postiTeam(){
  var box=$("#postiT"); if(!box) return; box.innerHTML='<p class="muted">Conto i posti…</p>';
  Promise.all([db().rpc("posti_fondatori"),db().from("posti_team").select("*").order("created_at",{ascending:false}),db().from("team").select("id,nome").order("nome")]).then(function(R){
    if(R[0].error||R[1].error){ box.innerHTML='<div class="vuoto">'+esc(errTxt(R[0].error||R[1].error))+'</div>'; return; }
    var P=R[0].data||{}, L=R[1].data||[], T=(R[2]&&R[2].data)||[];
    var tot=P.totale||POSTI, presi=+P.presi||0, pct=Math.min(100,Math.round(presi/tot*100));
    box.innerHTML='<div class="gs" style="margin:6px 0 16px"><h3 style="margin:0 0 6px">Posti presi: '+presi+' su '+tot+' <span class="pill '+(P.liberi>0?"in":"ko")+'">'+(P.liberi>0?(P.liberi+(P.liberi===1?" libero":" liberi")):P.chiuso?"chiuso ai nuovi":"finiti")+'</span></h3>'
      +'<div style="height:10px;border-radius:99px;background:var(--linea,#e3e6e8);overflow:hidden;margin:6px 0 8px"><div style="height:100%;width:'+pct+'%;background:var(--cordolo,#E1251B)"></div></div>'
      +'<p class="sub" style="margin:0">'+(+P.fondatori||0)+' piloti fondatori · '+(+P.prenotati||0)+' in pagamento adesso. I team non prendono posti. È lo stesso numero che vedono i piloti su /prezzi/.</p>'
      +'<h3 style="margin:16px 0 6px">Posti dei team</h3><p class="sub" style="margin:0 0 8px">Storico dei preventivi team: dal 06/12/2026 non prendono posti FONDATORE.</p>'
      +(L.length?'<div class="tw"><table><thead><tr><th>Team</th><th>Piloti</th><th>Chi paga</th><th>Nota</th><th>Data</th><th></th></tr></thead><tbody>'+L.map(function(x){ return '<tr><td><b>'+esc(x.team)+'</b></td><td>'+(+x.piloti||0)+'</td><td>'+(x.chi_paga==="team"?"il team (−35%)":"il pilota (−30%)")+'</td><td>'+esc(x.nota||"")+'</td><td>'+dt(x.created_at)+'</td><td><button class="btn d" type="button" data-ptdel="'+x.id+'">Togli</button></td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessun posto preso dai team.</div>')
      +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;align-items:end;margin-top:12px">'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.85rem">Team<input id="ptTeam" list="ptTeamL" maxlength="80" placeholder="Nome del team"><datalist id="ptTeamL">'+T.map(function(t){ return '<option value="'+esc(t.nome||"")+'">'; }).join("")+'</datalist></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.85rem">Piloti<input id="ptN" type="number" min="1" max="50" value="1" style="width:80px"></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.85rem">Chi paga<select id="ptChi"><option value="pilota">il pilota</option><option value="team">il team</option></select></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.85rem">Nota<input id="ptNota" maxlength="120" placeholder="es. preventivo del 12/11"></label>'
      +'<button class="btn p" type="button" id="ptAdd">Aggiungi posti</button></div></div>';
    $("#ptAdd").onclick=function(){
      var nome=$("#ptTeam").value.trim(), n=parseInt($("#ptN").value,10)||0;
      if(!nome){ toast("Scrivi il nome del team",true); return; }
      if(n<1){ toast("Almeno 1 pilota",true); return; }
      if(n>(+P.liberi||0)){ toast("Restano solo "+(+P.liberi||0)+" posti",true); return; }
      var t=T.filter(function(x){ return (x.nome||"").toLowerCase()===nome.toLowerCase(); })[0];
      db().from("posti_team").insert({team:nome,team_id:t?t.id:null,piloti:n,chi_paga:$("#ptChi").value,nota:$("#ptNota").value.trim()||null}).then(function(r){ if(r.error){ toast(errTxt(r.error),true); return; } toast(n+(n===1?" posto":" posti")+" a "+nome); postiTeam(); });
    };
    box.onclick=function(e){ var b=e.target.closest("[data-ptdel]"); if(!b) return;
      if(b.dataset.ok!=="1"){ b.dataset.ok="1"; b.textContent="Tocca ancora per togliere"; return; }
      db().from("posti_team").delete().eq("id",b.dataset.ptdel).then(function(r){ if(r.error){ toast(errTxt(r.error),true); return; } toast("Posti tolti"); postiTeam(); }); };
  }).catch(function(){ box.innerHTML='<div class="vuoto">Non riesco a contare i posti adesso.</div>'; });
}

/* prova gratuita: 14 giorni di Pro dalla registrazione (come in js/app/35-livelli.js).
   Non sono in prova: admin, chi ha un abbonamento attivo, chi è beta tester. */
function prove(){
  var box=$("#prove"); if(!box) return; box.innerHTML='<p class="muted">Cerco le prove gratuite…</p>';
  Promise.all([db().rpc("admin_lista_utenti"),db().from("beta").select("user_id,scade_il")]).then(function(R){
    if(R[0].error){ box.innerHTML='<div class="vuoto">'+esc(errTxt(R[0].error))+'</div>'; return; }
    var B={}; ((R[1]&&R[1].data)||[]).forEach(function(b){ if(b.scade_il&&new Date(b.scade_il)>new Date()) B[b.user_id]=1; });
    var ora=Date.now(), U=(R[0].data||[]).filter(function(u){ return !u.is_admin&&!B[u.user_id]&&!/^(active|trialing|past_due)$/.test(u.stato_abb||""); }).map(function(u){
      var fine=new Date(new Date(u.creato).getTime()+14*864e5); return {u:u,fine:fine,gg:Math.ceil((fine.getTime()-ora)/864e5)}; });
    var IN=U.filter(function(x){ return x.gg>0; }).sort(function(a,b){ return a.gg-b.gg; }), FIN=U.filter(function(x){ return x.gg<=0&&x.gg>-7; }).sort(function(a,b){ return b.gg-a.gg; });
    var chi=function(x){ return '<b>'+esc(x.u.nome||x.u.email||"–")+'</b>'+(x.u.nome&&x.u.email?' <span class="muted">'+esc(x.u.email)+'</span>':''); };
    var riga=function(x,fin){ var t=fin?(x.gg===0?"finita oggi":"finita da "+(-x.gg)+(x.gg===-1?" giorno":" giorni")):(x.gg===1?"scade domani":"scade tra "+x.gg+" giorni");
      return '<tr><td>'+chi(x)+'</td><td><span class="pill '+(fin?"":x.gg<=3?"ko":"in")+'">'+t+'</span></td><td>'+dt(x.fine)+'</td><td>'+(+x.u.turni||0)+' turni · '+(+x.u.giri||0)+' giri</td><td>'+dt(x.u.ultimo_accesso)+'</td></tr>'; };
    var tab=function(L,fin){ return '<div class="tw"><table><thead><tr><th>Pilota</th><th>Prova</th><th>'+(fin?"Finita il":"Fine prova")+'</th><th>Uso</th><th>Ultimo accesso</th></tr></thead><tbody>'+L.map(function(x){ return riga(x,fin); }).join("")+'</tbody></table></div>'; };
    box.innerHTML='<h2 style="margin:18px 0 6px">Prova gratuita di 14 giorni</h2><p class="sub">Chi è in prova di Pro e tra quanti giorni scade. Non contano admin, abbonati e beta tester.</p>'
      +(IN.length?tab(IN,false):'<div class="vuoto">Nessuno in prova in questo momento.</div>')
      +(FIN.length?'<h3 style="margin:14px 0 6px">Prova finita negli ultimi 7 giorni, senza abbonamento</h3>'+tab(FIN,true):'')
      +'<h2 style="margin:22px 0 6px">Abbonamenti Stripe</h2>';
  }).catch(function(){ box.innerHTML='<div class="vuoto">Non riesco a leggere gli utenti adesso.</div>'; });
}

/* ---------------- scheda di modifica ---------------- */
function campo(c,val,nuovo){ var k=c[0], lab=c[1], t=c[2]||"", cls=(t==="l"||t==="txt"||t==="json"||t==="arr"||t==="ro"||t==="msg"||t==="righe")?"l":"";
  if(t==="msg") return "";
  if(t==="ro") return val==null||val===""?"":'<label class="l">'+esc(lab)+'<div class="ro">'+esc(typeof val==="object"?JSON.stringify(val,null,1):(/_il$|_periodo$/.test(k)?dt(val,true):val))+'</div></label>';
  if(t==="idup") return nuovo?'<label class="l">'+esc(lab)+'<input name="'+k+'" required pattern="[A-Za-z0-9-]{4,30}" style="text-transform:uppercase" title="lettere, numeri e trattini"></label>':'<label class="l">'+esc(lab.replace(/ \(.*\)/,""))+'<div class="ro code">'+esc(val)+'</div></label>';
  if(t==="idnew") return nuovo?'<label class="l">'+esc(lab)+'<input name="'+k+'" required pattern="[a-z0-9][a-z0-9-]*" title="minuscole, numeri e trattini"></label>':'<label class="l">'+esc(lab.replace(/ \(.*\)/,""))+'<div class="ro code">'+esc(val)+'</div></label>';
  if(t==="bool") return '<label class="cb l"><span class="sw"><input type="checkbox" name="'+k+'"'+(val?" checked":"")+'><i></i></span>'+esc(lab)+'</label>';
  if(t==="sel") return '<label>'+esc(lab)+'<select name="'+k+'">'+c[3].map(function(o){ return '<option'+(o===val?" selected":"")+'>'+esc(o)+'</option>'; }).join("")+'</select></label>';
  if(t==="txt") return '<label class="l">'+esc(lab)+'<textarea class="txt" name="'+k+'">'+esc(val||"")+'</textarea></label>';
  if(t==="json") return '<label class="l">'+esc(lab)+'<textarea name="'+k+'" spellcheck="false">'+esc(val==null?"":JSON.stringify(val,null,2))+'</textarea></label>';
  if(t==="arr") return '<label class="l">'+esc(lab)+'<input name="'+k+'" value="'+esc((val||[]).join(", "))+'"></label>';
  if(t==="righe") return '<div class="rgrid" id="rg"><label>'+esc(lab)+'</label>'+(val||[]).map(rigaCl).join("")+'<div><button class="btn" type="button" id="rgAdd">+ riga</button></div></div>';
  var typ=t==="num"?'type="number" step="any"':t==="date"?'type="date"':'type="text"';
  return '<label class="'+cls+'">'+esc(lab)+'<input '+typ+' name="'+k+'" value="'+esc(val==null?"":t==="date"?String(val).slice(0,10):val)+'"></label>';
}
function rigaCl(x){ x=x||{}; return '<div class="r"><input aria-label="Posizione" placeholder="Pos" value="'+esc(x.pos==null?"":x.pos)+'" data-r="pos"><input aria-label="Pilota" placeholder="Pilota" value="'+esc(x.pilota||"")+'" data-r="pilota"><input aria-label="Punti" placeholder="Punti" value="'+esc(x.punti==null?"":x.punti)+'" data-r="punti"><button class="btn g" type="button" data-rdel aria-label="Togli riga">×</button></div>'; }

/* anteprima dell'articolo del blog: stesso aspetto della pagina pubblicata (stesso markdown e stesso stile di supabase/genera_blog.py) */
var BLOG_CSS=":root{--nero:#0E1012;--nero2:#16191C;--bianco:#F5F5F2;--grigio:#9AA2A7;--linea:#2C3237;--rosso:#E1251B;--tit:\"Barlow Condensed\",\"Arial Narrow\",sans-serif;--txt:\"Barlow\",system-ui,-apple-system,\"Segoe UI\",sans-serif;color-scheme:dark}\n*{box-sizing:border-box}html{overflow-x:clip}body{margin:0;background:var(--nero);color:var(--bianco);font:400 18px/1.7 var(--txt)}a{color:inherit}img{max-width:100%;display:block}\n.w{max-width:1160px;margin:0 auto;padding-left:max(20px,env(safe-area-inset-left,0px));padding-right:max(20px,env(safe-area-inset-right,0px))}\n.top{border-bottom:1px solid var(--linea)}.top .w{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-block:16px}.top img{height:28px;width:auto}\n.top nav{display:flex;gap:22px;align-items:center}.top nav a{font:600 .85rem var(--txt);text-transform:uppercase;letter-spacing:.08em;text-decoration:none}.top nav a:hover{color:var(--rosso)}\n.cta{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;background:var(--rosso);color:#fff;font:700 .9rem/1 var(--txt);text-transform:uppercase;letter-spacing:.06em;text-decoration:none;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}\n@media (max-width:760px){.top nav a.v{display:none}.top img{height:22px}}\n.k{font:700 .78rem/1 var(--txt);letter-spacing:.18em;text-transform:uppercase;color:var(--rosso)}\nh1,h2,h3{font-family:var(--tit);font-weight:800;text-transform:uppercase;line-height:.95;margin:0;text-wrap:balance}\n.bh{padding-block:70px 40px}.bh h1{font-size:clamp(3rem,9vw,6rem);font-style:italic;margin-top:12px}.bh p{color:var(--grigio);max-width:60ch;margin:14px 0 0}\n.lista{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px 28px;padding-bottom:90px}@media (max-width:820px){.lista{grid-template-columns:1fr}}\n.post{text-decoration:none;display:block}.post figure{margin:0;aspect-ratio:16/9;overflow:hidden;background:var(--nero2)}.post img{width:100%;height:100%;object-fit:cover;transition:transform .6s}.post:hover img{transform:scale(1.05)}\n.tag{display:inline-block;background:var(--rosso);color:#fff;font:700 .72rem/1 var(--txt);letter-spacing:.12em;text-transform:uppercase;padding:7px 10px;margin-top:-14px;position:relative}\n.post h2{font-size:2rem;margin-top:12px}.post p{color:var(--grigio);margin:8px 0 0;font-size:1rem;line-height:1.55}.post small{display:block;color:var(--grigio);font-size:.85rem;margin-top:8px}\n.art header{padding-block:56px 26px}.art h1{font-size:clamp(2.6rem,7vw,4.8rem);margin-top:12px;max-width:20ch}.art .meta{color:var(--grigio);font-size:.92rem;margin-top:14px}\n.art .cop{aspect-ratio:21/9;overflow:hidden;background:var(--nero2)}.art .cop img{width:100%;height:100%;object-fit:cover}\n.corpo{max-width:68ch;margin:0 auto;padding-block:40px 30px}.corpo h2{font-size:2.1rem;margin:46px 0 12px}.corpo h3{font-size:1.5rem;margin:30px 0 10px}\n.corpo p{margin:0 0 18px;color:#E2E5E3}.corpo strong{color:#fff}.corpo ul,.corpo ol{margin:0 0 22px;padding-left:22px}.corpo li{margin:6px 0;color:#E2E5E3}.corpo li::marker{color:var(--rosso)}\n.corpo a{color:#FF6B5E}.corpo .foto{margin:30px 0}.corpo .foto img{width:100%;height:auto;border-radius:10px}.corpo .foto figcaption{font-size:.82rem;color:var(--grigio);margin-top:8px;line-height:1.45}.corpo .foto figcaption a{color:var(--grigio)}\n.box{max-width:68ch;margin:10px auto 80px;border:2px solid var(--rosso);padding:26px;background:linear-gradient(90deg,rgba(225,37,27,.15),transparent 70%)}.box b{display:block;font:800 1.8rem/1 var(--tit);text-transform:uppercase}.box p{color:#C9CED1;margin:10px 0 18px}\n.altri{border-top:1px solid var(--linea);padding-block:50px 80px}.altri h2{font-size:2rem;margin-bottom:24px}\nfooter{border-top:1px solid var(--linea);padding-block:30px;color:var(--grigio);font-size:.9rem}footer .w{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap}\na:focus-visible{outline:3px solid var(--rosso);outline-offset:3px}";
function blogInline(t){ t=esc(t); t=t.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"); return t.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g,function(m,a,b){ return '<a href="'+b+'"'+(b.charAt(0)==="/"?"":' rel="noopener" target="_blank"')+'>'+a+'</a>'; }); }
function blogMd(testo){ var out=[], lista=null, chiudi=function(){ if(lista){ out.push("</"+lista+">"); lista=null; } };
  String(testo||"").trim().split(/\n\s*\n/).forEach(function(bl){ var R=bl.split("\n").filter(function(r){ return r.trim(); }); if(!R.length) return;
    if(R.every(function(r){ return /^\s*[-*] /.test(r); })||R.every(function(r){ return /^\s*\d+\. /.test(r); })){ var tipo=/^\s*[-*] /.test(R[0])?"ul":"ol"; if(lista!==tipo){ chiudi(); out.push("<"+tipo+">"); lista=tipo; } R.forEach(function(r){ out.push("<li>"+blogInline(r.replace(/^\s*([-*]|\d+\.) /,""))+"</li>"); }); return; }
    chiudi(); var r0=R[0].trim(), m;
    if(R.length===1&&(m=r0.match(/^!video\((\S+)(?:\s+(\S+?))?(?:\s+"([^"]*)")?\)$/))){ out.push('<figure class="foto"><video src="'+esc(m[1])+'"'+(m[2]?' poster="'+esc(m[2])+'"':'')+' controls playsinline preload="metadata" style="width:100%;height:auto;border-radius:10px;background:#000"></video>'+(m[3]?'<figcaption>'+blogInline(m[3])+'</figcaption>':'')+'</figure>'); return; }
    if(R.length===1&&(m=r0.match(/^!youtube\(([A-Za-z0-9_-]{6,20})(?:\s+"([^"]*)")?\)$/))){ out.push('<figure class="foto"><div style="position:relative;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#000"><iframe src="https://www.youtube-nocookie.com/embed/'+m[1]+'" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>'+(m[2]?'<figcaption>'+blogInline(m[2])+'</figcaption>':'')+'</figure>'); return; }
    if(R.length===1&&(m=r0.match(/^!\[([^\]]*)\]\((\S+)(?:\s+"([^"]*)")?\)$/))){ out.push('<figure class="foto"><img src="'+esc(m[2])+'" alt="'+esc(m[1])+'">'+(m[3]?'<figcaption>'+blogInline(m[3])+'</figcaption>':'')+'</figure>'); return; }
    if(R[0].indexOf("### ")===0) out.push("<h3>"+blogInline(R[0].slice(4))+"</h3>"); else if(R[0].indexOf("## ")===0) out.push("<h2>"+blogInline(R[0].slice(3))+"</h2>"); else out.push("<p>"+blogInline(R.join(" "))+"</p>"); });
  chiudi(); return out.join("\n"); }
function blogAnteprima(a){ var p=document.createElement("div"); p.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.75);display:flex;flex-direction:column";
  var oggi=new Date().toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"});
  var doc='<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="https://kartlabpro.com/"><link rel="stylesheet" href="/fonts/fonts.css"><style>'+BLOG_CSS+'</style></head><body>'
    +'<main class="art"><header class="w"><span class="k">Blog · '+esc(a.categoria||"")+'</span><h1>'+esc(a.titolo||"(senza titolo)")+'</h1><p class="meta">'+oggi+' · KartLab Pro</p></header>'
    +(a.copertina?'<div class="cop"><img src="'+esc(a.copertina)+'" alt=""></div>':'')
    +'<article class="w"><div class="corpo">'+blogMd(a.testo)+'</div><div class="box"><b>Provalo alla prossima uscita</b><p>Pressioni turno per turno, telemetria curva per curva e i due giri sulla mappa. 14 giorni di Pro gratis, senza carta.</p><span class="cta">Prova KartLab Pro</span></div></article></main></body></html>';
  p.innerHTML='<div style="display:flex;gap:8px;align-items:center;padding:10px 14px;background:#16191C;color:#fff;flex-wrap:wrap"><b style="flex:1">Anteprima · così sarà sul sito'+(a.pubblicato?'':' (non ancora pubblicato)')+'</b><button class="btn g" type="button" data-w="390">Telefono</button><button class="btn g" type="button" data-w="100%">Computer</button><button class="btn p" type="button" data-x>Chiudi</button></div><div style="flex:1;display:flex;justify-content:center;overflow:auto;background:#0E1012"><iframe title="Anteprima articolo" style="width:100%;max-width:100%;height:100%;border:0;background:#0E1012"></iframe></div>';
  document.body.appendChild(p); var fr=p.querySelector("iframe"); fr.srcdoc=doc;
  p.querySelectorAll("[data-w]").forEach(function(b){ b.onclick=function(){ fr.style.width=b.dataset.w==="100%"?"100%":b.dataset.w+"px"; }; });
  var chiudi=function(){ p.remove(); document.removeEventListener("keydown",k); }, k=function(e){ if(e.key==="Escape") chiudi(); };
  p.querySelector("[data-x]").onclick=chiudi; document.addEventListener("keydown",k); }
function scheda(v,rec){
  var E=ENT[v], nuovo=!rec, r=rec||JSON.parse(JSON.stringify(E.nuovo||{})), p=$("#pan");
  var msg="";
  if(v==="messaggi"&&rec){ msg='<div class="ro"><b>'+esc((r.nome||"")+" "+(r.cognome||""))+'</b> · '+esc(r.email)+(r.telefono?' · '+esc(r.telefono):'')+(r.citta?' · '+esc(r.citta):'')+'<br><span style="color:var(--muted)">'+dt(r.created_at,true)+' · '+esc(r.motivo||"")+'</span><br><br><b>'+esc(r.oggetto||"")+'</b><br>'+esc(r.messaggio||"")+'</div><div class="az" style="margin:0"><button class="btn" type="button" id="cpE">Copia email</button><a class="btn" href="mailto:'+esc(r.email)+'?subject='+encodeURIComponent("Re: "+(r.oggetto||"KartLab Pro"))+'">Rispondi via email</a></div>'; }
  var tit=nuovo?"Nuova voce":(r.titolo||r.nome||r.email||r.serie&&(r.serie+" · "+r.categoria)||r[E.pk]);
  p.innerHTML='<div class="f" role="dialog" aria-modal="true" aria-label="Modifica"><div class="h"><b>'+esc(tit)+'</b><button class="btn" type="button" id="pX">Chiudi</button></div><div class="kb"></div>'
   +'<form id="pf" novalidate>'+msg+E.campi.map(function(c){ return campo(c,r[c[0]],nuovo); }).join("")
   +'<p class="err" id="pE"></p><div class="az"><button class="btn p" type="submit">Salva</button><button class="btn g" type="button" id="pA">Annulla</button><span class="sp"></span>'+(v==="blog"?'<button class="btn g" type="button" id="pPrev">👁 Anteprima</button>':'')+(nuovo?'':'<span id="delW"><button class="btn d" type="button" id="pD">Elimina</button></span>')+'</div></form></div>';
  p.hidden=false; document.body.style.overflow="hidden";
  p.classList.remove("centro"); var chiudi=function(){ p.hidden=true; p.innerHTML=""; document.body.style.overflow=""; };
  if($("#pPrev")) $("#pPrev").onclick=function(){ var f=$("#pf"), g=function(k){ var el=f.elements[k]; return el?(el.type==="checkbox"?el.checked:el.value):(r[k]||""); }; blogAnteprima({titolo:g("titolo"),categoria:g("categoria"),copertina:g("copertina"),testo:g("testo"),pubblicato:g("pubblicato")}); };
  $("#pX").onclick=chiudi; $("#pA").onclick=chiudi; p.onclick=function(e){ if(e.target===p) chiudi(); };
  document.addEventListener("keydown",function k(e){ if(e.key==="Escape"){ chiudi(); document.removeEventListener("keydown",k); } });
  if($("#cpE")) $("#cpE").onclick=function(){ try{ navigator.clipboard.writeText(r.email).then(function(){toast("Email copiata");},function(){toast(r.email);}); }catch(e){ toast(r.email); } };
  if($("#rg")){ $("#rgAdd").onclick=function(){ $("#rgAdd").parentNode.insertAdjacentHTML("beforebegin",rigaCl({pos:$("#rg").querySelectorAll(".r").length+1})); }; $("#rg").addEventListener("click",function(e){ if(e.target.closest("[data-rdel]")) e.target.closest(".r").remove(); }); }
  if($("#pD")) $("#pD").onclick=function(){ $("#delW").innerHTML='<span class="chiedi">Eliminare davvero? <button class="btn d" type="button" id="pD2">Sì, elimina</button><button class="btn g" type="button" id="pD3">No</button></span>';
    $("#pD3").onclick=function(){ chiudi(); scheda(v,rec); };
    $("#pD2").onclick=function(){ db().from(E.t).delete().eq(E.pk,rec[E.pk]).then(function(x){ if(x.error){ $("#pE").textContent=errTxt(x.error); return; } toast("Eliminato"); chiudi(); vai(v); conta(); }); }; };
  $("#pf").addEventListener("submit",function(ev){ ev.preventDefault(); var f=ev.target, out={}, err="";
    E.campi.forEach(function(c){ var k=c[0], t=c[2]||""; if(t==="ro"||t==="msg") return; if((t==="idnew"||t==="idup")&&!nuovo) return;
      if(t==="righe"){ out[k]=Array.from(f.querySelectorAll("#rg .r")).map(function(rw){ var o={}; rw.querySelectorAll("[data-r]").forEach(function(i){ var val=i.value.trim(); o[i.dataset.r]=(i.dataset.r!=="pilota"&&val!==""&&!isNaN(Number(val.replace(",","."))))?Number(val.replace(",",".")):val; }); return o; }).filter(function(o){ return o.pilota; }); return; }
      var el=f.elements[k]; if(!el) return;
      if(t==="bool"){ out[k]=el.checked; return; }
      var val=el.value.trim();
      if(t==="idup"){ val=String(val||"").trim().toUpperCase(); if(!/^[A-Z0-9-]{4,30}$/.test(val)) err="Codice: da 4 a 30 lettere, numeri o trattini."; out[k]=val; return; }
      if(t==="idnew"){ if(!/^[a-z0-9][a-z0-9-]*$/.test(val)) err="Codice: solo minuscole, numeri e trattini, senza spazi."; out[k]=val; return; }
      if(t==="num"){ out[k]=val===""?null:Number(val.replace(",",".")); if(val!==""&&isNaN(out[k])) err=c[1]+": non è un numero."; return; }
      if(t==="arr"){ out[k]=val?val.split(",").map(function(s){return s.trim();}).filter(Boolean):[]; return; }
      if(t==="json"){ if(!val){ out[k]=k==="dati"?{}:null; return; } try{ out[k]=JSON.parse(val); }catch(e){ err=c[1]+": il JSON non è valido."; } return; }
      out[k]=val===""?null:val; });
    if(v==="gare"&&!out.titolo&&nuovo) err="Serve il titolo della gara.";
    if(v==="gare"&&nuovo&&!out.data_inizio) err="Serve la data di inizio.";
    if(v==="classifiche"&&out.minori&&(out.righe||[]).some(function(x){ return String(x.pilota).replace(/\./g," ").split(/\s+/).some(function(w){ return w.length>2; }); })) err="Categoria di minorenni: scrivi i piloti solo con le iniziali (es. M. R.).";
    if(err){ $("#pE").textContent=err; return; }
    if(["eventi","classifiche","abbonamenti","cat_piste","cat_telai","cat_motori"].indexOf(E.t)>=0) out.updated_at=new Date().toISOString();
    if(E.t==="blog"){ out.aggiornato=new Date().toISOString(); if(out.pubblicato&&!(rec&&rec.pubblicato_il)) out.pubblicato_il=new Date().toISOString();
      if(out.descrizione&&(out.descrizione.length<20||out.descrizione.length>170)){ $("#pE").textContent="Descrizione: tra 20 e 170 caratteri (ora "+out.descrizione.length+")."; return; } }
    var op=nuovo?db().from(E.t).insert(out):db().from(E.t).update(out).eq(E.pk,rec[E.pk]);
    op.then(function(x){ if(x.error){ $("#pE").textContent=/duplicate/i.test(x.error.message)?"Esiste già una voce con questo codice.":errTxt(x.error); return; } toast(nuovo?"Aggiunto":"Salvato"); chiudi(); vai(v); conta(); });
  });
}

/* ---------------- news e notifiche ---------------- */
var TIPI_N={notizia:"Notizia",app:"Novità dell'app",pista:"Nuova pista",gara:"Nuova gara"};
function sessioneFresca(){ return sb.auth.getSession().then(function(r){ var s=r.data&&r.data.session; if(s&&s.expires_at&&s.expires_at*1000>Date.now()+60000) return s; return sb.auth.refreshSession().then(function(x){ return x.data&&x.data.session; }); }).catch(function(){ return null; }); }
window.KBOXFN=function(fn,corpo){ return sessioneFresca().then(function(s){ if(!s) throw new Error("Il tuo accesso è scaduto: esci e rientra nel Box."); return sb.functions.invoke(fn,{body:corpo,headers:{Authorization:"Bearer "+s.access_token}}); }); };
function invocaNews(corpo){ return sessioneFresca().then(function(s){ if(!s) return {error:{message:"Il tuo accesso è scaduto: esci e rientra nel Box."}}; return sb.functions.invoke("news-invia",{body:corpo,headers:{Authorization:"Bearer "+s.access_token}}); }).then(function(r){
  if(r.error&&!r.error.context) return {err:r.error.message};
  if(r.error&&r.error.context&&r.error.context.json) return r.error.context.json().then(function(j){ return {err:j.errore||r.error.message}; },function(){ return {err:r.error.message}; });
  if(r.error) return {err:r.error.message}; return {ok:r.data||{}}; }); }
function esitoTxt(n){ var e=n.esito||{}; if(n.stato_invio==="bozza") return '<span class="pill ko">da approvare</span><br><span class="muted">non visibile nell\'app, nessun invio</span>'; if(n.stato_invio==="da_inviare") return '<span class="pill wa">in coda</span>'; if(n.stato_invio==="in_invio") return '<span class="pill in">in invio</span>';
  var t=[]; if(n.push) t.push("📱 "+(e.push_ok||0)+(e.push_ko?" · "+e.push_ko+" non arrivate":"")); if(n.email) t.push("✉️ "+(e.email_nota?"non configurate":(e.email_ok||0)+(e.email_ko?" · "+e.email_ko+" errori":""))); if(!n.push&&!n.email) t.push("solo nell'app");
  return '<span class="pill ok">inviata</span><br><span class="muted">'+esc(t.join(" · "))+'</span>'; }
/* WhatsApp: messaggio uno a uno con il testo già scritto (wa.me), numeri da copiare per una lista broadcast */
/* cronometro dichiarato dal pilota (profilo o registrazione) e testi WhatsApp per ogni situazione */
var CRONO={alfano7:"Alfano 7",alfano6:"Alfano 6",alfano:"Alfano",mychron5:"MyChron 5",mychron5s:"MyChron 5S",mychron6:"MyChron 6",mychron:"MyChron",unipro:"UniPro",nessuno:"Nessuno"};
function cronoTipo(c){ c=String(c||"").toLowerCase(); return /alfano/.test(c)?"alfano":/mychron ?5/.test(c)?"mychron5":/mychron|aim/.test(c)?"mychron":/unipro/.test(c)?"unipro":/no|nessun/.test(c)?"nessuno":""; }
function cronoNome(c){ return CRONO[String(c||"").toLowerCase()]||(c?String(c):""); }
var WA_TESTI={
  alfano:"Ciao {nome}, sono Salvatore di KartLab Pro. Grazie per esserti iscritto.\n\nI primi 14 giorni di Pro sono inclusi. Il modo migliore per usarli è caricare i giri della tua ultima uscita: vedi il giro teorico e in quale curva perdi tempo.\n\nCon l'Alfano: in ADA selezioni le sessioni, tocchi Condividi e scegli KartLab (da iPhone: Salva su File, poi in KartLab «Carica i giri»). Video: https://kartlabpro.com/guida/alfano/\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4\n\nSe hai un dubbio, nell'app c'è «Chiedi a Max», l'assistente che risponde a qualsiasi ora. Oppure scrivimi qui.",
  mychron:"Ciao {nome}, sono Salvatore di KartLab Pro. Grazie per esserti iscritto.\n\nI primi 14 giorni di Pro sono inclusi. Il modo migliore per usarli è caricare i giri della tua ultima uscita: vedi il giro teorico e in quale curva perdi tempo.\n\nCol MyChron 6 lo fai dal telefono: in RaceStudio 3 scarichi la sessione in Wi-Fi e tocchi Esporta (non Condividi). Da Android scegli KartLab, da iPhone Salva su File e poi in KartLab «Carica i giri». Dal computer va bene anche il file .xrk. Video: https://kartlabpro.com/guida/mychron/\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4\n\nSe hai un dubbio, nell'app c'è «Chiedi a Max», l'assistente che risponde a qualsiasi ora. Oppure scrivimi qui.",
  mychron5:"Ciao {nome}, sono Salvatore di KartLab Pro. Grazie per esserti iscritto.\n\nI primi 14 giorni di Pro sono inclusi. Il modo migliore per usarli è caricare i giri della tua ultima uscita: vedi il giro teorico e in quale curva perdi tempo.\n\nCol MyChron 5: da Race Studio 3 sul computer scarichi la sessione e in KartLab, da «Carica i giri», carichi il file .xrk così com'è. Guida: https://kartlabpro.com/guida/mychron/\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4\n\nSe hai un dubbio, nell'app c'è «Chiedi a Max», l'assistente che risponde a qualsiasi ora. Oppure scrivimi qui.",
  unipro:"Ciao {nome}, sono Salvatore di KartLab Pro. Grazie per esserti iscritto.\n\nI primi 14 giorni di Pro sono inclusi. Il modo migliore per usarli è caricare i giri della tua ultima uscita: vedi il giro teorico e in quale curva perdi tempo.\n\nCon l'UniPro: da Unipro Analyser esporti la sessione in CSV o Excel e la carichi in KartLab, da «Carica i giri».\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4\n\nSe hai un dubbio, nell'app c'è «Chiedi a Max», l'assistente che risponde a qualsiasi ora. Oppure scrivimi qui.",
  nessuno:"Ciao {nome}, sono Salvatore di KartLab Pro. Grazie per esserti iscritto.\n\nI primi 14 giorni di Pro sono inclusi. Anche senza cronometro c'è Academy: scegli la tua pista e vedi curva per curva dove frenano e dove riaprono il gas i piloti più veloci. Video: https://kartlabpro.com/video/reel/max-14-academy.mp4\nIntanto puoi tenere in ordine setup, gomme e ore motore.\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4\n\nSe hai un dubbio, nell'app c'è «Chiedi a Max», l'assistente che risponde a qualsiasi ora. Oppure scrivimi qui.",
  chiedi:"Ciao {nome}, sono Salvatore di KartLab Pro. Grazie per esserti iscritto.\n\nI primi 14 giorni di Pro sono inclusi. Il modo migliore per usarli è caricare i giri della tua ultima uscita: vedi il giro teorico e in quale curva perdi tempo.\n\nChe cronometro usi? Dimmelo e ti scrivo i passi in due righe. Le guide sono qui:\nAlfano: https://kartlabpro.com/guida/alfano/\nMyChron: https://kartlabpro.com/guida/mychron/\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4",
  promemoria:"Ciao {nome}, sono Salvatore di KartLab Pro. Com'è andata in pista?\n\nSe hai girato, carica i giri: l'app ti mostra quanto ti manca al tuo giro teorico e in quale curva.\n\nSe non sai da dove partire, scrivimi e lo guardiamo insieme.",
  app:"Ciao {nome}, ti riassumo cosa fa KartLab Pro. Per ogni funzione c'è un video di mezzo minuto.\n\n• In pista: prima del turno ti indica le pressioni con meteo e asfalto, al rientro segni come va il kart. https://kartlabpro.com/video/reel/max-02-sono-in-pista.mp4\n• Confronta giri: carichi il file del cronometro e vedi curva per curva dove perdi tempo, con il giro teorico. https://kartlabpro.com/video/reel/max-13-confronta-giri.mp4\n• Setup: salvi il setup di ogni turno e vedi cosa hai cambiato. https://kartlabpro.com/video/reel/max-05-setup.mp4\n• Gomme: pressioni a freddo e finestra a caldo. https://kartlabpro.com/video/reel/max-06-gomme.mp4\n• Manutenzione: ore motore, ricambi e costi della stagione. https://kartlabpro.com/video/reel/max-04-manutenzione.mp4\n• Academy: la tua pista curva per curva. https://kartlabpro.com/video/reel/max-14-academy.mp4\n\nTutte le funzioni: https://kartlabpro.com/funzioni/\nSe qualcosa non ti è chiaro, scrivimi qui.",
  andata:"Ciao {nome}, sono Salvatore di KartLab Pro. Come ti stai trovando?\n\nTi è stata utile l'analisi dei tuoi giri? C'è qualcosa che non è chiaro o che ti manca? Anche due righe mi aiutano a migliorare l'app.\n\nSe vuoi continuare, Pro costa 14,90 € al mese e disdici quando vuoi: https://kartlabpro.com/account/?paga=pro&dur=1",
  novita:"Ciao {nome}, sono Salvatore di KartLab Pro. Ecco le ultime novità.\n\n• Profilo in 5 passi: metti la tua città e l'app ti mostra le piste vicine\n• Pro a 14,90 € al mese, oppure 3, 6 o 12 mesi (con i 6 mesi ne paghi 5, con l'anno ne paghi 10): https://kartlabpro.com/prezzi/\n• Chiedi a Max: l'assistente nell'app risponde a qualsiasi ora (lo staff legge e interviene)\n• Academy: la tua pista curva per curva dai giri dei più veloci\n\nChiudi e riapri l'app per vederle. Se hai suggerimenti, scrivimi.",
  mission:"Ciao {nome}, sono Salvatore di KartLab Pro. Benvenuto.\n\nTi spiego in poche righe perché esiste KartLab Pro. Al box quasi tutti hanno un cronometro con il GPS, ma guardano solo il tempo sul giro. In quel file c'è molto di più: dove freni troppo presto, dove manchi la corda, quanto perdi in uscita.\n\nKartLab Pro legge quei dati e ti dice cosa cambiare al prossimo turno, in parole semplici. Insieme ci sono pressioni, setup e ore motore.\n\nLavoriamo con tre regole:\n• numeri onesti: il giro teorico è calcolato per tutti allo stesso modo\n• parole semplici: ti diciamo cosa cambiare, non solo cosa è successo\n• i dati sono tuoi: li scarichi o li cancelli quando vuoi\n\nI primi 14 giorni di Pro sono inclusi: carica i giri della tua ultima uscita e vedi dove perdi tempo.\n\nPer averla sul telefono come un'app: su Android tocca «Installa»; su iPhone, da Safari, Condividi → «Aggiungi alla schermata Home». Video: https://kartlabpro.com/video/reel/max-11-installa.mp4\n\nSe hai un'idea o un problema, scrivimi qui.\nSalvatore · KartLab Pro",
  team:"Ciao {nome}, sono Salvatore di KartLab Pro. Benvenuto nell'area Team.\n\nQui hai in un posto solo piloti e kart del team: setup, ore motore, gomme e la telemetria di ogni pilota, con il confronto dei giri per vedere chi perde tempo e in quale curva.\n\nSi parte così:\n1. Apri https://kartlabpro.com/team/ e crea il team\n2. Aggiungi i piloti con categoria, telaio e motore\n3. Per ogni pilota e per il meccanico crea il link d'invito e mandaglielo (vale 14 giorni, per una persona)\n\nVideo: https://kartlabpro.com/video/reel/dino-01-crea-il-team.mp4\nUn pilota alla volta: https://kartlabpro.com/video/reel/dino-02-un-pilota-alla-volta.mp4\n\nPer i piloti del team posso preparare un codice dedicato. Per qualsiasi cosa scrivimi qui.",
  checkout:"Ciao {nome}, sono Salvatore di KartLab Pro. Ho visto che hai aperto la pagina di pagamento.\n\nTi chiedo una cosa sola, mi serve per migliorare: cosa ti ha frenato? Il prezzo, un dubbio su cosa fa l'app, o solo il momento? Anche una parola mi basta.\n\nSe invece qualcosa nel pagamento non ha funzionato, dimmelo e lo sistemiamo insieme.",
  clic:"Ciao {nome}, sono Salvatore di KartLab Pro. Ti scrivo di persona: se stai pensando di continuare e hai un dubbio su cosa fa l'app o su quale livello prendere, chiedimelo pure qui.\n\nPro costa 14,90 € al mese e disdici quando vuoi: https://kartlabpro.com/account/?paga=pro&dur=1\nSe non sai quale fa per te, dimmi cosa usi di più e te lo dico io.\n\nSe prima vuoi vedere l'app sui tuoi giri, mandami il file della tua ultima uscita e lo guardiamo insieme.",
  fine:"Ciao {nome}, sono Salvatore di KartLab Pro. Tra pochi giorni finiscono i 14 giorni di Pro.\n\nI tuoi dati restano tutti. Telemetria, Confronta giri e tutto il resto continuano con Pro (14,90 € al mese). Disdici quando vuoi: https://kartlabpro.com/account/?paga=pro&dur=1\n\nCi sono anche 3, 6 o 12 mesi: https://kartlabpro.com/prezzi/\nSe hai dubbi sul livello giusto, chiedimi pure."
};
var WA_PASSI={alfano:"Con l'Alfano: in ADA spunti le sessioni e tocchi Condividi → KartLab (da iPhone: Salva su File e poi «Carica i giri»). Video: https://kartlabpro.com/guida/alfano/",mychron:"Col MyChron 6: in RaceStudio 3 sul telefono scarichi la sessione in Wi-Fi, tocchi Esporta e scegli KartLab. Video: https://kartlabpro.com/guida/mychron/",mychron5:"Col MyChron 5: da Race Studio 3 sul computer scarichi la sessione e carichi in KartLab il file .xrk così com'è, da «Carica i giri».",unipro:"Con l'UniPro: da Unipro Analyser esporti la sessione in CSV ed entra da «Carica i giri».",nessuno:"Senza cronometro intanto apri Academy (menu → Academy): scegli la tua pista e vedi curva per curva come la fanno i più veloci.",chiedi:"Che cronometro usi? Rispondimi e ti mando i passi in due righe."};
var WA_NOMI={auto:"Automatico (consigliato)",mychron5:"Benvenuto · MyChron 5",mission:"Benvenuto · la nostra missione",alfano:"Benvenuto · Alfano",mychron:"Benvenuto · MyChron",unipro:"Benvenuto · UniPro",nessuno:"Benvenuto · senza cronometro",chiedi:"Benvenuto · chiedi il cronometro",team:"Benvenuto · team manager",app:"Come funziona l'app",promemoria:"Non ha ancora caricato",andata:"Com'è andata",novita:"Novità",fine:"Fine prova",checkout:"Pagamento lasciato a metà",clic:"Ha cliccato la mail",libero:"Scrivo io"};
/* il messaggio giusto per ogni pilota: ha caricato → com'è andata; prova quasi finita → fine; iscritto da più di 3 giorni senza giri → promemoria; altrimenti benvenuto col suo cronometro */
var WA_NOV_DAL="2026-11-01"; /* data dell'ultimo messaggio «Novità»: chi l'ha avuto prima di oggi lo riceve di nuovo */
function waGia(u,k){ return (u.inviati||[]).some(function(x){ return x.tipo===k&&(k!=="novita"||x.creato>=WA_NOV_DAL); }); }
function waAuto(u){ var ult=(u.inviati||[]).reduce(function(a,i){ var t=new Date(i.creato).getTime(); return t>a?t:a; },0); if(ult&&Date.now()-ult<864e5) return "domani"; var k=waAuto0(u); if(k==="domani") return k; if(!waGia(u,k)) return k; if(k!=="fine"&&!waGia(u,"novita")) return "novita"; return "fatto"; }
function waAuto0(u){ /* 11/11/2026: ha aperto il pagamento negli ultimi 7 giorni e non ha pagato → gli chiediamo cosa l'ha frenato */ if(u.checkout&&!u.pagante&&!waGia(u,"checkout")) return "checkout"; /* 12/11/2026 (CONVERSIONE 4): ha cliccato pagamento o prezzi in una mail e non ha pagato */ if(u.clic&&!u.pagante&&!waGia(u,"clic")&&!waGia(u,"checkout")) return "clic"; if(u.manager&&!waGia(u,"team")) return "team"; var gg=(Date.now()-new Date(u.creato||Date.now()))/864e5;
  if(u.giri>0) return gg>=11?"fine":"andata";
  if(gg>=11) return "fine";
  if(!waGia(u,"app")&&["alfano","mychron","mychron5","unipro","nessuno","chiedi"].some(function(k){ return waGia(u,k); })) return "app";
  if(gg>=2) return "promemoria";
  if(!waGia(u,"mission")) return "mission";
  var m=u.inviati.filter(function(x){ return x.tipo==="mission"; })[0]; if(m&&Date.now()-new Date(m.creato)<20*36e5) return "domani";
  return cronoTipo(u.cronometro)||"chiedi"; }
/* Go-kart dei piloti: telai, motori e categorie usati (profilo dell'account e kart dei team), e quanti hanno caricato un setup.
   «Setup propri» = salvati dal pilota; «solo preset» = solo le schede ufficiali Birel/IPK caricate con un tocco. Nessun nome o email. */
var GKF="tutti", GKM="", GKMO="";
function gokartBox(m){
  m.innerHTML='<h1>Go-kart dei piloti</h1><p class="sub">Caricamento…</p>';
  db().rpc("admin_gokart").then(function(r){
    if(r.error){ m.innerHTML='<h1>Go-kart dei piloti</h1><div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var A=r.data||[];
    function disegna(){
      var L0=A.filter(function(x){ return GKF==="tutti"||x.fonte===GKF; });
      var mk=function(x){ return x.marca||"Marca non indicata"; }, mdl=function(x){ return x.modello||"Modello non indicato"; };
      var cnt=function(arr,f){ var C={}; arr.forEach(function(x){ var k=f(x); C[k]=(C[k]||0)+1; }); return Object.keys(C).sort(function(a,b){ return C[b]-C[a]||a.localeCompare(b); }).map(function(k){ return [k,C[k]]; }); };
      var MARCHE=cnt(L0,mk); if(GKM&&!MARCHE.some(function(x){ return x[0]===GKM; })){ GKM=""; GKMO=""; }
      var MODELLI=GKM?cnt(L0.filter(function(x){ return mk(x)===GKM; }),mdl):[]; if(GKMO&&!MODELLI.some(function(x){ return x[0]===GKMO; })) GKMO="";
      var L=L0.filter(function(x){ return (!GKM||mk(x)===GKM)&&(!GKMO||mdl(x)===GKMO); });
      var pc=function(a,b){ return b?Math.round(a*100/b)+"%":"–"; };
      var stato=function(x){ return x.setup_propri>0?"p":(x.setup_preset>0?"s":"n"); };
      var tot=L.length, nP=L.filter(function(x){ return stato(x)==="p"; }).length, nS=L.filter(function(x){ return stato(x)==="s"; }).length, nN=tot-nP-nS;
      var c=function(cl,t,n,sub){ return '<div class="c '+cl+'"><small>'+t+'</small><b>'+n+'</b><span>'+sub+'</span></div>'; };
      var gruppo=function(tit,chiave){ var G={};
        L.forEach(function(x){ var k=chiave(x)||"Non indicato"; var g=G[k]=G[k]||{k:k,n:0,p:0,s:0}; g.n++; if(stato(x)==="p") g.p++; else if(stato(x)==="s") g.s++; });
        var R=Object.keys(G).map(function(k){ return G[k]; }).sort(function(a,b){ return b.n-a.n||a.k.localeCompare(b.k); });
        return '<h2>'+tit+'</h2><div class="tw"><table><thead><tr><th>'+tit.replace(/^Per /,"")+'</th><th class="num">Go-kart</th><th class="num">Con setup propri</th><th class="num">Solo preset ufficiali</th><th class="num">Senza setup</th></tr></thead><tbody>'
          +R.map(function(g){ return '<tr><td>'+esc(g.k)+'</td><td class="num"><b>'+g.n+'</b></td><td class="num">'+g.p+' <small class="muted">'+pc(g.p,g.n)+'</small></td><td class="num">'+g.s+'</td><td class="num">'+(g.n-g.p-g.s)+'</td></tr>'; }).join("")+'</tbody></table></div>'; };
      var marca=function(x){ return x.marca; }, mod=function(x){ return [x.marca,x.modello].filter(Boolean).join(" · "); };
      /* marca del telaio con sotto i suoi modelli */
      var marcheModelli=function(){ var M={};
        L.forEach(function(x){ var k=x.marca||"Marca non indicata", mo=x.modello||"Modello non indicato"; var g=M[k]=M[k]||{k:k,n:0,p:0,s:0,m:{}}; var h=g.m[mo]=g.m[mo]||{k:mo,n:0,p:0,s:0};
          [g,h].forEach(function(o){ o.n++; if(stato(x)==="p") o.p++; else if(stato(x)==="s") o.s++; }); });
        var ord=function(a,b){ return b.n-a.n||a.k.localeCompare(b.k); }, riga=function(o,sub){ return '<tr'+(sub?'':' style="background:var(--soft,rgba(0,0,0,.03))"')+'><td'+(sub?' style="padding-left:28px"':'')+'>'+(sub?'<small class="muted">└</small> '+esc(o.k):'<b>'+esc(o.k)+'</b>')+'</td><td class="num">'+(sub?o.n:'<b>'+o.n+'</b>')+'</td><td class="num">'+o.p+' <small class="muted">'+pc(o.p,o.n)+'</small></td><td class="num">'+o.s+'</td><td class="num">'+(o.n-o.p-o.s)+'</td></tr>'; };
        return '<h2>'+(GKM?'Modelli '+esc(GKM):'Per marca e modello del telaio')+'</h2><div class="tw"><table><thead><tr><th>Marca · modello</th><th class="num">Go-kart</th><th class="num">Con setup propri</th><th class="num">Solo preset ufficiali</th><th class="num">Senza setup</th></tr></thead><tbody>'
          +Object.keys(M).map(function(k){ return M[k]; }).sort(ord).map(function(g){ return riga(g,false)+Object.keys(g.m).map(function(k){ return g.m[k]; }).sort(ord).map(function(h){ return riga(h,true); }).join(""); }).join("")+'</tbody></table></div>'; };
      var motoreFam=function(x){ var t=String(x.motore||""); if(!t) return ""; var m=t.match(/^(TM|IAME|Vortex|Rotax|Modena|Parilla|Briggs|Tillotson|Honda|Maxter|LKE)/i); return m?m[1].replace(/^tm$/i,"TM"):t.split(" ")[0]; };
      m.innerHTML='<h1>Go-kart dei piloti</h1><p class="sub">I kart che i piloti hanno messo nel profilo, più i kart dei team. «Setup propri» vuol dire che il pilota ha salvato almeno un suo setup; «solo preset» che ha caricato solo le schede ufficiali Birel o IPK. Nessun dato personale.</p>'
        +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">'+[["tutti","Tutti ("+A.length+")"],["account","Piloti ("+A.filter(function(x){return x.fonte==="account";}).length+")"],["team","Kart dei team ("+A.filter(function(x){return x.fonte==="team";}).length+")"]].map(function(x){ return '<button type="button" class="btn'+(GKF===x[0]?' p':' g')+'" data-gkf="'+x[0]+'">'+x[1]+'</button>'; }).join("")+'</div>'
        +'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px"><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Marca<select id="gkM" style="font:inherit;padding:8px 10px;border-radius:8px;min-width:220px"><option value="">Tutte le marche ('+L0.length+')</option>'+MARCHE.map(function(x){ return '<option value="'+esc(x[0])+'"'+(x[0]===GKM?" selected":"")+'>'+esc(x[0])+' ('+x[1]+')</option>'; }).join("")+'</select></label>'
        +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Modello<select id="gkMo" style="font:inherit;padding:8px 10px;border-radius:8px;min-width:220px"'+(GKM?'':' disabled')+'><option value="">'+(GKM?'Tutti i modelli ('+MODELLI.reduce(function(a,x){ return a+x[1]; },0)+')':'Scegli prima la marca')+'</option>'+MODELLI.map(function(x){ return '<option value="'+esc(x[0])+'"'+(x[0]===GKMO?" selected":"")+'>'+esc(x[0])+' ('+x[1]+')</option>'; }).join("")+'</select></label></div>'
        +'<div class="kpi">'+c("r","Go-kart",tot,GKMO?esc(GKM+" · "+GKMO):(GKM?esc(GKM):"con telaio o motore indicato"))+c("g","Con setup propri",nP,pc(nP,tot)+" del totale")+c("","Solo preset ufficiali",nS,pc(nS,tot))+c("","Senza setup",nN,pc(nN,tot))+'</div>'
        +marcheModelli()+gruppo("Per categoria",function(x){ var t=x.categoria||""; return t&&t===t.toLowerCase()&&t.length<=3?t.toUpperCase():t; })+gruppo("Per motore",motoreFam);
      m.querySelectorAll("[data-gkf]").forEach(function(b){ b.onclick=function(){ GKF=b.dataset.gkf; disegna(); }; });
      var sM=m.querySelector("#gkM"), sMo=m.querySelector("#gkMo");
      if(sM) sM.onchange=function(){ GKM=sM.value; GKMO=""; disegna(); };
      if(sMo) sMo.onchange=function(){ GKMO=sMo.value; disegna(); };
    }
    disegna();
  });
}
/* WhatsApp: due schede, «Iscritti» (messaggi a chi si è registrato) e «Team» (primo contatto ai team con il video). 7/11/2026 */
function waSez(m){ var S="iscritti"; try{ S=localStorage.getItem("box-wa-sez")||"iscritti"; }catch(e){}
  m.innerHTML='<div style="display:flex;gap:8px;margin-bottom:14px" role="tablist"><button type="button" class="btn'+(S==="iscritti"?" p":" g")+'" data-wasez="iscritti">👤 Iscritti</button><button type="button" class="btn'+(S==="team"?" p":" g")+'" data-wasez="team">🏁 Team</button></div><div id="waCorpo"></div>';
  m.querySelectorAll("[data-wasez]").forEach(function(b){ b.onclick=function(){ try{ localStorage.setItem("box-wa-sez",b.dataset.wasez); }catch(e){} waSez(m); }; });
  var c=m.querySelector("#waCorpo");
  if(S==="team"){ c.innerHTML='<h1>WhatsApp · Team</h1><p class="sub">Primo contatto con i team: il messaggio porta al video per i team (kartlabpro.com/video-team). Chi apre il link viene contato come «wa-team» nelle fonti.</p>'; contattiTeam(c); }
  else { c.innerHTML='<div class="vuoto" style="text-align:left;margin-bottom:14px">📧 Dal 7/11 il percorso parte da solo per email e notifica: benvenuto dopo 30 minuti, «come funziona» tra il giorno 2 e il 6, «com\'è andata» il giorno dopo il primo caricamento, benvenuto team ai nuovi manager, e i messaggi di fine prova. Massimo un messaggio ogni 20 ore a persona. Su WhatsApp rispondi solo a chi scrive per primo.</div><div id="waLista"></div>'; waBox(c.querySelector("#waLista")); } }
/* BOX-UI-01 (30/11/2026): letture e costruzione dei contatti di WhatsApp in comune tra la pagina e la scheda di Persone,
   così «Da scrivere» è lo stesso numero ovunque. Codice spostato, non cambiato. */
function waLeggi(){ return Promise.all([db().rpc("admin_contatti"), db().rpc("admin_lista_utenti").then(function(x){ return x; },function(){ return {data:[]}; }), db().rpc("admin_cronometri").then(function(x){ return x; },function(){ return {data:[]}; }), db().from("wa_inviati").select("id,user_id,tipo,creato").order("creato",{ascending:false}).limit(2000).then(function(x){ return x; },function(){ return {data:[]}; }), db().from("team_membri").select("user_id,ruolo,team:team_id(nome)").eq("ruolo","manager").then(function(x){ return x; },function(){ return {data:[]}; }), db().from("checkout_aperti").select("user_id,quando").gte("quando",new Date(Date.now()-7*864e5).toISOString()).then(function(x){ return x; },function(){ return {data:[]}; }), db().rpc("admin_mail_clic_7g").then(function(x){ return x; },function(){ return {data:[]}; })]); }
function waUtenti(R0){ var R=R0[0];
    var LU={}, CR={}, IV={}, TMN={}; ((R0[4]&&R0[4].data)||[]).forEach(function(x){ (TMN[x.user_id]=TMN[x.user_id]||[]).push((x.team&&x.team.nome)||"team"); }); ((R0[3]&&R0[3].data)||[]).forEach(function(x){ (IV[x.user_id]=IV[x.user_id]||[]).push(x); }); ((R0[1]&&R0[1].data)||[]).forEach(function(u){ LU[u.user_id]=u; }); ((R0[2]&&R0[2].data)||[]).forEach(function(c){ CR[c.user_id]=c; }); var CK={}; ((R0[5]&&R0[5].data)||[]).forEach(function(x){ if(!CK[x.user_id]||x.quando>CK[x.user_id]) CK[x.user_id]=x.quando; }); var CL={}; ((R0[6]&&R0[6].data)||[]).forEach(function(x){ CL[x.user_id]=x.quando; });
    var U=(R.data||[]).map(function(u){ var l=LU[u.user_id]||{}, c=CR[u.user_id]||{}; u.giri=+(c.giri!=null?c.giri:(l.giri||0)); u.creato=l.creato||null; u.cronometro=c.cronometro||""; u.admin=!!l.is_admin; u.inviati=IV[u.user_id]||[]; u.manager=TMN[u.user_id]||null; u.checkout=CK[u.user_id]||null; u.clic=CL[u.user_id]||null; u.pagante=/^(active|trialing|past_due)$/.test(l.stato_abb||""); return u; });
    return U.filter(function(u){ return !collaudo(u.email||(LU[u.user_id]||{}).email); }); }
/* «Da scrivere» con il messaggio scelto dal Box («Automatico», la vista predefinita della pagina): ha il cellulare e non è «tutto mandato» né «domani» */
function waDaScrivere(U){ return U.filter(function(u){ return u.telefono&&!/^(fatto|domani)$/.test(waAuto(u)); }).length; }
function waBox(m){
  waLeggi().then(function(R0){
    var R=R0[0];
    if(R.error){ m.innerHTML='<div class="vuoto">'+esc(errTxt(R.error))+'</div>'; return; }
    var U=waUtenti(R0);
    var F="dafare", T="", MOD="auto", Q="";
    var VISTA="azioni"; try{ VISTA=localStorage.getItem("box-wa-vista2")||"azioni"; }catch(e){}
    var BENV=["alfano","mychron","mychron5","unipro","nessuno","chiedi","team"];
    function dataInv(u,ks){ var x=u.inviati.filter(function(i){ return ks.indexOf(i.tipo)>=0; })[0]; return x?new Date(x.creato).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit"}):""; }
    function testoK(u,k){ var nome=String((u.nome||"").trim().split(/\s+/)[0]||"").toLowerCase().replace(/(^|['\-])(\S)/g,function(m,a,b){ return a+b.toUpperCase(); }), t=WA_TESTI[k]||""; if(k==="promemoria"){ var ps=WA_PASSI[cronoTipo(u.cronometro)||"chiedi"]; if(ps) t+="\n"+ps; } return t.replace(/\{nome\}/g,nome); }
    var COL=["1 · Missione","2 · Benvenuto","3 · Come funziona","4 · Promemoria / Com'è andata","5 · Fine prova"];
    function passi(u){ var gg=Math.floor((Date.now()-new Date(u.creato||Date.now()))/864e5);
      var mi=u.inviati.filter(function(i){ return i.tipo==="mission"; })[0], s1=!!mi, s2=!!dataInv(u,BENV);
      var m1=mi?(Date.now()-new Date(mi.creato))/36e5:0, vecchio=gg>=10;
      var kb=u.manager?"team":(cronoTipo(u.cronometro)||"chiedi"), k4=u.giri>0?"andata":"promemoria";
      var P=[
        {k:"mission",ks:["mission"],pronto:!vecchio,quando:"non serve più"},
        /* chi ha già caricato i giri dal cronometro non riceve il «come caricare» (benvenuto per cronometro): si passa al «come funziona» */
        {k:kb,ks:BENV,pronto:!vecchio&&s1&&m1>=20&&!(u.giri>0&&!u.manager),quando:vecchio?"non serve più":(u.giri>0&&!u.manager)?"non serve: ha già caricato i giri":s1?"dal giorno dopo la missione":"dopo la missione"},
        {k:"app",ks:["app"],pronto:!vecchio&&(s2||(u.giri>0&&!u.manager&&s1&&m1>=20)),quando:vecchio?"non serve più":"dopo il benvenuto"},
        {k:k4,ks:["promemoria","andata"],pronto:u.giri>0||gg>=2,quando:"dal giorno 3"},
        {k:"fine",ks:["fine"],pronto:gg>=10,quando:"dal giorno 11"}
      ].map(function(x){ x.inviato=dataInv(u,x.ks); x.gg=gg; return x; });
      /* al massimo un messaggio ogni 24 ore a persona: dopo un invio tutto si ferma fino al giorno dopo; altrimenti è pronto solo il primo della fila */
      var ult=u.inviati.reduce(function(a,i){ var t=new Date(i.creato).getTime(); return t>a?t:a; },0), stop=ult&&Date.now()-ult<864e5, primo=true;
      P.forEach(function(x){ if(x.inviato) return; if(stop){ x.pronto=false; x.blocco=new Date(ult+864e5); return; } if(x.pronto){ if(primo) primo=false; else { x.pronto=false; x.quando="dopo il precedente, il giorno dopo"; } } });
      return P; }
    function cella(u,x){
      if(x.inviato) return '<td><span class="pill ok">✓ inviato '+esc(x.inviato)+'</span></td>';
      if(x.blocco) return '<td><span class="muted" title="Un messaggio ogni 24 ore a persona">🔒 pausa fino al '+esc(x.blocco.toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit"})+' ore '+x.blocco.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}))+'</span></td>';
      if(!u.telefono) return '<td><span class="muted">senza numero</span></td>';
      var href="https://wa.me/"+String(u.telefono).replace(/\D/g,"")+"?text="+encodeURIComponent(testoK(u,x.k));
      return '<td style="white-space:nowrap"><a class="btn '+(x.pronto?'p':'g')+'" target="_blank" rel="noopener" data-wau="'+esc(u.user_id)+'" data-wak="'+esc(x.k)+'" href="'+esc(href)+'" title="'+esc(WA_NOMI[x.k]||x.k)+'">'+(x.pronto?'Invia ora':'Invia')+'</a> <button type="button" class="btn g" data-wasg="'+esc(u.user_id)+'" data-wak="'+esc(x.k)+'" title="Gliel\'ho già scritto da un\'altra parte">✓</button>'+(x.pronto?'':'<br><small class="muted">'+esc(x.quando)+'</small>')+'</td>'; }
    function riepilogo(){ var T=U.filter(function(u){ return u.telefono; }), C=COL.map(function(){ return {inv:0,ora:0,att:0}; }), piloti=0, msg=0;
      T.forEach(function(u){ var any=false; passi(u).forEach(function(x,i){ if(x.inviato) C[i].inv++; else if(x.pronto){ C[i].ora++; msg++; any=true; } else if(String(x.quando).indexOf("non serve")!==0) C[i].att++; }); if(any) piloti++; });
      var nuovi=U.filter(function(u){ return u.creato&&Date.now()-new Date(u.creato)<864e5; }).length;
      return '<div class="kpi" style="margin-bottom:12px">'
        +'<div class="c r"><small>Da mandare adesso</small><b>'+msg+'</b><span>messaggi a '+piloti+' piloti</span></div>'
        +'<div class="c"><small>Iscritti con il numero</small><b>'+T.length+'</b><span>su '+U.length+' · '+(U.length-T.length)+' senza numero</span></div>'
        +'<div class="c g"><small>Nuovi nelle ultime 24 ore</small><b>'+nuovi+'</b><span>parti dalla Missione</span></div></div>'
        +'<div class="tw" style="margin-bottom:12px"><table><thead><tr><th></th>'+COL.map(function(c){ return '<th>'+esc(c)+'</th>'; }).join("")+'</tr></thead><tbody>'
        +'<tr><td><span class="btn p" style="pointer-events:none;padding:4px 10px;min-height:0">Invia ora</span></td>'+C.map(function(c){ return '<td class="num"><b>'+c.ora+'</b></td>'; }).join("")+'</tr>'
        +'<tr><td><span class="pill ok">✓ inviato</span></td>'+C.map(function(c){ return '<td class="num">'+c.inv+'</td>'; }).join("")+'</tr>'
        +'<tr><td><span class="muted">in attesa</span></td>'+C.map(function(c){ return '<td class="num">'+c.att+'</td>'; }).join("")+'</tr></tbody></table></div>'; }
    function legenda(){ return '<details class="box" style="margin-bottom:14px"><summary><b>Come funziona</b></summary><div style="display:grid;gap:8px;margin-top:8px;font-size:.92rem">'
        +'<div><span class="btn p" style="pointer-events:none;padding:4px 10px;min-height:0">Invia ora</span> &nbsp;è il suo turno: tocca, si apre WhatsApp con il testo pronto, lo mandi e resta segnato</div>'
        +'<div><span class="pill ok">✓ inviato 01/11</span> &nbsp;già mandato, con la data</div>'
        +'<div><span class="btn g" style="pointer-events:none;padding:4px 10px;min-height:0">Invia</span> &nbsp;grigio: non è ancora il momento (sotto c\'è scritto quando); puoi mandarlo lo stesso</div>'
        +'<div><span class="btn g" style="pointer-events:none;padding:4px 10px;min-height:0">✓</span> &nbsp;segna come mandato se l\'hai scritto da un\'altra parte · <b>↶</b> nella vista elenco toglie l\'ultimo segnato</div>'
        +'<div><span class="muted">🔒 pausa fino al…</span> &nbsp;<b>massimo un messaggio ogni 24 ore a persona</b>: dopo un invio gli altri si sbloccano il giorno dopo, uno alla volta</div>'
        +'<div><span class="muted">non serve più</span> &nbsp;iscritto da più di 10 giorni: salta ai messaggi 4 e 5</div>'
        +'<div class="muted">Ordine: 1 Missione subito · 2 Benvenuto col suo cronometro dal giorno dopo (team manager: benvenuto team) · 3 Come funziona l\'app dopo il benvenuto · 4 dal giorno 3 «Non ha caricato», oppure «Com\'è andata» + FONDATORE se ha giri · 5 Fine prova con prezzi e FONDATORE dal giorno 11</div>'
        +'</div></details>'; }
    /* un riquadro per pilota: il prossimo messaggio da mandare già scritto; quelli inviati a tendina */
    function tabPercorso(L){
      var gg=function(d){ return new Date(d).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit"}); };
      return '<div class="wac">'+L.map(function(u){ var P=passi(u), dopo=P.filter(function(x){ return !x.inviato && String(x.quando).indexOf("non serve")!==0; })[0], h;
          var testa='<div class="wah"><div><b>'+esc(u.nome||"–")+'</b>'+(u.manager?' <span class="pill in">team manager</span>':'')+'<br><span class="muted">'+(u.cronometro?esc(cronoNome(u.cronometro)):'cronometro non detto')+' · '+(u.giri>0?'<b>'+u.giri+'</b> giri':'nessun giro')+(u.creato?' · iscritto il '+esc(gg(u.creato))+' (giorno '+(P[0].gg+1)+')':'')+'</span></div></div>';
          if(!u.telefono) h='<p class="muted" style="margin:8px 0 0">Senza numero.</p>';
          else if(!dopo) h='<p style="margin:8px 0 0"><span class="pill ok">tutti i messaggi mandati</span></p>';
          else if(dopo.blocco) h='<p class="muted" style="margin:8px 0 0">Prossimo: <b>'+esc(WA_NOMI[dopo.k]||dopo.k)+'</b> · 🔒 pausa fino al '+esc(gg(dopo.blocco)+' ore '+dopo.blocco.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}))+'</p>';
          else { var t=testoK(u,dopo.k), href="https://wa.me/"+String(u.telefono).replace(/\D/g,"")+"?text="+encodeURIComponent(t);
            h='<div class="wam"><small class="muted">'+(dopo.pronto?'Da mandare ora':'Prossimo ('+esc(dopo.quando)+')')+' · <b>'+esc(WA_NOMI[dopo.k]||dopo.k)+'</b></small><div class="wat">'+esc(t)+'</div>'
              +'<div class="az" style="margin-top:8px"><a class="btn p" target="_blank" rel="noopener" data-wau="'+esc(u.user_id)+'" data-wak="'+esc(dopo.k)+'" href="'+esc(href)+'">'+(dopo.pronto?'Invia ora':'Invia')+'</a> <button type="button" class="btn g" data-wasg="'+esc(u.user_id)+'" data-wak="'+esc(dopo.k)+'" title="Gliel\'ho già scritto da un\'altra parte">✓ Già mandato</button></div></div>'; }
          var inv=u.inviati;
          return '<div class="box wab">'+testa+h+(inv.length?'<details class="wai"><summary>Inviati ('+inv.length+')</summary>'+inv.map(function(x){ return '<div>'+esc(WA_NOMI[x.tipo]||x.tipo)+' · '+esc(gg(x.creato))+'</div>'; }).join("")+'<button type="button" class="btn g" data-waann="'+inv[0].id+'" style="margin-top:6px" title="Togli l\'ultimo: non l\'ho mandato">↶ Togli l\'ultimo</button></details>':'');
          }).map(function(x){ return x+'</div>'; }).join("")+'</div>'; }
    /* 12/11/2026 (Salvo): blocchi per azione del pilota. Ogni pilota sta nel blocco del messaggio che gli serve adesso (scelto come «Automatico») */
    var BLOCCHI=[
      {id:"checkout",t:"Pagamento lasciato a metà",d:"Ha aperto la pagina di pagamento negli ultimi 7 giorni e non ha pagato. Gli chiediamo cosa l'ha frenato.",ks:["checkout"],c:"#E1251B"},
      {id:"clic",t:"Ha cliccato la mail",d:"Negli ultimi 7 giorni ha toccato pagamento o prezzi in una nostra mail e non ha pagato.",ks:["clic"],c:"#E1251B"},
      {id:"fine",t:"Fine prova",d:"Dal giorno 11 della prova: il prezzo del Pro e il link per abbonarsi.",ks:["fine"],c:"#C7861B"},
      {id:"andata",t:"Com'è andata",d:"Ha caricato i giri durante la prova: gli chiediamo com'è andata e cosa manca.",ks:["andata"],c:"#1F8A5B"},
      {id:"promemoria",t:"Non ha ancora caricato",d:"Iscritto da almeno 2 giorni, nessun giro: i passi per il suo cronometro.",ks:["promemoria"],c:"#2F7FE0"},
      {id:"team",t:"Team manager",d:"Ha creato un team: il benvenuto per i team.",ks:["team"],c:"#8A63D2"},
      {id:"nuovi",t:"Nuovi iscritti",d:"Prima la nostra missione, dal giorno dopo il benvenuto con il suo cronometro.",ks:["mission","alfano","mychron","mychron5","unipro","nessuno","chiedi"],c:"#2F7FE0"},
      {id:"app",t:"Come funziona l'app",d:"Ha avuto il benvenuto: il riassunto delle funzioni con i video.",ks:["app"],c:"#2F7FE0"},
      {id:"novita",t:"Novità",d:"Ha già avuto il messaggio del suo momento: le ultime novità.",ks:["novita"],c:"#6b7280"}];
    function tabAzioni(){
      var q=Q.trim()?norm(Q).trim().split(/\s+/):null, gg=function(d){ return new Date(d).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit"}); };
      var V=U.filter(function(u){ if(!q) return true; var h=norm([u.nome,u.email,u.telefono].join(" ")); return q.every(function(w){ return h.indexOf(w)>=0; }); });
      var con=V.filter(function(u){ return u.telefono; }), G={}, pausa=[], fatti=[];
      con.forEach(function(u){ var k=waAuto(u); if(k==="domani") pausa.push(u); else if(k==="fatto") fatti.push(u); else (G[k]=G[k]||[]).push(u); });
      var tot=BLOCCHI.reduce(function(a,b){ return a+b.ks.reduce(function(x,k){ return x+(G[k]||[]).length; },0); },0);
      var riga=function(u,k){ var t=testoK(u,k), href="https://wa.me/"+String(u.telefono).replace(/\D/g,"")+"?text="+encodeURIComponent(t);
        var info=[u.cronometro?cronoNome(u.cronometro):"cronometro non detto", u.giri>0?u.giri+" giri":"nessun giro", u.creato?"iscritto il "+gg(u.creato):""].filter(Boolean).join(" · ");
        var perche=k==="checkout"&&u.checkout?"ha aperto il pagamento il "+gg(u.checkout):k==="clic"&&u.clic?"ha cliccato il "+gg(u.clic):"";
        return '<div class="wabl-r"><div class="wabl-n"><b>'+esc(u.nome||"–")+'</b>'+(u.manager?' <span class="pill in">team manager</span>':'')+'<br><span class="muted">'+esc(info)+(perche?' · <b>'+esc(perche)+'</b>':'')+'</span>'
          +(u.inviati.length?'<br><span class="muted">Già scritto: '+u.inviati.slice(0,3).map(function(x){ return esc(WA_NOMI[x.tipo]||x.tipo)+' '+esc(gg(x.creato)); }).join(", ")+'</span>':'')+'</div>'
          +'<div class="wabl-a"><a class="btn p" target="_blank" rel="noopener" data-wau="'+esc(u.user_id)+'" data-wak="'+esc(k)+'" href="'+esc(href)+'">Invia</a> <button type="button" class="btn g" data-wasg="'+esc(u.user_id)+'" data-wak="'+esc(k)+'" title="Gliel\'ho già scritto da un\'altra parte">✓</button></div>'
          +'<details class="wabl-t"><summary>Leggi il messaggio · '+esc(WA_NOMI[k]||k)+'</summary><div class="wat">'+esc(t)+'</div></details></div>'; };
      var h='<p class="sub" style="margin:0 0 12px"><b>'+tot+'</b> messaggi da mandare. Ogni pilota sta nel blocco di quello che ha fatto (o non fatto) nell\'app; dall\'alto i più urgenti. Al massimo un messaggio ogni 24 ore a persona.</p>';
      BLOCCHI.forEach(function(b){ var L=[]; b.ks.forEach(function(k){ (G[k]||[]).forEach(function(u){ L.push([u,k]); }); }); if(!L.length) return;
        h+='<section class="box wabl" style="border-left:5px solid '+b.c+'"><h2 style="margin:0">'+esc(b.t)+' <span class="pill" style="background:'+b.c+';color:#fff">'+L.length+'</span></h2><p class="muted" style="margin:4px 0 10px">'+esc(b.d)+'</p>'+L.map(function(x){ return riga(x[0],x[1]); }).join("")+'</section>'; });
      if(!tot) h+='<div class="box"><p style="margin:0">Niente da mandare adesso. 👍</p></div>';
      var elenco=function(L){ return L.map(function(u){ return esc(u.nome||"–"); }).join(", "); };
      if(pausa.length) h+='<details class="box wabl"><summary><b>In pausa 24 ore ('+pausa.length+')</b> · hanno appena ricevuto un messaggio</summary><p class="muted" style="margin:8px 0 0">'+elenco(pausa)+'</p></details>';
      if(fatti.length) h+='<details class="box wabl"><summary><b>Tutto mandato ('+fatti.length+')</b></summary><p class="muted" style="margin:8px 0 0">'+elenco(fatti)+'</p></details>';
      var senza=V.length-con.length; if(senza) h+='<p class="muted">'+(senza===1?'1 iscritto non ha':senza+' iscritti non hanno')+' lasciato il numero: l\'app glielo chiede a ogni apertura.</p>';
      return h; }
    var norm=function(x){ return String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); };
    try{ T=localStorage.getItem("box-wa-testo")||""; MOD=localStorage.getItem("box-wa-mod")||"auto"; }catch(e){}
    if(!WA_NOMI[MOD]) MOD="auto";
    function lista(){ if(Q.trim()){ var q=norm(Q).trim().split(/\s+/); return U.filter(function(u){ var h=norm([u.nome,u.email,u.telefono].join(" ")); return q.every(function(w){ return h.indexOf(w)>=0; }); }); }
      return U.filter(function(u){ return F==="tutti"||(F==="beta"&&u.beta)||(F==="manager"&&u.manager)||(F==="senza"&&!u.telefono)||(F==="nogiri"&&!u.giri)||(F==="giri"&&u.giri>0)||(F==="mai"&&!u.inviati.length)||(F==="scritti"&&u.inviati.length>0)||(F==="dafare"&&u.telefono&&!/^(fatto|domani)$/.test(chiave(u))); }); }
    function chiave(u){ return MOD==="auto"?waAuto(u):MOD; }
    function testo(u){ var nome=String((u.nome||"").trim().split(/\s+/)[0]||"").toLowerCase().replace(/(^|['\-])(\S)/g,function(m,a,b){ return a+b.toUpperCase(); }), k=chiave(u), t=k==="libero"?T:(WA_TESTI[k]||""); if(k==="promemoria"){ var ps=WA_PASSI[cronoTipo(u.cronometro)||"chiedi"]; if(ps) t+="\n"+ps; } return t.replace(/\{nome\}/g,nome); }
    function wa(u){ var n=String(u.telefono||"").replace(/\D/g,""), t=testo(u); return "https://wa.me/"+n+(t?"?text="+encodeURIComponent(t):""); }
    function disegna(){
      var L=lista(), con=U.filter(function(u){return u.telefono;}).length;
      m.innerHTML='<h1>WhatsApp</h1><p class="sub">'+con+' utenti su '+U.length+' hanno lasciato il cellulare. A chi non l\'ha ancora messo l\'app lo chiede a ogni apertura. Accanto a ogni pilota vedi il cronometro che ha indicato e se ha già caricato giri: con «Automatico» il messaggio giusto lo sceglie il Box.</p>'
        +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button type="button" class="btn'+(VISTA==="azioni"?' p':' g')+'" data-wav="azioni">Per azione del pilota</button><button type="button" class="btn'+(VISTA==="percorso"?' p':' g')+'" data-wav="percorso">I 5 messaggi (percorso)</button><button type="button" class="btn'+(VISTA==="elenco"?' p':' g')+'" data-wav="elenco">Elenco con messaggio a scelta</button></div>'
        +(VISTA==="azioni"?'<input type="search" id="waQ" value="'+esc(Q)+'" placeholder="🔍 Cerca per nome, email o numero" style="width:100%;font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--linea,#ccc);margin-bottom:12px" aria-label="Cerca un pilota">'+tabAzioni():'')
        +(VISTA==="percorso"?riepilogo()+legenda():'')
        +(VISTA!=="elenco"?'':'<div class="box" style="margin-bottom:14px"><b>Messaggio</b><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+Object.keys(WA_NOMI).map(function(k){ return '<button type="button" class="btn'+(MOD===k?' p':' g')+'" data-wam="'+k+'">'+esc(WA_NOMI[k])+'</button>'; }).join("")+'</div>'
        +(MOD==="libero"?'<textarea id="waT" rows="4" style="width:100%;margin-top:10px;font:inherit;padding:10px;border-radius:10px" placeholder="Ciao {nome}! …">'+esc(T)+'</textarea><p class="muted" style="margin:6px 0 0">Scrivi {nome} e al posto suo va il nome di ogni pilota.</p>'
          :MOD==="auto"?'<p class="muted" style="margin:10px 0 0">Ha caricato giri → «Com\'è andata». Prova quasi finita (dal giorno 11) → «Fine prova». Iscritto da 2 giorni senza giri → «Non ha ancora caricato». Team manager → prima il «Benvenuto · team manager». Nuovo iscritto → prima «La nostra missione», dal giorno dopo il benvenuto con i passi del suo cronometro (se non l\'ha detto, gli chiede quale usa). Se quel messaggio l\'ha già avuto, passa a «Novità»; se ha avuto anche quello, «tutto mandato». Ogni «Scrivi» resta segnato in «Già scritto» con la data. Tocca «Scrivi»: si apre WhatsApp con il messaggio già pronto, lo rileggi e lo mandi tu.</p>'
          :'<p style="margin:10px 0 0;white-space:pre-line;font-size:.92rem">'+esc(WA_TESTI[MOD]||"")+'</p>')+'</div>')
        +(VISTA==="azioni"?'':'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">'+[["dafare","Da scrivere ("+U.filter(function(u){ return u.telefono&&!/^(fatto|domani)$/.test(chiave(u)); }).length+")"],["mai","Mai scritto ("+U.filter(function(u){ return !u.inviati.length; }).length+")"],["scritti","Già scritto ("+U.filter(function(u){ return u.inviati.length; }).length+")"],["tutti","Tutti"],["nogiri","Senza giri"],["giri","Con giri"],["beta","Solo beta tester"],["manager","Team manager ("+U.filter(function(u){ return u.manager; }).length+")"],["senza","Senza numero"]].map(function(x){ return '<button type="button" class="btn'+(F===x[0]?' p':' g')+'" data-waf="'+x[0]+'">'+x[1]+'</button>'; }).join("")
        +'<input type="search" id="waQ" value="'+esc(Q)+'" placeholder="🔍 Cerca per nome, email o numero" style="flex:1;min-width:220px;font:inherit;padding:9px 12px;border-radius:10px;border:1px solid var(--linea,#ccc)" aria-label="Cerca un pilota">'
        +'<button type="button" class="btn g" id="waCopia">Copia i numeri ('+L.filter(function(u){return u.telefono;}).length+')</button></div>'
        )+(VISTA==="azioni"?'':VISTA==="percorso"?tabPercorso(L):('<div class="tw"><table><thead><tr><th>Pilota</th><th>Cellulare</th><th>Cronometro</th><th>Giri caricati</th><th>Già scritto</th><th>Messaggio</th><th></th></tr></thead><tbody>'
        +L.map(function(u){ var k=chiave(u); return '<tr><td><b>'+esc(u.nome||"–")+'</b>'+(u.beta?' <span class="pill ok">beta</span>':'')+(u.admin?' <span class="pill in">admin</span>':'')+(u.manager?' <span class="pill in" title="Team manager di '+esc(u.manager.join(", "))+'">team manager</span>':'')+'<br><span class="muted">'+esc(u.email||"")+'</span></td><td>'+(u.telefono?esc(u.telefono):'<span class="muted">non ancora</span>')+'</td>'
          +'<td>'+(u.cronometro?esc(cronoNome(u.cronometro)):'<span class="muted">non detto</span>')+'</td><td>'+(u.giri>0?'<b>sì</b> · '+u.giri:'<span class="muted">no</span>')+'</td><td>'+(u.inviati.length?u.inviati.slice(0,3).map(function(x){ return esc(WA_NOMI[x.tipo]||x.tipo)+' · '+esc(new Date(x.creato).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit"})); }).join("<br>")+' <button type="button" class="btn g" data-waann="'+u.inviati[0].id+'" title="Togli l\'ultimo: non l\'ho mandato">↶</button>':'<span class="muted">mai</span>')+'</td><td>'+(k==="fatto"?'<span class="pill ok">tutto mandato</span>':k==="domani"?'<span class="pill in" title="Al massimo un messaggio ogni 24 ore a persona">pausa 24 ore</span>':esc(k==="libero"?"Scrivo io":(WA_NOMI[k]||k)))+'</td>'
          +'<td style="white-space:nowrap">'+(u.telefono&&k!=="fatto"&&k!=="domani"?'<a class="btn p" target="_blank" rel="noopener" data-wau="'+esc(u.user_id)+'" data-wak="'+esc(k)+'" href="'+esc(wa(u))+'">Scrivi</a> <button type="button" class="btn g" data-wasg="'+esc(u.user_id)+'" data-wak="'+esc(k)+'" title="Gliel\'ho già scritto da un\'altra parte">✓</button>':'')+'</td></tr>'; }).join("")
        +'</tbody></table></div>'))+'<p class="muted" style="margin-top:10px">Scrivi solo a chi ti ha lasciato il numero; se non risponde, al massimo un secondo messaggio. Per un messaggio a molti insieme: copia i numeri e crea una lista broadcast su WhatsApp (arriva solo a chi ha salvato il tuo numero). Per promozioni serve il consenso del pilota.</p>';
      var ta=$("#waT"); if(ta) ta.oninput=function(){ T=ta.value; try{ localStorage.setItem("box-wa-testo",T); }catch(e){} m.querySelectorAll('a[href^="https://wa.me/"]').forEach(function(a,i){ var u=lista().filter(function(x){return x.telefono;})[i]; if(u) a.href=wa(u); }); };
      m.querySelectorAll("[data-waf]").forEach(function(b){ b.onclick=function(){ F=b.dataset.waf; disegna(); }; });
      m.querySelectorAll("[data-wav]").forEach(function(b){ b.onclick=function(){ VISTA=b.dataset.wav; try{ localStorage.setItem("box-wa-vista2",VISTA); }catch(e){} disegna(); }; });
      var wq=$("#waQ"); if(wq) wq.oninput=function(){ Q=wq.value; disegna(); var n=$("#waQ"); if(n){ n.focus(); try{ n.setSelectionRange(Q.length,Q.length); }catch(e){} } };
      m.querySelectorAll("[data-wam]").forEach(function(b){ b.onclick=function(){ MOD=b.dataset.wam; try{ localStorage.setItem("box-wa-mod",MOD); }catch(e){} disegna(); }; });
      /* segno chi ho già contattato: al tocco di «Scrivi» (o ✓ se l'ho fatto da un'altra parte); ↶ toglie l'ultimo */
      var segna=function(uid,k){ var u=U.filter(function(x){ return x.user_id===uid; })[0]; if(!u) return; db().from("wa_inviati").insert({user_id:uid,tipo:k}).select("id,user_id,tipo,creato").single().then(function(r){ if(r.error){ toast(errTxt(r.error)); return; } u.inviati.unshift(r.data); setTimeout(disegna,600); }); };
      m.querySelectorAll("[data-wau]").forEach(function(a){ a.addEventListener("click",function(){ segna(a.dataset.wau,a.dataset.wak); }); });
      m.querySelectorAll("[data-wasg]").forEach(function(b){ b.onclick=function(){ segna(b.dataset.wasg,b.dataset.wak); }; });
      m.querySelectorAll("[data-waann]").forEach(function(b){ b.onclick=function(){ var id=+b.dataset.waann; db().from("wa_inviati").delete().eq("id",id).then(function(r){ if(r.error){ toast(errTxt(r.error)); return; } U.forEach(function(u){ u.inviati=u.inviati.filter(function(x){ return x.id!==id; }); }); disegna(); }); }; });
      var c=$("#waCopia"); if(c) c.onclick=function(){ var t=lista().filter(function(u){return u.telefono;}).map(function(u){return u.telefono;}).join("\n"); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ c.textContent="Copiati ✓"; },function(){ c.textContent="Non riesco a copiare"; }); };
    }
    disegna();
  });
}
/* RENTAL-LANCIO: a quale prodotto va una comunicazione */
window.KBOX_NEWS=function(m){ newsBox(m); }; /* per le prove (RL·9) */
function prodPill(p){ return p==="rental"?'<span class="pill wa">Rental</span>':p==="pro"?'<span class="pill in">Pro</span>':'<span class="pill">tutti</span>'; }
function newsBox(m){
  Promise.all([db().from("news").select("*").order("pubblicata_il",{ascending:false}).limit(60), db().from("push_iscrizioni").select("user_id",{count:"exact",head:true}), db().from("notifiche_pref").select("user_id",{count:"exact",head:true}).eq("email",true)]).then(function(R){
    if(R[0].error){ m.innerHTML='<div class="vuoto">'+esc(errTxt(R[0].error))+'</div>'; return; }
    var L=R[0].data||[], nPush=R[1].count, nMail=R[2].count;
    m.innerHTML='<h1>News e notifiche</h1><p class="sub">Quello che pubblichi qui compare nella campanella dell\'app di tutti i piloti e, se lo scegli, arriva come notifica sul telefono e per email. Le nuove gare che approvi partono da sole, raggruppate, entro 10 minuti. Le piste nuove restano in bozza (non si vedono nell\'app) finché non premi «Manda».</p>'
      +'<div class="kpi" style="margin-bottom:14px"><div class="c v"><small>Telefoni con le notifiche</small><b>'+(nPush==null?"–":nPush)+'</b><span>hanno toccato "Attiva" nella campanella</span></div><div class="c v"><small>Iscritti alle email</small><b>'+(nMail==null?"–":nMail)+'</b><span>hanno scelto di riceverle</span></div></div>'
      +'<form class="box" id="nForm" novalidate style="display:grid;gap:10px;margin-bottom:16px"><b>Nuova news</b>'
      +'<div style="display:flex;gap:10px;flex-wrap:wrap"><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted);flex:1 1 180px">Tipo<select id="nTipo" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"><option value="notizia">Notizia</option><option value="app">Novità dell\'app</option></select></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted);flex:1 1 180px">Per<select id="nProd" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"><option value="tutti">Tutti i piloti</option><option value="pro">Solo KartLab Pro</option><option value="rental">Solo KartLab Rental</option></select></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted);flex:3 1 300px">Titolo (max 80 caratteri)<input id="nTit" maxlength="80" placeholder="es. Ora puoi caricare i file MyChron" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"></label></div>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Testo<textarea id="nTxt" rows="4" maxlength="1200" placeholder="Due o tre frasi. Nella notifica sul telefono si vedono le prime 180 lettere." style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem;font-family:inherit"></textarea></label>'
      +'<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Link (facoltativo)<input id="nLink" placeholder="/app/ oppure https://…" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"></label>'
      +'<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="nPush" checked> Notifica sul telefono</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="nMail"> Email agli iscritti</label></div>'
      +'<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn p" type="submit">Pubblica e invia</button><button class="btn" type="button" id="nProva">Prova sul mio telefono</button><button class="btn" type="button" id="nProvaIscr">Prova avviso nuovo iscritto</button><span id="nMsg" role="status" style="font-size:.9rem"></span></div></form>'
      +'<div id="nProdKpi" class="kpi" style="margin-bottom:14px" hidden></div><div class="tw"><table><thead><tr><th>Quando</th><th>Tipo</th><th>Per</th><th>News</th><th>Invio</th><th></th></tr></thead><tbody>'
      +(L.length?L.map(function(n){ return '<tr><td class="nw">'+dt(n.pubblicata_il,true)+'</td><td>'+esc(TIPI_N[n.tipo]||n.tipo)+'</td><td>'+prodPill(n.prodotto)+'</td><td><b>'+esc(n.titolo)+'</b>'+(n.testo?'<br><span class="muted">'+esc(String(n.testo).slice(0,140))+'</span>':'')+'</td><td>'+esitoTxt(n)+'</td><td class="nw">'+(n.stato_invio==="bozza"?'<button class="btn p" type="button" data-nmanda="'+n.id+'">Manda</button> ':'')+'<button class="btn g" type="button" data-ndel="'+n.id+'">Togli</button></td></tr>'; }).join(""):'<tr><td colspan="6" class="muted">Ancora nessuna news.</td></tr>')
      +'</tbody></table></div>';
    var msg=$("#nMsg");
    sicura(function(){ return db().rpc("admin_comunicazione_prodotti"); }).then(function(r){ var d=r&&!r.error&&r.data, el=$("#nProdKpi"); if(!d||!el) return;
      el.innerHTML=[["pro","KartLab Pro"],["rental","KartLab Rental"]].map(function(x){ var v=d[x[0]]||{}; return '<div class="c v"><small>'+x[1]+'</small><b>'+(v.account==null?"–":v.account)+'</b><span>account · 📱 '+(v.telefoni||0)+' con le notifiche · ✉️ '+(v.email||0)+' iscritti alle email</span></div>'; }).join(""); el.hidden=false; });
    $("#nForm").onsubmit=function(e){ e.preventDefault(); var tit=($("#nTit").value||"").trim(), txt=($("#nTxt").value||"").trim(), link=($("#nLink").value||"").trim();
      if(!tit){ msg.textContent="Scrivi almeno il titolo."; return; }
      if(link&&!/^(\/|https:\/\/)/.test(link)){ msg.textContent="Il link deve iniziare con / oppure https://"; return; }
      var b=e.submitter||$("#nForm button[type=submit]"); b.disabled=true; msg.textContent="Pubblico…";
      var riga={tipo:$("#nTipo").value,titolo:tit,testo:txt||null,link:link||"/app/",push:$("#nPush").checked,email:$("#nMail").checked,in_app:true,creato_da:window.KADMIN_ID||null}, pd=$("#nProd").value;
      if(pd&&pd!=="tutti"){ riga.prodotto=pd; if(!link) riga.link=pd==="rental"?"https://rental.kartlabpro.com/rental/":"/app/"; }   /* RENTAL-LANCIO: la news va solo agli account di quel prodotto */
      db().from("news").insert(riga).then(function(r){
        if(r.error){ b.disabled=false; msg.textContent=errTxt(r.error); return; }
        msg.textContent="Pubblicata. Invio le notifiche…";
        invocaNews({azione:"invia"}).then(function(x){ b.disabled=false;
          if(x.err){ toast("Pubblicata nell'app. Le notifiche partono entro 10 minuti ("+x.err+")",true); vai("news"); return; }
          var e2=x.ok.esiti?Object.values(x.ok.esiti)[0]||{}:{}; toast("Pubblicata · 📱 "+(e2.push_ok||0)+" telefoni"+(e2.email_nota?" · email non configurate":(e2.email_ok?" · ✉️ "+e2.email_ok:""))); vai("news"); }); }); };
    $("#nProva").onclick=function(){ var b=this; b.disabled=true; msg.textContent="Mando una prova ai telefoni del tuo account…";
      invocaNews({azione:"prova"}).then(function(x){ b.disabled=false;
        if(x.err){ msg.textContent=x.err; return; }
        var e2=x.ok.esiti?Object.values(x.ok.esiti)[0]||{}:{};
        msg.textContent=x.ok.telefoni?("Mandata a "+(e2.push_ok||0)+" su "+x.ok.telefoni+" telefoni tuoi."+(e2.push_ko?" Non arrivata: "+e2.push_ko+".":"")):"Sul tuo account non ci sono telefoni con le notifiche: apri l'app dal telefono, tocca la campanella e poi Attiva."; }); };
    $("#nProvaIscr").onclick=function(){ var b=this; b.disabled=true; msg.textContent="Mando ai telefoni degli admin l'avviso di nuovo iscritto, con i dati del tuo account come esempio…";
      sb.auth.getUser().then(function(u){ var id=window.KADMIN_ID||(u&&u.data&&u.data.user&&u.data.user.id); if(!id){ b.disabled=false; msg.textContent="Accesso scaduto: esci e rientra nel Box."; return; }
        invocaNews({azione:"nuovo_iscritto",user_id:id}).then(function(x){ b.disabled=false;
          if(x.err){ msg.textContent=x.err; return; }
          msg.textContent=(x.ok.ok?"Avviso mandato a "+x.ok.ok+" telefoni admin.":"Nessun telefono admin con le notifiche attive: apri l'app dal telefono, tocca la campanella e poi Attiva.")+(x.ok.ko?" Non arrivato: "+x.ok.ko+".":""); }); }); };
    /* 10/11/2026 (Salvo): una pista nuova crea solo una bozza (non si vede nell'app, niente push né email). Parte quando premi Manda, due tocchi come Togli */
    m.querySelectorAll("[data-nmanda]").forEach(function(b){ b.onclick=function(){ if(b.dataset.ok!=="1"){ b.dataset.ok="1"; b.textContent="Confermi l'invio?"; return; }
      db().from("news").update({stato_invio:"da_inviare",in_app:true,pubblicata_il:new Date().toISOString()}).eq("id",b.dataset.nmanda).eq("stato_invio","bozza").then(function(r){ if(r.error){ toast(errTxt(r.error),true); return; } toast("In coda: parte entro 10 minuti"); newsBox(m); }); }; });
    m.querySelectorAll("[data-ndel]").forEach(function(b){ b.onclick=function(){ if(b.dataset.ok!=="1"){ b.dataset.ok="1"; b.textContent="Sicuro?"; return; }
      db().from("news").delete().eq("id",b.dataset.ndel).then(function(r){ if(r.error){ toast(errTxt(r.error),true); return; } toast("News tolta dall'app"); vai("news"); }); }; });
  }); }
/* ---------------- utenti e sistema ---------------- */
var UST={q:"",f:""}, PRS=null;
/* BOX-APP-01: un utente unico, con l'app che usa accanto al nome (stesse regole di admin_prodotti) */
function appPill(id){ if(!PRS) return ""; var p=PRS.pro[id], r=PRS.rental[id]; return p&&r?' <span class="pill">Pro e Rental</span>':p?' <span class="pill">Pro</span>':r?' <span class="pill">Rental</span>':""; } /* RENTAL-LANCIO: chi usa KartLab Pro e chi KartLab Rental (karting.admin_utenti_prodotto) */
function utenti(m){
  Promise.all([db().rpc("admin_lista_utenti"), db().from("beta").select("user_id,livello,scade_il"), db().rpc("admin_ruoli").then(function(x){ return x; },function(){ return {data:{}}; }), db().rpc("admin_contatti").then(function(x){ return x; },function(){ return {data:[]}; }), db().rpc("admin_cronometri").then(function(x){ return x; },function(){ return {data:[]}; })]).then(function(RR){ var r=RR[0], BT={}, RU=(RR[2]&&RR[2].data)||{}, TEL={}; ((RR[3]&&RR[3].data)||[]).forEach(function(c){ if(c.telefono) TEL[c.user_id]=c.telefono; });
    ((RR[1]&&RR[1].data)||[]).forEach(function(b){ if(new Date(b.scade_il)>new Date()) BT[b.user_id]=b; });
    if(r.error){ m.innerHTML='<div class="vuoto">'+esc(errTxt(r.error))+'</div>'; return; }
    var U=r.data||[], me=(window.KADMIN_ID||"");
    var stato=function(u){ return u.sospeso_fino?'<span class="pill ko">sospeso</span>':!u.confermato?'<span class="pill wa">da confermare</span>':'<span class="pill ok">attivo</span>'; };
    var abb=function(u){ var bt=BT[u.user_id||u.id]; if(!u.piano&&bt) return '<span class="pill ok">'+esc(["","Base","Base","Racing","Pro"][bt.livello]||"")+' · beta</span>'; return u.piano?'<span class="pill '+(/active|trialing/.test(u.stato_abb||"")?"ok":"wa")+'">'+esc(u.piano)+(u.stato_abb&&!/active/.test(u.stato_abb)?" · "+esc(u.stato_abb):"")+'</span>':'<span class="muted">Free</span>'; };
    var RN={pilota:"Pilota",pilota_team:"Pilota di un team",genitore:"Genitore di un pilota",team:"Team manager"};
    var CR={}; ((RR[4]&&RR[4].data)||[]).forEach(function(c){ CR[c.user_id]=c; });
    U.forEach(function(u){ var c=CR[u.user_id]||{}; u.cronometro=c.cronometro||""; u.ultimo_car=c.ultimo_caricamento||null; });
    U.forEach(function(u){ var x=RU[u.user_id]||{}; u.telefono=TEL[u.user_id]||""; u.tipo=x.tipo||""; u.teamDich=x.team_dichiarato||""; u.teamVero=x.team||""; });
    var ruolo=function(u){ var t=u.tipo?'<span class="pill '+(u.tipo==="pilota"?"":"in")+'">'+esc(RN[u.tipo]||u.tipo)+'</span>':'<span class="muted">non detto</span>';
      if(u.teamVero) t+='<br><span class="muted" style="font-size:.82rem">'+esc(u.teamVero)+'</span>'; else if(u.teamDich) t+='<br><span class="muted" style="font-size:.82rem">dice: '+esc(u.teamDich)+(u.tipo==="pilota_team"?' · <b>da collegare</b>':'')+'</span>'; return t; };
    /* BOX-UI-01 §1.2: iscritti (senza gli admin, come in Oggi), con giri, senza giri, abbonati paganti. Nessuna notifica per i senza giri */
    var giri=function(u){ return (+u.giri||0)>0; }, UI=U.filter(function(u){ return !u.is_admin&&!collaudo(u.email); }), nG=UI.filter(giri).length, nN=UI.length-nG, PAG=null;
    var nT=U.length, nS=U.filter(function(u){return u.sospeso_fino;}).length, nC=U.filter(function(u){return !u.confermato;}).length, nA=U.filter(function(u){return u.piano&&/active|trialing/.test(u.stato_abb||"");}).length;
    m.innerHTML='<h1>Utenti</h1><p class="sub">Tutti gli account. Tocca un utente per cambiargli ruolo, dargli un livello in omaggio, renderlo fondatore, sospenderlo o eliminarlo. Dei piloti vedi solo i numeri, non setup e giri.</p>'
      +'<div class="ut-sint" id="utSint">'+[["","Iscritti",UI.length,"senza admin e collaudo"],["giri","Con giri",nG,"hanno caricato almeno un giro"],["nogiri","Senza giri",nN,"mai caricato un giro"],["pag","Abbonati paganti",null,"abbonamento attivo a pagamento"]].map(function(x){ return '<button type="button" class="ut-c" data-utf="'+x[0]+'"><span class="ut-k">'+x[1]+'</span><b data-utn="'+x[0]+'">'+(x[2]==null?'—':x[2].toLocaleString("it-IT"))+'</b><small>'+x[3]+'</small></button>'; }).join("")+'</div>'
      +'<div class="bar"><input type="search" id="uq" placeholder="Cerca per email, nome o cellulare" value="'+esc(UST.q)+'" aria-label="Cerca utenti"><select id="uf" aria-label="Filtro"><option value="">Tutti ('+nT+')</option><option value="abb">Abbonati ('+nA+')</option><option value="giri">Con giri ('+nG+')</option><option value="nogiri">Senza giri ('+nN+')</option><option value="pag">Abbonati paganti</option><option value="conf">Da confermare ('+nC+')</option><option value="sosp">Sospesi ('+nS+')</option><option value="r:pilota">Piloti</option><option value="r:pilota_team">Piloti di un team</option><option value="r:team">Team manager</option><option value="r:dacoll">Piloti di un team da collegare</option></select></div>'
      +'<div class="tw"><table><thead><tr><th>Utente</th><th>Ruolo</th><th>Stato</th><th>Piano</th><th>Accesso con</th><th>Iscritto</th><th>Ultimo accesso</th><th>Cronometro</th><th>Giri caricati</th></tr></thead><tbody id="ub"></tbody></table></div>';
    $("#uf").value=UST.f;
    var disegna=function(){ var Q=UST.q.trim().toLowerCase();
      var L=U.filter(function(u){ var fuori=u.is_admin||collaudo(u.email); if(UST.f==="p_pro"&&!(PRS&&PRS.pro[u.user_id])) return false; if(UST.f==="p_rental"&&!(PRS&&PRS.rental[u.user_id])) return false; if(UST.f==="giri"&&(fuori||!giri(u))) return false; if(UST.f==="nogiri"&&(fuori||giri(u))) return false; if(UST.f==="pag"&&(fuori||!PAG||!(PAG[u.user_id]||PAG[(u.email||"").toLowerCase()]))) return false; if(UST.f==="abb"&&!(u.piano&&/active|trialing/.test(u.stato_abb||""))) return false; if(UST.f==="conf"&&u.confermato) return false; if(UST.f==="sosp"&&!u.sospeso_fino) return false; if(UST.f==="r:dacoll"&&!(u.tipo==="pilota_team"&&!u.teamVero)) return false; if(/^r:(pilota|pilota_team|team)$/.test(UST.f)&&u.tipo!==UST.f.slice(2)) return false; return !Q||((u.email||"")+" "+(u.nome||"")+" "+(u.telefono||"")).toLowerCase().indexOf(Q)>=0; });
      $("#ub").innerHTML=L.length?L.map(function(u){ return '<tr class="clic" tabindex="0" data-u="'+u.user_id+'"><td><b>'+esc(u.nome||"–")+'</b>'+(u.is_admin?' <span class="pill in">admin</span>':'')+(collaudo(u.email)?' <span class="pill">collaudo</span>':'')+(u.fondatore?' <span class="pill in">fondatore #'+u.fondatore+'</span>':'')+appPill(u.user_id)+'<br><span class="muted">'+esc(u.email||"")+'</span><br>'+(u.telefono?'<span class="nw">'+esc(u.telefono)+'</span>':'<span class="muted" style="font-size:.82rem">cellulare non ancora</span>')+'</td><td>'+ruolo(u)+'</td><td>'+stato(u)+'</td><td>'+abb(u)+'</td><td>'+esc(u.provider||"email")+'</td><td class="nw">'+dt(u.creato)+'</td><td class="nw">'+dt(u.ultimo_accesso,true)+'</td><td>'+(u.cronometro?esc(cronoNome(u.cronometro)):'<span class="muted">non detto</span>')+'</td><td class="nw">'+(u.giri>0?'<b>sì</b> · '+u.giri+' giri'+(u.ultimo_car?'<br><span class="muted" style="font-size:.82rem">ultimo '+dt(u.ultimo_car)+'</span>':''):'<span class="muted">no</span>')+'</td></tr>'; }).join(""):'<tr><td colspan="8"><div class="vuoto">Nessun utente.</div></td></tr>'; };
    disegna();
    $("#uq").oninput=function(e){ UST.q=e.target.value; disegna(); };
    $("#uf").onchange=function(e){ UST.f=e.target.value; segnaSint(); disegna(); };
    var segnaSint=function(){ m.querySelectorAll("[data-utf]").forEach(function(b){ b.setAttribute("aria-pressed",b.dataset.utf===UST.f||(!b.dataset.utf&&!UST.f)?"true":"false"); }); };
    m.querySelectorAll("[data-utf]").forEach(function(b){ b.onclick=function(){ UST.f=b.dataset.utf; $("#uf").value=UST.f; segnaSint(); disegna(); }; }); segnaSint();
    /* abbonati paganti: stessa regola della sintesi di Oggi (attivi o in prova, veri, prezzo > 0), letta a parte senza toccare la lista */
    sicura(function(){ return db().from("abbonamenti").select("user_id,email,stato,prezzo_cent,livemode"); }).then(function(r){ if(!r||r.error||!Array.isArray(r.data)) return; PAG={};
      r.data.forEach(function(x){ if((x.stato==="active"||x.stato==="trialing")&&x.livemode&&(+x.prezzo_cent||0)>0){ if(x.user_id) PAG[x.user_id]=1; if(x.email) PAG[String(x.email).toLowerCase()]=1; } });
      var n=UI.filter(function(u){ return PAG[u.user_id]||PAG[(u.email||"").toLowerCase()]; }).length, e=m.querySelector('[data-utn="pag"]'); if(e) e.textContent=n.toLocaleString("it-IT");
      var o=m.querySelector('#uf option[value="pag"]'); if(o) o.textContent="Abbonati paganti ("+n+")"; if(UST.f==="pag") disegna(); });
    sicura(function(){ return db().rpc("admin_utenti_prodotto"); }).then(function(r){ if(!r||r.error||!r.data) return; PRS={pro:{},rental:{}};
      (r.data.pro||[]).forEach(function(i){ PRS.pro[i]=1; }); (r.data.rental||[]).forEach(function(i){ PRS.rental[i]=1; });
      var sel=$("#uf"); if(sel&&!sel.querySelector('option[value="p_pro"]')){ sel.insertAdjacentHTML("beforeend",'<option value="p_pro">Usano KartLab Pro ('+(r.data.pro||[]).length+')</option><option value="p_rental">Usano KartLab Rental ('+(r.data.rental||[]).length+')</option>'); sel.value=UST.f; }
      disegna(); });
    var apri=function(id){ var u=U.filter(function(x){return x.user_id===id;})[0]; if(u) schedaUtente(u,u.user_id===me,m); };
    $("#ub").onclick=function(e){ var t=e.target.closest("[data-u]"); if(t) apri(t.dataset.u); };
    $("#ub").onkeydown=function(e){ var t=e.target.closest("[data-u]"); if(t&&e.key==="Enter") apri(t.dataset.u); };
    cronometriBox(m);
  });
}
/* LOGGER-02: i cronometri dei piloti (fino a 2 per account, riconosciuti dal numero di serie). In cima i blocchi e le richieste
   da decidere, con l'approvazione in un clic; sotto l'elenco dei cronometri attivi */
var CRMOT={nuovo:"cronometro non registrato",condiviso:"stesso seriale su un altro account",attesa:"tolto da un altro account da meno di 30 giorni",terzo:"terzo cronometro",nome:"nome diverso"};
function cronometriBox(m){
  var box=document.createElement("section"); box.id="crSez"; box.style.marginTop="28px"; m.appendChild(box);
  Promise.all([db().rpc("admin_cronometri_da_decidere",{p_giorni:30}), db().rpc("admin_cronometri_lista")]).then(function(RR){ var r=RR[0], rl=RR[1];
    if(r.error||rl.error){ box.innerHTML='<div class="vuoto">'+esc(errTxt(r.error||rl.error))+'</div>'; return; }
    var D=r.data||[], L=rl.data||[];
    box.innerHTML='<h2>Cronometri da decidere ('+D.length+')</h2><p class="sub">Blocchi degli ultimi 30 giorni e richieste dei piloti. «Approva» aggiunge il cronometro a quell\'account (anche oltre i 2) e, se il seriale era su un altro account, lo sposta. «Ignora» o «Rifiuta» chiudono la riga.</p>'
      +(D.length?'<div class="tw" style="margin-bottom:18px"><table><thead><tr><th>Account</th><th>Cronometro del file</th><th>Già registrati</th><th>Perché</th><th></th></tr></thead><tbody>'+D.map(function(x){
        return '<tr><td>'+esc(x.email||"–")+(x.team?'<br><span class="muted">team '+esc(x.team)+'</span>':'')+'<br><span class="muted" style="font-size:.8rem">'+dt(x.quando)+(+x.volte>1?' · '+x.volte+' volte':'')+'</span></td><td><b>'+esc(x.cronometro||"–")+'</b></td><td>'+esc(x.registrati||"–")+'</td><td>'+(x.tipo==="richiesta"?'<span class="pill">richiesta</span> ':'<span class="pill ko">blocco</span> ')+esc(CRMOT[x.motivo]||x.motivo||"")+(x.altro_email?'<br><span class="muted">ora su '+esc(x.altro_email)+'</span>':'')+'</td>'
          +'<td style="white-space:nowrap"><button type="button" class="btn p" data-crok="'+x.tipo+':'+x.id+'" data-ok="1">Approva</button> <button type="button" class="btn g" data-crok="'+x.tipo+':'+x.id+'" data-ok="0">'+(x.tipo==="richiesta"?"Rifiuta":"Ignora")+'</button></td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto" style="margin-bottom:18px">Niente da decidere.</div>')
      +'<h2>Cronometri registrati ('+L.length+')</h2><p class="sub">Il primo file Alfano o MyChron registra il cronometro da solo; il secondo lo aggiunge il pilota con «È mio, aggiungilo» o da Tu → Profilo → I miei cronometri; dal terzo serve l\'ok qui sopra.</p>'
      +(L.length?'<div class="tw"><table><thead><tr><th>Account</th><th>Cronometro</th><th>Da</th><th>Registrato</th></tr></thead><tbody>'+L.map(function(x){
        return '<tr><td>'+esc(x.email||"–")+(x.team?'<br><span class="muted">team '+esc(x.team)+'</span>':'')+(+x.attivi_account>1?' <span class="pill">'+x.attivi_account+'</span>':'')+'</td><td>'+esc(x.cronometro)+'</td><td>'+esc({file:"primo file",pilota:"pilota",box:"staff",migrato:"prima di LOGGER-02"}[x.origine]||x.origine)+'</td><td>'+dt(x.creato)+'</td></tr>'; }).join("")+'</tbody></table></div>':'<div class="vuoto">Nessun cronometro registrato per ora.</div>');
    box.querySelectorAll("[data-crok]").forEach(function(b){ b.onclick=function(){ var p=b.dataset.crok.split(":"), si=b.dataset.ok==="1"; b.disabled=true;
      db().rpc("admin_cronometro_approva",{p_tipo:p[0],p_id:+p[1],p_ok:si}).then(function(x){ if(x.error){ toast(errTxt(x.error),true); b.disabled=false; return; }
        toast(si?"Approvato: il cronometro è sull'account del pilota":"Fatto"); box.remove(); cronometriBox(m); }); }; });
  });
}
function schedaUtente(u,io,m){
  var p=$("#pan"); p.classList.remove("centro"); var chiudi=function(){ p.hidden=true; p.innerHTML=""; document.body.style.overflow=""; };
  var riga=function(a,b){ return '<div class="it"><div><b>'+a+'</b><span>'+b+'</span></div></div>'; };
  p.innerHTML='<div class="f" role="dialog" aria-modal="true" aria-label="Utente"><div class="h"><b>'+esc(u.nome||u.email)+'</b><button class="btn" type="button" id="uX">Chiudi</button></div><form onsubmit="return false">'
   +'<div class="ro">'+esc(u.email||"")+'\nCellulare: '+(u.telefono?esc(u.telefono):'non ancora inserito')+'\nRuolo: '+esc(({pilota:"Pilota",pilota_team:"Pilota di un team",genitore:"Genitore di un pilota",team:"Team manager"})[u.tipo]||"non detto")+(u.teamVero?' · '+esc(u.teamVero):u.teamDich?' · dice: '+esc(u.teamDich):'')+'\nAccesso con: '+esc(u.provider||"email")+'\nIscritto il '+dt(u.creato)+' · ultimo accesso '+dt(u.ultimo_accesso,true)
   +'\nEmail '+(u.confermato?"confermata":"NON confermata")+(u.sospeso_fino?'\nSOSPESO':'')+'\nPiano: '+(u.piano?esc(u.piano)+" ("+esc(u.stato_abb||"")+")":"Free")+(u.fondatore?'\nPilota fondatore #'+u.fondatore:'')
   +'\n\nUscite '+u.uscite+' · turni '+u.turni+' · giri '+u.giri+' · documenti '+u.documenti+' · segnalazioni '+u.richieste+'</div>'
   +(io?'<p class="ro" style="grid-column:1/-1">È il tuo account: le azioni sul tuo account le fai da kartlabpro.com/account.</p>':
    '<div class="az">'+(!u.confermato?'<button class="btn" type="button" data-a="conferma">Conferma email</button>':'')
    +'<button class="btn" type="button" data-a="reset">Manda link nuova password</button>'+'<button class="btn" type="button" data-a="provvisoria" title="Se il link per email non arriva o non funziona">Password provvisoria</button>'
    +(u.is_admin?'':(u.sospeso_fino?'<button class="btn" type="button" data-a="riattiva">Riattiva</button>':'<button class="btn" type="button" data-a="sospendi">Sospendi</button>'))+'</div>'
    +(u.is_admin?'':'<div class="az" style="border-top:1px solid var(--linea);padding-top:14px;margin-top:10px"><label class="l">Elimina definitivamente — scrivi ELIMINA<input id="uDel" autocomplete="off" placeholder="ELIMINA"></label><button class="btn d" type="button" data-a="elimina">Elimina account</button><span class="muted" style="font-size:.82rem;flex-basis:100%">Cancella l\'account e tutti i suoi dati (uscite, giri, setup). Restano solo le registrazioni di pagamento. Attenzione: lo stesso account vale anche per il fantacalcio.</span></div>'))
   +(u.telefono?'<div class="az"><a class="btn p" target="_blank" rel="noopener" href="https://wa.me/'+esc(String(u.telefono).replace(/\D/g,""))+'">Scrivi su WhatsApp</a><button class="btn" type="button" id="uTelC">Copia il numero</button></div>':'')
   +'<form class="az" id="uTelF" novalidate style="align-items:end"><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted);flex:1 1 200px">'+(u.telefono?'Cambia il cellulare':'Inserisci il cellulare')+'<input id="uTelI" type="tel" inputmode="tel" maxlength="20" value="'+esc(u.telefono||"")+'" placeholder="es. 333 123 4567" style="padding:8px 10px;border:1px solid var(--linea);border-radius:6px;font-size:.95rem"></label><button class="btn" type="submit">Salva numero</button><span id="uTelM" class="muted" role="status" style="flex-basis:100%"></span></form>'
   +(io?'':'<div class="az"><button class="btn" type="button" id="uScout">Fai KLP Scout</button></div>')
   +'<div class="az" id="uRif" hidden><label style="display:flex;gap:8px;align-items:center;font-size:.9rem"><input type="checkbox" id="uRifC"> Escluso dai riferimenti della pista</label><span class="muted" id="uRifM" style="font-size:.82rem;flex-basis:100%">I suoi giri non entrano nei riferimenti Master, Hunter e Racer di Confronta. Si usa per chi lo chiede via email.</span></div>'
   +'<div class="gs" id="uProd" style="display:block"></div>'   /* RENTAL-LANCIO: KartLab Pro e KartLab Rental separati (js/admin-rental.js) */
   +'<div class="gs" id="uG" style="display:block"><p>Carico ruolo, piano e fondatore…</p></div>'
   +'<p class="err" id="uE" role="status"></p></form></div>';
  setTimeout(function(){ var f=document.getElementById("uTelF"); if(f) f.onsubmit=function(e){ e.preventDefault(); var v=document.getElementById("uTelI").value, mm=document.getElementById("uTelM"); mm.textContent="Salvo…";
      db().rpc("admin_set_telefono",{p_user:u.user_id,p_tel:v}).then(function(r){ if(r.error){ mm.textContent=errTxt(r.error); return; } u.telefono=r.data||""; mm.textContent=r.data?"Salvato: "+r.data:"Numero tolto"; toast(r.data?"Cellulare salvato":"Cellulare tolto"); }); }; },0);
  /* KLP-TOP3: «escluso dai riferimenti» (solo admin). Senza la migrazione la casella non compare. */
  setTimeout(function(){ var w=document.getElementById("uRif"), c=document.getElementById("uRifC"), mm=document.getElementById("uRifM"); if(!w) return;
    db().rpc("admin_rif_esclusi").then(function(r){ if(r.error) return; w.hidden=false; c.checked=(r.data||[]).some(function(x){ return x.user_id===u.user_id; });
      c.onchange=function(){ c.disabled=true; mm.textContent="Salvo e ricalcolo i riferimenti delle sue piste…";
        db().rpc("admin_rif_escludi",{p_user:u.user_id,p_escluso:c.checked,p_motivo:c.checked?"richiesta del pilota":null}).then(function(x){ c.disabled=false;
          if(x.error){ c.checked=!c.checked; mm.textContent=errTxt(x.error); return; }
          mm.textContent=c.checked?"Escluso: i riferimenti delle sue piste sono già ricalcolati senza i suoi giri.":"Di nuovo dentro: i riferimenti delle sue piste sono ricalcolati."; toast(c.checked?"Escluso dai riferimenti":"Rientrato nei riferimenti"); }); }; }); },0);
  setTimeout(function(){ var b=document.getElementById("uScout"); if(b) b.onclick=function(){ window.KSCOUT_PRE={id:u.user_id,nome:u.nome||"",email:u.email||"",telefono:u.telefono||""}; chiudi(); vai("scout"); }; },0);
  setTimeout(function(){ var c=document.getElementById("uTelC"); if(c) c.onclick=function(){ (navigator.clipboard?navigator.clipboard.writeText(u.telefono):Promise.reject()).then(function(){ c.textContent="Copiato"; },function(){ c.textContent=u.telefono; }); }; },0);
  p.hidden=false; document.body.style.overflow="hidden";
  if(window.prodottiUtente) window.prodottiUtente(u.user_id, document.getElementById("uProd"));
  $("#uX").onclick=chiudi; gestione(u,io,m,chiudi); p.onclick=function(e){ if(e.target===p) chiudi(); };
  p.querySelectorAll("[data-a]").forEach(function(b){ b.onclick=function(){ esegui(b.dataset.a,false,b); }; });
  function esegui(a,forza,b){
    var corpo={azione:a,user_id:u.user_id};
    if(a==="elimina"){ if(($("#uDel").value||"").trim()!=="ELIMINA"){ $("#uE").textContent="Scrivi ELIMINA nel campo per confermare."; return; } corpo.conferma="ELIMINA"; corpo.forza=!!forza; }
    if(a==="sospendi") corpo.conferma=true;
    b.disabled=true; $("#uE").textContent="Un attimo…";
    sb.functions.invoke("admin-utenti",{body:corpo}).then(function(r){ b.disabled=false;
      var dati=r.data, err=r.error;
      var fine=function(e2){
        if(e2==="abbonamento_attivo"){ $("#uE").innerHTML='Ha un abbonamento attivo su Stripe, che continuerebbe a essere addebitato. Disdicilo prima da Stripe, oppure <button class="btn d" type="button" id="uForza">elimina comunque</button>'; $("#uForza").onclick=function(){ esegui("elimina",true,this); }; return; }
        if(e2){ $("#uE").textContent=e2; return; }
        if(a==="provvisoria"&&dati&&dati.password){ var pw=dati.password, nome=(u.nome||"").split(" ")[0], txt="Ciao"+(nome?" "+nome:"")+", ti ho creato una password provvisoria per entrare in KartLab Pro:\n"+pw+"\nVai su kartlabpro.com/account, accedi con la tua email e questa password: ti chiederà subito di sceglierne una tua.";
          $("#uE").innerHTML='<div class="box" style="margin-top:8px"><b>Password provvisoria</b> (la vedi solo ora)<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><code id="uPw" style="font-size:1.1rem">'+esc(pw)+'</code><button class="btn" type="button" id="uPwC">Copia messaggio</button>'+(u.telefono?'<a class="btn p" target="_blank" rel="noopener" href="https://wa.me/'+esc(String(u.telefono).replace(/\D/g,""))+'?text='+encodeURIComponent(txt)+'">Mandala su WhatsApp</a>':'')+'</div><p class="muted" style="margin:6px 0 0">Al primo accesso gli chiede di scegliere una password sua.</p></div>';
          $("#uPwC").onclick=function(){ (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(function(){ $("#uPwC").textContent="Copiato"; },function(){ $("#uPwC").textContent="Seleziona e copia a mano"; }); }; return; }
        toast({elimina:"Account eliminato",sospendi:"Utente sospeso",riattiva:"Utente riattivato",conferma:"Email confermata",reset:"Link mandato a "+u.email}[a]); chiudi(); vai("utenti"); };
      if(err&&err.context&&err.context.json){ err.context.json().then(function(j){ fine(j.errore||err.message); },function(){ fine(err.message); }); return; }
      fine(err?err.message:(dati&&dati.errore)||null);
    });
  }
}
/* ruolo, piano omaggio e fondatore: passano dalla funzione admin-utenti (che scrive anche il registro in Sistema) */
var LIV=[["base","Base"],["racing","Racing"],["pro","Pro"]];
function nomeLiv(x){ var t=LIV.filter(function(l){return l[0]===x;})[0]; return t?t[1]:(x||"–"); }
function manuale(a){ return String(a&&a.stripe_subscription||"").indexOf("manuale-")===0; }
function chiama(corpo){ return sb.functions.invoke("admin-utenti",{body:corpo}).then(function(r){
  if(r.error&&r.error.context&&r.error.context.json) return r.error.context.json().then(function(j){ return {err:j.errore||r.error.message}; },function(){ return {err:r.error.message}; });
  if(r.error) return {err:r.error.message}; if(r.data&&r.data.errore) return {err:r.data.errore}; return {ok:r.data||{}}; }); }
function gestione(u,io,m,chiudi){
  var em=(u.email||"").replace(/[,()]/g,"");
  Promise.all([
    db().from("abbonamenti").select("*").or("user_id.eq."+u.user_id+",email.ilike."+em).order("updated_at",{ascending:false}),
    db().from("fondatori").select("*").ilike("email",em).order("numero"),
    db().from("fondatori").select("numero,email"),
    db().rpc("posti_fondatori")
  ]).then(function(R){
    var box=$("#uG"); if(!box) return;
    var A=R[0].data||[], F=(R[1].data||[])[0]||null, tutti=R[2].data||[];
    var man=A.filter(manuale)[0]||null, str=A.filter(function(a){return !manuale(a);});
    var scaduto=man&&man.fine_periodo&&new Date(man.fine_periodo)<new Date();
    var PT=(R[3]&&R[3].data)||null, liberi=PT&&typeof PT.liberi==="number"?PT.liberi:POSTI-tutti.length, prossimo=1, presi={}; tutti.forEach(function(f){ presi[f.numero]=1; }); while(presi[prossimo]) prossimo++;
    var oggi=new Date().toISOString().slice(0,10);
    var opz=function(sel){ return LIV.map(function(l){ return '<option value="'+l[0]+'"'+(l[0]===sel?" selected":"")+'>'+l[1]+'</option>'; }).join(""); };
    var stIt={active:"attivo",trialing:"in prova",past_due:"pagamento in sospeso",unpaid:"non pagato",canceled:"chiuso",incomplete:"incompleto",incomplete_expired:"scaduto"};
    var h='';
    /* ruolo */
    var RUO=[["pilota","Pilota"],["pilota_team","Pilota di un team"],["genitore","Genitore di un pilota"],["team","Team manager"]], tipoU=u.tipo||"pilota", nomeR=function(x){ var r=RUO.filter(function(y){ return y[0]===x; })[0]; return r?r[1]:"Pilota"; };
    var curR=u.is_admin?"admin":tipoU;
    h+='<div class="gs" data-g="ruolo"><h3>Ruolo '+(u.is_admin?'<span class="pill in">amministratore</span> ':'')+'<span class="pill">'+esc(nomeR(tipoU))+'</span></h3>'
      +'<label>Ruolo<select data-k="ruolo">'+RUO.map(function(r){ return '<option value="'+r[0]+'"'+(curR===r[0]?" selected":"")+'>'+r[1]+'</option>'; }).join("")+(io?'':'<option value="admin"'+(curR==="admin"?" selected":"")+'>Amministratore (accesso al Box e all\'app completa)</option>')+'</select></label>'
      +(io?'<p class="muted" style="font-size:.85rem;margin:0">Sei tu: resti amministratore, qui cambi solo come usi l\'app.</p>':(u.is_admin?'<p class="muted" style="font-size:.85rem;margin:0">Scegliendo un altro ruolo gli togli l\'accesso al Box.</p>':''))
      +'<div class="az" style="margin:0;align-self:end"><button class="btn" type="button" data-f="ruolo">Salva ruolo</button></div>'
      +'<p class="esito" role="status"></p></div>';
    /* abbonamento */
    h+='<div class="gs" data-g="piano"><h3>Abbonamento '+(man&&!scaduto?'<span class="pill ok">'+esc(nomeLiv(man.piano))+' omaggio</span>':'')+'</h3>';
    h+='<div class="abl">'+(str.length?str.map(function(a){ var url="https://dashboard.stripe.com/"+(a.livemode?"":"test/")+"subscriptions/"+encodeURIComponent(a.stripe_subscription);
        return '<div><b>'+esc(nomeLiv(a.piano))+'</b><span class="pill '+(/active|trialing/.test(a.stato)?(a.disdetta_a_fine?"wa":"ok"):a.stato==="canceled"?"":"ko")+'">'+esc(a.disdetta_a_fine&&a.stato==="active"?"disdetto a fine periodo":stIt[a.stato]||a.stato||"")+'</span><span>'+eur(a.prezzo_cent)+(a.durata_mesi?' ogni '+a.durata_mesi+' mesi':'')+' · '+(a.disdetta_a_fine?'fino al ':'rinnovo ')+dt(a.fine_periodo)+'</span>'+(a.livemode?'':'<span class="pill wa">prova</span>')+'<a class="btn g" href="'+url+'" target="_blank" rel="noopener">Apri su Stripe ↗</a></div>'; }).join("")
      :'<div><span class="muted">Nessun abbonamento pagato su Stripe.</span></div>')+'</div>';
    h+='<p>Rimborsi, disdette e cambi di carta degli abbonamenti pagati si fanno su Stripe: il sito si aggiorna da solo. Qui sotto puoi regalare un livello senza pagamento (beta tester, sponsor, team, te stesso).</p>'
      +'<label>Livello omaggio<select data-k="piano">'+opz(man?man.piano:"pro")+'</select></label>'
      +'<label>Valido fino al (vuoto = senza scadenza)<input type="date" data-k="fino" min="'+oggi+'" value="'+(man&&man.fine_periodo?String(man.fine_periodo).slice(0,10):"")+'"></label>'
      +(scaduto?'<p class="esito ko">L\'omaggio è scaduto il '+dt(man.fine_periodo)+'.</p>':'')
      +'<div class="az" style="margin:0"><button class="btn p" type="button" data-f="piano">'+(man?"Aggiorna omaggio":"Dai il livello in omaggio")+'</button>'+(man?'<button class="btn d" type="button" data-f="togli_piano">Togli omaggio</button>':'')+'</div>'
      +'<p class="esito" role="status"></p></div>';
    /* fondatore */
    var paga=F&&String(F.stripe_session||"").indexOf("manuale-")!==0;
    h+='<div class="gs" data-g="fond"><h3>Pilota fondatore '+(F?'<span class="pill in">#'+F.numero+(paga?' · pagato':' · aggiunto a mano')+'</span>':'')+'</h3>'
      +'<p>'+(F?'Compare nell\'elenco dei fondatori'+(F.mostra?' con il nome.':' (nome nascosto).'):'Posti liberi: '+liberi+' su '+POSTI+(PT&&PT.team?' ('+PT.team+' riservati ai team)':'')+'. Il fondatore aggiunto a mano ha il badge e il numero, ma lo sconto −30% su Stripe vale solo se paga con il codice.')+'</p>'
      +'<label>Numero (vuoto = primo libero, #'+prossimo+')<input type="number" min="1" max="'+POSTI+'" data-k="numero" placeholder="#'+(F?F.numero:prossimo)+'" value="'+(F?F.numero:"")+'"></label>'
      +'<label>Nome mostrato<input data-k="nome" maxlength="60" value="'+esc(F?F.nome||"":u.nome||"")+'" placeholder="es. M. Rossi"></label>'
      +'<label>Categoria<input data-k="categoria" maxlength="40" value="'+esc(F&&F.categoria||"")+'" placeholder="es. KZ2"></label>'
      +'<label class="cb" style="align-self:end"><input type="checkbox" data-k="mostra"'+(!F||F.mostra?" checked":"")+'> Mostra il nome sul sito</label>'
      +'<div class="az" style="margin:0"><button class="btn p" type="button" data-f="fondatore">'+(F?"Salva fondatore":"Rendi fondatore")+'</button>'+(F?'<button class="btn d" type="button" data-f="togli_fondatore">Togli dai fondatori</button>':'')+'</div>'
      +'<p class="esito" role="status"></p></div>';
    box.outerHTML=h;
    var P=$("#pan"); P.classList.remove("centro");
    P.querySelectorAll("[data-f]").forEach(function(b){ b.onclick=function(){
      var g=b.closest(".gs"), v=function(k){ var e=g.querySelector('[data-k="'+k+'"]'); return e?(e.type==="checkbox"?e.checked:e.value):null; }, out=g.querySelector(".esito");
      var a=b.dataset.f, corpo={azione:a,user_id:u.user_id};
      if(a==="ruolo"){ var nr=v("ruolo"); if(nr===curR){ out.className="esito"; out.textContent="Nessun cambiamento."; return; }
        b.disabled=true; out.className="esito"; out.textContent="Salvo…";
        var passi=nr==="admin"?chiama({azione:"ruolo",user_id:u.user_id,admin:true}):db().rpc("admin_imposta_tipo",{p_user:u.user_id,p_tipo:nr}).then(function(r){ if(r.error) return {err:errTxt(r.error)}; return (u.is_admin&&!io)?chiama({azione:"ruolo",user_id:u.user_id,admin:false}):{ok:1}; });
        Promise.resolve(passi).then(function(x){ b.disabled=false; if(x&&x.err){ out.className="esito ko"; out.textContent=x.err; return; }
          if(nr==="admin") u.is_admin=true; else { u.tipo=nr; if(!io) u.is_admin=false; } curR=nr; out.className="esito ok"; out.textContent="Ruolo salvato: "+(nr==="admin"?"amministratore":nomeR(nr))+"."; });
        return; }
      if(a==="piano"){ corpo.piano=v("piano"); corpo.fino=v("fino")||null; }
      if(a==="fondatore"){ corpo.numero=v("numero")||null; corpo.nome=v("nome"); corpo.categoria=v("categoria"); corpo.mostra=v("mostra"); }
      if(a==="togli_fondatore"&&paga&&b.dataset.ok!=="1"){ b.dataset.ok="1"; b.textContent="Ha pagato: tocca di nuovo per togliere"; out.className="esito ko"; out.textContent="Togli il badge, ma non il suo abbonamento né lo sconto su Stripe."; return; }
      if(a==="togli_fondatore"&&paga) corpo.conferma="TOGLI";
      if(a==="togli_piano"&&b.dataset.ok!=="1"){ b.dataset.ok="1"; b.textContent="Sicuro? Tocca di nuovo"; return; }
      b.disabled=true; out.className="esito"; out.textContent="Un attimo…";
      chiama(corpo).then(function(r){ b.disabled=false;
        if(r.err){ out.className="esito ko"; out.textContent=r.err; return; }
        toast({ruolo:corpo.admin?"Ora è amministratore":"Tolto dagli amministratori",piano:"Livello "+nomeLiv(corpo.piano)+" in omaggio"+(corpo.fino?" fino al "+dt(corpo.fino):""),togli_piano:"Omaggio tolto",fondatore:"Pilota fondatore #"+(r.ok.numero||"")+" salvato",togli_fondatore:"Tolto dai fondatori"}[a]);
        chiudi(); vai("utenti"); });
    }; });
  });
}
function sistema(m){
  Promise.all([db().from("webhook_log").select("*").order("ricevuto",{ascending:false}).limit(60), db().from("fondatori").select("numero,livemode")]).then(function(R){
    var L=R[0].data||[], F=R[1].data||[], test=F.filter(function(f){return !f.livemode;}).length, live=L.some(function(x){return x.livemode;});
    setTimeout(function(){ var f=document.getElementById("gmF"); if(!f) return; db().rpc("maps_key").then(function(x){ var mm=document.getElementById("gmM"); if(mm) mm.textContent=x.data?"Chiave salvata: la mappa usa Google.":"Nessuna chiave: la mappa usa Esri."; });
      f.onsubmit=function(e){ e.preventDefault(); var v=document.getElementById("gmK").value.trim(), mm=document.getElementById("gmM"); mm.textContent="Salvo…";
        db().rpc("admin_maps_key_set",{p_key:v}).then(function(r){ if(r.error){ mm.textContent=errTxt(r.error); return; } document.getElementById("gmK").value=""; mm.textContent=v?"Fatto: da ora la mappa dei giri usa la foto di Google.":"Chiave tolta: la mappa usa Esri."; }); }; },0);
    var ck=function(ok,t,d){ return '<div class="it"><span class="pill '+(ok===true?"ok":ok===false?"ko":"wa")+'">'+(ok===true?"ok":ok===false?"da fare":"controlla")+'</span><div><b>'+t+'</b><span>'+d+'</span></div></div>'; };
    m.innerHTML='<h1>Sistema</h1><p class="sub">Stato dei collegamenti e registro di tutto quello che arriva da Stripe.</p>'
     +'<form class="box" id="gmF" novalidate style="margin-bottom:14px;display:grid;gap:8px"><b>Chiave Google Maps (foto satellitare in Confronta giri)</b><span class="muted" style="font-size:.85rem">Incollala qui, non in chat. È una chiave da browser limitata a kartlabpro.com: la vedono i telefoni dei piloti, ed è normale. Lasciala vuota e salva per tornare alla foto Esri.</span><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="gmK" type="password" autocomplete="off" placeholder="AIza…" style="flex:1 1 260px;padding:9px 10px;border:1px solid var(--linea);border-radius:8px"><button class="btn p" type="submit">Salva</button></div><span id="gmM" role="status" style="font-size:.9rem"></span></form>'
     +'<div class="due"><div class="box"><h2>Prima del lancio</h2><div class="lista-c">'
     +ck(live?true:false,"Stripe in modalità vera (live)",live?"Il webhook ha già ricevuto eventi live.":"Ancora solo eventi di prova: crea i 12 link di pagamento live (4 livelli × 3 durate), incollali in /js/stripe.js e attiva il webhook live.")
     +ck(test?false:true,"Fondatori di prova",test?test+" fondatori registrati in modalità test: eliminali da “Fondatori” prima del lancio.":"Nessun fondatore di prova.")
     +ck(null,"Chiave foto satellitari (Esri)","Controlla la scadenza nella dashboard ArcGIS e rinnovala in tempo.")
     +ck(null,"Privacy e termini","Pubblicali appena c\'è il nome del titolare.")
     +'</div></div><div class="box"><h2>Collegamenti</h2><div class="lista-c">'
     +'<div class="it"><div><b>Database</b><span>Supabase · progetto kueahvxirppyjhfpmxii · schema karting</span></div></div>'
     +'<div class="it"><div><b>Webhook Stripe</b><span class="code">'+SB_URL+'/functions/v1/stripe-fondatori</span><br><span>Eventi: checkout.session.completed, customer.subscription.created / updated / deleted</span></div></div>'
     +'<div class="it"><div><b>Email</b><span>info@kartlabpro.com → kartlabpro@gmail.com · modulo con FormSubmit</span></div></div>'
     +'</div></div></div><h2 style="font:700 1.15rem/1 var(--display);text-transform:uppercase;margin:22px 0 10px">Registro webhook</h2>'
     +'<div class="tw"><table><thead><tr><th>Quando</th><th>Evento</th><th>Modalità</th><th>Esito</th><th>Dettaglio</th></tr></thead><tbody>'
     +(L.length?L.map(function(x){ return '<tr><td class="nw">'+dt(x.ricevuto,true)+'</td><td class="code">'+esc(x.tipo||"–")+'</td><td>'+(x.livemode==null?"–":x.livemode?'<span class="pill ok">vero</span>':'<span class="pill wa">prova</span>')+'</td><td>'+(x.esito<400?'<span class="pill ok">'+x.esito+'</span>':'<span class="pill ko">'+x.esito+'</span>')+'</td><td class="lung" title="'+esc(x.dettaglio)+'">'+esc(x.dettaglio)+'</td></tr>'; }).join(""):'<tr><td colspan="5"><div class="vuoto">Nessuna chiamata registrata finora. Il registro parte da oggi.</div></td></tr>')
     +'</tbody></table></div>';
  });
}

/* ---------------- avvio ---------------- */
if(!window.supabase){ app.innerHTML='<div class="vuoto">Non riesco a caricare la libreria del database. Controlla la connessione e ricarica.</div>'; return; }
sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{lock:(function(){ var q=Promise.resolve(); return function(n,t,f){ var r=q.then(function(){ return f(); }); q=r.catch(function(){}); return r; }; })(),persistSession:true,autoRefreshToken:true,storageKey:"kart-sb-auth",storage:(window.KSESSIONE&&window.KSESSIONE.attiva()?window.KSESSIONE.storage:undefined)}}); /* stessa sessione dell'app */
sb.auth.getSession().then(function(r){ var s=r.data&&r.data.session; if(s&&s.user) avvia(s.user); else login(); });
window.addEventListener("hashchange",function(){ var h=location.hash.replace("#",""); if(USER&&h&&h!==VIEW) vai(h); });
})();
