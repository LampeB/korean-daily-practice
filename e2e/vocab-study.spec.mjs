import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('daily vocabulary introduces three or fewer words, tests recall and persists attempts independently of mastery',async({page})=>{
  const html=await readFile(new URL('../seances/vocabulaire.html',import.meta.url),'utf8');
  const js=await readFile(new URL('../seances/vocab-study.js',import.meta.url),'utf8');
  const words=[
    {candidate_id:'B-001',expression:'아침',meaning_fr:'Matin',category:'temps',priority:1},
    {candidate_id:'B-002',expression:'병원',meaning_fr:'Hôpital',category:'lieux',priority:2}
  ];
  const mock=String.raw`
    window.__attempts=[];
    let client={
      auth:{getSession:async()=>({data:{session:{user:{id:"owner"}}}}),onAuthStateChange:()=>{}},
      from(table){return{
        select(){const obj=this;obj.order=()=>obj;obj.then=(resolve,reject)=>Promise.resolve({
          data:table==='korean_vocab_candidates'?window.__words:[],error:null
        }).then(resolve,reject);return obj},
        insert:async payload=>{window.__attempts.push(payload);return {error:null}}
      }}
    };
    document.getElementById('auth-gate').hidden=true;
    document.getElementById('app-content').hidden=false;
  `;
  await page.route('**/style.css',route=>route.fulfill({body:'',contentType:'text/css'}));
  await page.route('**/portal-auth.js',route=>route.fulfill({body:mock,contentType:'application/javascript'}));
  await page.route('**/vocabulaire.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.route('**/vocab-study.js',route=>route.fulfill({body:js,contentType:'application/javascript'}));
  await page.route('**/supabase-config.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.route('**/cdn.jsdelivr.net/**',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.addInitScript({content:'window.__words='+JSON.stringify(words)+';'});
  await page.goto('/');await page.setContent(html,{waitUntil:'load'});
  await expect(page.getByRole('button',{name:'Commencer mon entraînement'})).toBeEnabled();
  await page.getByRole('button',{name:'Commencer mon entraînement'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('Découverte 1 / 2');
  await page.getByRole('button',{name:'Mot suivant'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('Découverte 2 / 2');
  await page.getByRole('button',{name:'Passer aux questions'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 6');
  await page.getByLabel('Matin',{exact:true}).check();
  await page.getByRole('button',{name:'Valider ma réponse'}).click();
  await expect(page.locator('.study-feedback')).toContainText('Correct');
  let saved=await page.evaluate(()=>window.__attempts);
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({source_type:'candidate',source_id:'B-001',direction:'KO_FR',is_correct:true,used_help:false});
  await page.getByRole('button',{name:'Question suivante'}).click();
  await page.getByLabel('Hôpital',{exact:true}).check();
  await page.getByRole('button',{name:'Valider ma réponse'}).click();
  await page.getByRole('button',{name:'Question suivante'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('Question 3 / 6');
  await expect(page.locator('#vocab-study-card')).not.toContainText('아침');
  await page.getByRole('button',{name:'Afficher les choix écrits (aide)'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('아침');
  const label=page.locator('.study-responses label').filter({hasText:'아침'});
  await label.locator('input').check();
  await page.getByRole('button',{name:'Valider ma réponse'}).click();
  saved=await page.evaluate(()=>window.__attempts);
  expect(saved).toHaveLength(3);
  expect(saved[2]).toMatchObject({source_id:'B-001',direction:'FR_KO',is_correct:true,used_help:true});
  await page.getByRole('button',{name:'Question suivante'}).click();
  await page.locator('.study-responses input[type=radio]').first().check();
  await page.getByRole('button',{name:'Valider ma réponse'}).click();
  await page.getByRole('button',{name:'Question suivante'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('Question 5 / 6');
  await page.getByRole('textbox',{name:'Ta réponse en coréen'}).fill('아침');
  await page.getByRole('button',{name:'Valider ma réponse'}).click();
  await expect(page.locator('.study-feedback')).toContainText('Correct');
  await page.getByRole('button',{name:'Question suivante'}).click();
  await page.getByRole('textbox',{name:'Ta réponse en coréen'}).fill('병원');
  await page.getByRole('button',{name:'Valider ma réponse'}).click();
  await page.getByRole('button',{name:'Terminer'}).click();
  await expect(page.locator('#vocab-study-card')).toContainText('Entraînement terminé');
  expect((await page.evaluate(()=>window.__attempts))).toHaveLength(6);
  expect(html).not.toContain('service_role');
});

test('official NIKL beginner subset has exactly 982 entries and retains homographs',async()=>{
  const text=await readFile(new URL('../data/nikl_beginner_a.tsv',import.meta.url),'utf8');
  const rows=text.trim().split('\n').map(x=>x.split('\t'));
  expect(rows.shift()).toEqual(['entry_id','word_original','word_surface','part_of_speech','explanation_ko','hanja','frequency_rank','nikl_stage']);
  expect(rows).toHaveLength(982);
  expect(new Set(rows.map(x=>x[0])).size).toBe(982);
  expect(rows.every(x=>x[7]==='A')).toBeTruthy();
  expect(rows.filter(x=>x[2]==='가다').length).toBeGreaterThan(1);
  const migration=await readFile(new URL('../supabase/migrations/20261202211000_nikl_lexicon_and_study.sql',import.meta.url),'utf8');
  expect(migration).toContain('enable row level security');
  expect(migration).toContain('korean_vocab_study_attempts');
  expect(migration).toContain('korean_vocab_study_state');
  expect(migration).not.toContain('korean_item_mastery');
});