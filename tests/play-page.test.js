'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createApp}=require('../server'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function load(stored={},child=''){
 const window={SanatanDay:{today:()=>'2027-01-02'},SanatanPlayer:{child,key:n=>child?n+':'+child:n}},box={window,document:{addEventListener(){}},location:{search:''},URLSearchParams,Date,Math,localStorage:{getItem:k=>stored[k]??null}};
 vm.runInNewContext(read('public/home-scene.js'),box);vm.runInNewContext(read('public/play.js'),box);return window.SanatanPlayPage;
}
const plain=x=>JSON.parse(JSON.stringify(x)),KIDS=[{id:'k1',name:'Asha',picture:'parrot'},{id:'k2',name:'Kavi',picture:'peacock'}];
const family=(active='me')=>({ready:true,active,children:KIDS});
test('the pieces match the game and both boards are offered',()=>{
 const P=load(),{TOKENS,SIZES}=require('../lib/moksha');assert.deepEqual(Object.keys(P.PIECES),TOKENS);
 assert.deepEqual(Object.values(P.GAMES).map(g=>g.size).filter(Boolean).sort(),[...SIZES].sort());
});
test('a first visit starts on this phone against the computer',()=>{
 const P=load(),who=P.whoIs({},null),saved=P.read(who);assert.equal(saved.game,null);
 assert.deepEqual(plain(P.request('moksha',P.setupFor('moksha',saved,who),who)),{api:'/moksha',body:{action:'create',mode:'solo',size:54,capacity:2,name:'Player 1',token:'lotus',exact:false,names:[],tokens:[]},url:'/play/moksha-patam?room='});
});
test('the last setup comes back, and a new game starts with the same people',()=>{
 const players=[{id:'k1',name:'',token:'butterfly'},{id:'me',name:'',token:'diya'},{id:'',name:'Dadi',token:'sun'}];
 const P=load({'sg-play':JSON.stringify({game:'lotus',setups:{lotus:{way:'phone',players,exact:true}}})}),who=P.whoIs({displayName:'Pradeep T'},family()),saved=P.read(who);
 assert.equal(saved.game,'lotus');const r=plain(P.request('lotus',P.setupFor('lotus',saved,who),who)).body;
 assert.deepEqual([r.mode,r.size,r.capacity,r.name,r.names,r.tokens,r.exact],['local',28,3,'Asha',['Pradeep','Dadi'],['diya','sun'],true]);
 const next=plain(P.setupFor('moksha',saved,who));assert.deepEqual(next.players,players);assert.equal(next.exact,false);
});
test('a deleted child, damaged settings and repeated pieces are repaired',()=>{
 const P=load({'sg-play':JSON.stringify({game:'nope',setups:{lotus:{way:'x',players:[{id:'gone',name:'Old',token:'sun'},{id:'k1',name:'Typed',token:'sun'},{name:'B',token:'sun'},null]},guess:{rounds:999,seconds:'x'},__proto__:{}}})}),who=P.whoIs({},family()),saved=P.read(who),s=plain(saved.setups.lotus);
 assert.equal(saved.game,null);assert.equal(s.way,'phone');assert.equal(s.players.length,2);assert.deepEqual(s.players[0],{id:'k1',name:'',token:'sun'});assert.notEqual(s.players[1].token,'sun');assert.deepEqual([saved.setups.guess.rounds,saved.setups.guess.seconds],[10,25]);
 assert.equal(load({'sg-play':'{{'}).read(who).game,null);
});
test('each child keeps their own setup and cannot host',()=>{
 const adult={game:'guess',setups:{guess:{way:'call'}}},kid={game:'tambola',setups:{tambola:{way:'hall'},moksha:{way:'call'}}};
 const P=load({'sg-play':JSON.stringify(adult),'sg-play:k1':JSON.stringify(kid)},'k1'),who=P.whoIs({},family('k1')),saved=P.read(who);
 assert.equal(saved.game,null);assert.equal(saved.setups.tambola,undefined);assert.equal(saved.setups.guess,undefined);
 const s=P.setupFor('moksha',saved,who);assert.equal(s.way,'phone');assert.equal(P.request('moksha',s,who).body.name,'Asha');
 const html=P.view({game:'moksha',s,who,profile:{},again:true});assert.match(html,/Play again, Asha/);assert.doesNotMatch(html,/name="way"/);assert.match(html,/value="tambola" disabled/);
});
test('rooms carry the chosen options',()=>{
 const P=load(),who=P.whoIs({displayName:'Pradeep T'},null);
 assert.deepEqual(plain(P.request('guess',P.tidy('guess',{way:'hall',rounds:15,seconds:40},who),who).body),{action:'create',name:'Pradeep T',total:15,seconds:40});
 assert.equal(P.request('guess',P.tidy('guess',{},who),who).go,'/play/today');
 assert.deepEqual(plain(P.request('tambola',P.tidy('tambola',{title:'Holi',winners:3,guessing:false},who),who).room),{game:'tambola',title:'Holi',mode:'manual',guessingEnabled:false,claimLimit:3});
 assert.equal(P.request('lotus',P.tidy('lotus',{way:'call',seats:6},who),who).body.mode,'online');
});
test('the page has no inline styles and keeps typed names as text',()=>{
 const P=load(),who=P.whoIs({signedIn:true},null);
 for(const game of Object.keys(P.GAMES))for(const way of P.GAMES[game].ways){const html=P.view({game,who,profile:{signedIn:true},s:P.tidy(game,{way,players:[{name:'<b>x</b>'}]},who)});assert.doesNotMatch(html,/\sstyle=/);assert.doesNotMatch(html,/<b>x<\/b>/);}
});
test('only admins get the new page until the owner opens it',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-play-')),{server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'h'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const get=p=>fetch('http://127.0.0.1:'+server.address().port+p,{redirect:'manual'});
 for(const p of ['/','/play'])assert.doesNotMatch(await (await get(p)).text(),/data-play|play\.js/);assert.equal((await get('/play/moksha-patam')).status,200);
 store.state.features['one-play']={mode:'everyone'};const page=await (await get('/play')).text();assert.match(page,/data-play="one"/);
 assert.ok(page.indexOf('/play.js')>0&&page.indexOf('/play.js')<page.indexOf('/app.js'));assert.match(page,/play\.css/);const home=await (await get('/')).text();assert.match(home,/data-play="one"/);assert.doesNotMatch(home,/play\.js/);
 for(const [p,g] of [['/play/moksha-patam','moksha'],['/play/guess-the-bhagwan','guess'],['/play/bhakti-tambola','tambola']]){assert.equal((await get(p)).headers.get('location'),'/play?game='+g);assert.equal((await get(p+'?join=123456')).status,200);}
 for(const f of ['/play.js','/play.css'])assert.equal((await get(f)).status,200);
});
