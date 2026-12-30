'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright'),axe=require('axe-core'),{createApp}=require('../server');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-a11y-'));const {server}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'test-host'});
 let browser;
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});const violations=[];
 for(const viewport of [{width:1280,height:900},{width:390,height:844},{width:320,height:740}]){
  const page=await browser.newPage({viewport,bypassCSP:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const route of ['/','/play','/play/moksha-patam','/learn','/learn/shlokas','/learn/kids','/learn/coloring','/practice','/practice/box-breathing','/practice/alternate-nostril','/connect','/community/ideas','/account','/journey']){
   console.log('Checking '+viewport.width+'px '+route);await page.goto(base+route);try{await page.locator('main h1:visible').first().waitFor({timeout:10000});}catch(e){throw Error(route+' at '+viewport.width+'px: '+e.message+'; browser errors: '+errors.join('; ')+'; main: '+(await page.locator('main').innerText()).slice(0,200));}
   await page.waitForFunction(()=>!Array.from(document.querySelectorAll('main[aria-busy=true],main [aria-busy=true]')).some(e=>e.getClientRects().length>0),{},{timeout:10000}).catch(e=>{throw Error(route+' at '+viewport.width+'px: visible content did not finish loading; browser errors: '+errors.join('; '));});
   assert.equal(await page.locator('.site-nav a').count(),5,route);
   for(const a of await page.locator('.site-nav a').all()){assert.ok(await a.isVisible(),route);assert.ok(await a.locator('span').isVisible(),route);}
   assert.ok(await page.locator('.brand-icon img').isVisible(),route);
   assert.equal(await page.locator('.brand-icon img').evaluate(img=>img.complete&&img.naturalWidth>0&&getComputedStyle(img).objectFit==='contain'&&getComputedStyle(img).transform==='none'),true,route);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false,route+' overflows viewport '+viewport.width);
   if(viewport.width!==320){
    await page.evaluate(axe.source);const a=await page.evaluate(async()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));for(const v of a.violations)violations.push({route,width:viewport.width,id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target),description:v.description});
   }
  }
  await page.goto(base+'/learn/shlokas');await page.locator('main h1').waitFor();await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('skip-link')),true);await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'learning-main');
  await page.locator('.profile-menu summary').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.profile-menu').getAttribute('open'),'');await page.keyboard.press('Escape');assert.equal(await page.locator('.profile-menu').getAttribute('open'),null);
  await page.locator('[data-open="karadarshanam"]').click();await page.waitForFunction(()=>document.activeElement.tagName==='H1');await page.locator('[data-action="back"]').click();assert.equal(await page.evaluate(()=>document.activeElement.dataset.open),'karadarshanam');
  await page.goto(base+'/account');await page.locator('#accessibility-form').waitFor();await page.locator('#accessibility-form select').selectOption('extra');await page.locator('#accessibility-form input[name=contrast]').check();await page.locator('#accessibility-form button[type=submit]').click();await page.goto(base+'/practice');assert.equal(await page.locator('html').getAttribute('data-text-size'),'extra');assert.ok(await page.locator('html').evaluate(el=>el.classList.contains('high-contrast')));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'large text overflows');
  await page.goto(base+'/play/moksha-patam');await page.locator('#mp-create-button').waitFor();await page.locator('#mp-theme').selectOption('serene');await page.locator('#mp-speed').selectOption('none');await page.locator('#mp-create select[name=size]').selectOption('100');await page.locator('#mp-create-button').click();await page.locator('#mp-board').waitFor();assert.equal(await page.locator('#mp-board .mp-cell').count(),100);assert.equal(await page.locator('#mp-board-wrap').getAttribute('data-theme'),'serene');await page.locator('#mp-roll').click();await page.waitForFunction(()=>document.querySelector('#mp-dice-value').textContent.startsWith('Rolled '));await page.waitForFunction(()=>document.querySelector('#mp-status').textContent.includes('rolled '));assert.equal(await page.locator('#mp-board .mp-token-text').count(),2);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,'game board overflows');await page.reload();await page.locator('#mp-board').waitFor();assert.equal(await page.locator('#mp-board .mp-cell').count(),100);assert.equal(await page.locator('#mp-board-wrap').getAttribute('data-theme'),'serene');if(viewport.width!==320){await page.evaluate(axe.source);const a=await page.evaluate(async()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));for(const v of a.violations)violations.push({route:'moksha active',width:viewport.width,id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target),description:v.description});}console.log('PASS Moksha 100-square responsive board, local preferences, dice and reload at '+viewport.width+'px');
  assert.deepEqual(errors,[],'Browser errors at width '+viewport.width);await page.close();console.log('PASS responsive branding, navigation, keyboard and preferences at '+viewport.width+'px');
 }
 // All detected WCAG findings gate the release.
 console.log('AXE WCAG findings: '+JSON.stringify(violations));
 assert.deepEqual(violations,[],'Automated WCAG findings');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
