/* KartLab Pro · Box · Factory (FACTORY-GESTIONE-01, Salvo 21/12/2026: «un gestionale per il factory dove attivare profili,
   limitare il numero di piloti e tutto quello che concerne la gestione»).
   Per ogni team: Factory acceso o spento, scadenza, massimo dei piloti attivi (riferimenti esclusi), nota interna;
   persone con il loro ruolo (team manager, meccanico, pilota), piloti attivi o in pausa, attività degli ultimi 30 giorni, registro.
   Dati: rpc admin_factory, admin_factory_imposta, admin_factory_membro, admin_factory_togli, admin_factory_pilota (solo admin;
   migrazione 20261221090000_factory_gestione). Il limite lo garantisce il database (trigger team_piloti_limite_factory). */
(function () {
  "use strict";
  var RUOLI = [["manager", "Team manager"], ["meccanico", "Meccanico"], ["pilota", "Pilota"]];
  var APERTI = {}, TAPERTI = {};
  function db() { return window.KBOXDB(); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function dt(x) { if (!x) return "–"; var d = new Date(x); return isNaN(d) ? esc(x) : d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  function err(e) { var m = (e && (e.message || e.details)) || String(e); return m.replace(/^.*?ERROR:\s*/, ""); }
  function ruoloNome(r) { var x = RUOLI.filter(function (y) { return y[0] === r; })[0]; return x ? x[1] : r; }
  function giorni(x) { return x ? Math.ceil((new Date(x) - new Date()) / 864e5) : null; }
  function stato(t) {
    if (t.attivo) { var g = giorni(t.fine); return g != null && g <= 30 ? '<span class="pill wa">Attivo · scade tra ' + g + (g === 1 ? ' giorno' : ' giorni') + '</span>' : '<span class="pill ok">Attivo</span>'; }
    return t.factory ? '<span class="pill ko">Scaduto il ' + dt(t.fine) + '</span>' : '<span class="pill ko">Spento</span>';
  }
  function lab(t, c) { return '<label style="display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:var(--muted)">' + t + c + '</label>'; }

  function scheda(t) {
    var P = t.piloti || [], PE = t.persone || [], R = t.registro || [], max = t.max, n = t.piloti_attivi || 0;
    var pieno = max && n >= max, perc = max ? Math.min(100, Math.round(n / max * 100)) : 0;
    /* FACTORY-GESTIONE-01b (Salvo, 21/12 10:56): ogni team è un accordion; da chiuso nome, stato e piloti N/M */
    var h = '<details class="box fxacc" data-fxt="' + esc(t.id) + '"' + (TAPERTI[t.id] ? ' open' : '') + ' style="margin-bottom:12px">'
      + '<summary style="cursor:pointer;list-style:none;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;min-height:44px">'
      + '<div style="display:flex;gap:10px;align-items:center;min-width:0"><span class="fxfreccia" aria-hidden="true" style="display:inline-block;transition:transform .15s;font-weight:700">›</span><div style="min-width:0"><h2 style="margin:0;font-size:1.2rem">' + esc(t.nome) + '</h2>'
      + '<span class="muted" style="font-size:.85rem">Team manager: ' + esc(t.manager || "nessuno") + (t.dal ? ' · Factory dal ' + dt(t.dal) : '') + (t.nota ? ' · ' + esc(t.nota) : '') + '</span></div></div>'
      + '<span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pill' + (pieno ? ' ko' : '') + '">Piloti ' + n + (max ? ' / ' + max : '') + '</span>' + stato(t) + '</span></summary>'
      + '<div style="display:grid;gap:12px;margin-top:12px">'
      + '<div class="kpi" style="margin:0"><div class="c' + (pieno ? ' r' : '') + '"><small>Piloti Factory</small><b>' + n + (max ? ' / ' + max : '') + '</b><span>' + (max ? (pieno ? 'limite raggiunto' : (max - n) + ' posti liberi') : 'nessun limite') + '</span>'
      + (max ? '<i style="display:block;height:4px;border-radius:2px;background:var(--linea);margin-top:6px"><i style="display:block;height:4px;border-radius:2px;width:' + perc + '%;background:' + (pieno ? 'var(--k)' : 'var(--ok)') + '"></i></i>' : '') + '</div>'
      + '<div class="c"><small>Persone</small><b>' + PE.length + '</b><span>' + RUOLI.map(function (r) { var c = PE.filter(function (x) { return x.ruolo === r[0]; }).length; return c ? c + ' ' + r[1].toLowerCase() : ''; }).filter(Boolean).join(' · ') + '</span></div>'
      + '<div class="c"><small>Sessioni in 30 giorni</small><b>' + (t.turni_30 || 0) + '</b><span>ultima ' + dt(t.ultimo) + '</span></div><div class="c"><small>Kart</small><b>' + (t.kart || 0) + '</b><span>nel team</span></div></div>'
      /* impostazioni */
      + '<form data-fximp="' + esc(t.id) + '" novalidate style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;border-top:1px solid var(--linea);padding-top:10px">'
      + '<label style="display:flex;gap:8px;align-items:center;min-height:44px;font-weight:700"><input type="checkbox" name="attivo"' + (t.factory ? ' checked' : '') + ' style="width:20px;height:20px">Factory acceso</label>'
      + lab('Fino al (vuoto = senza scadenza)', '<input name="fine" type="date" value="' + (t.fine ? String(t.fine).slice(0, 10) : '') + '">')
      + lab('Piloti massimi (vuoto = senza limite)', '<input name="max" type="number" min="1" max="200" value="' + (max || '') + '" style="width:110px">')
      + '<span style="flex:1 1 220px">' + lab('Nota interna', '<input name="nota" maxlength="200" value="' + esc(t.nota || '') + '" placeholder="es. contratto 2027, 6 piloti KZ">') + '</span>'
      + '<button class="btn p" type="submit">Salva</button><p class="esito" data-es style="flex-basis:100%;margin:0"></p></form>'
      /* persone */
      + '<div style="border-top:1px solid var(--linea);padding-top:10px"><b>Profili con accesso</b><p class="muted" style="margin:2px 0 8px;font-size:.85rem">Il team manager vede tutto Factory; il meccanico le sezioni tecniche; il pilota solo i suoi dati.</p>'
      + (PE.length ? '<div class="tw"><table><thead><tr><th>Persona</th><th>Ruolo</th><th>Dal</th><th></th></tr></thead><tbody>' + PE.map(function (x) {
        return '<tr><td><b>' + esc(x.nome || (x.email || "").split("@")[0]) + '</b><br><span class="muted">' + esc(x.email || "–") + '</span></td>'
          + '<td><select data-fxruolo="' + esc(x.email || "") + '" aria-label="Ruolo di ' + esc(x.email || "") + '">' + RUOLI.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === x.ruolo ? ' selected' : '') + '>' + r[1] + '</option>'; }).join("") + '</select></td>'
          + '<td>' + dt(x.dal) + '</td><td><button type="button" class="btn g" data-fxtogli="' + esc(x.user_id) + '" data-em="' + esc(x.email || "") + '">Togli</button></td></tr>'; }).join("") + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nessuna persona.</p>')
      + '<form data-fxadd="' + esc(t.id) + '" novalidate style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:8px">'
      + '<span style="flex:1 1 240px;position:relative">' + lab('Cerca l\'iscritto per nome o email', '<input name="email" type="search" maxlength="200" autocomplete="off" placeholder="es. Rossi o mario@…" data-fxcerca>') + '<span data-fxris style="display:flex;flex-direction:column;gap:4px;margin-top:4px"></span></span>'
      + lab('Ruolo', '<select name="ruolo">' + RUOLI.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === "meccanico" ? ' selected' : '') + '>' + r[1] + '</option>'; }).join("") + '</select>')
      + lab('Pilota del team (per il ruolo Pilota)', '<select name="pilota"><option value="">—</option>' + P.filter(function (p) { return !p.riferimento; }).map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nome) + '</option>'; }).join("") + '</select>')
      + '<button class="btn p" type="submit">Aggiungi</button><p class="esito" data-es style="flex-basis:100%;margin:0"></p></form></div>'
      /* piloti */
      + '<div style="border-top:1px solid var(--linea);padding-top:10px"><b>Piloti</b><p class="muted" style="margin:2px 0 8px;font-size:.85rem">«In pausa» libera il posto: il pilota resta nel team con i suoi dati. I piloti di riferimento (giri di studio) non contano.</p>'
      + (P.length ? '<div class="tw"><table><thead><tr><th>Pilota</th><th>Categoria</th><th>Account</th><th class="num">Sessioni 30 gg</th><th>Stato</th><th></th></tr></thead><tbody>' + P.map(function (p) {
        var st = p.riferimento ? '<span class="pill">Riferimento</span>' : p.attivo ? '<span class="pill ok">Attivo</span>' : '<span class="pill wa">In pausa</span>';
        return '<tr' + (p.attivo || p.riferimento ? '' : ' style="opacity:.6"') + '><td><b>' + esc(p.nome) + '</b>' + (p.numero ? ' <span class="muted">#' + esc(p.numero) + '</span>' : '') + '</td><td>' + esc(p.categoria || "–") + '</td><td>' + (p.email ? esc(p.email) : '<span class="muted">senza account</span>') + '</td><td class="num">' + (p.turni_30 || 0) + '</td><td>' + st + '</td>'
          + '<td>' + (p.riferimento ? '' : '<button type="button" class="btn' + (p.attivo ? ' g' : ' p') + '" data-fxpil="' + esc(p.id) + '" data-on="' + (p.attivo ? 0 : 1) + '"' + (!p.attivo && pieno ? ' disabled title="Limite raggiunto"' : '') + '>' + (p.attivo ? 'Metti in pausa' : 'Attiva') + '</button>') + '</td></tr>'; }).join("") + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nessun pilota: li aggiunge il team manager da Factory › Personale o tu da Box › Team › «+ Pilota».</p>')
      + '<p class="esito" data-pes style="margin:6px 0 0"></p></div>'
      /* registro */
      + '<details data-fxreg="' + esc(t.id) + '"' + (APERTI[t.id] ? ' open' : '') + ' style="border-top:1px solid var(--linea);padding-top:10px"><summary style="cursor:pointer;font-weight:700">Registro delle modifiche (' + R.length + ')</summary>'
      + (R.length ? '<ul style="margin:8px 0 0;padding-left:18px;font-size:.88rem">' + R.map(function (r) { var d = r.dettaglio || {};
        var cosa = r.azione + (d.email ? ' · ' + d.email : '') + (d.ruolo ? ' (' + ruoloNome(d.ruolo) + ')' : '') + (d.pilota ? ' · ' + d.pilota : '') + (r.azione === "impostazioni" || r.azione === "acceso" ? ' · piloti ' + (d.piloti || 'senza limite') + ', fine ' + (d.fine ? dt(d.fine) : 'nessuna') : '');
        return '<li>' + new Date(r.quando).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + ' · ' + esc(cosa) + (r.chi ? ' <span class="muted">— ' + esc(r.chi) + '</span>' : '') + '</li>'; }).join("") + '</ul>' : '<p class="muted" style="margin:8px 0 0">Ancora nessuna modifica dal gestionale.</p>')
      + '</details></div></details>';
    return h;
  }

  function factoryBox(m) {
    m.innerHTML = '<div class="vuoto">Carico i team Factory…</div>';
    db().rpc("admin_factory").then(function (r) {
      if (r.error) { m.innerHTML = '<h1>Factory</h1><div class="vuoto">' + esc(/admin_factory/.test(err(r.error)) ? "Il gestionale non è ancora attivo nel database (migrazione 20261221090000_factory_gestione)." : err(r.error)) + '</div>'; return; }
      var L = r.data || [], F = L.filter(function (t) { return t.factory; }), A = F.filter(function (t) { return t.attivo; });
      var spenti = L.filter(function (t) { return !t.factory && t.dal; }), altri = L.filter(function (t) { return !t.factory; });
      var piloti = A.reduce(function (s, t) { return s + (t.piloti_attivi || 0); }, 0), inScad = A.filter(function (t) { var g = giorni(t.fine); return g != null && g <= 30; }).length;
      m.innerHTML = '<style>.fxacc>summary::-webkit-details-marker{display:none}.fxacc[open]>summary .fxfreccia{transform:rotate(90deg)}.fxacc>summary:focus-visible{outline:2px solid var(--k);outline-offset:4px}</style><h1>Factory</h1><p class="sub">Il gestionale di KartLab Pro Factory: chi ha Factory, fino a quando, quanti piloti può avere e chi entra con che ruolo. Il limite dei piloti lo fa rispettare il database, anche dall\'app.</p>'
        + '<div class="kpi" style="margin:0 0 16px"><div class="c v"><small>Team con Factory attivo</small><b>' + A.length + '</b><span>' + (F.length - A.length ? (F.length - A.length) + ' scaduti' : 'nessuno scaduto') + '</span></div>'
        + '<div class="c"><small>Piloti Factory attivi</small><b>' + piloti + '</b><span>riferimenti esclusi</span></div>'
        + '<div class="c' + (inScad ? ' r' : '') + '"><small>Scadono entro 30 giorni</small><b>' + inScad + '</b><span>' + (inScad ? 'da rinnovare' : 'niente in scadenza') + '</span></div></div>'
        + '<details class="box" style="margin-bottom:16px"' + (F.length ? '' : ' open') + '><summary style="cursor:pointer;font-weight:700">+ Accendi Factory su un team</summary>'
        + '<form id="fxNuovo" novalidate style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:12px">'
        + '<span style="flex:1 1 240px">' + lab('Team', '<select name="team"><option value="">Scegli il team…</option>' + altri.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.nome) + (t.manager ? ' · ' + esc(t.manager) : '') + (t.dal ? ' (spento)' : '') + '</option>'; }).join("") + '</select>') + '</span>'
        + lab('Fino al (vuoto = senza scadenza)', '<input name="fine" type="date">')
        + lab('Piloti massimi', '<input name="max" type="number" min="1" max="200" value="5" style="width:110px">')
        + '<span style="flex:1 1 200px">' + lab('Nota interna', '<input name="nota" maxlength="200" placeholder="es. prova fino a fine gennaio">') + '</span>'
        + '<button class="btn p" type="submit">Accendi Factory</button><p class="esito" data-es style="flex-basis:100%;margin:0"></p></form>'
        + '<p class="muted" style="font-size:.85rem;margin:8px 0 0">Il team deve esistere già (Box › Team o creato dal team manager nell\'app). Il team manager entra su factory.kartlabpro.com con il suo account.</p></details>'
        + (F.length ? F.map(scheda).join("") : '<div class="vuoto">Nessun team con Factory.</div>')
        + (spenti.length ? '<details class="box"><summary style="cursor:pointer;font-weight:700">Spenti (' + spenti.length + ')</summary><ul style="margin:8px 0 0;padding-left:18px">' + spenti.map(function (t) { return '<li>' + esc(t.nome) + ' <span class="muted">· Factory dal ' + dt(t.dal) + (t.nota ? ' · ' + esc(t.nota) : '') + '</span></li>'; }).join("") + '</ul><p class="muted" style="font-size:.85rem;margin:8px 0 0">Per riaccenderli usa «Accendi Factory su un team».</p></details>' : '');
      lega(m);
    });
  }

  function esegui(m, nome, arg, es, ok) {
    if (es) { es.className = "esito"; es.textContent = "Salvo…"; }
    return db().rpc(nome, arg).then(function (r) {
      if (r.error) { if (es) { es.className = "esito ko"; es.textContent = err(r.error); } return; }
      ok = ok || "Fatto"; if (window.toast) window.toast(ok); factoryBox(m);
    });
  }
  function fineIso(v) { return v ? new Date(v + "T23:59:00").toISOString() : null; }

  function lega(m) {
    var nf = m.querySelector("#fxNuovo");
    if (nf) nf.onsubmit = function (e) { e.preventDefault(); var es = nf.querySelector("[data-es]");
      if (!nf.team.value) { es.className = "esito ko"; es.textContent = "Scegli il team."; return; }
      esegui(m, "admin_factory_imposta", { p_team: nf.team.value, p_attivo: true, p_fine: fineIso(nf.fine.value), p_piloti: +nf.max.value || null, p_nota: nf.nota.value.trim() || null }, es, "Factory acceso"); };
    m.querySelectorAll("[data-fxreg]").forEach(function (d) { d.ontoggle = function () { APERTI[d.dataset.fxreg] = d.open; }; });
    m.querySelectorAll("[data-fxt]").forEach(function (box) {
      var team = box.dataset.fxt;
      box.addEventListener("toggle", function (e) { if (e.target === box) TAPERTI[team] = box.open; });
      var fi = box.querySelector("[data-fximp]");
      fi.onsubmit = function (e) { e.preventDefault(); var es = fi.querySelector("[data-es]");
        if (!fi.attivo.checked && fi.dataset.ok !== "1") { fi.dataset.ok = "1"; es.className = "esito"; es.textContent = "Spegnendo Factory il team torna al team normale (i dati restano). Tocca di nuovo «Salva» per confermare."; return; }
        esegui(m, "admin_factory_imposta", { p_team: team, p_attivo: fi.attivo.checked, p_fine: fineIso(fi.fine.value), p_piloti: +fi.max.value || null, p_nota: fi.nota.value.trim() || null }, es, "Factory aggiornato"); };
      var fa = box.querySelector("[data-fxadd]");
      /* ricerca degli iscritti per nome o email (admin_cerca_utenti, la stessa del Box › Scout) */
      var cerca = fa.querySelector("[data-fxcerca]"), ris = fa.querySelector("[data-fxris]"), tmr = 0, U = [];
      cerca.addEventListener("input", function () { clearTimeout(tmr); fa.dataset.em = ""; var q = cerca.value.trim(); if (q.length < 2) { ris.innerHTML = ""; return; }
        tmr = setTimeout(function () { db().rpc("admin_cerca_utenti", { p_q: q }).then(function (x) { if (cerca.value.trim() !== q) return; U = (x && x.data) || [];
          ris.innerHTML = x.error ? '<span class="muted">Ricerca non riuscita: ' + esc(x.error.message || "") + '</span>' : U.length ? U.map(function (u, j) {
            return '<button type="button" class="btn" data-fxu="' + j + '" style="text-align:left;justify-content:flex-start;flex-wrap:wrap"><b>' + esc(u.nome || "(senza nome)") + '</b>&nbsp;<span class="muted">' + esc(u.email || "") + '</span></button>'; }).join("")
            : '<span class="muted">Nessun iscritto con questo nome o email: deve prima registrarsi su kartlabpro.com.</span>'; }); }, 300); });
      ris.onclick = function (e) { var b = e.target.closest("[data-fxu]"); if (!b) return; var u = U[+b.dataset.fxu]; if (!u) return;
        fa.dataset.em = u.email || ""; cerca.value = (u.nome ? u.nome + " · " : "") + (u.email || ""); ris.innerHTML = '<span class="muted">Scelto: ' + esc(u.email || "") + '. Scegli il ruolo e tocca «Aggiungi».</span>'; fa.ruolo.focus(); };
      fa.onsubmit = function (e) { e.preventDefault(); var es = fa.querySelector("[data-es]"), em = fa.dataset.em || fa.email.value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { es.className = "esito ko"; es.textContent = "Cerca la persona per nome o email e sceglila dall'elenco."; return; }
        esegui(m, "admin_factory_membro", { p_team: team, p_email: em, p_ruolo: fa.ruolo.value, p_pilota: fa.ruolo.value === "pilota" && fa.pilota.value ? fa.pilota.value : null }, es, "Profilo aggiunto"); };
      box.querySelectorAll("[data-fxruolo]").forEach(function (s) { s.onchange = function () { var es = fa.querySelector("[data-es]");
        esegui(m, "admin_factory_membro", { p_team: team, p_email: s.dataset.fxruolo, p_ruolo: s.value, p_pilota: null }, es, "Ruolo cambiato"); }; });
      box.querySelectorAll("[data-fxtogli]").forEach(function (b) { b.onclick = function () { var es = fa.querySelector("[data-es]");
        if (b.dataset.ok !== "1") { b.dataset.ok = "1"; b.textContent = "Conferma"; es.className = "esito"; es.textContent = "Tocca «Conferma» per togliere " + b.dataset.em + " dal team."; return; }
        esegui(m, "admin_factory_togli", { p_team: team, p_user: b.dataset.fxtogli }, es, "Persona tolta"); }; });
      box.querySelectorAll("[data-fxpil]").forEach(function (b) { b.onclick = function () { var es = box.querySelector("[data-pes]");
        esegui(m, "admin_factory_pilota", { p_pilota: b.dataset.fxpil, p_attivo: b.dataset.on === "1" }, es, b.dataset.on === "1" ? "Pilota attivato" : "Pilota in pausa"); }; });
    });
  }

  window.factoryBox = factoryBox;
})();
