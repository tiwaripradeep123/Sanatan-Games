'use strict';
const {randomUUID}=require('node:crypto');
const {localDay,addDays}=require('./local-day');
const DEFAULTS=Object.freeze({inhale:5,holdFull:5,exhale:5,holdEmpty:5,rounds:5});
const RULES=Object.freeze({boxBreathing:{activity:'box-breathing',dailyXp:20},alternateNostril:{activity:'alternate-nostril',dailyXp:20}});
const ALT_DEFAULTS=Object.freeze({inhale:4,holdFull:0,exhale:4,holdEmpty:0,rounds:5});
const LEVELS=[[0,'Explorer'],[100,'Seeker'],[300,'Learner'],[750,'Sadhak'],[1500,'Explorer of Dharma'],[3000,'Knowledge Companion'],[5000,'Wisdom Explorer'],[10000,'Lifelong Learner']];
const BADGES=[['first-step','First Step','First completed session','🌱',s=>s.sessions>=1],['inner-calm','Inner Calm','5 completed sessions','🪷',s=>s.sessions>=5],['daily-light','Daily Light','3 practice days','☀️',s=>s.days>=3],['sadhak','Sadhak','7 practice days','🪔',s=>s.days>=7],['steady-roots','Steady Roots','30 completed sessions','🌳',s=>s.sessions>=30],['lotus-journey','Lotus Journey','100 completed sessions','🏵️',s=>s.sessions>=100]];
const error=(status,message)=>Object.assign(new Error(message),{status});
// Days are worked out from saved times in the person's own time zone, so older records move with them.
const day=localDay;
function settings(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw error(400,'Choose valid breathing settings.');
 const result={};
 for(const [key,min,max] of [['inhale',2,6],['holdFull',0,6],['exhale',2,6],['holdEmpty',0,6],['rounds',1,15]]){
  const value=input[key];if(!Number.isInteger(value)||value<min||value>max)throw error(400,'Invalid '+key+' setting.');result[key]=value;
 }
 return result;
}
const duration=(s,activity='box-breathing')=>activity==='alternate-nostril'?2*(s.inhale+s.exhale)*s.rounds:(s.inhale+s.holdFull+s.exhale+s.holdEmpty)*s.rounds;
function createRewards(store){
 const state=store.state;
 state.activitySessions??={};state.rewardEvents??={};state.practicePending??={};state.activityPreferences??={};state.alternatePending??={};state.alternatePreferences??={};
 const sessions=id=>Object.values(state.activitySessions).filter(s=>s.profileId===id);
 const rewards=id=>Object.values(state.rewardEvents).filter(e=>e.profileId===id);
 function hasProgress(id){return Boolean(state.practicePending[id]||state.activityPreferences[id]||state.alternatePending[id]||state.alternatePreferences[id]||sessions(id).length);}
 function start(id,input,now=Date.now(),activity='box-breathing'){
  const alt=activity==='alternate-nostril',config=settings(input);if(alt&&(config.holdFull||config.holdEmpty))throw error(400,'Alternate nostril breathing uses no breath holds.');const session={id:randomUUID(),profileId:id,activity:alt?RULES.alternateNostril.activity:RULES.boxBreathing.activity,settings:config,durationSeconds:duration(config,activity),startedAt:now};
  const pending=alt?state.alternatePending:state.practicePending,prefs=alt?state.alternatePreferences:state.activityPreferences;pending[id]=session;prefs[id]=config;store.save();
  return {id:session.id,settings:config,durationSeconds:session.durationSeconds};
 }
 function complete(id,sessionId,now=Date.now(),activity='box-breathing',tz){
  if(typeof sessionId!=='string'||!/^[0-9a-f-]{36}$/i.test(sessionId))throw error(400,'Invalid session.');
  const existing=state.activitySessions[sessionId];
  if(existing){if(existing.profileId!==id||existing.activity!==activity)throw error(404,'Session not found.');return result(existing);}
  const pending=activity==='alternate-nostril'?state.alternatePending:state.practicePending,p=pending[id];
  if(!p||p.id!==sessionId)throw error(404,'Session not found. Start a fresh practice.');
  if(now-p.startedAt>86400000)throw error(409,'Session expired. Start a fresh practice.');
  if(now-p.startedAt<p.durationSeconds*1000-250)throw error(409,'Session is not finished yet.');
  const date=day(now,tz),already=rewards(id).some(e=>e.activity===p.activity&&day(e.createdAt,tz)>=date);
  const xp=already?0:(activity==='alternate-nostril'?RULES.alternateNostril.dailyXp:RULES.boxBreathing.dailyXp);
  const session={...p,finishedAt:now,day:date,xp};
  state.activitySessions[session.id]=session;
  if(xp)state.rewardEvents[session.id]={id:session.id,sessionId:session.id,profileId:id,activity:p.activity,day:date,xp,reason:'daily-practice',createdAt:now};
  delete pending[id];store.save();return result(session);
 }
 function result(s){return {id:s.id,xp:s.xp,durationSeconds:s.durationSeconds,finishedAt:s.finishedAt};}
 function cancel(id,sessionId,activity='box-breathing'){const pending=activity==='alternate-nostril'?state.alternatePending:state.practicePending;if(pending[id]?.id===sessionId){delete pending[id];store.save();}return {ok:true};}
 function learningProgress(id){const records=sessions(id).filter(s=>s.activity==='learning').sort((a,b)=>b.finishedAt-a.finishedAt);const xp=rewards(id).filter(e=>e.activity==='learning').reduce((a,e)=>a+e.xp,0);return {count:records.length,xp,completedIds:records.map(s=>s.lessonId),history:records.slice(0,30).map(s=>({id:s.id,lessonId:s.lessonId,title:s.title,category:s.category,date:new Date(s.finishedAt).toISOString(),xp:s.xp}))};}
 function completeLearning(id,lesson,now=Date.now()){const old=sessions(id).find(s=>s.activity==='learning'&&s.lessonId===lesson.id);if(old)return {earnedXp:0,alreadyCompleted:true};const eventId=randomUUID(),xp=15,date=day(now);const record={id:eventId,profileId:id,activity:'learning',lessonId:lesson.id,title:lesson.title,category:lesson.category,finishedAt:now,day:date,xp};state.activitySessions[eventId]=record;state.rewardEvents[eventId]={id:eventId,sessionId:eventId,profileId:id,activity:'learning',day:date,xp,reason:'first-lesson-completion',createdAt:now};store.save();return {id:eventId,earnedXp:xp,alreadyCompleted:false};}
 function progress(id,tambola=[],now=Date.now(),tz){
  const today=day(now,tz),dayOf=s=>day(s.finishedAt,tz),earned=activity=>rewards(id).some(e=>e.activity===activity&&day(e.createdAt,tz)>=today);
  const records=sessions(id).filter(s=>s.activity==='box-breathing').sort((a,b)=>b.finishedAt-a.finishedAt),events=rewards(id);
  const days=new Set(records.map(dayOf)),practiceXp=events.filter(e=>e.activity==='box-breathing').reduce((a,e)=>a+e.xp,0);
  const altRecords=sessions(id).filter(s=>s.activity==='alternate-nostril').sort((a,b)=>b.finishedAt-a.finishedAt),altXp=events.filter(e=>e.activity==='alternate-nostril').reduce((a,e)=>a+e.xp,0),alternate={sessions:altRecords.length,days:new Set(altRecords.map(dayOf)).size,seconds:altRecords.reduce((a,s)=>a+s.durationSeconds,0),xp:altXp,rewardAvailable:!earned('alternate-nostril'),dailyXp:20,settings:state.alternatePreferences[id]||ALT_DEFAULTS,history:altRecords.slice(0,30).map(s=>({id:s.id,date:new Date(s.finishedAt).toISOString(),durationSeconds:s.durationSeconds,rounds:s.settings.rounds,xp:s.xp}))};
  const gameXp=tambola.reduce((a,g)=>a+(Number(g.points)||0),0),learning=learningProgress(id),xp=practiceXp+altXp+gameXp+learning.xp;
  const stats={sessions:records.length,days:days.size,seconds:records.reduce((a,s)=>a+s.durationSeconds,0)};
  const badges=BADGES.map(([key,name,description,emoji,check])=>({key,name,description,emoji,earned:check(stats)}));
  const levelIndex=LEVELS.findLastIndex(l=>xp>=l[0]);
  const [threshold,title]=LEVELS[levelIndex],next=LEVELS[levelIndex+1]?.[0]??null;
  const weekly=Array.from({length:7},(_,i)=>{const d=addDays(today,i-6);return {day:d,count:records.filter(s=>dayOf(s)===d).length};});
  return {xp,level:{number:levelIndex+1,title,threshold,next},practice:{...stats,xp:practiceXp,rewardAvailable:!earned('box-breathing'),dailyXp:RULES.boxBreathing.dailyXp,settings:state.activityPreferences[id]||DEFAULTS,history:records.slice(0,30).map(s=>({id:s.id,date:new Date(s.finishedAt).toISOString(),durationSeconds:s.durationSeconds,rounds:s.settings.rounds,xp:s.xp})),weekly},alternate,games:{count:tambola.length,xp:gameXp,history:tambola.slice(0,20)},learning,badges};
 }
 return {start,complete,cancel,progress,hasProgress,learningProgress,completeLearning};
}
module.exports={createRewards,settings,duration,DEFAULTS,ALT_DEFAULTS,RULES};
