'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {createApp}=require('../server'),{createStore}=require('../lib/store'),{localDay,addDays}=require('../lib/local-day'),{daily}=require('../lib/daily'),{PICTURES}=require('../lib/clue-art');
async function setup(t,env={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-redesign-'));
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'test-host',APP_ORIGIN:'https://example.com',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',...env});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,state=store.state;let n=0;
 function person(extra={}){const id='person-'+(++n),token=String(n%10).repeat(64);state.profiles[id]={id,name:'Person '+n,...extra};state.tokens[createHash('sha256').update(token).digest('hex')]=id;return {id,cookie:'sg_session='+token};}
 const get=(p,who,headers={})=>fetch(base+p,{redirect:'manual',headers:{...(who?{cookie:who.cookie}:{}),...headers}});
 const post=(p,who,body={})=>fetch(base+p,{method:'POST',headers:{cookie:who.cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
 return {dir,store,state,person,get,post,adult:()=>person({googleId:'g-'+(n+1),adultConfirmedAt:'2026-12-31'})};
}
const year=new Date().getUTCFullYear();

test('age step: adults continue, minors are stopped, and the birth date is never stored',async t=>{
 const {state,person,get,post}=await setup(t),child=person(),grown=person();
 assert.match((await get('/auth/google',child)).headers.get('location'),/^\/signin\?/);
 assert.equal((await post('/api/auth/age',grown,{month:1,year:1980})).status,400,'consent is required');
 assert.equal((await post('/api/auth/age',grown,{month:13,year:1980,consent:true})).status,400);
 assert.equal((await (await post('/api/auth/age',child,{month:1,year:year-10,consent:true})).json()).result,'minor');
 // Trying again with an adult year does not open the door.
 assert.equal((await (await post('/api/auth/age',child,{month:1,year:1980,consent:true})).json()).result,'minor');
 assert.match((await get('/auth/google',child)).headers.get('location'),/^\/signin\?/);
 assert.equal((await (await post('/api/auth/age',grown,{month:2,year:1980,consent:true})).json()).result,'adult');
 assert.match((await get('/auth/google',grown)).headers.get('location'),/^https:\/\/example\.supabase\.co\//);
 assert.doesNotMatch(JSON.stringify([state.ageChecks,state.profiles]),new RegExp('1980|'+(year-10)));
});
test('the birthday month itself is not yet treated as eighteen',async t=>{
 const {person,post}=await setup(t),d=new Date();
 assert.equal((await (await post('/api/auth/age',person(),{month:d.getUTCMonth()+1,year:d.getUTCFullYear()-18,consent:true})).json()).result,'minor');
});
test('existing accounts must confirm once before hosting; a minor is signed out',async t=>{
 const {state,person,get,post}=await setup(t),old=person({googleId:'old'}),young=person({googleId:'young'});
 assert.equal((await (await get('/api/me',old)).json()).needsAge,true);
 assert.equal((await post('/api/rooms',old,{title:'x'})).status,403);
 assert.equal((await post('/api/auth/age',old,{month:1,year:1980,consent:true})).status,200);
 assert.equal((await (await get('/api/me',old)).json()).needsAge,false);
 assert.equal((await post('/api/rooms',old,{title:'x'})).status,201);
 assert.equal((await post('/api/auth/age',young,{month:1,year:year-9,consent:true})).status,200);
 assert.ok(!Object.values(state.tokens).includes(young.id));
});
test('only signed-in adults host, one game at a time across all games; guests join by code',async t=>{
 const {adult,person,get,post}=await setup(t),host=adult(),guest=person();
 const games={tambola:['/api/rooms',{title:'Family night'}],bhagwan:['/api/bhagwan',{action:'create',total:5,seconds:20}],moksha:['/api/moksha',{action:'create',mode:'online',capacity:4,size:36}]};
 for(const [p,b] of Object.values(games))assert.ok([401,403].includes((await post(p,guest,b)).status),p+' refuses guests');
 for(const [name,[p,b]] of Object.entries(games)){
  const r=await post(p,host,b);assert.equal(r.status,201,name+': '+await r.clone().text());
  const hosting=(await (await get('/api/hosting',host)).json()).hosting;assert.ok(hosting?.code,name);
  for(const [q,c] of Object.values(games)){const again=await post(q,host,c);assert.equal(again.status,409,name+' then '+q);assert.equal((await again.json()).hosting.code,hosting.code);}
  const found=await post('/api/find-room',guest,{code:hosting.code.slice(0,3)+' '+hosting.code.slice(3)});assert.equal(found.status,200);assert.ok((await found.json()).url.includes('join='+hosting.code));
  assert.equal((await (await post('/api/hosting/end',host)).json()).hosting,null,name+' ends');
 }
 assert.equal((await post('/api/moksha',guest,{action:'create',mode:'solo',size:36})).status,201,'solo play stays open to guests');
 assert.equal((await post('/api/find-room',guest,{code:'000000'})).status,404);
});
test('the person who opened a Tambola room runs it; other signed-in people do not',async t=>{
 const {adult,get,post}=await setup(t),host=adult(),other=adult();
 const room=await (await post('/api/rooms',host,{title:'Ours'})).json(),p='/api/rooms/'+room.code;
 assert.equal((await (await get(p,host)).json()).role,'host');assert.equal((await (await get(p,other)).json()).role,'viewer');
 assert.equal((await post(p+'/action',other,{type:'end'})).status,403);
});
test('account deletion removes personal data and keeps other people’s games intact',async t=>{
 const {state,adult,post}=await setup(t),gone=adult(),host=adult();
 const room=await (await post('/api/rooms',host,{title:'Ours'})).json();
 assert.equal((await post('/api/rooms/'+room.code+'/join',gone,{name:'Unique Family Name'})).status,200);
 const googleId=state.profiles[gone.id].googleId;state.googleAccounts[googleId]=gone.id;state.activityPreferences[gone.id]={inhale:4};
 assert.equal((await post('/api/account/delete',gone,{})).status,400);
 assert.equal((await post('/api/account/delete',gone,{confirm:'DELETE'})).status,200);
 const {authDeletions,...rest}=state,text=JSON.stringify(rest);
 for(const x of [gone.id,googleId,'Unique Family Name'])assert.ok(!text.includes(JSON.stringify(x)),x);
 assert.deepEqual(Object.keys(authDeletions),[googleId]);
 assert.equal(Object.values(state.rooms[room.code].players)[0].name,'Former player');
});
test('days follow the visitor’s own clock',()=>{
 const ms=Date.parse('2027-01-15T04:30:00Z');
 assert.equal(localDay(ms,'America/New_York'),'2027-01-14');assert.equal(localDay(ms,'Asia/Kolkata'),'2027-01-15');
 assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(addDays('2027-03-14',1),'2027-03-15');
});
test('Today’s five is the same for everyone on a day and changes the next day',async t=>{
 const {get}=await setup(t);
 for(let i=0;i<16;i++){const day=addDays('2027-01-01',i),set=daily(day);assert.deepEqual(set,daily(day));assert.equal(set.questions.length,5);for(const q of set.questions){assert.equal(q.options.length,3);assert.ok(q.clues.every(c=>PICTURES.has(c[0])&&c[1]));}assert.notDeepEqual(set.questions,daily(addDays(day,1)).questions);}
 const zone=z=>({cookie:'sg_tz='+encodeURIComponent(z)}),r=await get('/api/today',null,zone('Pacific/Kiritimati'));
 assert.equal((await r.json()).day,localDay(Date.now(),'Pacific/Kiritimati'));
 assert.equal((await get('/api/today',null,zone('Not/AZone'))).status,200);
});
test('festival dates follow the chosen place, not a North American default',async t=>{
 const {get}=await setup(t),load=async cookie=>{const d=await (await get('/api/festivals',null,{cookie})).json();return {...d,by:Object.fromEntries(d.festivals.map(f=>[f.id,f]))};};
 const india=await load('sg_tz=America%2FNew_York; sg_festival_tz=Asia%2FKolkata');
 assert.equal(india.place,'india');assert.equal(india.today,localDay(Date.now(),'Asia/Kolkata'));
 assert.equal(india.by['makar-sankranti'].date,'2027-01-15');assert.equal(india.by.diwali.date,'2027-10-29');assert.equal(india.by.holi.date,null);assert.equal(india.by['ram-navami'].date,'2027-04-15');
 // Until someone chooses, the device zone is the guess, including the older name Chrome reports.
 assert.equal((await load('sg_tz=Asia%2FCalcutta')).place,'india');
 const us=await load('sg_tz=Asia%2FKolkata; sg_festival_tz=America%2FChicago');
 assert.equal(us.place,'north-america');assert.equal(us.by['makar-sankranti'].date,'2027-01-14');assert.equal(us.by.diwali.date,null);
 assert.equal((await load('sg_festival_tz=Not%2FAZone; sg_tz=Asia%2FKolkata')).place,'india');
 const ics=(await (await get('/festivals.ics?place=india')).text()).replace(/\r\n /g,'');
 assert.match(ics,/VALUE=DATE:20270115\r\nDTEND/);assert.doesNotMatch(ics,/SUMMARY:Holi|New York/);assert.match(ics,/Date for India/);
});
test('calendar file, search files, page titles and cached assets',async t=>{
 const {get}=await setup(t);
 const ics=await (await get('/festivals.ics')).text();assert.match(ics,/^BEGIN:VCALENDAR\r\n/);assert.match(ics,/DTSTART;VALUE=DATE:20270114/);assert.doesNotMatch(ics,/Diwali/);
 assert.match(await (await get('/robots.txt')).text(),/Sitemap: https:\/\/sanatan\.games\/sitemap\.xml/);
 const map=await (await get('/sitemap.xml')).text();assert.match(map,/\/festivals\/makar-sankranti</);assert.doesNotMatch(map,/\/admin|\/account/);
 for(const [,url] of map.matchAll(/<loc>https:\/\/sanatan\.games([^<]*)<\/loc>/g))assert.equal((await get(url||'/')).status,200,url);
 const home=await (await get('/')).text(),fest=await (await get('/festivals')).text(),title=h=>/<title>(.*?)<\/title>/.exec(h)[1];
 assert.notEqual(title(home),title(fest));assert.match(home,/og:image" content="https:\/\/sanatan\.games\/share\.png/);
 const img=await get('/share.png');assert.equal(img.status,200);assert.equal(img.headers.get('content-type'),'image/png');
 const css=await get('/theme.css',null,{'accept-encoding':'gzip'});assert.equal(css.headers.get('content-encoding'),'gzip');
 assert.equal((await get('/theme.css',null,{'accept-encoding':'gzip','if-none-match':css.headers.get('etag')})).status,304);
});
test('a dated copy of the data is kept each day, seven at most',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-copies-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const store=createStore(dir);store.save();const day=86400000,start=Date.now()+day;
 for(let i=0;i<9;i++)store.backup(start+i*day);
 const files=fs.readdirSync(path.join(dir,'backups'));assert.equal(files.length,7);
 for(const f of files)JSON.parse(fs.readFileSync(path.join(dir,'backups',f),'utf8'));
});
