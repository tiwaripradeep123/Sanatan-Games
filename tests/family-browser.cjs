'use strict';
// Child profiles in a real browser: add a child, change player, finish something, move it, delete.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {chromium}=require('playwright'),axe=require('axe-core'),{createApp}=require('../server');
const shots=process.env.FAMILY_SHOTS;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-family-ui-')),{server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'test-host'});let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,token='a'.repeat(64);
  store.state.features.children={mode:'everyone'};store.state.profiles.parent={id:'parent',name:'Parent',createdAt:'2026-01-01',googleId:'g-parent',adultConfirmedAt:'2026-12-31'};store.state.googleAccounts['g-parent']='parent';store.state.tokens[createHash('sha256').update(token).digest('hex')]='parent';
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),errors=[];await context.addCookies([{name:'sg_session',value:token,url:base}]);
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy/.test(m.text()))errors.push(m.text());});
  const h1=text=>page.locator('main h1',{hasText:text}).waitFor();
  const check=async name=>{
   if(shots)await page.screenshot({path:path.join(shots,name+'.png'),fullPage:true});
   await page.evaluate(axe.source);
   for(const mode of ['','dark-site','high-contrast']){
    await page.evaluate(m=>{document.documentElement.classList.remove('dark-site','high-contrast');if(m)document.documentElement.classList.add(m);},mode);await page.waitForTimeout(250);/* button colours fade */
    const v=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(x=>x.id+': '+x.nodes.map(n=>n.target+' '+(n.any[0]?.message||'')).join(' | ')));assert.deepEqual(v,[],name+' '+mode);
    if(shots&&mode)await page.screenshot({path:path.join(shots,name+'-'+mode+'.png'),fullPage:true});
   }
   await page.evaluate(()=>document.documentElement.classList.remove('dark-site','high-contrast'));
   await page.setViewportSize({width:320,height:740});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,name+' overflows at 320px');
   assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('main button,main a.family-button,.header-face')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43.5).map(e=>e.outerHTML.slice(0,90))),[],name+' small targets');await page.setViewportSize({width:390,height:844});
  };
  const add=async(name,picture,level,pin)=>{
   await page.locator('[data-add]').click();await h1('Add a child');await page.locator('#nick').fill(name);await page.locator('input[value="'+picture+'"]').check();await page.locator('input[value="'+level+'"]').check();
   if(pin)await page.locator('#pin').fill(pin);assert.equal(await page.locator('[name=consent]').isChecked(),false,'the consent box starts empty');
  };
  const play=async(name,pin)=>{await page.goto(base+'/players?return=/play/today');await h1('Who is playing?');await page.locator('[data-who]',{hasText:name}).click();if(pin){await page.locator('#pin').fill(pin);await page.locator('.pin-form [type=submit]').click();}await page.waitForURL(u=>u.pathname==='/play/today');};
  const headerFace=()=>page.locator('#header-face:visible').innerText();

  await page.goto(base+'/family');await h1('Play as a family');await check('1-start');
  await add('Chiku','peacock','listens','2468');await page.locator('.child-form [type=submit]').click();await page.locator('.child-form .family-error:not(:empty)').waitFor();assert.equal(Object.values(store.state.profiles).filter(p=>p.child).length,0,'no child without consent');
  await page.locator('.child-form summary').click();await check('2-add');
  await page.locator('[name=consent]').check();await page.locator('.child-form [type=submit]').click();await h1('Your family');
  await add('Mithu','parrot','reads-well');await page.locator('[name=consent]').check();await page.locator('.child-form [type=submit]').click();await page.locator('.kid-card').nth(1).waitFor();await check('3-family');
  await page.goto(base+'/players');await h1('Who is playing?');assert.equal(await page.locator('[data-who]').count(),3);await check('4-who');

  // Chiku plays today's five. It is saved for Chiku, then moved to Mithu.
  await play('Chiku');assert.equal(await headerFace(),'Chiku');assert.equal(await page.locator('[data-nav=connect]').isVisible(),false);
  await page.evaluate(()=>localStorage.setItem('sg-sankalp','adult'));
  for(let i=0;i<5;i++){await page.locator('main [data-pick]:enabled').first().click();await page.locator('main [data-next]').click();}
  await page.locator('.saved-for').waitFor();assert.match(await page.locator('.saved-for strong').innerText(),/Saved for Chiku/);await page.locator('.saved-for').scrollIntoViewIfNeeded();await check('5-saved');
  assert.ok(await page.evaluate(()=>Object.keys(localStorage).some(k=>/^sg-today:[0-9a-f-]{36}$/.test(k))&&!localStorage.getItem('sg-today')),'the streak is kept under the child');
  await page.goto(base+'/sankalp');await page.locator('main h1').first().waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('sg-sankalp')),'adult','a child does not touch the grown-up’s sankalp');

  // The path: the same shloka with pictures for Chiku and meanings for Mithu.
  await page.goto(base+'/players');await page.locator('[data-who]',{hasText:'Chiku'}).click();await page.waitForURL('**/learn/path');await h1('Chiku’s path');
  await page.locator('[data-shloka="vakratunda"]').click();await check('8-path');
  for(const [i,pick] of ['modak-big','sun','road-clear','plate-full'].entries()){
   await page.locator('.path-go button').click();await page.locator('.step-pictures').waitFor();if(!i)await check('9-listens');
   await page.locator('[data-answer="'+pick+'"]').click();await page.locator('.step-answers button',{hasText:'Next'}).click();await h1('Shabash, Chiku!');await page.locator('.saved-for').waitFor();if(i===1)await check('10-kept');if(i===3){assert.match(await page.locator('.kept').innerText(),/15 XP/);await check('11-all');}
   await page.locator('[data-path]').click();await h1('Chiku’s path');
  }
  assert.equal(await page.locator('.path-steps [aria-label$="done"]').count(),4);await check('12-path-done');
  await page.goto(base+'/players');await page.locator('[data-who]',{hasText:'Mithu'}).click();await h1('Mithu’s path');await page.locator('.path-go button').click();await h1('What does this line mean?');await check('13-reads-well');
  Object.values(store.state.profiles).find(p=>p.name==='Mithu').child.level='reads-a-little';await page.reload();await page.locator('.path-go button').click();await h1('Which word is missing?');await check('14-reads-a-little');

  // Grown-up pages are closed to a child, and the way back needs the PIN.
  await page.goto(base+'/account');await page.waitForURL('**/players*');
  await page.locator('[data-who="me"]').click();await check('6-pin');await page.locator('#pin').fill('1111');await page.locator('.pin-form [type=submit]').click();await page.locator('.pin-form .family-error:not(:empty)').waitFor();
  await play('Me','2468');assert.equal(await headerFace(),'Me');
  await page.goto(base+'/learn/shlokas/vakratunda');await page.locator('.ask-tonight').waitFor();await check('15-deeper');

  // Home shows the same faces. One tap changes the player, and a child needs the PIN page to go back.
  await page.goto(base+'/');await page.locator('#home-who button').nth(2).waitFor();assert.equal(await page.locator('#home-who [aria-pressed=true]').getAttribute('aria-label'),'Me');
  if(shots)await page.screenshot({path:path.join(shots,'18-home.png')});for(const width of [320,390]){await page.setViewportSize({width,height:740});assert.equal(await page.evaluate(()=>{const r=document.getElementById('home-who').getBoundingClientRect();return [...document.querySelectorAll('.hs-pin,.hs-cta')].some(e=>{const b=e.getBoundingClientRect();return b.top<r.bottom&&b.bottom>r.top&&b.left<r.right&&b.right>r.left;});}),false,'faces cover something at '+width);if(shots)await page.screenshot({path:path.join(shots,'18-home-'+width+'.png')});}await page.setViewportSize({width:390,height:844});
  await page.locator('#home-who [aria-label="Mithu"]').click();await h1('Mithu’s path');await page.goto(base+'/');await page.locator('#home-who [aria-label="Me"]').click();await h1('Who is playing?');await play('Me','2468');

  // A break of half an hour asks again. A room link never does.
  await page.evaluate(()=>localStorage.setItem('sg-last-seen','1'));
  await page.addInitScript(()=>{if(sessionStorage.getItem('old')){sessionStorage.removeItem('old');localStorage.setItem('sg-last-seen','1');}});
  await page.evaluate(()=>sessionStorage.setItem('old','1'));await page.goto(base+'/learn');await page.waitForURL('**/players?return=%2Flearn');
  await page.evaluate(()=>sessionStorage.setItem('old','1'));await page.goto(base+'/play/bhakti-tambola?join=ABCD');await page.locator('#header-face:visible').waitFor();assert.match(page.url(),/bhakti-tambola/);

  await page.goto(base+'/family');await h1('Your family');await page.locator('[data-edit]').first().click();await page.locator('[data-remove]').click();await check('7-delete');await page.locator('[data-yes]').click();await h1('Your family');assert.equal(await page.locator('.kid-card').count(),1);
  // A second grown-up opens the invite on another phone: first signed out, then with their own account.
  await page.locator('[data-send]').click();const link=await page.locator('#invite-link').inputValue();assert.match(link,/\/family#invite=[\w-]{32}$/);await check('16-invite');
  store.state.profiles.parent.googleName='Asha';const other=await browser.newContext({viewport:{width:390,height:844}}),phone=await other.newPage();phone.on('pageerror',e=>errors.push(e.message));
  await phone.goto(link);await phone.locator('main h1',{hasText:'Asha invites you'}).waitFor();assert.ok(!phone.url().includes('invite'));assert.equal(await phone.locator('main a.family-button').getAttribute('href'),'/auth/google?return=/family');
  store.state.profiles.second={id:'second',name:'Second',createdAt:'2026-01-01',googleId:'g-second',adultConfirmedAt:'2026-12-31'};store.state.googleAccounts['g-second']='second';store.state.tokens[createHash('sha256').update('b'.repeat(64)).digest('hex')]='second';await other.addCookies([{name:'sg_session',value:'b'.repeat(64),url:base}]);
  await phone.reload();await phone.locator('#pin').fill('1357');await phone.locator('[name=consent]').check();if(shots)await phone.screenshot({path:path.join(shots,'17-join.png'),fullPage:true});await phone.locator('.child-form [type=submit]').click();await phone.locator('.kid-card h2',{hasText:'Mithu'}).waitFor();assert.match(await phone.locator('.grown-row').innerText(),/Asha/);
  await phone.locator('[data-edit]').click();assert.equal(await phone.locator('[data-remove]').count(),0);await other.close();

  await page.goto(base+'/privacy');await page.locator('h2',{hasText:'Child profiles'}).waitFor();
  assert.deepEqual(errors,[]);console.log('Family browser checks passed');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
