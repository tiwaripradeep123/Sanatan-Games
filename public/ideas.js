'use strict';
// The admin ideas board. Claude suggests and ranks; the owner decides. Nothing here changes what visitors see.
(()=>{
 const app=document.querySelector('#ideas-app'),status=document.querySelector('#ideas-status');
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const VIEWS={review:['For you',['review']],claude:['With Claude',['explore','question','build','progress']],hold:['Maybe later',['hold']],closed:['Closed',['done','abandoned']]};
 const STATUS={review:'Waiting for you',build:'You said: build it',explore:'You said: explore more',question:'You asked a question',hold:'Maybe later',progress:'Being built',done:'Done',abandoned:'Abandoned'};
 const HORIZON={now:['Do first','Time matters, or people are stuck today.'],next:['Do next','Strong ideas once the first ones are done.'],later:['Bigger bets','Worth planning, not yet starting.']};
 const LEVEL={high:'High impact',medium:'Medium impact',low:'Small impact'},WORK={small:'Small job',medium:'Medium job',large:'Big job'};
 const EVERY={1:'Every day',3:'Every 3 days',7:'Every week',14:'Every 2 weeks',30:'Every month',0:'Paused'};
 const CHOSEN={build:'Build it',explore:'Explore more',question:'Asked a question',hold:'Maybe later',abandoned:'Abandoned',review:'Reopened'};
 let data=null,view='review',busy=false;const open=new Set(),drafts=new Map();
 const day=v=>new Date(v).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
 const paragraphs=t=>esc(t).split(/\n+/).map(x=>'<p>'+x+'</p>').join('');
 async function api(body){const r=await fetch('/api/admin/ideas',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'Something went wrong. Please try again.'),{status:r.status});return d;}
 const link=s=>/^https:\/\//.test(s?.url||'')?'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title||s.url)+'</a></li>':'';
 const part=(name,text)=>text?'<h3>'+name+'</h3>'+paragraphs(text):'';
 function buttons(i){
  if(!data.owner)return '<p class="small muted">Only the owner can decide on ideas.</p>';
  const b=(s,label,cls='secondary')=>'<button type="button" class="'+cls+'" data-decide="'+s+'">'+label+'</button>';
  return '<label class="label" for="note-'+i.id+'">Note to Claude (optional, needed for a question)</label><textarea id="note-'+i.id+'" class="idea-note" rows="2" maxlength="2000">'+esc(drafts.get(i.id)||'')+'</textarea><div class="idea-actions">'
   +(['build','progress','done'].includes(i.status)?'':b('build','Build it','primary'))+b('explore','Explore more')+b('question','Ask a question')+(i.status==='hold'?'':b('hold','Maybe later'))+(i.status==='abandoned'?b('review','Reopen'):b('abandoned','Abandon'))+'</div>';
 }
 function card(i,n){
  return '<article class="card idea" data-idea="'+i.id+'"><details'+(open.has(i.id)?' open':'')+'><summary><span class="idea-rank" aria-hidden="true">'+n+'</span><span class="idea-head"><strong>'+esc(i.title)+'</strong><span class="idea-tags">'+esc(i.area)+' · '+LEVEL[i.impact]+' · '+WORK[i.effort]+(view==='review'?'':' · '+STATUS[i.status])+(i.waiting?' · waiting for Claude':'')+'</span></span></summary><div class="idea-body">'
   +part('What is wrong or missing',i.problem)+part('What I suggest',i.proposal)+part('What I saw',i.evidence)+part('Keeping it right',i.care)
   +(i.sources.some(link)?'<h3>Sources</h3><ul>'+i.sources.map(link).join('')+'</ul>':'')
   +(i.notes.length?'<h3>Conversation</h3><ul class="idea-notes">'+i.notes.map(x=>'<li class="from-'+x.author+'"><b>'+(x.author==='owner'?'You':'Claude')+(x.choice&&x.author==='owner'?' · '+CHOSEN[x.choice]:'')+'</b> <span class="small muted">'+day(x.at)+'</span>'+(x.body?paragraphs(x.body):'')+'</li>').join('')+'</ul>':'')
   +buttons(i)+'</div></details></article>';
 }
 function rhythm(){
  const s=data.settings,pick=(v,l,c)=>'<option value="'+v+'"'+(Number(v)===c?' selected':'')+'>'+l+'</option>';
  const when=s.askedAt?'You asked for new ideas. They come at Claude’s next daily check.':s.everyDays?'Next new ideas: around '+day(s.nextAt)+'.':'New ideas are paused. Claude still answers your choices.';
  return '<section class="card" id="rhythm"><details'+(open.has('rhythm')?' open':'')+'><summary><span class="idea-head"><strong>How often new ideas arrive</strong><span class="idea-tags">'+EVERY[s.everyDays]+', '+s.perRound+' at most</span></span></summary><div class="idea-body"><p>'+when+(s.lastCheckAt?' <span class="muted">Last checked '+day(s.lastCheckAt)+'.</span>':'')+'</p>'
   +(data.owner?'<form id="rhythm-form" class="stack"><label class="label">How often<select name="everyDays">'+[1,3,7,14,30,0].map(d=>pick(d,EVERY[d],s.everyDays)).join('')+'</select></label><label class="label">At most, each time<select name="perRound">'+[3,5,10].map(d=>pick(d,d+' ideas',s.perRound)).join('')+'</select></label><label class="label">What to focus on (optional)<textarea name="focus" rows="2" maxlength="500" placeholder="For example: Bal Vihar teachers, or games for toddlers">'+esc(s.focus)+'</textarea></label><button type="submit" class="primary">Save</button></form>'+(s.askedAt?'':'<button type="button" class="secondary" data-ask>Ask for new ideas at the next check</button>'):'')+'</div></details></section>';
 }
 function addForm(){return data.owner?'<section class="card"><details'+(open.has('add')?' open':'')+' id="add-idea"><summary><span class="idea-head"><strong>Add your own idea</strong><span class="idea-tags">Claude explores it and comes back to you</span></span></summary><form id="add-form" class="stack idea-body"><label class="label">Title<input name="title" required minlength="3" maxlength="140"></label><label class="label">Anything else<textarea name="note" rows="3" maxlength="2000"></textarea></label><button type="submit" class="primary">Add idea</button></form></details></section>':'';}
 function render(){
  const count=v=>data.ideas.filter(i=>VIEWS[v][1].includes(i.status)).length,rows=data.ideas.filter(i=>VIEWS[view][1].includes(i.status));let n=0;
  const groups=view==='review'?Object.entries(HORIZON).map(([h,[name,about]])=>{const list=rows.filter(i=>i.horizon===h);return list.length?'<section class="idea-group"><h2>'+name+'</h2><p class="muted">'+about+'</p>'+list.map(i=>card(i,++n)).join('')+'</section>':'';}).join(''):rows.map(i=>card(i,++n)).join('');
  app.innerHTML='<p><a href="/admin">← Organizer area</a></p><h1>Ideas board</h1><p class="muted">Claude suggests and ranks. You decide. Only admins can see this page, and nothing reaches visitors without your yes.</p><div class="idea-views" role="group" aria-label="Show">'+Object.entries(VIEWS).map(([k,[name]])=>'<button type="button" class="'+(k===view?'primary':'secondary')+'" aria-pressed="'+(k===view)+'" data-view="'+k+'">'+name+' ('+count(k)+')</button>').join('')+'</div>'
   +(groups||'<p class="empty">'+(view==='review'?'Nothing is waiting for you.':'Nothing here yet.')+'</p>')+rhythm()+addForm();
  app.setAttribute('aria-busy','false');
 }
 async function send(body,done){if(busy)return false;busy=true;status.textContent='Saving…';try{data=await api(body);status.textContent=done;return true;}catch(e){status.textContent=e.message;return false;}finally{busy=false;}}
 // Remember what is open and half-written, so saving one thing never closes or clears another.
 app.addEventListener('toggle',e=>{const d=e.target,id=d.closest('[data-idea]')?Number(d.closest('[data-idea]').dataset.idea):d.closest('#rhythm')?'rhythm':'add';if(d.open)open.add(id);else open.delete(id);},true);
 app.addEventListener('input',e=>{if(e.target.matches('.idea-note'))drafts.set(Number(e.target.closest('[data-idea]').dataset.idea),e.target.value);});
 app.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.view){view=b.dataset.view;status.textContent='';render();app.querySelector('[data-view="'+view+'"]').focus();return;}
  if('ask' in b.dataset){if(await send({action:'ask'},'Asked. New ideas come at the next daily check.'))render();return;}
  if(!b.dataset.decide)return;const id=Number(b.closest('[data-idea]').dataset.idea),choice=b.dataset.decide,note=(drafts.get(id)||'').trim();
  if(choice==='question'&&!note){status.textContent='Write your question in the note first.';app.querySelector('#note-'+id).focus();return;}
  const title=data.ideas.find(i=>i.id===id).title,said={build:'Claude will build it, for admins only at first',explore:'Claude will explore it',question:'Question sent',hold:'Kept for later',abandoned:'Abandoned',review:'Reopened'}[choice];
  if(await send({action:'decide',id,status:choice,note},said+': '+title)){drafts.delete(id);open.delete(id);render();document.querySelector('#ideas-main').focus({preventScroll:true});}
 });
 app.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);
  if(e.target.id==='rhythm-form'){if(await send({action:'settings',everyDays:Number(f.get('everyDays')),perRound:Number(f.get('perRound')),focus:f.get('focus')},'Saved.'))render();}
  else if(await send({action:'add',title:f.get('title'),note:f.get('note')},'Added. It is under With Claude.')){open.delete('add');render();}
 });
 (async()=>{try{data=await api();render();}catch(e){const signIn=e.status===401||e.status===403;app.innerHTML='<section class="card stack"><h1>Ideas board</h1><p>'+(signIn?'This page is for admins. Sign in with your admin Google account.':esc(e.message))+'</p>'+(signIn?'<a class="primary" href="/auth/google?return=/admin/ideas">Continue with Google</a>':'<a class="secondary" href="/admin">Organizer area</a>')+'</section>';app.setAttribute('aria-busy','false');}})();
})();
