import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('enregistre les réponses pour le professeur et confirme seulement après succès',async({page})=>{
 const html=await readFile(new URL('../seances/index.html',import.meta.url),'utf8');
 const code=await readFile(new URL('../seances/supabase-save.js',import.meta.url),'utf8');
 const mock=`window.savedRows=[];window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'test-user'}}}}),getUser:async()=>({data:{user:{id:'test-user'}}}),onAuthStateChange:()=>{},signOut:async()=>{},signInWithOtp:async()=>({error:null})},from:()=>({upsert:async(row)=>{window.savedRows.push(row);return {error:null}}})})};`;
 const content=html.replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script src="./supabase-save.js"></script>',`<script>${mock}</script><script>${code}</script>`);
 await page.goto('/');await page.setContent(content);
 await page.getByLabel('Réponse à la question 9').fill('어제 집에서 책을 읽었어요');
 await page.getByRole('button',{name:'Enregistrer mes réponses'}).click();
 await expect(page.locator('#status')).toContainText('Réponses enregistrées');
 const rows=await page.evaluate(()=>window.savedRows);
 expect(rows).toHaveLength(1);expect(rows[0].answers.responses.w1).toBe('어제 집에서 책을 읽었어요');
});
test('ne prétend pas avoir enregistré quand Supabase refuse',async({page})=>{
 const html=await readFile(new URL('../seances/index.html',import.meta.url),'utf8');
 const code=await readFile(new URL('../seances/supabase-save.js',import.meta.url),'utf8');
 const mock=`window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{}}}),getUser:async()=>({data:{user:{id:'test-user'}}}),onAuthStateChange:()=>{}},from:()=>({upsert:async()=>({error:{message:'Accès refusé'}})})})};`;
 const content=html.replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script src="./supabase-save.js"></script>',`<script>${mock}</script><script>${code}</script>`);
 await page.goto('/');await page.setContent(content);
 await page.getByRole('button',{name:'Enregistrer mes réponses'}).click();
 await expect(page.locator('#status')).toContainText('Échec de la sauvegarde : Accès refusé');
});
