'use strict';
// The two Moksha Patam boards: where every square, number, name, snake and ladder goes.
// Paths were searched so that none touches a number, a name or another path; tests/moksha.test.js
// measures this again. Change a path here and the same link in lib/moksha.js together.
(()=>{
const f=v=>+v.toFixed(1);
const petals=(c,o,i)=>[-78,78,-56,56].map(a=>`<path d="M0 0C-8 -10.5 -5.6 -24 0 -30C5.6 -24 8 -10.5 0 0Z" transform="rotate(${a})" fill="${o}"/>`).join('')+[-36,36,-18,18].map(a=>`<path d="M0 0C-8.5 -12 -6 -27 0 -34C6 -27 8.5 -12 0 0Z" transform="rotate(${a})" fill="${c}"/>`).join('')+`<path d="M0 0C-8.5 -12.6 -6 -29 0 -36C6 -29 8.5 -12.6 0 0Z" fill="${i}"/>`;
const lotus=(x,y,s,c,o,i,op=1)=>`<g transform="translate(${f(x)} ${f(y)}) scale(${s})"${op<1?` opacity="${op}"`:''}>${petals(c,o,i)}</g>`;
function norm(P,i){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/L,(b[0]-a[0])/L]}
function body(P,w,fill,add=0){const n=P.length-1,A=[],B=[];for(let i=0;i<=n;i+=2){const t=i/n,h=w/2*(1-.6*t)*(t>.86?Math.max(.15,(1-t)/.14):1)+add,[nx,ny]=norm(P,i);A.push([P[i][0]+nx*h,P[i][1]+ny*h]);B.unshift([P[i][0]-nx*h,P[i][1]-ny*h])}
 return `<path d="M${[...A,...B].map(p=>p.map(f).join(' ')).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="1" stroke-linejoin="round"/>`}
function marks(P,w,c,kind){let o='';const n=P.length-1;for(let i=6;i<n*.86;i+=kind==='band'?5:4){const t=i/n,h=w/2*(1-.6*t),[nx,ny]=norm(P,i),[x,y]=P[i],a=Math.atan2(-nx,ny)*180/Math.PI;
 o+=kind==='band'?`<path d="M${f(x+nx*h*.95)} ${f(y+ny*h*.95)}L${f(x-nx*h*.95)} ${f(y-ny*h*.95)}" stroke="${c}" stroke-width="3.4"/>`:kind==='diamond'?`<path d="M${f(-h*.75)} 0L0 ${f(-h*.5)}L${f(h*.75)} 0L0 ${f(h*.5)}Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" fill="${c}"/>`:`<circle cx="${f(x)}" cy="${f(y)}" r="${f(h*.42)}" fill="${c}"/>`}return o}
const ang=P=>Math.atan2(P[0][1]-P[4][1],P[0][0]-P[4][0])*180/Math.PI+90;
function ladder(l,rail,rung,edge){const[a,b]=[l.a,l.b],L=l.L,nx=-(b[1]-a[1])/L*(l.w/2-2),ny=(b[0]-a[0])/L*(l.w/2-2);const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;let o='';
 const ln=(s,c,w)=>`<path d="M${f(a[0]+s*nx)} ${f(a[1]+s*ny)}L${f(b[0]+s*nx)} ${f(b[1]+s*ny)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
 const k=Math.max(3,Math.round(L/12));for(let i=0;i<k;i++){const d=(i+.5)/k*L,x=a[0]+ux*d,y=a[1]+uy*d;o+=`<path d="M${f(x-nx)} ${f(y-ny)}L${f(x+nx)} ${f(y+ny)}" stroke="${edge}" stroke-width="5"/><path d="M${f(x-nx)} ${f(y-ny)}L${f(x+nx)} ${f(y+ny)}" stroke="${rung}" stroke-width="3"/>`}
 return o+ln(1,edge,5)+ln(-1,edge,5)+ln(1,rail,2.8)+ln(-1,rail,2.8)}

const BOARDS={
54:{id:'moksha',name:'Moksha Patam',note:'54 squares · Family',about:'The painted Indian board',view:[0,82,390,574],cols:6,rows:9,cw:59,ch:59,x0:18,y0:110,
 // Squares whose number steps to another corner: 1 top right, 2 bottom left.
 slots:{7:1,9:1,18:1,19:1,21:2,22:1,33:1,34:1,40:1,45:1},
 links:{
  4:{"to":15,"w":15,"p":[240.7,613.9,162,493.8]},
  16:{"to":28,"w":15,"p":[237.7,496.4,220.4,380.8]},
  20:{"to":44,"w":15,"p":[285,435.6,292.9,207.5]},
  23:{"to":2,"w":11,"p":[108,447.5,108.4,450.4,109.1,453.3,110,456.2,111.1,459.1,112.3,462,113.5,464.9,114.6,467.7,115.6,470.6,116.2,473.5,116.4,476.5,116.2,479.5,115.4,482.5,113.9,485.5,112.4,488.6,110.7,491.7,109.1,494.7,107.6,497.8,106.3,500.9,105.2,503.9,104.4,506.9,104,509.9,104,512.8,104.3,515.8,105.1,518.7,106.2,521.6,107.6,524.4,109.3,527.3,111.2,530.1,113.2,532.9,115.2,535.7,117.3,538.5,119.2,541.3,120.8,544.2,122.3,547,123.4,549.9,124.1,552.8,124.5,555.7,124.4,558.7,124,561.7,123.3,564.7,122.2,567.7,120.8,570.8,119.3,573.9,117.7,576.9,116.1,580,114.5,583.1,113.1,586.1,111.9,589.2,110.9,592.2,111,595.1,111.7,598.1,112.8,600.9,114.1,603.8,115.5,606.7,116.9,609.5,118.2,612.4,119.2,615.3,120,618.2,120.4,621.1]},
  26:{"to":35,"w":15,"p":[111.4,377.8,105.7,325.8]},
  30:{"to":8,"w":11,"p":[349.7,388.5,348.7,391.3,347.4,394,345.7,396.6,343.8,399.2,341.8,401.7,339.8,404.1,337.8,406.7,336,409.2,334.5,411.9,333.3,414.6,332.6,417.5,332.4,420.6,332.9,423.8,334,427.3,335.3,430.7,336.6,434.2,337.9,437.7,339,441.2,340,444.6,340.7,447.9,341.2,451.1,341.2,454.3,340.8,457.2,340,460.1,338.8,462.8,337.1,465.5,335.1,468,332.7,470.3,330.1,472.7,327.2,474.9,324.3,477.1,321.3,479.3,318.3,481.5,315.4,483.8,312.8,486.1,310.4,488.5,308.4,491,306.7,493.6,305.5,496.3,304.7,499.2,304.3,502.2,304.4,505.3,304.8,508.5,305.5,511.9,306.5,515.3,307.7,518.7,308.9,522.2,310.3,525.7,311.5,529.2,312.6,532.6,313.4,536,314,539.3,313.8,542.3,312.6,545,310.9,547.6,308.9,550.1,306.7,552.6,304.4,555,302.2,557.4,300.1,559.9,298.3,562.5,296.8,565.2,295.8,567.9]},
  33:{"to":46,"w":15,"p":[223.8,317.8,173.4,199.3]},
  36:{"to":24,"w":11,"p":[58.7,329.5,59.1,332.4,60.4,335.4,62.3,338.3,64.3,341.2,66.1,344.1,67.1,347.1,67.1,350,65.7,352.9,62.4,355.9,58.7,358.8,55.1,361.7,51.8,364.7,49.2,367.6,47.6,370.5,47,373.5,47.6,376.4,49.3,379.3,51.9,382.3,55.2,385.2,58.8,388.1,62.5,391,65.7,394,68.4,396.9,70,399.8,70.6,402.7,70.1,405.7,68.4,408.6,65.8,411.5,62.5,414.5,58.9,417.4,55.2,420.4,52,423.3,49.4,426.2,48.8,429.2,50.1,432.1,52.2,435,54.6,437.9,56.8,440.9,58.4,443.8,58.9,446.7]},
  47:{"to":22,"w":11,"p":[115.5,211.5,115.9,214.5,116.2,217.4,116.4,220.5,116.3,223.5,116.2,226.6,116,229.6,115.8,232.7,115.6,235.8,115.4,238.9,115.4,241.9,115.4,245,115.6,248,116.1,250.9,116.8,253.8,117.7,256.7,118.9,259.5,120.7,262.2,122.5,265,124.4,267.6,126.3,270.3,128.3,273,130.2,275.7,132,278.4,133.7,281.1,135.3,283.9,136.8,286.7,138,289.5,139.1,292.3,140,295.2,140.6,298.1,141.1,301.1,141.3,304.1,141.3,307.1,141.1,310.2,140.7,313.3,140.2,316.4,139.6,319.6,138.8,322.8,138,326,137.2,329.2,136.3,332.4,135.5,335.5,134.8,338.7,134.1,341.9,133.6,345,133.2,348.1,133,351.2,133,354.2,133.3,357.3,133.7,360.2,134.3,363.1,135.2,366,136.3,368.9,137.6,371.7,139,374.4,140.6,377.2,142.3,379.9,144.2,382.6,146.1,385.3,148,388,149.9,390.7,151.8,393.4,153.7,396.1,155.4,398.8,157,401.5,158.4,404.3,159.5,407.2,159.9,410.1,160.1,413.1,160.1,416.2,159.9,419.3,159.6,422.4,159.2,425.5,158.8,428.6,158.5,431.7,158.2,434.8,158.1,437.8,158.2,440.9,158.4,443.9,158.8,446.8]},
  51:{"to":45,"w":11,"p":[179.2,152.5,180.7,155.2,181.2,158.7,180.9,162.9,180.1,167.5,179.2,172.1,180.7,174.8,182.8,176.9,185.5,178.4,188.8,179.4,192.7,180,196.9,180.3,201.3,180.3,205.8,180.3,210.2,180.4,214.4,180.6,218.2,181.2,221.6,182.3,224.3,183.8,226.4,185.9,227.9,188.5,228.4,192,227.1,197.1,226.3,201.7,226.5,205.4,227.8,208.2]}
 }},
28:{id:'lotus',name:'Lotus Pond',note:'28 pads · Quick',about:'Big numbers for kids',view:[0,80,390,566],cols:4,rows:7,cw:84,ch:76,x0:-.5,y0:104,slots:{},
 links:{
  2:{"to":7,"w":16,"p":[137.9,575,175.7,545]},
  11:{"to":19,"w":16,"p":[214.7,423,209.5,317]},
  13:{"to":21,"w":16,"p":[346.6,347,348.8,241]},
  20:{"to":12,"w":13,"p":[297.2,318,297.4,321,297.9,324,298.7,326.9,299.8,329.9,301.1,332.9,302.5,335.9,303.9,338.9,304.4,341.8,304.5,344.8,304.3,347.8,304,350.8,303.4,353.7,302.6,356.7,301.6,359.7,300.5,362.6,299.3,365.6,298,368.5,296.7,371.5,295.4,374.5,294.1,377.4,292.9,380.4,291.8,383.3,290.8,386.3,290.1,389.3,289.5,392.2,289.1,395.2,289,398.2,289.1,401.2,289.4,404.1,289.9,407.1,291.6,410.1,293.1,413.1,294.4,416.1,295.4,419,296,422,296.2,425]},
  24:{"to":10,"w":13,"p":[83.5,242,84.5,244.8,85.8,247.5,87.3,250.1,89,252.7,90.8,255.2,92.7,257.7,94.5,260.2,96.2,262.8,97.7,265.4,98.9,268.1,99.8,270.9,100.4,273.9,100.6,276.9,100.1,280.2,99.4,283.6,98.7,286.9,98,290.3,97.3,293.6,96.7,296.9,96.3,300.2,96.1,303.4,96.1,306.5,96.4,309.5,97.1,312.4,98.1,315.2,99.3,317.9,100.9,320.5,102.8,323,104.9,325.4,107.2,327.8,109.7,330.1,112.2,332.4,114.8,334.6,117.4,336.9,119.8,339.2,122.2,341.6,124.3,344,126.1,346.5,127.7,349.1,129,351.8,130,354.6,130.6,357.5,131,360.5,131,363.6,130.8,366.8,130.4,370.1,129.8,373.4,129.1,376.7,128.4,380.1,127.7,383.4,127,386.8,126.5,390.1,126.2,393.3,126.1,396.4,126.9,399.3,128.2,402,129.8,404.6,131.7,407.1,133.7,409.5,135.7,412,137.7,414.5,139.5,417,141.1,419.6,142.5,422.2,143.6,425]},
  26:{"to":18,"w":13,"p":[129.8,166,129.5,169,128.8,171.9,127.7,174.9,126.2,177.9,124.4,180.8,122.5,183.8,120.6,186.7,119.9,189.7,119.7,192.7,119.8,195.6,120.2,198.6,120.9,201.6,121.9,204.6,123.1,207.5,124.4,210.5,126,213.5,127.6,216.5,129.3,219.5,130.9,222.5,132.6,225.5,134.1,228.5,135.5,231.5,136.7,234.4,137.6,237.4,138.3,240.4,138.7,243.4,138.8,246.3,138.7,249.3,138.2,252.3,137.4,255.3,135.2,258.2,133.1,261.2,131.3,264.1,129.9,267.1,129.1,270,128.7,273]}
 }}
};
for(const b of Object.values(BOARDS))for(const l of Object.values(b.links)){const p=[];for(let i=0;i<l.p.length;i+=2)p.push([l.p[i],l.p[i+1]]);
 // A ladder is stored by its two ends; fill in points so that decorations keep clear of it too.
 l.pts=p.length>2?p:Array.from({length:41},(_,i)=>[f(p[0][0]+(p[1][0]-p[0][0])*i/40),f(p[0][1]+(p[1][1]-p[0][1])*i/40)]);}
const kid=b=>b.id==='lotus';
function cell(b,n){const r=Math.floor((n-1)/b.cols),c=(n-1)%b.cols,cc=r%2?b.cols-1-c:c;return {n,x:b.x0+(cc+.5)*b.cw+(kid(b)?(r%2?45:12):0),y:b.y0+(b.rows-1-r+.5)*b.ch,r,cc};}
const cellsOf=b=>Array.from({length:b.cols*b.rows},(_,i)=>cell(b,i+1));
// Where a number is written: [x, baseline, anchor].
function numberAt(b,n){const c=cell(b,n);if(kid(b))return [c.x,c.y+(n===28?13:10),'middle'];const s=b.slots[n]||0,x=c.x-b.cw/2,y=c.y-b.ch/2;return [s%2?x+b.cw-4:x+4,s>1?y+b.ch-4.5:y+14.5,s%2?'end':'start'];}
function nameAt(b,from){const c=cell(b,from),snake=b.links[from].to<from;return [c.x-b.cw/2+4,c.y-b.ch/2+(snake?26.5:54.5)];}
// Where a piece rests. Two players get large pieces; three to six share smaller places. None covers the number.
function spot(b,seat,n,count){const c=cell(b,n);
 if(kid(b)){if(count<=2)return {x:c.x+(seat?20:-20),y:c.y-22,r:13};const [x,y]=[[-24,-21],[0,-26],[24,-21],[-28,3],[28,3],[0,26]][seat];return {x:c.x+x,y:c.y+y,r:10};}
 const up=(b.slots[n]||0)>1;
 if(count<=2)return {x:c.x+(seat?13.5:-13.5),y:c.y+(up?-12:12),r:12.5};
 return {x:c.x+(seat%3-1)*18.5,y:c.y+(up?-19:1)+Math.floor(seat/3)*18.5,r:8.8};}
const linksOf=b=>Object.entries(b.links).map(([from,l])=>({from:+from,to:l.to,w:l.w,pts:l.pts,snake:l.to<+from,a:l.pts[0],b:l.pts.at(-1),L:Math.hypot(l.pts.at(-1)[0]-l.pts[0][0],l.pts.at(-1)[1]-l.pts[0][1])}));
const snakeCol=[['#334391','#1d2551','#efc664','diamond'],['#a83451','#59182b','#fad799','dot'],['#673785','#36184a','#f6b55d','band'],['#276961','#09372f','#f4d681','diamond'],['#bd5132','#652515','#fbe3ac','dot']];
function indianBoard(b,name){const{cw,ch,x0,y0}=b,cells=cellsOf(b),links=linksOf(b),W6=cw*6,H=ch*9;let o='';
 o+=`<rect x="${x0-14}" y="${y0-14}" width="${W6+28}" height="${H+28}" rx="12" fill="#edb353"/><rect x="${x0-11}" y="${y0-11}" width="${W6+22}" height="${H+22}" rx="9" fill="#571b28"/>`;
 for(let i=0;i<=40;i++){const y=y0+4+i*(H-8)/40;for(const x of[x0-6.5,x0+W6+6.5])o+=`<path d="M${f(x)} ${f(y-4)}L${f(x+3)} ${f(y)}L${f(x)} ${f(y+4)}L${f(x-3)} ${f(y)}Z" fill="${i%2?'#edb353':'#dc6e4e'}"/>`}
 for(let i=0;i<=26;i++){const x=x0+4+i*(W6-8)/26,y=y0+H+6;o+=`<path d="M${f(x-4)} ${y}L${f(x)} ${y+3}L${f(x+4)} ${y}L${f(x)} ${y-3}Z" fill="${i%2?'#edb353':'#dc6e4e'}"/>`}
 const near=(c)=>Math.min(...links.flatMap(l=>l.pts.map(p=>Math.hypot(p[0]-c.x,p[1]-c.y-6))));const base=['#fff0cd','#f1debb'];let k=0;
 for(const c of cells){const l=links.find(l=>l.from===c.n);const fill=c.n===54?'#7b373e':l?(l.snake?'#e8bfb2':'#c4d9b8'):base[(c.cc+c.r)%2];
  o+=`<rect class="mp-cell mb-cell" data-n="${c.n}" x="${f(c.x-cw/2+1)}" y="${f(c.y-ch/2+1)}" width="${cw-2}" height="${ch-2}" rx="4" fill="${fill}"/>`;
  if(c.n===54){o+=`<circle cx="${c.x}" cy="${c.y+1}" r="20" fill="#f9d481" opacity=".25"/>`+lotus(c.x+2,c.y+14,.78,'#f7c55f','#eb9f4a','#fdf3cc')+`<text x="${c.x}" y="${c.y+26}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fbe7b2">Moksha</text>`}
  else if(!l&&!b.slots[c.n]&&near(c)>27){k++;const m=k%3;o+=m===0?lotus(c.x+3,c.y+17,.62,'#ddab93','#e5bfa6','#eeccb4',.75):m===1?`<g transform="translate(${c.x+3} ${c.y+6})" opacity=".7"><path d="M-3 13C-15 8 -14 -8 -2 -10C5 -11 9 -6 6 -2C4 1 0 0 1 -3C-6 -1 -5 8 2 9C12 9 13 -3 8 -12C18 -2 14 16 -3 13Z" fill="#e1a460"/></g>`:`<g transform="translate(${c.x+3} ${c.y+6})" opacity=".7">${[0,45,90,135,180,225,270,315].map(a=>`<path d="M0 -4C-5 -9 -3 -14 0 -16C3 -14 5 -9 0 -4Z" transform="rotate(${a})" fill="#dc8f74"/>`).join('')}<circle r="3.4" fill="#e1a460"/></g>`}}
 for(const l of links.filter(l=>!l.snake))o+=ladder(l,'#3a8c7a','#f9d481','#1a4840');
 let si=0;for(const l of links.filter(l=>l.snake)){const[c,d,m,kd]=snakeCol[si++%5];const P=l.pts;o+=body(P,l.w,d,.6)+body(P,l.w-2.6,c)+marks(P,l.w-2,m,kd);
  o+=`<g transform="translate(${P[0].join(' ')}) rotate(${f(ang(P))})"><path d="M0 -10C7 -10 10.5 -4 10 1C9 7 5 10 3 13L-3 13C-5 10 -9 7 -10 1C-10.500 -4 -7 -10 0 -10Z" fill="${d}"/><path d="M0 -8.200C5.500 -8.200 8.500 -3 8 1C7.400 5 4 8 2 11L-2 11C-4 8 -7.400 5 -8 1C-8.500 -3 -5.500 -8.200 0 -8.200Z" fill="${c}"/><path d="M-2.300 1C-2.300 5.500 2.300 5.500 2.300 1" fill="none" stroke="${m}" stroke-width="1.700" stroke-linecap="round"/><circle cx="-3.400" cy="-3.400" r="2.400" fill="#ffffff"/><circle cx="3.400" cy="-3.400" r="2.400" fill="#ffffff"/><circle cx="-3.200" cy="-3.900" r="1.200" fill="#1a0a10"/><circle cx="3.200" cy="-3.900" r="1.200" fill="#1a0a10"/></g>`}
 for(const c of cells){const s=numberAt(b,c.n);o+=`<text x="${f(s[0])}" y="${f(s[1])}" text-anchor="${s[2]}" font-size="13.500" font-weight="700" fill="${c.n===54?'#fbe7b2':'#571b28'}" class="mb-number">${c.n}</text>`}
 for(const l of links){const p=nameAt(b,l.from),t=name(l.from);o+=`<text class="mb-name" x="${f(p[0])}" y="${f(p[1])}" font-size="12.5" font-weight="800" fill="${l.snake?'#741f28':'#1a4840'}">${t}</text>`}
 return o}
function garland(y,x0,x1,n){let o='';for(let i=0;i<n;i++){const t=i/(n-1),x=x0+(x1-x0)*t,yy=y+Math.abs(Math.sin(t*Math.PI*3))*9;o+=`<circle cx="${f(x)}" cy="${f(yy)}" r="8.500" fill="${i%2?'#f5af4d':'#f28442'}"/><circle cx="${f(x)}" cy="${f(yy)}" r="3.800" fill="${i%2?'#f39245':'#f6b55d'}"/>`}return o}
const kCol=[['#8650bb','#492773','#f9d46c','band'],['#e36074','#86273c','#fae19a','dot'],['#f39246','#944621','#fcf0bd','band']];
const wave=(x,y,c)=>`<path d="M${x} ${y}q8 -6 16 0t16 0" fill="none" stroke="${c}" stroke-width="2.200" stroke-linecap="round"/>`;
function pond(b){const cells=cellsOf(b),links=linksOf(b);let o='<rect y="80" width="390" height="566" fill="#528e90"/>';const dist=(x,y)=>Math.min(...links.flatMap(l=>l.pts.map(p=>Math.hypot(p[0]-x,p[1]-y)-9)),...cells.map(c=>(Math.hypot((x-c.x)/26,(y-c.y)/20)-1)*20));
 for(let y=112;y<640;y+=38)for(let x=(y%76<38?2:42);x<390;x+=80)o+=wave(x,y,'#6daca6');
 for(let i=0;i<28-1;i++){const a=cells[i],b=cells[i+1],L=Math.hypot(b.x-a.x,b.y-a.y),e=a.r===b.r?28:24;for(let d=e;d<=L-e+.1;d+=Math.max(7,(L-2*e)/Math.max(1,Math.round((L-2*e)/9))))o+=`<circle cx="${f(a.x+(b.x-a.x)*d/L)}" cy="${f(a.y+(b.y-a.y)*d/L)}" r="2.600" fill="#fce9b3"/>`}
 for(const c of cells){const l=links.find(l=>l.from===c.n),[g,dk,hi]=c.n===28?['#edb353','#a9712e','#f9d481']:l?(l.snake?['#ed96af','#a94664','#f8b7c9']:['#f8cb61','#b17c33','#fae192']):[['#67a676','#3b664d','#84bf8f'],['#75b06d','#446e48','#96c888']][(c.cc+c.r)%2];
  o+=`<g transform="translate(${f(c.x)} ${f(c.y)})"><ellipse cy="4" rx="26" ry="20" fill="${dk}"/><ellipse class="mp-cell mb-cell" data-n="${c.n}" rx="26" ry="19" fill="${g}"/><ellipse cy="-1" rx="20.500" ry="14" fill="${hi}" opacity=".55"/></g>`}
 const L28=cells[27];o+=lotus(L28.x,L28.y-9,.95,'#f489ac','#dc5c87','#ffe3ec');
 // small decorations only where there is room
 const put=[];for(let y=120;y<632;y+=6)for(let x=14;x<378;x+=6){const d=dist(x,y);if(d>13&&put.every(p=>Math.hypot(p[0]-x,p[1]-y)>84))put.push([x,y,d])}
 put.forEach(([x,y],i)=>{o+=i%2?`<g transform="translate(${x} ${y+7}) scale(.42)">${petals('#f6a3bc','#e47196','#ffffff')}</g>`:`<g transform="translate(${x} ${y})${i%4?' scale(-1 1)':''}"><path d="M-9 0C-4 -6 4 -6 7 0C4 6 -4 6 -9 0ZM5 0L12 -5L11 5Z" fill="#f5a45d"/><circle cx="-4.500" cy="-1" r="1.300" fill="#471623"/></g>`});
 for(const l of links.filter(l=>!l.snake))o+=ladder(l,'#fdf1ca','#f39246','#743f1d');
 let si=0;for(const l of links.filter(l=>l.snake)){const[c,d,m,kd]=kCol[si++];const P=l.pts;o+=body(P,l.w,d,.6)+body(P,l.w-2.6,c)+marks(P,l.w-3,m,kd);
  o+=`<g transform="translate(${P[0].join(' ')})"><circle r="10.800" fill="${d}"/><circle r="9.300" fill="${c}"/><circle cx="-3.800" cy="-2.500" r="3.500" fill="#ffffff"/><circle cx="3.800" cy="-2.500" r="3.500" fill="#ffffff"/><circle cx="-3.300" cy="-2" r="1.800" fill="#23122c"/><circle cx="3.300" cy="-2" r="1.800" fill="#23122c"/><path d="M-3.500 3.600C-2 6.300 2 6.300 3.500 3.600" fill="none" stroke="#ffffff" stroke-width="1.600" stroke-linecap="round"/></g>`}
 for(const c of cells){if(c.n===28)o+=`<text x="${f(c.x)}" y="${f(c.y+13)}" text-anchor="middle" font-size="20" font-weight="800" fill="#471623" class="mb-number">28</text>`;else{const l=links.find(l=>l.from===c.n);o+=`<text x="${f(c.x)}" y="${f(c.y+10)}" text-anchor="middle" font-size="22" font-weight="800" fill="${l?'#471623':'#0b3326'}" class="mb-number">${c.n}</text>`}}
 return o}

// Draws a board into an <svg>. Only fixed art and our own list of names reach the markup, never player text.
function draw(svg,size,links=[]){const b=BOARDS[size],names=new Map(links.map(l=>[l.from,l.name]));svg.setAttribute('viewBox',b.view.join(' '));
 svg.innerHTML=kid(b)?pond(b):'<rect y="82" width="390" height="574" fill="#7b373e"/>'+indianBoard(b,n=>String(names.get(n)||'').replace(/[^\p{L} ]/gu,''))+garland(90,8,382,24);
 // A device font can be wider than ours: squeeze a name rather than let it leave its square.
 for(const t of svg.querySelectorAll('.mb-name'))if(t.getComputedTextLength?.()>51){t.setAttribute('textLength','51');t.setAttribute('lengthAdjust','spacingAndGlyphs');}
 return new Map([...svg.querySelectorAll('.mb-cell')].map(e=>[Number(e.dataset.n),e]));}
const pathOf=(size,from)=>{const l=BOARDS[size].links[from];return l&&'M'+l.pts.map(p=>p.join(' ')).join('L');};
const api={BOARDS,has:size=>Object.hasOwn(BOARDS,size),cell,cellsOf,linksOf,numberAt,nameAt,spot,draw,pathOf};
if(typeof module==='object'&&module.exports)module.exports=api;else window.SanatanMokshaBoards=api;
})();
