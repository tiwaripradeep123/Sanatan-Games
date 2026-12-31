'use strict';
(async()=>{
 try{
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;const p=location.pathname;
  if(p.startsWith('/admin')||p==='/privacy'||new URLSearchParams(location.search).has('projector'))return;
  const section=p.startsWith('/play')||new URLSearchParams(location.search).has('room')?'play':p.startsWith('/learn')?'learn':p.startsWith('/connect')||p.startsWith('/community')?'connect':p.startsWith('/practice')||p==='/journey'?'journey':p==='/account'?'account':p==='/'?'home':null;
  if(!section)return;
  const who=await fetch('/api/nav-profile');if(!who.ok||!(await who.json()).signedIn)return;
  const r=await fetch('/api/telemetry/preferences');if(!r.ok||!(await r.json()).enabled)return;
  const size=innerWidth<600?'small':innerWidth<1024?'medium':'large';
  await fetch('/api/telemetry/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({section,size})});
 }catch{}
})();
