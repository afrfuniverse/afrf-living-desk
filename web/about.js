'use strict';
(() => {
 const page=document.documentElement;
 const trigger=document.querySelector('#about');
 const dialog=document.querySelector('#aboutDialog');
 if(!trigger||!dialog||page.classList.contains('desktop'))return;

 const native=window.chrome?.webview;
 const translate=(fa,en)=>page.lang==='fa'?fa:en;
 const project='https://github.com/afrfuniverse/afrf-living-desk';
 // Browser preview destinations. WebView2 gets only a local key for the host's allowlist.
 const destinations={
  website:'https://afrfuniverse.com/',
  instagram:'https://www.instagram.com/afrfuniverse/',
  youtube:'https://www.youtube.com/@afrfuniverse',
  tiktok:'https://www.tiktok.com/@afrfuniverse',
  github:project,
  issues:project+'/issues',
  privacy:project+'/blob/main/PRIVACY.md'
 };
 const icons={
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  open:'<path d="M6 18 18 6H7m11 0v11"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.4" cy="6.8" r=".45" fill="currentColor"/>',
  youtube:'<rect x="1.5" y="4.5" width="21" height="15" rx="4" fill="currentColor" stroke="none"/><path d="m10 8.5 6 3.5-6 3.5z" fill="#19202a" stroke="none"/>',
  tiktok:'<path fill="currentColor" stroke="none" d="M13 2h3c.4 3.2 2 4.9 5.2 5.2v3.4a9 9 0 0 1-5-1.6v6.8a6.6 6.6 0 1 1-6-6.7v3.6a3 3 0 1 0 2.8 3z"/>',
  github:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  issues:'<path d="M8 18 3 21V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3zM8 9h8m-8 4h5"/>',
  privacy:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5"/>'
 };
 const icon=key=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>';
 const title=()=>translate('دربارهٔ AFRF Living Desk','About AFRF Living Desk');
 function localize(){
  trigger.title=title();
  trigger.setAttribute('aria-label',title());
  if(dialog.open)render();
 }
 function render(){
  const t=translate;
  const previous=dialog.contains(document.activeElement)?document.activeElement?.id:null;
  const link=(key,label)=>'<a id="about-'+key+'" data-link="'+key+'">'+icon(key)+'<bdi>'+label+'</bdi></a>';
  dialog.innerHTML=`
   <div class="aboutHero">
    <button id="aboutClose" type="button" aria-label="${t('بستن','Close')}" autofocus>${icon('close')}</button>
    <div class="aboutIntro">
     <div class="aboutVersion">${t('نسخه','Version')} <bdi dir="ltr">v0.4.0 • Studio</bdi></div>
     <h2 id="aboutTitle" dir="ltr" aria-label="${title()}">AFRF Living Desk</h2>
     <p>${t('پس‌زمینه‌های زنده و تعاملی ویندوز که نورشون در طول روز تغییر می‌کنه.','Interactive Windows wallpapers that change with the light of day.')}</p>
    </div>
    <div class="aboutOrbit"><img alt="RiFF" width="112" height="105" draggable="false"></div>
   </div>
   <div class="aboutLinks">
    <a id="about-website" data-link="website" dir="ltr">
     <img alt="AFRF Universe" width="142" height="50" draggable="false">
     <span>afrfuniverse.com</span>${icon('open')}
    </a>
    <div class="aboutSocial">
     ${link('instagram','Instagram')}${link('youtube','YouTube')}${link('tiktok','TikTok')}
    </div>
    <div class="aboutProject">
     ${link('github','GitHub')}${link('issues',t('گزارش مشکل','Report an issue'))}${link('privacy',t('حریم خصوصی','Privacy'))}
    </div>
    <p id="aboutError" role="alert" hidden></p>
    <div class="aboutFoot">
     <bdi dir="ltr">© 2026 Alireza Foroughifar</bdi>
     <span>${t('پیوندها در مرورگر باز می‌شن.','Links open in your browser.')}</span>
    </div>
   </div>`;
  const asset=name=>window.LDAssets?.[name]||name;
  dialog.querySelector('.aboutOrbit img').src=asset('brand/mini-riff.svg');
  dialog.querySelector('#about-website img').src=asset('brand/AFRF-Universe-Logo.png');
  for(const a of dialog.querySelectorAll('a[data-link]')){
   const key=a.dataset.link;
   a.href=native?'/about-link/'+key:destinations[key];
   a.title=destinations[key];
   a.target='_blank';
   a.rel='noopener noreferrer';
  }
  if(previous)document.getElementById(previous)?.focus({preventScroll:true});
 }

 trigger.innerHTML=icon('info');
 trigger.setAttribute('aria-haspopup','dialog');
 trigger.setAttribute('aria-controls',dialog.id);
 localize();
 new MutationObserver(localize).observe(page,{attributes:true,attributeFilter:['lang']});
 trigger.addEventListener('click',()=>{
  if(dialog.open||page.classList.contains('full'))return;
  render();
  dialog.showModal();
  dialog.scrollTop=0;
 });
 // Keep studio hotkeys out of the modal while retaining native Tab, Enter and Escape.
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('click',e=>{
  if(e.target.closest('#aboutClose'))dialog.close();
  if(e.target.closest('a')){
   if(!e.isTrusted)e.preventDefault();
   dialog.querySelector('#aboutError').hidden=true;
  }
 });
 native?.addEventListener('message',e=>{
  if(e.data?.type!=='aboutLinkError'||!dialog.open)return;
  const error=dialog.querySelector('#aboutError');
  error.textContent=translate('مرورگر باز نشد. مرورگر پیش‌فرض ویندوز رو بررسی کن.','Could not open the link. Check your default Windows browser.');
  error.hidden=false;
 });
})();
