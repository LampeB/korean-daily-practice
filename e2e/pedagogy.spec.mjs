import {test, expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const main=new URL('../seances/progression.html',import.meta.url);
const dashboard=new URL('../seances/progression.js',import.meta.url);

const fixtures={
  korean_learning_items:[
    {item_id:'G06',item_type:'grammar',expression:'한테/에게',source_status:'Fragile',teaching_stage:'practiced'},
    {item_id:'V029',item_type:'vocabulary',expression:'짐',source_status:'Mention seule',teaching_stage:'mentioned'}
  ],
  korean_lesson_progress:[
    {lesson_number:1,title:'Particules',source_status:'Terminée',mastery_level:null},
    {lesson_number:15,title:'Évaluation',source_status:'En cours (pause)',mastery_level:null}
  ],
  korean_item_mastery:[{item_id:'G06',mastery_level:2,independent_successes:2,assisted_successes:1,knowledge_errors:1}],
  korean_review_plan:[{item_id:'G06',priority:'Très haute',reason:'Rappel différé',due_on:'2026-12-05'}],
  korean_corrections:[{correction_id:1,verdict:'correct',corrected_at:'2026-12-02T18:00:00Z'}],
  korean_responses:[{session_id:'a',session_title:'Une séance',updated_at:'2026-12-02T18:00:00Z',answers:{responses:{x:'test'},questions:[{id:'x',prompt:'Question'}]}}]
};
const fakeClient=authenticated=>[
  'let client={auth:{getSession:async()=>({data:{session:'+(authenticated?'{user:{id:"test"}}':'null')+'}}),',
  'onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},',
  'from(table){return {select(){const self=this;self.order=()=>self;self.limit=()=>self;',
  'self.then=(resolve,reject)=>Promise.resolve({data:window.__pedagogyFixtures[table]||[],error:null}).then(resolve,reject);return self;}}}};',
  'document.getElementById("auth-gate").hidden='+String(authenticated)+';',
  'document.getElementById("app-content").hidden='+String(!authenticated)+';'
].join('');

async function loadMock(page,authenticated){
  const html=await readFile(main,'utf8');
  const js=await readFile(dashboard,'utf8');
  await page.route('**/style.css',route=>route.fulfill({body:'',contentType:'text/css'}));
  await page.route('**/progression.js',route=>route.fulfill({body:js,contentType:'application/javascript'}));
  await page.route('**/portal-auth.js',route=>route.fulfill({body:fakeClient(authenticated),contentType:'application/javascript'}));
  await page.route('**/supabase-config.js',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.route('**/cdn.jsdelivr.net/**',route=>route.fulfill({body:'',contentType:'application/javascript'}));
  await page.addInitScript({content:'window.__pedagogyFixtures='+JSON.stringify(fixtures)+';'});
  await page.goto('/');
  await page.setContent(html,{waitUntil:'load'});
}

test('connected student sees read-only progress, lessons, reviews and answer history',async({page})=>{
  await loadMock(page,true);
  await expect(page.getByRole('heading',{name:'Progression pédagogique'})).toBeVisible();
  await expect(page.locator('#pedagogy-panel')).toContainText('1/2');
  await expect(page.locator('#pedagogy-panel')).toContainText('Maîtrises évaluées');
  await expect(page.locator('#pedagogy-panel')).toContainText('한테/에게');
  await expect(page.locator('#pedagogy-panel')).toContainText('Niveau 2/5');
  await expect(page.locator('#pedagogy-panel')).toContainText('Historique de mes séances');
  await expect(page.locator('#pedagogy-panel')).toContainText('Une séance');
  await page.getByRole('button',{name:'Actualiser ma progression'}).click();
  await expect(page.locator('#pedagogy-panel')).toContainText('Progression chargée depuis Supabase.');
});

test('pedagogical history is hidden from visitors without a session',async({page})=>{
  await loadMock(page,false);
  await expect(page.locator('#pedagogy-panel')).toBeHidden();
  await expect(page.locator('#app-content')).toBeHidden();
});

test('exercises remain focused, no dashboard nor personal history on exercise sheet',async()=>{
  for(const name of ['index.html','modele.html']){
    const html=await readFile(new URL('../seances/'+name,import.meta.url),'utf8');
    expect(html).not.toContain('<script src="./progression.js"></script>');
    expect(html).toContain('href="./progression.html"');
    expect(html).toContain('href="./vocabulaire.html"');
  }
  const mainHtml=await readFile(main,'utf8');
  expect(mainHtml).toContain('<script src="./progression.js"></script>');
});

test('schema forbids client-side pedagogy writes and excludes made-up legacy mastery',async()=>{
  const sql=await readFile(new URL('../supabase/migrations/20261202190000_pedagogical_progress.sql',import.meta.url),'utf8');
  for(const name of ['korean_learning_items','korean_lesson_progress','korean_learning_evidence','korean_item_mastery','korean_review_plan','korean_corrections'])expect(sql).toContain('public.'+name);
  expect(sql).toContain('revoke all on public.%I from anon, authenticated');
  expect(sql).toContain("grant select on public.%I to authenticated");
  expect(sql).toContain("if not found or stage not in ('introduced','practiced')");
});