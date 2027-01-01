'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {describe}=require('../lib/pages');
const code=fs.readFileSync(path.join(__dirname,'../public/sankalp.js'),'utf8');
function home(day,saved){const window={SanatanDay:{today:()=>day}};vm.runInNewContext(code,{window,document:{},localStorage:{getItem:()=>saved??null},location:{pathname:'/'}});return window.SanatanSankalp.tile();}
test('the Home tile shows from New Year’s Eve to January 14 on the visitor’s own date',()=>{
 assert.equal(home('2026-12-30'),'');assert.equal(home('2027-01-15'),'');
 for(const day of ['2026-12-31','2027-01-01','2027-01-14']){const html=home(day);assert.equal((html.match(/data-sk-chip/g)||[]).length,8,day);assert.match(html,/data-sk-chip="move" aria-pressed="false">Get fit.*href="\/sankalp">More ideas/);}
});
test('the tile shows a saved plant and ignores damaged data',()=>{
 assert.match(home('2027-01-02',JSON.stringify({id:'call',flowers:9})),/9 flowers.*See my plant/);
 assert.match(home('2027-01-02',JSON.stringify({items:[{id:'read'},{id:'own',text:'<b>x'}],flowers:3})),/3 flowers/);assert.match(home('2027-01-02',JSON.stringify({id:'diya',flowers:2})),/2 flowers/,'a choice since replaced keeps its plant');
 for(const bad of ['{"items":{}}','{"items":[null,{"id":"toString"}]}','{','null','[]','{"id":"toString"}','{"id":"own","own":" "}'])assert.match(home('2027-01-02',bad),/Your 2027 resolutions/,bad);
 const odd=home('2027-01-02','{"id":"call","flowers":"<img>"}');assert.match(odd,/Your first flower/);assert.doesNotMatch(odd,/<img/);
 assert.doesNotMatch(home('2027-01-02','{"id":"call","flowers":900000000}'),/NaN/);
});
test('the promise never leaves the browser and only the picture is shared',()=>{
 assert.doesNotMatch(code,/fetch\(|sendBeacon|XMLHttpRequest/);assert.match(code,/navigator\.share\(\{files:\[file\]\}\)/);
});
test('shared links have their own preview picture',()=>{
 assert.match(describe('<title>x</title>','/sankalp'),/og:image" content="https:\/\/sanatan\.games\/sankalp-wish\.png"/);assert.ok(fs.existsSync(path.join(__dirname,'../public/sankalp-wish.png')));
});
