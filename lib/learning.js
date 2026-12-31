'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const seeds=require('./learning-seeds'),shlokas=require('./shlokas');
const CATEGORIES=['shloka','story','discover','family','practice','resource','coloring'];
const AUDIENCES=['family','kids','teens','adults'];
const MAX_MEDIA=6*1024*1024,MAX_TOTAL=120*1024*1024;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const idOk=id=>typeof id==='string'&&/^[a-z0-9-]{1,80}$/.test(id);
const str=(v,max)=>{if(v==null)return '';if(typeof v!=='string'||v.length>max)throw fail(400,'Text is too long or invalid.');return v.trim();};
function validate(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw fail(400,'Invalid lesson.');
 const title=str(input.title,100),category=input.category,audience=input.audience;
 if(!title||!CATEGORIES.includes(category)||!AUDIENCES.includes(audience))throw fail(400,'Choose a title, category and audience.');
 const week=input.week==null||input.week===0?0:input.week,minutes=input.minutes??3;
 if(!Number.isInteger(week)||week<0||week>52||!Number.isInteger(minutes)||minutes<1||minutes>60)throw fail(400,'Invalid week or duration.');
 const result={title,category,audience,week,minutes,summary:str(input.summary,240),body:str(input.body,4000),verse:str(input.verse,1000),transliteration:str(input.transliteration,1000),practice:str(input.practice,600),sourceName:str(input.sourceName,200),sourceUrl:str(input.sourceUrl,300)};
 if(result.sourceUrl){let u;try{u=new URL(result.sourceUrl);}catch{throw fail(400,'Invalid source URL.');}if(u.protocol!=='https:'||!['drive.google.com','docs.google.com'].includes(u.hostname)||u.username||u.password)throw fail(400,'Use a Google Drive or Docs source URL.');}
 if(input.shloka!=null){if(typeof input.shloka!=='object'||Array.isArray(input.shloka))throw fail(400,'Invalid shloka text.');const shloka={};for(const key of Object.keys(shlokas.FIELDS)){const v=str(input.shloka[key],1000);if(v)shloka[key]=v;}if(Object.keys(shloka).length){if(!result.verse)throw fail(400,'Add the Sanskrit verse first.');const problem=shlokas.check(shloka,result);if(problem)throw fail(400,problem);result.shloka=shloka;}}
 if(input.quiz!=null){const q=input.quiz;if(!q||typeof q!=='object'||!Array.isArray(q.options)||q.options.length<2||q.options.length>4||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)throw fail(400,'Invalid quiz.');const question=str(q.question,240),options=q.options.map(v=>str(v,120)),explanation=str(q.explanation,400);if(!question||options.some(x=>!x)||new Set(options).size!==options.length)throw fail(400,'Add distinct quiz options and a question.');result.quiz={question,options,answer:q.answer,explanation};}
 return result;
}
function mediaType(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<8||bytes.length>MAX_MEDIA)throw fail(400,'Choose a file up to 6 MB.');
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
 if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')return 'image/webp';
 if(bytes.subarray(0,5).toString()==='%PDF-')return 'application/pdf';
 throw fail(415,'Only PNG, JPEG, WebP and PDF files are accepted.');
}
function createLearning(store,dataDir){
 const state=store.state,dir=path.join(dataDir,'learning-media');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 state.learningContent??={};
 if(!state.learningInitialized){for(const seed of seeds){const {id,...raw}=seed;const lesson=validate(raw);state.learningContent[id]={id,version:1,draft:lesson,published:{...lesson,version:1},updatedAt:Date.now()};}state.learningInitialized=true;}
 // Lessons saved before scripts and line meanings existed receive the starter text once, if their verse is unchanged.
 if(!state.learningShlokaText){for(const seed of seeds.filter(s=>s.shloka)){const r=state.learningContent[seed.id];for(const l of [r?.draft,r?.published])if(l&&!l.shloka&&l.verse===seed.verse&&l.transliteration===seed.transliteration)l.shloka={...seed.shloka};}state.learningShlokaText=true;}
 const records=state.learningContent;
 const record=id=>{if(!idOk(id)||!Object.hasOwn(records,id))throw fail(404,'Lesson not found.');return records[id];};
 function published(id){const r=record(id);if(!r.published)throw fail(404,'Lesson not found.');return r.published;}
 function publicView(id,lesson,detail=false){const base={id,title:lesson.title,summary:lesson.summary,category:lesson.category,audience:lesson.audience,week:lesson.week,minutes:lesson.minutes,version:lesson.version,media:lesson.media?{type:lesson.media.type,url:'/api/learning/media/'+id}:null};if(detail){Object.assign(base,{body:lesson.body,verse:lesson.verse,transliteration:lesson.transliteration,shloka:shlokas.view(lesson),practice:lesson.practice,quiz:lesson.quiz?{question:lesson.quiz.question,options:lesson.quiz.options}:null});}return base;}
 function list(){return Object.values(records).filter(r=>r.published).map(r=>publicView(r.id,r.published)).sort((a,b)=>(a.week||99)-(b.week||99)||a.title.localeCompare(b.title));}
 function printables(){return list().filter(l=>l.category==='coloring'&&l.media).map(({id,title,summary,audience,media})=>({id,title,summary,audience,media}));}
 function printable(id){const p=printables().find(x=>x.id===id);if(!p)throw fail(404,'Coloring page not found.');return p;}
 function findColoringSource(sourceUrl){const r=Object.values(records).find(r=>r.draft.category==='coloring'&&r.draft.sourceUrl===sourceUrl);return r?adminDetail(r.id):null;}
 function detail(id){return publicView(id,published(id),true);}
 function adminList(){return Object.values(records).map(r=>({id:r.id,title:r.draft.title,category:r.draft.category,week:r.draft.week,published:Boolean(r.published),version:r.version,updatedAt:r.updatedAt,hasMedia:Boolean(r.draft.media)})).sort((a,b)=>b.updatedAt-a.updatedAt);}
 function adminDetail(id){const r=record(id);return {id:r.id,version:r.version,draft:r.draft,published:Boolean(r.published)};}
 function save(input){const v=validate(input);let r;if(input.id){r=record(input.id);if(input.version!==r.version)throw fail(409,'Lesson changed. Reload before saving.');}else{if(Object.keys(records).length>=250)throw fail(409,'Content limit reached.');r={id:randomUUID(),version:0,published:null,draft:{}};records[r.id]=r;}
  if(r.draft.media)v.media=r.draft.media;
  r.draft=v;r.version++;r.updatedAt=Date.now();store.save();return adminDetail(r.id);
 }
 function attach(id,bytes,version){const r=record(id);if(version!==r.version)throw fail(409,'Lesson changed. Reload before uploading.');const type=mediaType(bytes);
  let total=0;for(const file of fs.readdirSync(dir)){if(/^[0-9a-f-]{36}$/.test(file))total+=fs.statSync(path.join(dir,file)).size;}
  if(total+bytes.length>MAX_TOTAL)throw fail(409,'Media storage limit reached.');
  const media={key:randomUUID(),type,size:bytes.length};fs.writeFileSync(path.join(dir,media.key),bytes,{mode:0o600,flag:'wx'});
  const old=r.draft.media;r.draft.media=media;r.version++;r.updatedAt=Date.now();store.save();cleanup(old);return adminDetail(id);
 }
 function cleanup(media){if(!media||Object.values(records).some(r=>r.draft.media?.key===media.key||r.published?.media?.key===media.key))return;if(/^[0-9a-f-]{36}$/.test(media.key))try{fs.unlinkSync(path.join(dir,media.key));}catch{}}
 function removeMedia(id,version){const r=record(id);if(version!==r.version)throw fail(409,'Lesson changed. Reload first.');const old=r.draft.media;delete r.draft.media;r.version++;r.updatedAt=Date.now();store.save();cleanup(old);return adminDetail(id);}
 function publish(id,version,active){const r=record(id);if(version!==r.version)throw fail(409,'Lesson changed. Reload before publishing.');if(active&&r.draft.category==='coloring'&&!r.draft.media)throw fail(400,'Attach a coloring sheet before publishing.');if(active&&!r.draft.body&&!r.draft.verse&&!r.draft.media)throw fail(400,'Add lesson text or media before publishing.');const old=r.published?.media;r.version++;r.published=active?{...r.draft,version:r.version}:null;r.updatedAt=Date.now();store.save();cleanup(old);return adminDetail(id);}
 function asset(id,admin=false){const media=(admin?record(id).draft:published(id)).media;if(!media||!/^[0-9a-f-]{36}$/.test(media.key))throw fail(404,'Media not found.');const file=path.join(dir,media.key);if(!fs.existsSync(file))throw fail(404,'Media not found.');return {file,type:media.type,size:media.size};}
 function check(id,input){const lesson=published(id);if(lesson.category==='coloring')throw fail(400,'Coloring downloads do not award XP.');if(input.version!==lesson.version)throw fail(409,'Lesson changed. Reopen it and try again.');if(lesson.quiz){if(!Number.isInteger(input.answer)||input.answer!==lesson.quiz.answer)return {correct:false,message:'Not quite. Review the lesson and try again.'};}else if(input.confirm!==true)throw fail(400,'Confirm you have finished the activity.');return {correct:true,title:lesson.title,category:lesson.category,explanation:lesson.quiz?.explanation||'Well done. Take what you learned into your day.'};}
 return {list,printables,printable,findColoringSource,detail,adminList,adminDetail,save,attach,removeMedia,publish,asset,check};
}
module.exports={createLearning,validate,mediaType,MAX_MEDIA,CATEGORIES,AUDIENCES};
