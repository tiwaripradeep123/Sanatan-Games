'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createBhagwan,BANK}=require('../lib/bhagwan');
const {CARDS,EXTRA}=require('../lib/cards');
const {PICTURES,FILES}=require('../lib/clue-art');
const {createApp}=require('../server');
test('question bank has unique answers, three choices and 2–4 visual clues',()=>{assert.equal(new Set(BANK.map(q=>q[0])).size,BANK.length);for(const [answer,clues,wrong,lesson] of BANK){assert.ok(clues.length>=2&&clues.length<=4);assert.equal(new Set([answer,...wrong]).size,3);assert.ok(lesson.length>20);}});
test('every clue has its own listed picture on disk and no picture is unused',()=>{
 const used=new Set(['LICENSE.txt']);for(const [,clues] of BANK){assert.equal(new Set(clues.map(c=>c[0])).size,clues.length);for(const [picture] of clues){assert.ok(PICTURES.has(picture),picture);used.add(picture+'.webp');}}for(const c of [...CARDS,...EXTRA])used.add(c.picture+'.webp');
 assert.deepEqual([...used].sort(),[...FILES].sort());assert.deepEqual(fs.readdirSync(path.join(__dirname,'../public/clues')).sort(),[...FILES].sort());
});
test('shared room: login gate, guest and late join, private locked answers, server scoring, timeout, replay and reconnect',()=>{
 let time=1000,code=100000;const store={state:{rooms:{},mokshaRooms:{}},save(){}};
 const g=createBhagwan(store,{now:()=>time,rng:(min,max)=>min===100000?code++:max-1,capacity:3});
 const host={id:'host',signedIn:true,displayName:'Host'},guest={id:'guest',signedIn:false},late={id:'late',signedIn:false},other={id:'other'};
 assert.throws(()=>g.create(guest),{status:401});let r=g.create(host,{total:5,seconds:20});const c=r.code;
 assert.equal(r.status,'lobby');assert.deepEqual(r.options,[]);assert.throws(()=>g.view(other.id,c),{status:404});
 g.join(guest,c,'Guest');r=g.action(host,c,{action:'start',round:1});assert.equal(r.options.length,3);assert.equal(r.correct,null);
 assert.throws(()=>g.action(guest,c,{action:'reveal',round:1}),{status:403});
 g.join(late,c,'Late');assert.throws(()=>g.join(other,c,'Other'),{status:409});const correct=store.state.bhagwanRooms[c].deck[0].correct;
 g.action(guest,c,{action:'answer',round:1,option:correct});
 assert.equal(g.view(host.id,c).myAnswer,null);assert.equal(g.view(host.id,c).leaderboard.find(p=>p.name==='Guest').score,0);
 assert.throws(()=>g.action(guest,c,{action:'answer',round:1,option:correct}),{status:409});assert.throws(()=>g.action(late,c,{action:'answer',round:1,option:9}),{status:400});
 time+=20000;r=g.view(guest.id,c);assert.equal(r.status,'reveal');assert.equal(r.timedOut,true);assert.equal(r.seconds,20);assert.equal(g.view(late.id,c).correct,correct,'everyone sees the same reveal');assert.equal(r.correct,correct);assert.equal(r.score,100);assert.equal(g.view(guest.id,c).score,100);
 assert.throws(()=>g.action(guest,c,{action:'answer',round:1,option:correct}),{status:409});assert.equal(g.join(guest,c,'Different').score,100);
 r=g.action(host,c,{action:'next',round:1});assert.equal(r.round,2);assert.equal(r.myAnswer,null);assert.throws(()=>g.action(guest,c,{action:'answer',round:1,option:0}),{status:409});
 for(let i=2;i<=5;i++){assert.equal(g.action(host,c,{action:'reveal',round:i}).timedOut,false);r=g.action(host,c,{action:'next',round:i});}
 assert.equal(r.status,'finished');assert.equal(g.view(guest.id,c).score,100);
 const next=g.action(host,c,{action:'replay',round:5,revision:r.revision});assert.notEqual(next.code,c);assert.equal(next.status,'lobby');assert.equal(g.view(guest.id,c).rematchCode,next.code);
 const recovered=createBhagwan(store,{now:()=>time});assert.equal(recovered.view(guest.id,c).score,100);
});
test('the round reveals as soon as every player has answered',()=>{
 let code=100000;const store={state:{rooms:{},mokshaRooms:{}},save(){}},g=createBhagwan(store,{now:()=>1000,rng:(min,max)=>min===100000?code++:max-1});
 const host={id:'host',signedIn:true},guest={id:'guest'},c=g.create(host,{total:5}).code;g.join(guest,c,'Guest');g.action(host,c,{action:'start',round:1});
 const {correct}=store.state.bhagwanRooms[c].deck[0];assert.equal(g.action(host,c,{action:'answer',round:1,option:correct}).status,'question');
 const r=g.action(guest,c,{action:'answer',round:1,option:(correct+1)%3});assert.equal(r.status,'reveal');assert.equal(r.timedOut,false);assert.equal(r.score,0);assert.equal(g.view(host.id,c).score,100);
});
test('HTTP quiz routes use existing sessions, same-origin writes, QR and explicit invite page',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-bhagwan-'));const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;
 async function session(){const r=await fetch(base+'/api/bhagwan');assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];}
 const host=await session(),guest=await session(),outsider=await session();
 const post=(url,cookie,b,origin=base)=>fetch(base+url,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(b)});
 const get=(url,cookie)=>fetch(base+url,{headers:{cookie}});
 assert.equal((await post('/api/bhagwan',guest,{action:'create'})).status,401);
 const token=host.split('=')[1],key=crypto.createHash('sha256').update(token).digest('hex');store.state.profiles[store.state.tokens[key]].googleId='test-google-identity';
 assert.equal((await post('/api/bhagwan',host,{action:'create',total:5,seconds:20})).status,403,'an account that has not confirmed its age cannot host');store.state.profiles[store.state.tokens[key]].adultConfirmedAt='2026-12-31';
 assert.equal((await post('/api/bhagwan',host,{action:'create'},'https://evil.example')).status,403);
 const created=await post('/api/bhagwan',host,{action:'create',total:5,seconds:20});assert.equal(created.status,201);const r=await created.json(),url='/api/bhagwan/'+r.code;
 const page=await fetch(base+'/play/guess-the-bhagwan?join='+r.code);assert.equal(page.status,200);assert.match(await page.text(),/Guess the Bhagwan/);
 const qr=await get(url+'/qr',host);assert.equal(qr.status,200);assert.match(await qr.text(),/<svg/);
 const picture=await fetch(base+'/clues/sun.webp');assert.equal(picture.status,200);assert.equal(picture.headers.get('content-type'),'image/webp');assert.equal((await fetch(base+'/clues/missing.webp')).status,404);
 assert.equal((await get(url,outsider)).status,404);assert.equal((await post('/api/bhagwan',guest,{action:'join',code:r.code,name:'Guest'})).status,200);
 assert.equal((await post(url,host,{action:'start',round:1})).status,200);const live=await (await get(url,guest)).json();assert.equal(live.options.length,3);assert.equal(live.correct,null);
 assert.ok((await (await fetch(base+'/api/health')).json()).games.includes('guess-the-bhagwan'));
});
