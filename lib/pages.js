'use strict';
const ORIGIN='https://sanatan.games';
// One title and description for each public address, for search results and shared links.
const PAGES={
 '/':['Sanatan Games | Family games, shlokas and festivals','Five quick questions a day, family games, shlokas and festival activities for Hindu families. Free, with no sign-in to play.'],
 '/play':['Play together | Sanatan Games','Start Moksha Patam, Guess the Bhagwan or Bhakti Tambola, or enter a room code to join your family.'],
 '/play/today':['Today’s five | Sanatan Games','Five quick questions about our stories and traditions. The same five for everyone, new every day.'],
 '/play/kite-quiz':['Kite quiz for Makar Sankranti | Sanatan Games','Five questions about Makar Sankranti, Pongal and Uttarayan for the whole family.'],
 '/play/moksha-patam':['Moksha Patam, snakes and ladders of virtues | Sanatan Games','Play the traditional snakes and ladders of virtues on one phone, or online with family far away.'],
 '/play/guess-the-bhagwan':['Guess the Bhagwan, a family clue quiz | Sanatan Games','Look at the clues and name the Bhagwan. Join by phone with a code, at home or in class.'],
 '/play/bhakti-tambola':['Bhakti Tambola, sacred-name bingo | Sanatan Games','Free paperless Tambola for families, mandirs and classes. Everyone joins by phone.'],
 '/learn':['Learn shlokas, stories and values | Sanatan Games','Shlokas, stories, coloring pages and small family activities.'],
 '/learn/shlokas':['Shlokas for families | Sanatan Games','Read, understand and practice shlokas at your own pace.'],
 '/learn/shlokas/vakratunda':['Vakratunda Mahakaya, words and meaning | Sanatan Games','Read the Ganesha shloka in English letters, Devanagari, Nepali, Gujarati, Telugu or Tamil, with the meaning of each line.'],
 '/learn/kids':['Kids Corner, weekly family activities | Sanatan Games','Small weekly activities about family, kindness and gratitude.'],
 '/learn/coloring':['Free coloring pages | Sanatan Games','Free printable coloring sheets of Krishna, Hanuman, Ganesha, family and festivals.'],
 '/learn/daily':['Daily Journey | Sanatan Games','A few small things to learn and practice today.'],
 '/practice':['Practice breathing together | Sanatan Games','A quiet minute for you or the whole family. Box Breathing and Anulom Vilom with gentle cues.'],
 '/practice/box-breathing':['Box Breathing | Sanatan Games','Breathe in, hold, breathe out, hold. Follow the lotus at your own pace.'],
 '/practice/alternate-nostril':['Anulom Vilom, alternate nostril breathing | Sanatan Games','Gentle alternate nostril breathing with left and right cues and no breath holds.'],
 '/new-year':['Happy New Year 2027! 🎉','Wishing you and your family light, laughter and good health.','new-year-wish.png'],
 '/sankalp':['Grow your 2027 resolutions','Pick a few for the year, tick the days you keep them and watch your marigold bloom.','sankalp-wish.png'],
 '/festivals':['Hindu festival calendar 2027 for India, the US and Canada | Sanatan Games','Festival dates for 2027 with stories, games and coloring for each one. Add them to your phone.'],
 '/festivals/makar-sankranti':['Makar Sankranti and Pongal 2027 | Sanatan Games','January 14, 2027 in North America, January 15 in India. The story, a kite quiz, a kite to color and til laddoos.'],
 '/festivals/makar-sankranti/kite':['Print a kite to color | Sanatan Games','One free page to print and color for Makar Sankranti and Uttarayan.'],
 '/connect':['Connect | Sanatan Games','Suggest ideas, vote and choose the updates you want.'],
 '/community/ideas':['Shape Sanatan, community ideas | Sanatan Games','Suggest a feature and vote for what we build next.'],
 '/privacy':['Privacy and preferences | Sanatan Games','What we keep, what we do not, and how to delete your account.']
};
const PRIVATE={'/preview/home':'New home page preview | Sanatan Games','/signin':'Sign in | Sanatan Games','/journey':'My Journey | Sanatan Games','/account':'Your account | Sanatan Games','/stories':'My story book | Sanatan Games','/players':'Who is playing? | Sanatan Games','/family':'Your family | Sanatan Games'};
// Shown in shared links, but left out of the sitemap because the page is only there for a while.
const SHARED={'/logo-vote':['Pick our new logo | Sanatan Games','Five drawings of Bal Hanuman, one new logo. Tap your favorite. No sign-in needed.','logos/vote.png']};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function describe(html,pathname){
 if(PRIVATE[pathname])return html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+esc(PRIVATE[pathname])+'</title><meta name="robots" content="noindex">');
 const page=PAGES[pathname]||SHARED[pathname];if(!page)return html;
 const [title,desc,image='share.png']=page.map(esc),url=ORIGIN+pathname;
 return html.replace(/<meta (?:property="og:|name="twitter:|name="description")[^>]*>/g,'').replace(/<title>[^<]*<\/title>/,()=>'<title>'+title+'</title><meta name="description" content="'+desc+'"><link rel="canonical" href="'+url+'"><meta property="og:site_name" content="Sanatan Games"><meta property="og:type" content="website"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+ORIGIN+'/'+image+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">');
}
const robots=()=>'User-agent: *\nDisallow: /admin\nDisallow: /account\nDisallow: /journey\nDisallow: /stories\nDisallow: /signin\nDisallow: /family\nDisallow: /players\nDisallow: /auth/\nDisallow: /api/\nAllow: /api/printables/\n\nSitemap: '+ORIGIN+'/sitemap.xml\n';
const sitemap=(sheets=[])=>'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...Object.keys(PAGES),...sheets.map(s=>'/learn/coloring/'+s.id)].map(p=>'<url><loc>'+esc(ORIGIN+p)+'</loc></url>').join('\n')+'\n</urlset>\n';
module.exports={PAGES,describe,robots,sitemap};
