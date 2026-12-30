'use strict';
// A separate key protects existing wallpaper settings. Only the active layout goes to the wallpaper.
((scope)=>{
 const key='afrf.glass.layouts.v1',live='afrf.glass.current.v1';
 // Initial coordinates in a 1280 × 720 reference scene.
 const geometry={
   clock:[45,48,332,157], calendar:[45,225,332,276], stats:[45,521,332,152],
   zones:[399,48,287,156],focus:[399,225,287,125],note:[399,370,287,130],shelf:[399,521,365,152],
   groups:[790,48,428,278]
 };
 const ids=Object.keys(geometry);
 const zones=['UTC','Asia/Famagusta','Europe/Istanbul','Asia/Tehran','Asia/Dubai','Asia/Tokyo','Asia/Singapore','Australia/Sydney','Europe/London','Europe/Paris','Europe/Berlin','Europe/Moscow','America/New_York','America/Los_Angeles','America/Toronto'];
 const base={tone:'#87f3ff',opacity:39,blur:17,halo:12,curve:26,frame:true,font:0,scale:100};
 const ranges={opacity:[0,95],blur:[0,34],halo:[0,100],curve:[0,54],font:[0,3],scale:[65,165]};
 const num=(v,min,max,d)=>Number.isFinite(v)?Math.max(min,Math.min(v,max)):d;
 const safeText=(v,len)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,len):'';
 function dimensions(id){
  const [,,width,height]=geometry[id];
  const [minWidth,minHeight]=id==='note'?[255,122]:id==='groups'?[292,182]:[Math.ceil(width*.6),Math.ceil(height*.6)];
  return {width,height,minWidth,minHeight,maxWidth:1200,maxHeight:680};
 }
 function memoList(src){
  const notes=[],ids=new Set();
  for(const entry of Array.isArray(src.notes)?src.notes.slice(0,50):[]){
   if(typeof entry?.text!=='string')continue;
   let id=String(entry.id||'');
   if(!/^[a-zA-Z0-9_-]{1,64}$/.test(id)||ids.has(id)){id='local-'+notes.length;while(ids.has(id))id+='x'}
   ids.add(id);notes.push({id,text:safeText(entry.text,16000)});
  }
  if(!notes.length)notes.push({id:'memo',text:safeText(src.note,16000)});
  const active=notes.find(x=>x.id===src.noteId)||notes[0];
  return {notes,noteId:active.id,note:active.text};
 }
 function layout(src={},en=false){
  src=src||{};
  const out={name:safeText(src.name,32).trim()||(en?'My desktop':'دسکتاپ من'),...memoList(src),
   direct:typeof src.direct==='boolean'?src.direct:Array.isArray(src.on)&&src.on.some(id=>['note','groups','focus','shelf'].includes(id)),
   jalali:typeof src.jalali==='boolean'?src.jalali:!en,autoCal:src.autoCal!==false,analog:src.analog===true,h12:src.h12===true,
   zone1:zones.includes(src.zone1)?src.zone1:'Europe/London',zone2:zones.includes(src.zone2)?src.zone2:'Asia/Tehran',
   on:ids.filter(i=>(Array.isArray(src.on)?src.on:['clock','calendar','stats']).includes(i)),items:{}};
  for(const id of ids){
   const [x,y,w,h]=geometry[id],o=src.items?.[id]||{},p=out.items[id]={...base};
   p.x=num(o.x,0,1,x/(1280-w));p.y=num(o.y,0,1,y/(720-h));
   const d=dimensions(id);
   p.width=Math.round(num(o.width,d.minWidth,d.maxWidth,w));p.height=Math.round(num(o.height,d.minHeight,d.maxHeight,h));
   p.linked=o.linked===true;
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
  const {name,note,notes,noteId,...current}=profile;
  if(current.on.includes('note'))current.note=note;
  const showCounts=current.on.includes('shelf')&&Array.isArray(counts)&&counts.length===6&&
   counts.every(n=>Number.isSafeInteger(n)&&n>=0)&&counts.reduce((a,b)=>a+b,0)<=400;
  return {current,counts:showCounts?counts:null,partial:showCounts&&partial===true};
 }
 function position(id,o,sw,sh){
  const width=o.width??geometry[id][2],height=o.height??geometry[id][3];
  const fit=id==='note'||id==='groups'?1:Math.min(1,width/geometry[id][2],height/geometry[id][3]);
  const w=width/fit,h=height/fit;
  const unit=Math.min(sw/1280,sh/720);
  const k=Math.max(0,Math.min((sw-4)/w,(sh-4)/h,fit*unit*o.scale/100));
  const ax=Math.max(0,sw-w*k),ay=Math.max(0,sh-h*k);
  return {w,h,k,ax,ay,x:o.x*ax,y:o.y*ay}
 }
 // Search only the nearest edges and corners. If the scene is full, never
 // shrink the requested size or move unrelated cards to force a fit.
 function makeRoom(profile,id){
  const bounds=k=>{
   const {x,y,w,h,k:s}=position(k,profile.items[k],1280,720);
   return {x,y,w:w*s,h:h*s};
  };
  const a=bounds(id),others=profile.on.filter(k=>k!==id).map(bounds);
  const right=1280-a.w,bottom=720-a.h;
  const xs=[a.x,8,right-8],ys=[a.y,8,bottom-8];
  for(const b of others){xs.push(b.x+b.w+12,b.x-a.w-12);ys.push(b.y+b.h+12,b.y-a.h-12)}
  let distance=Infinity;
  for(const x of xs)for(const y of ys){
   if(x<0||x>right||y<0||y>bottom)continue;
   const d=(x-a.x)**2+(y-a.y)**2;
   if(d>=distance||others.some(b=>x<b.x+b.w+4&&x+a.w+4>b.x&&y<b.y+b.h+4&&y+a.h+4>b.y))continue;
   distance=d;if(!distance)return true;
   profile.items[id].x=x/right;profile.items[id].y=y/bottom;
  }
  return distance!==Infinity;
 }
 function tidy(profile){
  const items={},placed=[];
  const area=k=>profile.items[k].width*profile.items[k].height*profile.items[k].scale**2;
  for(const id of [...profile.on].sort((a,b)=>area(b)-area(a))){
   items[id]={...profile.items[id],x:0.035,y:0.07};
   if(!makeRoom({items,on:placed},id))return false;
   placed.push(id);
  }
  for(const id of placed)Object.assign(profile.items[id],{x:items[id].x,y:items[id].y});
  return true;
 }
 const api={key,live,geometry,ids,base,zones,parse,layout,snapshot,position,dimensions,makeRoom,tidy,safeText};
 if(typeof module!=='undefined')module.exports=api;
 else scope.GlassModel=api;
})(globalThis);
