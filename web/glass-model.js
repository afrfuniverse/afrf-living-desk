'use strict';
// A separate key protects existing wallpaper settings. Only the active layout goes to the wallpaper.
((scope)=>{
 const key='afrf.glass.layouts.v1',live='afrf.glass.current.v1';
 // Initial coordinates in a 1280 × 720 reference scene.
 const geometry={
   clock:[45,48,332,157], calendar:[45,225,332,276], stats:[45,521,332,152],
   zones:[399,48,287,156],focus:[399,225,287,125],note:[399,370,287,130],shelf:[399,521,365,152]
 };
 const ids=Object.keys(geometry);
 const zones=['UTC','Asia/Famagusta','Europe/Istanbul','Asia/Tehran','Asia/Dubai','Asia/Tokyo','Asia/Singapore','Australia/Sydney','Europe/London','Europe/Paris','Europe/Berlin','Europe/Moscow','America/New_York','America/Los_Angeles','America/Toronto'];
 const base={tone:'#87f3ff',opacity:39,blur:17,halo:12,curve:26,frame:true,font:0,scale:100};
 const ranges={opacity:[0,95],blur:[0,34],halo:[0,100],curve:[0,54],font:[0,3],scale:[65,165]};
 const num=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(v,max)):d;
 const safeText=(v,len)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,len):'';
 function layout(src={},en=false){
  src=src||{};
  const out={name:safeText(src.name,32).trim()||(en?'My desktop':'دسکتاپ من'),note:safeText(src.note,112),
   jalali:typeof src.jalali==='boolean'?src.jalali:!en,autoCal:src.autoCal!==false,analog:src.analog===true,h12:src.h12===true,
   zone1:zones.includes(src.zone1)?src.zone1:'Europe/London',zone2:zones.includes(src.zone2)?src.zone2:'Asia/Tehran',
   on:ids.filter(i=>(Array.isArray(src.on)?src.on:['clock','calendar','stats']).includes(i)),items:{}};
  for(const id of ids){
   const [x,y,w,h]=geometry[id],o=src.items?.[id]||{},p=out.items[id]={...base};
   p.x=num(o.x,0,1,x/(1280-w));p.y=num(o.y,0,1,y/(720-h));
   p.frame=o.frame!==false;
   if(typeof o.tone==='string'&&/^#[a-f0-9]{6}$/i.test(o.tone))p.tone=o.tone;
   for(const [k,[a,b]] of Object.entries(ranges))p[k]=Math.round(num(o[k],a,b,p[k]));
  }
  return out;
 }
 function parse(str,en){
  try{
   const r=JSON.parse(str);
   if(Array.isArray(r?.list)&&r.list.length)return {current:Math.trunc(num(r.current,0,r.list.length-1,0)),list:r.list.map(o=>layout(o,en))};
  }catch{}
  return {current:0,list:[layout({},en)]};
 }
 // The wallpaper only needs visible content. Keep profile names, inactive memos
 // and folder metadata out of the shared snapshot.
 function snapshot(profile,counts,partial){
  const {name,note,...current}=profile;
  if(current.on.includes('note'))current.note=note;
  const showCounts=current.on.includes('shelf')&&Array.isArray(counts)&&counts.length===6&&
   counts.every(n=>Number.isSafeInteger(n)&&n>=0)&&counts.reduce((a,b)=>a+b,0)<=400;
  return {current,counts:showCounts?counts:null,partial:showCounts&&partial===true};
 }
 function position(id,o,sw,sh){
  const [, ,w,h]=geometry[id];
  const unit=Math.min(sw/1280,sh/720);
  const k=Math.max(0,Math.min((sw-4)/w,(sh-4)/h,unit*o.scale/100));
  const ax=Math.max(0,sw-w*k),ay=Math.max(0,sh-h*k);
  return {w,h,k,ax,ay,x:o.x*ax,y:o.y*ay}
 }
 const api={key,live,geometry,ids,base,zones,parse,layout,snapshot,position,safeText};
 if(typeof module!=='undefined')module.exports=api;
 else scope.GlassModel=api;
})(globalThis);
