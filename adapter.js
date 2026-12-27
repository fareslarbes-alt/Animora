// Fait parler l'interface ANIMORA avec Supabase
const sb=supabase.createClient(CFG.url,CFG.key),subs=[];
const ok=r=>{if(r.error){console.error(r.error);throw r.error}return r.data};
const refresh=()=>subs.forEach(f=>f());
const live=get=>(f,err)=>{const run=()=>get().then(f,err||(()=>{}));subs.push(run);run()};
const docs=l=>({docs:l.map(([id,v])=>({id,data:()=>v}))}),one=v=>({exists:!!v,data:()=>v});
const local=t=>t?new Date(new Date(t)-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16):'';
const toApp=({species,description,created_at,...a})=>({...a,sp:species,desc:description,at:Date.parse(created_at)});
const COL=['name','breed','sex','age','color','city','price','status','health','pedigree','photo'];
const toRow=a=>({...Object.fromEntries(COL.map(k=>[k,a[k]||null])),price:a.price||0,status:a.status||'available',species:a.sp,description:a.desc||null});
const inquiries=async()=>ok(await sb.from('inquiries').select('*,animals(name),inquiry_messages(body,visible,created_at)').order('created_at',{ascending:false}));
const msg=q=>({animal:q.animals?.name||'ANIMORA',aid:q.animal_id||'',name:q.name,tel:q.phone,text:q.message,at:Date.parse(q.created_at)});
const rowDeal=q=>{const m=msg(q),id=q.id+'_'+m.at;return[id,{id,uid:q.id,aid:m.aid,animal:m.animal,cname:q.name,ctel:q.phone,text:q.message,at:m.at,status:q.status,partner:q.partner,ask:q.asking??'',nego:q.negotiated??'',final:q.final_price??'',visit:local(q.visit),paid:q.paid,commission:Number(q.commission||0),net:Number(q.net||0),
 log:q.inquiry_messages.filter(x=>!x.visible).map(x=>({t:x.body,at:Date.parse(x.created_at)}))}]};
async function get(p){const[c,id]=p.split('/');
 if(c=='site'){const r=ok(await sb.from('site').select('data').eq('key',id).maybeSingle());return r?.data||(id=='contact'?{wa:CFG.whatsapp}:null)}
 if(c=='private'){const r=ok(await sb.from('sellers').select('*').eq('animal_id',id).maybeSingle());return r&&{sname:r.name,stel:r.phone,agree:r.agreed}}
 if(c=='inbox'){const r=await sb.from('inquiry_messages').select('*').order('created_at');return{msgs:ok(r).filter(x=>x.visible).map(x=>({from:x.from_admin?'a':'c',name:'•',animal:x.animal_label||'ANIMORA',text:x.body}))}}}
async function set(p,v){const[c,id]=p.split('/');
 if(c=='animals')ok(await sb.from('animals').upsert({id,...toRow(v)}));
 else if(c=='site')ok(await sb.from('site').upsert({key:id,data:v}));
 else if(id=='_team')ok(await sb.from('team_settings').upsert({key:'team',data:v}));
 else if(c=='private')ok(await sb.from('sellers').upsert({animal_id:id,name:v.sname,phone:v.stel,agreed:!!v.agree}));
 else if(c=='inbox'){const m=v.msgs.at(-1);ok(await sb.from('inquiry_messages').insert({inquiry_id:id,animal_label:m.animal,from_admin:true,visible:true,body:m.text}))}
 else if(c=='sales'){const q=id.split('_')[0];
  ok(await sb.from('inquiries').update({status:v.status,partner:String(v.partner??'0'),asking:v.ask||null,negotiated:v.nego||null,final_price:v.final||null,visit:v.visit?new Date(v.visit).toISOString():null,paid:v.paid}).eq('id',q).select().single());
  ok(await sb.from('inquiry_messages').insert({inquiry_id:q,body:v.log.at(-1).t}))}
 refresh()}
const lists={animals:async()=>docs(ok(await sb.from('animals').select('*')).map(a=>[a.id,toApp(a)])),
 inbox:async()=>docs((await inquiries()).map(q=>[q.id,{msgs:[msg(q)]}])),
 sales:async()=>docs((await inquiries()).map(rowDeal)),
 private:async()=>{const s=ok(await sb.from('sellers').select('*')),t=ok(await sb.from('team_settings').select('*').eq('key','team').maybeSingle());return docs([...s.map(r=>[r.animal_id,{sname:r.name,stel:r.phone,agree:r.agreed}]),['_team',t?.data||{}]])}};
const DB={doc:p=>({get:async()=>one(await get(p)),set:v=>set(p,v),onSnapshot:live(async()=>one(await get(p))),
  update:async v=>{ok(await sb.from('animals').update(v).eq('id',p.split('/')[1]));refresh()},
  delete:async()=>{ok(await sb.from('animals').delete().eq('id',p.split('/')[1]).select().single());refresh()}}),
 collection:c=>({onSnapshot:live(lists[c])})};
const USER={canEdit:async()=>!!(await sb.rpc('is_admin')).data,id:async()=>(await sb.auth.getSession()).data.session?.user.id||'guest'};
const FILES={upload:async f=>{const id=crypto.randomUUID();ok(await sb.storage.from('photos').upload(id,f,{contentType:f.type}));return{id}}};
window.claude={use:async n=>({db:DB,user:USER,assets:FILES})[n]};
setInterval(refresh,30000);
