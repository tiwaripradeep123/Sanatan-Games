'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {calendar,FESTIVALS}=require('../lib/festivals'),{describe}=require('../lib/pages');
const code=fs.readFileSync(path.join(__dirname,'../public/newyear.js'),'utf8');
function home(day){const window={SanatanDay:{today:()=>day}};vm.runInNewContext(code,{window,document:{addEventListener(){},documentElement:{classList:{contains:()=>false}}},matchMedia:()=>({matches:false}),location:{pathname:'/'}});return window.SanatanNewYear;}
test('the Home tile follows the visitor’s own date',()=>{
 assert.equal(home('2026-12-30').hero(),'');
 assert.match(home('2026-12-31').hero(),/New Year’s Eve/);assert.doesNotMatch(home('2026-12-31').hero(),/Happy New Year!/);
 const day=home('2027-01-01').hero();assert.match(day,/Happy New Year!/);assert.match(day,/data-ny-pop/);assert.match(day,/href="\/new-year"/);assert.match(day,/href="\/play\/today"/);
 assert.equal(home('2027-01-02').hero(),'');assert.equal(home('2027-01-07').cardsOpen(),true);assert.equal(home('2027-01-08').cardsOpen(),false);
});
test('New Year shows in the calendar page but not in the Hindu festival download',()=>{
 assert.deepEqual(FESTIVALS.slice(0,2).map(f=>f.date),['2026-12-31','2027-01-01']);assert.doesNotMatch(calendar(),/New Year/);
});
test('shared card links have their own preview picture',()=>{
 assert.match(describe('<title>x</title>','/new-year'),/og:image" content="https:\/\/sanatan\.games\/new-year-wish\.png"/);assert.match(describe('<title>x</title>','/play'),/\/share\.png"/);
 assert.ok(fs.existsSync(path.join(__dirname,'../public/new-year-wish.png')));
});
test('sharing sends the picture alone, so apps post the card and not a link preview',()=>{
 assert.match(code,/navigator\.share\(\{files:\[file\]\}\)/);assert.doesNotMatch(code,/Make your own card/);
});
test('there are ten cards and every painted one has its pictures',()=>{
 const ids=[...code.matchAll(/^  \{id:'([a-z]+)'/gm)].map(m=>m[1]),painted=[...code.matchAll(/^  \{id:'([a-z]+)'[^\n]*picture:true/gm)].map(m=>m[1]);
 assert.equal(new Set(ids).size,10);assert.equal(painted.length,8);
 for(const id of painted)for(const end of ['','-small'])assert.ok(fs.existsSync(path.join(__dirname,'../public/cards',id+end+'.webp')),id+end);
});
