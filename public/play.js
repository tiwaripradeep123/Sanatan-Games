'use strict';
// The One screen Play page: choose a game, see who is playing and start, all in one place.
// The last setup is kept in this browser under "sg-play", with a separate one for each child.
// Games are created through the same addresses their own pages use. app.js adds what comes below.
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const GAMES={
  moksha:{name:'Moksha Patam',about:'54 squares, a longer family game.',size:54,ways:['phone','call','hall']},
  lotus:{name:'Lotus Pond',about:'28 squares, a quick game. No reading needed.',size:28,ways:['phone','call','hall']},
  guess:{name:'Guess the Bhagwan',about:'See the clues and guess together.',ways:['phone','call','hall']},
  tambola:{name:'Bhakti Tambola',about:'Sacred-name bingo for big groups.',ways:['call','hall']}
 };
 const WAYS={phone:'On this phone',call:'Family on a call',hall:'Class or mandir'};
 // The same pieces as the game itself (lib/moksha.js).
 const PIECES={lotus:['🪷','Lotus'],peacock:['🦚','Peacock'],elephant:['🐘','Elephant'],monkey:['🐒','Monkey'],sun:['☀️','Sun'],conch:['🐚','Conch'],flower:['🌸','Flower'],lion:['🦁','Lion'],butterfly:['🦋','Butterfly'],turtle:['🐢','Turtle'],star:['⭐','Star'],diya:['🪔','Diya']};
 const ROUNDS=[5,10,15],SECONDS=[20,25,40],MOST=6;
 const pickOf=(list,v,d)=>list.includes(v)?v:d,whole=(v,min,max,d)=>Number.isInteger(v)&&v>=min&&v<=max?v:d;
 const text=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,max):'';
 const freePiece=(players,want)=>{const used=players.map(p=>p.token);return PIECES[want]&&!used.includes(want)?want:Object.keys(PIECES).find(t=>!used.includes(t));};

 /* Setups. Children are kept by id only, so a deleted child leaves no name behind. */
 function tidyPlayers(list,who){
  const out=[];
  for(const p of Array.isArray(list)?list:[]){
   if(!p||typeof p!=='object'||out.length>=MOST)continue;const id=text(p.id,40);
   if(id&&(!who.people.some(x=>x.id===id)||out.some(x=>x.id===id)))continue;
   out.push({id,name:who.people.find(x=>x.id===id)?.child?'':text(p.name,32),token:freePiece(out,p.token)});
  }
  return out.length?out:[{id:who.active,name:'',token:freePiece([],who.people.find(x=>x.id===who.active)?.picture)}];
 }
 function tidy(game,raw,who){
  const s=raw&&typeof raw==='object'?raw:{},ways=who.child?['phone']:GAMES[game].ways;
  return {way:pickOf(ways,s.way,ways.includes('phone')?'phone':'hall'),players:tidyPlayers(s.players,who),exact:s.exact===true,seats:whole(s.seats,2,MOST,4),name:text(s.name,32),token:PIECES[s.token]?s.token:'lotus',
   rounds:pickOf(ROUNDS,s.rounds,10),seconds:pickOf(SECONDS,s.seconds,25),title:text(s.title,40)||'Bhakti Tambola',guessing:s.guessing!==false,winners:whole(s.winners,1,20,1)};
 }
 function read(who){
  let x;try{x=JSON.parse(localStorage.getItem(window.SanatanPlayer.key('sg-play')));}catch{}
  const setups={};for(const g of Object.keys(GAMES))if(x?.setups&&Object.hasOwn(x.setups,g)&&allowed(g,who))setups[g]=tidy(g,x.setups[g],who);
  return {game:setups[x?.game]?x.game:null,setups};
 }
 const allowed=(game,who)=>Object.hasOwn(GAMES,game)&&!(who.child&&!GAMES[game].ways.includes('phone'));
 // A game not played before starts with the people who played last.
 const setupFor=(game,saved,who)=>saved.setups[game]||tidy(game,saved.game?{way:saved.setups[saved.game].way,players:saved.setups[saved.game].players}:null,who);
 const nameOf=(p,who,i=0)=>{const x=who.people.find(y=>y.id===p.id);return x?.child?x.name:p.name||x?.plays||'Player '+(i+1);};
 // What to send so the game starts. Today's five needs no room.
 function request(game,s,who){
  const g=GAMES[game];
  if(g.size){
   if(s.way!=='phone')return {api:'/moksha',body:{action:'create',mode:'online',size:g.size,capacity:s.seats,name:s.name||who.host,token:s.token,exact:s.exact},url:'/play/moksha-patam?room='};
   const names=s.players.map((p,i)=>nameOf(p,who,i)),tokens=s.players.map(p=>p.token);
   return {api:'/moksha',body:{action:'create',mode:names.length>1?'local':'solo',size:g.size,capacity:Math.max(2,names.length),name:names[0],token:tokens[0],exact:s.exact,names:names.slice(1),tokens:tokens.slice(1)},url:'/play/moksha-patam?room='};
  }
  if(game==='guess')return s.way==='phone'?{go:'/play/today'}:{api:'/bhagwan',body:{action:'create',name:s.name||who.host,total:s.rounds,seconds:s.seconds},url:'/play/guess-the-bhagwan?join='};
  return {room:{game:'tambola',title:s.title,mode:'manual',guessingEnabled:s.guessing,claimLimit:s.winners}};
 }
 // Who is here: the grown-up, their children when child profiles are on, and who is playing now.
 function whoIs(profile,family){
  const kids=family?.ready?family.children.map(c=>({id:c.id,name:c.name,picture:c.picture,child:true})):[],child=kids.find(c=>c.id===family?.active)||null;
  const first=text(profile?.displayName,32).split(' ')[0];
  const me={id:'me',name:child?'Grown-up':kids.length?'Me':'You',plays:child?'Grown-up':first||'Player 1',picture:kids.length?'diya':''};
  return {people:[...kids,me],child,active:child?child.id:'me',host:text(profile?.displayName,32)||'Host'};
 }
 window.SanatanPlayPage={GAMES,PIECES,tidy,setupFor,request,whoIs,read,view};

 /* Pictures. The page allows no inline styles, so sizes and colors are attributes and classes. */
 const art=()=>window.SanatanHome.art;
 const svg=(box,body,cls='')=>'<svg viewBox="'+box+'"'+(cls?' class="'+cls+'"':'')+' aria-hidden="true" focusable="false">'+body+'</svg>';
 function picture(game){
  const a=art();if(game!=='lotus')return a[{moksha:'ladder',guess:'feather',tambola:'ticket'}[game]];
  const pad=(x,y)=>'<ellipse cx="'+x+'" cy="'+(y+8)+'" rx="42" ry="26" fill="#306d56"/><ellipse cx="'+x+'" cy="'+y+'" rx="42" ry="26" fill="#5fb277"/>';
  return a.times(5,r=>{let d='';for(let x=-20;x<240;x+=60)d+='M'+(x+(r%2?30:0))+' '+(20+r*36)+'q8 -6 16 0t16 0';return '<path d="'+d+'" stroke="#c7e8db" stroke-width="2" fill="none" opacity=".35"/>';})+pad(50,128)+pad(146,112)+a.lotus(50,122,1.15,a.PAL.day)+a.lotus(146,106,1.5,a.PAL.day);
 }
 const person=(x,y,r,skin,hair,cloth)=>'<path d="M'+(x-r*1.7)+' '+(y+r*3.1)+'C'+(x-r*1.7)+' '+(y+r*.8)+' '+(x+r*1.7)+' '+(y+r*.8)+' '+(x+r*1.7)+' '+(y+r*3.1)+'Z" fill="'+cloth+'"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+skin+'"/><path d="M'+(x-r)+' '+y+'A'+r+' '+r+' 0 0 1 '+(x+r)+' '+y+'C'+(x+r*.5)+' '+(y-r*.55)+' '+(x-r*.4)+' '+(y-r*.5)+' '+(x-r)+' '+y+'Z" fill="'+hair+'"/>';
 const phone=(x,y,w,h,inside)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="#471623"/><rect x="'+(x+3)+'" y="'+(y+4)+'" width="'+(w-6)+'" height="'+(h-8)+'" rx="3" fill="#bbd9db"/>'+inside;
 function wayPicture(way){
  const a=art();
  if(way==='phone')return person(24,20,9,'#c98a5e','#3a1c1c','#ef946b')+person(76,20,9,'#a9683f','#2b1414','#4faf69')+phone(38,26,24,32,'<circle cx="50" cy="42" r="6" fill="#f3ce88"/>');
  if(way==='call')return phone(14,6,30,52,person(29,24,7,'#c98a5e','#eee6dc','#a53c5b'))+phone(58,6,30,52,person(73,24,7,'#a9683f','#2b1414','#ea8a66'));
  return '<rect x="16" y="4" width="70" height="38" rx="5" fill="#471623"/><rect x="20" y="8" width="62" height="30" rx="2" fill="#f3ce88"/><g transform="translate(51 34) scale(.55)">'+a.petal(0,0,-40,34,8,'#e36a95')+a.petal(0,0,40,34,8,'#e36a95')+a.petal(0,0,0,36,9,'#fde5eb')+'</g>'+person(26,46,6,'#a9683f','#2b1414','#3458b8')+person(51,46,6,'#c98a5e','#3a1c1c','#4faf69')+person(76,46,6,'#a9683f','#2b1414','#a53c5b');
 }
 function scene(game){
  const a=art(),rays=c=>'<g opacity=".5">'+a.times(14,i=>a.petal(195,150,-91+i*14,330,26,c))+'</g>',tickets=(x,y,r,s)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+') translate(-100 -90)">'+a.ticket+'</g>';
  const back=(c,r,body)=>'<svg class="pg-back" viewBox="0 0 390 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect x="-800" width="2000" height="250" fill="'+c+'"/>'+rays(r)+body+'</svg>';
  if(GAMES[game].size)return back(game==='moksha'?'#7f3130':'#529593',game==='moksha'?'#a24a45':'#5fa3a0','')+'<svg class="pg-board" data-board="'+GAMES[game].size+'" aria-hidden="true" focusable="false"></svg>';
  if(game==='guess')return back('#1f4a5c','#2f6678','<g transform="translate(95 28) scale(1.02)">'+a.feather+'</g>')+['conch','modak','flute','chakra'].map(n=>'<img class="pg-clue pg-'+n+'" src="/clues/'+n+'.webp" alt="" width="84" height="84">').join('');
  return back('#9a4a2c','#b9643c',tickets(90,108,-12,.95)+tickets(302,104,14,.95)+tickets(196,118,4,1.15));
 }
 const PLAY='<svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
 const faceOf=(p,who)=>{const x=who.people.find(y=>y.id===p.id),piece=PIECES[p.token][0];return x?.picture?'<img src="/faces/'+esc(x.picture)+'.svg" alt="" width="46" height="46"><i aria-hidden="true">'+piece+'</i>':'<em aria-hidden="true">'+piece+'</em>';};
 const shown=(p,who,i)=>{const x=who.people.find(y=>y.id===p.id);return x?(x.child||!p.name?x.name:p.name):p.name||'Player '+(i+1);};
 const code=c=>String(c).slice(0,3)+' '+String(c).slice(3);

 // The words on the big button.
 function button(game,s,who,profile,again){
  if(s.way!=='phone'&&!profile?.signedIn)return profile?.googleEnabled?['Sign in to host','Hosts are 18 or older. Others just use the code.']:['Hosting is not available','Google sign-in is off right now.',true];
  if(s.way==='phone'&&game==='guess')return ['Play Today’s five','Five questions, about two minutes'];
  if(s.way!=='phone')return [again?'Open the room again':'Open the room',s.way==='hall'?'Then show the code on the big screen':'Then send the link to your family'];
  return again?[who.child?'Play again, '+who.child.name:'Play again',who.child?who.child.name+'’s own last game':'Same as last time']:['Start the game',profile?.signedIn||who.child?'Saved for next time':'No sign-in needed'];
 }
 function view({game,s,who,profile,again,open}){
  const g=GAMES[game],[title,note,off]=button(game,s,who,profile,again);
  const tile=([k,x])=>{const ok=allowed(k,who);return '<label class="pg-tile pg-t-'+k+(ok?'':' pg-off')+'"><input type="radio" name="game" value="'+k+'"'+(k===game?' checked':'')+(ok?'':' disabled')+'><span class="pg-art">'+svg('0 0 200 170',picture(k))+'</span><b>'+x.name+(ok?'':'<small>With an adult</small>')+'</b></label>';};
  const way=([k,name])=>'<label class="pg-way"><input type="radio" name="way" value="'+k+'"'+(k===s.way?' checked':'')+(g.ways.includes(k)?'':' disabled')+'>'+svg('0 0 100 62',wayPicture(k))+'<b>'+name+'</b></label>';
  const people='<div class="pg-people" role="group" aria-label="Players">'+s.players.map((p,i)=>'<button type="button" class="pg-person" data-person="'+i+'" aria-label="'+esc(shown(p,who,i))+', '+PIECES[p.token][1]+' piece. Change">'+faceOf(p,who)+'<span>'+esc(shown(p,who,i))+'</span></button>').join('')
   +(s.players.length===1?'<span class="pg-person"><em aria-hidden="true">🤖</em><span>Computer</span></span>':'')+(s.players.length<MOST?'<button type="button" class="pg-person" data-person="add" aria-label="Add a player"><u aria-hidden="true">+</u><span>Add</span></button>':'')+'</div>';
  const fact=(a,b)=>'<div><dt>'+a+'</dt><dd>'+esc(b)+'</dd></div>',change='<button type="button" class="pg-change" data-options>Change</button>';
  const facts=s.way==='phone'?(g.size?people:'<p class="pg-five">The same five clues for everyone, new every day. Pass the phone around.</p>')
   :'<div class="pg-facts"><dl>'+(g.size?fact('Players','Up to '+s.seats)+fact('Your piece',PIECES[s.token][0]+' '+PIECES[s.token][1]):game==='guess'?fact('Questions',s.rounds)+fact('Time for each',s.seconds+' seconds'):fact('Winners per prize',s.winners)+fact('Guess first',s.guessing?'Yes':'No'))+'</dl>'+change+'</div>';
  return '<form class="pg'+(who.child?' pg-kid':'')+'" id="play-start" data-game="'+game+'" novalidate><h1 id="pg-title">Choose a game</h1>'+(open?'<a class="pg-open" href="'+esc(open.url)+'"><span>'+esc(open.text)+'</span><b>Open</b></a>':'')
   +'<div class="pg-tiles" role="radiogroup" aria-labelledby="pg-title">'+Object.entries(GAMES).map(tile).join('')+'</div>'
   +'<div class="pg-main"><div class="pg-hero">'+scene(game)+'<svg class="pg-hill" viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 41V24Q195 -18 390 24V41Z" fill="currentColor"/></svg></div>'
   +'<div class="pg-body"><div class="pg-name"><h2>'+g.name+'</h2>'+(s.way==='phone'&&g.size?'<button type="button" class="pg-change" data-options>Options</button>':'')+'</div><p>'+g.about+(g.size&&s.exact?' Exact roll to finish.':'')+'</p><h3 id="pg-who">Who’s playing?</h3>'+(who.child?'':'<div class="pg-ways" role="radiogroup" aria-labelledby="pg-who">'+Object.entries(WAYS).map(way).join('')+'</div>')+facts
   +'<div class="pg-go"><button type="submit" class="pg-start"'+(off?' disabled':'')+'><span><strong>'+esc(title)+'</strong><small>'+esc(note)+'</small></span><i>'+PLAY+'</i></button></div></div></div></form><dialog class="pg-sheet" aria-labelledby="pg-sheet-title"></dialog>';
 }

 /* The live page */
 let on=null;
 async function start({app,profile,api,below,notify,tambola}){
  const mine=on={},get=p=>api(p).catch(()=>null);
  app.innerHTML='<h1 class="pg-wait">Choose a game</h1>';app.setAttribute('aria-busy','true');
  const [family,boards,quiz]=await Promise.all([profile?.signedIn||window.SanatanPlayer.child?get('/family'):null,get('/moksha'),get('/bhagwan')]);
  if(on!==mine)return;
  const who=whoIs(profile,family),saved=read(who),asked=new URLSearchParams(location.search),setups={};
  let game=[asked.get('game'),saved.game,'moksha'].find(g=>g&&allowed(g,who)),busy=false;
  const setup=()=>setups[game]??=structuredClone(setupFor(game,saved,who));
  if(asked.get('way')&&!who.child&&GAMES[game].ways.includes(asked.get('way')))setup().way=asked.get('way');
  // Games already going, so nobody starts a second one by mistake.
  const local=(boards?.rooms||[]).filter(r=>r.mode!=='online'),title=r=>r.size===28?'Lotus Pond':'Moksha Patam',host=profile?.hosting;
  const going=[...(host?[{text:'Your '+host.name+' room '+code(host.code)+' is open',url:host.url}]:[]),
   ...local.map(r=>({text:title(r)+' is not finished',url:'/play/moksha-patam?room='+r.code})),
   ...(boards?.rooms||[]).filter(r=>r.mode==='online'&&r.code!==host?.code).map(r=>({text:title(r)+' room '+code(r.code),url:'/play/moksha-patam?room='+r.code})),
   ...(quiz?.rooms||[]).filter(r=>r.status!=='finished'&&r.code!==host?.code).map(r=>({text:'Guess the Bhagwan room '+code(r.code),url:'/play/guess-the-bhagwan?join='+r.code}))];
  const again=()=>Boolean(saved.setups[game])&&JSON.stringify(saved.setups[game])===JSON.stringify(setup());
  app.innerHTML='<div id="play-now"></div><div class="pg-below"><svg class="pg-edge" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 41V24C180 4 380 4 600 20S1020 34 1200 12V41Z" fill="currentColor"/></svg><div class="pg-in">'+(going.length>1?'<section class="card" id="open-games"><h2>Games you have open</h2><ul class="list">'+going.map(x=>'<li class="row between"><span>'+esc(x.text)+'</span><a class="secondary" href="'+esc(x.url)+'">Open</a></li>').join('')+'</ul></section>':'')+below+'</div></div>';
  const box=app.querySelector('#play-now');
  function paint(focus){
   box.innerHTML=view({game,s:setup(),who,profile,again:again(),open:host||going.length<2?going[0]:{text:'You have '+going.length+' games open',url:'#open-games'}});document.body.dataset.playGame=game;
   const board=box.querySelector('[data-board]');if(board&&window.SanatanMokshaBoards)window.SanatanMokshaBoards.draw(board,Number(board.dataset.board),boards?.boards?.[board.dataset.board]||[]);
   if(focus)box.querySelector(focus)?.focus({preventScroll:true});
  }
  const keep=()=>{saved.game=game;saved.setups[game]=structuredClone(setup());try{localStorage.setItem(window.SanatanPlayer.key('sg-play'),JSON.stringify(saved));}catch{}};

  /* Small sheets for a player and for the game's options */
  const field=(label,body)=>'<label class="label">'+label+body+'</label>',options=(name,list,value)=>'<select name="'+name+'">'+list.map(([v,t])=>'<option value="'+v+'"'+(String(v)===String(value)?' selected':'')+'>'+t+'</option>').join('')+'</select>';
  const check=(name,value,label,about)=>'<label class="check-setting"><input type="checkbox" name="'+name+'"'+(value?' checked':'')+'><span><strong>'+label+'</strong><small class="muted">'+about+'</small></span></label>';
  function sheet(title,body,save,done,back){
   const d=box.querySelector('dialog');
   d.innerHTML='<form class="stack" method="dialog"><h2 id="pg-sheet-title">'+title+'</h2>'+body+'<div class="row"><button type="submit" class="primary" value="ok">'+save+'</button><button type="button" class="secondary" data-close>Cancel</button></div></form>';
   d.querySelector('[data-close]').addEventListener('click',()=>d.close());
   d.querySelector('form').addEventListener('submit',e=>{e.preventDefault();done(new FormData(e.target));d.close();paint(back);});
   d.addEventListener('close',()=>box.querySelector(back)?.focus({preventScroll:true}),{once:true});d.showModal();return d;
  }
  const pieces=(s,now)=>{const used=s.players.map(p=>p.token).filter(t=>t!==now);return '<fieldset class="pg-pieces"><legend>Playing piece</legend>'+Object.entries(PIECES).map(([id,[icon,name]])=>'<label><input type="radio" name="token" value="'+id+'"'+(id===now?' checked':'')+(used.includes(id)?' disabled':'')+' aria-label="'+name+'"><span aria-hidden="true">'+icon+'</span></label>').join('')+'</fieldset>';};
  const nameField=(value,hint)=>field('Name','<input name="name" maxlength="32" autocomplete="off" value="'+esc(value)+'" placeholder="'+esc(hint)+'">');
  function editPerson(i){
   const s=setup(),p=s.players[i],x=who.people.find(y=>y.id===p.id),back='[data-person="'+i+'"]';
   const d=sheet(esc(shown(p,who,i)),(x?.child?'':nameField(p.name,x?.plays||'Player '+(i+1)))+pieces(s,p.token)+(s.players.length>1?'<button type="button" class="quiet" data-remove>Remove from this game</button>':''),'Save',f=>{p.token=f.get('token')||p.token;if(!x?.child)p.name=text(f.get('name'),32);},back);
   d.querySelector('[data-remove]')?.addEventListener('click',()=>{s.players.splice(i,1);d.close();paint('[data-person="add"]');});
  }
  function addPerson(){
   const s=setup(),left=who.people.filter(x=>!s.players.some(p=>p.id===x.id)),token=freePiece(s.players),back='[data-person="add"]',n=s.players.length;
   const d=sheet('Add a player',(left.length?'<div class="pg-people">'+left.map(x=>'<button type="button" class="pg-person" data-add="'+esc(x.id)+'">'+(x.picture?'<img src="/faces/'+esc(x.picture)+'.svg" alt="" width="46" height="46">':'<em aria-hidden="true">🙂</em>')+'<span>'+esc(x.name)+'</span></button>').join('')+'</div><p class="muted">Or someone else:</p>':'')+nameField('','Player '+(n+1))+pieces(s,token),'Add',f=>{s.players.push({id:'',name:text(f.get('name'),32),token:f.get('token')||token});},back);
   d.querySelectorAll('[data-add]').forEach(b=>b.addEventListener('click',()=>{const x=left.find(y=>y.id===b.dataset.add);s.players.push({id:x.id,name:'',token:freePiece(s.players,x.picture)});d.close();paint(back);}));
  }
  function editOptions(){
   const s=setup(),g=GAMES[game],away=s.way!=='phone',pick=Object.entries(PIECES).map(([k,[i,n]])=>[k,i+' '+n]),my=()=>field('Your name','<input name="name" maxlength="32" autocomplete="off" value="'+esc(s.name)+'" placeholder="'+esc(who.host)+'">');
   const body=g.size?(away?my()+field('Your playing piece',options('token',pick,s.token))+field('How many can play',options('seats',[2,3,4,5,6].map(n=>[n,n]),s.seats)):'')+check('exact',s.exact,'Exact roll to finish','Needs the exact number to reach the last square. It makes the game longer.')
    :game==='guess'?my()+field('Questions',options('rounds',ROUNDS.map(n=>[n,n]),s.rounds))+field('Time for each question',options('seconds',SECONDS.map(n=>[n,n+' seconds']),s.seconds))
    :field('Event or game name','<input name="title" maxlength="40" autocomplete="off" value="'+esc(s.title)+'">')+field('Winners for each prize','<input name="winners" type="number" min="1" max="20" step="1" inputmode="numeric" value="'+s.winners+'">')+check('guessing',s.guessing,'Tap to guess before reveal','Correct guesses are marked when the answer is revealed.');
   sheet(g.name,body,'Save',f=>{
    if(f.has('name'))s.name=text(f.get('name'),32);if(f.has('token'))s.token=f.get('token');if(f.has('seats'))s.seats=Number(f.get('seats'));if(f.has('rounds'))s.rounds=Number(f.get('rounds'));if(f.has('seconds'))s.seconds=Number(f.get('seconds'));
    if(g.size)s.exact=f.has('exact');if(game==='tambola'){s.title=text(f.get('title'),40)||'Bhakti Tambola';s.winners=whole(Number(f.get('winners')),1,20,s.winners);s.guessing=f.has('guessing');}
   },'[data-options]');
  }
  // The server keeps at most two unfinished games on one phone. Ask before ending one.
  async function tooMany(retry){
   const games=(await Promise.all(local.map(r=>get('/moksha/'+r.code)))).filter(Boolean);
   if(games.length<2){local.splice(0,local.length,...games);return retry();}
   const about=r=>title(r)+', '+r.players.map(p=>esc(p.name)+' on '+p.position).join(', ');
   sheet('Two games are not finished','<p>End one to start a new game, or cancel and finish them first.</p><fieldset class="pg-pick"><legend>Which one should end?</legend>'+games.map((r,i)=>'<label class="check-setting"><input type="radio" name="end" value="'+r.code+'"'+(i?'':' checked')+'><span>'+about(r)+'</span></label>').join('')+'</fieldset>','End it and start',async f=>{
    const r=games.find(x=>x.code===f.get('end'));
    try{await api('/moksha/'+r.code,{action:'end',revision:r.revision});local.splice(local.findIndex(x=>x.code===r.code),1);await retry();}catch(e){notify(e.message);}
   },'.pg-start');
  }
  async function go(){
   if(busy)return;const s=setup(),r=request(game,s,who);keep();
   if(r.go)return location.assign(r.go);
   if(s.way!=='phone'&&!profile?.signedIn)return location.assign('/auth/google?return=%2Fplay');
   if(s.way==='phone'&&local.length>=2)return tooMany(go);
   busy=true;const b=box.querySelector('.pg-start');b.disabled=true;b.querySelector('strong').textContent='Starting…';
   try{
    if(r.room){await tambola(r.room);}
    else{const d=await api(r.api,r.body);window.SanatanHosting?.close();location.assign(r.url+d.code);return;}
   }catch(e){if(!window.SanatanHosting?.handle(e,go))notify(e.message);}
   busy=false;if(on===mine&&box.isConnected)paint();
  }
  box.addEventListener('submit',e=>{if(e.target.id!=='play-start')return;e.preventDefault();e.stopPropagation();void go();});
  box.addEventListener('change',e=>{
   if(e.target.form?.id!=='play-start')return;
   if(e.target.name==='game')game=e.target.value;else if(e.target.name==='way')setup().way=e.target.value;else return;
   paint('input[name="'+e.target.name+'"][value="'+e.target.value+'"]');
  });
  box.addEventListener('click',e=>{const b=e.target.closest('[data-person],[data-options]');if(!b||b.closest('dialog'))return;if('options' in b.dataset)editOptions();else if(b.dataset.person==='add')addPerson();else editPerson(Number(b.dataset.person));});
  paint();app.setAttribute('aria-busy','false');
 }
 // Coming back with the browser's back button can show the page as it was left, so read everything again.
 window.addEventListener?.('pageshow',e=>{if(e.persisted&&document.getElementById('play-start'))location.reload();});
 Object.assign(window.SanatanPlayPage,{start,stop(){on=null;delete document.body.dataset.playGame;}});
})();
