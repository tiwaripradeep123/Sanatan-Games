'use strict';
const email=s=>typeof s==='string'?s.trim().toLowerCase():'';
const googleSubject=i=>String(i.provider_id||i.identity_data?.sub||'');
const verified=i=>i.provider==='google'&&(i.identity_data?.email_verified===true||i.identity_data?.email_verified==='true')&&/^[0-9]+$/.test(googleSubject(i));
const nameOf=identity=>{const google=identity.identities?.find(i=>i.provider==='google');const d=google?.identity_data||{};const name=[d.full_name,d.name,d.given_name,identity.user_metadata?.full_name,identity.user_metadata?.name].find(v=>typeof v==='string'&&v.trim());return name?name.trim().replace(/\s+/g,' ').slice(0,80):'';};
function createAdminEnrollment(state,env,fetcher=fetch){
 state.googleAdminEnrollments??={};
 const allowed=new Set(String(env.GOOGLE_ADMIN_ENROLL_EMAILS||'').split(',').map(email).filter(v=>/^[a-z0-9.]+@gmail\.com$/.test(v)));
 const pinned=key=>[...allowed].some(e=>state.googleAdminEnrollments[e]===key);
 async function candidate(identity,token){
  const google=identity.identities?.find(i=>verified(i)&&allowed.has(email(i.identity_data?.email))&&!state.googleAdminEnrollments[email(i.identity_data?.email)]);
  if(!google||typeof token!=='string'||!token)return null;
  const address=email(google.identity_data.email),subject=googleSubject(google);
  try{const response=await fetcher('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(5000),redirect:'error'});
  if(!response.ok)return null;const data=await response.json();
  if(data.email_verified!==true||email(data.email)!==address||data.sub!==subject)return null;
  return {address,key:identity.id+':'+subject};
  }catch{return null;}
 }
 function enroll(c){if(c&&allowed.has(c.address)&&!state.googleAdminEnrollments[c.address])state.googleAdminEnrollments[c.address]=c.key;}
 return {pinned,candidate,enroll};
}
module.exports={createAdminEnrollment,nameOf};
