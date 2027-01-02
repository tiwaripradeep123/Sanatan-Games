'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createCards,CARDS,EXTRA,TAMBOLA}=require('../lib/cards'),{createDaily,daily}=require('../lib/daily'),{createBhagwan,BANK}=require('../lib/bhagwan'),{createMoksha}=require('../lib/moksha'),{createGuestMerge}=require('../lib/guest-merge'),{createAccounts}=require('../lib/account');
const {FILES}=require('../lib/clue-art'),{byId}=require('../games/tambola');
const fake=(...ids)=>({state:{profiles:Object.fromEntries(ids.map(id=>[id,{id}]))},save(){}}),T0=Date.parse('2027-01-02T12:00:00Z'),DAY=86400000;
test('24 cards, each with its own picture, and every game name leads to a card',()=>{
 assert.equal(CARDS.length,24);assert.equal(new Set(CARDS.map(c=>c.picture)).size,24);assert.equal(new Set([...CARDS,...EXTRA].map(c=>c.picture)).size,27);
 for(const c of [...CARDS,...EXTRA]){assert.ok(FILES.has(c.picture+'.webp')&&fs.existsSync(path.join(__dirname,'../public/clues',c.picture+'.webp')),c.picture);assert.ok(c.story.length<260&&c.talk.endsWith('?'),c.id);}
 for(const [name] of BANK)assert.ok(CARDS.some(c=>c.name===name),name);
 for(const [id,card] of Object.entries(TAMBOLA)){assert.ok(byId[id]);assert.ok(CARDS.some(c=>c.id===card));}
});
test('a pick needs something finished, comes from what was played, and waits after two in a day',()=>{
 const store=fake('a');let t=T0;const cards=createCards(store,{now:()=>t});
 assert.equal(cards.view('a').offer,null);assert.throws(()=>cards.pick('a','ram'),{status:409});
 cards.offer('a',['Ram Bhagwan','Sita Maa']);assert.deepEqual(cards.view('a').offer.slice(0,2).map(c=>c.id),['ram','sita']);assert.equal(cards.view('a').offer.length,4);assert.equal(cards.view('a').offer[0].story,undefined);
 assert.throws(()=>cards.pick('a','agni'),{status:409});assert.equal(cards.pick('a','ram').count,1);assert.equal(cards.pick('a','ram').count,1);assert.equal(cards.view('a').offer,null);
 cards.offer('a');cards.pick('a',cards.view('a').offer[0].id);cards.offer('a',['Sita Maa']);assert.equal(cards.view('a').left,0);assert.throws(()=>cards.pick('a','sita'),{status:409});
 t+=DAY;assert.equal(cards.pick('a','sita').count,3);
 const v=cards.view('a');assert.equal(v.cards.filter(c=>c.story).length,3);
 for(const c of CARDS)store.state.storyCards.a[c.id]??=T0;cards.offer('a');assert.ok(cards.view('a').offer.every(c=>!store.state.storyStars.a[c.id]));
 for(const c of CARDS)store.state.storyStars.a[c.id]=T0;assert.equal(cards.view('a').offer,null);
});
test('the book opens stories in order without a game, and a pick can jump ahead for a star',()=>{
 const store=fake('a'),cards=createCards(store,{now:()=>T0});
 assert.equal(cards.view('a').next.id,'krishna');assert.equal(cards.view('a').next.story,undefined);
 for(const bad of ['ganesh','sankranti-til','nope'])assert.throws(()=>cards.read('a',bad),{status:409});
 assert.ok(cards.read('a','krishna').card.story);assert.equal(cards.read('a','krishna').count,1);assert.equal(cards.view('a').next.id,'ganesh');
 cards.offer('a',['hanuman']);cards.pick('a','hanuman');cards.read('a','ganesh');const v=cards.view('a');assert.equal(v.next.id,'shiv');assert.equal(v.left,1);
 assert.deepEqual(v.cards.filter(c=>c.star).map(c=>c.id),['hanuman']);
 for(let n;(n=cards.view('a').next);)cards.read('a',n.id);assert.equal(cards.count('a'),24);assert.equal(cards.view('a').left,1);
 cards.offer('a',['krishna']);assert.ok(cards.pick('a','krishna').cards.find(c=>c.id==='krishna').star);
});
test('stories kept before the change stay, out of order, and get their star',()=>{
 const store=fake('a');store.state.storyCards={a:{hanuman:5,'sankranti-til':6}};const v=createCards(store,{now:()=>T0}).view('a');
 assert.equal(v.count,2);assert.equal(v.next.id,'krishna');assert.deepEqual(store.state.storyStars,{a:{hanuman:5}});
});
test('Today’s five is scored on the server and saved once a day',()=>{
 const store=fake('a'),met=[],d=createDaily(store,{now:()=>T0,onFinish:(id,names)=>met.push(names)}),qs=daily('2027-01-02').questions,picks=qs.map(q=>q.answer);picks[0]=(picks[0]+1)%qs[0].options.length;
 assert.deepEqual(d.complete('a',{day:'2027-01-02',picks}),{earnedXp:15,days:1});assert.equal(d.complete('a',{day:'2027-01-02',picks:qs.map(q=>q.answer)}).earnedXp,0);
 assert.deepEqual(d.history('a')[0].awards,['4 of 5 correct']);assert.equal(met.length,1);assert.equal(d.complete('a',{day:'2027-01-01',picks:daily('2027-01-01').questions.map(()=>0)}).days,2);
 for(const bad of [{day:'2026-12-01',picks},{day:'2027-01-02',picks:[1]},{day:'2027-01-02',picks:[9,0,0,0,0]},{}])assert.throws(()=>d.complete('a',bad));
});
test('Guess the Bhagwan results outlive the room, and only count people who answered',()=>{
 const store=fake('h','g','idle');let t=T0;const cards=createCards(store,{now:()=>t}),game=createBhagwan(store,{now:()=>t,onFinish:cards.offer}),host={id:'h',signedIn:true};
 const play=()=>{let r=game.create(host,{total:5});for(const id of ['g','idle'])game.join({id},r.code,id);r=game.action(host,r.code,{action:'start',round:1});
  for(let i=1;i<=5;i++){const code=r.code;for(const id of ['h','g'])game.action({id},code,{action:'answer',round:i,option:store.state.bhagwanRooms[code].deck[i-1].correct});game.action(host,code,{action:'reveal',round:i});r=game.action(host,code,{action:'next',round:i});}return r;};
 assert.equal(play().status,'finished');assert.deepEqual(game.history('h')[0].awards,['5 of 5 correct']);assert.equal(game.history('g')[0].points,25);assert.equal(game.history('idle').length,0);assert.equal(cards.view('idle').offer,null);assert.equal(cards.view('g').offer.length,4);
 play();play();assert.deepEqual(game.history('h').map(x=>x.points),[25,10,0]);
 const r=game.create(host,{total:5});game.action(host,r.code,{action:'end',round:1});assert.equal(game.history('h').length,3);
 const left=game.create(host,{total:5});game.action(host,left.code,{action:'start',round:1});game.action(host,left.code,{action:'answer',round:1,option:0});
 t+=2*DAY;game.sweep();assert.equal(Object.keys(store.state.bhagwanRooms).length,0);assert.equal(game.history('h').length,4);assert.equal(game.hasProgress('g'),true);
});
test('finishing Moksha Patam offers the virtues on that board',()=>{
 const store=fake('a');let t=T0;const cards=createCards(store,{now:()=>t}),m=createMoksha(store,{now:()=>t,rng:(a,b)=>b-1,onFinish:cards.offer}),p={id:'a'};
 let r=m.create(p,{mode:'solo',size:54,capacity:2});for(let i=0;i<200&&!r.players[0].rank;i++){t+=5000;r=m.action(p,r.code,{action:'roll',revision:r.revision});}
 assert.ok(r.players[0].rank);assert.deepEqual(cards.view('a').offer.map(c=>c.id),['seva','satya','daya','dhairya']);
});
test('guest stories and scores join an account once, and go when it is deleted',()=>{
 const store=fake('g','a');Object.assign(store.state,{rooms:{},googleAccounts:{},storyCards:{g:{ram:5,sita:6},a:{ram:1}},cardOffers:{g:['agni']},storyStars:{g:{sita:6}},
  dailyResults:{'2027-01-01:g':{profileId:'g',day:'2027-01-01',points:15},'2027-01-01:a':{profileId:'a',day:'2027-01-01',points:15},'2027-01-02:g':{profileId:'g',day:'2027-01-02',points:15}},
  bhagwanResults:{'r1:g':{profileId:'g',date:'2027-01-01T12:00:00Z',points:25},'r2:a':{profileId:'a',date:'2027-01-01T13:00:00Z',points:25}}});
 store.state.profiles.a.googleId='u';createGuestMerge(store).merge('g','a');const s=store.state;
 assert.deepEqual(s.storyCards,{a:{ram:1,sita:6}});assert.deepEqual(s.cardOffers,{a:['agni']});assert.deepEqual(s.storyStars,{a:{sita:6}});assert.deepEqual(Object.keys(s.dailyResults).sort(),['2027-01-01:a','2027-01-02:a']);assert.equal(s.bhagwanResults['r1:a'].points,10);
 createAccounts(store).remove('a');for(const k of ['storyCards','storyStars','cardOffers','dailyResults','bhagwanResults'])assert.deepEqual(s[k],{},k);
});
test('each Sankranti step gives its own card once, outside the two a day',()=>{
 const store=fake('a'),cards=createCards(store,{now:()=>T0}),qs=require('../lib/daily').kite('2027-01-14').questions,go=b=>cards.celebrate('a','makar-sankranti',b,qs);
 for(const bad of [{step:'quiz'},{step:'quiz',picks:[0]},{step:'nope'},{}])assert.throws(()=>go(bad),{status:400});assert.equal(cards.count('a'),0);
 assert.equal(go({step:'story'}).added,true);assert.equal(go({step:'story'}).added,false);go({step:'make'});const v=go({step:'quiz',picks:qs.map(()=>0)});
 assert.equal(v.count,3);assert.equal(v.total,27);assert.equal(v.left,2);assert.equal(v.offer,null);cards.offer('a');assert.ok(cards.view('a').offer.every(c=>c.kind!=='festival'));
});
