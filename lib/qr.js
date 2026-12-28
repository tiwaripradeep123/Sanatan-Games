const QRCode=require('./vendor/QRCode');const QRErrorCorrectLevel=require('./vendor/QRCode/QRErrorCorrectLevel');
function qrSvg(value){const qr=new QRCode(-1,QRErrorCorrectLevel.M);qr.addData(value);qr.make();const n=qr.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${d}" fill="#242017"/></svg>`;}
module.exports={qrSvg};
