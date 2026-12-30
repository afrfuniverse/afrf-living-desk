'use strict';
(()=>{
 const M=window.GlassModel, layer=$('#glassLayer'), panel=$('#glassPanel'), dialog=$('#glassDialog'), open=$('#glassOpen');
 const en=()=>S.lang==='en', T=(fa,eng)=>en()?eng:fa, tex=(v)=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const num=n=>en()?String(n):Number(n).toLocaleString('fa-IR',{useGrouping:false});
 const cards=window.isDeskLayer===true;
 const title=id=>({clock:T('ساعت','Clock'),calendar:T('تقویم','Calendar'),stats:T('سیستم','System'),focus:T('تمرکز','Focus'),note:T('یادداشت','Notes'),zones:T('جهان','World'),shelf:T('پوشه','Folder'),groups:T('گروه‌ها','Groups')})[id];
 const glyphs={
 groups:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M17.5 14v7M14 17.5h7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2"/>',
 stats:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 9h6v6H9z"/>',
 zones:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 focus:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4l3 2M10 2h4M12 2v3m6 3 2-2"/>',
 note:'<path d="M4 5q0-2 2-2h12q2 0 2 2v10l-6 6H6q-2 0-2-2zM14 21v-6h6M8 8h8m-8 4h5"/>',
 shelf:'<path d="M2 8V6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zm1 2h18"/>',
 glass:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="11" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><path d="M15 19h6m-3-3v6"/>'
 };
 const icon=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+glyphs[k]+'</svg>';
 const text=(node,v)=>{if(node.textContent!==String(v))node.textContent=v};
 // A blocked read (undefined) is not evidence that this is a fresh install (null).
 const get=k=>{try{return localStorage.getItem(k)}catch{return undefined}};
 // engine.js defines key for the original scene settings. Leave the layout key
 // absent on upgrades until Widgets opens. A saved empty layout is intentional.
 const saved=wall?null:get(M.key);
 let deferred=!wall&&(saved===undefined||(saved===null&&get(key)!==null));
 let db=wall?null:M.parse(saved,en()),stamp=saved;
 let p=wall||deferred?M.layout({on:[]},en()):db.list[db.current],selected=p.on[0]||'clock',edit=false,drag=null,prevLang=S.lang;
 let meter={cpu:null,ram:null,batteryLevel:null},shelf={state:'empty',rows:[]},summaries=null,lastMetrics,dayKey='',lastLive='',langStamp='';
 const groupKeys=['docs','images','shortcuts','archives','folders','other'];
 const groupLabels=()=>T(['اسناد','تصاویر','میان‌بر','فشرده','پوشه','سایر'],['Docs','Images','Links','ZIP','Folders','Other']);
 const fromShelf=()=>shelf.state==='ready'?groupKeys.map(g=>shelf.rows.filter(x=>x.group===g).length):null;
 function readLive(raw){
  let data;
  try{data=JSON.parse(raw)}catch{}
  const active=Array.isArray(data?.current?.on)?data.current:{on:[]};
  const view=M.snapshot(M.layout(active,en()),data?.counts,data?.partial);
  p=view.current;summaries=view.counts;shelf.truncated=view.partial;
 }
 if(wall)readLive(get(M.live));
 function reloadLayout(){
  const raw=get(M.key);if(raw===undefined||raw===stamp)return;
  stamp=raw;db=M.parse(raw,en());deferred=raw===null;drag=null;
  p=deferred?M.layout({on:[]},en()):db.list[db.current];
  if(cards)readCounts();
  repaint(false);
 }
 function readCounts(){
  try{const live=JSON.parse(get(M.live));summaries=live?.counts||null;shelf.truncated=!!live?.partial}catch{summaries=null}
 }
 if(cards)readCounts();
 function save(){
  if(wall)return;
  if(!deferred&&get(M.key)!==stamp){
   reloadLayout();notify(T('چیدمان تغییر کرده. دوباره تلاش کن.','The layout changed. Please try again.'));return false;
  }
  try{
   if(!deferred){const raw=JSON.stringify(db);localStorage.setItem(M.key,raw);stamp=raw}
   if(cards)return true; // Studio publishes the minimal snapshot after a storage event.
   const output=JSON.stringify(M.snapshot(p,summaries,shelf.truncated));
   if(output!==lastLive){localStorage.setItem(M.live,output);lastLive=output}
   return true;
  }catch{
   // Never leave an old memo visible when the new snapshot cannot be written.
   lastLive='';
   if(!cards)try{localStorage.removeItem(M.live)}catch{}
   notify(T('ذخیرهٔ چیدمان ممکن نشد. فضای ذخیره‌سازی را بررسی کن.','Layout could not be saved. Check available storage.'));
   return false;
  }
 }
 const theme=(id,node)=>{
   const a=p.items[id];
   node.style.setProperty('--tone',a.tone);
   node.style.setProperty('--veil',String(a.opacity/100));
   node.style.setProperty('--frost',a.blur+'px');
   node.style.setProperty('--glow',String(a.halo/100));
   node.style.setProperty('--curve',a.curve+'px');
   node.classList.toggle('rim',a.frame);node.dataset.face=a.font;
 };
 function place(id,node){
  const pos=M.position(id,p.items[id],layer.clientWidth,layer.clientHeight);
  Object.assign(node.style,{left:pos.x+'px',top:pos.y+'px',width:pos.w+'px',height:pos.h+'px',transform:'scale('+pos.k+')'});
  if(cards)window.maskCards();
 }
 const nodes={};
 for(const id of M.ids){
  const n=nodes[id]=document.createElement('div');n.dataset.pane=id;n.className='ld-pane';n.hidden=true;layer.append(n);
 }
 const current=id=>p.on.includes(id);
 const isSolar=()=>p.autoCal?!en():p.jalali;
 const positionAll=()=>p.on.forEach(id=>place(id,nodes[id]));
 const tzLabel=zone=>zone.split('/').pop().replaceAll('_',' ');
 const pad=n=>String(n).padStart(2,'0');
 function dateStr(date,opts){
   return date.toLocaleDateString((en()?'en-US':'fa-IR')+'-u-ca-'+(isSolar()?'persian':'gregory'),opts);
 }
 function calendar(now,offset=0){
  const head=nodes.calendar;
  const noon=new Date(now);noon.setHours(12,0,0,0);
  const dayFmt=new Intl.DateTimeFormat('en-US',{calendar:isSolar()?'persian':'gregory',day:'numeric'});
  const day=d=>Number(dayFmt.format(d));
  const today=offset?0:day(noon);
  noon.setDate(noon.getDate()-day(noon)+1);
  // Walk month boundaries using the active calendar, including Esfand.
  for(let i=0;i<Math.abs(offset);i++){
   noon.setDate(noon.getDate()+(offset<0?-1:32));
   noon.setDate(noon.getDate()-day(noon)+1);
  }
  const anchor=new Date(noon);
  const n=(noon.getDay()+(isSolar()?1:0))%7;
  const names=T(['ی','د','س','چ','پ','ج','ش'],['Su','Mo','Tu','We','Th','Fr','Sa']);
  if(isSolar())names.unshift(names.pop());
  const grid=names.map(s=>'<small>'+s+'</small>');
  for(let i=0;i<n;i++)grid.push('<i></i>');
  for(let i=1;i<=31 && day(noon)===i;i++){
   grid.push('<b class="'+(i===today?'mark':'')+'">'+num(i)+'</b>');noon.setDate(noon.getDate()+1);
  }
  const month=dateStr(anchor,{month:'long'}),year=dateStr(anchor,{year:'numeric'}).replace(/[^0-9۰-۹]/g,'');
  head.innerHTML='<div class="g-top"><strong>'+month+' '+year+'</strong><span>'+icon('calendar')+'</span></div><div class="g-days">'+grid.join('')+'</div>';
 }
 function clockContent(){
  const dial=p.analog?'<div class="dial">'+Array.from({length:12},(_,i)=>'<i style="transform:rotate('+i*30+'deg)"></i>').join('')+'<u></u><em></em><s></s></div>':'';
  return dial+'<div class="timeCopy"><div class="g-time" dir="ltr"><b></b><small></small></div><div class="g-date"></div></div>';
 }
 function statsContent(){
  return '<div class="meters" dir="ltr">'+['cpu','ram'].map(k=>'<div class="meter"><div><b>'+k.toUpperCase()+'</b><strong data-glass-'+k+'></strong></div><i><u></u></i></div>').join('')+'</div><div class="g-power"></div>';
 }
 function renderStats(){
  if(!current('stats'))return;
  for(const k of ['cpu','ram']){
   const dest=nodes.stats.querySelector('[data-glass-'+k+']'), val=meter[k];
   if(!dest)continue;
   const ok=Number.isFinite(val);text(dest,ok?Math.round(val)+'%':'—');
   dest.dataset.value=ok?Math.round(val):'';
   dest.closest('.meter').querySelector('u').style.width=(ok?val:0)+'%';
  }
  text(nodes.stats.querySelector('.g-power'),!host?T('در برنامهٔ ویندوز','Windows app only'):
    Number.isFinite(meter.batteryLevel)?T('باتری','Battery')+'  '+num(meter.batteryLevel)+T('٪','%')+(meter.plugged===null?'':'  ·  '+(meter.plugged?T('متصل به برق','Plugged in'):T('روی باتری','On battery'))):
    T('مصرف کل سیستم','System usage'));
 }
 function focusSeconds(){return Math.max(0,Math.ceil((S.end?S.end-Date.now():S.remain||S.mins*60000)/1000))}
 const timerAction=()=>S.end?'pause':S.remain?'resume':'start';
 const timerLabel=()=>S.end?T('مکث','Pause'):S.remain?T('ادامه','Resume'):T('شروع','Start');
 function command(action,minutes){
  if(cards)bridge('timerCommand',action==='duration'?{action,minutes}:{action});
  else timerCommand(action,minutes);
 }
 function duration(){
  if(dialog.open||S.end||S.remain)return;
  const label=T('مدت تمرکز به دقیقه','Focus duration in minutes');
  dialog.dataset.mode='duration';
  dialog.innerHTML='<form><h2 id="glassTitle">'+label+'</h2><select id="deskMinutes" aria-label="'+label+'">'+
    [5,10,25].map(v=>'<option value="'+v+'" '+(v===S.mins?'selected':'')+'>'+num(v)+'</option>').join('')+
    '</select><div class="gs-pair">'+act('Dismiss',T('انصراف','Cancel'))+'<button type="submit" class="gs-primary" id="deskSetMinutes">'+T('ذخیره','Save')+'</button></div></form>';
  dialog.querySelector('form').onsubmit=e=>{
   e.preventDefault();const mins=Number($('#deskMinutes').value);dialog.close();
   if(S.end||S.remain){notify(T('ابتدا زمان را از اول تنظیم کن.','Reset the current session first.'));return}
   command('duration',mins);
  };
  dialog.showModal();$('#deskMinutes').focus();
 }
 function renderFocus(n){
  const controls=cards||edit;
  n.classList.toggle('has-timer',controls);
  n.innerHTML='<div class="progress-dial">'+icon('focus')+'</div><div class="timer-readout"><span></span><strong dir="ltr"></strong></div>';
  if(!controls)return;
  const reset=T('از اول','Reset'),mins=T('تغییر مدت تمرکز','Change focus duration');
  n.insertAdjacentHTML('beforeend','<div class="timer-actions" dir="'+T('rtl','ltr')+'">'+
   '<button type="button" data-timer-action="toggle"></button>'+
   '<button type="button" data-timer-action="duration" aria-label="'+mins+'" title="'+mins+'"></button>'+
   '<button type="button" data-timer-action="reset" title="'+reset+'" aria-label="'+reset+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button></div>');
  n.querySelector('.timer-actions').onclick=e=>{
   const action=e.target.closest('button')?.dataset.timerAction;
   if(action==='duration')duration();
   else if(action==='toggle')command(timerAction());
   else if(action==='reset')command('reset');
  };
 }
 function timerChanged(){
  if(current('focus'))tick(true);
  if(edit&&selected==='focus')drawPanel();
 }
 function renderShelf(){
  const n=nodes.shelf;
  n.innerHTML='<div class="g-top"><strong>'+T('گروه‌های پوشه','Folder groups')+'</strong><span>'+icon('shelf')+'</span></div>';
  if(summaries){
   n.innerHTML+='<div class="g-sums">'+groupLabels().map((l,i)=>'<div><b>'+num(summaries[i])+'</b>'+l+'</div>').join('')+'</div>';
   if(shelf.truncated)n.querySelector('strong').append(' · '+T('۴۰۰ مورد اول','First 400'));
  }else n.innerHTML+='<p>'+((cards||edit)?T('برای شمارش فایل‌ها پوشه‌ای انتخاب کن.','Select a folder to count its files.'):T('در بخش ویجت‌ها یک پوشه انتخاب کن.','Choose a folder in Widgets.'))+'</p>';
  if(!(cards||edit))return;
  const actions=document.createElement('div');actions.className='shelf-tools';
  for(const [action,label] of [['pick',T('انتخاب پوشه','Choose folder')],['refresh',T('تازه‌سازی','Refresh')],['browse',T('مرور در پنل','Browse in app')]]){
    if(action==='refresh'&&!summaries)continue;
    const b=document.createElement('button');b.type='button';b.dataset.shelfAction=action;b.textContent=label;b.disabled=!host;
    b.onclick=()=>action==='browse'&&!cards?folderDialog():bridge('glassFolder',{action});
    actions.append(b);
  }
  n.append(actions);
 }
 function tick(force=false){
  if(!force&&halted())return;
  const now=new Date(),date=now.toDateString()+S.lang+p.jalali;
  if(current('clock')){
   const n=nodes.clock,h=now.getHours(),m=now.getMinutes(),s=now.getSeconds();
   text(n.querySelector('b'),pad(p.h12?h%12||12:h)+':'+pad(m));
   text(n.querySelector('small'),p.h12?h<12?'AM':'PM':pad(s));
   if(p.analog){
    [30*(h%12)+m*.5,6*m+s*.1,6*s].forEach((a,i)=>n.querySelector(['u','em','s'][i]).style.transform='rotate('+a+'deg)');
   }
   if(force||date!==dayKey)text(n.querySelector('.g-date'),dateStr(now,{weekday:'long',day:'numeric',month:'long'}));
  }
  if(current('zones')){
   const stamp=Math.floor(now.getTime()/60000)+p.zone1+p.zone2+S.lang;
   if(force||langStamp!==stamp){
    langStamp=stamp;
    const zones=[p.zone1,p.zone2];
    if(force||nodes.zones.children.length!==2)nodes.zones.innerHTML=zones.map(z=>'<div dir="ltr"><span>'+tzLabel(z)+'</span><b></b></div>').join('');
    nodes.zones.querySelectorAll('b').forEach((el,i)=>{
     let v='—';try{v=now.toLocaleTimeString('en-GB',{timeZone:zones[i],hour:'2-digit',minute:'2-digit'})}catch{}
     text(el,v);
    });
   }
  }
  if(current('focus')){
   const sec=focusSeconds(),v=nodes.focus;
   text(v.querySelector('strong'),pad(Math.floor(sec/60))+':'+pad(sec%60));
   text(v.querySelector('span'),S.end?T('تمرکز','Focus'):S.remain?T('مکث','Paused'):T('آماده','Ready'));
   const toggle=v.querySelector('[data-timer-action=toggle]');
   if(toggle){
    text(toggle,timerLabel());toggle.dataset.state=timerAction();
    const mins=v.querySelector('[data-timer-action=duration]');
    text(mins,num(S.mins)+T(' د',' min'));mins.disabled=!!(S.end||S.remain);
    v.querySelector('[data-timer-action=reset]').disabled=!(S.end||S.remain);
   }
   v.style.setProperty('--progress',Math.max(0,100-100*sec/(S.mins*60))+'%');
  }
  if(current('calendar')&&(force||date!==dayKey))calendar(now);
  if(cards||edit)for(const id of ['zones','calendar','stats'])if(current(id))window.DeskQuick?.tick(id,nodes[id],api(),now);
  dayKey=date;
 }
 function api(){
   const here=p;
   return {p,T,tex,num,dialog,save,repaint,notify,wall,calendar,isCurrent:()=>here===p};
 }
 function drawLayer(){
   layer.dir=T('rtl','ltr');layer.lang=S.lang;
   if(cards)layer.hidden=!p.direct;
   for(const [id,n] of Object.entries(nodes)){
    n.hidden=!current(id);if(n.hidden){n.replaceChildren();continue}
    theme(id,n);place(id,n);n.setAttribute('aria-label',title(id));n.tabIndex=edit||cards?0:-1;
    n.classList.toggle('selected',edit&&id===selected);
    if(id==='clock')n.innerHTML=clockContent();
    if(id==='stats')n.innerHTML=statsContent();
    if(id==='note'&&window.DeskNotes)window.DeskNotes.render(n,api());
    else if(id==='note'){
     n.innerHTML='<div class="g-top"><strong>'+title(id)+'</strong>'+icon('note')+'</div><p dir="auto"></p>';
     n.querySelector('p').textContent=p.note||T('یادداشتت را اینجا بنویس…','Add a note…');
    }
    if(id==='focus')renderFocus(n);
    if(id==='shelf')renderShelf();
    if(id==='groups')window.DeskGroups?.render(n,api());
    if(cards||edit)window.DeskQuick?.render(id,n,api());
   }
   if(cards)window.maskCards();
   const requested=current('stats');
   if(!wall&&!cards&&lastMetrics!==requested){
    lastMetrics=requested;if(!requested)meter={};bridge('glassStats',{value:requested});
   }
   renderStats();tick(true);
 }
 function hit(x,y){
  return p.on.some(id=>{const b=nodes[id].getBoundingClientRect();return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom});
 }
 window.GlassDesk={hit,timerChanged};
 new ResizeObserver(positionAll).observe(layer);
 function reloadLive(){
  if(!wall)return;readLive(get(M.live));drawLayer()
 }
 addEventListener('storage',e=>{
   if(wall){if(e.key===M.live||e.key===null)reloadLive();return}
   if(e.key===M.key||e.key===null){reloadLayout();if(!cards)save()}
   if(cards&&e.key===M.live){readCounts();if(current('shelf'))renderShelf()}
 });
 host?.addEventListener('message',e=>{
   const m=e.data;
   if(m?.type==='cardsVisible'&&wall)layer.style.visibility=m.value?'hidden':'';
   if(m?.type==='cardsError'&&!wall&&!cards)notify(T('کنترل مستقیم فعال نشد. از پنل ویجت‌ها استفاده کن.','Desktop controls unavailable. Use the Widgets panel.'));
   if(m?.type==='glassStats'){meter=m;renderStats()}
   if(m?.type==='browseShelf'&&!wall&&!cards){
    if(!document.querySelector('dialog[open]'))folderDialog();
    else notify(T('پنجرهٔ باز را ببند و دوباره روی مرور بزن.','Close the current dialog and choose Browse again.'));
   }
   if(m?.type==='shelf'&&!wall){
    shelf=m;summaries=fromShelf();
    if(current('shelf'))renderShelf();
    if(dialog.open&&dialog.dataset.mode==='shelf')folderDialog();
    save();
   }
 });
 const act=(id,label,other='')=>'<button type="button" id="glass'+id+'" '+other+'>'+label+'</button>';
 const line=(k,label,max,min=0)=>'<label class="gs-range"><span>'+label+'</span><input type="range" dir="ltr" data-param="'+k+'" min="'+min+'" max="'+max+'" value="'+p.items[selected][k]+'"><output dir="ltr">'+p.items[selected][k]+'</output></label>';
 const chip=(k,label,yes)=>act(k,label,'aria-pressed="'+yes+'"');
 const list=(key,values,labels,value)=>{
  const label=key==='Target'?T('ویجت برای ویرایش','Widget to edit'):key==='Font'?T('قلم','Font'):T('منطقهٔ زمانی','Time zone')+' '+num(key.at(-1));
  return '<select dir="auto" aria-label="'+label+'" id="glass'+key+'">'+values.map((v,i)=>'<option value="'+tex(v)+'" '+(v===value?'selected':'')+'>'+tex(labels[i])+'</option>').join('')+'</select>';
 };
 const msg=()=>notify(T('چیدمان برای این دستگاه ذخیره شد.','Layout saved on this device.'));
 const colors=['#87f3ff','#ceff7a','#ffbb77','#f8a4c7','#cbb6ff','#f4f8ff'];
 function special(id){
  if(id==='clock')return '<div class="gs-pair">'+chip('Analog',T('عقربه‌ای','Analog'),p.analog)+chip('Twelve',T('۱۲ ساعته','12 hour'),p.h12)+'</div>';
  if(id==='calendar')return '<div class="gs-pair">'+chip('Follow',T('خودکار','Auto'),p.autoCal)+chip('Persian',T('شمسی','Persian'),!p.autoCal&&p.jalali)+chip('Gregorian',T('میلادی','Gregorian'),!p.autoCal&&!p.jalali)+'</div>';
  if(id==='note')return '<div class="gs-pair">'+act('ListNotes',T('فهرست','All notes')+' · '+num(p.notes.length))+act('NewNote',T('＋ یادداشت','＋ New note'))+'</div><textarea id="glassMemo" dir="auto" rows="3" maxlength="16000" spellcheck="false" autocomplete="off" aria-describedby="glassMemoHelp" placeholder="'+T('متن یادداشت','Write a note')+'">'+tex(p.note)+'</textarea><small id="glassMemoHelp">'+T('برای ویرایش روی متن دوبار بزن. یادداشت روی دسکتاپ دیده می‌شود. اطلاعات خصوصی ننویس.','Double-click text to edit. Visible on your desktop. Avoid private information.')+'</small>';
  if(id==='groups')return act('Groups',T('مدیریت گروه‌ها','Manage groups'),'class="gs-wide" '+(!host?'disabled':''))+'<small>'+T('برنامه، میان‌بر یا پوشه را روی گروه رها کن. تنها نشانی ذخیره می‌شود. گروه‌ها در همهٔ چیدمان‌ها مشترک‌اند.','Drop an app, shortcut or folder on a group. Only local references are saved. Groups are shared across layouts.')+'</small>';
  if(id==='stats')return '<small>'+T('مصرف کل سیستم و وضعیت باتری از ویندوز خوانده می‌شود.','Live CPU, memory and battery readings from Windows.')+'</small>';
  if(id==='focus')return '<div class="gs-pair">'+act('Start',S.end?T('مکث','Pause'):S.remain?T('ادامه','Resume'):T('شروع','Start'))+act('ResetTimer',T('از اول','Reset'))+'</div><small>'+T('زمان تمرکز با جزایر آسمانی مشترک است.','Shares the Skyhaven focus timer.')+'</small>';
  if(id==='zones')return '<div class="gs-pair">'+[1,2].map(n=>list('Zone'+n,M.zones,M.zones.map(tzLabel),p['zone'+n])).join('')+'</div>';
  if(id==='shelf')return act('Folder',icon('shelf')+T('انتخاب و مرور پوشه','Choose and browse folder'),'class="gs-wide" '+(!host?'disabled':''))+'<small>'+T('دسترسی فقط برای این اجرا و با انتخاب خودت.','Folder access is optional and lasts for this session.')+'</small>';
  return '';
 }
 function drawPanel(){
  if(!edit)return;
  const focus=panel.contains(document.activeElement)?document.activeElement:null;
  const selector=focus?.id?'#'+focus.id:focus?.dataset.toggle?'[data-toggle="'+focus.dataset.toggle+'"]':focus?.dataset.tone?'[data-tone="'+focus.dataset.tone+'"]':null;
  const a=p.items[selected], y=panel.scrollTop;
  const options=db.list.map((x,i)=>'<option value="'+i+'" '+(i===db.current?'selected':'')+'>'+tex(x.name)+'</option>').join('');
  panel.innerHTML=`
  <div class="gs-header"><strong>${T('ویجت‌های شیشه‌ای','Glass widgets')}</strong>${act('Done',ico('tick')+T('قفل و پایان','Lock & done'))}</div>
  <div class="gs-body">
   <div class="gs-pair"><select id="glassLayouts" aria-label="${T('چیدمان‌ها','Layouts')}">${options}</select>${act('New',T('＋ ذخیره با نام','＋ Save as'))}${act('Manage','•••','aria-label="'+T('مدیریت چیدمان','Manage layout')+'"')}</div>
   <div class="gs-catalog">${M.ids.map(id=>'<button type="button" aria-pressed="'+current(id)+'" data-toggle="'+id+'">'+icon(id)+title(id)+'</button>').join('')}
   ${act('Tidy',T('چینش مرتب','Tidy up'),p.on.length<2?'disabled':'')}${act('Hide',ico('power')+T('خاموش','Hide all'),!p.on.length?'disabled':'')}</div>
   ${chip('Direct',T('کنترل روی دسکتاپ','Desktop controls')+' · '+(p.direct?T('روشن','On'):T('خاموش','Off')),p.direct)}
   <small>${p.direct?T('برای تغییر اندازه روی قاب دوبار بزن. برای دسترسی به آیکون‌های زیر کارت‌ها، کنترل را خاموش کن.','Double-click a frame to resize. Turn controls off to reach icons underneath.'):T('کارت‌ها پشت آیکون‌ها هستند. برای کار با آن‌ها روی دسکتاپ، کنترل را روشن کن.','Cards appear behind icons. Turn controls on to use them on the desktop.')}</small>
   ${p.on.length?`<div class="gs-selected"><span>${T('تنظیمات','Customize')}</span>${list('Target',p.on,p.on.map(title),selected)}</div>
   ${special(selected)}
   ${act('Dimensions',T('اندازه','Size')+' <bdi dir="ltr">'+a.width+' × '+a.height+'</bdi>','class="gs-wide"')}
   <div class="gs-palette" dir="ltr">${colors.map(c=>'<button aria-pressed="'+(a.tone===c)+'" type="button" data-tone="'+c+'" style="--c:'+c+'" aria-label="'+c+'"></button>').join('')}<input type="color" id="glassColor" value="${a.tone}" aria-label="${T('رنگ دلخواه','Custom colour')}"></div>
   ${line('opacity',T('تیرگی','Tint'),95)}
   ${line('blur',T('ماتی','Frost'),34)}
   ${line('halo',T('نور نئون','Neon'),100)}
   ${line('curve',T('گردی','Corners'),54)}
   ${line('scale',T('مقیاس','Scale'),165,65)}
   <div class="gs-pair">${chip('Frame',T('قاب','Frame'),a.frame)}${list('Font',[0,1,2,3],T(['وزیرمتن','ساده','تک‌فاصله','کلاسیک'],['Vazirmatn','Clean','Mono','Classic']),a.font)}</div>
   <div class="gs-pair">${act('CopyStyle',T('سبک برای همه','Style all'))}${act('Reset',T('بازنشانی ویجت','Reset widget'))}</div>`:'<div class="gs-empty">'+T('با انتخاب یک ویجت آن را اضافه کن.','Select a widget to add it.')+'</div>'}
   <small>${T('رایگان • ذخیرهٔ خودکار روی دستگاه','Free • Saved automatically on this device')}</small>
  </div>`;
  panel.scrollTop=y;
  if(selector)(panel.querySelector(selector+':enabled')||panel.querySelector('[data-toggle]'))?.focus({preventScroll:true});
 }
 function repaint(saving=true){
  if(!current(selected))selected=p.on[0]||'clock';
  drawLayer();drawPanel();if(saving)return save();
 }
 function mode(v){
  if(v&&deferred){
   deferred=false;p=db.list[db.current]=M.layout({},en());selected=p.on[0];
  }
  edit=v;document.documentElement.classList.toggle('glassEditing',edit);panel.hidden=!edit;
  open.setAttribute('aria-expanded',edit);
  const savedOk=repaint();
  if(edit){panel.scrollTop=0;$('#glassDone').focus()}
  else{panel.replaceChildren();open.focus();if(savedOk)msg()}
 }
 function activate(id){
   if(selected===id)return;
   nodes[selected].classList.remove('selected');selected=id;nodes[id].classList.add('selected');
   drawPanel();
 }
 function language(){
  open.innerHTML=icon('glass')+'<span>'+T('ویجت‌ها','Widgets')+'</span>';tip(open,T('ویجت‌های شیشه‌ای','Glass widgets'));
 }
 function profileDialog(create){
  dialog.dataset.mode='layout';
  const heading=create?T('ذخیرهٔ چیدمان جدید','Save a new layout'):T('مدیریت چیدمان','Manage layout');
  dialog.innerHTML='<form id="glassNameForm"><h2 id="glassTitle">'+heading+'</h2><p>'+T('این چیدمان شامل تنظیمات ویجت‌ها و یادداشت است.','Includes widget settings and the memo.')+'</p>'+
   '<input id="glassName" dir="auto" maxlength="32" required autocomplete="off" aria-label="'+heading+'" value="'+tex(create?'':p.name)+'" placeholder="'+T('نام چیدمان','Layout name')+'"><small id="glassError" role="alert"></small><div class="gs-pair">'+
   (!create&&db.list.length>1?act('Remove',T('حذف','Delete')):'')+act('Dismiss',T('انصراف','Cancel'))+'<button type="submit" class="gs-primary">'+T('ذخیره','Save')+'</button></div></form>';
  dialog.showModal();const name=$('#glassName');name.select();name.focus();
  $('#glassNameForm').onsubmit=e=>{
   e.preventDefault();const clean=M.safeText(name.value,32).trim();
   if(!clean||db.list.some((x,i)=>(create||db.current!==i)&&x.name.toLowerCase()===clean.toLowerCase())){
    $('#glassError').textContent=T('یک نام تازه و غیرتکراری وارد کن.','Enter a unique name.');return;
   }
   if(create){db.list.push(M.layout(p,en()));db.current=db.list.length-1;p=db.list[db.current]}
   p.name=clean;dialog.close();repaint();
  };
  const remove=$('#glassRemove');
  if(remove)remove.onclick=()=>{
    if(!remove.dataset.confirm){remove.dataset.confirm='yes';remove.textContent=T('تأیید حذف','Confirm delete');return}
    db.list.splice(db.current,1);db.current=0;p=db.list[0];dialog.close();repaint()
  };
 }
 function folderDialog(){
  dialog.dataset.mode='shelf';
  let message=T('یک پوشهٔ محلی انتخاب کن. نام‌ها برای این اجرا فقط در پنل نشان داده می‌شوند. روی پس‌زمینه فقط تعداد دیده می‌شود.','Choose a local folder. Names stay in this panel for this session. Only counts appear on your wallpaper.');
  if(shelf.state==='error')message=T('خواندن پوشه ممکن نیست. یک پوشهٔ محلی دیگر انتخاب کن.','Cannot read the folder. Please select a different local folder.');
  if(shelf.state==='loading')message=T('در حال بررسی…','Reading…');
  if(shelf.state==='ready')message=(shelf.truncated?T('۴۰۰ مورد اول','First 400 entries'):num(shelf.rows.length)+T(' مورد',' items'))+' · '+T('هر ردیف را برای نمایش در اکسپلورر انتخاب کن.','Select an item to show it in Explorer.');
  dialog.innerHTML='<div class="gs-header"><h2 id="glassTitle">'+T('دسته‌بندی پوشه','Folder groups')+'</h2>'+act('Dismiss',T('بستن','Close'))+'</div><p>'+message+'</p>'+
   '<div class="gs-pair">'+act('Pick',T('انتخاب پوشه','Choose folder'),'class="gs-primary"')+act('Refresh',T('تازه‌سازی','Refresh'),shelf.state!=='ready'?'disabled':'')+act('Clear',T('قطع دسترسی','Disconnect'),shelf.state==='empty'?'disabled':'')+'</div><div id="gs-rows"></div>';
  groupKeys.forEach((g,i)=>{
   const rows=shelf.rows.filter(x=>x.group===g);if(!rows.length)return;
   const box=document.createElement('details'),head=document.createElement('summary');head.textContent=groupLabels()[i]+' · '+num(rows.length);box.append(head);
   for(const row of rows){
    const button=document.createElement('button');button.type='button';button.textContent=M.safeText(row.name,320);button.dir='auto';
    button.onclick=()=>bridge('glassFolder',{action:'reveal',id:row.id});box.append(button)
   }
   $('#gs-rows').append(box);
  });
  if(!dialog.open)dialog.showModal();
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()});
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='glassDismiss')dialog.close();
  if(['glassPick','glassClear','glassRefresh'].includes(b.id))bridge('glassFolder',{action:b.id.slice(5).toLowerCase()});
 });
 panel.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.toggle){
    if(current(d.toggle))p.on=p.on.filter(x=>x!==d.toggle);
    else{p.on.push(d.toggle);selected=d.toggle;if(['note','groups','focus','shelf'].includes(selected))p.direct=true;M.makeRoom(p,selected)}
  }else if(d.tone)p.items[selected].tone=d.tone;
  else switch(b.id){
   case 'glassDone':mode(false);return;
   case 'glassNew':profileDialog(true);return;
   case 'glassManage':profileDialog(false);return;
   case 'glassDirect':p.direct=!p.direct;break;
   case 'glassTidy':if(!M.tidy(p)){notify(T('فضا کافی نیست. اندازهٔ برخی کارت‌ها را کوچک کن.','Not enough space. Try smaller widgets.'));return}break;
   case 'glassListNotes':window.DeskNotes.open(api(),'list');return;
   case 'glassNewNote':window.DeskNotes.open(api(),'new');return;
   case 'glassGroups':window.DeskGroups.open(api());return;
   case 'glassDimensions':dimensions(selected);return;
   case 'glassFolder':folderDialog();return;
   case 'glassHide':p.on=[];break;
   case 'glassAnalog':p.analog=!p.analog;break;
   case 'glassTwelve':p.h12=!p.h12;break;
   case 'glassFollow':p.autoCal=true;break;
   case 'glassPersian':p.autoCal=false;p.jalali=true;break;
   case 'glassGregorian':p.autoCal=false;p.jalali=false;break;
   case 'glassFrame':p.items[selected].frame=!p.items[selected].frame;break;
   case 'glassStart':command(timerAction());return;
   case 'glassResetTimer':command('reset');return;
   case 'glassReset':p.items[selected]=M.layout().items[selected];break;
   case 'glassCopyStyle':for(const i of M.ids)for(const k of Object.keys(M.base))if(k!=='scale')p.items[i][k]=p.items[selected][k];break;
   default:return;
  }
  repaint()
 });
 panel.addEventListener('input',e=>{
  const b=e.target,id=selected,a=p.items[id];
  if(b.id==='glassMemo'){
   p.note=M.safeText(b.value,16000);p.notes.find(x=>x.id===p.noteId).text=p.note;
   nodes.note.querySelector('p').textContent=p.note;save();return;
  }
  if(b.id==='glassColor'){
   a.tone=b.value;panel.querySelectorAll('[data-tone]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tone===a.tone));
  }else if(b.dataset.param){
   a[b.dataset.param]=Number(b.value);b.nextElementSibling.textContent=b.value;
  }else return;
  theme(id,nodes[id]);place(id,nodes[id]);
 });
 panel.addEventListener('change',e=>{
   const b=e.target;
   switch(b.id){
    case 'glassLayouts':db.current=Number(b.value);p=db.list[db.current];selected=p.on[0]||'clock';break;
    case 'glassTarget':activate(b.value);return;
    case 'glassFont':p.items[selected].font=Number(b.value);break;
    case 'glassZone1':p.zone1=b.value;break;
    case 'glassZone2':p.zone2=b.value;break;
    default:if(b.dataset.param==='scale'){M.makeRoom(p,selected);place(selected,nodes[selected])}save();return;
   }
   repaint();
 });
 const constrain=v=>Math.max(0,Math.min(1,v));
 const ignore='button,input,textarea,select,[data-note-action],[data-group-action]';
 function dimensions(id){
  if(!current(id)||dialog.open)return;
  window.DeskSize.open(api(),id,title(id),()=>place(id,nodes[id]));
 }
 for(const [id,n] of Object.entries(nodes)){
  n.ondblclick=e=>{
   if((!edit&&!cards)||full||e.target.closest(ignore))return;
   e.preventDefault();dimensions(id);
  };
  n.onpointerdown=e=>{
    if((!edit&&!cards)||full||e.button!==0||drag||e.target.closest(ignore))return;e.preventDefault();
    if(edit)activate(id);n.focus({preventScroll:true});const a=p.items[id];
    drag={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,a:a.x,b:a.y};
    n.setPointerCapture(e.pointerId);
  };
  n.onpointermove=e=>{
   if(!drag||drag.id!==id||drag.pointer!==e.pointerId)return;
   const a=p.items[id],pos=M.position(id,a,layer.clientWidth,layer.clientHeight);
   a.x=constrain(drag.a+(e.clientX-drag.x)/(pos.ax||1));a.y=constrain(drag.b+(e.clientY-drag.y)/(pos.ay||1));place(id,n)
  };
  n.onlostpointercapture=()=>{if(drag?.id===id){drag=null;save()}};
  n.onkeydown=e=>{
   if((!edit&&!cards)||full||e.target!==n)return;
   if(e.key==='Enter'){dimensions(id);return}
   if(!e.key.startsWith('Arrow'))return;e.preventDefault();if(edit)activate(id);
   const a=p.items[id],diff=e.shiftKey?.05:.01;
   a.x=constrain(a.x+(e.key==='ArrowRight'?diff:e.key==='ArrowLeft'?-diff:0));
   a.y=constrain(a.y+(e.key==='ArrowDown'?diff:e.key==='ArrowUp'?-diff:0));place(id,n);save();
  }
 }
 if(!wall&&!cards){
  open.onclick=()=>mode(!edit);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&edit&&!full&&!dialog.open&&!document.querySelector('dialog[open]')){mode(false);e.stopImmediatePropagation()}},true);
  new MutationObserver(()=>{if(prevLang!==S.lang){prevLang=S.lang;language();repaint(false)}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  language();save();
 }
 setInterval(()=>{
   if((wall||cards)&&S.lang!==prevLang){prevLang=S.lang;drawLayer()}
   tick();
 },1000);
 drawLayer();
})();
