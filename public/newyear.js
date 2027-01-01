'use strict';
// New Year on Home, and the card maker at /new-year. Names and wishes stay in the browser: nothing is sent to the server.
(()=>{
 const EVE='2026-12-31',DAY='2027-01-01',CARDS_UNTIL='2027-01-07';
 const COLORS=['#F5A623','#FFD27A','#E8672A','#FFC1D3','#8FD0B4','#FFF6E6'];
 const today=()=>window.SanatanDay.today();
 const calm=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const face=(x,y,s=1,ink='#33201a')=>'<g transform="translate('+x+' '+y+') scale('+s+')"><circle cx="-34" r="9" fill="'+ink+'"/><circle cx="34" r="9" fill="'+ink+'"/><circle cx="-31" cy="-3" r="3" fill="#fff"/><circle cx="37" cy="-3" r="3" fill="#fff"/><path d="M-18 14Q0 36 18 14" fill="none" stroke="'+ink+'" stroke-width="7" stroke-linecap="round"/><ellipse cx="-56" cy="18" rx="14" ry="9" fill="#ff8f8f" opacity=".6"/><ellipse cx="56" cy="18" rx="14" ry="9" fill="#ff8f8f" opacity=".6"/></g>';
 const hat=(x,y,s,turn,a,b)=>'<g transform="translate('+x+' '+y+') rotate('+turn+') scale('+s+')"><path d="M-46 0L0 -110L46 0Q0 18 -46 0z" fill="'+a+'"/><path d="M-32 -34L26 -48L36 -24L-42 -8z" fill="'+b+'"/><circle cy="-112" r="16" fill="#fff6e6"/></g>';
 // A fixed scatter, so a card looks the same in the preview and in the saved picture.
 const confetti=(w,h,n,seed=7,clear=()=>false)=>{let s=seed,out='';const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const x=Math.round(r()*w),y=Math.round(r()*h),turn=Math.round(r()*180);if(clear(x,y))continue;out+='<rect x="-9" y="-5" width="18" height="10" rx="3" fill="'+COLORS[i%6]+'" transform="translate('+x+' '+y+') rotate('+turn+')"/>';}return out;};
 const laddoo=(x,y,s,a,b,turn)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><circle r="130" fill="#f0982a"/><circle cx="-30" cy="-36" r="82" fill="#f8b04a" opacity=".6"/>'+[[-88,-30],[-60,72],[12,-92],[84,-44],[92,44],[30,96],[-20,-60],[58,82]].map(([p,q])=>'<circle cx="'+p+'" cy="'+q+'" r="9" fill="#c96a12"/>').join('')+face(0,4)+hat(0,-112,1,turn,a,b)+'</g>';
 const elephant='<ellipse cx="0" cy="235" rx="150" ry="110" fill="#7f9fc4"/><ellipse cx="0" cy="250" rx="86" ry="78" fill="#a9c1dd"/><ellipse cx="-150" cy="0" rx="92" ry="116" fill="#7f9fc4"/><ellipse cx="-150" cy="6" rx="58" ry="80" fill="#f3b6c4"/><ellipse cx="150" cy="0" rx="92" ry="116" fill="#7f9fc4"/><ellipse cx="150" cy="6" rx="58" ry="80" fill="#f3b6c4"/><circle r="142" fill="#94b1d3"/><path d="M0 40C0 130 60 160 118 128C150 108 150 70 142 44" fill="none" stroke="#94b1d3" stroke-width="58" stroke-linecap="round"/><path d="M14 104l34 -14M46 134l24 -28" stroke="#7f9fc4" stroke-width="7" stroke-linecap="round"/><g fill="#33201a"><circle cx="-50" cy="-14" r="12"/><circle cx="50" cy="-14" r="12"/></g><g fill="#fff"><circle cx="-46" cy="-18" r="4"/><circle cx="54" cy="-18" r="4"/></g><ellipse cx="-84" cy="24" rx="20" ry="13" fill="#ff8f8f" opacity=".6"/><ellipse cx="86" cy="24" rx="20" ry="13" fill="#ff8f8f" opacity=".6"/><path d="M-66 44Q-44 70 -22 52" fill="none" stroke="#33201a" stroke-width="8" stroke-linecap="round"/>'+hat(0,-130,1.1,-6,'#e8672a','#ffd27a')+'<g transform="translate(150 36) rotate(28)"><path d="M-26 40L0 -70L56 -34z" fill="#e8672a"/><path d="M-14 -8L22 -56L44 -42L-20 14z" fill="#ffd27a"/><ellipse cx="28" cy="-52" rx="36" ry="13" transform="rotate(33 28 -52)" fill="#fff6e6"/></g>'+[[210,-110,'#F5A623'],[262,-60,'#FFC1D3'],[246,-150,'#8FD0B4'],[300,-120,'#FFD27A'],[190,-170,'#E8672A'],[318,-30,'#F5A623']].map(([x,y,c],i)=>'<rect x="'+x+'" y="'+y+'" width="26" height="15" rx="4" fill="'+c+'" transform="rotate('+(i*37)+' '+x+' '+y+')"/>').join('');
 const diya='<circle cy="-150" r="230" fill="#ffd27a" opacity=".14"/><circle cy="-150" r="150" fill="#ffd27a" opacity=".22"/><path d="M0 -300C70 -200 84 -120 0 -70C-84 -120 -70 -200 0 -300z" fill="#f5a623"/><path d="M0 -220C34 -160 40 -112 0 -84C-40 -112 -34 -160 0 -220z" fill="#fff1c4"/><path d="M-230 -60Q0 -14 230 -60C220 90 120 150 0 150C-120 150 -220 90 -230 -60z" fill="#d9622b"/><path d="M-230 -60Q0 -110 230 -60Q0 -14 -230 -60z" fill="#a8431a"/>'+face(0,46,1.25)+[-170,-120,120,170].map(x=>'<circle cx="'+x+'" cy="'+(Math.abs(x)>150?0:52)+'" r="13" fill="#ffd27a"/>').join('');
 const kite=(x,y,s,turn,a,b)=>'<g transform="translate('+x+' '+y+') rotate('+turn+') scale('+s+')"><path d="M0 190C60 270 -60 340 10 440" fill="none" stroke="#fff6e6" stroke-width="6"/><path d="M0 -190L150 0L0 190L-150 0z" fill="'+a+'"/><path d="M0 -190L150 0H-150z" fill="'+b+'"/>'+face(0,-6,1.05)+[[4,262],[-6,356]].map(([p,q])=>'<path transform="translate('+p+' '+q+')" d="M0 0L-34 -18V18zM0 0L34 -18V18z" fill="'+b+'"/>').join('')+'</g>';
 const petals=(n,from,step,len,wide,fill)=>Array.from({length:n},(_,i)=>'<path transform="rotate('+(from+i*step)+')" d="M0 0C'+wide+' '+-len*.35+' '+wide*.8+' '+-len*.75+' 0 '+-len+'C'+-wide*.8+' '+-len*.75+' '+-wide+' '+-len*.35+' 0 0z" fill="'+fill+'"/>').join('');
 const lotus='<ellipse cy="60" rx="330" ry="46" fill="#2f9277"/><g transform="translate(0 50)">'+petals(6,-75,30,300,96,'#f28fb0')+petals(5,-52,26,270,92,'#ffb3c9')+petals(1,0,0,250,150,'#ffd3e0')+'</g>'+face(0,-62,1.1);
 const CARDS=[
  // Painted cards: words go in the clear area at [top, height, width], with an `edge` and `glow` border. The pictures live in public/cards.
  {id:'jewel',edge:'#2a0a52',glow:'#ff6ab0',name:'Diamond 2027',picture:true,box:[1085,250,800],foot:'#ffffff'},
  {id:'diyas',edge:'#5a0f1c',glow:'#ffb03a',name:'Happy diyas',picture:true,box:[755,250,760],foot:'#4a1408',heart:'#c8102e'},
  {id:'ganesh',edge:'#5a0a14',glow:'#ffae3a',name:'Ganesha',picture:true,box:[1530,240,760],foot:'#ffffff'},
  {id:'krishna',edge:'#06263c',glow:'#3fc4ff',name:'Krishna',picture:true,box:[1530,240,760],foot:'#ffffff'},
  {id:'shiva',edge:'#16235e',glow:'#ffffff',name:'Shiva',picture:true,box:[1530,240,760],foot:'#1b2a5e',heart:'#c8102e'},
  {id:'lakshmi',edge:'#5a0a46',glow:'#ffc0dc',name:'Maa Lakshmi',picture:true,box:[1530,240,760],foot:'#ffffff'},
  {id:'lotus',edge:'#04302e',glow:'#4fe0b0',name:'Lotus lake',picture:true,box:[1060,250,800],foot:'#ffffff'},
  {id:'sunrise',edge:'#5a1230',glow:'#ffb060',name:'Temple sunrise',picture:true,box:[1530,240,700],foot:'#ffffff'},
  {id:'laddoo',edge:'#6a1c14',glow:'#ffffff',name:'Laddoo party',from:'#fff1d6',to:'#ffc9a3',ink:'#5a1a22',soft:'#8a2f0c',heart:'#d3213c',art:laddoo(290,790,1.05,'#0b5d66','#8fd0b4',-10)+laddoo(800,800,1,'#5a1a22','#ffc1d3',12)+laddoo(545,700,1.2,'#e8672a','#ffd27a',0)},
  {id:'kites',edge:'#0a3f56',glow:'#ffffff',name:'Kite friends',from:'#bfe7ee',to:'#fff1d6',ink:'#5a1a22',soft:'#0b5d66',heart:'#d3213c',art:'<circle cx="540" cy="960" r="150" fill="#ffd27a"/>'+kite(320,680,.95,-14,'#e8672a','#f5a623')+kite(770,660,.95,14,'#c9447a','#ffa9c4')}
 ];
 const WISHES=[['May Bhagwan bless your family with joy, health and peace.'],['May your year be as sweet as laddoos!'],['Wishing your family light, laughter and good health.'],['New year, new stories, same big family hug!'],['नए साल की ढेर सारी शुभकामनाएँ!','hi']];
 const svg=(w,h,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
 // Cards fill a phone screen like a WhatsApp Status. The words sit clear of the app's own buttons above and below.
 const TOP=270;
 const scene=c=>'<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="'+c.from+'"/><stop offset="1" stop-color="'+c.to+'"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#bg)"/>'+confetti(1080,1920,130,7,(x,y)=>x>60&&x<1020&&(y>TOP+50&&y<TOP+390||y>TOP+1040&&y<TOP+1350))+'<g transform="translate(0 '+TOP+')">'+c.art+'</g>';

 /* Party popper: a short burst over the page, started by the Home tile */
 let frame=0;
 function pop(origin){
  if(calm())return;document.querySelector('.ny-pop')?.remove();cancelAnimationFrame(frame);
  const canvas=document.createElement('canvas'),box=origin?.getBoundingClientRect(),w=canvas.width=innerWidth,h=canvas.height=innerHeight,c=canvas.getContext('2d');if(!c)return;
  canvas.className='ny-pop';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
  const left=box?box.left:0,right=box?box.right:w,y=box?Math.min(box.bottom,h):h;
  const bits=Array.from({length:140},(_,i)=>{const side=i%2,speed=420+Math.random()*620,angle=(side?-1:1)*(.15+Math.random()*.75);return {x:side?right-12:left+12,y,vx:Math.sin(angle)*speed*.75,vy:-Math.cos(angle)*speed,turn:Math.random()*6,spin:(Math.random()-.5)*12,color:COLORS[i%6],round:i%5===0};});
  const start=performance.now();let last=start;
  const draw=now=>{const dt=Math.min(.05,(now-last)/1000),age=(now-start)/1000;last=now;c.clearRect(0,0,w,h);
   if(age>4){canvas.remove();return;}
   c.globalAlpha=Math.max(0,Math.min(1,4-age));
   for(const b of bits){b.vy+=620*dt;b.vx*=1-.9*dt;if(b.vy>190)b.vy=190;b.x+=b.vx*dt;b.y+=b.vy*dt;b.turn+=b.spin*dt;c.save();c.translate(b.x,b.y);c.rotate(b.turn);c.fillStyle=b.color;if(b.round){c.beginPath();c.arc(0,0,5,0,7);c.fill();}else c.fillRect(-6,-3.5,12,7);c.restore();}
   frame=requestAnimationFrame(draw);};
  frame=requestAnimationFrame(draw);
 }

 /* Home tile */
 const art=body=>'<svg class="kites" aria-hidden="true" viewBox="0 0 390 330" preserveAspectRatio="xMaxYMid slice">'+body+'</svg>';
 const links='<div class="ny-actions"><a class="sun-button" href="/new-year">Make a New Year card</a>';
 function hero(){
  const day=today();
  if(day===EVE)return '<section class="today-hero ny-hero ny-eve">'+art('<g transform="scale(.5)">'+confetti(780,300,40,11,x=>x<520)+'</g><g transform="translate(318 190) scale(.24)">'+diya+'</g>')+'<p class="today-label">New Year’s Eve</p><h1>Goodbye 2026, hello 2027!</h1><p class="today-copy ny-count" role="timer">Counting down to midnight</p>'+links+'<a class="ny-link" href="/play/today">Play Today’s five</a></div><p class="small">Cards are free to share. No sign-in.</p></section>';
  if(day===DAY)return '<section class="today-hero ny-hero">'+art('<g transform="scale(.5)">'+confetti(780,660,60,11,x=>x<520)+'</g><g transform="translate(306 178) scale(.2)">'+elephant+'</g>')+'<p class="today-label">January 1, 2027</p><h1>Happy New Year!</h1><p class="today-copy"><span lang="hi">नए साल की शुभकामनाएँ!</span> May your home be full of light, laughter and laddoos.</p>'+links+(calm()?'':'<button type="button" class="ny-link" data-ny-pop>Pop again 🎉</button>')+'<a class="ny-link" href="/play/today">Play Today’s five</a></div></section>';
  return '';
 }
 // The moment the visitor's own day becomes January 1, whatever zone SanatanDay follows.
 function midnight(){let lo=Date.now(),hi=lo+26*3600000;while(hi-lo>250){const mid=(lo+hi)/2;if(window.SanatanDay.today(new Date(mid))>=DAY)hi=mid;else lo=mid;}return hi;}
 let timer=0,popped=false;
 function celebrate(){if(popped)return;popped=true;pop(document.querySelector('.ny-hero'));}
 function start(){
  clearInterval(timer);const day=today();if(day===DAY){celebrate();return;}if(day!==EVE)return;const end=midnight();
  const tick=()=>{const tile=document.querySelector('.ny-eve');if(!tile){clearInterval(timer);return;}
   if(today()===DAY){clearInterval(timer);tile.outerHTML=hero();window.SanatanUI?.announce('Happy New Year!');celebrate();return;}
   const s=Math.max(0,Math.ceil((end-Date.now())/1000)),two=n=>String(n).padStart(2,'0');tile.querySelector('.ny-count').innerHTML='<b>'+two(Math.floor(s/3600))+':'+two(Math.floor(s/60)%60)+':'+two(s%60)+'</b> until midnight';};
  tick();timer=setInterval(tick,1000);
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ny-pop]');if(b){pop(b.closest('.ny-hero'));window.SanatanSound?.play('win');}});
 window.SanatanNewYear={hero,start,cardsOpen:()=>today()<=CARDS_UNTIL};

 /* Card maker */
 if(location.pathname!=='/new-year')return;
 const app=document.getElementById('site-app'),status=document.getElementById('site-status'),URL_='https://sanatan.games/new-year';
 const state={card:CARDS[0],wish:0,own:'',name:''},pictures=new Map();let file=null,turn=0,wait=0;
 const say=t=>{status.textContent=t;};
 const words=()=>state.wish<0?(state.own.trim()||'Happy New Year!'):WISHES[state.wish][0];
 const picture=c=>{if(!pictures.has(c.id))pictures.set(c.id,(async()=>{const i=new Image();i.src=c.picture?'/cards/'+c.id+'.webp':'data:image/svg+xml,'+encodeURIComponent(svg(1080,1920,scene(c)));await i.decode();return i;})());return pictures.get(c.id);};
 const canShare=(()=>{try{return Boolean(navigator.canShare?.({files:[new File(['x'],'card.png',{type:'image/png'})]}));}catch{return false;}})();
 app.innerHTML='<p class="back-link"><a href="/">← Home</a></p><h1>Make a New Year card</h1><p>Pick a card, add your name and share it. Free, with no sign-in.</p><div class="ny-maker"><canvas id="ny-card" width="1080" height="1920" role="img"></canvas><div class="ny-form"><section><h2 id="ny-cards">Pick a card</h2><div class="ny-cards" role="group" aria-labelledby="ny-cards">'+CARDS.map(c=>'<button type="button" data-card="'+c.id+'" aria-label="'+c.name+'"><img alt="" width="108" height="192" src="'+(c.picture?'/cards/'+c.id+'-small.webp':'data:image/svg+xml,'+encodeURIComponent(svg(1080,1920,scene(c))))+'"></button>').join('')+'</div></section><section><h2 id="ny-wishes">Choose a wish</h2><div class="ny-wishes" role="group" aria-labelledby="ny-wishes">'+WISHES.map((w,i)=>'<button type="button" data-wish-line="'+i+'"'+(w[1]?' lang="'+w[1]+'"':'')+'>'+w[0]+'</button>').join('')+'<button type="button" data-wish-line="-1">Write my own</button></div><div id="ny-own" hidden><label class="label" for="ny-text">Your wish</label><input id="ny-text" maxlength="90" autocomplete="off"></div></section><section><label class="label" for="ny-name">From (optional)</label><input id="ny-name" maxlength="30" autocomplete="off" placeholder="The Sharma family"></section><div class="stack">'+(canShare?'<button type="button" class="whatsapp wide-action" id="ny-share">Share my card on WhatsApp or anywhere</button>':'')+'<button type="button" class="'+(canShare?'secondary':'primary')+' wide-action" id="ny-save">Save the picture</button>'+(canShare?'':'<button type="button" class="whatsapp wide-action" id="ny-wa">Send the wish as a WhatsApp message</button>')+'</div><p class="small muted">'+(canShare?'Tap share, choose WhatsApp, then My status or a family chat. Your card is posted as a full picture.':'Save the picture to post it on WhatsApp Status, Instagram or Facebook.')+' Your name and wish stay on this device until you share them.</p></div></div>';
 app.setAttribute('aria-busy','false');
 const canvas=document.getElementById('ny-card'),c=canvas.getContext('2d');
 function fit(text,size,weight,family,width){c.font=weight+' '+size+'px '+family;while(size>28&&c.measureText(text).width>width){size-=2;c.font=weight+' '+size+'px '+family;}}
 function lines(text,width){const out=[];let row='';for(const word of text.split(/\s+/)){let rest=word;if(row&&c.measureText(row+' '+rest).width<=width){row+=' '+rest;continue;}if(row)out.push(row);while(c.measureText(rest).width>width){let n=rest.length;while(n>1&&c.measureText(rest.slice(0,n)).width>width)n--;out.push(rest.slice(0,n));rest=rest.slice(n);}row=rest;}if(row)out.push(row);return out;}
 function heart(x,y,color){c.save();c.translate(x,y);c.fillStyle=color;c.beginPath();c.moveTo(0,16);c.bezierCurveTo(-34,-6,-18,-28,0,-12);c.bezierCurveTo(18,-28,34,-6,0,16);c.fill();c.restore();}
 // Letters with a border and no panel behind: a soft glow, a dark edge, a thin gold line, then the fill.
 function lettering(text,x,y,size,card,fill){
  c.save();c.lineJoin='round';c.strokeStyle=card.edge;c.lineWidth=size*.34;c.shadowColor=card.glow;c.shadowBlur=size*.6;c.strokeText(text,x,y);
  c.shadowColor='transparent';c.strokeStyle='#ffc34d';c.lineWidth=size*.15;c.strokeText(text,x,y);c.strokeStyle=card.edge;c.lineWidth=size*.07;c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y);c.restore();
 }
 async function paint(){
  const mine=++turn,card=state.card,text=words(),name=state.name.trim();file=null;
  app.querySelectorAll('[data-card]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.card===card.id)));app.querySelectorAll('[data-wish-line]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.wishLine)===state.wish)));document.getElementById('ny-own').hidden=state.wish>=0;
  canvas.setAttribute('aria-label',card.name+' card. Happy New Year 2027. '+text+(name?' From '+name:''));
  const head='"Baloo 2",Mukta,sans-serif',body='Mukta,"Baloo 2",sans-serif';
  const [image]=await Promise.all([picture(card),document.fonts.load('700 80px "Baloo 2"','Happy 2027'),document.fonts.load('700 50px Mukta',text+name+'a')].map(p=>p.catch(()=>null)));if(mine!==turn)return;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1080,1920);if(image)c.drawImage(image,0,0,1080,1920);c.textAlign='center';c.textBaseline='alphabetic';
  const [top,height,width]=card.box||[TOP+1120,230,1000],room=Math.max(width-20,card.id==='sunrise'?700:780);let size,rows;
  if(!card.picture){c.fillStyle=card.ink;fit('Happy New Year',132,700,head,960);c.fillText('Happy New Year',540,TOP+180);c.fillStyle=card.soft;c.font='700 190px '+head;c.fillText('2027',540,TOP+360);}
  size=card.box?60:62;while(true){c.font='700 '+size+'px '+head;rows=lines(text,room);if(rows.length<=2||size<=42)break;size-=2;}
  rows=rows.slice(0,3);const step=size*1.24,tall=rows.length*step+(name?62:0);let y=top+(height-tall)/2+size*.9;
  for(const row of rows){lettering(row,540,y,size,card,'#fffaf0');y+=step;}
  if(name){fit('From '+name,48,700,head,room);lettering('From '+name,540,y+8,48,card,'#ffe08a');}
  c.fillStyle=card.foot||card.ink;c.font='700 38px '+body;c.fillText('https://sanatan.games',514,1868);heart(514+c.measureText('https://sanatan.games').width/2+34,1856,card.heart||'#ff5d73');
  // The picture is ready before the tap, because phones only open the share sheet straight from a tap.
  canvas.toBlob(blob=>{if(mine!==turn||!blob)return;file=new File([blob],'happy-new-year-2027.png',{type:'image/png'});},'image/png');
 }
 const message=()=>({text:'Happy New Year 2027! 🎉 '+(words()==='Happy New Year!'?'':words())+(state.name.trim()?'\nFrom '+state.name.trim():'')+'\n',url:URL_+' ❤'});
 app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.card){state.card=CARDS.find(x=>x.id===b.dataset.card);void paint();}
  else if(b.dataset.wishLine){state.wish=Number(b.dataset.wishLine);void paint();if(state.wish<0)document.getElementById('ny-text').focus();}
  else if(b.id==='ny-share'){// Only the picture: with text or a link, WhatsApp can post a link preview in place of the card.
   if(!file){say('Your card is almost ready. Please tap again.');return;}navigator.share({files:[file]}).catch(x=>{if(x.name!=='AbortError')say('Sharing did not open. Save the picture instead.');});}
  else if(b.id==='ny-save'){if(!file){say('Your card is almost ready. Please tap again.');return;}window.SanatanShare.save(file,say);}
  else if(b.id==='ny-wa')window.SanatanShare.whatsapp(message());});
 app.addEventListener('input',e=>{if(e.target.id==='ny-name')state.name=e.target.value;else if(e.target.id==='ny-text')state.own=e.target.value;else return;file=null;clearTimeout(wait);wait=setTimeout(paint,150);});
 void paint();
})();
