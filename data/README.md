# Référentiel NIKL — niveau A (2003)

Fichier : `nikl_beginner_a.tsv`

- **982 entrées exactes** du niveau A, dont des homographes et formes à plusieurs parties du discours, donc moins de 982 graphies distinctes.
- Source primaire : **국립국어원 (National Institute of Korean Language)**, « 한국어 학습용 어휘 목록 » (mai 2003). Page source : https://www.korean.go.kr/front/etcData/etcDataView.do?etc_seq=71
- Licence indiquée sur la page officielle : **KOGL Type 1 (attribution)**. La source et la licence doivent rester indiquées lors de toute réutilisation.
- Fichier reformaté à partir de `results.tsv` de https://github.com/julienshim/combined_korean_vocabulary_list (pipeline combinant NIKL 2003 et TOPIK 2015). Seules les lignes `nikl_level=A` ont été retenues. Après sélection, le nombre a été comparé aux **982 entrées** annoncées par NIKL.
- Les colonnes `entry_id` sont des identifiants locaux stables, `word_original` conserve le numéro d'homonyme, `word_surface` retire uniquement le suffixe de deux chiffres, `part_of_speech` et `explanation_ko` reprennent les données.
- Les gloses sont parfois des **exemples coréens**, pas des traductions françaises ni des définitions complètes.
- Ce fichier n'est pas une liste des 982 mots français à apprendre, ni une équivalence CECRL A1/A2, ni une preuve que l'utilisateur les a appris.
- Ne pas générer d'exercices de traduction depuis ce fichier avant d'avoir vérifié et stocké le sens en français pour chaque entrée. Pour l'instant l'entraînement utilise des suggestions courantes déjà traduites séparément dans Supabase.

Source officielle libre sous attribution ; aucune donnée personnelle de l'utilisateur n'est stockée ici.
