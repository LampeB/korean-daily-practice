// Contenu V1 : toutes les constructions doivent avoir été enseignées avant d'être évaluées.
// La banque initiale est volontairement limitée aux modules 1 à 3.
export const sets = [
  {
    id: 'm2m3-contrastes', title: 'Les différents « pouvoir »', type: 'choice', module: 'Modules 2–3',
    description: 'Choisis la forme qui traduit exactement chaque situation.', priority: true,
    questions: [
      {id:'p1',prompt:'Je suis capable de lire ce livre.', choices:['이 책을 읽을 수 있어요.','이 책을 읽어도 돼요.','이 책을 읽으면 안 돼요.'], correct:0, explanation:'-(으)ㄹ 수 있어요 exprime la capacité ou la possibilité.'},
      {id:'p2',prompt:'Est-ce que j’ai le droit de me reposer ici ?', choices:['여기서 쉴 수 있어요?','여기서 쉬어도 돼요?','여기서 쉬면 안 돼요?'],correct:1,explanation:'-아/어도 돼요? demande une permission.'},
      {id:'p3',prompt:'Il est interdit de manger ici.',choices:['여기서 먹을 수 있어요.','여기서 먹어도 돼요.','여기서 먹으면 안 돼요.'],correct:2,explanation:'-(으)면 안 돼요 exprime une interdiction.'},
      {id:'p4',prompt:'Aujourd’hui, je n’ai pas la possibilité d’aller au parc.', choices:['오늘 공원에 갈 수 없어요.','오늘 공원에 가도 돼요.','오늘 공원에 가면 안 돼요.'],correct:0,explanation:'-(으)ㄹ 수 없어요 : impossibilité, pas interdiction.'},
      {id:'p5',prompt:'À l’oral familier : « Est-ce que j’ai le droit d’y aller ? »',choices:['갈 수 있어?','가면 안 돼?','가도 돼?'],correct:2,explanation:'가도 돼? est la forme familière de 가도 돼요?'}
    ]
  },
  {
    id: 'm1-particules', title: 'Choisis la particule', type: 'gap', module: 'Modules 1 et 3',
    description: 'Écris uniquement la particule manquante.', priority: true,
    questions: [
      {id:'g1',prompt:'저는 집___ 책을 읽어요.', accepted:['에서'],explanation:'에서 marque le lieu de l’action (lire).'},
      {id:'g2',prompt:'내일 공원___ 가요.',accepted:['에'],explanation:'에 marque la destination (aller au parc).'},
      {id:'g3',prompt:'친구___ 이 책을 주세요.',accepted:['한테','에게'],explanation:'한테 / 에게 désignent le destinataire.'},
      {id:'g4',prompt:'역___ 지하철을 타세요.',accepted:['에서'],explanation:'L’action de monter dans le métro se passe à la station.'},
      {id:'g5',prompt:'지하철___ 도서관에 가요.',accepted:['로'],explanation:'Après la consonne finale ㄹ, on utilise 로 (et pas 으로).'}
    ]
  },
  {
    id: 'm1m3-reparations', title: 'Trouve et corrige l’erreur', type: 'write', module: 'Modules 1 et 3',
    description: 'Réécris la phrase entière, corrigée. Chaque phrase contient une erreur ciblée.',
    questions: [
      {id:'e1',prompt:'이책을 주세요.', accepted:['이 책을 주세요'],explanation:'Le démonstratif 이 se sépare du nom : 이 책.'},
      {id:'e2',prompt:'도서관에 책을 읽어요.',accepted:['도서관에서 책을 읽어요'],explanation:'에서 indique le lieu d’une action ; 에 est la destination.'},
      {id:'e3',prompt:'물을 마셔도 되요.',accepted:['물을 마셔도 돼요'],explanation:'On écrit 돼요, et non 되요.'},
      {id:'e4',prompt:'친구가 이 책을 주세요.',accepted:['친구한테 이 책을 주세요','친구에게 이 책을 주세요','이 책을 친구한테 주세요','이 책을 친구에게 주세요'],explanation:'Donner à l’ami : 친구한테 / 친구에게, pas 친구가.'}
    ]
  },
  {
    id: 'm1m2m3-traduction', title: 'Traduis en coréen', type: 'write', module: 'Modules 1–3',
    description: 'Écris la phrase complète. Les variantes prévues sont acceptées.', priority:true,
    questions: [
      {id:'t1',prompt:'Aujourd’hui, je peux aller au parc. (possibilité)',accepted:['오늘 공원에 갈 수 있어요','오늘은 공원에 갈 수 있어요'],explanation:'공원에 (destination) + 갈 수 있어요 (possibilité).'},
      {id:'t2',prompt:'Donnez ce livre à mon ami, s’il vous plaît.',accepted:['제 친구한테 이 책을 주세요','이 책을 제 친구한테 주세요','제 친구에게 이 책을 주세요','이 책을 제 친구에게 주세요'],explanation:'제 친구한테/에게 désigne le destinataire.'},
      {id:'t3',prompt:'Je n’ai pas le droit de lire ce livre ici.',accepted:['여기서 이 책을 읽으면 안 돼요','여기에서 이 책을 읽으면 안 돼요','이 책을 여기서 읽으면 안 돼요','이 책을 여기에서 읽으면 안 돼요'],explanation:'읽으면 안 돼요 : interdiction ; 여기서 : lieu de l’action.'},
      {id:'t4',prompt:'Demain, je veux aller à la bibliothèque.',accepted:['내일 도서관에 가고 싶어요','내일은 도서관에 가고 싶어요'],explanation:'-고 싶어요 exprime le désir.'}
    ]
  },
  {
    id:'m1m3-lecture',title:'Compréhension écrite',type:'reading',module:'Modules 1–3',
    description:'Lis le texte, puis réponds aux quatre questions.',
    passage:'어제 저는 부모님하고 공원에 갔어요. 공원에서 책을 읽었어요. 그런데 친구는 집에서 공부했어요. 오늘은 도서관에 갈 거예요.',
    questions:[
      {id:'r1',prompt:'Avec qui la personne est-elle allée au parc ?',choices:['Avec ses parents','Avec son ami','Seule'],correct:0,explanation:'부모님하고 : avec les parents.'},
      {id:'r2',prompt:'Qu’a fait la personne au parc ?',choices:['Elle a bu de l’eau','Elle a lu un livre','Elle a étudié'],correct:1,explanation:'공원에서 책을 읽었어요.'},
      {id:'r3',prompt:'Où l’ami a-t-il étudié ?',choices:['À la bibliothèque','À la station','À la maison'],correct:2,explanation:'친구는 집에서 공부했어요.'},
      {id:'r4',prompt:'Où la personne va-t-elle aller aujourd’hui ?',choices:['À la bibliothèque','Au parc','Au métro'],correct:0,explanation:'오늘은 도서관에 갈 거예요.'}
    ]
  },
  {
    id:'m3-ecoute-1',title:'Écoute — bibliothèque',type:'listening',module:'Module 3',priority:true,
    description:'Écoute le récit sans regarder la transcription. Réponds ensuite aux questions.',
    passage:'오늘 저는 친구하고 도서관에 가요. 친구는 책을 읽고 저는 한국어를 공부해요. 도서관에서 물을 마셔도 돼요. 그런데 음식을 먹으면 안 돼요. 내일은 공원에 갈 수 있어요.',
    questions:[
      {id:'l1',prompt:'Où vont les deux personnes ?',choices:['À la bibliothèque','Au parc','À la maison'],correct:0,explanation:'도서관에 가요.'},
      {id:'l2',prompt:'Que fait l’ami ?',choices:['Il travaille','Il lit un livre','Il cuisine'],correct:1,explanation:'친구는 책을 읽고.'},
      {id:'l3',prompt:'Qu’est-ce qui est autorisé ?',choices:['Manger','Courir','Boire de l’eau'],correct:2,explanation:'물을 마셔도 돼요.'},
      {id:'l4',prompt:'Qu’est-ce qui est interdit ?',choices:['Manger','Étudier','Lire'],correct:0,explanation:'음식을 먹으면 안 돼요.'},
      {id:'l5',prompt:'Qu’est-ce qui est possible demain ?',choices:['Aller à la bibliothèque','Aller au parc','Prendre le bus'],correct:1,explanation:'내일은 공원에 갈 수 있어요.'}
    ]
  },
  {
    id:'m3-ecoute-2',title:'Écoute — au parc',type:'listening',module:'Module 3',
    description:'Écoute puis réponds ; le texte reste caché jusqu’à la correction.',
    passage:'어제 저는 부모님하고 공원에 갔어요. 오늘은 도서관에 갈 수 없어요. 친구하고 집에서 공부하고 싶어요. 집에서는 물을 마셔도 돼요. 그런데 여기서 먹으면 안 돼요.',
    questions:[
      {id:'l6',prompt:'Où était la personne hier ?',choices:['À la gare','Au parc','À la bibliothèque'],correct:1,explanation:'어제 ... 공원에 갔어요.'},
      {id:'l7',prompt:'Avec qui ?',choices:['Ses parents','Son ami','Son frère'],correct:0,explanation:'부모님하고.'},
      {id:'l8',prompt:'Peut-elle aller à la bibliothèque aujourd’hui ?',choices:['Oui','Non','On ne sait pas'],correct:1,explanation:'갈 수 없어요 indique une impossibilité.'},
      {id:'l9',prompt:'Avec qui souhaite-t-elle étudier ?',choices:['Ses parents','Son frère','Son ami'],correct:2,explanation:'친구하고 ... 공부하고 싶어요.'},
      {id:'l10',prompt:'Qu’est-ce qui est autorisé à la maison ?',choices:['Boire de l’eau','Faire du sport','Manger'],correct:0,explanation:'집에서는 물을 마셔도 돼요.'}
    ]
  },
  {
    id:'m1m2-comprendre',title:'Comprendre les anciennes leçons',type:'choice',module:'Modules 1–2',
    description:'Retrouve le sens exact de ces phrases.',
    questions:[
      {id:'c1',prompt:'어제 책을 읽었어요.',choices:['Je vais lire un livre demain','J’ai lu un livre hier','Je veux lire un livre'],correct:1,explanation:'읽었어요 est au passé, 어제 signifie hier.'},
      {id:'c2',prompt:'친구하고 같이 공부해요.',choices:['J’étudie avec mon ami','Je donne un livre à mon ami','J’étudie à la station'],correct:0,explanation:'친구하고 같이 : avec l’ami, ensemble.'},
      {id:'c3',prompt:'지하철을 탈 수 있어요.',choices:['Je n’ai pas le droit de prendre le métro','Je peux prendre le métro','Il est interdit de prendre le métro'],correct:1,explanation:'탈 수 있어요 : possibilité.'},
      {id:'c4',prompt:'부모님한테 책을 줬어요.',choices:['J’ai reçu un livre de mes parents','J’ai lu un livre avec mes parents','J’ai donné un livre à mes parents'],correct:2,explanation:'한테 désigne le destinataire ; 줬어요 est le passé de 주다.'}
    ]
  },
  {
    id:'m1m3-verbes',title:'Conjugaisons utiles',type:'gap',module:'Modules 1–3',
    description:'Écris uniquement le groupe verbal demandé, en conservant la politesse en 요.',
    questions:[
      {id:'v1',prompt:'가다 — « je peux aller » (possibilité)',accepted:['갈 수 있어요'],explanation:'가 + ㄹ 수 있어요.'},
      {id:'v2',prompt:'읽다 — « je ne peux pas lire » (impossibilité)',accepted:['읽을 수 없어요','못 읽어요'],explanation:'읽을 수 없어요, ou 못 읽어요.'},
      {id:'v3',prompt:'쉬다 — « ai-je le droit de me reposer ? »',accepted:['쉬어도 돼요'],explanation:'쉬 + 어도 돼요.'},
      {id:'v4',prompt:'먹다 — « il est interdit de manger »',accepted:['먹으면 안 돼요'],explanation:'먹 + 으면 안 돼요.'},
      {id:'v5',prompt:'마시다 — « j’ai bu »',accepted:['마셨어요'],explanation:'마시다 → 마셨어요.'}
    ]
  },
  {
    id:'m3-directions',title:'Déplacements et direction',type:'choice',module:'Module 3',
    description:'Choisis la formulation correcte pour la situation.',
    questions:[
      {id:'d1',prompt:'« La station est à droite. »',choices:['역은 오른쪽에 있어요.','역은 오른쪽에서 있어요.','역은 오른쪽을 있어요.'],correct:0,explanation:'오른쪽에 있어요 localise la station.'},
      {id:'d2',prompt:'« Je prends le métro à la station. »',choices:['역에 지하철로 가요.','역에서 지하철을 타요.','역으로 지하철에서 타요.'],correct:1,explanation:'역에서 est le lieu de l’action ; 지하철을 est l’objet.'},
      {id:'d3',prompt:'« Où se trouve la bibliothèque ? »',choices:['도서관이 어디에 있어요?','도서관을 어디에서 가요?','도서관에서 어디에 있어요?'],correct:0,explanation:'어디에 있어요? indique où quelque chose se trouve.'},
      {id:'d4',prompt:'« Je vais en métro au parc. »',choices:['지하철을 공원에서 가요.','지하철로 공원에 가요.','지하철에서 공원으로 읽어요.'],correct:1,explanation:'로 : moyen de transport ; 에 : destination.'}
    ]
  },
  {
    id:'m2m3-audio-nuances',title:'Écoute — choisir la bonne nuance',type:'audio-choice',module:'Modules 2–3',priority:true,
    description:'Lis la phrase française, écoute les quatre options coréennes et choisis celle qui exprime exactement le bon sens. Les phrases restent masquées jusqu’à la correction.',
    questions:[
      {id:'a1',prompt:'Je peux aller au parc. (possibilité)',audioChoices:true,choices:['공원에 갈 수 있어요.','공원에 가고 싶어요.','공원에 가야 해요.','공원에 갈 거예요.'],correct:0,distractorKinds:{1:'vocabulary',2:'grammar',3:'grammar'},explanation:'갈 수 있어요 exprime la capacité ou la possibilité ; les autres options signifient vouloir, devoir et futur.',concepts:['ability-permission']},
      {id:'a2',prompt:'Je veux lire ce livre.',audioChoices:true,choices:['이 책을 읽을 수 있어요.','이 책을 읽고 싶어요.','이 책을 읽어야 해요.','이 책을 읽었어요.'],correct:1,distractorKinds:{0:'grammar',2:'grammar',3:'grammar'},explanation:'-고 싶어요 exprime l’envie. Les autres formes indiquent possibilité, obligation et passé.',concepts:['ability-permission']},
      {id:'a3',prompt:'Je dois étudier à la maison.',audioChoices:true,choices:['집에서 공부할 수 있어요.','집에서 공부하고 싶어요.','집에서 공부해야 해요.','집에서 공부할 거예요.'],correct:2,distractorKinds:{0:'grammar',1:'grammar',3:'grammar'},explanation:'-아/어야 해요 exprime l’obligation.',concepts:['ability-permission','particles-place']},
      {id:'a4',prompt:'Demain, je vais aller à la bibliothèque.',audioChoices:true,choices:['내일 도서관에 갈 수 있어요.','내일 도서관에 가고 싶어요.','내일 도서관에 가야 해요.','내일 도서관에 갈 거예요.'],correct:3,distractorKinds:{0:'grammar',1:'grammar',2:'grammar'},explanation:'-(으)ㄹ 거예요 exprime un projet ou le futur.',concepts:['past-and-plans']}
    ]
  }
];

// Une notion n'est marquée pratiquée que lorsqu'une question y est réellement répondue.
export const concepts={
  'ability-permission':{label:'Possibilité, permission et interdiction',module:'Modules 2–3'},
  'particles-place':{label:'Particules de lieu : 에 / 에서',module:'Modules 1–3'},
  'particles-recipient':{label:'Particules de destinataire : 한테 / 에게',module:'Modules 1–3'},
  'particles-direction':{label:'Direction et transport : 로 / 으로',module:'Module 3'},
  'spacing-spelling':{label:'Espacement et orthographe',module:'Modules 1–3'},
  'past-and-plans':{label:'Passé et projets',module:'Modules 1–3'},
  'reading':{label:'Compréhension écrite',module:'Modules 1–3'}, 'listening':{label:'Compréhension orale',module:'Module 3'}
};
const conceptMap={
  'm2m3-contrastes':['ability-permission'],'m1-particules':['particles-place','particles-recipient','particles-direction'],'m1m3-reparations':['spacing-spelling','particles-place','particles-recipient'],'m1m2m3-traduction':['ability-permission','particles-place','particles-recipient'],'m1m3-lecture':['reading','past-and-plans'],'m3-ecoute-1':['listening','ability-permission'],'m3-ecoute-2':['listening','ability-permission'],'m1m2-comprendre':['past-and-plans','ability-permission'],'m1m3-verbes':['ability-permission','past-and-plans'],'m3-directions':['particles-place','particles-direction'],'m2m3-audio-nuances':['listening','ability-permission','past-and-plans']
};
for(const set of sets)for(const question of set.questions)question.concepts=conceptMap[set.id]||[set.id];
// Erreurs connues, classées par règle explicite et jamais par proximité textuelle.
sets.find(s=>s.id==='m1m3-reparations').questions[1].commonMistakes=[{answer:'도서관에 책을 읽어요',kind:'grammar'}];
sets.find(s=>s.id==='m1m3-reparations').questions[2].commonMistakes=[{answer:'물을 마셔도 되요',kind:'spelling'}];
sets.find(s=>s.id==='m1m2m3-traduction').questions[0].commonMistakes=[{answer:'오늘 공원에 가도 돼요',kind:'vocabulary'}];
