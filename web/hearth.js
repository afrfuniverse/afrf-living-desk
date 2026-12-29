'use strict';
// Winter Hearth. Snow is clipped to the individual windowpanes; the shaped
// flame plume and sparks rise behind the foreground logs.
window.scenes.hearth=function(root,api){
 const {random,sin,cos,PI}=Math,tau=PI*2;
 const img=new Image(),wash=document.createElement('div'),fx=document.createElement('canvas');
 for(const el of [img,wash,fx])el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 img.src=api.asset('hearth.png');img.alt='';fx.width=1254;fx.height=706;
 const c=fx.getContext('2d');c.scale(.75,.75);root.append(img,wash,fx);
 const glass=new Path2D();
 for(const [x,w] of [[275,114],[409,129],[557,147]]){
  for(const [y,h] of [[0,54],[84,118],[235,141],[400,77]]){
   if(x<300&&y>380)continue;
   glass.rect(x,y,w,h);
  }
 }
 const firebox=new Path2D('M957 308 Q1160 157 1370 278 L1360 447 L1302 412 L1200 402 L1194 443 L1159 451 L1142 403 L976 453 Z');
 const flakes=Array.from({length:234},()=>[random()*550,random()*530,.28+random()*.94,random()*tau]);
 const sparks=Array.from({length:29},()=>[random(),random()*tau,.23+random()*.51]);
 const flames=[[1022,434,25,48],[1063,422,34,81],[1103,415,26,70],[1147,426,32,104],[1176,450,28,95],[1192,427,28,83],[1228,407,29,100],[1256,411,28,59],[1285,417,20,47]];
 const tones={
  dawn:['brightness(1.05) saturate(.95)','linear-gradient(124deg,#ffb97420 5%,transparent 57%)'],
  day:['brightness(1.18) saturate(.85)','linear-gradient(124deg,#87c6ff40,transparent 58%)'],
  dusk:['none','linear-gradient(150deg,#35102b08,transparent)'],
  night:['brightness(.81) saturate(1.09)','linear-gradient(113deg,#000e2c47,transparent 59%)']
 };
 let state,now=0,lastPaint=-1,track=null,mode=false;
 function quiet(){
  if(!track)return;
  track.clip.pause();track.node.disconnect();track.clip.removeAttribute('src');track.clip.load();track=null;
 }
 function playback(){
  const wanted=!!(state?.crackle&&state.sound&&state.volume&&!mode&&!backgroundAudio);
  if(!wanted){if(track&&!track.clip.paused)track.clip.pause();return}
  if(!track){
   const a=api.audio();if(!a)return;
   const clip=new Audio(api.asset('hearth.wav'));clip.loop=true;
   const node=a.createMediaElementSource(clip);node.connect(a.destination);track={clip,node};
  }
  if(track.clip.paused){
   const current=track;current.clip.play().catch(e=>{
    if(current===track&&e.name!=='AbortError'&&!wall)
     notify(tr('پخش صدای شومینه ممکن نشد.','Could not play the fireplace sound.'));
   });
  }
 }
 function glow(x,y,r,col,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 // The fire is a small, independent animated light layer. Heat rises at
 // several speeds, curling together the hot spots between the burning logs.
 const fireLayer=document.createElement('canvas'),fw=fireLayer.width=184,fh=fireLayer.height=98;
 const fc=fireLayer.getContext('2d'),pixels=fc.createImageData(fw,fh);
 const grain=Float32Array.from({length:128*128},()=>random()-.5);
 function noise(x,y){
  const u=Math.floor(x),v=Math.floor(y),a=u&127,b=(u+1)&127,l=(v&127)*128,r=((v+1)&127)*128;
  x-=u;y-=v;x*=x*(3-2*x);y*=y*(3-2*y);
  return (grain[l+a]*(1-x)+grain[l+b]*x)*(1-y)+(grain[r+a]*(1-x)+grain[r+b]*x)*y;
 }
 const sources=Float32Array.from({length:fw},(_,i)=>{
  let hot=0;
  for(const [x,,w,h] of flames)hot=Math.max(hot,h*.0076*Math.exp(-(((i*2+974-x)/(w*.76))**2)));
  return hot;
 });
 function drawFire(t){
  const rgba=pixels.data;
  for(let y=0;y<fh;y++){
   const z=1-y/fh;
   for(let x=0;x<fw;x++){
    const k=4*(y*fw+x);
    const dx=x+(5+z*28)*noise(x*.037,y*.037+t*3.1)+z*5*sin(.12*y+2.6*t);
    const fuel=sources[Math.max(0,Math.min(fw-1,Math.round(dx)))];
    const curl=noise(dx*.101,y*.042+t*4.6)+.45*noise(dx*.22,y*.104+t*8.6)+.17*noise(x*.49,y*.21+t*12);
    const heat=(fuel+.36*curl)*(1-z*.36)-z+.07;
    if(heat<=0||fuel<.02){rgba[k+3]=0;continue}
    rgba[k]=255;rgba[k+1]=38+heat*410;rgba[k+2]=Math.max(0,heat-.2)*215;
    rgba[k+3]=Math.min(1,fuel*4)*Math.min(184,heat*960);
   }
  }
  fc.putImageData(pixels,0,0);c.globalAlpha=.88;c.drawImage(fireLayer,974,258,fw*2,fh*2);
 }
 function frame(t){
  if(t-lastPaint<1/26)return;
  now=t;lastPaint=t;c.clearRect(0,0,1672,942);c.globalCompositeOperation='lighter';
  if(state.snowfall){
   c.save();c.clip(glass);c.fillStyle='#cef0ff';c.strokeStyle='#e7f5ff';
   for(const [x,y,z,p] of flakes){
    const u=251+((x+t*(14-4*z)+12*sin(t*.71+p)+550)%550);
    const v=(y+t*(13+44*z))%530-14;
    c.globalAlpha=(.28+.28*z)*(.83+.17*sin(t*1.6+p));
    c.beginPath();c.ellipse(u,v,z*1.8,z*2.35,-.3,0,tau);c.fill();
   }
   c.restore()
  }
  const fire=.79+.08*sin(t*7.1)+.06*sin(t*3.4)+.04*sin(t*17)+.02*sin(t*23.7);
  glow(1165,427,308,'#ff570b',fire*.26);
  glow(1054,544,340,'#ff8e25',.04+.06*fire);
  c.save();c.clip(firebox);
  for(let i=0;i<flames.length;i++){
   const [x,y,w]=flames[i];
   glow(x,y-8,w*2.15,'#fe4e04',.19+sin(i+5.23*t)*.09);
  }
  drawFire(t);
  if(state.embers){
   for(const [f,p,s] of sparks){
    const d=(f+t*s)%1;
    const px=1162+109*cos(p)+d*26*sin(t*1.8+p)+6*sin(d*16+p),py=446-d*(114+73*f);
    const a=sin(PI*d)**2*(.68+.26*cos(d*19+p));
    if(a<.055)continue;
    glow(px,py,6,'#ff6303',a*.7);c.globalAlpha=a;c.fillStyle='#ffcb53';c.fillRect(px,py,1.4,1.4+s*4)
   }
  }
  c.restore();
  for(const [x,y] of [[844,64],[885,25],[1466,9]])glow(x+sin(x+t*6),y,26+4*sin(x+t*4),'#ffb247',.42+.1*cos(t*8+x));
  c.globalAlpha=1;
 }
 function point(x,y,click){
  const windowpane=x>268&&x<708&&y<482&&(x>397||y<384);
  const fire=x>932&&x<1405&&y>256&&y<480;
  if(windowpane&&click)api.patch({snowfall:!state.snowfall});
  if(fire&&click)api.patch({embers:!state.embers});
  return windowpane||fire
 }
 function update(s){
  state=s;const [filter,tint]=tones[s.period];img.style.filter=filter;wash.style.background=tint;
  playback();lastPaint=-1;frame(now)
 }
 return {point,frame,update,pause(f){mode=f;playback()},audioFocus:playback,
  get playing(){return !!track&&!track.clip.paused&&track.clip.currentTime>0},
  destroy(){quiet();root.replaceChildren()}};
};
