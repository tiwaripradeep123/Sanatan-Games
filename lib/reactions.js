'use strict';
const {randomUUID}=require('node:crypto');
// Ready-made only. Children play, so there is never free text here.
const EMOJI=['🙏','👏','🎉','😄','😮','🪷','💪','❤️'];
const CHANTS=['Jai Shri Ram','Radha Radha','Jai Jagannath','Har Har Mahadev','Jai Mata Di'];
const REACTIONS=[...EMOJI,...CHANTS];
const COOLDOWN=1800,LIFE=8000,KEEP=12;
const fail=(status,message)=>Object.assign(new Error(message),{status});
// Reactions live in memory only. A room keeps its newest few, so 300 people tapping costs no more to send than 12.
function createReactions({now=Date.now}={}){
 const rooms=new Map();
 function sweep(){for(const [id,r] of rooms)if(now()-r.at>60000)rooms.delete(id);}
 function add(roomId,personId,emoji,extra={}){
  if(!REACTIONS.includes(emoji))throw fail(400,'Choose a preset reaction.');
  if(!rooms.has(roomId)){sweep();rooms.set(roomId,{events:[],last:new Map(),at:0});}
  const r=rooms.get(roomId),t=now();if(t-(r.last.get(personId)??-Infinity)<COOLDOWN)throw fail(429,'Give others a moment to react.');
  r.last.set(personId,t);r.at=t;const event={id:randomUUID(),emoji,at:t,...extra};r.events=[...r.events,event].slice(-KEEP);return event;
 }
 function recent(roomId){return (rooms.get(roomId)?.events||[]).filter(e=>now()-e.at<LIFE);}
 return {add,recent};
}
module.exports={createReactions,EMOJI,CHANTS,REACTIONS};
