'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createAdminEnrollment,nameOf}=require('../lib/google-profile');
const address='organizer.example@gmail.com',id='11111111-1111-4111-8111-111111111111';
const identity={id,identities:[{provider:'google',provider_id:'12345',identity_data:{email:address,email_verified:true,full_name:'Example Organizer'}}]};
test('enrollment requires Google userinfo, pins immutable subject and can be revoked through config',async()=>{
 const state={},env={GOOGLE_ADMIN_ENROLL_EMAILS:address};
 let calls=0;const enrollment=createAdminEnrollment(state,env,async(url,options)=>{calls++;assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo');assert.equal(options.headers.Authorization,'Bearer provider-token');return {ok:true,json:async()=>({email:address,sub:'12345',email_verified:true})};});
 assert.equal(await enrollment.candidate(identity,null),null);assert.equal(enrollment.pinned(id+':12345'),false);
 const c=await enrollment.candidate(identity,'provider-token');assert.deepEqual(c,{address,key:id+':12345'});enrollment.enroll(c);assert.equal(enrollment.pinned(id+':12345'),true);
 assert.equal(await enrollment.candidate({...identity,id:'22222222-2222-4222-8222-222222222222'},'provider-token'),null);assert.equal(calls,1);assert.equal(createAdminEnrollment(state,{}).pinned(id+':12345'),false);
});
test('forged email, provider subject mismatch and unverified email cannot enroll',async()=>{
 for(const data of [{email:address,sub:'999',email_verified:true},{email:'other@gmail.com',sub:'12345',email_verified:true},{email:address,sub:'12345',email_verified:false}]){
 const e=createAdminEnrollment({}, {GOOGLE_ADMIN_ENROLL_EMAILS:address},async()=>({ok:true,json:async()=>data}));assert.equal(await e.candidate(identity,'token'),null);}
 const e=createAdminEnrollment({}, {GOOGLE_ADMIN_ENROLL_EMAILS:address},async()=>{throw Error('should not call');});assert.equal(await e.candidate({id,user_metadata:{email:address,email_verified:true},identities:[]},'token'),null);
});
test('greeting name is separate from nickname and whitespace is normalized',()=>{assert.equal(nameOf(identity),'Example Organizer');assert.equal(nameOf({identities:[],user_metadata:{name:'  A   Person  '}}),'A Person');assert.equal(nameOf({identities:[]}), '');});

test('owner-managed invitations persist, can be revoked and cannot be claimed by stale callbacks',async()=>{
 const state={},ownerKey='11111111-1111-4111-8111-111111111111:999',address='trusted@gmail.com';
 const env={GOOGLE_ADMIN_OWNER_IDENTITY:ownerKey,GOOGLE_ADMIN_OWNER_EMAIL:'owner@gmail.com',GOOGLE_ADMIN_ENROLL_EMAILS:'legacy@gmail.com'};
 const id={id:'22222222-2222-4222-8222-222222222222',identities:[{provider:'google',provider_id:'123',identity_data:{email:address,email_verified:true}}]};
 const fetcher=async()=>({ok:true,json:async()=>({email:address,sub:'123',email_verified:true})});
 let e=createAdminEnrollment(state,env,fetcher);
 assert.equal(e.isOwner(ownerKey),true);assert.equal(e.isOwner(id.id+':123'),false);
 assert.throws(()=>e.invite('owner@gmail.com'),{status:409});assert.throws(()=>e.revoke('owner@gmail.com'),{status:400});
 e.invite(' TRUSTED@gmail.com ');assert.equal(e.list().find(x=>x.email===address).status,'pending');
 const stale=await e.candidate(id,'token');e.revoke(address);e.invite(address);e.enroll(stale);assert.equal(e.pinned(id.id+':123'),false);
 e.enroll(await e.candidate(id,'token'));assert.equal(e.pinned(id.id+':123'),true);
 e=createAdminEnrollment(JSON.parse(JSON.stringify(state)),env,fetcher);assert.equal(e.list().find(x=>x.email===address).status,'active');
 assert.equal(e.revoke(address),id.id+':123');assert.equal(e.pinned(id.id+':123'),false);e.revoke('legacy@gmail.com');assert.equal(e.list().length,0);
});
