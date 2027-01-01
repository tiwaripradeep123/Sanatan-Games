'use strict';
(()=>{
 const section=document.querySelector('#wishes'),app=document.querySelector('#app');if(!section||!app)return;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const SPOTS=[[50,24],[26,42],[74,43],[38,14],[63,17],[17,51],[84,54],[42,42],[58,43],[30,26],[70,30]],PETALS=['#ffc1d3','#ffd27a','#ffffff'];
 let items=[],loved=new Set(),started=false;const busy=new Set();
 async function api(body){const r=await fetch('/api/wishes',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const d=await r.json();if(!r.ok)throw Error(d.error||'Please try again.');return d;}
 const flower=(w,i)=>{const [x,y]=SPOTS[i%SPOTS.length];return '<g transform="translate('+x*3.6+' '+y*3+')"><g class="wish-flower" data-flower="'+esc(w.id)+'"><g fill="'+PETALS[i%3]+'">'+[0,72,144,216,288].map(a=>'<circle cy="-11" r="9" transform="rotate('+a+')"/>').join('')+'</g><circle r="6" fill="#e8672a"/></g><circle class="wish-bud" r="5" fill="#8fd0b4"/></g>';};
 const tree=()=>'<svg class="wish-tree" viewBox="0 0 360 300" aria-hidden="true"><ellipse cx="180" cy="284" rx="150" ry="14" fill="#084851"/><path d="M168 284C172 236 170 206 150 178L160 172C174 186 180 190 184 160L196 160C194 190 202 186 222 166L230 174C204 204 200 240 210 284z" fill="#8a4a24"/><g fill="#23806a"><circle cx="92" cy="136" r="62"/><circle cx="268" cy="136" r="62"/></g><circle cx="180" cy="92" r="84" fill="#2f9277"/><circle cx="128" cy="78" r="48" fill="#43a886"/><circle cx="226" cy="116" r="50" fill="#2a8b71"/>'+items.map(flower).join('')+'</svg>';
 const card=w=>'<li class="wish-card"><img src="/wishes/'+esc(w.image)+'" alt="" width="400" height="540" loading="lazy"><div class="wish-copy"><h3>'+esc(w.name)+'</h3><p data-line="'+esc(w.id)+'">'+esc(w.line)+'</p><button type="button" class="wish-heart" data-wish="'+esc(w.id)+'" aria-pressed="false" aria-label="Love it: '+esc(w.name)+'"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20.5C5 15.5 3 12 3 8.700A4.700 4.700 0 0 1 12 6.800a4.700 4.700 0 0 1 9 1.900c0 3.300-2 6.800-9 11.800z"/></svg><span>Love it</span></button></div></li>';
 function paint(){
  for(const w of items){const on=loved.has(w.id),b=section.querySelector('[data-wish="'+w.id+'"]');b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=on?'Loved':'Love it';b.setAttribute('aria-label',(on?'Loved: ':'Love it: ')+w.name);section.querySelector('[data-line="'+w.id+'"]').textContent=on?w.cheer:w.line;section.querySelector('[data-flower="'+w.id+'"]').parentNode.classList.toggle('open',on);}
  const n=loved.size;section.querySelector('#wish-status').textContent=n===0?'Give a heart and a flower opens.':n===items.length?'You made the whole tree bloom!':'You opened '+n+(n===1?' flower':' flowers')+'. Thank you!';
 }
 function render(){
  section.innerHTML='<div class="wish-head"><div><h2 id="wishes-title">Which ones make you smile?</h2><p>Little things we dream of making. <strong>Just ideas. Nothing is for sale yet.</strong></p><p id="wish-status" role="status"></p></div>'+tree()+'</div><div class="wish-scroll" tabindex="0" role="group" aria-label="Ideas, scroll sideways for more"><ul>'+items.map(card).join('')+'</ul></div>';paint();
 }
 section.addEventListener('click',async e=>{const b=e.target.closest('[data-wish]');if(!b)return;const id=b.dataset.wish;if(busy.has(id))return;busy.add(id);
  const love=!loved.has(id);if(love)loved.add(id);else loved.delete(id);paint();
  try{await api({id,love});}catch(err){if(love)loved.delete(id);else loved.add(id);paint();section.querySelector('#wish-status').textContent=err.message;}finally{busy.delete(id);}});
 // Home, rooms and the organizer area share one page, so follow what #app shows.
 async function update(){const home=['/','/preview/home'].includes(location.pathname)&&document.body.classList.contains('home-page')&&app.getAttribute('aria-busy')==='false'&&!document.body.classList.contains('game-active');
  if(!home){section.hidden=true;return;}if(items.length){section.hidden=false;return;}if(started)return;started=true;
  try{const d=await api();items=d.items;loved=new Set(d.loved);render();await update();}catch{started=false;}}
 new MutationObserver(update).observe(app,{childList:true,attributes:true,attributeFilter:['aria-busy','class']});update();
})();
