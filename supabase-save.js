// La clé anon est publique ; la protection des réponses est assurée par les règles RLS.
const supabaseUrl='https://htqmtnapjmivmrjiasyj.supabase.co';
const supabaseAnon='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh0cW10bmFwam1pdm1yamlhc3lqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMjY2NzksImV4cCI6MjExMTgwMjY3OX0.8HLufWoeD_RI-_73yjjhGc3hYQO7mko3wRqjwpJCXrI';
const authMessage=document.getElementById('status');
const saveButton=document.createElement('button');
saveButton.type='button';saveButton.textContent='Enregistrer mes réponses';
document.getElementById('export').insertAdjacentElement('beforebegin',saveButton);
const disconnect=document.createElement('button');disconnect.type='button';disconnect.textContent='Se déconnecter';disconnect.hidden=true;saveButton.insertAdjacentElement('afterend',disconnect);
const account=document.createElement('div');account.hidden=true;
account.innerHTML='<label for="save-email">Adresse e-mail</label><input id="save-email" type="email" autocomplete="email" placeholder="ton adresse e-mail"><label for="save-password">Mot de passe</label><input id="save-password" type="password" autocomplete="current-password"> <button type="button" id="password-login">Se connecter</button> <button type="button" id="create-account">Créer mon compte</button>';
disconnect.insertAdjacentElement('afterend',account);
let client;
try { client=window.supabase.createClient(supabaseUrl,supabaseAnon); }
catch {saveButton.disabled=true;authMessage.textContent='Connexion indisponible. Vérifie ta connexion internet.';}
if(client){
 async function updateAccount(){const {data,error}=await client.auth.getSession();disconnect.hidden=!(data?.session);return error?null:data?.session}
 client.auth.onAuthStateChange((_event,current)=>{disconnect.hidden=!current;if(current){account.hidden=true;authMessage.textContent='Connecté. Tu peux enregistrer tes réponses.'}});
 updateAccount();
 async function authenticate(create){const email=document.getElementById('save-email').value.trim();const password=document.getElementById('save-password').value;if(!email||!password){authMessage.textContent='Indique ton adresse e-mail et ton mot de passe.';return}const login=document.getElementById('password-login'),signup=document.getElementById('create-account');login.disabled=signup.disabled=true;try{const result=create?await client.auth.signUp({email,password,options:{emailRedirectTo:'https://lampeb.github.io/korean-daily-practice/'}}):await client.auth.signInWithPassword({email,password});if(result.error)throw result.error;document.getElementById('save-password').value='';authMessage.textContent=create&&!result.data?.session?'Compte créé. Confirme ton adresse avec le lien reçu par e-mail, puis connecte-toi.':'Connecté. Tu peux enregistrer tes réponses.'}catch(error){authMessage.textContent=(create?'Création du compte impossible : ':'Connexion impossible : ')+(error?.message||'vérifie ta connexion.')}finally{login.disabled=signup.disabled=false}}
 document.getElementById('password-login').onclick=()=>authenticate(false);
 document.getElementById('create-account').onclick=()=>authenticate(true);
 disconnect.onclick=async()=>{await client.auth.signOut();account.hidden=true;disconnect.hidden=true;authMessage.textContent='Déconnecté.'};
 saveButton.onclick=async()=>{saveButton.disabled=true;try{const current=await updateAccount();if(!current){account.hidden=false;authMessage.textContent='Connecte-toi une première fois pour enregistrer tes réponses.';return}const {data:userData,error:userError}=await client.auth.getUser();if(userError||!userData?.user)throw new Error('Connexion expirée.');const {error}=await client.from('korean_responses').upsert({user_id:userData.user.id,session_id:session.id,session_title:session.title,answers:{questions:session.questions,responses:answers},updated_at:new Date().toISOString()},{onConflict:'user_id,session_id'});if(error)throw error;authMessage.textContent='Réponses enregistrées. Ton professeur pourra les lire.'}catch(error){authMessage.textContent='Échec de la sauvegarde : '+(error?.message||'vérifie ta connexion.')}finally{saveButton.disabled=false}};
}
