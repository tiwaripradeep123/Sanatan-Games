'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../server');
const UID='11111111-1111-4111-8111-111111111111',DAY=86400000,hash=t=>createHash('sha256').update(t).digest('hex');
async function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-guest-')),real=globalThis.fetch;
 t.mock.method(globalThis,'fetch',async(input,init)=>{const u=new URL(String(input));if(u.hostname!=='example.supabase.co')return real(input,init);
  return new Response(JSON.stringify(u.pathname.endsWith('/token')?{access_token:'mock'}:{id:UID,identities:[{provider:'google',provider_id:'1',identity_data:{email:'a@example.test',email_verified:true}}]}));});
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'h',APP_ORIGIN:'https://example.com',APP_ALLOWED_ORIGINS:'https://old.example.com',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'k'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,state=store.state;
 const get=(p,cookie)=>real(base+p,{redirect:'manual',headers:cookie?{cookie}:{}}),post=(p,cookie,body={})=>real(base+p,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const guest=(id,c)=>{const token=c.repeat(64);state.profiles[id]={id,name:'Guest'};state.tokens[hash(token)]=id;return 'sg_session='+token;};
 const account=()=>{state.profiles.acct={id:'acct',name:'A',googleId:UID,adultConfirmedAt:'2026-12-31'};state.googleAccounts[UID]='acct';};
 const jar=r=>Object.fromEntries(r.headers.getSetCookie().map(c=>c.split(';')[0].split('=')));
 const signIn=async cookie=>{assert.match((await get('/auth/google?existing=1&return=/play',cookie)).headers.get('location'),/^https:\/\/example\.supabase/);return get('/?code=x',cookie);};
 return {state,get,post,guest,account,jar,signIn};
}
test('an existing account signs in from a fresh browser without the age question; a new one cannot',async t=>{
 const {state,get,post,guest,account,jar,signIn}=await setup(t),g=guest('g','a');
 assert.match((await get('/auth/google',g)).headers.get('location'),/^\/signin/);
 let r=await signIn(g);assert.match(r.headers.get('location'),/^\/signin\?.*confirm=1/);assert.equal(state.googleAccounts[UID],undefined);assert.equal(state.profiles.g.googleId,undefined);assert.deepEqual(r.headers.getSetCookie(),[]);
 account();state.profiles.acct.adultConfirmedAt=undefined;
 r=await signIn(g);assert.match(r.headers.get('location'),/confirm=1/);assert.deepEqual(r.headers.getSetCookie(),[]);
 state.profiles.acct.adultConfirmedAt='2026-12-31';r=await signIn(g);assert.equal(r.headers.get('location'),'/play');
 assert.equal((await (await get('/api/nav-profile','sg_session='+jar(r).sg_session)).json()).signedIn,true);
 const child=guest('c','b');await post('/api/auth/age',child,{month:1,year:new Date().getUTCFullYear()-9,consent:true});
 assert.match((await get('/auth/google?existing=1',child)).headers.get('location'),/^\/signin/);
});
test('a repeated or late callback never replaces the session cookie',async t=>{
 const {state,get,guest,account,signIn}=await setup(t),g=guest('g','a');account();
 const before=Object.keys(state.profiles).length;
 for(const cookie of [undefined,'sg_session='+'f'.repeat(64)]){const r=await get('/?code=again',cookie);assert.deepEqual(r.headers.getSetCookie(),[]);assert.match(r.headers.get('location'),/^\/signin\?.*expired=1/);}
 assert.equal(Object.keys(state.profiles).length,before);
 await get('/auth/google?existing=1',g);state.oauthFlows[hash('a'.repeat(64))].expires-=45*60000;
 assert.equal((await get('/?code=slow',g)).headers.get('location'),'/','45 minutes at Google is fine');
});
test('active sessions renew and expired ones stay closed',async t=>{
 const {state,get,post,guest,account,jar,signIn}=await setup(t);account();
 const s=jar(await signIn(guest('g','a'))).sg_session,key=hash(s),cookie='sg_session='+s;
 assert.deepEqual((await get('/api/nav-profile',cookie)).headers.getSetCookie(),[]);
 state.sessionExpiry[key]=Date.now()+5*DAY;assert.match((await get('/api/nav-profile',cookie)).headers.getSetCookie()[0],new RegExp('^sg_session='+s+'.*Max-Age=2592000'));assert.ok(state.sessionExpiry[key]>Date.now()+29*DAY);
 state.sessionExpiry[key]=Date.now()-1;assert.equal((await (await get('/api/nav-profile',cookie)).json()).signedIn,false,'an expired session is not revived');
});
test('sign-in starts on the address the visitor is using, even when APP_ORIGIN is another one',async t=>{
 const {get}=await setup(t),http=require('node:http'),port=new URL((await get('/api/health')).url).port;
 for(const host of ['old.example.com','example.com']){
  const location=await new Promise((ok,no)=>http.get({host:'127.0.0.1',port,path:'/auth/google?existing=1',headers:{host}},r=>{r.resume();ok(r.headers.location);}).on('error',no));
  assert.match(location,/^https:\/\/example\.supabase\.co\/auth\/v1\/authorize/,host);
 }
});
function history(state){
 const now=Date.now(),old=now-3*DAY;
 const moksha=(room,id,at,points)=>{state.mokshaResults[room+':'+id]={profileId:id,day:'x',game:'Moksha Patam',title:'M',date:new Date(at).toISOString(),points,awards:[]};};
 moksha('r1','acct',now,25);moksha('r2','g',now,25);moksha('r3','g',old,35);
 const act=(k,id,activity,at,xp,extra={})=>{state.activitySessions[k]={id:k,profileId:id,activity,finishedAt:at,durationSeconds:100,settings:{rounds:5},xp,...extra};if(xp)state.rewardEvents[k]={id:k,sessionId:k,profileId:id,activity,xp,createdAt:at};};
 act('a1','acct','box-breathing',now,20);act('g1','g','box-breathing',now,20);act('g2','g','box-breathing',old,20);
 act('a2','acct','learning',old,15,{lessonId:'L1',title:'1'});act('g3','g','learning',old,15,{lessonId:'L1',title:'1'});act('g4','g','learning',old,15,{lessonId:'L2',title:'2'});
 const player=awards=>({name:'P',ticket:[],marks:[],awards});
 state.rooms['111111']={id:'t1',code:'111111',game:'tambola',title:'T',status:'finished',host:'x',createdAt:'2026-12-30',finishedAt:'2026-12-30T00:00:00Z',called:[],deck:[],players:{z:player([]),g:player(['five'])},winners:{five:{draw:1,ids:['g']}}};
 state.rooms['222222']={id:'t2',code:'222222',game:'tambola',title:'Both',status:'finished',host:'x',createdAt:'2026-12-30',finishedAt:'2026-12-30T00:00:00Z',called:[],deck:[],players:{acct:player([]),g:player(['five'])},winners:{five:{draw:1,ids:['g']}}};
 state.wishHearts={w:{g:true}};
}
test('guest history joins the account once, within the daily limits',async t=>{
 const {state,get,post,guest,account,jar,signIn}=await setup(t),g=guest('g','a');account();history(state);
 const c=jar(await signIn(g)),cookie='sg_session='+c.sg_session+'; sg_guest_resume='+c.sg_guest_resume;
 const points=async()=>(await (await get('/api/journey',cookie)).json()).xp;assert.equal(await points(),60);
 const offer=(await (await get('/api/nav-profile',cookie)).json()).guest;assert.equal(offer.lessons,2);assert.equal(offer.practices,2);assert.equal(offer.games,4);
 assert.equal((await post('/api/guest-progress',g,{action:'add'})).status,401,'the guest session alone cannot add');
 const r=await post('/api/guest-progress',cookie,{action:'add'});assert.equal(r.status,200);const body=await r.json();
 // Moksha 10 (today is capped at 35) + 35, breathing 20 for the older day, one new lesson 15, Tambola prize 100.
 assert.equal(body.points,60+10+35+20+15+100);assert.equal(await points(),body.points);
 assert.equal(state.profiles.g,undefined);assert.ok(!Object.values(state.tokens).includes('g'));assert.deepEqual(Object.keys(state.rooms['111111'].players),['z','acct']);assert.deepEqual(state.rooms['111111'].winners.five.ids,['acct']);assert.deepEqual(state.wishHearts.w,{acct:true});
 assert.equal((await post('/api/guest-progress',cookie,{action:'add'})).status,409);assert.equal(await points(),body.points);
 assert.equal((await (await get('/api/nav-profile',cookie)).json()).guest,null);
});
test('someone else on a shared device can leave the guest history alone',async t=>{
 const {state,get,post,guest,account,jar,signIn}=await setup(t),g=guest('g','a');account();history(state);
 const c=jar(await signIn(g)),cookie='sg_session='+c.sg_session+'; sg_guest_resume='+c.sg_guest_resume,text=JSON.stringify(state.mokshaResults);
 assert.equal((await post('/api/guest-progress',cookie,{action:'keep'})).status,200);
 assert.equal((await (await get('/api/nav-profile',cookie)).json()).guest,null);assert.equal(JSON.stringify(state.mokshaResults),text);
 const out=jar(await post('/api/auth/logout',cookie));assert.equal('sg_session='+out.sg_session,g);
 assert.equal((await (await get('/api/journey',g)).json()).games.count,4);
});
