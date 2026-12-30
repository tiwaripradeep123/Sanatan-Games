'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const {createCommunity,verifiedGoogleEmail,VERSION,CATEGORIES}=require('../lib/community');
const {createApp}=require('../server');
const categories=Object.fromEntries(CATEGORIES.map(k=>[k,k==='progress'||k==='seva']));
const fixture=()=>{const store={state:{profiles:{a:{googleId:'a',verifiedEmail:'adult@example.com'},b:{googleId:'b'},guest:{}}},save(){}};return {store,c:createCommunity(store)};};
const draft={title:'Family story adventures',description:'Let us learn more stories together.',category:'Learning',adult:true};
test('verified Google email only comes from trusted verified Google identity',()=>{
 const g={provider:'google',provider_id:'123',identity_data:{email:' Adult@Example.COM ',email_verified:true}};
 assert.equal(verifiedGoogleEmail({identities:[g]}),'adult@example.com');
 assert.equal(verifiedGoogleEmail({identities:[{...g,identity_data:{...g.identity_data,email_verified:false}}]}),'');
 assert.equal(verifiedGoogleEmail({user_metadata:{email:'spoof@example.com'}}),'');
});
test('email consent defaults off, requires verified adult opt-in, and records withdrawal',()=>{
 const {store,c}=fixture();assert.equal(c.getPrefs('a').needsPrompt,true);assert.ok(Object.values(c.getPrefs('a').categories).every(x=>!x));
 assert.throws(()=>c.getPrefs('guest'),{status:401});
 const request={decision:'save',noticeVersion:VERSION,frequency:'weekly',categories,adult:true};
 assert.throws(()=>c.savePrefs('a',{...request,adult:false}),{status:403});
 assert.throws(()=>c.savePrefs('b',request),{status:409});
 assert.throws(()=>c.savePrefs('a',{...request,noticeVersion:'old'}),{status:409});
 assert.equal(c.savePrefs('a',request).categories.progress,true);
 assert.equal(c.getPrefs('a').deliveryEnabled,false);assert.equal(c.getPrefs('a').needsPrompt,false);
 assert.equal(c.savePrefs('a',{decision:'later'}).categories.progress,true);
 assert.ok(Object.values(c.savePrefs('a',{decision:'unsubscribe'}).categories).every(x=>!x));
 assert.ok(store.state.consentHistory.a.at(-1).withdrawnAt);
 c.savePrefs('a',request);c.emailChanged('a','changed@example.com');
 assert.equal(c.getPrefs('a').needsPrompt,true);assert.ok(Object.values(c.getPrefs('a').categories).every(x=>!x));
 c.emailChanged('a','');assert.equal(c.getPrefs('a').email,null);
});
test('suggestions are private pending review; votes are idempotent, anonymous and removable',()=>{
 const {c}=fixture();assert.throws(()=>c.create('guest',draft),{status:401});
 assert.throws(()=>c.create('a',{...draft,adult:false}),{status:403});
 assert.throws(()=>c.create('a',{...draft,description:'Contact me at user@example.com'}),{status:400});
 const idea=c.create('a',draft);assert.equal(idea.status,'pending');
 assert.equal(c.list('b').length,0);assert.equal(c.list('a')[0].mine,true);
 assert.throws(()=>c.vote('b',{id:idea.id,vote:true,adult:true}),{status:404});
 assert.throws(()=>c.moderate('b',{id:idea.id,status:'planned'},false),{status:403});
 c.moderate('b',{id:idea.id,status:'open',reason:'Internal note'},false);
 assert.equal(c.list('guest')[0].reason,undefined);assert.equal(c.list('guest')[0].authorId,undefined);
 assert.throws(()=>c.vote('a',{id:idea.id,vote:true,adult:true}),{status:400});
 assert.throws(()=>c.vote('b',{id:idea.id,vote:true,adult:false}),{status:403});
 assert.equal(c.vote('b',{id:idea.id,vote:true,adult:true}).votes,1);
 assert.equal(c.vote('b',{id:idea.id,vote:true,adult:true}).votes,1);
 assert.equal(c.vote('b',{id:idea.id,vote:false}).votes,0);
 c.moderate('a',{id:idea.id,status:'released'},true);assert.equal(c.list('guest')[0].status,'released');
 assert.throws(()=>c.withdraw('b',{id:idea.id}),{status:404});
 c.withdraw('a',{id:idea.id});assert.equal(c.list('guest').length,0);
});
test('community routes enforce session and owner checks while preserving all existing pages',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-community-'));
 const ownerId='11111111-1111-4111-8111-111111111111',editorId='22222222-2222-4222-8222-222222222222';
 const ownerKey=ownerId+':123',editorKey=editorId+':456';
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:'https://example.com',HOST_CODE:'test-host',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',GOOGLE_ADMIN_OWNER_EMAIL:'owner@gmail.com',GOOGLE_ADMIN_OWNER_IDENTITY:ownerKey,GOOGLE_ADMIN_IDENTITIES:editorKey});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,state=store.state,now=Date.now();
 function seed(n,googleId,identity){const token=String(n).repeat(64),key=createHash('sha256').update(token).digest('hex'),id='profile-'+n;state.profiles[id]={id,name:'Test',googleId,verifiedEmail:'test'+n+'@example.com'};state.tokens[key]=id;state.sessionExpiry[key]=now+60000;if(identity)state.googleAdminSessions[key]={identity,expires:now+60000};return 'sg_session='+token;}
 const owner=seed(1,ownerId,ownerKey),editor=seed(2,editorId,editorKey),adult=seed(3,'33333333-3333-4333-8333-333333333333'),guest=seed(4,null);
 async function req(route,cookie,body,origin){const headers={};if(cookie)headers.cookie=cookie;if(body!==undefined)headers['Content-Type']='application/json';if(origin)headers.origin=origin;return fetch(base+route,{headers,...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});}
 for(const route of ['/','/play','/learn','/learn/shlokas','/practice/box-breathing','/journey','/admin','/admin/content','/connect','/community/ideas','/account','/privacy','/admin/community','/brand.css','/nav.js','/community.js'])assert.equal((await req(route)).status,200,route);
 const logo=await req('/brand.webp');assert.equal(logo.status,200);assert.equal(logo.headers.get('content-type'),'image/webp');assert.equal(createHash('sha256').update(Buffer.from(await logo.arrayBuffer())).digest('hex'),'9aaf06174f216527a763ee3be8d1601fc178383affe7fe4e42e9451df62eb438');
 assert.equal((await req('/api/account/preferences',guest)).status,401);
 assert.equal((await req('/api/community/ideas',guest,{action:'create',...draft})).status,401);
 assert.equal((await req('/api/admin/community',guest)).status,403);
 const me=await(await req('/api/me',adult)).json();assert.equal(me.consentPrompt,true);assert.equal(me.verifiedEmail,undefined);assert.equal(me.email,undefined);
 const consent=await req('/api/account/preferences',adult,{decision:'save',noticeVersion:VERSION,frequency:'weekly',categories,adult:true});assert.equal(consent.status,200);
 assert.equal((await req('/api/account/preferences',adult,{decision:'unsubscribe'},'https://evil.example')).status,403);
 const create=await req('/api/community/ideas',adult,{action:'create',...draft});assert.equal(create.status,201);const idea=await create.json();
 assert.equal((await(await req('/api/community/ideas',guest)).json()).ideas.length,0);
 assert.equal((await req('/api/admin/community',editor,{id:idea.id,status:'released'})).status,403);
 assert.equal((await req('/api/admin/community',editor,{id:idea.id,status:'open'})).status,200);
 assert.equal((await req('/api/community/ideas',owner,{action:'vote',id:idea.id,vote:true,adult:true})).status,200);
 const list=await(await req('/api/community/ideas',guest)).json();assert.equal(list.ideas[0].votes,1);assert.equal(JSON.stringify(list).includes('@example.com'),false);
 assert.equal((await req('/api/admin/community',owner,{id:idea.id,status:'planned'})).status,200);
 assert.equal((await req('/api/journey',adult)).status,200);
 assert.equal((await req('/api/account/preferences',adult,{decision:'unsubscribe'})).status,200);
 const dashboard=await(await req('/api/admin/community',owner)).json();assert.equal(dashboard.totals.subscriptions.progress,0);assert.equal(JSON.stringify(dashboard).includes('@example.com'),false);
});
test('shared branding and new frontend scripts parse',()=>{
 for(const name of ['index.html','practice.html','learning.html','community.html']){const html=require('../lib/site-shell').renderShell(fs.readFileSync(path.join(__dirname,'../public',name),'utf8'));assert.match(html,/src="\/brand.webp"/);assert.match(html,/class="site-nav"/);assert.match(html,/href="\/account"/);}
 for(const name of ['app.js','practice.js','learning.js','community.js','nav.js'])new vm.Script(fs.readFileSync(path.join(__dirname,'../public',name),'utf8'));
});
