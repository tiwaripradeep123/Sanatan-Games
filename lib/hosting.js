'use strict';
// One hosted game per person at a time, across every game that others can join by code.
// Solo and pass-and-play games are not hosted, so they never count.
const LOBBY=30*60000,LIVE=24*3600000;
function createHosting(state,now=Date.now){
 const fresh=r=>now()-r.updatedAt<=(r.status==='lobby'?LOBBY:LIVE);
 function find(id){
  const t=Object.values(state.rooms).find(r=>r.host===id&&r.status!=='finished');
  if(t)return {game:'tambola',name:'Bhakti Tambola',title:t.title,code:t.code,status:t.status,url:'/?room='+t.code};
  const b=Object.values(state.bhagwanRooms).find(r=>r.host===id&&r.status!=='finished'&&fresh(r));
  if(b)return {game:'guess-the-bhagwan',name:'Guess the Bhagwan',title:'Guess the Bhagwan',code:b.code,status:b.status,url:'/play/guess-the-bhagwan?join='+b.code};
  const m=Object.values(state.mokshaRooms).find(r=>r.host===id&&r.mode==='online'&&['lobby','playing','paused'].includes(r.status)&&fresh(r));
  if(m)return {game:'moksha-patam',name:'Moksha Patam',title:'Moksha Patam',code:m.code,status:m.status,url:'/play/moksha-patam?room='+m.code};
  return null;
 }
 function assertFree(id){const hosting=find(id);if(hosting)throw Object.assign(new Error('You can host one game at a time.'),{status:409,data:{hosting}});}
 // A code typed anywhere on the site opens the right game.
 function locate(code){
  if(Object.hasOwn(state.rooms,code)&&state.rooms[code].status!=='finished')return {name:'Bhakti Tambola',url:'/?join='+code};
  if(Object.hasOwn(state.bhagwanRooms,code)&&fresh(state.bhagwanRooms[code]))return {name:'Guess the Bhagwan',url:'/play/guess-the-bhagwan?join='+code};
  if(Object.hasOwn(state.mokshaRooms,code)&&state.mokshaRooms[code].mode==='online'&&fresh(state.mokshaRooms[code]))return {name:'Moksha Patam',url:'/play/moksha-patam?join='+code};
  return null;
 }
 return {find,assertFree,locate};
}
module.exports={createHosting};
