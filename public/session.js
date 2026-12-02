// Génération pure, déterministe et donc testable d'une séance quotidienne.
const seeded=(date,id)=>{let n=2166136261;for(const char of `${date}:${id}`)n=Math.imul(n^char.charCodeAt(0),16777619);return (n>>>0)/4294967296};
export function selectDailySets({date,sets,reviewByConcept={},count=4}){
  const dueScore=set=>Math.min(...set.questions.map(q=>{const records=(q.concepts||[set.id]).map(c=>reviewByConcept[c]).filter(Boolean);return records.length?Math.min(...records.map(r=>r.due<=date?-2:Date.parse(r.due))):-1}));
  const ordered=[...sets].sort((a,b)=>dueScore(a)-dueScore(b)||seeded(date,a.id)-seeded(date,b.id));
  const selected=[];
  for(const matcher of [set=>set.type==='listening'||set.type==='audio-choice',set=>set.type==='reading']){const candidate=ordered.find(matcher);if(candidate)selected.push(candidate)}
  for(const set of ordered)if(selected.length<count&&!selected.includes(set))selected.push(set);
  return selected.slice(0,count).map(set=>set.id);
}
