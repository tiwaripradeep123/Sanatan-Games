'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createLogoVote,LOGOS,FILES,DAYS}=require('../lib/logo-vote'),{createAccounts}=require('../lib/account'),{createGuestMerge}=require('../lib/guest-merge'),{createApp}=require('../server');
test('one vote each, trial votes are cleared at opening, and voting stops after the last day',()=>{
 let t=Date.parse('2027-01-02T12:00:00Z'),mode='admins';const store={state:{profiles:{a:{googleId:'g'},z:{}},rooms:{},googleAccounts:{g:'a'}},save(){}};
 const v=createLogoVote(store,{mode:()=>mode,now:()=>t});
 assert.equal(v.vote('a',{id:'leap'}).trial,true);assert.equal(v.totals().total,1);
 mode='everyone';v.sync();assert.equal(v.totals().total,0);assert.equal(v.view('a').endsAt,'2027-01-09T12:00:00.000Z');
 v.vote('a',{id:'leap'});assert.equal(v.vote('a',{id:'smile'}).choice,'smile');v.vote('z',{id:'lotus'});assert.equal(v.totals().total,2);
 for(const id of ['nope','__proto__',undefined])assert.throws(()=>v.vote('a',{id}),{status:404});
 // Turning the switch off and on again does not restart the week or lose votes.
 mode='off';t+=86400000;mode='everyone';v.sync();assert.equal(v.view('a').endsAt,'2027-01-09T12:00:00.000Z');assert.equal(v.totals().total,2);
 // A guest who signs in keeps one vote: the account's own.
 createGuestMerge(store).merge('z','a');assert.deepEqual(store.state.logoVote.votes,{a:'smile'});
 t+=DAYS*86400000;assert.equal(v.view('a').closed,true);assert.throws(()=>v.vote('a',{id:'leap'}),{status:409});
 createAccounts(store).remove('a');assert.equal(v.totals().total,0);
});
test('the drawings stay hidden until the vote opens, then guests can vote and counts stay private',async t=>{
 for(const f of FILES)assert.ok(fs.existsSync(path.join(__dirname,'../public/logos',f)),f);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-logo-'));const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'x'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,cookie='sg_session='+'a'.repeat(64),get=p=>fetch(base+p,{redirect:'manual',headers:{cookie}});
 store.state.profiles.kid={id:'kid',name:'Kid'};store.state.tokens[createHash('sha256').update('a'.repeat(64)).digest('hex')]='kid';
 const post=(b,h={cookie})=>fetch(base+'/api/logo-vote',{method:'POST',headers:{'Content-Type':'application/json',...h},body:JSON.stringify(b)});
 assert.deepEqual(await (await get('/api/logo-vote')).json(),{available:false});assert.equal((await post({id:'leap'})).status,404);
 for(const f of FILES)assert.equal((await get('/logos/'+f)).status,404);assert.equal((await get('/logo-vote')).headers.get('location'),'/');
 store.state.features['logo-vote']={mode:'everyone'};
 assert.equal((await post({id:'leap'},{})).status,401);assert.equal((await post({id:'leap'},{cookie,origin:'https://evil.example'})).status,403);
 const mine=await (await post({id:'leap'})).json();assert.equal(mine.choice,'leap');assert.equal(mine.logos.length,LOGOS.length);assert.doesNotMatch(JSON.stringify(mine),/votes|total/);
 assert.equal((await get('/logos/leap-full.svg')).headers.get('content-type'),'image/svg+xml');assert.equal((await get('/logos/..%2fshare.png')).status,404);
 assert.match(await (await get('/logo-vote')).text(),/og:image" content="https:\/\/sanatan\.games\/logos\/vote\.png"/);assert.doesNotMatch(await (await get('/sitemap.xml')).text(),/logo-vote/);
 assert.equal((await get('/api/admin/community')).status,403);
});
