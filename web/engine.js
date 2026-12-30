'use strict';
const $=q=>document.querySelector(q);
const wall=document.documentElement.classList.contains('desktop');
const host=window.chrome?.webview;
const bridge=(type,props={})=>host?.postMessage({type,...props});
const defaults={scene:'garage',lang:'fa',time:'auto',manualTime:'dusk',starts:lighting.defaults,paint:'orange',rims:'silver',engine:false,door:false,volume:35,sound:false,rain:60,sleep:false,lamp:true,lights:true,level:0,mins:25,end:0,remain:0,low:true,autoPause:true,interactive:true};
Object.assign(defaults,{riffClock:false,signal:'cyan',meteors:true,aurora:true});
Object.assign(defaults,{beacon:true,waves:true,fireflies:true,snowfall:true,embers:true,crackle:true});
const sceneKeys=['garage','rain','sky','riff','cove','hearth'];
const key='living-desk.v1';
function load(){
 const out={...defaults};
 try{
  const saved=JSON.parse(localStorage.getItem(key))||{};
  for(const k of Object.keys(out)) if(typeof saved[k]===typeof out[k])out[k]=saved[k];
 }catch{}
 for(const [k,v] of Object.entries({scene:sceneKeys,signal:['cyan','lime','rose'],time:['auto','dawn','day','dusk','night'],lang:['fa','en'],paint:['orange','blue','red','green','purple','silver'],rims:['black','silver','gold'],mins:[5,10,25]})) if(!v.includes(out[k]))out[k]=defaults[k];
 if(!lighting.validStarts(out.starts))out.starts=lighting.defaults;
 if(out.time!=='auto')out.manualTime=out.time;
 if(!lighting.periods.includes(out.manualTime))out.manualTime=defaults.manualTime;
 return out;
}
let S=load(), active=false, applying=false, paused=false, hostPause=false, backgroundAudio=wall&&!!host, battery=false, demo=false, full=false;
const root=$('#world'),stage=$('#stage');
function scale(){
 const w=stage.clientWidth,h=stage.clientHeight;
 const zoom=Math.max(w/1672,h/941);
 // Keep the clickable lighthouse within the image on taller displays.
 const dx=Math.max(0,1672*zoom-w);
 const shift=S.scene==='riff'?dx*.27:S.scene==='cove'?dx*.255:S.scene==='hearth'?dx*.16:Math.max(0,dx*.5-54*zoom);
 root.style.transform='translate('+(-836*zoom-shift)+'px,'+(-470.5*zoom)+'px) scale('+zoom+')';
}
new ResizeObserver(scale).observe(stage);
function currentLight(){return lighting.resolveLight(S.time,S.starts)}
function syncLighting(){
 if(!scene||S.time!=='auto')return;
 const light=currentLight();
 if(light.period===lastPeriod)return;
 updateScene(light);
}
let audioCtx,master,adapter;
function audio(){
 if(!S.sound)return null;
 try{
  if(!audioCtx){
   audioCtx=new AudioContext();
   master=audioCtx.createGain();master.gain.value=0;master.connect(audioCtx.destination);
   adapter=new Proxy(audioCtx,{get(a,k){if(k==='destination')return master;const v=Reflect.get(a,k,a);return typeof v==='function'?v.bind(a):v}});
   audioSync();
  }
  return adapter;
 }catch{return null}
}
function audioSync(){
 if(!audioCtx)return;
 const play=S.sound&&!halted()&&!backgroundAudio&&S.volume>0;
 master.gain.setTargetAtTime(play?Math.min(1,S.volume/100):0,audioCtx.currentTime,.025);
 if(play){
  if((host||navigator.userActivation.hasBeenActive)&&audioCtx.state!=='running')audioCtx.resume().catch(()=>{});
 }else if(audioCtx.state==='running')audioCtx.suspend().catch(()=>{});
}
if(!host)for(const event of ['pointerdown','keydown'])addEventListener(event,audioSync,{once:true});
function halted(){return paused||hostPause||(!wall&&document.hidden)}
let lastScene,scene,lastPeriod,raf=0,t=0,last=0,stopped=null;
function loop(ms){
 if(halted()){raf=0;return}
 raf=requestAnimationFrame(loop);
 if(ms-last<1000/(battery&&S.low?12:30)-1.5)return;
 const dt=last?Math.min(.12,(ms-last)/1000):0;
 last=ms;t+=dt;scene.frame(t,dt);
}
function syncRun(){
 const flag=halted();
 if(flag!==stopped){
  stopped=flag;
  scene?.pause(flag);
  if(flag){cancelAnimationFrame(raf);raf=0;last=0}
  else if(!raf)raf=requestAnimationFrame(loop);
 }
 audioSync();
}
function updateScene(light=currentLight()){
 if(wall){document.documentElement.dir=S.lang==='fa'?'rtl':'ltr';document.documentElement.lang=S.lang;}
 if(lastScene!==S.scene){
  if(scene)scene.destroy();
  root.replaceChildren();
  demo=false;stopped=null;lastScene=S.scene;t=0;last=0;
  scale();
  scene=window.scenes[S.scene](root,{patch,audio,asset:name=>window.LDAssets?.[name]||name});
 }
 if(!wall&&lastPeriod&&lastPeriod!==light.period)showLighting(light);
 lastPeriod=light.period;
 scene.update({...S,period:lastPeriod,level:demo?5:S.level});
 syncRun();
}
function patch(change,save=true){
 let prior=S;S={...S,...change};
 if(change.time&&change.time!=='auto')S.manualTime=change.time;
 if(save)try{localStorage.setItem(key,JSON.stringify(S))}catch{notify(tr('ذخیرهٔ تنظیمات ممکن نیست','Unable to save settings'))}
 updateScene();
 if(!wall){
  draw(change,prior);
  if(['end','remain','mins'].some(k=>k in change))window.GlassDesk?.timerChanged();
  if(['autoPause','interactive','lang','scene','sound','low'].some(k=>k in change))sendPrefs();
 }
}
function sendPrefs(){bridge('prefs',{auto:S.autoPause,pointer:S.interactive,fa:S.lang==='fa',scene:S.scene,low:S.low})}
addEventListener('storage',e=>{
 if(e.key!==key)return;
 let v=load();const delta={};
 for(let k in S)if(k==='starts'?v.starts.some((n,i)=>n!==S.starts[i]):v[k]!==S[k])delta[k]=v[k];
 if(Object.keys(delta).length)patch(delta,false);
});
document.addEventListener('visibilitychange',()=>{syncLighting();syncRun()});
addEventListener('focus',syncLighting);
function interact(x,y,click){
 if(halted())return;
 if(click&&window.GlassDesk?.hit(x,y))return;
 const b=root.getBoundingClientRect();
 const hot=scene.point((x-b.left)*1672/b.width,(y-b.top)*941/b.height,click);
 if(!wall)root.style.cursor=hot===false?'default':'pointer';
}
root.addEventListener('click',e=>interact(e.clientX,e.clientY,true));
root.addEventListener('pointermove',e=>interact(e.clientX,e.clientY,false));
function pulse(){
 syncLighting();
 if(!wall&&S.end){
  if(Date.now()>=S.end){
   demo=false;
   patch({end:0,remain:0,level:Math.min(5,S.level+1)});
   notify(tr('زمان تمرکز به پایان رسید. جزیره‌ات رو ببین!','Focus complete. Visit your islands!'));
   bridge('finished');
  }else if(S.scene==='sky')drawClock();
 }
}
// One timer owner, even when the studio is hidden at sign-in. Explicit actions
// make a second click on a stale desktop button harmless.
function timerCommand(action,minutes){
 if(wall)return;
 if(S.end&&Date.now()>=S.end){pulse();return}
 if(action==='duration'&&!S.end&&!S.remain&&[5,10,25].includes(minutes))patch({mins:minutes});
 else if(action==='reset'&&(S.end||S.remain))patch({end:0,remain:0});
 else if(action==='pause'&&S.end)patch({remain:Math.max(1,S.end-Date.now()),end:0});
 else if(!S.end&&action===(S.remain?'resume':'start')){
  demo=false;patch({end:Date.now()+(S.remain||60000*S.mins),remain:0});
 }else return;
}
function onHost(m){
 switch(m.type){
  case 'timerCommand':timerCommand(m.action,m.minutes);break;
  case 'startup':if(!wall)startupResult(m);break;
  case 'point':if(wall)interact(m.x*innerWidth,m.y*innerHeight,m.click);break;
  case 'pulse':pulse();break;
  case 'screen':battery=m.battery;hostPause=m.paused;backgroundAudio=m.quiet;syncLighting();syncRun();scene?.audioFocus?.();break;
  case 'wall':active=m.active;applying=false;footer();
   if(m.fail)notify(tr('اتصال به دسکتاپ ممکن نشد. پیش‌نمایش همچنان فعاله.','Could not attach to this desktop. Preview is still available.'));
   else if(m.feedback)notify(active?tr('پس‌زمینه فعال شد. با بستن پنجره، برنامه کنار ساعت می‌مونه.','Wallpaper applied. Closing this window keeps it in the tray.'):tr('پس‌زمینهٔ قبلی برگشت.','Previous wallpaper restored.'));
   break;
  case 'pause':paused=m.value;syncRun();if(!wall)drawPause();break;
  case 'escape':if(!wall&&full)toggleFull(false);break;
 }
}
host?.addEventListener('message',e=>onHost(e.data));
function start(){
 scale();updateScene();
 if(!wall){render();sendPrefs()}
 bridge('ready');setInterval(pulse,1000);
}
