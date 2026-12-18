import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const file=new URL('../seances/tuteur.html',import.meta.url);
const jsfile=new URL('../seances/tuteur.js',import.meta.url);

// Faux client Supabase : enregistre les appels à la fonction korean-tutor et renvoie des réponses fixes.
const mock=`
window.__calls=[];
let client={
 auth:{getSession:async()=>({data:{session:{user:{id:'test'}}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
 from(){const self={};self.select=()=>self;self.eq=()=>self;self.order=()=>self;self.limit=()=>self;
  self.then=(res,rej)=>Promise.resolve({data:window.__history||[],error:null}).then(res,rej);return self;},
 functions:{invoke:async(name,{body})=>{window.__calls.push({name,body});
  if(body.mode==='exercises')return {data:{set_id:'set-1',titre:'Particules et permissions',exercices:[
   {type:'choix',notion:'G05 에/에서',consigne:'Complète : 집___ 책을 읽어요.',texte:'집___ 책을 읽어요.',audio:'',choix:['에','에서','한테']},
   {type:'ecrit',notion:'G12 -(으)면 안 돼요',consigne:'Traduis : « Il est interdit de manger ici. »',texte:'',audio:'',choix:[]},
   {type:'ecoute',notion:'G10 -아/어도 돼요',consigne:'Que peut-on faire ?',texte:'',audio:'여기서 물을 마셔도 돼요.',choix:['Boire de l\\'eau','Manger','Dormir']}]},error:null};
  if(body.mode==='correct'){
   if(body.index===0)return {data:{verdict:'correct',reponse:'에서',feedback:'On utilise 에서 pour le lieu d\\'une action.',tags:[],audio:''},error:null};
   return {data:{verdict:'presque',reponse:'여기서 먹으면 안 돼요.',feedback:'여기서 먹으면 안 돼요.\\nAttention à l\\'espace.',tags:['espacement'],audio:''},error:null};}
  if(body.mode==='chat')return {data:{reply:'**에** indique la destination, **에서** le lieu de l\\'action :\\n- 학교에 가요.\\n- 학교에서 공부해요.'},error:null};
  return {data:null,error:{message:'mode inconnu'}};}}
};
document.getElementById('auth-gate').hidden=true;
document.getElementById('app-content').hidden=false;
`;

async function setup(page){
 const html=await readFile(file,'utf8');
 const js=await readFile(jsfile,'utf8');
 for(const asset of ['style.css','tuteur.css'])await page.route('**/'+asset,route=>route.fulfill({body:'',contentType:'text/css'}));
 await page.route('**/portal-auth.js',route=>route.fulfill({body:mock,contentType:'application/javascript'}));
 await page.route('**/tuteur.js',route=>route.fulfill({body:js,contentType:'application/javascript'}));
 await page.route('**/audio-player.js',route=>route.fulfill({body:'window.KoreanAudio={play:(t)=>{window.__played=t}};',contentType:'application/javascript'}));
 for(const asset of ['supabase-config.js','audio-manifest.js'])await page.route('**/'+asset,route=>route.fulfill({body:'',contentType:'application/javascript'}));
 await page.route('**/cdn.jsdelivr.net/**',route=>route.fulfill({body:'',contentType:'application/javascript'}));
 await page.goto('/');
 await page.setContent(html,{waitUntil:'load'});
}

test('generates an adaptive series, grades choices and written answers',async({page})=>{
 await setup(page);
 await page.locator('#gen-focus').selectOption('libre');
 await page.locator('#gen-theme').fill('les particules');
 await page.getByRole('button',{name:'Créer ma série'}).click();
 await expect(page.getByRole('heading',{name:'Particules et permissions'})).toBeVisible();
 await expect(page.locator('.exercise')).toHaveCount(3);
 expect(await page.evaluate(()=>window.__calls[0].body)).toEqual({mode:'exercises',focus:'les particules',count:6});
 // Le texte de l'écoute reste masqué avant correction.
 await expect(page.locator('#exercise-list')).not.toContainText('여기서 물을');
 const first=page.locator('.exercise').nth(0);
 await first.getByRole('button',{name:'에서'}).click();
 await first.getByRole('button',{name:'Vérifier'}).click();
 await expect(first.locator('.ex-feedback')).toContainText('Juste');
 const second=page.locator('.exercise').nth(1);
 await second.locator('textarea').fill('여기서 먹으면안 돼요');
 await second.getByRole('button',{name:'Vérifier'}).click();
 await expect(second.locator('.ex-feedback.presque')).toContainText('Réponse attendue : 여기서 먹으면 안 돼요.');
 await expect(page.locator('.series-summary')).toHaveText('2 / 3 corrigés · 1 juste');
 const third=page.locator('.exercise').nth(2);
 await third.getByRole('button',{name:/Écouter/}).click();
 expect(await page.evaluate(()=>window.__played)).toBe('여기서 물을 마셔도 돼요.');
 // « Demander à Claude » ouvre le chat avec le contexte de l'exercice.
 await second.getByRole('button',{name:'Demander à Claude'}).click();
 await expect(page.locator('#panel-chat')).toBeVisible();
 await expect(page.locator('#chat-input')).toHaveValue(/J'ai répondu : « 여기서 먹으면안 돼요 »/);
});

test('chat sends messages to Claude and renders the reply safely',async({page})=>{
 await setup(page);
 await page.getByRole('tab',{name:'Discuter avec Claude'}).click();
 await expect(page.locator('#chat-log')).toContainText('안녕하세요');
 await page.locator('#chat-input').fill('<b>Différence</b> entre 에 et 에서 ?');
 await page.getByRole('button',{name:'Envoyer'}).click();
 await expect(page.locator('.msg.assistant li')).toHaveCount(2);
 await expect(page.locator('.msg.user').last()).toHaveText('<b>Différence</b> entre 에 et 에서 ?');
 const body=await page.evaluate(()=>window.__calls.at(-1).body);
 expect(body.mode).toBe('chat');
 expect(body.conversation_id).toMatch(/^[0-9a-f-]{36}$/);
});
