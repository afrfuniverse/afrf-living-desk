'use strict';
// node --test tools/desktop-ui.test.cjs with Playwright available on NODE_PATH.
// Optional PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH points to an existing test browser.
// This exercise uses isolated, temporary browser contexts, synthetic desktop
// events and local files. It cannot open an app, inspect a folder or go online.
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','web');
const site='https://livingdesk.example';
const groups=[
  {id:'g1',name:'Work <b>safe</b>',items:[{id:'a',kind:'app',name:'Tool.exe'},{id:'b',kind:'folder',name:'Books'}]},
  {id:'g2',name:'Home',items:[{id:'c',kind:'shortcut',name:'Example.lnk'}]}
];
let browser;
before(async()=>{browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined})});
after(async()=>{await browser?.close()});
async function desktop(t,layout,lang='en',withStudio=false){
  const context=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])});
  context.on('page',p=>p.on('pageerror',err=>errors.push(err.message)));
  await context.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin!==site||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  await context.addInitScript(({layout,lang,groups,withStudio})=>{
    if(location.hostname!=='livingdesk.example')return;
    if(!localStorage.getItem('afrf.glass.layouts.v1')){
      localStorage.setItem('living-desk.v1',JSON.stringify({lang}));
      localStorage.setItem('afrf.glass.layouts.v1',JSON.stringify({current:0,list:[layout]}));
    }
    const cards=location.pathname.endsWith('/desk.html');
    if(!cards&&(!withStudio||!location.pathname.endsWith('/index.html')))return;
    const host=new EventTarget();
    // Only relay timer commands and requests to open the studio folder dialog.
    // Production scripts own the clock, folder summaries and storage updates.
    const relay=withStudio?new BroadcastChannel('test-studio'):null;
    if(!cards)relay.onmessage=e=>host.dispatchEvent(new MessageEvent('message',{data:e.data}));
    window.eventsFromDesk=[];
    window.sendGroups=(data,status='ok')=>host.dispatchEvent(new MessageEvent('message',{data:{type:'launchGroups',groups:data,status}}));
    host.postMessage=msg=>{
      window.eventsFromDesk.push(msg);
      if(cards&&msg.type==='timerCommand')relay?.postMessage(msg);
      if(cards&&msg.type==='glassFolder'&&msg.action==='browse')relay?.postMessage({type:'browseShelf'});
      if(msg.type==='groups'&&msg.action==='list')queueMicrotask(()=>window.sendGroups(groups));
    };
    host.postMessageWithAdditionalObjects=(msg,files)=>host.postMessage({...msg,names:files.map(f=>f.name)});
    window.chrome??={};
    window.chrome.webview=host;
  },{layout,lang,groups,withStudio});
  const page=await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(site+'/desk.html');
  return {
    page,
    saved:()=>page.evaluate(()=>JSON.parse(localStorage.getItem(GlassModel.key)).list[0]),
    lastCommand:()=>page.evaluate(()=>eventsFromDesk.filter(m=>m.type==='groups').at(-1))
  };
}
for(const lang of ['en','fa'])test('desktop Focus shares start, pause, resume, reset and completion with the studio ('+lang+')',async t=>{
  const {page,saved}=await desktop(t,{on:['focus','note'],direct:true,note:'Plan'},lang,true);
  const studio=await page.context().newPage();
  studio.setDefaultTimeout(5000);
  await studio.goto(site+'/index.html');
  await studio.click('#glassOpen');
  const toggle=page.locator('[data-timer-action="toggle"]');
  const [start,pause,resume]=lang==='en'?['Start','Pause','Resume']:['شروع','مکث','ادامه'];
  const state=()=>studio.evaluate(()=>JSON.parse(localStorage.getItem('living-desk.v1')));
  const checkLabels=async label=>{
    for(const [tab,selector] of [[page,'[data-timer-action="toggle"]'],[studio,'#glassStart']]){
      await tab.waitForFunction(([selector,label])=>{
        const el=document.querySelector(selector);
        return el&&(el.getAttribute('aria-label')||el.textContent).includes(label);
      },[selector,label]);
    }
  };
  await checkLabels(start);
  const layout=await saved();
  await page.click('[data-timer-action="duration"]');
  await page.selectOption('#deskMinutes','5');
  await page.click('#deskSetMinutes');
  await studio.waitForFunction(()=>JSON.parse(localStorage.getItem('living-desk.v1')).mins===5);
  await toggle.tap();
  await checkLabels(pause);
  const started=await state();
  assert.ok(started.end>0);
  // Delayed duplicates and duration changes during a session must be harmless.
  await studio.evaluate(()=>{
    for(const action of ['start','duration'])window.chrome.webview.dispatchEvent(
      new MessageEvent('message',{data:{type:'timerCommand',action,minutes:25}}));
  });
  assert.equal((await state()).end,started.end);
  assert.equal((await state()).mins,5);
  await toggle.click();
  await checkLabels(resume);
  const paused=await state();
  assert.equal(paused.end,0);
  assert.ok(paused.remain>0&&paused.remain<=300000);
  await page.reload();
  await checkLabels(resume);
  await toggle.press('Enter');
  await checkLabels(pause);
  assert.equal((await state()).remain,0);
  await toggle.click();
  await checkLabels(resume);
  await page.click('[data-timer-action="reset"]');
  await checkLabels(start);
  const reset=await state();
  assert.equal(reset.end,0);
  assert.equal(reset.remain,0);
  assert.equal(reset.mins,5);
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.deepEqual((await saved()).items.focus,layout.items.focus);

  // Studio changes and an expired session must never dismiss an in-progress note.
  await page.click('.dn-tools [data-note-action="edit"]');
  await page.fill('#deskNoteText','Unfinished note');
  await studio.click('#glassStart');
  await checkLabels(pause);
  const deadline=(await state()).end;
  await studio.clock.setFixedTime(new Date(deadline+100));
  await studio.evaluate(()=>{
    for(let i=0;i<2;i++)window.chrome.webview.dispatchEvent(new MessageEvent('message',{data:{type:'pulse'}}));
  });
  await checkLabels(start);
  assert.equal((await state()).level,1);
  assert.equal(await studio.evaluate(()=>eventsFromDesk.filter(m=>m.type==='finished').length),1);
  assert.equal(await page.inputValue('#deskNoteText'),'Unfinished note');
  assert.equal((await saved()).note,'Plan');
  await page.click('#deskNoteSave');
  assert.equal((await saved()).note,'Unfinished note');
  await studio.click('#glassDirect');
  await toggle.waitFor({state:'hidden'});
  await studio.click('#glassDirect');
  await toggle.waitFor({state:'visible'});
});
for(const lang of ['en','fa'])test('desktop clock, leap-month navigation, zones and usage peaks ('+lang+')',async t=>{
  const {page,saved}=await desktop(t,{on:['clock','calendar','stats','zones'],direct:true},lang);
  const quick=key=>page.locator('[data-quick="'+key+'"]');
  // February 29 and Esfand 30 are both immediately before a 31-day month.
  await page.clock.setFixedTime(new Date(lang==='en'?'2024-02-29T12:00:00':'2025-03-20T12:00:00'));
  await page.reload();
  const month=page.locator('[data-pane=calendar] .g-top strong');
  const heading=await month.textContent();
  assert.equal(await page.locator('.g-days .mark').textContent(),lang==='en'?'29':'۳۰');
  await quick('next').click();
  assert.notEqual(await month.textContent(),heading);
  assert.equal(await page.locator('.g-days b').count(),31);
  assert.equal(await page.locator('.g-days .mark').count(),0);
  await quick('prev').click();
  assert.equal(await month.textContent(),heading);
  await quick('prev').click();
  assert.notEqual(await month.textContent(),heading);
  await quick('today').click();
  assert.equal(await month.textContent(),heading);
  assert.equal(await page.locator('.g-days .mark').count(),1);
  await quick('analog').tap();
  await quick('h12').click();
  await quick('zone1').selectOption('Asia/Famagusta');
  await quick('zone2').selectOption('America/Los_Angeles');
  const profile=await saved();
  assert.ok(profile.analog&&profile.h12);
  assert.equal(profile.zone1,'Asia/Famagusta');
  assert.equal(profile.zone2,'America/Los_Angeles');
  await page.reload();
  assert.equal(await quick('analog').getAttribute('aria-pressed'),'true');
  assert.equal(await quick('h12').getAttribute('aria-pressed'),'true');
  assert.equal(await quick('zone1').inputValue(),profile.zone1);
  assert.equal(await quick('zone2').inputValue(),profile.zone2);
  const sample=(cpu,ram)=>page.evaluate(([cpu,ram])=>window.chrome.webview.dispatchEvent(
    new MessageEvent('message',{data:{type:'glassStats',cpu,ram}})),[cpu,ram]);
  await sample(75,63);
  await quick('stats').click();
  const peak=key=>page.locator('[data-peak="'+key+'"]').textContent();
  assert.equal(await peak('cpu'),'75%');
  assert.equal(await peak('ram'),'63%');
  await sample(11,83);
  await page.waitForFunction(()=>document.querySelector('[data-peak=ram]').textContent==='83%');
  assert.equal(await peak('cpu'),'75%');
  await quick('clearPeaks').click();
  assert.equal(await peak('cpu'),'11%');
  await quick('closePeaks').click();
  assert.equal(await page.locator('dialog[open]').count(),0);
});
test('desktop Folder sends explicit requests and only the studio gets filenames',async t=>{
  const {page}=await desktop(t,{on:['shelf'],direct:true},'en',true);
  const studio=await page.context().newPage();
  studio.setDefaultTimeout(5000);
  await studio.goto(site+'/index.html');
  const refresh=page.locator('[data-shelf-action=refresh]');
  const requests=()=>page.evaluate(()=>eventsFromDesk.filter(m=>m.type==='glassFolder'));
  assert.deepEqual(await requests(),[]);
  assert.equal(await refresh.count(),0);
  await page.tap('[data-shelf-action=pick]');
  const name='Synthetic hidden name.txt';
  const rows=[{id:1,group:'docs',name},{id:2,group:'folders',name:'Sample folder'}];
  const send=data=>studio.evaluate(data=>window.chrome.webview.dispatchEvent(new MessageEvent('message',{data})),data);
  await send({type:'shelf',state:'ready',rows});
  await refresh.waitFor();
  assert.deepEqual(await page.locator('.g-sums b').allTextContents(),['1','0','0','0','1','0']);
  await refresh.click();
  await page.click('[data-shelf-action=browse]');
  assert.deepEqual(await requests(),['pick','refresh','browse'].map(action=>({type:'glassFolder',action})));
  await studio.locator('#glassDialog[open] #gs-rows').waitFor();
  assert.ok((await studio.textContent('#gs-rows')).includes(name));
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.ok(!(await page.textContent('[data-pane=shelf]')).includes(name));
  assert.ok(!(await page.evaluate(()=>JSON.stringify(localStorage))).includes(name));
  await send({type:'shelf',state:'empty',rows:[]});
  await refresh.waitFor({state:'detached'});
  assert.equal(await page.locator('.g-sums').count(),0);
});
test('existing memo, wheel scrolling to the last line, double-click editing and creating, list, search and delete',async t=>{
  const {page,saved}=await desktop(t,{on:['note'],note:'Meeting at 4 pm'});
  const body=page.locator('.dn-text');
  assert.equal(await body.textContent(),'Meeting at 4 pm');
  await body.dblclick({position:{x:12,y:8}});
  assert.equal(await page.inputValue('#deskNoteText'),'Meeting at 4 pm');
  const long='First <em>Hi</em>\n'+'Example text '.repeat(400)+'\nLast line';
  await page.fill('#deskNoteText',long);
  await page.keyboard.press('Control+Enter');
  assert.equal(await body.textContent(),long);
  assert.equal(await body.locator('em').count(),0);
  assert.ok(await body.evaluate(el=>el.clientHeight<el.scrollHeight&&el.clientWidth===el.scrollWidth));
  await body.hover();
  await page.mouse.wheel(0,100000);
  await page.waitForFunction(()=>{const e=document.querySelector('.dn-text');return Math.abs(e.scrollHeight-e.scrollTop-e.clientHeight)<2});
  await page.tap('.dn-tools [data-note-action="new"]');
  await page.fill('#deskNoteText','Short');
  await page.click('#deskNoteSave');
  assert.equal((await saved()).notes.length,2);
  await body.dblclick({position:{x:112,y:30}});
  assert.equal(await page.inputValue('#deskNoteText'),'');
  await page.click('#deskNoteCancel');
  await page.click('.dn-tools [data-note-action="list"]');
  await page.fill('#deskNoteSearch','First');
  assert.equal(await page.locator('.dn-preview').count(),1);
  await page.click('.dn-preview');
  assert.equal((await saved()).note,long);
  await page.click('.dn-tools [data-note-action="list"]');
  await page.fill('#deskNoteSearch','Short');
  await page.click('.dn-row [aria-label="Delete"]');
  assert.equal((await saved()).notes.length,2);
  await page.click('.dn-danger');
  assert.equal((await saved()).notes.length,1);
  await page.reload();
  assert.equal(await body.textContent(),long);
});
test('Persian list search, discard confirmation and conflicting studio edits do not replace drafts',async t=>{
  const {page,saved}=await desktop(t,{on:['note'],note:'جلسهٔ بعدی ساعت پنج',items:{note:{width:255,height:122}}},'fa');
  assert.equal(await page.getAttribute('html','dir'),'rtl');
  await page.click('.dn-tools [data-note-action="new"]');
  await page.fill('#deskNoteText','یادداشت دوم');
  await page.click('#deskNoteSave');
  await page.click('.dn-tools [data-note-action="list"]');
  await page.fill('#deskNoteSearch','بعدي');
  assert.equal(await page.locator('.dn-preview').count(),1);
  await page.click('.dn-preview');
  assert.equal((await saved()).note,'جلسهٔ بعدی ساعت پنج');
  await page.click('.dn-tools [data-note-action="edit"]');
  await page.fill('#deskNoteText','متن تازه');
  const studio=await page.context().newPage();
  await studio.goto(site+'/index.html');
  await studio.click('#glassOpen');
  await studio.fill('#glassMemo','متن تازه‌تر');
  await page.click('#deskNoteSave');
  assert.ok(await page.isVisible('.dn-error'));
  assert.equal(await page.inputValue('#deskNoteText'),'متن تازه');
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#deskNoteCancel'));
  await page.keyboard.press('Escape');
  assert.equal((await saved()).note,'متن تازه‌تر');
  await studio.close();
  await page.click('.dn-tools [data-note-action="new"]');
  await page.fill('#deskNoteText','ذخیره نشد');
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('test quota')}});
  await page.click('#deskNoteSave');
  assert.ok(await page.isVisible('.dn-error'));
  assert.equal(await page.inputValue('#deskNoteText'),'ذخیره نشد');
  assert.equal((await saved()).note,'متن تازه‌تر');
});
test('limits, minimum size and narrow lists keep content readable',async t=>{
  const notes=Array.from({length:50},(_,i)=>({id:'m'+i,text:'n'+i}));
  const {page,saved}=await desktop(t,{on:['note'],notes,noteId:'m2',items:{note:{width:255,height:122}}});
  assert.ok(await page.locator('.dn-head').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.click('.dn-tools [data-note-action="new"]');
  assert.ok(await page.isVisible('.dn-error'));
  await page.locator('.dn-row [aria-label="Delete"]').last().click();
  await page.click('.dn-danger');
  assert.equal((await saved()).notes.length,49);
  assert.equal((await saved()).note,'n2');
  await page.click('.dn-tools [data-note-action="new"]');
  await page.fill('#deskNoteText','x'.repeat(16000));
  await page.click('#deskNoteSave');
  assert.equal((await saved()).note.length,16000);
  assert.equal((await saved()).notes.length,50);
  assert.ok(await page.locator('.dn-text').evaluate(el=>el.clientWidth===el.scrollWidth));
  await page.click('.dn-tools [data-note-action="list"]');
  await page.setViewportSize({width:320,height:400});
  assert.ok(await page.locator('#glassDialog').evaluate(el=>el.scrollWidth===el.clientWidth));
});
test('desktop double-click resizes independently, then proportionally, and respects cancel and bounds',async t=>{
  const {page,saved}=await desktop(t,{on:['note'],note:'Calendar'});
  const doubleClickTitle=()=>page.locator('[data-pane=note]').dblclick({position:{x:40,y:25}});
  await doubleClickTitle();
  await page.fill('#ds-width','400');
  await page.fill('#ds-height','200');
  await page.click('#ds-save');
  assert.equal((await saved()).items.note.height,200);
  assert.equal((await saved()).items.note.width,400);
  await doubleClickTitle();
  await page.check('#ds-lock');
  await page.fill('#ds-width','600');
  assert.equal(await page.inputValue('#ds-height'),'300');
  await page.click('#ds-save');
  await page.reload();
  assert.equal((await saved()).items.note.linked,true);
  await doubleClickTitle();
  await page.fill('#ds-height','5');
  await page.click('#ds-save');
  assert.ok(await page.isVisible('#ds-width'));
  await page.click('[data-group-action=cancel]');
  assert.equal((await saved()).items.note.width,600);
  assert.equal((await saved()).items.note.height,300);
});
test('group UI sends only explicit actions, serializes drop objects and confirms reference removal',async t=>{
  const {page,lastCommand}=await desktop(t,{on:['groups']});
  assert.equal((await lastCommand()).action,'list');
  assert.equal(await page.locator('.dg-tabs bdi').first().textContent(),groups[0].name);
  assert.equal(await page.locator('.dg-tabs bdi b').count(),0);
  const first=page.locator('.dg-grid [data-item=a]');
  await first.click();
  assert.deepEqual(await lastCommand(),{type:'groups',action:'open',groupId:'g1',id:'a'});
  await first.dragTo(page.locator('.dg-tabs [data-gid=g2]'));
  assert.deepEqual(await lastCommand(),{type:'groups',action:'move',groupId:'g1',id:'a',target:'g2',index:-1});
  await page.locator('.dg-tabs [data-gid=g2]').evaluate(el=>{
    const dataTransfer=new DataTransfer();
    dataTransfer.items.add(new File(['test'],'Sample.lnk'));
    el.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer}));
  });
  assert.deepEqual(await lastCommand(),{type:'groups',action:'drop',groupId:'g2',names:['Sample.lnk']});
  await page.click('.g-top [data-group-action=manage]');
  await page.click('.dg-row[data-item=b] [data-group-action=up]');
  assert.deepEqual(await lastCommand(),{type:'groups',action:'move',groupId:'g1',id:'b',target:'g1',index:0});
  await page.click('.dg-row[data-item=a] [data-group-action=remove]');
  assert.equal((await lastCommand()).action,'move');
  await page.click('[data-group-action=confirm]');
  assert.deepEqual(await lastCommand(),{type:'groups',action:'remove',groupId:'g1',id:'a'});
  await page.evaluate(groups=>window.sendGroups(groups),groups);
  await page.click('.dg-body [data-group-action=new]');
  await page.fill('#dg-name','  Work shortcuts  ');
  await page.click('.dg-create button');
  assert.deepEqual(await lastCommand(),{type:'groups',action:'create',groupId:'g1',name:'Work shortcuts'});
});
