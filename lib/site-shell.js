'use strict';
const fs=require('node:fs'),path=require('node:path');
const template=fs.readFileSync(path.join(__dirname,'../public/site-shell.html'),'utf8');
function renderShell(html){html=html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/i,'<footer>Play · Learn · Practice · Grow &nbsp; | &nbsp; <a href="/privacy">Privacy &amp; preferences</a></footer>');const target=html.match(/<main id="([a-z-]+)"/)?.[1];return target?html.replace('<!--SITE_SHELL-->',()=>template.replace('MAIN_TARGET',target)).replace('<head>','<head><script src="/local-day.js" defer></script><script src="/festival-place.js" defer></script><script src="/sound.js" defer></script><script src="/game-share.js" defer></script><script src="/hosting.js" defer></script><script src="/reactions.js" defer></script>').replace('</head>','<link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/reactions.css"></head>'):html;}
module.exports={renderShell};
