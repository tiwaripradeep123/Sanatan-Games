'use strict';
// New Year Sankalp at /sankalp, and its tile on Home. The promise, name and flowers stay in this browser: nothing is sent to the server.
(()=>{
 const KEY=window.SanatanPlayer?.key('sg-sankalp')||'sg-sankalp',FROM='2026-12-31',START='2027-01-01',UNTIL='2027-01-14',MOST=108;
 // Year-long resolutions for grown-ups: [button, words for one person, words for a family, icon, link shown under the plant]
 const PROMISES={
  move:['Get fit','exercise four days a week','exercise together four days a week','<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'],
  food:['Eat healthier','cook and eat fresh food at home','cook and eat fresh food at home','<path d="M12 8c-3-2.500-8-1-8 5 0 4 3 8 5.500 8 1 0 1.500-.5 2.500-.5s1.500.5 2.500.5C17 21 20 17 20 13c0-6-5-7.500-8-5z"/><path d="M12 8c0-3 1-5 3-6"/>'],
  sleep:['Sleep better','go to bed on time','go to bed on time','<path d="M3 6v13M3 16h18v3M21 16v-2a4 4 0 0 0-4-4h-6v6"/><circle cx="7" cy="12" r="2"/>'],
  checkup:['Get a health check-up','get a full health check-up','get our health check-ups','<path d="M12 20C4 15 3 11 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 2-1 6-9 11z"/><path d="M5 12h4l2-3 2 5 1.500-2H19"/>'],
  money:['Save more money','save a part of every paycheck','save some money every month','<circle cx="12" cy="12" r="9"/><path d="M8.500 7.500h7M8.500 10.500h7M9 7.500c6 0 6 6 0 6l5 4"/>'],
  learn:['Learn a new skill','learn one new skill','learn one new skill together','<path d="M9 18h6M10 21h4M8 15a7 7 0 1 1 8 0z"/>'],
  read:['Read 12 books','read 12 books','read 12 books','<path d="M5 4h4v16H5zM9 4h4v16H9zM14 5l4-1 3 15-4 1z"/>'],
  screen:['Less phone time','keep my phone away after dinner','keep our phones away after dinner','<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 3l18 18"/>'],
  family:['More family time','keep one evening a week for family','keep one evening a week for us','<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.500"/><path d="M2 20c0-5 2-8 6-8s6 3 6 8M15 14c4-1 7 1 7 6"/>'],
  call:['Call my parents more','call my parents every week','call our parents every week','<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>'],
  gita:['Read the Bhagavad Gita','read the whole Bhagavad Gita','read the whole Bhagavad Gita together','<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2z"/><path d="M12 6v14"/>'],
  shloka:['Learn 12 shlokas','learn 12 shlokas by heart','learn 12 shlokas by heart','<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',['/learn/shlokas','Open shloka lessons']],
  quiet:['Meditate daily','meditate every day','meditate together every day','<path d="M12 4c4 5 4 10 0 15-4-5-4-10 0-15z"/><path d="M4 9c5 0 8 4 8 10-6 0-9-4-8-10zM20 9c-5 0-8 4-8 10 6 0 9-4 8-10z"/>',['/practice/box-breathing','Open Box Breathing']],
  pray:['Daily puja or japa','make time for puja or japa every day','do puja together every day','<path d="M12 3c3 3.5 3 6.5 0 8.5-3-2-3-5 0-8.5z"/><path d="M3 14c6 2 12 2 18 0-.8 4.500-4.500 6.500-9 6.500S3.800 18.500 3 14z"/>'],
  seva:['Do seva every month','do seva every month','do seva together every month','<path d="M12 11C8 8 8 6 8 5a2.200 2.200 0 0 1 4-1 2.200 2.200 0 0 1 4 1c0 1 0 3-4 6z"/><path d="M3 15h4l4 2h4a1.500 1.500 0 0 1 0 3h-5M15 18l5-3"/>'],
  yatra:['Go on a yatra','go on a yatra','go on a yatra together','<path d="M3 20h18M5 20v-8h14v8M7 12l5-8 5 8M12 4V2M10 20v-4h4v4"/>']
 };
 // The few shown on Home.
 const HOME=['move','food','money','read','family','call','gita','quiet'],LIMIT=5;
 // Words of choices offered on the first day and since replaced, so a plant made then keeps its promise.
 const OLD={water:'drink more water every day',diya:'light the evening diya',story:'read one story before bed',kind:'do one kind thing a day',birds:'feed the birds every morning'};
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const text=(v,most)=>typeof v==='string'?v.replace(/\s+/g,' ').slice(0,most):'';
 const today=()=>window.SanatanDay.today();
 const calm=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches;

 /* What this browser remembers: up to five resolutions, the days each was ticked, and one plant. Flowers only ever go up. */
 const number=(v,least)=>Number.isSafeInteger(v)&&v>least?v:least;
 const key=x=>x.id==='own'?'own '+x.text.toLowerCase():x.id;
 function tidy(list){
  const seen=new Set(),out=[];
  for(const x of Array.isArray(list)?list:[]){if(!x||typeof x.id!=='string')continue;const words=text(x.text,60).trim().replace(/[.\s]+$/,'');if(x.id==='own'?!words:!Object.hasOwn(PROMISES,x.id))continue;
   const item={id:x.id,text:x.id==='own'?words:'',days:number(x.days,0),last:text(x.last,10)};if(seen.has(key(item)))continue;seen.add(key(item));out.push(item);}
  return out.slice(0,LIMIT);
 }
 let memory=null;
 function read(){
  let x=memory;try{const raw=localStorage.getItem(KEY);if(raw)x=JSON.parse(raw);}catch{}
  if(!x)return null;
  const items=tidy(x.items||[Object.hasOwn(OLD,x.id)?{id:'own',text:OLD[x.id]}:{id:x.id,text:x.own}]);if(!items.length)return null;
  return {items,we:x.we===true,name:text(x.name,30),flowers:number(x.flowers,1),last:text(x.last,10)};
 }
 function write(x){memory=x;try{localStorage.setItem(KEY,JSON.stringify(x));}catch{}}
 function plantIt(choice){const old=read(),had=new Map((old?.items||[]).map(x=>[key(x),x]));write({items:tidy(choice.items).map(x=>had.get(key(x))||x),we:choice.we,name:choice.name.trim(),flowers:old?.flowers||1,last:old?.last||''});}
 // Each resolution can be ticked once a day. The first tick of the day opens a flower.
 function didIt(i){const x=read(),item=x?.items[i],day=today();if(!item||day<START||item.last===day)return false;item.last=day;item.days++;const bloom=x.last!==day;if(bloom){x.last=day;x.flowers++;}write(x);return bloom;}
 const lead=x=>'In 2027, '+(x.we?'we':'I')+' will';
 const words=(item,we)=>item.id==='own'?item.text:PROMISES[item.id][we?2:1];
 const count=n=>n===1?'Your first flower':n+' flowers';

 /* The marigold plant */
 const flower=(x,y,r,k)=>{let d='';for(let i=0;i<=k;i++){const a=i/k*Math.PI*2,p=(x+Math.cos(a)*r*.84).toFixed(1)+' '+(y+Math.sin(a)*r*.84).toFixed(1),b=(r*.27).toFixed(1);d+=i?'A'+b+' '+b+' 0 0 1 '+p:'M'+p;}return d+'Z';};
 const dot=(x,y,r)=>'M'+(x-r).toFixed(1)+' '+y.toFixed(1)+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+-2*r+' 0Z';
 const POT='<ellipse cx="180" cy="352" rx="92" ry="9" fill="#000" opacity=".16"/><path d="M112 282H248L232 340Q230 350 218 350H142Q130 350 128 340Z" fill="#d9622b"/><rect x="102" y="262" width="156" height="26" rx="10" fill="#e8773c"/><g fill="#33201a"><circle cx="160" cy="308" r="5"/><circle cx="200" cy="308" r="5"/></g><g fill="#fff"><circle cx="162" cy="306" r="1.7"/><circle cx="202" cy="306" r="1.7"/></g><path d="M170 317Q180 328 190 317" fill="none" stroke="#33201a" stroke-width="4" stroke-linecap="round"/><g fill="#ffb08f"><ellipse cx="147" cy="318" rx="8" ry="5"/><ellipse cx="213" cy="318" rx="8" ry="5"/></g>';
 function plant(total){
  const n=Math.min(total,MOST),s=n<=1?32:n<=5?25:n<=12?21:n<=27?17:n<=54?13.5:9.8,c=s*1.06;
  const k=i=>n<2?0:n<6?s*1.04/Math.sin(Math.PI/n):c*Math.sqrt(i+.6),t=i=>n<6?i/n*Math.PI*2-(n===2?0:Math.PI/2):i*2.39996-1.5,R=k(n-1),cy=262-26-s-R*.92;
  let outer='',inner='',eye='';for(let i=0;i<n;i++){const x=180+k(i)*Math.cos(t(i)),y=cy+k(i)*Math.sin(t(i));outer+=flower(x,y,s,9);inner+=flower(x,y,s*.62,7);eye+=dot(x,y,+(s*.22).toFixed(1));}
  const leaves=n?'M180 262C150 262 138 250 134 236C158 234 174 244 180 262ZM180 262C210 262 222 250 226 236C202 234 186 244 180 262Z':'M180 244C158 246 146 234 144 218C164 216 178 226 180 244ZM180 244C202 246 214 234 216 218C196 216 182 226 180 244Z';
  return (n>1?'<path d="'+flower(180,cy,R+s*1.25,14)+'" fill="#2f7d4f"/>':'')+'<path d="M180 270V'+(n?cy.toFixed(1):238)+'" stroke="#3f9a63" stroke-width="7" stroke-linecap="round"/><path d="'+leaves+'" fill="#5cb87d"/>'+(n?'<path d="'+outer+'" fill="#f28a1c"/><path d="'+inner+'" fill="#ffbf3f"/><path d="'+eye+'" fill="#c96a12"/>':'')+POT;
 }
 const picture=(n,css,label='')=>'<svg class="'+css+'" viewBox="'+(n>0&&n<6?'50 110 260 256':'0 0 360 366')+'" '+(label?'role="img" aria-label="'+esc(label)+'"':'aria-hidden="true"')+'>'+plant(n)+'</svg>';
 // A fixed scatter, kept clear of the words and the plant.
 const confetti=(w,h,n,seed,size=1)=>{const C=['#F5A623','#FFD27A','#E8672A','#FFC1D3','#8FD0B4','#FFF6E6'];let s=seed,out='';const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<n;i++){const x=Math.round(r()*w),y=Math.round(r()*h),a=Math.round(r()*180);if(x>w*.24&&x<w*.76||y<h*.2||y>h*.8)continue;out+='<rect x="-6" y="-3.5" width="12" height="7" rx="2" fill="'+C[i%6]+'" transform="translate('+x+' '+y+') rotate('+a+') scale('+size+')"/>';}return out;};
 const FALL='<svg class="sk-fall" viewBox="0 0 358 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+confetti(358,300,80,7)+'</svg>';

 /* Home tile: tap a few, then carry them to the page */
 const PICK='Pick 3 or 4 for the year.',FULL='Five is plenty. Tap one to swap it.',home=new Set();
 const plantWords=n=>n===1?'Plant my resolution':'Plant my '+n+' resolutions';
 const next=()=>{const ids=[...home].join(',');return '<div class="sk-next">'+(home.size?'<a class="sk-go" href="/sankalp?pick='+ids+'">'+plantWords(home.size)+'</a>':'')+'<a class="sk-link" href="/sankalp'+(ids?'?more=1&amp;pick='+ids:'')+'">More ideas, or write your own</a></div>';};
 function chip(b){
  const id=b.dataset.skChip,box=b.closest('.sk-choose'),full=!home.has(id)&&home.size>=LIMIT;
  if(!full){if(!home.delete(id))home.add(id);b.setAttribute('aria-pressed',String(home.has(id)));box.querySelector('.sk-next').outerHTML=next();}
  box.querySelector('[data-sk-hint]').textContent=full?FULL:PICK;
 }
 function tile(){
  const day=today(),x=read();if(day<FROM||day>UNTIL)return '';
if(x)return '<a class="sk-tile" href="/sankalp">'+picture(x.flowers,'sk-tile-plant')+'<span class="sk-tile-copy"><strong>Your resolutions are growing</strong><span>'+count(x.flowers)+'</span><span class="sk-go">See my plant</span></span></a>';
  return '<section class="sk-choose" aria-labelledby="sk-choose-title"><div class="sk-choose-head">'+picture(3,'sk-choose-plant')+'<div><h2 id="sk-choose-title">Your 2027 resolutions</h2><p data-sk-hint role="status">'+PICK+'</p></div></div><div class="sk-chips">'+HOME.map(id=>'<button type="button" data-sk-chip="'+id+'" aria-pressed="'+home.has(id)+'">'+PROMISES[id][0]+'</button>').join('')+'</div>'+next()+'</section>';
 }
 window.SanatanSankalp={tile};

 /* The page */
 if(location.pathname!=='/sankalp'){document.addEventListener?.('click',e=>{const b=e.target.closest?.('[data-sk-chip]');if(b)chip(b);});return;}
 const app=document.getElementById('site-app'),status=document.getElementById('site-status');
 const saved=read(),choice=saved?{items:saved.items,we:saved.we,name:saved.name}:{items:[],we:false,name:''};
 const canShare=(()=>{try{return Boolean(navigator.canShare?.({files:[new File(['x'],'card.png',{type:'image/png'})]}));}catch{return false;}})();
 const say=t=>{status.textContent=t;};
 let file=null,pouring=false,fresh=false;
 const icon=body=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
 const who=()=>'<div class="sk-who" role="group" aria-label="Who is it for?"><button type="button" data-we="0" aria-pressed="'+!choice.we+'">Just me</button><button type="button" data-we="1" aria-pressed="'+choice.we+'">Our family</button></div>';
 const has=id=>choice.items.some(x=>x.id===id);
 const mine=()=>choice.items.map((x,i)=>x.id==='own'?'<button type="button" data-drop="'+i+'" aria-pressed="true">'+icon(PEN)+'<span>'+esc(x.text)+'</span></button>':'').join('');
 const ready=()=>choice.items.length?'<button type="button" class="primary wide-action" data-do="say">'+plantWords(choice.items.length)+'</button>':'';
 const list=()=>'<ul class="sk-list">'+choice.items.map(x=>'<li>'+esc(words(x,choice.we))+'</li>').join('')+'</ul>';
 const PEN='<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>';
 const LOTA='<g class="sk-lota"><path d="M-30-14C-44 6-36 34 0 34S44 6 30-14z" fill="#c9772f"/><rect x="-26" y="-26" width="52" height="13" rx="6" fill="#e39a4e"/><path d="M-33 6Q0 16 33 6" fill="none" stroke="#e39a4e" stroke-width="4"/></g><g class="sk-drops" fill="#9fe0ee"><ellipse cx="203" cy="104" rx="4" ry="8"/><ellipse cx="193" cy="128" rx="4" ry="8"/><ellipse cx="186" cy="152" rx="4" ry="8"/><ellipse cx="181" cy="176" rx="4" ry="8"/></g>';
 const VIEWS={
  pick:()=>'<h1>What will you grow in 2027?</h1><p>'+PICK+'</p>'+who()+'<div class="sk-picks">'+Object.entries(PROMISES).map(([id,p])=>'<button type="button" data-pick="'+id+'" aria-pressed="'+has(id)+'">'+icon(p[3])+'<span>'+p[0]+'</span></button>').join('')+'</div><div class="sk-picks sk-mine">'+mine()+'</div><form class="sk-own"><label for="sk-own">Write your own</label><div class="sk-row"><input id="sk-own" type="text" maxlength="60" autocomplete="off" placeholder="run a half marathon"><button class="secondary">Add</button></div></form><div class="sk-ready"><p data-sk-hint role="status"></p><div>'+ready()+'</div></div>',
  say:()=>'<div class="sk-stage sk-water">'+picture(read()?.flowers||0,'sk-seed')+'<svg class="sk-pour" viewBox="0 0 358 290" aria-hidden="true">'+LOTA+'</svg></div><h1>'+lead(choice)+'</h1>'+list()
   +'<label class="sk-name">First name or family name (optional)<input id="sk-name" type="text" maxlength="30" autocomplete="off" value="'+esc(choice.name)+'"></label><p>A sankalp is a promise from the heart. Say it out loud, then pour the water.</p><button type="button" class="primary wide-action" data-do="pour">Pour the water</button><button type="button" class="sk-link" data-do="pick">Change my choices</button>',
  bloom:()=>'<div class="sk-stage sk-bloom">'+FALL+'<h1>Your sankalp is planted!</h1>'+picture(read().flowers,'sk-plant sk-pop')+'<p class="sk-verse" lang="sa">तन्मे मनः शिवसङ्कल्पमस्तु</p><p><i lang="sa-Latn">Tan me manaḥ śiva-saṅkalpam astu</i><br>May my mind be full of good resolves.</p><p class="sk-source">Shukla Yajurveda 34</p></div><button type="button" class="primary wide-action" data-do="card">Send a wish with it</button><button type="button" class="secondary wide-action" data-do="plant">Keep it to myself</button>',
  card:()=>'<h1 class="sr-only">Your wish card</h1><canvas id="sk-card" width="1080" height="1920" role="img" aria-label="'+esc('New Year Sankalp 2027. '+lead(choice)+' '+choice.items.map(x=>words(x,choice.we)).join(', ')+'. May your sankalp bloom too!'+(choice.name.trim()?' From '+choice.name.trim():''))+'"></canvas><div class="sk-row">'+(canShare?'<button type="button" class="primary wide-action" data-do="share">Share</button>':'')+'<button type="button" class="'+(canShare?'secondary':'primary')+' wide-action" data-do="save">Save picture</button></div><button type="button" class="sk-link" data-do="plant">See my plant</button>',
  plant:()=>{const x=read(),day=today(),early=day<START,links=x.items.map(i=>PROMISES[i.id]?.[4]).filter(Boolean);return '<h1>'+(x.we?'Our':'My')+' 2027 resolutions</h1><div class="sk-stage sk-home">'+(fresh?FALL:'')+picture(x.flowers,'sk-plant sk-big'+(fresh?' sk-pop':''))+'<p class="sk-count">'+count(x.flowers)+'</p></div><p>'+(early?'From January 1, tick what you did each day.':'Tick what you did today.')+'</p><div class="sk-ticks">'
   +x.items.map((item,i)=>{const done=item.last===day;return '<button type="button" data-did="'+i+'" aria-pressed="'+done+'"'+(early||done?' disabled':'')+'><span class="sk-box" aria-hidden="true">'+(done?icon('<path d="M5 12l5 5 9-10"/>'):'')+'</span><span>'+esc(words(item,x.we).replace(/^./,c=>c.toUpperCase()))+'</span>'+(item.days?'<small>'+item.days+(item.days===1?' day':' days')+'</small>':'')+'</button>';}).join('')
   +'</div><div class="sk-links">'+links.map(l=>'<a class="sk-link" href="'+l[0]+'">'+l[1]+'</a>').join('')+'<button type="button" class="sk-link" data-do="card">Make a wish card</button><button type="button" class="sk-link" data-do="pick">Change my resolutions</button></div>';}
 };
 function show(view,move=true){
  pouring=false;say('');app.dataset.view=view;app.innerHTML='<div class="sk">'+VIEWS[view]()+'</div>';app.setAttribute('aria-busy','false');if(view==='card')void paint();
  if(move){const h=app.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);}
 }

 /* The wish card: 1080 x 1920, drawn here and shared as a picture */
 async function paint(){
  file=null;const canvas=document.getElementById('sk-card'),c=canvas.getContext('2d'),name=choice.name.trim(),many=choice.items.length>1,rest=choice.items.map(x=>words(x,choice.we)),line=lead(choice)+(many?'':' '+rest[0]+'.'),n=read().flowers,head='"Baloo 2",Mukta,sans-serif',body='Mukta,"Baloo 2",sans-serif';
  const small=n<6,scene='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#4a1330"/><g transform="translate(0 200)">'+confetti(1080,1180,110,11,3.4)+'</g><g transform="'+(many?'translate('+(small?'108 150) scale(2.4':'117 190) scale(2.35')+')':small?'translate(-33 40) scale(3.18)':'translate(-9 100) scale(3.05)')+'">'+plant(n)+'</g></svg>';
  const image=new Image();image.src='data:image/svg+xml,'+encodeURIComponent(scene);
  await Promise.all([image.decode(),document.fonts.load('700 80px "Baloo 2"','In 2027'),document.fonts.load('700 50px Mukta',line+rest.join('')+name+'a'),document.fonts.load('400 50px Mukta','May')].map(p=>p.catch(()=>null)));if(!canvas.isConnected)return;
  c.drawImage(image,0,0,1080,1920);c.textAlign='center';
  const fit=(t,size,weight,family)=>{do{c.font=weight+' '+size+'px '+family;size-=2;}while(size>26&&c.measureText(t).width>920);};
  c.fillStyle='#ffd27a';fit('New Year Sankalp 2027',62,700,body);c.fillText('New Year Sankalp 2027',540,300);
  const wrap=width=>{const rows=[];let row='';for(let w of line.split(' ')){if(row&&c.measureText(row+' '+w).width<=width){row+=' '+w;continue;}if(row)rows.push(row);while(c.measureText(w).width>width){let i=w.length;while(i>1&&c.measureText(w.slice(0,i)).width>width)i--;rows.push(w.slice(0,i));w=w.slice(i);}row=w;}rows.push(row);return rows;};
  let size=88,rows;do{c.font='700 '+size+'px '+head;rows=wrap(860);size-=4;}while(rows.length>3&&size>52);size+=4;
  c.fillStyle='#fff';let y=many?1115:1310;for(const row of rows){c.fillText(row,540,y);y+=size*1.12;}
  if(many){y-=14;for(const t of rest){fit(t,58,700,body);c.fillText(t,540,y);y+=70;}y+=10;}
  y+=12;c.font='400 56px '+body;c.fillText('May your sankalp bloom too!',540,y);if(name){c.fillStyle='#ffd27a';fit('From '+name,56,700,body);c.fillText('From '+name,540,y+80);}
  c.fillStyle='#fff';c.font='700 42px '+body;c.fillText('https://sanatan.games',514,1760);const hx=514+c.measureText('https://sanatan.games').width/2+36;
  c.fillStyle='#ff5d73';c.beginPath();c.moveTo(hx,1762);c.bezierCurveTo(hx-38,1738,hx-20,1712,hx,1730);c.bezierCurveTo(hx+20,1712,hx+38,1738,hx,1762);c.fill();
  // Ready before the tap, because phones only open the share menu straight from a tap.
  canvas.toBlob(blob=>{if(blob&&canvas.isConnected)file=new File([blob],'my-sankalp-2027.png',{type:'image/png'});},'image/png');
 }
 function pour(){
  if(pouring)return;
  pouring=true;const done=()=>{plantIt(choice);show('bloom');window.SanatanSound?.play('win');};if(calm()){done();return;}
  document.querySelector('.sk-water').classList.add('pouring');scrollTo({top:0,behavior:'smooth'});setTimeout(done,1300);
 }
 const full=()=>{const over=choice.items.length>=LIMIT;app.querySelector('[data-sk-hint]').textContent=over?FULL:'';return over;};
 function refresh(){for(const b of app.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(has(b.dataset.pick)));app.querySelector('.sk-mine').innerHTML=mine();app.querySelector('.sk-ready div').innerHTML=ready();}
 app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||pouring)return;
  if(b.dataset.we){choice.we=b.dataset.we==='1';for(const o of app.querySelectorAll('[data-we]'))o.setAttribute('aria-pressed',String(o===b));return;}
  if(b.dataset.pick){const id=b.dataset.pick;if(has(id)){choice.items=choice.items.filter(x=>x.id!==id);app.querySelector('[data-sk-hint]').textContent='';}else if(!full())choice.items=tidy([...choice.items,{id}]);refresh();return;}
  if(b.dataset.drop){choice.items=choice.items.filter((_,i)=>i!==+b.dataset.drop);app.querySelector('[data-sk-hint]').textContent='';refresh();document.getElementById('sk-own').focus();return;}
  if(b.dataset.did){const i=b.dataset.did,bloom=didIt(+i);fresh=bloom;show('plant',false);fresh=false;if(bloom){scrollTo({top:0,behavior:calm()?'auto':'smooth'});window.SanatanSound?.play('win');}app.querySelector('[data-did]:not([disabled])')?.focus({preventScroll:true});window.SanatanUI?.announce(bloom?'A new flower. '+count(read().flowers):'Ticked for today.');return;}
  const act=b.dataset.do;if(act==='pour')pour();else if(act==='share'||act==='save'){if(!file){say('Your card is almost ready. Please tap again.');return;}if(act==='save')window.SanatanShare.save(file,say);else navigator.share({files:[file]}).catch(x=>{if(x.name!=='AbortError')say('Sharing did not open. Save the picture instead.');});}
  else if(act)show(act);});
 app.addEventListener('input',e=>{if(e.target.id==='sk-name')choice.name=text(e.target.value,30);});
 app.addEventListener('submit',e=>{e.preventDefault();const box=document.getElementById('sk-own');if(!text(box.value,60).replace(/[.\s]/g,'')){box.focus();return;}if(full())return;choice.items=tidy([...choice.items,{id:'own',text:box.value}]);box.value='';refresh();});
 // Resolutions tapped on Home arrive already chosen. A plant that is growing comes first.
 const asked=new URLSearchParams(location.search);if(!saved)choice.items=tidy((asked.get('pick')||'').split(',').map(id=>({id:id==='own'?'':id})));
 show(saved?'plant':choice.items.length&&!asked.has('more')?'say':'pick',false);
})();
