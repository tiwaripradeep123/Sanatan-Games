'use strict';
const {randomUUID}=require('node:crypto');
const DEFAULTS=Object.freeze({inhale:5,holdFull:5,exhale:5,holdEmpty:5,rounds:5});
const RULES=Object.freeze({boxBreathing:{activity:'box-breathing',dailyXp:20}});
const LEVELS=[[0,'Explorer'],[100,'Seeker'],[300,'Learner'],[750,'Sadhak'],[1500,'Explorer of Dharma'],[3000,'Knowledge Companion'],[5000,'Wisdom Explorer'],[10000,'Lifelong Learner']];
const BADGES=[['first-step','First Step','First completed session','🌱',s=>s.sessions>=1],['inner-calm','Inner Calm','5 completed sessions','🪷',s=>s.sessions>=5],['daily-light','Daily Light','3 practice days','☀️',s=>s.days>=3],['sadhak','Sadhak','7 practice days','🪔',s=>s.days>=7],['steady-roots','Steady Roots','30 completed sessions','🌳',s=>s.sessions>=30],['lotus-journey','Lotus Journey','100 completed sessions','🏵️',s=>s.sessions>=100]];
const error=(status,message)=>Object.assign(new Error(message),{status});
const day=ms=>new Date(ms).toISOString().slice(0,10);
function settings(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw error(400,'Choose valid breathing settings.');
 const result={};
 for(const [key,min,max] of [['inhale',2,6],['holdFull',0,6],['exhale',2,6],['holdEmpty',0,6],['rounds',1,15]]){
  const value=input[key];if(!Number.isInteger(value)||value<min||value>max)throw error(400,'Invalid '+key+' setting.');result[key]=value;
 }
 return result;
}
const duration=s=>(s.inhale+s.holdFull+s.exhale+s.holdEmpty)*s.rounds;
function createRewards(store){
 const state=store.state;
 state.activitySessions??={};state.rewardEvents??={};state.practicePending??={};state.activityPreferences??={};
 const sessions=id=>Object.values(state.activitySessions).filter(s=>s.profileId===id);
 const rewards=id=>Object.values(state.rewardEvents).filter(e=>e.profileId===id);
 function hasProgress(id){return Boolean(state.practicePending[id]||state.activityPreferences[id]||sessions(id).length);}
 function start(id,input,now=Date.now()){
  const config=settings(input),session={id:randomUUID(),profileId:id,activity:RULES.boxBreathing.activity,settings:config,durationSeconds:duration(config),startedAt:now};
  state.practicePending[id]=session;state.activityPreferences[id]=config;store.save();
  return {id:session.id,settings:config,durationSeconds:session.durationSeconds};
 }
 function complete(id,sessionId,now=Date.now()){
  if(typeof sessionId!=='string'||!/^[0-9a-f-]{36}$/i.test(sessionId))throw error(400,'Invalid session.');
  const existing=state.activitySessions[sessionId];
  if(existing){if(existing.profileId!==id)throw error(404,'Session not found.');return result(existing);}
  const p=state.practicePending[id];
  if(!p||p.id!==sessionId)throw error(404,'Session not found. Start a fresh practice.');
  if(now-p.startedAt>86400000)throw error(409,'Session expired. Start a fresh practice.');
  if(now-p.startedAt<p.durationSeconds*1000-250)throw error(409,'Session is not finished yet.');
  const date=day(now),already=rewards(id).some(e=>e.activity===p.activity&&e.day===date);
  const xp=already?0:RULES.boxBreathing.dailyXp;
  const session={...p,finishedAt:now,day:date,xp};
  state.activitySessions[session.id]=session;
  if(xp)state.rewardEvents[session.id]={id:session.id,sessionId:session.id,profileId:id,activity:p.activity,day:date,xp,reason:'daily-practice',createdAt:now};
  delete state.practicePending[id];store.save();return result(session);
 }
 function result(s){return {id:s.id,xp:s.xp,durationSeconds:s.durationSeconds,finishedAt:s.finishedAt};}
 function cancel(id,sessionId){if(state.practicePending[id]?.id===sessionId){delete state.practicePending[id];store.save();}return {ok:true};}
 function learningProgress(id){const records=sessions(id).filter(s=>s.activity==='learning').sort((a,b)=>b.finishedAt-a.finishedAt);const xp=rewards(id).filter(e=>e.activity==='learning').reduce((a,e)=>a+e.xp,0);return {count:records.length,xp,completedIds:records.map(s=>s.lessonId),history:records.slice(0,30).map(s=>({id:s.id,lessonId:s.lessonId,title:s.title,category:s.category,date:new Date(s.finishedAt).toISOString(),xp:s.xp}))};}
 function completeLearning(id,lesson,now=Date.now()){const old=sessions(id).find(s=>s.activity==='learning'&&s.lessonId===lesson.id);if(old)return {earnedXp:0,alreadyCompleted:true};const eventId=randomUUID(),xp=15,date=day(now);const record={id:eventId,profileId:id,activity:'learning',lessonId:lesson.id,title:lesson.title,category:lesson.category,finishedAt:now,day:date,xp};state.activitySessions[eventId]=record;state.rewardEvents[eventId]={id:eventId,sessionId:eventId,profileId:id,activity:'learning',day:date,xp,reason:'first-lesson-completion',createdAt:now};store.save();return {earnedXp:xp,alreadyCompleted:false};}
 function progress(id,tambola=[],now=Date.now()){
  const records=sessions(id).filter(s=>s.activity==='box-breathing').sort((a,b)=>b.finishedAt-a.finishedAt),events=rewards(id);
  const days=new Set(records.map(s=>s.day)),practiceXp=events.filter(e=>e.activity==='box-breathing').reduce((a,e)=>a+e.xp,0);
  const gameXp=tambola.reduce((a,g)=>a+(Number(g.points)||0),0),learning=learningProgress(id),xp=practiceXp+gameXp+learning.xp;
  const stats={sessions:records.length,days:days.size,seconds:records.reduce((a,s)=>a+s.durationSeconds,0)};
  const badges=BADGES.map(([key,name,description,emoji,check])=>({key,name,description,emoji,earned:check(stats)}));
  const levelIndex=LEVELS.findLastIndex(l=>xp>=l[0]);
  const [threshold,title]=LEVELS[levelIndex],next=LEVELS[levelIndex+1]?.[0]??null;
  const weekly=Array.from({length:7},(_,i)=>{const d=day(now-(6-i)*86400000);return {day:d,count:records.filter(s=>s.day===d).length};});
  return {xp,level:{number:levelIndex+1,title,threshold,next},practice:{...stats,xp:practiceXp,rewardAvailable:!events.some(e=>e.activity==='box-breathing'&&e.day===day(now)),dailyXp:RULES.boxBreathing.dailyXp,settings:state.activityPreferences[id]||DEFAULTS,history:records.slice(0,30).map(s=>({id:s.id,date:new Date(s.finishedAt).toISOString(),durationSeconds:s.durationSeconds,rounds:s.settings.rounds,xp:s.xp})),weekly},games:{count:tambola.length,xp:gameXp,history:tambola.slice(0,20)},learning,badges};
 }
 return {start,complete,cancel,progress,hasProgress,learningProgress,completeLearning};
}
module.exports={createRewards,settings,duration,DEFAULTS,RULES};
