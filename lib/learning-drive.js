'use strict';
const {createSign}=require('node:crypto');
const {MAX_MEDIA,mediaType}=require('./learning');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const FOLDER='application/vnd.google-apps.folder',DOC='application/vnd.google-apps.document';
const SUPPORTED=new Set([DOC,'application/pdf','image/png','image/jpeg','image/webp']);
const ID=/^[A-Za-z0-9_-]{10,200}$/;
function parseFolder(value){
 if(typeof value!=='string'||value.length>500)throw fail(400,'Enter a Google Drive folder link or ID.');
 const input=value.trim();if(!input)return '';if(ID.test(input))return input;
 try{const u=new URL(input),match=u.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]{10,200})\/?$/);if(u.protocol==='https:'&&u.hostname==='drive.google.com'&&!u.username&&!u.password&&!u.port&&match)return match[1];}catch{}
 throw fail(400,'Enter a valid Google Drive folder link or ID.');
}
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function createDriveImporter(env,fetcher=fetch){
 const root=String(env.GOOGLE_DRIVE_LIBRARY_FOLDER_ID||'').trim(),configured=Boolean(ID.test(root)&&env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON);
 let token=null,expires=0;
 async function authorization(){
  if(!configured)throw fail(503,'Drive import is not configured. Download a file from Drive and upload it instead.');
  if(token&&Date.now()<expires)return token;
  try{
   const key=JSON.parse(env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON);
   if(key.type!=='service_account'||typeof key.client_email!=='string'||typeof key.private_key!=='string')throw Error('Invalid service account');
   const now=Math.floor(Date.now()/1000),header=encode({alg:'RS256',typ:'JWT'}),claims=encode({iss:key.client_email,scope:'https://www.googleapis.com/auth/drive.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
   const assertion=header+'.'+claims+'.'+createSign('RSA-SHA256').update(header+'.'+claims).sign(key.private_key).toString('base64url');
   const response=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(10000),redirect:'error'});
   if(!response.ok)throw Error('Token request failed');const data=await response.json();if(typeof data.access_token!=='string')throw Error('Missing token');token=data.access_token;expires=Date.now()+Math.max(0,Math.min(3300,Number(data.expires_in||3600)-120))*1000;return token;
  }catch{throw fail(502,'Drive authorization failed. Check the read-only service account and folder sharing.');}
 }
 async function get(route,query={}){
  const url=new URL('https://www.googleapis.com/drive/v3/'+route);for(const [k,v] of Object.entries(query))url.searchParams.set(k,v);
  const auth=await authorization();
  try{const r=await fetcher(url.toString(),{headers:{Authorization:'Bearer '+auth},signal:AbortSignal.timeout(15000),redirect:'error'});if(!r.ok){let reason='';try{const data=await r.json();reason=data?.error?.errors?.[0]?.reason||data?.error?.status||'';}catch{}const code=r.status;let hint=code===404?'The selected folder or file is not visible to the service account. Verify the folder ID and direct Viewer access.':code===401?'Google rejected the service account token.':code===403?'Google denied access. Check the Drive API is enabled for the service-account project and the account has Viewer access.':code===400?'Google rejected the Drive request. Check the folder ID and API request.':code===429?'Google Drive rate limit reached. Retry later.':'Google Drive returned an upstream error.';if(['accessNotConfigured','SERVICE_DISABLED','serviceDisabled'].includes(reason))hint='Google Drive API is disabled for the service-account project. Enable it in Google Cloud.';const safe=/^[A-Za-z_]{1,64}$/.test(reason)?' · '+reason:'';throw fail(502,'Drive HTTP '+code+safe+': '+hint);}return r;}catch(e){if(e.status)throw e;throw fail(502,'Drive network request failed or timed out. Retry sync.');}
 }
 async function list(){
  if(!configured)return {configured:false,files:[],truncated:false};
  const files=[],queue=[{id:root,path:'',depth:0}],seen=new Set();let truncated=false,calls=0;
  while(queue.length&&files.length<200&&calls<40){
   const folder=queue.shift();if(seen.has(folder.id))continue;seen.add(folder.id);let pageToken;
   do{
    const params={q:"'"+folder.id+"' in parents and trashed = false",fields:'nextPageToken,incompleteSearch,files(id,name,mimeType,size,md5Checksum,modifiedTime,thumbnailLink,thumbnailVersion)',pageSize:'100',supportsAllDrives:'true',includeItemsFromAllDrives:'true'};if(pageToken)params.pageToken=pageToken;
    const data=await(await get('files',params)).json();calls++;if(data.incompleteSearch||!Array.isArray(data.files))throw fail(502,'Drive returned an incomplete folder listing.');
    for(const f of data.files||[]){if(!ID.test(f.id)||typeof f.name!=='string')continue;const name=f.name.slice(0,180);if(f.mimeType===FOLDER){if(folder.depth<5)queue.push({id:f.id,path:(folder.path+name+'/').slice(0,400),depth:folder.depth+1});else truncated=true;}else if(SUPPORTED.has(f.mimeType)){if(files.length>=200){truncated=true;break;}files.push({id:f.id,name,mime:f.mimeType,path:folder.path,size:Number(f.size)||0,checksum:String(f.md5Checksum||''),modifiedTime:String(f.modifiedTime||''),thumbnailLink:typeof f.thumbnailLink==='string'?f.thumbnailLink:'',thumbnailVersion:String(f.thumbnailVersion||'')});}}
    pageToken=data.nextPageToken;if(pageToken&&(calls>=40||files.length>=200))truncated=true;
   }while(pageToken&&calls<40&&files.length<200);
  }
  return {configured:true,files,truncated:truncated||queue.length>0};
 }
 async function bounded(response,max){const declared=Number(response.headers.get('content-length')||0);if(declared>max){try{await response.body?.cancel();}catch{}throw fail(413,'File is too large.');}const chunks=[];let size=0;for await(const chunk of response.body||[]){size+=chunk.length;if(size>max)throw fail(413,'File is too large.');chunks.push(Buffer.from(chunk));}return Buffer.concat(chunks);}
 async function verifyFolder(){const data=await(await get('files/'+root,{fields:'id,mimeType,trashed',supportsAllDrives:'true'})).json();if(data.id!==root||data.mimeType!==FOLDER||data.trashed)throw fail(400,'The approved source is not an accessible Drive folder.');}
 async function readListed(file,listing){
  if(!configured||!file||!ID.test(file.id)||!listing?.files?.includes(file)||listing.truncated)throw fail(404,'File is not in a complete configured folder listing.');
  if(!SUPPORTED.has(file.mime)||file.mime===DOC)throw fail(415,'Only printable images and PDFs are supported.');
  if(file.size>MAX_MEDIA)throw fail(413,'File is too large (6 MB maximum).');
  const bytes=await bounded(await get('files/'+file.id,{alt:'media',supportsAllDrives:'true'}),MAX_MEDIA);
  if(mediaType(bytes)!==file.mime)throw fail(415,'File type does not match the Drive item.');
  if(file.checksum&&require('node:crypto').createHash('md5').update(bytes).digest('hex')!==file.checksum)throw fail(409,'Drive file changed during sync. Retry.');
  return bytes;
 }
 async function thumbnail(file){
  try{
   const u=new URL(file.thumbnailLink.replace(/=s\d+$/,'=s480'));
   if(u.protocol!=='https:'||!['lh3.googleusercontent.com','lh4.googleusercontent.com','lh5.googleusercontent.com','lh6.googleusercontent.com','drive.google.com'].includes(u.hostname)||u.username||u.password||u.port)return null;
   const response=await fetcher(u.href,{headers:{Authorization:'Bearer '+await authorization()},signal:AbortSignal.timeout(10000),redirect:'error'});
   if(!response.ok)return null;
   const bytes=await bounded(response,512*1024),type=mediaType(bytes);
   return type.startsWith('image/')?{bytes,type}:null;
  }catch{return null;}
 }
 async function read(id){
  if(!configured)throw fail(503,'Drive import is not configured.');
  if(typeof id!=='string'||!ID.test(id))throw fail(400,'Invalid Drive file.');
  const listing=await list(),file=listing.files.find(f=>f.id===id);if(!file)throw fail(404,'File is not in the configured learning folder.');
  const sourceUrl='https://drive.google.com/open?id='+id;
  if(file.mime===DOC){const bytes=await bounded(await get('files/'+id+'/export',{mimeType:'text/plain'}),24000);const body=bytes.toString('utf8').trim();if(body.length>4000)throw fail(413,'Document is too long for one lesson. Split it into shorter lessons or paste a selected excerpt.');return {title:file.name.slice(0,100),sourceName:file.name,sourceUrl,body};}
  if(file.size>MAX_MEDIA)throw fail(413,'File is too large (6 MB maximum).');
  const bytes=await bounded(await get('files/'+id,{alt:'media',supportsAllDrives:'true'}),MAX_MEDIA);
  if(mediaType(bytes)!==file.mime)throw fail(415,'File type does not match the Drive item.');
  return {title:file.name.slice(0,100),sourceName:file.name,sourceUrl,body:'',bytes};
 }
 return {configured,list,read,readListed,thumbnail,verifyFolder};
}
module.exports={createDriveImporter,parseFolder};
