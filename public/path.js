'use strict';
// A child's path. The server decides the level, so the same steps become pictures, missing words or meanings.
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),app=document.getElementById('path-app'),face=(p,n)=>window.SanatanFamily.face(p,n);
 let data=null,shloka=null;
 async function api(body){const r=await fetch('/api/path',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),d=await r.json();if(!r.ok)throw Error(d.error||'That did not work. Please try again.');return d;}
 function show(html){app.innerHTML=html;app.setAttribute('aria-busy','false');const h=app.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);}
 // The phone's own Hindi voice reads the words. Without one, the page says to read it together.
 const voice=()=>{if(!('speechSynthesis' in window))return null;const all=speechSynthesis.getVoices();return all.length?all.find(v=>/^hi\b/i.test(v.lang))||null:{};};
 function speak(text){const v=voice();if(!v)return false;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='hi-IN';u.rate=.75;if(v.lang)u.voice=v;speechSynthesis.speak(u);return true;}
 window.speechSynthesis?.getVoices();addEventListener('pagehide',()=>window.speechSynthesis?.cancel());

 function path(){
  const next=shloka.done.indexOf(false),words=shloka.steps;
  show('<section class="path"><h1>'+esc(data.name)+'’s path</h1>'+(data.shlokas.length>1?'<div class="path-pick" role="group" aria-label="Choose a shloka">'+data.shlokas.map(s=>'<button type="button" data-shloka="'+esc(s.id)+'" aria-pressed="'+(s===shloka)+'">'+esc(s.name)+'</button>').join('')+'</div>':'')+'<img class="path-temple" src="/faces/temple.svg" alt="" width="150" height="150"><ol class="path-steps">'+words.map((w,i)=>{const done=shloka.done[i],here=i===next;return '<li><button type="button" data-step="'+i+'"'+(done||here?'':' disabled')+(here?' aria-current="step"':'')+' aria-label="Step '+(i+1)+(done?', done':here?', next':', not open yet')+'">'+(here?face(data,64):'')+'<img class="pad" src="/faces/'+(done?'pad-full':here?'pad':'pad-bud')+'.svg" alt="" width="104" height="'+(here?43:73)+'"></button></li>';}).join('')+'</ol><div class="path-go"><button type="button" class="family-button" data-step="'+(next<0?0:next)+'">'+(next<0?'Play again':'Play')+'</button></div></section>');
 }
 const answers={
  'listens':t=>['<p class="big-word'+(t.text.length>4?' long':'')+'" lang="sa">'+esc(t.text)+'</p><h1>'+esc(t.say)+'. '+esc(t.meaning)+'</h1>','<p>Tap the one that is '+esc(t.say.replace(/-/g,''))+'.</p><div class="step-pictures">'+t.options.map(o=>'<button type="button" data-answer="'+esc(o.id)+'" aria-label="'+esc(o.name)+'"><img src="/faces/word-'+esc(o.id)+'.svg" alt="" width="150" height="150"></button>').join('')+'</div>'],
  'reads-a-little':t=>['<h1>Which word is missing?</h1><p class="step-verse" lang="sa">'+esc(t.text).replace('___','<span class="step-gap" role="img" aria-label="missing word"></span>')+'</p><p><strong>Clue: '+esc(t.clue)+'</strong></p>','<div class="step-words">'+t.options.map(o=>'<button type="button" data-answer="'+esc(o.id)+'"><b lang="sa">'+esc(o.id)+'</b><span>'+esc(o.say)+'</span></button>').join('')+'</div>'],
  'reads-well':t=>['<h1>What does this line mean?</h1><p class="step-verse"><span lang="sa">'+esc(t.text)+'</span><small lang="sa-Latn">'+esc(t.say)+'</small></p>','<div class="step-words">'+t.options.map(o=>'<button type="button" data-answer="'+esc(o.id)+'"><span class="plain">'+esc(o.id)+'</span></button>').join('')+'</div>']
 };
 function step(i){
  const t=shloka.steps[i],[top,bottom]=answers[data.level](t),whole=t.full||t.text;
  show('<section class="step"><div class="step-top"><div class="step-back"><button type="button" data-path>Back</button></div>'+top+'</div><div class="step-answers">'+bottom+'<p role="status" class="step-status"></p><button type="button" class="family-button" data-hear>Hear it</button><p class="step-aloud" hidden>Say it out loud together.</p></div></section>');
  const status=app.querySelector('.step-status'),hear=app.querySelector('[data-hear]'),listen=()=>{if(!speak(whole)){hear.hidden=true;app.querySelector('.step-aloud').hidden=false;}};
  // A missing word must not be read out before it is found.
  if(data.level==='reads-a-little')hear.hidden=true;else if(data.level==='listens')listen();else if(!voice())hear.hidden=true;
  hear.addEventListener('click',listen);
  app.querySelector('.step-answers').addEventListener('click',async e=>{
   const b=e.target.closest('[data-answer]');if(!b||b.disabled)return;
   if(b.dataset.answer!==t.answer){b.classList.add('not');b.disabled=true;window.SanatanSound?.play('retry');status.textContent='Not that one. Try another.';return;}
   const all=[...app.querySelectorAll('[data-answer]')];all.forEach(x=>{x.disabled=true;});b.classList.add('right');b.setAttribute('aria-pressed','true');
   const gap=app.querySelector('.step-gap');if(gap)gap.outerHTML=esc(t.answer);window.SanatanSound?.play('correct');
   try{const r=await api({shloka:shloka.id,step:i,answer:t.answer});shloka.done=r.done;speak(whole);status.textContent='Yes!';hear.hidden=true;
    const go=document.createElement('button');go.type='button';go.className='family-button';go.textContent='Next';go.addEventListener('click',()=>kept(i,r.earnedXp));status.after(go);go.focus();}
   catch(x){status.textContent=x.message;all.forEach(y=>{y.disabled=false;});b.classList.remove('right');}
  });
 }
 function kept(i,xp){
  const all=!shloka.done.includes(false);
  show('<section class="step kept"><h1>Shabash, '+esc(data.name)+'!</h1>'+face(data,180)+'<p>'+(xp?'You walked all of '+esc(shloka.name)+'. +'+xp+' XP':all?'You know all four steps of '+esc(shloka.name)+'.':'Step '+(i+1)+' of 4 is done.')+'</p><div class="kept-saved"></div><button type="button" class="family-button" data-path>Keep going</button></section>');
  const place=app.querySelector('.kept-saved');if(xp&&window.SanatanCards)window.SanatanCards.offer(place);else void window.SanatanFamily.saved(place);
 }
 app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.shloka){shloka=data.shlokas.find(s=>s.id===b.dataset.shloka);path();app.querySelector('[data-shloka="'+CSS.escape(shloka.id)+'"]').focus();}else if(b.dataset.step)step(Number(b.dataset.step));else if('path' in b.dataset)void load();});
 async function load(){try{const id=shloka?.id;data=await api();if(!data.shlokas.length){location.replace('/learn');return;}shloka=data.shlokas.find(s=>s.id===id)||data.shlokas.find(s=>s.done.includes(false))||data.shlokas[0];path();}catch{show('<h1>This page did not load</h1><p>Check your connection, then try again.</p><p><a class="primary" href="/learn/path">Try again</a></p>');}}
 void load();
})();
