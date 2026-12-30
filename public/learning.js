'use strict';
const $=id=>document.getElementById(id),app=$('learning-app'),status=$('learning-status');
const categories={shloka:'Shlokas',story:'Stories',discover:'Discover Bhagwan',family:'Family values',practice:'Practice',resource:'Resources',coloring:'Coloring pages'};
const audiences={family:'All ages',kids:'Kids',teens:'Teens',adults:'Adults'};
const icons={shloka:'ॐ',story:'📖',discover:'🪷',family:'🌱',practice:'🙏',resource:'📚',coloring:'🎨'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId=v=>/^[a-z0-9-]{1,80}$/.test(v||'')?v:'';
const route=location.pathname,admin=route==='/admin/content';
let catalog=[],profile=null,progress={completedIds:[],xp:0,count:0},active=null,adminData=null,editing=null,busy=false,dirty=false,filter='',query='',lineIndex=0,hideLine=false;
const notify=t=>{status.textContent=t||'';};
function options(values,current){return Object.entries(values).map(([v,l])=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(l)+'</option>').join('');}
async function api(path,body,raw=false){
 const init=body===undefined?{}:{method:'POST',headers:{'Content-Type':raw?'application/octet-stream':'application/json'},body:raw?body:JSON.stringify(body)};
 const response=await fetch('/api'+path,init);
 let data;try{data=await response.json();}catch{throw Error('Could not read the server response.');}
 if(!response.ok)throw Error(data.error||'Request failed.');return data;
}
function heading(title,description,eyebrow='LEARN · GROW'){return '<section class="learn-intro"><p class="eyebrow">'+esc(eyebrow)+'</p><h1>'+esc(title)+'</h1><p class="muted">'+esc(description)+'</p></section>';}
function completed(id){return progress.completedIds.includes(id);}
function mediaMarkup(media){if(!media)return '';return media.type==='application/pdf'?'<p><a class="learn-link" href="'+esc(media.url)+'" download>Download printable PDF</a></p>':'<figure class="learn-media"><img src="'+esc(media.url)+'" alt="Illustration or poster for this learning resource" loading="lazy"></figure>';}
function tile(l){return '<article class="card learn-tile"><div class="row between"><span class="learn-emoji" aria-hidden="true">'+icons[l.category]+'</span><span class="tag '+(completed(l.id)?'live':'')+'">'+(completed(l.id)?'Completed':esc(categories[l.category]))+'</span></div><h2>'+esc(l.title)+'</h2><p class="muted">'+esc(l.summary||'Explore this learning resource.')+'</p><div class="learn-meta">'+l.minutes+' min · '+esc(audiences[l.audience])+(l.week?' · Week '+l.week:'')+'</div><button class="secondary" data-open="'+esc(l.id)+'">'+(completed(l.id)?'Review lesson':'Open lesson')+'</button></article>';}
function grid(items){return items.length?'<div class="learn-grid">'+items.map(tile).join('')+'</div>':'<p class="empty">No matching lessons yet. Try another category or search.</p>';}
function progressStrip(){return '<div class="card learn-progress row between"><div><strong>'+progress.count+' lesson'+(progress.count===1?'':'s')+' completed</strong><p class="small muted">Learn at your own pace. Repeat any lesson.</p></div><div><strong class="learn-xp">'+progress.xp+' XP</strong><br><a href="/journey">My Journey</a></div></div>';}
function listFiltered(items){const term=query.trim().toLocaleLowerCase();return items.filter(l=>(!filter||l.category===filter)&&(!term||[l.title,l.summary,categories[l.category],audiences[l.audience]].join(' ').toLocaleLowerCase().includes(term)));}
function renderResults(){const node=$('learn-results');if(node)node.innerHTML=grid(listFiltered(catalog));}
function printableCard(l){
 const id=safeId(l.id);if(!id)return '';const url='/api/learning/media/'+id,pdf=l.media.type==='application/pdf',page='/learn/coloring/'+id;
 const type=pdf?'PDF':({'image/png':'PNG','image/jpeg':'JPG','image/webp':'WebP'}[l.media.type]||'Image');
 return '<article class="card learn-tile"><div class="coloring-preview">'+(pdf?'<a href="'+page+'" class="coloring-placeholder"><span aria-hidden="true">📄</span><strong>Printable PDF</strong></a>':'<a href="'+page+'"><img loading="lazy" decoding="async" src="'+url+'" alt="'+esc(l.title)+' coloring sheet preview"></a>')+'</div><h2><a href="'+page+'">'+esc(l.title)+'</a></h2><p class="muted">'+esc(l.summary||'Print at home and enjoy coloring.')+'</p><div class="learn-meta">'+type+' · '+esc(audiences[l.audience])+'</div><a class="learn-link" href="'+url+'?download=1" download>Download '+type+'</a><button class="secondary" data-share="'+id+'" data-share-title="'+esc(l.title)+'">Share sheet</button></article>';
}
function renderPrintable(l){
 document.title=l.title+' | Sanatan Games';app.innerHTML='<p><a href="/learn/coloring">← All coloring pages</a></p>'+heading(l.title,l.summary||'Download, print and enjoy coloring.','KIDS · PRINT · PLAY')+'<div class="coloring-detail">'+printableCard(l)+'</div>';app.setAttribute('aria-busy','false');
}
async function sharePrintable(id,title){
 if(!safeId(id))return;
 const url=new URL('/learn/coloring/'+id,location.origin).href;
 if(navigator.share){try{await navigator.share({title:title+' | Sanatan Games',url});return;}catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(url);notify('Coloring page link copied.');}catch{window.prompt('Copy this coloring page link:',url);}
}
function printableCards(items){
 const term=query.trim().toLocaleLowerCase();
 const matches=items.filter(l=>[l.title,l.summary,audiences[l.audience]].join(' ').toLocaleLowerCase().includes(term));
 if(!items.length)return '<p class="empty">Coloring sheets will appear here as they are reviewed and published. Check back soon.</p>';
 if(!matches.length)return '<p class="empty">No matching coloring sheets. Try another search.</p>';
 return '<div class="learn-grid coloring-grid">'+matches.map(printableCard).join('')+'</div>';
}
function renderPrintables(items){
 document.title='Free Coloring Pages | Sanatan Games';
 app.innerHTML=heading('Color & Create','Free printable coloring sheets for kids and families. Browse, download and print — no sign-in needed.','KIDS · PRINT · PLAY')+'<section class="card"><label class="label" for="coloring-search">Search coloring pages</label><input id="coloring-search" type="search" placeholder="Search by name or topic"></section><div id="coloring-results" aria-live="polite">'+printableCards(items)+'</div>';
 app.setAttribute('aria-busy','false');
 $('coloring-search').addEventListener('input',e=>{query=e.target.value;$('coloring-results').innerHTML=printableCards(items);});
}
function renderCatalog(){
 active=null;notify('');let html='';
 if(route==='/learn/shlokas'){html=heading('Shloka Master','Read, understand, memorize and recite at your own pace.','LEARN · RECITE · REMEMBER')+progressStrip()+grid(catalog.filter(l=>l.category==='shloka'));}
 else if(route==='/learn/kids'){
  const lessons=catalog.filter(l=>l.week>0&&['kids','family'].includes(l.audience));const weeks=[...new Set(lessons.map(l=>l.week))].sort((a,b)=>a-b);
  html=heading('Little Sanatani','Weekly adventures in family, love, Bhakti and personal values. Choose a week or revisit a favorite.','KIDS CORNER')+progressStrip()+'<p class="notice">Practice with a trusted adult if you need help. No photos, voice recordings or personal stories are collected.</p>'+weeks.map(w=>'<section class="learn-week"><div class="row between"><h2>Week '+w+' · '+esc(w<=5?'Family and love':w===6?'Core identity':'Keep learning')+'</h2><span class="tag">'+lessons.filter(l=>l.week===w&&completed(l.id)).length+'/'+lessons.filter(l=>l.week===w).length+' complete</span></div>'+grid(lessons.filter(l=>l.week===w))+'</section>').join('');
 }else if(route==='/learn/daily'){
  const day=Math.floor(Date.now()/86400000),pick=(cats,offset)=>{const a=catalog.filter(l=>cats.includes(l.category));return a.length?a[(day+offset)%a.length]:null;};
  const choices=[pick(['shloka'],0),pick(['discover','story','resource'],1),pick(['family','practice'],2)].filter(Boolean);
  html=heading('Daily Sanatan Journey','A small, flexible routine for learning, mindfulness and family connection.','TODAY · ONE STEP AT A TIME')+progressStrip()+'<div class="learn-grid">'+choices.map(tile).join('')+'<article class="card learn-tile"><span class="learn-emoji">🪷</span><h2>Box Breathing</h2><p class="muted">Take a mindful moment and breathe gently.</p><div class="learn-meta">Custom timing · existing daily practice XP</div><a class="learn-link" href="/practice/box-breathing">Open practice</a></article><article class="card learn-tile"><span class="learn-emoji">🪷</span><h2>Alternate Nostril Breathing</h2><p class="muted">A gentle alternating breath, without holds.</p><a class="learn-link" href="/practice/alternate-nostril">Open practice</a></article></div><p class="small muted">Suggestions rotate by UTC day. Learning XP is earned once per lesson; revisiting is always welcome.</p>';
 }else{
  html=heading('Sanatan Library','Explore stories, shlokas, devotional symbols and meaningful family activities.')+progressStrip()+'<section class="card learn-filter"><label class="label" for="learn-search">Search lessons</label><input id="learn-search" type="search" placeholder="Search by title or topic" value="'+esc(query)+'"><label class="label" for="learn-category">Category</label><select id="learn-category"><option value="">All categories</option>'+options(Object.fromEntries(Object.entries(categories).filter(([key])=>key!=='coloring')),filter)+'</select></section><div id="learn-results">'+grid(listFiltered(catalog))+'</div>';
 }
 app.innerHTML=html; if(route==='/learn'){app.querySelector('.learn-intro')?.insertAdjacentHTML('afterend',"<section class=\"learn-destinations\" aria-label=\"Learning activities\"><a class=\"card\" href=\"/learn/shlokas\"><span aria-hidden=\"true\">ॐ</span><strong>Shloka Master</strong><small>Learn and recite</small></a><a class=\"card\" href=\"/learn/kids\"><span aria-hidden=\"true\">🌱</span><strong>Kids Corner</strong><small>Weekly family activities</small></a><a class=\"card\" href=\"/learn/coloring\"><span aria-hidden=\"true\">🎨</span><strong>Coloring Pages</strong><small>Browse and print</small></a><a class=\"card\" href=\"/learn/daily\"><span aria-hidden=\"true\">🙏</span><strong>Daily Journey</strong><small>Small steps each day</small></a></section>");}app.setAttribute('aria-busy','false');
 $('learn-search')?.addEventListener('input',e=>{query=e.target.value;renderResults();});$('learn-category')?.addEventListener('change',e=>{filter=e.target.value;renderResults();});
}
function paintLine(){const lines=active.verse.split('\n').filter(Boolean),trans=active.transliteration.split('\n');$('memorize-index').textContent='Line '+(lineIndex+1)+' of '+lines.length;$('memorize-line').textContent=hideLine?'Try reciting from memory':lines[lineIndex];$('memorize-trans').textContent=hideLine?'':trans[lineIndex]||'';$('memorize-toggle').textContent=hideLine?'Reveal line':'Hide line';$('memorize-next').disabled=lineIndex===lines.length-1;$('memorize-prev').disabled=lineIndex===0;}
function renderLesson(l){
 active=l;lineIndex=0;hideLine=false;notify('');
 app.innerHTML='<button class="quiet" data-action="back">← Back to learning</button>'+heading(l.title,l.summary||categories[l.category],(categories[l.category]||'LEARN')+' · '+l.minutes+' MIN')+'<article class="card learn-lesson">'+mediaMarkup(l.media)+(l.verse?'<section class="verse-box"><h2>Sanskrit</h2><p class="verse-text" lang="sa">'+esc(l.verse)+'</p><p class="transliteration">'+esc(l.transliteration)+'</p><button class="secondary" data-action="memorize">Practice line by line</button><div id="memorize" class="memorize" hidden><p class="small muted" id="memorize-index"></p><p class="verse-text" id="memorize-line"></p><p class="transliteration" id="memorize-trans"></p><div class="row"><button class="quiet" id="memorize-prev" data-action="line-prev">Previous</button><button class="secondary" id="memorize-toggle" data-action="line-toggle">Hide line</button><button class="quiet" id="memorize-next" data-action="line-next">Next</button></div></div></section>':'')+(l.body?'<section><h2>'+ (l.verse?'Meaning':'Explore') +'</h2><p class="lesson-text">'+esc(l.body)+'</p></section>':'')+(l.practice?'<section class="learn-practice"><h2>Try it yourself</h2><p class="lesson-text">'+esc(l.practice)+'</p></section>':'')+'<section class="learn-check"><h2>'+ (l.quiz?'Check your understanding':'Complete the activity')+'</h2><form id="complete-form" class="stack">'+(l.quiz?'<fieldset><legend>'+esc(l.quiz.question)+'</legend>'+l.quiz.options.map((v,i)=>'<label class="learn-choice"><input type="radio" name="answer" value="'+i+'" required> <span>'+esc(v)+'</span></label>').join('')+'</fieldset>':'<label class="learn-choice"><input type="checkbox" name="confirm" required> <span>I have finished this activity.</span></label>')+'<button class="primary" type="submit">'+(l.quiz?'Check answer':'Mark complete')+'</button><p class="small muted">'+(completed(l.id)?'Already completed · revision is always welcome.':'First completion earns 15 XP.')+'</p><p id="lesson-result" role="status"></p></form></section></article>';
 app.setAttribute('aria-busy','false');const title=app.querySelector('h1');if(title){title.tabIndex=-1;title.focus();}
 if(l.verse)paintLine();
}
async function openLesson(id){if(!safeId(id))return;try{app.setAttribute('aria-busy','true');renderLesson(await api('/learning/lesson/'+id));}catch(e){notify(e.message);app.setAttribute('aria-busy','false');}}
async function finishLesson(form){const l=active;if(!l)return;const fd=new FormData(form);const body={id:l.id,version:l.version};if(l.quiz)body.answer=Number(fd.get('answer'));else body.confirm=fd.get('confirm')==='on';const r=await api('/learning/complete',body);const node=$('lesson-result');if(!node)return;
 if(!r.correct){window.SanatanSound?.play('retry');node.textContent=r.message;node.className='learn-feedback';return;}
 if(!completed(l.id)){progress.completedIds.push(l.id);progress.count++;progress.xp+=r.earnedXp;}
 window.SanatanSound?.play('correct');node.className='learn-feedback correct';node.textContent=r.explanation+(r.earnedXp?' +'+r.earnedXp+' XP!':' Already completed; no extra XP.');
}
function field(label,name,value,max,placeholder=''){return '<label class="label">'+esc(label)+'<input name="'+name+'" maxlength="'+max+'" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'"></label>';}
function area(label,name,value,max,rows=4){return '<label class="label">'+esc(label)+'<textarea name="'+name+'" maxlength="'+max+'" rows="'+rows+'">'+esc(value)+'</textarea></label>';}
function coloringSettingsMarkup(){
 const d=adminData.coloringDrive||{};const folder=d.folderId?'https://drive.google.com/drive/folders/'+d.folderId:'';
 return '<div class="learn-drive" id="coloring-settings"><h3>Coloring library settings</h3><p class="small muted">A separate Drive folder for coloring sheets. Browse supported PDF and image files, import private drafts, and publish approved sheets. Changing the source does not remove existing published sheets.</p>'+(adminData.canPublish?'<form id="coloring-folder-form" class="stack"><label class="label">Google Drive folder link or ID<input name="folder" value="'+esc(folder)+'" maxlength="500" placeholder="https://drive.google.com/drive/folders/…"></label><button class="secondary" type="submit">Save coloring source</button></form>':'<p class="small muted">'+(folder?'Coloring source configured by owner.':'Owner must set a coloring folder.')+'</p>')+(folder?'<p><a class="learn-link" href="'+esc(folder)+'" target="_blank" rel="noopener noreferrer">Open source folder in Google Drive ↗</a></p>':'')+(d.configured?'<button class="secondary" data-action="coloring-drive-list">Browse coloring files in app</button><div id="coloring-drive-results"></div>':'<p class="notice small">'+(d.credentialsConfigured?'Save a folder link to enable browsing.':'In-app browsing is not connected yet. Open the source folder above or upload approved files manually. Railway needs a read-only Drive service account.')+'</p>')+'</div>';
}
function renderAdmin(){
 const d=editing?.draft||{},id=editing?.id||'',q=d.quiz;
 const list=adminData.items.map(x=>'<li class="row between"><div><strong>'+esc(x.title)+'</strong><p class="small muted">'+esc(categories[x.category])+' · '+(x.published?'Live version exists':'Draft only')+'</p></div><button class="quiet" data-edit="'+esc(x.id)+'">Edit</button></li>').join('');
 app.innerHTML=heading('Content Manager','Create lessons and import approved source material. Editors save drafts; the owner publishes.','ORGANIZER · PRIVATE')+'<p><a href="/admin">← Organizer dashboard</a></p><div class="learn-admin-grid"><section class="card">'+coloringSettingsMarkup()+'<div class="row between"><h2>Lessons</h2><button class="secondary" data-action="new">New draft</button></div><ul class="list">'+list+'</ul><div class="learn-drive"><h3>Google Drive import</h3><p class="small muted">Imports are private drafts. Only explicitly configured folder contents are available. For a coloring sheet, select Coloring pages as the category, save the draft and publish after review.</p>'+(adminData.driveConfigured?'<button class="secondary" data-action="drive-list">Browse Drive folder</button><div id="drive-results"></div>':'<p class="notice small">Direct Drive import is not configured. Download an approved file from Drive, then attach it to a saved draft below.</p>')+'</div></section><section class="card"><h2>'+ (id?'Edit draft':'New draft')+'</h2><p class="small muted">'+(editing?.published?'A published version is live. Saving this draft does not change it until the owner publishes.':'This draft is private until published.')+'</p><form id="draft-form" class="stack">'+field('Title','title',d.title,100)+'<div class="learn-form-grid"><label class="label">Category<select name="category">'+options(categories,d.category||'resource')+'</select></label><label class="label">Audience<select name="audience">'+options(audiences,d.audience||'family')+'</select></label><label class="label">Week (0 = none)<input type="number" name="week" min="0" max="52" value="'+(d.week||0)+'"></label><label class="label">Minutes<input type="number" name="minutes" min="1" max="60" value="'+(d.minutes||3)+'" required></label></div>'+area('Short summary','summary',d.summary,240,2)+area('Lesson text / meaning','body',d.body,4000,7)+area('Sanskrit verse (optional)','verse',d.verse,1000,3)+area('Transliteration (optional)','transliteration',d.transliteration,1000,3)+area('Activity instructions (optional)','practice',d.practice,600,3)+'<details class="learn-details" '+(q?'open':'')+'><summary>Optional quiz</summary>'+field('Question','question',q?.question,240)+area('Options (one per line, 2–4)','options',q?.options.join('\n'),480,4)+'<label class="label">Correct option number<input type="number" name="answer" min="1" max="4" value="'+(q?q.answer+1:1)+'"></label>'+area('Explanation','explanation',q?.explanation,400,3)+'</details><details class="learn-details"><summary>Private source reference</summary>'+field('Source name','sourceName',d.sourceName,200)+field('Google Drive / Docs URL','sourceUrl',d.sourceUrl,300,'https://drive.google.com/...')+'</details><button class="primary" type="submit">Save draft</button></form>'+(id?'<section class="learn-details"><h3>Attach approved media</h3><p class="small muted">PNG, JPEG, WebP or PDF, up to 6 MB. Save draft edits before uploading. The public version stays unchanged until published.</p>'+(d.media?mediaMarkup({type:d.media.type,url:'/api/admin/learning/media/'+id})+'<button class="quiet" data-action="remove-media">Remove draft attachment</button>':'')+'<form id="media-form" class="stack"><label class="label">Choose file<input name="media" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required></label><button class="secondary" type="submit">Upload to draft</button></form></section>':'')+(id&&adminData.canPublish?'<section class="learn-publish"><h3>Owner review</h3><p class="small muted">Confirm permission to publish, accuracy, child-appropriate content, and source attribution before publishing.</p><div class="row"><button class="primary" data-action="publish">Publish saved draft</button>'+(editing.published?'<button class="danger" data-action="unpublish">Unpublish</button>':'')+'</div></section>':'')+'</section></div>';
 app.setAttribute('aria-busy','false');dirty=false;$('draft-form').addEventListener('input',()=>{dirty=true;});
}
async function refreshAdmin(id){adminData=await api('/admin/learning');editing=id?await api('/admin/learning/lesson/'+id):null;renderAdmin();}
function ensureSaved(){if(dirty)throw Error('Save your draft edits before this action.');}
function formLesson(form){const f=new FormData(form),get=k=>String(f.get(k)||''),out={title:get('title'),category:get('category'),audience:get('audience'),week:Number(get('week')),minutes:Number(get('minutes')),summary:get('summary'),body:get('body'),verse:get('verse'),transliteration:get('transliteration'),practice:get('practice'),sourceName:get('sourceName'),sourceUrl:get('sourceUrl')};if(editing){out.id=editing.id;out.version=editing.version;}if(get('question').trim()||get('options').trim()){out.quiz={question:get('question'),options:get('options').split('\n').map(s=>s.trim()).filter(Boolean),answer:Number(get('answer'))-1,explanation:get('explanation')};}return out;}
async function adminAction(action){
 if(action==='new'){if(dirty&&!confirm('Discard unsaved draft changes?'))return;editing=null;renderAdmin();return;}
 if(action==='coloring-drive-list'){const result=await api('/admin/learning/coloring-drive');$('coloring-drive-results').innerHTML='<p class="small muted">'+result.files.length+' PDF/image files'+(result.truncated?' (limited listing)':'')+'</p><ul class="list">'+result.files.map(f=>'<li><p class="small muted">'+esc(f.path)+esc(f.name)+'</p><a class="learn-link" href="https://drive.google.com/open?id='+encodeURIComponent(f.id)+'" target="_blank" rel="noopener noreferrer">Review source</a> '+(f.imported?'<span class="tag">Imported</span>':'<button class="quiet" data-coloring-import="'+esc(f.id)+'">Import coloring draft</button>')+'</li>').join('')+'</ul>';return;}
 if(action==='drive-list'){const result=await api('/admin/learning/drive');$('drive-results').innerHTML='<p class="small muted">'+result.files.length+' importable files'+(result.truncated?' (limited listing)':'')+'</p><ul class="list">'+result.files.map(f=>'<li><p class="small muted">'+esc(f.path)+esc(f.name)+'</p><button class="quiet" data-import="'+esc(f.id)+'">Import as draft</button></li>').join('')+'</ul>';return;}
 ensureSaved();if(!editing)return;
 if(action==='publish'||action==='unpublish'){if(!confirm(action==='publish'?'Publish this saved draft publicly?':'Remove the live lesson from the public library?'))return;}
 const command=action==='remove-media'?'removeMedia':action;
 const result=await api('/admin/learning',{action:command,id:editing.id,version:editing.version});await refreshAdmin(result.id);notify(command==='publish'?'Published.':command==='unpublish'?'Unpublished.':'Draft attachment removed.');
}
app.addEventListener('click',async ev=>{
 const b=ev.target.closest('button');if(!b||busy)return;
 if(b.dataset.share){await sharePrintable(b.dataset.share,b.dataset.shareTitle);return;}
 const action=b.dataset.action,open=b.dataset.open,edit=b.dataset.edit,importId=b.dataset.import,coloringImport=b.dataset.coloringImport;
 if(!action&&!open&&!edit&&!importId&&!coloringImport)return;busy=true;b.disabled=true;
 try{
  if(open)await openLesson(open);
  else if(edit){if(!dirty||confirm('Discard unsaved draft changes?')){editing=await api('/admin/learning/lesson/'+edit);renderAdmin();notify('');}}
  else if(coloringImport){ensureSaved();const result=await api('/admin/learning',{action:'importColoringDrive',fileId:coloringImport});await refreshAdmin(result.id);notify('Coloring sheet imported as a private draft. Review and publish when ready.');}
  else if(importId){ensureSaved();const result=await api('/admin/learning',{action:'importDrive',fileId:importId});await refreshAdmin(result.id);notify('Imported as a private draft. Review before publishing.');}
  else if(admin)await adminAction(action);
  else if(action==='back'){const id=active?.id;renderCatalog();const target=Array.from(app.querySelectorAll('[data-open]')).find(x=>x.dataset.open===id)||app.querySelector('h1');if(target){if(target.tagName==='H1')target.tabIndex=-1;target.focus();}}
  else if(action==='memorize'){$('memorize').hidden=!$('memorize').hidden;paintLine();}
  else if(action==='line-prev'){lineIndex=Math.max(0,lineIndex-1);hideLine=false;paintLine();}
  else if(action==='line-next'){lineIndex=Math.min(active.verse.split('\n').filter(Boolean).length-1,lineIndex+1);hideLine=false;paintLine();}
  else if(action==='line-toggle'){hideLine=!hideLine;paintLine();}
 }catch(e){notify(e.message);}finally{busy=false;if(b.isConnected&&!['line-prev','line-next'].includes(action))b.disabled=false;}
});
app.addEventListener('submit',async ev=>{
 ev.preventDefault();if(busy)return;busy=true;const form=ev.target,button=form.querySelector('button[type="submit"]');if(button)button.disabled=true;notify('');
 try{
  if(form.id==='complete-form')await finishLesson(form);
  else if(form.id==='coloring-folder-form'){ensureSaved();await api('/admin/learning',{action:'setColoringFolder',folder:String(new FormData(form).get('folder')||'')});await refreshAdmin(editing?.id);notify('Coloring source saved.');}
  else if(form.id==='draft-form'){const result=await api('/admin/learning',{action:'save',lesson:formLesson(form)});await refreshAdmin(result.id);notify('Draft saved.');}
  else if(form.id==='media-form'){ensureSaved();const file=new FormData(form).get('media');if(!file||!file.size||file.size>6*1024*1024)throw Error('Choose a file up to 6 MB.');const result=await api('/admin/learning/media/'+editing.id+'?version='+editing.version,file,true);await refreshAdmin(result.id);notify('File attached to private draft.');}
 }catch(e){notify(e.message);}finally{busy=false;if(button?.isConnected)button.disabled=false;}
});
window.addEventListener('beforeunload',ev=>{if(admin&&dirty){ev.preventDefault();ev.returnValue='';}});
(async()=>{
 try{
  const single=route.match(/^\/learn\/coloring\/([a-z0-9-]{1,80})$/);if(single){const data=await api('/printables/'+single[1]);document.querySelector('.section-back a')?.setAttribute('aria-current','page');renderPrintable(data);return;}
  if(route==='/learn/coloring'){const data=await api('/printables');document.querySelectorAll('.learn-tabs a').forEach(a=>{if(a.getAttribute('href')===route)a.setAttribute('aria-current','page');});renderPrintables(data.items);return;}
  const data=await api('/learning');profile=data;catalog=data.catalog.filter(l=>l.category!=='coloring');progress=data.progress;
  if(profile.signedIn){$('header-greeting').textContent='Hari Om'+(profile.name?', '+profile.name:'')+' 🙏';$('header-greeting').hidden=false;}
  document.querySelectorAll('.learn-tabs a').forEach(a=>{if(a.getAttribute('href')===route)a.setAttribute('aria-current','page');});
  if(admin){document.querySelector('.section-back').hidden=true;document.title='Content Manager | Sanatan Games';await refreshAdmin();if(location.hash==='#coloring-settings')$('coloring-settings')?.scrollIntoView({block:'start'});}
  else renderCatalog();
 }catch(e){const q=new URLSearchParams(location.search),reason=q.get('authError')||e.message;app.innerHTML=heading(admin?'Organizer sign-in required':'Learning is unavailable',reason)+(admin?'<section class="card stack"><p>Content and coloring settings require an authorized Google organizer account. The game access code alone does not grant this permission.</p>'+(q.get('authRecovery')==='existing'?'<p class="small muted">Your guest activity is kept separate and restored when you sign out.</p><a class="learn-link" href="/auth/google?return=content&existing=1">Continue with existing Google account</a>':'<a class="learn-link" href="/auth/google?return=content">Continue with authorized Google account</a>')+'<a href="/account">Account / sign out</a><a href="/admin">Organizer dashboard</a></section>':'<p><a href="/">Return home</a></p>');app.setAttribute('aria-busy','false');}
})();
