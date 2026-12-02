/* Login gate for Progression and Vocabulaire. Never handles exercise answers. */
const authGate=document.getElementById('auth-gate');
const appContent=document.getElementById('app-content');
const authStatus=document.getElementById('auth-status');
const portalConfig=window.KOREAN_SUPABASE_CONFIG;
let client=null;
function setPortalSession(current){
  authGate.hidden=!!current;
  appContent.hidden=!current;
  if(!current)authStatus.textContent='Connecte-toi pour consulter ton espace personnel.';
}
try{
  if(!window.supabase?.createClient||!portalConfig?.url||!portalConfig?.anon)throw Error('Configuration du service indisponible');
  client=window.supabase.createClient(portalConfig.url,portalConfig.anon);
  client.auth.onAuthStateChange((_event,current)=>setPortalSession(current));
  client.auth.getSession().then(({data,error})=>{
    if(error)throw error;
    setPortalSession(data?.session||null);
  }).catch(()=>{setPortalSession(null);authStatus.textContent='Connexion indisponible. Recharge la page.'});
}catch(error){
  setPortalSession(null);
  authStatus.textContent='Service indisponible : '+(error.message||'erreur de connexion');
}
const loginForm=document.getElementById('auth-form');
if(loginForm) loginForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!client)return;
  const email=document.getElementById('save-email').value.trim();
  const password=document.getElementById('save-password').value;
  const button=document.getElementById('password-login');
  button.disabled=true;
  authStatus.textContent='Connexion en cours…';
  try {
    const {data,error}=await client.auth.signInWithPassword({email,password});
    if(error)throw error;
    document.getElementById('save-password').value='';
    setPortalSession(data?.session||null);
  }catch(error){authStatus.textContent='Connexion impossible : '+(error.message||'erreur');}
  finally{button.disabled=false}
});
const signOut=document.getElementById('portal-signout');
if(signOut)signOut.addEventListener('click',async()=>{
  if(!client)return;
  const {error}=await client.auth.signOut();
  if(error){authStatus.textContent='Déconnexion impossible : '+error.message;return}
  setPortalSession(null);
});
