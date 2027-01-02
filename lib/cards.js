'use strict';
const {localDay}=require('./local-day');
const error=(status,message)=>Object.assign(new Error(message),{status});
const DAILY_LIMIT=2,CHOICES=4;
// Story cards: [id, name, title, picture in public/clues, story, something to talk about].
// Pictures show the thing in the title, never a deity. Tellings differ between families, so the stories are kept short and simple.
const FIGURES=[
 ['krishna','Krishna Bhagwan','The pot of butter','butter','Little Krishna loved butter. His mother Yashoda hung the pot up high, so he and his friends climbed up to reach it. Families still smile and call him Makhan Chor, the butter thief.','What makes everyone in your home smile?'],
 ['ganesh','Ganesh Bhagwan','The race around the world','mouse','Ganesh and his brother Kartikeya had a race around the world. Kartikeya flew off on his peacock. Ganesh had only a small mouse, so he walked around his mother and father. They were his whole world.','Who is your whole world?'],
 ['hanuman','Hanuman Ji','The mountain of herbs','mountain','Lakshmana was hurt, and only one herb could heal him. Hanuman Ji flew far to find it but could not tell which plant it was. So he carried the whole mountain back.','When did you find your own way to help?'],
 ['shiv','Shiv Bhagwan','The serpent and the sea','serpent','The devas and asuras churned the ocean, with the great serpent Vasuki as their rope. A terrible poison rose up. Shiv Bhagwan drank it to keep everyone safe and held it in his throat, which turned blue.','Who keeps you safe?'],
 ['ram','Ram Bhagwan','The great bow','bow','King Janaka had a bow so heavy that no prince could lift it. Ram picked it up calmly and bent it to tie the string, and it broke with a sound like thunder. That is how Ram and Sita came to marry.','What do you do calmly, even when it is hard?'],
 ['lakshmi','Lakshmi Maa','The lotus from the sea','lotus','When the ocean was churned, many treasures came up from the water. Then Lakshmi Maa rose, shining, on a lotus. A lotus grows in mud, yet its petals stay clean and bright.','What is one good thing in your day today?'],
 ['saraswati','Saraswati Maa','The wise swan','swan','A white swan is often shown with Saraswati Maa. People say this swan can drink the milk from a mix of milk and water, and leave the water behind. It reminds us to look for what is good and true.','What is something true that you learned this week?'],
 ['durga','Durga Maa','The brave lion','lion','The asura Mahishasura was sure that nobody could stop him. Durga Maa rode out on her lion to face him, and she won. Families remember her courage on the nine nights of Navaratri.','When were you brave?'],
 ['vishnu','Vishnu Bhagwan','A bed on the ocean','shesha','Vishnu Bhagwan rests on Shesha, a serpent with many heads, who floats on a great ocean. He watches over the world. When goodness needs help, he comes to earth, as Ram and as Krishna.','How do you look after someone smaller than you?'],
 ['brahma','Brahma Ji','The four Vedas','vedas','Brahma Ji is shown with four faces, one for each direction. Many stories say the four Vedas came from him. For a very long time nobody wrote them down. Students learned them by listening and repeating.','What do you know by heart?'],
 ['surya','Surya Dev','The sun and his student','sun','As a child, Hanuman Ji thought the rising sun was a ripe fruit and leapt up to catch it. Later he asked Surya Dev to teach him. The sun never stops, so Hanuman Ji kept pace with him and learned on the way.','What would you work hard to learn?'],
 ['kartikeya','Kartikeya Bhagwan','The shining spear','vel','Parvati Maa gave her son Kartikeya a shining spear called the Vel. With it he led the army of the devas and defeated the asura Surapadman. Tamil families remember her gift at the festival of Thaipusam.','What has someone in your family given you that helps you?'],
 ['agni','Agni Dev','The havan fire','havan','At a havan, families place ghee and grains into a small fire. Agni Dev is said to carry these gifts to the devas. At many weddings, the couple walks around the fire as they make their promises.','What promise would you like to keep?'],
 ['chandra','Chandra Dev','Why the moon changes','crescent','Long ago, Chandra Dev began to fade a little every night. He prayed to Shiv Bhagwan, who helped him grow bright again. That is the story of why the moon shrinks and then grows.','Can you find the moon tonight? What shape is it?'],
 ['sita','Sita Maa','The Ashoka grove','grove','Ravana kept Sita Maa in a garden of Ashoka trees, far from home. She stayed strong and never gave up hope. One day Hanuman Ji came with Ram’s ring, and she knew that help was near.','What helps you when you miss someone?'],
 ['radha','Radha Rani','Hello in Vrindavan','vrindavan','Radha Rani’s love for Krishna is remembered in songs all over Vrindavan. People there say “Radhe Radhe” when they meet, the way others say hello.','How do you say hello to your grandparents?']
];
const VIRTUES=[
 ['seva','Seva','The little squirrel','squirrel','While the vanaras carried great rocks for the bridge to Lanka, a little squirrel carried sand. Ram thanked the squirrel and stroked its back. People say that is how the squirrel got its stripes.','What small job can you do for someone today?','Selfless service'],
 ['satya','Satya','The king who kept his word','crown','Raja Harishchandra gave up his crown and his kingdom so that he would not break a promise. Life became very hard, but he still would not lie. In the end, everything was given back to him.','When is it hard to tell the truth?','Truthfulness'],
 ['daya','Daya','The frightened dove','dove','A frightened dove flew to Raja Shibi, with a hawk close behind. The king promised to protect it. He offered to be hurt himself so that the dove would be safe.','How can you be gentle with an animal?','Compassion'],
 ['dhairya','Dhairya','Dhruva’s star','star','Young Dhruva went to the forest to pray. Days became months, and he did not give up. Vishnu Bhagwan blessed him with a place in the sky as the pole star, which seems to stay still while other stars move.','What are you waiting for patiently?','Patience'],
 ['dana','Dana','One pot of water','water-pot','Raja Rantideva was very hungry and had only a little food and one pot of water. Hungry visitors came, and he shared the food. Then a thirsty man came, and he gave away the water too.','What could you share today?','Generosity'],
 ['kshama','Kshama','The pillar and the wish','pillar','Prahlad’s father was cruel to him because he prayed. Narasimha Bhagwan burst out of a pillar and saved him, then offered him a wish. Prahlad asked for his father to be forgiven.','Is there someone you would like to forgive?','Forgiveness'],
 ['vinamrata','Vinamrata','The tail that would not move','vanara','Bhima was proud of his strength. An old vanara lay in his path and told him to move his tail. Bhima pulled and pulled, but it stayed put. It was his own brother, Hanuman Ji, and Bhima bowed.','What did someone else teach you?','Humility'],
 ['bhakti','Bhakti','Shabari’s berries','berries','Shabari waited many years to meet Ram. Every day she cleaned the path and picked fresh berries. When he came at last, she offered them with love, and he ate them happily.','What would you offer a guest you love?','Devotion']
];
// A festival card is earned by one step of that festival's page. It can be earned at any time and does not use up a daily pick.
const FESTIVAL={'makar-sankranti':[
 ['story',['sankranti-bhishma','Makar Sankranti','Bhishma waits for the sun','sunrise','Bhishma had a gift: he could choose the day he would leave this world. He was badly hurt in the great war, but he waited for the sun to turn north. While he waited, he taught Yudhishthira how to be a good king.','Who has taught you something important?']],
 ['quiz',['sankranti-kites','Makar Sankranti','A sky full of kites','patang','In Gujarat, families climb to the rooftops with kites for Uttarayan. When one kite cuts another’s string, everyone shouts “Kai po che!” After the cold weeks, it feels good to stand in the sun together.','What colors would you put on your kite?']],
 ['make',['sankranti-til','Makar Sankranti','Take this sweet, speak sweetly','laddoos','In Maharashtra, people share sweets made of sesame and jaggery and say “Til-gul ghya, god god bola.” It means take this sweet and speak sweetly. It is a kind way to start again after a quarrel.','Who would you give the first laddoo to?']]
]};
const CARDS=[...FIGURES.map(c=>[...c,null,'figure']),...VIRTUES.map(c=>[...c,'virtue'])].map(([id,name,title,picture,story,talk,meaning,kind])=>({id,kind,name,meaning,title,picture,story,talk}));
const EXTRA=Object.entries(FESTIVAL).flatMap(([festival,steps])=>steps.map(([step,[id,name,title,picture,story,talk]])=>({id,kind:'festival',festival,step,name,meaning:null,title,picture,story,talk})));
const ALL=[...CARDS,...EXTRA];
const byId=new Map(CARDS.map(c=>[c.id,c])),byName=new Map(CARDS.map(c=>[c.name,c.id]));
// Tambola names that have a card, or whose story is told on a virtue card.
const TAMBOLA={'deity-1':'ram','deity-2':'krishna','deity-3':'shiv','deity-4':'ganesh','deity-5':'hanuman','deity-6':'durga','deity-7':'lakshmi','deity-8':'saraswati','deity-9':'vishnu','deity-10':'kartikeya','deity-13':'brahma','deity-14':'surya','deity-23':'sita','deity-24':'radha','deity-34':'bhakti','deity-38':'kshama','deity-39':'dhairya','deity-41':'vinamrata'};
function createCards(store,{now=Date.now}={}){
 const state=store.state;state.storyCards??={};state.cardOffers??={};
 // A star marks a story picked after a game. Stories kept before the book could be read in order were all picked that way.
 state.storyStars??=Object.fromEntries(Object.entries(state.storyCards).map(([id,have])=>[id,Object.fromEntries(Object.entries(have).filter(([card])=>byId.has(card)))]).filter(([,s])=>Object.keys(s).length));
 const owned=id=>state.storyCards[id]||{},starred=id=>state.storyStars[id]||{};
 // The book opens one story after another. Stories already picked after a game are skipped.
 const next=id=>CARDS.find(c=>!owned(id)[c.id])||null;
 const left=(id,tz)=>Math.max(0,DAILY_LIMIT-Object.values(starred(id)).filter(at=>localDay(at,tz)>=localDay(now(),tz)).length);
 // Call when something is finished. The newest finish replaces an unused pick, and a waiting pick never runs out. The caller saves.
 function offer(id,names=[]){if(!state.profiles?.[id])return;state.cardOffers[id]=[...new Set(names.map(n=>byName.get(n)||n).filter(n=>byId.has(n)))];}
 // Stories from what was just played come first. New ones fill any gap, then stories read in the book that have no star yet.
 function choices(id){
  const met=state.cardOffers[id];if(!met)return [];
  const have=owned(id),star=starred(id),all=CARDS.map(c=>c.id);
  return [...new Set([...met,...all.filter(c=>!have[c]),...all])].filter(c=>!star[c]).slice(0,CHOICES);
 }
 const cover=c=>({id:c.id,kind:c.kind,name:c.name,meaning:c.meaning,title:c.title,picture:c.picture});
 function view(id,tz){
  const have=owned(id),star=starred(id),options=choices(id),up=next(id);
  return {count:ALL.filter(c=>have[c.id]).length,total:ALL.length,left:left(id,tz),next:up&&cover(up),offer:options.length?options.map(c=>cover(byId.get(c))):null,
   cards:ALL.map(c=>have[c.id]?{...c,owned:true,star:Boolean(star[c.id])}:{id:c.id,kind:c.kind,name:c.kind==='festival'?c.title:c.name,festival:c.festival,step:c.step,owned:false})};
 }
 function pick(id,card,tz){
  if(starred(id)[card])return {card:byId.get(card),...view(id,tz)}; // A repeated tap is not an error.
  if(!choices(id).includes(card))throw error(409,'Finish a game, lesson or practice to pick a story.');
  if(!left(id,tz))throw error(409,'You have picked two stories today. This pick will wait for you.');
  (state.storyCards[id]??={})[card]??=now();(state.storyStars[id]??={})[card]=now();delete state.cardOffers[id];store.save();
  return {card:byId.get(card),...view(id,tz)};
 }
 // Reading from the book needs no game and has no daily limit, but the stories open in order.
 function read(id,card,tz){
  if(!owned(id)[card]||!byId.has(card)){if(next(id)?.id!==card)throw error(409,'This story opens a little later. Read the next one first.');(state.storyCards[id]??={})[card]=now();store.save();}
  return {card:byId.get(card),...view(id,tz)};
 }
 // Reading and making are on the family's word. The quiz has to be finished, with any score.
 function celebrate(id,festival,{step,picks},questions,tz){
  const card=EXTRA.find(c=>c.festival===festival&&c.step===step);if(!card)throw error(400,'Choose something from this festival.');
  if(step==='quiz'&&(!Array.isArray(picks)||picks.length!==questions.length||picks.some((n,i)=>!Number.isInteger(n)||n<0||n>=questions[i].options.length)))throw error(400,'Answer all the questions first.');
  const mine=state.storyCards[id]??={},added=!mine[card.id];if(added){mine[card.id]=now();store.save();}
  return {card,added,...view(id,tz)};
 }
 const hasProgress=id=>Boolean(state.storyCards[id]||state.cardOffers[id]);
 return {offer,view,pick,read,celebrate,hasProgress,count:id=>Object.keys(owned(id)).length};
}
module.exports={createCards,CARDS,EXTRA,TAMBOLA,DAILY_LIMIT};
