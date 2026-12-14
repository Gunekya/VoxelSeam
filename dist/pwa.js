'use strict';
(()=>{
 // Keep the portable file, other projects on this host and embedded previews untouched.
 if(location.origin!=='https://gunekya.github.io'||!['/VoxelSeam-Minecraft-Skin-Editor/','/VoxelSeam-Minecraft-Skin-Editor/index.html'].includes(location.pathname)||window.top!==window)return;
 const manifest=document.createElement('link');
 manifest.rel='manifest';manifest.href='./manifest.webmanifest';
 document.head.append(manifest);
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
   .catch(err=>console.warn('VoxelSeam offline cache:',err));
 }

 const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
 const key='voxelseam.install.hidden';
 const bar=$('installBar'),settings=$('installSettings'),guide=$('installGuide');
 let pending=null,installed=false,dismissed=false,busy=false;
 try{dismissed=localStorage.getItem(key)==='1'}catch{}
 function renderInstall(){
  const inApp=installed||standalone.matches||navigator.standalone===true;
  // Showing the offer must not depend on the browser dispatching beforeinstallprompt.
  bar.hidden=inApp||dismissed;
  settings.hidden=inApp;
  $('installNow').hidden=!pending;
  for(const id of ['installApp','installFromSettings','installNow'])$(id).disabled=busy;
  if(inApp&&guide.open)guide.close();
 }
 function hideOffer(){
  dismissed=true;
  try{localStorage.setItem(key,'1')}catch{}
  renderInstall();
 }
 function markInstalled(){
  installed=true;pending=null;hideOffer();
 }
 window.addEventListener('beforeinstallprompt',event=>{
  if(typeof event.prompt!=='function')return;
  event.preventDefault();
  pending=event;
  renderInstall();
 });
 window.addEventListener('appinstalled',markInstalled);
 standalone.addEventListener('change',renderInstall);
 window.addEventListener('storage',event=>{
  if(event.key===key){dismissed=event.newValue==='1';renderInstall()}
 });
 function showGuide(){
  const ua=navigator.userAgent;
  const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  const target=ios?'ios':/Android/.test(ua)?'android':
   /Firefox/.test(ua)&&/Linux|Macintosh/.test(ua)?'firefox':'desktop';
  for(const el of guide.querySelectorAll('[data-platform]'))el.hidden=el.dataset.platform!==target;
  if(!guide.open)guide.showModal();
 }
 async function install(){
  if(busy||installed)return;
  if(!pending&&typeof navigator.install!=='function')return showGuide();
  const event=pending;
  pending=null;busy=true;renderInstall();
  try{
   if(event){
    const result=await event.prompt()||await event.userChoice;
    if(result?.outcome==='accepted')markInstalled();
    else if(result?.outcome==='dismissed')hideOffer();
    else showGuide();
   }else{
    await navigator.install();
    markInstalled();
   }
  }catch(error){
   if(error.name==='AbortError')hideOffer();
   else showGuide();
  }finally{
   busy=false;renderInstall();
  }
 }
 for(const id of ['installApp','installFromSettings','installNow'])action(id,install);
 action('dismissInstall',hideOffer);
 renderInstall();
})();
