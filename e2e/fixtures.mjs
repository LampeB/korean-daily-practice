import {readFile} from 'node:fs/promises';
export async function mockSignedIn(page){
 const code=await readFile(new URL('../seances/supabase-save.js',import.meta.url),'utf8');
 const layout=await readFile(new URL('../seances/layout.js',import.meta.url),'utf8');
 await page.route('**/supabase-js@2',route=>route.fulfill({contentType:'application/javascript',body:"window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'test'}}}}),onAuthStateChange:()=>{}},from:()=>({select:()=>({order:async()=>({data:[],error:null})})})})};"}));
 await page.route('**/supabase-save.js',route=>route.fulfill({contentType:'application/javascript',body:code}));
 await page.route('**/layout.js',route=>route.fulfill({contentType:'application/javascript',body:layout}));
}
