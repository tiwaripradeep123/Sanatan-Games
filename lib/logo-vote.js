'use strict';
// Visitors help choose the refreshed logo. The owner opens the vote at /admin; the week starts at that moment.
const LOGOS=[
 {id:'classic',name:'Flying cape',line:'The laugh you know, in softer colors.'},
 {id:'smile',name:'Big smile',line:'Ready to play, and looking right at you.'},
 {id:'sunrise',name:'Sunrise',line:'A little crown, and the morning sun behind him.'},
 {id:'leap',name:'Mountain leap',line:'He once carried a mountain. Today it is a game.'},
 {id:'lotus',name:'Lotus seat',line:'Sitting on a lotus, one more round to go.'}
];
const DAYS=7,IDS=new Set(LOGOS.map(l=>l.id)),FILES=new Set([...LOGOS.flatMap(l=>[l.id+'-full.svg',l.id+'-face.svg']),'vote.png']);
const fail=(status,message)=>Object.assign(new Error(message),{status});
function createLogoVote(store,{mode,now=Date.now}){
 const v=store.state.logoVote??={startedAt:null,votes:{}};
 // Administrators can try it first. Their trial votes are cleared when the real vote opens.
 function sync(){if(mode()==='everyone'&&!v.startedAt){v.startedAt=new Date(now()).toISOString();v.votes={};store.save();}}
 const endsAt=()=>v.startedAt?new Date(Date.parse(v.startedAt)+DAYS*86400000).toISOString():null;
 const closed=()=>v.startedAt!==null&&now()>=Date.parse(endsAt());
 // Nobody sees counts while voting, so the first few votes do not steer the rest.
 function view(id){sync();return {available:true,trial:!v.startedAt,closed:closed(),endsAt:endsAt(),logos:LOGOS,choice:id&&Object.hasOwn(v.votes,id)?v.votes[id]:null};}
 function vote(id,input){
  sync();if(closed())throw fail(409,'Voting has ended. Thank you for taking part!');
  if(!IDS.has(input.id))throw fail(404,'Logo not found.');
  if(v.votes[id]!==input.id){v.votes[id]=input.id;store.save();}
  return view(id);
 }
 function totals(){const all=Object.values(v.votes);return {startedAt:v.startedAt,endsAt:endsAt(),closed:closed(),total:all.length,logos:LOGOS.map(l=>({name:l.name,votes:all.filter(x=>x===l.id).length})).sort((a,b)=>b.votes-a.votes)};}
 return {sync,view,vote,totals};
}
module.exports={createLogoVote,LOGOS,FILES,DAYS};
