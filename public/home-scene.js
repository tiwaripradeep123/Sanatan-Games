'use strict';
// The new Home: one temple by the river that follows the day. Colors live in PAL, the time of day in phase(), the moon in tithi().
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const f=n=>+n.toFixed(1),rad=Math.PI/180,times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const PAL={
morning:{clay:'#ad432a',clayD:'#802b1d',sky:['#e8a9b1','#edbeab','#efd7ac'],hill:'#e2a59d',hill2:'#c78180',riv:['#3d8886','#1f5860'],rip:'#c7e8db',t:'#bd564a',td:'#953e40',tl:'#d37960',line:'#793036',gold:'#efbc4c',flag:'#ed7d2c',win:'#512028',door:'#f1e2b6',g1:'#e8cda9',g2:'#d4ad8a',trunk:'#65312f',leaf:'#256952',leafL:'#5ea26d',leafD:'#194d3d',bank:'#b78d6d',boat:'#83283f',boatD:'#511e2c',sail:'#fbefd3',sail2:'#ef9b4d',pad:'#358761',padD:'#215f48',lotus:['#fde5eb','#f7a5be','#e36a95'],h1:'#e8c084',h2:'#f1e0b4',sun:'#f8f2d9'},
  day:{clay:'#ad432a',clayD:'#802b1d',sky:['#8bbccd','#bbd9db','#f6edd6'],hill:'#b0ccb7',hill2:'#84ae96',riv:['#2f8396','#1e5672'],rip:'#def6ef',t:'#ddb78b',td:'#bc9068',tl:'#ebd1ae',line:'#956742',gold:'#e4972c',flag:'#ed7d2c',win:'#6c3c32',door:'#f1e2b6',g1:'#ebd9ba',g2:'#d7bb95',trunk:'#6a3725',leaf:'#26734d',leafL:'#7fbc63',leafD:'#19563a',bank:'#caa973',boat:'#b63358',boatD:'#6c233d',sail:'#f0ca4e',sail2:'#ee7f3f',pad:'#2e8f68',padD:'#1a644d',lotus:['#fef1f5','#f69dbb','#db5589'],h1:'#ecd79d',h2:'#f2e8bd',sun:'#faf7e5'},
  evening:{clay:'#ad432a',clayD:'#802b1d',sky:['#47265a','#9e426d','#e29369'],hill:'#7b395f',hill2:'#54284e',riv:['#7b3b64','#2c193e'],rip:'#e7b182',t:'#50244c',td:'#351738',tl:'#6e375d',line:'#28112c',gold:'#efb44d',flag:'#ed7d2c',win:'#e5c474',door:'#f2e8bd',g1:'#703b61',g2:'#552b50',trunk:'#2a0d30',leaf:'#3a194b',leafL:'#74356d',leafD:'#291038',bank:'#421f41',boat:'#2a1034',boatD:'#1a0b23',sail:'#f4b284',sail2:'#dd6675',pad:'#492963',padD:'#301745',lotus:['#fbd4de','#ec89ab','#ba4c86'],h1:'#e1a063',h2:'#e5b576',sun:'#f0dfaf'},
  night:{clay:'#ad432a',clayD:'#802b1d',sky:['#131f4a','#2a4282','#5977b1'],hill:'#355490',hill2:'#273f75',riv:['#2c4d87','#111c3f'],rip:'#a8c4e9',t:'#ced8ed',td:'#9bacd0',tl:'#eaeff9',line:'#788bb7',gold:'#eee0b5',flag:'#e57994',win:'#f2d497',door:'#f6e5b9',g1:'#869ac4',g2:'#6e83b1',trunk:'#192956',leaf:'#1f4172',leafL:'#45759f',leafD:'#152f5a',bank:'#324d80',boat:'#111d45',boatD:'#0c122b',sail:'#e1e9f9',sail2:'#e797ac',pad:'#2a5e82',padD:'#193f61',lotus:['#ffffff','#f3cad9','#d291b2']},
  kites:{clay:'#b33f24',clayD:'#852718',sky:['#1e9aac','#64c1be','#f8edc2'],hill:'#a3d2b0',hill2:'#65ae8c',riv:['#228ca3','#13597d'],rip:'#dcf8f1',t:'#fcf3db',td:'#e9cea1',tl:'#ffffff',line:'#cd995f',gold:'#ec9924',flag:'#da3960',win:'#9a2d53',door:'#d43f63',g1:'#f8dfaa',g2:'#ecbd75',trunk:'#6d3622',leaf:'#23764d',leafL:'#7ec05f',leafD:'#16593b',bank:'#d5ac68',boat:'#bc2d55',boatD:'#751a3a',sail:'#f7ce47',sail2:'#f77d36',pad:'#2a9369',padD:'#17674f',lotus:['#fef1f4','#fb98b9','#e24e87'],h1:'#f4d373',h2:'#f7e397',sun:'#fdf9e2'},
 };

 /* The day */
 const SKIES=['morning','day','evening','night','kites'],asked=new URLSearchParams(location.search).get('sky');
 const phase=h=>h>=5&&h<11?'morning':h>=11&&h<17?'day':h>=17&&h<21?'evening':'night';
 const kiteDay=()=>window.SanatanDay.today()===(window.SanatanPlace?.india?'2027-01-15':'2027-01-14');
 function sky(now=new Date()){if(SKIES.includes(asked))return asked;const p=phase(now.getHours());return kiteDay()&&(p==='morning'||p==='day')?'kites':p;}
 // How far the moon is ahead of the sun, in degrees. Main terms only, good to about a tenth of a degree.
 function elongation(ms){
  const d=ms/86400000-10957.5,s=x=>Math.sin(x*rad),L=218.3165+13.17639648*d,M=134.9634+13.06499295*d,D=297.8502+12.19074912*d,S=357.5291+.98560028*d,F=93.2721+13.22935024*d;
  const moon=L+6.289*s(M)+1.274*s(2*D-M)+.658*s(2*D)+.214*s(2*M)-.186*s(S)-.114*s(2*F)+.059*s(2*D-2*M)+.057*s(2*D-S-M)+.053*s(2*D+M)+.046*s(2*D-S)+.041*s(M-S)-.035*s(D)-.031*s(M+S);
  const sun=280.4665+.98564736*d+1.915*s(S)+.02*s(2*S);return ((moon-sun)%360+360)%360;
 }
 // The tithi at sunrise names the day. Sunrise is estimated from the season, so a day near a change can differ from a local panchang.
 function tithi(now=new Date()){
  const year=new Date(now.getFullYear(),0,1),day=Math.floor((now-year)/86400000),rise=6.35+.95*Math.cos(2*Math.PI*(day-10)/365);
  const at=new Date(now.getFullYear(),now.getMonth(),now.getDate(),Math.floor(rise),Math.round(rise%1*60));
  return Math.floor(elongation(at.getTime())/12)+1;
 }
 const DAYS=['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi'];
 const moonLine=n=>n===15?'Purnima, the full moon':n===30?'Amavasya, the night with no moon':DAYS[(n-1)%15]+', and the moon is '+(n<15?'growing':'getting smaller');

 /* The drawing. The page allows no inline styles, so everything uses SVG attributes and classes. */
 const petal=(x,y,a,l,w,c)=>'<path d="M0 0C'+-w+' '+f(-l*.35)+' '+f(-w*.7)+' '+f(-l*.8)+' 0 '+-l+'C'+f(w*.7)+' '+f(-l*.8)+' '+w+' '+f(-l*.35)+' 0 0Z" transform="translate('+f(x)+' '+f(y)+') rotate('+a+')" fill="'+c+'"/>';
 const place=(x,y,s,body,cls='')=>'<g transform="translate('+f(x)+' '+f(y)+') scale('+s+')"><g'+(cls?' class="'+cls+'"':'')+'>'+body+'</g></g>';
 const lotus=(x,y,s,p)=>place(x,y,s,'<ellipse cy="5" rx="34" ry="9" fill="'+p.padD+'"/><ellipse cy="2" rx="34" ry="9" fill="'+p.pad+'"/>'+[-78,78,-56,56].map(a=>petal(0,0,a,30,8,p.lotus[2])).join('')+[-36,36,-18,18].map(a=>petal(0,0,a,34,8.5,p.lotus[1])).join('')+petal(0,0,0,36,8.5,p.lotus[0]));
 const diya=(x,y,s,p,cls='')=>place(x,y,s,'<circle cy="-20" r="30" fill="#ffd36b" opacity=".2"/><circle cy="-20" r="18" fill="#ffd36b" opacity=".3"/><g class="hs-flame"><path d="M0 -40C9 -26 9 -14 0 -10C-9 -14 -9 -26 0 -40Z" fill="#ffb52e"/><path d="M0 -29C4 -22 4 -15 0 -12C-4 -15 -4 -22 0 -29Z" fill="#fff6d6"/></g><path d="M-26 -9C-22 12 22 12 26 -9C12 -3 -12 -3 -26 -9Z" fill="'+p.clay+'"/><path d="M-26 -9C-14 -15 14 -15 26 -9C12 -3 -12 -3 -26 -9Z" fill="'+p.clayD+'"/>',cls);
 function tower(x,b,w,h,p){
  const t=b-h,hw=w/2,n=hw*.3,side=k=>'M'+f(x-hw*k)+' '+b+'C'+f(x-hw*k)+' '+f(b-h*.55)+' '+f(x-n*k*1.3)+' '+f(t+h*.18)+' '+f(x-n*k)+' '+f(t)+'L'+f(x+n*k)+' '+f(t)+'C'+f(x+n*k*1.3)+' '+f(t+h*.18)+' '+f(x+hw*k)+' '+f(b-h*.55)+' '+f(x+hw*k)+' '+b+'Z';
  return '<path d="'+side(1)+'" fill="'+p.t+'"/><path d="M'+x+' '+b+'V'+f(t)+'H'+f(x+n)+'C'+f(x+n*1.3)+' '+f(t+h*.18)+' '+f(x+hw)+' '+f(b-h*.55)+' '+f(x+hw)+' '+b+'Z" fill="'+p.td+'"/><path d="'+side(.42)+'" fill="'+p.tl+'"/>'
   +times(6,i=>{const k=(i+1)/7.4,q=1-Math.pow(k,2.1)*.62;return '<path d="M'+f(x-hw*q)+' '+f(b-h*k)+'H'+f(x+hw*q)+'" stroke="'+p.line+'" stroke-width="1.3" opacity=".6"/>';})
   +'<ellipse cx="'+x+'" cy="'+f(t-3)+'" rx="'+f(n*1.45)+'" ry="'+f(Math.max(3,w*.06))+'" fill="'+p.gold+'"/><path d="M'+f(x-n*.5)+' '+f(t-6)+'C'+f(x-n)+' '+f(t-15)+' '+f(x-n*.2)+' '+f(t-15)+' '+x+' '+f(t-24)+'C'+f(x+n*.2)+' '+f(t-15)+' '+f(x+n)+' '+f(t-15)+' '+f(x+n*.5)+' '+f(t-6)+'Z" fill="'+p.gold+'"/><path d="M'+x+' '+f(t-20)+'V'+f(t-48)+'" stroke="'+p.gold+'" stroke-width="1.8"/><path class="hs-flag" d="M'+x+' '+f(t-48)+'C'+(x-10)+' '+f(t-52)+' '+(x-16)+' '+f(t-40)+' '+(x-28)+' '+f(t-42)+'L'+x+' '+f(t-32)+'Z" fill="'+p.flag+'"/>';
 }
 const arch=(x,b,w,h,c)=>'<path d="M'+(x-w/2)+' '+b+'V'+f(b-h*.55)+'C'+(x-w/2)+' '+f(b-h*.8)+' '+f(x-w*.12)+' '+f(b-h*.82)+' '+x+' '+(b-h)+'C'+f(x+w*.12)+' '+f(b-h*.82)+' '+(x+w/2)+' '+f(b-h*.8)+' '+(x+w/2)+' '+f(b-h*.55)+'V'+b+'Z" fill="'+c+'"/>';
 const temple=(b,p)=>tower(188,b-46,62,104,p)+tower(332,b-46,62,104,p)+tower(260,b-46,104,180,p)+'<path d="M146 '+(b-52)+'H374V'+b+'H146Z" fill="'+p.t+'"/><path d="M260 '+(b-52)+'H374V'+b+'H260Z" fill="'+p.td+'"/><path d="M140 '+(b-57)+'H380V'+(b-50)+'H140Z" fill="'+p.gold+'"/>'+[164,194,326,356].map(x=>arch(x,b,20,36,p.win)).join('')+arch(260,b,52,66,p.gold)+arch(260,b,42,57,p.door)+'<path d="M260 '+(b-57)+'v11M253 '+(b-36)+'c1 -12 13 -12 14 0z" stroke="'+p.gold+'" stroke-width="1.5" fill="'+p.gold+'"/>';
 const tree=(x,b,p,s=1)=>{let k=0;return place(x,b,s,'<path d="M-9 0C-4 -40 -12 -60 -26 -84L-16 -82L0 -62L14 -90L22 -86C8 -52 8 -30 12 0Z" fill="'+p.trunk+'"/>'+[[-34,-96,26],[32,-98,27],[0,-122,32],[-20,-118,24],[22,-124,24]].map(([a,y,r])=>'<circle cx="'+a+'" cy="'+y+'" r="'+r+'" fill="'+p.leaf+'"/>').join('')+[[-46,-90],[-30,-84],[-38,-106],[-20,-100],[-4,-96],[12,-98],[28,-86],[44,-92],[38,-108],[-26,-124],[-8,-118],[10,-120],[26,-122],[-14,-138],[4,-140],[20,-138]].map(([a,y])=>[-40,0,40].map(t=>petal(a,y,t,13,3.4,(k++%3)?p.leafL:p.leafD)).join('')).join('')+[-40,-24,28,42].map(a=>'<path d="M'+a+' -78v'+(34+Math.abs(a)%9)+'" stroke="'+p.trunk+'" stroke-width="1.6"/>').join(''));};
 const boat=(x,y,p)=>place(x,y,.92,'<path d="M-4 -12V-70" stroke="'+p.boatD+'" stroke-width="3"/><path d="M0 -70C34 -60 40 -34 38 -18L0 -18Z" fill="'+p.sail+'"/><path d="M-8 -64C-26 -50 -34 -34 -34 -18L-8 -18Z" fill="'+p.sail2+'"/><path d="M-58 -18C-40 -6 40 -6 62 -22C54 6 36 12 0 12C-36 12 -50 4 -58 -18Z" fill="'+p.boat+'"/><path d="M-52 -7C-30 3 34 3 56 -9" stroke="'+p.gold+'" stroke-width="2.5" fill="none"/>','hs-boat');
 const kite=(x,y,s,a,c,e)=>place(x,y,s,'<g transform="rotate('+a+')"><path d="M0 -40L32 0H-32Z" fill="'+c+'"/><path d="M0 44L32 0H-32Z" fill="'+e+'"/><path d="M0 -40V44M-32 0Q0 -18 32 0" stroke="#5b2338" stroke-width="1.6" fill="none"/><path d="M0 44L-10 62H10Z" fill="'+c+'"/></g>','hs-kite');
 const sun=(x,y,r,p)=>times(32,i=>petal(x,y,i*11.25,r+44,7,p.h1))+'<circle cx="'+x+'" cy="'+y+'" r="'+(r+22)+'" fill="'+p.h2+'"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+p.sun+'"/>';
 // The lit side is drawn from the real angle: right side while growing, left side while getting smaller.
 function moon(x,y,r,deg){
  const c=Math.cos(deg*rad),rx=f(Math.abs(c)*r),grow=deg<180,near=c>0;
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(r+16)+'" fill="#6f8cc4" opacity=".4"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#3c5690"/><path d="M'+x+' '+(y-r)+'A'+r+' '+r+' 0 0 '+(grow?1:0)+' '+x+' '+(y+r)+'A'+rx+' '+r+' 0 0 '+(grow===near?0:1)+' '+x+' '+(y-r)+'Z" fill="#fffbe8"/>';
 }
 // The land runs far past both edges, so one drawing suits a phone and a wide screen.
 const hills=(y,rise,step,fill)=>{let d='M-1600 900V'+y;for(let x=-1600;x<2000;x+=step)d+='Q'+(x+step/2)+' '+(y-rise*(1+((x/step)%2?.5:0)))+' '+(x+step)+' '+y;return '<path d="'+d+'V900Z" fill="'+fill+'"/>';};
 function draw(name,lit){
  const p=PAL[name],b=520;
  const light=name==='morning'?sun(260,348,58,p):name==='day'?sun(56,356,22,p):name==='evening'?sun(260,404,58,p):name==='kites'?sun(56,372,32,p):'';
  const stars=name==='night'?times(150,i=>'<circle cx="'+((i*197+13)%1900-900)+'" cy="'+((i*61+17)%620-180)+'" r="'+(i%5?1:1.8)+'" fill="#fff" opacity="'+(i%3?.5:.9)+'"/>')+moon(338,258,26,elongation(Date.now())):'';
  const kites=name==='kites'?'<path d="M196 300C220 380 300 430 292 500M334 292C356 350 330 430 318 500M112 312C150 400 240 440 286 500" stroke="#8a5a3a" stroke-width="1.1" fill="none"/>'+kite(190,286,.72,-18,'#da3960','#f7c64a')+kite(334,262,.86,16,'#f77d36','#fcf3db')+kite(108,318,.62,-30,'#7a4496','#fb98b9')+kite(470,230,.8,22,'#7a4496','#f7c64a')+kite(-120,250,.9,-16,'#da3960','#fcf3db')+kite(-300,330,.6,14,'#f77d36','#f7c64a'):'';
  const ghat=times(5,i=>'<path d="M'+(128-i*12)+' '+(b+i*11)+'H2000v11H'+(128-i*12)+'Z" fill="'+(i%2?p.g2:p.g1)+'"/>');
  const flowers=[[236,606,.5],[352,594,.55],[206,662,.7],[318,684,.95],[60,690,.9],[160,742,1.1],[372,752,1.15],[16,780,1.1],[262,800,1.2]].concat(Array.from({length:22},(_,i)=>{const side=i%2,y=600+(i*53)%240;return [side?430+(i*71)%760:-40-(i*89)%900,y,f(.5+(y-600)/330)];})).sort((a,c)=>a[1]-c[1]);
  const lamps=name==='evening'?[[152,555,.3],[190,566,.32],[236,560,.3],[330,566,.32],[372,558,.3],[440,562,.32],[520,556,.3],[610,566,.32],[700,558,.3]].map(([x,y,s])=>diya(x,y,s,p)).join('')+[[276,650,.5],[30,668,.45],[120,716,.7],[262,742,.85],[-150,690,.7],[-320,640,.5],[520,680,.7],[690,730,.9]].map(([x,y,s])=>diya(x,y,s,p)).join('')+(lit?diya(188,612,.85,p,'hs-mine'):''):'';
  return '<svg class="hs-art" viewBox="0 214 390 520" aria-hidden="true" focusable="false"><defs><linearGradient id="hs-river" x2="0" y2="1"><stop stop-color="'+p.riv[0]+'"/><stop offset=".55" stop-color="'+p.riv[1]+'"/></linearGradient></defs>'+stars+light+hills(446,26,170,p.hill)+hills(488,20,230,p.hill2)
   +'<path d="M-1600 '+b+'H2000V1300H-1600Z" fill="url(#hs-river)"/>'+times(15,r=>{let d='';for(let x=-1000+(r%2?33:0);x<1500;x+=66)d+='M'+x+' '+(b+20+r*27)+'q8 -6 16 0t16 0';return '<path d="'+d+'" stroke="'+p.rip+'" stroke-width="1.5" fill="none" opacity="'+f(.16+r*.02)+'"/>';})
   +'<path d="M-1600 '+(b-12)+'H60C90 '+(b-12)+' 110 '+(b-8)+' 126 '+b+'C100 '+(b+16)+' 40 '+(b+14)+' 0 '+(b+18)+'H-1600Z" fill="'+p.bank+'"/>'+tree(-470,b,p,1.05)+tree(-330,b,p,.8)+tree(-120,b,p,1.15)+tree(54,b,p)+ghat+tree(452,b,p,.9)+tower(560,b,52,120,p)+tree(650,b,p,1.1)+tree(790,b,p,.85)+kites+temple(b,p)+boat(84,606,p)+flowers.map(([x,y,s])=>lotus(x,y,s,p)).join('')+lamps+'</svg>';
 }

 /* Words and the one big button */
 const DIYA='sg-diya',litToday=()=>{try{return localStorage.getItem(DIYA)===window.SanatanDay.today();}catch{return false;}};
 const PLAY='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
 const cta=(title,text,href,attrs='')=>(href?'<a class="hs-cta" href="'+esc(href)+'"':'<button type="button" class="hs-cta" '+attrs)+'><span><strong>'+esc(title)+'</strong><small>'+esc(text)+'</small></span><i>'+PLAY+'</i></'+(href?'a>':'button>');
 const FIVE=['Play Today’s five','Five questions, about two minutes','/play/today'];
 function words(name,lit){
  const n=tithi(),today='Today is '+moonLine(n)+'.';
  return {
   morning:['सुप्रभात','Good morning',today,['Breathe together','Under two minutes','/practice/box-breathing']],
   day:['नमस्ते','Hello',today,FIVE],
   evening:['शुभ संध्या','Good evening',lit?'Your diya is on the river.':'Time to light a diya.',lit?FIVE:null],
   night:['शुभ रात्रि','Good night',n===30?'It is Amavasya, the night with no moon.':'This is how the moon looks tonight.',['A shloka before bed','Read it line by line, 3 minutes','/learn/shlokas/vakratunda']],
   kites:['मकर संक्रांति','Happy Makar Sankranti','The sky belongs to kites today.',['Celebrate today','A story, a kite quiz and til laddoos','/festivals/makar-sankranti']]
  }[name];
 }
 const PLACES=[['stories','/stories','Stories'],['learn','/learn','Learn'],['play','/play','Play together'],['practice','/practice','Practice']];
 const firstName=p=>p?.signedIn&&p.displayName?', '+String(p.displayName).split(' ')[0]:'';
 let current='',host=null,profile=null,timer=0,watcher=null;
 function paint(){
  if(!host?.isConnected){clearInterval(timer);return;}
  const name=sky(),lit=litToday(),[big,hello,line,act]=words(name,lit),room=profile?.hosting,joined=(profile?.active||[]).find(r=>r.code!==room?.code);
  current=name+lit+window.SanatanDay.today();
  document.body.classList.remove(...SKIES.map(s=>'sky-'+s));document.body.classList.add('sky-'+name);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',PAL[name].sky[0]);
  const button=room?cta('Open your room','Code '+room.code.slice(0,3)+' '+room.code.slice(3),room.url):joined?cta('Back to your game',joined.title,'','data-action="open" data-code="'+esc(joined.code)+'"'):act?cta(...act):cta('Light your diya','Tap and watch it float','','data-diya');
  // The faces in #home-who belong to the family profiles. Keep them when the sky changes.
  const people=host.querySelector('#home-who')||Object.assign(document.createElement('div'),{id:'home-who'});
  host.innerHTML='<div class="hs-stage">'+draw(name,lit)+'<nav aria-label="Places">'+PLACES.map(([id,url,label])=>'<a class="hs-pin hs-'+id+'" href="'+url+'">'+label+'</a>').join('')+'</nav></div><div class="hs-words"><h1 lang="hi">'+big+'</h1><p><strong>'+esc(hello+firstName(profile))+'.</strong> <span id="hs-line" role="status">'+esc(line)+'</span></p></div>'+button;
  host.querySelector('.hs-words').append(people);void window.SanatanFamily?.home(people);
 }
 function light(){try{localStorage.setItem(DIYA,window.SanatanDay.today());}catch{}window.SanatanSound?.play('correct');paint();host.querySelector('.hs-cta')?.focus({preventScroll:true});}
 const fresh=()=>{if(host?.isConnected&&current!==sky()+litToday()+window.SanatanDay.today())paint();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)fresh();});document.addEventListener('sg-place-change',()=>fresh());

 /* Below the river */
 const poster=(url,cls,art,name,text)=>'<a class="hs-poster '+cls+'" href="'+url+'"><svg viewBox="0 0 200 170" aria-hidden="true">'+art+'</svg><strong>'+name+'</strong><small>'+text+'</small></a>';
 const ladder='<g transform="rotate(18 70 90)"><path d="M58 14V160M86 14V160" stroke="#f9d46c" stroke-width="8" stroke-linecap="round"/><path d="M58 34H86M58 58H86M58 82H86M58 106H86M58 130H86" stroke="#fef6e3" stroke-width="6"/></g><path d="M142 46C190 66 112 88 140 110S172 140 138 154" stroke="#4c7f62" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M142 46C190 66 112 88 140 110S172 140 138 154" stroke="#a9cf9a" stroke-width="4" stroke-dasharray="2 12" fill="none" stroke-linecap="round"/><ellipse cx="138" cy="38" rx="17" ry="15" fill="#4c7f62"/><circle cx="132" cy="34" r="4.5" fill="#fff"/><circle cx="145" cy="34" r="4.5" fill="#fff"/><circle cx="133" cy="35" r="2" fill="#471623"/><circle cx="146" cy="35" r="2" fill="#471623"/>';
 const feather='<path d="M100 168V90" stroke="#f3ce88" stroke-width="5"/>'+times(25,i=>petal(100,84,-120+i*10,76,6,i%2?'#4faf87':'#a5d08a'))+'<ellipse cx="100" cy="76" rx="40" ry="45" fill="#eebd55"/><ellipse cx="100" cy="79" rx="32" ry="36" fill="#9c6836"/><ellipse cx="100" cy="82" rx="25" ry="28" fill="#4fb0bb"/><path d="M100 65C111 60 120 72 116 86C113 98 106 104 100 107C94 104 87 98 84 86C80 72 89 60 100 65Z" fill="#2c2b68"/>';
 const ticket='<g transform="rotate(-7 100 88)"><rect x="22" y="38" width="156" height="104" rx="12" fill="#fef6e3"/><path d="M61 38V142M100 38V142M139 38V142M22 73H178M22 107H178" stroke="#d9a27e" stroke-width="2.500"/></g>'+[[44,64],[122,54],[84,92],[160,118],[52,128]].map(([x,y])=>times(8,i=>petal(x,y,i*45,15,5,i%2?'#f0a63c':'#f6bd55'))+'<circle cx="'+x+'" cy="'+y+'" r="5" fill="#cc5a35"/>').join('');
 // Everything from the old Home is here, in the same words. Each part sits in its own place along the river.
 const edge=d=>'<svg class="hs-edge" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'"/></svg>';
 const wave='M0 40V18Q75 0 150 18T300 18T450 18T600 18T750 18T900 18T1050 18T1200 18V40Z',bank='M0 40V24C180 4 380 4 600 20S1020 34 1200 12V40Z';
 const part=(cls,d,body)=>'<section class="hs-part '+cls+'">'+edge(d)+'<div class="hs-in">'+body+'</div></section>';
 const scrap=(box,body)=>'<svg class="hs-scrap" viewBox="'+box+'" aria-hidden="true">'+body+'</svg>';
 const step=(url,title,text)=>'<a class="hs-step" href="'+url+'"><strong>'+title+'</strong><small>'+text+'</small></a>';
 function more(heroArt){
  const P=PAL.day,K=PAL.kites,cards=window.SanatanNewYear,sankranti=window.SanatanDay.today()<=(window.SanatanPlace?.india?'2027-01-15':'2027-01-14');
  return part('hs-today',bank,'<div class="hs-two">'+(cards?.hero()||'<section class="today-hero">'+heroArt+'<p class="today-label">Today’s five</p><h2 class="hs-five" id="today-headline">Five questions for the whole family</h2><p class="today-copy">Five quick questions. The same five for everyone, new every day.</p><p><a class="sun-button" href="/play/today">Play now</a></p><p class="small">No sign-in. About two minutes.</p></section>').replace(/<(\/?)h1/g,'<$1h2')+(window.SanatanSankalp?.tile()||'')+'</div><a id="home-logo-vote" class="hs-vote" href="/logo-vote" hidden></a>')
   +part('hs-river',wave,'<h2>Play together</h2><div class="hs-posters">'+poster('/play/moksha-patam','hs-moksha',ladder,'Moksha Patam','Snakes and ladders of virtues. 1 to 6 players')+poster('/play/guess-the-bhagwan','hs-guess',feather,'Guess the Bhagwan','A clue quiz to play together')+poster('/play/bhakti-tambola','hs-tambola',ticket,'Bhakti Tambola','Sacred-name bingo for big groups')+'</div>')
   +part('hs-sky',bank,scrap('0 0 200 120','<path d="M60 70C80 100 90 110 84 130M150 60C140 90 150 110 140 130" stroke="#8a5a3a" fill="none"/>'+kite(58,46,.72,-16,'#da3960','#f7c64a')+kite(148,40,.58,16,'#f77d36','#fcf3db'))+'<div class="hs-head"><h2>Next festival</h2><a class="text-link" href="/festivals">See calendar</a></div><div id="next-festival"><p class="muted">Loading the calendar…</p></div><div id="festival-place-prompt"></div>')
   +part('hs-ghat',bank,'<h2>Learn this week</h2><div class="hs-steps">'+(cards?.cardsOpen()?step('/new-year','Make a New Year card','Add your name and share it with family'):'')+step('/learn/shlokas/vakratunda','Vakratunda Mahakaya','Read it line by line, 3 minutes')+(sankranti?step('/festivals/makar-sankranti/kite','Color a Sankranti kite','Print one page, ages 4 to 8'):'')+step('/learn/coloring','Coloring pages','Free sheets to print')+'</div><p class="more-links"><a href="/learn/kids">Kids Corner</a><a href="/learn/daily">Daily Journey</a><a href="/learn">All lessons</a></p>')
   +part('hs-grove',bank,scrap('0 0 200 170',tree(100,166,{...P,leaf:'#4c8a66',leafL:'#9fcb8b',leafD:'#2c6148',trunk:'#4d2a20'}))+'<h2>Under the tree</h2>'+(window.SanatanCards?.strip()||'')+'<div class="hs-class"><h3>Teaching Bal Vihar?</h3><p>Put a game on the big screen. You sign in to host. Students join by phone, with no accounts.</p><a class="sun-button" href="/play/guess-the-bhagwan">Set up a class game</a></div>')
   +part('hs-pond',wave,'<a class="hs-breathe" href="/practice">'+scrap('0 0 120 70',lotus(60,58,1.35,K))+'<span><strong>Practice: breathe together</strong><small>Box Breathing or Anulom Vilom, under two minutes.</small></span></a>');
 }
 // app.js calls these: html() builds the page, start() brings it to life.
 const html=(heroArt='')=>'<section class="hs" id="home-sky" aria-label="Welcome"></section>'+more(heroArt);
 function start(me){profile=me;host=document.getElementById('home-sky');clearInterval(timer);paint();timer=setInterval(fresh,60000);host.addEventListener('click',e=>{if(e.target.closest('[data-diya]'))light();});
  // The places in the picture are the menu. Once they scroll away, the usual menu at the bottom takes over.
  watcher?.disconnect();watcher=new IntersectionObserver(([x])=>document.body.classList.toggle('hs-past',!x.isIntersecting),{rootMargin:'-45% 0px 0px 0px'});watcher.observe(host);
  window.SanatanNewYear?.start();void window.SanatanCards?.fill();void logoVote();}
 // The logo vote is here only while it is open to this visitor.
 async function logoVote(){const tile=document.getElementById('home-logo-vote');if(!tile)return;try{const r=await fetch('/api/logo-vote');if(!r.ok)return;const v=await r.json();if(!v.available||v.closed)return;tile.innerHTML='<span class="hs-vote-faces" aria-hidden="true">'+v.logos.map(l=>'<img src="/logos/'+esc(l.id)+'-face.svg" alt="" width="72" height="72">').join('')+'</span><strong>'+(v.choice?'You voted. Thank you!':'Pick our new logo')+'</strong><small>'+(v.choice?'Change your pick, or ask your family.':'Five drawings of Bal Hanuman. Which is your favorite?')+'</small>';tile.hidden=false;}catch{}}
 window.SanatanHome={html,start,phase,tithi,elongation,moonLine};
})();
