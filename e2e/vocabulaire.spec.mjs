import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const file=new URL('../seances/vocabulaire.html',import.meta.url);
const jsfile=new URL('../seances/vocabulaire.js',import.meta.url);
const data={
  korean_learning_items:[
    {item_id:'V005',expression:'친구',meaning:'Ami',category:'personnes',source_status:'Pratiqué',teaching_stage:'practiced'},
    {item_id:'V008',expression:'동생',meaning:'Frère ou sœur plus jeune',category:'famille',source_status:'Présenté',teaching_stage:'introduced'},
    {item_id:'V029',expression:'짐',meaning:'Bagages',category:'objets',source_status:'Mention seule',teaching_stage:'mentioned'},
    {item_id:'V027',expression:'물',meaning:'Eau',category:'boissons',source_status:'Pratiqué',teaching_stage:'practiced'}
  ],
  korean_item_mastery:[{item_id:'V027',mastery_level:4}],
  korean_vocab_candidates:[
    {candidate_id:'B-001',expression:'아침',meaning_fr:'Matin',category:'temps',suggested_track:'Débutant 1',priority:1},
    {candidate_id:'B-002',expression:'병원',meaning_fr:'Hôpital',category:'lieux',suggested_track:'Débutant 2',priority:2}
  ],
  korean_nikl_lexicon:[
    {entry_id:'NIKL-A-0001',word_original:'가게',word_surface:'가게',part_of_speech:'명사',explanation_ko:'에 가다',frequency_rank:1195,nikl_stage:'A'},
    {entry_id:'NIKL-A-0002',word_original:'가다01',word_surface:'가다',part_of_speech:'동사',explanation_ko:'학교에',frequency_rank:25,nikl_stage:'A'}
  ]
};
async function setup(page,auth){
  const html=await readFile(file,'utf8');
  const js=await readFile(jsfile,'utf8');
  const mock=[
    'let client={auth:{getSession:async()=>({data:{session:'+(auth?'{user:{id:"test"}}':'null')+'}}),',
    'onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},',
    'from(table){return {select(){const self=this;self.eq=()=>self;self.order=()=>self;',
    'self.then=(resolve,reject)=>Promise.resolve({data:window.__vocabFixture[table]||[],error:null}).then(resolve,reject);return self;}}}};',
    'document.getElementById("auth-gate").hidden='+String(auth)+';',
    'document.getElementById("app-content").hidden='+String(!auth)+';'
  ].join('');
  await page.route('**/style.css',route=>route.fulfill({body:'',contentType:'text/css'}));
  await page.route('**/portal-auth.js',route=>route.fulfill({body:mock,contentType:'application/javascript'}));
  await page.route('**/vocabulaire.js',route=>route.fulfill({body:js,contentType:'application/javascript'}));
  await page.route('**/supabase-config.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.route('**/cdn.jsdelivr.net/**',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.addInitScript({content:'window.__vocabFixture='+JSON.stringify(data)+';'});
  await page.goto('/');
  await page.setContent(html,{waitUntil:'load'});
}

test('vocabulary distinguishes practiced, merely mentioned, confirmed mastery and future words',async({page})=>{
  await setup(page,true);
  await expect(page.getByRole('heading',{name:'Mon vocabulaire'})).toBeVisible();
  await expect(page.locator('.vocab-word')).toHaveCount(8);
  await expect(page.locator('#vocab-summary')).toContainText('4');
  await expect(page.locator('#vocab-summary')).toContainText('2');
  await expect(page.locator('#vocab-list')).toContainText('친구');
  await expect(page.locator('#vocab-list')).toContainText('짐');
  await expect(page.locator('#vocab-list')).toContainText('À découvrir — pas encore enseigné');
  await page.locator('#vocab-filter').selectOption('mastered');
  await expect(page.locator('.vocab-word')).toHaveCount(1);
  await expect(page.locator('#vocab-list')).toContainText('물');
  await expect(page.locator('#vocab-list')).not.toContainText('짐');
  await page.locator('#vocab-filter').selectOption('candidates');
  await expect(page.locator('.vocab-word')).toHaveCount(2);
  await page.locator('#vocab-track').selectOption('Débutant 1');
  await expect(page.locator('.vocab-word')).toHaveCount(1);
  await expect(page.locator('#vocab-list')).toContainText('아침');
  await page.locator('#vocab-filter').selectOption('reference');
  await expect(page.locator('.vocab-word')).toHaveCount(2);
  await expect(page.locator('#vocab-list')).toContainText('가게');
  await expect(page.locator('#vocab-list')).toContainText('Glose source');
});

test('vocabulary search and authentication do not display private data without login',async({page})=>{
  await setup(page,true);
  await page.locator('#vocab-search').fill('hôpital');
  await expect(page.locator('.vocab-word')).toHaveCount(1);
  await expect(page.locator('#vocab-list')).toContainText('병원');
  await setup(page,false);
  await expect(page.locator('#app-content')).toBeHidden();
});

test('candidate schema restricts changes to privileged service and does not change mastery',async()=>{
  const sql=await readFile(new URL('../supabase/migrations/20261202204500_vocabulary_candidates.sql',import.meta.url),'utf8');
  expect(sql).toContain('enable row level security');
  expect(sql).toContain('grant select on public.korean_vocab_candidates to authenticated');
  expect(sql).toContain('revoke all on public.korean_vocab_candidates from anon,authenticated');
  expect(sql).not.toContain('create trigger');
});