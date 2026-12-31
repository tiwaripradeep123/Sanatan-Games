'use strict';
// Ideas only: nothing here is a product, so there are no prices, stock or orders.
const WISHES=[
 {id:'bal-ganesh',kind:'Clothes',image:'bal-ganesh.webp',name:'Bal Ganesh suit',line:'There is a modak on the hood.',cheer:'Ganpati Bappa Morya!'},
 {id:'bedtime-krishna',kind:'Book',image:'bedtime-krishna.svg',name:'Bedtime with Little Krishna',line:'One short story for every night.',cheer:'Sweet dreams, little one!'},
 {id:'bal-hanuman',kind:'Clothes',image:'bal-hanuman.webp',name:'Bal Hanuman suit',line:'Soft ears and a big, brave heart.',cheer:'Jai Hanuman!'},
 {id:'makhan-chor',kind:'Clothes',image:'makhan-chor.webp',name:'Makhan Chor suit',line:'Caught with the butter. Again.',cheer:'Jai Kanhaiya Lal ki!'},
 {id:'first-shlokas',kind:'Book',image:'first-shlokas.svg',name:'My First Shlokas',line:'Big letters, easy sounds.',cheer:'Shubham! So lovely.'},
 {id:'little-radha',kind:'Clothes',image:'little-radha.webp',name:'Little Radha suit',line:'A lotus for a gentle soul.',cheer:'Radhe Radhe!'},
 {id:'krishna-tee',kind:'Clothes',image:'krishna-tee.webp',name:'Little Krishna tee',line:'For small daydreamers.',cheer:'Jai Shri Krishna!'},
 {id:'ganesha-modaks',kind:'Book',image:'ganesha-modaks.svg',name:'Ganesha and the Modaks',line:'A very hungry, very sweet tale.',cheer:'Modaks for everyone!'},
 {id:'krishna-teal',kind:'Clothes',image:'krishna-teal.webp',name:'Little Krishna suit in teal',line:'A pocket for secret snacks.',cheer:'Hare Krishna!'},
 {id:'krishna-red',kind:'Clothes',image:'krishna-red.webp',name:'Little Krishna suit in red',line:'Someone is hiding in the pocket.',cheer:'Radhe Krishna!'},
 {id:'year-of-festivals',kind:'Book',image:'year-of-festivals.svg',name:'A Year of Festivals',line:'Kites, colors, lamps and laddoos.',cheer:'Every day a little festival!'}
];
const FILES=new Set(WISHES.map(w=>w.image)),IDS=new Set(WISHES.map(w=>w.id));
const fail=(status,message)=>Object.assign(new Error(message),{status});
function createWishes(store){
 const hearts=store.state.wishHearts??={};
 const loved=id=>id?WISHES.filter(w=>hearts[w.id]?.[id]).map(w=>w.id):[];
 // Hearts stay private to each visitor; totals are only for organizers.
 const list=id=>({items:WISHES,loved:loved(id)});
 function heart(id,input){
  if(!IDS.has(input.id))throw fail(404,'Idea not found.');
  if(typeof input.love!=='boolean')throw fail(400,'Choose whether to love this idea.');
  const row=hearts[input.id]??={};
  if(Boolean(row[id])!==input.love){if(input.love)row[id]=true;else delete row[id];store.save();}
  return {loved:loved(id)};
 }
 const totals=()=>WISHES.map(w=>({name:w.name,kind:w.kind,hearts:Object.keys(hearts[w.id]||{}).length})).sort((a,b)=>b.hearts-a.hearts);
 // The caller saves, so that this can be part of a larger account deletion.
 function forget(id){for(const row of Object.values(hearts))delete row[id];}
 return {list,heart,totals,forget};
}
module.exports={createWishes,WISHES,FILES};
