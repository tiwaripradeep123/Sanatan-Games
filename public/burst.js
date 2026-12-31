'use strict';
// A right answer gets a short party-popper burst that stays inside the question card.
window.SanatanBurst=card=>{
 if(document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 document.querySelector('.bg-burst')?.remove();const canvas=document.createElement('canvas'),c=canvas.getContext('2d');if(!c)return;
 const w=canvas.width=card.clientWidth,h=canvas.height=card.clientHeight,speed=Math.sqrt(1520*h),colors=['#f5a623','#e8672a','#d6336c','#0b8f7a','#ffd27a','#3b6fd4'];
 canvas.className='bg-burst';canvas.setAttribute('aria-hidden','true');card.append(canvas);
 const bits=Array.from({length:110},(_,i)=>{const side=i%2?1:-1,a=.1+Math.random()*.8,v=speed*(.55+Math.random()*.5);return {x:side>0?0:w,y:h,vx:side*Math.sin(a)*v*.7,vy:-Math.cos(a)*v,turn:Math.random()*6,spin:Math.random()*12-6,color:colors[i%6],dot:i%4===0};}),start=performance.now();let last=start;
 requestAnimationFrame(function draw(now){const dt=Math.min(.05,Math.max(0,now-last)/1000),age=(now-start)/1000;last=now;if(age>2.6||!canvas.isConnected){canvas.remove();return;}c.clearRect(0,0,w,h);c.globalAlpha=Math.max(0,Math.min(1,2.6-age));
  for(const b of bits){b.vy=Math.min(260,b.vy+760*dt);b.vx*=1-.9*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.turn+=b.spin*dt;c.save();c.translate(b.x,b.y);c.rotate(b.turn);c.fillStyle=b.color;if(b.dot){c.beginPath();c.arc(0,0,5,0,7);c.fill();}else c.fillRect(-6,-3.5,12,7);c.restore();}
  requestAnimationFrame(draw);});
};
