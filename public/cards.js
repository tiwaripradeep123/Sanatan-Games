'use strict';
// Story cards: pick one after finishing something, and read them again in the story book.
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function api(body){const r=await fetch('/api/cards',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),d=await r.json();if(!r.ok)throw Error(d.error||'That did not work. Please try again.');return d;}
 const image=(c,size)=>'<img src="/clues/'+esc(c.picture)+'.webp" alt="" width="'+size+'" height="'+size+'">';
 const who=c=>esc(c.name)+(c.meaning?' · '+esc(c.meaning):'');
 const choice=c=>'<button type="button" class="story-tile" data-story="'+esc(c.id)+'">'+image(c,160)+'<strong>'+esc(c.title)+'</strong><small>'+who(c)+'</small></button>';
 const full=c=>'<div class="story-full">'+image(c,200)+'<div><h2 tabindex="-1">'+esc(c.title)+'</h2><p class="muted">'+who(c)+'</p><p>'+esc(c.story)+'</p><p><strong>Talk about it:</strong> '+esc(c.talk)+'</p></div></div>';
 const bookLink='<a class="secondary wide-action" href="/stories">Open my story book</a>';
 let node=null,key=null;
 function clear(){node?.remove();node=key=null;}
 function picker(box,data,done){
  box.innerHTML='<h2>Pick one story to keep</h2>'+(data.left?'<div class="story-choices">'+data.offer.map(choice).join('')+'</div><p class="story-error" role="status"></p>':'<p>You have kept two stories today. This pick will wait for you, so come back another day.</p>'+bookLink);
  box.onclick=async e=>{const b=e.target.closest('[data-story]');if(!b||b.disabled)return;const all=box.querySelectorAll('[data-story]');all.forEach(x=>{x.disabled=true;});
   try{const r=await api({card:b.dataset.story});box.onclick=null;done(r);window.SanatanSound?.play('correct');}
   catch(err){all.forEach(x=>{x.disabled=false;});box.querySelector('.story-error').textContent=err.message;}};
 }
 // Passing the same id again moves the same picker, so a page that redraws itself does not start over.
 async function offer(anchor,where='beforeend',id=null){
  if(!anchor)return;if(!(id&&id===key&&node))void window.SanatanFamily?.saved(anchor);if(id&&id===key&&node){anchor.insertAdjacentElement(where,node);return;}
  clear();const box=node=document.createElement('section');key=id;box.className='card story-pick';box.hidden=true;anchor.insertAdjacentElement(where,box);
  try{const data=await api();if(node!==box||!data.offer)return;
   picker(box,data,r=>{box.innerHTML=full(r.card)+'<p>'+r.count+' of '+r.total+' stories in your book.</p>'+bookLink;box.querySelector('h2').focus({preventScroll:true});box.scrollIntoView({block:'nearest'});});box.hidden=false;}
  catch{/* The pick stays on the server and is offered again in the story book. */}
 }
 async function book(app){
  const data=await api(),kinds=[['figure','Stories'],['virtue','Virtues'],['festival','Festivals']];
  app.innerHTML='<h1>My story book</h1><p>'+(data.count?data.count+' of '+data.total+' stories so far. Tap one to read it again.':'Finish a game, lesson or practice, then pick a story to keep here. You can keep two a day.')+'</p><div id="story-waiting"></div>'+kinds.map(([kind,label])=>'<h2>'+label+'</h2><ul class="story-book">'+data.cards.filter(c=>c.kind===kind).sort((a,b)=>b.owned-a.owned).map(c=>'<li>'+(c.owned?choice(c):'<div class="story-tile story-blank"><small>'+esc(c.name)+'</small></div>')+'</li>').join('')+'</ul>').join('')+(data.count<data.total?'<p><a class="primary wide-action" href="/play">Play to find more stories</a></p>':'<p>Your book is full. Who would you like to read it to?</p>')+'<dialog class="story-dialog"><div></div><button type="button" class="primary wide-action" data-close>Close</button></dialog>';
  app.setAttribute('aria-busy','false');
  const dialog=app.querySelector('dialog'),open=c=>{dialog.firstElementChild.innerHTML=full(c);dialog.showModal();};
  dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('[data-close]'))dialog.close();});
  app.querySelectorAll('.story-book').forEach(list=>list.addEventListener('click',e=>{const b=e.target.closest('[data-story]');if(b)open(data.cards.find(c=>c.id===b.dataset.story));}));
  if(data.offer){const box=document.createElement('section');box.className='card story-pick';app.querySelector('#story-waiting').append(box);picker(box,data,async r=>{await book(app);const shown=app.querySelector('dialog');shown.firstElementChild.innerHTML=full(r.card);shown.showModal();});}
 }
 // Three things to do for a festival, each with its own card. Buttons on the page carry data-celebrate.
 async function chapter(box,app,festival){
  let cards=(await api()).cards.filter(c=>c.festival===festival);
  const paint=()=>{const n=cards.filter(c=>c.owned).length;
   box.innerHTML='<h2>'+(n===cards.length?'You did all three!':'Three things to do, three cards to keep')+'</h2><p>'+(n===cards.length?'These cards are in your story book. Tap one to read it again.':'Do them in any order, on any day.')+'</p><ul class="story-book story-chapter">'+cards.map(c=>'<li>'+(c.owned?choice(c):'<a class="story-tile story-blank" href="#'+esc(c.step)+'"><strong>'+esc({story:'Read',quiz:'Play',make:'Make'}[c.step])+'</strong><small>'+esc(c.name)+'</small></a>')+'</li>').join('')+'</ul><div class="story-new"></div>';
   app.querySelectorAll('[data-celebrate]').forEach(b=>{const done=cards.some(c=>c.step===b.dataset.celebrate&&c.owned);b.disabled=done;b.textContent=done?'Done ✓':b.dataset.label;});};
  const reveal=c=>{const spot=box.querySelector('.story-new');spot.innerHTML='<div class="card story-pick">'+full(c)+'</div>';spot.querySelector('h2').focus({preventScroll:true});spot.scrollIntoView({block:'center',behavior:'auto'});};
  box.onclick=e=>{const b=e.target.closest('[data-story]');if(b)reveal(cards.find(c=>c.id===b.dataset.story));};
  app.querySelectorAll('[data-celebrate]').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;const note=b.nextElementSibling;note.textContent='';
   try{const r=await celebrate(festival,{step:b.dataset.celebrate});cards=r.cards.filter(c=>c.festival===festival);paint();reveal(r.card);window.SanatanSound?.play('correct');}catch(e){b.disabled=false;note.textContent=e.message;}}));
  paint();
 }
 async function celebrate(festival,body){const r=await fetch('/api/festivals/'+festival,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error||'That did not work. Please try again.');return d;}
 async function festivalCard(box,festival,body){const r=await celebrate(festival,body);box.innerHTML='<section class="card story-pick"><p><strong>'+(r.added?'A Sankranti card for your story book':'Already in your story book')+'</strong></p>'+full(r.card)+'</section>';window.SanatanSound?.play('correct');}
 // A link to the book, with the count filled in once it is known.
 const strip=()=>'<a class="story-strip" href="/stories"><img src="/clues/book.webp" alt="" width="64" height="64"><span><strong>My story book</strong><small data-story-count>Keep a story after every game</small></span></a>';
 async function fill(){const spots=document.querySelectorAll('[data-story-count]');if(!spots.length)return;try{const d=await api(),text=d.offer&&d.left?'A story is waiting for you to pick':d.count?d.count+' of '+d.total+' stories':'Keep a story after every game';spots.forEach(s=>{s.textContent=text;});}catch{}}
 window.SanatanCards={chapter,festivalCard,offer,clear,book,strip,fill};
})();
