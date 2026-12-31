'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createTelemetry}=require('../lib/telemetry'),{renderShell}=require('../lib/site-shell');
test('basic analytics is anonymous, default on, coarse, excludes private/practice routes and honors privacy signals',()=>{
 const store={state:{profiles:{}},save(){}},a=createTelemetry(store),now=Date.UTC(2026,11,31);
 const headers={'user-agent':'Mozilla/5.0 (iPhone) Mobile Safari PRIVATE-RAW-UA','x-forwarded-for':'203.0.113.2',cookie:'sg_session=private-token'};
 a.recordBasic('/',headers,now);a.recordBasic('/play/moksha-patam',headers,now);
 for(const route of ['/admin','/account','/privacy','/practice/box-breathing','/journey'])a.recordBasic(route,headers,now);
 for(const signal of [{'sec-gpc':'1'},{dnt:'1'},{cookie:'sg_basic_analytics=off'},{'sec-purpose':'prefetch'},{'user-agent':'Googlebot'}])a.recordBasic('/',{...headers,...signal},now);
 const s=a.summary(now);assert.equal(s.basic.views,2);assert.deepEqual(s.basic.sections,{home:1,play:1});assert.equal(s.basic.devices.Phone,2);assert.equal(s.activeAccountDays,0);
 const stored=JSON.stringify(store.state.basicAnalyticsDays);for(const secret of ['PRIVATE-RAW-UA','203.0.113.2','private-token','moksha-patam'])assert.ok(!stored.includes(secret));
 a.recordBasic('/learn',headers,now+31*86400000);assert.equal(a.summary(now+31*86400000).basic.views,1);assert.equal(Object.keys(store.state.basicAnalyticsDays).length,1);
});
test('all existing game pages get common footer and share library; scripts parse',()=>{
 for(const file of ['index.html','moksha.html','bhagwan.html','community.html','learning.html','practice.html']){
  const html=renderShell(fs.readFileSync(path.join(__dirname,'../public',file),'utf8'));
  assert.match(html,/Play · Learn · Practice · Grow/);assert.match(html,/\/game-share\.js/);assert.equal((html.match(/<footer\b/g)||[]).length,1);
 }
 for(const file of ['game-share.js','app.js','moksha.js','bhagwan.js','community.js','telemetry.js'])new vm.Script(fs.readFileSync(path.join(__dirname,'../public',file),'utf8'));
});
test('Drive errors expose only safe status and reason, not provider response secrets',async()=>{
 const {generateKeyPairSync}=require('node:crypto');const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const {createDriveImporter}=require('../lib/learning-drive');const env={GOOGLE_DRIVE_LIBRARY_FOLDER_ID:'folder123456789',GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON:JSON.stringify({type:'service_account',client_email:'reader@example.test',private_key:privateKey.export({type:'pkcs8',format:'pem'})})};
 const importer=createDriveImporter(env,async url=>url.includes('oauth2')?new Response(JSON.stringify({access_token:'secret-token',expires_in:3600})):new Response(JSON.stringify({error:{errors:[{reason:'accessNotConfigured'}],message:'secret-provider-detail'}}),{status:403}));
 await assert.rejects(importer.verifyFolder(),e=>e.status===502&&e.message.includes('Drive HTTP 403')&&e.message.includes('Drive API is disabled')&&!e.message.includes('secret'));
});
