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
async function desktop(t,layout,lang='en'){
  const context=await browser.newContext({viewport:{width:1280,height:720},hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])});
  context.on('page',p=>p.on('pageerror',err=>errors.push(err.message)));
  await context.route('**/*',route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+url.pathname);
    if(url.origin!==site||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  await context.addInitScript(({layout,lang,groups})=>{
    if(location.hostname!=='livingdesk.example')return;
    if(!localStorage.getItem('afrf.glass.layouts.v1')){
      localStorage.setItem('living-desk.v1',JSON.stringify({lang}));
      localStorage.setItem('afrf.glass.layouts.v1',JSON.stringify({current:0,list:[layout]}));
    }
    if(!location.pathname.endsWith('/desk.html'))return;
    const host=new EventTarget();
    window.eventsFromDesk=[];
    window.sendGroups=(data,status='ok')=>host.dispatchEvent(new MessageEvent('message',{data:{type:'launchGroups',groups:data,status}}));
    host.postMessage=msg=>{
      window.eventsFromDesk.push(msg);
      if(msg.type==='groups'&&msg.action==='list')queueMicrotask(()=>window.sendGroups(groups));
    };
    host.postMessageWithAdditionalObjects=(msg,files)=>host.postMessage({...msg,names:files.map(f=>f.name)});
    window.chrome??={};
    window.chrome.webview=host;
  },{layout,lang,groups});
  const page=await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(site+'/desk.html');
  return {
    page,
    saved:()=>page.evaluate(()=>JSON.parse(localStorage.getItem(GlassModel.key)).list[0]),
    lastCommand:()=>page.evaluate(()=>eventsFromDesk.filter(m=>m.type==='groups').at(-1))
  };
}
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
