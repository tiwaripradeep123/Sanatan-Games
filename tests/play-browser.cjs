'use strict';
// The One screen Play page in a real browser: first visit, one-tap start, rooms, a shared phone and accessibility.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {chromium}=require('playwright'),axe=require('axe-core'),{createApp}=require('../server');
const shots=process.env.PLAY_SHOTS;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-play-ui-')),{server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'test-host'});let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,state=store.state,errors=[];state.features['one-play']={mode:'everyone'};state.features.children={mode:'everyone'};
  browser=await chromium.launch({headless:true});
  const visitor=async token=>{const c=await browser.newContext({viewport:{width:390,height:844}}),p=await c.newPage();c.setDefaultTimeout(8000);if(token)await c.addCookies([{name:'sg_session',value:token,url:base}]);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Content Security Policy/.test(m.text()))errors.push(m.text());});return p;};
  const open=async(p,url='/play')=>{await p.goto(base+url);await p.locator('.pg-start').waitFor();},rooms=()=>Object.values(state.mokshaRooms);
  const check=async(page,name)=>{
   await page.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0);});if(shots)await page.screenshot({path:path.join(shots,name+'.png')});await page.evaluate(axe.source);
   for(const mode of ['','dark-site','high-contrast']){
    await page.evaluate(m=>{document.documentElement.classList.remove('dark-site','high-contrast');if(m)document.documentElement.classList.add(m);},mode);await page.waitForTimeout(250);
    const v=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(x=>x.id+': '+x.nodes.map(n=>n.target+' '+(n.any[0]?.message||'')).join(' | ')));assert.deepEqual(v,[],name+' '+mode);
    if(shots&&mode)await page.screenshot({path:path.join(shots,name+'-'+mode+'.png')});
   }
   await page.evaluate(()=>document.documentElement.classList.remove('dark-site','high-contrast'));
   for(const [width,size] of [[320,''],[390,'extra'],[1280,'']]){await page.setViewportSize({width,height:width===320?640:844});await page.evaluate(s=>{document.documentElement.dataset.textSize=s;},size);await page.waitForTimeout(60);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,name+' overflows at '+width+size);if(width<700)assert.equal(await page.evaluate(()=>{const b=document.querySelector('.pg-start').getBoundingClientRect(),n=document.querySelector('.site-nav').getBoundingClientRect();return b.bottom<=n.top+1;}),true,name+' start is in reach at '+width+size);
    if(shots)await page.screenshot({path:path.join(shots,name+'-'+width+size+'.png')});}
   await page.evaluate(()=>{document.documentElement.dataset.textSize='standard';});await page.setViewportSize({width:390,height:844});
  };

  // A guest: the first visit, two players on one phone, and the same again in one tap.
  const guest=await visitor();await open(guest);assert.match(await guest.locator('.pg-start').innerText(),/Start the game/);await check(guest,'1-first');
  await guest.locator('.pg-t-lotus').click();await guest.locator('[data-person=add]').click();await guest.locator('dialog input[name=name]').fill('<i>Dadi</i>');if(shots)await guest.screenshot({path:path.join(shots,'1-add.png')});await guest.locator('dialog .primary').click();
  assert.equal(await guest.locator('[data-person="1"] span').innerText(),'<i>Dadi</i>');await guest.locator('.pg-start').click();await guest.locator('#mp-board').waitFor();
  assert.deepEqual([rooms()[0].mode,rooms()[0].size,rooms()[0].players.length],['local',28,2]);
  await open(guest);assert.match(await guest.locator('.pg-start').innerText(),/Play again[\s\S]*Same as last time/);assert.equal(await guest.locator('input[value=lotus]').isChecked(),true);assert.match(await guest.locator('.pg-open').innerText(),/Lotus Pond is not finished/);
  await guest.locator('.pg-start').click();await guest.locator('#mp-board').waitFor();assert.equal(rooms().length,2);assert.equal(rooms()[1].players.some(p=>p.name==='<i>Dadi</i>'),true);
  // Two unfinished games are the most, so the page asks which one to end.
  await open(guest);await guest.locator('.pg-start').click();await guest.locator('dialog[open] .pg-pick').waitFor();if(shots)await guest.screenshot({path:path.join(shots,'1-two.png')});await guest.locator('dialog .primary').click();await guest.locator('#mp-board').waitFor();assert.deepEqual([rooms().length,rooms().filter(r=>r.status==='ended').length],[3,1]);
  // The keyboard moves between games, and Tambola needs more than one phone.
  await open(guest);await guest.locator('input[value=lotus]').focus();await guest.keyboard.press('ArrowRight');assert.equal(await guest.locator('input[value=guess]').isChecked(),true);assert.match(await guest.locator('.pg-start').innerText(),/Today’s five/);
  await guest.locator('.pg-t-tambola').click();assert.equal(await guest.locator('input[value=phone]').isDisabled(),true);assert.equal(await guest.locator('.pg-start').isDisabled(),true);await check(guest,'2-tambola');
  await guest.goto(base+'/play#code');await guest.waitForFunction(()=>document.activeElement?.id==='code');
  await guest.goto(base+'/');await guest.locator('.hs-moksha').click();await guest.waitForURL('**/play?game=moksha');

  // A grown-up who can host, with two children.
  const token='a'.repeat(64),key=createHash('sha256').update(token).digest('hex'),kid=(id,name,picture)=>{state.profiles[id]={id,name,createdAt:'2026-01-01',child:{picture,level:'reads-well',adults:['parent'],playedAt:Date.now()}};};
  state.profiles.parent={id:'parent',name:'Parent',googleName:'Pradeep Test',createdAt:'2026-01-01',googleId:'g-parent',adultConfirmedAt:'2026-12-31'};state.googleAccounts['g-parent']='parent';state.tokens[key]='parent';
  const A='11111111-1111-4111-8111-111111111111',K='22222222-2222-4222-8222-222222222222';kid(A,'Asha','parrot');kid(K,'Kavi','peacock');
  const host=await visitor(token);await open(host,'/play?game=lotus');for(const id of [A,K]){await host.locator('[data-person=add]').click();await host.locator('[data-add="'+id+'"]').click();}
  await host.locator('.pg-start').click();await host.locator('#mp-board').waitFor();assert.deepEqual(rooms().at(-1)&&rooms().find(r=>r.host==='parent').players.map(p=>p.name),['Pradeep','Asha','Kavi']);
  rooms().find(r=>r.host==='parent').status='ended';await open(host);await check(host,'3-back');assert.ok(!(await host.evaluate(()=>localStorage.getItem('sg-play'))).includes('Asha'),'children are kept by id');
  await host.locator('.pg-t-guess').click();await host.locator('.pg-way',{hasText:'Family on a call'}).click();await host.locator('[data-options]').click();await host.locator('dialog [name=rounds]').selectOption('15');await host.locator('dialog .primary').click();assert.match(await host.locator('.pg-facts').innerText(),/15/);await check(host,'4-call');
  await host.locator('.pg-start').click();await host.locator('#bg-invite').waitFor();const quiz=Object.values(state.bhagwanRooms)[0];assert.equal(quiz.deck.length,15);
  // One hosted room at a time: the page says so and offers to end it.
  state.adminSessions[key]=Date.now()+600000;/* without Google sign-in, this is how a test may open a Tambola room */await open(host,'/play?game=tambola');assert.match(await host.locator('.pg-open').innerText(),/Guess the Bhagwan room/);await host.locator('.pg-start').click();await host.locator('#hosting-conflict .primary').click();await host.locator('.compact-host').waitFor();
  assert.equal(Object.values(state.rooms)[0].title,'Bhakti Tambola');assert.equal(await host.evaluate(()=>document.body.classList.contains('play-one')),false);

  // Asha picks up the phone: her own page, without rooms to host.
  state.tokens[key]=A;state.grownUps[key]='parent';await host.goto(base+'/play');await host.locator('.pg-start').waitFor();await host.reload();await host.locator('.pg-start').waitFor();
  assert.equal(await host.locator('input[value=moksha]').isChecked(),true);assert.equal(await host.locator('.pg-way').count(),0);assert.equal(await host.locator('input[value=tambola]').isDisabled(),true);assert.equal(await host.locator('[data-person="0"] span').innerText(),'Asha');
  await host.locator('.pg-start').click();await host.locator('#mp-board').waitFor();await open(host);assert.match(await host.locator('.pg-start').innerText(),/Play again, Asha/);await check(host,'5-child');
  assert.equal(JSON.parse(await host.evaluate(()=>localStorage.getItem('sg-play'))).game,'tambola','the grown-up’s setup is untouched');
  assert.deepEqual(errors,[]);console.log('PASS one screen Play page');
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
