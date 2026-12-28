/* KartLab Pro · Box · Email inviate: la cartella «Inviate» di tutte le mail automatiche (benvenuto, prova, team, contatti, news).
   L'elenco arriva da Resend tramite la funzione admin-email (solo admin): destinatario, oggetto, stato di consegna.
   Tocchi una riga e vedi la mail com'è arrivata. Solo lettura: da qui non parte niente. */
(function () {
  "use strict";
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* Resend scrive «2026-11-08 20:35:02.245000+00»: lo porto in ISO («2026-11-08T20:35:02.245+00:00») */
  function data(x) { var t = String(x || "").trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1").replace(/([+-]\d{2})$/, "$1:00"); return new Date(t); }
  function dt(x) { if (!x) return "–"; var d = data(x); return isNaN(d) ? esc(x) : d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", timeZone: "Europe/Rome" }) + " " + d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }); }
  function giorno(x) { var d = data(x); return isNaN(d) ? "" : d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Rome" }); }
  var STATO = { delivered: ["consegnata", "ok"], opened: ["aperta", "ok"], clicked: ["cliccata", "ok"], sent: ["partita", ""], queued: ["in coda", ""], scheduled: ["programmata", ""],
    delivery_delayed: ["in ritardo", "wa"], bounced: ["rimbalzata", "ko"], complained: ["segnata spam", "ko"], failed: ["non partita", "ko"], canceled: ["annullata", "ko"] };
  function pill(s) { var x = STATO[s] || [s || "–", /^ko/.test(String(s)) ? "ko" : ""]; return '<span class="pill ' + x[1] + '">' + esc(x[0]) + "</span>"; }
  function chiama(corpo) {
    return Promise.resolve().then(function () {
      if (!window.KBOXFN) throw new Error("Box non pronto: ricarica la pagina.");
      return window.KBOXFN("admin-email", corpo);
    }).then(function (r) { var d = r && r.data, er = (d && d.errore) || (r && r.error && r.error.message); if (er) throw new Error(er); return d; });
  }

  var TUTTE = [], ALTRE = false, FONTE = "", NOTA = "", PROD = null;
  /* RENTAL-LANCIO: prodotto di ogni destinatario (email → account → Pro / Rental), letto a parte: se manca, l'elenco resta com'è */
  function prodotti(m) {
    var c0 = window.KBOX_CLI && window.KBOX_CLI(); if (!c0 || PROD) return;
    var cli = c0.schema("karting");
    Promise.all([cli.rpc("admin_lista_utenti"), cli.rpc("admin_utenti_prodotto")]).then(function (R) {
      if (!R[0] || R[0].error || !R[1] || R[1].error || !R[1].data) return;
      var P = {}, R2 = {}; (R[1].data.pro || []).forEach(function (i) { P[i] = 1; }); (R[1].data.rental || []).forEach(function (i) { R2[i] = 1; });
      PROD = {}; (R[0].data || []).forEach(function (u) { if (u.email) PROD[String(u.email).toLowerCase()] = { pro: !!P[u.user_id], rental: !!R2[u.user_id] }; });
      disegna(m);
    }, function () {});
  }
  function prodDi(a) { var e = String(a || "").toLowerCase(); return PROD && PROD[e] || null; }
  function prodTag(a) { var p = prodDi(a); if (!p) return ""; return (p.pro ? ' <span class="pill in">Pro</span>' : "") + (p.rental ? ' <span class="pill wa">Rental</span>' : ""); }
  function emailBox(m) {
    m.innerHTML = "<h1>Email inviate</h1><div class=\"vuoto\">Carico le mail…</div>";
    TUTTE = []; chiama({ azione: "elenco" }).then(function (d) { TUTTE = d.mail || []; ALTRE = !!d.altre; FONTE = d.fonte; NOTA = d.nota || ""; disegna(m); prodotti(m); })
      .catch(function (e) { m.innerHTML = "<h1>Email inviate</h1><div class=\"vuoto\">" + esc(e.message) + "</div>"; });
  }
  function disegna(m) {
    var q = (m.querySelector("#emQ") || {}).value || "", f = (m.querySelector("#emF") || {}).value || "";
    var oggi = new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome" });
    var L = TUTTE.filter(function (x) {
      if (f === "problemi" && !/bounced|complained|failed|delivery_delayed|^ko/.test(String(x.stato))) return false;
      if (f === "aperte" && !/opened|clicked/.test(String(x.stato))) return false;
      if (f === "pro" || f === "rental") { var pp = prodDi(x.a); if (!pp || !pp[f]) return false; }
      if (q) { var t = (x.a + " " + x.oggetto).toLowerCase(); if (t.indexOf(q.toLowerCase()) < 0) return false; }
      return true; });
    var nOggi = TUTTE.filter(function (x) { return data(x.quando).toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) === oggi; }).length;
    var nApe = TUTTE.filter(function (x) { return /opened|clicked/.test(String(x.stato)); }).length;
    var nKo = TUTTE.filter(function (x) { return /bounced|complained|failed|^ko/.test(String(x.stato)); }).length;
    var h = "<h1>Email inviate</h1>"
      + '<p class="sub">Tutte le mail partite da KartLab Pro, dalla più recente. Le risposte arrivano su kartlabpro@gmail.com. Tocca una riga per vedere la mail com\'è arrivata.</p>'
      + (NOTA ? '<div class="vuoto" style="text-align:left">' + esc(NOTA) + "</div>" : "")
      + '<div class="kpi"><div class="c r"><small>Oggi</small><b>' + nOggi + '</b><span>mail partite</span></div><div class="c v"><small>Aperte</small><b>' + nApe + '</b><span>su ' + TUTTE.length + ' in elenco</span></div><div class="c a"><small>Problemi</small><b>' + nKo + '</b><span>rimbalzate o spam</span></div></div>'
      + '<p style="margin:0 0 12px"><button class="btn g" type="button" id="emProva">Mandami una mail di prova</button> <span class="muted" id="emProvaMsg" style="font-size:.85rem"></span></p>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin:0 0 12px"><input id="emQ" type="search" placeholder="Cerca destinatario o oggetto" value="' + esc(q) + '" style="flex:1 1 220px;min-width:0;padding:8px 10px;border:1px solid var(--linea);border-radius:8px;font:inherit;background:var(--card);color:var(--fg)">'
      + '<select id="emF" style="padding:8px 10px;border:1px solid var(--linea);border-radius:8px;font:inherit;background:var(--card);color:var(--fg)"><option value="">Tutte</option><option value="aperte"' + (f === "aperte" ? " selected" : "") + '>Aperte</option><option value="problemi"' + (f === "problemi" ? " selected" : "") + ">Con problemi</option>" + (PROD ? '<option value="pro"' + (f === "pro" ? " selected" : "") + '>A piloti KartLab Pro</option><option value="rental"' + (f === "rental" ? " selected" : "") + '>A piloti KartLab Rental</option>' : "") + "</select></div>";
    if (!L.length) h += '<div class="vuoto">Nessuna mail.</div>';
    else {
      var g = "", righe = "";
      L.forEach(function (x) { var gg = giorno(x.quando);
        if (gg !== g) { righe += '<h3 style="font:700 .78rem/1 var(--testo);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:16px 0 6px">' + esc(gg) + "</h3>"; g = gg; }
        righe += '<div class="box' + (x.id ? " og-cl" : "") + '"' + (x.id ? ' data-em="' + esc(x.id) + '" role="button" tabindex="0"' : "") + ' style="display:flex;gap:12px;align-items:flex-start;padding:10px 12px;margin:0 0 6px">'
          + '<span class="muted" style="font-variant-numeric:tabular-nums;font-size:.85rem;padding-top:2px">' + dt(x.quando).split(" ")[1] + "</span>"
          + '<div style="flex:1;min-width:0"><b style="display:block;overflow-wrap:anywhere">' + esc(x.oggetto) + '</b><span class="muted" style="font-size:.85rem;overflow-wrap:anywhere">' + esc(x.a) + "</span>" + prodTag(x.a) + "</div>" + pill(x.stato) + "</div>"; });
      h += righe;
      if (ALTRE && FONTE === "resend") h += '<p style="margin-top:12px"><button class="btn g" type="button" id="emPiu">Carica le precedenti</button></p>';
    }
    h += '<div id="emV"></div>';
    m.innerHTML = h;
    var qi = m.querySelector("#emQ"); qi.oninput = function () { var p = qi.selectionStart; disegna(m); var n = m.querySelector("#emQ"); n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} };
    m.querySelector("#emF").onchange = function () { disegna(m); };
    var pr = m.querySelector("#emProva");
    pr.onclick = function () { var t = m.querySelector("#emProvaMsg"); pr.disabled = true; t.textContent = "Mando…";
      chiama({ azione: "prova" }).then(function (d) { t.textContent = "Mandata a " + d.a + ". Aprila, poi fra qualche minuto ricarica questa pagina."; })
        .catch(function (e) { pr.disabled = false; t.textContent = e.message; }); };
    var piu = m.querySelector("#emPiu");
    if (piu) piu.onclick = function () { piu.disabled = true; piu.textContent = "Carico…";
      chiama({ azione: "elenco", prima: TUTTE[TUTTE.length - 1].id }).then(function (d) { TUTTE = TUTTE.concat(d.mail || []); ALTRE = !!d.altre; disegna(m); })
        .catch(function (e) { piu.textContent = e.message; }); };
    m.onkeydown = function (e) { var r = e.target.closest("[data-em]"); if (r && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); apri(m, r.dataset.em); } };
    m.onclick = function (e) { var r = e.target.closest("[data-em]"); if (r) apri(m, r.dataset.em); var c = e.target.closest("#emChiudi"); if (c) m.querySelector("#emV").innerHTML = ""; };
  }
  function apri(m, id) {
    var v = m.querySelector("#emV");
    v.innerHTML = '<div class="em-ov" style="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:50;display:flex;align-items:center;justify-content:center;padding:16px"><div style="background:var(--card);color:var(--fg);border-radius:12px;width:min(720px,100%);max-height:92vh;display:flex;flex-direction:column;overflow:hidden"><div style="padding:14px 16px;border-bottom:1px solid var(--linea)">Carico la mail…</div></div></div>';
    chiama({ azione: "apri", id: id }).then(function (d) {
      var box = v.querySelector(".em-ov > div");
      box.innerHTML = '<div style="padding:14px 16px;border-bottom:1px solid var(--linea);display:flex;gap:12px;align-items:flex-start"><div style="flex:1;min-width:0"><b style="display:block;word-break:break-word">' + esc(d.oggetto) + '</b><span class="muted" style="font-size:.85rem;word-break:break-word">A ' + esc((d.a || []).join(", ")) + " · " + dt(d.quando) + " · da " + esc(d.da) + (d.risposte && d.risposte.length ? " · risposte a " + esc([].concat(d.risposte).join(", ")) : "") + "</span> " + pill(d.stato) + '</div><button class="btn g" type="button" id="emChiudi">Chiudi</button></div>'
        + '<iframe sandbox="" referrerpolicy="no-referrer" style="border:0;width:100%;flex:1;min-height:60vh;background:#fff" title="Anteprima della mail"></iframe>';
      box.querySelector("iframe").srcdoc = d.html || ("<pre style=\"white-space:pre-wrap;font:14px/1.5 sans-serif;padding:16px\">" + esc(d.testo) + "</pre>");
      v.querySelector(".em-ov").onclick = function (e) { if (e.target === this) v.innerHTML = ""; };
    }).catch(function (e) { var box = v.querySelector(".em-ov > div"); box.innerHTML = '<div style="padding:16px">' + esc(e.message) + '</div><div style="padding:0 16px 16px"><button class="btn g" type="button" id="emChiudi">Chiudi</button></div>'; });
  }
  window.emailBox = emailBox;
})();
