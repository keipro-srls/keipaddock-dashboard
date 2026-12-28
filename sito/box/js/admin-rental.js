/* KartLab Pro · Box · KartLab Pro e KartLab Rental (RENTAL-LANCIO, Direzione 05/12/2026).
   Tre pagine nel gruppo Pagamenti, con l'architettura di sempre del Box:
   «Pro e Rental» = registrazioni, attività, prove, abbonati, pass, ricavi, conversioni e disdette per prodotto, con il consolidato KeiPRO
                    senza doppi conteggi (karting.admin_prodotti). Chi usa il Rental con il Pro è a parte, non è un abbonato Rental.
   «Powered by»   = gli spazi dei partner nelle app (comune.powered_elenco / powered_salva), con viste e clic.
   «Affiliazioni QR» = scansioni, registrazioni e paganti per circuito; la commissione è un campo: vuota finché non c'è un accordo approvato.
   Nessun prezzo e nessuna percentuale scritti nel codice. Solo admin. Se il database non ha ancora le funzioni, la pagina lo dice. */
(function () {
  "use strict";
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function cli() { return window.KBOX_SBPROVA || (window.KBOX_CLI && window.KBOX_CLI()) || window.sb; }
  function eur(c) { return ((+c || 0) / 100).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; }
  function n(x) { return (+x || 0).toLocaleString("it-IT"); }
  function toast(t, ko) { var e = document.createElement("div"); e.className = "toast" + (ko ? " ko" : ""); e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.remove(); }, ko ? 5200 : 2600); }
  function manca(m, r) { m.innerHTML = '<div class="vuoto">' + esc(r && r.error ? (/function|does not exist|schema/i.test(r.error.message || "") ? "Il database non ha ancora le funzioni di KartLab Rental (migrazione 20261205130000 da applicare)." : r.error.message) : "Niente da mostrare.") + "</div>"; }
  function c(t, v, s, cl) { return '<div class="c' + (cl ? " " + cl : "") + '"><small>' + esc(t) + "</small><b>" + v + "</b>" + (s ? "<span>" + esc(s) + "</span>" : "") + "</div>"; }

  var PROD = "tutti", GG = 30;
  try { PROD = localStorage.getItem("box-prodotto") || "tutti"; } catch (e) {}

  /* ---------- Pro e Rental ----------
     BOX-DASH-01 (06/12/2026, metodo dataviz): prima il numero che conta (incasso del mese, una volta sola), poi come si divide
     tra Pro e Rental, l'andamento degli ultimi 6 mesi e gli utenti per app; sotto i dettagli del periodo, senza ripetere i ricavi.
     Colori: solo i rossi del marchio (Pro rosso, Rental rosso scuro, «tutti e due» a righe dei due), validati con lo script della skill;
     ogni parte ha il suo nome nella legenda e la sua quota scritta, mai solo il colore; i numeri sono anche in tabella. */
  window.prodottiBox = async function (m) {
    m.innerHTML = '<div class="vuoto">Carico…</div>';
    var r = await cli().schema("karting").rpc("admin_prodotti", { p_giorni: GG });
    if (r.error || !r.data) return manca(m, r);
    var d = r.data, P = d.pro || {}, R = d.rental || {}, K = d.keipro || {};
    var h = "<h1>Pro e Rental</h1><p class=\"sub\">Un solo account KartLab Pro per pilota, contato per l'app che usa. Il Pro che comprende il Rental è incasso Pro.</p>" +
      '<div id="prMese"></div>' +
      '<h2 class="dv-h">Dettagli del periodo</h2><div class="gtabs" role="tablist" id="prSel">' + [["tutti", "Tutti"], ["pro", "KartLab Pro"], ["rental", "KartLab Rental"]].map(function (x) {
        return '<button type="button" role="tab" data-pr="' + x[0] + '" aria-selected="' + (PROD === x[0]) + '">' + x[1] + "</button>";
      }).join("") + '<select id="prGg" class="dv-sel" aria-label="Periodo" style="margin-left:auto">' + [7, 30, 90, 365].map(function (g) { return "<option value=\"" + g + "\"" + (g === GG ? " selected" : "") + ">Ultimi " + g + " giorni</option>"; }).join("") + "</select></div>";
    if (PROD === "tutti") {
      h += "<h3 class=\"dv-h3\">KeiPRO</h3><div class=\"kpi\">" +
        c("Iscritti", n(K.iscritti), "account, esclusi quelli di collaudo") + c("Abbonati paganti", n(K.paganti), "Pro e Rental, ognuno una volta") +
        c("Pass 24H", eur(K.pass_ricavo_cent), "nel periodo, solo pagamenti veri") + "</div>";
    }
    if (PROD !== "rental") {
      h += "<h3 class=\"dv-h3\">KartLab Pro</h3><div class=\"kpi\">" +
        c("Registrazioni", n(P.registrazioni)) + c("Attivi", n(P.attivi), "hanno caricato giri") + c("Prove Pro", n(P.in_prova), "14 giorni") +
        c("Abbonati", n(P.abbonati), "Pro e Racing") + c("Nuovi abbonamenti", n(P.nuovi_abbonamenti)) + c("Disdette", n(P.disdette), "", P.disdette ? "r" : "") + "</div>";
    }
    if (PROD !== "pro") {
      h += "<h3 class=\"dv-h3\">KartLab Rental</h3><div class=\"kpi\">" +
        c("Registrazioni", n(R.registrazioni), "dalle pagine del Rental") + c("Attivi", n(R.attivi), n(R.turni) + " turni") +
        c("Abbonati Rental", n(R.abbonati), "abbonamento diretto") + c("Rental tramite Pro", n(R.tramite_pro), "non sono abbonati Rental") +
        c("Pass 24H", n(R.pass), eur(R.pass_ricavo_cent) + (R.pass_ripetuti ? " · " + n(R.pass_ripetuti) + " ripetuti" : "")) +
        c("Dal pass all'abbonamento", n(R.pass_poi_abbonamento)) + c("Dal Rental al Pro", n(R.verso_pro)) + c("Nuovi abbonamenti", n(R.nuovi_abbonamenti)) + c("Disdette", n(R.disdette), "", R.disdette ? "r" : "") + "</div>";
      var A = d.affiliazioni || [];
      if (A.length) h += "<h3 class=\"dv-h3\">Dal QR delle piste</h3><div class=\"tw\"><table><thead><tr><th>Circuito</th><th>Scansioni</th><th>Registrazioni</th><th>Paganti</th><th>Pass</th><th>Base</th><th>Commissione</th></tr></thead><tbody>" +
        A.map(function (x) { return "<tr><td>" + esc(x.circuito) + "</td><td>" + n(x.scansioni) + "</td><td>" + n(x.registrazioni) + "</td><td>" + n(x.paganti) + "</td><td>" + n(x.pass) + "</td><td class=\"nw\">" + eur(x.base_cent) + "</td><td>" + (x.percentuale == null ? '<span class="pill">da definire</span>' : esc(x.percentuale) + "%") + "</td></tr>"; }).join("") + "</tbody></table></div>";
    }
    m.innerHTML = h;
    incassiMese(m.querySelector("#prMese"));
    [].forEach.call(m.querySelectorAll("[data-pr]"), function (b) { b.onclick = function () { PROD = b.getAttribute("data-pr"); try { localStorage.setItem("box-prodotto", PROD); } catch (e) {} window.prodottiBox(m); }; });
    m.querySelector("#prGg").onchange = function (e) { GG = +e.target.value; window.prodottiBox(m); };
  };

  /* ---------- Incasso del mese: Pro, Rental e totale (BOX-APP-01, Salvo 06/12/2026) ----------
     Abbonamenti attivi nel mese ricondotti al mese (trimestrale ÷ 3, semestrale ÷ 6, annuale ÷ 12) + Pass 24H del mese.
     L'incasso va al prodotto del piano pagato: il Pro che comprende il Rental è incasso Pro. Utenti per app: un utente unico, contato per l'app che usa. */
  var MESE = null;
  function chiaveMese(dt) { return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0"); }
  function nomeMese(k, corto) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString("it-IT", corto ? { month: "short" } : { month: "long", year: "numeric" }); }
  function pct(v, t) { return t > 0 ? Math.round(v * 100 / t) : 0; }
  /* barra segmentata alta: ogni parte un blocco con la sua quota scritta dentro se ci sta; nome e valore nel title e nell'aria-label */
  function barra(parti, nome) {
    var t = parti.reduce(function (s, x) { return s + (+x.v || 0); }, 0);
    if (!t) return '<div class="dv-seg dv-vuota" role="img" aria-label="' + esc(nome) + ': nessun dato"><span>Ancora niente</span></div>';
    return '<div class="dv-seg" role="img" aria-label="' + esc(nome + ": " + parti.map(function (x) { return x.nome + " " + x.testo + " (" + pct(x.v, t) + "%)"; }).join(", ")) + '">' +
      parti.filter(function (x) { return +x.v > 0; }).map(function (x) {
        var q = pct(x.v, t);
        return '<span class="dv-b ' + x.cl + '" style="flex:' + x.v + ' 0 0" title="' + esc(x.nome + ": " + x.testo + " · " + q + "%") + '">' + (q >= 12 ? q + "%" : "") + "</span>";
      }).join("") + "</div>";
  }
  function legenda(parti) { return '<ul class="dv-leg">' + parti.map(function (x) { return '<li><i class="dv-sw ' + x.cl + '"></i>' + esc(x.nome) + " <b>" + esc(x.testo) + "</b></li>"; }).join("") + "</ul>"; }
  /* colonne impilate degli ultimi 6 mesi: un asse solo, Pro sotto e Rental sopra con 2 px di stacco, tooltip su ogni colonna, il mese scelto in evidenza */
  function andamento(L) {
    var max = Math.max.apply(null, L.map(function (x) { return x.tot; }).concat([100])), raw = max / 3, mag = Math.pow(10, Math.floor(Math.log10(raw))), passo = mag * 10;
    [1, 2, 2.5, 5, 10].some(function (k) { if (k * mag >= raw) { passo = k * mag; return true; } });
    var top = Math.max(passo * Math.ceil(max / passo), 1), righe = [];
    for (var v = 0; v <= top; v += passo) righe.push(v);
    return '<div class="dv-ch" role="img" aria-label="Incasso degli ultimi 6 mesi, Pro e Rental">' +
      '<div class="dv-asse">' + righe.map(function (v) { return '<span style="bottom:' + (v / top * 100) + '%">' + Math.round(v / 100).toLocaleString("it-IT") + " €</span>"; }).join("") + "</div>" +
      '<div class="dv-plot"><div class="dv-griglia" aria-hidden="true">' + righe.map(function (v) { return '<i class="dv-g" style="bottom:' + (v / top * 100) + '%"></i>'; }).join("") + "</div>" +
      L.map(function (x) {
        var hp = x.pro / top * 100, hr = x.ren / top * 100;
        return '<div class="dv-col' + (x.k === MESE ? " on" : "") + '" tabindex="0" data-mese="' + x.k + '" title="' + esc(nomeMese(x.k) + " · Pro " + eur(x.pro) + " · Rental " + eur(x.ren) + " · totale " + eur(x.tot)) + '">' +
          '<div class="dv-pila">' + (x.ren > 0 ? '<span class="dv-b ren" style="height:' + hr + '%"></span>' : "") + (x.pro > 0 ? '<span class="dv-b pro" style="height:' + hp + '%"></span>' : "") + "</div>" +
          (x.k === MESE ? '<b class="dv-val">' + eur(x.tot) + "</b>" : "") + "<small>" + esc(nomeMese(x.k, true)) + "</small></div>";
      }).join("") + "</div></div>";
  }
  async function incassiMese(el) {
    if (!el) return;
    var ora = new Date(), mesi = [];
    for (var i = 0; i < 12; i++) mesi.push(chiaveMese(new Date(ora.getFullYear(), ora.getMonth() - i, 1)));
    if (!MESE) MESE = mesi[0];
    var p = MESE.split("-"), sei = [];
    for (var j = 5; j >= 0; j--) sei.push(chiaveMese(new Date(+p[0], +p[1] - 1 - j, 1)));
    el.innerHTML = '<div class="vuoto">Carico l\'incasso del mese…</div>';
    var rr = await Promise.all(sei.map(function (k) { return cli().schema("karting").rpc("admin_incassi_mese", { p_mese: k + "-01" }).then(function (x) { return x; }, function (e) { return { error: e }; }); }));
    if (!el.isConnected) return;
    var r = rr[rr.length - 1];
    if (!r || r.error || !r.data) { el.innerHTML = '<div class="vuoto">' + esc(r && r.error && /function|does not exist|schema/i.test(r.error.message || "") ? "Incasso del mese: migrazione 20261206140000 da applicare." : (r && r.error && r.error.message) || "Incasso del mese non disponibile.") + "</div>"; return; }
    var d = r.data, P = d.pro || {}, R = d.rental || {}, U = d.utenti || {}, E = d.eccedenze || [];
    var pro = +P.abbonamenti_cent || 0, rt = (+R.abbonamenti_cent || 0) + (+R.pass_cent || 0);
    var serie = rr.map(function (x, i) { var q = (x && x.data) || {}, a = +((q.pro || {}).abbonamenti_cent) || 0, b = (+((q.rental || {}).abbonamenti_cent) || 0) + (+((q.rental || {}).pass_cent) || 0); return { k: sei[i], pro: a, ren: b, tot: a + b }; });
    var prima = serie[serie.length - 2], delta = prima && prima.tot ? (+d.totale_cent || 0) - prima.tot : null;
    var PI = [{ nome: "KartLab Pro", v: pro, testo: eur(pro), cl: "pro" }, { nome: "KartLab Rental", v: rt, testo: eur(rt), cl: "ren" }];
    var PU = [{ nome: "Solo Pro", v: +U.solo_pro || 0, testo: n(U.solo_pro), cl: "pro" }, { nome: "Pro e Rental", v: +U.entrambi || 0, testo: n(U.entrambi), cl: "due" }, { nome: "Solo Rental", v: +U.solo_rental || 0, testo: n(U.solo_rental), cl: "ren" }];
    var h = '<section class="dv-card">' +
      '<div class="dv-top"><div><small class="dv-lab">Incasso di ' + esc(nomeMese(d.mese || MESE)) + '</small><b class="dv-hero">' + eur(d.totale_cent) + "</b>" +
      '<span class="dv-nota">' + (delta == null ? "Pro + Rental" : (delta >= 0 ? "▲ +" : "▼ −") + eur(Math.abs(delta)) + " rispetto a " + esc(nomeMese(prima.k)) ) + "</span></div>" +
      '<select id="prMeseSel" class="dv-sel" aria-label="Mese">' + mesi.map(function (k) { return '<option value="' + k + '"' + (k === MESE ? " selected" : "") + ">" + esc(nomeMese(k)) + "</option>"; }).join("") + "</select></div>" +
      barra(PI, "Incasso del mese per prodotto") + legenda(PI) +
      '<div class="dv-due"><div><small class="dv-lab">KartLab Pro</small><b class="dv-num">' + eur(pro) + '</b><span class="dv-nota">' + n(P.abbonati) + " abbonati" + (P.fondatori ? " · " + n(P.fondatori) + " fondatori" : "") + "</span></div>" +
      '<div><small class="dv-lab">KartLab Rental</small><b class="dv-num">' + eur(rt) + '</b><span class="dv-nota">' + n(R.abbonati) + " abbonati " + eur(R.abbonamenti_cent) + " · " + n(R.pass) + " pass " + eur(R.pass_cent) + "</span></div></div>" +
      '<h3 class="dv-h3">Ultimi 6 mesi</h3>' + andamento(serie) +
      '<details class="dv-tab"><summary>Vedi i numeri</summary><div class="tw"><table><thead><tr><th>Mese</th><th>Pro</th><th>Rental</th><th>Totale</th></tr></thead><tbody>' +
      serie.slice().reverse().map(function (x) { return '<tr><td>' + esc(nomeMese(x.k)) + '</td><td class="nw">' + eur(x.pro) + '</td><td class="nw">' + eur(x.ren) + '</td><td class="nw"><b>' + eur(x.tot) + "</b></td></tr>"; }).join("") + "</tbody></table></div></details>" +
      '<p class="dv-piede">Abbonamenti attivi nel mese ricondotti al mese (trimestrale ÷ 3, semestrale ÷ 6, annuale ÷ 12) più i Pass 24H pagati nel mese. Esclusi omaggi, prove e pagamenti di test.</p></section>' +
      '<section class="dv-card"><div class="dv-top"><div><small class="dv-lab">Utenti per app</small><b class="dv-num">' + n(U.totale) + '</b><span class="dv-nota">usano le app, su ' + n(U.iscritti) + " account iscritti</span></div></div>" +
      barra(PU, "Utenti per app") + legenda(PU) +
      '<p class="dv-piede">Pro: ha caricato giri o ha un abbonamento Pro. Rental: si è registrato dal Rental, ha turni Rental, un pass, un abbonamento Rental o è arrivato dal QR di una pista.</p></section>';
    if (E.length) h += '<section class="dv-card dv-avviso"><h3 class="dv-h3">FONDATORE oltre i 50 posti</h3><p class="sub">Pagamenti con il prezzo fondatore arrivati quando i posti erano finiti: da controllare su Stripe.</p><div class="tw"><table><thead><tr><th>Quando</th><th>Email</th><th>Prodotto</th><th>Importo</th><th>Nota</th></tr></thead><tbody>' +
      E.map(function (x) { return '<tr><td class="nw">' + esc(new Date(x.quando).toLocaleString("it-IT")) + "</td><td>" + esc(x.email) + "</td><td>" + esc(x.prodotto) + '</td><td class="nw">' + (x.importo_cent != null ? eur(x.importo_cent) : "–") + "</td><td>" + esc(x.nota || "") + "</td></tr>"; }).join("") + "</tbody></table></div></section>";
    el.innerHTML = h;
    el.querySelector("#prMeseSel").onchange = function (e) { MESE = e.target.value; incassiMese(el); };
    [].forEach.call(el.querySelectorAll(".dv-col"), function (b) { var vai = function () { MESE = b.getAttribute("data-mese"); incassiMese(el); }; b.onclick = vai; b.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); vai(); } }; });
  }

  /* ---------- Powered by ---------- */
  var POS = { home: "Home", fine_turno: "Fine turno", riepilogo: "Riepilogo", sito: "Sito" };
  window.poweredBox = async function (m) {
    m.innerHTML = '<div class="vuoto">Carico…</div>';
    var r = await cli().schema("comune").rpc("powered_elenco");
    if (r.error) return manca(m, r);
    var L = r.data || [];
    m.innerHTML = '<h1>Powered by</h1><p class="sub">Gli spazi dei partner dentro KartLab Pro e KartLab Rental. Nell\'app compare solo uno spazio attivo, autorizzato e nel periodo. Viste e clic contati dall\'app.</p>' +
      '<div class="bar"><button class="btn p" type="button" id="pbNuovo">+ Nuovo spazio</button><span class="conta">' + L.length + (L.length === 1 ? " spazio" : " spazi") + "</span></div>" +
      '<div class="tw"><table><thead><tr><th>Partner</th><th>Prodotto</th><th>Dove</th><th>Periodo</th><th>Stato</th><th>Viste</th><th>Clic</th></tr></thead><tbody>' +
      (L.length ? L.map(function (x, i) {
        return '<tr class="clic" data-i="' + i + '"><td>' + esc(x.nome) + "</td><td>" + esc(x.prodotto) + "</td><td>" + esc(POS[x.posizione] || x.posizione || "ovunque") + (x.pista_id ? "<br><small>" + esc(x.pista_id) + "</small>" : "") + "</td><td class=\"nw\">" + esc((x.dal || "…") + " → " + (x.al || "…")) + "</td><td>" +
          (x.attivo && x.autorizzato ? '<span class="pill ok">attivo</span>' : !x.autorizzato ? '<span class="pill wa">da autorizzare</span>' : '<span class="pill">spento</span>') + "</td><td>" + n(x.viste) + "</td><td>" + n(x.clic) + "</td></tr>";
      }).join("") : '<tr><td colspan="7"><div class="vuoto">Nessuno spazio.</div></td></tr>') + "</tbody></table></div><div id=\"pbForm\"></div>";
    function modulo(x) {
      x = x || { prodotto: "rental", posizione: "home", attivo: true, autorizzato: false };
      var f = m.querySelector("#pbForm");
      f.innerHTML = '<h2>' + (x.id ? "Modifica " + esc(x.nome) : "Nuovo spazio") + '</h2><form id="pbF" class="riga" style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">' +
        '<label class="l">Partner<input name="nome" required maxlength="80" value="' + esc(x.nome || "") + '"></label>' +
        '<label class="l">Prodotto<select name="prodotto">' + ["rental", "pro", "tutti"].map(function (p) { return "<option" + (x.prodotto === p ? " selected" : "") + ">" + p + "</option>"; }).join("") + "</select></label>" +
        '<label class="l">Dove<select name="posizione">' + Object.keys(POS).map(function (p) { return '<option value="' + p + '"' + (x.posizione === p ? " selected" : "") + ">" + POS[p] + "</option>"; }).join("") + "</select></label>" +
        '<label class="l">Solo sulla pista (id del catalogo, facoltativo)<input name="pista_id" value="' + esc(x.pista_id || "") + '"></label>' +
        '<label class="l">Logo (URL)<input name="logo_url" value="' + esc(x.logo_url || "") + '"></label>' +
        '<label class="l">Link<input name="link" value="' + esc(x.link || "") + '"></label>' +
        '<label class="l">Dal<input type="date" name="dal" value="' + esc(x.dal || "") + '"></label><label class="l">Al<input type="date" name="al" value="' + esc(x.al || "") + '"></label>' +
        '<label class="chiedi"><input type="checkbox" name="autorizzato"' + (x.autorizzato ? " checked" : "") + "> Autorizzato dal partner</label>" +
        '<label class="chiedi"><input type="checkbox" name="attivo"' + (x.attivo ? " checked" : "") + "> Attivo</label>" +
        '<label class="l" style="flex:1 1 100%">Note<input name="note" value="' + esc(x.note || "") + '"></label>' +
        '<button class="btn p" type="submit">Salva</button></form>';
      f.querySelector("#pbF").onsubmit = async function (e) {
        e.preventDefault(); var F = e.target, p = { id: x.id || "" };
        ["nome", "prodotto", "posizione", "pista_id", "logo_url", "link", "dal", "al", "note"].forEach(function (k) { p[k] = F[k].value.trim(); });
        p.autorizzato = F.autorizzato.checked; p.attivo = F.attivo.checked;
        var s = await cli().schema("comune").rpc("powered_salva", { p: p });
        if (s.error) return toast(s.error.message, true);
        toast("Salvato"); window.poweredBox(m);
      };
      f.scrollIntoView({ behavior: "smooth" });
    }
    m.querySelector("#pbNuovo").onclick = function () { modulo(null); };
    [].forEach.call(m.querySelectorAll("tr[data-i]"), function (tr) { tr.onclick = function () { modulo(L[+tr.getAttribute("data-i")]); }; });
  };

  /* ---------- Affiliazioni QR ---------- */
  window.affiliazioniBox = async function (m) {
    m.innerHTML = '<div class="vuoto">Carico…</div>';
    var rr = await Promise.all([cli().schema("comune").rpc("affiliazioni_elenco"), cli().schema("karting").rpc("admin_prodotti", { p_giorni: GG })]);
    if (rr[0].error) return manca(m, rr[0]);
    var L = rr[0].data || [], ST = (rr[1].data && rr[1].data.affiliazioni) || [];
    m.innerHTML = '<h1>Affiliazioni QR</h1><p class="sub">Il QR della pista porta piloti nuovi: qui chi è arrivato da ogni circuito e la base su cui si calcola la commissione (abbonamenti Rental attivi e pass del periodo). ' +
      "La percentuale si scrive solo con un accordo approvato da Commerciale e Direzione: finché è vuota non si calcola niente.</p>" +
      '<div class="tw"><table><thead><tr><th>Circuito o partner</th><th>Scansioni</th><th>Registrazioni</th><th>Paganti</th><th>Base (' + GG + ' gg)</th><th>Percentuale</th><th>Commissione</th><th></th></tr></thead><tbody>' +
      ST.map(function (s) {
        var a = L.filter(function (x) { return x.circuito_id === s.circuito_id; })[0];
        var pc = a && a.percentuale != null ? +a.percentuale : null;
        return "<tr><td>" + esc(s.circuito) + (a && a.accordo ? "<br><small>accordo: " + esc(a.accordo) + "</small>" : "") + "</td><td>" + n(s.scansioni) + "</td><td>" + n(s.registrazioni) + "</td><td>" + n(s.paganti) + "</td><td class=\"nw\">" + eur(s.base_cent) + "</td>" +
          '<td><input type="number" min="0" max="100" step="0.5" style="width:80px" data-pc="' + esc(s.circuito_id) + '" value="' + (pc == null ? "" : pc) + '" placeholder="—" aria-label="Percentuale per ' + esc(s.circuito) + '"></td>' +
          '<td class="nw">' + (pc == null ? '<span class="pill">da definire</span>' : eur(Math.round(s.base_cent * pc / 100))) + "</td>" +
          '<td><input data-acc="' + esc(s.circuito_id) + '" placeholder="riferimento accordo" value="' + esc(a && a.accordo || "") + '" style="width:160px"> <button class="btn" type="button" data-salva="' + esc(s.circuito_id) + '" data-id="' + esc(a && a.id || "") + '">Salva</button></td></tr>';
      }).join("") + "</tbody></table></div>";
    [].forEach.call(m.querySelectorAll("[data-salva]"), function (b) {
      b.onclick = async function () {
        var id = b.getAttribute("data-salva"), pc = m.querySelector('[data-pc="' + id + '"]').value, acc = m.querySelector('[data-acc="' + id + '"]').value.trim();
        if (pc !== "" && !acc) return toast("Con una percentuale serve il riferimento all'accordo approvato", true);
        var s = await cli().schema("comune").rpc("affiliazione_salva", { p: { id: b.getAttribute("data-id"), circuito_id: id, percentuale: pc, accordo: acc } });
        if (s.error) return toast(s.error.message, true);
        toast("Salvato"); window.affiliazioniBox(m);
      };
    });
  };

  /* ---------- Oggi: le due righe dei prodotti in fondo alla pagina (senza ricaricare Oggi) ---------- */
  window.prodottiOggi = async function (m) {
    var r = null; try { r = await cli().schema("karting").rpc("admin_prodotti", { p_giorni: 30 }); } catch (e) { return; }
    if (!r || r.error || !r.data || !r.data.pro || !m.isConnected) return;
    var d = r.data, P = d.pro || {}, R = d.rental || {}, K = d.keipro || {};
    var box = document.createElement("section"); box.id = "ogProdotti";
    box.innerHTML = "<h2>Pro e Rental · ultimi 30 giorni</h2><div class=\"kpi\">" +
      c("KartLab Pro", n(P.attivi) + " attivi", n(P.abbonati) + " abbonati · " + n(P.in_prova) + " in prova Pro") +
      c("KartLab Rental", n(R.attivi) + " attivi", n(R.abbonati) + " abbonati · " + n(R.pass) + " pass · " + n(R.tramite_pro) + " tramite Pro") +
      c("KeiPRO", n(K.paganti) + " paganti", eur(K.ricavo_mensile_cent) + " al mese, ognuno una volta") + "</div>" +
      '<p class="sub"><a href="#prodotti">Apri Pro e Rental →</a></p>';
    var x = m.querySelector("#ogProdotti"); if (x) x.remove(); m.appendChild(box);
  };

  /* ---------- Persone › scheda dell'utente: KartLab Pro e KartLab Rental separati ---------- */
  function data(t, ora) { if (!t) return "–"; var d = new Date(t); return d.toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }) + (ora ? " " + d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : ""); }
  var MOT = { admin: "amministratore", pro: "incluso nel Pro pagante", abbonamento_rental: "abbonamento Rental", pass: "Pass 24H", free: "Free (solo consultazione)" };
  window.prodottiUtente = async function (uid, el) {
    if (!el) return; el.innerHTML = "<p>Carico KartLab Pro e KartLab Rental…</p>";
    var r = null; try { r = await cli().schema("karting").rpc("admin_utente_prodotti", { p_utente: uid }); } catch (e) { r = null; }
    if (!r || r.error || !r.data) { el.innerHTML = '<p class="muted">Pro e Rental: ' + esc(r && r.error ? (/function|does not exist/i.test(r.error.message) ? "migrazione 20261205130000 da applicare" : r.error.message) : "nessun dato") + "</p>"; return; }
    var d = r.data, P = d.pro || {}, R = d.rental || {}, O = d.origine || {}, A = R.accesso || {};
    var pa = P.abbonamento, ra = R.abbonamento, pass = (R.pass || []).filter(function (x) { return x.stato === "attivo" && new Date(x.al) > new Date(); });
    var h = '<div class="ro" style="white-space:normal"><b>KartLab Pro</b><br>' +
      (pa ? esc(pa.piano) + " · " + esc(pa.stato) + (pa.omaggio ? " · omaggio" : "") + (pa.scade ? " · fino al " + data(pa.scade) : "") + (pa.disdetta_a_fine ? " · disdetto a fine periodo" : "") : "Free") +
      "<br>Prova Pro (14 giorni): " + (P.prova_attiva ? "attiva fino al " + data(P.prova_fino) : P.prova_fino ? "finita il " + data(P.prova_fino) : "sospesa") +
      "<br>Uscite " + n(P.uscite) + (P.ultima_uscita ? " · ultima " + data(P.ultima_uscita) : "") +
      '<br><br><b>KartLab Rental</b><br>Accesso: ' + esc(MOT[A.motivo] || A.motivo || "–") + (A.scade ? " · fino al " + data(A.scade, true) : "") +
      "<br>Abbonamento Rental: " + (ra ? esc(ra.stato) + (ra.scade ? " · rinnovo/scadenza " + data(ra.scade) : "") + (ra.disdetta_a_fine ? " · disdetto a fine periodo" : "") : "no") +
      "<br>Pass 24H: " + (R.pass || []).length + (pass.length ? " · attivo fino al " + data(pass[0].al, true) : "") +
      "<br>Turni Rental " + n(R.turni) + (R.ultimo_turno ? " · ultimo " + data(R.ultimo_turno) : "") +
      "<br><br><b>Origine</b><br>" + esc(O.qr ? "QR di " + (O.qr.circuito || "un circuito") + " · " + data(O.qr.quando) : O.da ? "link: " + O.da : "diretta") +
      "</div>";
    var PG = d.pagamenti || [];
    if (PG.length) h += '<div class="tw" style="margin-top:8px"><table><thead><tr><th>Prodotto</th><th>Cosa</th><th>Quando</th><th>Importo</th><th>Stato</th></tr></thead><tbody>' +
      PG.map(function (x) { return "<tr><td>" + (x.prodotto === "rental" ? "Rental" : "Pro") + "</td><td>" + esc(x.cosa) + (x.prova ? ' <span class="pill">test</span>' : "") + '</td><td class="nw">' + data(x.quando) + '</td><td class="nw">' + (x.importo_cent != null ? eur(x.importo_cent) : "–") + "</td><td>" + esc(x.stato || "") + "</td></tr>"; }).join("") + "</tbody></table></div>";
    el.innerHTML = h;
  };
  /* ---------- Comunicazione: a chi arriva cosa, per prodotto (requisito del lancio, Direzione 05/12/2026 sera) ---------- */
  window.prodottiComunica = async function (m) {
    var r = null; try { r = await cli().schema("karting").rpc("admin_comunicazione_prodotti"); } catch (e) { return; }
    if (!r || r.error || !r.data || !m.isConnected) return;
    var d = r.data, NW = d.news || {}, riga = function (k, t) { var v = d[k] || {}; return c(t, n(v.account) + " account", "📱 " + n(v.telefoni) + " con le notifiche · ✉️ " + n(v.email) + " iscritti alle email"); };
    var box = document.createElement("section"); box.id = "comProdotti"; box.style.marginTop = "22px";
    box.innerHTML = "<h2>Destinatari per prodotto</h2><div class=\"kpi\">" + riga("pro", "KartLab Pro") + riga("rental", "KartLab Rental") + "</div>" +
      '<div class="tw" style="margin-top:10px"><table><thead><tr><th>Pagina</th><th>A chi va</th></tr></thead><tbody>' +
      "<tr><td>News e notifiche</td><td>Scegli tu per ogni news: tutti, solo Pro o solo Rental · finora " + n(NW.tutti || 0) + " a tutti, " + n(NW.pro || 0) + " solo Pro, " + n(NW.rental || 0) + " solo Rental</td></tr>" +
      "<tr><td>Email inviate</td><td>Ogni destinatario con il suo prodotto; filtro «A piloti KartLab Pro / Rental»</td></tr>" +
      "<tr><td>Chiedi al campione</td><td>Solo KartLab Pro (la funzione è dell'app Pro)</td></tr>" +
      "<tr><td>Social e Blog</td><td>Comunicazione di marchio, pubblica: KartLab Pro e KartLab Rental insieme</td></tr>" +
      "</tbody></table></div>";
    var x = m.querySelector("#comProdotti"); if (x) x.remove(); m.appendChild(box);
  };
})();
