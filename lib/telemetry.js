'use strict';
const {randomBytes,createHmac}=require('node:crypto');
const NOTICE='2026-12-telemetry-v1',DAY=86400000,KEEP=30;
const SECTIONS=['home','play','learn','connect','journey','account'];
const SIZES=['small','medium','large'];
const fail=(status,message)=>Object.assign(new Error(message),{status});
function device(ua){
 const s=String(ua||'').slice(0,1024);
 const os=/iPad|iPhone|iPod/i.test(s)?'iOS/iPadOS':/Android/i.test(s)?'Android':/Windows/i.test(s)?'Windows':/Macintosh|Mac OS/i.test(s)?'macOS':/CrOS/i.test(s)?'ChromeOS':/Linux/i.test(s)?'Linux':'Other';
 const kind=/iPad|Tablet|Android(?!.*Mobile)/i.test(s)?'Tablet':/Mobile|iPhone|iPod/i.test(s)?'Phone':s?'Desktop/other':'Unknown';
 const browser=/Edg|EdgiOS|EdgA/i.test(s)?'Edge':/Firefox|FxiOS/i.test(s)?'Firefox':/Chrome|CriOS|Chromium/i.test(s)?'Chrome':/Safari/i.test(s)?'Safari':'Other';
 return {os,kind,browser};
}
function createTelemetry(store){
 const state=store.state;state.telemetryPreferences??={};state.telemetryDays??={};
 const prefs=state.telemetryPreferences,days=state.telemetryDays;state.basicAnalyticsDays??={};const basic=state.basicAnalyticsDays;
 const signed=id=>Boolean(state.profiles[id]?.googleId);
 const date=now=>new Date(now).toISOString().slice(0,10);
 function prune(now){let changed=false;const cutoff=date(now-(KEEP-1)*DAY);for(const key of Object.keys(days))if(key<cutoff||key>date(now)){delete days[key];changed=true;}return changed;}
 function get(id){if(!signed(id))throw fail(401,'Google sign-in required.');const p=prefs[id];return {enabled:p?.enabled===true&&p.version===NOTICE,version:NOTICE,updatedAt:p?.updatedAt||null};}
 function set(id,b,now=Date.now()){
  if(!signed(id))throw fail(401,'Google sign-in required.');
  if(typeof b.enabled!=='boolean'||(b.enabled&&(b.adult!==true||b.version!==NOTICE)))throw fail(400,'Explicit adult consent and the current notice are required.');
  prefs[id]={enabled:b.enabled,version:NOTICE,updatedAt:new Date(now).toISOString()};store.save();return get(id);
 }
 const increment=(o,k)=>{o[k]=(o[k]||0)+1;};
 function record(id,b,ua,now=Date.now()){
  if(!signed(id)||!get(id).enabled)return {recorded:false};
  if(!SECTIONS.includes(b.section)||!SIZES.includes(b.size))throw fail(400,'Invalid analytics category.');
  const key=date(now);const removed=prune(now);
  const d=days[key]??={salt:randomBytes(32).toString('hex'),seen:{},users:0,sections:{},devices:{},os:{},browsers:{},sizes:{}};
  const pseudonym=createHmac('sha256',d.salt).update(id).digest('hex');
  let row=d.seen[pseudonym];if(!row){if(d.users>=10000){if(removed)store.save();return {recorded:false};}row=d.seen[pseudonym]={sections:[]};d.users++;const x=device(ua);increment(d.devices,x.kind);increment(d.os,x.os);increment(d.browsers,x.browser);increment(d.sizes,b.size);}
  if(row.sections.includes(b.section)){if(removed)store.save();return {recorded:false};}
  row.sections.push(b.section);increment(d.sections,b.section);store.save();return {recorded:true};
 }
 function recordBasic(pathname,headers={},now=Date.now()){if(/(?:^|;\s*)sg_basic_analytics=off(?:;|$)/.test(headers.cookie||'')||headers['sec-gpc']==='1'||headers.dnt==='1'||headers['sec-purpose']?.includes('prefetch')||headers.purpose==='prefetch')return;const section=pathname==='/'?'home':pathname.startsWith('/play')?'play':pathname.startsWith('/learn')||pathname.startsWith('/festivals')?'learn':pathname==='/connect'||pathname==='/community/ideas'?'connect':null;if(!section)return;const ua=String(headers['user-agent']||'');if(/bot|crawler|spider|preview|headless/i.test(ua))return;const key=date(now);for(const k of Object.keys(basic))if(k<date(now-(KEEP-1)*DAY)||k>key)delete basic[k];const d=basic[key]??={views:0,sections:{},devices:{},os:{},browsers:{}};const x=device(ua);d.views++;increment(d.sections,section);increment(d.devices,x.kind);increment(d.os,x.os);increment(d.browsers,x.browser);try{store.save();}catch{console.warn('Basic analytics could not be saved.');}}
 function basicSummary(now){const cutoff=date(now-(KEEP-1)*DAY);const totals={views:0,sections:{},devices:{},os:{},browsers:{},daily:[]};for(const [k,d] of Object.entries(basic).sort()){if(k<cutoff||k>date(now))continue;totals.views+=d.views;totals.daily.push({date:k,views:d.views});for(const dim of ['sections','devices','os','browsers'])for(const [name,n] of Object.entries(d[dim]))totals[dim][name]=(totals[dim][name]||0)+n;}return totals;}
 function summary(now=Date.now()){
  if(prune(now))store.save();const totals={activeAccountDays:0,sections:{},devices:{},os:{},browsers:{},sizes:{}};
  const daily=Object.entries(days).sort(([a],[b])=>a.localeCompare(b)).map(([date,d])=>{totals.activeAccountDays+=d.users;for(const k of ['sections','devices','os','browsers','sizes'])for(const [name,n] of Object.entries(d[k]))totals[k][name]=(totals[k][name]||0)+n;return {date,activeAccounts:d.users};});
  return {...totals,basic:basicSummary(now),daily,windowDays:KEEP,optedIn:Object.values(prefs).filter(p=>p.enabled&&p.version===NOTICE).length,definition:'Opted-in adult accounts only; one account per day and section. Device categories reflect the first visit of each day, not unique devices.'};
 }
 return {get,set,record,recordBasic,summary};
}
module.exports={createTelemetry,device,NOTICE};
