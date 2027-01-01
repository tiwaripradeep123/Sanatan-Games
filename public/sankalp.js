'use strict';
// New Year Sankalp at /sankalp, and its tile on Home. The promise, name and flowers stay in this browser: nothing is sent to the server.
(()=>{
 const KEY='sg-sankalp',FROM='2026-12-31',START='2027-01-01',UNTIL='2027-01-14',MOST=108;
 // [button, words for one person, words for a family, icon, link shown under the plant]
 const PROMISES={
  move:['Exercise every day','exercise every day','exercise together every day','<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'],
  food:['Eat healthy food','eat healthy food','eat healthy food together','<path d="M12 8c-3-2.500-8-1-8 5 0 4 3 8 5.500 8 1 0 1.500-.5 2.500-.5s1.500.5 2.500.5C17 21 20 17 20 13c0-6-5-7.500-8-5z"/><path d="M12 8c0-3 1-5 3-6"/>'],
  water:['Drink more water','drink more water every day','drink more water every day','<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'],
  sleep:['Sleep on time','go to bed on time','go to bed on time','<path d="M3 6v13M3 16h18v3M21 16v-2a4 4 0 0 0-4-4h-6v6"/><circle cx="7" cy="12" r="2"/>'],
  read:['Read more books','read more books','read more books together','<path d="M5 4h4v16H5zM9 4h4v16H9zM14 5l4-1 3 15-4 1z"/>'],
  screen:['Less screen time','spend less time on screens','spend less time on screens','<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 3l18 18"/>'],
  money:['Save some money','save a little money every month','save a little money every month','<circle cx="12" cy="12" r="9"/><path d="M8.500 7.500h7M8.500 10.500h7M9 7.500c6 0 6 6 0 6l5 4"/>'],
  learn:['Learn something new','learn something new every week','learn something new together every week','<path d="M9 18h6M10 21h4M8 15a7 7 0 1 1 8 0z"/>'],
  shloka:['A new shloka each month','learn a new shloka each month','learn a new shloka each month','<path d="M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2z"/><path d="M12 6v14"/>',['/learn/shlokas','Open shloka lessons']],
  quiet:['One quiet minute a day','sit for one quiet minute a day','sit together for one quiet minute a day','<path d="M12 4c4 5 4 10 0 15-4-5-4-10 0-15z"/><path d="M4 9c5 0 8 4 8 10-6 0-9-4-8-10zM20 9c-5 0-8 4-8 10 6 0 9-4 8-10z"/>',['/practice/box-breathing','Open Box Breathing']],
  diya:['The evening diya','light the evening diya with my family','light the evening diya together','<path d="M12 3c3 3.5 3 6.5 0 8.5-3-2-3-5 0-8.5z"/><path d="M3 14c6 2 12 2 18 0-.8 4.500-4.500 6.500-9 6.500S3.800 18.500 3 14z"/>'],
  call:['A weekly call to grandparents','call my grandparents every week','call our grandparents every week','<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>'],
  story:['A story before bed','read one story before bed','read one story together before bed','<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z"/><path d="M17 4v4M15 6h4"/>'],
  kind:['One kind thing a day','do one kind thing a day','do one kind thing a day','<path d="M12 20C4 15 3 11 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 2-1 6-9 11z"/>'],
  birds:['Breakfast for the birds','feed the birds every morning','feed the birds every morning','<path d="M4 13c0 4 3 6 7 6 5 0 7-4 7-8l3-2-3-1a4 4 0 0 0-7 2c-3 1-5 0-7-2z"/><path d="M10 19v2M13 19v2M15 8h.01"/>'],
  own:['My own words','','','<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>']
 };
 // The few shown on Home: everyday ones first, then ours.
 const HOME=['move','food','read','screen','shloka','diya','call','own'];
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const text=(v,most)=>typeof v==='string'?v.replace(/\s+/g,' ').slice(0,most):'';
 const today=()=>window.SanatanDay.today();
 const calm=()=>document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches;

 /* What this browser remembers. Flowers only ever go up. */
 let memory=null;
 function read(){
  let x=memory;try{const raw=localStorage.getItem(KEY);if(raw)x=JSON.parse(raw);}catch{}
  if(!x||!Object.hasOwn(PROMISES,x.id)||x.id==='own'&&!text(x.own,60).trim())return null;
  return {id:x.id,we:x.we===true,own:text(x.own,60),name:text(x.name,30),flowers:Number.isSafeInteger(x.flowers)&&x.flowers>0?x.flowers:1,last:text(x.last,10)};
 }
 function write(x){memory=x;try{localStorage.setItem(KEY,JSON.stringify(x));}catch{}}
 function plantIt(choice){const old=read();const next={id:choice.id,we:choice.we,own:choice.own.trim(),name:choice.name.trim(),flowers:old?.flowers||1,last:old?.last||''};write(next);return next;}
 function didIt(){const x=read();if(!x||today()<START||x.last===today())return x;x.flowers++;x.last=today();write(x);return x;}
 const lead=x=>'In 2027, '+(x.we?'we':'I')+' will';
 const line=x=>lead(x)+' '+(x.id==='own'?x.own.trim().replace(/[.\s]+$/,''):PROMISES[x.id][x.we?2:1])+'.';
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

 /* Home tile */
 function tile(){
  const day=today(),x=read();if(day<FROM||day>UNTIL)return '';
if(x)return '<a class="sk-tile" href="/sankalp">'+picture(x.flowers,'sk-tile-plant')+'<span class="sk-tile-copy"><strong>Your sankalp is growing</strong><span>'+count(x.flowers)+'</span><span class="sk-go">See my plant</span></span></a>';
  return '<section class="sk-choose" aria-labelledby="sk-choose-title"><div class="sk-choose-head">'+picture(3,'sk-choose-plant')+'<div><h2 id="sk-choose-title">Pick a resolution for 2027</h2><p>Keep it, and watch it bloom.</p></div></div><div class="sk-chips">'+HOME.map(id=>'<a href="/sankalp?pick='+id+'">'+PROMISES[id][0]+'</a>').join('')+'<a class="sk-more" href="/sankalp">More ideas</a></div></section>';
 }
 window.SanatanSankalp={tile};

 /* The page */
 if(location.pathname!=='/sankalp')return;
 const app=document.getElementById('site-app'),status=document.getElementById('site-status');
 const saved=read(),choice=saved?{id:saved.id,we:saved.we,own:saved.own,name:saved.name}:{id:'',we:false,own:'',name:''};
 const canShare=(()=>{try{return Boolean(navigator.canShare?.({files:[new File(['x'],'card.png',{type:'image/png'})]}));}catch{return false;}})();
 const say=t=>{status.textContent=t;};
 let file=null,pouring=false,fresh=false;
 const icon=body=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
 const who=()=>'<div class="sk-who" role="group" aria-label="Who is it for?"><button type="button" data-we="0" aria-pressed="'+!choice.we+'">Just me</button><button type="button" data-we="1" aria-pressed="'+choice.we+'">Our family</button></div>';
 const LOTA='<g class="sk-lota"><path d="M-30-14C-44 6-36 34 0 34S44 6 30-14z" fill="#c9772f"/><rect x="-26" y="-26" width="52" height="13" rx="6" fill="#e39a4e"/><path d="M-33 6Q0 16 33 6" fill="none" stroke="#e39a4e" stroke-width="4"/></g><g class="sk-drops" fill="#9fe0ee"><ellipse cx="203" cy="104" rx="4" ry="8"/><ellipse cx="193" cy="128" rx="4" ry="8"/><ellipse cx="186" cy="152" rx="4" ry="8"/><ellipse cx="181" cy="176" rx="4" ry="8"/></g>';
 const VIEWS={
  pick:()=>'<h1>What will you grow in 2027?</h1><p>A sankalp is a promise from the heart.</p>'+who()+'<div class="sk-picks">'+Object.entries(PROMISES).map(([id,p])=>'<button type="button" data-pick="'+id+'">'+icon(p[3])+'<span>'+p[0]+'</span></button>').join('')+'</div>',
  say:()=>'<div class="sk-stage sk-water">'+picture(read()?.flowers||0,'sk-seed')+'<svg class="sk-pour" viewBox="0 0 358 290" aria-hidden="true">'+LOTA+'</svg></div>'
   +(choice.id==='own'?'<h1><label for="sk-own">'+lead(choice)+'</label></h1><input id="sk-own" type="text" maxlength="60" autocomplete="off" value="'+esc(choice.own)+'" placeholder="water the garden with Dada">':'<h1>'+esc(line(choice))+'</h1>')
   +'<label class="sk-name">First name or family name (optional)<input id="sk-name" type="text" maxlength="30" autocomplete="off" value="'+esc(choice.name)+'"></label><p>Say it out loud, then pour the water.</p><button type="button" class="primary wide-action" data-do="pour">Pour the water</button><button type="button" class="sk-link" data-do="pick">Pick another</button>',
  bloom:()=>'<div class="sk-stage sk-bloom">'+FALL+'<h1>Your sankalp is planted!</h1>'+picture(read().flowers,'sk-plant sk-pop')+'<p class="sk-verse" lang="sa">तन्मे मनः शिवसङ्कल्पमस्तु</p><p><i lang="sa-Latn">Tan me manaḥ śiva-saṅkalpam astu</i><br>May my mind be full of good resolves.</p><p class="sk-source">Shukla Yajurveda 34</p></div><button type="button" class="primary wide-action" data-do="card">Send a wish with it</button><button type="button" class="secondary wide-action" data-do="plant">Keep it to myself</button>',
  card:()=>'<h1 class="sr-only">Your wish card</h1><canvas id="sk-card" width="1080" height="1920" role="img" aria-label="'+esc('New Year Sankalp 2027. '+line(choice)+' May your sankalp bloom too!'+(choice.name.trim()?' From '+choice.name.trim():''))+'"></canvas><div class="sk-row">'+(canShare?'<button type="button" class="primary wide-action" data-do="share">Share</button>':'')+'<button type="button" class="'+(canShare?'secondary':'primary')+' wide-action" data-do="save">Save picture</button></div><button type="button" class="sk-link" data-do="plant">See my plant</button>',
  plant:()=>{const x=read(),early=today()<START,done=early||x.last===today(),help=PROMISES[x.id][4];return '<h1>'+esc(line(x))+'</h1><div class="sk-stage sk-home">'+(fresh?FALL:'')+picture(x.flowers,'sk-plant sk-big'+(fresh?' sk-pop':''))+'<p class="sk-count">'+count(x.flowers)+'</p></div>'+(done?'<p class="sk-done">'+(early?'Your next flower can open on January 1.':'Lovely. That flower is yours to keep.')+'</p>':'<button type="button" class="primary wide-action" data-do="did">I did it today</button>')+'<div class="sk-links">'+(help?'<a class="sk-link" href="'+help[0]+'">'+help[1]+'</a>':'')+'<button type="button" class="sk-link" data-do="pick">Change my sankalp</button></div>';}
 };
 function show(view,move=true){
  pouring=false;say('');app.dataset.view=view;app.innerHTML='<div class="sk">'+VIEWS[view]()+'</div>';app.setAttribute('aria-busy','false');if(view==='card')void paint();
  if(move){const h=app.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);}
 }

 /* The wish card: 1080 x 1920, drawn here and shared as a picture */
 async function paint(){
  file=null;const canvas=document.getElementById('sk-card'),c=canvas.getContext('2d'),name=choice.name.trim(),words=line(choice),n=read().flowers,head='"Baloo 2",Mukta,sans-serif',body='Mukta,"Baloo 2",sans-serif';
  const small=n<6,scene='<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#4a1330"/><g transform="translate(0 200)">'+confetti(1080,1180,110,11,3.4)+'</g><g transform="'+(small?'translate(-33 40) scale(3.18)':'translate(-9 100) scale(3.05)')+'">'+plant(n)+'</g></svg>';
  const image=new Image();image.src='data:image/svg+xml,'+encodeURIComponent(scene);
  await Promise.all([image.decode(),document.fonts.load('700 80px "Baloo 2"','In 2027'),document.fonts.load('700 50px Mukta',words+name+'a'),document.fonts.load('400 50px Mukta','May')].map(p=>p.catch(()=>null)));if(!canvas.isConnected)return;
  c.drawImage(image,0,0,1080,1920);c.textAlign='center';
  const fit=(t,size,weight,family)=>{do{c.font=weight+' '+size+'px '+family;size-=2;}while(size>26&&c.measureText(t).width>920);};
  c.fillStyle='#ffd27a';fit('New Year Sankalp 2027',62,700,body);c.fillText('New Year Sankalp 2027',540,300);
  const wrap=width=>{const rows=[];let row='';for(let w of words.split(' ')){if(row&&c.measureText(row+' '+w).width<=width){row+=' '+w;continue;}if(row)rows.push(row);while(c.measureText(w).width>width){let i=w.length;while(i>1&&c.measureText(w.slice(0,i)).width>width)i--;rows.push(w.slice(0,i));w=w.slice(i);}row=w;}rows.push(row);return rows;};
  let size=88,rows;do{c.font='700 '+size+'px '+head;rows=wrap(860);size-=4;}while(rows.length>3&&size>52);size+=4;
  c.fillStyle='#fff';let y=1310;for(const row of rows){c.fillText(row,540,y);y+=size*1.12;}
  y+=12;c.font='400 56px '+body;c.fillText('May your sankalp bloom too!',540,y);if(name){c.fillStyle='#ffd27a';fit('From '+name,56,700,body);c.fillText('From '+name,540,y+80);}
  c.fillStyle='#fff';c.font='700 42px '+body;c.fillText('https://sanatan.games',514,1760);const hx=514+c.measureText('https://sanatan.games').width/2+36;
  c.fillStyle='#ff5d73';c.beginPath();c.moveTo(hx,1762);c.bezierCurveTo(hx-38,1738,hx-20,1712,hx,1730);c.bezierCurveTo(hx+20,1712,hx+38,1738,hx,1762);c.fill();
  // Ready before the tap, because phones only open the share menu straight from a tap.
  canvas.toBlob(blob=>{if(blob&&canvas.isConnected)file=new File([blob],'my-sankalp-2027.png',{type:'image/png'});},'image/png');
 }
 function pour(){
  if(pouring)return;if(choice.id==='own'&&!choice.own.replace(/[.\s]/g,'')){say('Write your promise first.');document.getElementById('sk-own').focus();return;}
  pouring=true;const done=()=>{plantIt(choice);show('bloom');window.SanatanSound?.play('win');};if(calm()){done();return;}
  document.querySelector('.sk-water').classList.add('pouring');scrollTo({top:0,behavior:'smooth'});setTimeout(done,1300);
 }
 app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||pouring)return;
  if(b.dataset.we){choice.we=b.dataset.we==='1';for(const o of app.querySelectorAll('[data-we]'))o.setAttribute('aria-pressed',String(o===b));return;}
  if(b.dataset.pick){choice.id=b.dataset.pick;show('say');return;}
  const act=b.dataset.do;if(act==='pour')pour();else if(act==='did'){didIt();fresh=true;show('plant');fresh=false;window.SanatanSound?.play('win');window.SanatanUI?.announce('A new flower. '+count(read().flowers));}
  else if(act==='share'||act==='save'){if(!file){say('Your card is almost ready. Please tap again.');return;}if(act==='save')window.SanatanShare.save(file,say);else navigator.share({files:[file]}).catch(x=>{if(x.name!=='AbortError')say('Sharing did not open. Save the picture instead.');});}
  else if(act)show(act);});
 app.addEventListener('input',e=>{if(e.target.id==='sk-own')choice.own=text(e.target.value,60);else if(e.target.id==='sk-name')choice.name=text(e.target.value,30);});
 // A resolution tapped on Home arrives already chosen. A plant that is growing comes first.
 const asked=new URLSearchParams(location.search).get('pick');if(!saved&&asked&&Object.hasOwn(PROMISES,asked))choice.id=asked;
 show(saved?'plant':choice.id?'say':'pick',false);
})();
