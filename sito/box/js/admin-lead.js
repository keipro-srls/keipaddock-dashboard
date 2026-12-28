/* KartLab Pro · Box · Contatti Meta: carichi il file dei contatti scaricato da Meta (Moduli per acquisizione contatti → Scarica, CSV),
   il Box li salva (karting.lead_meta), controlla chi si è già iscritto e chi ha caricato giri, e prepara per ognuno un WhatsApp su misura.
   Il messaggio si apre in WhatsApp già scritto: lo mandi tu. Poi «Segna mandato». Solo admin. */
(function () {
  "use strict";
  var LINK = "kartlabpro.com/account/?registrati&da=wa-modulo";
  function db() { return window.sb && window.sb.schema ? window.sb.schema("karting") : window.KBOXDB(); } /* nel Box: KBOXDB; nei test: window.sb finto */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dt(x) { if (!x) return "–"; var d = new Date(x); return isNaN(d) ? esc(x) : d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }); }
  function err(e) { return (e && (e.message || e.details)) || String(e); }

  /* ---------- lettura del file di Meta (CSV in UTF-16 con tabulazioni, oppure UTF-8 con virgole) ---------- */
  function testo(buf) { var b = new Uint8Array(buf);
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder("utf-16le").decode(b.subarray(2));
    if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder("utf-16be").decode(b.subarray(2));
    var t = new TextDecoder("utf-8").decode(b); return t.replace(/^﻿/, ""); }
  function righe(t) {
    var prima = t.split(/\r?\n/, 1)[0] || "", sep = (prima.match(/\t/g) || []).length > (prima.match(/,/g) || []).length ? "\t" : ((prima.match(/;/g) || []).length > (prima.match(/,/g) || []).length ? ";" : ",");
    var R = [], r = [], c = "", q = false;
    for (var i = 0; i < t.length; i++) { var ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; continue; }
      if (ch === '"') { q = true; continue; }
      if (ch === sep) { r.push(c); c = ""; continue; }
      if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; r.push(c); c = ""; if (r.some(function (x) { return x.trim(); })) R.push(r); r = []; continue; }
      c += ch; }
    r.push(c); if (r.some(function (x) { return x.trim(); })) R.push(r);
    return R;
  }
  function pulisci(v) { return String(v == null ? "" : v).replace(/^[pe]:/i, "").trim(); }
  function leggiLead(t) {
    var R = righe(t); if (R.length < 2) return [];
    var H = R[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (test) { for (var i = 0; i < H.length; i++) if (test(H[i])) return i; return -1; };
    var iId = col(function (h) { return h === "id"; }), iT = col(function (h) { return h === "created_time" || /data|time/.test(h); }),
      iNome = (function () { var i = col(function (h) { return h === "full_name"; }); return i >= 0 ? i : col(function (h) { return /(^|_)(nome|nome_e_cognome|name)($|_)/.test(h) && !/campa|ad_|adset|form|cronometr/.test(h); }); })(),
      iFirst = col(function (h) { return h === "first_name"; }), iLast = col(function (h) { return h === "last_name"; }),
      iMail = col(function (h) { return /e-?mail/.test(h); }), iTel = col(function (h) { return /phone|telefono|cellulare/.test(h); }),
      iCr = col(function (h) { return /cronometr|logger|chrono/.test(h); }), iCat = col(function (h) { return /categori/.test(h); }),
      iCamp = col(function (h) { return h === "ad_name" || h === "campaign_name"; });
    return R.slice(1).map(function (r) {
      var g = function (i) { return i >= 0 ? pulisci(r[i]) : ""; };
      var nome = g(iNome) || [g(iFirst), g(iLast)].filter(Boolean).join(" ");
      var email = g(iMail).toLowerCase(), tel = g(iTel).replace(/[^\d+]/g, "");
      var altro = {}; H.forEach(function (h, i) { if ([iId, iT, iNome, iFirst, iLast, iMail, iTel, iCr, iCat, iCamp].indexOf(i) < 0 && r[i]) altro[h] = pulisci(r[i]); });
      var creato = g(iT); var d = creato ? new Date(creato) : null;
      return { id: g(iId) || email || tel, creato: d && !isNaN(d) ? d.toISOString() : null, nome: nome || null, email: email || null, telefono: tel || null,
        cronometro: g(iCr) || null, categoria: g(iCat) || null, campagna: g(iCamp) || null, altro: altro };
    }).filter(function (l) { return l.id && (l.email || l.telefono); });
  }

  /* ---------- il messaggio su misura ---------- */
  function riga(cr) { cr = String(cr || "").toLowerCase();
    if (/alfano/.test(cr)) return "Con l'Alfano, dall'app ADA sul telefono condividi la sessione con KartLab Pro e i giri entrano da soli.";
    if (/mychron ?6|mychron6/.test(cr)) return "Con il MyChron 6 fai tutto dal telefono: dall'app RaceStudio 3 esporti la sessione e la carichi.";
    if (/mychron|aim/.test(cr)) return "Con il MyChron scarichi la sessione con Race Studio sul computer e carichi il file.";
    if (/unipro/.test(cr)) return "Con l'UniPro carichi il file esportato dal suo programma.";
    if (/nessun|non ho|no\b/.test(cr)) return "Anche senza cronometro trovi pressioni gomme, setup, manutenzione e le piste spiegate curva per curva.";
    return "Carichi il file del tuo cronometro (Alfano, MyChron, UniPro o Starlane) e vedi curva per curva dove perdi tempo.";
  }
  function primoNome(n) { var x = String(n || "").trim().split(/\s+/)[0] || ""; return x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : ""; }
  function messaggio(l) { var n = primoNome(l.nome), ciao = "Ciao" + (n ? " " + n : "") + ", sono Salvatore di KartLab Pro.";
    if (!l.iscritto) return ciao + " Ho ricevuto la tua richiesta dal modulo, grazie.\n\nKartLab Pro legge i dati del cronometro e ti mostra curva per curva dove perdi tempo e cosa cambiare al turno successivo. " + riga(l.cronometro) + "\n\nPer iniziare crei l'account da qui (i primi 14 giorni di Pro sono inclusi, senza carta):\n" + LINK + "\n\nSe vuoi, il primo turno lo guardiamo insieme.";
    if (!l.giri) return ciao + " Ho visto che ti sei iscritto, benvenuto.\n\nIl passo più utile adesso è caricare il primo turno: è da lì che l'app ti mostra dove perdi tempo. " + riga(l.cronometro) + "\n\nSe vuoi, lo guardiamo insieme: dimmi tu quando.";
    return ciao + " Ho visto che hai già caricato " + l.giri + " giri.\n\nSe qualcosa nell'analisi curva per curva non ti è chiaro, o vuoi un parere su pressioni e setup, scrivimi qui.";
  }
  function wa(tel, txt) { var d = String(tel || "").replace(/\D/g, ""); if (!d) return ""; if (d.length <= 10) d = "39" + d; return "https://wa.me/" + d + "?text=" + encodeURIComponent(txt); }

  /* ---------- pagina ---------- */
  function leadBox(m) {
    m.innerHTML = '<div class="vuoto">Carico i contatti…</div>';
    db().rpc("admin_lead_stato").then(function (r) {
      if (r.error) { m.innerHTML = "<h1>Contatti Meta</h1><div class=\"vuoto\">" + esc(err(r.error)) + "</div>"; return; }
      var L = r.data || [], da = L.filter(function (l) { return !l.mandato_il && !l.iscritto; }).length;
      m.innerHTML = "<h1>Contatti Meta</h1>"
        + '<p class="sub">Carica il file dei contatti scaricato da Meta: Gestione inserzioni → Moduli per acquisizione contatti → Scarica (CSV). Il Box controlla chi si è già iscritto e chi ha caricato giri, e per ognuno prepara un WhatsApp su misura. Lo apri in WhatsApp già scritto e lo mandi tu.</p>'
        + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0 14px"><label class="btn p" style="cursor:pointer">Carica il file di Meta<input type="file" id="ldFile" accept=".csv,.tsv,.txt,text/csv" hidden></label><span id="ldMsg" class="muted"></span></div>'
        + '<div class="kpi"><div><b>' + L.length + '</b><span>contatti</span></div><div><b>' + L.filter(function (l) { return l.iscritto; }).length + '</b><span>già iscritti</span></div><div><b>' + L.filter(function (l) { return l.giri > 0; }).length + '</b><span>hanno caricato giri</span></div><div><b>' + da + '</b><span>da scrivere</span></div></div>'
        + (L.length ? (function () { var A = L.filter(function (l) { return !l.mandato_il; }), M = L.filter(function (l) { return l.mandato_il; });
            return (A.length ? '<div class="wac">' + A.map(rigaHtml).join("") + "</div>" : '<div class="vuoto">Tutti i messaggi sono stati mandati.</div>')
              + (M.length ? '<details class="box" style="margin-top:14px"><summary><b>Inviati (' + M.length + ")</b></summary><div class=\"wac\" style=\"margin-top:10px\">" + M.map(rigaHtml).join("") + "</div></details>" : ""); })()
          : '<div class="vuoto">Nessun contatto ancora: carica il primo file.</div>');
      var f = m.querySelector("#ldFile");
      f.onchange = function () { var file = f.files && f.files[0], msg = m.querySelector("#ldMsg"); if (!file) return; msg.textContent = "Leggo il file…";
        file.arrayBuffer().then(function (buf) { var X = leggiLead(testo(buf));
          if (!X.length) { msg.textContent = "Non trovo contatti nel file: serve il CSV dei contatti del modulo, con email o telefono."; return; }
          msg.textContent = "Salvo " + X.length + " contatti…";
          db().from("lead_meta").upsert(X, { onConflict: "id", ignoreDuplicates: false }).then(function (x) {
            if (x.error) { msg.textContent = err(x.error); return; } leadBox(m); }); }); };
      m.onclick = function (e) { var b = e.target.closest("[data-ldok],[data-ldwa],[data-ldno]"); if (!b) return;
        var id = b.dataset.ldok || b.dataset.ldwa || b.dataset.ldno, ta = m.querySelector('textarea[data-ldt="' + CSS.escape(id) + '"]');
        if (b.dataset.ldwa) { var u = wa(b.dataset.tel, ta ? ta.value : ""); if (u) window.open(u, "_blank", "noopener"); return; }
        var v = b.dataset.ldok ? new Date().toISOString() : null;
        db().from("lead_meta").update({ mandato_il: v }).eq("id", id).then(function (x) { if (x.error) return alert(err(x.error)); leadBox(m); }); };
    });
  }
  function rigaHtml(l) {
    var st = l.giri > 0 ? '<span class="pill ok">iscritto · ' + l.giri + " giri</span>" : l.iscritto ? '<span class="pill wa">iscritto · nessun giro</span>' : '<span class="pill ko">non iscritto</span>';
    var dati = [l.cronometro, l.categoria].filter(Boolean).map(esc).join(" · ");
    return '<div class="box wab"><div><b>' + esc(l.nome || "–") + "</b> " + st + '<br><span class="muted" style="font-size:.85rem">' + esc(l.telefono || "") + (dati ? " · " + dati : "") + " · " + dt(l.creato) + (l.mandato_il ? " · scritto il " + dt(l.mandato_il) : "") + "</span></div>"
      + (l.mandato_il ? '<div class="az" style="margin-top:8px"><button class="btn g" type="button" data-ldno="' + esc(l.id) + '">Annulla «mandato»</button></div>'
        : '<textarea data-ldt="' + esc(l.id) + '" rows="5" style="width:100%;margin-top:8px;font:inherit;font-size:.85rem;padding:6px;border:1px solid var(--linea);border-radius:6px">' + esc(messaggio(l)) + "</textarea>"
          + '<div class="az" style="margin-top:6px">' + (l.telefono ? '<button class="btn p" type="button" data-ldwa="' + esc(l.id) + '" data-tel="' + esc(l.telefono) + '">Apri WhatsApp</button> ' : '<span class="muted">niente telefono</span> ') + '<button class="btn g" type="button" data-ldok="' + esc(l.id) + '">Segna mandato</button></div>')
      + "</div>";
  }
  window.leadBox = leadBox;
  window.KLEAD = { leggiLead: leggiLead, testo: testo, messaggio: messaggio };
})();
