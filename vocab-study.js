/* Revision is unlimited and never imports new words. New words require explicit learning lesson. */
(() => {
  const panel=document.getElementById('vocab-study-card');
  const reviewBtn=document.getElementById('vocab-start');
  const learnBtn=document.getElementById('vocab-learn');
  const sizeInput=document.getElementById('vocab-session-size');
  const status=document.getElementById('vocab-study-status');
  if(!panel||!reviewBtn||!learnBtn||!sizeInput||!status)return;

  const make=(tag,text,className)=>{
    const el=document.createElement(tag);el.textContent=text==null?'':String(text);
    if(className)el.className=className;
    return el;
  };
  const button=(label,action)=>{
    const el=make('button',label);
    el.type='button';el.addEventListener('click',action);return el;
  };
  const dateLocal=()=>{
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  };
  const normalized=(value)=>String(value||'').normalize('NFC').trim()
    .replace(/[.!?。]+$/,'').replace(/\s+/g,' ').toLocaleLowerCase('fr');
  const keyOf=item=>item.source_type+':'+item.source_id;
  const fragile=new Set(['Fragile','À consolider','En révision']);
  const contexts={
    '책':'집에서 ___을 읽어요.',
    '물':'집에서 ___을 마셔요.',
    '도서관':'내일 ___에 가요.',
    '공원':'내일 ___에 가요.',
    '학교':'내일 ___에 가요.',
    '카페':'내일 ___에 가요.',
    '집':'___에서 책을 읽어요.',
    '친구':'___한테 책을 주세요.',
    '부모님':'___하고 같이 공원에 가요.',
    '지하철':'___로 공원에 가요.',
    '역':'___에서 지하철을 타요.'
  };
  // Only short, unambiguous French glosses use exact typed KO→FR checking.
  const canWriteFrench=item=>/^[\p{L}\s'-]{2,28}$/u.test(item.meaning_fr) && !item.meaning_fr.includes(' ou ');

  let userId=null,candidates=[],registry=[],state=new Map(),introduced=new Set();
  let selected=[],novelties=[],questions=[],pointer=0,discover=0,phase='idle';
  let totals={correct:0,answered:0},busy=false,helpUsed=false;
  let reinforcement=new Map(),sessionType='review',hasLoaded=false;

  const stateOf=item=>state.get(keyOf(item));
  const size=()=>[12,16,20].includes(Number(sizeInput.value))?Number(sizeInput.value):12;
  const elapsedMinutes=value=>{
    if(!value)return null;
    const t=Date.parse(value);return Number.isFinite(t)?(Date.now()-t)/60000:null;
  };
  function score(item) {
    const s=stateOf(item);
    const minutes=elapsedMinutes(s?.last_studied_at);
    let value=0;
    if(fragile.has(item.source_status))value+=28;
    if(s?.due_on && s.due_on<=dateLocal())value+=28;
    if(!s)value+=16; // known previously but not reviewed in this application
    value+=Math.min(28,(s?.failures||0)*8);
    value+=Math.min(16,(s?.helped_attempts||0)*8);
    value-=Math.min(12,(s?.consecutive_successes||0)*3);
    if(minutes!==null&&minutes<20)value-=36; // vary back-to-back sessions
    else if(minutes!==null&&minutes<120)value-=14;
    return value;
  }
  function reviewPool(){
    const available=[
      ...registry.filter(x=>x.teaching_stage==='practiced'),
      ...candidates.filter(x=>introduced.has(x.source_id)||state.has(keyOf(x)))
    ];
    // One Korean expression = one exercise item, even if the official lexicon has homographs.
    const all=[...available].sort((a,b)=>score(b)-score(a)||
      a.expression.localeCompare(b.expression,'ko'));
    const existing=new Set();
    return all.filter(x=>{
      if(existing.has(x.expression))return false;
      existing.add(x.expression);return true;
    });
  }
  function freshPool(){
    const knownExpressions=new Set(registry.filter(x=>x.teaching_stage==='practiced').map(x=>x.expression));
    return candidates.filter(x=>!introduced.has(x.source_id)&&!state.has(keyOf(x))&&!knownExpressions.has(x.expression));
  }
  function selectNovelties(words,limit=3){
    const categories=['temps','transports','actions','lieux','questions','adjectifs'];
    const ordered=[...words].sort((a,b)=>a.priority-b.priority);
    const selected=[],ids=new Set();
    for(const category of categories){
      const option=ordered.find(x=>x.category===category&&!ids.has(x.source_id));
      if(option){selected.push(option);ids.add(option.source_id)}
      if(selected.length===limit)break;
    }
    for(const item of ordered){
      if(selected.length>=limit)break;
      if(!ids.has(item.source_id)){ids.add(item.source_id);selected.push(item)}
    }
    return selected;
  }
  async function load(){
    if(!client)return;
    try{
      const auth=await client.auth.getSession();
      if(auth.error)throw auth.error;
      userId=auth.data?.session?.user?.id||null;
      if(!userId){reviewBtn.disabled=true;learnBtn.disabled=true;hasLoaded=false;panel.replaceChildren();status.textContent='Connecte-toi pour réviser ton vocabulaire.';return}
      const queries=await Promise.all([
        client.from('korean_vocab_candidates').select('candidate_id,expression,meaning_fr,category,priority').order('priority'),
        client.from('korean_learning_items').select('item_id,expression,meaning,category,source_status,teaching_stage').eq('item_type','vocabulary').order('item_id'),
        client.from('korean_vocab_study_state').select('source_type,source_id,attempts,failures,helped_attempts,consecutive_successes,due_on,last_studied_at'),
        client.from('korean_vocab_introductions').select('candidate_id')
      ]);
      for(const q of queries)if(q.error)throw q.error;
      candidates=(queries[0].data||[]).filter(x=>x.candidate_id&&x.expression&&x.meaning_fr)
        .map(x=>({...x,source_type:'candidate',source_id:x.candidate_id}));
      registry=(queries[1].data||[]).filter(x=>x.item_id&&x.expression&&x.meaning)
        .map(x=>({...x,source_type:'registry',source_id:x.item_id,meaning_fr:x.meaning}));
      state=new Map((queries[2].data||[]).map(x=>[x.source_type+':'+x.source_id,x]));
      introduced=new Set((queries[3].data||[]).map(x=>x.candidate_id));
      hasLoaded=true;
      const usable=reviewPool(),newItems=freshPool();
      const due=usable.filter(x=>stateOf(x)?.due_on&&stateOf(x).due_on<=dateLocal()).length;
      const weak=usable.filter(x=>fragile.has(x.source_status)||stateOf(x)?.failures>0||stateOf(x)?.helped_attempts>0).length;
      reviewBtn.disabled=!usable.length;
      learnBtn.disabled=!newItems.length;
      status.textContent=usable.length+' mots déjà étudiés disponibles · '+due+' rappels à échéance · '+weak+' mots prioritaires. '
        +newItems.length+' mots proposés pour une future leçon. Réviser ne présente jamais de mot nouveau.';
    }catch(error){
      reviewBtn.disabled=true;learnBtn.disabled=true;status.textContent='Chargement impossible : '+(error.message||'erreur de connexion');
    }
  }
  function speak(ko){
    const engine=window.speechSynthesis;
    if(!engine||!window.SpeechSynthesisUtterance){
      status.textContent='Synthèse vocale indisponible sur cet appareil.';
      return false;
    }
    const voice=engine.getVoices().find(v=>/^ko([-_]|$)/i.test(v.lang));
    if(!voice){
      status.textContent='Aucune voix coréenne détectée. Utilise « Afficher les choix écrits » (compté avec aide).';
      return false;
    }
    engine.cancel();
    const utterance=new SpeechSynthesisUtterance(ko);
    utterance.lang='ko-KR';utterance.voice=voice;utterance.rate=.85;
    engine.speak(utterance);
    return true;
  }
  function distractors(item,field) {
    const available=[...selected,...reviewPool()];
    const options=[item];
    const seen=new Set([normalized(item[field])]);
    available.sort((a,b)=>
      Number(b.category===item.category)-Number(a.category===item.category)||
      a.expression.localeCompare(b.expression,'ko'));
    for(const other of available) {
      if(keyOf(other)===keyOf(item))continue;
      const text=normalized(other[field]);
      if(text&&!seen.has(text)){
        seen.add(text);options.push(other);
      }
      if(options.length===4)break;
    }
    // Rotate answer position so it isn't always the first option.
    if(options.length>1){
      const offset=(pointer%options.length);
      const target=options.shift();options.splice(offset,0,target);
    }
    return options;
  }
  function chooseMode(item,index,round){
    const modes=['KO_FR','AUDIO_FR_KO','FR_WRITE_KO','FR_KO','KO_AUDIO_FR','CLOZE','KO_WRITE_FR'];
    let mode=modes[(index*3+round*2)%modes.length];
    if(mode==='CLOZE'&&!contexts[item.expression])mode='FR_WRITE_KO';
    if(mode==='KO_WRITE_FR'&&!canWriteFrench(item))mode='KO_FR';
    return mode;
  }
  function prepareQuiz(){
    questions=[];
    // Rotate through the full list and different kinds of recall instead of repeating all items in identical blocks.
    for(let i=0;i<selected.length;i++)questions.push({item:selected[i],mode:chooseMode(selected[i],i,0)});
    for(let i=0;i<selected.length;i++)questions.push({item:selected[(i+3)%selected.length],mode:chooseMode(selected[(i+3)%selected.length],i,1)});
    pointer=0;phase='quiz';render();
  }
  function render(){
    panel.replaceChildren();
    if(phase==='discover')return showNew();
    if(phase==='quiz')return showQuiz();
    if(phase==='done')return done();
  }
  function showNew(){
    const item=novelties[discover];
    if(!item){prepareQuiz();return}
    const card=make('div','','study-card');
    card.append(make('p','Nouveau mot '+(discover+1)+' / '+novelties.length,'study-kicker'));
    card.append(make('h3',item.expression,'study-korean'));
    card.append(make('p',item.meaning_fr,'study-meaning'));
    const actions=make('div','','study-actions');
    actions.append(button('▶ Écouter en coréen',()=>speak(item.expression)));
    actions.append(button(discover===novelties.length-1?'Commencer les exercices':'Mot suivant',()=>{
      discover++;
      if(discover>=novelties.length)prepareQuiz();
      else render();
    }));
    card.append(actions,make('p','Ce mot a été introduit lors de cette leçon, pas automatiquement par une révision.','notice'));
    panel.append(card);
    status.textContent='Leçon de vocabulaire : '+novelties.length+' nouveaux mots introduits volontairement.';
  }
  function chooseReview(){
    if(!hasLoaded)return;
    sessionType='review';novelties=[];
    selected=reviewPool().slice(0,size()); // ABSOLUTELY NO unseen candidate words.
    totals={answered:0,correct:0};reinforcement=new Map();
    if(!selected.length){status.textContent='Aucun mot précédemment appris disponible.';return}
    prepareQuiz();
  }
  async function chooseNewLesson(){
    if(!hasLoaded||busy)return;
    const batch=selectNovelties(freshPool(),3);
    if(!batch.length){
      status.textContent='Aucun mot supplémentaire proposé pour une nouvelle leçon. Tu peux toujours réviser.';
      return;
    }
    busy=true;learnBtn.disabled=true;
    status.textContent='Enregistrement des nouveaux mots dans la leçon…';
    try{
      const rows=batch.map(x=>({user_id:userId,candidate_id:x.source_id}));
      const response=await client.from('korean_vocab_introductions').insert(rows);
      if(response.error)throw response.error;
      for(const item of batch)introduced.add(item.source_id);
      window.dispatchEvent(new Event('vocab-learning-updated'));
      sessionType='learn';novelties=batch;
      const other=reviewPool().filter(x=>!batch.some(y=>y.expression===x.expression)).slice(0,size());
      selected=[...batch,...other];
      totals={answered:0,correct:0};reinforcement=new Map();discover=0;phase='discover';render();
    }catch(error){
      status.textContent='Impossible de créer la leçon : '+(error.message||'erreur');
    }finally{
      busy=false;learnBtn.disabled=freshPool().length===0;
    }
  }
  function showQuiz(){
    if(pointer>=questions.length){phase='done';render();return}
    const q=questions[pointer],item=q.item;
    let selectedOption=null,input=null;
    helpUsed=false;
    const card=make('div','','study-card');
    card.append(make('p','Question '+(pointer+1)+' / '+questions.length+' · '+(sessionType==='review'?'Révision':'Leçon + révisions'),'study-kicker'));
    const modeTitles={
      KO_FR:'Choisis la bonne traduction française',
      FR_KO:'Choisis le mot coréen correspondant',
      AUDIO_FR_KO:'Écoute les quatre propositions : laquelle correspond au français ?',
      KO_AUDIO_FR:'Écoute le mot, puis choisis sa signification',
      FR_WRITE_KO:'Écris le mot en coréen',
      KO_WRITE_FR:'Traduis en français le mot coréen',
      CLOZE:'Complète la phrase coréenne'
    };
    card.append(make('h3',modeTitles[q.mode]));
    if(q.mode==='KO_FR'||q.mode==='KO_WRITE_FR'){
      card.append(make('p',item.expression,'study-korean'));
    }else if(q.mode==='CLOZE'){
      card.append(make('p',contexts[item.expression],'study-meaning'));
      card.append(make('p','Mot attendu : '+item.meaning_fr,'notice'));
    }else if(q.mode==='KO_AUDIO_FR'){
      card.append(button('▶ Écouter le mot',()=>speak(item.expression)));
    }else{
      card.append(make('p',item.meaning_fr,'study-meaning'));
    }
    const responses=make('div','','study-responses');
    const written=['FR_WRITE_KO','KO_WRITE_FR','CLOZE'].includes(q.mode);
    if(written){
      input=document.createElement('input');
      input.type='text';input.autocomplete='off';input.spellcheck=false;
      input.lang=q.mode==='KO_WRITE_FR'?'fr':'ko';
      input.placeholder=q.mode==='KO_WRITE_FR'?'Ta traduction en français':'Écris le mot en hangeul';
      input.setAttribute('aria-label',q.mode==='KO_WRITE_FR'?'Ta réponse en français':'Ta réponse en coréen');
      responses.append(input);
      responses.append(button('Afficher un indice',()=>{
        helpUsed=true;
        const hint=q.mode==='KO_WRITE_FR'?item.meaning_fr[0]:item.expression[0];
        if(!responses.querySelector('.study-hint'))responses.append(make('p','Première lettre ou syllabe : '+hint,'study-hint'));
      }));
    }else{
      const isFrench=q.mode==='KO_FR'||q.mode==='KO_AUDIO_FR';
      const options=distractors(item,isFrench?'meaning_fr':'expression');
      options.forEach((choice,n)=>{
        const label=document.createElement('label');
        const radio=document.createElement('input');radio.type='radio';radio.name='study-option';radio.value=String(n);
        radio.addEventListener('change',()=>selectedOption=choice);
        label.append(radio);
        if(q.mode==='KO_FR'||q.mode==='KO_AUDIO_FR'){
          label.append(document.createTextNode(' '+choice.meaning_fr));
        }else if(q.mode==='FR_KO'){
          label.append(document.createTextNode(' '+choice.expression));
        }else{
          label.append(document.createTextNode(' Option '+String.fromCharCode(65+n)+' '));
          label.append(button('▶ Écouter',()=>speak(choice.expression)));
        }
        responses.append(label);
      });
      if(q.mode==='AUDIO_FR_KO'){
        responses.append(button('Afficher les choix écrits (aide)',()=>{
          helpUsed=true;
          Array.from(responses.querySelectorAll('label')).forEach((label,i)=>{
            if(!label.querySelector('.study-written')){
              label.append(make('span',' '+options[i].expression,'study-written'));
            }
          });
        }));
      }else if(q.mode==='KO_AUDIO_FR'){
        responses.append(button('Afficher le mot entendu (aide)',()=>{
          helpUsed=true;
          if(!card.querySelector('.study-written'))card.insertBefore(make('p',item.expression,'study-written'),responses);
        }));
      }
    }
    card.append(responses);
    const feedback=make('p','','study-feedback');
    const submit=button('Valider ma réponse',async()=>{
      if(busy)return;
      const typed=written?input.value.trim():null;
      if((written&&!typed)||(!written&&!selectedOption)){
        feedback.textContent='Réponds avant de valider.';return;
      }
      const answer=written?typed:(q.mode==='KO_FR'||q.mode==='KO_AUDIO_FR'?selectedOption.meaning_fr:selectedOption.expression);
      const expected=q.mode==='KO_FR'||q.mode==='KO_AUDIO_FR'||q.mode==='KO_WRITE_FR'?item.meaning_fr:item.expression;
      const correct=normalized(answer)===normalized(expected);
      busy=true;submit.disabled=true;
      feedback.textContent='Enregistrement de la réponse…';
      try{
        const {error}=await client.from('korean_vocab_study_attempts').insert({
          user_id:userId,source_type:item.source_type,source_id:item.source_id,
          direction:q.mode==='KO_FR'||q.mode==='KO_AUDIO_FR'||q.mode==='KO_WRITE_FR'?'KO_FR':'FR_KO',
          answer_text:answer,is_correct:correct,used_help:helpUsed
        });
        if(error)throw error;
        window.dispatchEvent(new Event('vocab-learning-updated'));
        totals.answered++;if(correct)totals.correct++;
        feedback.textContent=correct?'Correct.':'À revoir. Réponse attendue : '+item.expression+' — '+item.meaning_fr;
        feedback.textContent+=' Réponse enregistrée dans Supabase.';
        if(!correct||helpUsed){
          const k=keyOf(item),count=reinforcement.get(k)||0;
          if(count<1){
            reinforcement.set(k,count+1);
            const laterMode=q.mode==='FR_WRITE_KO'?'KO_FR':'FR_WRITE_KO';
            questions.splice(Math.min(pointer+5,questions.length),0,{item,mode:laterMode});
          }
        }
        submit.remove();
        if(input)input.disabled=true;
        responses.querySelectorAll('input,button').forEach(el=>el.disabled=true);
        card.append(button(pointer===questions.length-1?'Terminer':'Question suivante',()=>{pointer++;render()}));
        status.textContent=totals.answered+' réponses enregistrées sur '+questions.length+' questions.';
      }catch(error){
        feedback.textContent='Sauvegarde impossible : '+(error.message||'réessaie');
        submit.disabled=false;
      }finally{busy=false}
    });
    card.append(submit,feedback);
    panel.append(card);
  }
  function done(){
    const card=make('div','','study-card');
    card.append(make('h3','Séance terminée'));
    card.append(make('p',totals.correct+' réponses correctes sur '+totals.answered+'.','study-score'));
    card.append(make('p','Tu peux refaire autant de séances de révision que tu veux, sans aucun ajout de vocabulaire. Les réponses aux questions manquées reviennent lors des prochains rappels.','notice'));
    card.append(button('Nouvelle séance de révision (0 nouveau mot)',async()=>{
      phase='idle';panel.replaceChildren();
      await load();chooseReview();
    }));
    panel.append(card);
    status.textContent='Tes tentatives sont enregistrées. Aucun score de maîtrise du professeur n’a été modifié.';
  }
  reviewBtn.addEventListener('click',chooseReview);
  learnBtn.addEventListener('click',chooseNewLesson);
  if(!client){status.textContent='Service indisponible.';return}
  client.auth.onAuthStateChange((_event,current)=>{
    if(current)window.setTimeout(load,0);
    else{
      userId=null;hasLoaded=false;candidates=[];registry=[];state.clear();introduced.clear();
      reviewBtn.disabled=true;learnBtn.disabled=true;panel.replaceChildren();
      status.textContent='Connecte-toi pour pratiquer le vocabulaire.';
    }
  });
  client.auth.getSession().then(result=>{
    if(result?.data?.session)load();else status.textContent='Connecte-toi pour travailler le vocabulaire.';
  }).catch(()=>{status.textContent='Connexion indisponible.'});
})();