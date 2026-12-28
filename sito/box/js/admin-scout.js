/* KartLab Pro · Box · KLP Scout: più scout per zona, nessun numero chiuso (Sicilia divisa in Ovest ed Est).
   Ogni scout ha un codice: il suo link è kartlabpro.com/?da=scout-<codice>. Chi si iscrive da quel link ha nell'account
   origine = scout-<codice> (vince il primo link, per 30 giorni): conta il codice, non la pista.
   Lo scout prende il 20% degli abbonamenti dei suoi piloti e team, sul netto IVA, ogni mese sugli incassi di almeno 30 giorni prima.
   Il pilota con il codice ha 1 mese gratis dopo la prova: su Stripe è il codice promozionale con lo stesso nome (maiuscolo).
   Dati: karting.scout, karting.scout_pagamenti, rpc admin_scout (solo admin). */
(function () {
  "use strict";
  var ZONE = ["Nord-Ovest", "Nord-Est", "Centro", "Sud", "Sicilia Ovest", "Sicilia Est", "Sardegna"], ZONE_SEL = ZONE.concat(["KartLabber"]);
  var PERC = 0.20, IVA = 1.22, SITO = "https://kartlabpro.com/";
  function db() { return window.sb && window.sb.schema ? window.sb.schema("karting") : window.KBOXDB(); } /* nel Box: KBOXDB; nei test: window.sb finto */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function eur(c) { return ((c || 0) / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" }); }
  function dt(x) { if (!x) return "–"; var d = new Date(x); return isNaN(d) ? esc(x) : d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  function err(e) { return (e && (e.message || e.details)) || String(e); }
  function link(c, z) { return SITO + "?da=" + (z === "KartLabber" ? "kl-" : "scout-") + c; }
  function quota(m) { return Math.round(m / IVA * PERC); } /* 20% del netto IVA, in centesimi */
  function codiceDa(nome) { return String(nome || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "").slice(0, 20) || "scout"; }

  function scoutBox(m) {
    m.innerHTML = '<div class="vuoto">Carico gli scout…</div>';
    Promise.all([db().rpc("admin_scout"), db().from("messaggi").select("id,created_at,nome,cognome,email,telefono,citta,oggetto,messaggio,stato").eq("motivo", "KLP Scout").order("created_at", { ascending: false }).limit(50),
      db().from("scout_dati").select("*"), db().from("scout").select("id,origine,contratto_inviato_il,contratto_firmato_il,revocato_il")]).then(function (RR) {
      var r = RR[0], C = (RR[1] && RR[1].data) || [];
      /* 11/11/2026: dati per il pagamento (solo admin) e stato dell'accordo; se le tabelle non ci sono ancora la pagina va lo stesso */
      DATI = {}; (((RR[2] && RR[2].data) || [])).forEach(function (d) { DATI[d.scout_id] = d; });
      EXTRA = {}; (((RR[3] && RR[3].data) || [])).forEach(function (d) { EXTRA[d.id] = d; });
      if (r.error) { m.innerHTML = "<h1>KLP Scout</h1><div class=\"vuoto\">" + esc(err(r.error)) + "</div>"; return; }
      var L = r.data || [], att = L.filter(function (x) { return x.attivo; });
      var tot = att.reduce(function (a, x) { return a + quota(x.mensile_cent); }, 0);
      var occ = {}; att.forEach(function (x) { occ[x.zona] = (occ[x.zona] || 0) + 1; });
      /* 10/11/2026 (Salvo): la pagina diventa un cruscotto: numeri in alto, grafici, tabella con filtri e ordinamento */
      var C_da = C.filter(function (c) { return !c.stato || c.stato === "nuovo" || c.stato === "letto"; }).length;
      var isc = att.reduce(function (a, x) { return a + x.iscritti; }, 0), pag = att.reduce(function (a, x) { return a + x.paganti; }, 0);
      var pagato = L.reduce(function (a, x) { return a + (x.pagato_cent || 0); }, 0), mens = att.reduce(function (a, x) { return a + (x.mensile_cent || 0); }, 0);
      m.innerHTML = "<h1>KLP Scout</h1>" + STILE
        + '<p class="sub">Il link di ogni scout è <b>kartlabpro.com/?da=scout-codice</b>: chi si iscrive da lì è suo, su qualsiasi pista corra. Lo scout prende il <b>20%</b> di quanto pagano i suoi piloti e team, senza IVA.</p>'
        + '<div class="kpi">'
        + '<div class="c r"><small>Scout attivi</small><b>' + att.length + '</b><span>' + (L.length - att.length) + ' disattivati</span></div>'
        + '<div class="c"><small>Iscritti portati</small><b>' + isc + '</b><span>dai link degli scout</span></div>'
        + '<div class="c v"><small>Paganti</small><b>' + pag + '</b><span>' + (isc ? Math.round(pag / isc * 100) + "% degli iscritti" : "nessun iscritto ancora") + '</span></div>'
        + '<div class="c"><small>Incasso al mese</small><b>' + eur(mens) + '</b><span>dagli abbonati degli scout</span></div>'
        + '<div class="c a"><small>Da pagare al mese</small><b>' + eur(tot) + '</b><span>20% senza IVA · stima · pagati finora ' + eur(pagato) + '</span></div>'
        + '<div class="c' + (C_da ? " r" : "") + '"><small>Candidature</small><b>' + C_da + '</b><span>da gestire su ' + C.length + '</span></div>'
        + '</div>'
        + '<div class="scd-g">'
        + '<div class="scd-card"><h3>Iscritti e paganti per scout</h3>' + barre(att) + '</div>'
        + '<div class="scd-card"><h3>Zone</h3>' + zone(att, occ) + '</div>'
        + '</div>'
        + '<div class="scd-card" style="margin-top:14px"><div class="scd-filtri"><h3 style="margin:0">Scout</h3>'
        + '<label>Zona <select id="scZona"><option value="">tutte</option>' + ZONE_SEL.map(function (z) { return '<option' + (FILTRO.zona === z ? " selected" : "") + ">" + esc(z) + "</option>"; }).join("") + "</select></label>"
        + '<label><input type="checkbox" id="scAtt"' + (FILTRO.attivi ? " checked" : "") + '> solo attivi</label>'
        + '<input id="scTrova" type="search" placeholder="cerca nome o codice" value="' + esc(FILTRO.q) + '"></div>'
        + '<div id="scTab">' + tabella(L) + "</div></div>"
        + candHtml(C)
        + '<h2 style="margin-top:22px" id="scAggiungi">Aggiungi uno scout</h2>'
        + '<p class="muted" style="margin:4px 0 8px;font-size:.9rem">Se è già iscritto all\'app cercalo per nome o email e toccalo: i dati si compilano da soli. Altrimenti compila tu i campi da zero.</p>'
        + '<div style="max-width:900px;margin-bottom:10px;position:relative"><input id="scCerca" type="search" placeholder="Cerca tra gli iscritti: nome o email" autocomplete="off" style="width:100%;padding:10px 12px;border:1px solid var(--linea);border-radius:8px;font:inherit"><div id="scRis" style="display:grid;gap:4px;margin-top:6px"></div></div>'
        + '<form id="scNuovo" class="campi" novalidate style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;max-width:900px">'
        + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Nome e cognome<input name="nome" required maxlength="60"></label>'
        + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Zona<select name="zona" required><option value="">scegli…</option>' + ZONE_SEL.map(function (z) { return "<option>" + esc(z) + "</option>"; }).join("") + "</select></label>"
        + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Codice (minuscole e numeri)<input name="codice" required maxlength="20" pattern="[a-z0-9]{3,20}" placeholder="es. mariorossi"></label>'
        + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Cellulare<input name="telefono" maxlength="20" inputmode="tel"></label>'
        + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Email<input name="email" type="email" maxlength="80"></label>'
        + '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Note<input name="note" maxlength="200"></label>'
        + '<div style="grid-column:1/-1;display:flex;gap:10px;align-items:center"><button class="btn p" type="submit">Aggiungi</button><span id="scMsg" class="muted"></span></div></form>'
        + '<details class="muted" style="margin-top:16px;font-size:.88rem"><summary>Il mese gratis per i piloti dello scout</summary><p style="margin-top:6px">Su Stripe crea un codice promozionale con lo stesso nome del codice dello scout, in maiuscolo (es. MARIOROSSI), su un coupon «100% per 1 mese». Lo scout lo dà ai piloti insieme al link. «Al mese» è una stima dagli abbonamenti attivi; il conto vero si fa sugli incassi di Stripe del mese.</p></details>';

      var f = m.querySelector("#scNuovo"), tab = m.querySelector("#scTab");
      function rifai() { tab.innerHTML = tabella(L); legaForm(); }
      m.querySelector("#scZona").onchange = function () { FILTRO.zona = this.value; rifai(); };
      m.querySelector("#scAtt").onchange = function () { FILTRO.attivi = this.checked; rifai(); };
      m.querySelector("#scTrova").oninput = function () { FILTRO.q = this.value; rifai(); };
      tab.addEventListener("click", function (e) { var h = e.target.closest("[data-scord]"); if (!h) return; var k = h.dataset.scord;
        if (FILTRO.ord === k) FILTRO.dir = -FILTRO.dir; else { FILTRO.ord = k; FILTRO.dir = (k === "nome" || k === "zona") ? 1 : -1; } rifai(); });
      /* scout creati dal 10/11/2026 a cui non è ancora partita la mail di riepilogo (es. creati prima che la mail fosse online): la funzione la manda una sola volta */
      L.filter(function (x) { return x.attivo && x.email && String(x.dal || "") >= "2026-11-10"; }).forEach(function (x) {
        mailBenvenuto(x.codice).then(function (t) { if (t && t.indexOf("mandata a") >= 0) { var mf = m.querySelector("#scMsg"); if (mf) mf.textContent = (mf.textContent ? mf.textContent + " " : "") + x.nome + t; } }); });
      if (KSCOUT_FATTO) { var mf = m.querySelector("#scMsg"); if (mf) mf.textContent = KSCOUT_FATTO; var tit = m.querySelector("#scAggiungi"); if (tit) tit.scrollIntoView(); KSCOUT_FATTO = ""; }
      f.nome.addEventListener("input", function () { if (!f.codice.dataset.toccato) f.codice.value = codiceDa(f.nome.value); });
      var cerca = m.querySelector("#scCerca"), ris = m.querySelector("#scRis"), tmr = 0;
      cerca.addEventListener("input", function () { clearTimeout(tmr); var q = cerca.value.trim(); if (q.length < 2) { ris.innerHTML = ""; return; }
        tmr = setTimeout(function () { db().rpc("admin_cerca_utenti", { p_q: q }).then(function (x) { var U = (x && x.data) || [];
          ris.innerHTML = x.error ? '<span class="muted">' + esc(err(x.error)) + "</span>" : U.length ? U.map(function (u, j) { return '<button type="button" class="btn" data-scu="' + j + '" style="text-align:left;justify-content:flex-start"><b>' + esc(u.nome || "(senza nome)") + '</b>&nbsp;<span class="muted">' + esc(u.email || "") + (u.telefono ? " · " + esc(u.telefono) : "") + "</span></button>"; }).join("") : '<span class="muted">Nessun iscritto con questo nome o email: compila i campi qui sotto.</span>';
          ris.onclick = function (e) { var b = e.target.closest("[data-scu]"); if (!b) return; var u = U[+b.dataset.scu];
            f.nome.value = u.nome || ""; f.codice.dataset.toccato = ""; f.codice.value = codiceDa(u.nome || String(u.email || "").split("@")[0]); f.email.value = u.email || ""; f.telefono.value = u.telefono || ""; f.dataset.uid = u.id;
            ris.innerHTML = '<span class="muted">Collegato all\'account ' + esc(u.email || "") + ". Scegli la zona e tocca Aggiungi.</span>"; cerca.value = ""; f.zona.focus(); }; }); }, 300); });
      if (window.KSCOUT_PRE) { var u0 = window.KSCOUT_PRE; window.KSCOUT_PRE = null; /* arrivo da Utenti → «Fai KLP Scout» */
        f.nome.value = u0.nome || ""; f.codice.value = codiceDa(u0.nome || String(u0.email || "").split("@")[0]); f.email.value = u0.email || ""; f.telefono.value = u0.telefono || ""; f.dataset.uid = u0.id || "";
        ris.innerHTML = '<span class="muted">Collegato all\'account ' + esc(u0.email || "") + ". Scegli la zona e tocca Aggiungi.</span>";
        setTimeout(function () { var h = m.querySelector("#scAggiungi"); if (h) h.scrollIntoView({ behavior: "smooth" }); f.zona.focus(); }, 50); }
      f.codice.addEventListener("input", function () { f.codice.dataset.toccato = "1"; f.codice.value = f.codice.value.toLowerCase().replace(/[^a-z0-9]/g, ""); });
      f.onsubmit = function (e) {
        e.preventDefault(); var msg = m.querySelector("#scMsg"), nome = f.nome.value.trim(), zona = f.zona.value, cod = f.codice.value.trim();
        if (!nome || !zona) { msg.textContent = "Servono nome e zona."; return; }
        if (!/^[a-z0-9]{3,20}$/.test(cod)) { msg.textContent = "Il codice: da 3 a 20 tra minuscole e numeri."; return; }
        if (occ[zona]) msg.textContent = "Attenzione: in " + zona + " c'è già uno scout attivo. ";
        db().from("scout").insert({ nome: nome, zona: zona, codice: cod, telefono: f.telefono.value.trim() || null, email: f.email.value.trim() || null, note: f.note.value.trim() || null, user_id: f.dataset.uid || null }).then(function (x) {
          if (x.error) { msg.textContent = /duplicate|unique/i.test(err(x.error)) ? "Questo codice esiste già: scegline un altro." : err(x.error); return; }
          KSCOUT_FATTO = nome + " è " + (zona === "KartLabber" ? "KartLabber" : "scout (" + zona + ")") + ". Link: " + link(cod, zona) + " · codice Stripe da creare: " + cod.toUpperCase();
          mailBenvenuto(cod).then(function (t) { KSCOUT_FATTO += t; if (f.dataset.cand) return db().from("messaggi").update({ stato: "scout" }).eq("id", f.dataset.cand); }).then(function () { scoutBox(m); }); });
      };
      m.onclick = function (e) {
        var b = e.target.closest("[data-scdett],[data-sccopia],[data-scpaga],[data-scstato],[data-scprendi],[data-scmst],[data-scdati],[data-sciban],[data-scfirma]"); if (!b) return;
        if (b.dataset.scprendi) { var c = C.find(function (x) { return String(x.id) === b.dataset.scprendi; }); if (!c) return;
          /* 10/11/2026 (Salvo): «Fai scout» crea subito lo scout con i dati della candidatura. Se la zona non si capisce, si compila il modulo come prima. */
          var nomeC = [c.nome, c.cognome].filter(Boolean).join(" ").trim(), zC = ZONE.find(function (q) { return String(c.citta || c.oggetto || "").indexOf(q) >= 0; });
          if (!nomeC || !zC) {
            f.nome.value = nomeC; f.codice.dataset.toccato = ""; f.codice.value = codiceDa(nomeC); if (zC) f.zona.value = zC;
            f.telefono.value = c.telefono || ""; f.email.value = c.email || ""; f.note.value = "candidatura del " + dt(c.created_at);
            f.dataset.cand = c.id; m.querySelector("#scAggiungi").scrollIntoView({ behavior: "smooth" });
            m.querySelector("#scMsg").textContent = "Manca " + (nomeC ? "la zona" : "il nome") + ": completa il modulo e premi «Aggiungi»."; return; }
          b.disabled = true; b.textContent = "Creo lo scout…";
          var base = codiceDa(nomeC), mail = String(c.email || "").trim().toLowerCase();
          (mail ? db().rpc("admin_cerca_utenti", { p_q: mail }) : Promise.resolve({ data: [] })).then(function (x) {
            var u = ((x && x.data) || []).find(function (q) { return String(q.email || "").toLowerCase() === mail; });
            function prova(n) {
              var cod = n ? (base.slice(0, 20 - String(n + 1).length) + (n + 1)) : base;
              return db().from("scout").insert({ nome: nomeC, zona: zC, codice: cod, telefono: c.telefono || null, email: c.email || null, note: "candidatura del " + dt(c.created_at), user_id: u ? u.id : null }).then(function (r) {
                if (r && r.error && /duplicate|unique/i.test(err(r.error)) && n < 8) return prova(n + 1);
                return { r: r, cod: cod };
              });
            }
            return prova(0);
          }).then(function (z) {
            if (z.r && z.r.error) { b.disabled = false; b.textContent = "Fai scout"; return alert("Non riesco a creare lo scout: " + err(z.r.error)); }
            KSCOUT_FATTO = nomeC + " è scout (" + zC + "). Link: " + link(z.cod, zC) + " · codice Stripe da creare: " + z.cod.toUpperCase();
            mailBenvenuto(z.cod).then(function (t) { KSCOUT_FATTO += t; return db().from("messaggi").update({ stato: "scout" }).eq("id", c.id); }).then(function () { scoutBox(m); });
          }, function (e) { b.disabled = false; b.textContent = "Fai scout"; alert(err(e)); });
          return; }
        if (b.dataset.scmst) { db().from("messaggi").update({ stato: b.dataset.v }).eq("id", b.dataset.scmst).then(function (x) { if (x.error) return alert(err(x.error)); scoutBox(m); }); return; }
        if (b.dataset.sccopia) { var t = b.dataset.sccopia; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = "Copiato"; }, function () { window.prompt("Copia il link", t); }); return; }
        if (b.dataset.scstato) { var on = b.dataset.on === "1";
          /* 11/11/2026 (Salvo): gli scout entrano da soli, qui al massimo si revocano */
          if (on && !window.confirm("Revocare questo scout? Il suo link smette di contare i nuovi iscritti.")) return;
          db().from("scout").update(on ? { attivo: false, revocato_il: new Date().toISOString() } : { attivo: true, revocato_il: null }).eq("id", b.dataset.scstato).then(function (x) {
            if (x.error && /revocato_il/.test(err(x.error))) return db().from("scout").update({ attivo: !on }).eq("id", b.dataset.scstato).then(function () { scoutBox(m); });
            if (x.error) return alert(err(x.error)); scoutBox(m); }); return; }
        if (b.dataset.scdett) { dettaglio(b.dataset.scdett); return; }
        if (b.dataset.scdati) { var pd = m.querySelector('[data-scpd="' + b.dataset.scdati + '"]'); if (pd) pd.hidden = !pd.hidden; return; }
        if (b.dataset.sciban) { var sp = b.previousElementSibling; if (sp) sp.textContent = b.dataset.sciban.replace(/(.{4})/g, "$1 ").trim(); b.remove(); return; }
        if (b.dataset.scfirma) { var oggi = new Date().toISOString().slice(0, 10), dd = window.prompt("Data della firma dell'accordo (AAAA-MM-GG)", oggi); if (!dd) return;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dd)) return alert("Scrivi la data come " + oggi);
          db().from("scout").update({ contratto_firmato_il: dd }).eq("id", b.dataset.scfirma).then(function (x) { if (x.error) return alert(err(x.error)); scoutBox(m); }); return; }
        if (b.dataset.scpaga) {
          var box = m.querySelector('[data-scform="' + b.dataset.scpaga + '"]'); if (box) { box.hidden = !box.hidden; return; } }
      };
      legaForm(); function legaForm() { m.querySelectorAll("[data-scform]").forEach(function (fp) {
        fp.onsubmit = function (e) { e.preventDefault(); var es = fp.querySelector(".esito"), v = parseFloat(String(fp.importo.value).replace(",", "."));
          if (!(v > 0) || !fp.mese.value) { es.textContent = "Scegli il mese e l'importo."; return; }
          db().from("scout_pagamenti").insert({ scout_id: fp.dataset.scform, mese: fp.mese.value + "-01", importo_cent: Math.round(v * 100), note: fp.note.value.trim() || null }).then(function (x) {
            if (x.error) { es.textContent = err(x.error); return; } scoutBox(m); }); };
      }); }
    });
  }
  /* --- 11/11/2026 (Salvo): toccando lo scout si apre il pop-up con il riepilogo (rpc admin_scout_dettaglio, solo admin) --- */
  function quando(x) { if (!x) return "mai"; var d = new Date(x), g = Math.floor((Date.now() - d) / 864e5); return g <= 0 ? "oggi" : g === 1 ? "ieri" : g < 30 ? g + " giorni fa" : dt(x); }
  function statoIt(x) { return { active: "attivo", trialing: "in prova", past_due: "pagamento in ritardo", canceled: "disdetto", incomplete: "non completato", unpaid: "non pagato" }[x] || x || ""; }
  function dettaglio(id) {
    var dlg = document.getElementById("scDett");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "scDett"; dlg.className = "scdett"; document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-chiudi]")) dlg.close(); }); }
    dlg.innerHTML = '<div class="scd-in"><div class="vuoto">Carico il riepilogo…</div></div>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    db().rpc("admin_scout_dettaglio", { p_id: id }).then(function (r) {
      var d = r && r.data, box = dlg.querySelector(".scd-in");
      if (r.error || !d) { box.innerHTML = '<button type="button" class="scd-x" data-chiudi aria-label="Chiudi">&times;</button><div class="vuoto">' + esc(r.error ? err(r.error) : "Scout non trovato") + "</div>"; return; }
      var a = d.account, ab = a && a.abbonamento, P = d.piloti || [];
      var kpi = function (t, v, s) { return '<div class="c"><small>' + t + "</small><b>" + v + "</b>" + (s ? "<span>" + s + "</span>" : "") + "</div>"; };
      var stato = d.attivo ? (d.contratto_firmato_il ? '<span class="pill ok">accordo firmato il ' + dt(d.contratto_firmato_il) + "</span>" : '<span class="pill">accordo da firmare</span>') : '<span class="pill ko">revocato' + (d.revocato_il ? " il " + dt(d.revocato_il) : "") + "</span>";
      var lk = link(d.codice, d.zona);
      box.innerHTML = '<button type="button" class="scd-x" data-chiudi aria-label="Chiudi">&times;</button>'
        + '<small class="muted" style="display:block;padding-right:44px">' + (d.zona === "KartLabber" ? "KartLabber" : "KLP Scout · " + esc(d.zona)) + " · dal " + dt(d.dal) + (d.origine === "candidatura" ? " · entrato da solo" : "") + "</small>"
        + '<h2 style="margin:4px 0 6px">' + esc(d.nome) + "</h2>"
        + '<p style="margin:0 0 10px">' + stato + ' <span class="pill' + (d.dati_pagamento ? " ok" : "") + '">' + (d.dati_pagamento ? "dati per il pagamento ok" : "mancano i dati per il pagamento") + "</span></p>"
        + '<p class="muted" style="margin:0 0 12px;font-size:.88rem">' + esc([d.telefono, d.email].filter(Boolean).join(" · ") || "–") + '<br><code style="word-break:break-all">' + esc(lk) + "</code> · codice " + esc(String(d.codice).toUpperCase()) + "</p>"
        + '<h3>Il suo account</h3>'
        + (a ? '<div class="kpi">' + kpi("Ultimo accesso", quando(a.ultimo_accesso), "iscritto il " + dt(a.iscritto_il)) + kpi("Giorni nell'app", a.giorni_30, "ultimi 30 giorni · ultimo uso " + quando(a.ultimo_uso))
            + kpi("Turni caricati", a.turni, a.ultimo_turno ? "ultimo " + quando(a.ultimo_turno) : "nessuno") + kpi("Abbonamento", ab ? esc(ab.piano || "–") : "nessuno", ab ? esc(statoIt(ab.stato)) + (ab.manuale ? " · omaggio" : "") + (ab.fine ? " · fino al " + dt(ab.fine) : "") : "il Pro dello scout non è attivo") + "</div>"
          : '<div class="vuoto">Non ha ancora un account con la sua email (' + esc(d.email || "–") + ").</div>")
        + '<h3>I suoi piloti</h3><div class="kpi">' + kpi("Iscritti", d.iscritti) + kpi("Con giri", d.con_giri) + kpi("Attivi", d.attivi_30, "negli ultimi 30 giorni") + kpi("Paganti", d.paganti)
        + kpi("Incasso al mese", eur(d.incasso_mese_cent)) + kpi("Suo 20%", eur(d.quota_mese_cent), "senza IVA · stima") + "</div>"
        + (P.length ? '<div class="tw"><table><thead><tr><th>Pilota</th><th>Iscritto</th><th>Ultimo accesso</th><th>Giorni (30)</th><th>Turni</th><th>Abbonamento</th></tr></thead><tbody>'
            + P.map(function (p) { return "<tr><td><b>" + esc(p.nome) + '</b><br><span class="muted">' + esc([p.categoria, p.email].filter(Boolean).join(" · ")) + "</span></td><td class=\"nw\">" + dt(p.dal) + "</td><td class=\"nw\">" + quando(p.accesso) + "</td><td>" + (p.giorni_30 || 0) + "</td><td>" + p.turni + (p.ultimo_turno ? '<br><span class="muted">' + quando(p.ultimo_turno) + "</span>" : "") + "</td><td>"
              + (p.mensile_cent != null ? '<span class="pill ok">' + esc(p.piano || "attivo") + "</span> " + eur(p.mensile_cent) + "/mese" + (p.disdetta ? '<br><span class="pill">disdetto a fine periodo</span>' : "") : (p.stato ? '<span class="pill">' + esc(p.piano || "") + " " + esc(statoIt(p.stato)) + "</span>" : '<span class="muted">nessuno</span>')) + "</td></tr>"; }).join("")
            + "</tbody></table></div>" : '<div class="vuoto">Nessun pilota iscritto dal suo link, per ora.</div>')
        + '<h3>Pagamenti allo scout</h3>' + ((d.pagamenti || []).length ? '<div class="tw"><table><thead><tr><th>Mese</th><th>Importo</th><th>Pagato il</th><th>Note</th></tr></thead><tbody>'
            + d.pagamenti.map(function (x) { return "<tr><td>" + esc(String(x.mese || "").slice(0, 7)) + "</td><td>" + eur(x.importo_cent) + "</td><td>" + dt(x.pagato_il) + "</td><td>" + esc(x.note || "") + "</td></tr>"; }).join("") + "</tbody></table></div>"
            : '<div class="vuoto">Nessun pagamento ancora · totale ' + eur(d.pagato_cent) + ".</div>")
        + '<p style="margin-top:14px"><a class="btn" target="_blank" rel="noopener" href="https://kartlabpro.com/account/?box=scout&amp;scout=' + encodeURIComponent(d.codice) + '" target="_blank" rel="noopener">Apri il Box come lo vede lui</a></p>';
    }, function (e) { var box = dlg.querySelector(".scd-in"); box.innerHTML = '<button type="button" class="scd-x" data-chiudi aria-label="Chiudi">&times;</button><div class="vuoto">' + esc(err(e)) + "</div>"; });
  }
  /* --- dati per il pagamento e accordo (11/11/2026) --- */
  var DATI = {}, EXTRA = {};
  function statoAccordo(x) { var e = EXTRA[x.id]; if (!e) return "";
    var s = e.origine === "candidatura" ? '<br><span class="pill wa">entrato da solo</span>' : "";
    if (e.contratto_firmato_il) return s + '<br><span class="pill ok">accordo firmato il ' + dt(e.contratto_firmato_il) + "</span>";
    return s + '<br><span class="pill">' + (e.contratto_inviato_il ? "accordo mandato il " + dt(e.contratto_inviato_il) + ", da firmare" : "accordo da mandare") + "</span>"; }
  function datiHtml(x) { var d = DATI[x.id]; if (!d) return "";
    var ib = String(d.iban || ""), mask = ib.slice(0, 4) + " •••• •••• " + ib.slice(-4);
    var r = function (k, v) { return '<div><span class="muted" style="font-size:.78rem">' + k + "</span><br>" + v + "</div>"; };
    return '<div data-scpd="' + esc(x.id) + '" hidden style="margin-top:8px;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;max-width:520px;white-space:normal;font-size:.88rem;border:1px solid var(--linea);border-radius:8px;padding:10px">'
      + r("Nome", esc(d.nome + " " + d.cognome)) + r("Nato il", dt(d.data_nascita) + " a " + esc(d.luogo_nascita)) + r("Codice fiscale", "<code>" + esc(d.codice_fiscale) + "</code>")
      + r("Residenza", esc(d.indirizzo) + ", " + esc(d.cap) + " " + esc(d.comune) + " (" + esc(d.provincia) + ")")
      + r("IBAN", '<code>' + esc(mask) + '</code> <button class="btn" type="button" data-sciban="' + esc(ib) + '">Mostra</button>') + r("Intestatario", esc(d.intestatario))
      + r("Dati lasciati il", dt(d.created_at)) + "</div>"; }
  /* --- cruscotto (10/11/2026) --- */
  var FILTRO = { zona: "", attivi: true, q: "", ord: "iscritti", dir: -1 };
  var STILE = '<style>.scd-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}.scd-card{background:var(--card);border:1px solid var(--linea);border-radius:10px;padding:14px 16px}.scd-card h3{font:700 .8rem/1.2 var(--testo,inherit);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0 0 12px}'
    + '.scd-b{display:grid;grid-template-columns:minmax(90px,30%) 1fr auto;gap:8px;align-items:center;margin:7px 0;font-size:.88rem}.scd-b .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.scd-t{position:relative;height:16px;background:color-mix(in srgb,var(--muted) 18%,transparent);border-radius:4px;overflow:hidden}'
    + '.scd-t i{position:absolute;left:0;top:0;bottom:0;background:color-mix(in srgb,var(--k) 45%,transparent);border-radius:4px}.scd-t i.p{background:var(--k)}.scd-b .v{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--muted)}.scd-b .v b{color:inherit}'
    + '.scd-leg{display:flex;gap:14px;font-size:.78rem;color:var(--muted);margin-top:8px}.scd-leg span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px;background:var(--k)}.scd-leg span.l::before{background:color-mix(in srgb,var(--k) 45%,transparent)}'
    + '.scd-filtri{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:10px}.scd-filtri label{font-size:.85rem;color:var(--muted);display:flex;gap:6px;align-items:center}.scd-filtri input[type=search]{padding:6px 10px;border:1px solid var(--linea);border-radius:8px;font:inherit;min-width:180px}'
    + 'th[data-scord]{cursor:pointer;user-select:none;white-space:nowrap}.scnome{all:unset;cursor:pointer;font-weight:700;color:inherit;border-bottom:1px dashed var(--muted)}.scnome:hover{color:var(--k,#E31B23)}.scnome:focus-visible{outline:2px solid var(--k,#E31B23)}.scdett{border:0;padding:0;border-radius:14px;width:min(920px,calc(100vw - 20px));max-height:calc(100dvh - 30px);background:var(--card,#fff);color:inherit;box-shadow:0 20px 60px rgba(0,0,0,.4)}.scdett::backdrop{background:rgba(10,12,14,.6)}.scd-in{position:relative;padding:20px 20px 18px;overflow:auto;max-height:calc(100dvh - 30px)}.scd-in h3{font:700 .8rem/1.2 inherit;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:16px 0 8px}.scd-x{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:transparent;color:inherit;font-size:1.6rem;cursor:pointer;border-radius:8px}th[data-scord]:hover{color:var(--k)}</style>';
  function barre(A) {
    if (!A.length) return '<div class="vuoto">Nessuno scout attivo.</div>';
    var X = A.slice().sort(function (a, b) { return b.iscritti - a.iscritti || b.paganti - a.paganti; }).slice(0, 12), max = Math.max(1, X[0].iscritti);
    return X.map(function (x) { return '<div class="scd-b"><span class="n" title="' + esc(x.nome) + '">' + esc(x.nome) + '</span><span class="scd-t"><i style="width:' + (x.iscritti / max * 100) + '%"></i><i class="p" style="width:' + (x.paganti / max * 100) + '%"></i></span><span class="v"><b>' + x.paganti + "</b> / " + x.iscritti + "</span></div>"; }).join("")
      + '<div class="scd-leg"><span>paganti</span><span class="l">iscritti</span></div>';
  }
  function zone(A, occ) {
    var Z = ZONE_SEL.map(function (z) { var S = A.filter(function (x) { return x.zona === z; }); return { z: z, n: occ[z] || 0, i: S.reduce(function (a, x) { return a + x.iscritti; }, 0), p: S.reduce(function (a, x) { return a + x.paganti; }, 0) }; });
    var max = Math.max(1, Math.max.apply(null, Z.map(function (q) { return q.i; })));
    return Z.map(function (q) { return '<div class="scd-b"><span class="n">' + esc(q.z) + ' <span class="muted">· ' + (q.n ? q.n + " scout" : "nessuno") + '</span></span><span class="scd-t"><i style="width:' + (q.i / max * 100) + '%"></i><i class="p" style="width:' + (q.p / max * 100) + '%"></i></span><span class="v"><b>' + q.p + "</b> / " + q.i + "</span></div>"; }).join("")
      + '<div class="scd-leg"><span>paganti</span><span class="l">iscritti</span></div>';
  }
  var COL = [["nome", "Scout"], ["zona", "Zona"], [null, "Link e codice"], ["iscritti", "Iscritti"], ["paganti", "Paganti"], ["mensile_cent", "Al mese"], ["pagato_cent", "Pagato"], [null, ""]];
  function tabella(L) {
    var q = FILTRO.q.trim().toLowerCase();
    var R = L.filter(function (x) { return (!FILTRO.attivi || x.attivo) && (!FILTRO.zona || x.zona === FILTRO.zona) && (!q || (String(x.nome) + " " + x.codice).toLowerCase().indexOf(q) >= 0); });
    var k = FILTRO.ord; R.sort(function (a, b) { var A = a[k], B = b[k]; if (typeof A === "string" || typeof B === "string") return FILTRO.dir * String(A || "").localeCompare(String(B || "")); return FILTRO.dir * ((A || 0) - (B || 0)); });
    if (!L.length) return '<div class="vuoto">Nessuno scout ancora. Aggiungi il primo qui sotto.</div>';
    if (!R.length) return '<div class="vuoto">Nessuno scout con questi filtri.</div>';
    return '<div class="tw"><table><thead><tr>' + COL.map(function (c) { return c[0] ? '<th data-scord="' + c[0] + '">' + c[1] + (FILTRO.ord === c[0] ? (FILTRO.dir < 0 ? " ▼" : " ▲") : "") + "</th>" : "<th>" + c[1] + "</th>"; }).join("") + "</tr></thead><tbody>" + R.map(riga).join("") + "</tbody></table></div>"
      + '<p class="muted" style="font-size:.8rem;margin-top:6px">' + R.length + " di " + L.length + " · tocca il titolo di una colonna per ordinare</p>";
  }
  /* candidature arrivate dalla pagina /scout/ (karting.messaggi, motivo «KLP Scout») */
  var KSCOUT_FATTO = "";
  /* 10/11/2026: appena creato lo scout parte la mail di riepilogo (link, codice, 20%, Pro), una sola volta */
  function mailBenvenuto(cod) { return window.KBOXFN ? window.KBOXFN("admin-email", { azione: "scout_benvenuto", codice: cod }).then(function (x) { return x && x.ok ? (x.gia ? " · mail di riepilogo già mandata" : " · mail di riepilogo mandata a " + x.a) : " · mail non mandata: " + ((x && x.errore) || "errore"); }, function (e) { return " · mail non mandata: " + err(e); }) : Promise.resolve(""); }
  var CST = { nuovo: ["nuovo", "ko"], letto: ["da chiamare", ""], chiamato: ["chiamato", "wa"], scout: ["è scout", "ok"], no: ["non adatto", ""] };
  function candHtml(C) {
    var nuove = C.filter(function (c) { return !c.stato || c.stato === "nuovo"; }).length;
    if (!C.length) return '<h2 style="margin-top:18px">Candidature</h2><div class="vuoto">Ancora nessuna candidatura da kartlabpro.com/scout.</div>';
    return '<h2 style="margin-top:18px">Candidature' + (nuove ? ' <span class="pill ko">' + nuove + ' nuove</span>' : "") + "</h2>"
      + '<div class="tw"><table><thead><tr><th>Arrivata</th><th>Chi</th><th>Zona</th><th>Cosa ha scritto</th><th>Stato</th><th></th></tr></thead><tbody>'
      + C.map(function (c) { var st = CST[c.stato || "nuovo"] || [c.stato, ""], tel = String(c.telefono || "").replace(/\D/g, ""), wa = tel ? "https://wa.me/" + (tel.length <= 10 ? "39" + tel : tel) : "";
        return "<tr><td class=\"nw\">" + dt(c.created_at) + "</td><td><b>" + esc([c.nome, c.cognome].filter(Boolean).join(" ") || "–") + "</b><br><span class=\"muted\">" + esc(c.email || "") + (c.telefono ? " · " + esc(c.telefono) : "") + "</span></td>"
          + "<td>" + esc(c.citta || "–") + "</td><td style=\"max-width:340px;white-space:pre-line\">" + esc(String(c.messaggio || "").slice(0, 400)) + "</td>"
          + '<td><span class="pill ' + st[1] + '">' + esc(st[0]) + "</span></td>"
          + '<td class="nw">' + (wa ? '<a class="btn" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a> ' : "")
          + '<button class="btn" type="button" data-scmst="' + esc(c.id) + '" data-v="chiamato">Chiamato</button> '
          + '<button class="btn p" type="button" data-scprendi="' + esc(c.id) + '">Fai scout</button> '
          + '<button class="btn g" type="button" data-scmst="' + esc(c.id) + '" data-v="no">Non adatto</button></td></tr>'; }).join("")
      + "</tbody></table></div>";
  }
  function riga(x) {
    var lk = link(x.codice, x.zona), q = quota(x.mensile_cent), prec = new Date(); prec.setMonth(prec.getMonth() - 1);
    var mPrec = prec.getFullYear() + "-" + String(prec.getMonth() + 1).padStart(2, "0");
    var fermo = x.attivo && x.paganti === 0 && x.dal && (Date.now() - new Date(x.dal).getTime()) > 182 * 864e5;
    return "<tr" + (x.attivo ? "" : ' style="opacity:.55"') + "><td><button type=\"button\" class=\"scnome\" data-scdett=\"" + esc(x.id) + "\">" + esc(x.nome) + "</button><br><span class=\"muted\">" + esc([x.telefono, x.email].filter(Boolean).join(" · ") || "–") + "</span>" + (x.note ? '<br><span class="muted">' + esc(x.note) + "</span>" : "") + "</td>"
      + "<td>" + esc(x.zona) + '<br><span class="muted">dal ' + dt(x.dal) + "</span>" + (fermo ? '<br><span class="pill">6 mesi senza paganti</span>' : "") + statoAccordo(x) + "</td>"
      + '<td><code style="font-size:.8rem;word-break:break-all">' + esc(lk) + '</code><br><span class="muted">codice Stripe ' + esc(x.codice.toUpperCase()) + '</span><br><button class="btn" type="button" data-sccopia="' + esc(lk) + '">Copia link</button></td>'
      + "<td>" + x.iscritti + (x.ultimo_iscritto ? '<br><span class="muted">ultimo ' + dt(x.ultimo_iscritto) + "</span>" : "") + "</td>"
      + "<td>" + x.paganti + "</td>"
      + "<td>" + eur(x.mensile_cent) + '<br><span class="muted">20% senza IVA: <b>' + eur(q) + "</b></span></td>"
      + "<td>" + eur(x.pagato_cent) + (x.ultimo_pagamento ? '<br><span class="muted">ultimo ' + dt(x.ultimo_pagamento) + "</span>" : "") + "</td>"
      + '<td class="nw"><button class="btn p" type="button" data-scdett="' + esc(x.id) + '">Il suo Box</button> <button class="btn" type="button" data-scpaga="' + esc(x.id) + '">Segna pagato</button> <button class="btn g" type="button" data-scstato="' + esc(x.id) + '" data-on="' + (x.attivo ? "1" : "0") + '">' + (x.attivo ? "Revoca" : "Riattiva") + "</button>" + (DATI[x.id] ? ' <button class="btn" type="button" data-scdati="' + esc(x.id) + '">Dati</button>' : "") + (EXTRA[x.id] && !EXTRA[x.id].contratto_firmato_il ? ' <button class="btn" type="button" data-scfirma="' + esc(x.id) + '">Accordo firmato</button>' : "") + datiHtml(x)
      + '<form data-scform="' + esc(x.id) + '" hidden style="margin-top:8px;max-width:220px"><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Mese<input name="mese" type="month" value="' + mPrec + '"></label><label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">Importo (€)<input name="importo" inputmode="decimal" value="' + (q ? (q / 100).toFixed(2).replace(".", ",") : "") + '"></label><input name="note" placeholder="nota (bonifico, ricevuta…)" maxlength="120" style="margin:6px 0;width:100%"><button class="btn p" type="submit">Salva pagamento</button><p class="esito muted"></p></form></td></tr>';
  }
  window.scoutBox = scoutBox;
})();
