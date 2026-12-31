'use strict';
// Tap-to-send reactions for people waiting in a shared room. The server accepts only these ready-made choices.
window.SanatanReactions=(()=>{
 const EMOJI=[['🙏','Namaste'],['👏','Applause'],['🎉','Celebrate'],['😄','Smile'],['❤️','Love']],CHANTS=['Jai Shri Ram','Radha Radha','Jai Jagannath','Har Har Mahadev','Jai Mata Di'];
 const isChant=value=>CHANTS.includes(value);
 function button(value,label){const b=document.createElement('button');b.type='button';b.className=isChant(value)?'sg-react sg-chant':'sg-react';b.textContent=value;b.dataset.emoji=b.dataset.id=value;if(label)b.setAttribute('aria-label',label);return b;}
 function strip(label,items){const n=document.createElement('div');n.className='sg-reactions';n.setAttribute('role','group');n.setAttribute('aria-label',label);n.append(...items);return n;}
 const chants=()=>strip('Chants',CHANTS.map(c=>button(c)));
 // One row of buttons plus a layer where everyone's reactions float up. send(value) returns the stored event.
 function create(send){
  const bar=strip('Reactions and chants',[...EMOJI.map(([v,l])=>button(v,l)),...CHANTS.map(c=>button(c))]),layer=document.createElement('div'),seen=new Set();let last=0,left=0;
  layer.className='sg-reaction-layer';layer.setAttribute('aria-hidden','true');bar.addEventListener('scroll',()=>{if(bar.isConnected)left=bar.scrollLeft;});
  function show(events){for(const e of events||[]){if(seen.has(e.id))continue;seen.add(e.id);if(seen.size>96)seen.delete(seen.values().next().value);while(layer.children.length>=4)layer.firstElementChild.remove();
   const bubble=document.createElement('span');bubble.className=isChant(e.emoji)?'sg-bubble sg-bubble-chant':'sg-bubble';bubble.textContent=e.emoji;if(e.name){const who=document.createElement('small');who.textContent=e.name;bubble.append(who);}bubble.dataset.at=performance.now();layer.append(bubble);setTimeout(()=>bubble.remove(),2400);}}
  bar.addEventListener('click',async ev=>{const b=ev.target.closest('button[data-emoji]');if(!b||Date.now()-last<1800)return;last=Date.now();try{const event=await send(b.dataset.emoji);if(event){show([event]);window.SanatanUI?.announce('Sent '+(b.getAttribute('aria-label')||b.textContent));}}catch(err){window.SanatanUI?.announce(err.message);}});
  // Screens that redraw themselves put the same bar back, with bubbles continuing where they were.
  function mount(host,{bar:withBar=true,chants:open=true}={}){for(const b of bar.querySelectorAll('.sg-chant'))b.disabled=!open;for(const b of layer.children)b.style.animationDelay=-(performance.now()-b.dataset.at)+'ms';host.classList.add('sg-reaction-host');host.classList.toggle('sg-low',!open);if(withBar)host.append(bar);else bar.remove();host.append(layer);if(withBar)bar.scrollLeft=left;}
  function clear(){layer.replaceChildren();seen.clear();left=0;}
  return {bar,layer,show,mount,clear};
 }
 return {create,chants,isChant};
})();
