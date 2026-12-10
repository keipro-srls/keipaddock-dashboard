/* Box › Piste e gare › «Nuova pista» (ADM-02, 25/11/2026): l'unica procedura per inserire una pista.
   Cerca per nome, indirizzo o link di Google Maps → posizione e traguardo sulla foto satellitare → dati → controllo doppioni → anteprima → bozza.
   La pista nasce SEMPRE in bozza: cat_piste.approvato = false (l'app non la vede, nessuna news) + riga tracciati «manca» con il traguardo.
   Poi si disegna in «Tracciati piste» e si approva come sempre: stessa architettura, stessa fonte dati (database Supabase).
   Niente coordinate da scrivere a mano: posizione, larghezza e direzione del traguardo vengono dalla mappa. Nessun dato inventato:
   quello che non è verificato resta vuoto e compare tra le cose da completare. */
(function () {
  "use strict";
  var LV = "1.9.4", L = null;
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
  /* ---- calcoli ---- */
  function dist(a, b) { var R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function rotta(a, b) { var r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r); return (Math.atan2(y, x) / r + 360) % 360; }
  function avanti(p, gradi, m) { var r = Math.PI / 180, R = 6371000, d = m / R, t = gradi * r, la = p[0] * r, lo = p[1] * r, la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(t)), lo2 = lo + Math.atan2(Math.sin(t) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2)); return [la2 / r, lo2 / r]; }
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  var VUOTE = { kartodromo: 1, pista: 1, karting: 1, kart: 1, circuito: 1, club: 1, di: 1, del: 1, della: 1, il: 1, la: 1, lo: 1, asd: 1, internazionale: 1, raceway: 1, racing: 1, "e": 1 };
  function parole(t) { return norm(t).split(" ").filter(function (w) { return w.length > 2 && !VUOTE[w]; }); }
  function codice(nome, paese) { return norm(nome).replace(/ /g, "-").replace(/-+/g, "-") + "-" + String(paese || "it").toLowerCase(); }
  function r7(x) { return Math.round(x * 1e7) / 1e7; }
  /* link di Google Maps: @lat,lon · !3dlat!4dlon · q=lat,lon · ll=lat,lon · coordinate scritte */
  function daLink(t) {
    var s = String(t || ""), m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|ll|query|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/) || s.match(/^\s*(-?\d{1,2}\.\d{3,})\s*[,; ]\s*(-?\d{1,3}\.\d{3,})\s*$/);
    if (!m) return null; var la = +m[1], lo = +m[2]; if (Math.abs(la) > 90 || Math.abs(lo) > 180) return null; return [la, lo];
  }
  var PROV = { "Agrigento": "AG", "Caltanissetta": "CL", "Catania": "CT", "Enna": "EN", "Messina": "ME", "Palermo": "PA", "Ragusa": "RG", "Siracusa": "SR", "Trapani": "TP", "Cosenza": "CS", "Catanzaro": "CZ", "Crotone": "KR", "Reggio Calabria": "RC", "Vibo Valentia": "VV" };
  function sigla(a) { var iso = a["ISO3166-2-lvl6"] || ""; var m = iso.match(/^IT-([A-Z]{2})$/); if (m) return m[1]; var p = (a.county || a.province || "").replace(/^Provincia (di |del |della )?/i, ""); return PROV[p] || ""; }

  var S = null;
  function nuovo() { return { pos: null, trag: [], dir: 0, senso: "", larg: null, geo: null, dati: { nome: "", paese: "IT", regione: "", citta: "", indirizzo: "", sito: "", telefono: "", lunghezza_m: "", fonte_lunghezza: "", fonte: "" }, cat: null, nonDoppione: false, fase: "trova" }; }

  async function box(m) {
    S = nuovo();
    m.innerHTML = '<h1>Nuova pista</h1><p class="sub">Cerca la pista, mettila sulla mappa, segna il traguardo e controlla i dati. Si salva sempre come <b>bozza</b>: l\'app non la vede finché non disegni il tracciato e la approvi in «Tracciati piste». I dati che non sono verificati restano vuoti.</p>'
      + '<div class="box" style="margin-bottom:12px"><h2 style="margin:0 0 8px;font-size:1.05rem">1 · Trova la pista</h2>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="npQ" type="search" placeholder="Nome, indirizzo o link di Google Maps" style="flex:1;min-width:240px" aria-label="Cerca la pista"><button class="btn p" type="button" id="npCerca">Cerca</button></div>'
      + '<div id="npRis" style="margin-top:8px"></div></div>'
      + '<div class="box" style="margin-bottom:12px"><h2 style="margin:0 0 8px;font-size:1.05rem">2 · Posizione e traguardo</h2>'
      + '<p class="muted" style="margin:0 0 8px;font-size:.88rem" id="npAiuto">Cerca la pista o tocca la mappa sul kartodromo.</p>'
      + '<div id="npM" style="height:min(60vh,520px);border-radius:10px;overflow:hidden;background:#111;position:relative;z-index:0"></div>'
      + '<div id="npTB" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div><p id="npTN" class="muted" style="font-size:.88rem;margin:6px 0 0"></p></div>'
      + '<div class="box" style="margin-bottom:12px"><h2 style="margin:0 0 8px;font-size:1.05rem">3 · Dati della pista</h2><div id="npF"></div></div>'
      + '<div class="box" style="margin-bottom:12px"><h2 style="margin:0 0 8px;font-size:1.05rem">4 · Anteprima e conferma</h2><div id="npA"></div></div>';
    $("#npCerca").onclick = cerca; $("#npQ").onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); cerca(); } };
    modulo(); anteprima();
    try { var c = await db().from("cat_piste").select("id,nome,citta,lat,lon,approvato"); S.cat = c.data || []; } catch (e) { S.cat = []; }
    try { await leaflet(); } catch (e) { $("#npM").innerHTML = '<div class="vuoto">La mappa non si carica. Controlla la connessione e riapri la pagina.</div>'; return; }
    S.map = L.map("npM", { maxZoom: 22 }).setView([41.9, 12.5], 6);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 22, maxNativeZoom: 19, attribution: "Esri World Imagery" }).addTo(S.map);
    S.map.on("click", function (e) { tocco([e.latlng.lat, e.latlng.lng]); });
    window.KNP_PROVA = { stato: function () { return S; } };
    bottoni(); disegna();
  }

  /* ---- 1 · ricerca ---- */
  async function cerca() {
    var q = $("#npQ").value.trim(), ris = $("#npRis"); if (!q) return;
    var ll = daLink(q);
    if (ll) { ris.innerHTML = '<p class="muted">Coordinate lette dal link: ' + ll[0].toFixed(6) + ', ' + ll[1].toFixed(6) + '. Cerco l\'indirizzo…</p>'; posiziona(ll, 17); inverso(ll); return; }
    if (/maps\.app\.goo\.gl|goo\.gl\/maps/i.test(q)) { ris.innerHTML = '<p class="muted">Il link corto di Google Maps non contiene le coordinate. Aprilo nel browser e copia il link lungo dalla barra degli indirizzi (quello con la @), oppure cerca per nome.</p>'; return; }
    ris.innerHTML = '<p class="muted">Cerco…</p>';
    try {
      var r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=it&q=" + encodeURIComponent(q));
      var J = await r.json();
      if (!J.length) { ris.innerHTML = '<p class="muted">Nessun risultato. Prova con il comune o la località (es. «Santa Domenica Talao»), oppure incolla il link di Google Maps.</p>'; return; }
      ris.innerHTML = J.map(function (x, i) { return '<button type="button" class="btn ghost" data-npr="' + i + '" style="display:block;width:100%;text-align:left;margin-bottom:4px;white-space:normal">' + esc(x.display_name) + '</button>'; }).join("");
      [].forEach.call(ris.querySelectorAll("[data-npr]"), function (b) { b.onclick = function () { var x = J[+b.dataset.npr]; usaGeo(x); posiziona([+x.lat, +x.lon], x.class === "leisure" || x.type === "raceway" || x.type === "track" ? 17 : 15); ris.innerHTML = '<p class="muted">Scelto: ' + esc(x.display_name) + '. Ora sposta il segnaposto sul kartodromo, se serve.</p>'; }; });
    } catch (e) { ris.innerHTML = '<p class="muted">Ricerca non riuscita (' + esc(e.message) + '). Puoi toccare direttamente la mappa.</p>'; }
  }
  async function inverso(ll) {
    try { var r = await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=it&lat=" + ll[0] + "&lon=" + ll[1]); var x = await r.json(); if (x && x.address) { usaGeo(x); var ri = $("#npRis"), pr = ri.querySelector("p"); ri.innerHTML = (pr && /Coordinate lette/.test(pr.textContent) ? '<p class="muted">' + esc(pr.textContent.replace(/ Cerco l'indirizzo…$/, "")) + '</p>' : '') + '<p class="muted">Indirizzo trovato: ' + esc(x.display_name) + '</p>'; } } catch (e) {}
  }
  function usaGeo(x) {
    var a = x.address || {}, D = S.dati, com = a.village || a.town || a.city || a.municipality || a.hamlet || "", pr = sigla(a);
    S.geo = x;
    if (!D.paese || D.paese === "IT") D.paese = String(a.country_code || "it").toUpperCase();
    if (!D.regione && a.state) D.regione = a.state;
    if (!D.citta && com) D.citta = com + (pr ? " (" + pr + ")" : "");
    if (!D.indirizzo && com) D.indirizzo = [a.road, a.hamlet && a.hamlet !== com ? a.hamlet : null, [a.postcode, com].filter(Boolean).join(" ") + (pr ? " (" + pr + ")" : "")].filter(Boolean).join(", ");
    if (!D.nome && x.class === "leisure" && x.name) D.nome = x.name;
    if (!D.fonte) D.fonte = "OpenStreetMap (ricerca nel Box)";
    modulo(); anteprima();
  }

  /* ---- 2 · mappa: posizione, traguardo, direzione ---- */
  function posiziona(ll, z) { S.pos = [r7(ll[0]), r7(ll[1])]; if (S.map) S.map.setView(ll, z || Math.max(S.map.getZoom(), 17)); disegna(); anteprima(); }
  function tocco(ll) {
    if (S.fase === "traguardo") { S.trag.push([r7(ll[0]), r7(ll[1])]); if (S.trag.length === 2) { S.fase = "fatto"; calcolaTrag(); } disegna(); bottoni(); anteprima(); return; }
    posiziona(ll); if (!S.geo) inverso(ll);
  }
  function calcolaTrag() { var A = S.trag[0], B = S.trag[1]; S.larg = Math.round(dist(A, B) * 10) / 10; if (!S.dirScelta) S.dir = Math.round((rotta(A, B) + 90) % 360); }
  function bottoni() {
    var b = $("#npTB"); if (!b) return;
    var h = '<button class="btn' + (S.fase === "traguardo" ? ' p' : '') + '" type="button" id="npTr">' + (S.fase === "traguardo" ? (S.trag.length ? "Tocca l'altro bordo della pista" : "Tocca un bordo della pista sulla linea") : (S.trag.length === 2 ? "Rifai il traguardo" : "Metti il traguardo")) + '</button>';
    if (S.trag.length === 2) h += '<button class="btn" type="button" id="npDir">Inverti la direzione di marcia</button>';
    h += '<span style="display:inline-flex;gap:6px;align-items:center;margin-left:4px">Senso del giro: <label><input type="radio" name="npSenso" value="clockwise"' + (S.senso === "clockwise" ? " checked" : "") + '> orario</label><label><input type="radio" name="npSenso" value="anticlockwise"' + (S.senso === "anticlockwise" ? " checked" : "") + '> antiorario</label><label><input type="radio" name="npSenso" value=""' + (!S.senso ? " checked" : "") + '> non verificato</label></span>';
    b.innerHTML = h;
    $("#npTr").onclick = function () { S.fase = "traguardo"; S.trag = []; S.larg = null; S.dirScelta = false; disegna(); bottoni(); };
    if ($("#npDir")) $("#npDir").onclick = function () { S.dir = (S.dir + 180) % 360; S.dirScelta = true; disegna(); anteprima(); };
    [].forEach.call(b.querySelectorAll('[name="npSenso"]'), function (r) { r.onchange = function () { S.senso = r.value; anteprima(); }; });
    $("#npAiuto").textContent = S.fase === "traguardo" ? "Zooma sulla linea del traguardo e tocca i due bordi dell'asfalto, uno per lato. Larghezza e direzione le calcolo io." : "Tocca la mappa per spostare il segnaposto sul kartodromo. Poi «Metti il traguardo».";
  }
  function disegna() {
    if (!S.map) return; (S.lay || []).forEach(function (l) { S.map.removeLayer(l); }); S.lay = [];
    if (S.pos) S.lay.push(L.circleMarker(S.pos, { radius: 8, color: "#fff", weight: 2, fillColor: "#E1251B", fillOpacity: 1 }).addTo(S.map));
    S.trag.forEach(function (p) { S.lay.push(L.circleMarker(p, { radius: 5, color: "#000", weight: 1, fillColor: "#FFD400", fillOpacity: 1 }).addTo(S.map)); });
    if (S.trag.length === 2) {
      var A = S.trag[0], B = S.trag[1], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], P = avanti(M, S.dir, Math.max(8, S.larg || 8));
      S.lay.push(L.polyline([A, B], { color: "#FFD400", weight: 4 }).addTo(S.map));
      S.lay.push(L.polyline([M, P], { color: "#FFD400", weight: 3, dashArray: "4 4" }).addTo(S.map));
      S.lay.push(L.circleMarker(P, { radius: 4, color: "#FFD400", fillColor: "#FFD400", fillOpacity: 1 }).addTo(S.map));
      $("#npTN").textContent = "Traguardo largo " + String(S.larg).replace(".", ",") + " m · direzione di marcia " + S.dir + "° (la freccia gialla tratteggiata). Se il kart va dall'altra parte: «Inverti la direzione di marcia».";
    } else $("#npTN").textContent = S.pos ? "Posizione: " + S.pos[0].toFixed(6) + ", " + S.pos[1].toFixed(6) : "";
  }

  /* ---- 3 · modulo dati ---- */
  var CAMPI = [["nome", "Nome della pista", 1], ["paese", "Paese (sigla, es. IT)", 1], ["regione", "Regione"], ["citta", "Comune (con sigla della provincia)"], ["indirizzo", "Indirizzo"], ["sito", "Sito ufficiale"], ["telefono", "Telefono"], ["lunghezza_m", "Lunghezza ufficiale (m)"], ["fonte_lunghezza", "Fonte della lunghezza (link o «gestore»)"], ["fonte", "Fonti dei dati"]];
  function modulo() {
    var f = $("#npF"); if (!f) return; var D = S.dati;
    f.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px 12px">' + CAMPI.map(function (c) {
      return '<label style="display:block;font-size:.88rem">' + esc(c[1]) + (c[2] ? ' <b style="color:#E1251B">*</b>' : ' <span class="muted">(facoltativo)</span>') + '<input data-np="' + c[0] + '" value="' + esc(D[c[0]]) + '"' + (c[0] === "lunghezza_m" ? ' type="number" min="100" max="5000" step="1"' : '') + ' style="width:100%;box-sizing:border-box;margin-top:3px"></label>'; }).join("") + '</div>'
      + '<p class="muted" style="font-size:.82rem;margin:8px 0 0"><b style="color:#E1251B">*</b> obbligatori per la bozza, insieme alla posizione sulla mappa. Il codice della pista si crea dal nome.</p>';
    [].forEach.call(f.querySelectorAll("[data-np]"), function (i) { i.oninput = function () { D[i.dataset.np] = i.value.trim(); anteprima(); }; });
  }

  /* ---- doppioni: stesso codice, nome simile o pista entro 2 km ---- */
  function doppioni() {
    var D = S.dati, id = codice(D.nome, D.paese), pw = parole(D.nome), out = [];
    (S.cat || []).forEach(function (c) {
      var perche = [];
      if (c.id === id) perche.push("stesso codice");
      if (S.pos && c.lat != null && c.lon != null) { var d = dist(S.pos, [c.lat, c.lon]); if (d < 2000) perche.push("a " + (d < 1000 ? Math.round(d) + " m" : (d / 1000).toFixed(1).replace(".", ",") + " km")); }
      var cw = parole(c.nome); if (pw.length && cw.length && pw.filter(function (w) { return cw.indexOf(w) >= 0; }).length >= Math.min(pw.length, cw.length, 2)) perche.push("nome simile");
      if (perche.length) out.push({ c: c, perche: perche });
    });
    return out;
  }

  /* ---- 4 · anteprima ---- */
  function controlli() {
    var D = S.dati, ob = [], fac = [];
    if (!D.nome) ob.push("il nome"); if (!/^[A-Z]{2}$/.test(D.paese || "")) ob.push("il paese (2 lettere)"); if (!S.pos) ob.push("la posizione sulla mappa");
    if (D.lunghezza_m && !D.fonte_lunghezza) ob.push("la fonte della lunghezza (o togli la lunghezza)");
    if (S.trag.length !== 2) fac.push("traguardo sulla mappa"); if (!S.senso) fac.push("senso del giro verificato"); if (!D.lunghezza_m) fac.push("lunghezza ufficiale con fonte");
    if (!D.sito) fac.push("sito ufficiale"); fac.push("tracciato disegnato e approvato in «Tracciati piste»");
    return { ob: ob, fac: fac };
  }
  function anteprima() {
    var a = $("#npA"); if (!a) return;
    var D = S.dati, K = controlli(), dup = doppioni(), id = codice(D.nome || "pista", D.paese), idPreso = (S.cat || []).some(function (c) { return c.id === id; });
    var riga = function (k, v) { return '<tr><th style="text-align:left;width:38%">' + esc(k) + '</th><td>' + (v ? esc(v) : '<span class="muted">—</span>') + '</td></tr>'; };
    a.innerHTML = '<div class="tw"><table><tbody>'
      + riga("Codice", D.nome ? id : "") + riga("Nome", D.nome) + riga("Comune", D.citta) + riga("Regione · paese", [D.regione, D.paese].filter(Boolean).join(" · ")) + riga("Indirizzo", D.indirizzo)
      + riga("Posizione", S.pos ? S.pos[0].toFixed(6) + ", " + S.pos[1].toFixed(6) + " (dalla mappa)" : "")
      + riga("Traguardo", S.trag.length === 2 ? "largo " + String(S.larg).replace(".", ",") + " m · direzione " + S.dir + "° · dalla foto satellitare, da verificare in pista" : "")
      + riga("Senso del giro", S.senso === "clockwise" ? "orario" : S.senso === "anticlockwise" ? "antiorario" : "")
      + riga("Lunghezza", D.lunghezza_m ? D.lunghezza_m + " m · fonte: " + (D.fonte_lunghezza || "manca") : "") + riga("Sito", D.sito) + riga("Telefono", D.telefono) + riga("Fonti", D.fonte)
      + '</tbody></table></div>'
      + (dup.length ? '<div class="box" style="margin-top:10px;border-color:#E1251B"><b style="color:#E1251B">Possibile doppione</b><ul style="margin:6px 0 6px 18px">' + dup.map(function (x) { return '<li>' + esc(x.c.nome) + ' <span class="muted">(' + esc(x.c.id) + (x.c.citta ? ' · ' + esc(x.c.citta) : '') + (x.c.approvato ? '' : ' · bozza') + ')</span> · ' + esc(x.perche.join(", ")) + '</li>'; }).join("") + '</ul>'
        + (idPreso ? '<p style="margin:0">Il codice <b>' + esc(id) + '</b> esiste già: cambia il nome o apri la pista esistente.</p>' : '<label><input type="checkbox" id="npNoDup"' + (S.nonDoppione ? " checked" : "") + '> Ho controllato: è una pista diversa</label>') + '</div>' : '<p class="muted" style="margin:8px 0 0">Nessun doppione: nessuna pista con lo stesso nome o entro 2 km.</p>')
      + (K.ob.length ? '<p style="margin:10px 0 0"><b>Per salvare la bozza manca:</b> ' + esc(K.ob.join(", ")) + '.</p>' : '')
      + '<p class="muted" style="margin:6px 0 0"><b>Da completare prima dell\'approvazione:</b> ' + esc(K.fac.join(" · ")) + '.</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn p" type="button" id="npSalva"' + (K.ob.length || idPreso || (dup.length && !S.nonDoppione) ? ' disabled' : '') + '>Salva come bozza</button></div><p id="npEsito" style="margin:8px 0 0"></p>';
    if ($("#npNoDup")) $("#npNoDup").onchange = function () { S.nonDoppione = this.checked; anteprima(); };
    $("#npSalva").onclick = salva;
  }

  async function salva() {
    var b = $("#npSalva"), out = $("#npEsito"), D = S.dati, id = codice(D.nome, D.paese), K = controlli();
    b.disabled = true; out.textContent = "Salvo…";
    var note = [D.telefono ? "Tel. " + D.telefono : null, "Bozza creata con «Nuova pista» il " + new Date().toLocaleDateString("it-IT"), K.fac.length ? "Da completare: " + K.fac.join(", ") : null].filter(Boolean).join(" · ");
    var riga = { id: id, nome: D.nome, paese: D.paese, regione: D.regione || null, citta: D.citta || null, indirizzo: D.indirizzo || null, lat: S.pos[0], lon: S.pos[1], coord_precisione: "mappa del Box",
      sito: D.sito || null, fonte: D.fonte || null, note: note, lunghezza_m: D.lunghezza_m ? Math.round(+D.lunghezza_m) : null, fonte_lunghezza: D.lunghezza_m ? D.fonte_lunghezza : null,
      larghezza_m: null, senso: S.senso || null, approvato: false };
    var r = await db().from("cat_piste").insert(riga);
    if (r.error) { b.disabled = false; out.textContent = "Non salvata: " + r.error.message; return; }
    var tr = { pista_id: id, stato: "manca", note: "Bozza da «Nuova pista»: tracciato da disegnare", aggiornato: new Date().toISOString(), aggiornato_da: ((window.KBOXUSER && window.KBOXUSER()) || {}).id || null };
    if (S.trag.length === 2) tr.traguardo = { a: S.trag[0], b: S.trag[1], dir_gradi: S.dir, larghezza_m: S.larg, fonte: "mappa satellitare Box", messo_il: new Date().toISOString(), da_verificare: true };
    var w = await db().from("tracciati").insert(tr);
    if (w.error) { out.innerHTML = 'Pista salvata in bozza nel catalogo, ma la riga del tracciato no: ' + esc(w.error.message) + (/traguardo/i.test(w.error.message) ? ' (manca l\'aggiornamento del database per il traguardo).' : '') + ' Il traguardo non è stato salvato: rimettilo dopo.'; return; }
    S.cat.push({ id: id, nome: D.nome, citta: D.citta, lat: S.pos[0], lon: S.pos[1], approvato: false });
    out.innerHTML = '<b>Bozza salvata: ' + esc(D.nome) + '</b> (' + esc(id) + '). L\'app non la vede ancora. Prossimo passo: «Tracciati piste», filtro «manca», disegna il tracciato e approvalo.';
  }

  window.nuovaPistaBox = box;
  window.KNP = { daLink: daLink, codice: codice, parole: parole };
})();
