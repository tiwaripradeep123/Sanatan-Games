'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const {createRewards,ALT_DEFAULTS,duration}=require('../lib/rewards');
const {createTelemetry,device,NOTICE}=require('../lib/telemetry');
const {createApp}=require('../server');
const config={inhale:2,exhale:2,holdFull:0,holdEmpty:0,rounds:1};
test('alternate nostril is four phases, no holds, independent of existing sessions and rewards',()=>{
 const store={state:{},save(){}},r=createRewards(store),t=Date.UTC(2026,11,30,0);
 assert.equal(duration(ALT_DEFAULTS,'alternate-nostril'),80);
 assert.throws(()=>r.start('a',{...config,holdFull:1},t,'alternate-nostril'),{status:400});
 const box=r.start('a',config,t),alt=r.start('a',config,t,'alternate-nostril');
 assert.equal(alt.durationSeconds,8);assert.equal(box.durationSeconds,4);
 assert.throws(()=>r.complete('a',alt.id,t+4000,'alternate-nostril'),{status:409});
 assert.throws(()=>r.complete('b',alt.id,t+8000,'alternate-nostril'),{status:404});
 assert.equal(r.complete('a',box.id,t+4000).xp,20);
 assert.equal(r.complete('a',alt.id,t+8000,'alternate-nostril').xp,20);
 assert.equal(r.complete('a',alt.id,t+8000,'alternate-nostril').xp,20);
 assert.throws(()=>r.complete('a',alt.id,t+8000),{status:404});
 const next=r.start('a',config,t+9000,'alternate-nostril');assert.equal(r.complete('a',next.id,t+17000,'alternate-nostril').xp,0);
 const p=r.progress('a',[],t+18000);assert.equal(p.xp,40);assert.equal(p.practice.sessions,1);assert.equal(p.alternate.sessions,2);assert.equal(p.alternate.xp,20);
});
test('telemetry defaults off, is consent gated, aggregates coarse categories and prunes expired data',()=>{
 const store={state:{profiles:{a:{googleId:'test-a'},b:{googleId:'test-b'},guest:{}}},save(){}},c=createTelemetry(store),t=Date.UTC(2026,11,30),event={section:'home',size:'small'},ua='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit Safari';
 assert.equal(c.get('a').enabled,false);assert.equal(c.record('a',event,ua,t).recorded,false);assert.equal(c.record('guest',event,ua,t).recorded,false);
 assert.throws(()=>c.set('a',{enabled:true,version:NOTICE,adult:false},t),{status:400});
 assert.throws(()=>c.set('guest',{enabled:true,version:NOTICE,adult:true},t),{status:401});
 c.set('a',{enabled:true,version:NOTICE,adult:true},t);
 assert.equal(c.record('a',event,ua,t).recorded,true);assert.equal(c.record('a',event,ua,t).recorded,false);
 c.record('a',{section:'journey',size:'small'},ua,t);assert.throws(()=>c.record('a',{section:'/private/path',size:'small'},ua,t),{status:400});
 const summary=c.summary(t);assert.equal(summary.activeAccountDays,1);assert.equal(summary.sections.home,1);assert.equal(summary.sections.journey,1);assert.equal(summary.devices.Phone,1);assert.equal(summary.os['iOS/iPadOS'],1);
 assert.ok(!JSON.stringify(store.state.telemetryDays).includes(ua));assert.ok(!JSON.stringify(summary).includes('salt'));assert.ok(!JSON.stringify(summary).includes('seen'));
 c.set('a',{enabled:false},t);assert.equal(c.record('a',{section:'learn',size:'small'},ua,t).recorded,false);
 assert.equal(c.summary(t+31*86400000).activeAccountDays,0);
 assert.equal(device('Mozilla Android Mobile Chrome').kind,'Phone');assert.equal(device('Mozilla Windows Chrome').os,'Windows');
});
test('HTTP routes preserve old practice, require consent and protect analytics with owner session',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-v010-')),ownerId='11111111-1111-4111-8111-111111111111',ownerKey=ownerId+':123';
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:'https://example.com',HOST_CODE:'test-host',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',GOOGLE_ADMIN_OWNER_EMAIL:'owner@gmail.com',GOOGLE_ADMIN_OWNER_IDENTITY:ownerKey});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,state=store.state;
 function seed(n,googleId,identity){const token=String(n).repeat(64),key=createHash('sha256').update(token).digest('hex'),id='profile-'+n;state.profiles[id]={id,name:'Test',googleId};state.tokens[key]=id;state.sessionExpiry[key]=Date.now()+60000;if(identity)state.googleAdminSessions[key]={identity,expires:Date.now()+60000};return 'sg_session='+token;}
 const owner=seed(1,ownerId,ownerKey),adult=seed(2,'22222222-2222-4222-8222-222222222222'),guest=seed(3,null);
 async function req(route,cookie,body){const headers={};if(cookie)headers.cookie=cookie;if(body!==undefined)headers['Content-Type']='application/json';return fetch(base+route,{headers,...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});}
 for(const route of ['/','/play','/learn','/journey','/practice/box-breathing','/practice/alternate-nostril','/account','/admin/analytics','/telemetry.js','/brand.webp'])assert.equal((await req(route)).status,200,route);
 assert.equal((await req('/api/admin/telemetry',adult)).status,403);assert.equal((await req('/api/telemetry/preferences',guest)).status,401);
 assert.equal((await(await req('/api/telemetry/event',adult,{section:'home',size:'small'})).json()).recorded,false);
 assert.equal((await req('/api/telemetry/preferences',adult,{enabled:true,version:NOTICE,adult:true})).status,200);
 assert.equal((await(await req('/api/telemetry/event',adult,{section:'home',size:'small'})).json()).recorded,true);
 assert.equal((await(await req('/api/admin/telemetry',owner)).json()).activeAccountDays,1);
 const started=await req('/api/practice/alternate-nostril/start',guest,{settings:config});assert.equal(started.status,201);const session=await started.json();assert.equal(session.durationSeconds,8);
 assert.equal((await req('/api/practice/alternate-nostril/complete',guest,{id:session.id})).status,409);
 state.alternatePending['profile-3'].startedAt-=9000;
 assert.equal((await(await req('/api/practice/alternate-nostril/complete',guest,{id:session.id})).json()).xp,20);
 const progress=await(await req('/api/journey',guest)).json();assert.equal(progress.alternate.sessions,1);assert.equal(progress.practice.sessions,0);
});
test('logo is contained across breakpoints, no duplicate header text, and new practice controls parse',()=>{
 for(const file of ['index.html','practice.html','learning.html','community.html']){const html=require('../lib/site-shell').renderShell(fs.readFileSync(path.join(__dirname,'../public',file),'utf8'));assert.match(html,/src="\/brand.webp" alt="Sanatan.games — Play · Learn · Grow"/);assert.doesNotMatch(html,/class="brand-name"/);}
 const css=fs.readFileSync(path.join(__dirname,'../public/brand.css'),'utf8');assert.match(css,/object-fit:contain;transform:none/);assert.match(css,/overflow:visible;border-radius:0/);
 for(const file of ['practice.js','community.js','telemetry.js','nav.js'])new vm.Script(fs.readFileSync(path.join(__dirname,'../public',file),'utf8'));
 const html=fs.readFileSync(path.join(__dirname,'../public/practice.html'),'utf8');for(const id of ['mute-toggle','night-toggle','nostril-guide','alternate-instructions'])assert.match(html,new RegExp('id="'+id+'"'));
});
