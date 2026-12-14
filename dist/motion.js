'use strict';
// Rotation in model coordinates: X across the shoulders, Y down, Z towards the viewer.
function joint(pivot,offset,angle,roll=0,twist=0){
 const c=Math.cos(angle),s=Math.sin(angle),cr=Math.cos(roll),sr=Math.sin(roll),ct=Math.cos(twist),st=Math.sin(twist);
 return ([x,y,z],vector)=>{
  if(!vector){x-=pivot[0];y-=pivot[1];z-=pivot[2]}
  const v=y*c-z*s,w=z*c+y*s,u=x*cr-v*sr;
  const point=[u*ct+w*st,x*sr+v*cr,w*ct-u*st];
  return vector?point:point.map((n,i)=>n+pivot[i]+offset[i]);
 };
}
function rig(which,t){
 const wave=Math.cos(t),idle=which===0,sneak=which===3,run=which===2;
 const step=[0,.57,.99,.31][which]*wave;
 const swing=idle?.035*Math.sin(t):step*(run?1.06:.78);
 const lean=sneak?.49:run?.105:0;
 const sway=.048+Math.sin(t)*.022;
 const baseShift=[0,0,sneak?-2.8:0],hips=[0,4,0];
 const body=joint(hips,baseShift,-lean);
 const neck=[0,-8,0],shoulder=[0,-6,0];
 const delta=p=>body(p,false).map((n,i)=>n-p[i]);
 const head=joint(neck,delta(neck),.025*Math.cos(2*t),0,.052*Math.sin(t));
 const arms=[-1,1].map(sign=>joint([sign*5,-6,0],delta(shoulder),sign*swing+(sneak?-.23:0),-sign*sway));
 const legs=[-1,1].map(sign=>joint(hips,baseShift,-sign*step));
 return [head,body,...arms,...legs];
}
function draggableView(el,cam,redraw){
 let drag;
 el.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  cam.yaw+=(e.clientX-drag.x)*.016;cam.pitch=clamp(cam.pitch+(e.clientY-drag.y)*.014,-halfPi,halfPi);
  drag.x=e.clientX;drag.y=e.clientY;redraw();
 };
 el.onlostpointercapture=()=>drag=null;
}
const scene=$('player'),motionCam={yaw:-.65,pitch:.1,dx:0,dy:0,zoom:1,previewScale:11.35};
let poseIndex=1,cycle=0,playing=false,previousFrame=0,motionFrame=0;
function frameMotion(now){
 motionFrame=0;
 if(!$('motionDialog').open)return;
 if(playing){
  const elapsed=previousFrame?Math.min(now-previousFrame,100):0;
  motionFrame=requestAnimationFrame(frameMotion);
  if(previousFrame&&elapsed<30)return;
  if(rotating)motionCam.yaw+=elapsed*Math.PI/2500;
  cycle=(cycle+elapsed/1000*[.32,1.08,1.63,.69][poseIndex]*Number($('speed').value))%1;
  $('timebar').value=cycle*1000;
 }
 previousFrame=now;
 motionCam.pose=rig(poseIndex,cycle*2*Math.PI);
 const geom=project(layout,scene.width,scene.height,motionCam,allParts);
 paintWorld($('worldMotion'),motionCam);
 paintModel(scene.getContext('2d'),geom,data,motionCam,[true,true],allParts);
 if(recording)captureFrame();
}
function redrawMotion(){
 if(!motionFrame)motionFrame=requestAnimationFrame(frameMotion);
}
function playback(on){
 playing=on;previousFrame=0;
 const b=$('playback');b.innerHTML=icon(on?'pause':'play');b.title=on?tr('Пауза'):tr('Воспроизвести');
 b.setAttribute('aria-label',b.title);redrawMotion();
}
function selectPose(i){
 poseIndex=i;cycle=0;previousFrame=0;$('timebar').value=0;
 [...$('poses').children].forEach((el,k)=>press(el,k===i));redrawMotion();
}
[...$('poses').children].forEach((el,i)=>el.onclick=()=>selectPose(i));
action('motion',()=>{
 closePanels();hideAngles();motionCam.colors=displayPixels().map(rgba);
 $('motionDialog').showModal();selectPose(poseIndex);
 playback(!matchMedia('(prefers-reduced-motion: reduce)').matches);
});
$('motionDialog').onclose=()=>{
 cancelAnimationFrame(motionFrame);motionFrame=0;playing=false;motionCam.buffers=null;motionCam.colors=null;
};
action('playback',()=>playback(!playing));
action('sideView',()=>{motionCam.yaw=Math.round(motionCam.yaw/halfPi+1)*halfPi;motionCam.pitch=0;redrawMotion()});
$('timebar').oninput=e=>{cycle=+e.target.value/1000;playback(false)};
draggableView(scene,motionCam,redrawMotion);
