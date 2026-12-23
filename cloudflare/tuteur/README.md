# Tuteur de coréen sur Cloudflare

Copie du tuteur claude.ai, utilisable depuis un ordinateur qui n'est pas connecté au compte Claude.

- `src/page.html` : la page de l'artifact claude.ai. Pour reprendre une nouvelle version du design, remplacer ce fichier.
- `src/shim.js.txt` : adaptateur ajouté à la page. Il remplace le connecteur Supabase, Claude et la voix fournis par claude.ai.
- `src/worker.js` : le Worker. Il vérifie la connexion Cloudflare Access, relaie les requêtes vers Supabase et appelle l'API Claude.

## Accès

L'adresse est protégée par Cloudflare Access (code reçu par e-mail). Le Worker revérifie le jeton Access et l'adresse e-mail, et refuse tout si `ACCESS_AUD`, `ACCESS_TEAM` ou `ALLOWED_EMAILS` manque. Ces variables sont réglées dans Cloudflare, pas ici, car le dépôt est public.

## Base

Le Worker appelle `public.korean_tutor_sql()` (migration `20261223003000_tutor_web_access.sql`) avec le secret `TUTOR_DB_SECRET`. La base n'en garde que l'empreinte SHA-256, dans `korean_tutor_web.access`. Pour le changer : nouveau secret dans le Worker, nouvelle empreinte dans cette table.

## Claude

Sans le secret `ANTHROPIC_API_KEY`, le parcours, l'historique et la reprise des séries créées dans claude.ai fonctionnent, mais pas le chat ni la création de séries. Avec lui, chaque appel est facturé sur le compte API. Le modèle se règle avec la variable `TUTOR_MODEL`.

## Commandes

```sh
npm ci
npm test        # compile puis teste le Worker
npm run deploy  # demande une connexion wrangler au compte Cloudflare
```
