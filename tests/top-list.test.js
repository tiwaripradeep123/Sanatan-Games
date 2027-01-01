'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createApp}=require('../server');
const read=f=>fs.readFileSync(path.join(__dirname,'../public',f),'utf8');
test('phones hide rows after ten but never your own, and a button opens the rest',()=>{
 const css=read('style.css'),rule='.top-list:not(.show-all)>li:nth-child(n+11):not(.mine){display:none}';
 assert.ok(css.includes('@media(max-width:700px){'+rule));
 assert.match(read('bhagwan.html'),/<ol[^>]*class="top-list[^>]*id="bg-leaderboard"|<ol[^>]*id="bg-leaderboard"[^>]*class="top-list/);
 assert.match(read('bhagwan.html'),/top-list-more[^>]*id="bg-all"/);assert.match(read('app.js'),/'all-players'/);
});
test('the Tambola host list marks the host who plays along, and only that row',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-top-'));const {server}=createApp({DATA_DIR:dir,HOST_CODE:'secret',NODE_ENV:'test'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port+'/api';
 const person=async()=>{const cookie=(await fetch(base+'/me')).headers.get('set-cookie').split(';')[0];return async(p,b)=>(await fetch(base+p,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(b)})).json();};
 const host=await person(),guest=await person(),r=await host('/rooms',{hostCode:'secret'}),join='/rooms/'+r.code+'/join';
 assert.equal((await guest(join,{name:'Guest'})).hostPlayers,undefined);
 const seen=await host(join,{name:'Host'});assert.deepEqual(seen.hostPlayers.map(p=>[p.name,p.mine]),[['Guest',false],['Host',true]]);
});
