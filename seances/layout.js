// Les groupes explicites sont privilégiés ; les identifiants de la séance
// initiale restent reconnus afin de ne pas toucher à son contenu pédagogique.
{
 const defaults={a:'Écouter et choisir',g:'Particules et orthographe',w:'Traductions',r:'Compréhension écrite',o:'Compréhension orale'};
 const names={a:'Écoute',g:'Grammaire',w:'Écriture',r:'Lecture',o:'Écoute'};
 const groups=new Map();
 const sections=Array.from(root.children).filter(el=>el.tagName==='SECTION');
 for(const [index,question] of session.questions.entries()){
  const section=sections[index];if(!section)continue;
  const prefix=String(question.id||'').match(/^([agwro])\d+$/i)?.[1]?.toLowerCase();
  const label=typeof question.group==='string'&&question.group.trim()?question.group.trim():(defaults[prefix]||'Exercices');
  if(!groups.has(label)){
   const details=document.createElement('details');details.className='exercise-group';
   const summary=document.createElement('summary');summary.className='exercise-summary';
   const heading=document.createElement('span');heading.className='exercise-heading';
   const eyebrow=document.createElement('span');eyebrow.className='exercise-eyebrow';eyebrow.textContent=names[prefix]||'Exercice';
   const title=document.createElement('strong');title.textContent=label;heading.append(eyebrow,title);
   const state=document.createElement('span');state.className='exercise-state';summary.append(heading,state);
   const content=document.createElement('div');content.className='exercise-content';details.append(summary,content);root.append(details);
   groups.set(label,{details,state,content,items:[]});
  }
  section.classList.add('exercise-question');
  const status=document.createElement('p');status.className='question-state';status.setAttribute('aria-live','polite');
  section.append(status);const group=groups.get(label);group.items.push({question,status});group.content.append(section);
 }
 if(groups.size){
  const progress=document.createElement('section');progress.className='session-progress';progress.setAttribute('aria-label','Progression de la séance');
  const head=document.createElement('div');head.className='progress-heading';
  const label=document.createElement('strong');label.textContent='Ta séance';
  const count=document.createElement('span');count.setAttribute('aria-live','polite');head.append(label,count);
  const bar=document.createElement('progress');bar.max=session.questions.length;bar.setAttribute('aria-label','Questions auxquelles tu as répondu');
  const hint=document.createElement('p');hint.textContent='Ouvre un exercice pour commencer. Tes réponses restent enregistrées sur cet appareil.';
  progress.append(head,bar,hint);root.insertAdjacentElement('beforebegin',progress);
  const answered=q=>answers[q.id]!==undefined&&answers[q.id]!==null&&String(answers[q.id]).trim()!=='';
  function updateProgress(){let total=0;for(const group of groups.values()){let done=0;for(const item of group.items){const ok=answered(item.question);item.status.textContent=ok?'Répondu':'À faire';item.status.classList.toggle('is-done',ok);if(ok)done++}total+=done;group.state.textContent=done===group.items.length?`${done}/${group.items.length} · Terminé`:`${done}/${group.items.length} répondu${done>1?'s':''}`;group.details.classList.toggle('is-complete',done===group.items.length)}count.textContent=`${total} / ${session.questions.length} réponses`;bar.value=total}
  window.addEventListener('answers-changed',updateProgress);updateProgress();
 }
}
