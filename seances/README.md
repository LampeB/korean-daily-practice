# Séances avec le professeur de coréen

Le professeur prépare une feuille autonome HTML à partir de `modele.html`, avec un identifiant unique dans `session.id`, un titre et des questions. Il la publie sous `seances/index.html` sur la branche principale. GitHub Actions publie ensuite la page sur https://lampeb.github.io/korean-daily-practice/. Le fichier doit aussi s'ouvrir directement sans serveur ni dépendance externe.

Avant de rédiger les exercices, consulter le registre pédagogique : https://docs.google.com/spreadsheets/d/1GJIkhzXt8ovL0BdmC48Vh8bcNPP3Gt8h_PigGrdWuSk/edit. Vérifier les notions et le vocabulaire enseignés et pratiqués, y compris les distracteurs et les textes audio. Ne pas traiter une simple mention comme une leçon maîtrisée. Si le registre est inaccessible ou incertain, demander confirmation avant d'évaluer la forme. Ne jamais réutiliser automatiquement la banque existante comme preuve qu'une notion est connue.

Pour chaque question, utiliser un identifiant unique, `prompt`, et au choix `choices` (tableau de réponses), `audioChoices` (tableau de phrases coréennes à écouter, masquées à l'écran) ou une réponse libre. `passage` ajoute un texte visible ; `audio` ajoute un texte coréen prononcé mais masqué à l'écran. Ne jamais inclure les réponses correctes dans la feuille. Tester chaque fichier HTML et son export avant de le publier.

L'élève ouvre la page GitHub Pages et répond. À la fin, il clique sur « Télécharger mes réponses », puis ajoute le fichier Markdown au dépôt **privé** https://github.com/LampeB/korean-daily-reponses. Ne jamais déposer des réponses personnelles dans ce dépôt d'exercices public. Au cours suivant, le professeur lit le fichier privé et corrige les réponses. Les brouillons locaux restent propres à l'appareil et au navigateur ; seul le fichier déposé dans GitHub est disponible depuis un autre appareil.

Le modèle est volontairement vide. Aucune séance pédagogique ne doit être considérée prête sans validation contre le registre et test de son contenu.
