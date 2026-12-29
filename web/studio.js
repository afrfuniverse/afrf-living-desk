'use strict';
const tr=(fa,en)=>S.lang==='fa'?fa:en;
const shapes={
 snow:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.5L7 6M4 14l4 .5L7 18M20 10l-4-.5L17 6M20 14l-4 .5L17 18"/>',
 waves:'<path d="M2 7q2 2 5 0t5 0 5 0 5 0M2 12q2 2 5 0t5 0 5 0 5 0M2 17q2 2 5 0t5 0 5 0 5 0"/>',
 glints:'<path d="m9 6 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM18 2v7M14.5 5.5h7M19 18v4M17 20h4"/>',
 stopVoice:'<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/>',
 speak:'<path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4"/>',
 volume:'<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
 mute:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
 gear:'<path d="m9 3 1-1h4l1 3 2 1 3-.4 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5-2-3.5 2-2v-2l-2-2L4 5.6 7 6l2-1z"/><circle cx="12" cy="12" r="3.3"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 shrink:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
 play:'<path d="M6 4v16l13-8z"/>',
 desktop:'<rect x="2" y="3" rx="2" width="20" height="14"/><path d="M12 17v4m-5 0h10"/>',
 tick:'<path d="m5 12 4 4L19 6"/>',
 power:'<path d="M12 2v10M6.7 5.4a9 9 0 1 0 10.6 0"/>',
 open:'<path d="M6 18 18 6H7m11 0v11"/>',
 door:'<path d="M3 21V7l9-4 9 4v14M6 21V10h12v11m-12-7h12M6 18h12"/>',
 night:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
 day:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 dusk:'<path d="M2 17h20M6 21h12m-12-4a6 6 0 1 1 12 0M3 10l2 1m16-1-2 1M12 2v6M9 5l3 3 3-3"/>',
 dawn:'<path d="M2 17h20M6 21h12m-12-4a6 6 0 1 1 12 0M3 10l2 1m16-1-2 1M12 8V2M9 5l3-3 3 3"/>',
 auto:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 lamp:'<path d="M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 20h6m-4 2h2"/>',
 rain:'<path d="M5 15a4.5 4.5 0 0 1 1-9 6.5 6.5 0 0 1 12 2 4 4 0 0 1 1 8M8 15l-1 4m5-2-1 4m5-6-1 4"/>',
 reset:'<path d="M4 5v5h5m-5 0a8.5 8.5 0 1 1 0 5"/>',
 pointer:'<path d="m4 3 5 17 3-7 7-3Z"/>',
 leaf:'<path d="M20 3C10 6 3 4 3 13a8 8 0 0 0 15 3c2-3 2-8 2-13ZM3 21l11-11"/>',
 word:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 0 0 18 14 14 0 0 0 0-18Z"/>'
};
const ico=name=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+shapes[name]+'</svg>';
function tip(el,value){el.title=value;el.setAttribute('aria-label',value)}
let toastTimer;
function notify(msg){const el=$('#toast');el.innerText=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4500)}
const row=(k,label,icon)=>'<button class="row" role="switch" aria-checked="'+S[k]+'" data-switch="'+k+'"><span>'+ico(icon)+label+'</span><span class="toggle"></span></button>';
function drawPause(){
 greetingButton();
 const el=$('#pause');el.innerHTML=ico(paused?'play':'pause');
 tip(el,paused?tr('ادامهٔ حرکت','Resume motion'):tr('توقف حرکت و صدا','Pause motion and sound'));
 $('#paused').hidden=!paused;$('#paused').textContent=tr('حرکت متوقف شده','Motion paused');
}
function toolbar(){
 $('#audio').innerHTML=ico(S.sound?'volume':'mute');tip($('#audio'),S.sound?tr('قطع صدا','Mute'):tr('پخش صدا','Enable audio'));
 $('#volume').value=S.sound?S.volume:0;tip($('#volume'),tr('بلندی صدا','Volume'));
 $('#lang').innerHTML=ico('word')+tr('EN','فارسی');tip($('#lang'),tr('English','فارسی'));
 $('#settings').innerHTML=ico('gear');tip($('#settings'),tr('تنظیمات','Settings'));
 $('#fullscreen').innerHTML=ico(full?'shrink':'expand');tip($('#fullscreen'),full?tr('بازگشت','Exit fullscreen'):tr('تمام‌صفحه','Fullscreen'));
 drawPause();
}
function footer(){
 $('#status').classList.toggle('live',active);
 $('#status').textContent=active?tr('روی دسکتاپ فعاله','Live on your desktop'):host?'':tr('نسخهٔ پیش‌نمایش مرورگر','Browser preview');
 $('#apply').innerHTML=ico(active?'tick':'desktop')+(applying?tr('در حال اتصال…','Connecting…'):active?tr('انتقال به کنار ساعت','Minimize to tray'):host?tr('تنظیم به‌عنوان پس‌زمینه','Set as wallpaper'):tr('پیش‌نمایش تمام‌صفحه','View fullscreen'));
 $('#apply').disabled=applying;
 $('#stop').hidden=!active;$('#stop').textContent=tr('بازگرداندن پس‌زمینهٔ قبلی','Restore previous wallpaper');
}
const periodLabel=k=>tr({dawn:'صبح',day:'روز',dusk:'غروب',night:'شب'},{dawn:'Dawn',day:'Day',dusk:'Dusk',night:'Night'})[k];
function showLighting(light=currentLight()){
 const automatic=S.time==='auto';
 $('#syncLight').setAttribute('aria-checked',String(automatic));
 const label=periodLabel(light.period);
 $('#lightStatus').textContent=automatic?
  tr('الان '+label+' • '+periodLabel(light.next)+' از ','Now '+label+' · '+periodLabel(light.next)+' at ')+'\u2066'+light.at+'\u2069':
  tr('نور ثابت • ','Manual · ')+label;
 for(const b of document.querySelectorAll('[data-time]'))b.setAttribute('aria-pressed',String(b.dataset.time===light.period));
}
function times(){
 $('#syncLabel').textContent=tr('هماهنگی با ساعت سیستم','Sync with system clock');
 $('#scheduleButton').innerHTML=ico('auto')+'<span>'+tr('زمان‌بندی','Schedule')+'</span>';
 tip($('#scheduleButton'),tr('تنظیم ساعت‌های تغییر نور','Edit lighting schedule'));
 $('#times').setAttribute('aria-label',tr('انتخاب دستی نور','Manual lighting'));
 $('#times').innerHTML=lighting.periods.map(k=>'<button data-time="'+k+'">'+ico(k)+periodLabel(k)+'</button>').join('');
 for(const b of document.querySelectorAll('[data-time]'))b.title=tr('نور ثابت • ','Manual · ')+periodLabel(b.dataset.time);
 showLighting();
}
function fillHours(starts){
 lighting.periods.forEach((k,i)=>$('#start-'+k).value=lighting.hhmm(starts[i]));
 $('#scheduleError').hidden=true;
}
function openSchedule(){
 $('#scheduleTitle').textContent=tr('زمان‌بندی نور محیط','Lighting schedule');
 $('#scheduleHelp').textContent=tr('ساعت شروع هر حالت رو به وقت محلی ویندوز تنظیم کن. این زمان‌بندی برای همهٔ محیط‌هاست.','Choose when each lighting period starts. All scenes use your local Windows clock.');
 $('#periodInputs').innerHTML=lighting.periods.map(k=>'<label for="start-'+k+'"><span>'+ico(k)+periodLabel(k)+'</span><input id="start-'+k+'" type="time" dir="ltr" step="60" required></label>').join('');
 fillHours(S.starts);
 $('#defaultHours').textContent=tr('پیش‌فرض','Defaults');
 $('#closeHours').textContent=tr('انصراف','Cancel');
 $('#saveHours').textContent=S.time==='auto'?tr('ذخیره','Save'):tr('ذخیره و فعال‌سازی','Save & enable');
 $('#schedule').showModal();
}
function saveHours(e){
 e.preventDefault();
 const starts=lighting.periods.map(k=>{
  const [hours,minutes]=$('#start-'+k).value.split(':').map(Number);
  return hours*60+minutes;
 });
 if(!lighting.validStarts(starts)){
  $('#scheduleError').textContent=tr('ساعت‌ها باید از صبح تا شب به‌ترتیب و متفاوت باشن.','Each start must be later than the previous one, from dawn to night.');
  $('#scheduleError').hidden=false;
  return;
 }
 patch({starts,time:'auto'});
 $('#schedule').close();
 notify(tr('زمان‌بندی نور ذخیره شد.','Lighting schedule saved.'));
}
function gallery(){
 const keys=sceneKeys,labels=['After Hours','Rainlight','Skyhaven','RiFF Orbit','Aurora Cove','Winter Hearth'],art=['afterhours','rainlight','skyhaven','riff/orbit','cove','hearth'];
 $('#collection').innerHTML=keys.map((k,i)=>'<button data-scene="'+k+'" aria-pressed="'+(S.scene===k)+'"><img draggable="false" alt="" src="'+(window.LDAssets?.[art[i]+'.png']||art[i]+'.png')+'"><b>'+labels[i]+'</b>'+(S.scene===k?'<span>'+ico('tick')+'</span>':'')+'</button>').join('');
 window.scenes.riff.thumbnail($('#collection [data-scene="riff"] img'));
}
const heading=(title,desc)=>'<h1>'+title+'</h1><p>'+desc+'</p>';
const group=html=>'<div class="section">'+html+'</div>';
function garage(){
 const paint={orange:['#f37732',tr('مسی','Copper')],blue:['#3176de',tr('آبی','Cobalt')],green:['#288c78',tr('یشمی','Jade')],purple:['#935fcf',tr('بنفش','Violet')],red:['#e24050',tr('قرمز','Red')],silver:['#c9d2d7',tr('نقره‌ای','Silver')]};
 const rims={silver:['#c2cad4',tr('نقره‌ای','Silver')],black:['#161820',tr('مشکی','Black')],gold:['#cb9850',tr('طلایی','Gold')]};
 return heading(tr('گاراژ ساحلی','Coastal garage'),tr('برای روشن یا خاموش کردن موتور روی ماشین کلیک کن.','Click the car to start or stop the engine.'))+
 group('<div class="swatchLabel"><b>'+tr('رنگ بدنه','Body colour')+'</b><small>'+paint[S.paint][1]+'</small></div><div class="paint">'+Object.entries(paint).map(([v,[c,l]])=>'<button data-paint="'+v+'" style="--sw:'+c+'" aria-label="'+l+'" title="'+l+'" aria-pressed="'+(v===S.paint)+'"></button>').join('')+'</div>')+
 group('<div class="swatchLabel"><b>'+tr('رنگ رینگ','Wheel finish')+'</b></div><div class="chips">'+Object.entries(rims).map(([v,[c,l]])=>'<button data-rims="'+v+'" style="--sw:'+c+'" aria-pressed="'+(v===S.rims)+'"><i></i>'+l+'</button>').join('')+'</div>')+
 group(row('engine',tr('موتور ماشین','Engine'),'power')+row('door',tr('بستن درِ گاراژ','Close garage door'),'door'));
}
function rain(){
 return heading(tr('پشت پنجره','Rain by the bay'),tr('موس رو نزدیک گربه ببر تا نگاهت کنه. با کلیک روی گربه یا چراغ، حال‌وهوای اتاق رو عوض کن.','Move near the cat to catch its eye. Click the cat or the lamp to change the mood.'))+
 group('<div class="heading"><b>'+ico('rain')+tr('شدت باران','Rainfall')+'</b><small id="rVal">'+S.rain+'%</small></div><input id="intensity" type="range" min="0" max="100" aria-label="'+tr('شدت باران','Rainfall')+'" value="'+S.rain+'">')+
 group(row('sleep',tr('خواب گربه','Sleeping cat'),'night')+row('lamp',tr('چراغ اتاق','Reading lamp'),'lamp'));
}
function sky(){
 const busy=S.end>0||S.remain>0;
 return heading(tr('جزایر آسمانی','Sky islands'),tr('با هر نوبت تمرکز یک جزیره اضافه می‌شه. روی آسیاب یا فانوس دریایی کلیک کن.','Complete a focus session to grow your town. Try the windmill and lighthouse.'))+
 group('<div class="heading"><b>'+tr('زمان تمرکز','Focus timer')+'</b><small>'+tr('دقیقه','Minutes')+'</small></div><div class="chips" dir="ltr">'+[5,10,25].map(n=>'<button data-mins="'+n+'" aria-pressed="'+(S.mins===n)+'" '+(busy?'disabled':'')+'>'+n+'</button>').join('')+'</div><div id="timer"></div><div class="focusTools"><button class="secondary" id="focus">'+ico(S.end?'pause':'play')+(S.end?tr('مکث','Pause'):S.remain?tr('ادامه','Resume'):tr('شروع تمرکز','Start focus'))+'</button>'+(busy?'<button id="cancel" aria-label="'+tr('لغو تمرکز','Reset timer')+'">'+ico('reset')+'</button>':'')+'</div>')+
 '<div class="heading"><b>'+tr('جزیره‌های تازه','New islands')+'</b><small dir="ltr">'+S.level+' / 5</small></div><div id="progress">'+[1,2,3,4,5].map(i=>'<i class="'+(S.level>=i?'earned':'')+'"></i>').join('')+'</div>'+
 (S.level<5?'<button id="previewLevel">'+(demo?tr('برگشت به شهر خودم','Back to my town'):tr('پیش‌نمایش شهر کامل','Preview completed town'))+'</button>':'')+
 group(row('lights',tr('چراغ‌های جشن','Festival lights'),'lamp'));
}
function drawClock(){const clock=$('#timer');if(!clock)return;
 const sec=Math.max(0,Math.ceil((S.end?S.end-Date.now():S.remain||S.mins*60000)/1000));
 clock.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
}
function riff(){
 const colors=[['cyan','#4cedff',tr('فیروزه‌ای','Ice')],['lime','#bfff52',tr('لیمویی','Lime')],['rose','#ff9fb1',tr('مرجانی','Coral')]];
 return heading(tr('مدار ریف','RiFF in orbit'),tr('روی صورت ریف بزن تا ساعت رو ببینی. برای فرستادن یک شهاب، آسمون رو لمس کن.','Tap RiFF’s face to switch to a clock. Touch the sky to send a shooting star.'))+
 group('<div class="heading"><b>'+tr('رنگ نمایشگر','Display colour')+'</b></div><div class="chips signal">'+colors.map(([key,color,name])=>'<button data-signal="'+key+'" style="--signal:'+color+'" aria-pressed="'+(key===S.signal)+'"><i></i>'+name+'</button>').join('')+'</div>')+
 group(row('riffClock',tr('نمایش ساعت','Clock display'),'auto')+row('meteors',tr('بارش شهابی','Meteor shower'),'night')+row('aurora',tr('حرکت شفق قطبی','Aurora waves'),'leaf'))+
 '<button class="secondary" id="greet" type="button"></button>';
}
function cove(){
 return heading(tr('خلیج شفق','Aurora Cove'),tr('روی دریا بزن تا موج بسازی. با کلیک روی برج، پرتو فانوس دریایی رو روشن یا خاموش کن.','Tap the water to send ripples across the cove. Click the lighthouse to toggle its beam.'))+
 group(row('beacon',tr('پرتو فانوس دریایی','Lighthouse beam'),'lamp')+row('waves',tr('بازتاب‌های متحرک','Shimmering water'),'waves')+row('fireflies',tr('کرم‌های شب‌تاب','Fireflies'),'glints'));
}
function hearth(){
 return heading(tr('شب زمستانی','Winter Hearth'),tr('روی پنجره بزن تا بارش برف تغییر کنه. با کلیک روی شومینه جرقه‌ها رو روشن یا خاموش کن.','Tap the window to toggle falling snow. Click the fireplace to switch the sparks on or off.'))+
 group(row('snowfall',tr('بارش برف','Falling snow'),'snow')+row('embers',tr('جرقه‌های شومینه','Rising sparks'),'glints')+row('crackle',tr('صدای سوختن هیزم','Crackling fire'),'volume'))+
 '<p id="hearthHint"'+(S.sound&&S.volume?' hidden':'')+'>'+tr('برای شنیدن صدای هیزم، صدای برنامه رو از نوار بالا روشن کن.','Unmute the app in the top bar to hear the fire.')+'</p>';
}
function greetingButton(){
 const b=$('#greet');if(!b)return;
 const speaking=scene.speaking;
 b.disabled=paused;
 b.setAttribute('aria-pressed',String(speaking));
 const label=speaking?tr('توقف صدای ریف','Stop greeting'):
  S.sound&&S.volume?tr('شنیدن صدای ریف','Hear RiFF'):tr('فعال‌کردن صدا و شنیدن ریف','Unmute and hear RiFF');
 b.innerHTML=ico(speaking?'stopVoice':'speak')+'<span>'+label+'</span>';
 b.title=tr('سلام، من ریفم. آمادهٔ پروازی؟','Hey, I’m RiFF. Ready for takeoff?');
}
function details(){
 $('#details').innerHTML=({garage,rain,sky,riff,cove,hearth})[S.scene]();drawClock();greetingButton();
}
function render(){
 document.documentElement.lang=S.lang;document.documentElement.dir=tr('rtl','ltr');
 toolbar();times();gallery();details();footer();scale();
}
function draw(change,prior){
 if('lang'in change){clearTimeout(toastTimer);$('#toast').hidden=true;render();return}
 if('scene'in change){gallery();details();scale()}
 if('volume'in change||'sound'in change){
  toolbar();
  const hint=$('#hearthHint');if(hint)hint.hidden=!!(S.sound&&S.volume);
 }
 if('time'in change||'starts'in change)showLighting();
 if('rain'in change&&$('#rVal')){$('#rVal').textContent=S.rain+'%';$('#intensity').value=S.rain}
 if('signal'in change)document.querySelectorAll('[data-signal]').forEach(el=>el.setAttribute('aria-pressed',String(S.signal===el.dataset.signal)));
 if(['paint','rims','level','mins','end','remain'].some(k=>k in change))details();
 document.querySelectorAll('[data-switch]').forEach(el=>el.setAttribute('aria-checked',String(S[el.dataset.switch])));
}
// Windows owns this setting. Keep the last confirmed state while a change is pending.
let startupState='unavailable',startupPortable=false,startupPending='',startupTimer;
const startupEditable=()=>startupState==='on'||startupState==='off';
function drawStartup(failed=false){
 const toggle=$('#startupToggle'),manage=$('#startupManage'),status=$('#startupStatus');
 if(!toggle)return;
 toggle.disabled=!!startupPending||!startupEditable();
 toggle.setAttribute('aria-busy',String(!!startupPending));
 toggle.setAttribute('aria-checked',String(startupState==='on'||startupState==='managed'));
 $('#startupShortcut').hidden=!startupPortable||startupState==='other';
 manage.hidden=!startupEditable()&&startupState!=='blocked';
 manage.disabled=!!startupPending;
 const messages={
  startupQuery:tr('در حال بررسی…','Checking…'),
  startupSet:tr('در حال تغییر…','Updating…'),
  on:startupPortable?tr('میان‌بر فعاله','Shortcut on'):tr('روشن','On'),
  off:startupPortable?tr('میان‌بر غیرفعاله','Shortcut off'):tr('خاموش','Off'),
  blocked:tr('در تنظیمات ویندوز غیرفعاله.','Disabled in Windows Settings.'),
  policy:tr('سازمان شما اجرای خودکار رو غیرفعال کرده.','Your organisation has disabled startup.'),
  managed:tr('سازمان شما اجرای خودکار رو فعال کرده.','Your organisation requires startup.'),
  other:tr('میان‌بر دیگه‌ای با همین نام وجود داره و تغییری نمی‌کنه.','A startup shortcut with this name already exists. It won’t be changed.'),
  preview:tr('اجرای خودکار در نسخهٔ آزمایشی خاموش است.','Auto-start is disabled in this preview.'),
  unavailable:tr('وضعیت مشخص نیست. تنظیمات رو دوباره باز کن.','Status unavailable. Reopen Settings to try again.')
 };
 status.textContent=!host?tr('فقط در برنامهٔ ویندوز','Available only in the Windows app'):
  (failed?tr('درخواست انجام نشد. ','Request failed. '):'')+(messages[startupPending||startupState]||messages.unavailable);
 status.classList.toggle('error',failed);
}
function startupResult({state,mode,failed}){
 clearTimeout(startupTimer);
 startupPending='';
 startupState=mode==='preview'?'preview':state;
 startupPortable=mode==='portable';
 drawStartup(failed);
}
function requestStartup(action){
 if(!host||!$('#prefs').open||startupPending)return;
 if(action==='startupManage'){
  if(startupEditable()||startupState==='blocked')try{bridge('startupManage')}catch{drawStartup(true)}
  return;
 }
 if(action==='startupSet'&&!startupEditable())return;
 startupPending=action;
 drawStartup();
 startupTimer=setTimeout(()=>startupResult({state:'unavailable',failed:true}),action==='startupSet'?60000:10000);
 try{
  if(action==='startupSet')bridge('startupSet',{value:startupState==='off'});
  else bridge('startupQuery');
 }catch{startupResult({state:'unavailable',failed:true})}
}
function prefs(){
 $('#settingsInner').innerHTML='<h2 id="prefsTitle">'+tr('تنظیمات','Settings')+'</h2>'+
 group('<button id="startupToggle" class="row" type="button" role="switch" aria-checked="false" aria-describedby="startupHelp startupStatus" disabled><span>'+ico('power')+tr('اجرا هنگام ورود به ویندوز','Start at Windows sign-in')+'</span><span class="toggle"></span></button>'+
 '<p id="startupHelp">'+tr('آخرین محیط انتخابی با تنظیمات صدای ذخیره‌شده فعال می‌شه. برنامه بدون باز کردن پنجره کنار ساعت می‌مونه.','Your last selected scene starts with your saved sound settings. Living Desk stays in the tray without opening a window.')+
 '<span id="startupShortcut" hidden> '+tr('پوشهٔ برنامه رو جابه‌جا نکن. ویندوز می‌تونه میان‌بر شروع خودکار رو غیرفعال کنه.','Keep the app folder in place. Windows can override the startup shortcut.')+'</span></p>'+
 '<div class="startupInfo"><span id="startupStatus" role="status"></span><button id="startupManage" type="button" hidden>'+tr('برنامه‌های آغازین ویندوز','Windows startup apps')+ico('open')+'</button></div>')+
 group(row('autoPause',tr('توقف هنگام بازی تمام‌صفحه','Pause for fullscreen apps'),'pause')+
 row('low',tr('کاهش حرکت روی باتری','Reduce motion on battery'),'leaf')+
 row('interactive',tr('تعامل با پس‌زمینه','Desktop interactions'),'pointer'))+
 '<p>'+tr('محیط روی نمایشگر اصلی اجرا می‌شه. وقتی فعاله، برای خروج کامل از منوی کنار ساعت ویندوز استفاده کن.','The wallpaper runs on the primary display. When active, use the tray icon to quit completely.')+'</p>'+
 '<p>'+tr('کلیدهای ۱ تا ۶ برای تغییر محیط، F برای تمام‌صفحه، M برای صدا و Space برای توقف حرکت.','1–6 switch scenes. F toggles fullscreen, M controls sound and Space pauses motion.')+'</p>'+
 '<button id="dismiss" class="primary">'+tr('باشه','Done')+'</button>';
 $('#prefs').setAttribute('aria-labelledby','prefsTitle');
 $('#prefs').showModal();$('#dismiss').focus();
 if(!host||startupPending)drawStartup();
 else requestStartup('startupQuery');
}
function toggleFull(value){
 full=value;document.documentElement.classList.toggle('full',full);toolbar();scale();reveal();
 if(host)bridge('fullscreen',{value});
 else if(value)document.documentElement.requestFullscreen?.().catch(()=>{});
 else if(document.fullscreenElement)document.exitFullscreen();
}
document.addEventListener('fullscreenchange',()=>{if(!host&&full&&!document.fullscreenElement)toggleFull(false)});
let fade;
function reveal(){stage.classList.add('awake');clearTimeout(fade);fade=setTimeout(()=>stage.classList.remove('awake'),2400)}
function doPause(){paused=!paused;syncRun();drawPause();bridge('pause',{value:paused})}
function mute(){patch({sound:!S.sound,volume:S.volume||35})}
if(!wall){
 if(host)window.addEventListener('focus',()=>requestStartup('startupQuery'));
 $('#scheduleForm').addEventListener('submit',saveHours);
 $('#scheduleForm').addEventListener('input',()=>$('#scheduleError').hidden=true);
 stage.addEventListener('pointermove',reveal);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.switch){patch({[d.switch]:!S[d.switch]});return}
  for(const k of ['scene','time','paint','rims','mins','signal'])if(d[k]){
   if(k==='time'&&S.time==='auto')notify(tr('نور روی حالت دستی قرار گرفت.','Switched to manual lighting.'));
   patch({[k]:k==='mins'?+d[k]:d[k]});
   document.querySelector('[data-'+k+'="'+d[k]+'"]')?.focus({preventScroll:true});return;
  }
  switch(b.id){
   case 'greet':
    if(halted()||S.scene!=='riff')break;
    if(!S.sound||!S.volume)patch({sound:true,volume:S.volume||35});
    scene.greet(greetingButton,()=>notify(tr('پخش صدای ریف ممکن نشد.','Could not play RiFF’s greeting.')));
    break;
   case 'syncLight':patch({time:S.time==='auto'?S.manualTime:'auto'});break;
   case 'scheduleButton':openSchedule();break;
   case 'closeHours':$('#schedule').close();break;
   case 'defaultHours':fillHours(lighting.defaults);break;
   case 'dismiss':$('#prefs').close();break;
   case 'settings':prefs();break;
   case 'startupToggle':requestStartup('startupSet');break;
   case 'startupManage':requestStartup('startupManage');break;
   case 'pause':doPause();break;
   case 'audio':mute();break;
   case 'lang':patch({lang:tr('en','fa')});break;
   case 'fullscreen':toggleFull(!full);break;
   case 'apply':
    if(!host)toggleFull(true);
    else if(active)bridge('hide');
    else{applying=true;footer();bridge('apply')}
    break;
   case 'stop':bridge('stop');break;
   case 'focus':demo=false;patch(S.end?{remain:Math.max(1,S.end-Date.now()),end:0}:{end:Date.now()+(S.remain||60000*S.mins),remain:0});break;
   case 'cancel':patch({end:0,remain:0});break;
   case 'previewLevel':demo=!demo;updateScene();details();break;
  }
 });
 document.addEventListener('input',e=>{
  if(e.target.id==='volume')patch({volume:+e.target.value,sound:+e.target.value>0});
  if(e.target.id==='intensity')patch({rain:+e.target.value});
 });
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector('dialog[open]'))return;
  if(e.target.closest?.('input,select,textarea,[contenteditable]'))return;
  if(e.code==='Escape'&&full)toggleFull(false);
  if(e.code==='KeyF')toggleFull(!full);
  if(e.code==='KeyM')mute();
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();doPause()}
  if(/^Digit[1-6]$/.test(e.code))patch({scene:sceneKeys[+e.code.at(-1)-1]});
 });
}
start();
