/* KartLab Pro · Box · Tracciati piste: controlli e correggi i bordi di ogni pista sulla foto satellitare.
   Ogni pista: bordi rossi (asfalto), centro tratteggiato, giri GPS veri in azzurro quando ci sono.
   «Modifica» mostra i punti dei bordi: trascinali e i vicini seguono dolcemente. «Disegna» per le piste
   senza tracciato: tocchi la mappa lungo il centro della pista, nel senso di marcia. «Approva» la mette in app. */
(function () {
  "use strict";
  var LV = "1.9.4", L = null, MAP = null, LAY = [], ST = { filtro: "da controllare", q: "", pista: null, edit: false, draw: null };
  var ALIAS_GPS = { "pista-del-lago-it": "lago", "circuito-internazionale-triscina-it": "triscina" };
  function db() { return window.KBOXDB(); }
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function leaflet() {
    if (window.L) { L = window.L; return Promise.resolve(); }
    return new Promise(function (ok, ko) {
      var c = document.createElement("link"); c.rel = "stylesheet"; c.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/" + LV + "/leaflet.min.css"; document.head.appendChild(c);
      var s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/" + LV + "/leaflet.min.js"; s.onload = function () { L = window.L; ok(); }; s.onerror = ko; document.head.appendChild(s);
    });
  }
  /* geometria: dati app (centro in dm, larghezze in dm) <-> due bordi in lat/lon */
  function geo(J) {
    var n = J.c.length, kx = 111320 * Math.cos(J.lat0 * Math.PI / 180), ky = 110574, C = [], E1 = [], E2 = [];
    for (var i = 0; i < n; i++) C.push([J.c[i][0] / 10, J.c[i][1] / 10]);
    for (var k = 0; k < n; k++) {
      var a = C[(k - 1 + n) % n], b = C[(k + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      E1.push([C[k][0] - nx * J.w1[k] / 10, C[k][1] - ny * J.w1[k] / 10]); E2.push([C[k][0] + nx * J.w2[k] / 10, C[k][1] + ny * J.w2[k] / 10]);
    }
    var ll = function (P) { return [J.lat0 + P[1] / ky, J.lon0 + P[0] / kx]; };
    return { lat0: J.lat0, lon0: J.lon0, kx: kx, ky: ky, E1: E1.map(ll), E2: E2.map(ll), fonte: J.fonte, id: J.id };
  }
  function daBordi(G, id, fonte) {
    var lat0 = 0, lon0 = 0, n = G.E1.length;
    for (var i = 0; i < n; i++) { lat0 += (G.E1[i][0] + G.E2[i][0]) / 2; lon0 += (G.E1[i][1] + G.E2[i][1]) / 2; }
    lat0 /= n; lon0 /= n; var kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110574;
    var m = function (q) { return [(q[1] - lon0) * kx, (q[0] - lat0) * ky]; };
    var A = G.E1.map(m), B = G.E2.map(m), C = A.map(function (a, i) { return [(a[0] + B[i][0]) / 2, (a[1] + B[i][1]) / 2]; });
    // ricampiono il centro ogni metro, portandomi dietro i due bordi
    var s = [0]; for (var j = 1; j <= n; j++) s.push(s[j - 1] + Math.hypot(C[j % n][0] - C[j - 1][0], C[j % n][1] - C[j - 1][1]));
    var Ltot = s[n], N = Math.max(50, Math.round(Ltot)), cc = [], aa = [], bb = [], p = 0;
    for (var k = 0; k < N; k++) {
      var u = k * Ltot / N; while (p < n - 1 && s[p + 1] < u) p++;
      var t = (u - s[p]) / ((s[p + 1] - s[p]) || 1), q = (p + 1) % n, lerp = function (X) { return [X[p][0] + (X[q][0] - X[p][0]) * t, X[p][1] + (X[q][1] - X[p][1]) * t]; };
      cc.push(lerp(C)); aa.push(lerp(A)); bb.push(lerp(B));
    }
    var w1 = [], w2 = [], segno = 0;
    for (var r0 = 0; r0 < N; r0 += 5) { var a0 = cc[(r0 - 1 + N) % N], b0 = cc[(r0 + 1) % N], t0x = b0[0] - a0[0], t0y = b0[1] - a0[1], l0 = Math.hypot(t0x, t0y) || 1; segno += -((aa[r0][0] - cc[r0][0]) * (-t0y / l0) + (aa[r0][1] - cc[r0][1]) * (t0x / l0)); }
    if (segno < 0) { var tmp = aa; aa = bb; bb = tmp; } // il bordo 1 deve stare a sinistra del senso di marcia, come lo legge l'app
    for (var r = 0; r < N; r++) {
      var a2 = cc[(r - 1 + N) % N], b2 = cc[(r + 1) % N], tx = b2[0] - a2[0], ty = b2[1] - a2[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      var d1 = -((aa[r][0] - cc[r][0]) * nx + (aa[r][1] - cc[r][1]) * ny), d2 = (bb[r][0] - cc[r][0]) * nx + (bb[r][1] - cc[r][1]) * ny;
      // i due bordi possono stare da una parte o dall'altra del centro (dipende da come sono stati disegnati): conta la distanza
      w1.push(Math.round(Math.max(0.5, Math.abs(d1)) * 10)); w2.push(Math.round(Math.max(0.5, Math.abs(d2)) * 10));
    }
    return { v: 1, id: id, fonte: fonte, lat0: +lat0.toFixed(7), lon0: +lon0.toFixed(7), L: Math.round(Ltot * 10) / 10, c: cc.map(function (c) { return [Math.round(c[0] * 10), Math.round(c[1] * 10)]; }), w1: w1, w2: w2 };
  }
  function pulisci() { LAY.forEach(function (l) { MAP.removeLayer(l); }); LAY = []; }
  function lunghezza(P) { var s = 0; for (var i = 1; i < P.length; i++) s += Math.hypot((P[i][0] - P[i - 1][0]) * 110574, (P[i][1] - P[i - 1][1]) * 111320 * Math.cos(P[i][0] * Math.PI / 180)); return s; }

  async function box(m) {
    m.innerHTML = '<h1>Tracciati piste</h1><p class="sub">I bordi di ogni pista presi dalla foto satellitare. Controlla che il rosso stia sul bordo dell\'asfalto (dentro i cordoli) e che segua il percorso giusto. In azzurro i giri GPS veri, quando ci sono. Solo le piste <b>approvate</b> vengono usate nell\'app.</p>'
      + '<details id="trTut" style="margin:10px 0;padding:10px 14px;border:1px solid rgba(255,255,255,.15);border-radius:10px"><summary style="cursor:pointer;font-weight:700">Come si usa (tutorial)</summary>'
      + '<ol style="line-height:1.55;margin:10px 0 4px 18px">'
      + '<li><b>Scegli la pista</b> dalla lista. In cima trovi quelle che il controllo automatico giudica «ok»: di solito basta guardarle e approvarle.</li>'
      + '<li><b>Il modo più veloce</b>: «Disegna il centro (bordi automatici)», tocca 15-20 punti sul centro della pista seguendo il senso di marcia (più fitti nelle curve), poi «Fine disegno»: i due bordi li trovo io sulla foto. Tu controlli le curve e approvi. «Bordi automatici» si può ripetere anche su un tracciato già fatto.</li><li><b>Filtri ✅ ⚠️ ❌</b>: il mio controllo delle bozze. Parti da «✅ pronte»: basta un ultimo sguardo e Approva.</li><li><b>Guarda i colori</b>: rosso = bordi dell\'asfalto, tratteggio bianco = centro, freccia gialla = partenza e senso di marcia (se è sbagliata usa «Partenza qui» toccando il traguardo, o «Inverti senso»), azzurro = giri GPS veri (se qualcuno ha caricato file).</li>'
      + '<li><b>Controlla 3 cose</b>, zoomando sulle curve: il rosso sta sul bordo dell\'asfalto (cordoli compresi, non sul prato né sul paddock); il percorso è quello giusto (niente scorciatoie o corsia box); il senso di marcia è corretto. Dove ci sono, i giri azzurri devono stare dentro i bordi.</li>'
      + '<li><b>Se va bene</b>: tocca «Approva». Da quel momento l\'app usa questo tracciato per agganciare i giri dei piloti.</li>'
      + '<li><b>Se un bordo è sbagliato</b>: «Modifica bordi», avvicinati finché compaiono i punti bianchi, trascinali sul bordo vero (i vicini seguono dolcemente). Poi «Salva» o «Approva». «Annulla modifiche» torna com\'era.</li>'
      + '<li><b>Se il percorso è sbagliato o manca</b>: «Disegna» (o «Ridisegna»), imposta la larghezza, tocca la mappa lungo il <b>centro</b> della pista nel senso di marcia (un punto ogni 10-20 m, più fitti in curva; «Togli ultimo punto» se sbagli), poi «Fine disegno» e sistema i bordi.</li>'
      + '<li><b>Macro punti</b>: in «Modifica bordi» tocca «Macro punti». Compaiono punti gialli su entrata, corda e uscita di ogni curva (e qualche punto sui rettilinei): trascinandone uno sposti solo il tratto fino ai punti vicini. Puoi «+ Aggiungi macro punto» (tocchi vicino al bordo) o «− Togli macro punto» (tocchi il punto giallo); «Macro automatici» li rimette come all\'inizio. «Leviga dai macro punti» rifà i bordi lisci passando esattamente dai punti gialli: comodo dopo averli sistemati. I tuoi macro punti restano salvati con la pista. Con «Aggancio al bordo: sì», quando lasci un punto lo porto da solo sul bordo dell\'asfalto più vicino (cordolo compreso). Il cerchio giallo ✥ al centro sposta tutto il tracciato insieme, utile quando foto e GPS sono sfasati. Prima sistemi la forma con i macro punti, poi con «Punti fini» rifinisci i cordoli.</li>'
      + '<li><b>Gobbe o zig-zag sul bordo</b>: «Leviga qui» e tocca il tratto storto (anche più volte), oppure «Leviga tutto» per tutto il giro. Più ti avvicini con lo zoom, più punti compaiono per le correzioni fini.</li>'
      + '<li><b>Disegnare i bordi (più preciso)</b>: «Disegna i bordi», tocca lungo il bordo ESTERNO dell\'asfalto (sul cordolo) nel senso di marcia partendo dal traguardo, «Fine bordo 1»; poi lungo il bordo INTERNO, sempre nel senso di marcia e partendo all\'altezza del traguardo, «Fine bordo 2». Il centro lo calcolo io. Punti fitti in curva (ogni 2-4 m), radi sui rettilinei.</li>'
      + '<li><b>Cordoli</b>: fanno parte della pista. Il bordo va sul lato del cordolo verso il prato (bordo esterno della striscia bianco-rossa). Dove non c\'è cordolo: sul limite dell\'asfalto (la riga bianca resta dentro). Cordoli alti, salsicciotti, dissuasori: bordo sul lato pista. Vie di fuga asfaltate, box e raccordi: fuori, segui la linea del cordolo o della riga come se non ci fossero.</li>'
      + '<li><b>Pista coperta</b>: «È indoor» (dal satellite non si vede). <b>Pista che non c\'è più o doppia</b>: «Scarta».</li>'
      + '</ol><p class="muted" style="font-size:.85rem;margin:6px 0 0">Consiglio: parti dalle piste con giri azzurri (Lago, Frigole, Napoli, Cremona…): lì vedi subito se i bordi sono giusti.</p></details>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0 10px;padding:10px 12px;border:1px solid rgba(255,255,255,.15);border-radius:10px"><b style="margin-right:4px">Tutte le piste:</b>'
      + '<button class="btn" type="button" id="trGpsT" title="Allinea i giri GPS dei piloti su tutte le piste approvate">Allinea GPS su tutte</button>'
      + '<button class="btn p" type="button" id="trNuova">Nuova pista</button>'
      + '<button class="btn" type="button" id="trPdfT">Aggiorna tutte le schede PDF</button><span id="trTN" class="muted" style="font-size:.85rem;flex-basis:100%"></span></div>'
      + '<div class="chip" id="trF"></div><input id="trQ" type="search" placeholder="Cerca pista" style="margin:8px 0;max-width:320px">'
      + '<div class="trlay" style="display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:12px;align-items:start"><div id="trL" style="max-height:72vh;overflow:auto"><div class="vuoto">Carico le piste…</div></div>'
      + '<div><select id="trSel" style="width:100%;margin-bottom:6px;font-size:1rem;padding:6px"><option value="">Scegli una pista…</option></select><div id="trT" style="font-weight:700;margin-bottom:6px">Scegli una pista</div><div id="trM" style="height:68vh;border-radius:10px;overflow:hidden;background:#111"></div>'
      + '<div id="trMot"></div><div id="trB" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div><p id="trN" class="muted" style="font-size:.85rem"></p><div id="trInfo"></div></div></div>';
    if (window.matchMedia("(max-width:760px)").matches) { $(".trlay").style.gridTemplateColumns = "1fr"; $("#trL").style.display = "none"; }
    $("#trSel").onchange = function () { if (this.value) apri(this.value); };
    $("#trGpsT").onclick = function () { var b = this; b.disabled = true; allineaTutte().then(function () { b.disabled = false; }, function (e) { b.disabled = false; $("#trTN").textContent = "Errore: " + e.message; }); };
    $("#trPdfT").onclick = function () { aggiornaPdf(true); };
    $("#trNuova").onclick = function () { if (window.nuovaPistaBox) window.nuovaPistaBox(m); };
    await leaflet();
    MAP = L.map("trM", { maxZoom: 22, zoomControl: true });
    FOTO_L = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 22, maxNativeZoom: 19, className: "trFoto" }).addTo(MAP);
    fotoControllo();
    MAP.setView([42, 12.5], 6);
    var r = await db().from("tracciati").select("pista_id,stato,fonte,qualita,aggiornato,priorita,note").order("priorita",{ascending:true,nullsFirst:false});
    if (r.error) { $("#trL").innerHTML = '<div class="vuoto">' + esc(r.error.message) + '</div>'; return; }
    var NOMI = {}, CAT = {};
    try { var c = await db().from("cat_piste").select("id,nome,lat,lon,coord_precisione,paese,regione"); (c.data || []).forEach(function (e) { NOMI[e.id] = e.nome; CAT[e.id] = e; }); } catch (e) {}
    ST.righe = r.data || []; ST.nomi = NOMI; ST.cat = CAT;
    /* PISTE-05.1b: registro dal database, approvazione grafica e validazione GPS separate (se la funzione non c'è ancora, niente) */
    ST.reg = {}; try { var rg = await db().rpc("admin_registro_piste"); if (!rg.error) (rg.data || []).forEach(function (x) { ST.reg[x.pista_id] = x; }); } catch (e) {}
    /* PISTE-09: semaforo del motore delle piste (verde, giallo, rosso); se il motore non c'è ancora nel database, niente */
    ST.mot = window.KMOTORE ? await window.KMOTORE.stato(db()) : {};
    $("#trQ").oninput = function () { ST.q = this.value.toLowerCase(); lista(); };
    lista();
    MAP.on("zoomend", function () { if (ST.edit && ST.G) ridisegna(false); });
    MAP.on("click", function (e) { if (ST.startMode && ST.G) { partenzaQui(e.latlng); return; } if (ST.mpMode === "aggiungi" && ST.G) { aggiungiMacro(e.latlng); return; } if (ST.drawB) { ST.drawB[ST.drawB.fase === 1 ? "b1" : "b2"].push([e.latlng.lat, e.latlng.lng]); bozzaBordi(); } else if (ST.draw) { ST.draw.push([e.latlng.lat, e.latlng.lng]); disegnaBozza(); } else if (ST.liscia) levigaQui(e.latlng); });
  }
  function lista() {
    var stati = ["da controllare", "approvato", "manca", "indoor", "scartato", "tutte"], cnt = {};
    ST.righe.forEach(function (x) { cnt[x.stato] = (cnt[x.stato] || 0) + 1; });
    $("#trF").innerHTML = stati.map(function (s) { return '<button type="button" data-trf="' + s + '" aria-pressed="' + (ST.filtro === s) + '">' + s + (s !== "tutte" ? " (" + (cnt[s] || 0) + ")" : "") + '</button>'; }).join("");
    var CK = [["✅", "pronte"], ["⚠️", "da ritoccare"], ["❌", "da rifare"]];
    var ckn = function (e) { return ST.righe.filter(function (x) { return x.stato === "da controllare" && (x.note || "").indexOf(e) === 0; }).length; };
    $("#trF").innerHTML += '<span style="display:inline-block;width:10px"></span>' + CK.map(function (c) { return '<button type="button" data-trc="' + c[0] + '" aria-pressed="' + (ST.ck === c[0]) + '">' + c[0] + ' ' + c[1] + ' (' + ckn(c[0]) + ')</button>'; }).join("");
    /* i click si collegano dopo aver scritto tutta la riga dei filtri (innerHTML += ricrea i bottoni) */
    [].forEach.call(document.querySelectorAll("[data-trf]"), function (b) { b.onclick = function () { ST.filtro = b.dataset.trf; ST.ck = null; lista(); }; });
    [].forEach.call(document.querySelectorAll("[data-trc]"), function (b) { b.onclick = function () { ST.ck = ST.ck === b.dataset.trc ? null : b.dataset.trc; if (ST.ck) ST.filtro = "da controllare"; lista(); }; });
    var L2 = ST.righe.filter(function (x) { return (!ST.ck || (x.note || "").indexOf(ST.ck) === 0) && (ST.filtro === "tutte" || x.stato === ST.filtro) && (!ST.q || (x.pista_id + " " + (ST.nomi[x.pista_id] || "")).toLowerCase().indexOf(ST.q) >= 0); });
    // ordine di importanza: prima le piste dove girano i nostri piloti, poi Sicilia, poi campionati, poi il resto
    L2.sort(function (a, b) { return (a.priorita || 999) - (b.priorita || 999) || a.pista_id.localeCompare(b.pista_id); });
    /* raggruppo per regione (Italia) o paese (estero); i gruppi seguono la pista più importante che contengono */
    var PAESI = { IT: "Italia", AT: "Austria", BE: "Belgio", CH: "Svizzera", CZ: "Rep. Ceca", DE: "Germania", DK: "Danimarca", ES: "Spagna", FR: "Francia", GB: "Regno Unito", GG: "Guernsey", IM: "Isola di Man", JE: "Jersey", PL: "Polonia", PT: "Portogallo", SE: "Svezia", SK: "Slovacchia" };
    function gruppo(x) { var c = ST.cat[x.pista_id] || {}; if (!c.paese || c.paese === "IT") return c.regione || "Italia · altre"; return PAESI[c.paese] || c.paese; }
    var G = {}, ord = [];
    L2.forEach(function (x) { var g = gruppo(x); if (!G[g]) { G[g] = []; ord.push(g); } G[g].push(x); });
    var riga = function (x) { var q = x.qualita || {};
      return '<button type="button" class="btn ghost" data-trp="' + esc(x.pista_id) + '" style="display:block;width:100%;text-align:left;margin-bottom:4px' + (ST.pista === x.pista_id ? ';outline:2px solid #E1251B' : '') + '"><b>' + (x.priorita ? x.priorita + '. ' : '') + esc(ST.nomi[x.pista_id] || x.pista_id) + '</b><br><small class="muted">' + esc(x.stato) + ((ST.reg || {})[x.pista_id] && ST.reg[x.pista_id].bozza ? ' · bozza aperta' : '') + (q.esito ? ' · auto: ' + esc(q.esito) : '') + (window.KMOTORE && (ST.mot || {})[x.pista_id] && x.stato !== 'approvato' ? ' · ' + esc(window.KMOTORE.etichetta(ST.mot[x.pista_id])) : '') + '</small>' + (x.note ? '<br><small style="color:inherit;opacity:.85">' + esc(x.note.replace("Controllo Claude: ", "")) + '</small>' : '') + '</button>'; };
    var app = function (g) { return G[g].filter(function (x) { return x.stato === "approvato"; }).length; };
    $("#trL").innerHTML = L2.length ? ord.map(function (g) { return '<div style="margin:12px 0 6px;font:700 .8rem/1.2 var(--txt,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#E1251B">' + esc(g) + ' <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">· ' + G[g].length + ' piste · ' + app(g) + ' approvate</span></div>' + G[g].map(riga).join(""); }).join("") : '<div class="vuoto">Nessuna pista.</div>';
    [].forEach.call(document.querySelectorAll("[data-trp]"), function (b) { b.onclick = function () { apri(b.dataset.trp); }; });
    var sel = $("#trSel"); if (sel) sel.innerHTML = '<option value="">Scegli una pista… (' + L2.length + ')</option>' + ord.map(function (g) { return '<optgroup label="' + esc(g) + '">' + G[g].map(function (x) { var q = x.qualita || {}; return '<option value="' + esc(x.pista_id) + '"' + (ST.pista === x.pista_id ? ' selected' : '') + '>' + (x.priorita ? x.priorita + '. ' : '') + esc(ST.nomi[x.pista_id] || x.pista_id) + (x.stato === 'approvato' ? ' ✓' : '') + '</option>'; }).join("") + '</optgroup>'; }).join("");
  }
  async function apri(id) {
    ST.pista = id; ST.edit = false; ST.draw = null; ST.drawB = null; lista();
    var r = await db().from("tracciati").select("*").eq("pista_id", id).single();
    if (r.error) { $("#trN").textContent = r.error.message; return; }
    /* PISTE-05.3: la bozza sta in karting.tracciati_bozze, leggibile solo dagli admin (non più in tracciati, che è pubblica) */
    if (r.data.stato === "approvato") { try { var rb = await db().from("tracciati_bozze").select("dati,fonte,da_versione").eq("pista_id", id).maybeSingle(); r.data.bozza = !rb.error && rb.data && rb.data.dati ? rb.data : null; } catch (e) { r.data.bozza = null; } }
    if (ST.pista !== id) return;
    ST.row = r.data; ST.vista = null; ST.confApprova = null;
    /* PISTE-05.1b: su un approvato con la bozza aperta si lavora sulla bozza; l'ufficiale resta in azzurro tratteggiato */
    var bz = r.data.stato === "approvato" && r.data.bozza && r.data.bozza.dati ? r.data.bozza : null, DD = bz ? bz.dati : r.data.dati;
    ST.uff = bz && r.data.dati ? geo(r.data.dati) : null;
    ST.G = DD ? geo(DD) : null; ST.G0 = ST.G ? JSON.parse(JSON.stringify(ST.G)) : null; ST.mp = null; ST.mpMode = null;
    if (ST.G && DD.macro) { var MM = DD.macro, nE = ST.G.E1.length; ST.mp = { E1: (MM.E1 || []).map(function (f) { return Math.round(f * nE) % nE; }), E2: (MM.E2 || []).map(function (f) { return Math.round(f * nE) % nE; }) }; }
    var q = r.data.qualita || {};
    $("#trN").textContent = r.data.note || "";
    var RG = (ST.reg || {})[id];
    $("#trT").textContent = (ST.nomi[id] || id) + " · " + (r.data.stato === "approvato" ? "grafica approvata" : r.data.stato) + (RG ? " · " + RG.validazione_gps : "") + (r.data.finita ? " · finita" : "") + (bz ? " · bozza aperta" : "") + (ST.G ? " · " + Math.round(DD.L) + " m" : "") + (q.larghezza_med ? " · larghezza " + q.larghezza_med + " m" : "");
    ST.confFinita = null; if (ST.storico) storico();
    ST.gps = [];
    try { var g = await db().rpc("admin_gps_pista", { p_pista: ALIAS_GPS[id] || id, p_step: 2 }); if (!g.error) ST.gps = (g.data || []).slice(0, 25).map(function (x) { return x.punti.split(";").map(function (s) { var a = s.split(" "); return [a[0] / 1e6, a[1] / 1e6]; }); }); } catch (e) {}
    /* giri GPS dei piloti: tengo gli originali e mostro quelli allineati alla pista (tracciati.gps_corr) */
    ST.gpsRaw = ST.gps; applicaGps();
    var gc = r.data.gps_corr;
    if (gc && ST.gps.length) $("#trN").textContent = (r.data.note ? r.data.note + " · " : "") + "Giri GPS dei piloti allineati alla pista (spostati di " + Math.round(Math.hypot(gc.dx, gc.dy) * 10) / 10 + " m; fuori pista " + gc.fuori_prima + "% → " + gc.fuori_dopo + "%)."
    if (bz) $("#trN").textContent = "Bozza aperta" + (bz.da_versione ? " (dalla versione " + bz.da_versione + " dello storico)" : "") + ": in rosso la bozza, in azzurro tratteggiato la versione approvata che l'app usa ancora. «Approva la bozza» la rende ufficiale, «Scarta bozza» la butta.";
    ridisegna(true); bottoni(); info(); motore();
    /* ADM-02: bozza senza disegno ma con il traguardo messo in «Nuova pista»: lo mostro per disegnare da lì */
    var tg = r.data.traguardo;
    if (!ST.G && tg && tg.a && tg.b) { LAY.push(L.polyline([tg.a, tg.b], { color: "#FFD400", weight: 4 }).addTo(MAP)); MAP.setView([(tg.a[0] + tg.b[0]) / 2, (tg.a[1] + tg.b[1]) / 2], 18);
      $("#trN").textContent = (r.data.note ? r.data.note + " · " : "") + "In giallo il traguardo messo in «Nuova pista» (largo " + tg.larghezza_m + " m, direzione " + tg.dir_gradi + "°): parti da lì a disegnare il centro nel senso di marcia."; }
  }
  /* ---- PISTE-09 · motore delle piste: semaforo, motivo, punti da guardare, «Usa la proposta del motore» ---- */
  function motore() {
    if (!window.KMOTORE) return;
    var id = ST.pista, m = (ST.mot || {})[id];
    ST.zoneMot = window.KMOTORE.zone(MAP, L, ST.row && ST.row.stato !== "approvato" ? m : null, ST.zoneMot);
    window.KMOTORE.pannello($("#trMot"), { db: db(), pista: id, row: ST.row, m: m,
      carica: function (dati) { ST.G = geo(dati); ST.mp = null; ST.mod = true; ST.edit = false; ridisegna(true); bottoni(); },
      aggiorna: async function () { ST.mot = await window.KMOTORE.stato(db()); if (ST.pista === id) { motore(); lista(); } } });
  }
  /* ---- Info della pista: la «bibbia». Tutto quello che pubblichiamo (schede, articoli, reel) parte da qui ---- */
  var CAT_CAMPI = "id,nome,citta,regione,paese,indirizzo,lunghezza_m,fonte_lunghezza,larghezza_m,senso,omologazione,valida_fino,sito,fonte,record,note";
  function misure() {
    var J = ST.row && ST.row.dati; if (!J || !J.c) return null;
    var n = J.c.length, a = 0, w = 0;
    for (var i = 0; i < n; i++) { var p = J.c[i], q = J.c[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; w += (J.w1[i] + J.w2[i]) / 10; }
    return { L: Math.round(J.L || 0), larg: Math.round(w / n * 10) / 10, senso: a < 0 ? "clockwise" : "anticlockwise" };
  }
  async function info() {
    var box = $("#trInfo"); if (!box) return; var id = ST.pista;
    box.innerHTML = '<p class="muted">Carico le info della pista…</p>';
    var r = await db().from("cat_piste").select(CAT_CAMPI).eq("id", id).single();
    if (ST.pista !== id) return;
    if (r.error) { box.innerHTML = '<p class="muted">Info pista: ' + esc(r.error.message) + '</p>'; return; }
    var P = r.data, M = misure(), REC = Array.isArray(P.record) ? P.record.slice() : [];
    var SENSO = { clockwise: "orario", anticlockwise: "antiorario" };
    var NOMI_R = { categoria: "Categoria", tempo: "Tempo", pilota: "Pilota", telaio_motore: "Telaio-motore", data: "Data", fonte: "Fonte (link)" };
    var PH_R = { categoria: "KZ2", tempo: "44.624", data: "2026-03-06", fonte: "https://…" };
    var inp = function (k, lab, v, typ, ph, w) {
      return '<label style="display:flex;flex-direction:column;gap:3px;font-size:.8rem;min-width:0' + (w ? ';grid-column:span ' + w : '') + '"><span class="muted">' + lab + '</span>'
        + '<input data-ip="' + k + '" type="' + (typ || "text") + '" value="' + esc(v == null ? "" : v) + '" placeholder="' + esc(ph || "") + '" style="width:100%"></label>';
    };
    var recRow = function (x, i) {
      return '<div data-rr="' + i + '" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;align-items:end;margin-bottom:8px;padding-bottom:8px;border-bottom:1px dashed rgba(255,255,255,.12)">'
        + ["categoria", "tempo", "pilota", "telaio_motore", "data", "fonte"].map(function (k) {
          return '<label style="display:flex;flex-direction:column;gap:3px;font-size:.75rem;min-width:0"><span class="muted">' + NOMI_R[k] + '</span><input data-rk="' + k + '" value="' + esc(x[k] || "") + '" placeholder="' + (PH_R[k] || "") + '" style="width:100%"></label>';
        }).join("")
        + '<button class="btn ghost" type="button" data-rx="' + i + '">Togli</button></div>';
    };
    box.innerHTML = '<div style="margin-top:14px;padding:14px;border:1px solid rgba(255,255,255,.15);border-radius:12px">'
      + '<h3 style="margin:0 0 4px">Info della pista</h3><p class="muted" style="margin:0 0 10px;font-size:.82rem">Da qui partono schede da stampare, articoli e reel. Scrivi solo dati con una fonte. Traguardo e senso di marcia sono quelli del tracciato qui sopra. La parte tecnica del kart non si tocca qui.</p>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">'
      + inp("nome", "Nome", P.nome) + inp("citta", "Città (provincia)", P.citta, "text", "Partinico (PA)") + inp("regione", "Regione", P.regione)
      + inp("indirizzo", "Indirizzo", P.indirizzo, "text", "Contrada …, CAP Città") + inp("sito", "Sito della pista", P.sito, "url", "https://…")
      + inp("lunghezza_m", "Lunghezza ufficiale (m)", P.lunghezza_m, "number") + inp("fonte_lunghezza", "Fonte della lunghezza", P.fonte_lunghezza || (P.lunghezza_m ? P.fonte : ""), "text", "link, oppure «misura KartLab»")
      + inp("larghezza_m", "Larghezza (m)", P.larghezza_m, "text", "es. 9 oppure 8-10")
      + inp("omologazione", "Omologazione", P.omologazione, "text", "ACI Sport, CIK-FIA (licenza …)") + inp("valida_fino", "Omologazione valida fino a", P.valida_fino, "date") + inp("fonte", "Fonte generale", P.fonte, "text", "https://…")
      + '</div>'
      + (M ? '<p style="margin:10px 0 0;font-size:.85rem">Dal tracciato: <b>' + M.L + ' m</b> sul centro pista · larghezza media <b>' + M.larg + ' m</b> · senso di marcia <b>' + SENSO[M.senso] + '</b> (traguardo e freccia gialla). '
        + '<button class="btn ghost" type="button" id="ipUsa">Usa la misura del tracciato dove manca</button></p>' : '')
      + '<h4 style="margin:16px 0 6px">Record per categoria</h4><div id="ipRec"></div>'
      + '<button class="btn ghost" type="button" id="ipAdd">+ Aggiungi record</button>'
      + '<div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap"><button class="btn p" type="button" id="ipSalva">Salva le info</button><span id="ipEsito" class="muted" style="font-size:.85rem"></span></div></div>';
    var leggiRec = function () {
      return [].map.call(box.querySelectorAll("[data-rr]"), function (rr) { var o = {}; [].forEach.call(rr.querySelectorAll("[data-rk]"), function (e) { var v = e.value.trim(); if (v) o[e.dataset.rk] = v; }); return o; })
        .filter(function (o) { return Object.keys(o).length; });
    };
    var disegnaRec = function () {
      $("#ipRec").innerHTML = REC.length ? REC.map(recRow).join("") : '<p class="muted" style="font-size:.82rem">Nessun record. Aggiungine uno solo con la fonte (sito della pista, ACI Sport, CIK-FIA, WSK…).</p>';
      [].forEach.call(box.querySelectorAll("[data-rx]"), function (b) { b.onclick = function () { REC = leggiRec(); REC.splice(+b.dataset.rx, 1); disegnaRec(); }; });
    };
    disegnaRec();
    $("#ipAdd").onclick = function () { REC = leggiRec(); REC.push({}); disegnaRec(); };
    var q = function (k) { return box.querySelector('[data-ip="' + k + '"]'); };
    if (M) $("#ipUsa").onclick = function () {
      if (!q("lunghezza_m").value) { q("lunghezza_m").value = M.L; q("fonte_lunghezza").value = "misura KartLab sul centro pista"; }
      if (!q("larghezza_m").value) q("larghezza_m").value = M.larg;
      $("#ipEsito").textContent = "Messa la misura del tracciato dove mancava il dato. Salva per tenerla.";
    };
    $("#ipSalva").onclick = async function () {
      var up = {};
      [].forEach.call(box.querySelectorAll("[data-ip]"), function (e) { var v = e.value.trim(); up[e.dataset.ip] = v === "" ? null : (e.type === "number" ? Number(v) : v); });
      if (up.lunghezza_m != null) up.lunghezza_m = Math.round(up.lunghezza_m);
      var R2 = leggiRec();
      if (R2.some(function (o) { return !o.categoria || !o.tempo || !o.fonte; })) { $("#ipEsito").textContent = "Ogni record deve avere categoria, tempo e fonte."; return; }
      if (up.lunghezza_m != null && !up.fonte_lunghezza) { $("#ipEsito").textContent = "Scrivi da dove viene la lunghezza (link o «misura KartLab»)."; return; }
      if (!up.nome) { $("#ipEsito").textContent = "Il nome non può essere vuoto."; return; }
      up.record = R2;
      if (M) up.senso = M.senso; // il senso di marcia lo decide il tracciato
      up.updated_at = new Date().toISOString();
      $("#ipEsito").textContent = "Salvo…";
      var w = await db().from("cat_piste").update(up).eq("id", id);
      $("#ipEsito").textContent = w.error ? "Errore: " + w.error.message : "Salvato. Schede, articoli e reel useranno questi dati.";
      if (!w.error) { ST.nomi[id] = up.nome; REC = R2; }
    };
  }
  function ridisegna(fit) {
    pulisci();
    ST.gps.forEach(function (p) { LAY.push(L.polyline(p, { color: "#4FC3F7", weight: 1, opacity: .7 }).addTo(MAP)); });
    if (ST.G) {
      LAY.push(L.polyline(ST.G.E1.concat([ST.G.E1[0]]), { color: "#FF2D2D", weight: 2 }).addTo(MAP));
      LAY.push(L.polyline(ST.G.E2.concat([ST.G.E2[0]]), { color: "#FF2D2D", weight: 2 }).addTo(MAP));
      var C = ST.G.E1.map(function (a, i) { return [(a[0] + ST.G.E2[i][0]) / 2, (a[1] + ST.G.E2[i][1]) / 2]; });
      LAY.push(L.polyline(C, { color: "#fff", weight: 1, dashArray: "4 6", opacity: .8 }).addTo(MAP));
      var i8 = Math.min(8, C.length - 1), d = L.polyline([C[0], C[i8]], { color: "#FFD600", weight: 5 }).addTo(MAP); LAY.push(d); // partenza e senso di marcia
      (function () { var kx = 111320 * Math.cos(C[0][0] * Math.PI / 180), ky = 110574, dx = (C[i8][1] - C[0][1]) * kx, dy = (C[i8][0] - C[0][0]) * ky, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s3 = 3.5;
        var ala = function (sg) { var ax = -ux * s3 + sg * -uy * s3 * 0.7, ay = -uy * s3 + sg * ux * s3 * 0.7; return [C[i8][0] + ay / ky, C[i8][1] + ax / kx]; };
        LAY.push(L.polyline([ala(1), C[i8], ala(-1)], { color: "#FFD600", weight: 5 }).addTo(MAP));
        LAY.push(L.circleMarker(C[0], { radius: 5, color: "#0E1012", weight: 2, fillColor: "#FFD600", fillOpacity: 1 }).bindTooltip("Partenza").addTo(MAP)); })();
      if (fit) MAP.fitBounds(L.latLngBounds(ST.G.E1.concat(ST.G.E2)).pad(0.08));
      if (ST.edit) { if (MAP.getZoom() >= (ST.scala === "macro" ? 16 : 18)) maniglie(); else $("#trN").textContent = "Avvicinati (zoom) per vedere i punti da spostare."; }
    } else if (fit) {
      var e = ST.cat[ST.pista];
      if (ST.gps.length) MAP.fitBounds(L.latLngBounds([].concat.apply([], ST.gps)).pad(0.1)); else if (e && e.lat) MAP.setView([e.lat, e.lon], 16);
    }
    if (ST.draw) disegnaBozza();
    [[ST.uff, "#00E5FF", "Versione approvata (quella che usa l'app)"], [ST.vista && ST.vista.G, "#B388FF", ST.vista && ("Versione " + ST.vista.n + " dello storico")]].forEach(function (o) {
      if (!o[0]) return; ["E1", "E2"].forEach(function (k) { LAY.push(L.polyline(o[0][k].concat([o[0][k][0]]), { color: o[1], weight: 2, dashArray: "6 6", opacity: .9, interactive: false }).bindTooltip(o[2]).addTo(MAP)); }); });
  }
  function maniglie() {
    var z = MAP.getZoom(), macro = ST.scala === "macro", passo = macro ? 25 : (z >= 21 ? 2 : z >= 20 ? 3 : z >= 19 ? 4 : 6), RAG = macro ? 25 : passo * 2, DIM = macro ? 18 : 12;
    // macro: una maniglia al centro per spostare tutto il tracciato (foto e GPS a volte sono sfasati di qualche metro)
    if (macro) {
      var cl = ST.G.E1.concat(ST.G.E2), c0 = [cl.reduce(function (a, q) { return a + q[0]; }, 0) / cl.length, cl.reduce(function (a, q) { return a + q[1]; }, 0) / cl.length];
      var mt = L.marker(c0, { draggable: true, icon: L.divIcon({ className: "", iconSize: [28, 28], html: '<span title="Sposta tutto" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#FFD600;color:#111;font:700 16px/1 sans-serif;margin:-14px 0 0 -14px;border:2px solid #111">✥</span>' }) }).addTo(MAP);
      var b0 = null;
      mt.on("dragstart", function () { b0 = { E1: ST.G.E1.map(function (q) { return q.slice(); }), E2: ST.G.E2.map(function (q) { return q.slice(); }) }; });
      mt.on("drag", function (ev) { var p = ev.target.getLatLng(), dla = p.lat - c0[0], dlo = p.lng - c0[1];
        ["E1", "E2"].forEach(function (k, kk) { ST.G[k].forEach(function (q, i) { q[0] = b0[k][i][0] + dla; q[1] = b0[k][i][1] + dlo; }); LAY[ST.gps.length + kk].setLatLngs(ST.G[k].concat([ST.G[k][0]])); }); });
      mt.on("dragend", function () { ST.mod = true; ridisegna(false); });
      LAY.push(mt);
      // 8/11/2026: maniglia ⟲ per ruotare tutto il tracciato attorno al centro (planimetrie e mappe che non hanno il nord giusto)
      var kxr = 111320 * Math.cos(c0[0] * Math.PI / 180), kyr = 110574;
      var rag = cl.reduce(function (a, q) { return Math.max(a, Math.hypot((q[1] - c0[1]) * kxr, (q[0] - c0[0]) * kyr)); }, 0) + 12;
      var hr = [c0[0], c0[1] + rag / kxr];
      var mr = L.marker(hr, { draggable: true, icon: L.divIcon({ className: "", iconSize: [28, 28], html: '<span title="Ruota tutto" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#FFD600;color:#111;font:700 17px/1 sans-serif;margin:-14px 0 0 -14px;border:2px solid #111">⟲</span>' }) }).addTo(MAP);
      var r0 = null, a0 = 0;
      mr.on("dragstart", function () { r0 = { E1: ST.G.E1.map(function (q) { return q.slice(); }), E2: ST.G.E2.map(function (q) { return q.slice(); }) }; a0 = Math.atan2((hr[0] - c0[0]) * kyr, (hr[1] - c0[1]) * kxr); });
      mr.on("drag", function (ev) {
        var p = ev.target.getLatLng(), a = Math.atan2((p.lat - c0[0]) * kyr, (p.lng - c0[1]) * kxr) - a0, co = Math.cos(a), si = Math.sin(a);
        ["E1", "E2"].forEach(function (k, kk) { ST.G[k].forEach(function (q, i) { var x = (r0[k][i][1] - c0[1]) * kxr, y = (r0[k][i][0] - c0[0]) * kyr; q[1] = c0[1] + (x * co - y * si) / kxr; q[0] = c0[0] + (x * si + y * co) / kyr; }); LAY[ST.gps.length + kk].setLatLngs(ST.G[k].concat([ST.G[k][0]])); });
        var g = Math.round(a * 1800 / Math.PI) / 10; $("#trN").textContent = "Rotazione: " + Math.abs(g).toLocaleString("it-IT") + "° " + (g > 0 ? "in senso antiorario" : g < 0 ? "in senso orario" : "");
      });
      mr.on("dragend", function () { ST.mod = true; ridisegna(false); });
      LAY.push(mr);
    }
    [["E1", "#FF2D2D"], ["E2", "#FF2D2D"]].forEach(function (q) {
      var E = ST.G[q[0]], ALT = ST.G[q[0] === "E1" ? "E2" : "E1"];
      if (macro) { if (!ST.mp) ST.mp = {}; if (!ST.mp[q[0]]) ST.mp[q[0]] = puntiChiave(E); }
      var IDX = macro ? ST.mp[q[0]].slice().sort(function (x, y) { return x - y; }) : (function () { var o = []; for (var i = 0; i < E.length; i += passo) o.push(i); return o; })();
      IDX.forEach(function (i, ki) {
        var mk = L.marker(E[i], { draggable: true, icon: L.divIcon({ className: "", iconSize: [DIM, DIM], html: '<span style="display:block;width:' + DIM + 'px;height:' + DIM + 'px;border-radius:50%;background:' + (macro ? '#FFD600' : '#fff') + ';border:2px solid ' + q[1] + ';margin:-' + DIM / 2 + 'px 0 0 -' + DIM / 2 + 'px"></span>' }) }).addTo(MAP);
        var p0 = null, n = E.length;
        // un macro punto muove solo il tratto fino ai macro punti vicini (prima e dopo), con una curva dolce
        var ia = macro ? IDX[(ki - 1 + IDX.length) % IDX.length] : i - RAG, ib = macro ? IDX[(ki + 1) % IDX.length] : i + RAG;
        var la = ((i - ia) % n + n) % n || RAG, lb = ((ib - i) % n + n) % n || RAG;
        var peso = function (k) { return k <= 0 ? 0.5 - 0.5 * Math.cos(Math.PI * (k + la) / la) : 0.5 + 0.5 * Math.cos(Math.PI * k / lb); };
        var muovi = function (dla, dlo) { for (var k = -la + 1; k < lb; k++) { var j = (i + k + n) % n, w = peso(k); if (!E[j].__b) E[j].__b = E[j].slice(); E[j][0] = E[j].__b[0] + dla * w; E[j][1] = E[j].__b[1] + dlo * w; } };
        if (macro) mk.on("click", function () { if (ST.mpMode !== "togli") return; if (ST.mp[q[0]].length <= 3) { $("#trN").textContent = "Servono almeno 3 macro punti per bordo."; return; } ST.mp[q[0]] = ST.mp[q[0]].filter(function (x) { return x !== i; }); ST.mpCambiati = true; ridisegna(false); $("#trN").textContent = "Macro punto tolto. Tocca altri punti gialli da togliere, oppure «Fine»."; });
        mk.on("dragstart", function () { p0 = E[i].slice(); });
        mk.on("drag", function (ev) { var p = ev.target.getLatLng(); muovi(p.lat - p0[0], p.lng - p0[1]); LAY[ST.gps.length + (q[0] === "E1" ? 0 : 1)].setLatLngs(E.concat([E[0]])); });
        mk.on("dragend", async function (ev) {
          var p = ev.target.getLatLng(), msg = "";
          if (ST.aggancio !== false) {
            try {
              var c = [(E[i][0] + ALT[i][0]) / 2, (E[i][1] + ALT[i][1]) / 2], s = await aggancia([p.lat, p.lng], c);
              if (s) { muovi(s.p[0] - p0[0], s.p[1] - p0[1]); msg = s.d > 0.05 ? "Agganciato al bordo dell'asfalto (spostato di " + Math.round(s.d * 100) + " cm)." : "Già sul bordo dell'asfalto."; }
              else msg = "Bordo non chiaro sulla foto qui: lasciato dove l'hai messo.";
            } catch (e) { msg = ""; }
          }
          E.forEach(function (x) { delete x.__b; }); leviga(E, i, macro ? 4 : passo * 3, 1); ST.mod = true; ridisegna(false); if (msg) $("#trN").textContent = msg;
        });
        LAY.push(mk);
      });
    });
  }
  /* leviga dai macro punti: tra un macro punto e l'altro il bordo diventa una curva liscia che passa esattamente per i punti gialli */
  function levigaMacro(k) {
    var E = ST.G[k], n = E.length; if (!ST.mp) ST.mp = {}; if (!ST.mp[k]) ST.mp[k] = puntiChiave(E);
    var I = ST.mp[k].slice().sort(function (x, y) { return x - y; }); if (I.length < 3) return;
    var kx = 111320 * Math.cos(E[0][0] * Math.PI / 180), ky = 110574, m = function (q) { return [q[1] * kx, q[0] * ky]; }, ll = function (v) { return [v[1] / ky, v[0] / kx]; };
    var P = I.map(function (i) { return m(E[i]); }), K = I.length, out = E.map(function (q) { return q.slice(); });
    var tj = function (ti, a, b) { return ti + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || ti + 1e-3; };
    for (var s0 = 0; s0 < K; s0++) {
      var p0 = P[(s0 - 1 + K) % K], p1 = P[s0], p2 = P[(s0 + 1) % K], p3 = P[(s0 + 2) % K];
      var t0 = 0, t1 = tj(t0, p0, p1), t2 = tj(t1, p1, p2), t3 = tj(t2, p2, p3);
      var a = I[s0], len = ((I[(s0 + 1) % K] - a) % n + n) % n || n;
      for (var j = 0; j < len; j++) {
        var t = t1 + (t2 - t1) * j / len, L = function (pa, pb, ta, tb) { var w = (tb - t) / ((tb - ta) || 1e-9); return [pa[0] * w + pb[0] * (1 - w), pa[1] * w + pb[1] * (1 - w)]; };
        var A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3), C = L(B1, B2, t1, t2);
        out[(a + j) % n] = ll(C);
      }
    }
    for (var i = 0; i < n; i++) { E[i][0] = out[i][0]; E[i][1] = out[i][1]; }
  }
  /* quanto vicino al bordo devi toccare: 16 pixel dello schermo, almeno 4 m */
  function tolleranza(lat) { return Math.max(4, 16 * 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, MAP.getZoom())); }
  function aggiungiMacro(ll) {
    var best = null;
    ["E1", "E2"].forEach(function (k) { ST.G[k].forEach(function (q, i) { var d = Math.hypot((q[0] - ll.lat) * 110574, (q[1] - ll.lng) * 111320 * Math.cos(q[0] * Math.PI / 180)); if (!best || d < best[0]) best = [d, k, i]; }); });
    if (!best || best[0] > tolleranza(ll.lat)) { $("#trN").textContent = "Tocca più vicino a un bordo rosso per aggiungere il punto."; return; }
    if (!ST.mp) ST.mp = {}; if (!ST.mp[best[1]]) ST.mp[best[1]] = puntiChiave(ST.G[best[1]]);
    var A = ST.mp[best[1]], n = ST.G[best[1]].length;
    if (A.some(function (x) { var d = Math.abs(x - best[2]); return Math.min(d, n - d) < 3; })) { $("#trN").textContent = "C'è già un macro punto lì vicino."; return; }
    A.push(best[2]); ST.mpCambiati = true; ridisegna(false); $("#trN").textContent = "Macro punto aggiunto. Tocca ancora vicino al bordo per aggiungerne altri, oppure «Fine».";
  }
  /* macro punti "intelligenti": entrata, corda e uscita di ogni curva, più qualche punto sui rettilinei (al massimo ogni 45 m) */
  function puntiChiave(E) {
    var n = E.length, kx = 111320 * Math.cos(E[0][0] * Math.PI / 180), ky = 110574, M = E.map(function (q) { return [q[1] * kx, q[0] * ky]; }), K = new Float64Array(n), h = 5;
    for (var i = 0; i < n; i++) {
      var a = M[(i - h + n) % n], b = M[i], c = M[(i + h) % n], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
      K[i] = 2 * Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (ab * bc * ca + 1e-9);
    }
    var S = new Float64Array(n); for (var j = 0; j < n; j++) { var t = 0; for (var k = -4; k <= 4; k++) t += K[(j + k + n) % n]; S[j] = t / 9; }
    var soglia = 1 / 28, scelti = [];
    for (var i2 = 0; i2 < n; i2++) {
      var pr = S[(i2 - 1 + n) % n], nx = S[(i2 + 1) % n];
      if (S[i2] > soglia && S[i2] >= pr && S[i2] >= nx) scelti.push(i2);                    // corda
      if ((pr < soglia) !== (S[i2] < soglia)) scelti.push(i2);                              // entrata o uscita
    }
    scelti.sort(function (x, y) { return x - y; });
    var out = []; scelti.forEach(function (x) { if (!out.length || x - out[out.length - 1] >= 14) out.push(x); });
    if (out.length > 1 && n - out[out.length - 1] + out[0] < 14) out.pop();
    if (!out.length) out = [0];
    var pieni = []; for (var q = 0; q < out.length; q++) { var u = out[q], v = q + 1 < out.length ? out[q + 1] : out[0] + n; pieni.push(u); var g = v - u; if (g > 45) { var m = Math.ceil(g / 45); for (var r = 1; r < m; r++) pieni.push(Math.round(u + g * r / m) % n); } }
    return pieni.sort(function (x, y) { return x - y; }).filter(function (x, k, A) { return k === 0 || x !== A[k - 1]; });
  }
  /* aggancio al bordo vero: guardo la foto lungo la linea centro -> punto e cerco dove l'asfalto (o il cordolo) finisce */
  var TILES = {};
  function tile(z, x, y) {
    var k = z + "/" + x + "/" + y; if (TILES[k]) return TILES[k];
    return (TILES[k] = new Promise(function (ok) { var im = new Image(); im.crossOrigin = "anonymous"; im.onload = function () { var c = document.createElement("canvas"); c.width = c.height = 256; var x2 = c.getContext("2d", { willReadFrequently: true }); x2.drawImage(im, 0, 0); try { ok(x2.getImageData(0, 0, 256, 256).data); } catch (e) { ok(null); } }; im.onerror = function () { ok(null); }; im.src = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" + z + "/" + y + "/" + x; }));
  }
  async function pixel(la, lo) {
    var z = 19, n = Math.pow(2, z), X = (lo + 180) / 360 * n, r = la * Math.PI / 180, Y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
    var D = await tile(z, Math.floor(X), Math.floor(Y)); if (!D) return null;
    var px = Math.min(255, Math.floor((X - Math.floor(X)) * 256)), py = Math.min(255, Math.floor((Y - Math.floor(Y)) * 256)), o = (py * 256 + px) * 4;
    return [D[o], D[o + 1], D[o + 2]];
  }
  async function aggancia(p, c) {
    var kx = 111320 * Math.cos(c[0] * Math.PI / 180), ky = 110574, ux = (p[1] - c[1]) * kx, uy = (p[0] - c[0]) * ky, d0 = Math.hypot(ux, uy);
    if (d0 < 1.5 || d0 > 15) return null; ux /= d0; uy /= d0;
    var at = function (t) { return [c[0] + uy * t / ky, c[1] + ux * t / kx]; };
    var media = async function (t0, t1) { var s = [0, 0, 0], k = 0; for (var t = t0; t <= t1; t += 0.3) { var v = await pixel.apply(null, at(t)); if (v) { s[0] += v[0]; s[1] += v[1]; s[2] += v[2]; k++; } } return k ? [s[0] / k, s[1] / k, s[2] / k] : null; };
    var dentro = await media(Math.max(0, d0 - 4), Math.max(0.6, d0 - 2.5)), fuori = await media(d0 + 2.5, d0 + 4);
    if (!dentro || !fuori) return null;
    var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, D = dist(dentro, fuori);
    if (D < 18) return null;                                                                    // foto senza contrasto: non tocco niente
    var cordolo = function (v) { return (v[0] - v[1] > 45 && v[0] > 120) || (v[0] > 200 && v[1] > 200 && v[2] > 200); };
    var prec = 0, best = null;
    for (var t = d0 - 2.5; t <= d0 + 2.5; t += 0.15) {
      var v = await pixel.apply(null, at(t)); if (!v) continue;
      var f = cordolo(v) ? 0 : Math.min(1.5, dist(v, dentro) / D);
      var fm = prec * 0.5 + f * 0.5; prec = fm;
      if (fm > 0.55) { best = t - 0.15; break; }
    }
    if (best == null) return null;
    return { p: at(best), d: Math.abs(best - d0) };
  }
  /* bordi automatici: ogni 3 punti cerco sulla foto dove finisce l'asfalto (cordolo compreso), due passate, poi interpolo e levigo */
  async function bordiAuto() {
    if (!ST.G || ST.auto) return; ST.auto = true; bottoni();
    var G = ST.G, n = G.E1.length, PASSO = 3, presi = 0, prove = 0;
    try {
      for (var pass = 0; pass < 2; pass++) {
        var C = centro();
        for (var si = 0; si < 2; si++) {
          var E = si ? G.E2 : G.E1, D = new Array(n), noti = [];
          for (var i = 0; i < n; i += PASSO) {
            if (i % 60 === 0) $("#trN").textContent = "Cerco i bordi sulla foto… passata " + (pass + 1) + "/2, bordo " + (si + 1) + "/2, " + Math.round(i / n * 100) + "%";
            prove++; var r = await aggancia(E[i], C[i]);
            if (r) { D[i] = [r.p[0] - E[i][0], r.p[1] - E[i][1]]; noti.push(i); presi++; }
          }
          if (noti.length < 4) continue;
          for (var q = 0; q < noti.length; q++) {
            var a0 = noti[q], b0 = noti[(q + 1) % noti.length], L = ((b0 - a0) + n) % n || n;
            for (var k = 0; k < L; k++) { var j = (a0 + k) % n, t = k / L; E[j] = [E[j][0] + D[a0][0] * (1 - t) + D[b0][0] * t, E[j][1] + D[a0][1] * (1 - t) + D[b0][1] * t]; }
          }
          leviga(E, -1, 0, 2);
        }
      }
      var kx = 111320 * Math.cos(G.E1[0][0] * Math.PI / 180), ky = 110574, C2 = centro();
      for (var z = 0; z < n; z++) [G.E1, G.E2].forEach(function (E) { var dx = (E[z][1] - C2[z][1]) * kx, dy = (E[z][0] - C2[z][0]) * ky, d = Math.hypot(dx, dy) || 1, d2 = Math.max(2, Math.min(8, d)); if (d2 !== d) E[z] = [C2[z][0] + dy / d * d2 / ky, C2[z][1] + dx / d * d2 / kx]; });
      ST.mod = true; ST.mp = null; ST.mpCambiati = true;
      $("#trN").textContent = "Bordi automatici fatti: trovati sulla foto " + Math.round(presi / Math.max(1, prove) * 100) + "% dei punti. Controlla curva per curva (Macro punti per correggere) e poi Salva o Approva.";
    } catch (e) { $("#trN").textContent = "Bordi automatici non riusciti: " + (e.message || e); }
    ST.auto = false; ridisegna(false); bottoni();
  }
  /* toglie le gobbe: media mobile 1-2-1 ripetuta, solo attorno al punto i (±r) oppure su tutto il bordo (i<0) */
  function leviga(E, i, r, volte) {
    var n = E.length;
    for (var v = 0; v < volte; v++) {
      var C = E.map(function (q) { return q.slice(); });
      for (var k = (i < 0 ? 0 : -r); k <= (i < 0 ? n - 1 : r); k++) {
        var j = i < 0 ? k : (i + k + n) % n, a = C[(j - 1 + n) % n], b = C[(j + 1) % n];
        var w = i < 0 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * k / (r + 1));
        E[j][0] = C[j][0] * (1 - w) + w * (a[0] + 2 * C[j][0] + b[0]) / 4; E[j][1] = C[j][1] * (1 - w) + w * (a[1] + 2 * C[j][1] + b[1]) / 4;
      }
    }
  }
  function levigaQui(ll) {
    if (!ST.G) return;
    var best = null;
    ["E1", "E2"].forEach(function (k) { ST.G[k].forEach(function (q, i) { var d = Math.hypot((q[0] - ll.lat) * 110574, (q[1] - ll.lng) * 111320 * Math.cos(q[0] * Math.PI / 180)); if (!best || d < best[0]) best = [d, k, i]; }); });
    if (!best || best[0] > tolleranza(ll.lat)) { $("#trN").textContent = "Tocca più vicino al bordo rosso."; return; }
    leviga(ST.G[best[1]], best[2], 10, 6); ST.mod = true; ridisegna(false);
    $("#trN").textContent = "Levigato attorno al punto toccato. Tocca altri punti, oppure «Fine leviga».";
  }
  function disegnaBozza() {
    if (ST.bozza) { ST.bozza.forEach(function (l) { MAP.removeLayer(l); }); }
    ST.bozza = [];
    if (ST.draw.length) ST.bozza.push(L.polyline(ST.draw, { color: "#FFD600", weight: 3 }).addTo(MAP));
    ST.draw.forEach(function (p) { ST.bozza.push(L.circleMarker(p, { radius: 3, color: "#FFD600" }).addTo(MAP)); });
    $("#trN").textContent = "Disegno: " + ST.draw.length + " punti, " + Math.round(lunghezza(ST.draw)) + " m. Tocca lungo il CENTRO della pista nel senso di marcia, poi «Fine disegno».";
  }
  /* ---- Disegna i bordi: prima un bordo, poi l'altro (stesso senso di marcia); il centro lo calcolo io ---- */
  function bozzaBordi() {
    if (ST.bozza) ST.bozza.forEach(function (l) { MAP.removeLayer(l); }); ST.bozza = [];
    var D = ST.drawB;
    [["b1", "#FF6D00"], ["b2", "#00E5FF"]].forEach(function (q) {
      var P = D[q[0]]; if (P.length) ST.bozza.push(L.polyline(P, { color: q[1], weight: 3 }).addTo(MAP));
      P.forEach(function (p) { ST.bozza.push(L.circleMarker(p, { radius: 3, color: q[1] }).addTo(MAP)); });
    });
    $("#trN").textContent = D.fase === 1
      ? "Bordo 1 (arancio): " + D.b1.length + " punti, " + Math.round(lunghezza(D.b1)) + " m. Tocca lungo il bordo ESTERNO dell'asfalto, sul cordolo, nel senso di marcia. Poi «Fine bordo 1»."
      : "Bordo 2 (azzurro): " + D.b2.length + " punti, " + Math.round(lunghezza(D.b2)) + " m. Ora il bordo INTERNO, sempre nel senso di marcia, partendo all'altezza del traguardo. Poi «Fine bordo 2».";
  }
  function anelloMetri(P, lat0, lon0) {
    var kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110574, M = P.map(function (q) { return [(q[1] - lon0) * kx, (q[0] - lat0) * ky]; });
    M.push(M[0]); var s = [0]; for (var i = 1; i < M.length; i++) s.push(s[i - 1] + Math.hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1]));
    var N = Math.max(30, Math.round(s[s.length - 1])), out = [], p = 0;
    for (var k = 0; k < N; k++) { var u = k * s[s.length - 1] / N; while (p < M.length - 2 && s[p + 1] < u) p++; var t = (u - s[p]) / ((s[p + 1] - s[p]) || 1); out.push([M[p][0] + (M[p + 1][0] - M[p][0]) * t, M[p][1] + (M[p + 1][1] - M[p][1]) * t]); }
    return { P: out, kx: kx, ky: ky };
  }
  function area(P) { var a = 0; for (var i = 0; i < P.length; i++) { var j = (i + 1) % P.length; a += P[i][0] * P[j][1] - P[j][0] * P[i][1]; } return a / 2; }
  function fineBordi() {
    var D = ST.drawB;
    if (D.fase === 1) { if (D.b1.length < 8) { $("#trN").textContent = "Servono almeno 8 punti sul bordo 1."; return; } D.fase = 2; bottoni(); bozzaBordi(); return; }
    if (D.b2.length < 8) { $("#trN").textContent = "Servono almeno 8 punti sul bordo 2."; return; }
    var lat0 = D.b1[0][0], lon0 = D.b1[0][1], A = anelloMetri(D.b1, lat0, lon0), B = anelloMetri(D.b2, lat0, lon0), P1 = A.P, P2 = B.P;
    if (area(P1) * area(P2) < 0) P2 = P2.reverse();               // stessi giri nello stesso verso
    // abbino ogni punto del bordo 1 al punto del bordo 2 più vicino, andando sempre avanti (niente salti indietro)
    var n2 = P2.length, j = 0, bd = 1e18;
    for (var q = 0; q < n2; q++) { var d0 = Math.hypot(P2[q][0] - P1[0][0], P2[q][1] - P1[0][1]); if (d0 < bd) { bd = d0; j = q; } }
    var E2m = [];
    for (var i = 0; i < P1.length; i++) {
      var best = j, bdd = 1e18;
      for (var k = -3; k <= 40; k++) { var jj = (j + k + n2) % n2, d = Math.hypot(P2[jj][0] - P1[i][0], P2[jj][1] - P1[i][1]); if (d < bdd) { bdd = d; best = jj; } }
      j = best; E2m.push(P2[j]);
    }
    var ll = function (m) { return [lat0 + m[1] / A.ky, lon0 + m[0] / A.kx]; };
    var J = daBordi({ E1: P1.map(ll), E2: E2m.map(ll) }, ST.pista, "bordi disegnati");
    ST.G = geo(J); leviga(ST.G.E1, -1, 0, 2); leviga(ST.G.E2, -1, 0, 2);
    if (ST.bozza) ST.bozza.forEach(function (l) { MAP.removeLayer(l); }); ST.bozza = []; ST.drawB = null; ST.mod = true; ST.edit = true;
    ridisegna(false); bottoni();
    $("#trN").textContent = "Fatto: " + Math.round(J.L) + " m di centro pista. Controlla i bordi rossi, ritocca se serve, poi Salva o Approva.";
  }
  function fineDisegno() {
    if (!ST.draw || ST.draw.length < 8) { $("#trN").textContent = "Servono almeno 8 punti sul centro (meglio 15-20, più fitti nelle curve)."; return; }
    var w = parseFloat(($("#trW") || {}).value) || 9, P = ST.draw.slice();
    // centro ogni metro, bordi a ±w/2
    var lat0 = P[0][0], kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110574, M = P.map(function (q) { return [(q[1] - P[0][1]) * kx, (q[0] - lat0) * ky]; });
    M.push(M[0]); var s = [0]; for (var i = 1; i < M.length; i++) s.push(s[i - 1] + Math.hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1]));
    var N = Math.round(s[s.length - 1]), cc = [], p = 0;
    for (var k = 0; k < N; k++) { var u = k * s[s.length - 1] / N; while (p < M.length - 2 && s[p + 1] < u) p++; var t = (u - s[p]) / ((s[p + 1] - s[p]) || 1); cc.push([M[p][0] + (M[p + 1][0] - M[p][0]) * t, M[p][1] + (M[p + 1][1] - M[p][1]) * t]); }
    // levigo un po'
    for (var it = 0; it < 3; it++) cc = cc.map(function (c, i) { var a = cc[(i - 1 + N) % N], b = cc[(i + 1) % N]; return [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4]; });
    var J = { v: 1, id: ST.pista, fonte: "disegnata", lat0: lat0, lon0: P[0][1], L: N, c: cc.map(function (c) { return [Math.round(c[0] * 10), Math.round(c[1] * 10)]; }), w1: cc.map(function () { return Math.round(w * 5); }), w2: cc.map(function () { return Math.round(w * 5); }) };
    ST.G = geo(J); ST.draw = null; if (ST.bozza) ST.bozza.forEach(function (l) { MAP.removeLayer(l); }); ST.bozza = []; ST.mod = true; ST.edit = true; ridisegna(false); bottoni();
    $("#trN").textContent = "Bordi creati a ±" + (w / 2) + " m. Ora li aggancio da solo all'asfalto…"; bordiAuto();
  }
  /* il disegno attuale com'è nell'editor, pronto per il database */
  function datiEditor() {
    var base = ST.row.stato === "approvato" && ST.row.bozza && ST.row.bozza.dati ? ST.row.bozza.dati : ST.row.dati;
    var D = ST.mod ? daBordi(ST.G, ST.pista, (ST.G.fonte || "") + "+ritocco") : JSON.parse(JSON.stringify(base));
    if (ST.mp && ST.mpCambiati) { var nE = ST.G.E1.length; D.macro = { E1: (ST.mp.E1 || []).map(function (x) { return +(x / nE).toFixed(5); }), E2: (ST.mp.E2 || []).map(function (x) { return +(x / nE).toFixed(5); }) }; }
    return D;
  }
  /* PISTE-05.1b · tracciato approvato: il nuovo disegno va in bozza (l'app non la vede) e diventa ufficiale solo con «Approva la bozza» */
  async function salvaBozza(approva) {
    var N = $("#trN"), manca = function (e) { return /tracciato_salva_bozza|tracciato_approva_bozza|function|schema cache/i.test(e.message) ? "Le bozze non sono ancora attive nel database (manca l'aggiornamento PISTE-05.1b): niente è stato salvato." : "Errore: " + e.message; };
    if (ST.G && (ST.mod || ST.mpCambiati)) {
      var D = datiEditor(), w = await db().rpc("tracciato_salva_bozza", { p_pista: ST.pista, p_dati: D, p_fonte: D.fonte || null });
      if (w.error) { N.textContent = manca(w.error); return; }
      ST.mod = false; ST.mpCambiati = false; ST.row.bozza = { dati: D, fonte: D.fonte || null };
      if (ST.reg && ST.reg[ST.pista]) ST.reg[ST.pista].bozza = true;
      if (!approva) { N.textContent = "Bozza salvata. L'app usa ancora la versione approvata: quando la bozza va bene, «Approva la bozza»."; apri(ST.pista); return; }
    } else if (!approva) { N.textContent = "Nessuna modifica da salvare."; return; }
    if (!ST.row.bozza) { N.textContent = "Nessuna bozza da approvare: modifica il disegno e salvalo come bozza."; return; }
    if (ST.confApprova !== ST.pista) { ST.confApprova = ST.pista; bottoni(); N.innerHTML = '<b>Tocca di nuovo «Approva la bozza» per confermare.</b> Da quel momento l\'app usa il nuovo disegno; quello approvato di adesso resta nello storico e si può ripristinare.' + (ST.row.finita ? ' <b style="color:#E1251B">È una pista del registro delle piste finite.</b>' : ''); return; }
    ST.confApprova = null;
    var a = await db().rpc("tracciato_approva_bozza", { p_pista: ST.pista });
    if (a.error) { N.textContent = manca(a.error); return; }
    if (ST.reg && ST.reg[ST.pista]) ST.reg[ST.pista].bozza = false;
    N.textContent = "Nuovo disegno approvato: da ora l'app usa questo. Quello di prima è nello storico."; lista(); apri(ST.pista);
  }
  async function scartaBozza() {
    if (ST.confScarta !== ST.pista) { ST.confScarta = ST.pista; $("#trN").textContent = "Tocca di nuovo «Scarta bozza»: la bozza si butta, la versione approvata resta com'è."; return; }
    ST.confScarta = null;
    var w = await db().rpc("tracciato_scarta_bozza", { p_pista: ST.pista });
    if (w.error) { $("#trN").textContent = "Errore: " + w.error.message; return; }
    if (ST.reg && ST.reg[ST.pista]) ST.reg[ST.pista].bozza = false;
    ST.mod = false; $("#trN").textContent = "Bozza scartata."; lista(); apri(ST.pista);
  }
  async function salva(stato) {
    if (ST.row && ST.row.stato === "approvato" && stato === "approvato") return salvaBozza(true);
    var upd = { stato: stato, aggiornato: new Date().toISOString(), aggiornato_da: ((window.KBOXUSER && window.KBOXUSER()) || {}).id || null };
    if (ST.G && (ST.mod || stato === "approvato")) { upd.dati = ST.mod ? daBordi(ST.G, ST.pista, (ST.G.fonte || "") + (ST.mod ? "+ritocco" : "")) : ST.row.dati; if (ST.mod) upd.fonte = upd.dati.fonte; }
    if (ST.G && ST.mp && ST.mpCambiati) { if (!upd.dati) upd.dati = JSON.parse(JSON.stringify(ST.row.dati)); var nE = ST.G.E1.length; upd.dati.macro = { E1: (ST.mp.E1 || []).map(function (x) { return +(x / nE).toFixed(5); }), E2: (ST.mp.E2 || []).map(function (x) { return +(x / nE).toFixed(5); }) }; }
    if (ST.row && ST.row.stato === "approvato") { delete upd.dati; delete upd.fonte; } /* indoor o scartato: il disegno approvato non si tocca */
    if (stato === "approvato" && !ST.G) { $("#trN").textContent = "Per approvare serve un tracciato: disegnalo prima."; return; }
    /* PISTE-05.1: una pista del registro delle piste finite non si ridisegna senza conferma (il disegno di prima resta comunque nello storico) */
    if (ST.row && ST.row.finita && upd.dati && JSON.stringify(upd.dati) !== JSON.stringify(ST.row.dati) && ST.confFinita !== ST.pista) {
      ST.confFinita = ST.pista;
      $("#trN").innerHTML = '<b style="color:#E1251B">Questa pista è nel registro delle piste finite.</b> Stai cambiando il disegno: tocca di nuovo «' + (stato === "approvato" ? "Approva" : "Salva") + '» per confermare. Il disegno di adesso resta nello storico e si può ripristinare.';
      return;
    }
    ST.confFinita = null;
    var r = await db().from("tracciati").update(upd).eq("pista_id", ST.pista);
    if (r.error) { $("#trN").textContent = /permission denied/i.test(r.error.message) ? "Non salvato: non risulti entrato come admin (accesso scaduto o account diverso). Esci e rientra con l'account admin, poi riprova: le modifiche restano qui finché non ricarichi la pagina." : "Errore: " + r.error.message; return; }
    ST.mod = false; ST.mpCambiati = false; var row = ST.righe.filter(function (x) { return x.pista_id === ST.pista; })[0]; if (row) row.stato = stato;
    $("#trN").textContent = stato === "approvato" ? "Approvata: da ora l'app usa questo tracciato." : "Salvato (" + stato + ").";
    lista(); apri(ST.pista);
  }
  /* ---- PISTE-05.1 · storico delle versioni (karting.tracciati_versioni, scritto dal database a ogni salvataggio) ---- */
  async function storico() {
    var box = $("#trStor");
    if (!ST.storico) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement("div"); box.id = "trStor"; box.className = "box"; box.style.marginTop = "10px"; $("#trN").after(box); }
    box.innerHTML = '<p class="muted">Carico lo storico…</p>';
    var pista = ST.pista, r = await db().rpc("admin_tracciato_versioni", { p_pista: pista });
    if (pista !== ST.pista || !$("#trStor")) return;
    if (r.error) { box.innerHTML = '<p class="muted">' + (/admin_tracciato_versioni|function|schema cache/i.test(r.error.message) ? "Lo storico non è ancora attivo nel database (manca l'aggiornamento PISTE-05.1)." : esc(r.error.message)) + '</p>'; return; }
    var L = r.data || [];
    var MOT = { iniziale: "com'era il 25/11", modifica: "prima di una modifica", ripristino: "prima di un ripristino", cancellazione: "prima della cancellazione" };
    var dt = function (x) { try { return new Date(x).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };
    box.innerHTML = '<b>Storico del tracciato</b><p class="muted" style="margin:4px 0 8px;font-size:.85rem">Ogni volta che il disegno, lo stato o la nota cambiano, la versione di prima resta qui. «Vedi» lo mostra in viola tratteggiato sulla mappa. «Ripristina» su una pista approvata lo mette in bozza (l\'app continua a usare quella approvata finché non approvi la bozza); sulle altre rimette quel disegno. Il disegno di adesso resta comunque nello storico.</p>'
      + (L.length ? '<div class="tw"><table><thead><tr><th>Versione</th><th>Salvata</th><th>Stato</th><th>Disegno</th><th>Nota</th><th></th></tr></thead><tbody>' + L.map(function (x) {
        return '<tr><td><b>' + x.versione + '</b><br><small class="muted">' + esc(MOT[x.motivo] || x.motivo) + '</small></td><td>' + dt(x.salvata_il) + (x.salvata_da ? '<br><small class="muted">' + esc(x.salvata_da) + '</small>' : '') + '</td><td>' + esc(x.stato || "–") + (x.finita ? ' · finita' : '') + '</td><td>' + (x.lunghezza ? x.lunghezza + ' m · ' : '') + esc(x.fonte || "") + '</td><td style="white-space:normal;max-width:260px">' + esc(x.note || "") + '</td><td>' + (x.lunghezza ? '<button class="btn ghost" type="button" data-trvedi="' + x.id + '" data-n="' + x.versione + '">' + (ST.vista && ST.vista.id === x.id ? "Nascondi" : "Vedi") + '</button> <button class="btn ghost" type="button" data-trrip="' + x.id + '">Ripristina</button>' : '') + '</td></tr>'; }).join("") + '</tbody></table></div>'
        : '<p class="muted">Nessuna versione salvata per questa pista.</p>');
    [].forEach.call(box.querySelectorAll("[data-trrip]"), function (b) { b.onclick = async function () {
      if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "Sicuro? Tocca ancora"; return; }
      b.disabled = true; var w = await db().rpc("admin_ripristina_tracciato", { p_versione: +b.dataset.trrip });
      if (w.error) { b.disabled = false; $("#trN").textContent = "Errore: " + w.error.message; return; }
      $("#trN").textContent = ST.row.stato === "approvato" ? "Versione messa in bozza: controllala e approvala. L'app usa ancora quella approvata." : "Disegno ripristinato. Quello di prima è nello storico."; ST.mod = false; apri(ST.pista);
    }; });
    [].forEach.call(box.querySelectorAll("[data-trvedi]"), function (b) { b.onclick = async function () {
      var vid = +b.dataset.trvedi;
      if (ST.vista && ST.vista.id === vid) { ST.vista = null; ridisegna(false); storico(); return; }
      var v = await db().from("tracciati_versioni").select("dati").eq("id", vid).single();
      if (v.error || !v.data || !v.data.dati) { $("#trN").textContent = "Non riesco a leggere quella versione" + (v.error ? ": " + v.error.message : "."); return; }
      ST.vista = { id: vid, n: b.dataset.n, G: geo(v.data.dati) }; ridisegna(false); storico();
      $("#trN").textContent = "In viola tratteggiato la versione " + b.dataset.n + " dello storico, sopra il disegno di adesso.";
    }; });
  }
  /* KTR v1: file per KeiBox dalla versione approvata (mai dalla bozza) */
  function esportaKtr() {
    try {
      var RG = (ST.reg || {})[ST.pista] || {}, c = ST.cat[ST.pista] || {};
      var K = window.KTR.esporta(ST.row, { nome: ST.nomi[ST.pista], validazione_gps: RG.validazione_gps, versione_tracciato: (+RG.versioni || 0) + 1 });
      var E = window.KTR.valida(K); if (E.length) { $("#trN").textContent = "KTR non valido: " + E.join("; "); return; }
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(K, null, 2)], { type: "application/json" })); a.download = ST.pista + ".ktr.json"; document.body.appendChild(a); a.click(); a.remove();
      $("#trN").textContent = "KTR v1 scaricato (" + ST.pista + ".ktr.json): traguardo " + (K.traguardo_origine || "") + ", " + K.settori.length + " settori, senso " + K.senso + ", validazione GPS: " + K.validazione_gps + ".";
    } catch (e) { $("#trN").textContent = "KTR: " + e.message; }
  }
  async function finita(si) {
    var w = await db().from("tracciati").update({ finita: si }).eq("pista_id", ST.pista);
    if (w.error) { $("#trN").textContent = /finita/i.test(w.error.message) ? "Il registro delle piste finite non è ancora attivo nel database (manca l'aggiornamento PISTE-05.1)." : "Errore: " + w.error.message; return; }
    ST.row.finita = si; var row = ST.righe.filter(function (x) { return x.pista_id === ST.pista; })[0]; if (row) row.finita = si;
    $("#trN").textContent = si ? "Segnata come finita: non si ridisegna senza conferma." : "Tolta dalle piste finite."; apri(ST.pista);
  }
  function centro() { return ST.G.E1.map(function (a, i) { return [(a[0] + ST.G.E2[i][0]) / 2, (a[1] + ST.G.E2[i][1]) / 2]; }); }
  /* partenza sul punto toccato: ruoto i bordi (e i macro punti) senza cambiare la forma */
  function partenzaQui(ll) {
    var C = centro(), n = C.length, kx = 111320 * Math.cos(ll.lat * Math.PI / 180), best = 0, bd = 1e18;
    for (var i = 0; i < n; i++) { var d = Math.pow((C[i][0] - ll.lat) * 110574, 2) + Math.pow((C[i][1] - ll.lng) * kx, 2); if (d < bd) { bd = d; best = i; } }
    if (Math.sqrt(bd) > 25) { $("#trN").textContent = "Tocca più vicino alla pista (entro 25 m dal centro)."; return; }
    var rot = function (A) { return A.slice(best).concat(A.slice(0, best)); };
    ST.G.E1 = rot(ST.G.E1); ST.G.E2 = rot(ST.G.E2);
    if (ST.mp) { ["E1", "E2"].forEach(function (k) { ST.mp[k] = (ST.mp[k] || []).map(function (x) { return (x - best + n) % n; }); }); ST.mpCambiati = true; }
    ST.mod = true; ST.startMode = false; ridisegna(false); bottoni();
    $("#trN").textContent = "Partenza spostata qui. Controlla la freccia gialla e salva.";
  }
  /* inverto il senso di marcia: la partenza resta dov'è, i due bordi si scambiano (il bordo 1 resta a sinistra) */
  function invertiSenso() {
    var n = ST.G.E1.length, inv = function (A) { return [A[0]].concat(A.slice(1).reverse()); };
    var e1 = inv(ST.G.E1), e2 = inv(ST.G.E2); ST.G.E1 = e2; ST.G.E2 = e1;
    if (ST.mp) { var m1 = (ST.mp.E1 || []).map(function (x) { return (n - x) % n; }), m2 = (ST.mp.E2 || []).map(function (x) { return (n - x) % n; }); ST.mp = { E1: m2, E2: m1 }; ST.mpCambiati = true; }
    ST.mod = true; ridisegna(false); bottoni();
    $("#trN").textContent = "Senso di marcia invertito: la freccia gialla ora punta dall'altra parte. Se è giusto, salva.";
  }
  /* ---- Foto più leggibile: contrasto, luminosità e nitidezza (filtro di contorno) sulla foto satellitare.
     Non aggiunge dettagli che la foto non ha: rende più evidenti i bordi di asfalto, cordoli e prato. ---- */
  var FOTO_K = "kart-box-foto", FOTO_L = null, FOTO_ATT = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  /* archivio Esri «Wayback»: la stessa zona fotografata in date diverse; a volte una foto più vecchia è più nitida */
  var WB = null;
  function wayback() { if (WB) return Promise.resolve(WB);
    return fetch("https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json").then(function (r) { return r.json(); }).then(function (J) {
      WB = Object.keys(J).map(function (k) { var x = J[k], m = /(\d{4}-\d{2}-\d{2})/.exec(x.itemTitle || ""); return { k: k, data: m ? m[1] : "", url: String(x.itemURL || "").replace("{level}", "{z}").replace("{row}", "{y}").replace("{col}", "{x}") }; })
        .filter(function (x) { return x.data && x.url; }).sort(function (a, b) { return b.data.localeCompare(a.data); });
      return WB; }); }
  function fotoData(k) { if (!FOTO_L) return; var u = FOTO_ATT; if (k && WB) { var w = WB.find(function (x) { return x.k === k; }); if (w) u = w.url; } FOTO_L.setUrl(u); }
  function fotoStato() { try { return Object.assign({ c: 100, b: 100, n: 0 }, JSON.parse(localStorage.getItem(FOTO_K) || "{}")); } catch (e) { return { c: 100, b: 100, n: 0 }; } }
  function fotoApplica(F) {
    if (!document.getElementById("trSharpSvg")) {
      var d = document.createElement("div"); d.id = "trSharpSvg"; d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
      d.innerHTML = '<svg width="0" height="0"><filter id="trSharp1"><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 -0.6 0 -0.6 3.4 -0.6 0 -0.6 0"/></filter><filter id="trSharp2"><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="-0.5 -1 -0.5 -1 7 -1 -0.5 -1 -0.5"/></filter></svg>';
      document.body.appendChild(d);
    }
    var st = document.getElementById("trFotoCss"); if (!st) { st = document.createElement("style"); st.id = "trFotoCss"; document.head.appendChild(st); }
    st.textContent = ".trFoto{filter:" + (F.n ? "url(#trSharp" + F.n + ") " : "") + "contrast(" + F.c + "%) brightness(" + F.b + "%) saturate(" + (100 + (F.c - 100) / 2) + "%)}";
    try { localStorage.setItem(FOTO_K, JSON.stringify(F)); } catch (e) {}
  }
  function fotoControllo() {
    var F = fotoStato(); fotoApplica(F);
    var C = L.control({ position: "topright" });
    C.onAdd = function () {
      var d = L.DomUtil.create("div"); d.id = "trFotoBox"; d.style.cssText = "background:rgba(20,22,25,.88);color:#fff;padding:8px 10px;border-radius:10px;font:12px/1.3 sans-serif;width:190px";
      var riga = function (id, lab, min, max, v) { return '<label style="display:block;margin:2px 0">' + lab + ' <b id="' + id + 'V" style="float:right">' + v + '%</b><input id="' + id + '" type="range" min="' + min + '" max="' + max + '" step="5" value="' + v + '" style="width:100%"></label>'; };
      d.innerHTML = '<style>#trFotoBox select,#trFotoBox button{background:#2b3036;color:#fff;border:1px solid #59626b;border-radius:6px;padding:3px 6px;font:12px sans-serif}#trFotoBox select option{background:#2b3036;color:#fff}#trFotoBox button{cursor:pointer}</style><b>Foto</b>' + riga("trFc", "Contrasto", 80, 200, F.c) + riga("trFb", "Luminosità", 60, 150, F.b)
        + '<label style="display:block;margin:4px 0">Nitidezza <select id="trFn" style="float:right"><option value="0">no</option><option value="1">media</option><option value="2">forte</option></select></label>'
        + '<label style="display:block;margin:6px 0 2px">Data della foto<select id="trFd" style="width:100%;margin-top:2px"><option value="">Attuale</option></select></label>'
        + '<button type="button" id="trFr" style="margin-top:4px;font-size:11px">Normale</button>';
      L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
      setTimeout(function () {
        var sel = d.querySelector("#trFn"); sel.value = String(F.n);
        var up = function () { F = { c: +d.querySelector("#trFc").value, b: +d.querySelector("#trFb").value, n: +sel.value }; d.querySelector("#trFcV").textContent = F.c + "%"; d.querySelector("#trFbV").textContent = F.b + "%"; fotoApplica(F); };
        d.querySelector("#trFc").oninput = up; d.querySelector("#trFb").oninput = up; sel.onchange = up;
        var fd = d.querySelector("#trFd");
        wayback().then(function (W) { W.slice(0, 40).forEach(function (w) { var o = document.createElement("option"); o.value = w.k; o.textContent = w.data.split("-").reverse().join("/"); fd.appendChild(o); }); }, function () { fd.parentNode.style.display = "none"; });
        fd.onchange = function () { fotoData(fd.value); };
        d.querySelector("#trFr").onclick = function () { d.querySelector("#trFc").value = 100; d.querySelector("#trFb").value = 100; sel.value = "0"; up(); };
      }, 0);
      return d;
    };
    C.addTo(MAP);
  }

  /* ---- Allinea GPS: sposta in blocco i giri GPS dei piloti sul nostro tracciato (stesso spostamento per tutti i giri della pista) ---- */
  function calcolaGc(J, giri) {
    var n = J.c.length, kx = 111320 * Math.cos(J.lat0 * Math.PI / 180), ky = 110574, S = 6, G = {}, CX = new Float64Array(n), CY = new Float64Array(n), W = new Float64Array(n);
    for (var i = 0; i < n; i++) { CX[i] = J.c[i][0] / 10; CY[i] = J.c[i][1] / 10; W[i] = (J.w1[i] + J.w2[i]) / 20; var k = Math.floor(CX[i] / S) + "," + Math.floor(CY[i] / S); (G[k] = G[k] || []).push(i); }
    var PX = [], PY = [];
    giri.forEach(function (giro) { for (var j = 0; j < giro.length; j += 3) { PX.push((giro[j][1] - J.lon0) * kx); PY.push((giro[j][0] - J.lat0) * ky); } });
    var vicino = function (x, y) {
      var gx = Math.floor(x / S), gy = Math.floor(y / S), best = -1, bd = 1e18;
      for (var r = 0; r <= 3 && (best < 0 || r <= 1); r++) for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; var c = G[(gx + a) + "," + (gy + b)]; if (!c) continue;
        for (var q = 0; q < c.length; q++) { var e = c[q], ex = CX[e] - x, ey = CY[e] - y, d = ex * ex + ey * ey; if (d < bd) { bd = d; best = e; } }
      }
      return best < 0 ? [0, 30] : [best, Math.sqrt(bd)];
    };
    var costo = function (dx, dy, passo) { var s = 0, f = 0, m = 0; for (var i = 0; i < PX.length; i += passo) { var v = vicino(PX[i] + dx, PY[i] + dy), e = Math.max(0, v[1] - (W[v[0]] + 0.3)); s += e * e; if (e > 1) f++; m++; } return [s / Math.max(1, m), f / Math.max(1, m)]; };
    var pen = function (dx, dy) { return 1e-4 * (dx * dx + dy * dy); }; // a parità di risultato, lo spostamento più piccolo
    var b = [0, 0, costo(0, 0, 4)[0]];
    for (var dx = -25; dx <= 25; dx += 1) for (var dy = -25; dy <= 25; dy += 1) { var v = costo(dx, dy, 4)[0] + pen(dx, dy); if (v < b[2]) b = [dx, dy, v]; }
    b[2] = costo(b[0], b[1], 2)[0] + pen(b[0], b[1]);
    for (var st = 0.5; st >= 0.25; st /= 2) { var mig = true; while (mig) { mig = false; [[st, 0], [-st, 0], [0, st], [0, -st]].forEach(function (c) { var w = costo(b[0] + c[0], b[1] + c[1], 2)[0] + pen(b[0] + c[0], b[1] + c[1]); if (w < b[2] - 1e-9) { b = [b[0] + c[0], b[1] + c[1], w]; mig = true; } }); } }
    var f0 = costo(0, 0, 1)[1], f1 = costo(b[0], b[1], 1)[1];
    if (f1 >= f0 - 0.002) { b = [0, 0]; f1 = f0; } // se non migliora, non sposto
    return { dx: Math.round(b[0] * 10) / 10, dy: Math.round(b[1] * 10) / 10, giri: giri.length, fuori_prima: Math.round(f0 * 1000) / 10, fuori_dopo: Math.round(f1 * 1000) / 10, il: new Date().toISOString().slice(0, 10) };
  }
  function testoGc(gc) {
    return "spostati di " + Math.round(Math.hypot(gc.dx, gc.dy) * 10) / 10 + " m (" + (gc.dx >= 0 ? "est " : "ovest ") + Math.abs(gc.dx) + " m, " + (gc.dy >= 0 ? "nord " : "sud ") + Math.abs(gc.dy) + " m) su " + gc.giri + " giri. Punti fuori pista: " + gc.fuori_prima + "% → " + gc.fuori_dopo + "%";
  }
  async function giriGps(id) {
    var g = await db().rpc("admin_gps_pista", { p_pista: ALIAS_GPS[id] || id, p_step: 2 });
    if (g.error) return [];
    return (g.data || []).slice(0, 25).map(function (x) { return (x.punti || "").split(";").map(function (s) { var a = s.split(" "); return [a[0] / 1e6, a[1] / 1e6]; }).filter(function (p) { return p[0] && p[1] && isFinite(p[0]); }); }).filter(function (p) { return p.length > 40; });
  }
  function allineaGps() {
    var J = ST.row && ST.row.dati;
    if (!J || !J.c || !ST.gpsRaw || !ST.gpsRaw.length) { $("#trN").textContent = "Per allineare servono un tracciato salvato e giri GPS dei piloti su questa pista."; return; }
    $("#trN").textContent = "Allineo i giri GPS…";
    setTimeout(function () {
      var gc = calcolaGc(J, ST.gpsRaw);
      db().from("tracciati").update({ gps_corr: gc }).eq("pista_id", ST.pista).then(function (w) {
        if (w.error) { $("#trN").textContent = "Errore: " + w.error.message; return; }
        ST.row.gps_corr = gc; applicaGps(); ridisegna(false);
        $("#trN").textContent = "GPS allineati: " + testoGc(gc) + "." + (gc.fuori_dopo > 3 ? " Restano giri fuori: in quei tratti il disegno della pista va corretto." : " Salvato: l'app usa questo allineamento per tutti i giri di questa pista.");
      });
    }, 30);
  }
  /* ---- Allinea GPS su tutte le piste approvate che hanno giri dei piloti ---- */
  async function allineaTutte() {
    var out = $("#trTN"), ids = ST.righe.filter(function (x) { return x.stato === "approvato"; }).map(function (x) { return x.pista_id; }), fatti = [], fuori = [], senza = 0;
    for (var k = 0; k < ids.length; k++) {
      var id = ids[k]; out.textContent = "Allineo i GPS: " + (k + 1) + "/" + ids.length + " · " + (ST.nomi[id] || id) + "…";
      var giri = await giriGps(id); if (giri.length < 3) { senza++; continue; }
      var r = await db().from("tracciati").select("dati").eq("pista_id", id).single(); if (r.error || !r.data || !r.data.dati) continue;
      await new Promise(function (ok) { setTimeout(ok, 10); });
      var gc = calcolaGc(r.data.dati, giri);
      var w = await db().from("tracciati").update({ gps_corr: gc }).eq("pista_id", id);
      if (w.error) continue;
      fatti.push((ST.nomi[id] || id) + ": " + Math.round(Math.hypot(gc.dx, gc.dy) * 10) / 10 + " m, fuori " + gc.fuori_prima + "% → " + gc.fuori_dopo + "%");
      if (gc.fuori_dopo > 3) fuori.push(ST.nomi[id] || id);
      if (ST.pista === id && ST.row) { ST.row.gps_corr = gc; applicaGps(); ridisegna(false); }
    }
    out.innerHTML = "<b>GPS allineati su " + fatti.length + " piste</b> (" + senza + " senza giri dei piloti)." + (fuori.length ? " Da correggere nel disegno, i giri restano fuori: <b>" + esc(fuori.join(", ")) + "</b>." : "")
      + '<details style="margin-top:4px"><summary>Dettaglio</summary><div style="font-size:.82rem;line-height:1.5">' + fatti.map(esc).join("<br>") + "</div></details>";
  }
  function applicaGps() {
    var gc = ST.row && ST.row.gps_corr, J = ST.row && ST.row.dati;
    ST.gps = (ST.gpsRaw || []).map(function (p) { return p.slice(); });
    if (!gc || !J) return;
    var dla = (gc.dy || 0) / 110574, dlo = (gc.dx || 0) / (111320 * Math.cos(J.lat0 * Math.PI / 180));
    ST.gps = ST.gps.map(function (p) { return p.map(function (q) { return [q[0] + dla, q[1] + dlo]; }); });
  }
  /* ---- Aggiorna PDF: segna la pista (o tutte) da rifare; la scheda stampabile si rigenera da sola ---- */
  async function aggiornaPdf(tutte) {
    var el = tutte ? $("#trTN") : $("#trN"); el.textContent = "Metto in coda…";
    var q = db().from("cat_piste").update({ updated_at: new Date().toISOString() });
    var w = tutte ? await q.in("id", ST.righe.filter(function (x) { return x.stato === "approvato"; }).map(function (x) { return x.pista_id; })) : await q.eq("id", ST.pista);
    el.textContent = w.error ? "Errore: " + w.error.message
      : (tutte ? "Tutte le schede stampabili sono in coda" : "La scheda stampabile di questa pista è in coda") + ": si rifanno con il tracciato e le info salvate. Se hai modifiche ai bordi, salvale prima.";
  }
  function bottoni() {
    var b = $("#trB"), h = "";
    if (!ST.drawB) h += '<button class="btn" type="button" id="trD">' + (ST.draw ? "Fine disegno" : (ST.G ? "Ridisegna da zero (centro + bordi automatici)" : "Disegna il centro (bordi automatici)")) + '</button>';
    if (!ST.draw) h += '<button class="btn" type="button" id="trDB">' + (ST.drawB ? (ST.drawB.fase === 1 ? "Fine bordo 1" : "Fine bordo 2") : (ST.G ? "Ridisegna da zero (bordi)" : "Disegna i bordi")) + '</button>';
    if (ST.G) h += '<button class="btn" type="button" id="trE">' + (ST.edit ? "Fine modifica" : "Modifica bordi") + '</button>'
      + (ST.edit && ST.scala === "macro" ? '<button class="btn" type="button" id="trMa"' + (ST.mpMode === "aggiungi" ? ' aria-pressed="true"' : '') + '>' + (ST.mpMode === "aggiungi" ? "Fine" : "+ Aggiungi macro punto") + '</button><button class="btn" type="button" id="trMt"' + (ST.mpMode === "togli" ? ' aria-pressed="true"' : '') + '>' + (ST.mpMode === "togli" ? "Fine" : "− Togli macro punto") + '</button><button class="btn" type="button" id="trLm">Leviga dai macro punti</button><button class="btn ghost" type="button" id="trMr">Macro automatici</button>' : '')
      + (ST.edit ? '<button class="btn ghost" type="button" id="trAg">Aggancio al bordo: ' + (ST.aggancio === false ? "no" : "sì") + '</button>' : '')
      + (ST.edit ? '<button class="btn" type="button" id="trSc">' + (ST.scala === "macro" ? "Punti fini" : "Macro punti") + '</button>' : '')
      + '<button class="btn" type="button" id="trLq">' + (ST.liscia ? "Fine leviga" : "Leviga qui") + '</button><button class="btn ghost" type="button" id="trLt">Leviga tutto</button>';

    if (ST.drawB) h += '<button class="btn ghost" type="button" id="trUB">Togli ultimo punto</button><button class="btn ghost" type="button" id="trXB">Annulla disegno</button>';
    if (ST.draw) h += '<label style="display:flex;align-items:center;gap:6px">larghezza <input id="trW" type="number" value="9" min="4" max="16" step="0.5" style="width:70px"> m</label><button class="btn ghost" type="button" id="trU">Togli ultimo punto</button>';
    if (ST.G && !ST.draw && !ST.drawB) h += '<button class="btn" type="button" id="trBa"' + (ST.auto ? ' disabled' : '') + '>' + (ST.auto ? "Cerco i bordi…" : "Bordi automatici") + '</button>';
    if (ST.G && !ST.draw && !ST.drawB) h += '<button class="btn ghost" type="button" id="trPq"' + (ST.startMode ? ' aria-pressed="true"' : '') + '>' + (ST.startMode ? "Tocca il traguardo…" : "Partenza qui") + '</button><button class="btn ghost" type="button" id="trIv">Inverti senso</button>';
    if (ST.row && ST.row.stato === "approvato") h += '<button class="btn" type="button" id="trS">Salva bozza</button>' + '<button class="btn p" type="button" id="trA">' + (ST.confApprova === ST.pista ? "Conferma: approva la bozza" : "Approva la bozza") + '</button>' + (ST.row.bozza ? '<button class="btn ghost" type="button" id="trXb">Scarta bozza</button>' : '');
    else h += '<button class="btn" type="button" id="trS">Salva</button><button class="btn p" type="button" id="trA">Approva</button>';
    if (ST.G && !ST.draw && !ST.drawB) h += '<button class="btn" type="button" id="trGps" title="Sposta in blocco i giri GPS dei piloti sul nostro tracciato">Allinea GPS</button>'
      + '<button class="btn" type="button" id="trPdf" title="Rifà la scheda stampabile di questa pista">Aggiorna PDF</button>';
    h += '<button class="btn ghost" type="button" id="trI">È indoor</button><button class="btn ghost" type="button" id="trX">Scarta</button>';
    if (ST.G0) h += '<button class="btn ghost" type="button" id="trR">Annulla modifiche</button>';
    /* PISTE-05.1: storico delle versioni e registro delle piste finite */
    h += '<button class="btn" type="button" id="trSt"' + (ST.storico ? ' aria-pressed="true"' : '') + '>' + (ST.storico ? "Chiudi storico" : "Storico") + '</button>';
    if (ST.row && ST.row.stato === "approvato" && window.KTR) h += '<button class="btn ghost" type="button" id="trK" title="File KTR v1 per KeiBox: traguardo, settori e senso dalla versione approvata">Esporta KTR</button>';
    if (ST.row && ST.row.stato === "approvato") h += '<button class="btn ghost" type="button" id="trFi">' + (ST.row.finita ? "Togli dalle piste finite" : "Segna come finita") + '</button>';
    b.innerHTML = h;
    var on = function (id, f) { var e = document.getElementById(id); if (e) e.onclick = f; };
    on("trMa", function () { ST.mpMode = ST.mpMode === "aggiungi" ? null : "aggiungi"; bottoni(); if (ST.mpMode) $("#trN").textContent = "Tocca la mappa vicino a un bordo rosso: aggiungo lì un macro punto."; });
    on("trMt", function () { ST.mpMode = ST.mpMode === "togli" ? null : "togli"; bottoni(); if (ST.mpMode) $("#trN").textContent = "Tocca un punto giallo per toglierlo."; });
    on("trLm", function () { levigaMacro("E1"); levigaMacro("E2"); ST.mod = true; ridisegna(false); $("#trN").textContent = "Bordi rifatti lisci passando esattamente dai macro punti gialli. Se un tratto non va, sposta o aggiungi un macro punto e rifallo. Poi Salva."; });
    on("trMr", function () { ST.mp = null; ST.mpCambiati = true; ridisegna(false); $("#trN").textContent = "Macro punti rimessi in automatico (entrata, corda, uscita di ogni curva)."; });
    on("trAg", function () { ST.aggancio = ST.aggancio === false; bottoni(); $("#trN").textContent = ST.aggancio === false ? "Aggancio spento: i punti restano esattamente dove li lasci." : "Aggancio acceso: quando lasci un punto lo porto sul bordo dell'asfalto più vicino (cordolo compreso), entro 2,5 m."; });
    on("trSc", function () { ST.mpMode = null; ST.scala = ST.scala === "macro" ? "fine" : "macro"; ridisegna(false); bottoni(); $("#trN").textContent = ST.scala === "macro" ? "Macro punti (gialli): entrata, corda e uscita di ogni curva, più qualche punto sui rettilinei. Ognuno muove solo il tratto fino ai macro punti vicini. Il cerchio giallo ✥ al centro sposta tutto il tracciato, il cerchio ⟲ a destra lo ruota. Poi passa ai punti fini per il dettaglio." : "Punti fini: correzioni di dettaglio, più ti avvicini più punti compaiono."; });
    on("trLq", function () { ST.liscia = !ST.liscia; ST.draw = null; bottoni(); $("#trN").textContent = ST.liscia ? "Tocca la mappa su un tratto di bordo con le gobbe: lo rendo liscio." : ""; });
    on("trLt", function () { leviga(ST.G.E1, -1, 0, 3); leviga(ST.G.E2, -1, 0, 3); ST.mod = true; ridisegna(false); $("#trN").textContent = "Bordi levigati su tutto il giro (puoi ripetere). Ricordati di salvare."; });
    on("trE", function () { ST.edit = !ST.edit; ridisegna(false); bottoni(); $("#trN").textContent = ST.edit ? "Trascina i punti bianchi sul bordo dell'asfalto: i vicini seguono." : ""; });
    on("trD", function () { if (ST.draw) fineDisegno(); else { ST.draw = []; ST.edit = false; ridisegna(false); bottoni(); disegnaBozza(); } });
    on("trDB", function () { if (ST.drawB) fineBordi(); else { ST.drawB = { fase: 1, b1: [], b2: [] }; ST.draw = null; ST.edit = false; ST.liscia = false; ridisegna(false); bottoni(); bozzaBordi(); } });
    on("trUB", function () { var D = ST.drawB; if (!D) return; var A = D.fase === 1 ? D.b1 : D.b2; if (A.length) A.pop(); else if (D.fase === 2) { D.fase = 1; bottoni(); } bozzaBordi(); });
    on("trXB", function () { if (ST.bozza) ST.bozza.forEach(function (l) { MAP.removeLayer(l); }); ST.bozza = []; ST.drawB = null; bottoni(); $("#trN").textContent = "Disegno annullato, il tracciato di prima è rimasto."; });
    on("trU", function () { if (ST.draw && ST.draw.length) { ST.draw.pop(); disegnaBozza(); } });
    on("trPq", function () { ST.startMode = !ST.startMode; ST.liscia = false; ST.mpMode = null; bottoni(); $("#trN").textContent = ST.startMode ? "Tocca sulla mappa il punto del traguardo: lì metto la partenza." : ""; });
    on("trIv", function () { invertiSenso(); });
    on("trBa", function () { bordiAuto(); });
    on("trGps", function () { allineaGps(); });
    on("trPdf", function () { aggiornaPdf(false); });
    on("trS", function () { if (ST.row.stato === "approvato") salvaBozza(false); else salva(ST.row.stato === "manca" && ST.G ? "da controllare" : ST.row.stato); });
    on("trXb", function () { scartaBozza(); });
    on("trK", function () { esportaKtr(); });
    on("trA", function () { salva("approvato"); });
    on("trI", function () { salva("indoor"); });
    on("trX", function () { salva("scartato"); });
    on("trR", function () { ST.G = JSON.parse(JSON.stringify(ST.G0)); ST.mod = false; ridisegna(false); });
    on("trSt", function () { ST.storico = !ST.storico; bottoni(); storico(); });
    on("trFi", function () { finita(!ST.row.finita); });
  }
  window.tracciatiBox = box;
})();
