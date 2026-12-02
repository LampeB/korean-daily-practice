import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sets} from '../public/content.js';
import {norm,judge,scheduleNext} from '../public/normalize.js';

test('la banque a des sets uniques avec 4 à 5 questions',()=>{
 assert.ok(sets.length>=8);
 assert.equal(new Set(sets.map(s=>s.id)).size,sets.length);
 for(const set of sets){assert.ok(set.questions.length>=4&&set.questions.length<=5,set.id);assert.equal(new Set(set.questions.map(x=>x.id)).size,set.questions.length);for(const q of set.questions){assert.ok(q.prompt);if(q.choices){assert.ok(q.correct>=0&&q.correct<q.choices.length);assert.equal(new Set(q.choices).size,q.choices.length)}else{assert.ok(q.accepted?.length)}}}
});
test('normalisations documentées sans tolérance sémantique',()=>{
 assert.equal(norm('  갈 수 있어요 . '),'갈 수 있어요');
 assert.ok(judge({accepted:['갈 수 있어요']},'갈 수 있어요.'));
 assert.equal(judge({accepted:['갈 수 있어요']},'가도 돼요'),false);
 assert.equal(judge({accepted:['이 책을 주세요']},'이책을 주세요'),false);
});
test('planning de rappel varie selon réussite',()=>{
 assert.deepEqual(scheduleNext(null,true,'2026-11-30'),{interval:1,due:'2026-12-01'});
 assert.deepEqual(scheduleNext({interval:3},true,'2026-11-30'),{interval:6,due:'2026-12-06'});
 assert.deepEqual(scheduleNext({interval:6},false,'2026-11-30'),{interval:1,due:'2026-12-01'});
});
test('écoute masquée dans le schéma jusqu’à correction',()=>{for(const s of sets.filter(s=>s.type==='listening')){assert.ok(s.passage?.length>50);assert.ok(s.questions.every(q=>q.choices))}});
