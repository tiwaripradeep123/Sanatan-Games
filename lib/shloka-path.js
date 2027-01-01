'use strict';
// One shloka, three ways in. A child walks each shloka line by line: 'listens' taps a picture, 'reads-a-little' finds
// the missing word and 'reads-well' picks the meaning. Grown-ups get the words, a thought and a question for home.
const fail=(status,message)=>Object.assign(new Error(message),{status});
// word: [Devanagari, how to say it, meaning, right picture, other picture]
// gap: [the line with ___, clue, right word, other word, other word]; words are [Devanagari, how to say it]
const SHLOKAS=Object.freeze({
 vakratunda:{
  name:'Vakratunda',
  lines:[
   {text:'वक्रतुण्ड महाकाय',say:'vakra-tunda mahaa-kaaya',meaning:'You of the curved trunk and mighty form',
    word:['महा','ma-haa','Very big!','modak-big','modak-small'],gap:['वक्रतुण्ड ___','the one with a mighty form',['महाकाय','ma-haa-kaa-ya'],['सर्वदा','sar-va-daa'],['सूर्य','soor-ya']]},
   {text:'सूर्यकोटि समप्रभ',say:'soorya-koti sama-prabha',meaning:'Bright as millions of suns',
    word:['सूर्य','soor-ya','The sun!','sun','moon'],gap:['___ समप्रभ','millions of suns',['सूर्यकोटि','soor-ya-ko-ti'],['महाकाय','ma-haa-kaa-ya'],['वक्रतुण्ड','vak-ra-tun-da']]},
   {text:'निर्विघ्नं कुरु मे देव',say:'nir-vighnam kuru me deva',meaning:'Please clear the obstacles, dear Deva',
    word:['निर्विघ्नं','nir-vigh-nam','Nothing in the way!','road-clear','road-blocked'],gap:['___ कुरु मे देव','with nothing in the way',['निर्विघ्नं','nir-vigh-nam'],['समप्रभ','sa-ma-pra-bha'],['सर्वदा','sar-va-daa']]},
   {text:'सर्वकार्येषु सर्वदा',say:'sarva-kaaryeshu sarvadaa',meaning:'From all my work, always',
    word:['सर्व','sar-va','All of them!','plate-full','plate-one'],gap:['सर्वकार्येषु ___','always',['सर्वदा','sar-va-daa'],['महाकाय','ma-haa-kaa-ya'],['देव','de-va']]}],
  words:[['वक्रतुण्ड','with a curved trunk'],['महाकाय','with a mighty form'],['सूर्यकोटि','millions of suns'],['समप्रभ','as bright as'],['निर्विघ्नं','free of obstacles'],['कुरु मे देव','make it so for me, O Dev'],['सर्वकार्येषु','in all my work'],['सर्वदा','always']],
  thought:'It does not ask for an easy life. It asks for help to begin and to finish.',ask:'What felt hard to start today?'},
 karadarshanam:{
  name:'Karadarshanam',
  lines:[
   {text:'कराग्रे वसते लक्ष्मी',say:'karaagre vasate Lakshmi',meaning:'Lakshmi Maa is at the tips of the hands',
    word:['कर','ka-ra','A hand!','hand','foot'],gap:['कराग्रे वसते ___','she blesses us with plenty',['लक्ष्मी','lak-shmee'],['सरस्वती','sa-ras-va-tee'],['गोविन्दः','go-vin-dah']]},
   {text:'करमध्ये सरस्वती',say:'kara-madhye Sarasvati',meaning:'Saraswati Maa is in the middle of the hands',
    word:['मध्य','madh-ya','In the middle!','middle','edge'],gap:['करमध्ये ___','she gives us learning',['सरस्वती','sa-ras-va-tee'],['लक्ष्मी','lak-shmee'],['प्रभाते','pra-bhaa-te']]},
   {text:'करमूले तु गोविन्दः',say:'kara-moole tu Govindah',meaning:'Govinda is at the base of the hands',
    word:['मूल','moo-la','The root!','root','flower'],gap:['करमूले तु ___','another name of Krishna Bhagwan',['गोविन्दः','go-vin-dah'],['सरस्वती','sa-ras-va-tee'],['करदर्शनम्','ka-ra-dar-sha-nam']]},
   {text:'प्रभाते करदर्शनम्',say:'prabhaate kara-darshanam',meaning:'So look at your hands in the morning',
    word:['प्रभात','pra-bhaa-ta','Morning!','morning','night'],gap:['___ करदर्शनम्','in the morning',['प्रभाते','pra-bhaa-te'],['कराग्रे','ka-raa-gre'],['लक्ष्मी','lak-shmee']]}],
  words:[['कराग्रे','at the tips of the hands'],['वसते','lives'],['करमध्ये','in the middle of the hands'],['करमूले','at the base of the hands'],['प्रभाते','in the morning'],['करदर्शनम्','looking at the hands']],
  thought:'Before the hands pick anything up, it asks us to remember what they are for.',ask:'What good thing did your hands do today?'}
});
const PICTURE_NAMES=Object.freeze({'modak-big':'A big modak','modak-small':'A small modak',sun:'The sun',moon:'The moon','road-clear':'An open road','road-blocked':'A road with a rock on it','plate-full':'A plate full of laddoos','plate-one':'A plate with one laddoo',hand:'A hand',foot:'A foot',middle:'A lotus in the middle of a plate',edge:'A lotus at the edge of a plate',root:'The roots of a plant',flower:'A flower',morning:'The sun coming up',night:'The night sky'});
// Turns the list so the right answer is not always first, the same way each time.
const turn=(list,by)=>list.map((_,i)=>list[(i+by)%list.length]);
function task(shloka,i,level){
 const s=SHLOKAS[shloka],l=s.lines[i];
 if(level==='listens')return {text:l.word[0],say:l.word[1],meaning:l.word[2],options:turn([l.word[3],l.word[4]],i%2?1:0).map(id=>({id,name:PICTURE_NAMES[id]})),answer:l.word[3]};
 if(level==='reads-a-little')return {text:l.gap[0],full:l.text,clue:l.gap[1],options:turn(l.gap.slice(2),(i+1)%3).map(([id,say])=>({id,say})),answer:l.gap[2][0]};
 const other=s.lines.map(x=>x.meaning).filter(x=>x!==l.meaning);
 return {text:l.text,say:l.say,options:turn([l.meaning,...turn(other,i%3).slice(0,2)],(i+2)%3).map(id=>({id})),answer:l.meaning};
}
function createShlokaPath(store,{published,rewards}){
 const state=store.state;state.pathSteps??={};
 const ids=()=>Object.keys(SHLOKAS).filter(id=>published(id)),steps=id=>state.pathSteps[id]||{};
 const done=(id,shloka)=>SHLOKAS[shloka].lines.map((_,i)=>Boolean(steps(id)[shloka+'-'+i]));
 function view(p){return {name:p.name,picture:p.child.picture,level:p.child.level,shlokas:ids().map(id=>({id,name:SHLOKAS[id].name,done:done(p.id,id),steps:SHLOKAS[id].lines.map((_,i)=>task(id,i,p.child.level))}))};}
 // A finished shloka counts as its lesson, once.
 const learned=(id,shloka)=>done(id,shloka).every(Boolean)?rewards.completeLearning(id,{id:shloka,title:SHLOKAS[shloka].name,category:'shloka'}):null;
 function finish(p,b){
  if(!ids().includes(b.shloka)||!Number.isInteger(b.step)||b.step<0||b.step>=SHLOKAS[b.shloka].lines.length)throw fail(404,'Step not found.');
  if(done(p.id,b.shloka).slice(0,b.step).includes(false))throw fail(409,'Finish the step before this one first.');
  if(b.answer!==task(b.shloka,b.step,p.child.level).answer)throw fail(400,'Try another one.');
  const key=b.shloka+'-'+b.step,first=!steps(p.id)[key];
  if(first)(state.pathSteps[p.id]??={})[key]=Date.now();
  const lesson=first?learned(p.id,b.shloka):null;store.save();
  return {step:first?key:null,earnedXp:lesson?.earnedXp||0,lesson:lesson?.id||null,done:done(p.id,b.shloka)};
 }
 // Moves one step when the wrong face was chosen, with the lesson it finished.
 function move(from,to,key,lesson){
  const at=steps(from)[key];if(!at)return false;
  delete state.pathSteps[from][key];if(lesson&&state.activitySessions[lesson]?.profileId===from){delete state.activitySessions[lesson];delete state.rewardEvents[lesson];}
  // Only children walk the path. An adult does not need the step.
  if(state.profiles[to]?.child){(state.pathSteps[to]??={})[key]??=at;learned(to,key.slice(0,key.lastIndexOf('-')));}
  return true;
 }
 return {view,finish,move,times:id=>Object.values(steps(id)),count:id=>Object.keys(steps(id)).length};
}
const deeper=id=>{const s=Object.hasOwn(SHLOKAS,id)?SHLOKAS[id]:null;return s?{words:s.words,thought:s.thought,ask:s.ask}:null;};
module.exports={createShlokaPath,task,deeper,SHLOKAS,PICTURE_NAMES};
