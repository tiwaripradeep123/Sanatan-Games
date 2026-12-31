'use strict';
// The shared shape of every shloka lesson. A shloka is content only: the lesson's Sanskrit verse and
// English letters, plus these optional extras, each written with one line for each part of the verse.
// `body` is the whole meaning in English and `ne` is the whole meaning in Nepali.
const FIELDS={gu:'Gujarati script',te:'Telugu script',ta:'Tamil script',lines:'Meaning of each line',ne:'Nepali meaning',neLines:'Nepali meaning of each line'};
const rows=v=>String(v||'').split('\n').map(s=>s.trim()).filter(Boolean);
const phrases=v=>String(v||'').split(/[\n,;.]/).map(s=>s.trim()).filter(Boolean);
const parts=v=>(String(v||'').match(/[^।॥\n]+(?:[।॥]+(?:\s*[०-९0-9]+\s*॥)?)?/g)||[]).map(s=>s.trim()).filter(Boolean);
// Pair each part of the verse with its English letters; text that cannot be paired stays whole, so none is lost.
function pair(verse,letters){
 if(!rows(letters).length)return {sa:parts(verse),en:[]};
 for(const sa of [parts(verse),rows(verse)])for(const en of [rows(letters),phrases(letters)])if(sa.length===en.length)return {sa,en};
 return {sa:[verse],en:[letters]};
}
function check(shloka,lesson){
 const count=pair(lesson.verse,lesson.transliteration).sa.length;
 for(const [key,label] of Object.entries(FIELDS)){if(!shloka[key]||key==='ne')continue;const got=rows(shloka[key]).length;if(got!==count)return label+' has '+got+' line'+(got===1?'':'s')+' but the verse has '+count+' part'+(count===1?'':'s')+'. Put each part on its own line.';}
 return shloka.neLines&&!shloka.ne?'Add the whole Nepali meaning too.':'';
}
function view(lesson){
 if(!lesson.verse)return null;
 const s=lesson.shloka||{},{sa,en}=pair(lesson.verse,lesson.transliteration),scripts=[];
 const english={text:lesson.body||'',lines:rows(s.lines)};
 const add=(id,label,lang,lines,meaning=english,meaningLang='en')=>{if(lines.length)scripts.push({id,label,lang,lines,meaning:{lang:meaningLang,...meaning}});};
 add('en','English letters','sa-Latn',en);add('hi','देवनागरी','sa',sa);
 if(s.ne)add('ne','नेपाली','sa',sa,{text:s.ne,lines:rows(s.neLines)},'ne');
 add('gu','ગુજરાતી','sa-Gujr',rows(s.gu));add('te','తెలుగు','sa-Telu',rows(s.te));add('ta','தமிழ்','sa-Taml',rows(s.ta));
 return {scripts};
}
module.exports={FIELDS,check,view};
