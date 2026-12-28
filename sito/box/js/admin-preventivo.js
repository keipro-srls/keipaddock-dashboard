/* KartLab Pro · Box · Preventivo team (4/11/2026).
   Un preventivo ha una o più opzioni (A, B, C...): per ognuna chi paga (il team o i piloti), la durata,
   i piloti (stesso livello per tutti, con il confronto Base/Racing/Pro, oppure livelli diversi) e la riduzione per il team. Il calcolo parte dal listino pilota (pagina Prezzi e Stripe).
   18/11/2026: in ogni opzione si può aggiungere il Magazzino Plus (abbonamento del team, lo paga sempre il team) con uno sconto suo, separato da quello dei piloti.
   Si salva in karting.preventivi (solo admin) e si manda su WhatsApp dal proprio telefono. */
(function () {
  "use strict";
  /* listino pilota, IVA inclusa: stesso prezzo al mese per 1, 3, 6 e 12 mesi; semestrale ne paghi 5, annuale ne paghi 10 */
  var LIV = [
    { id: "racing", nome: "Racing", m: 9.90 },
    { id: "pro", nome: "Pro", m: 14.90 }
  ];
  /* cosa comprende ogni livello, in breve (stesse funzioni della pagina Prezzi) */
  var FUNZ = {
    base: "tempi dai file del cronometro, passo e storico; setup illimitati; manutenzione e ore motore; costi della stagione",
    racing: "tempi dai file del cronometro, passo e storico; setup illimitati, manutenzione, ore motore e costi della stagione; telemetria Alfano, MyChron, UniPro e Starlane con il confronto dei giri; analisi della pista curva per curva e «Dove perdo»; traiettorie e classifiche; magazzino ricambi e gomme",
    pro: "tutto il Racing, più i due giri sulla mappa satellitare con gas e freno; giro teorico e simulazione del giro obiettivo; assistenza prioritaria"
  };
  var DUR = [[1, "Mensile"], [3, "Trimestrale"], [6, "Semestrale"], [12, "Annuale"]], PAGATI = { 1: 1, 3: 3, 6: 5, 12: 10 };
  /* Magazzino Plus (extra del team, listino del 12/11: 24,90 € al mese, l'annuale ne paghi 10 = 249 €). Sconto dedicato, di partenza zero (Salvo, 28/12/2026: «Zero sconti a meno che non li decida io»). */
  var MAG = { nome: "Magazzino Plus", m: 24.90, sconto: 0,
    d: "il magazzino di tutto il team: valore, scorte minime, gomme per pilota, carichi e scarichi, conti dei piloti, carico dalla fattura; lo usano manager, meccanici e magazzinieri" };
  /* codice del team: lo sconto di ogni pilota che paga da solo (scPil) parte da zero e lo scrive chi fa il preventivo.
     I preventivi salvati prima del 28/12/2026 non hanno scPil: valevano il 30%, e il Magazzino Plus senza sconto scritto il 20%. */
  var PRIMA = { piloti: 30, mag: 20 };
  function perc(x) { return Math.max(0, Math.min(90, +x || 0)); }
  function scontoDi(o) { return perc(o.chi === "piloti" ? o.scPil : o.sconto); }
  var LETTERE = "ABCDEFGH";
  var STATI = { bozza: "Bozza", inviato: "Inviato", accettato: "Accettato", rifiutato: "Non accettato" };

  function db() { return window.sb && window.sb.schema ? window.sb.schema("karting") : window.KBOXDB(); }
  function $(s, r) { return (r || document).querySelector(s); }
  function eur(x) { return x.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function wa(tel, txt) { var d = String(tel || "").replace(/\D/g, ""); if (d.indexOf("00") === 0) d = d.slice(2); if (d.length <= 10) d = "39" + d; return "https://wa.me/" + d + "?text=" + encodeURIComponent(txt); }
  function durNome(m) { return (DUR.filter(function (d) { return d[0] === m; })[0] || [0, ""])[1]; }
  /* modo «confronto»: tutti i piloti con lo stesso livello, si mostrano i totali di ogni livello scelto (Base, Racing, Pro).
     modo «misto»: piloti con livelli diversi nello stesso team, si sommano. */
  function nuovaOpz(base) { return base ? JSON.parse(JSON.stringify(base)) : { chi: "team", mesi: 12, modo: "confronto", np: 0, liv: { base: true, racing: true, pro: true }, n: { base: 0, racing: 0, pro: 0 }, sconto: 0, scPil: 0, titolo: "", mag: false, scMag: MAG.sconto }; }
  function per(m) { return m === 1 ? "al mese" : m === 12 ? "l'anno" : "ogni " + m + " mesi"; }
  function r2(x) { return Math.round(x * 100 + 1e-6) / 100; } /* arrotonda al centesimo per eccesso sul mezzo (5,775 → 5,78) */
  function nomeAuto(o) { return (o.chi === "piloti" ? "Pilota " : "Team ") + durNome(o.mesi).toLowerCase(); }
  function nuovo() { return { id: null, destinatario: "", telefono: "", team: "", note: "", stato: "bozza", opzioni: [nuovaOpz()] }; }

  var P = nuovo(), CUR = 0, LISTA = null, AVVISO = "", MODIF = false;

  /* Magazzino Plus dell'opzione: null se non c'è */
  function calcMag(o) {
    if (!o.mag) return null;
    var sc = Math.max(0, Math.min(90, isNaN(parseFloat(o.scMag)) ? MAG.sconto : +o.scMag)), un = r2(MAG.m * PAGATI[o.mesi]), tot = r2(un * (1 - sc / 100));
    return { un: un, sconto: sc, totale: tot, alMese: r2(tot / o.mesi), risparmio: r2(un - tot) };
  }
  function calcola(o) {
    var c = calcola0(o); c.mag = calcMag(o);
    if (c.mag) { if (c.conf) c.righe.forEach(function (a) { a.conMag = r2(a.totale + c.mag.totale); }); else c.conMag = r2(c.totale + c.mag.totale); }
    return c;
  }
  /* etichetta del totale con il magazzino: se pagano i piloti il magazzino lo paga il team, quindi è «in tutto» */
  function nomeTotMag(o) { return o.chi === "piloti" ? "In tutto, piloti e " + MAG.nome : "Totale per il team con il " + MAG.nome; }
  function calcola0(o) {
    var sc0 = scontoDi(o);
    if (o.modo === "confronto") {
      var np = Math.max(0, Math.min(99, parseInt(o.np, 10) || 0)), alt = [];
      if (np) LIV.forEach(function (l) {
        if (!o.liv || !o.liv[l.id]) return;
        var un = r2(l.m * PAGATI[o.mesi]), tot = r2(un * np * (1 - sc0 / 100));
        alt.push({ l: l, n: np, un: un, unSc: r2(un * (1 - sc0 / 100)), listino: r2(un * np), totale: tot, alMese: r2(tot / np / o.mesi) });
      });
      return { conf: true, righe: alt, piloti: np, sconto: sc0 };
    }
    var righe = [], listino = 0, piloti = 0;
    LIV.forEach(function (l) {
      var n = (o.n && o.n[l.id]) || 0; if (!n) return;
      var un = r2(l.m * PAGATI[o.mesi]);
      righe.push({ l: l, n: n, un: un, tot: un * n }); listino += un * n; piloti += n;
    });
    var sc = scontoDi(o);
    var totale = r2(listino * (1 - sc / 100));
    return { righe: righe, listino: listino, piloti: piloti, sconto: sc, totale: totale, risparmio: listino - totale, alMese: piloti ? r2(totale / piloti / o.mesi) : 0 };
  }
  function totTxt(c) { return (c.conf ? c.righe.map(function (a) { return a.l.nome + " " + eur(a.totale); }).join(", ") : eur(c.totale)) + (c.mag ? " + Magazzino Plus " + eur(c.mag.totale) : ""); }
  function norm(op) { var b = nuovaOpz(); for (var k in op) b[k] = op[k]; if (!op.modo) b.modo = "misto"; if (op.scPil == null && op.chi === "piloti") b.scPil = PRIMA.piloti; if (op.scMag == null && op.mag) b.scMag = PRIMA.mag; return b; }
  function nomeOpz(i) { return "Opzione " + LETTERE[i]; }

  /* messaggio unico con tutte le opzioni, tono serio, niente emoji */
  function messaggio() {
    var nome = (P.destinatario || "").trim().split(/\s+/)[0] || "";
    var piu = P.opzioni.length > 1, t = "Ciao" + (nome ? " " + nome : "") + ",\n";
    t += "ecco la proposta di KartLab Pro" + (P.team ? " per " + P.team.trim() : " per il team") + ".\n";
    var durate = {};
    P.opzioni.forEach(function (o, i) {
      var C = calcola(o); if (!C.righe.length) return;
      durate[o.mesi] = 1;
      t += "\n" + (piu ? nomeOpz(i) + " – " : "") + durNome(o.mesi) + ", " + (o.chi === "piloti" ? "paga ogni pilota" : "paga il team") + (C.conf ? ", " + C.piloti + (C.piloti === 1 ? " pilota" : " piloti") : "") + "\n";
      if (C.conf) {
        var tutti = C.piloti === 1 ? "per il pilota" : "per i " + C.piloti + " piloti";
        if (o.chi === "piloti") {
          t += "Ogni pilota si abbona da solo su kartlabpro.com" + (C.sconto ? " con il codice del team e paga meno finché resta abbonato" : "") + (C.righe.length > 1 ? ". Scegliete il livello:" : ":") + "\n";
          C.righe.forEach(function (a) { t += "• " + a.l.nome + ": " + eur(a.unSc) + " " + per(o.mesi) + " a pilota" + (C.sconto ? " invece di " + eur(a.un) : "") + " (" + eur(a.totale) + " " + tutti + (o.mesi > 1 ? ", " + eur(a.alMese) + " al mese a pilota" : "") + ")\n"; });
        } else {
          if (C.righe.length > 1) t += "Il livello è lo stesso per tutti, scegliete quale:\n";
          C.righe.forEach(function (a) { t += "• " + a.l.nome + ": " + eur(a.totale) + " " + per(o.mesi) + " " + tutti + (C.sconto ? " invece di " + eur(a.listino) : "") + " (" + eur(a.alMese) + " al mese a pilota)\n"; });
        }
      } else if (o.chi === "piloti") {
        t += "Ogni pilota si abbona da solo su kartlabpro.com" + (C.sconto ? " con il codice del team e paga meno finché resta abbonato" : "") + ":\n";
        C.righe.forEach(function (r) { t += "• " + r.n + " " + (r.n === 1 ? "pilota" : "piloti") + " " + r.l.nome + ": " + eur(r2(r.un * (1 - C.sconto / 100))) + " a pilota" + (C.sconto ? " invece di " + eur(r.un) : "") + "\n"; });
        t += "In tutto per il team: " + eur(C.totale) + ", cioè " + eur(C.alMese) + " al mese per pilota.\n";
      } else {
        C.righe.forEach(function (r) { t += "• " + r.n + " " + (r.n === 1 ? "pilota" : "piloti") + " " + r.l.nome + "\n"; });
        t += C.sconto ? "Prezzo per il team: " + eur(C.totale) + " in tutto, invece di " + eur(C.listino) + ".\n" : "Totale: " + eur(C.totale) + ".\n";
        t += "Fanno " + eur(C.alMese) + " al mese per pilota.\n";
      }
      if (C.mag) {
        t += "• " + MAG.nome + ", il magazzino di tutto il team: " + eur(C.mag.totale) + " " + per(o.mesi) + (C.mag.sconto ? " invece di " + eur(C.mag.un) : "") + (o.mesi > 1 ? " (" + eur(C.mag.alMese) + " al mese)" : "") + ", lo paga il team.\n";
        t += C.conf ? nomeTotMag(o) + ": " + C.righe.map(function (a) { return (C.righe.length > 1 ? a.l.nome + " " : "") + eur(a.conMag); }).join(", ") + " " + per(o.mesi) + ".\n"
          : nomeTotMag(o) + ": " + eur(C.conMag) + " " + per(o.mesi) + ".\n";
      }
    });
    /* cosa cambia tra i livelli usati nel preventivo */
    var usati = LIV.filter(function (l) { return P.opzioni.some(function (o) { return calcola(o).righe.some(function (r) { return r.l.id === l.id; }); }); });
    if (usati.length) {
      t += "\n" + (usati.length > 1 ? "Cosa comprende ogni livello:" : "Cosa comprende il livello " + usati[0].nome + ":") + "\n";
      usati.forEach(function (l) { t += "• " + (usati.length > 1 ? l.nome + ": " : "") + FUNZ[l.id] + ".\n"; });
      t += "Con almeno 3 piloti abbonati il team manager ha il pannello del team: telemetria di ogni pilota, confronto giri tra i piloti e magazzino gomme.\n";
    }
    if (P.opzioni.some(function (o) { return o.mag && calcola(o).righe.length; })) t += "\nIl " + MAG.nome + " è " + MAG.d + ".\n";
    var nd = [];
    if (durate[12]) nd.push("l'annuale è di 12 mesi e ne paghi 10");
    if (durate[6]) nd.push("il semestrale è di 6 mesi e ne paghi 5");
    t += "\nPrezzi IVA inclusa" + (nd.length ? "; " + nd.join(", ") : "") + ".\n";
    if (P.note && P.note.trim()) t += P.note.trim() + "\n";
    var scelta = piu || P.opzioni.some(function (o) { var c = calcola(o); return c.conf && c.righe.length > 1; });
    t += (scelta ? "Dimmi cosa preferisci e" : "Se ti va bene") + " ti mando il link per pagare con carta.\n\nKartLab Pro. L'ingegnere a portata di mano.";
    return t;
  }

  /* ---------- salvataggio ---------- */
  function riga() {
    return { destinatario: P.destinatario.trim() || null, telefono: P.telefono.trim() || null, team: P.team.trim() || null,
      note: P.note.trim() || null, stato: P.stato, opzioni: P.opzioni, aggiornato: new Date().toISOString() };
  }
  function salva(m, extra) {
    var r = riga(); if (extra) for (var k in extra) r[k] = extra[k];
    var q = P.id ? db().from("preventivi").update(r).eq("id", P.id).select("id").maybeSingle() : db().from("preventivi").insert(r).select("id").maybeSingle();
    return q.then(function (x) {
      if (x.error) { AVVISO = "Non salvato: " + (x.error.message || "errore"); disegna(m); return false; }
      if (x.data && x.data.id) P.id = x.data.id;
      if (extra && extra.stato) P.stato = extra.stato;
      MODIF = false; AVVISO = "Salvato"; LISTA = null; carica(m); return true;
    });
  }
  function carica(m) {
    db().from("preventivi").select("id,aggiornato,destinatario,team,telefono,stato,opzioni,note,inviato_il").order("aggiornato", { ascending: false }).limit(50)
      .then(function (r) { LISTA = r.error ? { errore: r.error.message || "errore" } : (r.data || []); disegna(m); });
  }
  /* elimina un preventivo salvato (lo chiede l'utente con il doppio tocco) */
  function elimina(m, id) {
    db().from("preventivi").delete().eq("id", id).then(function (r) {
      if (r && r.error) { AVVISO = "Non eliminato: " + (r.error.message || "errore"); disegna(m); return; }
      if (P.id === id) { P = nuovo(); CUR = 0; MODIF = false; }
      AVVISO = "Preventivo eliminato"; LISTA = null; carica(m);
    });
  }
  function apri(m, x) {
    P = { id: x.id, destinatario: x.destinatario || "", telefono: x.telefono || "", team: x.team || "", note: x.note || "", stato: x.stato || "bozza",
      opzioni: Array.isArray(x.opzioni) && x.opzioni.length ? x.opzioni.map(norm) : [nuovaOpz()] };
    CUR = 0; MODIF = false; AVVISO = ""; disegna(m); try { m.scrollIntoView({ block: "start" }); } catch (e) {}
  }

  /* ---------- pagina ---------- */
  function listaHtml() {
    if (LISTA === null) return '<div class="vuoto">Carico i preventivi…</div>';
    if (LISTA.errore) return '<div class="vuoto">Non riesco a leggere i preventivi: ' + esc(LISTA.errore) + '</div>';
    if (!LISTA.length) return '<div class="vuoto">Nessun preventivo salvato.</div>';
    return LISTA.map(function (x) {
      var o = (x.opzioni || []).length, tot = (x.opzioni || []).map(function (op) { return totTxt(calcola(norm(op))); }).join(" · ");
      return '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--linea,#2C3237)' + (x.id === P.id ? ';font-weight:600' : '') + '">'
        + '<span style="min-width:0"><b>' + esc(x.team || x.destinatario || "Senza nome") + '</b>' + (x.team && x.destinatario ? ' · ' + esc(x.destinatario) : '')
        + '<br><small class="muted">' + new Date(x.aggiornato).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) + ' · ' + o + (o === 1 ? ' opzione' : ' opzioni') + ' · ' + tot + '</small></span>'
        + '<span style="display:flex;gap:6px;align-items:center;flex-shrink:0"><span class="pill' + (x.stato === "accettato" ? ' ok' : x.stato === "rifiutato" ? ' ko' : x.stato === "inviato" ? ' wa' : '') + '">' + (STATI[x.stato] || esc(x.stato)) + '</span>'
        + '<button type="button" class="btn g" data-apri="' + x.id + '">Apri</button><button type="button" class="btn g" data-del="' + x.id + '">Elimina</button></span></div>';
    }).join("");
  }

  function disegna(m) {
    var o = P.opzioni[CUR], C = calcola(o);
    var tabs = P.opzioni.map(function (x, i) { return '<button type="button" data-po="' + i + '" aria-pressed="' + (i === CUR) + '">' + LETTERE[i] + ' · ' + nomeAuto(x) + '</button>'; }).join("")
      + (P.opzioni.length < LETTERE.length ? '<button type="button" data-pnew="1">+ Opzione</button>' : '');
    var nIn = LIV.map(function (l) {
      return '<label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--linea,#2C3237)">'
        + '<span><b>' + l.nome + '</b> <small class="muted">' + eur(l.m) + ' al mese · ' + eur(Math.round(l.m * PAGATI[o.mesi] * 100) / 100) + ' a pilota</small></span>'
        + '<input type="number" min="0" max="99" inputmode="numeric" data-pn="' + l.id + '" value="' + ((o.n && o.n[l.id]) || 0) + '" style="width:70px;font-size:1rem;padding:6px"></label>';
    }).join("");
    var conf = o.modo === "confronto";
    var mIn = '<div class="chip"><button type="button" data-pm="confronto" aria-pressed="' + conf + '">Stesso livello per tutti</button><button type="button" data-pm="misto" aria-pressed="' + !conf + '">Livelli diversi</button></div>'
      + '<p class="muted" style="font-size:.85rem;margin:6px 0 0">' + (conf ? "Metti quanti piloti e i livelli da proporre: il messaggio mostra il totale di ogni livello e il team sceglie." : "Piloti dello stesso team con livelli diversi: si sommano.") + '</p>';
    var cIn = '<label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--linea,#2C3237)"><b>Quanti piloti</b><input type="number" min="0" max="99" inputmode="numeric" id="pvNp" value="' + (parseInt(o.np, 10) || 0) + '" style="width:70px;font-size:1rem;padding:6px"></label>'
      + '<p style="margin:10px 0 4px"><b>Livelli da proporre</b></p><div class="chip">' + LIV.map(function (l) { return '<button type="button" data-pl="' + l.id + '" aria-pressed="' + !!(o.liv && o.liv[l.id]) + '">' + l.nome + ' · ' + eur(r2(l.m * PAGATI[o.mesi])) + '</button>'; }).join("") + '</div>';
    var dIn = DUR.map(function (d) { return '<button type="button" data-pd="' + d[0] + '" aria-pressed="' + (o.mesi === d[0]) + '">' + d[1] + '</button>'; }).join("");
    var tab = C.conf ? (C.righe.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;margin-top:6px"><thead><tr><th style="text-align:left">Livello</th><th style="text-align:right">A pilota</th><th style="text-align:right">Totale ' + C.piloti + ' piloti</th><th style="text-align:right">Al mese/pilota</th></tr></thead><tbody>'
      + C.righe.map(function (a) { return '<tr><td><b>' + a.l.nome + '</b></td><td style="text-align:right;white-space:nowrap">' + eur(a.unSc) + (C.sconto ? '<br><small class="muted"><s>' + eur(a.un) + '</s></small>' : '') + '</td><td style="text-align:right;white-space:nowrap"><b>' + eur(a.totale) + '</b>' + (C.sconto ? '<br><small class="muted"><s>' + eur(a.listino) + '</s></small>' : '') + '</td><td style="text-align:right;white-space:nowrap">' + eur(a.alMese) + '</td></tr>'; }).join("")
      + '</tbody></table></div><p class="muted" style="font-size:.85rem;margin:6px 0 0">' + durNome(o.mesi) + ' · ' + (C.sconto ? (o.chi === "piloti" ? "codice del team" : "riduzione per il team") + ' ' + C.sconto + '%' : 'prezzo di listino') + ' · il team sceglie un livello</p>' : '<div class="vuoto">Metti quanti piloti e almeno un livello.</div>')
      : C.righe.length ? '<table style="width:100%;border-collapse:collapse;margin-top:6px"><tbody>'
      + C.righe.map(function (r) { return '<tr><td>' + r.n + ' × ' + r.l.nome + '</td><td style="text-align:right">' + eur(r.un) + '</td><td style="text-align:right"><b>' + eur(r.tot) + '</b></td></tr>'; }).join("")
      + '<tr><td colspan="2" style="padding-top:8px">Listino</td><td style="text-align:right;padding-top:8px">' + eur(C.listino) + '</td></tr>'
      + (!C.sconto ? '' : '<tr><td colspan="2">' + (o.chi === "piloti" ? "Codice del team" : "Riduzione per il team") + ' ' + C.sconto + '%</td><td style="text-align:right">− ' + eur(C.risparmio) + '</td></tr>')
      + '<tr><td colspan="2" style="font-size:1.15rem;padding-top:6px"><b>' + (o.chi === "piloti" ? "Totale (somma dei piloti)" : "Totale team") + '</b></td><td style="text-align:right;font-size:1.15rem;padding-top:6px"><b>' + eur(C.totale) + '</b></td></tr>'
      + '<tr><td colspan="2" class="muted">Al mese per pilota</td><td style="text-align:right" class="muted">' + eur(C.alMese) + '</td></tr>'
      + '</tbody></table>' : '<div class="vuoto">Metti quanti piloti per livello.</div>';
    if (C.mag && C.righe.length) tab += '<table style="width:100%;border-collapse:collapse;margin-top:10px;border-top:1px solid var(--linea,#2C3237)"><tbody>'
      + '<tr><td style="padding-top:8px"><b>' + MAG.nome + '</b><br><small class="muted">lo paga il team' + (C.mag.sconto ? ' · sconto ' + C.mag.sconto + '%' : '') + '</small></td><td style="text-align:right;padding-top:8px;white-space:nowrap">' + (C.mag.sconto ? '<small class="muted"><s>' + eur(C.mag.un) + '</s></small><br>' : '') + '<b>' + eur(C.mag.totale) + '</b></td></tr>'
      + (C.conf ? C.righe.map(function (a) { return '<tr><td style="font-size:1.1rem;padding-top:6px"><b>' + (o.chi === "piloti" ? "In tutto" : "Totale team") + (C.righe.length > 1 ? ' ' + a.l.nome : '') + ' + ' + MAG.nome + '</b></td><td style="text-align:right;font-size:1.1rem;padding-top:6px;white-space:nowrap"><b>' + eur(a.conMag) + '</b></td></tr>'; }).join("")
        : '<tr><td style="font-size:1.15rem;padding-top:6px"><b>' + (o.chi === "piloti" ? "In tutto, piloti + " : "Totale team con ") + MAG.nome + '</b></td><td style="text-align:right;font-size:1.15rem;padding-top:6px;white-space:nowrap"><b>' + eur(C.conMag) + '</b></td></tr>')
      + '</tbody></table>';
    /* riepilogo di tutte le opzioni, una accanto all'altra */
    var rie = P.opzioni.length > 1 ? '<h3 style="margin:16px 0 6px">Tutte le opzioni</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left">Opzione</th><th style="text-align:left">Durata</th><th style="text-align:right">Piloti</th><th style="text-align:right">Totale</th><th style="text-align:right">Al mese/pilota</th><th style="text-align:right">Magazzino</th><th style="text-align:right">Totale con magazzino</th></tr></thead><tbody>'
      + P.opzioni.map(function (x, i) { var c = calcola(x), st = i === CUR ? ' style="font-weight:600"' : '', nm = LETTERE[i] + ' · ' + nomeAuto(x) + '<br><small class="muted">' + (x.chi === "piloti" ? "pagano i piloti" : "paga il team") + '</small>';
        var mg = '<td style="text-align:right;white-space:nowrap">' + (c.mag ? eur(c.mag.totale) : '–') + '</td>', tc = function (v) { return '<td style="text-align:right;white-space:nowrap"><b>' + (c.mag ? eur(v) : '–') + '</b></td>'; };
        if (c.conf) return c.righe.map(function (a, j) { return '<tr' + st + '><td>' + (j ? '' : nm) + '</td><td>' + durNome(x.mesi) + ' · ' + a.l.nome + '</td><td style="text-align:right">' + c.piloti + '</td><td style="text-align:right;white-space:nowrap">' + eur(a.totale) + '</td><td style="text-align:right;white-space:nowrap">' + eur(a.alMese) + '</td>' + (j ? '<td></td>' : mg) + tc(a.conMag) + '</tr>'; }).join("");
        return '<tr' + st + '><td>' + nm + '</td><td>' + durNome(x.mesi) + '</td><td style="text-align:right">' + c.piloti + '</td><td style="text-align:right;white-space:nowrap">' + eur(c.totale) + '</td><td style="text-align:right;white-space:nowrap">' + eur(c.alMese) + '</td>' + mg + tc(c.conMag) + '</tr>'; }).join("")
      + '</tbody></table></div>' : '';
    var vuoto = !P.opzioni.some(function (x) { return calcola(x).righe.length; }); /* il magazzino si aggiunge ai piloti, da solo non fa un preventivo */
    var msg = vuoto ? "" : messaggio(), tel = String(P.telefono || "").replace(/\D/g, "");
    m.innerHTML = '<style>.pvx .chip{display:flex;flex-wrap:wrap;gap:6px}.pvx .chip button{padding:7px 12px;border:1px solid var(--linea,#2C3237);border-radius:10px;background:var(--card,transparent);color:inherit;font:inherit;cursor:pointer}.pvx .chip button[aria-pressed=true]{border-color:#E31B23;background:#E31B23;color:#fff;font-weight:600}</style><div class="pvx"><h1>Preventivo team</h1><p class="sub">Prepara una o più opzioni (per esempio annuale e semestrale, oppure paga il team e pagano i piloti), salvale e mandale su WhatsApp. I prezzi partono dal listino dei piloti della pagina Prezzi.</p>'
      + '<details class="card" style="padding:10px 14px;margin-bottom:14px"' + (LISTA && LISTA.length && !P.id && !MODIF ? ' open' : '') + '><summary style="cursor:pointer"><b>Preventivi salvati</b>' + (LISTA && LISTA.length ? ' (' + LISTA.length + ')' : '') + '</summary>' + listaHtml() + '</details>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;align-items:start">'
      + '<div class="card" style="padding:14px;min-width:0">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">' + (P.id ? 'Preventivo n. ' + P.id : 'Nuovo preventivo') + '</h3>'
      + (P.id ? '<select id="pvStato" style="font-size:.9rem;padding:4px">' + Object.keys(STATI).map(function (k) { return '<option value="' + k + '"' + (P.stato === k ? ' selected' : '') + '>' + STATI[k] + '</option>'; }).join("") + '</select>' : '') + '</div>'
      + '<label style="display:block;margin-top:10px">Team <input id="pvTeamN" maxlength="60" value="' + esc(P.team) + '" placeholder="es. Ruffino Racing" style="width:100%;font-size:1rem;padding:6px"></label>'
      + '<label style="display:block;margin-top:8px">Nome di chi riceve <input id="pvDest" maxlength="60" value="' + esc(P.destinatario) + '" placeholder="es. Graziano" style="width:100%;font-size:1rem;padding:6px"></label>'
      + '<label style="display:block;margin-top:8px">Telefono WhatsApp <input id="pvTel" type="tel" inputmode="tel" maxlength="20" value="' + esc(P.telefono) + '" placeholder="es. 333 1234567" style="width:100%;font-size:1rem;padding:6px"></label>'
      + '<h3 style="margin:16px 0 6px">Opzioni</h3><div class="chip">' + tabs + '</div>'
      + '<h3 style="margin:14px 0 6px">Chi paga</h3><div class="chip"><button type="button" data-pc="team" aria-pressed="' + (o.chi === "team") + '">Il team</button><button type="button" data-pc="piloti" aria-pressed="' + (o.chi === "piloti") + '">I piloti</button></div>'
      + '<p class="muted" style="font-size:.85rem;margin:6px 0 0">' + (o.chi === "team" ? "Paga il team per i suoi piloti: la riduzione la decidi tu." : "Ogni pilota paga da solo. Se decidi uno sconto, lo ha con il codice del team finché resta abbonato.") + '</p>'
      + '<h3 style="margin:14px 0 6px">Durata</h3><div class="chip">' + dIn + '</div>'
      + '<h3 style="margin:14px 0 6px">Piloti</h3>' + mIn + (conf ? cIn : nIn)
      + (o.chi === "team" ? '<label style="display:block;margin-top:12px">Riduzione per il team (%) <input type="number" min="0" max="90" id="pvSc" value="' + esc(o.sconto) + '" style="width:80px;font-size:1rem;padding:6px"></label>' : '<label style="display:block;margin-top:12px">Sconto del codice del team (%) <input type="number" min="0" max="90" id="pvScPil" value="' + esc(o.scPil) + '" style="width:80px;font-size:1rem;padding:6px"></label>')
      + '<h3 style="margin:14px 0 6px">' + MAG.nome + '</h3><div class="chip"><button type="button" data-pmag="1" aria-pressed="' + !!o.mag + '">Aggiungi il ' + MAG.nome + '</button></div>'
      + '<p class="muted" style="font-size:.85rem;margin:6px 0 0">Il magazzino di tutto il team, lo paga sempre il team: ' + eur(MAG.m) + ' al mese, ' + eur(r2(MAG.m * PAGATI[o.mesi])) + ' ' + per(o.mesi) + ' a listino.</p>'
      + (o.mag ? '<label style="display:block;margin-top:8px">Sconto sul ' + MAG.nome + ' (%) <input type="number" min="0" max="90" id="pvScMag" value="' + esc(o.scMag == null ? MAG.sconto : o.scMag) + '" style="width:80px;font-size:1rem;padding:6px"></label>' : '')
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' + (P.opzioni.length < LETTERE.length ? '<button type="button" class="btn g" id="pvDup">Duplica questa opzione</button>' : '')
      + (P.opzioni.length > 1 ? '<button type="button" class="btn g" id="pvTogli">Togli opzione ' + LETTERE[CUR] + '</button>' : '') + '</div>'
      + '<label style="display:block;margin-top:14px">Nota da aggiungere al messaggio (facoltativa) <textarea id="pvNote" rows="2" maxlength="400" style="width:100%;font:inherit;padding:6px">' + esc(P.note) + '</textarea></label>'
      + '</div>'
      + '<div class="card" style="padding:14px;min-width:0"><h3 style="margin:0">Prezzo · ' + esc(nomeOpz(CUR)) + '</h3>' + tab + rie
      + (msg ? '<h3 style="margin:16px 0 6px">Messaggio</h3><textarea id="pvMsg" rows="14" readonly style="width:100%;font:inherit;padding:8px">' + esc(msg) + '</textarea>' : '')
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">'
      + '<button type="button" class="btn p" id="pvSalva">' + (P.id ? 'Salva modifiche' : 'Salva preventivo') + '</button>'
      + (msg ? '<button type="button" class="btn p" id="pvPdfWa">PDF su WhatsApp</button><button type="button" class="btn" id="pvPdf">Scarica PDF</button>' : '')
      + (msg ? '<button type="button" class="btn g" id="pvCopia">Copia testo</button>' : '')
      + (msg && tel.length >= 8 ? '<a class="btn g" id="pvWa" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(wa(P.telefono, msg)) + '">Solo testo su WhatsApp</a>' : '')
      + '<button type="button" class="btn g" id="pvNuovo">Nuovo</button>'
      + (P.id ? '<button type="button" class="btn g" id="pvElimina">Elimina</button>' : '')
      + '<span id="pvOk" class="muted">' + esc(AVVISO) + (MODIF && P.id ? (AVVISO ? ' · ' : '') + 'modifiche non salvate' : '') + '</span></div>'
      + '<p class="muted" style="font-size:.85rem;margin:10px 0 0">«PDF su WhatsApp»: dal telefono si apre la condivisione, scegli WhatsApp e il contatto; dal computer il PDF si scarica e si apre WhatsApp con un messaggio breve, il file lo alleghi tu. Il preventivo viene salvato e segnato come inviato. Il link per pagare lo prepariamo a parte su Stripe con il totale dell\'opzione scelta.</p>'
      + '</div></div></div>';
    collega(m);
  }

  function cambia(m, campo) { MODIF = true; AVVISO = ""; ridisegna(m, campo); }
  function collega(m) {
    var o = P.opzioni[CUR];
    [].forEach.call(m.querySelectorAll("[data-pn]"), function (i) { i.oninput = function () { o.n[i.dataset.pn] = Math.max(0, Math.min(99, parseInt(i.value, 10) || 0)); cambia(m, '[data-pn="' + i.dataset.pn + '"]'); }; });
    [].forEach.call(m.querySelectorAll("[data-pd]"), function (b) { b.onclick = function () { o.mesi = +b.dataset.pd; cambia(m); }; });
    [].forEach.call(m.querySelectorAll("[data-pc]"), function (b) { b.onclick = function () { o.chi = b.dataset.pc; cambia(m); }; });
    [].forEach.call(m.querySelectorAll("[data-pm]"), function (b) { b.onclick = function () { o.modo = b.dataset.pm; cambia(m); }; });
    [].forEach.call(m.querySelectorAll("[data-pl]"), function (b) { b.onclick = function () { o.liv = o.liv || {}; o.liv[b.dataset.pl] = !o.liv[b.dataset.pl]; cambia(m); }; });
    var npI = $("#pvNp", m); if (npI) npI.oninput = function () { o.np = Math.max(0, Math.min(99, parseInt(npI.value, 10) || 0)); cambia(m, "#pvNp"); };
    var due = function (b, txt, fn) { b.onclick = function () { if (b.dataset.conf !== "1") { b.dataset.conf = "1"; b.textContent = txt; return; } b.disabled = true; fn(); }; };
    [].forEach.call(m.querySelectorAll("[data-del]"), function (b) { due(b, "Sicuro? Elimina", function () { elimina(m, +b.dataset.del); }); });
    var elB = $("#pvElimina", m); if (elB) due(elB, "Sicuro? Elimina il n. " + P.id, function () { elimina(m, P.id); });
    [].forEach.call(m.querySelectorAll("[data-po]"), function (b) { b.onclick = function () { CUR = +b.dataset.po; disegna(m); }; });
    [].forEach.call(m.querySelectorAll("[data-pnew]"), function (b) { b.onclick = function () { P.opzioni.push(nuovaOpz()); CUR = P.opzioni.length - 1; cambia(m); }; });
    [].forEach.call(m.querySelectorAll("[data-apri]"), function (b) { b.onclick = function () {
      if (MODIF && !window.KPV_FORZA && b.dataset.conf !== "1") { b.dataset.conf = "1"; b.textContent = "Perdi le modifiche: apri"; return; }
      var x = (LISTA || []).filter(function (y) { return String(y.id) === b.dataset.apri; })[0]; if (x) apri(m, x); }; });
    var f = function (id, k, obj) { var el = $("#" + id, m); if (el) el.oninput = function () { (obj || P)[k] = el.value; cambia(m, "#" + id); }; };
    f("pvTeamN", "team"); f("pvDest", "destinatario"); f("pvTel", "telefono"); f("pvNote", "note"); f("pvSc", "sconto", o); f("pvScPil", "scPil", o); f("pvScMag", "scMag", o);
    [].forEach.call(m.querySelectorAll("[data-pmag]"), function (b) { b.onclick = function () { o.mag = !o.mag; if (o.scMag == null) o.scMag = MAG.sconto; cambia(m); }; });
    var st = $("#pvStato", m); if (st) st.onchange = function () { P.stato = st.value; salva(m); };
    var du = $("#pvDup", m); if (du) du.onclick = function () { var c = nuovaOpz(o); c.titolo = ""; P.opzioni.splice(CUR + 1, 0, c); CUR++; cambia(m); };
    var tg = $("#pvTogli", m); if (tg) tg.onclick = function () {
      if (tg.dataset.conf !== "1") { tg.dataset.conf = "1"; tg.textContent = "Sicuro? Togli " + LETTERE[CUR]; return; }
      P.opzioni.splice(CUR, 1); CUR = Math.max(0, CUR - 1); cambia(m); };
    var nu = $("#pvNuovo", m); if (nu) nu.onclick = function () {
      if (MODIF && nu.dataset.conf !== "1") { nu.dataset.conf = "1"; nu.textContent = "Perdi le modifiche: nuovo"; return; }
      P = nuovo(); CUR = 0; MODIF = false; AVVISO = ""; disegna(m); };
    var sv = $("#pvSalva", m); if (sv) sv.onclick = function () { sv.disabled = true; salva(m); };
    var cp = $("#pvCopia", m); if (cp) cp.onclick = function () {
      var ta = $("#pvMsg", m), ok = $("#pvOk", m);
      try { navigator.clipboard.writeText(ta.value).then(function () { ok.textContent = "Copiato"; }, function () { ta.select(); ok.textContent = "Selezionato: copia con il tasto del telefono"; }); }
      catch (e) { ta.select(); ok.textContent = "Selezionato: copia con il tasto del telefono"; }
    };
    var pw = $("#pvPdfWa", m); if (pw) pw.onclick = function () { pw.disabled = true; pw.textContent = "Preparo il PDF…"; pdfWhatsApp(m).then(function () { pw.disabled = false; pw.textContent = "PDF su WhatsApp"; }); };
    var pd = $("#pvPdf", m); if (pd) pd.onclick = function () { pd.disabled = true; scaricaPdf(m).then(function () { pd.disabled = false; }); };
    /* il link si apre subito (WhatsApp), intanto salvo e segno «inviato» */
    var w = $("#pvWa", m); if (w) w.onclick = function () { salva(m, { stato: P.stato === "bozza" ? "inviato" : P.stato, inviato_il: new Date().toISOString() }); };
  }
  /* ridisegno tutto ma rimetto il cursore nel campo che stavi scrivendo */
  function ridisegna(m, sel) {
    disegna(m);
    var el = sel ? $(sel, m) : null;
    if (el) { el.focus(); try { var v = el.value; el.value = ""; el.value = v; } catch (e) {} }
  }

  /* ---------- PDF con il marchio (jsPDF, caricato solo quando serve) ---------- */
  var JSP = null, LOGO = null;
  function libreria() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (JSP) return JSP;
    JSP = new Promise(function (ok, ko) { var sc = document.createElement("script"); sc.src = "comuni/vendor/jspdf.umd.min.js"; sc.onload = function () { ok(window.jspdf.jsPDF); }; sc.onerror = function () { JSP = null; ko(new Error("libreria PDF non caricata")); }; document.head.appendChild(sc); });
    return JSP;
  }
  /* logo ufficiale (scritta bianca) in PNG per il PDF */
  function logo() {
    if (LOGO) return LOGO;
    LOGO = fetch("logo-kartlab.svg").then(function (r) { return r.text(); }).then(function (svg) {
      return new Promise(function (ok) { var im = new Image(); im.onload = function () { var c = document.createElement("canvas"); c.width = 2200; c.height = 248; c.getContext("2d").drawImage(im, 0, 0, 2200, 248); ok(c.toDataURL("image/png")); }; im.onerror = function () { ok(null); };
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
    }).catch(function () { return null; });
    return LOGO;
  }
  function nomeFile() { return "KartLab-Pro-proposta" + (P.team ? "-" + P.team.trim().replace(/[^\wÀ-ÿ]+/g, "-").replace(/^-|-$/g, "") : "") + ".pdf"; }
  function testoBreve() {
    var nome = (P.destinatario || "").trim().split(/\s+/)[0] || "";
    return "Ciao" + (nome ? " " + nome : "") + ", ti mando la proposta di KartLab Pro" + (P.team ? " per " + P.team.trim() : "") + ". Dentro trovi le opzioni con i prezzi e cosa comprende ogni livello. Se hai domande scrivimi pure.\n\nKartLab Pro. L'ingegnere a portata di mano.";
  }
  function creaPdf() {
    return Promise.all([libreria(), logo(), window.KFONTPDF ? window.KFONTPDF.carica() : null]).then(function (v) {
      var J = v[0], img = v[1], d = new J({ unit: "mm", format: "a4" }), W = 210, H = 297, X = 16, R = W - 16, y = 0;
      var NERO = [11, 13, 16], ROSSO = [227, 27, 35], GRIGIO = [110, 116, 122], CHIARO = [242, 242, 240], LINEA = [222, 222, 218];
      var col = function (c) { d.setTextColor(c[0], c[1], c[2]); }, fill = function (c) { d.setFillColor(c[0], c[1], c[2]); }, draw = function (c) { d.setDrawColor(c[0], c[1], c[2]); };
      if (v[2]) v[2](d);
      var f = function (st, sz) { d.setFont("helvetica", st); d.setFontSize(sz); };
      var testa = function (prima) {
        fill(NERO); d.rect(0, 0, W, prima ? 34 : 16, "F"); fill(ROSSO); d.rect(0, prima ? 34 : 16, W, 1.2, "F");
        if (img) d.addImage(img, "PNG", X, prima ? 12.5 : 4.5, prima ? 70 : 52, prima ? 7.9 : 5.9);
        f("normal", 8.5); col([200, 204, 208]); d.text(prima ? "PROPOSTA PER IL TEAM" : "PROPOSTA PER IL TEAM · SEGUE", R, prima ? 16 : 9.5, { align: "right" });
        if (prima) { f("bold", 9); col([255, 255, 255]); d.text(new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }), R, 21.5, { align: "right" }); }
        y = prima ? 50 : 28;
      };
      var piede = function () {
        draw(LINEA); d.setLineWidth(0.3); d.line(X, H - 16, R, H - 16);
        f("bold", 8.5); col(NERO); d.text("KartLab Pro. L'ingegnere a portata di mano.", X, H - 10.5);
        f("normal", 8.5); col(GRIGIO); d.text("kartlabpro.com  ·  352 204 1143  ·  info@kartlabpro.com", R, H - 10.5, { align: "right" });
      };
      var spazio = function (h) { if (y + h > H - 22) { piede(); d.addPage(); testa(false); } };
      testa(true);
      f("bold", 21); col(NERO); d.text(P.team && P.team.trim() ? "Proposta per " + P.team.trim() : "Proposta per il team", X, y); y += 7;
      f("normal", 10); col(GRIGIO);
      d.text([P.destinatario && P.destinatario.trim() ? "Per " + P.destinatario.trim() : "", P.id ? "Preventivo n. " + P.id : ""].filter(Boolean).join("  ·  ") || "KartLab Pro, l'app per chi corre in kart", X, y); y += 10;
      var durate = {};
      P.opzioni.forEach(function (o, i) {
        var C = calcola(o); if (!C.righe.length) return; durate[o.mesi] = 1;
        var righe = (C.conf ? C.righe.length : C.righe.length + 1) + (C.mag ? 2 + (C.conf ? C.righe.length : 0) : 0);
        spazio(26 + righe * 11);
        fill(CHIARO); d.rect(X, y, R - X, 10, "F"); fill(ROSSO); d.rect(X, y, 1.4, 10, "F");
        f("bold", 10.5); col(NERO);
        var tit = (P.opzioni.length > 1 ? "OPZIONE " + LETTERE[i] + " · " : "") + durNome(o.mesi).toUpperCase() + " · " + (o.chi === "piloti" ? "PAGA OGNI PILOTA" : "PAGA IL TEAM") + " · " + C.piloti + (C.piloti === 1 ? " PILOTA" : " PILOTI");
        d.text(tit, X + 5, y + 6.6); y += 15;
        if (o.chi === "piloti") { f("normal", 9.5); col(GRIGIO); d.text("Ogni pilota si abbona da solo con il codice del team e paga meno finché resta abbonato.", X, y); y += 7; }
        /* intestazione tabella */
        var c1 = X + 2, c2 = X + 78, c3 = X + 128, c4 = R - 2;
        f("bold", 8); col(GRIGIO);
        d.text("LIVELLO", c1, y); d.text("A PILOTA, " + per(o.mesi).toUpperCase(), c2, y, { align: "right" }); d.text(C.conf ? "TOTALE " + C.piloti + " PILOTI" : "TOTALE", c3, y, { align: "right" }); d.text("AL MESE A PILOTA", c4, y, { align: "right" });
        y += 2.5; draw(LINEA); d.setLineWidth(0.3); d.line(X, y, R, y); y += 6.5;
        var barrato = function (t, xr, yy) { f("normal", 8); col(GRIGIO); d.text(t, xr, yy, { align: "right" }); var w = d.getTextWidth(t); draw(GRIGIO); d.setLineWidth(0.25); d.line(xr - w, yy - 1, xr, yy - 1); };
        if (C.conf) C.righe.forEach(function (a) {
          f("bold", 12); col(NERO); d.text(a.l.nome, c1, y);
          f("bold", 11); d.text(eur(a.unSc), c2, y, { align: "right" }); d.text(eur(a.totale), c3, y, { align: "right" });
          f("normal", 11); d.text(eur(a.alMese), c4, y, { align: "right" });
          if (C.sconto) { barrato(eur(a.un), c2, y + 4.2); barrato(eur(a.listino), c3, y + 4.2); }
          y += C.sconto ? 7.5 : 4; draw(LINEA); d.setLineWidth(0.2); d.line(X, y, R, y); y += 6;
        });
        else {
          C.righe.forEach(function (r) {
            var unSc = r2(r.un * (1 - C.sconto / 100)), tot = r2(r.tot * (1 - C.sconto / 100));
            f("bold", 11.5); col(NERO); d.text(r.n + " × " + r.l.nome, c1, y);
            f("normal", 11); d.text(eur(unSc), c2, y, { align: "right" }); d.text(eur(tot), c3, y, { align: "right" }); d.text(eur(unSc / o.mesi), c4, y, { align: "right" });
            if (C.sconto) { barrato(eur(r.un), c2, y + 4.2); barrato(eur(r.tot), c3, y + 4.2); }
            y += C.sconto ? 7.5 : 4; draw(LINEA); d.setLineWidth(0.2); d.line(X, y, R, y); y += 6;
          });
          f("bold", 12); col(NERO); d.text(o.chi === "piloti" ? "Totale dei piloti" : "Totale team", c1, y); d.text(eur(C.totale), c3, y, { align: "right" }); f("normal", 11); d.text(eur(C.alMese), c4, y, { align: "right" }); y += 7;
        }
        if (C.mag) {
          if (!C.conf) { draw(LINEA); d.setLineWidth(0.2); d.line(X, y - 2, R, y - 2); y += 5; }
          f("bold", 11.5); col(NERO); d.text(MAG.nome, c1, y); f("normal", 8); col(GRIGIO); d.text("magazzino del team, lo paga il team", c1, y + 4.2); col(NERO);
          f("bold", 11); d.text(eur(C.mag.totale), c2, y, { align: "right" }); d.text(eur(C.mag.totale), c3, y, { align: "right" });
          f("normal", 11); d.text(eur(C.mag.alMese) + " al mese", c4, y, { align: "right" });
          if (C.mag.sconto) { barrato(eur(C.mag.un), c2, y + 4.2); barrato(eur(C.mag.un), c3, y + 4.2); }
          y += 7.5; draw(LINEA); d.setLineWidth(0.2); d.line(X, y, R, y); y += 6;
          f("bold", 12); col(NERO);
          if (C.conf) C.righe.forEach(function (a) { d.text((o.chi === "piloti" ? "In tutto" : "Totale team") + (C.righe.length > 1 ? " " + a.l.nome : "") + " + " + MAG.nome, c1, y); d.text(eur(a.conMag), c3, y, { align: "right" }); y += 6.5; });
          else { d.text((o.chi === "piloti" ? "In tutto, piloti + " : "Totale team con ") + MAG.nome, c1, y); d.text(eur(C.conMag), c3, y, { align: "right" }); y += 6.5; }
          y += 1;
        }
        f("normal", 8.5); col(GRIGIO);
        d.text((C.conf && C.righe.length > 1 ? "Il livello è lo stesso per tutti i piloti: scegliete quale.  " : "") + (C.sconto ? (o.chi === "piloti" ? "Con il codice del team: " : "Prezzo riservato al team: ") + C.sconto + "% in meno sul listino." : "") + (C.mag && C.mag.sconto ? "  " + MAG.nome + ": " + C.mag.sconto + "% in meno." : ""), X, y); y += 10;
      });
      /* cosa comprende ogni livello */
      var usati = LIV.filter(function (l) { return P.opzioni.some(function (o) { return calcola(o).righe.some(function (r) { return r.l.id === l.id; }); }); });
      if (usati.length) {
        var n = usati.length, gap = 5, w = (R - X - gap * (n - 1)) / n, punti = usati.map(function (l) {
          return FUNZ[l.id].replace(/^tutto il (Base|Racing), più /, "tutto il $1; ").split(/;\s*/).reduce(function (acc, t) { return acc.concat(d.splitTextToSize("· " + t.charAt(0).toUpperCase() + t.slice(1), w - 8)); }, []);
        }), hmax = Math.max.apply(null, punti.map(function (p) { return p.length; })) * 4.3 + 16;
        spazio(hmax + 14);
        f("bold", 13); col(NERO); d.text("Cosa comprende ogni livello", X, y); y += 5;
        usati.forEach(function (l, k) {
          var x0 = X + k * (w + gap); fill(CHIARO); d.rect(x0, y, w, hmax, "F"); fill(ROSSO); d.rect(x0, y, w, 1.2, "F");
          f("bold", 12); col(NERO); d.text(l.nome, x0 + 4, y + 8);
          f("normal", 8.8); col([52, 56, 60]); d.text(punti[k], x0 + 4, y + 14, { lineHeightFactor: 1.35 });
        });
        y += hmax + 7;
        spazio(16);
        f("normal", 9.5); col(NERO);
        var tp = d.splitTextToSize("Pannello del team: con almeno 3 piloti abbonati il team manager vede la telemetria di ogni pilota, confronta i giri tra i piloti e gestisce il magazzino gomme del team.", R - X);
        d.text(tp, X, y, { lineHeightFactor: 1.35 }); y += tp.length * 5 + 4;
      }
      if (P.opzioni.some(function (o) { return o.mag && calcola(o).righe.length; })) {
        var tm = d.splitTextToSize(MAG.nome + ": " + MAG.d + ".", R - X); spazio(tm.length * 5 + 6);
        f("normal", 9.5); col(NERO); d.text(tm, X, y, { lineHeightFactor: 1.35 }); y += tm.length * 5 + 4;
      }
      var nd = ["Prezzi IVA inclusa"]; if (durate[12]) nd.push("l'annuale è di 12 mesi e ne paghi 10"); if (durate[6]) nd.push("il semestrale è di 6 mesi e ne paghi 5");
      var fine = d.splitTextToSize(nd.join("; ") + "." + (P.note && P.note.trim() ? " " + P.note.trim() : ""), R - X);
      spazio(fine.length * 5 + 22);
      f("normal", 9.5); col(GRIGIO); d.text(fine, X, y, { lineHeightFactor: 1.35 }); y += fine.length * 5 + 6;
      fill(NERO); d.rect(X, y, R - X, 14, "F");
      f("bold", 10.5); col([255, 255, 255]); d.text("Come si parte", X + 5, y + 6);
      f("normal", 9.5); d.text("Diteci quale opzione preferite: vi mandiamo il link per pagare con carta e attiviamo il team.", X + 5, y + 10.8);
      piede();
      return d;
    });
  }
  function scaricaPdf(m) {
    return creaPdf().then(function (d) { d.save(nomeFile()); return true; }).catch(function (e) { AVVISO = "PDF non creato: " + e.message; disegna(m); return false; });
  }
  /* telefono: condivisione del file (si sceglie WhatsApp). Computer: scarica il PDF e apre WhatsApp con il testo breve, il file lo alleghi tu. */
  function pdfWhatsApp(m) {
    return creaPdf().then(function (d) {
      var blob = d.output("blob"), file = null;
      try { file = new File([blob], nomeFile(), { type: "application/pdf" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], text: testoBreve() }).then(function () {
          salva(m, { stato: P.stato === "bozza" ? "inviato" : P.stato, inviato_il: new Date().toISOString() });
        }, function () {});
      }
      d.save(nomeFile());
      AVVISO = "PDF scaricato: allegalo nella chat di WhatsApp che si apre";
      var tel = String(P.telefono || "").replace(/\D/g, "");
      if (tel.length >= 8) { var a = document.createElement("a"); a.href = wa(P.telefono, testoBreve()); a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
      salva(m, { stato: P.stato === "bozza" ? "inviato" : P.stato, inviato_il: new Date().toISOString() });
    }).catch(function (e) { AVVISO = "PDF non creato: " + e.message; disegna(m); });
  }
  window.KPV_PDF = function () { return creaPdf().then(function (d) { return d.output("datauristring"); }); }; /* per le prove */
  window.preventivoBox = function (m) { disegna(m); carica(m); };
})();
