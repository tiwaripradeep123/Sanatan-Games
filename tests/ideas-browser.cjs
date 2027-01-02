'use strict';
// The admin ideas board in a real browser, with a small stand-in for the database.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {chromium}=require('playwright'),axe=require('axe-core'),{createApp}=require('../server');
const shots=process.env.IDEAS_SHOTS,OWNER='11111111-1111-4111-8111-111111111111:1';
const idea=(id,horizon,title,more={})=>({id,title,area:'Play',horizon,rank:id,impact:'high',effort:'small',problem:'A short problem.',proposal:'A short plan.',evidence:'What was seen.',care:'What to be careful about.',sources:[{title:'A source',url:'https://example.com/a'},{title:'Not a link',url:'javascript:alert(1)'}],status:'review',waiting:false,notes:[],...more});
const board=process.env.IDEAS_BOARD?JSON.parse(fs.readFileSync(process.env.IDEAS_BOARD,'utf8')):{settings:{everyDays:7,perRound:5,focus:'',askedAt:null,lastRoundAt:'2027-01-02T07:00:00Z',lastCheckAt:'2027-01-02T07:00:00Z',nextAt:'2027-01-09T07:00:00Z'},ideas:[idea(1,'now','First idea <b>'),idea(2,'next','Second idea'),idea(3,'later','Third idea')]};
(async()=>{
 const port=await new Promise(r=>{const x=require('node:net').createServer().listen(0,'127.0.0.1',()=>{const n=x.address().port;x.close(()=>r(n));});}),base='http://127.0.0.1:'+port;
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sg-ideas-ui-')),{server,store}=createApp({DATA_DIR:dir,NODE_ENV:'test',HOST_CODE:'h',APP_ORIGIN:'https://example.test',APP_ALLOWED_ORIGINS:base,GOOGLE_SIGNIN_ENABLED:'true',SUPABASE_AUTH_URL:'https://example.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_x',GOOGLE_ADMIN_OWNER_IDENTITY:OWNER}),real=globalThis.fetch;let browser;
 globalThis.fetch=(url,o)=>{if(!String(url).startsWith('https://example.supabase.co/'))return real(url,o);const c=JSON.parse(o.body).p_change;
  if(c?.action==='decide'){const i=board.ideas.find(x=>x.id===c.id);Object.assign(i,{status:c.status,waiting:true});i.notes.push({author:'owner',choice:c.status,body:c.note,at:new Date().toISOString()});}
  if(c?.action==='settings')Object.assign(board.settings,{everyDays:c.everyDays,perRound:c.perRound,focus:c.focus});if(c?.action==='ask')board.settings.askedAt=new Date().toISOString();
  if(c?.action==='add')board.ideas.push(idea(99,'now',c.title,{status:'explore',waiting:true,problem:c.note}));return Promise.resolve(Response.json(board));};
 try{
  await new Promise(r=>server.listen(port,'127.0.0.1',r));const token='a'.repeat(64),key=createHash('sha256').update(token).digest('hex');
  browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:shots?2:1}),page=await context.newPage(),errors=[];page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy/.test(m.text()))errors.push(m.text());});
  const check=async name=>{
   if(shots)await page.screenshot({path:path.join(shots,name+'.png')});await page.evaluate(axe.source);
   for(const mode of ['','dark-site','high-contrast']){await page.evaluate(m=>{document.documentElement.classList.remove('dark-site','high-contrast');if(m)document.documentElement.classList.add(m);},mode);await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(x=>x.id+': '+x.nodes.map(n=>n.target+' '+(n.any[0]?.message||'')).join(' | '))),[],name+' '+mode);}
   await page.evaluate(()=>document.documentElement.classList.remove('dark-site','high-contrast'));
   await page.setViewportSize({width:320,height:740});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,name+' overflows at 320px');await page.setViewportSize({width:390,height:844});
  };
  await page.goto(base+'/admin/ideas');await page.locator('a[href="/auth/google?return=/admin/ideas"]').waitFor();assert.equal(await page.locator('[data-idea]').count(),0,'a visitor sees no ideas');await check('0-visitor');
  Object.assign(store.state.profiles,{owner:{id:'owner',name:'Owner',googleId:OWNER.split(':')[0],adultConfirmedAt:'2026-12-31'}});store.state.tokens[key]='owner';store.state.googleAdminSessions[key]={identity:OWNER,expires:Date.now()+600000};
  await context.clearCookies();await context.addCookies([{name:'sg_session',value:token,url:base}]);await page.goto(base+'/admin');await page.locator('a[href="/admin/ideas"]').click();
  const first=page.locator('[data-idea]').first(),id=Number(await first.getAttribute('data-idea'));await first.waitFor();await check('1-list');
  await first.locator('summary').click();assert.equal(await first.locator('a[href^="javascript"]').count(),0);await check('2-open');
  if(shots)await first.screenshot({path:path.join(shots,'2-card.png')});
  await first.locator('[data-decide=question]').click();assert.match(await page.locator('#ideas-status').innerText(),/Write your question/);assert.equal(board.ideas.find(i=>i.id===id).status,'review');
  await first.locator('textarea').fill('How long would it take?');await page.locator('#rhythm summary').click();await page.locator('#rhythm select[name=everyDays]').selectOption('3');await page.locator('#rhythm-form [type=submit]').click();await page.locator('#ideas-status',{hasText:'Saved.'}).waitFor();
  assert.equal(board.settings.everyDays,3);assert.equal(await first.locator('textarea').inputValue(),'How long would it take?','saving the rhythm keeps a half-written note');if(shots)await page.locator('#rhythm').screenshot({path:path.join(shots,'3-rhythm.png')});
  await first.locator('[data-decide=question]').click();await page.locator('#ideas-status',{hasText:'Question sent'}).waitFor();assert.equal(board.ideas.find(i=>i.id===id).notes.at(-1).body,'How long would it take?');
  await page.locator('[data-view=claude]').click();await page.locator('[data-idea="'+id+'"] summary').click();await check('4-with-claude');
  await page.locator('[data-ask]').click();await page.locator('#ideas-status',{hasText:'Asked.'}).waitFor();
  await page.locator('#add-idea summary').click();await page.locator('#add-form [name=title]').fill('My own idea');await page.locator('#add-form [type=submit]').click();await page.locator('[data-idea]',{hasText:'My own idea'}).waitFor();
  assert.deepEqual(errors,[]);console.log('Ideas board browser checks passed.');
 }finally{globalThis.fetch=real;await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1);});
