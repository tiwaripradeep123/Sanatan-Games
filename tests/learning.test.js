'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createHash,generateKeyPairSync}=require('node:crypto');
const {createLearning,validate,mediaType}=require('../lib/learning');
const {createDriveImporter,parseFolder}=require('../lib/learning-drive');
const {createRewards}=require('../lib/rewards');
const {createApp}=require('../server');
const lesson={title:'A new lesson',category:'story',audience:'kids',week:2,minutes:3,body:'A helpful story.',summary:'A story',quiz:{question:'Choose the correct option',options:['Yes','No'],answer:0,explanation:'Correct'}};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a0sAAAAASUVORK5CYII=','base64');
function temp(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-learn-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('drafts remain private, published snapshots stay stable, and media follows the published version',t=>{
 const dir=temp(t),store={state:{},save(){}},c=createLearning(store,dir);
 assert.equal(c.list().length,9);assert.equal(c.detail('karadarshanam').quiz.answer,undefined);
 let r=c.save({...lesson,sourceName:'private source',sourceUrl:'https://drive.google.com/open?id=example'});
 assert.throws(()=>c.detail(r.id),{status:404});assert.throws(()=>c.asset(r.id),{status:404});
 r=c.attach(r.id,png,r.version);assert.equal(c.asset(r.id,true).type,'image/png');assert.throws(()=>c.asset(r.id),{status:404});
 r=c.publish(r.id,r.version,true);const before=c.detail(r.id);
 assert.equal(before.title,lesson.title);assert.equal(before.sourceName,undefined);assert.equal(before.sourceUrl,undefined);assert.equal(before.quiz.answer,undefined);assert.equal(c.asset(r.id).size,png.length);
 r=c.save({...lesson,id:r.id,version:r.version,title:'Edited draft'});assert.equal(c.detail(r.id).title,lesson.title);
 assert.throws(()=>c.publish(r.id,r.version-1,true),{status:409});
 r=c.removeMedia(r.id,r.version);assert.equal(c.asset(r.id).type,'image/png');
 r=c.publish(r.id,r.version,true);assert.equal(c.detail(r.id).title,'Edited draft');assert.throws(()=>c.asset(r.id),{status:404});
 const live=c.detail(r.id);assert.equal(c.check(r.id,{version:live.version,answer:1}).correct,false);assert.equal(c.check(r.id,{version:live.version,answer:0}).correct,true);
 r=c.publish(r.id,r.version,false);assert.throws(()=>c.detail(r.id),{status:404});
 assert.equal(createLearning(store,dir).adminDetail(r.id).published,false);
});
test('invalid media, fields, source URLs and quiz inputs are rejected',()=>{
 assert.equal(mediaType(png),'image/png');assert.throws(()=>mediaType(Buffer.from('<script>alert(1)</script>')),{status:415});
 for(const input of [{...lesson,category:'other'},{...lesson,sourceUrl:'https://example.com'},{...lesson,quiz:{...lesson.quiz,answer:9}},{...lesson,body:'x'.repeat(4001)}])assert.throws(()=>validate(input),{status:400});
});
test('learning XP is isolated, idempotent and added to existing game and practice XP',()=>{
 const store={state:{},save(){}},r=createRewards(store);
 const t=Date.UTC(2026,0,1,12),p=r.start('a',{inhale:2,holdFull:0,exhale:2,holdEmpty:0,rounds:1},t);
 assert.equal(r.complete('a',p.id,t+4000).xp,20);
 assert.equal(r.completeLearning('a',{id:'karadarshanam',title:'Morning prayer',category:'shloka'},t+5000).earnedXp,15);
 assert.equal(r.completeLearning('a',{id:'karadarshanam',title:'Morning prayer',category:'shloka'},t+6000).earnedXp,0);
 const progress=r.progress('a',[{points:100}],t+7000);assert.equal(progress.xp,135);assert.equal(progress.practice.xp,20);assert.equal(progress.practice.sessions,1);assert.equal(progress.games.xp,100);assert.equal(progress.learning.count,1);assert.equal(progress.learning.xp,15);assert.equal(r.progress('b').xp,0);assert.equal(r.hasProgress('a'),true);
});
test('coloring folder settings accept only Drive folder IDs and links',()=>{const id='root-folder-123456';assert.equal(parseFolder(id),id);assert.equal(parseFolder('https://drive.google.com/drive/folders/'+id+'?usp=sharing'),id);assert.equal(parseFolder(''), '');for(const bad of ['https://example.com/drive/folders/'+id,'https://drive.google.com/file/d/'+id,'https://drive.google.com.evil/drive/folders/'+id,'https://drive.google.com/drive/folders/a','https://drive.google.com:8443/drive/folders/'+id])assert.throws(()=>parseFolder(bad),{status:400});});
test('Drive import stays within configured folder, defaults off, and does not fetch arbitrary URLs',async()=>{
 assert.deepEqual(await createDriveImporter({}).list(),{configured:false,files:[],truncated:false});
 const root='root-folder-123456',file='image-file-123456',outside='outside-file-123456';
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
 const calls=[];
 const importer=createDriveImporter({GOOGLE_DRIVE_LIBRARY_FOLDER_ID:root,GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON:JSON.stringify({type:'service_account',client_email:'test@example.invalid',private_key:privateKey})},async(url,opts)=>{
  const u=new URL(url);calls.push(u.pathname);
  if(u.hostname==='oauth2.googleapis.com')return new Response(JSON.stringify({access_token:'test-token',expires_in:3600}));
  assert.equal(u.hostname,'www.googleapis.com');assert.equal(opts.headers.Authorization,'Bearer test-token');
  if(u.pathname==='/drive/v3/files'){assert.equal(u.searchParams.get('q'),"'"+root+"' in parents and trashed = false");return new Response(JSON.stringify({files:[{id:file,name:'Poster.png',mimeType:'image/png',size:String(png.length)}]}));}
  if(u.pathname==='/drive/v3/files/'+file)return new Response(png);
  throw Error('Unexpected endpoint');
 });
 assert.equal((await importer.list()).files.length,1);await assert.rejects(importer.read(outside),{status:404});assert.equal(calls.some(c=>c.endsWith(outside)),false);
 assert.deepEqual((await importer.read(file)).bytes,png);
});
test('learning HTTP routes enforce editor and owner privileges while preserving existing pages and session history',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-learn-http-'));
 const ownerId='11111111-1111-4111-8111-111111111111',editorId='22222222-2222-4222-8222-222222222222',ownerKey=ownerId+':123',editorKey=editorId+':456';
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:'https://example.com',HOST_CODE:'test-host',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',GOOGLE_ADMIN_OWNER_EMAIL:'owner@gmail.com',GOOGLE_ADMIN_OWNER_IDENTITY:ownerKey,GOOGLE_ADMIN_IDENTITIES:editorKey});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;
 const state=store.state,now=Date.now();
 function seed(n,id,identity,host=false){const token=String(n).repeat(64),key=createHash('sha256').update(token).digest('hex'),pid='profile-'+n;state.profiles[pid]={id:pid,name:'Test',googleId:id};state.tokens[key]=pid;state.sessionExpiry[key]=now+60000;if(identity)state.googleAdminSessions[key]={identity,expires:now+60000};if(host)state.adminSessions[key]=now+60000;return 'sg_session='+token;}
 const owner=seed(1,ownerId,ownerKey),editor=seed(2,editorId,editorKey),host=seed(3,null,null,true);
 async function req(route,cookie,body,raw=false){const headers={};if(cookie)headers.cookie=cookie;if(body!==undefined)headers['Content-Type']=raw?'application/octet-stream':'application/json';return fetch(base+route,{headers,...(body===undefined?{}:{method:'POST',body:raw?body:JSON.stringify(body)})});}
 for(const route of ['/','/admin','/practice/box-breathing','/journey','/learn','/learn/shlokas','/learn/kids','/learn/coloring','/learn/daily','/admin/content','/learning.js','/learning.css'])assert.equal((await req(route)).status,200,route);
 const root='coloring-folder-123456';
 assert.equal((await req('/api/admin/learning',editor,{action:'setColoringFolder',folder:root})).status,403);
 assert.equal((await req('/api/admin/learning',owner,{action:'setColoringFolder',folder:'https://evil.example/folder'})).status,400);
 const configured=await(await req('/api/admin/learning',owner,{action:'setColoringFolder',folder:'https://drive.google.com/drive/folders/'+root})).json();assert.equal(configured.folderId,root);assert.equal(configured.configured,false);
 assert.equal(store.state.coloringDriveFolderId,root);
 assert.equal((await req('/api/admin/learning/coloring-status',owner)).status,200);
 assert.equal((await req('/api/admin/learning/coloring-status')).status,401);
 assert.equal((await req('/api/admin/learning',owner,{action:'importColoringDrive',fileId:'test-file-123456'})).status,400);
 assert.equal((await req('/api/admin/learning',owner,{action:'syncColoring'})).status,409);
 assert.equal((await req('/api/admin/learning',owner,{action:'setColoringFolder',folder:root,enabled:true,approved:true})).status,409);
 const emptyPrintables=await req('/api/printables');assert.equal(emptyPrintables.status,200);assert.deepEqual(await emptyPrintables.json(),{items:[]});assert.equal(emptyPrintables.headers.get('set-cookie'),null);
 let sheet=await(await req('/api/admin/learning',editor,{action:'save',lesson:{title:'Coloring test',category:'coloring',audience:'kids',summary:'Test only',body:'Example',sourceUrl:'https://drive.google.com/open?id=private'}})).json();
 assert.equal((await req('/api/admin/learning',owner,{action:'publish',id:sheet.id,version:sheet.version})).status,400);
 sheet=await(await req('/api/admin/learning/media/'+sheet.id+'?version='+sheet.version,editor,png,true)).json();
 assert.deepEqual((await(await req('/api/printables')).json()).items,[]);
 assert.equal((await req('/api/learning/media/'+sheet.id)).status,404);assert.equal((await req('/api/printables/'+sheet.id)).status,404);assert.equal((await req('/learn/coloring/'+sheet.id)).status,404);
 sheet=await(await req('/api/admin/learning',owner,{action:'publish',id:sheet.id,version:sheet.version})).json();
 const printable=(await(await req('/api/printables')).json()).items[0];assert.equal(printable.title,'Coloring test');assert.equal(printable.sourceUrl,undefined);assert.equal(printable.media.type,'image/png');
 const individual=await req('/api/printables/'+sheet.id);assert.equal(individual.status,200);assert.deepEqual(await individual.json(),printable);assert.equal(individual.headers.get('set-cookie'),null);
 const individualPage=await req('/learn/coloring/'+sheet.id);assert.equal(individualPage.status,200);assert.match(await individualPage.text(),/<title>Coloring test \| Sanatan Games<\/title>/);
 const download=await req(printable.media.url+'?download=1');assert.equal(download.status,200);assert.match(download.headers.get('content-disposition'),/^attachment/);assert.deepEqual(Buffer.from(await download.arrayBuffer()),png);
 assert.equal((await req('/api/admin/learning',owner,{action:'unpublish',id:sheet.id,version:sheet.version})).status,200);
 assert.deepEqual((await(await req('/api/printables')).json()).items,[]);
 assert.equal((await req('/api/learning/media/'+sheet.id)).status,404);assert.equal((await req('/api/printables/'+sheet.id)).status,404);assert.equal((await req('/learn/coloring/'+sheet.id)).status,404);
 const guestResponse=await req('/api/learning'),guest=guestResponse.headers.get('set-cookie').split(';')[0],data=await guestResponse.json();assert.equal(data.catalog.length,9);assert.equal(data.progress.xp,0);
 assert.equal((await req('/api/admin/learning',guest)).status,403);assert.equal((await req('/api/admin/learning',host)).status,403);
 const adminData=await(await req('/api/admin/learning',editor)).json();assert.equal(adminData.canPublish,false);
 let r=await(await req('/api/admin/learning',editor,{action:'save',lesson})).json();assert.ok(r.id);assert.equal((await req('/api/learning/lesson/'+r.id)).status,404);
 const attached=await req('/api/admin/learning/media/'+r.id+'?version='+r.version,editor,png,true);assert.equal(attached.status,200);r=await attached.json();assert.equal((await req('/api/learning/media/'+r.id)).status,404);
 assert.equal((await req('/api/admin/learning',editor,{action:'publish',id:r.id,version:r.version})).status,403);
 const published=await req('/api/admin/learning',owner,{action:'publish',id:r.id,version:r.version});assert.equal(published.status,200);r=await published.json();
 const live=await(await req('/api/learning/lesson/'+r.id)).json();assert.equal(live.quiz.answer,undefined);assert.equal((await req('/api/learning/media/'+r.id)).status,200);
 const wrong=await(await req('/api/learning/complete',guest,{id:r.id,version:live.version,answer:1})).json();assert.equal(wrong.correct,false);
 const correct=await(await req('/api/learning/complete',guest,{id:r.id,version:live.version,answer:0})).json();assert.equal(correct.earnedXp,15);
 assert.equal((await(await req('/api/learning/complete',guest,{id:r.id,version:live.version,answer:0})).json()).earnedXp,0);
 const journey=await(await req('/api/journey',guest)).json();assert.equal(journey.xp,15);assert.equal(journey.learning.count,1);assert.equal(journey.practice.sessions,0);
 assert.equal((await req('/api/me',guest)).status,200);assert.equal((await req('/api/admin',owner)).status,200);
 const persisted=JSON.parse(fs.readFileSync(path.join(dir,'state.json'),'utf8'));assert.ok(persisted.learningContent[r.id].published);assert.equal(Object.values(persisted.rewardEvents).filter(e=>e.activity==='learning').length,1);
});
test('learning and existing browser scripts parse',()=>{
 for(const name of ['learning.js','app.js','practice.js'])new vm.Script(fs.readFileSync(path.join(__dirname,'../public',name),'utf8'));
 const html=fs.readFileSync(path.join(__dirname,'../public/learning.html'),'utf8');assert.match(html,/id="learning-app"/);
});
