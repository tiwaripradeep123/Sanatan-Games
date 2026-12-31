'use strict';
const email=s=>typeof s==='string'?s.trim().toLowerCase():'';
const gmail=s=>/^[a-z0-9.]+@gmail\.com$/.test(s)&&s.length<=254;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const {randomUUID}=require('node:crypto');
const googleSubject=i=>String(i.provider_id||i.identity_data?.sub||'');
const verified=i=>i.provider==='google'&&(i.identity_data?.email_verified===true||i.identity_data?.email_verified==='true')&&/^[0-9]+$/.test(googleSubject(i));
const nameOf=identity=>{const google=identity.identities?.find(i=>i.provider==='google');const d=google?.identity_data||{};const name=[d.full_name,d.name,d.given_name,identity.user_metadata?.full_name,identity.user_metadata?.name].find(v=>typeof v==='string'&&v.trim());return name?name.trim().replace(/\s+/g,' ').slice(0,80):'';};
function createAdminEnrollment(state,env,fetcher=fetch){
 state.googleAdminEnrollments??={};state.googleAdminInvitations??={};
 const configured=new Set(String(env.GOOGLE_ADMIN_ENROLL_EMAILS||'').split(',').map(email).filter(gmail));
 const ownerEmail=email(env.GOOGLE_ADMIN_OWNER_EMAIL);
 const ownerKey=/^[0-9a-f-]{36}:[0-9]+$/i.test(env.GOOGLE_ADMIN_OWNER_IDENTITY||'')?env.GOOGLE_ADMIN_OWNER_IDENTITY:'';
 const fixed=new Set(String(env.GOOGLE_ADMIN_IDENTITIES||'').split(',').map(x=>x.trim()).filter(x=>/^[0-9a-f-]{36}:[0-9]+$/i.test(x)));
 const invitations=state.googleAdminInvitations;
 const addresses=()=>new Set([...configured,...Object.keys(invitations)]);
 const enabled=e=>gmail(e)&&(Object.hasOwn(invitations,e)?invitations[e].enabled===true:configured.has(e));
 const generation=e=>invitations[e]?.generation??null;
 const pinned=key=>Boolean(key&&[...addresses()].some(e=>enabled(e)&&state.googleAdminEnrollments[e]===key));
 const isOwner=key=>Boolean(ownerKey&&key===ownerKey);
 const isFixed=key=>Boolean(key&&(isOwner(key)||fixed.has(key)));
 function list(){
  return [...addresses()].filter(e=>e!==ownerEmail&&enabled(e)).sort().map(e=>({email:e,status:state.googleAdminEnrollments[e]?'active':'pending',removable:!isFixed(state.googleAdminEnrollments[e])}));
 }
 function invite(value){
  const address=email(value);if(!gmail(address))throw fail(400,'Enter a valid Gmail address.');
  if(address===ownerEmail)throw fail(409,'The owner already has access.');
  if(enabled(address))return list();
  if(list().length>=100)throw fail(409,'The administrator limit has been reached.');
  invitations[address]={enabled:true,generation:randomUUID()};return list();
 }
 function revoke(value){
  const address=email(value);if(!gmail(address)||address===ownerEmail)throw fail(400,'The owner cannot be removed.');
  if(!enabled(address))throw fail(404,'Administrator not found.');
  const key=state.googleAdminEnrollments[address];if(isFixed(key))throw fail(409,'This administrator is managed through server configuration.');
  invitations[address]={enabled:false,generation:randomUUID()};return key;
 }
 async function candidate(identity,token){
  const google=identity.identities?.find(i=>verified(i)&&enabled(email(i.identity_data?.email))&&!state.googleAdminEnrollments[email(i.identity_data?.email)]);
  if(!google||typeof token!=='string'||!token)return null;
  const address=email(google.identity_data.email),subject=googleSubject(google),revision=generation(address);
  try{const response=await fetcher('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(5000),redirect:'error'});
  if(!response.ok)return null;const data=await response.json();
  if(data.email_verified!==true||email(data.email)!==address||data.sub!==subject)return null;
  return {address,key:identity.id+':'+subject,...(revision===null?{}:{generation:revision})};
  }catch{return null;}
 }
 function enroll(c){if(c&&enabled(c.address)&&(c.generation??null)===generation(c.address)&&!state.googleAdminEnrollments[c.address])state.googleAdminEnrollments[c.address]=c.key;}
 const isLinked=id=>Boolean(id&&[ownerKey,...fixed,...[...addresses()].filter(enabled).map(e=>state.googleAdminEnrollments[e]||'')].some(k=>k.startsWith(id+':')));
 return {isLinked,pinned,candidate,enroll,isOwner,list,invite,revoke,ownerEmail,configuredOwner:Boolean(ownerKey),fixedCount:[...fixed].filter(k=>!isOwner(k)).length};
}
module.exports={createAdminEnrollment,nameOf};
