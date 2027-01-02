'use strict';
const {randomUUID}=require('node:crypto');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const CONSENT='2026-12-account-v1',ADULT_TTL=30*60000,MINOR_TTL=24*3600000,ADULT_MONTHS=18*12;
// Only the result is ever stored: never the month or year that was entered.
function createAccounts(store,{now=Date.now}={}){
 const state=store.state;state.ageChecks??={};state.authDeletions??={};
 const checks=state.ageChecks;
 function sweep(){let changed=false;for(const [k,c] of Object.entries(checks))if(c.expires<=now()){delete checks[k];changed=true;}if(changed)store.save();}
 function current(key){const c=checks[key];return c&&c.expires>now()?c.result:null;}
 function ageResult(month,year){
  const d=new Date(now()),y=d.getUTCFullYear();
  if(!Number.isInteger(month)||month<1||month>12||!Number.isInteger(year)||year<1900||year>y)throw fail(400,'Choose a month and enter a four-digit year.');
  const months=y*12+d.getUTCMonth()+1-(year*12+month);
  if(months<0)throw fail(400,'Choose a month and enter a four-digit year.');
  // The birth month itself is not enough: the birthday may still be ahead.
  return months>ADULT_MONTHS?'adult':'minor';
 }
 function check(key,profileId,input){
  if(current(key)==='minor')return 'minor';
  const result=ageResult(input.month,input.year);
  if(result==='minor'){checks[key]={result,expires:now()+MINOR_TTL};store.save();return result;}
  if(input.consent!==true)throw fail(400,'Tick the box to agree before you continue.');
  const p=state.profiles[profileId];
  if(p?.googleId)confirm(p);else checks[key]={result,expires:now()+ADULT_TTL};
  store.save();return result;
 }
 function confirm(p){p.adultConfirmedAt=new Date(now()).toISOString();p.accountConsent=CONSENT;}
 const confirmed=id=>{const p=state.profiles[id];return Boolean(p?.googleId&&p.adultConfirmedAt);};
 // Removes one player and everything kept about them. The caller saves.
 function erase(id){
  const ghost=randomUUID(),label='Former player';
  for(const r of Object.values(state.rooms)){
   if(r.host===id)r.host=ghost;
   if(r.players[id]){r.players[ghost]={...r.players[id],name:label};delete r.players[id];}
   for(const w of Object.values(r.winners||{}))w.ids=w.ids.map(x=>x===id?ghost:x);
  }
  for(const r of Object.values(state.mokshaRooms||{})){if(r.host===id)r.host=ghost;for(const x of r.players)if(x.profileId===id){x.profileId=ghost;x.name=label;}}
  for(const r of Object.values(state.bhagwanRooms||{})){if(r.host===id)r.host=ghost;for(const x of r.players)if(x.id===id){x.id=ghost;x.name=label;}}
  for(const table of ['mokshaResults','bhagwanResults','dailyResults','activitySessions','rewardEvents'])for(const [k,v] of Object.entries(state[table]||{}))if(v.profileId===id)delete state[table][k];
  for(const table of ['storyCards','cardOffers','practicePending','activityPreferences','alternatePending','alternatePreferences','communicationPreferences','consentHistory','telemetryPreferences','pathSteps'])if(state[table])delete state[table][id];
  for(const [k,i] of Object.entries(state.featureIdeas||{})){if(i.authorId===id)delete state.featureIdeas[k];else delete i.voters?.[id];}
  for(const row of Object.values(state.wishHearts||{}))delete row[id];
  delete state.logoVote?.votes[id];
  for(const record of Object.values(state.archive||{}))for(const row of record.results||[])if(row.player_id===id){row.player_id=ghost;row.display_name=label;}
  delete state.profiles[id];
 }
 function remove(id){
  const p=state.profiles[id];if(!p?.googleId)throw fail(401,'Google sign-in required.');
  for(const [k,v] of Object.entries(state.googleAccounts))if(v===id)delete state.googleAccounts[k];
  // The sign-in provider holds its own record. Keep only its random id until that is removed too.
  state.authDeletions[p.googleId]=new Date(now()).toISOString();
  erase(id);store.save();
 }
 let busy=false;
 async function flushDeletions(env,fetcher=fetch){
  const url=String(env.SUPABASE_AUTH_URL||'').replace(/\/$/,''),key=env.SUPABASE_SECRET_KEY;
  if(busy||!url||!key||!Object.keys(state.authDeletions).length)return;
  busy=true;
  try{for(const id of Object.keys(state.authDeletions)){
   if(Object.hasOwn(state.googleAccounts,id)){delete state.authDeletions[id];store.save();continue;}
   const r=await fetcher(url+'/auth/v1/admin/users/'+encodeURIComponent(id),{method:'DELETE',headers:{apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key})},signal:AbortSignal.timeout(10000)});
   if(!r.ok&&r.status!==404)throw Error('HTTP '+r.status);
   delete state.authDeletions[id];store.save();
  }}catch(e){console.error('Sign-in record removal pending; will retry:',e.message);}finally{busy=false;}
 }
 return {check,current,confirm,confirmed,erase,remove,sweep,flushDeletions,clear:key=>{delete checks[key];}};
}
module.exports={createAccounts,CONSENT};
