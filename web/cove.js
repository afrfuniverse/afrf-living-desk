'use strict';
// Coordinates are in the original 1672 × 941 painting. Only the light and
// particles move. Pausing and battery throttling are shared with other scenes.
window.scenes.cove=function(root,api){
 const {sin,cos,PI,abs,random}=Math, tau=2*PI;
 const img=new Image(),wash=document.createElement('div'),fx=document.createElement('canvas');
 for(const el of [img,wash,fx])el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 img.alt='';img.src=api.asset('cove.png');
 fx.width=1254;fx.height=706;
 const c=fx.getContext('2d');c.scale(.75,.75);root.append(img,wash,fx);
 const palettes={
  dawn:['brightness(1.13) saturate(.87)','linear-gradient(167deg,#d7829830,#ffbf8033 52%,#48337018)',.67],
  day:['brightness(1.32) saturate(.9)','linear-gradient(172deg,#4694da63,#9edfff42 50%,#44badd16)',.34],
  dusk:['none','linear-gradient(170deg,transparent 30%,#fd925408 62%,transparent)',.91],
  night:['brightness(.72) saturate(1.12)','linear-gradient(165deg,#010e462b,#070c2d22 66%,#02163439)',1]
 };
 let state,lastFrame=-1,intensity=1,now=0;
 const drops=[],stars=Array.from({length:78},()=>[random()*1520,random()*330,random()*tau,random()*1.1+.4]);
 const streaks=Array.from({length:290},(_,i)=>{
  const gold=i%4===0,depth=random(),y=676+depth*266;
  const x=(gold?1267:780)+(random()+random()-1)*(gold?55+depth*74:440);
  return [x,y,1+random()*15+depth*7,random()*tau,random()*1.9+1,gold?'#ffbf57':i%3?'#6afef2':'#c3c0ff']
 });
 const bugs=Array.from({length:31},()=>[955+random()*680,random(),random()*tau]);
 function glow(x,y,r,col,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }
 function beam(t){
  const a=t*.53-.72,dir=-cos(a),near=sin(a),span=1380*dir;
  c.save();c.translate(1270,232);
  if(abs(dir)>.08){
   const tilt=near*162-24,h=9+abs(dir)*104;
   c.transform(span,tilt,0,h,0,0);
   const v=c.createLinearGradient(0,0,1,0);
   v.addColorStop(0,'#fff3b1');v.addColorStop(.24,'#ffecb6ab');v.addColorStop(1,'#ffe7a100');
   c.fillStyle=v;c.globalAlpha=(.026+near*.009)*intensity*Math.min(1,abs(dir)*4);
   for(let j=1;j<=14;j++){
    const w=j/14;c.beginPath();c.moveTo(0,-.045);c.lineTo(1,-w);c.lineTo(1,w);c.lineTo(0,.045);c.closePath();c.fill();
   }
  }
  c.restore();
  const flash=Math.pow(Math.max(0,near),20);
  glow(1270,232,96+flash*92,'#ffad38',(.53+flash*.28)*intensity);
  glow(1270,232,28+flash*24,'#fff3be',.87*intensity);
  if(flash>.03){
   c.save();c.translate(1270,232);c.scale(1,.03);
   glow(0,0,245,'#fff7dd',flash*.53*intensity);c.restore();
  }
 }
 function frame(t){
  if(t-lastFrame<1/26)return;
  lastFrame=t;now=t;c.clearRect(0,0,1672,942);c.globalCompositeOperation='lighter';
  // Irregular shafts follow the arc over the horizon, never the land.
  for(let i=0;i<54;i++){
   const k=i/54, x=554+k*658+sin(t*.23+i*.18)*19,y=354-314*k-46*sin(k*7.3+t*.22);
   const s=c.createLinearGradient(x,y,x+56,y-174);s.addColorStop(0,'#59fddd00');s.addColorStop(.24,'#55fcda');s.addColorStop(1,'#599aff00');
   c.globalAlpha=intensity*(.035+.026*sin(t*.71-i*.33));
   c.fillStyle=s;c.beginPath();c.moveTo(x-14,y);c.quadraticCurveTo(x+2,y-100,x+78,y-182);c.lineTo(x+121,y-182);
   c.quadraticCurveTo(x+38,y-100,x+14,y);c.fill();
  }
  c.fillStyle='#ddfbff';
  for(const [x,y,p,r] of stars){if(y>292&&x>1175)continue;c.globalAlpha=(.31+.3*sin(t*.96+p))*intensity;c.fillRect(x,y,r,r)}
  if(state.beacon)beam(t);
  if(state.waves){
   for(const [x,y,w,p,f,col] of streaks){
    const q=.5+.5*cos(p+t*f);c.globalAlpha=q*q*.42;c.fillStyle=col;
    c.fillRect(x+6*sin(f*t*.51+p),y+1.6*sin(t+p),w*(.26+q),.7+q*.85);
   }
  }
  for(let i=drops.length-1;i>=0;i--){
   const [x,y,born]=drops[i],age=t-born;
   if(age>2.65){drops.splice(i,1);continue}
   c.save();c.beginPath();c.rect(0,x<730?630:674,1672,312);c.clip();c.lineWidth=1.6;
   for(let j=0;j<4;j++){
    const dt=age-j*.17;if(dt<=0)continue;
    const r=(28+70*(y-628)/313)*Math.sqrt(dt*1.65);
    c.globalAlpha=.72*Math.pow(1-dt/2.7,2);c.strokeStyle=j%2?'#92dbff':'#d7fcec';
    c.beginPath();c.ellipse(x,y+dt*2,r,r*.18,0,0,tau);c.stroke()
   }
   c.restore()
  }
  if(state.fireflies)for(const [x,k,p] of bugs){
   const px=x+12*sin(t*.77+p),py=624-Math.min(250,.5*(x-880))*k+18*cos(t*.54+p);
   const l=intensity*Math.pow(.5+.5*sin(p*2+t*1.71),2);
   if(l<.05)continue;glow(px,py,11,'#ffb646',.56*l);c.globalAlpha=l;c.fillStyle='#fffda8';c.beginPath();c.arc(px,py,1.8,0,tau);c.fill();
  }
  c.globalAlpha=1;
 }
 function point(x,y,click){
  const tower=x>=1227&&x<=1310&&y>=176&&y<=437;
  const sea=y>(x<730?630:x<1110?657:675);
  if(click&&tower)api.patch({beacon:!state.beacon});
  if(click&&sea){if(drops.length>=7)drops.shift();drops.push([x,y,now])}
  return tower||sea;
 }
 function update(s){
  state=s;const [filter,tint,k]=palettes[s.period];intensity=k;img.style.filter=filter;wash.style.background=tint;lastFrame=-1;frame(now)
 }
 return {point,frame,update,pause(){},destroy(){drops.length=0;root.replaceChildren()}};
};
