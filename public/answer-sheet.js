// Export des réponses telles qu'elles ont été données, sans corrigé automatique.
export function makeAnswerSheet(date, selectedSets, drafts, history){
  const lines=[`# Réponses de coréen — ${date}`,'','Document destiné à la correction par le professeur ou agent.',''];
  for(const set of selectedSets){
    const key=`${date}:${set.id}`;
    const answers=history.find(item=>item.id===key)?.answers||drafts[key]||{};
    lines.push(`## ${set.title}`,'');
    if(set.passage) lines.push(`Texte de référence : ${set.passage}`,'');
    for(const [index,q] of set.questions.entries()){
      const answer=answers[q.id];
      const value=answer===undefined||String(answer).trim()===''?'Non répondu':q.choices?(q.choices[Number(answer)]??'Réponse invalide'):String(answer);
      lines.push(`### ${index+1}. ${q.prompt}`,'',`Réponse : ${value}`,`Aide utilisée : ${answers.__help?.[q.id]?'oui':'non'}`,'');
      if(q.choices) lines.push(`Choix proposés : ${q.choices.map((choice,i)=>`${String.fromCharCode(65+i)}. ${choice}`).join(' | ')}`,'');
    }
  }
  return lines.join('\n');
}
