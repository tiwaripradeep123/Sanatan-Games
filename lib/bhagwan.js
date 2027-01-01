'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const {createReactions}=require('./reactions');
const {localDay}=require('./local-day');
// Everyone who answers gets the same points for taking part, up to a daily limit. The score is kept as a note.
const FINISH_XP=25,DAILY_XP=35;
const error=(status,message)=>Object.assign(new Error(message),{status});
// Names carry the respectful form people use at home: Maa, Bhagwan, Ji, Dev, Rani.
// Clues: [picture in public/clues, label]. Pictures show the clue, never the name of the answer.
const BANK=[
 ['Krishna Bhagwan',[['flute','Flute'],['peacock-feather','Peacock feather'],['cow','Cow'],['butter','Butter']],['Ram Bhagwan','Vishnu Bhagwan'],'He is often shown with a flute and a peacock feather. Stories of his childhood in Vrindavan celebrate love and devotion.'],
 ['Ganesh Bhagwan',[['elephant','Elephant'],['mouse','Mouse'],['modak','Modak'],['beads','Sacred beads']],['Hanuman Ji','Kartikeya Bhagwan'],'He is remembered first at every new beginning, for wisdom and the removal of obstacles.'],
 ['Hanuman Ji',[['vanara','Vanara'],['mountain','Mountain'],['gada','Gada']],['Ganesh Bhagwan','Kartikeya Bhagwan'],'The Ramayana celebrates his devotion, courage and service to Ram Bhagwan.'],
 ['Shiv Bhagwan',[['trident','Trishul'],['crescent','Crescent moon'],['serpent','Serpent'],['kailash','Mount Kailash']],['Vishnu Bhagwan','Brahma Ji'],'He is often shown with a trishul, crescent moon and serpent, and is associated with meditation and transformation.'],
 ['Ram Bhagwan',[['bow','Bow and arrow'],['crown','Prince of Ayodhya'],['forest','Forest exile']],['Krishna Bhagwan','Shiv Bhagwan'],'The Ramayana tells his story. He is remembered for upholding dharma and keeping his promises.'],
 ['Lakshmi Maa',[['lotus','Lotus'],['coins','Gold coins'],['elephants','Elephants']],['Saraswati Maa','Durga Maa'],'She brings prosperity, auspiciousness and well-being, and is often shown seated on a lotus.'],
 ['Saraswati Maa',[['veena','Veena'],['book','Book'],['swan','Swan']],['Lakshmi Maa','Sita Maa'],'She is associated with learning, wisdom, music and the arts.'],
 ['Durga Maa',[['lion','Lion'],['trident-red','Trishul'],['kalash','Navaratri kalash']],['Lakshmi Maa','Saraswati Maa'],'She is celebrated for her courage and her triumph over Mahishasura. Her stories are remembered during Navaratri.'],
 ['Vishnu Bhagwan',[['conch','Conch'],['chakra','Sudarshan Chakra'],['lotus','Lotus'],['shesha','Shesha']],['Shiv Bhagwan','Surya Dev'],'He is the preserver, shown with a conch, chakra, gada and lotus.'],
 ['Brahma Ji',[['vedas','Vedas'],['lotus','Lotus'],['four-faces','Four faces']],['Vishnu Bhagwan','Shiv Bhagwan'],'He is associated with creation and is shown with four faces.'],
 ['Surya Dev',[['sun','Sun'],['horses','Horses'],['chariot','Chariot']],['Agni Dev','Chandra Dev'],'He rides across the sky in a chariot drawn by seven horses.'],
 ['Kartikeya Bhagwan',[['peacock','Peacock'],['commander','Commander'],['vel','Sacred spear (Vel)']],['Ganesh Bhagwan','Krishna Bhagwan'],'He is also known as Skanda or Murugan. He is associated with courage and is often depicted with a peacock and Vel.'],
 ['Agni Dev',[['fire','Fire'],['havan','Havan'],['goat','Goat']],['Surya Dev','Varun Dev'],'He is associated with fire and plays an important role in Vedic rituals.'],
 ['Chandra Dev',[['moon','Full moon'],['night-sky','Night sky'],['crescent','Crescent moon']],['Surya Dev','Varun Dev'],'He is associated with the moon and its phases.'],
 ['Sita Maa',[['earth','Daughter of the earth'],['ramayana','Ramayana'],['grove','Ashoka grove']],['Radha Rani','Lakshmi Maa'],'She is a central figure in the Ramayana, remembered for strength, dignity and resilience.'],
 ['Radha Rani',[['flute','Krishna’s flute'],['vrindavan','Vrindavan'],['devotion','Bhakti']],['Sita Maa','Durga Maa'],'She is celebrated in many Krishna bhakti traditions as an embodiment of devotion and divine love.']
];
function shuffled(items,rng){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=rng(0,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function createBhagwan(store,{now=Date.now,rng=randomInt,capacity=300,canHost=()=>{},onFinish=()=>{}}={}){
 const reactions=createReactions({now});
 const state=store.state;state.bhagwanRooms??={};state.bhagwanResults??={};const rooms=state.bhagwanRooms,results=state.bhagwanResults;
 const clean=(v,fallback)=>typeof v==='string'&&v.trim()?v.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,32)||fallback:fallback;
 const active=r=>r.status!=='finished';
 const expired=r=>now()-r.updatedAt>(r.status==='lobby'?30*60000:24*3600000);
 function sweep(){let dirty=false;for(const [code,r] of Object.entries(rooms))if(expired(r)){if(active(r))record(r,undefined,r.updatedAt);delete rooms[code];dirty=true;}if(dirty)store.save();}
 function get(code){const r=Object.hasOwn(rooms,code)?rooms[code]:null;if(!r||expired(r))throw error(404,'Room not found or expired.');return r;}
 function save(r){r.revision++;r.updatedAt=now();store.save();}
 // Rooms are removed after a day, so each player's result is saved on its own.
 function record(r,tz,at=now()){
  const rounds=r.status==='lobby'?0:r.round+1,met=r.deck.slice(0,rounds).map(q=>BANK[q.index][0]);
  for(const p of r.players){const key=r.id+':'+p.id;if(!p.played||results[key])continue;
   const today=localDay(at,tz),used=Object.values(results).filter(x=>x.profileId===p.id&&localDay(Date.parse(x.date),tz)>=today).reduce((a,x)=>a+x.points,0);
   results[key]={profileId:p.id,game:'Guess the Bhagwan',title:'Guess the Bhagwan · '+rounds+(rounds===1?' question':' questions'),date:new Date(at).toISOString(),points:Math.max(0,Math.min(FINISH_XP,DAILY_XP-used)),awards:[p.correct+' of '+rounds+' correct']};
   onFinish(p.id,met);}
 }
 function finish(r,tz){record(r,tz);r.status='finished';save(r);}
 function question(r){return r.deck[r.round];}
 function reveal(r,timedOut=false){if(r.status!=='question')return;const q=question(r);for(const p of r.players)if(p.answer===q.correct){p.score+=100;p.correct++;}r.status='reveal';r.timedOut=timedOut;save(r);}
 function tick(r){if(r.status==='question'&&now()>=r.deadline)reveal(r,true);}
 function member(r,id){return r.players.find(p=>p.id===id);}
 function view(r,id){tick(r);const me=member(r,id);if(!me)throw error(404,'Join this room first.');const q=question(r),shown=r.status==='reveal';return {code:r.code,host:r.host===id,status:r.status,revision:r.revision,round:r.round+1,total:r.deck.length,deadline:r.status==='question'?r.deadline:null,seconds:r.seconds,timedOut:shown&&r.timedOut===true,now:now(),count:r.players.length,answeredCount:r.status==='question'||shown?r.players.filter(p=>p.answer!==null).length:0,clues:q&&r.status!=='lobby'&&r.status!=='finished'?BANK[q.index][1]:[],options:q&&r.status!=='lobby'&&r.status!=='finished'?q.options:[],correct:shown?q.correct:null,lesson:shown?BANK[q.index][3]:null,myAnswer:me.answer,score:me.score,leaderboard:r.players.slice().sort((a,b)=>b.score-a.score||a.seat-b.seat).map(p=>({name:p.name,score:p.score,mine:p.id===id})),rematchCode:r.rematchCode||null};}
 // A chant can give the answer away, so nobody sees reactions until they have answered or the round is over.
 const waiting=(r,me)=>r.status==='lobby'||r.status==='reveal'||r.status==='question'&&me.answer!==null;
 function live(id,code){const r=get(code),me=member(r,id);return {...view(r,id),reactions:me&&waiting(r,me)?reactions.recent(r.id):[]};}
 function react(p,code,emoji){const r=get(code);tick(r);const me=member(r,p.id);if(!me)throw error(404,'Join this room first.');if(!active(r))throw error(409,'Game is no longer active.');if(!waiting(r,me))throw error(409,'Choose your answer first.');return {reaction:reactions.add(r.id,p.id,emoji,{name:me.name})};}
 function create(p,b={}){if(!p.signedIn)throw error(401,'Login to create the game.');sweep();canHost(p.id);if(Object.keys(rooms).length>=500)throw error(503,'Games are busy. Try again later.');
 const total=Number(b.total??10),seconds=Number(b.seconds??25);if(![5,10,15].includes(total)||![20,25,40].includes(seconds))throw error(400,'Choose a valid game length and timer.');
 let code;do{code=String(rng(100000,1000000));}while(rooms[code]||state.rooms?.[code]||state.mokshaRooms?.[code]);
 const deck=shuffled(BANK.map((_,i)=>i),rng).slice(0,total).map(index=>{const [answer,,wrong]=BANK[index],options=shuffled([answer,...wrong],rng);return {index,options,correct:options.indexOf(answer)};});
 const r={id:randomUUID(),code,host:p.id,players:[{id:p.id,seat:0,name:clean(b.name,p.displayName||'Host'),score:0,correct:0,answer:null}],deck,seconds,round:0,status:'lobby',deadline:null,revision:0,updatedAt:now()};rooms[code]=r;save(r);return view(r,p.id);}
 function join(p,code,name){const r=get(code);tick(r);if(member(r,p.id))return view(r,p.id);if(!active(r)||r.players.length>=capacity)throw error(409,'This room is finished or full.');r.players.push({id:p.id,seat:r.players.length,name:clean(name,p.displayName||'Guest '+(r.players.length+1)),score:0,correct:0,answer:null});save(r);return view(r,p.id);}
 function open(r){r.players.forEach(p=>p.answer=null);r.status='question';r.deadline=now()+r.seconds*1000;save(r);}
 function action(p,code,b){const r=get(code);tick(r);const me=member(r,p.id);if(!me)throw error(404,'Join this room first.');
 if(b.action==='answer'){if(r.status!=='question'||b.round!==r.round+1)throw error(409,'This round has closed.');if(me.answer!==null)throw error(409,'Your answer is already locked.');if(!Number.isInteger(b.option)||b.option<0||b.option>=question(r).options.length)throw error(400,'Choose one of the options.');me.answer=b.option;me.played=true;if(r.players.every(x=>x.answer!==null))reveal(r);else save(r);return view(r,p.id);}
 if(r.host!==p.id)throw error(403,'Only the host can control rounds.');if(b.round!==r.round+1||b.revision!==r.revision&&b.action==='replay')throw error(409,'Game changed. Try again.');
 switch(b.action){case 'start':if(r.status!=='lobby')throw error(409,'Game already started.');open(r);break;
 case 'reveal':if(r.status!=='question')throw error(409,'Round already closed.');reveal(r);break;
 case 'next':if(r.status!=='reveal')throw error(409,'Reveal the answer first.');if(r.round+1>=r.deck.length)finish(r,p.tz);else{r.round++;open(r);}break;
 case 'end':if(r.status==='finished')throw error(409,'Game already finished.');if(r.status==='question')reveal(r);finish(r,p.tz);break;
 case 'replay':if(r.status!=='finished')throw error(409,'Finish this game first.');if(r.rematchCode){try{return view(get(r.rematchCode),p.id);}catch(e){if(e.status!==404)throw e;}}const next=create(p,{name:me.name,total:r.deck.length,seconds:r.seconds});r.rematchCode=next.code;save(r);return next;
 default:throw error(400,'Unknown game action.');}return view(r,p.id);}
 function list(id){sweep();return Object.values(rooms).filter(r=>member(r,id)).sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,12).map(r=>({code:r.code,status:r.status,count:r.players.length,host:r.host===id}));}
 return {create,join,react,view:live,action,list,sweep,history:id=>Object.values(results).filter(r=>r.profileId===id).map(({profileId,...row})=>row),hasProgress:id=>Object.values(rooms).some(r=>member(r,id))||Object.values(results).some(r=>r.profileId===id)};
}
module.exports={createBhagwan,BANK};
