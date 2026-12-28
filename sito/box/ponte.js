// BOX-DASH-01 · ponte fra il Box di KartLab Pro e la Dashboard: un accesso solo.
// La Dashboard mette in window.KPBOX chi è entrato e come avere un token valido; qui il client Supabase del Box usa quello,
// al posto del suo accesso con email e password. Aperta da sola, questa pagina non mostra niente.
// La protezione vera resta nel database: tabelle e funzioni del Box rispondono solo agli amministratori di KartLab Pro.
(function () {
  'use strict';
  var K = null;
  try { K = window.parent !== window && window.parent.KPBOX || null; } catch (e) { K = null; }
  var crea = window.supabase && window.supabase.createClient;
  if (!K || !crea) {
    window.supabase = null;
    document.addEventListener('DOMContentLoaded', function () {
      var p = document.createElement('p'), a = document.createElement('a');
      p.className = 'ponte-fuori'; p.textContent = 'Il Box si apre dalla Dashboard. ';
      a.href = '../index.html#/admin/box-kartlab'; a.textContent = 'Apri la Dashboard'; a.target = '_top';
      p.append(a); document.getElementById('app').replaceChildren(p);
    });
    return;
  }
  var sessione = function () { return K.token().then(function (t) { return { data: { session: t ? { access_token: t, expires_at: Math.floor(Date.now() / 1000) + 3600, user: K.utente } : null }, error: null }; }); };
  var auth = {   // con accessToken supabase-js non ha un accesso suo: queste sono le sole voci che il Box usa
    getSession: sessione, refreshSession: sessione,
    getUser: function () { return Promise.resolve({ data: { user: K.utente }, error: null }); },
    signOut: function () { return Promise.resolve({ error: null }); },
    signInWithPassword: function () { return Promise.resolve({ data: {}, error: { message: 'Si entra dalla Dashboard.' } }); }
  };
  window.supabase = { createClient: function (url, chiave) {
    var c = crea(url, chiave, { accessToken: K.token });
    // queste funzioni accettano solo kartlabpro.com: dalla Dashboard ci si arriva da box-ponte, con lo stesso accesso
    var funzioni = { invoke: function (fn, opz) {
      if (['news-invia', 'social-pubblica', 'admin-email'].indexOf(fn) < 0) return c.functions.invoke(fn, opz);
      return c.functions.invoke('box-ponte', { headers: opz && opz.headers, body: { fn: fn, corpo: opz && opz.body || {} } });
    } };
    return new Proxy(c, { get: function (o, k) { if (k === 'auth') return auth; if (k === 'functions') return funzioni; var v = Reflect.get(o, k, o); return typeof v === 'function' ? v.bind(o) : v; } });
  } };
  // i font Inter nei PDF, come nel Box di kartlabpro.com
  window.KFONTPDF = { carica: function () {
    return Promise.all(['400', '700'].map(function (p) {
      return fetch('font-pdf/Inter-' + p + '.ttf').then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(function (b) {
        var u = new Uint8Array(b), s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); });
    })).then(function (f) { return function (doc) { ['normal', 'bold'].forEach(function (st, i) { doc.addFileToVFS('Inter-' + st + '.ttf', f[i]); doc.addFont('Inter-' + st + '.ttf', 'helvetica', st); }); }; }).catch(function () { return null; });
  } };
  // un link verso fuori non sostituisce mai il Box dentro la Dashboard
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="http"]:not([target])'); if (a) { a.target = '_blank'; a.rel = 'noopener'; } }, true);
  document.addEventListener('submit', function (e) { if (e.target.getAttribute('onsubmit')) e.preventDefault(); }, true);   // la CSP non esegue gli onsubmit scritti nella pagina
})();
