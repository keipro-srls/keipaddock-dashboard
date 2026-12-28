/* KartLab Pro · Box · «Mail · ultime 24 ore» (11/11/2026, piano Resend a pagamento).
   Gli avvisi arrivano da Resend (funzione resend-eventi → karting.email_eventi): quante mail consegnate, aperte, cliccate,
   e l'elenco dei problemi (rimbalzate, spam, non partite, in ritardo) con il nome del pilota quando c'è. Dati: rpc admin_mail_24h. */
(function () {
  "use strict";
  function db() { return window.sb && window.sb.schema ? window.sb.schema("karting") : window.KBOXDB(); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var PROB = { "email.bounced": "rimbalzata", "email.complained": "segnata come spam", "email.failed": "non partita", "email.delivery_delayed": "in ritardo" };
  window.mailBox = function (el) {
    if (!el) return;
    el.innerHTML = "<h2>Mail · ultime 24 ore</h2><p class=\"sub\" style=\"margin:0\">Carico…</p>";
    db().rpc("admin_mail_24h").then(function (r) {
      if (r.error) { el.innerHTML = "<h2>Mail · ultime 24 ore</h2><p class=\"sub\" style=\"margin:0\">" + esc(r.error.message || r.error) + "</p>"; return; }
      var D = r.data || {}, C = D.conti || {}, P = D.problemi || [];
      var n = function (k) { return +C[k] || 0; }, tot = n("email.sent") || n("email.delivered");
      if (!tot && !P.length) { el.innerHTML = "<h2>Mail · ultime 24 ore</h2><p class=\"sub\" style=\"margin:0\">Ancora nessun avviso da Resend. Arrivano da quando il webhook è attivo.</p>"; return; }
      var pc = function (a) { return tot ? " <small>(" + Math.round(a * 100 / tot) + "%)</small>" : ""; };
      el.innerHTML = "<h2>Mail · ultime 24 ore" + (P.length ? " <span class=\"pill\">" + P.length + "</span>" : "") + "</h2>"
        + "<div class=\"mlc\"><div><b>" + n("email.sent") + "</b><span>partite</span></div><div><b>" + n("email.delivered") + "</b><span>consegnate</span></div>"
        + "<div><b>" + n("email.opened") + pc(n("email.opened")) + "</b><span>aperte</span></div><div><b>" + n("email.clicked") + pc(n("email.clicked")) + "</b><span>cliccate</span></div></div>"
        + (P.length ? "<h3 style=\"margin:12px 0 6px\">Da guardare</h3>" + P.map(function (x) {
            return "<div class=\"mlp\"><span class=\"og-dot " + (x.tipo === "email.delivery_delayed" ? "wa" : "pr") + "\"></span><div><b>" + esc(x.nome || x.email) + "</b> · " + esc(PROB[x.tipo] || x.tipo)
              + " · " + new Date(x.quando).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) + "<br><small>" + esc(x.oggetto || "") + (x.motivo ? " · " + esc(x.motivo) : "") + (x.nome ? " · " + esc(x.email) : "") + "</small></div></div>"; }).join("") : "")
        + (D.bloccate ? "<p class=\"sub\" style=\"margin:10px 0 0\">" + D.bloccate + (D.bloccate === 1 ? " indirizzo bloccato" : " indirizzi bloccati") + " (rimbalzo o spam): non gli scriviamo più.</p>" : "")
        + "<style>.mlc{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.mlc div{border:1px solid var(--linea,#2c3237);border-radius:10px;padding:8px 10px}.mlc b{display:block;font:700 1.25rem/1.1 var(--display,inherit)}.mlc small{font-size:.7rem;opacity:.7}.mlc span{font-size:.8rem;opacity:.75}@media(max-width:520px){.mlc{grid-template-columns:repeat(2,1fr)}}.mlp{display:flex;gap:8px;align-items:flex-start;border-top:1px solid var(--linea,#2c3237);padding:8px 0}.mlp small{opacity:.75}</style>";
    });
  };
})();
