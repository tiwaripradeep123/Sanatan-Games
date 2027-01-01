'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),code=read('public/home-scene.js');
const NEW=['2027-01-07T20:24:00Z', '2027-04-06T23:51:00Z', '2027-07-04T03:01:00Z', '2027-09-30T02:35:00Z'],FULL=['2027-01-22T12:17:00Z', '2027-04-20T22:27:00Z', '2027-07-18T15:44:00Z', '2027-10-15T13:46:00Z'];
function load(){const window={SanatanDay:{today:()=>'2027-01-02'}};vm.runInNewContext(code,{window,document:{addEventListener(){}},location:{search:''},URLSearchParams,Date,Math});return window.SanatanHome;}
test('the sky follows the hour where the visitor is',()=>{
 const {phase}=load();assert.deepEqual([4,5,10,11,16,17,20,21,0].map(phase),['night','morning','morning','day','day','evening','evening','night','night']);
});
test('the moon matches known new and full moons of 2027',()=>{
 const {elongation}=load(),off=(iso,want)=>Math.abs(((elongation(Date.parse(iso))-want+540)%360)-180);
 // Times from the PyEphem astronomy library: new moons, then full moons.
 for(const t of NEW)assert.ok(off(t,0)<.5,t);for(const t of FULL)assert.ok(off(t,180)<.5,t);
});
test('each day has a name a family can read',()=>{
 const {moonLine}=load();assert.equal(moonLine(15),'Purnima, the full moon');assert.match(moonLine(30),/^Amavasya/);assert.equal(moonLine(25),'Dashami, and the moon is getting smaller');assert.equal(moonLine(7),'Saptami, and the moon is growing');
});
test('the new Home keeps every link the current Home has',()=>{
 const app=read('public/app.js'),from=app.indexOf('function landingView()'),live=app.slice(from,app.indexOf('const codeForm',from)),page=load().html();
 const links=[...live.matchAll(/(?:href="|(?:gameRow|learnRow)\(')(\/[a-z0-9/-]*)/g)].map(m=>m[1]);assert.ok(links.length>10);
 for(const l of links)if(l!=='/new-year')assert.ok(page.includes('"'+l+'"'),l);
});
test('the page obeys the site rule against inline styles',()=>{assert.doesNotMatch(load().html(),/\sstyle=/);});
test('the new Home is on for everyone until the owner switches it off',async t=>{
 const os=require('node:os'),{createApp}=require('../server'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-home-')),{server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'h'});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const home=async()=>(await fetch('http://127.0.0.1:'+server.address().port+'/')).text();
 assert.doesNotMatch(await home(),/data-home/);
 for(const mode of ['off','admins']){store.state.features['new-home']={mode};assert.match(await home(),/^<!doctype html><html data-home="earlier" /,mode);}
 store.state.features['new-home']={mode:'everyone'};assert.doesNotMatch(await home(),/data-home/);
});
