// La correction est volontairement explicite : aucune distance d'édition ni IA
// n'est utilisée pour transformer une réponse inconnue en « correcte ».
export function norm(text){
  return String(text??'').normalize('NFC').trim().replace(/\s+/gu,' ').replace(/\s*[.!?。！？]+\s*$/gu,'');
}

const same=(a,b)=>norm(a)===norm(b);

export function evaluateAnswer(question, answer, {assisted=false}={}){
  const expected=question.choices ? question.choices[question.correct] : (question.accepted||[])[0]||'';
  let kind='needs-review';
  let correct=false;
  if(question.choices){
    correct=String(answer)===String(question.correct);
    kind=correct?'correct':(question.distractorKinds?.[Number(answer)]||'needs-review');
  }else if((question.accepted||[]).some(a=>same(a,answer))){
    correct=true;
    kind=same(question.accepted[0],answer)?'correct':'variant';
  }else{
    const known=[...(question.commonMistakes||[]),...(question.typoVariants||[]).map(answer=>({answer,kind:'typo'}))];
    const match=known.find(item=>same(item.answer,answer));
    if(match) kind=match.kind;
  }
  if(assisted&&correct) return {kind:'assisted',correct:true,expected};
  return {kind,correct,expected};
}

export function judge(question,answer){ return evaluateAnswer(question,answer).correct; }

export function scheduleNext(previous,passed,iso){
  const interval=passed?Math.min(30,Math.max(1,Math.round((previous?.interval||0)*2.1)||1)):1;
  const [y,m,d]=iso.split('-').map(Number);
  const dt=new Date(Date.UTC(y,m-1,d+interval));
  return {interval,due:dt.toISOString().slice(0,10)};
}

export function updateConceptReview(previous, outcome, iso){
  const passed=outcome==='correct'||outcome==='variant';
  const scheduled=scheduleNext(previous,passed,iso);
  return {...scheduled,attempts:(previous?.attempts||0)+1,successes:(previous?.successes||0)+(passed?1:0),lapses:(previous?.lapses||0)+(passed?0:1),lastOutcome:outcome,lastPracticed:iso};
}
