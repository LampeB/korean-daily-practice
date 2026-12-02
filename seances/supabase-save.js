// La clé anon est publique ; la protection des réponses est assurée par les règles RLS.
const supabaseUrl='https://htqmtnapjmivmrjiasyj.supabase.co';
const supabaseAnon='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh0cW10bmFwam1pdm1yamlhc3lqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjY2NzksImV4cCI6MjExMTgwMjY3OX0.8HLufWoeD_RI-_73yjjhGc3hYQO7mko3wRqjwpJCXrI';
const authGate=document.getElementById('auth-gate');
const appContent=document.getElementById('app-content');
const authStatus=document.getElementById('auth-status');
const saveStatus=document.getElementById('status');
const saveButton=document.createElement('button');
saveButton.type='button';saveButton.textContent='Enregistrer mes réponses';
document.getElementById('export').insertAdjacentElement('beforebegin',saveButton);
const disconnect=document.createElement('button');disconnect.type='button';disconnect.textContent='Se déconnecter';saveButton.insertAdjacentElement('afterend',disconnect);
function showSession(current){authGate.hidden=!!current;appContent.hidden=!current;if(!current){authStatus.textContent='Connecte-toi pour accéder à tes exercices.'}}
let client;
try { client=window.supabase.createClient(supabaseUrl,supabaseAnon); }
catch {authStatus.textContent='Connexion indisponible. Vérifie ta connexion internet et recharge la page.';}
if(client){
 async function loadHistory(){ /* Historique déplacé vers progression.html. */ }

 client.auth.onAuthStateChange((_event,current)=>{showSession(current);if(current)setTimeout(loadHistory,0)});
 client.auth.getSession().then(({data,error})=>{if(error)throw error;showSession(data?.session);if(data?.session)loadHistory()}).catch(()=>{showSession(null);authStatus.textContent='Impossible de vérifier la connexion. Recharge la page.'});
 async function authenticate(create){const email=document.getElementById('save-email').value.trim();const password=document.getElementById('save-password').value;if(!email||!password){authStatus.textContent='Indique ton adresse e-mail et ton mot de passe.';return}const login=document.getElementById('password-login'),signup=document.getElementById('create-account');login.disabled=signup.disabled=true;try{const result=create?await client.auth.signUp({email,password,options:{emailRedirectTo:'https://lampeb.github.io/korean-daily-practice/'}}):await client.auth.signInWithPassword({email,password});if(result.error)throw result.error;document.getElementById('save-password').value='';if(result.data?.session){showSession(result.data.session);loadHistory()}else if(create){authStatus.textContent='Vérifie ta boîte mail et confirme ton adresse, puis connecte-toi.'}else{authStatus.textContent='Connexion impossible. Réessaie.'}}catch(error){authStatus.textContent=(create?'Création du compte impossible : ':'Connexion impossible : ')+(error?.message||'vérifie ta connexion.')}finally{login.disabled=signup.disabled=false}}
 document.getElementById('auth-form').onsubmit=event=>{event.preventDefault();authenticate(false)};
 document.getElementById('create-account').onclick=()=>authenticate(true);
 disconnect.onclick=async()=>{const {error}=await client.auth.signOut();if(error){saveStatus.textContent='Déconnexion impossible : '+error.message;return}showSession(null)};
 saveButton.onclick=async()=>{saveButton.disabled=true;try{const {data:userData,error:userError}=await client.auth.getUser();if(userError||!userData?.user){showSession(null);authStatus.textContent='Ta connexion a expiré. Reconnecte-toi pour enregistrer.';return}const {error}=await client.from('korean_responses').upsert({user_id:userData.user.id,session_id:session.id,session_title:session.title,answers:{questions:session.questions,responses:answers},updated_at:new Date().toISOString()},{onConflict:'user_id,session_id'});if(error)throw error;saveStatus.textContent='Réponses enregistrées. Ton professeur pourra les lire.';await loadHistory()}catch(error){saveStatus.textContent='Échec de la sauvegarde : '+(error?.message||'vérifie ta connexion.')}finally{saveButton.disabled=false}};
}
