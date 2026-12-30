'use strict';
// A separate clipped WebView. No second wallpaper animation, sound or timer owner.
window.isDeskLayer=true;
const host=window.chrome?.webview, $=q=>document.querySelector(q);
const bridge=(type,props={})=>host?.postMessage({type,...props});
const wall=false,full=false,key='living-desk.v1',halted=()=>false;
let S={},timer=0,frame=0,last='';
function prefs(){
 let state;try{state=JSON.parse(localStorage.getItem(key))}catch{}
 S={lang:state?.lang==='en'?'en':'fa',mins:Number(state?.mins)||25,end:Number(state?.end)||0,remain:Number(state?.remain)||0};
 document.documentElement.lang=S.lang;document.documentElement.dir=S.lang==='fa'?'rtl':'ltr';
}
prefs();
addEventListener('storage',e=>{if(e.key===key||e.key===null){prefs();window.GlassDesk?.timerChanged()}});
function notify(message){
 const n=$('#toast');n.textContent=message;n.hidden=false;clearTimeout(timer);maskCards();
 timer=setTimeout(()=>{n.hidden=true;maskCards()},4100);
}
function maskCards(){
 if(frame)return;
 // Hidden WebViews do not reliably get animation frames until their first Show.
 frame=1;
 queueMicrotask(()=>{
  frame=0;if(!innerWidth||!innerHeight)return;
  const boxes=[];
  for(const n of document.querySelectorAll('.ld-pane:not([hidden]),dialog[open],#toast:not([hidden])')){
   const b=n.getBoundingClientRect();if(!b.width||!b.height)continue;
   const radius=parseFloat(getComputedStyle(n).borderTopLeftRadius)*b.width/(n.offsetWidth||1)||0;
   boxes.push([b.x/innerWidth,b.y/innerHeight,b.width/innerWidth,b.height/innerHeight,radius/innerWidth]);
  }
  const msg={boxes,modal:$('#glassDialog').open},token=JSON.stringify(msg);
  if(last!==token){last=token;bridge('cardBounds',msg)}
 });
}
const observer=new ResizeObserver(maskCards);
for(const n of [document.body,$('#glassDialog'),$('#toast')])observer.observe(n);
new MutationObserver(maskCards).observe($('#glassDialog'),{attributes:true,attributeFilter:['open']});
addEventListener('load',()=>{maskCards();bridge('ready')});
