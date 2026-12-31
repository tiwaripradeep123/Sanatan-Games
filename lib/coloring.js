'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash,randomUUID}=require('node:crypto');
const {createDriveImporter,parseFolder}=require('./learning-drive');
const {MAX_MEDIA,mediaType}=require('./learning');
const TYPES=new Set(['application/pdf','image/png','image/jpeg','image/webp']);
const MAX_TOTAL=120*1024*1024,INTERVAL=30*60*1000;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const hash=x=>createHash('sha256').update(x).digest('hex');
const publicId=id=>'sheet-'+hash('coloring:'+id).slice(0,32);
const keyOK=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
const clean=(s,max)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
function parseTags(value){return [...new Map(String(value??'').split('+').map(t=>clean(t,40)).filter(Boolean).slice(0,12).map(t=>[t.toLocaleLowerCase(),t[0].toLocaleUpperCase()+t.slice(1)])).values()];}
function parseAge(value){const v=String(value??'').trim().toLowerCase();if(v==='all'||v==='all ages')return {label:'All ages',min:0,max:120};const m=v.match(/^(\d{1,2})(?:[-–](\d{1,2})|(\+))?$/);if(m){const min=Number(m[1]),max=m[3]?120:Number(m[2]??m[1]);if(min<=max&&min<=99&&max<=120)return {label:min===max?String(min):m[3]?min+'+':min+'–'+max,min,max};}return {label:'Not specified',min:null,max:null};}
function parseName(name){const base=String(name).replace(/\.(pdf|png|jpe?g|webp)$/i,''),parts=base.split('__'),valid=parts.length===3;return {title:clean((valid?parts[0]:base).replace(/_/g,' '),120)||'Coloring sheet',tags:valid?parseTags(parts[1]):[],age:parseAge(valid?parts[2]:'')};}
function createColoring(store,dir,env,{importerFactory=createDriveImporter,legacySource=()=>null,now=Date.now}={}){
 const state=store.state,cache=path.join(dir,'coloring-cache');fs.mkdirSync(cache,{recursive:true,mode:0o700});
 state.coloringCatalog??={items:{},managedLegacy:{},overrides:{},downloads:{},lastSuccess:null,lastAttempt:null,error:null,skipped:[],snapshotRoot:null};
 const c=state.coloringCatalog;
 // The legacy folder was never approved for unattended publishing. Adopt the dedicated deployment default once, but keep publishing off.
 if(!Object.hasOwn(state,'coloringAutoPublish')){state.coloringAutoPublish=false;if(env.GOOGLE_DRIVE_COLORING_FOLDER_ID)state.coloringDriveFolderId=parseFolder(env.GOOGLE_DRIVE_COLORING_FOLDER_ID);}
 const folder=()=>state.coloringDriveFolderId??String(env.GOOGLE_DRIVE_COLORING_FOLDER_ID||'').trim();
 const enabled=()=>state.coloringAutoPublish===true;
 let running=false,importer=null,importerRoot=null,revision=0;
 function getImporter(){const root=folder();if(!importer||importerRoot!==root){importerRoot=root;importer=importerFactory({...env,GOOGLE_DRIVE_LIBRARY_FOLDER_ID:root});}return importer;}
 function filePath(key){if(!keyOK(key))throw fail(404,'Coloring file not found.');return path.join(cache,key);}
 function exists(key){return keyOK(key)&&fs.existsSync(filePath(key));}
 function put(bytes){const key=hash(bytes),file=filePath(key);if(!exists(key)){const tmp=path.join(cache,'tmp-'+randomUUID());try{fs.writeFileSync(tmp,bytes,{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch{}}}return key;}
 function prune(){const keep=new Set(Object.values(c.items).flatMap(x=>[x.key,x.previewKey]));for(const key of fs.readdirSync(cache)){if((keyOK(key)&&!keep.has(key))||/^tmp-[0-9a-f-]{36}$/.test(key))try{fs.unlinkSync(filePath(key));}catch{}}}
 function visible(){return enabled()&&c.snapshotRoot===folder();}
 function meta(item){return {...item.meta,...(c.overrides[item.id]||{})};}
 function view(item){const m=meta(item),url='/api/printables/'+item.id+'/media';return {id:item.id,title:m.title,summary:'',audience:'kids',tags:m.tags.length?m.tags:['Uncategorized'],age:m.age,addedAt:item.addedAt,downloads:c.downloads[item.id]||0,media:{type:item.mime,url},previewUrl:item.previewKey?'/api/printables/'+item.id+'/preview':item.mime.startsWith('image/')?url:null};}
 function list(){return visible()?Object.values(c.items).filter(x=>exists(x.key)).map(view):[];}
 function detail(id){const item=visible()&&Object.hasOwn(c.items,id)?c.items[id]:null;if(!item||!exists(item.key))throw fail(404,'Coloring page not found.');return view(item);}
 function asset(id,preview=false){detail(id);const item=c.items[id],key=preview?item.previewKey:item.key;if(!exists(key))throw fail(404,'Coloring file not found.');return {file:filePath(key),type:preview?item.previewType:item.mime,size:fs.statSync(filePath(key)).size,title:meta(item).title};}
 function count(id){if(!visible()||!Object.hasOwn(c.items,id))return;c.downloads[id]=(c.downloads[id]||0)+1;store.save();}
 function manages(id){return Object.hasOwn(c.managedLegacy,id);}
 function settings(){return {folderId:folder(),configured:getImporter().configured,credentialsConfigured:Boolean(env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON),enabled:enabled(),running,lastSuccess:c.lastSuccess,lastAttempt:c.lastAttempt,error:c.error,skipped:c.skipped,count:list().length,items:list(),intervalMinutes:30};}
 function configure(input){const root=parseFolder(input.folder),active=input.enabled===true;if(active&&!root)throw fail(400,'Select an approved coloring folder.');if(active&&input.approved!==true)throw fail(400,'Confirm the folder contains only material approved for public distribution.');if(active&&!env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON)throw fail(409,'Connect the read-only Drive service account before enabling automatic publishing.');const changed=root!==folder()||active!==enabled();state.coloringDriveFolderId=root;state.coloringAutoPublish=active;if(changed){revision++;c.snapshotRoot=null;c.error=null;c.lastAttempt=null;c.lastSuccess=null;c.skipped=[];}store.save();return settings();}
 function override(id,input){if(!Object.hasOwn(c.items,id)||!visible())throw fail(404,'Coloring page not found.');if(input.reset===true)delete c.overrides[id];else{const title=clean(input.title,120);if(!title)throw fail(400,'Enter a title.');c.overrides[id]={title,tags:parseTags(input.tags),age:parseAge(input.age)};}store.save();return settings();}
 async function sync(){
  if(running)return {ok:false,busy:true};
  if(!enabled()||!getImporter().configured)return {ok:false,disabled:true};
  running=true;const root=folder(),generation=revision,drive=getImporter();c.lastAttempt=now();
  try{
   store.save();await drive.verifyFolder();
   const listing=await drive.list();
   if(!listing.configured||listing.truncated||!Array.isArray(listing.files))throw fail(502,'Drive listing is incomplete. Last successful catalog kept.');
   const next={},managed={...c.managedLegacy},skipped=[];let total=0;
   for(const file of listing.files){
    if(!TYPES.has(file.mime))continue;
    if(!Number.isSafeInteger(file.size)||file.size<8||file.size>MAX_MEDIA){skipped.push({name:clean(file.name,180),reason:'File must be between 8 bytes and 6 MB.'});continue;}
    const legacy=legacySource('https://drive.google.com/open?id='+file.id),id=legacy?.published?legacy.id:publicId(file.id);if(legacy?.published)managed[legacy.id]=true;
    if(Object.hasOwn(next,id))continue;
    const old=c.items[id],same=old&&old.mime===file.mime&&Boolean(file.checksum||file.modifiedTime)&&old.version===(file.checksum||file.modifiedTime)&&exists(old.key);
    let key,size,previewKey=null,previewType=null;
    if(same){key=old.key;size=old.size;if(exists(old.previewKey)&&old.thumbnailVersion===file.thumbnailVersion){previewKey=old.previewKey;previewType=old.previewType;}}
    else {const bytes=await drive.readListed(file,listing);if(bytes.length!==file.size||mediaType(bytes)!==file.mime)throw fail(409,'A Drive file changed or is invalid. Last successful catalog kept.');size=bytes.length;key=put(bytes);}
    total+=size;if(total>MAX_TOTAL)throw fail(409,'Coloring cache exceeds 120 MB. Last successful catalog kept.');
    if(!previewKey&&file.mime==='application/pdf'&&file.thumbnailLink){const p=await drive.thumbnail(file);if(p){previewKey=put(p.bytes);previewType=p.type;}}
    next[id]={id,key,size,mime:file.mime,version:file.checksum||file.modifiedTime,thumbnailVersion:file.thumbnailVersion,previewKey,previewType,meta:parseName(file.name),addedAt:old?.addedAt??now()};
    if(generation!==revision||root!==folder()||!enabled())throw fail(409,'Coloring settings changed during sync.');
   }
   if(generation!==revision||root!==folder()||!enabled())throw fail(409,'Coloring settings changed during sync.');
   const previous={items:c.items,managedLegacy:c.managedLegacy,snapshotRoot:c.snapshotRoot,lastSuccess:c.lastSuccess,error:c.error,skipped:c.skipped};
   Object.assign(c,{items:next,managedLegacy:managed,snapshotRoot:root,lastSuccess:now(),error:null,skipped});
   try{store.save();}catch(e){Object.assign(c,previous);throw e;}
   prune();return {ok:true,count:Object.keys(next).length,skipped:skipped.length};
  }catch(e){if(generation===revision){c.error=e.status?clean(e.message,240):'Coloring sync failed. Last successful catalog kept.';console.warn('Coloring sync:',c.error);store.save();}prune();return {ok:false};}
  finally{running=false;}
 }
 function tick(){if(enabled()&&getImporter().configured&&!running&&(!c.lastAttempt||now()-c.lastAttempt>=INTERVAL))void sync().catch(()=>console.error('Coloring sync could not save status.'));}
 return {list,detail,asset,count,manages,settings,configure,override,sync,tick};
}
module.exports={createColoring,parseName,parseAge,parseTags,publicId,INTERVAL};
