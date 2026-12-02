/* Daily self-study only; tutor-validated mastery stays in korean_item_mastery. */
(() => {
  const panel=document.getElementById('vocab-study-card');
  const start=document.getElementById('vocab-start');
  const status=document.getElementById('vocab-study-status');
  if(!panel||!start||!status)return;
  const make=(tag,text,className)=>{
    const el=document.createElement(tag);el.textContent=text||'';
    if(className)el.className=className;return el;
  };
  const button=(label,action)=>{
    const el=make('button',label);
    el.type='button';el.addEventListener('click',action);return el;
  };
  const familiar=[
    {expression:'책',meaning_fr:'livre'},
    {expression:'물',meaning_fr:'eau'},
    {expression:'집',meaning_fr:'maison'},
    {expression:'친구',meaning_fr:'ami'}
  ];
  let pool=[],practice=new Map(),session=[],newWords=[],quiz=[],pointer=0,discover=0;
  let tally={correct:0,total:0},userId=null,awaiting=false,helpUsed=false,staged=null,phase='idle';
  const dateLocal=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  function onlyOnePerCategory(items,limit=3){
    const rank=['temps','transports','actions','lieux','questions','adjectifs'];
    const order=[...items].sort((a,b)=>a.priority-b.priority);
    const chosen=[],used=new Set();
    for(const category of rank){
      const option=order.find(x=>x.category===category&&!used.has(x.candidate_id));
      if(option){chosen.push(option);used.add(option.candidate_id);}
      if(chosen.length===limit)break;
    }
    for(const item of order){
      if(chosen.length===limit)break;
      if(!used.has(item.candidate_id)){chosen.push(item);used.add(item.candidate_id);}
    }
    return chosen;
  }
  async function load(){
    if(!client)return;
    try{
      const {data:auth,error:authError}=await client.auth.getSession();
      if(authError)throw authError;
      userId=auth?.session?.user?.id||null;
      if(!userId){start.disabled=true;status.textContent='Connecte-toi pour travailler ton vocabulaire.';panel.replaceChildren();return;}
      const [words,states]=await Promise.all([
        client.from('korean_vocab_candidates').select('candidate_id,expression,meaning_fr,category,priority,suggested_track').order('priority'),
        client.from('korean_vocab_study_state').select('source_type,source_id,attempts,consecutive_successes,due_on,interval_days')
      ]);
      if(words.error)throw words.error;
      if(states.error)throw states.error;
      pool=(words.data||[]).filter(x=>x.candidate_id&&x.expression&&x.meaning_fr);
      practice=new Map((states.data||[]).filter(x=>x.source_type==='candidate').map(x=>[x.source_id,x]));
      const today=dateLocal();
      const reviews=pool.filter(x=>practice.has(x.candidate_id)&&(!practice.get(x.candidate_id).due_on||practice.get(x.candidate_id).due_on<=today));
      const fresh=pool.filter(x=>!practice.has(x.candidate_id));
      const future=pool.filter(x=>practice.has(x.candidate_id)&&practice.get(x.candidate_id).due_on>today);
      start.disabled=!pool.length;
      start.textContent='Commencer mon entraînement';
      status.textContent=reviews.length+' mot(s) à réviser, '+fresh.length+' nouveau(x) à découvrir. '+(future.length?'D’autres révisions sont prévues plus tard.':'');
    }catch(error){start.disabled=true;status.textContent='Impossible de préparer l’entraînement : '+(error.message||'erreur de connexion');}
  }
  function speak(ko){
    const engine=window.speechSynthesis;
    if(!engine||!window.SpeechSynthesisUtterance){status.textContent='La lecture audio n’est pas disponible dans ce navigateur.';return false;}
    const v=engine.getVoices().find(v=>/^ko([-_]|$)/i.test(v.lang));
    if(!v){status.textContent='Aucune voix coréenne détectée sur cet appareil. Tu peux toujours travailler par écrit.';return false;}
    engine.cancel();
    const u=new SpeechSynthesisUtterance(ko);u.lang='ko-KR';u.voice=v;u.rate=.85;
    engine.speak(u);return true;
  }
  function beginning(){
    const today=dateLocal();
    const due=pool.filter(x=>practice.has(x.candidate_id)&&(!practice.get(x.candidate_id).due_on||practice.get(x.candidate_id).due_on<=today))
      .sort((a,b)=>(practice.get(a.candidate_id).due_on||'').localeCompare(practice.get(b.candidate_id).due_on||'')||a.priority-b.priority)
      .slice(0,3);
    const newOptions=pool.filter(x=>!practice.has(x.candidate_id));
    newWords=onlyOnePerCategory(newOptions,3);
    session=[...due,...newWords];
    tally={correct:0,total:0};pointer=0;discover=0;staged=null;helpUsed=false;
    if(!session.length){
      phase='done';panel.replaceChildren(make('p','Aucun mot dû aujourd’hui. Reviens lors du prochain rappel, ou consulte le catalogue.'));return;
    }
    phase=newWords.length?'discover':'quiz';
    if(phase==='quiz')prepareQuiz();
    render();
  }
  function choicesFor(item,field){
    const vocab=[...session,...familiar].filter(x=>x.expression!==item.expression);
    const entries=[{expression:item.expression,meaning_fr:item.meaning_fr}];
    const exists=new Set([String(item[field]).toLocaleLowerCase()]);
    for(const opt of vocab){
      const key=String(opt[field]||'').toLocaleLowerCase();
      if(key&&!exists.has(key)){exists.add(key);entries.push(opt);}
      if(entries.length>=4)break;
    }
    return entries.slice(0,4).sort((a,b)=>a.expression.localeCompare(b.expression,'ko'));
  }
  function prepareQuiz(){
    quiz=[];
    for(const item of session)quiz.push({item,mode:'KO_FR'});
    for(const item of session)quiz.push({item,mode:'AUDIO_FR_KO'});
    for(const item of session)quiz.push({item,mode:'WRITE_FR_KO'});
    phase='quiz';
  }
  function render(){
    panel.replaceChildren();
    if(phase==='discover')return showNew();
    if(phase==='quiz')return showQuiz();
    if(phase==='done')return done();
  }
  function showNew(){
    const item=newWords[discover];
    if(!item){prepareQuiz();render();return;}
    const card=make('div','','study-card');
    card.append(make('p','Découverte '+(discover+1)+' / '+newWords.length,'study-kicker'));
    card.append(make('h3',item.expression,'study-korean'));
    card.append(make('p',item.meaning_fr,'study-meaning'));
    const controls=make('div','','study-actions');
    controls.append(button('▶ Écouter en coréen',()=>speak(item.expression)));
    controls.append(button(discover===newWords.length-1?'Passer aux questions':'Mot suivant',()=>{
      discover++;
      if(discover>=newWords.length)prepareQuiz();
      render();
    }));
    card.append(controls);
    card.append(make('p','Lis et écoute le mot avant de continuer. Sa maîtrise ne sera pas considérée comme acquise.','notice'));
    panel.append(card);
    status.textContent='Découvre les nouveaux mots, puis teste-toi sans afficher les réponses.';
  }
  function showQuiz(){
    if(pointer>=quiz.length){phase='done';render();return;}
    const q=quiz[pointer];
    staged=null;helpUsed=false;
    const card=make('div','','study-card');
    card.append(make('p','Question '+(pointer+1)+' / '+quiz.length,'study-kicker'));
    const question=q.mode==='KO_FR'?'Quel est le sens en français ?':
      q.mode==='AUDIO_FR_KO'?'Écoute les quatre propositions : laquelle signifie… ?':
        'Écris le mot en coréen (hangeul)';
    card.append(make('h3',question));
    if(q.mode==='KO_FR')card.append(make('p',q.item.expression,'study-korean'));
    else card.append(make('p',q.item.meaning_fr,'study-meaning'));
    const response=make('div','','study-responses');
    let answer=null, selected=null, input=null;
    if(q.mode==='WRITE_FR_KO'){
      input=document.createElement('input');
      input.type='text';input.lang='ko';input.autocomplete='off';input.spellcheck=false;
      input.placeholder='Écris le mot en coréen';
      input.setAttribute('aria-label','Ta réponse en coréen');
      response.append(input);
      const hint=button('Afficher un indice',()=>{
        helpUsed=true;
        const message=make('p','Première syllabe : '+q.item.expression[0],'study-hint');
        if(!response.querySelector('.study-hint'))response.append(message);
      });response.append(hint);
    }else{
      const field=q.mode==='KO_FR'?'meaning_fr':'expression';
      const options=choicesFor(q.item,field);
      options.forEach((opt,i)=>{
        const id='study-choice-'+i;
        const label=document.createElement('label');
        const radio=document.createElement('input');
        radio.type='radio';radio.name='study-option';radio.value=String(i);radio.id=id;
        radio.addEventListener('change',()=>{selected=opt});
        label.append(radio);
        if(q.mode==='KO_FR')label.append(document.createTextNode(' '+opt.meaning_fr));
        else{
          label.append(document.createTextNode(' Option '+String.fromCharCode(65+i)+' '));
          label.append(button('▶ Écouter',()=>speak(opt.expression)));
        }
        response.append(label);
      });
      if(q.mode==='AUDIO_FR_KO')response.append(button('Afficher les choix écrits (aide)',()=>{
        helpUsed=true;
        Array.from(response.querySelectorAll('label')).forEach((label,i)=>{
          const opt=options[i];if(!label.querySelector('.study-written'))label.append(make('span',' '+opt.expression,'study-written'));
        });
      }));
    }
    card.append(response);
    const feedback=make('p','','study-feedback');
    const submit=button('Valider ma réponse',async()=>{
      if(awaiting)return;
      const isWrite=q.mode==='WRITE_FR_KO';
      const typed=isWrite?input.value.trim():null;
      if((isWrite&&!typed)||(!isWrite&&!selected)){feedback.textContent='Réponds avant de valider.';return;}
      answer=isWrite?typed:(q.mode==='KO_FR'?selected.meaning_fr:selected.expression);
      const normalize=x=>String(x||'').normalize('NFC').trim().replace(/[.!?。]+$/,'').replace(/\s+/g,' ').toLocaleLowerCase();
      const correct=normalize(answer)===normalize(isWrite?q.item.expression:(q.mode==='KO_FR'?q.item.meaning_fr:q.item.expression));
      awaiting=true;submit.disabled=true;
      feedback.textContent='Enregistrement de la réponse…';
      try{
        const {error}=await client.from('korean_vocab_study_attempts').insert({
          user_id:userId,
          source_type:'candidate',
          source_id:q.item.candidate_id,
          direction:q.mode==='KO_FR'?'KO_FR':'FR_KO',
          answer_text:answer,
          is_correct:correct,
          used_help:helpUsed
        });
        if(error)throw error;
        tally.total++;
        if(correct)tally.correct++;
        feedback.textContent=correct?'Correct.': 'À revoir. Réponse attendue : '+q.item.expression+' — '+q.item.meaning_fr;
        feedback.textContent+=' Réponse enregistrée dans ton historique d’entraînement.';
        submit.remove();
        if(input)input.disabled=true;
        response.querySelectorAll('input,button').forEach(el=>el.disabled=true);
        const next=button(pointer===quiz.length-1?'Terminer':'Question suivante',()=>{pointer++;render()});
        card.append(next);status.textContent=tally.total+' / '+quiz.length+' réponses enregistrées.';
      }catch(error){
        feedback.textContent='Enregistrement impossible : '+(error.message||'réessaie');
        submit.disabled=false;
      }finally{awaiting=false;}
    });
    card.append(submit,feedback);
    panel.append(card);
  }
  function done(){
    const card=make('div','','study-card');
    card.append(make('h3','Entraînement terminé'));
    card.append(make('p',tally.correct+' réponse(s) correctes sur '+tally.total+'.','study-score'));
    card.append(make('p','Les réussites programmées ici comptent pour les prochains rappels de vocabulaire. Elles ne changent pas les niveaux de maîtrise validés avec ton professeur.','notice'));
    card.append(button('Recharger mes prochaines révisions',async()=>{panel.replaceChildren();await load()}));
    panel.append(card);
    status.textContent='Séance enregistrée dans Supabase.';
  }
  start.addEventListener('click',beginning);
  if(!client){status.textContent='Connecte-toi pour activer l’entraînement.';return;}
  client.auth.onAuthStateChange((_event,current)=>{
    if(current)window.setTimeout(load,0);
    else{userId=null;pool=[];practice.clear();start.disabled=true;panel.replaceChildren();status.textContent='Connecte-toi pour apprendre du vocabulaire.';}
  });
  client.auth.getSession().then(result=>{
    if(result?.data?.session)load();else status.textContent='Connecte-toi pour apprendre du vocabulaire.';
  }).catch(()=>{status.textContent='Service indisponible.'});
})();