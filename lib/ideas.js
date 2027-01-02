'use strict';
// The admin ideas board. Claude writes ideas into the database and the owner answers them at /admin/ideas.
// This repository is public, so no idea text belongs in it. See supabase/migrations/002_admin_ideas.sql.
const {randomBytes,createHash}=require('node:crypto');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const CHOICES=Object.freeze(['review','build','explore','question','hold','abandoned']),DAYS=Object.freeze([0,1,3,7,14,30]),COUNTS=Object.freeze([3,5,10]);
const text=(v,max,name)=>{const s=typeof v==='string'?v.trim():'';if(s.length>max)throw fail(400,name+' can be up to '+max+' characters.');return s;};
// Only known fields and values go on to the database.
function clean(b){
 if(b.action==='decide'){
  if(!Number.isInteger(b.id)||b.id<1||b.id>2147483647)throw fail(400,'Choose an idea.');if(!CHOICES.includes(b.status))throw fail(400,'Choose what to do with this idea.');
  const note=text(b.note,2000,'Your note');if(b.status==='question'&&!note)throw fail(400,'Write your question first.');return {action:'decide',id:b.id,status:b.status,note};
 }
 if(b.action==='add'){const title=text(b.title,140,'The title');if(title.length<3)throw fail(400,'Give your idea a short title.');return {action:'add',title,note:text(b.note,2000,'Your note')};}
 if(b.action==='settings'){if(!DAYS.includes(b.everyDays)||!COUNTS.includes(b.perRound))throw fail(400,'Choose how often and how many.');return {action:'settings',everyDays:b.everyDays,perRound:b.perRound,focus:text(b.focus,500,'The focus')};}
 if(b.action==='ask')return {action:'ask'};
 throw fail(400,'Unknown action.');
}
function createIdeas(store,env){
 const base=String(env.SUPABASE_AUTH_URL||'').replace(/\/$/,''),api=env.SUPABASE_PUBLISHABLE_KEY,ready=Boolean(api&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base));
 // The website makes its own key. The key stays in the private data file; only its fingerprint is shown.
 function key(){if(!store.state.ideasKey){store.state.ideasKey=randomBytes(32).toString('hex');store.save();}return store.state.ideasKey;}
 async function call(name,args){
  if(!ready)throw fail(503,'The ideas board is not set up here.');
  let r;try{r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:api,...(api.startsWith('sb_')?{}:{Authorization:'Bearer '+api}),'Content-Type':'application/json'},body:JSON.stringify({p_key:key(),...args}),signal:AbortSignal.timeout(10000)});}catch{throw fail(502,'The ideas could not be loaded. Please try again.');}
  if(r.ok)return r.json();
  const code=(await r.json().catch(()=>({}))).code;if(code==='42501')throw fail(503,'The ideas board is not connected yet.');if(code==='P0002')throw fail(404,'That idea is no longer there.');
  console.error('Ideas board: database answered '+r.status);throw fail(502,'The ideas could not be loaded. Please try again.');
 }
 return {ready,fingerprint:()=>createHash('sha256').update(key()).digest('hex'),read:()=>call('admin_ideas_read',{}),write:b=>call('admin_ideas_write',{p_change:clean(b)})};
}
module.exports={createIdeas,CHOICES,DAYS,COUNTS};
