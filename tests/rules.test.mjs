import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const rules=await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
test('les règles Cloud Firestore sont fermées par défaut et liées à l’UID',()=>{assert.match(rules,/request\.auth\.uid == userId/);assert.match(rules,/email_verified == true/);assert.match(rules,/match \/\{document=\*\*\} \{ allow read, write: if false; \}/);assert.doesNotMatch(rules,/allow read, write: if true/)});
