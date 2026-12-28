/* KartLab Pro · Box · «Fine prova: messaggi WhatsApp pronti» (11/11/2026, piano attivazione punto 3).
   Chi finisce i 14 giorni di Pro ieri, oggi o domani, con i suoi giri e un messaggio personale già scritto:
   «Apri WhatsApp» apre la chat con il testo, «Copia» lo copia, «Fatto» lo segna (karting.wa_inviati, tipo fine_prova).
   Dati: rpc karting.admin_scadenze_wa (solo admin). Il messaggio lo manda Salvo dal suo WhatsApp: niente invii automatici. */
(function () {
  "use strict";
  var SITO = "https://kartlabpro.com";
  function db() { return window.sb && window.sb.schema ? window.sb.schema("karting") : window.KBOXDB(); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nome1(n) { var s = String(n || "").trim().split(/\s+/)[0] || ""; return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
  function tempo(t) { if (t == null) return ""; var x = +t; if (!isFinite(x)) return ""; var m = Math.floor(x / 60), s = (x - m * 60).toFixed(3); return m ? m + "'" + (s < 10 ? "0" : "") + s.replace(".", "\"") : s; }
  function piste(p) { p = (p || []).map(function (x) { return String(x).replace(/^(Circuito Internazionale|Kartodromo|Pista)\s+/i, ""); }); return p.length <= 2 ? p.join(" e ") : p.length + " piste"; }
  function quando(x) { var f = new Date(x.fine_ts), passata = f < new Date();
    if (x.giorno < 0) return { t: "ieri sono finiti", s: "finita ieri" };
    if (x.giorno === 0) return passata ? { t: "oggi sono finiti", s: "finita oggi alle " + f.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) } : { t: "stasera finiscono", s: "finisce oggi alle " + f.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) };
    return { t: "domani finiscono", s: "finisce domani" }; }
  function link(piano, posti, chi) { return SITO + "/account/?paga=" + piano + "&dur=1" + (posti > 0 ? "&codice=FONDATORE" : "") + "&da=wa-fineprova"; }
  /* il testo: tono di Salvo su WhatsApp, «tu», niente sconti in evidenza (standard di comunicazione) */
  function testo(x, posti) {
    var n = nome1(x.nome), q = quando(x), h = "Ciao" + (n ? " " + n : "") + ", sono Salvatore di KartLab Pro. ";
    h += (q.t.charAt(0).toUpperCase() + q.t.slice(1)) + " i tuoi 14 giorni di Pro inclusi.";
    if (x.turni > 0) {
      if (x.giri >= 100) h += " Hai caricato " + x.giri + " giri" + (x.piste && x.piste.length ? " su " + piste(x.piste) : "") + ": sei tra quelli che l'app la usano davvero, e ti ringrazio.";
      else if (x.best && x.pista_best) h += " Hai caricato " + (x.uscite > 1 ? "le tue " + x.uscite + " uscite" : "la tua uscita") + " a " + String(x.pista_best).replace(/^(Circuito Internazionale|Kartodromo|Pista)\s+/i, "") + ", con un miglior giro di " + tempo(x.best) + ".";
      else h += " Hai caricato i tuoi giri" + (x.piste && x.piste.length ? " a " + piste(x.piste) : "") + ".";
      h += " Restano salvati e l'account resta attivo con il livello Free.";
      h += "\n\nSe vuoi continuare con il confronto giri e l'analisi curva per curva" + (posti > 0 ? ", ai primi 50 abbonati, come ringraziamento, il prezzo resta più basso del 30% finché restano abbonati. Dai link il codice è già inserito:" : ", trovi tutto qui:");
    } else {
      h += " Non hai ancora caricato nessun giro: se vuoi, mandami qui il file del tuo cronometro e lo carico io, così vedi subito cosa sa fare. L'account resta attivo con il livello Free.";
      h += "\n\nQuando vorrai continuare" + (posti > 0 ? ", ai primi 50 abbonati, come ringraziamento, il prezzo resta più basso del 30% finché restano abbonati. Dai link il codice è già inserito:" : ", trovi tutto qui:");
    }
    h += "\nRacing: " + link("racing", posti) + "\nPro: " + link("pro", posti);
    return h;
  }
  /* 11/11/2026: cosa ha fatto con le nostre mail negli ultimi 4 giorni (avvisi di Resend) */
  function mail(x) { var h = function (d) { return new Date(d).toLocaleString("it-IT", { weekday: "short", hour: "2-digit", minute: "2-digit" }); };
    if (x.mail_bloccata) return " · <b>mail non raggiungibile</b>";
    if (x.mail_click) return " · <b>ha cliccato la mail</b> (" + h(x.mail_click) + ")";
    if (x.mail_aperta) return " · ha aperto la mail (" + h(x.mail_aperta) + ")";
    return ""; }
  function tel(t) { var d = String(t || "").replace(/\D/g, ""); if (!d) return ""; if (d.length === 10 && d.charAt(0) === "3") d = "39" + d; return d; }
  window.scadenzeBox = function (el) {
    if (!el) return;
    el.innerHTML = '<h2>Fine prova · messaggi WhatsApp pronti</h2><p class="sub" style="margin:0">Carico…</p>';
    db().rpc("admin_scadenze_wa").then(function (r) {
      if (r.error) { el.innerHTML = '<h2>Fine prova · messaggi WhatsApp pronti</h2><p class="sub" style="margin:0">' + esc(r.error.message || r.error) + "</p>"; return; }
      var D = r.data || {}, posti = +D.posti || 0;
      var L = (D.piloti || []).filter(function (x) { return !x.pagato && !x.sospesa; });
      L.sort(function (a, b) { return (b.turni > 0) - (a.turni > 0) || a.giorno - b.giorno || b.giri - a.giri; });
      var da = L.filter(function (x) { return !x.scritto; }).length;
      el.innerHTML = '<h2>Fine prova · messaggi WhatsApp pronti' + (da ? ' <span class="pill">' + da + "</span>" : "") + "</h2>"
        + '<p class="sub" style="margin:0 0 10px">Chi finisce i 14 giorni ieri, oggi o domani. Prima chi ha caricato giri. Il messaggio parte dal tuo WhatsApp: aprilo, controlla e invia, poi tocca «Fatto».</p>'
        + (L.length ? L.map(function (x, i) {
          var q = quando(x), t = testo(x, posti), w = tel(x.telefono);
          return '<details class="scw' + (x.scritto ? " fatto" : "") + '" data-scw="' + i + '"><summary><span class="og-dot ' + (x.scritto ? "ok" : x.turni > 0 ? "wa" : "pr") + '"></span><b>' + esc(x.nome || "Pilota") + "</b> <small>" + esc(q.s) + " · " + (x.turni > 0 ? x.turni + " turni, " + x.giri + " giri" : "nessun giro") + (x.scritto ? " · scritto il " + new Date(x.scritto).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : "") + mail(x) + "</small></summary>"
            + '<textarea readonly rows="9" data-scwt>' + esc(t) + "</textarea>"
            + '<div class="scw-b">' + (w ? '<a class="btn p" href="https://wa.me/' + w + "?text=" + encodeURIComponent(t) + '" target="_blank" rel="noopener">Apri WhatsApp</a>' : '<span class="sub">Nessun telefono</span>')
            + '<button type="button" class="btn" data-scwc>Copia</button>' + (x.scritto ? "" : '<button type="button" class="btn g" data-scwf="' + esc(x.id) + '">Fatto</button>') + "</div></details>";
        }).join("") : '<p class="sub" style="margin:0">Nessuno da scrivere.</p>')
        + "<style>.scw{border-top:1px solid var(--linea,#2c3237);padding:10px 0}.scw summary{cursor:pointer;display:flex;gap:8px;align-items:center;flex-wrap:wrap;list-style:none}.scw summary small{opacity:.75}.scw.fatto{opacity:.6}.scw textarea{width:100%;margin-top:10px;font:inherit;font-size:.9rem;background:transparent;color:inherit;border:1px solid var(--linea,#2c3237);border-radius:10px;padding:10px;resize:vertical}.scw-b{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}</style>";
    });
  };
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("[data-scwc]");
    if (c) { var t = c.closest(".scw").querySelector("[data-scwt]"); try { navigator.clipboard.writeText(t.value).then(function () { c.textContent = "Copiato"; }); } catch (x) { t.select(); document.execCommand("copy"); c.textContent = "Copiato"; } return; }
    var f = e.target.closest && e.target.closest("[data-scwf]");
    if (f) { f.disabled = true; db().from("wa_inviati").insert({ user_id: f.dataset.scwf, tipo: "fine_prova" }).then(function (r) {
      if (r && r.error) { f.disabled = false; f.textContent = "Riprova"; return; }
      var d = f.closest(".scw"); d.classList.add("fatto"); f.remove(); if (window.conta) try { window.conta(); } catch (x) {} }); }
  });
})();
