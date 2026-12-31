'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const {createReactions}=require('./reactions');
const error=(status,message)=>Object.assign(new Error(message),{status});
// Clues: [picture in public/clues, label]. Pictures show the clue, never the name of the answer.
const BANK=[
 ['Krishna',[['flute','Flute'],['peacock-feather','Peacock feathers'],['cow','Cow']],['Rama','Vishnu','Ganesha'],'Krishna is often depicted with a flute and peacock feather. Stories of his childhood in Vrindavan celebrate love and devotion.'],
 ['Ganesha',[['elephant','Elephant'],['toran','Auspicious beginnings'],['beads','Sacred beads'],['axe','Axe']],['Hanuman','Kartikeya','Shiva'],'Ganesha is traditionally remembered at new beginnings and is associated with wisdom and the removal of obstacles.'],
 ['Hanuman',[['vanara','Vanara'],['mountain','Mountain'],['rama','Devotion to Rama']],['Ganesha','Krishna','Kartikeya'],'The Ramayana celebrates Hanuman’s devotion, courage and service to Rama.'],
 ['Shiva',[['trident','Trident'],['crescent','Crescent moon'],['serpent','Serpent'],['kailash','Mount Kailash']],['Vishnu','Brahma','Surya'],'Shiva is often depicted with a trident, crescent moon and serpent, and is associated with meditation and transformation.'],
 ['Rama',[['bow','Bow and arrow'],['ayodhya','Prince of Ayodhya'],['forest','Forest exile']],['Krishna','Shiva','Ganesha'],'Rama is the central figure of the Ramayana, remembered for upholding dharma and keeping his promises.'],
 ['Lakshmi',[['lotus','Lotus'],['diwali','Diwali lights'],['elephants','Elephants']],['Saraswati','Durga','Parvati'],'Lakshmi is associated with prosperity, auspiciousness and well-being, and is often shown seated on a lotus.'],
 ['Saraswati',[['veena','Veena music'],['book','Book'],['swan','Swan']],['Lakshmi','Durga','Sita'],'Saraswati is associated with learning, wisdom, music and the arts.'],
 ['Durga',[['lion','Lion'],['trident','Trident'],['temple','Navaratri']],['Lakshmi','Saraswati','Sita'],'Durga is celebrated for courage and the triumph over Mahishasura; her stories are remembered during Navaratri.'],
 ['Vishnu',[['conch','Conch'],['discus','Discus'],['lotus-bloom','Lotus'],['garuda','Garuda']],['Shiva','Brahma','Surya'],'Vishnu is traditionally associated with preservation and is depicted with a conch, discus, mace and lotus.'],
 ['Brahma',[['vedas','Vedas'],['lotus','Lotus'],['four-faces','Four faces']],['Vishnu','Shiva','Ganesha'],'Brahma is traditionally associated with creation and is depicted with four faces.'],
 ['Surya',[['sun','Sun'],['horses','Horses'],['chariot','Chariot']],['Agni','Chandra','Varuna'],'Surya is the deity associated with the sun, traditionally depicted riding a chariot drawn by seven horses.'],
 ['Kartikeya',[['peacock','Peacock'],['commander','Commander'],['spears','Sacred spear (Vel)']],['Ganesha','Hanuman','Krishna'],'Kartikeya, also known as Skanda or Murugan, is associated with courage and is often depicted with a peacock and Vel.'],
 ['Agni',[['fire','Fire'],['sacred-flame','Sacred flame'],['ram','Ram']],['Surya','Varuna','Chandra'],'Agni is associated with fire and plays an important role in Vedic rituals.'],
 ['Chandra',[['moon','Moon'],['night-sky','Night sky'],['soma','Soma']],['Surya','Agni','Varuna'],'Chandra is associated with the moon and its phases.'],
 ['Sita',[['earth','Daughter of the earth'],['lanka','Ramayana'],['grove','Ashoka grove']],['Radha','Saraswati','Lakshmi'],'Sita is a central figure in the Ramayana, remembered for strength, dignity and resilience.'],
 ['Radha',[['flute-player','Krishna’s flute'],['vrindavan','Vrindavan'],['devotion','Bhakti']],['Sita','Durga','Saraswati'],'Radha is celebrated in many Krishna bhakti traditions as an embodiment of devotion and divine love.']
];
function shuffled(items,rng){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=rng(0,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function createBhagwan(store,{now=Date.now,rng=randomInt,capacity=300,canHost=()=>{}}={}){
 const reactions=createReactions({now});
 const state=store.state;state.bhagwanRooms??={};const rooms=state.bhagwanRooms;
 const clean=(v,fallback)=>typeof v==='string'&&v.trim()?v.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,32)||fallback:fallback;
 const active=r=>r.status!=='finished';
 const expired=r=>now()-r.updatedAt>(r.status==='lobby'?30*60000:24*3600000);
 function sweep(){let dirty=false;for(const [code,r] of Object.entries(rooms))if(expired(r)){delete rooms[code];dirty=true;}if(dirty)store.save();}
 function get(code){const r=Object.hasOwn(rooms,code)?rooms[code]:null;if(!r||expired(r))throw error(404,'Room not found or expired.');return r;}
 function save(r){r.revision++;r.updatedAt=now();store.save();}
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
 if(b.action==='answer'){if(r.status!=='question'||b.round!==r.round+1)throw error(409,'This round has closed.');if(me.answer!==null)throw error(409,'Your answer is already locked.');if(!Number.isInteger(b.option)||b.option<0||b.option>3)throw error(400,'Choose one of four options.');me.answer=b.option;save(r);return view(r,p.id);}
 if(r.host!==p.id)throw error(403,'Only the host can control rounds.');if(b.round!==r.round+1||b.revision!==r.revision&&b.action==='replay')throw error(409,'Game changed. Try again.');
 switch(b.action){case 'start':if(r.status!=='lobby')throw error(409,'Game already started.');open(r);break;
 case 'reveal':if(r.status!=='question')throw error(409,'Round already closed.');reveal(r);break;
 case 'next':if(r.status!=='reveal')throw error(409,'Reveal the answer first.');if(r.round+1>=r.deck.length){r.status='finished';save(r);}else{r.round++;open(r);}break;
 case 'end':if(r.status==='finished')throw error(409,'Game already finished.');if(r.status==='question')reveal(r);r.status='finished';save(r);break;
 case 'replay':if(r.status!=='finished')throw error(409,'Finish this game first.');if(r.rematchCode){try{return view(get(r.rematchCode),p.id);}catch(e){if(e.status!==404)throw e;}}const next=create(p,{name:me.name,total:r.deck.length,seconds:r.seconds});r.rematchCode=next.code;save(r);return next;
 default:throw error(400,'Unknown game action.');}return view(r,p.id);}
 function list(id){sweep();return Object.values(rooms).filter(r=>member(r,id)).sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,12).map(r=>({code:r.code,status:r.status,count:r.players.length,host:r.host===id}));}
 return {create,join,react,view:live,action,list,sweep,hasProgress:id=>Object.values(rooms).some(r=>member(r,id))};
}
module.exports={createBhagwan,BANK};
