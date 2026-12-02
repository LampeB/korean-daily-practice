// Normalisations explicites : pas de similarité approximative.
export function norm(text){
  return String(text??'').normalize('NFC').trim().replace(/\s+/gu,' ').replace(/\s*[.!?。！？]+\s*$/gu,'');
}
export function judge(question,answer){
  if(question.choices)return String(answer)===String(question.correct);
  return (question.accepted||[]).some(a=>norm(a)===norm(answer));
}
export function scheduleNext(previous,passed,iso){
  const interval=passed?Math.min(30,Math.max(1,Math.round((previous?.interval||0)*2.1)||1)):1;
  const [y,m,d]=iso.split('-').map(Number);
  const dt=new Date(Date.UTC(y,m-1,d+interval));
  return {interval,due:dt.toISOString().slice(0,10)};
}
