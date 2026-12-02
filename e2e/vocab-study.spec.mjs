import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const file=new URL('../seances/vocabulaire.html',import.meta.url);
const jsfile=new URL('../seances/vocab-study.js',import.meta.url);
const oldVocab=[
 ['V007','부모님','parents','Fragile'],['V012','도서관','bibliothèque','À consolider'],
 ['V026','책','livre','Pratiqué'],['V027','물','eau','Pratiqué'],
 ['V011','집','maison','Pratiqué'],['V005','친구','ami','Pratiqué'],
 ['V015','공원','parc','À consolider'],['V016','지하철','métro','Pratiqué'],
 ['V017','역','station','Pratiqué'],['V013','학교','école','Pratiqué'],
 ['V083','카페','café','Pratiqué'],['V034','한국어','langue coréenne','Pratiqué'],
 ['V035','오늘',"aujourd'hui",'Pratiqué'],['V036','내일','demain','Pratiqué'],
 ['V037','어제','hier','Pratiqué'],['V042','가다','aller','Pratiqué']
].map(([item_id,expression,meaning,source_status])=>({
 item_id,expression,meaning,source_status,teaching_stage:'practiced',category:'test'
}));
const candidates=[
 {candidate_id:'B-001',expression:'아침',meaning_fr:'matin',category:'temps',priority:1},
 {candidate_id:'B-002',expression:'버스',meaning_fr:'bus',category:'transports',priority:2},
 {candidate_id:'B-003',expression:'듣다',meaning_fr:'écouter',category:'actions',priority:3},
 {candidate_id:'B-004',expression:'병원',meaning_fr:'hôpital',category:'lieux',priority:4},
 {candidate_id:'B-005',expression:'월요일',meaning_fr:'lundi',category:'temps',priority:5}
];
const states=[
 {source_type:'candidate',source_id:'B-001',attempts:3,failures:2,helped_attempts:0,consecutive_successes:0,due_on:'2026-12-01',last_studied_at:'2026-12-01T10:00:00Z'}
];
async function setup(page){
 const html=await readFile(file,'utf8');
 const js=await readFile(jsfile,'utf8');
 const mock=String.raw`
   window.__attempts=[];window.__introductions=[];
   let client={
    auth:{getSession:async()=>({data:{session:{user:{id:"owner"}}}}),onAuthStateChange:()=>{}},
    from(table){return{
      select(){const obj=this;obj.order=()=>obj;obj.eq=()=>obj;obj.then=(resolve,reject)=>Promise.resolve({
        data:table==='korean_vocab_candidates'?window.__candidates:
        table==='korean_learning_items'?window.__registry:
        table==='korean_vocab_study_state'?window.__states:
        table==='korean_vocab_introductions'?window.__introductions:[],error:null
      }).then(resolve,reject);return obj},
      insert:async payload=>{
        const values=Array.isArray(payload)?payload:[payload];
        if(table==='korean_vocab_introductions')window.__introductions.push(...values);
        if(table==='korean_vocab_study_attempts')window.__attempts.push(...values);
        return {error:null};
      }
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
 await page.addInitScript({content:
   'window.__candidates='+JSON.stringify(candidates)+';window.__registry='+JSON.stringify(oldVocab)+
   ';window.__states='+JSON.stringify(states)+';'});
 await page.goto('/');await page.setContent(html,{waitUntil:'load'});
 await expect(page.getByRole('button',{name:'Réviser mon vocabulaire'})).toBeEnabled();
}

test('multiple consecutive vocabulary review sessions contain zero new words',async({page})=>{
 await setup(page);
 await expect(page.locator('#vocab-study-status')).toContainText('mots déjà étudiés');
 await page.getByRole('button',{name:'Réviser mon vocabulaire'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 24');
 await expect(page.locator('#vocab-study-card')).not.toContainText('Nouveau mot');
 const options=page.locator('.study-responses input[type=radio]');
 await options.last().check();
 await page.getByRole('button',{name:'Valider ma réponse'}).click();
 await expect(page.locator('.study-feedback')).toContainText('enregistrée dans Supabase');
 await page.getByRole('button',{name:'Réviser mon vocabulaire'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 24');
 await page.getByRole('button',{name:'Réviser mon vocabulaire'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 24');
 expect(await page.evaluate(()=>window.__introductions)).toHaveLength(0);
 const attempts=await page.evaluate(()=>window.__attempts);
 expect(attempts).toHaveLength(1);
 expect(['registry','candidate']).toContain(attempts[0].source_type);
 expect(attempts[0].source_type==='registry'||attempts[0].source_id==='B-001').toBe(true);
});

test('changing review size selects more previously studied words without introducing any',async({page})=>{
 await setup(page);
 await page.locator('#vocab-session-size').selectOption('16');
 await page.getByRole('button',{name:'Réviser mon vocabulaire'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 32');
 expect(await page.evaluate(()=>window.__introductions)).toHaveLength(0);
});

test('only deliberate new-word lessons introduce three curated words; review mode remains separate',async({page})=>{
 await setup(page);
 await page.getByRole('button',{name:'Apprendre de nouveaux mots (leçon distincte)'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Nouveau mot 1 / 3');
 const introduced=await page.evaluate(()=>window.__introductions);
 expect(introduced).toHaveLength(3);
 expect(new Set(introduced.map(x=>x.candidate_id)).size).toBe(3);
 expect(introduced.map(x=>x.candidate_id)).not.toContain('B-001'); // Already studied.
 expect(introduced.every(x=>['B-002','B-003','B-004','B-005'].includes(x.candidate_id))).toBe(true);
 await page.getByRole('button',{name:'Mot suivant'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Nouveau mot 2 / 3');
 await page.getByRole('button',{name:'Mot suivant'}).click();
 await page.getByRole('button',{name:'Commencer les exercices'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 30');
 await page.getByRole('button',{name:'Réviser mon vocabulaire'}).click();
 await expect(page.locator('#vocab-study-card')).toContainText('Question 1 / 24');
 await expect(page.locator('#vocab-study-card')).not.toContainText('Nouveau mot');
 expect(await page.evaluate(()=>window.__introductions)).toHaveLength(3);
});

test('registry review is allowed only for previously practiced words; no automatic teacher mastery',async()=>{
 const migration=await readFile(new URL('../supabase/migrations/20261202223000_review_without_new_words.sql',import.meta.url),'utf8');
 const script=await readFile(jsfile,'utf8');
 expect(migration).toContain("'practiced','introduced'");
 expect(migration).toContain('korean_vocab_introductions');
 expect(migration).toContain("(select auth.uid())=user_id");
 expect(script).toContain("registry.filter(x=>x.teaching_stage==='practiced')");
 expect(script).toContain("sessionType='review';novelties=[]");
 expect(script).not.toContain("korean_item_mastery");
});