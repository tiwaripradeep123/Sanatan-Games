'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../public',f),'utf8');
test('signed-in greeting lives next to Home and stays private on projector',()=>{
 const {renderShell}=require('../lib/site-shell');const html=renderShell(read('index.html')),app=read('app.js');
 assert.match(html, /id="home"[^>]*>Home<\/button><span id="header-greeting"/);
 const element=()=>({hidden:false,textContent:'',title:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;},classList:{active:false,toggle(k,v){this.active=v;},contains(){return this.active;}}});
 const g=element(),home=element(),net=element();
 const context=vm.createContext({document:{querySelector:()=>g},home,net,profile:{signedIn:true,displayName:'Swati Tiwari'},projector:false,room:null,location:{pathname:'/'}});
 const functions=app.split('\n').filter(l=>l.startsWith('function connection(')||l.startsWith('function updateHeader(')).join('\n');
 vm.runInContext(functions,context);vm.runInContext("connection('Online',true);updateHeader()",context);
 assert.equal(g.textContent,'Hari Om, Swati Tiwari 🙏');assert.equal(g.hidden,false);assert.equal(net.hidden,true);assert.equal(home.attrs['aria-current'],'page');
 vm.runInContext("room={};connection('Live connection',true);updateHeader()",context);assert.equal(net.hidden,false);
 vm.runInContext("projector=true;updateHeader()",context);assert.equal(g.hidden,true);
 vm.runInContext("projector=false;room=null;profile={signedIn:false};connection('Offline');updateHeader()",context);assert.equal(g.hidden,true);assert.equal(net.hidden,false);
 assert.match(renderShell(read('practice.html')), /id="header-greeting"/);
 new vm.Script(read('practice.js'));new vm.Script(app);
});
