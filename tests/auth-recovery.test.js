'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../server');
test('existing account recovery preserves guest progress and never grants guest organizer access',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-auth-recovery-'));
 const uid='11111111-1111-4111-8111-111111111111',subject='1234567890',owner=uid+':'+subject;
 const guest='guest-local',account='account-local',token='a'.repeat(64),key=createHash('sha256').update(token).digest('hex');
 const originalFetch=globalThis.fetch;
 const identity={id:uid,identities:[{provider:'google',provider_id:subject,identity_data:{email:'owner@example.test',email_verified:true,sub:subject,name:'Owner'}}]};
 t.mock.method(globalThis,'fetch',async(input,init)=>{
  const u=new URL(typeof input==='string'?input:input.url||input);
  if(u.hostname==='example.supabase.co'){
   if(u.pathname==='/auth/v1/token'){const b=JSON.parse(init.body);assert.ok(b.code_verifier);return new Response(JSON.stringify({access_token:'mock-token'}));}
   if(u.pathname==='/auth/v1/user')return new Response(JSON.stringify(identity));
   throw Error('Unexpected auth URL');
  }return originalFetch(input,init);
 });
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:'https://example.com',HOST_CODE:'test-host',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',GOOGLE_ADMIN_OWNER_IDENTITY:owner});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const state=store.state,now=Date.now(),base='http://127.0.0.1:'+server.address().port;
 state.profiles[guest]={id:guest,name:'Guest'};state.profiles[account]={id:account,name:'Owner',googleId:uid};
 state.tokens[key]=guest;state.googleAccounts[uid]=account;state.activityPreferences[guest]={inhale:4};state.adminSessions[key]=now+60000;
 async function req(p,cookie,post=false){return originalFetch(base+p,{redirect:'manual',headers:cookie?{cookie}:{},...(post?{method:'POST'}:{})});}
 const guestCookie='sg_session='+token;
 let r=await req('/auth/google?return=content',guestCookie);assert.match(r.headers.get('location'),/^\/signin\?/);
 assert.equal((await originalFetch(base+'/api/auth/age',{method:'POST',headers:{cookie:guestCookie,'Content-Type':'application/json'},body:JSON.stringify({month:1,year:1980,consent:true})})).status,200);
 r=await req('/auth/google?return=content',guestCookie);assert.equal(r.status,303);
 assert.equal(new URL(r.headers.get('location')).searchParams.get('prompt'),'select_account');
 r=await req('/auth/callback?code=first',guestCookie);assert.equal(r.status,303);const next=new URL(r.headers.get('location'),base);assert.equal(next.pathname,'/admin/content');assert.match(next.searchParams.get('authNotice'),/Guest progress remains separate/);assert.equal(state.tokens[key],guest);
 assert.equal((await req('/api/admin/learning',guestCookie)).status,403);
 const cookies=r.headers.getSetCookie();const session=cookies.find(c=>c.startsWith('sg_session=')).split(';')[0],resume=cookies.find(c=>c.startsWith('sg_guest_resume=')).split(';')[0];
 assert.equal(resume,'sg_guest_resume='+token);assert.equal(state.tokens[key],guest);assert.equal(state.adminSessions[key],undefined);assert.equal(state.profiles[guest].googleId,undefined);assert.equal(state.activityPreferences[guest].inhale,4);
 const me=await(await req('/api/me',session)).json();assert.equal(me.signedIn,true);assert.equal(me.canManageAdmins,true);
 assert.equal((await req('/api/admin/learning',session)).status,200);
 assert.equal((await req('/auth/google?return=%2Flearn%2Fkids',session)).headers.get('location'),'/learn/kids');
 assert.equal((await req('/auth/google?return=https%3A%2F%2Fevil.example',session)).headers.get('location'),'/');
 assert.equal((await req('/auth/callback?code=duplicate',session)).headers.get('location'),'/account');
 r=await req('/api/auth/logout',session+'; '+resume,true);assert.equal(r.status,200);assert.ok(r.headers.getSetCookie().some(c=>c.startsWith(guestCookie+';')));assert.ok(r.headers.getSetCookie().some(c=>c.startsWith('sg_guest_resume=;')));
 const guestMe=await(await req('/api/me',guestCookie)).json();assert.equal(guestMe.signedIn,false);assert.equal(guestMe.isAdmin,false);assert.equal((await req('/api/admin/learning',guestCookie)).status,403);
 assert.equal(state.profiles[account].googleId,uid);assert.equal(state.activityPreferences[guest].inhale,4);
});
test('content settings and coloring catalog are discoverable in browser scripts',()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
 assert.match(read('app.js'),/href="\/learn\/coloring"/);
 assert.match(read('app.js'),/\/admin\/content#coloring-settings/);
 assert.match(read('learning.js'),/Open source folder in Google Drive/);
 assert.match(read('learning.js'),/return=content/);
});
