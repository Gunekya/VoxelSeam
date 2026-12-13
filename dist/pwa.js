'use strict';
(()=>{
 // Keep the portable file, other projects on this host and embedded previews untouched.
 if(location.origin!=='https://gunekya.github.io'||!['/VoxelSeam/','/VoxelSeam/index.html'].includes(location.pathname)||window.top!==window)return;
 const manifest=document.createElement('link');
 manifest.rel='manifest';manifest.href='./manifest.webmanifest';
 document.head.append(manifest);
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
   .catch(err=>console.warn('VoxelSeam offline cache:',err));
 }

 const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
 const key='voxelseam.install.hidden';
 const bar=$('installBar'),settings=$('installSettings'),hint=$('installHint');
 let pending=null,installed=false,dismissed=false;
 try{dismissed=localStorage.getItem(key)==='1'}catch{}
 function renderInstall(){
  const inApp=installed||standalone.matches||navigator.standalone===true;
  bar.hidden=inApp||dismissed||!pending;
  settings.hidden=inApp;
  $('installFromSettings').hidden=!pending;
  hint.hidden=!!pending;
 }
 function hideOffer(){
  dismissed=true;
  try{localStorage.setItem(key,'1')}catch{}
  renderInstall();
 }
 window.addEventListener('beforeinstallprompt',event=>{
  if(typeof event.prompt!=='function')return;
  event.preventDefault();
  pending=event;
  renderInstall();
 });
 window.addEventListener('appinstalled',()=>{
  installed=true;pending=null;renderInstall();
 });
 standalone.addEventListener('change',renderInstall);
 window.addEventListener('storage',event=>{
  if(event.key===key){dismissed=event.newValue==='1';renderInstall()}
 });
 async function install(){
  if(!pending)return;
  const event=pending;
  pending=null;
  renderInstall();
  try{
   const result=await event.prompt()||await event.userChoice;
   if(result?.outcome==='accepted'){installed=true;renderInstall()}
   else hideOffer();
  }catch{
   if(!$('preferences').open)$('settingsBtn').click();
   hint.scrollIntoView({block:'nearest'});
  }
 }
 action('installApp',install);
 action('installFromSettings',install);
 action('dismissInstall',hideOffer);
 renderInstall();
})();
