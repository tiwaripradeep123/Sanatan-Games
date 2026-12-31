'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createLearning,validate}=require('../lib/learning'),{view}=require('../lib/shlokas'),seeds=require('../lib/learning-seeds'),{createApp}=require('../server');
const seed=seeds.find(s=>s.id==='vakratunda');
function temp(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-shloka-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('a shloka is offered in every script with a meaning for each line, and Nepali changes the meaning',()=>{
 const {scripts}=view(seed),by=id=>scripts.find(s=>s.id===id);
 assert.deepEqual(scripts.map(s=>s.id),['en','hi','ne','gu','te','ta']);
 for(const s of scripts){assert.equal(s.lines.length,4,s.id);assert.equal(s.meaning.lines.length,4,s.id);assert.ok(s.meaning.text,s.id);}
 assert.equal(by('hi').lines.join(' ').replace(/\s/g,''),seed.verse.replace(/\s/g,''));
 assert.deepEqual(by('ne').lines,by('hi').lines);assert.equal(by('ne').meaning.lang,'ne');assert.notEqual(by('ne').meaning.text,by('hi').meaning.text);
});
test('a shloka with only a verse and English letters works, and unpaired text is kept whole',()=>{
 const plain=view(seeds.find(s=>s.id==='karadarshanam'));assert.deepEqual(plain.scripts.map(s=>[s.id,s.lines.length]),[['en',4],['hi',4]]);
 const odd=view({verse:'क । ख ।\nग ॥',transliteration:'ka'});assert.deepEqual(odd.scripts.map(s=>s.lines),[['ka'],['क । ख ।\nग ॥']]);
 assert.equal(view({verse:'',body:'A story'}),null);
});
test('uneven lines are explained when a lesson is saved',()=>{
 const {id,...raw}=seed;assert.deepEqual(validate(raw).shloka,seed.shloka);
 assert.throws(()=>validate({...raw,shloka:{gu:'one\ntwo'}}),/Gujarati script has 2 lines but the verse has 4 parts/);
 assert.throws(()=>validate({...raw,shloka:{neLines:seed.shloka.neLines}}),/whole Nepali meaning/);
 assert.throws(()=>validate({...raw,verse:'',shloka:{gu:'one'}}),/verse first/);
 assert.equal(validate({...raw,shloka:{gu:' '}}).shloka,undefined);
});
test('existing sites receive the new text once, without a new lesson version or replacing edits',t=>{
 const {id,shloka,...old}=seed,record=l=>({id,version:1,draft:{...l},published:{...l,version:1},updatedAt:1});
 const state={learningInitialized:true,learningContent:{vakratunda:record(old)}};let c=createLearning({state,save(){}},temp(t));
 assert.equal(c.detail('vakratunda').version,1);assert.equal(c.detail('vakratunda').shloka.scripts.length,6);
 delete state.learningContent.vakratunda.published.shloka;c=createLearning({state,save(){}},temp(t));assert.equal(c.detail('vakratunda').shloka.scripts.length,2);
 const edited={learningInitialized:true,learningContent:{vakratunda:record({...old,verse:'ॐ ॥'})}};createLearning({state:edited,save(){}},temp(t));assert.equal(edited.learningContent.vakratunda.published.shloka,undefined);
});
test('the old line-by-line address opens the lesson and unknown shlokas lead to the list',async t=>{
 const {server}=createApp({DATA_DIR:temp(t),NODE_ENV:'test',HOST_CODE:'test-host'});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close();});
 const get=p=>fetch('http://127.0.0.1:'+server.address().port+p,{redirect:'manual'});
 const page=await get('/learn/shlokas/vakratunda');assert.equal(page.status,200);assert.match(await page.text(),/learning\.js/);
 for(const id of ['missing','family-gratitude']){const r=await get('/learn/shlokas/'+id);assert.equal(r.status,303);assert.equal(r.headers.get('location'),'/learn/shlokas');}
});
