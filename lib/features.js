'use strict';
// Switches for parts of the site that are not open to everyone yet. The owner changes them at /admin.
// To add one: give it an entry here, ask `features.allows(key, isAdminAccount)` on the server, and read
// `features` from /api/nav-profile in the browser.
const fail=(status,message)=>Object.assign(new Error(message),{status});
const MODES=Object.freeze(['off','admins','everyone']);
const FEATURES=Object.freeze({
 'new-home':{name:'New home page',about:'The home page with the temple and river that follows the time of day. When it is off, visitors see the earlier home page.',start:'everyone'},
 children:{name:'Child profiles',about:'Children on a grown-up’s account, their shloka path and the family invite.',start:'admins',warning:'Opening this to everyone means keeping details about other people’s children. Have children’s privacy law checked first.'},
 'logo-vote':{name:'Logo vote',about:'Visitors vote for one of five new logos. The counts are on the Community & consent page.',start:'admins',warning:'The seven days start as soon as you save this, and trial votes are cleared.'}
});
function createFeatures(store){
 const state=store.state;state.features??={};
 const known=key=>Object.hasOwn(FEATURES,key);
 const mode=key=>{if(!known(key))return 'off';const saved=Object.hasOwn(state.features,key)?state.features[key].mode:null;return MODES.includes(saved)?saved:FEATURES[key].start;};
 const allows=(key,admin)=>mode(key)==='everyone'||mode(key)==='admins'&&admin===true;
 function set(key,value){if(typeof key!=='string'||!known(key)||!MODES.includes(value))throw fail(400,'Choose off, admins only or everyone.');state.features[key]={mode:value,at:new Date().toISOString()};store.save();}
 return {mode,allows,set,list:()=>Object.entries(FEATURES).map(([key,f])=>({key,name:f.name,about:f.about,warning:f.warning||'',mode:mode(key)})),open:admin=>Object.keys(FEATURES).filter(key=>allows(key,admin))};
}
module.exports={createFeatures,FEATURES,MODES};
