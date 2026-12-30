'use strict';
/* One opt-in audio service for every page. Resume within trusted gestures;
 * never start audible media automatically on navigation. */
(()=>{
 const key='sg-site-sound';let enabled=false,context=null,unlocking=null,active=new Set(),last=0;
 try{const saved=localStorage.getItem(key);if(saved!==null)enabled=saved==='true';else enabled=localStorage.getItem('sg-breath-sound')==='true'||JSON.parse(localStorage.getItem('sg-moksha-prefs')||'{}')?.sound===true;}catch{}
 function notify(){document.dispatchEvent(new CustomEvent('sg-sound-change',{detail:{enabled,state:context?.state||'locked'}}));}
 function stop(){for(const o of active){try{o.stop();}catch{}}active.clear();}
 async function unlock(){if(!enabled)return false;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;if(!context||context.state==='closed'){context=new C();context.onstatechange=notify;}
 if(context.state==='running')return true;
 if(!unlocking){const ctx=context;unlocking=ctx.resume().then(()=>ctx.state==='running').catch(()=>false).finally(()=>{unlocking=null;notify();});}
 return await Promise.race([unlocking,new Promise(resolve=>setTimeout(()=>resolve(false),1500))]);
 }catch{return false;}}
 function set(value){enabled=value===true;try{localStorage.setItem(key,String(enabled));}catch{}if(!enabled){stop();window.SanatanUI?.stopSpeech();}notify();if(enabled)return unlock();return Promise.resolve(false);}
 const patterns={tap:[[440,.09]],dice:[[240,.065],[330,.065]],move:[[520,.1]],ladder:[[440,.13],[660,.15],[880,.2]],snake:[[440,.15],[310,.2],[220,.22]],win:[[523,.16],[659,.16],[784,.16],[1047,.3]],clue:[[440,.14],[587,.18]],reveal:[[587,.14],[784,.2]],correct:[[523,.14],[784,.2]],retry:[[330,.18]],breath:[[528,.45]],preview:[[440,.16],[660,.2],[880,.24]]};
 function play(name='tap',frequency){if(!enabled||!context||context.state!=='running'||document.hidden)return false;const notes=patterns[name]||patterns.tap;try{let at=context.currentTime+.015;for(const [f,d] of notes){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.value=typeof frequency==='number'?frequency:f;g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.14,at+.015);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g);g.connect(context.destination);active.add(o);o.onended=()=>{active.delete(o);o.disconnect();g.disconnect();};o.start(at);o.stop(at+d+.01);at+=d+.025;}return true;}catch{return false;}}
 async function preview(){const ok=await set(true);return ok&&play('preview');}
 function gesture(e){if(!e.isTrusted||!enabled||document.hidden)return;if(context?.state!=='running')void unlock();}
 for(const event of ['pointerdown','touchend','keydown','click'])document.addEventListener(event,gesture,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(enabled&&context?.state!=='running')notify();});
 window.addEventListener('pagehide',stop);
 window.SanatanSound={get enabled(){return enabled},get state(){return context?.state||'locked'},set,unlock,play,preview,stop};
})();
