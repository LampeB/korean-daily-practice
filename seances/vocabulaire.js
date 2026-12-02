/* Owner-only vocabulary catalogue. No mutation; never equate 'seen' with mastered. */
(() => {
  const list=document.getElementById('vocab-list');
  const summary=document.getElementById('vocab-summary');
  const status=document.getElementById('vocab-status');
  const search=document.getElementById('vocab-search');
  const filter=document.getElementById('vocab-filter');
  const track=document.getElementById('vocab-track');
  if(!list||!summary||!status||!search||!filter||!track)return;
  const make=(tag,txt,className)=>{
    const node=document.createElement(tag);node.textContent=txt;
    if(className)node.className=className;
    return node;
  };
  let vocabulary=[], candidates=[], reference=[], levels=new Map(), learningState=new Map(), introduced=new Set(), ready=false, busy=false, visibleCount=48;
  const state=item=>{
    if(item.isReference)return 'reference';
    if(item.isCandidate)return introduced.has(item.candidate_id)||learningState.has('candidate:'+item.candidate_id)?'learning':'candidates';
    if((levels.get(item.item_id)?.mastery_level??-1)>=4)return 'mastered';
    if(item.teaching_stage==='practiced')return 'practiced';
    if(item.teaching_stage==='introduced')return 'introduced';
    return 'uncertain';
  };
  const labels={
    mastered:'Maîtrisé (confirmé)',practiced:'Pratiqué — à consolider',
    introduced:'Introduit — à pratiquer',uncertain:'Rencontré / enseignement incertain',
    candidates:'À découvrir — pas encore enseigné',learning:'En entraînement — maîtrise non confirmée',reference:'Référentiel NIKL — non évalué'
  };
  const sortBy=(a,b)=>a.expression.localeCompare(b.expression,'ko');
  function render(){
    if(!ready)return;
    const all=[...vocabulary,...candidates,...reference];
    const query=search.value.trim().toLocaleLowerCase();
    const matching=all.filter(item=>{
      if(filter.value!=='all' && state(item)!==filter.value)return false;
      if(track.value!=='all' && item.suggested_track!==track.value)return false;
      const keywords=[item.expression,item.word_original,item.explanation_ko,item.meaning,item.meaning_fr,item.part_of_speech,item.category,item.source_status,item.suggested_track].filter(Boolean).join(' ').toLocaleLowerCase();
      return !query || keywords.includes(query);
    });
    const rank={mastered:0,practiced:1,introduced:2,learning:3,uncertain:4,candidates:5,reference:6};
    matching.sort((a,b)=>rank[state(a)]-rank[state(b)]||sortBy(a,b));
    const stats=[
      [vocabulary.length,'Mots du registre'],
      [vocabulary.filter(v=>state(v)==='practiced').length,'Pratiqués'],
      [vocabulary.filter(v=>state(v)==='mastered').length,'Maîtrisés confirmés'],
      [candidates.filter(item=>state(item)==='candidates').length,'Propositions à découvrir'],
      [candidates.filter(item=>state(item)==='learning').length,'Mots en entraînement'],
      [reference.length,'Entrées NIKL (A)']
    ];
    summary.replaceChildren();
    for(const [count,label] of stats){
      const card=make('div','','vocab-stat');
      card.append(make('strong',String(count)),make('span',label));
      summary.append(card);
    }
    const fragment=document.createDocumentFragment();
    for(const item of matching.slice(0,visibleCount)){
      const card=make('article','','vocab-word');
      const top=make('div','','vocab-top');
      const korean=make('strong',item.expression,'vocab-korean');
      korean.lang='ko';
      top.append(korean,make('span',labels[state(item)],'vocab-tag '+state(item)));
      const meaning=make('p',item.isReference ? ('Sens français non renseigné'+(item.explanation_ko ? ' · Glose source : '+item.explanation_ko : '')) : (item.meaning_fr||item.meaning||'Traduction à confirmer'),'vocab-meaning');
      const meta=make('p','','vocab-meta');
      const note=item.isReference
        ? ('NIKL niveau A · '+item.part_of_speech+(item.frequency_rank?' · Fréquence '+item.frequency_rank:''))
        : item.isCandidate
          ? (item.suggested_track+' (ordre pédagogique proposé) · '+item.category)
          : ((item.category||'Vocabulaire')+' · '+item.source_status);
      meta.textContent=note;
      card.append(top,meaning,meta);
      if(!item.isCandidate && levels.get(item.item_id)?.mastery_level!=null){
        const mastery=levels.get(item.item_id);
        card.append(make('p','Maîtrise évaluée : '+mastery.mastery_level+'/5','vocab-level'));
      }
      fragment.append(card);
    }
    list.replaceChildren(fragment);
    status.textContent=matching.length+' entrée(s) trouvée(s), '+Math.min(matching.length,visibleCount)+' affichée(s).'+(filter.value==='all'?'':' Filtre actif.');
    if(matching.length>visibleCount){
      const more=make('button','Afficher 48 entrées de plus');
      more.type='button';
      more.addEventListener('click',()=>{visibleCount+=48;render();});
      list.append(more);
    }
    if(!matching.length)list.append(make('p','Aucun mot ne correspond aux filtres actuels.','notice'));
  }
  async function load(){
    if(busy||!client)return;
    busy=true;ready=false;status.textContent='Chargement du vocabulaire depuis Supabase…';
    try{
      const {data:sessionInfo,error:sessionError}=await client.auth.getSession();
      if(sessionError)throw sessionError;
      if(!sessionInfo?.session){status.textContent='Connecte-toi pour consulter ton vocabulaire.';list.replaceChildren();return;}
      const [wordsR,masteryR,candidatesR,referenceR,studyR,introductionsR]=await Promise.all([
        client.from('korean_learning_items').select('item_id,expression,meaning,category,source_status,teaching_stage').eq('item_type','vocabulary').order('item_id'),
        client.from('korean_item_mastery').select('item_id,mastery_level'),
        client.from('korean_vocab_candidates').select('candidate_id,expression,meaning_fr,category,suggested_track,priority,selection_status').order('priority'),
        client.from('korean_nikl_lexicon').select('entry_id,word_original,word_surface,part_of_speech,explanation_ko,frequency_rank,nikl_stage').order('entry_id'),
        client.from('korean_vocab_study_state').select('source_type,source_id,attempts,failures,due_on'),
        client.from('korean_vocab_introductions').select('candidate_id')
      ]);
      for(const response of [wordsR,masteryR,candidatesR,referenceR,studyR,introductionsR])if(response.error)throw response.error;
      vocabulary=wordsR.data||[];
      levels=new Map((masteryR.data||[]).map(row=>[row.item_id,row]));
      const seen=new Set(vocabulary.map(row=>row.expression));
      candidates=(candidatesR.data||[])
        .filter(item=>!seen.has(item.expression))
        .map(row=>({...row,isCandidate:true}));
      reference=(referenceR.data||[]).map(row=>({...row,expression:row.word_surface,suggested_track:'Débutant 1',isReference:true}));
      learningState=new Map((studyR.data||[]).map(row=>[row.source_type+':'+row.source_id,row]));
      introduced=new Set((introductionsR.data||[]).map(row=>row.candidate_id));
      ready=true;render();
    }catch(error){status.textContent='Impossible de charger le vocabulaire : '+(error.message||'erreur inconnue');}
    finally{busy=false;}
  }
  for(const control of [search,filter,track])control.addEventListener(control===search?'input':'change',()=>{visibleCount=48;render();});
  window.addEventListener('vocab-learning-updated',()=>{if(!busy)load();});
  if(!client)return;
  client.auth.onAuthStateChange((_event,current)=>{
    if(current)window.setTimeout(load,0);
    else{ready=false;vocabulary=[];candidates=[];reference=[];levels=new Map();learningState=new Map();introduced=new Set();list.replaceChildren();summary.replaceChildren();status.textContent='Connecte-toi pour consulter ton vocabulaire.';}
  });
  client.auth.getSession().then(result=>{
    if(result?.data?.session)load();else status.textContent='Connecte-toi pour consulter ton vocabulaire.';
  }).catch(()=>{status.textContent='Connexion indisponible.'});
})();