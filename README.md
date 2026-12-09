# dashboard.keipaddock.com

KeiPaddock · gestionale interno KeiPRO S.r.l.s. (non pubblico, `noindex`).

- Contenuto: lo stesso gestionale di keipaddock.com/admin (pacchetto da `keipro-srls/keipro-piattaforma`, ramo `keipaddock/pacchetto-0912`), più la sezione Messaggi → Sagome e roll-up.
- Pubblicazione: GitHub Pages via GitHub Actions (`.github/workflows/pubblica.yml`) a ogni push su `main`, cartella `sito/`.
- Dominio: record DNS su OVH `dashboard` CNAME `keipro-srls.github.io.`; in Settings → Pages: Source «GitHub Actions», Custom domain dashboard.keipaddock.com, Enforce HTTPS.
- Database e autenticazione: progetto Supabase `kueahvxirppyjhfpmxii` (come keipaddock.com); `js/config.js` riconosce dashboard.keipaddock.com come ambiente reale.
- Nessuna pubblicazione, modifica al DNS o all'autenticazione senza l'ok di Salvo.
