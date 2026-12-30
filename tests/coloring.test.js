'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash,generateKeyPairSync}=require('node:crypto');
const {createColoring,parseName,parseAge,publicId}=require('../lib/coloring');
const {createApp}=require('../server');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a0sAAAAASUVORK5CYII=','base64');
const pdf=Buffer.from('%PDF-1.4\nMock printable\n%%EOF');
const md5=b=>createHash('md5').update(b).digest('hex');
const root='approved-folder-123456',file='private-drive-file-123456',folder='private-subfolder-123456';
function temp(t){const d=fs.mkdtempSync(path.join(os.tmpdir(),'sg-coloring-'));t.after(()=>fs.rmSync(d,{recursive:true,force:true}));return d;}
test('filename metadata supports flexible tags, inclusive ages and unstructured names',()=>{
 assert.deepEqual(parseName('Bal Hanuman__bhagwan+Animals+BHAGWAN__4-8.pdf'),{title:'Bal Hanuman',tags:['BHAGWAN','Animals'],age:{label:'4–8',min:4,max:8}});
 assert.equal(parseAge('10+').max,120);assert.equal(parseAge('All').label,'All ages');assert.equal(parseAge('8-4').min,null);
 assert.deepEqual(parseName('Old_picture.png'),{title:'Old picture',tags:[],age:{label:'Not specified',min:null,max:null}});
});
test('sync preserves stable IDs, hides private metadata, removes absent files, and keeps last snapshot on errors',async t=>{
 const dir=temp(t),store={state:{},save(){}},env={GOOGLE_DRIVE_COLORING_FOLDER_ID:root,GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON:'test'};
 let clock=1000,rows=[],bad=false,truncated=false,reads=0;const bytes=new Map();
 const imp={configured:true,async verifyFolder(){if(bad)throw Object.assign(Error('Drive unavailable'),{status:502});},async list(){return {configured:true,files:rows,truncated};},async readListed(f){reads++;return bytes.get(f.id);},async thumbnail(){return {bytes:png,type:'image/png'};}};
 const c=createColoring(store,dir,env,{importerFactory:()=>imp,now:()=>clock});
 assert.deepEqual(c.list(),[]);assert.equal((await c.sync()).disabled,true);
 assert.throws(()=>c.configure({folder:root,enabled:true}),{status:400});
 c.configure({folder:root,enabled:true,approved:true});
 function row(id,name,mime,b){bytes.set(id,b);return {id,name,mime,size:b.length,checksum:md5(b),thumbnailLink:'https://lh3.googleusercontent.com/private-thumbnail',thumbnailVersion:'1'};}
 rows=[row(file,'Bal Hanuman__Bhagwan+Pets__4-8.pdf','application/pdf',pdf),{id:'guide-123456789',mime:'application/vnd.google-apps.document',name:'Private guide'}];
 assert.equal((await c.sync()).ok,true);const id=publicId(file),first=c.detail(id);assert.equal(first.title,'Bal Hanuman');assert.equal(first.previewUrl,'/api/printables/'+id+'/preview');assert.ok(!JSON.stringify(first).includes(file));assert.ok(!JSON.stringify(first).includes(root));assert.ok(!JSON.stringify(first).includes('googleusercontent'));
 assert.deepEqual(fs.readFileSync(c.asset(id).file),pdf);assert.deepEqual(fs.readFileSync(c.asset(id,true).file),png);assert.equal(reads,1);
 c.count(id);assert.equal(c.detail(id).downloads,1);
 rows[0]={...rows[0],name:'Hanuman and Puppy__Family__6-8.pdf'};clock+=1000;await c.sync();assert.equal(reads,1);assert.equal(c.detail(id).title,'Hanuman and Puppy');assert.equal(c.detail(id).addedAt,first.addedAt);
 c.override(id,{title:'Edited title',tags:'Bhakti+Family',age:'All'});assert.equal(c.detail(id).title,'Edited title');c.override(id,{reset:true});assert.equal(c.detail(id).title,'Hanuman and Puppy');
 const newer=Buffer.from('%PDF-1.4\nUpdated\n%%EOF');rows[0]=row(file,'Renamed__Bhagwan__All.pdf','application/pdf',newer);await c.sync();assert.equal(reads,2);assert.deepEqual(fs.readFileSync(c.asset(id).file),newer);
 bad=true;rows=[];assert.equal((await c.sync()).ok,false);assert.equal(c.list().length,1);bad=false;truncated=true;assert.equal((await c.sync()).ok,false);assert.equal(c.list().length,1);truncated=false;
 assert.equal((await c.sync()).ok,true);assert.deepEqual(c.list(),[]);assert.throws(()=>c.asset(id),{status:404});assert.deepEqual(fs.readdirSync(path.join(dir,'coloring-cache')),[]);
 rows=[row(file,'Returned__Bhagwan__All.pdf','application/pdf',pdf)];await c.sync();assert.equal(c.detail(id).id,id);
 c.configure({folder:'other-approved-folder-12345',enabled:true,approved:true});assert.deepEqual(c.list(),[]);assert.throws(()=>c.detail(id),{status:404});
 c.configure({folder:root,enabled:false});assert.deepEqual(c.list(),[]);
});
test('HTTP owner sync reads private Drive and serves local bytes, stable share pages and previews to guests',async t=>{
 const dir=temp(t),originalFetch=globalThis.fetch,{privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
 let removed=false;const calls=[];
 t.mock.method(globalThis,'fetch',async(input,opts)=>{
  const u=new URL(typeof input==='string'?input:input.url||input);
  if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'server-only-token',expires_in:3600});
  if(u.hostname==='www.googleapis.com'){
   assert.equal(opts.headers.Authorization,'Bearer server-only-token');calls.push(u.pathname);
   if(u.pathname==='/drive/v3/files/'+root)return Response.json({id:root,mimeType:'application/vnd.google-apps.folder',trashed:false});
   if(u.pathname==='/drive/v3/files'){const q=u.searchParams.get('q');if(q.includes(root))return Response.json({files:[{id:folder,name:'Week 1',mimeType:'application/vnd.google-apps.folder'}]});assert.ok(q.includes(folder));return Response.json({files:removed?[]:[{id:file,name:'Bal Hanuman__Bhagwan+Family__4-8.pdf',mimeType:'application/pdf',size:String(pdf.length),md5Checksum:md5(pdf),modifiedTime:'2026-01-01',thumbnailLink:'https://lh3.googleusercontent.com/private-preview',thumbnailVersion:'1'}]});}
   if(u.pathname==='/drive/v3/files/'+file)return new Response(pdf);
   throw Error('Unexpected Google file');
  }
  if(u.hostname==='lh3.googleusercontent.com'){assert.equal(opts.headers.Authorization,'Bearer server-only-token');return new Response(png);}
  return originalFetch(input,opts);
 });
 const uid='11111111-1111-4111-8111-111111111111',subject='123456',ownerIdentity=uid+':'+subject,token='a'.repeat(64),key=createHash('sha256').update(token).digest('hex'),owner='owner-profile',cookie='sg_session='+token;
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:'https://example.com',HOST_CODE:'test-host',GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'test-key',GOOGLE_ADMIN_OWNER_IDENTITY:ownerIdentity,GOOGLE_DRIVE_COLORING_FOLDER_ID:root,GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON:JSON.stringify({type:'service_account',client_email:'test@example.invalid',private_key:privateKey})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));});
 const state=store.state;state.profiles[owner]={id:owner,name:'Owner',googleId:uid};state.tokens[key]=owner;state.sessionExpiry[key]=Date.now()+60000;state.googleAdminSessions[key]={identity:ownerIdentity,expires:Date.now()+60000};
 const base='http://127.0.0.1:'+server.address().port;
 async function req(p,body,auth=false){return originalFetch(base+p,{headers:{...(auth?{cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});}
 async function done(){for(let i=0;i<100;i++){const d=await(await req('/api/admin/learning/coloring-status',null,true)).json();if(!d.running)return d;await new Promise(r=>setTimeout(r,15));}throw Error('Sync did not finish');}
 assert.equal((await req('/api/admin/learning',{action:'syncColoring'})).status,401);
 assert.equal((await req('/api/admin/learning',{action:'setColoringFolder',folder:root,enabled:true,approved:true},true)).status,200);
 const status=await done();assert.equal(status.count,1);assert.equal(status.error,null);
 const r=await req('/api/printables');assert.equal(r.headers.get('set-cookie'),null);const data=await r.json();const p=data.items[0];assert.equal(p.id,publicId(file));assert.equal(p.title,'Bal Hanuman');assert.equal(p.age.min,4);assert.ok(!JSON.stringify(data).includes('private-drive'));assert.ok(!JSON.stringify(data).includes('server-only-token'));
 const page=await req('/learn/coloring/'+p.id);assert.equal(page.status,200);assert.match(await page.text(),/Bal Hanuman \| Sanatan Games/);
 const d=await req(p.media.url+'?download=1');assert.equal(d.status,200);assert.match(d.headers.get('content-disposition'),/^attachment/);assert.deepEqual(Buffer.from(await d.arrayBuffer()),pdf);
 const v=await req(p.previewUrl);assert.equal(v.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await v.arrayBuffer()),png);
 assert.ok(calls.includes('/drive/v3/files/'+file));assert.equal((await req('/api/printables/'+file+'/media')).status,404);
 removed=true;assert.equal((await req('/api/admin/learning',{action:'syncColoring'},true)).status,202);assert.equal((await done()).count,0);assert.equal((await req(p.media.url)).status,404);assert.equal((await req('/learn/coloring/'+p.id)).status,404);
});
