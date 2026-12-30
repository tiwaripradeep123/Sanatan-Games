'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../server');
test('admin management HTTP routes require the pinned owner Google session',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-owner-'));
 const ownerId='11111111-1111-4111-8111-111111111111',otherId='22222222-2222-4222-8222-222222222222',ownerKey=ownerId+':123',otherKey=otherId+':456',address='organizer@gmail.com';
 const env={DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:'https://example.com',HOST_CODE:'test-host',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',GOOGLE_ADMIN_OWNER_EMAIL:'owner@gmail.com',GOOGLE_ADMIN_OWNER_IDENTITY:ownerKey,GOOGLE_ADMIN_ENROLL_EMAILS:address};
 const {server,store}=createApp(env);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const state=store.state,now=Date.now();
 function seed(n,id,identity,host=false){const token=String(n).repeat(64),key=createHash('sha256').update(token).digest('hex'),pid='profile-'+n;state.profiles[pid]={id:pid,name:'Test',googleId:id};state.tokens[key]=pid;state.sessionExpiry[key]=now+60000;if(identity)state.googleAdminSessions[key]={identity,expires:now+60000};if(host)state.adminSessions[key]=now+60000;return {cookie:'sg_session='+token,key};}
 const owner=seed(1,ownerId,ownerKey),other=seed(2,otherId,otherKey),host=seed(3,null,null,true);
 state.googleAdminEnrollments[address]=otherKey;
 const base='http://127.0.0.1:'+server.address().port;
 async function req(route,cookie,body){const headers={};if(cookie)headers.cookie=cookie;if(body!==undefined)headers['Content-Type']='application/json';return fetch(base+route,{headers,...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});}
 assert.equal((await req('/api/admin/manage',null)).status,401);
 assert.equal((await req('/api/admin/manage',host.cookie)).status,403);
 assert.equal((await req('/api/admin/manage',other.cookie,{action:'invite',email:'bad@gmail.com'})).status,403);
 assert.equal((await (await req('/api/admin',other.cookie)).json()).adminManagement,null);
 const m=await (await req('/api/admin/manage',owner.cookie)).json();assert.equal(m.ownerEmail,'owner@gmail.com');assert.equal(m.admins[0].status,'active');
 const added=await req('/api/admin/manage',owner.cookie,{action:'invite',email:'new@gmail.com'});assert.equal(added.status,200);assert.equal((await added.json()).admins.find(x=>x.email==='new@gmail.com').status,'pending');
 assert.equal((await req('/api/admin/manage',owner.cookie,{action:'revoke',email:'owner@gmail.com'})).status,400);
 assert.equal((await req('/api/admin/manage',owner.cookie,{action:'revoke',email:address})).status,200);
 assert.equal(state.googleAdminSessions[other.key],undefined);assert.equal((await req('/api/admin',other.cookie)).status,401);
 assert.equal((await req('/api/admin',owner.cookie)).status,200);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,'state.json'),'utf8'));assert.equal(saved.googleAdminInvitations['new@gmail.com'].enabled,true);assert.equal(saved.googleAdminInvitations[address].enabled,false);
});
