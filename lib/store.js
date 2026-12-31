const fs=require('node:fs');const path=require('node:path');
const KEEP=7;
function createStore(dir){
 fs.mkdirSync(dir,{recursive:true,mode:0o700});const file=path.join(dir,'state.json'),backups=path.join(dir,'backups');
 let state={profiles:{},tokens:{},rooms:{},archive:{}};if(fs.existsSync(file))state=JSON.parse(fs.readFileSync(file,'utf8'));state.archive??={};
 // One dated copy a day on the same volume, for undoing a bad change. It does not replace an off-volume backup.
 function backup(now=Date.now()){
  if(!fs.existsSync(file))return false;
  fs.mkdirSync(backups,{recursive:true,mode:0o700});const target=path.join(backups,'state-'+new Date(now).toISOString().slice(0,10)+'.json');if(fs.existsSync(target))return false;
  const tmp=target+'.tmp';fs.copyFileSync(file,tmp);fs.chmodSync(tmp,0o600);fs.renameSync(tmp,target);
  const old=fs.readdirSync(backups).filter(f=>/^state-\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(0,-KEEP);for(const f of old)fs.unlinkSync(path.join(backups,f));return true;
 }
 return{state,backup,save(){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state),{mode:0o600});fs.renameSync(tmp,file);}};
}
module.exports={createStore};
