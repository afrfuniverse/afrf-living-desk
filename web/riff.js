// RiFF Orbit. The window and the face share the source plate's 1672 by 941 coordinates.
(() => {
 'use strict';
 const W=1672, H=941, cx=1259, cy=358, tilt=-.105;
 const {PI,sin,cos,random,exp}=Math, tau=2*PI;
 const signals={cyan:['#90ffff','#00d7fa'],lime:['#edffad','#aeed28'],rose:['#ffe0d0','#ff708a']};
 const skies={
   dawn:['brightness(1.02) saturate(.95)','linear-gradient(154deg,#722c6b3d,#ffac7b21 48%,#75438106)','rgba(255,199,139,.37)',.8],
   day:['brightness(1.15) saturate(.9)','linear-gradient(166deg,#539dec52,#40bcff13 52%,transparent)','#ceffff79',.48],
   dusk:['saturate(1.06)','linear-gradient(140deg,#7226a12b,#fc66480e 51%,transparent)','#fc954053',1],
   night:['brightness(.61) saturate(1.18)','linear-gradient(163deg,#020b3280,#0915473d 56%,#0513291f)','#698bff20',1.25]
 };

 function disc(c,x,y,r,color) {
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function glow(c,x,y,r,color) {
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color);g.addColorStop(1,'transparent');
   disc(c,x,y,r,g);
 }
 function face(c,{signal,riffClock},t,x,y,blink,smile,speech=null){
   const [bright,hue]=signals[signal];
   c.save();c.translate(cx,cy);c.rotate(tilt);
   c.globalCompositeOperation='lighter';
   c.globalAlpha=.16;glow(c,0,0,139,hue);
   c.globalAlpha=1;
   c.shadowColor=hue;
   if(riffClock&&speech===null){
     const now=new Date();
     const digits=n=>String(n).padStart(2,'0');
     c.textAlign='center';c.textBaseline='middle';
     c.font='bold 77px "Segoe UI",sans-serif';
     c.fillStyle=bright;c.shadowBlur=15;
     c.fillText(digits(now.getHours()),-65,-3);
     c.fillText(digits(now.getMinutes()),65,-3);
     c.globalAlpha=.63+.37*cos(t*PI);
     for(const i of [-1,1])disc(c,0,i*16,5.2,hue);
     c.globalAlpha=1;c.shadowBlur=0;
     for(let i=0;i<60;i++){
       c.fillStyle=i<=now.getSeconds()?hue:'#5a97b64d';
       c.fillRect(-116+i*3.9,51,2.4,i%5?4:8);
     }
   }else{
     c.translate(x,y);
     c.lineCap='round';
     for(const d of [-1,1]){
       const u=d*71;
       c.shadowBlur=0;c.globalAlpha=.32;
       glow(c,u,-13,82,hue);
       c.globalAlpha=1;
       const h=7+67*blink;
       const grad=c.createLinearGradient(0,-50,0,24);
       grad.addColorStop(0,bright);grad.addColorStop(1,hue);
       c.shadowBlur=17;c.fillStyle=grad;c.beginPath();
       c.roundRect(u-23,-13-h/2,46,h,Math.min(23,h/2));c.fill();
       if(blink>.5)disc(c,u-5,-13-19*blink,7*blink,'#fff');
       c.strokeStyle=hue;c.lineWidth=6;
       c.beginPath();c.moveTo(u-18,-71-3*smile);c.quadraticCurveTo(u,-75-7*smile,u+18,-71-3*smile);c.stroke();
       c.shadowColor='#bcff39';c.shadowBlur=7;c.lineWidth=5;c.strokeStyle='#c8fc38';
       for(let j=0;j<3;j++){
         const a=d*(91+10*j);
         c.beginPath();c.moveTo(a,37);c.lineTo(a+d*5,26);c.stroke();
       }
       c.shadowColor=hue;
     }
     c.shadowBlur=12;c.strokeStyle=bright;c.lineWidth=6;
     const speaking=speech!==null;
     const width=speaking?28-7*speech:33;
     const top=speaking?38-17*speech:22;
     const bottom=speaking?45+28*speech:62+smile*9;
     c.beginPath();c.moveTo(-width,34);
     c.bezierCurveTo(-width-7,top,width+7,top,width,34);
     c.bezierCurveTo(width*.67,bottom,-width*.67,bottom,-width,34);
     c.closePath();c.stroke();
     if(!speaking||speech>.48){
       c.shadowBlur=0;c.fillStyle=hue;
       c.beginPath();c.ellipse(0,speaking?38+speech*14:48+6*smile,speaking?8:13,4,0,PI,tau);c.fill();
     }
   }
   c.restore();
 }
 function make(root,api){
   const photo=new Image();
   photo.draggable=false;photo.alt='';
   photo.style.cssText='position:absolute;inset:0;width:100%;height:100%';
   photo.src=api.asset('riff/orbit.png');
   const grade=document.createElement('div'),halo=document.createElement('div');
   grade.style.cssText='position:absolute;inset:0;pointer-events:none';
   halo.style.cssText='position:absolute;inset:0;mix-blend-mode:screen;pointer-events:none';
   root.append(photo,grade,halo);
   // Limit atmospheric drawing to the window. The full wallpaper is never redrawn on a canvas.
   function layer(x,y,w,h,scale=1){
     const el=document.createElement('canvas');
     el.width=Math.round(w*scale);el.height=Math.round(h*scale);
     el.style.cssText='position:absolute;pointer-events:none;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
     root.append(el);
     const ctx=el.getContext('2d');
     ctx.scale(scale,scale);ctx.translate(-x,-y);
     return ctx;
   }
   const curtain=layer(0,0,1090,442,.5);
   const sky=layer(0,0,1064,488);
   const screen=layer(1005,140,505,422,1.35);
   const seeds=Array.from({length:95},()=>[random()*1026,random()*380,random()*tau,.35+random()*.91]);
   const shots=[];
   let settings, paused=false, timer=0, next=2.7, blinkAt=2.15, gazeUntil=0;
   let lookX=0,lookY=0,targetX=0,targetY=0,glint=0, lastSound=-5;
   // Only the studio's explicit greeting button starts a voice. No microphone or remote file.
   let voice=null;
   function stopVoice(){
     if(!voice)return;
     const v=voice;voice=null;
     v.clip.onended=null;
     v.clip.pause();v.node.disconnect();v.meter.disconnect();
     v.clip.removeAttribute('src');v.clip.load();
     paintFace();v.refresh();
   }
   function greet(refresh,failed){
     if(voice){stopVoice();return}
     if(paused||!settings.sound||!settings.volume)return;
     try{
       const a=api.audio();
       if(!a){failed();return}
       const clip=new Audio(api.asset('riff/hello.wav'));
       const node=a.createMediaElementSource(clip),meter=a.createAnalyser();
       meter.fftSize=2048;
       node.connect(meter);meter.connect(a.destination);
       const v=voice={clip,node,meter,refresh,samples:new Float32Array(meter.fftSize),level:0};
       clip.onended=()=>{if(voice===v)stopVoice()};
       refresh();
       clip.play().catch(()=>{if(voice===v){stopVoice();failed()}});
     }catch{stopVoice();failed()}
   }
   function lipMovement(){
     if(!voice)return null;
     const {meter,samples}=voice;meter.getFloatTimeDomainData(samples);
     let energy=0;
     for(const sample of samples)energy+=sample*sample;
     const amount=Math.min(1,Math.sqrt(energy/samples.length)*5.8);
     voice.level+=(amount-voice.level)*(amount>voice.level?.82:.52);
     return voice.level;
   }
   function sound(tones){
     if(!settings.sound||timer-lastSound<.3)return;
     const a=api.audio();
     if(!a)return;
     lastSound=timer;
     tones.forEach((f,i)=>{
        const o=a.createOscillator(),g=a.createGain(),start=a.currentTime+.085*i;
        o.type='sine';o.frequency.value=f;
        g.gain.setValueAtTime(.0001,start);
        g.gain.exponentialRampToValueAtTime(.055,start+.02);
        g.gain.exponentialRampToValueAtTime(.0001,start+.67);
        o.connect(g);g.connect(a.destination);o.start(start);o.stop(start+.7);
        o.onended=()=>{o.disconnect();g.disconnect()};
     });
   }
   function shoot(x,y,manual){
     if(shots.length>=7)shots.shift();
     const angle=.29+random()*.23;
     shots.push({x,y,vx:-cos(angle),vy:sin(angle),start:timer,life:.96+random()*.44,manual});
   }
   function mist(t){
     curtain.clearRect(0,0,1090,442);
     if(!settings.aurora)return;
     curtain.save();curtain.globalCompositeOperation='lighter';
     for(let j=0;j<2;j++){
       for(let i=0;i<90;i++){
         const x=262+i*8.95, k=i/90;
         const y=188+80*sin(k*6.6-2.1+t*.15)+17*sin(k*14+t*.38)+j*46;
         const y2=y+88+42*cos(k*8+t*.22);
         const grad=curtain.createLinearGradient(x,y-145,x,y2);
         grad.addColorStop(0,'transparent');
         grad.addColorStop(.71,j?'#8a64fe':'#1afbe1');grad.addColorStop(1,'transparent');
         curtain.globalAlpha=(j?.075:.125)*sin(k*PI)**2*(.68+.32*cos(i*.53+t*.67));
         curtain.fillStyle=grad;
         curtain.beginPath();curtain.moveTo(x-3,y2);curtain.lineTo(x+13,y2);
         curtain.lineTo(x+40,y-150);curtain.lineTo(x+21,y-150);curtain.fill();
       }
     }
     curtain.restore();
   }
   function drawSky(t){
     sky.clearRect(0,0,1064,488);
     sky.save();
     sky.beginPath();sky.moveTo(0,0);sky.lineTo(1060,0);sky.lineTo(1013,397);
     sky.quadraticCurveTo(400,409,0,481);sky.closePath();sky.clip();
     sky.globalCompositeOperation='lighter';
     for(const [x,y,a,r] of seeds){
       const b=.5+.5*sin(a+t*(.4+r));
       sky.globalAlpha=(.16+.63*b)*Math.min(1,skies[settings.period][3]);
       disc(sky,x,y,r,'#c7eaff');
       if(r>1.07&&b>.69){
         sky.globalAlpha=(b-.69)*1.6;
         glow(sky,x,y,9,'#73bcff');sky.fillStyle='#ccf6ff';
         sky.fillRect(x-4,y-.5,8,1);sky.fillRect(x-.5,y-4,1,8);
       }
     }
     for(let i=shots.length-1;i>=0;i--){
       const s=shots[i],p=(t-s.start)/s.life;
       if(p>=1){shots.splice(i,1);continue}
       const dist=(p-(s.manual?.17:.4))*565;
       const x=s.x+s.vx*dist,y=s.y+s.vy*dist;
       const a=Math.sin(p*PI)**.65;
       sky.globalAlpha=a;
       const endX=x-s.vx*172*a,endY=y-s.vy*172*a;
       const grad=sky.createLinearGradient(x,y,endX,endY);
       grad.addColorStop(0,'#fff');grad.addColorStop(.23,s.manual?signals[settings.signal][1]:'#9bcaff');
       grad.addColorStop(1,'transparent');
       sky.strokeStyle=grad;sky.lineWidth=s.manual?2.3:1.55;
       sky.beginPath();sky.moveTo(x,y);sky.lineTo(endX,endY);sky.stroke();
       glow(sky,x,y,13,s.manual?signals[settings.signal][1]:'#88bfff');
       disc(sky,x,y,2.2,'#fff');
       for(let j=1;j<=7;j++){
         const d=(j*31+t*82)%130;
         sky.globalAlpha=a*(1-d/130);
         disc(sky,x-d*s.vx,y-d*s.vy+sin(j*26)*d*.055,.9,'#f1ffff');
       }
     }
     sky.restore();
   }
   function paintFace(){
     screen.clearRect(1005,140,505,422);
     const blink=1-exp(-(((timer-blinkAt)/.058)**2));
     face(screen,settings,timer,lookX,lookY,blink,glint,lipMovement());
   }
   let fogAt=-1,clockAt=-1;
   function frame(t,dt){
     if(paused)return;
     timer=t;
     if(t>blinkAt+.15)blinkAt=t+2.9+random()*4.4;
     if(settings.meteors&&t>=next){shoot(340+560*random(),84+random()*170,false);next=t+3.8+random()*7.2}
     if(settings.aurora&&t-fogAt>.09){mist(t);fogAt=t}
     drawSky(t);
     if(t>gazeUntil){targetX=2*sin(t*.92);targetY=1.6*sin(t*1.52)}
     const ease=1-exp(-dt*9.5);
     lookX+=ease*(targetX-lookX);lookY+=ease*(targetY-lookY);
     glint+=ease*((t<gazeUntil?1:0)-glint);
     if(voice||!settings.riffClock||t-clockAt>.18){paintFace();clockAt=t}
   }
   function update(s){
     const previous=settings;
     settings=s;
     if(!s.sound||!s.volume)stopVoice();
     if(!previous||s.period!==previous.period){
       const [filter,gradient,sun,alpha]=skies[s.period];
       photo.style.filter=filter;grade.style.background=gradient;
       halo.style.background='radial-gradient(ellipse 29% 42% at 30% 47%,'+sun+',transparent 96%)';
       curtain.canvas.style.opacity=Math.min(1,alpha);
     }
     if(!s.meteors)for(let i=shots.length-1;i>=0;i--)if(!shots[i].manual)shots.splice(i,1);
     if(!previous||s.aurora!==previous.aurora)mist(timer);
     paintFace();
   }
   function point(x,y,click){
     const head=((x-cx)/229)**2+((y-cy)/174)**2<1.09;
     const space=x<1018&&y<416+61*(1-x/1018)**2;
     if(!paused){
       targetX=Math.max(-17,Math.min(17,(x-cx)*.049));
       targetY=Math.max(-10,Math.min(11,(y-cy)*.055));
       gazeUntil=timer+2.55;
       if(click&&head){stopVoice();api.patch({riffClock:!settings.riffClock});sound([659.25,987.77])}
       else if(click&&space){shoot(x,y,true);sound([783.99,1174.66,1567.98])}
     }
     return head||space;
   }
   return {frame,point,update,greet,get speaking(){return !!voice},get voiceLevel(){return voice?.level||0},
     pause(flag){paused=flag;if(flag)stopVoice()},destroy(){stopVoice();shots.length=0;root.replaceChildren()}};
 }
 // An independent face drawn over the same plate keeps the chooser truthful.
 make.thumbnail=img=>{
   const cover=document.createElement('canvas');cover.width=418;cover.height=235;
   const c=cover.getContext('2d');c.scale(cover.width/W,cover.height/H);
   face(c,{signal:'cyan',riffClock:false},0,0,0,1,0);img.after(cover);
 };
 window.scenes.riff=make;
})();
