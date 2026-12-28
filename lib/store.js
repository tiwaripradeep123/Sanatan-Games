const fs=require('node:fs');const path=require('node:path');
function createStore(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});const file=path.join(dir,'state.json');let state={profiles:{},tokens:{},rooms:{},archive:{}};if(fs.existsSync(file))state=JSON.parse(fs.readFileSync(file,'utf8'));state.archive??={};return{state,save(){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state),{mode:0o600});fs.renameSync(tmp,file);}};}
module.exports={createStore};
