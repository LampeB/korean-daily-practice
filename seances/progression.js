/* Read-only dashboard for the user's own Supabase pedagogy. Never writes or grades. */
(() => {
  const parent = document.getElementById('pedagogy-mount');
  const app = document.getElementById('app-content');
  if (!parent || !app) return;
  const panel = document.createElement('section');
  panel.id = 'pedagogy-panel';
  panel.setAttribute('aria-label', 'Progression pédagogique');
  const heading = document.createElement('h2');
  heading.textContent = 'Progression pédagogique';
  const subtitle = document.createElement('p');
  subtitle.className = 'notice';
  subtitle.textContent = 'Les données historiques ne prouvent pas la maîtrise. Les niveaux ne sont calculés qu’après une correction explicite.';
  const refresh = document.createElement('button');
  refresh.type = 'button';
  refresh.textContent = 'Actualiser ma progression';
  const status = document.createElement('p');
  status.setAttribute('role','status');
  const details = document.createElement('div');
  panel.append(heading, subtitle, refresh, status, details);
  parent.append(panel);
  const css = document.createElement('style');
  css.textContent = '#pedagogy-panel{margin:18px 0;padding:16px;border:1px solid #d5e0e6;border-radius:12px}#pedagogy-panel .pedagogy-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px}#pedagogy-panel .pedagogy-stat{padding:10px;border:1px solid #d5e0e6;border-radius:10px}#pedagogy-panel .pedagogy-stat strong{display:block;font-size:1.35rem}#pedagogy-panel .pedagogy-review{border-top:1px solid #d5e0e6;padding:8px 0}#pedagogy-panel .pedagogy-lesson{display:inline-block;margin:4px;padding:5px 9px;border-radius:8px;background:#ecf0f3}';
  document.head.append(css);
  const node=(tag,text,className)=>{const e=document.createElement(tag);e.textContent=text;if(className)e.className=className;return e};
  const owned = rows => (rows||[]).filter(row => row && typeof row === 'object');
  const levelLabel = level => level == null ? 'Non mesurée' : 'Niveau '+level+'/5';
  const priorityRank = v => (v === 'Très haute'?0:v === 'Haute'?1:v === 'Moyenne'?2:3);
  const shownDate = date => {if(!date)return 'À planifier';const d=new Date(date+'T12:00:00');return isNaN(d.getTime()) ? 'À planifier' : d.toLocaleDateString('fr-FR')};
  let loading = false;
  async function load(){
    if(loading || typeof client === 'undefined' || !client) return;
    loading=true;refresh.disabled=true;status.textContent='Chargement de la progression…';
    try {
      const sessionInfo=await client.auth.getSession();
      if(sessionInfo.error) throw sessionInfo.error;
      if(!sessionInfo.data?.session){panel.hidden=true;return}
      panel.hidden=false;
      const [itemsR, lessonsR, masteryR, reviewsR, correctionsR, sessionsR] = await Promise.all([
        client.from('korean_learning_items').select('item_id,item_type,expression,source_status,teaching_stage').order('item_id'),
        client.from('korean_lesson_progress').select('lesson_number,title,source_status,mastery_level').order('lesson_number'),
        client.from('korean_item_mastery').select('item_id,mastery_level,independent_successes,assisted_successes,knowledge_errors'),
        client.from('korean_review_plan').select('item_id,priority,reason,due_on,initial_review_hint'),
        client.from('korean_corrections').select('correction_id,verdict,corrected_at').order('corrected_at',{ascending:false}).limit(150),
        client.from('korean_responses').select('session_id,session_title,updated_at,answers').order('updated_at',{ascending:false}).limit(20)
      ]);
      for(const result of [itemsR,lessonsR,masteryR,reviewsR,correctionsR,sessionsR]) if(result.error) throw result.error;
      const items=owned(itemsR.data),lessons=owned(lessonsR.data),levels=owned(masteryR.data),reviews=owned(reviewsR.data),corrections=owned(correctionsR.data),sessions=owned(sessionsR.data);
      const itemById=new Map(items.map(item=>[item.item_id,item]));
      const masteryById=new Map(levels.map(item=>[item.item_id,item]));
      const measured=levels.filter(item=>item.mastery_level!==null && item.mastery_level!==undefined);
      const next = document.createDocumentFragment();
      const stats=node('div','', 'pedagogy-stats');
      for(const pair of [
        [lessons.filter(l=>l.source_status==='Terminée').length+'/'+lessons.length,'Leçons terminées'],
        [items.filter(i=>i.teaching_stage==='practiced').length,'Notions pratiquées (historique)'],
        [measured.length,'Maîtrises évaluées'],
        [corrections.length,'Corrections récentes'],
        [reviews.length,'Rappels planifiés / à planifier']]){
          const block=node('div','', 'pedagogy-stat');block.append(node('strong',String(pair[0])),node('span',pair[1]));stats.append(block);
      }
      next.append(stats);
      const lessonSection=node('section','');
      lessonSection.append(node('h3','Leçons'));
      for(const lesson of lessons){
        const label='L'+lesson.lesson_number+' — '+lesson.title+' · '+lesson.source_status;
        const el=node('span',label,'pedagogy-lesson');
        el.title='Maîtrise évaluée : '+levelLabel(lesson.mastery_level);
        lessonSection.append(el);
      }
      next.append(lessonSection);
      const reviewSection=node('section','');
      reviewSection.append(node('h3','Révisions prioritaires'));
      const upcoming=[...reviews].sort((a,b)=>{
        const pa=priorityRank(a.priority),pb=priorityRank(b.priority);
        if(pa!==pb)return pa-pb;
        return (a.due_on||'9999').localeCompare(b.due_on||'9999');
      }).slice(0,8);
      if(!upcoming.length)reviewSection.append(node('p','Aucun rappel enregistré pour le moment.'));
      for(const review of upcoming){
        const item=itemById.get(review.item_id);
        const mastery=masteryById.get(review.item_id);
        const row=node('div','', 'pedagogy-review');
        row.append(node('strong',item?.expression||review.item_id));
        row.append(node('p',(review.priority||'Routine')+' · '+levelLabel(mastery?.mastery_level)+' · '+shownDate(review.due_on)));
        if(review.reason)row.append(node('p',review.reason));
        reviewSection.append(row);
      }
      next.append(reviewSection);
      const historySection=node('section','');
      historySection.append(node('h3','Historique de mes séances'));
      if(!sessions.length)historySection.append(node('p','Aucune séance enregistrée dans Supabase pour le moment.','notice'));
      for(const saved of sessions){
        const responses=saved.answers?.responses||{};
        const questions=saved.answers?.questions||[];
        const completed=Object.values(responses).filter(v=>v!==null&&v!==undefined&&String(v).trim()!=='').length;
        const row=document.createElement('details');
        const summary=document.createElement('summary');
        const date=saved.updated_at ? new Date(saved.updated_at).toLocaleDateString('fr-FR') : 'Date inconnue';
        summary.textContent=(saved.session_title||saved.session_id)+' · '+date+' · '+completed+' réponse(s)';
        row.append(summary);
        for(const q of questions){
          const value=responses[q.id];
          const options=q.audioChoices||q.choices;
          const text=value===undefined||value===null||String(value).trim()===''?'Non répondu':options?(options[Number(value)]||'Réponse invalide'):String(value);
          row.append(node('p',q.prompt+' — '+text));
        }
        historySection.append(row);
      }
      next.append(historySection);
      const totals=node('p','Niveaux évalués : '+measured.length+' / '+items.length+'. Les exemples et mentions sans pratique confirmée restent sans note.','notice');
      next.append(totals);
      details.replaceChildren(next);status.textContent='Progression chargée depuis Supabase.';
    }catch(error){status.textContent='Progression indisponible : '+(error?.message||'erreur de connexion');}
    finally{loading=false;refresh.disabled=false;}
  }
  refresh.addEventListener('click',load);
  if(typeof client==='undefined' || !client){
    panel.hidden=true;return;
  }
  client.auth.onAuthStateChange((_event,current)=>{panel.hidden=!current;if(current)window.setTimeout(load,0)});
  client.auth.getSession().then(result=>{
    const current=result?.data?.session;panel.hidden=!current;if(current)load();
  }).catch(()=>{panel.hidden=true});
})();