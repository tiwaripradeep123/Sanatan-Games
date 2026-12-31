'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createWishes,WISHES,FILES}=require('../lib/wishes'),{createAccounts}=require('../lib/account'),{createApp}=require('../server');
test('hearts count once per visitor, can be taken back and go when an account is deleted',()=>{
 let saves=0;const store={state:{profiles:{a:{googleId:'g'}},rooms:{},googleAccounts:{g:'a'}},save(){saves++;}},w=createWishes(store);
 assert.deepEqual(w.heart('a',{id:'bal-ganesh',love:true}).loved,['bal-ganesh']);w.heart('a',{id:'bal-ganesh',love:true});assert.equal(saves,1);
 w.heart('b',{id:'bal-ganesh',love:true});assert.deepEqual(w.totals()[0],{name:'Bal Ganesh suit',kind:'Clothes',hearts:2});
 assert.deepEqual(w.list('c').loved,[]);assert.deepEqual(w.list(null).loved,[]);
 assert.deepEqual(w.heart('b',{id:'bal-ganesh',love:false}).loved,[]);createAccounts(store).remove('a');assert.equal(w.totals()[0].hearts,0);
 for(const id of ['nope','__proto__','constructor',undefined])assert.throws(()=>w.heart('a',{id,love:true}),{status:404});
 assert.throws(()=>w.heart('a',{id:'bal-ganesh',love:'yes'}),{status:400});
});
test('every idea has its picture and nothing reads as a shop',()=>{
 assert.equal(new Set(WISHES.map(w=>w.id)).size,WISHES.length);for(const f of FILES)assert.ok(fs.existsSync(path.join(__dirname,'../public/wishes',f)),f);
 assert.match(fs.readFileSync(path.join(__dirname,'../public/wishes.js'),'utf8'),/Nothing is for sale yet/);
});
test('guests can heart without signing in, and totals stay private',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-wishes-'));const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'x'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;
 const first=await fetch(base+'/api/wishes');assert.equal(first.status,200);assert.equal(Object.keys(store.state.profiles).length,0);
 const body=await first.json();assert.deepEqual(body.loved,[]);assert.doesNotMatch(JSON.stringify(body),/"hearts"/);
 const post=(b,h={})=>fetch(base+'/api/wishes',{method:'POST',headers:{'Content-Type':'application/json',...h},body:JSON.stringify(b)});
 assert.equal((await post({id:'bal-ganesh',love:true})).status,401);
 const cookie=(await fetch(base+'/api/me')).headers.get('set-cookie').split(';')[0];
 assert.equal((await post({id:'bal-ganesh',love:true},{cookie})).status,200);
 assert.equal((await post({id:'bal-ganesh',love:true},{cookie,origin:'https://evil.example'})).status,403);
 assert.deepEqual((await (await fetch(base+'/api/wishes',{headers:{cookie}})).json()).loved,['bal-ganesh']);
 assert.equal((await fetch(base+'/api/admin/community',{headers:{cookie}})).status,403);
 const img=await fetch(base+'/wishes/bal-ganesh.webp');assert.equal(img.headers.get('content-type'),'image/webp');
 for(const bad of ['/wishes/nope.webp','/wishes/..%2fserver.js'])assert.equal((await fetch(base+bad)).status,404);
 const html=await (await fetch(base+'/')).text();assert.match(html,/<section id="wishes"[^>]*hidden>/);
});
