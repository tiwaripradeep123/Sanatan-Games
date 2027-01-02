'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../server'),{daily}=require('../lib/daily'),{NOTICE}=require('../lib/family');
const hash=t=>createHash('sha256').update(t).digest('hex'),DAY=86400000;
async function setup(t,env={},open='everyone'){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-family-')),{server,store,sweepRooms}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'h',...env});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,state=store.state;if(open)state.features.children={mode:open};
 const call=async(p,c,body)=>{const r=await fetch(base+p,{redirect:'manual',headers:{cookie:'sg_session='+c.repeat(64),...(body?{'Content-Type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});return {status:r.status,headers:r.headers,data:r.headers.get('content-type')?.includes('json')?await r.json():null};};
 const person=(id,c,adult=true)=>{state.profiles[id]={id,name:id,createdAt:'2026-01-01',...(adult?{googleId:'g-'+id,adultConfirmedAt:'2026-12-31'}:{})};if(adult)state.googleAccounts['g-'+id]=id;state.tokens[hash(c.repeat(64))]=id;};
 const child=(name,more={})=>({action:'add',name,picture:'peacock',level:'listens',consent:true,version:NOTICE,pin:'2468',...more});
 const fam=(c,body)=>call('/api/family',c,body);
 const finish=async c=>{const day=new Date().toISOString().slice(0,10),picks=daily(day).questions.map(q=>q.answer);return call('/api/today',c,{day,picks});};
 return {state,call,person,child,fam,finish,sweepRooms};
}
const points=async(s,c)=>(await s.call('/api/journey',c)).data.xp;
const OWNER='11111111-1111-4111-8111-111111111111';
test('the switch starts at admins only, and nobody else sees or saves anything',async t=>{
 const s=await setup(t,{GOOGLE_ADMIN_OWNER_IDENTITY:OWNER+':1'},null);s.person('a','a');s.person('b','b');s.state.profiles.a.googleId=OWNER;
 assert.equal((await s.fam('a',s.child('Chiku'))).status,200);assert.deepEqual((await s.call('/api/nav-profile','a')).data.features,['new-home','children','logo-vote']);
 assert.deepEqual((await s.fam('b')).data,{enabled:false,ready:false});assert.equal((await s.fam('b',s.child('Mithu'))).status,403);const nav=(await s.call('/api/nav-profile','b')).data;assert.equal(nav.family,null);assert.deepEqual(nav.features,['new-home']);
 const code=(await s.fam('a',{action:'invite'})).data.code;assert.equal((await s.fam('b',{action:'accept',code,consent:true,version:NOTICE,pin:'1357'})).status,403);
 const kid=(await s.fam('a')).data.children[0].id;await s.fam('a',{action:'play',player:kid});s.state.features.children={mode:'off'};
 assert.equal((await s.call('/api/nav-profile','a')).data.child,false,'switching it off puts the phone back with the grown-up');assert.equal((await s.call('/family','a')).status,303);assert.ok(s.state.profiles[kid],'progress is kept');
});
test('only the owner can change a switch',async t=>{
 const s=await setup(t,{GOOGLE_ADMIN_OWNER_IDENTITY:OWNER+':1',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'x',APP_ORIGIN:'https://example.test'},null);s.person('a','a');s.person('b','b');s.state.profiles.a.googleId=OWNER;
 s.state.googleAdminSessions[hash('a'.repeat(64))]={identity:OWNER+':1',expires:Date.now()+60000};s.state.adminSessions[hash('b'.repeat(64))]=Date.now()+60000;
 const set=(c,b)=>s.call('/api/admin/features',c,b);assert.equal((await set('b',{key:'children',mode:'everyone'})).status,403);assert.equal((await s.call('/api/admin','b')).data.features,null);
 assert.equal((await set('a',{key:'constructor',mode:'off'})).status,400);assert.equal((await set('a',{key:'children',mode:'x'})).status,400);
 assert.equal((await set('a',{key:'children',mode:'everyone'})).data.features.find(f=>f.key==='children').mode,'everyone');assert.equal((await s.fam('b',s.child('Mithu'))).status,200);assert.deepEqual((await s.call('/api/nav-profile','z')).data.features,['new-home','children'],'a first visit knows what is open');
});
test('only a signed-in adult who agrees can add a child, and only the listed details are kept',async t=>{
 const s=await setup(t);s.person('a','a');s.person('g','b',false);
 assert.equal((await s.fam('b',s.child('Chiku'))).status,403);
 for(const bad of [{consent:false},{version:'old'},{name:''},{name:'x'.repeat(21)},{picture:'constructor'},{level:'x'},{pin:'12'}])assert.equal((await s.fam('a',s.child('Chiku',bad))).status,400,JSON.stringify(bad));
 assert.equal(Object.values(s.state.profiles).filter(p=>p.child).length,0);
 const r=await s.fam('a',s.child(' Chiku ',{birthday:'2019-01-01',email:'x@example.test'}));assert.equal(r.status,200);assert.equal(r.data.children[0].name,'Chiku');
 const p=s.state.profiles[r.data.children[0].id];assert.deepEqual(Object.keys(p),['id','name','createdAt','child']);assert.deepEqual(Object.keys(p.child),['picture','level','adults','consent','playedAt']);assert.equal(p.child.consent.by,'a');
 assert.ok(!JSON.stringify(s.state).includes('2468'),'the PIN itself is never stored');
 for(let i=0;i<5;i++)await s.fam('a',s.child('c'+i));assert.equal((await s.fam('a',s.child('seven'))).status,409);
});
test('each player keeps their own progress, and going back to the adult needs the PIN',async t=>{
 const s=await setup(t);s.person('a','a');const kids=[(await s.fam('a',s.child('Chiku'))).data.children[0].id];kids.push((await s.fam('a',s.child('Mithu'))).data.children[1].id);
 assert.equal((await s.finish('a')).data.earnedXp,15);
 let r=await s.fam('a',{action:'play',player:kids[0]});assert.equal(r.data.active,kids[0]);assert.match(r.headers.getSetCookie().join(),new RegExp('sg_player='+kids[0]));assert.equal(r.data.children[1].earned,undefined,'a child does not see the other child’s progress');
 assert.equal(await points(s,'a'),0);assert.equal((await s.finish('a')).data.earnedXp,15);assert.equal(await points(s,'a'),15);
 assert.equal((await s.fam('a',{action:'play',player:kids[1]})).status,200,'child to child needs no PIN');assert.equal(await points(s,'a'),0);
 assert.equal((await s.fam('a',{action:'play',player:'me'})).status,403);assert.equal((await s.fam('a',{action:'play',player:'me',pin:'2468'})).status,200);assert.equal(await points(s,'a'),15);
 const seen=(await s.fam('a')).data.children[0];assert.equal(seen.earned.points,15);assert.equal(seen.week.at(-1),true);
});
test('five wrong PINs close the way back for a while, even for the right one',async t=>{
 const s=await setup(t);s.person('a','a');const id=(await s.fam('a',s.child('Chiku'))).data.children[0].id;await s.fam('a',{action:'play',player:id});
 for(let i=0;i<5;i++)assert.equal((await s.fam('a',{action:'play',player:'me',pin:'0000'})).status,403);
 assert.equal((await s.fam('a',{action:'play',player:'me',pin:'2468'})).status,429);assert.equal(s.state.tokens[hash('a'.repeat(64))],id);
});
test('a child cannot reach the adult’s account, organizer tools, sign-in or hosting',async t=>{
 const s=await setup(t),key=hash('a'.repeat(64));s.person('a','a');const id=(await s.fam('a',s.child('Chiku'))).data.children[0].id;s.state.adminSessions[key]=Date.now()+DAY;
 assert.equal((await s.call('/api/admin','a')).status,200);await s.fam('a',{action:'play',player:id});
 for(const p of ['/api/admin','/api/account/preferences','/api/community/ideas','/api/telemetry/preferences'])assert.equal((await s.call(p,'a')).status,403,p);
 for(const [p,b] of [['/api/admin/login',{code:'h'}],['/api/auth/age',{month:1,year:1980,consent:true}],['/api/account/delete',{confirm:'DELETE'}],['/api/guest-progress',{action:'add'}]])assert.equal((await s.call(p,'a',b)).status,403,p);
 for(const p of ['/admin','/account','/family','/signin','/auth/google','/connect','/?code=x'])assert.equal((await s.call(p,'a')).headers.get('location'),'/players',p);
 assert.equal((await s.call('/api/moksha','a',{action:'create',mode:'online',size:36,capacity:2})).status,401);
 for(const b of [{action:'remove',id},{action:'pin',pin:'1111'},s.child('Sneaky'),{action:'edit',id,name:'x',picture:'lotus',level:'listens'}])assert.equal((await s.fam('a',b)).status,403,b.action);
 const nav=(await s.call('/api/nav-profile','a')).data;assert.equal(nav.isAdmin,false);assert.equal(nav.signedIn,false);assert.equal(nav.family.active.name,'Chiku');
});
test('other players see a child’s picture name, and children stay out of the results archive',async t=>{
 const s=await setup(t,{SUPABASE_URL:'https://example.supabase.co',SUPABASE_SECRET_KEY:'k'}),real=globalThis.fetch;t.mock.method(globalThis,'fetch',(u,o)=>String(u).includes('supabase')?Promise.reject(Error('offline')):real(u,o));
 s.person('a','a');s.person('h','b');const id=(await s.fam('a',s.child('Chiku'))).data.children[0].id;await s.fam('a',{action:'play',player:id});
 await s.call('/api/admin/login','b',{code:'h'});const code=(await s.call('/api/rooms','b',{title:'T'})).data.code;
 await s.call('/api/rooms/'+code+'/join','a',{name:'Chiku Sharma'});await s.call('/api/rooms/'+code+'/join','b',{name:'Host'});
 const room=s.state.rooms[code];assert.equal(room.players[id].name,'Peacock');assert.equal(s.state.profiles[id].name,'Chiku');
 for(const type of ['start','finish'])await s.call('/api/rooms/'+code+'/action','b',{type});
 assert.deepEqual(s.state.archive[room.id].results.map(x=>x.player_id),['h']);
});
test('a result saved for the wrong player can be moved once, within the daily limits',async t=>{
 const s=await setup(t);s.person('a','a');const one=(await s.fam('a',s.child('Chiku'))).data.children[0].id,two=(await s.fam('a',s.child('Mithu'))).data.children[1].id;
 await s.fam('a',{action:'play',player:one});await s.finish('a');assert.equal((await s.fam('a')).data.last.kind,'today');
 assert.equal((await s.fam('a',{action:'move',to:'someone'})).status,404);assert.equal((await s.fam('a',{action:'move',to:two})).status,200);
 assert.equal(await points(s,'a'),0);assert.ok(s.state.cardOffers[two]);assert.equal(s.state.cardOffers[one],undefined);assert.equal((await s.fam('a',{action:'move',to:two})).status,409);
 // A lesson Mithu already finished is not counted twice.
 const {version}=(await s.call('/api/learning/lesson/family-gratitude','a')).data,lesson={id:'family-gratitude',version,confirm:true};await s.fam('a',{action:'play',player:two});assert.equal((await s.call('/api/learning/complete','a',lesson)).data.correct,true);
 await s.fam('a',{action:'play',player:one});await s.call('/api/learning/complete','a',lesson);assert.equal(await points(s,'a'),15);await s.fam('a',{action:'move',to:two});assert.equal(await points(s,'a'),0);
 await s.fam('a',{action:'play',player:two});assert.equal(await points(s,'a'),30);
});
test('removing a child, or deleting the last adult’s account, removes everything kept about the child',async t=>{
 const s=await setup(t),key=hash('a'.repeat(64));s.person('a','a');const ids=[];for(const n of ['Chiku','Mithu'])ids.push((await s.fam('a',s.child(n))).data.children.at(-1).id);
 for(const id of ids){await s.fam('a',{action:'play',player:id});await s.finish('a');}
 await s.fam('a',{action:'play',player:'me',pin:'2468'});assert.equal((await s.fam('a',{action:'remove',id:ids[0]})).status,200);assert.ok(!JSON.stringify(s.state).includes(ids[0]));assert.ok(JSON.stringify(s.state).includes(ids[1]));
 s.person('b','b');assert.equal((await s.fam('b',{action:'remove',id:ids[1]})).status,404,'another adult cannot touch the child');
 assert.equal((await s.call('/api/account/delete','a',{confirm:'DELETE'})).status,200);const left=JSON.stringify(s.state);for(const x of [ids[1],'Mithu'])assert.ok(!left.includes(x),x);assert.equal(s.state.tokens[key],undefined);assert.equal(s.state.familyPins.a,undefined);
});
test('switching children off puts a child session back with its adult',async t=>{
 const s=await setup(t),key=hash('a'.repeat(64));s.person('a','a');const id=(await s.fam('a',s.child('Chiku'))).data.children[0].id;await s.fam('a',{action:'play',player:id});
 s.state.profiles.a.adultConfirmedAt=undefined;assert.equal((await s.call('/api/nav-profile','a')).data.signedIn,true);assert.equal(s.state.tokens[key],'a');assert.equal(s.state.grownUps[key],undefined);
});
test('every step has one right answer among its choices, and the pictures exist',()=>{
 const {SHLOKAS,task}=require('../lib/shloka-path'),seeds=require('../lib/learning-seeds');
 for(const [id,s] of Object.entries(SHLOKAS)){
  const verse=seeds.find(x=>x.id===id).verse.replace(/[।॥]/g,' ').replace(/\s+/g,' ');
  s.lines.forEach((l,i)=>{assert.ok(verse.includes(l.text),l.text);assert.equal(l.gap[0].replace('___',l.gap[2][0]),l.text);assert.ok(l.text.includes(l.word[0])||l.word[0]==='मध्य'&&l.text.includes('मध्य'));
   for(const level of ['listens','reads-a-little','reads-well']){const t=task(id,i,level),ids=t.options.map(o=>o.id);assert.equal(new Set(ids).size,level==='listens'?2:3);assert.ok(ids.includes(t.answer));if(level==='listens')for(const o of t.options){assert.ok(o.name);assert.ok(fs.existsSync(path.join(__dirname,'../public/faces/word-'+o.id+'.svg')),o.id);}}});
  for(const [w] of s.words)assert.ok(verse.includes(w),w);
 }
});
test('a child walks a shloka step by step, it counts as one lesson, and a step can be moved',async t=>{
 const s=await setup(t);s.person('a','a');const a=(await s.fam('a',s.child('Chiku'))).data.children[0].id,b=(await s.fam('a',s.child('Mithu',{level:'reads-well'}))).data.children[1].id;
 assert.equal((await s.call('/api/path','a')).status,403);assert.equal((await s.call('/learn/path','a')).headers.get('location'),'/players');
 assert.ok((await s.call('/api/learning/lesson/vakratunda','a')).data.deeper.ask);
 await s.fam('a',{action:'play',player:a});assert.equal((await s.call('/learn/path','a')).status,200);assert.equal((await s.call('/api/learning/lesson/vakratunda','a')).data.deeper,undefined);
 const v=(await s.call('/api/path','a')).data.shlokas.find(x=>x.id==='vakratunda'),go=(i,answer=v.steps[i].answer)=>s.call('/api/path','a',{shloka:'vakratunda',step:i,answer});
 assert.equal((await go(1)).status,409);assert.equal((await go(0,'modak-small')).status,400);assert.equal((await s.call('/api/path','a',{shloka:'constructor',step:0})).status,404);
 for(let i=0;i<3;i++)assert.equal((await go(i)).data.earnedXp,0);
 assert.equal((await go(3)).data.earnedXp,15);assert.equal((await go(3)).data.earnedXp,0);assert.equal(await points(s,'a'),15);
 const moved=await s.fam('a',{action:'move',to:b});assert.equal(moved.status,200);assert.equal(await points(s,'a'),0);assert.ok(s.state.pathSteps[b]['vakratunda-3']);assert.equal(s.state.pathSteps[a]['vakratunda-3'],undefined);
 await s.fam('a',{action:'play',player:b});assert.equal((await s.call('/api/path','a')).data.shlokas[0].steps[0].options.length,3);assert.equal(await points(s,'a'),0);
 await s.fam('a',{action:'play',player:'me',pin:'2468'});const kids=(await s.fam('a')).data.children;assert.equal(kids[0].earned.steps,3);assert.equal(kids[0].week.at(-1),true);
 await s.fam('a',{action:'remove',id:a});assert.equal(s.state.pathSteps[a],undefined);
});
test('an invite shares the children with one more adult, once, and keeps the adults private',async t=>{
 let clock=Date.now();t.mock.method(Date,'now',()=>clock);
 const s=await setup(t);for(const [id,c] of [['a','a'],['b','b'],['c','c']]){s.person(id,c);s.state.profiles[id].googleName='Grown '+id;}s.person('g','d',false);
 assert.equal((await s.fam('a',{action:'invite'})).status,409);const kid=(await s.fam('a',s.child('Chiku'))).data.children[0].id;
 const first=(await s.fam('a',{action:'invite'})).data.code,code=(await s.fam('a',{action:'invite'})).data.code;assert.ok(!JSON.stringify(s.state).includes(code),'only a fingerprint is stored');
 assert.equal((await s.fam('b',{action:'look',code:first})).status,404,'a new invite ends the old one');
 const look=await s.fam('d',{action:'look',code});assert.equal(look.data.from,'Grown a');assert.ok(!JSON.stringify(look.data).includes('Chiku'));
 const yes={action:'accept',code,consent:true,version:NOTICE,pin:'1357'};
 assert.equal((await s.fam('d',yes)).status,403,'a guest cannot join');assert.equal((await s.fam('a',yes)).status,409);assert.equal((await s.fam('b',{...yes,consent:false})).status,400);assert.equal((await s.fam('b',{...yes,pin:'1'})).status,400);
 assert.equal((await s.fam('b',{action:'play',player:kid})).status,404);
 const joined=await s.fam('b',yes);assert.equal(joined.status,200);assert.equal(joined.data.children[0].name,'Chiku');assert.equal(joined.data.adults[0].name,'Grown a');assert.equal((await s.fam('c',yes)).status,404,'an invite works once');
 await s.finish('b');await s.fam('b',{action:'play',player:kid});await s.finish('b');
 const mine=(await s.fam('a')).data;assert.equal(mine.children[0].earned.points,15,'both see the same progress');assert.equal(await points(s,'a'),0);assert.ok(!JSON.stringify(mine.adults).includes('points'));
 await s.fam('b',{action:'play',player:'me',pin:'1357'});assert.equal((await s.fam('b',{action:'remove',id:kid})).status,403,'only the adult who added a child can delete them');
 await s.fam('b',s.child('Mithu'));assert.deepEqual((await s.fam('a')).data.children.map(x=>[x.name,x.mine]),[['Chiku',true],['Mithu',false]],'children added later are shared too');
 await s.fam('b',{action:'play',player:kid});const split=await s.fam('a',{action:'unshare',id:'b'});assert.deepEqual(split.data.children.map(x=>x.name),['Chiku']);
 assert.equal((await s.call('/api/nav-profile','b')).data.child,false,'their phone goes back to their own face');assert.deepEqual((await s.fam('b')).data.children.map(x=>x.name),['Mithu']);
 const late=(await s.fam('a',{action:'invite'})).data.code;clock+=48*3600000+1;assert.equal((await s.fam('b',{action:'look',code:late})).status,404,'it ends after two days');
});
test('the other adult keeps a child when the first deletes their account',async t=>{
 const s=await setup(t);s.person('a','a');s.person('b','b');
 await s.fam('a',s.child('Chiku'));const code=(await s.fam('a',{action:'invite'})).data.code;
 assert.equal((await s.fam('b',{action:'accept',code,consent:true,version:NOTICE,pin:'1357'})).status,200);assert.equal((await s.fam('b')).data.ready,true);
 await s.call('/api/account/delete','a',{confirm:'DELETE'});const left=Object.values(s.state.profiles).filter(p=>p.child);
 assert.equal(left.length,1);assert.deepEqual(left[0].child.adults,['b']);
});
