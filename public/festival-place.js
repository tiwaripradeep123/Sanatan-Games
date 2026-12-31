'use strict';
// The time zone people pick for festivals and events. Until they pick one we guess from the device.
// Streaks and daily limits keep following the device clock, see local-day.js.
(()=>{
 const KEY='sg-festival-zone',INDIA='Asia/Kolkata';
 const PLACES=[['Bharat / India',INDIA],['New York','America/New_York'],['Toronto','America/Toronto'],['Halifax','America/Halifax'],['Chicago, Houston','America/Chicago'],['Denver','America/Denver'],['Phoenix','America/Phoenix'],['Los Angeles','America/Los_Angeles'],['Vancouver','America/Vancouver'],['Anchorage','America/Anchorage'],['Honolulu','Pacific/Honolulu']];
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const valid=z=>{try{new Intl.DateTimeFormat('en-US',{timeZone:z});return true;}catch{return false;}};
 let device='UTC',saved='';
 try{device=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch{}
 if(device==='Asia/Calcutta')device=INDIA; // Chrome still reports the older name.
 try{saved=localStorage.getItem(KEY)||'';}catch{}
 if(!valid(saved)||!saved)saved='';
 // Safari drops script-set cookies after a week, so the saved choice is copied back on every page.
 const remember=()=>{if(saved)document.cookie='sg_festival_tz='+encodeURIComponent(saved)+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');};
 remember();
 const place={
  get zone(){return saved||device;},get chosen(){return Boolean(saved);},get india(){return place.zone===INDIA;},
  get label(){return PLACES.find(p=>p[1]===place.zone)?.[0]||place.zone.replace(/_/g,' ');},
  form(id){const known=PLACES.some(p=>p[1]===device),rows=known?PLACES:[['My device’s time zone ('+device.replace(/_/g,' ')+')',device],...PLACES];if(!rows.some(p=>p[1]===place.zone))rows.push([place.label,place.zone]);
   return '<form class="stack" data-festival-place><label class="label" for="'+id+'">Time zone</label><select id="'+id+'" name="zone">'+rows.map(([name,zone])=>'<option value="'+esc(zone)+'"'+(zone===place.zone?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select><button class="primary" type="submit">Save time zone</button></form>';},
  // Shown once, until a choice is saved. Afterwards the setting lives under Preferences.
  prompt(){return saved?'<p class="small muted place-note">Your time zone: '+esc(place.label)+'. Festival dates are for '+(place.india?'India':'New York')+'. <a href="/account#festival-place">Change in Preferences</a></p>':'<section class="card place-prompt"><h2>Where do you celebrate?</h2><p>Our best guess is already selected. We use this for events and festivals, and you only need to set it once.</p>'+place.form('place-prompt-zone')+'</section>';}
 };
 window.SanatanPlace=place;
 document.addEventListener('submit',e=>{const form=e.target.closest?.('[data-festival-place]');if(!form)return;e.preventDefault();
  saved=form.elements.zone.value;try{localStorage.setItem(KEY,saved);}catch{}remember();
  document.dispatchEvent(new Event('sg-place-change'));window.SanatanUI?.announce('Time zone for festivals saved: '+place.label+'.');
 });
 if(location.pathname==='/account')document.addEventListener('DOMContentLoaded',()=>{
  const main=document.querySelector('main'),app=document.querySelector('#community-app'),section=document.createElement('section');section.id='festival-place';section.className='card space-top accessibility-settings';
  section.innerHTML='<h2>Time zone for events and festivals</h2><p>Set it once and we use it for events and festivals. Festival dates are ready for India and for New York; everywhere else sees the New York dates. '+(saved?'':'Our best guess is already selected. ')+'It stays on this browser, even when you play as a guest. Your streak and daily limits still follow your device’s clock.</p>'+place.form('place-zone')+'<p id="place-status" role="status"></p>';
  main.append(section);document.addEventListener('sg-place-change',()=>{document.getElementById('place-status').textContent='Saved: '+place.label+'. Festival dates are for '+(place.india?'India':'New York')+'.';});
  const go=()=>{if(location.hash==='#festival-place')section.scrollIntoView();};go();window.addEventListener('hashchange',go);
  // The account cards load above this one, so scroll again once they are in place.
  if(app?.getAttribute('aria-busy')==='true')new MutationObserver((_,o)=>{if(app.getAttribute('aria-busy')==='false'){o.disconnect();go();}}).observe(app,{attributes:true,attributeFilter:['aria-busy']});
 });
})();
