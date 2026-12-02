# Coréen au quotidien — MVP

Site personnel A1→A2 pour travailler tous les jours : exercices mixtes (QCM, particules, traduction, correction, lecture), **compréhension orale avec transcription masquée** et rappels espacés.

## État actuel

- Fonctionne en local dans un navigateur moderne, avec sauvegarde `localStorage` par appareil.
- 10 séries originales de 4–5 questions, tirées du programme des modules 1–3. Par défaut : 4 séries variées par jour.
- Audio coréen via `speechSynthesis` du navigateur : vitesse 0,75× / 0,85× / 1×, possibilité de réécouter, transcription révélée après la correction. **Une voix ko-KR doit être installée** ; sinon la lecture peut être indisponible.
- Correction stricte des réponses écrites avec variantes explicites. Une réponse naturelle non répertoriée peut être classée à tort « à revoir » : ce prototype n'évalue pas toutes les paraphrases possibles.
- Les exercices et les règles de correction sont dans `public/content.js` ; le programme de révisions est simplifié et se règle dans `public/app.js` / `public/normalize.js`.
- Aucune connexion au Google Sheets pédagogique pour le moment. La feuille et les résultats de cette application sont des systèmes **distincts**.

## Lancer localement

```sh
python3 -m http.server 4173 --directory public
# ouvrir http://localhost:4173
```

Ou :

```sh
npm install
npm start
npm test
```

Ne pas ouvrir `index.html` directement en `file://`, les imports JavaScript ES modules nécessitent un serveur HTTP.

## Création du dépôt privé

1. Sur GitHub : **New repository**, nom suggéré `korean-daily-practice`, **Private**, sans ajouter de fichiers initiaux.
2. À la racine du dossier du projet :

```sh
git init
git add .
git commit -m "feat: add daily Korean practice MVP"
git branch -M main
git remote add origin https://github.com/VOTRE_COMPTE/korean-daily-practice.git
git push -u origin main
```

La connexion GitHub disponible dans ChatGPT ne propose pas actuellement d'action pour **créer** un dépôt : cette étape nécessite ton action dans GitHub.

## Déployer avec Firebase Hosting + authentification

Firebase a l'avantage de fournir **hébergement**, **connexion Google** et **synchronisation Firestore** dans le même service.

1. Crée un projet sur la console Firebase (ou connecte le plugin Firebase dans ChatGPT).
2. Ajoute une application **Web** au projet et active Firebase **Authentication → Google** et **Firestore**.
3. Dans `public/firebase-config.js`, remplace `null` par l'objet `firebaseConfig` donné par Firebase . Cette configuration Web est publique et **ne doit contenir aucune clé de service secrète**.
4. Dans `firestore.rules`, remplace impérativement `REMPLACER_PAR_VOTRE_EMAIL_GOOGLE` par la même adresse Google. La règle limite les lectures/écritures au seul compte autorisé et à son UID. Sans cette modification, **toute synchronisation cloud est bloquée**, volontairement. **Ne place jamais de compte de service dans le dépôt.**
5. Dans la console Firebase Authentication, ajoute ton domaine Firebase Hosting aux domaines autorisés.
6. Configure la CLI depuis ton poste :

```sh
npm install
npx firebase login
npx firebase use --add
npx firebase deploy --only hosting,firestore
```

La commande renvoie l'URL à ouvrir depuis n'importe quel appareil. Connecte-toi au même compte Google pour retrouver tes résultats.

### Important : dépôt privé ≠ site privé

Le dépôt GitHub restera privé. Les fichiers statiques de Firebase Hosting seront accessibles sur Internet **même avec un dépôt privé**. L'application exige une connexion Google une fois Firebase configuré, et les règles Firestore protègent les données de chaque utilisateur. Pour rendre l'accès au site lui-même strictement privé, il faut ajouter une protection d'accès côté hébergement/proxy.

## Évolutions prévues

- Connexion fiable au registre Google Sheets pour alimenter les priorités avec de vraies réponses corrigées.
- Autorisation propriétaire côté backend (liste blanche) et gestion de contenus par utilisateur.
- Exercices supplémentaires, devoirs hebdomadaires, répartition de notions sur les modules 4–6.
- Révision espacée au niveau **notion**, et non seulement au niveau **série**, plus historique des erreurs/typos/aides.
- Fichiers audio TTS pré-générés ou voix serveur pour un débit homogène sur les appareils.
