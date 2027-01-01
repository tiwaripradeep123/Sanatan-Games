'use strict';
// FESTIVALS holds dates for New York; INDIA below lists what differs there. Only Makar Sankranti was checked for other North American cities:
// every one from Halifax to Honolulu falls on January 14. `date:null` means sources disagree.
const SANKRANTI='2027-01-14T15:44:00Z';
// `civil` days are celebrated on the site but left out of the Hindu festival download and "Next festival".
const FESTIVALS=[
 {id:'new-years-eve',date:'2026-12-31',civil:true,name:'New Year’s Eve',about:'Count down to midnight and make a card',url:'/new-year',links:[]},
 {id:'new-year',date:'2027-01-01',civil:true,name:'New Year’s Day',about:'Send a cute wish to family and friends',url:'/new-year',links:[]},
 {id:'makar-sankranti',date:'2027-01-14',name:'Makar Sankranti, Pongal',about:'Story, kite quiz, til laddoos and three cards to keep',url:'/festivals/makar-sankranti',links:[]},
 {id:'vasant-panchami',date:'2027-02-11',name:'Vasant Panchami',about:'A spring day for Saraswati, learning and music',text:'Many families wear yellow, place books and instruments near Saraswati, and help young children write their first letters.',links:[['Find Saraswati in the clue quiz','/play/guess-the-bhagwan'],['Print a coloring sheet','/learn/coloring']]},
 {id:'maha-shivaratri',date:'2027-03-06',name:'Maha Shivaratri',about:'A night for Shiva and quiet reflection',text:'People visit temples, sing, keep a fast if it suits them, and stay awake for part of the night in honor of Shiva.',links:[['Breathe together before bed','/practice/box-breathing'],['Color a Shiva sheet','/learn/coloring']]},
 {id:'holi',date:'2027-03-22',name:'Holi',about:'Color, spring and Prahlad’s story',text:'On the evening before, many families gather at a bonfire and remember how Prahlad’s devotion kept him safe. The next day is for color.',links:[['Play Moksha Patam together','/play/moksha-patam'],['Print something to color','/learn/coloring']]},
 {id:'ram-navami',date:'2027-04-15',name:'Ram Navami',about:'The birth of Rama',text:'Families read or listen to the Ramayana and remember Rama for keeping his promises.',links:[['Play Bhakti Tambola','/play/bhakti-tambola'],['Print a coloring sheet','/learn/coloring']]},
 {id:'raksha-bandhan',date:'2027-08-17',name:'Raksha Bandhan',about:'A thread of love between siblings and cousins',text:'Tie a rakhi, share a sweet and say one thing you admire about each other. Cousins far away can join on a call.',links:[['Say thank you to family','/learn/kids'],['Play with cousins online','/play']]},
 {id:'janmashtami',date:'2027-08-25',name:'Janmashtami',about:'The birth of Krishna',text:'Families sing, decorate a cradle and celebrate at midnight. Children often dress as Krishna or Radha.',links:[['Color Krishna','/learn/coloring'],['Play Guess the Bhagwan','/play/guess-the-bhagwan']]},
 {id:'ganesh-chaturthi',date:'2027-09-04',name:'Ganesh Chaturthi',about:'Welcoming Ganesha home',text:'Families welcome Ganesha with flowers, songs and modak, then say goodbye with a promise to meet again next year.',links:[['Learn Vakratunda line by line','/learn/shlokas/vakratunda']]},
 {id:'dussehra',date:'2027-10-09',name:'Dussehra',about:'The day good wins',text:'Dussehra follows the nine nights of Navaratri. It remembers Rama’s victory over Ravana and Durga’s over Mahishasura.',links:[['Host a family Tambola','/play/bhakti-tambola']]},
 {id:'diwali',date:null,month:'Oct',name:'Diwali',about:'Late October. Sources differ on the day, so we will confirm it here.',text:'Diwali is a season of lamps, sweets and visits across several days. Light a diya with an adult and share a story.',links:[['Play together','/play'],['Print a coloring sheet','/learn/coloring']]}
];
// India 2027, checked December 31, 2026 against the central government holiday list and New Delhi panchangs.
// Festivals not listed here fall on the same date in both places.
const INDIA={
 'makar-sankranti':{date:'2027-01-15'},
 // The holiday list has March 23, New Delhi panchangs have March 22.
 holi:{date:null,month:'Mar',until:'2027-03-23',about:'March 22 or 23. Calendars in India differ, so we will confirm it here.'},
 diwali:{date:'2027-10-29',about:'Lamps, sweets and time with family'}
};
const placeFor=zone=>zone==='Asia/Kolkata'||zone==='Asia/Calcutta'?'india':'north-america';
const festivalsFor=place=>place==='india'?FESTIVALS.map(f=>({...f,...INDIA[f.id]})):FESTIVALS;
const esc=s=>s.replace(/([\\;,])/g,'\\$1');
function fold(line){const out=[];let part='',size=0;for(const ch of line){const n=Buffer.byteLength(ch);if(size+n>73){out.push(part);part=' ';size=1;}part+=ch;size+=n;}out.push(part);return out.join('\r\n');}
function calendar(place='north-america',origin='https://sanatan.games'){
 const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sanatan Games//Festival calendar//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Hindu festivals (Sanatan Games)'];
 for(const f of festivalsFor(place)){if(!f.date||f.civil)continue;const d=f.date.replace(/-/g,''),end=new Date(Date.parse(f.date+'T00:00:00Z')+86400000).toISOString().slice(0,10).replace(/-/g,'');
  rows.push('BEGIN:VEVENT','UID:'+f.id+'-'+f.date.slice(0,4)+'@sanatan.games','DTSTAMP:20261231T000000Z','DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+end,'SUMMARY:'+esc(f.name),'DESCRIPTION:'+esc(f.about+'. Date for '+(place==='india'?'India':'New York')+'. Check with your temple, as customs differ. '+origin+(f.url||'/festivals')),'TRANSP:TRANSPARENT','END:VEVENT');}
 rows.push('END:VCALENDAR');return rows.map(fold).join('\r\n')+'\r\n';
}
module.exports={FESTIVALS,placeFor,festivalsFor,SANKRANTI,calendar};
