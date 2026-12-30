'use strict';
const {randomUUID}=require('node:crypto');
const VERSION='2026-12-v1';
const CATEGORIES=['progress','reminders','seva','events','features'];
const FREQUENCIES=['daily','weekly','monthly'];
const TYPES=['Games','Learning','Community','Accessibility','Other'];
const STATUS=['pending','open','review','planned','development','released','declined'];
const fail=(status,message)=>Object.assign(new Error(message),{status});
const clean=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
const emailPattern=/^[^\s@]{1,64}@[^\s@.]+(?:\.[^\s@.]+)+$/;
function verifiedGoogleEmail(identity){
 const identities=Array.isArray(identity?.identities)?identity.identities:[];
 const record=identities.find(i=>i.provider==='google'&&(i.identity_data?.email_verified===true||i.identity_data?.email_verified==='true')&&/^[0-9]+$/.test(String(i.provider_id||i.identity_data?.sub||'')));
 const value=record?.identity_data?.email;
 return typeof value==='string'&&value.length<=254&&emailPattern.test(value.trim())?value.trim().toLowerCase():'';
}
function createCommunity(store){
 const state=store.state;
 state.communicationPreferences??={};state.consentHistory??={};state.featureIdeas??={};
 const prefs=state.communicationPreferences,history=state.consentHistory,ideas=state.featureIdeas;
 const empty=()=>Object.fromEntries(CATEGORIES.map(k=>[k,false]));
 const record=id=>state.profiles[id];
 const signed=id=>Boolean(record(id)?.googleId);
 function requireSigned(id){if(!signed(id))throw fail(401,'Google sign-in required.');}
 function emailChanged(id,email){
  const p=record(id);if(!p)return;
  const previous=p.verifiedEmail;
  if(previous&&previous!==email&&prefs[id]){const now=new Date().toISOString();prefs[id]={...prefs[id],categories:empty(),noticeVersion:VERSION,updatedAt:now,withdrawnAt:now,decision:'address-changed'};audit(id,prefs[id]);}
  if(email)p.verifiedEmail=email;else delete p.verifiedEmail;
 }
 function audit(id,p){const rows=history[id]??=[];rows.push({version:p.noticeVersion,decision:p.decision,categories:{...p.categories},frequency:p.frequency,updatedAt:p.updatedAt,withdrawnAt:p.withdrawnAt||null});if(rows.length>100)rows.splice(0,rows.length-100);}
 function getPrefs(id){
  requireSigned(id);
  const p=prefs[id];return {email:record(id).verifiedEmail||null,emailAvailable:Boolean(record(id).verifiedEmail),categories:p?.categories||empty(),frequency:p?.frequency||'weekly',decision:p?.decision||null,noticeVersion:VERSION,updatedAt:p?.updatedAt||null,needsPrompt:!p||p.noticeVersion!==VERSION||p.decision==='address-changed',deliveryEnabled:false};
 }
 function savePrefs(id,input){
  requireSigned(id);const old=prefs[id],now=new Date().toISOString(),decision=input.decision;
  if(!['save','later','unsubscribe'].includes(decision))throw fail(400,'Choose a valid preference action.');
  let categories=empty(),frequency=old?.frequency||'weekly';
  if(decision==='save'){
   if(input.noticeVersion!==VERSION)throw fail(409,'Reload the current consent notice.');
   if(!input.categories||typeof input.categories!=='object'||Array.isArray(input.categories)||Object.keys(input.categories).some(k=>!CATEGORIES.includes(k))||CATEGORIES.some(k=>typeof input.categories[k]!=='boolean'))throw fail(400,'Choose your email categories.');
   if(!FREQUENCIES.includes(input.frequency))throw fail(400,'Choose a reminder frequency.');
   categories=Object.fromEntries(CATEGORIES.map(k=>[k,input.categories[k]]));frequency=input.frequency;
   if(Object.values(categories).some(Boolean)){
    if(input.adult!==true)throw fail(403,'Email subscriptions are available only to adults.');
    if(!record(id).verifiedEmail)throw fail(409,'Sign out and sign in again to verify your email address.');
   }
  }else if(decision==='later'&&old&&Object.values(old.categories).some(Boolean))return getPrefs(id);
  const any=Object.values(categories).some(Boolean);
  const withdrawn=Boolean(old&&CATEGORIES.some(k=>old.categories[k]&&!categories[k]));
  const p={categories,frequency,noticeVersion:VERSION,decision,updatedAt:now,consentedAt:any?now:null,withdrawnAt:withdrawn||decision==='unsubscribe'?now:old?.withdrawnAt||null};
  prefs[id]=p;audit(id,p);store.save();return getPrefs(id);
 }
 const publicStatus=s=>!['pending','declined'].includes(s);
 const ideaView=(i,id,moderator=false)=>({id:i.id,title:i.title,description:i.description,category:i.category,status:i.status,createdAt:i.createdAt,votes:Object.keys(i.voters).length,voted:Boolean(id&&i.voters[id]),mine:i.authorId===id,...(moderator?{reason:i.reason||''}:{})});
 function list(id,moderator=false){return Object.values(ideas).filter(i=>moderator||publicStatus(i.status)||i.authorId===id).map(i=>ideaView(i,id,moderator)).sort((a,b)=>b.votes-a.votes||b.createdAt.localeCompare(a.createdAt));}
 function create(id,input){
  requireSigned(id);if(input.adult!==true)throw fail(403,'An adult account holder must submit suggestions.');
  const title=clean(input.title,100),description=clean(input.description,800),category=input.category;
  if(title.length<5||description.length<10||!TYPES.includes(category))throw fail(400,'Add a title (5–100 characters), description (10–800 characters) and category.');
  // Restrict obvious contact details; moderation is still mandatory before public display.
  if(/https?:\/\/|www\.|[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+?\d[\s().-]*){7,}/i.test(title+' '+description))throw fail(400,'Do not include links, email addresses, phone numbers or personal contact information.');
  const rows=Object.values(ideas),today=new Date().toISOString().slice(0,10);
  if(rows.length>=2000||rows.filter(i=>i.authorId===id&&i.createdAt.startsWith(today)).length>=3)throw fail(429,'Suggestion limit reached. Please try again later.');
  if(rows.some(i=>i.authorId===id&&i.title.toLowerCase()===title.toLowerCase()&&i.status!=='declined'))throw fail(409,'You already submitted this idea.');
  const key=randomUUID(),idea={id:key,authorId:id,title,description,category,status:'pending',createdAt:new Date().toISOString(),voters:{}};ideas[key]=idea;store.save();return ideaView(idea,id);
 }
 const find=id=>{if(typeof id!=='string'||!Object.hasOwn(ideas,id))throw fail(404,'Suggestion not found.');return ideas[id];};
 function vote(id,input){requireSigned(id);if(typeof input.vote!=='boolean')throw fail(400,'Choose whether to upvote.');const idea=find(input.id);if(!publicStatus(idea.status))throw fail(404,'Suggestion not found.');if(input.vote){if(idea.authorId===id)throw fail(400,'Support ideas from other members.');if(input.adult!==true)throw fail(403,'An adult account holder must vote.');idea.voters[id]=true;}else delete idea.voters[id];store.save();return ideaView(idea,id);}
 function moderate(id,input,owner){
  const i=find(input.id),next=input.status;
  if(!STATUS.includes(next))throw fail(400,'Choose a valid status.');
  if(!owner&&!['pending','open','review','declined'].includes(next))throw fail(403,'Owner approval is required to change the roadmap.');
  i.status=next;i.reason=clean(input.reason,200);i.updatedAt=new Date().toISOString();store.save();return ideaView(i,id,true);
 }
 function withdraw(id,input){requireSigned(id);const i=find(input.id);if(i.authorId!==id)throw fail(404,'Suggestion not found.');i.status='declined';i.title='Withdrawn suggestion';i.description='';i.voters={};i.reason='Withdrawn by author';store.save();return {ok:true};}
 function totals(){const active=Object.values(prefs);return {signedInAccounts:Object.values(state.profiles).filter(p=>p.googleId).length,subscriptions:Object.fromEntries(CATEGORIES.map(k=>[k,active.filter(p=>p.categories[k]).length])),suggestions:Object.values(ideas).length,pending:Object.values(ideas).filter(i=>i.status==='pending').length,votes:Object.values(ideas).reduce((n,i)=>n+Object.keys(i.voters).length,0),deliveryEnabled:false};}
 return {emailChanged,getPrefs,savePrefs,list,create,vote,moderate,withdraw,totals};
}
module.exports={createCommunity,verifiedGoogleEmail,VERSION,CATEGORIES,TYPES,STATUS};
