'use strict';
// A person's day ends at midnight where they live. The browser reports its IANA zone
// in the sg_tz cookie; anything missing or unknown falls back to UTC.
const known=new Map();
function validZone(value){
 if(typeof value!=='string'||!/^[A-Za-z0-9_+\-/]{1,64}$/.test(value))return 'UTC';
 if(known.has(value))return known.get(value);
 let zone='UTC';try{new Intl.DateTimeFormat('en-US',{timeZone:value});zone=value;}catch{}
 if(known.size>1000)known.clear();
 known.set(value,zone);return zone;
}
const formats=new Map();
function localDay(ms,zone='UTC'){
 if(zone==='UTC')return new Date(ms).toISOString().slice(0,10);
 let f=formats.get(zone);
 if(!f){f=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});if(formats.size>500)formats.clear();formats.set(zone,f);}
 const p=Object.fromEntries(f.formatToParts(ms).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
// Calendar arithmetic on a YYYY-MM-DD string, independent of daylight saving changes.
const addDays=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
function zoneFromCookie(cookie,name='sg_tz'){const raw=String(cookie||'').split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1);if(!raw)return 'UTC';try{return validZone(decodeURIComponent(raw));}catch{return 'UTC';}}
// Festivals and events use the place a person picked, or their device's zone until they pick one.
function festivalZone(cookie){const picked=zoneFromCookie(cookie,'sg_festival_tz');return picked==='UTC'?zoneFromCookie(cookie):picked;}
module.exports={festivalZone,validZone,localDay,addDays,zoneFromCookie};
