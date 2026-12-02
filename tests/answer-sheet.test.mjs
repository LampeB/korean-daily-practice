import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeAnswerSheet} from '../public/answer-sheet.js';
test('exporte les réponses enregistrées ou en brouillon sans déclarer de corrigé',()=>{
 const sets=[{id:'one',title:'Écoute',questions:[{id:'q',prompt:'Je peux y aller',choices:['갈 수 있어요','가고 싶어요'],correct:0}]},{id:'two',title:'Traduction',questions:[{id:'q2',prompt:'Bonjour',accepted:['안녕하세요']}]}];
 const result=makeAnswerSheet('2026-12-02',sets,{'2026-12-02:one':{q:'1',__help:{q:true}}},[]);
 assert.match(result,/Réponse : 가고 싶어요/);assert.match(result,/Aide utilisée : oui/);assert.match(result,/Réponse : Non répondu/);assert.doesNotMatch(result,/Réponse correcte/);
});
