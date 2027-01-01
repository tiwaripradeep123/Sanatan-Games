'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {board,SIZES,resolveMove,createMoksha,TOKENS}=require('../lib/moksha'),art=require('../public/moksha-boards');
const {createApp}=require('../server');
test('Both Moksha boards have valid transitions and deterministic exact-finish rules',()=>{
 assert.deepEqual(SIZES,[54,28]);for(const size of [36,64,100])assert.throws(()=>board(size),{status:400});
 for(const size of SIZES){
  const links=board(size),ends=links.flatMap(l=>[l.from,l.to]);assert.equal(new Set(ends).size,ends.length,'no square is shared by two links');
  for(const l of links){assert.ok(l.from>1&&l.from<size&&l.to>1&&l.to<size);assert.equal(l.kind==='ladder',l.to>l.from);assert.ok(l.name&&l.sanskrit&&l.meaning&&l.lesson);}
  assert.equal(resolveMove(size,size-2,6,false).to,size);assert.equal(resolveMove(size,size-2,6,true).to,size-2);
  assert.equal(resolveMove(size,size-2,2,true).to,size);
 }
 assert.deepEqual(resolveMove(54,1,3),{from:1,dice:3,landing:4,to:15,link:board(54).find(l=>l.from===4)});
 assert.equal(resolveMove(28,18,2).to,12);
 // Simulate seeded races to guard against accidentally unfinishable boards.
 let seed=12345;const dice=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 1+Math.floor(seed/4294967296*6);};
 for(const size of SIZES){const samples=[];for(let i=0;i<1000;i++){let pos=1,rolls=0;while(pos<size&&rolls<2000){pos=resolveMove(size,pos,dice(),false).to;rolls++;}assert.equal(pos,size);samples.push(rolls);}samples.sort((a,b)=>a-b);console.log('Moksha '+size+' squares: median '+samples[500]+' rolls; p90 '+samples[900]);assert.ok(samples[900]<60);}
});
test('Board art matches the rules, and no snake, ladder or resting piece covers a number or a name',()=>{
 for(const size of SIZES){const b=art.BOARDS[size],lotus=size===28;
  assert.deepEqual(Object.fromEntries(art.linksOf(b).map(l=>[l.from,l.to])),Object.fromEntries(board(size).map(l=>[l.from,l.to])),'drawing and rules agree');
  const words=[];for(let n=1;n<=size;n++){const [x,y,anchor]=art.numberAt(b,n),fs=lotus?22:13.5,w=String(n).length*fs*.6;words.push({t:n,x0:anchor==='start'?x:anchor==='end'?x-w:x-w/2,x1:anchor==='start'?x+w:anchor==='end'?x:x+w/2,y0:y-fs*.7,y1:y});}
  const numbers=words.slice();if(!lotus)for(const l of board(size)){const [x,y]=art.nameAt(b,l.from);words.push({t:l.name,x0:x,x1:x+Math.min(51,l.name.length*7.6),y0:y-9,y1:y+2});}
  for(const w of words)assert.ok(w.x0>=b.view[0]&&w.x1<=b.view[2]);
  const gap=(w,x,y)=>Math.hypot(Math.max(w.x0-x,0,x-w.x1),Math.max(w.y0-y,0,y-w.y1)),links=art.linksOf(b),half=(l,i)=>l.snake?(i<4?10:l.w/2*(1-.6*i/l.pts.length)):l.w/2;
  for(const l of links)l.pts.forEach(([x,y],i)=>{for(const w of words)assert.ok(gap(w,x,y)-half(l,i)>0,size+': link from '+l.from+' touches '+w.t);});
  for(const l of links)for(const m of links)if(l.from<m.from)l.pts.forEach((p,i)=>m.pts.forEach((q,j)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])-half(l,i)-half(m,j)>1,size+': '+l.from+' crosses '+m.from)));
  for(let count=2;count<=6;count++)for(let n=1;n<=size;n++){const starts=board(size).some(l=>l.from===n);for(let seat=0;seat<count;seat++){const s=art.spot(b,seat,n,count);if(!starts)assert.ok(gap(numbers[n-1],s.x,s.y)-s.r>-1.5,size+': piece covers '+n+' for '+count+' players');}}
 }
});
test('A room that began on a retired board can be finished, and its rematch uses a current board',()=>{
 let code=200000;const store={state:{rooms:{}},save(){}},g=createMoksha(store,{rng:(min,max)=>min===1?6:code++}),me={id:'me'};
 const r=g.create(me,{mode:'solo',size:28}),saved=store.state.mokshaRooms[r.code];saved.size=36;saved.links=[{from:16,to:9,kind:'snake',name:'Krodha',sanskrit:'क्रोध',meaning:'Anger',lesson:'Breathe.'}];saved.players[0].position=10;
 let v=g.action(me,r.code,{action:'roll',revision:r.revision});assert.equal(v.size,36);assert.equal(v.players[0].position,9);
 v=g.action(me,r.code,{action:'end',revision:v.revision});v=g.action(me,r.code,{action:'rematch',revision:v.revision});assert.equal(g.view('me',v.rematchCode).size,54);
});
test('Moksha authoritative room ownership, replay, host controls, expiry and XP',()=>{
 let time=1000000,code=123456;const store={state:{rooms:{}},save(){}},g=createMoksha(store,{now:()=>time,rng:(min,max)=>min===1?6:code++});
 const guest={id:'guest',signedIn:false},host={id:'host',signedIn:true},other={id:'other',signedIn:false};
 assert.throws(()=>g.create(guest,{mode:'online',size:28,capacity:2}),{status:401});
 let r=g.create(host,{mode:'online',size:28,capacity:2,name:'Host'}),c=r.code;
 assert.throws(()=>g.view(other.id,c),{status:404});
 r=g.join(guest,c,'Friend','lotus');assert.equal(r.players.length,2);assert.equal(new Set(r.players.map(p=>p.token)).size,2);assert.ok(r.players.every(p=>TOKENS.includes(p.token)));assert.throws(()=>g.join(other,c,'Third'),{status:409});
 assert.throws(()=>g.action(guest,c,{action:'start',revision:r.revision}),{status:403});
 r=g.action(host,c,{action:'start',revision:r.revision});const old=r.revision;assert.throws(()=>g.react(other,c,'👏'),{status:404});assert.throws(()=>g.react(guest,c,'spam'),{status:400});const reaction=g.react(guest,c,'👏');assert.equal(reaction.reactions[0].emoji,'👏');assert.equal(reaction.reactions[0].seat,1);assert.equal(JSON.stringify(reaction).includes('profileId'),false);assert.equal(g.view(host.id,c).revision,old);assert.equal(g.view(host.id,c).reactions.length,1);assert.throws(()=>g.react(guest,c,'🙏'),{status:429});assert.throws(()=>g.action(guest,c,{action:'roll',revision:old}),{status:403});
 r=g.action(host,c,{action:'roll',revision:old,dice:1});assert.equal(r.lastMove.dice,6);assert.equal(r.players[0].position,7);
 assert.throws(()=>g.action(host,c,{action:'roll',revision:old}),{status:409});
 assert.throws(()=>g.action(guest,c,{action:'roll',revision:r.revision}),{status:409});
 time+=4100;r=g.action(guest,c,{action:'roll',revision:r.revision});assert.equal(r.players[1].position,7);
 r=g.action(host,c,{action:'pause',revision:r.revision});assert.throws(()=>g.action(host,c,{action:'roll',revision:r.revision}),{status:409});
 r=g.action(host,c,{action:'resume',revision:r.revision});store.state.mokshaRooms[c].players[0].position=27;time+=4100;r=g.action(host,c,{action:'roll',revision:r.revision});assert.equal(r.status,'playing');assert.equal(r.xp,35);assert.equal(r.players[0].rank,1);assert.equal(g.history(guest.id).length,0);assert.throws(()=>g.action(host,c,{action:'roll',revision:r.revision}),{status:403});store.state.mokshaRooms[c].players[1].position=27;time+=4100;r=g.action(guest,c,{action:'roll',revision:r.revision});assert.equal(r.status,'finished');assert.deepEqual(r.finishers,[0,1]);assert.equal(r.players[1].rank,2);assert.equal(g.history(guest.id)[0].points,25);
 let solo=g.create(host,{mode:'solo',size:28,name:'Host'});store.state.mokshaRooms[solo.code].players[0].position=27;solo=g.action(host,solo.code,{action:'roll',revision:solo.revision});assert.equal(solo.xp,0);
 assert.equal(g.history(host.id).reduce((a,x)=>a+x.points,0),35);
 let local=g.create(guest,{mode:'local',size:54,capacity:3,names:['Grandma','Child'],token:'peacock',tokens:['elephant','peacock']});assert.equal(local.players.length,3);assert.equal(local.players[1].name,'Grandma');assert.equal(local.players[0].token,'peacock');assert.equal(local.players[1].token,'elephant');assert.equal(new Set(local.players.map(p=>p.token)).size,3);assert.ok(local.players.every(p=>p.mine));
 assert.equal(g.hasProgress(guest.id),true);time+=25*3600000;g.sweep();assert.throws(()=>g.view(host.id,c),{status:404});assert.equal(g.history(host.id).length,2);
});
test('Moksha HTTP endpoints preserve existing accounts, privacy and Journey integration',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-moksha-'));const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'test-host'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;async function req(p,cookie,b){return fetch(base+p,{headers:{...(cookie?{cookie}:{}),...(b?{'Content-Type':'application/json'}:{})},...(b?{method:'POST',body:JSON.stringify(b)}:{})});}
 let a=await req('/api/moksha');const guest=a.headers.get('set-cookie').split(';')[0];assert.equal((await a.json()).boards[54].length,10);
 const hostToken='a'.repeat(64),key=createHash('sha256').update(hostToken).digest('hex');store.state.profiles.host={id:'host',name:'Host',googleId:'test-identity',adultConfirmedAt:'2026-12-31'};store.state.tokens[key]='host';const host='sg_session='+hostToken;
 assert.equal((await req('/api/moksha',guest,{action:'create',mode:'online',size:28,capacity:2})).status,401);
 a=await req('/api/moksha',host,{action:'create',mode:'online',size:28,capacity:2,name:'Host'});assert.equal(a.status,201);let r=await a.json();const c=r.code;
 assert.equal((await req('/api/moksha/'+c,guest)).status,404);
 a=await req('/api/moksha',guest,{action:'join',code:c,name:'Friend'});assert.equal(a.status,200);r=await a.json();assert.equal(r.host,false);assert.equal(JSON.stringify(r).includes('profileId'),false);
 a=await req('/api/moksha/'+c,host,{action:'start',revision:r.revision});r=await a.json();assert.equal(r.status,'playing');store.state.mokshaRooms[c].players[0].position=27;
 a=await req('/api/moksha/'+c,host,{action:'roll',revision:r.revision});const first=await a.json();assert.equal(first.status,'playing');assert.equal(first.players[0].rank,1);assert.equal(first.turn,1);
 assert.equal((await(await req('/api/journey',host)).json()).games.xp,35);
 assert.equal((await req('/api/admin',host)).status,401);
 const audio=await fetch(base+'/sound-cues.wav',{headers:{Range:'bytes=0-43'}});assert.equal(audio.status,206);assert.equal(audio.headers.get('content-type'),'audio/wav');assert.equal(Buffer.from(await audio.arrayBuffer()).toString('ascii',0,4),'RIFF');assert.equal((await fetch(base+'/sound-cues.wav',{method:'HEAD'})).status,200);
 assert.equal((await req('/play/moksha-patam')).status,200);assert.match(await(await req('/play/moksha-patam')).text(),/src="\/brand.webp"/);
});

test('Late joins, host lock, individual standings, opt-in rematch and existing rooms',()=>{
 let time=1000000,code=135790;const store={state:{rooms:{}},save(){}},g=createMoksha(store,{now:()=>time,rng:(min)=>min===1?6:code++});
 const h={id:'h',signedIn:true},a={id:'a',signedIn:false},b={id:'b',signedIn:false},c={id:'c',signedIn:false};
 let r=g.create(h,{mode:'online',size:28,capacity:4,name:'Host'}),old=r.code;
 r=g.join(a,old,'Alice');r=g.action(h,old,{action:'start',revision:r.revision});
 r=g.action(h,old,{action:'lock',locked:true,revision:r.revision});assert.equal(r.joinable,false);assert.throws(()=>g.join(b,old,'Bob'),{status:409});assert.equal(g.join(a,old,'Alice').players.length,2);
 assert.throws(()=>g.action(a,old,{action:'lock',locked:false,revision:r.revision}),{status:403});
 r=g.action(h,old,{action:'lock',locked:false,revision:r.revision});assert.equal(r.joinable,true);
 store.state.mokshaRooms[old].players[0].position=27;r=g.action(h,old,{action:'roll',revision:r.revision});assert.equal(r.status,'playing');assert.equal(r.turn,1);
 const lock=r.rollAfter;r=g.join(b,old,'Bob');assert.equal(r.players[2].position,1);assert.equal(r.turn,1);assert.equal(r.rollAfter,lock);assert.equal(r.players[0].rank,1);
 time+=4100;store.state.mokshaRooms[old].players[1].position=27;r=g.action(a,old,{action:'roll',revision:r.revision});assert.equal(r.turn,2);assert.equal(r.status,'playing');
 r=g.join(c,old,'Charlie');assert.equal(r.players.length,4);assert.equal(r.turn,2);
 time+=4100;store.state.mokshaRooms[old].players[2].position=27;r=g.action(b,old,{action:'roll',revision:r.revision});assert.equal(r.turn,3);assert.equal(r.status,'playing');
 time+=4100;store.state.mokshaRooms[old].players[3].position=27;r=g.action(c,old,{action:'roll',revision:r.revision});assert.equal(r.status,'finished');assert.deepEqual(r.finishers,[0,1,2,3]);assert.throws(()=>g.join({id:'stranger'},old,'New'),{status:409});
 assert.throws(()=>g.action(a,old,{action:'rematch',revision:r.revision}),{status:403});r=g.action(h,old,{action:'rematch',revision:r.revision});assert.ok(r.rematchCode!==old);const next=r.rematchCode;assert.equal(g.view(h.id,next).status,'lobby');assert.equal(g.view(h.id,next).players.length,1);assert.equal(g.view(a.id,old).rematchCode,next);assert.throws(()=>g.view(a.id,next),{status:404});assert.equal(g.join(a,next,'Alice').players.length,2);assert.equal(g.action(h,old,{action:'rematch',revision:r.revision}).rematchCode,next);
 let solo=g.create(h,{mode:'solo',size:28});let saved=store.state.mokshaRooms[solo.code];delete saved.finishers;saved.status='finished';saved.winner=0;saved.players[0].position=28;assert.equal(g.view(h.id,solo.code).players[0].rank,1);
});
