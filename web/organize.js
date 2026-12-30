'use strict';
(()=>{
 const button=(action,label,cls='')=>'<button type="button" class="'+cls+'" data-group-action="'+action+'">'+label+'</button>';
 window.DeskSize={open(api,id,label){
  const {p,dialog:d,T,save,repaint}=api, a=p.items[id], limits=GlassModel.dimensions(id);
  const old={width:a.width,height:a.height,linked:a.linked,x:a.x,y:a.y},ratio=()=>Number(w.value)/Number(h.value);
  const field=(k,l,min,max)=>'<label>'+l+'<input autocomplete="off" type="number" dir="ltr" id="ds-'+k+'" min="'+min+'" max="'+max+'" required value="'+a[k]+'"><small dir="ltr">'+min+' – '+max+'</small></label>';
  d.dataset.mode='size';
  d.innerHTML='<form class="ds-form"><h2 id="glassTitle">'+T('اندازهٔ ','Resize ')+label+'</h2><p>'+T('اندازه بر اساس چیدمان ۱۲۸۰ × ۷۲۰ است و با نمایشگر هماهنگ می‌شود.','Sizes use the 1280 × 720 layout and adapt to the display.')+'</p><div class="ds-pair">'+
   field('width',T('عرض','Width'),limits.minWidth,limits.maxWidth)+field('height',T('ارتفاع','Height'),limits.minHeight,limits.maxHeight)+'</div>'+
   '<label class="ds-link"><input id="ds-lock" type="checkbox" '+(old.linked?'checked':'')+'>'+T('حفظ نسبت عرض و ارتفاع','Keep proportions')+'</label><div class="gs-pair">'+button('default',T('پیش‌فرض','Default'))+button('cancel',T('انصراف','Cancel'))+'<button type="submit" class="gs-primary" id="ds-save">'+T('ذخیره','Save')+'</button></div></form>';
  const w=$('#ds-width'),h=$('#ds-height'),lock=$('#ds-lock');
  let r=ratio();
  lock.onchange=()=>{if(lock.checked&&w.checkValidity()&&h.checkValidity())r=ratio()};
  w.oninput=()=>{if(lock.checked&&w.value)h.value=Math.round(Number(w.value)/r)};
  h.oninput=()=>{if(lock.checked&&h.value)w.value=Math.round(Number(h.value)*r)};
  d.querySelector('[data-group-action=default]').onclick=()=>{w.value=limits.width;h.value=limits.height;r=ratio()};
  d.querySelector('[data-group-action=cancel]').onclick=()=>d.close();
  d.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   if(!api.isCurrent()){d.close();api.notify(T('چیدمان تغییر کرده. دوباره تلاش کن.','Layout changed. Try again.'));return}
   Object.assign(a,{width:w.valueAsNumber,height:h.valueAsNumber,linked:lock.checked});
   GlassModel.makeRoom(p,id);
   if(!save()){Object.assign(a,old);return}
   d.close();repaint(false);
  };
  d.showModal();w.focus();w.select();
 }};
 let groups=[],active='',card=null,context=null,formApi=null,drag=null,requested=false,pendingNew=false;
 const selected=()=>groups.find(g=>g.id===active)||groups[0];
 function send(action,props={}){
  if(!host)return;
  bridge('groups',{action,groupId:active,...props});
 }
 function statusText(T,status){
  return ({
   partial:T('بعضی موارد تکراری یا پشتیبانی‌نشده بودند.','Some items were duplicates or unsupported.'),
   unsupported:T('فقط پوشه، برنامهٔ exe یا میان‌بر محلی بدون آرگومان پذیرفته می‌شود.','Use a local folder, .exe or a simple .lnk without arguments.'),
   duplicate:T('این نام یا مورد در گروه وجود دارد.','That name or item already exists.'),
   missing:T('مقصد پیدا نشد. آن را دوباره اضافه کن.','Destination missing. Add the item again.'),
   invalid:T('این تغییر معتبر نیست.','This change is not valid.'),
   limit:T('حداکثر ۳۲ گروه و ۱۰۰ مورد در هر گروه.','Up to 32 groups and 100 items per group.'),
   error:T('تغییر ذخیره نشد. دوباره تلاش کن.','Could not save this change. Try again.'),
   unavailable:T('دسترسی به گروه‌ها ممکن نیست.','Could not read the group library.')
  })[status]||'';
 }
 const glyph=kind=>'<svg viewBox="0 0 32 32" aria-hidden="true">'+(kind==='folder'?'<path fill="#fcb256" d="M2 9a4 4 0 0 1 4-4h7l4 4h9a4 4 0 0 1 4 4v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z"/><rect x="2" y="12" width="28" height="15" rx="3" fill="#ffda8a"/>':'<rect x="3" y="3" width="26" height="26" rx="7" fill="'+(kind==='shortcut'?'#b9a2ff':'#8de6ed')+'"/><path fill="none" stroke="#132544" stroke-width="2.4" d="'+(kind==='shortcut'?'M9 23 22 10m-11 0h11v11':'M9 10h6m2 0h6M9 16h6m2 0h6M9 22h6m2 0h6')+'"/>')+'</svg>';
 function tabs(api){
  const {tex,num}=api;
  return '<div class="dg-tabs" data-group-action="scroll">'+groups.map(g=>'<button data-group-action="select" data-gid="'+tex(g.id)+'" aria-pressed="'+(g.id===active)+'"><bdi>'+tex(g.name)+'</bdi><small>'+num(g.items.length)+'</small></button>').join('')+'</div>';
 }
 function showCard(){
  if(!context||!card||card.hidden)return;
  const {T,tex,wall}=context,g=selected();
  card.innerHTML='<div class="g-top"><strong>'+T('گروه‌های من','My groups')+'</strong><span>'+button('new','＋')+button('manage','•••')+'</span></div>';
  if(!g||wall){
   const message=wall?T('کنترل روی دسکتاپ را در بخش ویجت‌ها روشن کن.','Enable Desktop controls in Widgets.'):T('گروه بساز و برنامه یا پوشه را روی آن بکش.','Create a group, then drop apps or folders here.');
   card.innerHTML+='<div class="dg-empty">'+glyph('folder')+'<span>'+message+'</span></div>';
  }else{
   card.innerHTML+=tabs(context)+'<div class="dg-grid" data-group-action="scroll">'+g.items.map(item=>
    '<button draggable="true" data-group-action="open" data-item="'+tex(item.id)+'" title="'+tex(item.name)+'">'+glyph(item.kind)+'<bdi>'+tex(item.name)+'</bdi></button>').join('')+
    '<button data-group-action="manage" class="dg-more"><span>＋</span>'+T('افزودن','Add')+'</button></div>';
  }
  card.querySelector('[data-group-action=new]').ariaLabel=T('گروه جدید','New group');
  card.querySelector('[data-group-action=manage]').ariaLabel=T('مدیریت گروه‌ها','Manage groups');
  bind(card,context,false);
 }
 function selectTab(n){
  const tab=n.querySelector('[aria-pressed=true]');if(!tab)return;
  tab.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function showManager(api,mode='',removeId=''){
  const {dialog:d,T,tex}=api,g=selected();
  formApi=api;d.dataset.mode='groups';
  const y=d.querySelector('.dg-rows')?.scrollTop||0;
  let content='';
  if(!g||['new','rename'].includes(mode)){
   const txt=mode==='rename'?T('نام تازه','Rename group'):T('گروه جدید','New group');
   content='<form class="dg-create"><label>'+txt+'<input id="dg-name" maxlength="48" dir="auto" required autocomplete="off" placeholder="'+T('مثلاً ابزارهای کار','e.g. Studio tools')+'" value="'+(mode==='rename'?tex(g.name):'')+'"></label><button class="gs-primary">'+T('ذخیره','Save')+'</button></form>';
  }else if(mode==='delete'||mode==='remove'){
   content='<p>'+T('فقط از گروه‌ها برداشته شود؟ اصل برنامه یا پوشه روی دیسک باقی می‌ماند.','Remove from groups? The original stays on disk.')+'</p><div class="gs-pair">'+button('cancel',T('انصراف','Cancel'))+button('confirm',T('حذف','Remove'),'dg-red')+'</div>';
  }else{
   content=tabs(api)+'<div class="gs-pair">'+button('new',T('گروه جدید','New group'))+button('rename',T('تغییر نام','Rename'))+button('delete',T('حذف گروه','Delete group'),'dg-red')+'</div><div class="dg-rows">'+g.items.map((item,i)=>
   '<div draggable="true" class="dg-row" data-item="'+tex(item.id)+'">'+button('open',glyph(item.kind)+'<bdi>'+tex(item.name)+'</bdi>')+
   '<select data-group-action="move" aria-label="'+T('انتقال به گروه','Move to group')+'">'+groups.map(group=>'<option value="'+tex(group.id)+'" '+(group===g?'selected':'')+'>'+tex(group.name)+'</option>').join('')+'</select>'+
   button('up','↑')+button('down','↓')+button('remove','×','dg-red')+'</div>').join('')+'</div>'+
   '<div class="gs-pair">'+button('files',T('＋ برنامه یا میان‌بر','＋ App or shortcut'),'gs-primary')+button('folder',T('＋ پوشه','＋ Folder'))+'</div>';
  }
  d.innerHTML='<div class="gs-header"><h2 id="glassTitle">'+T('گروه‌های من','My groups')+'</h2>'+button('close',T('بستن','Done'))+'</div><p>'+T('پوشه، برنامه یا میان‌بر ساده را اینجا رها کن. برای انتقال، روی نام گروه بکش. فایل اصلی جابه‌جا نمی‌شود.','Drop folders, apps or simple shortcuts here. Drag onto a group to move a reference. Originals stay in place.')+'</p><section class="dg-body">'+content+'<small role="alert" class="dg-error"></small></section>';
  const body=d.querySelector('.dg-body');
  bind(body,api,true);
  if(!d.open)d.showModal();
  const rows=d.querySelector('.dg-rows');
  if(rows)rows.scrollTop=y;
  const name=$('#dg-name');
  if(name){
   name.focus();name.select();
   name.form.onsubmit=e=>{
    e.preventDefault();if(!name.value.trim())return;
    pendingNew=mode!=='rename';send(pendingNew?'create':'rename',{name:name.value.trim()});
   };
  }
  d.querySelector('[data-group-action=close]').onclick=()=>d.close();
  const confirm=d.querySelector('[data-group-action=confirm]');
  if(confirm)confirm.onclick=()=>send(mode,{id:removeId});
  selectTab(d);
 }
 function refresh(){
  showCard();
  if(formApi?.dialog.open&&formApi.dialog.dataset.mode==='groups')showManager(formApi);
  if(card&&!card.hidden&&!formApi?.dialog.open)selectTab(card);
 }
 function bind(el,api,manager){
  const {T}=api;
  el.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const act=b.dataset.groupAction,id=b.closest('[data-item]')?.dataset.item,g=selected();
   if(!act||act==='confirm'||act==='scroll')return;
   if(act==='select'){active=b.dataset.gid;refresh();return}
   if(act==='open'){if(e.detail<=1)send('open',{id});return}
   if(act==='up'||act==='down'){
    const index=g.items.findIndex(x=>x.id===id)+(act==='up'?-1:1);
    if(index>=0&&index<g.items.length)send('move',{id,target:active,index});return;
   }
   if(act==='files'||act==='folder'){send(act);return}
   showManager(api,act,id);
  };
  el.onchange=e=>{if(e.target.dataset.groupAction==='move')send('move',{id:e.target.closest('[data-item]').dataset.item,target:e.target.value,index:-1})};
  el.ondragstart=e=>{
   const item=e.target.closest('[data-item]');if(!item)return;
   drag={groupId:active,id:item.dataset.item};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-livingdesk-item','local');
  };
  el.ondragend=()=>{drag=null;el.classList.remove('dg-over')};
  el.ondragover=e=>{
   e.preventDefault();e.stopPropagation();
   e.dataTransfer.dropEffect=drag?'move':'copy';el.classList.add('dg-over');
  };
  el.ondragleave=e=>{if(!el.contains(e.relatedTarget))el.classList.remove('dg-over')};
  el.ondrop=e=>{
   e.preventDefault();e.stopPropagation();el.classList.remove('dg-over');
   if(!active){showManager(api,'new');return}
   const target=e.target.closest('[data-gid]')?.dataset.gid||active;
   if(drag){
    const row=e.target.closest('[data-item]')?.dataset.item;
    const index=groups.find(g=>g.id===target)?.items.findIndex(i=>i.id===row)??-1;
    send('move',{...drag,target,index});drag=null;return;
   }
   const files=Array.from(e.dataTransfer?.files||[]).slice(0,101);
   if(files.length&&host?.postMessageWithAdditionalObjects){
    try{host.postMessageWithAdditionalObjects({type:'groups',action:'drop',groupId:target},files);return}catch{}
   }
   const message=T('از دکمهٔ افزودن برنامه یا پوشه استفاده کن.','Use Add app or folder.');
   if(manager)el.querySelector('.dg-error').textContent=message;else api.notify(message);
  };
 }
 // File drops elsewhere never navigate the WebView, populate inputs or launch a link.
 for(const type of ['dragover','drop'])document.addEventListener(type,e=>{
  if(e.dataTransfer?.types.includes('Files')||e.dataTransfer?.types.includes('text/uri-list'))e.preventDefault();
 },true);
 host?.addEventListener('message',e=>{
  const m=e.data;if(m?.type!=='launchGroups'||!Array.isArray(m.groups))return;
  groups=m.groups;
  if(pendingNew&&m.status==='ok')active=groups.at(-1)?.id||'';
  pendingNew=false;active=selected()?.id||'';
  const api=context||formApi;if(!api)return;
  const message=statusText(api.T,m.status);
  if(!message||m.status==='partial')refresh();
  if(message){
   const dest=$('.dg-error');
   if(dest)dest.textContent=message;else api.notify(message);
  }
 });
 window.DeskGroups={
  render(n,api){
   card=n;context=api;
   if(!api.wall&&!requested){requested=true;send('list')}
   showCard();
  },open:api=>showManager(api)
 };
})();
