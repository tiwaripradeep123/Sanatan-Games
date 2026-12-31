'use strict';
const fs=require('node:fs'),path=require('node:path'),{gzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
const TYPES={'.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const root=path.join(__dirname,'../public'),cache=new Map();
function load(name){
 const file=path.join(root,name),stamp=fs.statSync(file).mtimeMs,old=cache.get(name);if(old?.stamp===stamp)return old;
 const body=fs.readFileSync(file),type=TYPES[path.extname(name)],text=/^text|svg/.test(type);
 const entry={stamp,body,type,gzip:text?gzipSync(body):null,etag:'"'+createHash('sha256').update(body).digest('hex').slice(0,24)+'"'};cache.set(name,entry);return entry;
}
// Browsers keep a copy but check it on each visit, so a release is never half old and half new.
function sendFile(req,res,name){
 const f=load(name),font=name.endsWith('.woff2');
 const headers={'Content-Type':f.type,'ETag':f.etag,'Cache-Control':font?'public, max-age=2592000':'no-cache','Vary':'Accept-Encoding'};
 if(String(req.headers['if-none-match']||'').replace(/W\//g,'').split(/\s*,\s*/).includes(f.etag)){res.writeHead(304,headers);return res.end();}
 const zip=f.gzip&&/\bgzip\b/.test(req.headers['accept-encoding']||''),body=zip?f.gzip:f.body;
 res.writeHead(200,{...headers,'Content-Length':body.length,...(zip?{'Content-Encoding':'gzip'}:{})});res.end(req.method==='HEAD'?undefined:body);
}
module.exports={sendFile};
