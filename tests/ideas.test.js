'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../server');
const hash=t=>createHash('sha256').update(t).digest('hex'),OWNER='11111111-1111-4111-8111-111111111111:1',OTHER='22222222-2222-4222-8222-222222222222:2';
async function setup(t,answer=()=>Response.json({settings:{},ideas:[]})){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-ideas-')),{server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'h',APP_ORIGIN:'https://example.test',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_x',GOOGLE_ADMIN_OWNER_IDENTITY:OWNER,GOOGLE_ADMIN_IDENTITIES:OTHER}),state=store.state,real=globalThis.fetch,sent=[];
 globalThis.fetch=(url,o)=>{if(!String(url).startsWith('https://example.supabase.co/'))return real(url,o);sent.push({name:String(url).split('/').pop(),headers:o.headers,body:JSON.parse(o.body)});return Promise.resolve(answer());};
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{globalThis.fetch=real;server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const admin=(c,identity)=>{state.profiles[c]={id:c,name:c,...(identity?{googleId:identity.split(':')[0],adultConfirmedAt:'2026-12-31'}:{})};state.tokens[hash(c.repeat(64))]=c;if(identity)state.googleAdminSessions[hash(c.repeat(64))]={identity,expires:Date.now()+60000};};
 admin('a',OWNER);admin('b',OTHER);admin('c');state.adminSessions[hash('c'.repeat(64))]=Date.now()+60000;
 const call=async(c,body,p='/api/admin/ideas')=>{const r=await real('http://127.0.0.1:'+server.address().port+p,{headers:{...(c?{cookie:'sg_session='+c.repeat(64)}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});return {status:r.status,data:r.headers.get('content-type').includes('json')?await r.json():await r.text(),robots:r.headers.get('x-robots-tag')};};
 return {call,sent,state};
}
test('only verified admins read the board, and only the owner decides',async t=>{
 const s=await setup(t),yes={action:'decide',id:1,status:'build'};
 for(const c of [null,'z'])assert.equal((await s.call(c)).status,401);
 assert.equal((await s.call('c')).status,403,'the organizer code is for games only');assert.equal((await s.call('c',yes)).status,403);
 assert.equal((await s.call('b',yes)).status,403);assert.equal(s.sent.length,0,'nothing was asked of the database');
 assert.equal((await s.call('b')).data.owner,false);assert.equal((await s.call('a')).data.owner,true);assert.equal((await s.call('a',yes)).status,200);
 const page=await s.call(null,null,'/admin/ideas');assert.equal(page.status,200);assert.match(page.robots,/noindex/);
});
test('only known choices are passed on, with the key that matches the public fingerprint',async t=>{
 const s=await setup(t);
 for(const bad of [{action:'decide',id:'1',status:'build'},{action:'decide',id:1,status:'done'},{action:'decide',id:1,status:'question',note:' '},{action:'decide',id:1,status:'build',note:'x'.repeat(2001)},{action:'settings',everyDays:2,perRound:5},{action:'settings',everyDays:7,perRound:500},{action:'add',title:'x'},{action:'drop'}])assert.equal((await s.call('a',bad)).status,400,JSON.stringify(bad));
 assert.equal(s.sent.length,0);await s.call('a',{action:'decide',id:3,status:'question',note:' Why? ',waiting:false,rank:1});
 const {name,headers,body}=s.sent[0];assert.equal(name,'admin_ideas_write');assert.deepEqual(body.p_change,{action:'decide',id:3,status:'question',note:'Why?'});assert.equal(headers.Authorization,undefined);
 const shown=(await s.call(null,null,'/api/ideas-fingerprint')).data;assert.deepEqual(shown,{fingerprint:hash(body.p_key)});assert.equal(body.p_key,s.state.ideasKey);
});
test('a database that refuses or fails gives a plain message and no details',async t=>{
 let reply=()=>Response.json({code:'42501',message:'secret detail'},{status:401});const s=await setup(t,()=>reply());
 let r=await s.call('a');assert.equal(r.status,503);assert.deepEqual(r.data,{error:'The ideas board is not connected yet.'});
 reply=()=>{return new Response('<html>',{status:500});};r=await s.call('a');assert.equal(r.status,502);assert.ok(!JSON.stringify(r.data).includes('html'));
});
