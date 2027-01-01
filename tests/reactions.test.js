'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createReactions,REACTIONS,CHANTS}=require('../lib/reactions');
const {createBhagwan}=require('../lib/bhagwan'),{createMoksha}=require('../lib/moksha'),{createApp}=require('../server');
const memory=()=>({state:{rooms:{},mokshaRooms:{},bhagwanRooms:{}},save(){}});
test('only ready-made reactions, one per person every 1.8 seconds, newest twelve kept briefly',()=>{
 let time=1000;const r=createReactions({now:()=>time});
 assert.throws(()=>r.add('a','p','hello'),{status:400});r.add('a','p','🙏');assert.throws(()=>r.add('a','p','👏'),{status:429});
 for(let i=0;i<150;i++)r.add('a','crowd'+i,'👏');assert.equal(r.recent('a').length,12);assert.throws(()=>r.add('a','p','👏'),{status:429},'a busy room does not reset the wait');
 time+=1800;r.add('a','p','Jai Shri Ram');assert.equal(r.recent('b').length,0);time+=8000;assert.deepEqual(r.recent('a'),[]);
});
test('every button in the browser is a reaction the server accepts',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../public/reactions.js'),'utf8'),buttons=[];
 const el=()=>({dataset:{},classList:{add(){}},setAttribute(){},addEventListener(){},append(...x){for(const b of x)if(b.dataset?.emoji)buttons.push(b.dataset.emoji);}});
 const window={};vm.runInNewContext(src,{window,document:{createElement:el}});window.SanatanReactions.create();
 assert.ok(buttons.length>=10);for(const b of buttons)assert.ok(REACTIONS.includes(b),b);for(const c of CHANTS)assert.ok(buttons.includes(c),c);
});
test('Guess the Bhagwan: chants cannot hint at the answer to someone still guessing',()=>{
 const g=createBhagwan(memory()),host={id:'h',signedIn:true},a={id:'a'},b={id:'b'},code=g.create(host,{total:5,seconds:20,name:'Host'}).code;
 g.join(a,code,'Asha');g.join(b,code,'Bala');g.react(a,code,'Radha Radha');assert.deepEqual(g.view('b',code).reactions.map(x=>[x.name,x.emoji]),[['Asha','Radha Radha']]);
 assert.equal(JSON.stringify(g.view('b',code).reactions).includes('"a"'),false);assert.throws(()=>g.react({id:'x'},code,'🙏'),{status:404});
 g.action(host,code,{action:'start',round:1});assert.throws(()=>g.react(b,code,'🙏'),{status:409});assert.deepEqual(g.view('b',code).reactions,[]);
 const revision=g.view('b',code).revision;g.action(b,code,{action:'answer',round:1,option:0});g.react(b,code,'Jai Shri Ram');
 assert.equal(g.view('b',code).revision,revision+1,'a reaction is not a game change');assert.deepEqual(g.view('a',code).reactions,[]);
 g.action(host,code,{action:'reveal',round:1});assert.equal(g.view('a',code).reactions.at(-1).emoji,'Jai Shri Ram');
 g.action(host,code,{action:'end',round:1});assert.throws(()=>g.react(a,code,'🙏'),{status:409});
});
test('Moksha Patam accepts chants too',()=>{
 const g=createMoksha(memory()),code=g.create({id:'h',signedIn:true},{mode:'online',size:28,capacity:2}).code;
 assert.equal(g.react({id:'h'},code,'Jai Jagannath').reactions[0].emoji,'Jai Jagannath');
});
test('Tambola: reactions reach everyone as one small message and chants wait for the reveal',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-react-')),a=createApp({DATA_DIR:dir,HOST_CODE:'secret'});await new Promise(r=>a.server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+a.server.address().port+'/api',abort=new AbortController();
 try{
  const join=async()=>(await fetch(base+'/me')).headers.get('set-cookie').split(';')[0];
  const post=async(cookie,url,b,status=200)=>{const r=await fetch(base+url,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(b)});const j=await r.json();assert.equal(r.status,status,JSON.stringify(j));return j;};
  const host=await join(),one=await join(),two=await join(),viewer=await join(),room='/rooms/'+(await post(host,'/rooms',{hostCode:'secret'},201)).code;
  await post(one,room+'/join',{name:'Private Name'});await post(two,room+'/join',{name:'Two'});await post(viewer,room+'/react',{emoji:'🙏'},403);
  const revision=a.store.state.rooms[room.slice(7)].revision,res=await fetch(base+room+'/events',{headers:{cookie:viewer},signal:abort.signal}),reader=res.body.getReader();let text='';
  await post(one,room+'/react',{emoji:'Jai Shri Ram'});await post(one,room+'/react',{emoji:'👏'},429);await post(two,room+'/react',{emoji:'🎉'});await post(host,room+'/react',{emoji:'free text'},400);
  while(!/event: reaction\ndata: .*\n\n/.test(text))text+=new TextDecoder().decode((await reader.read()).value);
  const events=JSON.parse(text.match(/event: reaction\ndata: (.*)\n/)[1]);assert.deepEqual(events.map(e=>e.emoji),['Jai Shri Ram','🎉']);assert.deepEqual(Object.keys(events[0]),['id','emoji']);
  assert.equal(a.store.state.rooms[room.slice(7)].revision,revision);
  await post(host,room+'/action',{type:'start'});await post(host,room+'/action',{type:'draw'});await post(host,room+'/react',{emoji:'Radha Radha'},409);await post(host,room+'/react',{emoji:'🙏'});
 }finally{abort.abort();a.server.closeAllConnections();await new Promise(r=>a.server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
});
