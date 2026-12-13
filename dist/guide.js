'use strict';
const mini=$('mini'),miniCtx=mini.getContext('2d');
const camera={flat:false,grid:false,zoom:1,dx:0,dy:0,yaw:-.43,pitch:.16};
let hints=true,follow=true,tracked=-1,guideFrame=0,spin=null,dragMini=null,steerTimer;
let targetFace;
const angles=[[-.16,.09],[halfPi-.12,.06],[Math.PI-.16,.09],[-halfPi+.12,.06],[0,halfPi-.12],[0,-halfPi+.12]];
function guideDraw(){
 if(!guideFrame&&view.flat)guideFrame=requestAnimationFrame(drawMini);
}
function faceCamera(f){
 const [to,pitch]=angles[f.side],delta=to-camera.yaw;
 const yaw=camera.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  Object.assign(camera,{yaw,pitch});spin=null;
 }else spin={start:performance.now(),fromYaw:camera.yaw,fromPitch:camera.pitch,yaw,pitch};
 guideDraw();
}
function updateGuide(){
 const hit=layout.map[hover],f=hit?.face;
 tracked=f&&layers[f.layer]&&parts[f.part]?hover:-1;
 if(tracked>=0&&hints){
  const {scale,cx,cy}=cache;
  ctx.save();
  ctx.strokeStyle='#211739';ctx.lineWidth=3;
  const border=()=>ctx.strokeRect(cx+(f.left-32)*scale,cy+(f.top-32)*scale,f.width*scale,f.height*scale);
  border();ctx.strokeStyle='#f0daff';ctx.lineWidth=1.5;border();
  ctx.restore();
 }
 if(targetFace!==f){
  targetFace=f;clearTimeout(steerTimer);
  if(f&&follow)steerTimer=setTimeout(()=>{if(view.flat&&follow&&targetFace===f)faceCamera(f)},moving?0:80);
 }
 guideDraw();
}
function drawMini(now){
 guideFrame=0;
 const w=mini.clientWidth,h=mini.clientHeight;
 if(!view.flat||w<1||h<1)return;
 if(mini.width!==w||mini.height!==h){mini.width=w;mini.height=h}
 if(spin){
  const t=1-(1-clamp((now-spin.start)/245,0,1))**3;
  camera.yaw=spin.fromYaw+(spin.yaw-spin.fromYaw)*t;
  camera.pitch=spin.fromPitch+(spin.pitch-spin.fromPitch)*t;
  if(t===1)spin=null;else guideDraw();
 }
 const f=layout.map[tracked]?.face;
 camera.previewScale=Math.min((h-6)/35,(w-5)/19);
 const shown=parts.slice();
 let geom=project(layout,w,h,camera,shown);
 // Reveal an inner face when a neighbouring limb blocks the selected pixel.
 const isolate=f&&follow&&!spin&&targetFace===f&&geom.planes[f.layer].uv.indexOf(tracked)===-1;
 if(isolate){
  shown.fill(false);shown[f.part]=true;
  geom=project(layout,w,h,camera,shown);
 }
 // Keep the rest of the outfit visible while editing underneath a sleeve or hat.
 let texture=displayPixels();
 if(f?.layer===0&&hints&&layers[1]){
  texture=texture.slice();
  layout.map.forEach(({face},i)=>{if(face.part===f.part&&face.layer===1)texture[i]=null});
 }
 const mark=new Set(f&&hints?[tracked]:[]);
 paintModel(miniCtx,geom,texture,camera,layers,shown,f?.layer??1,mark);
 $('zone').textContent=f?tr(partNames[f.part]):tr('Вид в 3D');
 $('side').textContent=f?tr(sideNames[f.side])+'\n'+(f.layer?tr('Верхний слой'):tr('Основной слой')):tr(view.touch?'Коснись пикселя развёртки':'Наведи на пиксель развёртки');
}
function setFollow(value){
 follow=value;press($('follow'),follow);
 spin=null;targetFace=null;clearTimeout(steerTimer);draw();
}
action('follow',()=>setFollow(!follow));
action('hints',()=>{
 hints=!hints;press($('hints'),hints);$('guide').classList.toggle('noHints',!hints);draw();
});
mini.onpointerdown=e=>{
 mini.setPointerCapture(e.pointerId);setFollow(false);
 dragMini={id:e.pointerId,x:e.clientX,y:e.clientY};
};
mini.onpointermove=e=>{
 if(dragMini?.id!==e.pointerId)return;
 camera.yaw+=(e.clientX-dragMini.x)*.02;
 camera.pitch=clamp(camera.pitch+(e.clientY-dragMini.y)*.02,-halfPi,halfPi);
 dragMini.x=e.clientX;dragMini.y=e.clientY;guideDraw();
};
mini.onlostpointercapture=()=>dragMini=null;
new ResizeObserver(guideDraw).observe(mini);
