/* KTR v1 · riferimento comune di un tracciato per KeiBox Lite, KeiBox Rental e KeiBox hardware (approvato da Salvo il 25/11/2026 come base).
   Convenzioni (verificate prima di renderlo definitivo):
   - coordinate WGS84 in gradi decimali, sempre come oggetto {lat, lon} (mai coppie [x,y]: GeoJSON usa [lon,lat], Leaflet [lat,lon]),
     arrotondate a 7 decimali (~1 cm);
   - lunghezze in metri; tempi non presenti (il file descrive solo la pista);
   - direzione = rotta di marcia in gradi da nord in senso orario [0, 360); un passaggio vale se il kart attraversa la linea A→B
     andando nella stessa direzione (prodotto scalare positivo);
   - A è l'estremo dal lato della larghezza w1 del Box, B dal lato di w2 (3 m oltre il bordo): il verso lo dà dir_gradi, non l'ordine A/B;
   - "v" è la versione del FORMATO (cambia solo per modifiche incompatibili); "versione_tracciato" è la versione approvata della pista;
   - campi sconosciuti si ignorano (compatibilità futura); campi obbligatori mancanti = file non valido.
   Il traguardo è quello della colonna tracciati.traguardo quando c'è (messo nel Box, coppie [lat, lon] convertite in {lat, lon}),
   altrimenti la perpendicolare al punto 0 del tracciato. La geometria viene da tracciati.dati: centro ogni metro in decimetri rispetto a lat0/lon0 (x verso est, y verso nord), larghezze w1/w2 in dm. */
(function (root) {
  "use strict";
  var KY = 110574, MARGINE = 3; // metri oltre il bordo, per non perdere passaggi larghi
  function kx(lat) { return 111320 * Math.cos(lat * Math.PI / 180); }
  function r7(x) { return Math.round(x * 1e7) / 1e7; }
  function ll(J, x, y) { return { lat: r7(J.lat0 + y / KY), lon: r7(J.lon0 + x / kx(J.lat0)) }; }
  /* linea perpendicolare alla pista nel punto i del centro */
  function linea(J, i) {
    var n = J.c.length, a = J.c[(i - 2 + n) % n], b = J.c[(i + 2) % n], c = J.c[i];
    var tx = (b[0] - a[0]) / 10, ty = (b[1] - a[1]) / 10, l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    var nx = -ty, ny = tx, cx = c[0] / 10, cy = c[1] / 10, w1 = J.w1[i] / 10 + MARGINE, w2 = J.w2[i] / 10 + MARGINE;
    var dir = (Math.atan2(tx, ty) * 180 / Math.PI + 360) % 360;
    return { a: ll(J, cx - nx * w1, cy - ny * w1), b: ll(J, cx + nx * w2, cy + ny * w2), dir_gradi: Math.round(dir * 10) / 10 };
  }
  function senso(J) { var s = 0, n = J.c.length; for (var i = 0; i < n; i++) { var p = J.c[i], q = J.c[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; } return s < 0 ? "orario" : "antiorario"; }
  /* settori: quelli salvati nel tracciato (dati.settori_m, metri dal traguardo), altrimenti 3 automatici a 1/3 e 2/3 */
  function tagli(J) {
    var L = J.c.length, S = Array.isArray(J.settori_m) && J.settori_m.length ? J.settori_m : [L / 3, 2 * L / 3];
    return { origine: Array.isArray(J.settori_m) && J.settori_m.length ? "box" : "automatici (terzi del giro)", m: S.map(function (m) { return Math.round(m) % L; }) };
  }
  function esporta(riga, pista) {
    var J = riga.dati; if (!J || !J.c || J.c.length < 50) throw new Error("tracciato mancante");
    if (riga.stato !== "approvato") throw new Error("si esporta solo un tracciato approvato");
    var T = tagli(J), tg = riga.traguardo && Array.isArray(riga.traguardo.a) && Array.isArray(riga.traguardo.b) && isFinite(riga.traguardo.dir_gradi) ? riga.traguardo : null; /* colonna tracciati.traguardo (ADM-02): [lat, lon] */
    return {
      formato: "keipro-tracciato", v: 1, sistema: "WGS84", unita: { lunghezze: "m", angoli: "gradi da nord, senso orario" },
      id: riga.pista_id, impianto: (pista && pista.impianto) || riga.pista_id, configurazione: (pista && pista.configurazione) || "predefinita",
      nome: (pista && pista.nome) || riga.pista_id, senso: senso(J), lunghezza_m: Math.round(J.L || J.c.length),
      traguardo: tg ? { a: { lat: r7(tg.a[0]), lon: r7(tg.a[1]) }, b: { lat: r7(tg.b[0]), lon: r7(tg.b[1]) }, dir_gradi: Math.round(+tg.dir_gradi * 10) / 10 } : linea(J, 0),
      traguardo_origine: tg ? "Box" + (tg.da_verificare ? ", da verificare in pista" : "") : "inizio del tracciato disegnato",
      settori: T.m.map(function (m, i) { var x = linea(J, m); return { n: i + 1, da_traguardo_m: m, a: x.a, b: x.b, dir_gradi: x.dir_gradi }; }), settori_origine: T.origine,
      versione_tracciato: (pista && pista.versione_tracciato) || 1, approvazione: "grafica", validazione_gps: (pista && pista.validazione_gps) || "non indicata",
      generato: new Date().toISOString()
    };
  }
  function punto(p) { return p && typeof p === "object" && isFinite(p.lat) && isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180; }
  function metri(p, q) { var y = (q.lat - p.lat) * KY, x = (q.lon - p.lon) * kx((p.lat + q.lat) / 2); return Math.hypot(x, y); }
  function lineaOk(o, dove, E) {
    if (!o || !punto(o.a) || !punto(o.b)) return E.push(dove + ": estremi A e B {lat, lon} obbligatori");
    var d = metri(o.a, o.b); if (d < 3 || d > 60) E.push(dove + ": linea lunga " + d.toFixed(1) + " m (ammessi 3–60 m)");
    if (!(o.dir_gradi >= 0 && o.dir_gradi < 360)) E.push(dove + ": dir_gradi fuori da [0, 360)");
  }
  /* controlla un file KTR: ritorna l'elenco degli errori (vuoto = valido) */
  function valida(K) {
    var E = [];
    if (!K || K.formato !== "keipro-tracciato") return ["formato non riconosciuto"];
    if (K.v !== 1) return ["versione del formato non supportata: " + K.v];
    if (K.sistema !== "WGS84") E.push("sistema di coordinate diverso da WGS84");
    if (typeof K.id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(K.id)) E.push("id non valido");
    if (K.senso !== "orario" && K.senso !== "antiorario") E.push("senso: «orario» o «antiorario»");
    if (!(K.lunghezza_m >= 100 && K.lunghezza_m <= 6000)) E.push("lunghezza_m fuori misura (100–6000 m)");
    if (!(Number.isInteger(K.versione_tracciato) && K.versione_tracciato >= 1)) E.push("versione_tracciato intera ≥ 1");
    lineaOk(K.traguardo, "traguardo", E);
    if (!Array.isArray(K.settori)) E.push("settori: elenco obbligatorio (anche vuoto)");
    else K.settori.forEach(function (s, i) { lineaOk(s, "settore " + (i + 1), E); if (!(s.da_traguardo_m > 0 && s.da_traguardo_m < K.lunghezza_m)) E.push("settore " + (i + 1) + ": distanza dal traguardo fuori dal giro"); });
    if (Array.isArray(K.settori)) for (var i = 1; i < K.settori.length; i++) if (!(K.settori[i].da_traguardo_m > K.settori[i - 1].da_traguardo_m)) E.push("settori non in ordine di marcia");
    return E;
  }
  /* il kart che va da p a q attraversa la linea nel verso giusto? ritorna la frazione [0,1] del passaggio, o null */
  function passaggio(lin, p, q) {
    var o = lin.a, X = function (r) { return [(r.lon - o.lon) * kx(o.lat), (r.lat - o.lat) * KY]; };
    var A = [0, 0], B = X(lin.b), P = X(p), Q = X(q), r = [Q[0] - P[0], Q[1] - P[1]], s = [B[0] - A[0], B[1] - A[1]];
    var den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null;
    var t = ((A[0] - P[0]) * s[1] - (A[1] - P[1]) * s[0]) / den, u = ((A[0] - P[0]) * r[1] - (A[1] - P[1]) * r[0]) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    var d = lin.dir_gradi * Math.PI / 180; return r[0] * Math.sin(d) + r[1] * Math.cos(d) > 0 ? t : null;
  }
  var API = { esporta: esporta, valida: valida, passaggio: passaggio, senso: senso };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.KTR = API;
})(typeof window !== "undefined" ? window : this);
