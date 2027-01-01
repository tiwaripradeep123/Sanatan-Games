'use strict';
// Tells the server which time zone to use, so a new day starts at midnight where the person is.
(()=>{try{const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;if(zone)document.cookie='sg_tz='+encodeURIComponent(zone)+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');}catch{}
 const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 window.SanatanDay={today:day,number:()=>Math.floor(Date.parse(day()+'T00:00:00Z')/86400000)};
 // Things kept only in this browser carry the child's id, so each player has their own. The adult keeps the plain names.
 const child=document.cookie.match(/(?:^|; )sg_player=([0-9a-f-]{36})(?:;|$)/)?.[1]||'';
 window.SanatanPlayer={child,key:name=>child?name+':'+child:name};
})();
