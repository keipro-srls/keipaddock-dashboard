# dashboard.keipaddock.com

KeiPaddock · gestionale interno KeiPRO S.r.l.s. (non pubblico, `noindex`).

- Contenuto: la Dashboard unica di KeiPRO (PADDOCK-DASHBOARD-01, 10/12/2026): Control Room e cinque blocchi.
  Pacchetto da `keipro-srls/keipro-piattaforma`, ramo `dashboard/menu-unico`, con `bash strumenti/pacchetto-dashboard.sh`;
  il commit di origine è scritto in testa a `sito/index.html`. Non si modifica qui: si cambia il sorgente e si rifà il pacchetto.
- Pubblicazione: GitHub Pages via GitHub Actions (`.github/workflows/pubblica.yml`) a ogni push su `main`, cartella `sito/`.
- Dominio: record DNS su OVH `dashboard` CNAME `keipro-srls.github.io.`; in Settings → Pages: Source «GitHub Actions», Custom domain dashboard.keipaddock.com, Enforce HTTPS.
- Database e autenticazione: progetto Supabase `kueahvxirppyjhfpmxii` (come keipaddock.com); `js/config.js` riconosce dashboard.keipaddock.com come ambiente reale.
- Nessuna pubblicazione, modifica al DNS o all'autenticazione senza l'ok di Salvo.
