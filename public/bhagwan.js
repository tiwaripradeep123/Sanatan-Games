'use strict';
(()=>{
 const $=id=>document.getElementById('bg-'+id),path='/play/guess-the-bhagwan',base='/api/bhagwan';
 let room=null,profile=null,busy=false,poll=null,offset=0,requested=new URL(location.href).searchParams.get('join')||'';
 const status=s=>{$('status').textContent=s;};
 async function api(url,body){const r=await fetch(url,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Object.assign(Error(data.error||'Request failed'),{status:r.status,hosting:data.hosting,needsAge:data.needsAge});return data;}
 function text(tag,value,cls){const n=document.createElement(tag);n.textContent=value;if(cls)n.className=cls;return n;}
 function show(id,yes){$(id).hidden=!yes;}
 function invite(){return window.SanatanShare.invite('Guess the Bhagwan',path,room.code);}
 function soundUI(){const on=!!window.SanatanSound?.enabled;$('sound').textContent=on?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(on));}
 $('sound').addEventListener('click',async()=>{const s=window.SanatanSound;if(s&&await s.set(!s.enabled))s.play('preview');soundUI();});
 document.addEventListener('sg-sound-change',soundUI);soundUI();
 // A right answer gets a short party-popper burst from the clue box.
 function burst(){
  if(document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  document.querySelector('.bg-burst')?.remove();const canvas=document.createElement('canvas'),c=canvas.getContext('2d');if(!c)return;
  const box=$('clue-box').getBoundingClientRect(),w=canvas.width=innerWidth,h=canvas.height=innerHeight,y=Math.max(120,Math.min(box.bottom,h-60)),colors=['#f5a623','#e8672a','#d6336c','#0b8f7a','#ffd27a','#3b6fd4'];
  canvas.className='bg-burst';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
  const bits=Array.from({length:130},(_,i)=>{const side=i%2?1:-1,a=.1+Math.random()*.8,v=420+Math.random()*560;return {x:side>0?Math.max(0,box.left):Math.min(w,box.right),y,vx:side*Math.sin(a)*v*.7,vy:-Math.cos(a)*v,turn:Math.random()*6,spin:Math.random()*12-6,color:colors[i%6],dot:i%4===0};}),start=performance.now();let last=start;
  requestAnimationFrame(function draw(now){const dt=Math.min(.05,Math.max(0,now-last)/1000),age=(now-start)/1000;last=now;if(age>2.6||!canvas.isConnected){canvas.remove();return;}c.clearRect(0,0,w,h);c.globalAlpha=Math.max(0,Math.min(1,2.6-age));
   for(const b of bits){b.vy=Math.min(260,b.vy+760*dt);b.vx*=1-.9*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.turn+=b.spin*dt;c.save();c.translate(b.x,b.y);c.rotate(b.turn);c.fillStyle=b.color;if(b.dot){c.beginPath();c.arc(0,0,5,0,7);c.fill();}else c.fillRect(-6,-3.5,12,7);c.restore();}
   requestAnimationFrame(draw);});
 }
 let asked='';
 // The server closes the round. Ask for the result as soon as time is up instead of waiting for the next poll.
 function clock(){const live=!!room?.deadline,left=live?Math.max(0,room.deadline-Date.now()-offset):0,n=Math.ceil(left/1000);show('timer',live);if(!live)return;
  if($('seconds').textContent!==String(n))$('seconds').textContent=n;$('ring').setAttribute('stroke-dashoffset',String(100-Math.min(100,left/(room.seconds*10))));$('timer').classList.toggle('bg-hurry',n<=5);
  const key=room.code+':'+room.round;if(left===0&&asked!==key&&!busy){asked=key;setTimeout(refresh,120);setTimeout(()=>{if(room?.deadline&&room.code+':'+room.round===key)refresh();},900);}}
 function render(r){if(room?.code===r.code&&r.revision<room.revision)return;const old=room,changed=!old||old.code!==r.code||old.round!==r.round||old.status!==r.status||old.myAnswer!==r.myAnswer;room=r;offset=r.now-Date.now();show('setup',false);show('game',true);$('room').textContent='Room '+r.code+' · '+r.count+' '+(r.count===1?'player':'players');show('invite',r.status!=='finished'&&r.host);show('screen',r.host&&r.status!=='finished');$('join-line').textContent='Join at '+location.host+' with code '+r.code.slice(0,3)+' '+r.code.slice(3);if(r.host&&$('qr').dataset.code!==r.code){$('qr').dataset.code=r.code;$('qr').src=base+'/'+r.code+'/qr';}
 document.body.classList.toggle('bg-lobby',r.status==='lobby');document.body.classList.toggle('bg-playing',['question','reveal'].includes(r.status));if(!old||old.code!==r.code||old.status!==r.status&&(old.status==='lobby'))$('invite').open=r.status==='lobby';$('round-title').textContent=r.status==='lobby'?'Waiting for players':r.status==='finished'?'Game complete!':'Question '+r.round+' of '+r.total;
 $('progress').textContent=r.status==='lobby'?'Share the invitation to get started.':r.status==='finished'?'Thank you for playing together.':r.answeredCount+' of '+r.count+' answered';clock();
 if(changed){const focus=window.SanatanUI?.capture($('round'));$('clues').replaceChildren();show('clue-box',r.clues.length>0);$('clue-box').classList.toggle('bg-revealed',r.status==='reveal');$('ask').textContent=r.status==='reveal'?r.options[r.correct]:'Who is it?';$('clues').dataset.count=r.clues.length;for(const [picture,label] of r.clues){const tile=text('div','','bg-clue'),img=document.createElement('img');img.src='/clues/'+picture+'.webp';img.alt='';img.width=320;img.height=320;tile.append(img,text('strong',label));$('clues').append(tile);}
 show('options',r.status==='question');$('options').replaceChildren();if(r.status==='question')r.options.forEach((name,i)=>{const b=text('button',name,'secondary');b.id='bg-option-'+i;b.type='button';b.disabled=r.status!=='question'||r.myAnswer!==null;b.setAttribute('aria-pressed',String(r.myAnswer===i));if(r.myAnswer===i)b.classList.add('bg-selected');b.addEventListener('click',()=>act('answer',{option:i}));$('options').append(b);});
 $('feedback').textContent=r.status==='reveal'?(r.myAnswer===null?(r.timedOut?'Time is up!':''):r.myAnswer===r.correct?'👍 Correct! +100 points 🎉':'You chose '+r.options[r.myAnswer]+'.'):r.status==='question'&&r.myAnswer!==null?'Answer locked. Waiting for everyone.':'';
 show('lesson',!!r.lesson);$('fact').textContent=r.lesson||'';
 if(old&&old.code===r.code&&(old.status!==r.status||old.round!==r.round)){if(r.status==='reveal'&&r.myAnswer===r.correct)burst();window.SanatanSound?.play(r.status==='reveal'?(r.myAnswer===r.correct?'correct':'reveal'):r.status==='finished'?'win':'clue');}
 window.SanatanUI?.restore($('round'),focus);}
 $('score').textContent='You: '+r.score+' pts';$('leaderboard').replaceChildren();let rank=0,previous=-1;r.leaderboard.forEach((p,i)=>{if(p.score!==previous){rank=i+1;previous=p.score;}const li=text('li','',p.mine?'bg-mine':'');li.append(text('span',String(rank)+'.'),text('span',p.name+(p.mine?' (you)':'')),text('strong',p.score+' pts'));$('leaderboard').append(li);});
 show('win-share',r.status==='finished'&&r.leaderboard.some(p=>p.mine));if(!$('win-share').hidden)prepareWin();show('start',r.host&&r.status==='lobby');show('reveal',r.host&&r.status==='question');show('next',r.host&&r.status==='reveal');$('next').textContent=r.round===r.total?'Finish game':'Next question';show('end',r.host&&r.status!=='finished');show('replay',r.host&&r.status==='finished');show('new',r.status==='finished');show('rematch',r.status==='finished'&&!!r.rematchCode&&!r.host);if(r.rematchCode)$('rematch').href=path+'?join='+r.rematchCode;
 }
 function open(r){requested=r.code;history.replaceState(null,'',path+'?join='+r.code);render(r);if(!poll)poll=setInterval(refresh,3000);}
 async function refresh(){if(busy||!room)return;const code=room.code;try{const r=await api(base+'/'+code);if(room?.code===code)render(r);}catch(e){status(e.message);if(e.status===404||e.status===401){clearInterval(poll);poll=null;}}}
 async function act(action,extra={}){if(busy||!room)return;if(action==='end'&&!confirm('End this game for everyone?'))return;busy=true;try{const r=await api(base+'/'+room.code,{action,round:room.round,revision:room.revision,...extra});status('');window.SanatanHosting?.close();open(r);}catch(e){if(!window.SanatanHosting?.handle(e,()=>act(action,extra)))status(e.message);}finally{busy=false;}}
 for(const id of ['start','reveal','next','end','replay'])$(id).addEventListener('click',()=>act(id));
 async function submit(e,action){e.preventDefault();await send(action,Object.fromEntries(new FormData(e.currentTarget)));}
 async function send(action,b){if(busy)return;busy=true;try{const r=await api(base,{...b,action});status('');window.SanatanHosting?.close();open(r);}catch(e){if(!window.SanatanHosting?.handle(e,()=>send(action,b)))status(e.message);}finally{busy=false;}}
 $('create').addEventListener('submit',e=>submit(e,'create'));$('join').addEventListener('submit',e=>submit(e,'join'));
 function bigScreen(on){document.body.classList.toggle('bg-screen',on);$('screen').setAttribute('aria-pressed',String(on));$('screen').textContent=on?'Leave big screen':'Big screen';}
 $('screen').addEventListener('click',async()=>{const on=!document.body.classList.contains('bg-screen');bigScreen(on);try{if(on)await document.documentElement.requestFullscreen?.();else if(document.fullscreenElement)await document.exitFullscreen();}catch{}});
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)bigScreen(false);});
 $('copy').addEventListener('click',()=>window.SanatanShare.copy(invite().url,status));$('share').addEventListener('click',()=>window.SanatanShare.share(invite(),status));$('wa-invite').addEventListener('click',()=>window.SanatanShare.whatsapp(invite()));
 let winKey='',winFile=null,winPending=null;
 function prepareWin(){const own=room?.leaderboard.find(p=>p.mine);if(!own)return;const named=$('share-name').checked,key=JSON.stringify([room.code,room.score,named]);if(key===winKey)return;winKey=key;winFile=null;winPending=window.SanatanShare.card({game:'Guess the Bhagwan',slug:'guess-the-bhagwan',name:named?own.name:'',result:room.score+' points',detail:room.total+' questions'}).then(f=>{if(key===winKey)winFile=f;return f;});}
 $('share-name').addEventListener('change',prepareWin);
 function winData(){return {title:'Guess the Bhagwan · Sanatan.games',text:'I scored '+room.score+' points in Guess the Bhagwan! Play together on Sanatan.games.',url:location.origin+path};}
 $('share-win').addEventListener('click',()=>window.SanatanShare.share(winData(),status,winFile));
 $('wa-win').addEventListener('click',()=>window.SanatanShare.whatsapp(winData()));
 $('save-win').addEventListener('click',async()=>{window.SanatanShare.save(winFile||await winPending,status);});
 async function init(){try{profile=await api(base);$('create-button').disabled=!profile.signedIn;show('create-button',profile.signedIn);show('login',!profile.signedIn&&profile.googleEnabled);if(!profile.signedIn&&!profile.googleEnabled)$('login-note').textContent='Sign-in is currently unavailable. You can still join an existing game.';if(profile.displayName){$('create').elements.name.value=profile.displayName;$('join').elements.name.value=profile.displayName;}
 $('rooms').replaceChildren();for(const r of profile.rooms){const link=text('a','Room '+r.code+' · '+r.status+' · '+r.count+' players','secondary');link.href=path+'?join='+r.code;$('rooms').append(link);}if(!profile.rooms.length)$('rooms').textContent='No games yet.';
 if(/^\d{6}$/.test(requested)){$('join').elements.code.value=requested;show('create-panel',false);show('rooms-panel',false);show('other',true);if(profile.rooms.some(r=>r.code===requested))open(await api(base+'/'+requested));}
 }catch(e){status(e.message);}}
 setInterval(clock,250);init();
})();
