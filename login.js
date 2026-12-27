// Envoi des demandes et connexion des associés
wire=function(label,aid=''){const f=$('c');f.insertAdjacentHTML('afterbegin',`<input name="n" required maxlength="70" placeholder="${X('cname')}"><input name="t" type="tel" required maxlength="25" placeholder="${X('ctel')}">`);
f.onsubmit=async e=>{e.preventDefault();const out=f.querySelector('output'),b=f.querySelector('.p');b.disabled=true;
// session anonyme (si activée) pour que le client retrouve les réponses
const{data}=await sb.auth.getSession();if(!data.session)await sb.auth.signInAnonymously();
const text=f.querySelector('textarea').value;
const{error}=await sb.from('inquiries').insert({animal_id:aid||null,name:f.n.value,phone:f.t.value,message:(aid?'':'['+label+'] ').concat(text).slice(0,999)});
out.textContent=error?T.error:T.sent;b.disabled=false;if(!error){f.reset();refresh()}}};
const who=document.createElement('button');who.textContent='Espace associés';document.querySelector('footer').append(who);
who.onclick=async()=>{const s=(await sb.auth.getSession()).data.session;
if(s&&!s.user.is_anonymous){await sb.auth.signOut();location.reload();return}
modal(`<form id="lg2"><input name="email" type="email" required placeholder="Email"><input name="password" type="password" required placeholder="Mot de passe"><button class="p">OK</button><output></output></form>`);
$('lg2').onsubmit=async e=>{e.preventDefault();const{error}=await sb.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));if(error)e.target.querySelector('output').textContent=error.message;else location.reload()}};
sb.auth.getSession().then(r=>{const u=r.data.session?.user;if(u&&!u.is_anonymous)who.textContent='Déconnexion'});
sb.from('animals').select('id').limit(1).then(r=>{if(r.error)$('legal').textContent='Supabase : '+r.error.message});
