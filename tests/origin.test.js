'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createApp}=require('../server');
test('trusted custom and legacy domains can start and complete breathing; other origins are rejected',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-origins-'));
 const legacy='https://legacy.example.com',custom='https://custom.example.com';
 const {server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',APP_ORIGIN:legacy,APP_ALLOWED_ORIGINS:custom+', '+legacy+'/'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port;
 const r=await fetch(base+'/api/journey'),cookie=r.headers.get('set-cookie').split(';')[0];
 const settings={inhale:2,holdFull:0,exhale:2,holdEmpty:0,rounds:1};
 async function post(action,origin,body){return fetch(base+'/api/practice/box-breathing/'+action,{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify(body)});}
 for(const origin of ['https://evil.example.com',custom+'.evil.example.com','null','http://custom.example.com']){
  const r=await post('start',origin,{settings});assert.equal(r.status,403);assert.equal((await r.json()).error,'Request origin not allowed.');
 }
 const started=await post('start',custom,{settings});assert.equal(started.status,201);const {id}=await started.json();
 Object.values(store.state.practicePending).find(p=>p.id===id).startedAt-=5000;
 const complete=await post('complete',custom,{id});assert.equal(complete.status,200);assert.equal((await complete.json()).xp,20);
 const old=await post('start',legacy,{settings});assert.equal(old.status,201);const pending=await old.json();
 assert.equal((await post('cancel',legacy,{id:pending.id})).status,200);
 const progress=await (await fetch(base+'/api/journey',{headers:{cookie}})).json();assert.equal(progress.xp,20);
});
test('origin allowlist rejects URLs with paths, wildcards or insecure production origins',()=>{
 for(const origin of ['https://example.com/path','https://*.example.com','http://example.com']){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-invalid-origin-'));
  try{assert.throws(()=>createApp({DATA_DIR:dir,NODE_ENV:'production',APP_ORIGIN:'https://example.com',HOST_CODE:'test',APP_ALLOWED_ORIGINS:origin}),/APP_ALLOWED_ORIGINS/);}
  finally{fs.rmSync(dir,{recursive:true,force:true});}
 }
});
