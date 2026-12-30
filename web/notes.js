'use strict';
(() => {
  const limit=16000,capacity=50;
  const glyph={
    list:'<path d="M8 6h12M8 12h12M8 18h12M3 6h.5M3 12h.5M3 18h.5"/>',
    new:'<path d="M5 12h14M12 5v14"/>',
    edit:'<path d="m4 15 11-11a3 3 0 0 1 4 4L8 19l-5 1zM13 6l4 4"/>',
    delete:'<path d="M3 6h18M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>'
  };
  function node(tag,cls,text){
    const element=document.createElement(tag);
    if(cls)element.className=cls;
    if(text!==undefined)element.textContent=text;
    return element;
  }
  function button(label,action,symbol,cls=''){
    const b=node('button','dn-btn '+cls);
    b.type='button';
    b.onclick=action;
    if(symbol){
      b.title=label;b.setAttribute('aria-label',label);
      b.innerHTML='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+glyph[symbol]+'</svg>';
    }else b.textContent=label;
    return b;
  }
  const all=p=>p.notes||[];
  const active=p=>all(p).find(n=>n.id===p.noteId)||all(p)[0];
  const empty=p=>all(p).length<2&&!active(p)?.text;
  // Use text geometry, rather than the whole scroll region, for double clicks.
  function hitsText(body,e){
    if(!body.textContent)return false;
    const r=document.createRange();
    r.selectNodeContents(body);
    return Array.from(r.getClientRects()).some(b=>e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom);
  }
  function render(n,api){
    const {p,T,num}=api, item=active(p);
    const previous=n.querySelector('p');
    const scroll=previous?.dataset.id===item?.id ? previous?.scrollTop||0 : 0;
    const head=node('div','dn-head');
    head.append(node('strong','',T('یادداشت','Notes')));
    const editable=Array.isArray(p.notes);
    // The passive wallpaper snapshot contains just the visible memo.
    if(editable){
      const tools=node('div','dn-tools');
      const labels={list:T('فهرست یادداشت‌ها','Notes list'),edit:T('ویرایش یادداشت','Edit note'),new:T('یادداشت تازه','New note')};
      for(const mode of ['list','edit','new']){
        const b=button(labels[mode],()=>open(api,mode),mode);
        b.dataset.noteAction=mode;
        if(mode==='list'&&all(p).length>1)b.append(node('span','',num(all(p).length)));
        tools.append(b);
      }
      head.append(tools);
    }
    const body=node('p','dn-text',item?.text??p.note??'');
    body.dir='auto';body.dataset.id=item?.id||'';
    body.dataset.placeholder=T('برای نوشتن دوبار کلیک کن…','Double-click to write…');
    if(editable){
      body.tabIndex=0;
      body.dataset.noteAction='text';
      body.setAttribute('aria-label',T('متن یادداشت، برای ویرایش Enter را بزن','Note text. Press Enter to edit'));
      body.title=T('روی متن دوبار کلیک کن تا ویرایش شود. روی جای خالی دوبار کلیک کن تا یادداشت تازه بسازی.','Double-click text to edit or blank space to add a note.');
      body.ondblclick=e=>{
        e.stopPropagation();
        open(api,hitsText(body,e)?'edit':'new');
      };
      body.onkeydown=e=>{
        e.stopPropagation();
        if(e.key==='Enter'){e.preventDefault();open(api,e.ctrlKey?'new':'edit')}
      };
    }
    n.replaceChildren(head,body);
    if(scroll)body.scrollTop=scroll;
  }
  const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').trim();
  function open(api,mode='list'){
    const {p,T,num,dialog,save,repaint,isCurrent}=api;
    if(!Array.isArray(p.notes)||dialog.open)return;
    const key=window.GlassModel.key;
    const read=()=>{try{return localStorage.getItem(key)}catch{return undefined}};
    const before=read();
    const error=node('small','dn-error');
    error.setAttribute('role','alert');
    let cancel=()=>dialog.close();
    dialog.dataset.mode='notes';
    const onCancel=e=>{e.preventDefault();cancel()};
    dialog.addEventListener('cancel',onCancel);
    dialog.addEventListener('close',()=>dialog.removeEventListener('cancel',onCancel),{once:true});
    function shell(title){
      error.textContent='';
      const h=node('div','dn-title'), label=node('h2','',title);
      label.id='glassTitle';
      h.append(label,button(T('بستن','Close'),()=>cancel(),'close'));
      dialog.replaceChildren(h);
    }
    function show(focus){
      if(!dialog.open)dialog.showModal();
      dialog.scrollTop=0;focus.focus({preventScroll:true});
    }
    function commit(notes,id){
      if((isCurrent&&!isCurrent())||read()!==before){
        error.textContent=T('چیدمان در پنجرهٔ دیگری تغییر کرد. متن را کپی کن و یادداشت را دوباره باز کن.','The layout changed in another window. Copy your text and reopen the note.');
        return;
      }
      const old={notes:p.notes,noteId:p.noteId,note:p.note};
      Object.assign(p,{notes,noteId:id,note:notes.find(n=>n.id===id)?.text||''});
      if(!save()){
        Object.assign(p,old);
        error.textContent=T('ذخیره نشد. متن را کپی کن و فضای خالی دستگاه را بررسی کن.','Could not save. Copy your text and check available storage.');
        return;
      }
      dialog.close();repaint(false);
    }
    function edit(current,back){
      const fresh=!current||empty(p);
      if(fresh&&all(p).length>=capacity){
        list();
        error.textContent=T('۵۰ یادداشت داری. برای افزودن یادداشت، یکی را از فهرست حذف کن.','You have 50 notes. Remove one from the list to add another.');
        return;
      }
      const title=fresh?T('یادداشت تازه','New note'):T('ویرایش یادداشت','Edit note');
      shell(title);
      const input=node('textarea','dn-input'),count=node('output','dn-count');
      input.id='deskNoteText';input.dir='auto';input.maxLength=limit;
      input.autocomplete='off';input.spellcheck=false;input.setAttribute('aria-label',title);
      input.placeholder=T('شروع به نوشتن کن…','Start typing…');
      input.value=current?.text||'';
      const original=input.value;
      const row=node('div','dn-meta');
      row.append(node('small','',T('روی دسکتاپ دیده می‌شود. از نوشتن اطلاعات خصوصی بپرهیز.','Visible on your desktop. Avoid private information.')),count);
      const footer=node('div','dn-footer');
      const cancelBtn=button(T('انصراف','Cancel'),()=>cancel());
      cancelBtn.id='deskNoteCancel';
      const saveBtn=button(T('ذخیره','Save'),()=>{
        const text=window.GlassModel.safeText(input.value,limit);
        if(!text.trim()){
          error.textContent=T('ابتدا متن یادداشت را بنویس.','Write something first.');
          input.focus();return;
        }
        const id=current?.id||crypto.randomUUID();
        const notes=fresh?[{id,text},...(empty(p)?[]:all(p))]:all(p).map(n=>n.id===id?{id,text}:n);
        if(notes.length>capacity){error.textContent=T('حداکثر ۵۰ یادداشت در هر چیدمان جا می‌گیرد.','A layout holds up to 50 notes.');return}
        commit(notes,id);
      },null,'gs-primary');
      saveBtn.id='deskNoteSave';saveBtn.title=T('ذخیره با Ctrl+Enter','Save with Ctrl+Enter');
      footer.append(cancelBtn,saveBtn);
      input.oninput=()=>{
        error.textContent='';
        count.textContent=num(input.value.length)+' / '+num(limit);
        cancelBtn.removeAttribute('data-confirm');
        cancelBtn.textContent=T('انصراف','Cancel');
      };
      input.oninput();
      input.onkeydown=e=>{
        if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();saveBtn.click()}
      };
      cancel=()=>{
        if(input.value!==original&&!cancelBtn.dataset.confirm){
          cancelBtn.dataset.confirm='yes';
          cancelBtn.textContent=T('دور انداختن تغییرات','Discard changes');
          error.textContent=T('تغییرات ذخیره نشده‌اند. برای لغو، دوباره تأیید کن.','Unsaved changes. Confirm again to discard them.');
          cancelBtn.focus();return;
        }
        if(back)back();else dialog.close();
      };
      dialog.append(input,row,error,footer);
      show(input);
      input.setSelectionRange(input.value.length,input.value.length);
    }
    function list(query=''){
      shell(T('فهرست یادداشت‌ها','Notes list'));
      cancel=()=>dialog.close();
      const tools=node('div','dn-search'),search=node('input','dn-input');
      search.type='search';search.id='deskNoteSearch';search.dir='auto';
      search.placeholder=T('جست‌وجو در متن…','Search notes…');search.autocomplete='off';
      search.setAttribute('aria-label',search.placeholder);
      search.value=query;
      const add=button(T('＋ تازه','＋ New'),()=>edit(null,()=>list(search.value)),null,'gs-primary');
      add.dataset.noteAction='new';
      tools.append(search,add);
      const entries=node('div','dn-notes');
      function populate(){
        const term=normalize(search.value);
        entries.replaceChildren();
        const matching=empty(p)?[]:all(p).filter(n=>!term||normalize(n.text).includes(term));
        if(!matching.length)entries.append(node('p','',empty(p)?T('هنوز یادداشتی نداری.','No notes yet.'):T('چیزی پیدا نشد.','No matching notes.')));
        for(const note of matching){
          const row=node('div','dn-row'),isActive=note.id===p.noteId;
          const preview=button('',()=>commit(all(p),note.id),null,'dn-preview');
          preview.setAttribute('aria-pressed',String(isActive));
          preview.title=isActive?T('روی دسکتاپ','On desktop'):T('نمایش روی دسکتاپ','Show on desktop');
          const snippet=node('span','',note.text.trim().slice(0,250)||T('بدون متن','Empty note'));
          snippet.dir='auto';preview.append(snippet);
          const change=button(T('ویرایش','Edit'),()=>edit(note,()=>list(search.value)),'edit');
          const remove=button(T('حذف','Delete'),()=>{
            const confirm=node('div','dn-row dn-confirm');
            confirm.append(node('span','',T('حذف شود؟','Delete note?')),button(T('انصراف','Cancel'),populate),
              button(T('حذف','Delete'),()=>{
                const next=all(p).filter(n=>n.id!==note.id);
                if(!next.length)next.push({id:crypto.randomUUID(),text:''});
                commit(next,isActive?next[0].id:p.noteId);
              },null,'dn-danger'));
            row.replaceWith(confirm);confirm.querySelector('button').focus();
          },'delete');
          row.append(preview,change,remove);entries.append(row);
        }
      }
      search.oninput=populate;populate();
      dialog.append(tools,entries,error);show(search);
    }
    if(mode==='list')list();else edit(mode==='edit'?active(p):null);
  }
  window.DeskNotes={render,open};
})();
