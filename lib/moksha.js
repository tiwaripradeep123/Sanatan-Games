'use strict';
const {randomInt,randomUUID}=require('node:crypto');
const {localDay}=require('./local-day');
const err=(status,message)=>Object.assign(new Error(message),{status});
const {REACTIONS}=require('./reactions');
const TOKENS=['lotus','peacock','elephant','monkey','sun','conch','flower','lion','butterfly','turtle','star','diya'];
function chooseToken(players,requested){const used=new Set(players.map(p=>p.token||TOKENS[p.seat]));return TOKENS.includes(requested)&&!used.has(requested)?requested:TOKENS.find(t=>!used.has(t));}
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
 ['Alasya','आलस्य','Laziness','Begin with one small helpful action.'],
 ['Moha','मोह','Attachment','Practice letting go of what you cannot control.']
];
// Two boards: 54 squares is Moksha Patam, 28 pads is Lotus Pond for kids. Their drawing is in
// public/moksha-boards.js and must name the same links. Saved rooms keep the links they started
// with, so a game begun on a retired 36, 64 or 100 square board can still be finished.
const layouts={
 54:{up:[[4,15,'Seva'],[16,28,'Satya'],[20,44,'Daya'],[26,35,'Dhairya'],[33,46,'Dana']],down:[[23,2,'Alasya'],[30,8,'Lobha'],[36,24,'Krodha'],[47,22,'Moha'],[51,45,'Ahamkara']]},
 28:{up:[[2,7,'Seva'],[11,19,'Satya'],[13,21,'Daya']],down:[[20,12,'Lobha'],[24,10,'Krodha'],[26,18,'Ahamkara']]}
};
const SIZES=[54,28];
function board(size){
 const l=layouts[size];if(!l)throw err(400,'Choose the Moksha Patam or Lotus Pond board. If you do not see them, reload this page.');
 const links=(list,traits,kind)=>list.map(([from,to,name])=>{const t=traits.find(x=>x[0]===name);return {from,to,kind,name,sanskrit:t[1],meaning:t[2],lesson:t[3]};});
 return [...links(l.up,V,'ladder'),...links(l.down,C,'snake')];
}
function resolveMove(size,from,dice,exact=false,links=board(size)){
 if(!Number.isInteger(from)||from<1||from>=size||!Number.isInteger(dice)||dice<1||dice>6)throw err(400,'Invalid move.');
 const landing=exact&&from+dice>size?from:Math.min(size,from+dice),link=landing===from?null:links.find(x=>x.from===landing)||null;
 return {from,dice,landing,to:link?link.to:landing,link};
}
const clean=(value,fallback)=>typeof value==='string'&&value.trim()?value.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,32)||fallback:fallback;
function createMoksha(store,{rng=randomInt,now=Date.now,canHost=()=>{},onFinish=()=>{}}={}){
 const state=store.state;state.mokshaRooms??={};state.mokshaResults??={};
 const rooms=state.mokshaRooms,results=state.mokshaResults,reactionRooms=new Map();
 const active=r=>r.status==='lobby'||r.status==='playing'||r.status==='paused';
 const member=(r,id)=>r.host===id||r.players.some(p=>p.profileId===id);
 const standings=r=>Array.isArray(r.finishers)?r.finishers:(r.winner==null?[]:[r.winner]);
 const rank=(r,seat)=>standings(r).indexOf(seat)+1;
 const joinable=r=>r.mode==='online'&&['lobby','playing','paused'].includes(r.status)&&!r.locked&&r.players.length<r.capacity;
 function sweep(){let changed=false;const t=now();for(const [id,events] of reactionRooms){const fresh=events.filter(e=>t-e.at<15000);if(fresh.length)reactionRooms.set(id,fresh);else reactionRooms.delete(id);}for(const [code,r] of Object.entries(rooms)){const ttl=r.status==='lobby'?30*60000:active(r)?24*3600000:24*3600000;if(t-r.updatedAt>ttl){delete rooms[code];changed=true;}}if(changed)store.save();}
 function get(code){const r=Object.hasOwn(rooms,code)?rooms[code]:null;if(!r||now()-r.updatedAt>(r.status==='lobby'?30*60000:24*3600000))throw err(404,'Room not found or expired.');return r;}
 function requireMember(r,id){if(!member(r,id))throw err(404,'Room not found or you have not joined.');}
 function recent(r){return (reactionRooms.get(r.id)||[]).filter(e=>now()-e.at<15000).map(({profileId,...e})=>e);}
 function react(p,code,emoji){const r=get(code);requireMember(r,p.id);if(!['playing','paused','lobby'].includes(r.status))throw err(409,'Game is no longer active.');if(!REACTIONS.includes(emoji))throw err(400,'Choose a preset reaction.');const events=(reactionRooms.get(r.id)||[]).filter(e=>now()-e.at<15000);if(events.some(e=>e.profileId===p.id&&now()-e.at<1800))throw err(429,'Give others a moment to react.');const seat=r.players.find(p2=>p2.profileId===p.id)?.seat;if(seat===undefined)throw err(403,'Only players can react.');events.push({id:randomUUID(),seat,emoji,at:now(),profileId:p.id});reactionRooms.set(r.id,events.slice(-24));return {reactions:recent(r)};}
 function view(r,id){requireMember(r,id);const host=r.host===id,turn=r.players[r.turn];return {code:r.code,mode:r.mode,size:r.size,links:r.links,exact:r.exact,capacity:r.capacity,status:r.status,revision:r.revision,turn:r.turn,players:r.players.map(p=>({seat:p.seat,name:p.name,position:p.position,bot:p.bot,token:p.token||TOKENS[p.seat],mine:p.profileId===id,rank:rank(r,p.seat)||null})),host,canRoll:r.status==='playing'&&!rank(r,turn.seat)&&(turn.profileId===id||turn.bot&&host),finishers:standings(r),locked:!!r.locked,joinable:joinable(r),rematchCode:r.rematchCode||null,winner:r.winner,lastMove:r.lastMove,reactions:recent(r),rollAfter:r.rollAfter,now:now(),xp:results[r.id+':'+id]?.points||0};}
 function save(r){r.revision++;r.updatedAt=now();store.save();}
 function create(p,b){sweep();const mode=b.mode;if(!['solo','local','online'].includes(mode))throw err(400,'Choose a play mode.');if(mode==='online'&&!p.signedIn)throw err(401,'Sign in with Google to host a private online game.');
 const size=Number(b.size);board(size);const capacity=mode==='solo'?2:Number(b.capacity);if(!Number.isInteger(capacity)||capacity<2||capacity>6)throw err(400,'Choose 2–6 players.');
 if(mode==='online')canHost(p.id);
 if(mode!=='online'&&Object.values(rooms).filter(r=>r.host===p.id&&r.mode!=='online'&&active(r)).length>=2)throw err(409,'Resume or end an existing game first (maximum two active rooms).');if(Object.keys(rooms).length>=500)throw err(503,'Games are busy. Try again shortly.');
 let code;do{code=String(rng(100000,1000000));}while(rooms[code]||state.rooms?.[code]||state.bhagwanRooms?.[code]);
 const players=[];const player=(i,name,bot=false,token)=>({seat:i,name,profileId:bot?null:p.id,bot,token:chooseToken(players,token),position:1});
 players.push(player(0,clean(b.name,'Player 1'),false,b.token));
 if(mode==='solo')players.push(player(1,'Computer',true,'monkey'));
 if(mode==='local')for(let i=1;i<capacity;i++)players.push(player(i,clean(Array.isArray(b.names)?b.names[i-1]:null,'Player '+(i+1)),false,Array.isArray(b.tokens)?b.tokens[i-1]:null));
 const r={id:randomUUID(),code,host:p.id,mode,size,links:board(size),exact:b.exact===true,capacity,players,status:mode==='online'?'lobby':'playing',revision:0,turn:0,rollAfter:0,winner:null,finishers:[],locked:false,rematchCode:null,lastMove:null,createdAt:now(),updatedAt:now()};rooms[code]=r;save(r);return view(r,p.id);}
 function join(p,code,name,token){const r=get(code);if(member(r,p.id))return view(r,p.id);if(!joinable(r))throw err(409,r.locked?'The host has locked this room.':r.players.length>=r.capacity?'This room is full.':'This game is no longer open for joining.');
 r.players.push({seat:r.players.length,name:clean(name,'Player '+(r.players.length+1)),profileId:p.id,bot:false,token:chooseToken(r.players,token),position:1});save(r);return view(r,p.id);}
 function record(r,player,tz){if(player.bot)return;const id=player.profileId,key=r.id+':'+id,date=localDay(now(),tz);if(results[key])return;const won=rank(r,player.seat)===1,used=Object.values(results).filter(x=>x.profileId===id&&(x.date?localDay(Date.parse(x.date),tz):x.day)>=date).reduce((a,x)=>a+x.points,0);const points=Math.max(0,Math.min(35-used,(r.mode==='online'?25:15)+(won?10:0)));results[key]={profileId:id,day:date,game:'Moksha Patam',title:'Moksha Patam · '+r.size+' squares',date:new Date(now()).toISOString(),points,awards:won?['Board completed first']:['Journey completed']};onFinish(id,r.links.filter(l=>l.kind==='ladder').map(l=>l.name));}
 function rematch(p,r){if(r.rematchCode){try{return get(r.rematchCode);}catch{}}const own=r.players[0],next=create(p,{mode:r.mode,size:SIZES.includes(r.size)?r.size:54,capacity:r.capacity,name:own.name,token:own.token,exact:r.exact,names:r.players.slice(1).map(p=>p.name),tokens:r.players.slice(1).map(p=>p.token)});r.rematchCode=next.code;return get(next.code);}
 function action(p,code,b){const r=get(code);requireMember(r,p.id);if(b.revision!==r.revision)throw err(409,'Game updated. Refresh and try again.');const host=r.host===p.id;if(b.action==='roll'){
  if(r.status!=='playing')throw err(409,'Game is not playing.');const player=r.players[r.turn];if(player.profileId!==p.id&&!(host&&player.bot))throw err(403,'Wait for your turn.');
  if(rank(r,player.seat))throw err(409,'You already finished.');
  if(now()<r.rollAfter)throw err(409,'Previous turn is finishing.');
  const move=resolveMove(r.size,player.position,rng(1,7),r.exact,r.links);player.position=move.to;r.lastMove={...move,seat:player.seat,revision:r.revision+1};r.rollAfter=now()+4000;
  if(move.to===r.size){r.finishers=[...standings(r),player.seat];r.winner=r.finishers[0];record(r,player,p.tz);}
  if(standings(r).length===r.players.length){r.status='finished';}else{do{r.turn=(r.turn+1)%r.players.length;}while(rank(r,r.turn));}
 }else{
  if(!host)throw err(403,'Only the room host can do that.');
  if(b.action==='start'&&r.status==='lobby'&&r.players.length>=2){r.status='playing';}
  else if(b.action==='pause'&&r.status==='playing'){r.status='paused';}
  else if(b.action==='resume'&&r.status==='paused'){r.status='playing';}
  else if(b.action==='end'&&active(r)){r.status='ended';}
  else if(b.action==='lock'&&active(r)&&r.mode==='online'){r.locked=b.locked===true;}
  else if(b.action==='rematch'&&['finished','ended'].includes(r.status)){rematch(p,r);}
  else if(b.action==='remove'&&r.status==='lobby'&&Number.isInteger(b.seat)&&b.seat>0&&b.seat<r.players.length){r.players.splice(b.seat,1);r.players.forEach((player,i)=>player.seat=i);}
  else throw err(409,'Action not available.');
 }
 save(r);return view(r,p.id);}
 function list(id){sweep();return Object.values(rooms).filter(r=>member(r,id)&&active(r)).map(r=>({code:r.code,mode:r.mode,size:r.size,status:r.status,host:r.host===id}));}
 function history(id){return Object.values(results).filter(r=>r.profileId===id).map(({profileId,day,...row})=>row);}
 function hasProgress(id){return Object.values(rooms).some(r=>member(r,id))||Object.values(results).some(r=>r.profileId===id);}
 return {create,join,action,react,view:(id,code)=>view(get(code),id),list,history,hasProgress,sweep};
}
module.exports={createMoksha,board,SIZES,resolveMove,TOKENS,REACTIONS};
