/* KartLab Pro · Box · Piste e gare › Piste segnalate (PISTE-06.3).
   Le segnalazioni di piste (dall'app, automatiche dai giri o scritte dal pilota) entrano da sole in karting.piste_coda:
   il database cerca i doppioni, crea le bozze nel catalogo (non visibili nell'app) e OpenStreetMap completa quello che può.
   Qui restano solo le decisioni che non si possono ricavare con sicurezza: «è un doppione di…» o «è una pista nuova»,
   e il nome o la posizione quando nessuna fonte li dà. Solo admin. Niente si approva e niente si pubblica da qui. */
(function () {
  "use strict";
  function db() { return window.sb && window.sb.schema ? window.sb.schema("karting") : window.KBOXDB(); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dt(x) { if (!x) return "–"; var d = new Date(x); return isNaN(d) ? esc(x) : d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "2-digit" }); }
  function err(e) { return (e && (e.message || e.details)) || String(e); }
  var STATI = { errore: ["Errore", "ko"], da_completare: ["Da decidere", "wa"], in_coda: ["In lavorazione", ""], bozza_creata: ["Bozza creata", "ok"], doppione: ["Doppione", ""], scartata: ["Scartata", ""] };
  var MANCA = { posizione: "manca la posizione", nome: "manca il nome", "controllo doppione": "forse è una pista già in catalogo", "codice già usato": "il codice della pista esiste già", "verifica tipo": "il nome sembra di un autodromo, di una curva o di un impianto che non è una pista da kart: controlla prima di crearla" };

  var MOT = {};
  function scheda(r) {
    var st = STATI[r.stato] || [r.stato, ""], h = '<div class="box" data-pc="' + r.id + '">';
    h += '<p><span class="pill ' + st[1] + '">' + st[0] + '</span> <b>' + esc(r.nome_proposto || "Pista senza nome") + '</b>' + (r.nome_provvisorio ? ' <span class="muted">(nome provvisorio)</span>' : '')
      + ' <span class="muted">· ' + (r.fonte === "giri" ? "dai giri di un pilota" : "scritta da un pilota") + ' il ' + dt(r.creato) + (r.citta ? " · " + esc(r.citta) : "") + '</span></p>';
    if (r.lat != null) h += '<p class="muted">Posizione ' + (+r.lat).toFixed(5) + ', ' + (+r.lon).toFixed(5) + ' · <a href="https://www.openstreetmap.org/?mlat=' + r.lat + '&mlon=' + r.lon + '#map=17/' + r.lat + '/' + r.lon + '" target="_blank" rel="noopener">vedi sulla mappa</a></p>';
    if (r.pista_id) {
      var mo = MOT[r.pista_id], K = window.KMOTORE;
      h += '<p>Bozza nel catalogo: <b>' + esc(r.pista_id) + '</b> · ' + (mo && K ? 'ricostruzione automatica ' + K.pill(mo) + ' ' + esc(mo.motivo || "") + ' · apri la pista in Tracciati per controllarla.' : 'tracciato da ricostruire in Tracciati.') + '</p>';
    }
    if (r.doppione_di) h += '<p>Doppione di <b>' + esc(r.doppione_di) + '</b>.</p>';
    if (r.ultimo_errore) h += '<p class="muted">Ultimo errore: ' + esc(r.ultimo_errore) + '</p>';
    if (r.stato === "da_completare" || r.stato === "errore") {
      if ((r.manca || []).length) h += '<p>' + r.manca.map(function (m) { return esc(MANCA[m] || m); }).join(" · ") + '</p>';
      (r.candidati || []).forEach(function (c) {
        if (String(c.id).indexOf("segnalazione ") === 0) return;
        h += '<div class="az"><span>' + esc(c.nome || c.id) + ' <span class="muted">' + esc(c.perche || "") + '</span></span> <button type="button" class="btn g" data-pcdop="' + esc(c.id) + '">È questa</button></div>';
      });
      if ((r.manca || []).indexOf("controllo doppione") >= 0 || (r.manca || []).indexOf("verifica tipo") >= 0)
        h += '<div class="az"><button type="button" class="btn p" data-pcnuova>' + ((r.manca || []).indexOf("verifica tipo") >= 0 ? "È una pista da kart nuova" : "È una pista nuova") + '</button></div>';
      if ((r.manca || []).indexOf("nome") >= 0 || (r.manca || []).indexOf("posizione") >= 0 || r.stato === "errore")
        h += '<form class="az" data-pcform><input name="nome" placeholder="Nome della pista" value="' + esc(r.nome_proposto || "") + '">'
          + '<input name="pos" placeholder="Posizione (45.12345, 10.12345)" value="' + (r.lat != null ? r.lat + ", " + r.lon : "") + '">'
          + '<button type="submit" class="btn g">Completa</button></form>';
    }
    h += '<details><summary class="muted">Registro</summary><ul>' + (r.registro || []).map(function (x) { return '<li>' + dt(x.il) + ' · ' + esc(x.az) + '</li>'; }).join("") + '</ul></details>';
    return h + '</div>';
  }

  function pisteCodaBox(m) {
    m.innerHTML = '<div class="vuoto">Carico…</div>';
    (window.KMOTORE ? window.KMOTORE.stato(db()) : Promise.resolve({})).then(function (M) { MOT = M || {}; return db().rpc("admin_piste_coda"); }).then(function (r) {
      if (r.error) { m.innerHTML = '<div class="vuoto">Non riesco a leggere le segnalazioni: ' + esc(err(r.error)) + '</div>'; return; }
      var L = r.data || [], aperte = L.filter(function (x) { return x.stato === "da_completare" || x.stato === "errore"; });
      var h = '<h1>Piste segnalate</h1><p class="sub">Le piste che i piloti segnalano dall\'app entrano qui da sole. Doppioni, bozze nel catalogo e dati da OpenStreetMap li fa il sistema: qui restano solo le decisioni che non si possono prendere con sicurezza. Le bozze non si vedono nell\'app finché non le approvi in Piste. Per ogni bozza il motore prova a ricostruire il tracciato: verde = pronto per il controllo, giallo = da correggere, rosso = da disegnare a mano (con il motivo).</p>';
      h += '<p class="kpi">' + aperte.length + ' da decidere · ' + L.filter(function (x) { return x.stato === "bozza_creata"; }).length + ' bozze · ' + L.filter(function (x) { return x.stato === "doppione"; }).length + ' doppioni</p>';
      h += L.length ? L.map(scheda).join("") : '<div class="vuoto">Nessuna segnalazione di pista.</div>';
      h += '<p class="muted">Dati di posizione e nomi da OpenStreetMap: © OpenStreetMap contributors, licenza ODbL.</p>';
      m.innerHTML = h;
      m.querySelectorAll("[data-pc]").forEach(function (b) {
        var id = +b.dataset.pc;
        function fatto(p) { p.then(function (x) { if (x.error) { var e2 = document.createElement("p"); e2.className = "err"; e2.textContent = "Non riuscito: " + err(x.error); b.appendChild(e2); return; } pisteCodaBox(m); }); }
        b.querySelectorAll("[data-pcdop]").forEach(function (k) { k.onclick = function () { fatto(db().rpc("piste_coda_decidi", { p_id: id, p_esito: "doppione", p_pista: k.dataset.pcdop, p_fonte: "admin" })); }; });
        var n = b.querySelector("[data-pcnuova]"); if (n) n.onclick = function () { fatto(db().rpc("piste_coda_decidi", { p_id: id, p_esito: "nuova", p_fonte: "admin" })); };
        var f = b.querySelector("[data-pcform]"); if (f) f.onsubmit = function (e) {
          e.preventDefault(); var mm = String(f.pos.value).match(/(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)/);
          fatto(db().rpc("piste_coda_completa", { p_id: id, p_nome: f.nome.value.trim() || null, p_lat: mm ? +mm[1] : null, p_lon: mm ? +mm[2] : null, p_fonte: "admin" }));
        };
      });
    });
  }
  window.pisteCodaBox = pisteCodaBox;
})();
