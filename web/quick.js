'use strict';
// Buttons in the editor and the clipped desktop layer. The wallpaper stays passive.
(()=>{
 const find=(node,key)=>node.querySelector('[data-quick="'+key+'"]');
 function button(key,label,caption,handler,pressed){
  const b=document.createElement('button');
  b.type='button';b.dataset.quick=key;b.textContent=caption;
  b.setAttribute('aria-label',label);b.title=label;
  if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
  b.onclick=handler;
  return b;
 }
 function change(node,api,key,value){
  if(!api.isCurrent())return;
  const active=find(node,key)===document.activeElement;
  api.p[key]=value;
  api.repaint();
  if(active)find(node,key)?.focus({preventScroll:true});
 }
 function clock(node,api){
  const {p,T}=api;
  const commands=document.createElement('div');
  commands.className='dq-dial';commands.dir=T('rtl','ltr');
  commands.append(
   button('analog',T('ساعت عقربه‌ای','Analog clock'),T('عقربه‌ای','Dial'),()=>change(node,api,'analog',!p.analog),p.analog),
   button('h12',T('قالب ۱۲ ساعته','12-hour format'),T('۱۲ ساعته','12 h'),()=>change(node,api,'h12',!p.h12),p.h12)
  );
  node.querySelector('.timeCopy').append(commands);
 }
 // Navigate from the current local month. glass.calendar uses the selected
 // calendar's day numbers to cross month and year boundaries at local noon.
 let monthOffset=0,calendarKey='';
 function navigation(node,api,now){
  const {p,T,calendar}=api,lang=T('fa','en');
  const view=JSON.stringify([p.name,p.autoCal,p.jalali,lang]);
  if(view!==calendarKey){calendarKey=view;monthOffset=0}
  if(find(node,'today'))return;
  if(monthOffset)calendar(now,monthOffset);
  const bar=document.createElement('div');
  bar.className='dq-month';
  const step=(key,label,text,delta)=>button(key,label,text,()=>{
   if(!api.isCurrent())return;
   const active=find(node,key)===document.activeElement;
   monthOffset=delta?Math.max(-1200,Math.min(1200,monthOffset+delta)):0;
   const date=new Date();
   calendar(date);
   navigation(node,api,date);
   if(active)find(node,key)?.focus({preventScroll:true});
  });
  bar.append(
   step('prev',T('ماه قبل','Previous month'),T('›','‹'),-1),
   step('today',T('بازگشت به ماه جاری','Go to current month'),T('امروز','Today'),0),
   step('next',T('ماه بعد','Next month'),T('‹','›'),1)
  );
  bar.firstChild.disabled=monthOffset<=-1200;
  bar.lastChild.disabled=monthOffset>=1200;
  node.querySelector('.g-top span').replaceWith(bar);
  node.querySelector('.g-top strong').setAttribute('aria-live','polite');
 }
 function zones(node,api){
  if(find(node,'zone1'))return;
  const {p,T,num}=api;
  for(const i of [1,2]){
   const key='zone'+i,select=document.createElement('select');
   select.dataset.quick=key;select.dir='ltr';
   select.setAttribute('aria-label',T('منطقهٔ زمانی ','Time zone ')+num(i));
   for(const zone of window.GlassModel.zones){
    const city=zone.split('/').pop().replaceAll('_',' ');
    select.add(new Option(city,zone));
   }
   select.value=p[key];select.title=p[key];
   select.onchange=()=>change(node,api,key,select.value);
   node.children[i-1].querySelector('span').replaceWith(select);
  }
 }
 // Keep two numbers in memory per window. Never request additional sampling.
 const peaks={cpu:null,ram:null};
 function sample(node,dialog){
  for(const key of ['cpu','ram']){
   const raw=node.querySelector('[data-glass-'+key+']')?.dataset.value;
   if(raw&&Number.isFinite(+raw))peaks[key]=Math.max(peaks[key]??0,+raw);
   if(dialog.open&&dialog.dataset.mode==='peaks'){
    const out=dialog.querySelector('[data-peak="'+key+'"]');
    const value=peaks[key]===null?'—':peaks[key]+'%';
    if(out&&out.textContent!==value)out.textContent=value;
   }
  }
 }
 function details(node,api){
  const {dialog,T}=api;
  if(dialog.open||!api.isCurrent())return;
  dialog.dataset.mode='peaks';
  dialog.innerHTML='<h2 id="glassTitle">'+T('بیشترین مصرف سیستم','Peak system usage')+'</h2>'+
   '<p>'+T('بالاترین درصدهای مشاهده‌شده در این پنجره از زمان شروع نمایش یا آخرین بازنشانی.','Highest readings seen in this window since monitoring began or the last reset.')+'</p>'+
   '<div class="dq-values" dir="ltr"><div>CPU <strong data-peak="cpu"></strong></div><div>RAM <strong data-peak="ram"></strong></div></div><div class="gs-pair"></div>';
  const reset=button('clearPeaks',T('بازنشانی بیشینه‌ها','Reset peaks'),T('بازنشانی','Reset peaks'),()=>{
   peaks.cpu=peaks.ram=null;sample(node,dialog);
  });
  const close=button('closePeaks',T('بستن','Close'),T('بستن','Close'),()=>dialog.close());
  close.className='gs-primary';
  dialog.querySelector('.gs-pair').append(reset,close);
  dialog.showModal();sample(node,dialog);close.focus();
 }
 function render(id,node,api){
  if(id==='clock')clock(node,api);
  if(id==='stats'){
   const {T}=api;
   const foot=document.createElement('div');
   foot.className='dq-stats';
   foot.append(node.querySelector('.g-power'),button('stats',T('نمایش بیشترین مصرف','Show peak usage'),T('بیشینه','Peaks'),()=>details(node,api)));
   node.append(foot);
  }
 }
 function tick(id,node,api,now){
  if(id==='calendar')navigation(node,api,now);
  if(id==='zones')zones(node,api);
  if(id==='stats')sample(node,api.dialog);
 }
 window.DeskQuick={render,tick};
})();
