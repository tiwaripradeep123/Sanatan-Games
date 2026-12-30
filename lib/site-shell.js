'use strict';
const fs=require('node:fs'),path=require('node:path');
const template=fs.readFileSync(path.join(__dirname,'../public/site-shell.html'),'utf8');
function renderShell(html){const target=html.match(/<main id="([a-z-]+)"/)?.[1];return target?html.replace('<!--SITE_SHELL-->',()=>template.replace('MAIN_TARGET',target)).replace('<head>','<head><script src="/sound.js" defer></script>'):html;}
module.exports={renderShell};
