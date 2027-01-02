'use strict';
// Child profiles: the face in the header, the "saved for" strip, "Who is playing?" and the family page.
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const route=location.pathname,query=new URLSearchParams(location.search),SEEN='sg-last-seen',BREAK=30*60000;
 async function api(body){const r=await fetch('/api/family',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),d=await r.json();if(!r.ok)throw Object.assign(Error(d.error||'That did not work. Please try again.'),{status:r.status});return d;}
 const face=(p,size)=>'<img class="face" src="/faces/'+esc(p.picture)+'.svg" alt="" width="'+size+'" height="'+size+'">';
 const LEVELS=[['listens','Listens','Pictures and sounds, no reading'],['reads-a-little','Reads a little','Short words and simple questions'],['reads-well','Reads well','Full stories and meanings']];
 const back=()=>{const to=query.get('return')||'/';return /^\/(?!\/)[a-z0-9/-]*$/.test(to)&&!['/players','/signin'].includes(to)?to:'/';};

 /* Every page: nav.js passes on what the server said about this family. */
 let here=null;
 function header(family){
  here=family;void home();
  document.body.classList.toggle('child-playing',Boolean(family?.active));
  const link=document.getElementById('header-face');if(!link||!family)return;
  document.getElementById('profile-family').hidden=Boolean(family.active);
  if(!family.count)return;
  const p=family.active||{name:'Me',picture:'diya'};link.innerHTML=face(p,40)+'<span>'+esc(p.name)+'</span>';link.setAttribute('aria-label',p.name+' is playing. Change player');link.hidden=false;
  const inGame=['room','join','projector'].some(k=>query.has(k)),t=Date.now();let seen=t;try{seen=Number(localStorage.getItem(SEEN))||t;localStorage.setItem(SEEN,String(t));}catch{}
  // After a break somebody else may have picked up the phone, so ask once.
  if(t-seen>BREAK&&!inGame&&!['/players','/family','/signin','/privacy'].includes(route)&&!route.startsWith('/admin'))location.replace('/players?'+new URLSearchParams({return:route}));
  else if(route!=='/players')link.href='/players?'+new URLSearchParams({return:route});
 }
 /* A row of faces under the greeting on Home. One tap changes the player. */
 async function home(row=document.getElementById('home-who')){
  if(!row||!here?.count||row.childElementCount)return;
  try{const d=await api();if(!d.ready||!d.children.length||row.childElementCount)return;
   const all=[...d.children,d.me];row.setAttribute('role','group');row.setAttribute('aria-label','Who is playing?');
   row.innerHTML=all.map(p=>'<button type="button" data-face="'+esc(p.id)+'" aria-pressed="'+(p.id===d.active)+'" aria-label="'+esc(p.name)+'">'+face(p,48)+'</button>').join('');
   row.addEventListener('click',async e=>{const b=e.target.closest('[data-face]');if(!b)return;const id=b.dataset.face,child=d.active!=='me';
    if(id==='me'){location.assign(child?'/players':'/family');return;}
    try{if(id!==d.active)await api({action:'play',player:id});location.assign('/learn/path');}catch{location.assign('/players');}});
  }catch{/* The header face still works. */}
 }
 addEventListener('pagehide',()=>{try{if(localStorage.getItem(SEEN))localStorage.setItem(SEEN,String(Date.now()));}catch{}});

 /* After something is finished: who it was saved for, and a way to move it. */
 async function saved(anchor){
  document.querySelector('.saved-for')?.remove();
  if(!anchor||document.getElementById('header-face')?.hidden!==false)return;
  try{const d=await api(),all=d.ready?[...d.children,d.me]:[],now=all.find(p=>p.id===d.active);
   if(!d.last||!now||!(d.last.kind==='today'?route==='/play/today':/^\/(learn|practice)/.test(route)))return;
   const box=document.createElement('section');box.className='saved-for';box.setAttribute('aria-label','Who this was saved for');
   box.innerHTML='<p><strong>Saved for '+esc(now.id==='me'?'me':now.name)+'</strong></p><p>Was it someone else? Move it.</p><div class="saved-faces">'+all.filter(p=>p!==now).map(p=>'<button type="button" data-to="'+esc(p.id)+'">'+face(p,40)+esc(p.name)+'</button>').join('')+'</div><p class="saved-status" role="status"></p>';
   box.addEventListener('click',async e=>{const b=e.target.closest('[data-to]');if(!b)return;const buttons=box.querySelectorAll('button');buttons.forEach(x=>{x.disabled=true;});
    try{await api({action:'move',to:b.dataset.to});const to=all.find(p=>p.id===b.dataset.to);window.SanatanCards?.clear();
     box.innerHTML='<p role="status" tabindex="-1"><strong>Moved to '+esc(to.id==='me'?'me':to.name)+'</strong></p><p>'+(to.id==='me'?'Change to your own face':'Change to '+esc(to.name)+'’s face')+' before the next game.</p><p><a class="family-button" href="/players?'+esc(new URLSearchParams({return:route}))+'">Change player</a></p>';box.querySelector('[tabindex]').focus();}
    catch(x){buttons.forEach(y=>{y.disabled=false;});box.querySelector('.saved-status').textContent=x.message;}});
   anchor.insertAdjacentElement('afterbegin',box);
  }catch{/* The result is saved either way. */}
 }
 window.SanatanFamily={header,saved,face,home};

 const app=document.getElementById('family-app');if(!app)return;
 let data=null;
 function show(html,focus=true){app.innerHTML=html;app.setAttribute('aria-busy','false');if(focus){const h=app.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);}}
 const locked='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path></svg>';
 const pinField=(id,label)=>'<label for="'+id+'">'+label+'</label><input class="pin-input" id="'+id+'" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}" required>';

 /* Who is playing? */
 async function play(player,pin){await api({action:'play',player,...(pin?{pin}:{})});location.assign(back()==='/'&&player!=='me'?'/learn/path':back());}
 function askPin(){
  show('<form class="pin-form" novalidate><h1>Grown-up PIN</h1>'+pinField('pin','Enter your four numbers')+'<p class="family-error" role="alert"></p><button class="family-button deep" type="submit">Continue</button><p><button type="button" class="plain-link" data-back>Back</button></p><p>Forgot it? <button type="button" class="plain-link" data-out>Sign out</button> then sign in with Google and choose a new one.</p></form>',false);
  const f=app.querySelector('form'),error=app.querySelector('.family-error');f.elements.pin.focus();
  f.addEventListener('submit',async e=>{e.preventDefault();error.textContent='';const b=f.querySelector('[type=submit]');b.disabled=true;try{await play('me',f.elements.pin.value);}catch(x){error.textContent=x.message;b.disabled=false;f.elements.pin.value='';f.elements.pin.focus();}});
  f.querySelector('[data-back]').addEventListener('click',()=>who());
  f.querySelector('[data-out]').addEventListener('click',async()=>{try{const r=await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error('Sign-out failed. Please try again.');location.assign('/signin?return=/family');}catch(x){error.textContent=x.message;}});
 }
 function who(){
  if(!data.children.length){location.replace('/family');return;}
  const child=data.active!=='me';
  show('<section class="who"><h1>Who is playing?</h1><div class="who-wall"><ul class="who-faces">'+[...data.children,data.me].map(p=>'<li><button type="button" data-who="'+esc(p.id)+'"'+(p.id===data.active?' aria-current="true"':'')+'><img src="/faces/window-'+esc(p.picture)+'.svg" alt="" width="166" height="214"><span>'+esc(p.name)+(p.id==='me'&&child&&data.hasPin?locked:'')+'</span></button></li>').join('')+'</ul><p class="family-error" role="alert"></p>'+(child?'':'<p><a class="family-button deep" href="/family">Your family</a></p>')+'</div></section>');
  app.querySelector('.who-faces').addEventListener('click',async e=>{const b=e.target.closest('[data-who]');if(!b)return;if(b.dataset.who==='me'&&child){askPin();return;}
   try{await play(b.dataset.who);}catch(x){app.querySelector('.family-error').textContent=x.message;}});
 }

 /* Your family */
 const some=(n,one,many)=>n?[n+' '+(n===1?one:many)]:[];
 function kid(p){
  const names=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);return d.toLocaleDateString('en-US',{weekday:'short'});}),x=p.earned,done=[...some(x.steps,'shloka step','shloka steps'),...some(x.lessons,'lesson','lessons'),...some(x.games,'game','games'),...some(x.practices,'practice','practices'),...some(x.stories,'story kept','stories kept')],days=p.week.filter(Boolean).length;
  return '<section class="kid-card"><div class="kid-head">'+face(p,56)+'<div><h2>'+esc(p.name)+'</h2><p>'+esc(LEVELS.find(l=>l[0]===p.level)[1])+'</p></div><button type="button" class="plain-link" data-edit="'+esc(p.id)+'" aria-label="Edit '+esc(p.name)+'">Edit</button></div><p class="sr-only">Played on '+days+' of the last 7 days.</p><ul class="kid-week" aria-hidden="true">'+p.week.map((on,i)=>'<li><i'+(on?' class="on"':'')+'></i>'+names[i]+'</li>').join('')+'</ul><p>'+(done.length?done.join(', '):'Nothing finished yet. Tap '+esc(p.name)+'’s face to start.')+'</p></section>';
 }
 function family(note=''){
  if(!data.children.length){show('<section class="family start"><h1>Play as a family</h1><p>Add your children and each one gets a face to tap, a place to start and progress of their own. They never need a phone, an email or a password.</p><button type="button" class="family-button" data-add>Add a child</button></section>');}
  else show('<section class="family"><h1>Your family</h1>'+data.children.map(kid).join('')+'<button type="button" class="family-button" data-add>Add a child</button><a class="family-button" href="/players">Who is playing?</a><section class="grown-card"><h2>Learn it too</h2><p>Your children walk through Vakratunda one line at a time. Read it word by word, with a question to ask tonight.</p><a class="family-button" href="/learn/shlokas/vakratunda">Read Vakratunda</a></section>'+grownUps()+'<section class="grown-card"><h2>Your PIN</h2><p>Children need it to change to your face.</p><button type="button" class="family-button" data-pin>Change PIN</button></section></section>');
  const status=document.createElement('p');status.setAttribute('role','status');status.textContent=note;if(note)app.prepend(status);
  app.querySelector('[data-add]').addEventListener('click',()=>form());
  app.querySelector('[data-pin]')?.addEventListener('click',newPin);app.querySelector('[data-send]')?.addEventListener('click',invite);app.querySelector('[data-cancel]')?.addEventListener('click',async()=>{data=await api({action:'cancelInvite'});family('The invite is cancelled.');});
  app.querySelectorAll('[data-unshare]').forEach(b=>b.addEventListener('click',()=>unshare(data.adults.find(a=>a.id===b.dataset.unshare))));
  app.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>form(data.children.find(p=>p.id===b.dataset.edit))));
 }
 const sharing=()=>data.adults.length>0;
 function grownUps(){
  const lead=data.children.some(c=>c.mine);
  return '<section class="grown-card"><h2>Another grown-up at home?</h2>'+(sharing()?data.adults.map(a=>'<p class="grown-row"><strong>'+esc(a.name)+'</strong><button type="button" class="plain-link" data-unshare="'+esc(a.id)+'" aria-label="Stop sharing with '+esc(a.name)+'">Stop sharing</button></p>').join(''):'')
   +(lead?'<p>They sign in on their own phone and see the children you added. Your own progress stays private to you.</p>'+(data.adminsOnly?'<p>For now this works only for site administrators.</p>':'')+'<div data-invite>'+(data.invited?'<p>An invite is waiting. It works once and ends after two days.</p><button type="button" class="family-button" data-send>Make a new invite</button> <button type="button" class="plain-link" data-cancel>Cancel the invite</button>':'<button type="button" class="family-button" data-send>Send an invite</button>')+'</div>':'')+'<p class="invite-status" role="status"></p></section>';
 }
 async function invite(){
  const status=app.querySelector('.invite-status');
  try{const {code}=await api({action:'invite'}),url=location.origin+'/family#invite='+code,text='Join our family on Sanatan Games. This link works once and ends in two days.';data.invited=true;
   app.querySelector('[data-invite]').innerHTML='<label for="invite-link">Send this link only to them</label><input id="invite-link" class="invite-link" readonly value="'+esc(url)+'"><button type="button" class="family-button" data-share>Share the link</button>';
   const field=app.querySelector('#invite-link'),copy=async()=>{field.select();try{await navigator.clipboard.writeText(url);status.textContent='Link copied.';}catch{status.textContent='Copy the link above.';}};
   app.querySelector('[data-share]').addEventListener('click',async()=>{if(!navigator.share)return copy();try{await navigator.share({text,url});}catch(e){if(e.name!=='AbortError')await copy();}});field.focus();
  }catch(x){status.textContent=x.message;}
 }
 function unshare(a){
  show('<section class="family form"><h1>Stop sharing with '+esc(a.name)+'?</h1><p>They will no longer see the children you added, and you will no longer see the children they added. Nobody’s progress is deleted.</p><p class="family-error" role="alert"></p><button type="button" class="family-button deep" data-yes>Stop sharing</button><button type="button" class="family-button" data-no>Keep sharing</button></section>');
  app.querySelector('[data-no]').addEventListener('click',()=>family());
  app.querySelector('[data-yes]').addEventListener('click',async()=>{try{data=await api({action:'unshare',id:a.id});if(!data.ready){location.assign('/');return;}family('You are no longer sharing with '+a.name+'.');}catch(x){app.querySelector('.family-error').textContent=x.message;}});
 }
 /* An invite opened on the other grown-up's phone. The code stays in the part of the link that browsers do not send. */
 const INVITE='sg-family-invite';
 function pending(){
  const code=location.hash.match(/^#invite=([A-Za-z0-9_-]{32})$/)?.[1];
  try{if(code){sessionStorage.setItem(INVITE,code);history.replaceState(null,'','/family');}return code||sessionStorage.getItem(INVITE);}catch{return code||null;}
 }
 const forgetInvite=()=>{try{sessionStorage.removeItem(INVITE);}catch{}};
 async function join(code){
  let from,version;
  try{({from,version}=await api({action:'look',code}));}catch(x){forgetInvite();if(x.status!==404)throw x;show('<section class="family form"><h1>This invite has ended</h1><p>Invites work once and end after two days. Ask for a new one.</p><a class="family-button deep" href="/">Home</a></section>');return;}
  const signedIn=window.SanatanFamily.signedIn;
  if(!signedIn){show('<section class="family start"><h1>'+esc(from)+' invites you</h1><p>Look after the same children from your own phone. Sign in with your own Google account first. Your own progress stays private to you.</p><a class="family-button" href="/auth/google?return=/family">Sign in with Google</a></section>');return;}
  const needsPin=!data.hasPin;
  show('<section class="family form"><h1>'+esc(from)+' invites you</h1><form class="child-form" novalidate><p>You will see the same children on your phone, play as them, and see what they finished. '+esc(from)+' will not see your own progress.</p>'+(needsPin?'<div>'+pinField('pin','Choose your own PIN')+'<p>Four numbers. Children need it to change to your face.</p></div>':'')+'<label class="agree"><input type="checkbox" name="consent"><span>I am a parent or guardian of these children, or I look after them with '+esc(from)+'.</span></label><p class="family-error" role="alert"></p><button type="submit" class="family-button deep">Join the family</button><p><button type="button" class="plain-link" data-no>Not now</button></p></form></section>');
  const f=app.querySelector('form'),error=f.querySelector('.family-error');
  f.querySelector('[data-no]').addEventListener('click',()=>{forgetInvite();location.assign('/');});
  f.addEventListener('submit',async e=>{e.preventDefault();error.textContent='';try{data=await api({action:'accept',code,version,consent:f.elements.consent.checked,...(needsPin?{pin:f.elements.pin.value}:{})});forgetInvite();window.SanatanFamily.header({count:data.children.length,active:null});family('You joined the family.');}catch(x){error.textContent=x.message;}});
 }
 function newPin(){
  show('<form class="pin-form" novalidate><h1>New PIN</h1>'+pinField('pin','Choose four numbers')+'<p class="family-error" role="alert"></p><button class="family-button deep" type="submit">Save</button><p><button type="button" class="plain-link" data-back>Back</button></p></form>',false);
  const f=app.querySelector('form');f.elements.pin.focus();f.querySelector('[data-back]').addEventListener('click',()=>family());
  f.addEventListener('submit',async e=>{e.preventDefault();try{data=await api({action:'pin',pin:f.elements.pin.value});family('Your PIN is changed.');}catch(x){f.querySelector('.family-error').textContent=x.message;}});
 }
 function form(p){
  const used=new Set(data.children.map(c=>c.picture)),picture=p?.picture||Object.keys(data.pictures).find(k=>!used.has(k))||'peacock',level=p?.level||'';
  show('<section class="family form"><h1>'+(p?'Edit '+esc(p.name):'Add a child')+'</h1><form class="child-form" novalidate><div><label class="field" for="nick">Nickname</label><input type="text" id="nick" name="name" maxlength="20" autocomplete="off" value="'+esc(p?.name||'')+'" aria-describedby="nick-help"><p id="nick-help">A nickname, not a full name.</p></div><fieldset><legend>Picture</legend><div class="pictures">'+Object.entries(data.pictures).map(([k,label])=>'<label><input type="radio" name="picture" value="'+esc(k)+'" aria-label="'+esc(label)+'"'+(k===picture?' checked':'')+'><img src="/faces/'+esc(k)+'.svg" alt="" width="68" height="68"></label>').join('')+'</div></fieldset><fieldset><legend>Where to start</legend><div class="levels">'+LEVELS.map(([k,title,text])=>'<label><input type="radio" name="level" value="'+k+'"'+(k===level?' checked':'')+'><span><b>'+title+'</b>'+text+'</span></label>').join('')+'</div></fieldset>'
   +(p||data.hasPin?'':'<div>'+pinField('pin','Your grown-up PIN')+'<p>Four numbers. Children need it to change to your face.</p></div>')
   +(p?'':'<details><summary>What we keep about a child</summary><ul><li>The nickname, picture and starting level you choose.</li><li>What they finish: games, lessons, practices, story cards, points and the days they played.</li><li>We do not ask for a birthday, photo, voice recording or email, and we show no ads.</li><li>In games with a room code, other players see the picture’s name, such as Peacock, not the nickname.</li><li>Only you, and a grown-up you invite, can see it. You can delete a child here at any time. We delete a child nobody has played as for a year. Daily safety copies are gone after 7 days.</li></ul><p><a href="/privacy">Read the privacy page</a></p></details><label class="agree"><input type="checkbox" name="consent"><span>I am this child’s parent or guardian. Sanatan Games may keep these details and their progress until I delete them.</span></label>')
   +'<p class="family-error" role="alert"></p><button type="submit" class="family-button deep">'+(p?'Save':'Add child')+'</button><p><button type="button" class="plain-link" data-back>Back</button>'+(p?.mine?'<button type="button" class="plain-link" data-remove>Delete '+esc(p.name)+'</button>':'')+'</p></form></section>');
  const f=app.querySelector('form'),error=f.querySelector('.family-error'),submit=f.querySelector('[type=submit]');
  f.querySelector('[data-back]').addEventListener('click',()=>family());
  f.addEventListener('submit',async e=>{e.preventDefault();error.textContent='';submit.disabled=true;const v=new FormData(f),name=String(v.get('name')).trim();
   try{data=await api({action:p?'edit':'add',...(p?{id:p.id}:{consent:v.has('consent'),version:data.version,pin:v.get('pin')||undefined}),name,picture:v.get('picture'),level:v.get('level')});window.SanatanFamily.header({count:data.children.length,active:null});family(p?name+' is saved.':name+' is ready to play.');}
   catch(x){error.textContent=x.message;submit.disabled=false;}});
  f.querySelector('[data-remove]')?.addEventListener('click',()=>remove(p));
 }
 function remove(p){
  show('<section class="family form"><h1>Delete '+esc(p.name)+'?</h1><p>This removes the nickname, points, lessons and story cards straight away. It cannot be undone.</p><p class="family-error" role="alert"></p><button type="button" class="family-button deep" data-yes>Delete '+esc(p.name)+'</button><button type="button" class="family-button" data-no>Keep '+esc(p.name)+'</button></section>');
  app.querySelector('[data-no]').addEventListener('click',()=>family());
  app.querySelector('[data-yes]').addEventListener('click',async e=>{e.currentTarget.disabled=true;try{data=await api({action:'remove',id:p.id});for(const k of ['sg-sankalp','sg-today','sg-play'])try{localStorage.removeItem(k+':'+p.id);}catch{}family(p.name+' is deleted.');}catch(x){app.querySelector('.family-error').textContent=x.message;app.querySelector('[data-yes]').disabled=false;}});
 }
 (async()=>{try{data=await api();
  const code=route==='/family'&&pending();if(code){const me=await fetch('/api/nav-profile').then(r=>r.json());window.SanatanFamily.signedIn=Boolean(me.signedIn);await join(code);return;}
  if(!data.ready){show(data.enabled?'<section class="family start"><h1>Play as a family</h1><p>Child profiles belong to a grown-up’s account. Sign in to add your children. They never need an account of their own.</p><a class="family-button" href="/auth/google?return=/family">Sign in with Google</a></section>':'<h1>Not open yet</h1><p>Child profiles are not open yet.</p><p><a class="primary" href="/">Home</a></p>');return;}
  if(route==='/players')who();else family();
 }catch{show('<h1>This page did not load</h1><p>Check your connection, then try again.</p><p><a class="primary" href="'+esc(route)+'">Try again</a></p>');}})();
})();
