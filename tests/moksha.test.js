'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {board,resolveMove,createMoksha,TOKENS}=require('../lib/moksha');
const {createApp}=require('../server');
test('Moksha boards have valid transitions and deterministic exact-finish rules',()=>{
 for(const size of [36,64,100]){
  const links=board(size);assert.equal(new Set(links.map(l=>l.from)).size,links.length);const side=Math.sqrt(size),loc=n=>{const row=Math.floor((n-1)/side),c=(n-1)%side;return {row,col:row%2?side-1-c:c};};const lanes=links.map(l=>{const a=loc(l.from),b=loc(l.to);assert.equal(a.col,b.col,'Link should use a single lane');return {col:a.col,min:Math.min(a.row,b.row),max:Math.max(a.row,b.row)};});for(let i=0;i<lanes.length;i++)for(let j=i+1;j<lanes.length;j++){const a=lanes[i],b=lanes[j];assert.ok(a.col!==b.col||a.max<b.min||b.max<a.min,'Links cannot overlap in a lane');}
  for(const l of links){assert.ok(l.from>1&&l.from<size&&l.to>1&&l.to<size);assert.equal(l.kind==='ladder',l.to>l.from);assert.ok(l.name&&l.meaning&&l.lesson);}
  assert.equal(resolveMove(size,size-2,6,false).to,size);assert.equal(resolveMove(size,size-2,6,true).to,size-2);
  assert.equal(resolveMove(size,size-2,2,true).to,size);
 }
 assert.deepEqual(resolveMove(36,4,1),{from:4,dice:1,landing:5,to:8,link:board(36).find(l=>l.from===5)});
 assert.equal(resolveMove(36,19,2).to,9);
 // Simulate seeded races to guard against accidentally unfinishable boards.
 let seed=12345;const dice=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 1+seed%6;};
 for(const size of [36,64,100]){const samples=[];for(let i=0;i<1000;i++){let pos=1,rolls=0;while(pos<size&&rolls<2000){pos=resolveMove(size,pos,dice(),false).to;rolls++;}assert.equal(pos,size);samples.push(rolls);}samples.sort((a,b)=>a-b);console.log('Moksha '+size+' squares: median '+samples[500]+' rolls; p90 '+samples[900]);assert.ok(samples[900]<150);}
});
test('Moksha authoritative room ownership, replay, host controls, expiry and XP',()=>{
 let time=1000000,code=123456;const store={state:{rooms:{}},save(){}},g=createMoksha(store,{now:()=>time,rng:(min,max)=>min===1?6:code++});
 const guest={id:'guest',signedIn:false},host={id:'host',signedIn:true},other={id:'other',signedIn:false};
 assert.throws(()=>g.create(guest,{mode:'online',size:36,capacity:2}),{status:401});
 let r=g.create(host,{mode:'online',size:36,capacity:2,name:'Host'}),c=r.code;
 assert.throws(()=>g.view(other.id,c),{status:404});
 r=g.join(guest,c,'Friend','lotus');assert.equal(r.players.length,2);assert.equal(new Set(r.players.map(p=>p.token)).size,2);assert.ok(r.players.every(p=>TOKENS.includes(p.token)));assert.throws(()=>g.join(other,c,'Third'),{status:409});
 assert.throws(()=>g.action(guest,c,{action:'start',revision:r.revision}),{status:403});
 r=g.action(host,c,{action:'start',revision:r.revision});const old=r.revision;assert.throws(()=>g.action(guest,c,{action:'roll',revision:old}),{status:403});
 r=g.action(host,c,{action:'roll',revision:old,dice:1});assert.equal(r.lastMove.dice,6);assert.equal(r.players[0].position,7);
 assert.throws(()=>g.action(host,c,{action:'roll',revision:old}),{status:409});
 assert.throws(()=>g.action(guest,c,{action:'roll',revision:r.revision}),{status:409});
 time+=4100;r=g.action(guest,c,{action:'roll',revision:r.revision});assert.equal(r.players[1].position,7);
 r=g.action(host,c,{action:'pause',revision:r.revision});assert.throws(()=>g.action(host,c,{action:'roll',revision:r.revision}),{status:409});
 r=g.action(host,c,{action:'resume',revision:r.revision});store.state.mokshaRooms[c].players[0].position=35;time+=4100;r=g.action(host,c,{action:'roll',revision:r.revision});assert.equal(r.status,'finished');assert.equal(r.xp,35);assert.equal(g.history(guest.id)[0].points,25);assert.throws(()=>g.action(host,c,{action:'roll',revision:r.revision}),{status:409});
 let solo=g.create(host,{mode:'solo',size:36,name:'Host'});store.state.mokshaRooms[solo.code].players[0].position=35;solo=g.action(host,solo.code,{action:'roll',revision:solo.revision});assert.equal(solo.xp,0);
 assert.equal(g.history(host.id).reduce((a,x)=>a+x.points,0),35);
 let local=g.create(guest,{mode:'local',size:64,capacity:3,names:['Grandma','Child'],token:'peacock',tokens:['elephant','peacock']});assert.equal(local.players.length,3);assert.equal(local.players[1].name,'Grandma');assert.equal(local.players[0].token,'peacock');assert.equal(local.players[1].token,'elephant');assert.equal(new Set(local.players.map(p=>p.token)).size,3);assert.ok(local.players.every(p=>p.mine));
 assert.equal(g.hasProgress(guest.id),true);time+=25*3600000;g.sweep();assert.throws(()=>g.view(host.id,c),{status:404});assert.equal(g.history(host.id).length,2);
});
test('Moksha HTTP endpoints preserve existing accounts, privacy and Journey integration',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-moksha-'));const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'test-host'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;async function req(p,cookie,b){return fetch(base+p,{headers:{...(cookie?{cookie}:{}),...(b?{'Content-Type':'application/json'}:{})},...(b?{method:'POST',body:JSON.stringify(b)}:{})});}
 let a=await req('/api/moksha');const guest=a.headers.get('set-cookie').split(';')[0];assert.equal((await a.json()).boards[100].length,15);
 const hostToken='a'.repeat(64),key=createHash('sha256').update(hostToken).digest('hex');store.state.profiles.host={id:'host',name:'Host',googleId:'test-identity'};store.state.tokens[key]='host';const host='sg_session='+hostToken;
 assert.equal((await req('/api/moksha',guest,{action:'create',mode:'online',size:36,capacity:2})).status,401);
 a=await req('/api/moksha',host,{action:'create',mode:'online',size:36,capacity:2,name:'Host'});assert.equal(a.status,201);let r=await a.json();const c=r.code;
 assert.equal((await req('/api/moksha/'+c,guest)).status,404);
 a=await req('/api/moksha',guest,{action:'join',code:c,name:'Friend'});assert.equal(a.status,200);r=await a.json();assert.equal(r.host,false);assert.equal(JSON.stringify(r).includes('profileId'),false);
 a=await req('/api/moksha/'+c,host,{action:'start',revision:r.revision});r=await a.json();assert.equal(r.status,'playing');store.state.mokshaRooms[c].players[0].position=35;
 a=await req('/api/moksha/'+c,host,{action:'roll',revision:r.revision});assert.equal((await a.json()).status,'finished');
 assert.equal((await(await req('/api/journey',host)).json()).games.xp,35);
 assert.equal((await req('/api/admin',host)).status,401);
 assert.equal((await req('/play/moksha-patam')).status,200);assert.match(await(await req('/play/moksha-patam')).text(),/src="\/brand.webp"/);
});
