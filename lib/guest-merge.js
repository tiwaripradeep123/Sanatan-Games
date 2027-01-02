'use strict';
const {localDay}=require('./local-day');
const GAME_DAILY=35;
// Moves what a guest earned in this browser into the account the same person signed in to.
// The guest profile is deleted in the same step, so the same history can never be added twice.
function createGuestMerge(store){
 const state=store.state,own=(table,id)=>Object.entries(state[table]||{}).filter(([,v])=>v.profileId===id);
 // Tambola players are keyed by person. Rebuild the object so everyone keeps their place.
 const rekey=(players,from,to)=>Object.fromEntries(Object.entries(players).map(([k,v])=>[k===from?to:k,v]));
 function rooms(from,to){
  for(const r of Object.values(state.rooms||{})){
   if(r.host===from)r.host=to;
   // Someone who played one game twice, as guest and as member, keeps the member's result.
   if(!r.players[from]||r.players[to])continue;
   r.players=rekey(r.players,from,to);
   for(const w of Object.values(r.winners||{}))w.ids=w.ids.map(x=>x===from?to:x);
   for(const row of state.archive?.[r.id]?.results||[])if(row.player_id===from)row.player_id=to;
  }
  for(const [table,key] of [['mokshaRooms','profileId'],['bhagwanRooms','id']])for(const r of Object.values(state[table]||{})){
   if(r.host===from)r.host=to;
   if(!r.players.some(x=>x[key]===to))for(const x of r.players)if(x[key]===from)x[key]=to;
  }
 }
 // Daily limits still hold, so playing as a guest and then signing in never earns more than playing signed in.
 function games(table,from,to,tz){
  const day=v=>v.date?localDay(Date.parse(v.date),tz):v.day,used={};
  for(const [,v] of own(table,to))used[day(v)]=(used[day(v)]||0)+v.points;
  for(const [k,v] of own(table,from)){
   delete state[table][k];const key=k.slice(0,-from.length)+to;if(state[table][key])continue;
   const d=day(v),points=Math.max(0,Math.min(v.points,GAME_DAILY-(used[d]||0)));used[d]=(used[d]||0)+points;
   state[table][key]={...v,profileId:to,points};
  }
 }
 // One Today's five a day, and one of each story.
 function daily(from,to){for(const [k,v] of own('dailyResults',from)){delete state.dailyResults[k];state.dailyResults[v.day+':'+to]??={...v,profileId:to};}}
 function stories(from,to){
  if(state.storyCards?.[from]){state.storyCards[to]={...state.storyCards[from],...state.storyCards[to]};delete state.storyCards[from];}
  if(state.cardOffers?.[from]){state.cardOffers[to]??=state.cardOffers[from];delete state.cardOffers[from];}
 }
 function activities(from,to,tz){
  const events=own('rewardEvents',to).map(([,e])=>e),lessons=new Set(own('activitySessions',to).filter(([,s])=>s.activity==='learning').map(([,s])=>s.lessonId));
  const earned=new Set(events.map(e=>e.activity+':'+localDay(e.createdAt,tz)));
  for(const [k,s] of own('activitySessions',from)){
   const event=state.rewardEvents[k];
   if(s.activity==='learning'){if(lessons.has(s.lessonId)){delete state.activitySessions[k];delete state.rewardEvents[k];continue;}lessons.add(s.lessonId);}
   else if(event){const slot=event.activity+':'+localDay(event.createdAt,tz);if(earned.has(slot)){delete state.rewardEvents[k];s.xp=0;}else earned.add(slot);}
   s.profileId=to;if(state.rewardEvents[k])state.rewardEvents[k].profileId=to;
  }
  for(const table of ['practicePending','activityPreferences','alternatePending','alternatePreferences']){
   const rows=state[table];if(!rows?.[from])continue;
   rows[to]??=rows[from].profileId?{...rows[from],profileId:to}:rows[from];delete rows[from];
  }
 }
 function merge(from,to,tz='UTC'){
  const guest=state.profiles[from],account=state.profiles[to];
  if(from===to||!guest||guest.googleId||!account?.googleId)throw Object.assign(new Error('There is no guest history to add.'),{status:409});
  rooms(from,to);games('mokshaResults',from,to,tz);games('bhagwanResults',from,to,tz);daily(from,to);stories(from,to);activities(from,to,tz);
  for(const row of Object.values(state.wishHearts||{}))if(row[from]){row[to]=true;delete row[from];}
  const votes=state.logoVote?.votes;if(votes?.[from]){votes[to]??=votes[from];delete votes[from];}
  delete state.profiles[from];store.save();
 }
 return {merge};
}
module.exports={createGuestMerge};
