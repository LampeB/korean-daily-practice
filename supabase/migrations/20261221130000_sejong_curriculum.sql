-- Parcours débutant complet (A1-A2) d'après le programme de l'Institut King Sejong, livres 세종한국어 1 à 4.
-- Livres 3 et 4 : thèmes et grammaire des sommaires officiels. Livres 1 et 2 : thèmes officiels, grammaire
-- reconstituée selon la progression habituelle (à corriger si besoin). "item" relie une notion à korean_learning_items.
create table if not exists public.korean_curriculum (
  lesson_id int primary key,
  book int not null,
  lesson int not null,
  level text not null,
  book_title text not null,
  topic_ko text not null,
  title text not null,
  vocab_theme text,
  grammar jsonb not null default '[]',
  is_review boolean not null default false
);
alter table public.korean_curriculum enable row level security;
drop policy if exists "curriculum lisible" on public.korean_curriculum;
create policy "curriculum lisible" on public.korean_curriculum for select to authenticated using (true);

create table if not exists public.korean_tutor_lesson_progress (
  user_id uuid not null,
  lesson_id int not null references public.korean_curriculum(lesson_id),
  status text not null default 'en_cours' check (status in ('en_cours','terminee')),
  best_score numeric,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);
alter table public.korean_tutor_lesson_progress enable row level security;
drop policy if exists "progression lisible par son auteur" on public.korean_tutor_lesson_progress;
create policy "progression lisible par son auteur" on public.korean_tutor_lesson_progress for select to authenticated using (auth.uid() = user_id);

insert into public.korean_curriculum(lesson_id,book,lesson,level,book_title,topic_ko,title,vocab_theme,grammar,is_review) values
(101,1,1,$c$A1$c$,$c$세종한국어 1$c$,$c$자기소개$c$,$c$Se présenter$c$,$c$nationalités, métiers, salutations$c$,$c$[{"expr": "N이에요/예요", "sens": "c'est N, je suis N", "item": null}, {"expr": "N은/는", "sens": "thème : quant à N", "item": "은/는"}]$c$::jsonb,false),
(102,1,2,$c$A1$c$,$c$세종한국어 1$c$,$c$일상생활$c$,$c$La vie quotidienne$c$,$c$actions de tous les jours$c$,$c$[{"expr": "-아요/어요", "sens": "présent poli", "item": "-아요/-어요"}, {"expr": "N을/를", "sens": "complément d'objet", "item": "을/를"}]$c$::jsonb,false),
(103,1,3,$c$A1$c$,$c$세종한국어 1$c$,$c$위치$c$,$c$Situer les choses$c$,$c$lieux, positions (위, 앞, 옆…)$c$,$c$[{"expr": "N이/가 있어요/없어요", "sens": "il y a / il n'y a pas", "item": "있다/없다"}, {"expr": "N에 있어요", "sens": "se trouver à N", "item": "어디(에) 있어요?"}, {"expr": "왼쪽/오른쪽", "sens": "à gauche / à droite", "item": "왼쪽/오른쪽에 있어요"}]$c$::jsonb,false),
(104,1,4,$c$A1$c$,$c$세종한국어 1$c$,$c$물건 사기 1$c$,$c$Acheter 1$c$,$c$nombres sino-coréens, prix, objets$c$,$c$[{"expr": "이/그/저 + N", "sens": "ce N-ci / là", "item": "이 + nom"}, {"expr": "N 주세요", "sens": "donnez-moi N", "item": "N + 주세요"}, {"expr": "일, 이, 삼… + 원", "sens": "nombres sino-coréens et prix", "item": null}, {"expr": "얼마예요?", "sens": "combien ça coûte ?", "item": null}]$c$::jsonb,false),
(105,1,5,$c$A1$c$,$c$세종한국어 1$c$,$c$물건 사기 2$c$,$c$Acheter 2$c$,$c$nombres natifs, compteurs (개, 명, 병, 잔)$c$,$c$[{"expr": "하나, 둘… + compteur", "sens": "nombres natifs et compteurs", "item": null}, {"expr": "N하고 N", "sens": "N et N", "item": "하고"}]$c$::jsonb,false),
(106,1,6,$c$A1$c$,$c$세종한국어 1$c$,$c$어제 일과$c$,$c$Ma journée d'hier$c$,$c$activités, moments de la journée$c$,$c$[{"expr": "-았/었어요", "sens": "passé poli", "item": "-았/었어요"}, {"expr": "N에서", "sens": "lieu de l'action", "item": "에서"}]$c$::jsonb,false),
(107,1,7,$c$A1$c$,$c$세종한국어 1$c$,$c$날씨$c$,$c$La météo$c$,$c$temps qu'il fait, saisons$c$,$c$[{"expr": "-고", "sens": "et (relier deux faits)", "item": "-고"}, {"expr": "Irrégulier ㅂ (덥다 → 더워요)", "sens": "le ㅂ devient 우", "item": null}]$c$::jsonb,false),
(108,1,8,$c$A1$c$,$c$세종한국어 1$c$,$c$시간$c$,$c$L'heure$c$,$c$heures, minutes, jours, dates$c$,$c$[{"expr": "N시 N분", "sens": "dire l'heure", "item": null}, {"expr": "N에 (temps)", "sens": "à tel moment", "item": "에"}, {"expr": "N부터 N까지", "sens": "de… à…", "item": null}]$c$::jsonb,false),
(109,1,9,$c$A1$c$,$c$세종한국어 1$c$,$c$약속$c$,$c$Les rendez-vous$c$,$c$propositions, lieux de rendez-vous$c$,$c$[{"expr": "-(으)ㄹ까요?", "sens": "on… ? (proposer)", "item": null}, {"expr": "-(으)ㅂ시다", "sens": "faisons…", "item": null}]$c$::jsonb,false),
(110,1,10,$c$A1$c$,$c$세종한국어 1$c$,$c$주말 활동$c$,$c$Le week-end$c$,$c$loisirs du week-end$c$,$c$[{"expr": "-고 싶다", "sens": "vouloir faire", "item": "-고 싶다"}, {"expr": "안 + verbe", "sens": "négation", "item": "안 + verbe"}]$c$::jsonb,false),
(199,1,99,$c$A1$c$,$c$세종한국어 1$c$,$c$복습$c$,$c$Révision et évaluation du livre 1$c$,$c$tout le livre$c$,$c$[]$c$::jsonb,true),
(201,2,1,$c$A1$c$,$c$세종한국어 2$c$,$c$안부$c$,$c$Prendre des nouvelles$c$,$c$salutations, nouvelles$c$,$c$[{"expr": "-(으)시-", "sens": "honorifique du sujet", "item": null}, {"expr": "-지요?", "sens": "n'est-ce pas ?", "item": null}]$c$::jsonb,false),
(202,2,2,$c$A1$c$,$c$세종한국어 2$c$,$c$취미$c$,$c$Les loisirs$c$,$c$loisirs, fréquence$c$,$c$[{"expr": "-는 것을 좋아하다", "sens": "aimer faire", "item": null}, {"expr": "-(으)러 가다", "sens": "aller faire", "item": null}]$c$::jsonb,false),
(203,2,3,$c$A1$c$,$c$세종한국어 2$c$,$c$음식$c$,$c$La nourriture$c$,$c$plats, goûts$c$,$c$[{"expr": "-아/어 보다", "sens": "essayer de", "item": null}, {"expr": "-(으)ㄹ게요", "sens": "je vais… (décision)", "item": null}]$c$::jsonb,false),
(204,2,4,$c$A1$c$,$c$세종한국어 2$c$,$c$교통$c$,$c$Les transports$c$,$c$moyens de transport, durée$c$,$c$[{"expr": "N(으)로", "sens": "par, en (moyen)", "item": "-(으)로"}, {"expr": "N을/를 타고 가다", "sens": "aller en prenant N", "item": "-을/를 타고 가다"}, {"expr": "N에서 N까지 걸리다", "sens": "il faut (durée) de N à N", "item": null}]$c$::jsonb,false),
(205,2,5,$c$A1$c$,$c$세종한국어 2$c$,$c$길 찾기$c$,$c$Trouver son chemin$c$,$c$directions, repères$c$,$c$[{"expr": "-(으)면 되다", "sens": "il suffit de", "item": null}, {"expr": "-아서/어서 (succession)", "sens": "faire puis", "item": "-아서/-어서"}]$c$::jsonb,false),
(206,2,6,$c$A1$c$,$c$세종한국어 2$c$,$c$전화$c$,$c$Au téléphone$c$,$c$expressions au téléphone$c$,$c$[{"expr": "-아/어 주세요", "sens": "faites-le pour moi", "item": null}, {"expr": "-는데요", "sens": "c'est que…", "item": null}]$c$::jsonb,false),
(207,2,7,$c$A1$c$,$c$세종한국어 2$c$,$c$외모$c$,$c$L'apparence$c$,$c$apparence, vêtements$c$,$c$[{"expr": "-(으)ㄴ + N (adjectif)", "sens": "un N qui est…", "item": null}, {"expr": "-고 있다 (porter)", "sens": "porter (état)", "item": "-고 있어요"}]$c$::jsonb,false),
(208,2,8,$c$A1$c$,$c$세종한국어 2$c$,$c$가족$c$,$c$La famille$c$,$c$famille, mots honorifiques$c$,$c$[{"expr": "께서 / 께", "sens": "sujet / destinataire honorifique", "item": "Honorifique 께"}, {"expr": "드시다, 주무시다, 계시다", "sens": "verbes honorifiques", "item": null}]$c$::jsonb,false),
(209,2,9,$c$A1$c$,$c$세종한국어 2$c$,$c$여행$c$,$c$Les voyages$c$,$c$destinations, activités de voyage$c$,$c$[{"expr": "-아/어 봤어요", "sens": "avoir déjà fait", "item": null}, {"expr": "-(으)ㄹ 거예요", "sens": "futur, intention", "item": "-(으)ㄹ 거예요"}]$c$::jsonb,false),
(210,2,10,$c$A1$c$,$c$세종한국어 2$c$,$c$건강$c$,$c$La santé$c$,$c$corps, symptômes$c$,$c$[{"expr": "-지 마세요", "sens": "ne faites pas", "item": null}, {"expr": "-아/어야 하다", "sens": "devoir", "item": null}]$c$::jsonb,false),
(211,2,11,$c$A1$c$,$c$세종한국어 2$c$,$c$모임$c$,$c$Les rencontres$c$,$c$fêtes, réunions$c$,$c$[{"expr": "-(으)ㄹ 수 있다/없다", "sens": "pouvoir / ne pas pouvoir", "item": "-(으)ㄹ 수 있다/없다"}, {"expr": "-기로 하다", "sens": "décider de", "item": null}]$c$::jsonb,false),
(212,2,12,$c$A1$c$,$c$세종한국어 2$c$,$c$고향$c$,$c$Ma ville natale$c$,$c$villes, comparaison$c$,$c$[{"expr": "N보다 (더)", "sens": "plus que N", "item": null}, {"expr": "제일", "sens": "le plus", "item": null}]$c$::jsonb,false),
(213,2,13,$c$A1$c$,$c$세종한국어 2$c$,$c$기분과 감정$c$,$c$Humeurs et émotions$c$,$c$sentiments$c$,$c$[{"expr": "-아서/어서 (cause)", "sens": "parce que", "item": "-아서/어서 : cause"}, {"expr": "-겠어요", "sens": "ça doit être… (réaction)", "item": null}]$c$::jsonb,false),
(214,2,14,$c$A1$c$,$c$세종한국어 2$c$,$c$미래$c$,$c$L'avenir$c$,$c$projets, rêves$c$,$c$[{"expr": "-(으)ㄹ 거예요 (rappel)", "sens": "futur", "item": "-(으)ㄹ 거예요"}, {"expr": "-고 싶어 하다", "sens": "il/elle veut", "item": null}]$c$::jsonb,false),
(299,2,99,$c$A1$c$,$c$세종한국어 2$c$,$c$복습$c$,$c$Révision et évaluation du livre 2$c$,$c$tout le livre$c$,$c$[]$c$::jsonb,true),
(301,3,1,$c$A2$c$,$c$세종한국어 3$c$,$c$직업$c$,$c$Les métiers$c$,$c$métiers, lieux de travail$c$,$c$[{"expr": "N이/가 아니다", "sens": "ne pas être N", "item": null}, {"expr": "-는 + N", "sens": "le N qui fait…", "item": null}]$c$::jsonb,false),
(302,3,2,$c$A2$c$,$c$세종한국어 3$c$,$c$좋아하는 것$c$,$c$Ce que j'aime$c$,$c$goûts, préférences$c$,$c$[{"expr": "N(이)나", "sens": "N ou N", "item": null}, {"expr": "-는 것", "sens": "le fait de…", "item": null}]$c$::jsonb,false),
(303,3,3,$c$A2$c$,$c$세종한국어 3$c$,$c$축하$c$,$c$Les félicitations$c$,$c$fêtes, cadeaux$c$,$c$[{"expr": "-(으)니까", "sens": "comme…, puisque…", "item": null}, {"expr": "N에게", "sens": "à N (destinataire)", "item": "한테/에게"}]$c$::jsonb,false),
(304,3,4,$c$A2$c$,$c$세종한국어 3$c$,$c$할 일$c$,$c$Les choses à faire$c$,$c$tâches, obligations$c$,$c$[{"expr": "-고 있다", "sens": "être en train de", "item": "-고 있어요"}, {"expr": "-기가 싫다/힘들다/쉽다/어렵다", "sens": "c'est pénible/facile de…", "item": null}]$c$::jsonb,false),
(305,3,5,$c$A2$c$,$c$세종한국어 3$c$,$c$휴가 계획$c$,$c$Projets de vacances$c$,$c$vacances, durée$c$,$c$[{"expr": "N 동안", "sens": "pendant N", "item": null}, {"expr": "-기로 하다", "sens": "décider de", "item": null}]$c$::jsonb,false),
(306,3,6,$c$A2$c$,$c$세종한국어 3$c$,$c$쇼핑$c$,$c$Le shopping$c$,$c$magasins, vêtements$c$,$c$[{"expr": "N 말고", "sens": "pas N, mais…", "item": null}, {"expr": "-는/(으)ㄴ 것 같다", "sens": "on dirait que", "item": null}]$c$::jsonb,false),
(307,3,7,$c$A2$c$,$c$세종한국어 3$c$,$c$여행과 방문$c$,$c$Voyages et visites$c$,$c$visites, sites$c$,$c$[{"expr": "-(으)ㄹ 수 있다/없다", "sens": "pouvoir (rappel)", "item": "-(으)ㄹ 수 있다/없다"}, {"expr": "-(으)ㄴ + N (passé)", "sens": "le N qu'on a…", "item": null}]$c$::jsonb,false),
(308,3,8,$c$A2$c$,$c$세종한국어 3$c$,$c$공공 예절$c$,$c$La politesse en public$c$,$c$règles, lieux publics$c$,$c$[{"expr": "-(으)면 안 되다", "sens": "il est interdit de", "item": "-(으)면 안 돼요"}, {"expr": "-아/어도 되다", "sens": "on peut (permission)", "item": "-아/어도 돼요"}]$c$::jsonb,false),
(309,3,9,$c$A2$c$,$c$세종한국어 3$c$,$c$생활 습관$c$,$c$Les habitudes$c$,$c$routine, fréquence$c$,$c$[{"expr": "N마다", "sens": "chaque N", "item": null}, {"expr": "-기 전에", "sens": "avant de", "item": null}]$c$::jsonb,false),
(310,3,10,$c$A2$c$,$c$세종한국어 3$c$,$c$물건 찾기$c$,$c$Chercher un objet$c$,$c$objets, positions$c$,$c$[{"expr": "-(으)ㄹ 거예요 (supposition)", "sens": "ça doit être…", "item": "-(으)ㄹ 거예요"}, {"expr": "-아/어 있다", "sens": "être (état)", "item": null}]$c$::jsonb,false),
(311,3,11,$c$A2$c$,$c$세종한국어 3$c$,$c$날씨$c$,$c$La météo (suite)$c$,$c$climat, changements$c$,$c$[{"expr": "-아지다/어지다", "sens": "devenir", "item": null}, {"expr": "-네요", "sens": "exclamation, constat", "item": null}]$c$::jsonb,false),
(312,3,12,$c$A2$c$,$c$세종한국어 3$c$,$c$부탁$c$,$c$Demander un service$c$,$c$demandes, services$c$,$c$[{"expr": "-아/어 줄래요?", "sens": "tu veux bien…?", "item": null}, {"expr": "-는데/(으)ㄴ데", "sens": "mise en contexte", "item": null}]$c$::jsonb,false),
(313,3,13,$c$A2$c$,$c$세종한국어 3$c$,$c$살고 싶은 집$c$,$c$La maison de mes rêves$c$,$c$logement, pièces$c$,$c$[{"expr": "-았/었으면 좋겠다", "sens": "j'aimerais que", "item": null}, {"expr": "-거나", "sens": "ou (actions)", "item": null}]$c$::jsonb,false),
(314,3,14,$c$A2$c$,$c$세종한국어 3$c$,$c$꿈$c$,$c$Les rêves$c$,$c$rêves, avenir$c$,$c$[{"expr": "-기 때문에", "sens": "parce que", "item": null}, {"expr": "-겠-", "sens": "intention, supposition", "item": null}]$c$::jsonb,false),
(399,3,99,$c$A2$c$,$c$세종한국어 3$c$,$c$복습$c$,$c$Révision et évaluation du livre 3$c$,$c$tout le livre$c$,$c$[]$c$::jsonb,true),
(401,4,1,$c$A2$c$,$c$세종한국어 4$c$,$c$근황$c$,$c$Les nouvelles récentes$c$,$c$nouvelles, description de personnes$c$,$c$[{"expr": "-(으)면서", "sens": "tout en", "item": null}, {"expr": "-게", "sens": "de façon…", "item": null}]$c$::jsonb,false),
(402,4,2,$c$A2$c$,$c$세종한국어 4$c$,$c$외국 생활$c$,$c$Vivre à l'étranger$c$,$c$vie à l'étranger, sentiments$c$,$c$[{"expr": "-(으)ㄴ 지", "sens": "cela fait… que", "item": null}, {"expr": "-게 되다", "sens": "finir par", "item": null}]$c$::jsonb,false),
(403,4,3,$c$A2$c$,$c$세종한국어 4$c$,$c$초대$c$,$c$Les invitations$c$,$c$invitation, accepter, refuser$c$,$c$[{"expr": "-(으)ㄹ까 하다", "sens": "penser faire", "item": null}, {"expr": "-거든요", "sens": "c'est que (explication)", "item": null}]$c$::jsonb,false),
(404,4,4,$c$A2$c$,$c$세종한국어 4$c$,$c$결심$c$,$c$Les résolutions$c$,$c$objectifs, actions$c$,$c$[{"expr": "-기 위해서", "sens": "pour (but)", "item": null}, {"expr": "N에 (fréquence)", "sens": "par (fois par…)", "item": null}]$c$::jsonb,false),
(405,4,5,$c$A2$c$,$c$세종한국어 4$c$,$c$문화 차이$c$,$c$Les différences culturelles$c$,$c$coutumes, repas$c$,$c$[{"expr": "은/는 (contraste)", "sens": "contraste", "item": "은/는"}, {"expr": "-는데/(으)ㄴ데 (contraste)", "sens": "mais, alors que", "item": null}]$c$::jsonb,false),
(406,4,6,$c$A2$c$,$c$세종한국어 4$c$,$c$감사$c$,$c$Remercier$c$,$c$remerciements, raisons$c$,$c$[{"expr": "-(으)ㄴ 덕분에", "sens": "grâce à", "item": null}, {"expr": "N밖에", "sens": "ne… que", "item": null}]$c$::jsonb,false),
(407,4,7,$c$A2$c$,$c$세종한국어 4$c$,$c$공공시설 이용$c$,$c$Les services publics$c$,$c$banque, poste, mairie$c$,$c$[{"expr": "-는지/(으)ㄴ지 알다/모르다", "sens": "savoir si/ce que", "item": null}, {"expr": "-(으)려면", "sens": "si on veut", "item": null}]$c$::jsonb,false),
(408,4,8,$c$A2$c$,$c$세종한국어 4$c$,$c$예약$c$,$c$Les réservations$c$,$c$réservation, informations$c$,$c$[{"expr": "-(으)시겠습니까?", "sens": "voulez-vous… ? (très poli)", "item": null}, {"expr": "-(으)려고 하다", "sens": "avoir l'intention de", "item": null}]$c$::jsonb,false),
(409,4,9,$c$A2$c$,$c$세종한국어 4$c$,$c$경험$c$,$c$Les expériences$c$,$c$événements, émotions$c$,$c$[{"expr": "-(으)ㄴ 적이 있다/없다", "sens": "avoir déjà / jamais", "item": null}, {"expr": "-는 동안", "sens": "pendant que", "item": null}]$c$::jsonb,false),
(410,4,10,$c$A2$c$,$c$세종한국어 4$c$,$c$요리$c$,$c$La cuisine$c$,$c$ingrédients, préparation$c$,$c$[{"expr": "N(으)로 (matière)", "sens": "avec, à base de", "item": "-(으)로"}, {"expr": "-고 나서", "sens": "après avoir", "item": null}]$c$::jsonb,false),
(411,4,11,$c$A2$c$,$c$세종한국어 4$c$,$c$영화와 드라마$c$,$c$Films et séries$c$,$c$cinéma, séries$c$,$c$[{"expr": "N같이", "sens": "comme N", "item": null}, {"expr": "-잖아요", "sens": "tu sais bien que", "item": null}]$c$::jsonb,false),
(412,4,12,$c$A2$c$,$c$세종한국어 4$c$,$c$패션$c$,$c$La mode$c$,$c$vêtements, accessoires$c$,$c$[{"expr": "N에다가", "sens": "en plus de", "item": null}, {"expr": "-는/(으)ㄴ 편이다", "sens": "plutôt…", "item": null}]$c$::jsonb,false),
(413,4,13,$c$A2$c$,$c$세종한국어 4$c$,$c$성격$c$,$c$Le caractère$c$,$c$traits de caractère$c$,$c$[{"expr": "-아/어 보이다", "sens": "avoir l'air", "item": null}, {"expr": "-(으)ㄹ 것 같다", "sens": "je crois que (futur)", "item": null}]$c$::jsonb,false),
(414,4,14,$c$A2$c$,$c$세종한국어 4$c$,$c$소감$c$,$c$Bilan et impressions$c$,$c$études, compliments$c$,$c$[{"expr": "얼마나 -는지 모르다", "sens": "on ne sait pas à quel point", "item": null}, {"expr": "-기는요", "sens": "pas du tout (modestie)", "item": null}]$c$::jsonb,false),
(499,4,99,$c$A2$c$,$c$세종한국어 4$c$,$c$복습$c$,$c$Révision et évaluation du livre 4$c$,$c$tout le livre$c$,$c$[]$c$::jsonb,true)
on conflict (lesson_id) do update set book=excluded.book,lesson=excluded.lesson,level=excluded.level,book_title=excluded.book_title,topic_ko=excluded.topic_ko,title=excluded.title,vocab_theme=excluded.vocab_theme,grammar=excluded.grammar,is_review=excluded.is_review;

-- Vocabulaire du thème présenté par le tuteur quand l'élève commence la leçon.
alter table public.korean_tutor_lesson_progress add column if not exists vocab jsonb not null default '[]';
