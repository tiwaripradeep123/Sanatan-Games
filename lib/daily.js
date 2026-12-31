'use strict';
const {createHash}=require('node:crypto');
const {BANK}=require('./bhagwan');
// Facts: [question, right answer, wrong answers, explanation]
const FACTS=[
 ['Which epic tells the story of Rama and Sita?','Ramayana',['Mahabharata','Panchatantra','Rig Veda'],'The Ramayana follows Rama, Sita, Lakshmana and Hanuman.'],
 ['Who is honored as the poet of the Ramayana?','Valmiki',['Vyasa','Tenali Rama','Kalidasa'],'Valmiki is honored as the Adi Kavi, the first poet.'],
 ['To whom does Krishna speak the Bhagavad Gita?','Arjuna',['Bhima','Karna','Yudhishthira'],'Krishna guides Arjuna on the battlefield of Kurukshetra.'],
 ['How many Pandava brothers are there?','Five',['Three','Seven','Ten'],'They are Yudhishthira, Bhima, Arjuna, Nakula and Sahadeva.'],
 ['How many nights does Navaratri last?','Nine',['Five','Seven','Twelve'],'Nava means nine and ratri means night.'],
 ['Which name of Ganesha means remover of obstacles?','Vighnaharta',['Gopala','Neelakantha','Murugan'],'Vighna means obstacle. People remember Ganesha before starting something new.'],
 ['Which city is home to Rama?','Ayodhya',['Mathura','Dwaraka','Hastinapura'],'Rama is the prince of Ayodhya and returns there after his exile.'],
 ['Where do stories say Krishna grew up?','Vrindavan',['Ayodhya','Lanka','Kishkindha'],'Many stories of young Krishna are set in Gokul and Vrindavan.'],
 ['Who carries Shiva?','Nandi the bull',['Garuda the eagle','A swan','A peacock'],'Nandi often sits facing Shiva at temples.'],
 ['Who carries Vishnu?','Garuda',['Nandi','A lion','A mouse'],'Garuda is the great eagle in the stories of Vishnu.'],
 ['What is a diya?','A small lamp',['A drum','A sweet','A garland'],'A diya is a small lamp, often filled with oil or ghee.'],
 ['Which festival is called the festival of lights?','Diwali',['Holi','Raksha Bandhan','Onam'],'Families light rows of lamps at Diwali.'],
 ['Which festival is known for playing with colors?','Holi',['Diwali','Pongal','Dussehra'],'Holi welcomes spring with color and song.'],
 ['What does namaste mean?','I bow to you',['See you soon','Good luck','Thank you'],'Namas means bow and te means to you.'],
 ['Who helped Rama build the bridge to Lanka?','The vanaras',['The Pandavas','The Kauravas','The Yadavas'],'Hanuman, Nala and the vanara army helped build it.'],
 ['What do families tie at Raksha Bandhan?','A rakhi',['A kite string','A bell','A turban'],'A rakhi is a thread of love and protection.'],
 ['Which sweet do people offer Ganesha?','Modak',['Jalebi','Barfi','Rasgulla'],'Modak is a dumpling, often filled with coconut and jaggery.'],
 ['What does ahimsa mean?','Not causing harm',['Being brave','Telling jokes','Working fast'],'Ahimsa asks us to be gentle in thought, word and action.'],
 ['What does seva mean?','Selfless service',['Silence','Celebration','Victory'],'Seva is helping without expecting anything back.'],
 ['What does shanti mean?','Peace',['Sunrise','Strength','Music'],'Many prayers end with shanti, said three times.'],
 ['Who drives Arjuna’s chariot in the Mahabharata?','Krishna',['Hanuman','Bhishma','Drona'],'Krishna chooses to be Arjuna’s charioteer.'],
 ['Who is called Neelakantha, the blue-throated one?','Shiva',['Vishnu','Brahma','Indra'],'Shiva held the poison from the churning of the ocean in his throat.'],
 ['Which river flows from Shiva’s hair in the stories?','Ganga',['Yamuna','Godavari','Kaveri'],'Shiva caught the Ganga in his hair to soften her fall to earth.'],
 ['How many Vedas are there?','Four',['Two','Six','Eighteen'],'They are the Rig, Yajur, Sama and Atharva Vedas.']
];
const KITE=[
 ['Which sign does the sun enter at Makar Sankranti?','Makara',['Mesha','Simha','Tula'],'Makara matches Capricorn, so the festival is named after the sun’s move.'],
 ['Who do families thank on this day?','Surya',['Chandra','Varuna','Agni'],'Surya is the sun. Harvest festivals thank the sun for the crops.'],
 ['Which seed goes into til laddoos?','Sesame',['Mustard','Poppy','Pumpkin'],'Til is sesame. It is mixed with jaggery.'],
 ['What fills the sky in Gujarat for Uttarayan?','Kites',['Balloons','Lanterns','Drones'],'Families fly kites from rooftops from morning until evening.'],
 ['What do people call out when the Pongal pot boils over?','Pongalo Pongal!',['Happy Holi!','Jai Hind!','Ganpati Bappa!'],'The overflowing pot of rice and milk stands for plenty.']
];
const hash=s=>createHash('sha256').update(s).digest();
function order(items,seed){return items.map((x,i)=>[hash(seed+':'+i).readUIntBE(0,6),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
const pool=[...BANK.map(([answer,clues,wrong,why])=>({question:'Who do these clues point to?',clues:clues.slice(0,3).map(c=>c[1]),answer,wrong,why})),...FACTS.map(([question,answer,wrong,why])=>({question,clues:[],answer,wrong,why}))];
function present(q,seed){const options=order([q.answer,...q.wrong],seed+q.answer);return {question:q.question,clues:q.clues||[],options,answer:options.indexOf(q.answer),why:q.why};}
function headline(q){if(!q.clues.length)return q.question;const [a,...rest]=q.clues,low=rest.map(x=>/ to |Mount|Ramayana|Navaratri|Vrindavan|Krishna|Vel|Ashoka|Vedas|Shesha|Soma|Bhakti|Vanara|Diwali|Garuda/.test(x)?x:x[0].toLowerCase()+x.slice(1));return [a,...low].join(', ')+'. Who is it?';}
function daily(day){
 const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000),days=Math.floor(pool.length/5),cycle=Math.floor(n/days),at=n%days;
 const questions=order(pool,'cycle'+cycle).slice(at*5,at*5+5).map((q,i)=>present(q,day+i));
 return {day,title:'Today’s five',headline:headline(questions[0]),questions};
}
function kite(day){return {day,title:'Kite quiz',headline:'Who flies a kite to greet the sun?',questions:KITE.map(([question,answer,wrong,why],i)=>present({question,answer,wrong,why},'kite'+i))};}
module.exports={daily,kite,pool,KITE};
