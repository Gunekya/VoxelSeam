'use strict';
// Backdrops and lighting belong to the cameras, never to the skin texture.
const worldCam={zoom:1,dx:0,dy:0,previewScale:6.8},worldTiles=[...$('worldTiles').children];
let environment=0,worldTexture=null,worldVersion=0,worldLight=null;
const lighting=[[.74,.74,.74],[.31,.37,.45],[.91,.92,.87],[.88,.59,.44],[.68,.64,.78],[.95,.96,.91],[.36,.47,.66],[.95,.58,.47]];
function adjustWorld(){
 const on=$('gameLight').checked,power=Number($('gamma').value);
 $('gamma').disabled=!on;$('gammaText').value=on?power+'%':tr('Выкл.');
 worldLight=on?lighting[environment].map(factor=>Uint8ClampedArray.from({length:256},(_,v)=>255*Math.pow(v/255*factor,1/(1+power*.009)))):null;
 worldVersion++;
 updateWorlds();
}
function chooseWorld(id){
 const img=worldTiles[id].querySelector('img');
 // Browsers isolate images opened directly from the source directory.
 if(img&&location.protocol==='file:'&&img.src.startsWith('file:')){
  $('worldFileHint').hidden=false;
  return;
 }
 $('worldFileHint').hidden=true;
 environment=id;worldTexture=null;
 worldTiles.forEach((b,k)=>press(b,k===id));
 $('stage').classList.toggle('scenic',!!id);
 if(img?.naturalWidth){
  const cv=element('canvas'),g=cv.getContext('2d');
  cv.width=img.naturalWidth;cv.height=img.naturalHeight;g.drawImage(img,0,0);
  worldTexture=g.getImageData(0,0,cv.width,cv.height);
 }
 adjustWorld();
}
function paintWorld(el,cam){
 cam.lightTable=worldLight;
 el.hidden=!environment;
 if(el.hidden||environment<5&&!worldTexture)return;
 const W=el.clientWidth,H=el.clientHeight;
 const key=[W,H,cam.pitch,cam.yaw,cam.dx,cam.dy,cam.zoom,worldVersion].join('/');
 if(!W||!H||el.frameKey===key)return;
 el.frameKey=key;
 el.classList.toggle('voxel',environment>=5);
 if(environment>=5){voxelStage(el,cam,environment,worldLight);return}
 const quality=Math.min(1,Math.sqrt(235000/(W*H)));
 const w=el.width=Math.round(W*quality),h=el.height=Math.round(H*quality);
 const g=el.getContext('2d'),image=g.createImageData(w,h),out=image.data;
 const {data:src,width:sw,height:sh}=worldTexture;
 const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),f=Math.max(w,h)*.62;
 const offset=[0,.09,.08,.17,0][environment];
 const yaw=(.5+offset+cam.yaw/(Math.PI*2))%1+2;
 // Inverse perspective projection. Wrap horizontally at the panorama seam.
 for(let y=0,k=0;y<h;y++){
  const dy=(y-h/2)/f,vy=dy*cp+sp,vz=cp-dy*sp;
  for(let x=0;x<w;x++,k+=4){
   const vx=(x-w/2)/f;
   const u=Math.floor((yaw+Math.atan2(vx,vz)/(2*Math.PI))*sw)%sw;
   const v=clamp(Math.floor(sh*(.5+Math.atan2(vy,Math.sqrt(vx*vx+vz*vz))/Math.PI)),0,sh-1);
   const p=(u+v*sw)*4;
   for(let c=0;c<3;c++)out[k+c]=worldLight?worldLight[c][src[p+c]]:src[p+c];
   out[k+3]=255;
  }
 }
 g.putImageData(image,0,0);
}
function worldSample(){
 if(!$('worldDialog').open)return;
 const el=$('worldAvatar');
 paintWorld($('worldPreview'),worldCam);
 paintModel(el.getContext('2d'),project(layout,el.width,el.height,worldCam,allParts),displayPixels(),worldCam,[true,true],allParts);
}
function updateWorlds(){
 worldSample();draw();
 if($('motionDialog').open)redrawMotion();
}
function tabWorld(blocks){
 press($('blockTab'),blocks);press($('photoTab'),!blocks);
 $('worldTiles').classList.toggle('blockMode',blocks);
 worldTiles.forEach((b,i)=>{
  b.hidden=i!==0&&(i>=5)!==blocks;
  const thumb=b.querySelector('canvas');
  if(thumb&&blocks&&!thumb.ready&&thumb.clientWidth){
   voxelStage(thumb,{thumb:true,yaw:-.43,pitch:.16,zoom:1},i,null);
   thumb.ready=true;
  }
 });
}
action('blockTab',()=>tabWorld(true));action('photoTab',()=>tabWorld(false));
function showWorld(cam){
 hideAngles();Object.assign(worldCam,{yaw:cam.yaw,pitch:cam.pitch});
 $('worldDialog').showModal();tabWorld(!environment||environment>=5);worldSample();
}
worldTiles.forEach((btn,id)=>{
 btn.onclick=()=>chooseWorld(id);
 const img=btn.querySelector('img');
 if(img)img.onload=()=>{if(environment===id)chooseWorld(id)};
});
for(const a of document.querySelectorAll('#worldDialog a')){a.target='_blank';a.rel='noopener noreferrer'}
$('gamma').oninput=adjustWorld;$('gameLight').onchange=adjustWorld;
action('worldBtn',()=>showWorld(view));action('motionWorld',()=>showWorld(motionCam));
draggableView($('worldSample'),worldCam,worldSample);
window.addEventListener('resize',updateWorlds);
chooseWorld(0);
