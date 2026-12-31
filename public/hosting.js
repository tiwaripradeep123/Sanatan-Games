'use strict';
// Shown when someone who already has a room open tries to start another one.
(()=>{
 const make=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
 async function end(){const r=await fetch('/api/hosting/end',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const d=await r.json();if(!r.ok)throw Error(d.error||'Could not end the room.');return d;}
 function close(){document.getElementById('hosting-conflict')?.remove();}
 function conflict(hosting,retry){
  close();const title=make('h2',{textContent:'You can host one game at a time.'}),status=make('p',{});status.setAttribute('role','status');
  const keep=make('a',{className:'secondary',href:hosting.url,textContent:'Keep room '+hosting.code}),stop=make('button',{className:'primary',type:'button',textContent:'End it and start the new one'});
  const box=make('section',{id:'hosting-conflict',className:'card stack hosting-conflict',tabIndex:-1},title,make('p',{textContent:'Your '+hosting.name+' room is still open. Ending it closes the game for everyone in it.'}),make('div',{className:'row'},keep,stop),status);
  box.setAttribute('aria-label','You already have a room open');
  stop.addEventListener('click',async()=>{stop.disabled=true;status.textContent='Ending your room…';try{await end();close();await retry?.();}catch(e){status.textContent=e.message;stop.disabled=false;}});
  document.querySelector('main').prepend(box);box.focus();box.scrollIntoView({block:'start'});
 }
 // Returns true when the error was about hosting and has been handled.
 function handle(error,retry){if(error?.hosting){conflict(error.hosting,retry);return true;}if(error?.needsAge){location.href='/signin?'+new URLSearchParams({return:location.pathname});return true;}return false;}
 window.SanatanHosting={conflict,handle,end,close};
})();
