'use strict';
// Children never sign in. Each child is a player of their own, looked after by one or more signed-in adults.
// A browser session belongs to the adult; state.tokens says who is playing now and state.grownUps remembers the adult.
const {randomUUID,randomBytes,scryptSync,timingSafeEqual,createHash}=require('node:crypto');
const {localDay,addDays}=require('./local-day');
const fail=(status,message,data)=>Object.assign(new Error(message),{status,...(data?{data}:{})});
const PICTURES=Object.freeze({peacock:'Peacock',parrot:'Parrot',lotus:'Lotus',modak:'Modak'});
const LEVELS=Object.freeze(['listens','reads-a-little','reads-well']);
const NOTICE='2027-01-child-v1',MOST=6,DAY=86400000,QUIET=365*DAY,MOVE=15*60000,TRIES=5,WAIT=10*60000,INVITE=48*3600000;
function createFamily(store,{env={},accounts,path=()=>null,now=Date.now}={}){
 const state=store.state;state.grownUps??={};state.familyPins??={};state.lastResults??={};state.familyInvites??={};
 const mode=['on','owner'].includes(env.FAMILY_PROFILES)?env.FAMILY_PROFILES:'off',owner=String(env.GOOGLE_ADMIN_OWNER_IDENTITY||'').split(':')[0];
 const wrong=new Map(),get=id=>Object.hasOwn(state.profiles,id)?state.profiles[id]:null;
 const isChild=id=>Boolean(get(id)?.child);
 // "owner" lets the site owner try it on the live site before anyone else can, with a grown-up they invite.
 const isOwner=id=>Boolean(owner)&&get(id)?.googleId===owner;
 const allowed=id=>mode!=='off'&&accounts.confirmed(id)&&(mode==='on'||isOwner(id)||childrenOf(id).some(p=>p.child.adults.some(isOwner)));
 const childrenOf=adult=>Object.values(state.profiles).filter(p=>p.child?.adults.includes(adult)).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 // The adult behind this browser, whoever is playing now.
 const adultOf=key=>state.grownUps[key]||(isChild(state.tokens[key])?null:state.tokens[key])||null;
 // The first adult of a child added them. Only that adult can delete the child or choose who else looks after them.
 const leads=(adult,p)=>p.child.adults[0]===adult;
 const partners=adult=>[...new Set(childrenOf(adult).flatMap(p=>p.child.adults))].filter(x=>x!==adult);
 function theirs(adult,id){const p=get(id);if(!p?.child?.adults.includes(adult))throw fail(404,'That child is not in your family.');return p;}
 // Puts a session back with its adult when children are switched off or a profile has gone.
 function settle(key){
  const id=state.tokens[key],adult=state.grownUps[key];if(!adult)return;
  if(get(adult)&&isChild(id)&&allowed(adult)&&get(id).child.adults.includes(adult))return;
  delete state.grownUps[key];delete state.lastResults[key];
  if(get(adult))state.tokens[key]=adult;else delete state.tokens[key];store.save();
 }
 function forget(key){delete state.grownUps[key];delete state.lastResults[key];}
 const hash=(pin,salt)=>scryptSync(pin,salt,32).toString('hex');
 function setPin(adult,pin){if(typeof pin!=='string'||!/^\d{4}$/.test(pin))throw fail(400,'Choose a PIN of four numbers.');const salt=randomBytes(16).toString('hex');state.familyPins[adult]={salt,hash:hash(pin,salt)};wrong.delete(adult);}
 function checkPin(adult,pin){
  const saved=state.familyPins[adult],w=wrong.get(adult);if(!saved)return;
  if(w&&w.count>=TRIES&&w.until>now())throw fail(429,'Too many tries. Wait ten minutes, or sign out and sign in with Google again.');
  if(typeof pin==='string'&&/^\d{4}$/.test(pin)&&timingSafeEqual(Buffer.from(hash(pin,saved.salt)),Buffer.from(saved.hash))){wrong.delete(adult);return;}
  wrong.set(adult,{count:(w&&w.until>now()?w.count:0)+1,until:now()+WAIT});throw fail(403,'That PIN is not right.');
 }
 const clean=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().replace(/\s+/g,' ');
 function details(b){
  const name=clean(b.name);if(!name||name.length>20)throw fail(400,'Enter a nickname of up to 20 letters.');
  if(!Object.hasOwn(PICTURES,String(b.picture)))throw fail(400,'Choose a picture.');
  if(!LEVELS.includes(b.level))throw fail(400,'Choose where to start.');
  return {name,picture:b.picture,level:b.level};
 }
 function add(adult,b){
  const d=details(b);if(childrenOf(adult).length>=MOST)throw fail(409,'You can add up to six children.');
  if(b.consent!==true||b.version!==NOTICE)throw fail(400,'Tick the box to agree before you add a child.');
  if(!state.familyPins[adult])setPin(adult,b.pin);
  const at=new Date(now()).toISOString(),id=randomUUID();
  state.profiles[id]={id,name:d.name,createdAt:at,child:{picture:d.picture,level:d.level,adults:[adult,...partners(adult)],consent:{by:adult,version:NOTICE,at,method:'signed-in-adult'},playedAt:now()}};
  store.save();return id;
 }
 function edit(adult,b){const p=theirs(adult,b.id),d=details(b);p.name=d.name;p.child.picture=d.picture;p.child.level=d.level;store.save();}
 function erase(id){for(const [key,who] of Object.entries(state.tokens))if(who===id){const adult=state.grownUps[key];forget(key);if(get(adult))state.tokens[key]=adult;else delete state.tokens[key];}accounts.erase(id);}
 function remove(adult,id){if(!leads(adult,theirs(adult,id)))throw fail(403,'Only the grown-up who added this child can delete them.');erase(id);store.save();}
 const digest=code=>createHash('sha256').update(String(code)).digest('hex');
 const dropInvites=adult=>{for(const [k,v] of Object.entries(state.familyInvites))if(v.by===adult||v.expires<=now())delete state.familyInvites[k];};
 const shared=adult=>childrenOf(adult).filter(p=>leads(adult,p));
 // One open invite at a time. Only its fingerprint is kept, it works once and ends after two days.
 function invite(adult){
  if(!shared(adult).length)throw fail(409,'Add a child first.');dropInvites(adult);
  const code=randomBytes(24).toString('base64url');state.familyInvites[digest(code)]={by:adult,expires:now()+INVITE};store.save();return code;
 }
 function cancelInvite(adult){dropInvites(adult);store.save();}
 const fullName=id=>get(id)?.googleName||'A grown-up';
 function opened(code){
  const key=digest(code),row=Object.hasOwn(state.familyInvites,key)?state.familyInvites[key]:null;
  if(!row||row.expires<=now()||!allowed(row.by)||!shared(row.by).length)throw fail(404,'This invite has ended. Ask for a new one.');
  return {key,by:row.by};
 }
 // Shows who sent it and nothing about the children until it is accepted.
 const look=code=>({from:fullName(opened(code).by),version:NOTICE});
 function accept(adult,b){
  const {key,by}=opened(b.code);if(!accounts.confirmed(adult))throw fail(403,'Sign in with Google first.');
  if(by===adult)throw fail(409,'This is your own invite. Send it to the other grown-up.');
  if(b.consent!==true||b.version!==NOTICE)throw fail(400,'Tick the box to agree before you join.');
  const list=shared(by).filter(p=>!p.child.adults.includes(adult));
  if(childrenOf(adult).length+list.length>MOST)throw fail(409,'Together that is more than six children. Delete any you both added, then try again.');
  if(!state.familyPins[adult])setPin(adult,b.pin);
  for(const p of list){p.child.adults.push(adult);(p.child.joined??={})[adult]={at:new Date(now()).toISOString(),version:NOTICE};}
  delete state.familyInvites[key];store.save();
 }
 function dropAdult(p,adult){p.child.adults=p.child.adults.filter(x=>x!==adult);if(p.child.joined){delete p.child.joined[adult];if(!Object.keys(p.child.joined).length)delete p.child.joined;}}
 // An adult can stop sharing the children they added, or step back from children someone else added.
 function unshare(adult,other){if(!partners(adult).includes(other))throw fail(404,'That grown-up is not in your family.');for(const p of childrenOf(adult))if(leads(adult,p))dropAdult(p,other);else if(leads(other,p))dropAdult(p,adult);store.save();}
 // When an adult deletes their account, children with no other adult go too.
 function leave(adult){for(const p of childrenOf(adult)){dropAdult(p,adult);if(!p.child.adults.length)erase(p.id);}delete state.familyPins[adult];dropInvites(adult);}
 function sweep(){let changed=false;for(const p of Object.values(state.profiles))if(p.child&&now()-p.child.playedAt>QUIET){erase(p.id);changed=true;}if(changed)store.save();}
 // Returns true when the player changed. Only going back to the adult needs the PIN.
 function play(key,adult,who,pin){
  const current=state.tokens[key];if(who==='me'){if(current===adult)return false;checkPin(adult,pin);state.tokens[key]=adult;forget(key);}
  else{const p=theirs(adult,who);p.child.playedAt=now();if(current===p.id)return false;state.tokens[key]=p.id;state.grownUps[key]=adult;delete state.lastResults[key];}
  store.save();return true;
 }
 // Remembers what was just finished, so it can be moved when the wrong face was chosen.
 function finished(key,kind,id,lesson){const adult=adultOf(key);if(!adult||!allowed(adult)||!childrenOf(adult).length)return;state.lastResults[key]={profileId:state.tokens[key],kind,id,...(lesson?{lesson}:{}),at:now()};store.save();}
 const last=key=>{const x=state.lastResults[key];return x&&x.profileId===state.tokens[key]&&now()-x.at<MOVE?x:null;};
 function move(key,adult,to,tz){
  const x=last(key);if(!x)throw fail(409,'There is nothing to move now.');
  const target=to==='me'?adult:theirs(adult,to).id,from=x.profileId;if(target===from)throw fail(409,'It is already saved there.');
  if(x.kind==='today'){
   const row=state.dailyResults[x.id+':'+from];if(!row)throw fail(409,'There is nothing to move now.');
   delete state.dailyResults[x.id+':'+from];state.dailyResults[x.id+':'+target]??={...row,profileId:target};
  }else if(x.kind==='step'){if(!path().move(from,target,x.id,x.lesson))throw fail(409,'There is nothing to move now.');
  }else{
   const s=state.activitySessions[x.id],event=state.rewardEvents[x.id];if(s?.profileId!==from)throw fail(409,'There is nothing to move now.');
   const has=test=>Object.values(state.activitySessions).some(o=>o.profileId===target&&o.activity===s.activity&&test(o));
   if(s.activity==='learning'&&has(o=>o.lessonId===s.lessonId)){delete state.activitySessions[x.id];delete state.rewardEvents[x.id];}
   else{
    s.profileId=target;const today=localDay(s.finishedAt,tz),paid=s.activity!=='learning'&&has(o=>o!==s&&o.xp>0&&localDay(o.finishedAt,tz)===today);
    if(event){if(paid){delete state.rewardEvents[x.id];s.xp=0;}else event.profileId=target;}
   }
  }
  if(state.cardOffers?.[from]){state.cardOffers[target]??=state.cardOffers[from];delete state.cardOffers[from];}
  delete state.lastResults[key];store.save();
 }
 const face=p=>({id:p.id,name:p.name,picture:p.child.picture,level:p.child.level});
 // The last seven days, oldest first, with true for each day something was finished.
 function week(id,tz){
  const today=localDay(now(),tz),days=new Set();
  for(const s of Object.values(state.activitySessions||{}))if(s.profileId===id)days.add(localDay(s.finishedAt,tz));
  for(const table of ['dailyResults','mokshaResults','bhagwanResults'])for(const r of Object.values(state[table]||{}))if(r.profileId===id)days.add(localDay(Date.parse(r.date),tz));
  for(const at of path()?.times(id)||[])days.add(localDay(at,tz));
  return Array.from({length:7},(_,i)=>days.has(addDays(today,i-6)));
 }
 function view(key,tz,earned){
  const adult=adultOf(key);if(!adult||!allowed(adult))return {enabled:mode==='on',ready:false};
  const active=state.tokens[key],child=active!==adult,x=last(key);
  return {enabled:true,ready:true,active:child?active:'me',hasPin:Boolean(state.familyPins[adult]),version:NOTICE,pictures:PICTURES,
   me:{id:'me',name:'Me',picture:'diya'},last:x?{kind:x.kind}:null,
   ...(child?{}:{adults:partners(adult).map(id=>({id,name:fullName(id)})),invited:Object.values(state.familyInvites).some(v=>v.by===adult&&v.expires>now())}),
   children:childrenOf(adult).map(p=>child?{id:p.id,name:p.name,picture:p.child.picture}:{...face(p),mine:leads(adult,p),week:week(p.id,tz),earned:earned(p.id,tz)})};
 }
 // What the header needs on every page.
 function summary(key){const adult=adultOf(key);if(!adult||!allowed(adult))return null;const p=get(state.tokens[key]);return {count:childrenOf(adult).length,active:p.child?{id:p.id,name:p.name,picture:p.child.picture}:null};}
 return {mode,isChild,allowed,invite,cancelInvite,look,accept,unshare,adultOf,settle,forget,setPin,add,edit,remove,leave,sweep,play,finished,move,view,summary,publicName:id=>PICTURES[get(id)?.child?.picture]||'Player'};
}
module.exports={createFamily,PICTURES,LEVELS,NOTICE};
