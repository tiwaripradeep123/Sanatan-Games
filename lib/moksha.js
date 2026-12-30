'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const err=(status,message)=>Object.assign(new Error(message),{status});
const THEMES=['traditional','classic','serene'];
const V=[
 ['Seva','सेवा','Selfless service','Help someone without expecting anything in return.'],
 ['Satya','सत्य','Truthfulness','Speak honestly, even when it is difficult.'],
 ['Daya','दया','Compassion','Notice how others feel and offer kindness.'],
 ['Dhairya','धैर्य','Patience','Give a growing plant, or a friend, time.'],
 ['Dana','दान','Generosity','Share something with someone who needs it.'],
 ['Kshama','क्षमा','Forgiveness','Make room for a new beginning.'],
 ['Vinamrata','विनम्रता','Humility','Celebrate what others teach you.'],
 ['Bhakti','भक्ति','Devotion','Make time for what is sacred to you.']
];
const C=[
 ['Krodha','क्रोध','Anger','When anger arises, breathe and respond gently.'],
 ['Lobha','लोभ','Greed','Remember that sharing can bring joy.'],
 ['Ahamkara','अहंकार','Ego','Listen to other people and learn from them.'],
 ['Matsarya','मात्सर्य','Jealousy','Celebrate another person’s good fortune.'],
 ['Asatya','असत्य','Dishonesty','Tell the truth and make things right.'],
 ['Alasya','आलस्य','Inertia','Begin with one small helpful action.'],
 ['Moha','मोह','Attachment','Practice letting go of what you cannot control.']
];
const layouts={
 36:{up:[[3,15],[8,19],[14,26],[22,32]],down:[[17,5],[24,11],[30,18],[34,21]]},
 64:{up:[[3,15],[9,23],[17,34],[25,39],[38,54],[47,60]],down:[[20,7],[29,13],[36,19],[46,28],[57,41],[62,50]]},
 100:{up:[[3,19],[11,28],[20,42],[31,52],[45,65],[56,78],[68,89],[81,96]],down:[[24,8],[35,16],[49,26],[59,40],[73,51],[87,66],[97,82]]}
};
function board(size){
 const l=layouts[size];if(!l)throw err(400,'Choose a 36, 64 or 100 square board.');
 return [...l.up.map(([from,to],i)=>({from,to,kind:'ladder',name:V[i][0],sanskrit:V[i][1],meaning:V[i][2],lesson:V[i][3]})),...l.down.map(([from,to],i)=>({from,to,kind:'snake',name:C[i][0],sanskrit:C[i][1],meaning:C[i][2],lesson:C[i][3]}))];
}
function resolveMove(size,from,dice,exact=false,links=board(size)){
 if(!Number.isInteger(from)||from<1||from>=size||!Number.isInteger(dice)||dice<1||dice>6)throw err(400,'Invalid move.');
 const landing=exact&&from+dice>size?from:Math.min(size,from+dice),link=landing===from?null:links.find(x=>x.from===landing)||null;
 return {from,dice,landing,to:link?link.to:landing,link};
}
const clean=(value,fallback)=>typeof value==='string'&&value.trim()?value.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,32)||fallback:fallback;
const day=t=>new Date(t).toISOString().slice(0,10);
function createMoksha(store,{rng=randomInt,now=Date.now}={}){
 const state=store.state;state.mokshaRooms??={};state.mokshaResults??={};
 const rooms=state.mokshaRooms,results=state.mokshaResults;
 const active=r=>r.status==='lobby'||r.status==='playing'||r.status==='paused';
 const member=(r,id)=>r.host===id||r.players.some(p=>p.profileId===id);
 function sweep(){let changed=false;const t=now();for(const [code,r] of Object.entries(rooms)){const ttl=r.status==='lobby'?30*60000:active(r)?24*3600000:24*3600000;if(t-r.updatedAt>ttl){delete rooms[code];changed=true;}}if(changed)store.save();}
 function get(code){const r=Object.hasOwn(rooms,code)?rooms[code]:null;if(!r||now()-r.updatedAt>(r.status==='lobby'?30*60000:24*3600000))throw err(404,'Room not found or expired.');return r;}
 function requireMember(r,id){if(!member(r,id))throw err(404,'Room not found or you have not joined.');}
 function view(r,id){requireMember(r,id);const host=r.host===id,turn=r.players[r.turn];return {code:r.code,mode:r.mode,size:r.size,links:r.links,exact:r.exact,capacity:r.capacity,status:r.status,revision:r.revision,turn:r.turn,players:r.players.map(p=>({seat:p.seat,name:p.name,position:p.position,bot:p.bot,mine:p.profileId===id})),host,canRoll:r.status==='playing'&&(turn.profileId===id||turn.bot&&host),winner:r.winner,lastMove:r.lastMove,rollAfter:r.rollAfter,now:now(),xp:results[r.id+':'+id]?.points||0};}
 function save(r){r.revision++;r.updatedAt=now();store.save();}
 function create(p,b){sweep();const mode=b.mode;if(!['solo','local','online'].includes(mode))throw err(400,'Choose a play mode.');if(mode==='online'&&!p.signedIn)throw err(401,'Sign in with Google to host a private online game.');
 const size=Number(b.size);if(![36,64,100].includes(size))throw err(400,'Choose a board size.');const capacity=mode==='solo'?2:Number(b.capacity);if(!Number.isInteger(capacity)||capacity<2||capacity>6)throw err(400,'Choose 2–6 players.');
 if(Object.values(rooms).filter(r=>r.host===p.id&&active(r)).length>=2)throw err(409,'Resume or end an existing game first (maximum two active rooms).');if(Object.keys(rooms).length>=500)throw err(503,'Games are busy. Try again shortly.');
 let code;do{code=String(rng(100000,1000000));}while(rooms[code]||state.rooms?.[code]);
 const player=(i,name,bot=false)=>({seat:i,name,profileId:bot?null:p.id,bot,position:1});
 const players=[player(0,clean(b.name,'Player 1'))];
 if(mode==='solo')players.push(player(1,'Computer',true));
 if(mode==='local')for(let i=1;i<capacity;i++)players.push(player(i,clean(Array.isArray(b.names)?b.names[i-1]:null,'Player '+(i+1))));
 const r={id:randomUUID(),code,host:p.id,mode,size,links:board(size),exact:b.exact===true,capacity,players,status:mode==='online'?'lobby':'playing',revision:0,turn:0,rollAfter:0,winner:null,lastMove:null,createdAt:now(),updatedAt:now()};rooms[code]=r;save(r);return view(r,p.id);}
 function join(p,code,name){const r=get(code);if(member(r,p.id))return view(r,p.id);if(r.mode!=='online'||r.status!=='lobby'||r.players.length>=r.capacity)throw err(409,'This room is not open for joining.');
 r.players.push({seat:r.players.length,name:clean(name,'Player '+(r.players.length+1)),profileId:p.id,bot:false,position:1});save(r);return view(r,p.id);}
 function record(r){const ids=[...new Set(r.players.filter(p=>!p.bot).map(p=>p.profileId))],date=day(now());for(const id of ids){const key=r.id+':'+id;if(results[key])continue;const won=r.players[r.winner]?.profileId===id,used=Object.values(results).filter(x=>x.profileId===id&&x.day===date).reduce((a,x)=>a+x.points,0);const points=Math.max(0,Math.min(35-used,(r.mode==='online'?25:15)+(won?10:0)));results[key]={profileId:id,day:date,game:'Moksha Patam',title:'Moksha Patam · '+r.size+' squares',date:new Date(now()).toISOString(),points,awards:won?['Board completed first']:['Journey completed']};}}
 function action(p,code,b){const r=get(code);requireMember(r,p.id);if(b.revision!==r.revision)throw err(409,'Game updated. Refresh and try again.');const host=r.host===p.id;if(b.action==='roll'){
  if(r.status!=='playing')throw err(409,'Game is not playing.');const player=r.players[r.turn];if(player.profileId!==p.id&&!(host&&player.bot))throw err(403,'Wait for your turn.');
  if(now()<r.rollAfter)throw err(409,'Previous turn is finishing.');
  const move=resolveMove(r.size,player.position,rng(1,7),r.exact,r.links);player.position=move.to;r.lastMove={...move,seat:player.seat,revision:r.revision+1};r.rollAfter=now()+3200;
  if(move.to===r.size){r.winner=r.turn;r.status='finished';record(r);}else r.turn=(r.turn+1)%r.players.length;
 }else{
  if(!host)throw err(403,'Only the room host can do that.');
  if(b.action==='start'&&r.status==='lobby'&&r.players.length>=2){r.status='playing';}
  else if(b.action==='pause'&&r.status==='playing'){r.status='paused';}
  else if(b.action==='resume'&&r.status==='paused'){r.status='playing';}
  else if(b.action==='end'&&active(r)){r.status='ended';}
  else if(b.action==='remove'&&r.status==='lobby'&&Number.isInteger(b.seat)&&b.seat>0&&b.seat<r.players.length){r.players.splice(b.seat,1);r.players.forEach((player,i)=>player.seat=i);}
  else throw err(409,'Action not available.');
 }
 save(r);return view(r,p.id);}
 function list(id){sweep();return Object.values(rooms).filter(r=>member(r,id)&&active(r)).map(r=>({code:r.code,mode:r.mode,size:r.size,status:r.status,host:r.host===id}));}
 function history(id){return Object.values(results).filter(r=>r.profileId===id).map(({profileId,day,...row})=>row);}
 function hasProgress(id){return Object.values(rooms).some(r=>member(r,id))||Object.values(results).some(r=>r.profileId===id);}
 return {create,join,action,view:(id,code)=>view(get(code),id),list,history,hasProgress,sweep};
}
module.exports={createMoksha,board,resolveMove,THEMES};
