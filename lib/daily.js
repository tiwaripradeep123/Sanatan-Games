'use strict';
const {createHash}=require('node:crypto');
const {BANK}=require('./bhagwan');
const {localDay,addDays}=require('./local-day');
// Facts: [question, right answer, wrong answers, explanation, clue pictures that do not give the answer away]
const FACTS=[
 ['Which epic tells the story of Ram Bhagwan and Sita Maa?','Ramayana',['Mahabharata','Panchatantra'],'The Ramayana follows Ram Bhagwan, Sita Maa, Lakshmana and Hanuman Ji.',['bow','crown','forest']],
 ['Who is honored as the poet of the Ramayana?','Valmiki',['Vyasa','Kalidasa'],'He is honored as the Adi Kavi, the first poet.',['ramayana']],
 ['To whom does Krishna Bhagwan speak the Bhagavad Gita?','Arjuna',['Bhima','Karna'],'Krishna Bhagwan guides him on the battlefield of Kurukshetra.',['chariot','bow']],
 ['How many Pandava brothers are there?','Five',['Three','Seven'],'They are Yudhishthira, Bhima, Arjuna, Nakula and Sahadeva.',[]],
 ['How many nights does Navaratri last?','Nine',['Five','Seven'],'Nava means nine and ratri means night.',['kalash','night-sky']],
 ['Which name of Ganesh Bhagwan means remover of obstacles?','Vighnaharta',['Gopala','Murugan'],'Vighna means obstacle. People remember Ganesh Bhagwan before starting something new.',['elephant','modak']],
 ['Which city is home to Ram Bhagwan?','Ayodhya',['Mathura','Dwaraka'],'He is the prince of Ayodhya and returns there after his exile.',['crown','bow']],
 ['Where do stories say Krishna Bhagwan grew up?','Vrindavan',['Ayodhya','Lanka'],'Many stories of young Krishna Bhagwan are set in Gokul and Vrindavan.',['flute','cow','butter']],
 ['Who carries Shiv Bhagwan?','Nandi the bull',['Garuda the eagle','A peacock'],'Nandi often sits facing Shiv Bhagwan at temples.',['trident','kailash']],
 ['Who carries Vishnu Bhagwan?','Garuda',['Nandi','A mouse'],'Garuda is the great eagle in the stories of Vishnu Bhagwan.',['conch','chakra']],
 ['What is a diya?','A small lamp',['A drum','A sweet'],'A diya is often filled with oil or ghee.',[]],
 ['Which festival is called the festival of lights?','Diwali',['Holi','Raksha Bandhan'],'Families light rows of lamps to welcome Lakshmi Maa.',[]],
 ['Which festival is known for playing with colors?','Holi',['Diwali','Pongal'],'Holi welcomes spring with color and song.',[]],
 ['What does namaste mean?','I bow to you',['See you soon','Good luck'],'Namas means bow and te means to you.',['devotion']],
 ['Who helped Ram Bhagwan build the bridge to Lanka?','The vanaras',['The Pandavas','The Yadavas'],'Hanuman Ji, Nala and the vanara army helped build it.',['mountain','bow']],
 ['What do families tie at Raksha Bandhan?','A rakhi',['A kite string','A bell'],'A rakhi is a thread of love and protection.',[]],
 ['Which sweet do people offer Ganesh Bhagwan?','Modak',['Jalebi','Barfi'],'It is a dumpling, often filled with coconut and jaggery.',['elephant','mouse']],
 ['What does ahimsa mean?','Not causing harm',['Being brave','Working fast'],'Ahimsa asks us to be gentle in thought, word and action.',[]],
 ['What does seva mean?','Selfless service',['Silence','Victory'],'Seva is helping without expecting anything back.',[]],
 ['What does shanti mean?','Peace',['Strength','Music'],'Many prayers end with shanti, said three times.',[]],
 ['Who drives Arjuna’s chariot in the Mahabharata?','Krishna Bhagwan',['Hanuman Ji','Bhishma'],'He chooses to be Arjuna’s charioteer.',['chariot','horses']],
 ['Who is called Neelakantha, the blue-throated one?','Shiv Bhagwan',['Vishnu Bhagwan','Krishna Bhagwan'],'He held the poison from the churning of the ocean in his throat.',['serpent','crescent']],
 ['Which river flows from Shiv Bhagwan’s hair in the stories?','Ganga',['Yamuna','Godavari'],'He caught the Ganga in his hair to soften her fall to earth.',['trident','kailash']],
 ['How many Vedas are there?','Four',['Two','Six'],'They are the Rig, Yajur, Sama and Atharva Vedas.',[]]
];
const KITE=[
 ['Which sign does the sun enter at Makar Sankranti?','Makara',['Mesha','Simha'],'Makara matches Capricorn, so the festival is named after the sun’s move.',['sun']],
 ['Who do families thank on this day?','Surya Dev',['Chandra Dev','Agni Dev'],'Harvest festivals thank the sun for the crops.',[]],
 ['Which seed goes into til laddoos?','Sesame',['Mustard','Pumpkin'],'Til is sesame. It is mixed with jaggery.',[]],
 ['What fills the sky in Gujarat for Uttarayan?','Kites',['Balloons','Lanterns'],'Families fly kites from rooftops from morning until evening.',[]],
 ['What do people call out when the Pongal pot boils over?','Pongalo Pongal!',['Happy Holi!','Jai Hind!'],'The overflowing pot of rice and milk stands for plenty.',[]]
];
// Fact pictures share the clue art, with the label a player reads under each one.
const LABELS=Object.fromEntries(BANK.flatMap(q=>q[1]).concat([['chariot','Chariot'],['kalash','Kalash'],['crown','Crown'],['devotion','Folded hands'],['forest','Forest'],['ramayana','Ramayana']]));
const pictures=names=>names.map(name=>[name,LABELS[name]]);
const hash=s=>createHash('sha256').update(s).digest();
function order(items,seed){return items.map((x,i)=>[hash(seed+':'+i).readUIntBE(0,6),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
const pool=[...BANK.map(([answer,clues,wrong,why])=>({question:'Who is it?',who:true,clues,answer,wrong,why})),...FACTS.map(([question,answer,wrong,why,art])=>({question,clues:pictures(art),answer,wrong,why}))];
function present(q,seed){const options=order([q.answer,...q.wrong],seed+q.answer);return {question:q.question,who:q.who===true,clues:q.clues,options,answer:options.indexOf(q.answer),why:q.why};}
function headline(q){if(!q.who)return q.question;const [a,...rest]=q.clues.slice(0,3).map(c=>c[1]),low=rest.map(x=>/ to |Mount|Ramayana|Navaratri|Vrindavan|Krishna|Vel|Ashoka|Vedas|Shesha|Soma|Bhakti|Vanara|Sudarshan/.test(x)?x:x[0].toLowerCase()+x.slice(1));return [a,...low].join(', ')+'. Who is it?';}
function daily(day){
 const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000),days=Math.floor(pool.length/5),cycle=Math.floor(n/days),at=n%days;
 const questions=order(pool,'cycle'+cycle).slice(at*5,at*5+5).map((q,i)=>present(q,day+i));
 return {day,title:'Today’s five',headline:headline(questions[0]),questions};
}
function kite(day){return {day,title:'Kite quiz',headline:'Who flies a kite to greet the sun?',questions:KITE.map(([question,answer,wrong,why,art],i)=>present({question,clues:pictures(art),answer,wrong,why},'kite'+i))};}
const DAILY_XP=15;
// Keeps the first finished try of each day. The answers are checked here, so the score is not taken from the browser.
function createDaily(store,{now=Date.now,onFinish=()=>{}}={}){
 const state=store.state;state.dailyResults??={};const results=state.dailyResults,own=id=>Object.values(results).filter(r=>r.profileId===id);
 function complete(id,{day,picks},tz){
  // Someone who starts before midnight can still finish after it.
  const today=localDay(now(),tz);if(day!==today&&day!==addDays(today,-1))throw Object.assign(new Error('That quiz has ended. Try today’s five.'),{status:409});
  const {questions}=daily(day);if(!Array.isArray(picks)||picks.length!==questions.length||picks.some((n,i)=>!Number.isInteger(n)||n<0||n>=questions[i].options.length))throw Object.assign(new Error('Answer all five questions first.'),{status:400});
  const key=day+':'+id,first=!results[key],score=picks.filter((n,i)=>n===questions[i].answer).length;
  if(first){results[key]={profileId:id,day,score,date:new Date(now()).toISOString(),points:DAILY_XP};onFinish(id,questions.filter(q=>q.who).map(q=>q.options[q.answer]));store.save();}
  return {earnedXp:first?DAILY_XP:0,days:own(id).length};
 }
 const history=id=>own(id).map(r=>({game:'Today’s five',title:'Today’s five',date:r.date,points:r.points,awards:[r.score+' of 5 correct']}));
 return {complete,history,hasProgress:id=>own(id).length>0};
}
module.exports={createDaily,daily,kite,pool,KITE};
