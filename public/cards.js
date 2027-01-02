'use strict';
// Story cards: read them in order in the story book, or pick one from anywhere after finishing something.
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
  box.innerHTML='<h2>Pick one story</h2>'+(data.left?'<p>It can be from anywhere in the book, and it gets a star.</p><div class="story-choices">'+data.offer.map(choice).join('')+'</div><p class="story-error" role="status"></p>':'<p>You have picked two stories today, so this pick will wait for you. You can still read the next story in your book.</p>'+(document.querySelector('#story-page')?'':bookLink));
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
 // The book is read in order. A story picked after a game can come from anywhere, and keeps a star.
 async function book(app){
  let data=await api();const kinds=[['figure','Stories'],['virtue','Virtues'],['festival','Festivals']];
  app.innerHTML='<h1>My story book</h1><div id="story-page"></div><dialog class="story-dialog"><div></div></dialog>';
  const page=app.querySelector('#story-page'),dialog=app.querySelector('dialog'),inside=dialog.firstElementChild;
  const close=kind=>'<button type="button" class="'+kind+' wide-action" data-close>Close</button>';
  const order=()=>data.cards.filter(c=>c.kind!=='festival');
  const tile=c=>{
   if(c.owned)return '<button type="button" class="story-tile" data-story="'+esc(c.id)+'">'+image(c,160)+'<strong>'+esc(c.title)+'</strong><small>'+who(c)+'</small>'+(c.star?'<span class="story-star" role="img" aria-label="Picked after a game">★</span>':'')+'</button>';
   if(c.kind==='festival')return '<a class="story-tile story-blank" href="/festivals/'+esc(c.festival)+'#'+esc(c.step)+'"><small>'+esc(c.name)+'</small></a>';
   if(c.id===data.next?.id)return '<button type="button" class="story-tile story-next" data-story="'+esc(c.id)+'">'+image(data.next,160)+'<strong>'+esc(data.next.title)+'</strong><small>Read next</small></button>';
   return '<button type="button" class="story-tile story-blank" data-later="'+esc(c.name)+'"><small>'+esc(c.name)+'</small><span class="story-lock">Opens later</span></button>';};
  function paint(){
   const n=data.next;
   page.innerHTML='<p>'+(data.count?'You have '+data.count+' of '+data.total+' stories.':'Short stories to read together, one after another.')+(data.cards.some(c=>c.star)?' A <span class="story-star-key">★</span> marks one you picked after a game.':'')+'</p>'
    +(n?'<button type="button" class="story-up" data-story="'+esc(n.id)+'">'+image(n,160)+'<span><small>Read next</small><strong>'+esc(n.title)+'</strong><small>'+who(n)+'</small></span></button>':data.count===data.total?'<p>Your book is full. Who would you like to read it to?</p>':'')
    +'<div id="story-waiting"></div>'+kinds.map(([kind,label])=>'<h2>'+label+'</h2><ul class="story-book">'+data.cards.filter(c=>c.kind===kind).map(c=>'<li>'+tile(c)+'</li>').join('')+'</ul>').join('')
    +'<p>'+(n?'Want a story from further ahead? Finish a game, lesson or practice and pick one. It gets a star.':'Finish a game, lesson or practice to give a story a star.')+'</p><p><a class="primary wide-action" href="/play">Play a game</a></p>';
   if(data.offer){const box=document.createElement('section');box.className='card story-pick';page.querySelector('#story-waiting').append(box);picker(box,data,r=>{data=r;paint();show(r.card);});}
  }
  const fillDialog=html=>{inside.innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;inside.querySelector('h2')?.focus({preventScroll:true});};
  function show(c){
   const list=order(),after=list[list.findIndex(x=>x.id===c.id)+1],to=c.kind==='festival'?null:after?.owned?after:data.next;
   fillDialog(full(c)+(to?'<button type="button" class="primary wide-action" data-story="'+esc(to.id)+'">Next: '+esc(to.title)+'</button>':'')+close(to?'secondary':'primary'));
  }
  // A story joins the book as soon as it is opened, and that opens the one after it.
  async function open(id){
   const have=data.cards.find(c=>c.id===id&&c.owned);if(have)return show(have);
   try{const r=await api({read:id});data=r;paint();show(r.card);window.SanatanSound?.play('correct');}
   catch(e){fillDialog('<h2 tabindex="-1">That story did not open</h2><p role="status">'+esc(e.message)+'</p>'+close('primary'));}
  }
  let busy=false;
  const tap=async e=>{
   if(e.target===dialog||e.target.closest('[data-close]'))return dialog.close();
   if(e.target.closest('.story-pick'))return;
   const b=e.target.closest('[data-story]'),later=e.target.closest('[data-later]');
   if(b&&!busy){busy=true;try{await open(b.dataset.story);}finally{busy=false;}}
   else if(later&&data.next)fillDialog('<h2 tabindex="-1">This story opens later</h2><p>The stories open one after another. Or finish a game, and you can pick one from further ahead.</p><button type="button" class="primary wide-action" data-story="'+esc(data.next.id)+'">Read next: '+esc(data.next.title)+'</button><a class="secondary wide-action" href="/play">Play a game</a>'+close('secondary'));
  };
  page.addEventListener('click',tap);dialog.addEventListener('click',tap);
  paint();app.setAttribute('aria-busy','false');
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
 const strip=()=>'<a class="story-strip" href="/stories"><img src="/clues/book.webp" alt="" width="64" height="64"><span><strong>My story book</strong><small data-story-count>Short stories, one after another</small></span></a>';
 async function fill(){const spots=document.querySelectorAll('[data-story-count]');if(!spots.length)return;try{const d=await api(),text=d.offer&&d.left?'A story is waiting for you to pick':d.next?'Read next: '+d.next.title:d.count+' of '+d.total+' stories';spots.forEach(s=>{s.textContent=text;});}catch{}}
 window.SanatanCards={chapter,festivalCard,offer,clear,book,strip,fill};
})();
