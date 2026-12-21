# Séances avec le professeur de coréen

Le professeur prépare une feuille HTML à partir de `modele.html`, avec un identifiant unique dans `session.id`, un titre et des questions. Il la publie sous `seances/index.html` sur la branche principale. GitHub Actions publie ensuite la page sur https://lampeb.github.io/korean-daily-practice/. Conserver les balises `style.css`, `layout.js` et les deux scripts Supabase : elles fournissent la présentation, les compteurs et la sauvegarde.

Avant de rédiger les exercices, consulter le registre pédagogique : https://docs.google.com/spreadsheets/d/1GJIkhzXt8ovL0BdmC48Vh8bcNPP3Gt8h_PigGrdWuSk/edit. Vérifier les notions et le vocabulaire enseignés et pratiqués, y compris les distracteurs et les textes audio. Ne pas traiter une simple mention comme une leçon maîtrisée. Si le registre est inaccessible ou incertain, demander confirmation avant d'évaluer la forme. Ne jamais réutiliser automatiquement la banque existante comme preuve qu'une notion est connue.

Pour chaque question, utiliser un identifiant unique, `prompt`, et au choix `choices` (tableau de réponses), `audioChoices` (tableau de phrases coréennes à écouter, masquées à l'écran) ou une réponse libre. Pour regrouper les questions dans des exercices repliables, ajouter la même propriété `group` (texte) à chaque question d'un même exercice. `passage` ajoute un texte visible ; `audio` ajoute un texte coréen prononcé mais masqué à l'écran. Ne jamais inclure les réponses correctes dans la feuille. Tester chaque fichier HTML et son export avant de le publier.

L'élève se connecte dès l'ouverture de la page, avec l'adresse e-mail autorisée et son mot de passe. À la première création de compte, il confirme l'adresse par e-mail. La connexion est mémorisée dans le navigateur ; « Enregistrer mes réponses » envoie directement les réponses dans Supabase. L'historique affiche les séances sauvegardées et le nombre de réponses envoyées, sans attribuer de note. Ne jamais publier de réponses personnelles dans ce dépôt public. L'export Markdown reste un secours. Les brouillons non enregistrés restent locaux à l'appareil. Conserver `auth-gate` et `app-content` dans chaque nouvelle séance, ainsi que `supabase-save.js`.

## Lire les réponses comme professeur

Avec le CLI Supabase connecté au compte du propriétaire, lire les dernières séances avec :

```sh
npx --yes supabase db query --remote=htqmtnapjmivmrjiasyj --read-only "select session_id, session_title, answers, updated_at from public.korean_responses order by updated_at desc limit 10"
```

Les résultats sont privés : ne les republie pas dans ce dépôt. Si le CLI n'est pas authentifié, demander au propriétaire d'exécuter `npx supabase login` ; ne jamais demander ni enregistrer de clé de service ou mot de passe dans le dépôt. La table est protégée par des règles RLS côté serveur.

Le modèle est volontairement vide. Aucune séance pédagogique ne doit être considérée prête sans validation contre le registre et test de son contenu.


## Progression dans Supabase

La page dédiée `progression.html` affiche le suivi pédagogique après connexion, chargé depuis les tables `korean_learning_items`, `korean_lesson_progress`, `korean_item_mastery`, `korean_review_plan` et `korean_corrections` via `progression.js`. Ne jamais réintégrer ce tableau à `index.html` ni à `modele.html` : la page principale sert uniquement aux exercices.

La progression importée conserve les statuts historiques sans présumer une maîtrise. Les anciennes preuves non vérifiées et mentions seules n'accordent aucun niveau. L'enregistrement de la réponse brute reste séparé de la correction par le professeur : le déclencheur SQL n'actualise le niveau et les rappels qu'après insertion d'une correction explicitement classée dans `korean_corrections`.

Les tables sont protégées par RLS ; l'utilisateur connecté peut les lire, pas les modifier depuis le site. Le professeur utilise le connecteur Supabase avec un accès autorisé pour corriger. Ne publier ni réponses personnelles ni exports du registre dans ce dépôt public.


## Pages du site et vocabulaire

- `seances/index.html` : exercices seulement, avec sauvegarde des réponses dans Supabase et export Markdown de secours. Ne pas réintégrer l'historique, les leçons et les tableaux de maîtrise à cette page.
- `seances/progression.html` : leçons, niveaux justifiés, rappels et **historique privé des séances** après connexion.
- `seances/vocabulaire.html` : recherche et filtres du lexique existant `korean_learning_items` (statut `practiced/introduced/uncertain`), niveaux vérifiés `korean_item_mastery`, et suggestions privées `korean_vocab_candidates`.
- `seances/portal-auth.js` + `supabase-config.js` : connexion des pages secondaires ; script `supabase-save.js` réservé aux exercices. La clé anon est publique et **ne dispense pas de RLS**.
- Chaque nouvelle séance remplace `session` dans le **modèle**, sans casser la navigation ni la sauvegarde Supabase.

### Référentiel lexical

Le National Institute of Korean Language publie une liste de **5 965** mots (982 au premier niveau, 2 111 au deuxième et 2 872 au troisième) ; ces trois niveaux **ne sont pas** l'équivalence officielle CECRL A1/A2/B1. Source : https://www.korean.go.kr/front_eng/down/down_02V.do?etc_seq=71

Le King Sejong Institute propose des cours débutants 1 et 2 qui donnent un ordre d'apprentissage thématique. Source : https://www.iksi.or.kr/lms/main/curriculum.do

Le stock initial de 32 propositions dans Supabase est une **sélection manuelle thématique**, PAS une importation ni une transcription certifiée des 982 mots. Ces propositions ne sont jamais étiquetées « enseignées » sans présentation et pratique documentées. On ajoute 2–3 nouveaux mots par leçon selon le programme. La progression ne mesure jamais l'appartenance à une liste comme une maîtrise. Les véritables valeurs pédagogiques restent privées dans Supabase.

## Entraînement de vocabulaire (GitHub Issue #23)

- La page `vocabulaire.html` affiche maintenant le catalogue NIKL **982 entrées niveau A** depuis `korean_nikl_lexicon`, avec filtre dédié, pagination et attribution officielle.
- Le référentiel provient de `data/nikl_beginner_a.tsv` (source NIKL 2003, KOGL Type 1, adaptation technique décrite dans `data/README.md`). Ce fichier ne contient **pas** de traductions françaises fiables de toutes les entrées.
- L'atelier `vocab-study.js` comporte deux actions séparées : **Réviser mon vocabulaire** (0 nouveau mot, 12/16/20 mots déjà pratiqués et 2 questions ou plus par mot), et **Apprendre de nouveaux mots** (lot volontaire de 2–3 mots introduits, enregistré dans `korean_vocab_introductions`). Une séance de révision n'introduit jamais de mot, même répétée plusieurs fois de suite.
- Après découverte : reconnaissance du sens en français, choix audio d'un mot coréen (texte masqué, aide optionnelle), puis rappel écrit en hangeul. Chaque tentative est enregistrée dans `korean_vocab_study_attempts`.
- Une fonction SQL interne calcule `korean_vocab_study_state`, avec révisions aux intervalles 1/3/7/14/30 jours selon les réussites **sur plusieurs journées**. Une aide ou une erreur ramène un rappel proche.
- Il s'agit de **pratique autonome**, jamais d'un niveau certifié par professeur. Ces résultats ne modifient pas `korean_item_mastery`.
- Les données personnelles restent protégées par RLS ; l'interface web peut enregistrer des tentatives uniquement pour le compte authentifié, mais **ne peut pas forger directement les compteurs de maîtrise**.


## Correction produit #25 : pas de nouveaux mots automatiquement

- La limite de **2–3 nouveaux mots est par leçon explicite**, pas par séance de révision. La commande par défaut est « Réviser mon vocabulaire » et n'introduit **aucun** mot jamais étudié.
- Les révisions choisissent les mots réellement pratiqués dans `korean_learning_items` (sans compter les simples mentions), plus les mots des leçons volontairement commencées ou déjà travaillés dans `korean_vocab_study_state`.
- Priorisation : rappels échus, erreurs, aide utilisée, statuts fragiles, mais aussi rotation pour ne pas présenter exactement les mêmes mots dans des séances successives.
- Format : 12, 16 ou 20 mots par séance ; traduction à choix, audio à choix masqué, écriture hangeul ou française, phrases à trous uniquement avec des mots et formes déjà enseignés. Deux passes, puis une réapparition différée des erreurs dans la séance.
- Un mot du catalogue NIKL sans traduction française vérifiée n'est jamais ajouté aux exercices simplement parce qu'il existe dans le référentiel.
- Les tables Supabase `korean_vocab_study_attempts` et `korean_vocab_study_state` incluent désormais `source_type='registry'`. Les lots nouveaux sont suivis par `korean_vocab_introductions` (RLS propriétaire).
- La note de maîtrise du professeur dans `korean_item_mastery` ne change pas automatiquement au fil des séances auto-corrigées.

## Audio coréen fiable sur navigateur et Android

La synthèse vocale locale Web Speech dépend des voix installées sur l'appareil et `getVoices()` peut être vide au chargement ; elle ne doit pas être le seul moteur.

- `audio-texts.json` référence seulement des **textes pédagogiques coréens publics**, sans réponse personnelle ni progression.
- GitHub Actions génère en amont des MP3 coréens via `edge-tts==7.4.2`, avec `gTTS==2.5.4` en secours, les publie dans `audio/` sur `gh-pages`, et construit `audio-manifest.js`. Les fichiers sont vérifiés pendant le build ; le déploiement échoue si une piste manque.
- `audio-player.js` joue les MP3 du site **directement au clic**, indépendamment des voix système, et se replie sur `speechSynthesis` avec `lang='ko-KR'` seulement si l'audio réseau manque.
- `vocabulaire.html` comporte « Tester le son coréen », sans noter le résultat ni dévoiler les choix masqués des exercices.
- Toute nouvelle séance doit ajouter ses phrases audio uniques à `seances/audio-texts.json`, puis déclencher la publication. Sinon le navigateur utilisera le mode de secours.
- Le test E2E valide lecture MP3, absence de voix système, erreur réseau et respect du texte masqué. **L'audition physique sur l'appareil de l'élève** doit encore être confirmée par l'élève.

## Tuteur IA (Claude)

Le tuteur est une page claude.ai (artifact « Tuteur de coréen ») qui utilise l'abonnement Claude de l'élève, sans clé API. Elle lit la progression et enregistre ses résultats dans cette base via le connecteur Supabase de l'élève.

- **Exercices adaptés** : Claude crée une série (QCM, écriture, écoute) à partir des leçons, du vocabulaire, du plan de révision et des erreurs récentes. QCM et écoute sont corrigés dans la page ; les réponses écrites sont corrigées par Claude (juste / presque / incorrect, avec explication).
- **Chat** : conversation avec Claude, qui connaît le même profil.

Tables (migration `20261218010000_ai_tutor.sql`) : `korean_tutor_messages`, `korean_tutor_sets` et `korean_tutor_attempts`. Ces résultats sont de la **pratique autonome** : ils nourrissent le tuteur mais ne modifient jamais `korean_item_mastery`.

Mots nouveaux (migration `20261220160000_tutor_new_words.sql`) : à chaque série, le tuteur peut proposer 2 ou 3 mots de `korean_nikl_lexicon` (liste officielle NIKL, par fréquence) avec une traduction française proposée par Claude. Ils sont notés dans `korean_tutor_new_words` pour ne pas être reproposés.

Parcours (migration `20261221130000_sejong_curriculum.sql`) : `korean_curriculum` décrit les livres 세종한국어 1 à 4 (A1-A2), leçon par leçon, avec leurs notions de grammaire. Une notion déjà vue est reliée à `korean_learning_items` (champ `item`) : une leçon dont toutes les notions sont vues apparaît validée. Le tuteur enregistre le vocabulaire présenté et le meilleur score de chaque leçon dans `korean_tutor_lesson_progress` (validée à 80 %). Livres 3 et 4 : sommaires officiels ; livres 1 et 2 : thèmes officiels, grammaire reconstituée.
