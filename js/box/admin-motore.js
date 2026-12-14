/* KartLab Pro · Box · motore delle piste (PISTE-09).
   Semaforo della ricostruzione automatica in Piste › Tracciati e in Piste segnalate:
   VERDE = disegno pronto per il controllo e l'approvazione · GIALLO = disegno utilizzabile, con punti da correggere ·
   ROSSO = ricostruzione automatica non possibile: si disegna a mano (con il motivo).
   Il motore non approva niente e non tocca i disegni fatti a mano: la sua proposta si carica con «Usa la proposta del motore».
   Solo admin (funzioni admin_motore_* del database). Se il database non ha ancora il motore, il modulo non mostra niente. */
(function () {
  "use strict";
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var SEM = { verde: ["Verde", "ok", "pronto per il controllo e l'approvazione"], giallo: ["Giallo", "wa", "disegno utilizzabile, con punti da correggere"], rosso: ["Rosso", "ko", "ricostruzione automatica non possibile: disegno a mano"] };
  var STATO = { in_coda: "in coda", in_lavorazione: "in ricostruzione", errore: "errore, si riprova", sospeso: "in attesa del motore", fatto: "" };

  async function stato(db) {
    var M = {};
    try { var r = await db.rpc("admin_motore_stato"); if (!r.error && Array.isArray(r.data)) r.data.forEach(function (x) { M[x.pista_id] = x; }); } catch (e) { /* motore non ancora nel database */ }
    return M;
  }
  function etichetta(m) {
    if (!m) return "";
    if (!m.semaforo) return "motore: " + (STATO[m.stato] || m.stato);
    return "motore: " + SEM[m.semaforo][0].toLowerCase();
  }
  function pill(m) {
    if (!m) return "";
    if (!m.semaforo) return '<span class="pill in">' + esc(STATO[m.stato] || m.stato) + '</span>';
    var s = SEM[m.semaforo]; return '<span class="pill ' + s[1] + '" title="' + esc(s[2]) + '">' + s[0] + '</span>';
  }

  /* pannello sotto la mappa di Tracciati. h: { db, pista, row, m, carica(dati), MAP, L, aggiorna() } */
  function pannello(box, h) {
    if (!box) return;
    var m = h.m, row = h.row || {}, d = (m && m.dettagli) || {};
    if (row.stato === "approvato") { box.innerHTML = ""; return; }
    var t = '<div class="box" style="margin:8px 0;padding:10px 12px"><b>Ricostruzione automatica</b> ';
    if (!m) t += '<span class="muted">mai chiesta per questa pista.</span>';
    else {
      t += pill(m) + ' <span>' + esc(m.motivo || "") + '</span>';
      if (m.semaforo && m.semaforo !== "rosso" && m.scritto_nel_tracciato) t += '<br><small class="muted">Il disegno automatico è già nel tracciato: controllalo sulla foto, correggi con gli strumenti qui sotto, poi «Approva».</small>';
      if (m.ha_proposta && !m.scritto_nel_tracciato) t += '<br><small class="muted">La proposta non è stata scritta nel tracciato perché qui c\'è già un disegno fatto a mano.</small>';
      if ((d.voci_ko || []).length) t += '<details style="margin-top:6px"><summary class="muted">Controlli non superati (' + d.voci_ko.length + ')</summary><ul style="margin:4px 0 0 18px">'
        + d.voci_ko.map(function (v) { return '<li>' + esc(v.voce) + (v.valore ? ' <span class="muted">· ' + esc(v.valore) + '</span>' : '') + '</li>'; }).join("") + '</ul></details>';
      if ((d.zone || []).length) t += '<p class="muted" style="margin:6px 0 0;font-size:.85rem">Sulla mappa, in arancione, i ' + d.zone.length + ' punti da guardare (tocca un cerchio per il motivo).</p>';
      if ((d.attribuzione || []).length) t += '<p class="muted" style="margin:6px 0 0;font-size:.75rem">Fonti: ' + esc(d.attribuzione.filter(Boolean).join(" · ")) + '</p>';
      if (m.motore_attivo === false && (m.stato === "sospeso" || m.stato === "in_coda")) t += '<p class="muted" style="margin:6px 0 0;font-size:.85rem">Il motore automatico è spento: la pista parte da sola appena si accende.</p>';
    }
    t += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"><button class="btn ghost" type="button" data-mot-ric>Ricostruisci automaticamente</button>';
    if (m && m.ha_proposta) t += '<button class="btn" type="button" data-mot-usa>Usa la proposta del motore</button>';
    t += '</div><p class="muted" data-mot-n style="font-size:.85rem;margin:6px 0 0"></p></div>';
    box.innerHTML = t;
    var N = box.querySelector("[data-mot-n]");
    box.querySelector("[data-mot-ric]").onclick = async function () {
      this.disabled = true;
      var r = await h.db.rpc("admin_motore_richiedi", { p_pista: h.pista });
      if (r.error) { N.textContent = "Non riuscito: " + (r.error.message || r.error); this.disabled = false; return; }
      var msg = r.data === "in_coda" ? "In coda: il motore la ricostruisce al prossimo giro (ogni 3 ore)." : "Valutata subito: vedi il motivo qui sopra.";
      if (h.aggiorna) await h.aggiorna();
      var N2 = box.querySelector("[data-mot-n]"); if (N2) N2.textContent = msg;
    };
    var u = box.querySelector("[data-mot-usa]");
    if (u) u.onclick = async function () {
      var r = await h.db.rpc("admin_motore_proposta", { p_pista: h.pista });
      if (r.error || !r.data) { N.textContent = "Proposta non disponibile: " + ((r.error && r.error.message) || ""); return; }
      h.carica(r.data);
      N.textContent = "Proposta del motore caricata sulla mappa al posto del disegno di adesso (non ancora salvata): controllala, correggi, poi «Salva». Il disegno di prima resta nello storico.";
    };
  }

  /* cerchi arancioni dove il controllo ha trovato punti da guardare */
  function zone(MAP, L, m, lista) {
    (lista || []).forEach(function (l) { MAP.removeLayer(l); }); lista = [];
    var z = (m && m.dettagli && m.dettagli.zone) || [];
    z.forEach(function (p) {
      if (p.lat == null) return;
      var c = L.circle([p.lat, p.lon], { radius: Math.max(4, Math.min(25, (p.metri || 8) / 2)), color: "#FF9800", weight: 2, fill: false, dashArray: "4 3" }).addTo(MAP);
      c.bindTooltip(esc(p.motivo || "da guardare") + (p.metri ? " · " + p.metri + " m" : ""));
      lista.push(c);
    });
    return lista;
  }

  window.KMOTORE = { stato: stato, etichetta: etichetta, pill: pill, pannello: pannello, zone: zone, SEM: SEM };
})();
