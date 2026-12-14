'use strict';
// A separate 256-color table per frame preserves flat skin colors even over a panorama.
// The encoder also runs without a worker in browsers that restrict blob URLs.
function gifFrame(bytes,w,h,delay){
 const colors=new Map(),keys=new Uint32Array(w*h);
 for(let i=0;i<keys.length;i++){
  const p=i*4,key=bytes[p]<<16|bytes[p+1]<<8|bytes[p+2];
  keys[i]=key;colors.set(key,(colors.get(key)||0)+1);
 }
 const ranked=Array.from(colors.keys()).sort((a,b)=>colors.get(b)-colors.get(a));
 const table=ranked.slice(0,256);
 // For photos, reserve half of the palette for less common color ranges.
 if(ranked.length>256){
  const bins=new Set();
  table.length=128;
  for(const key of ranked){
   const bin=key&0xe0e0e0;
   if(!bins.has(bin)&&!table.includes(key))table.push(key);
   bins.add(bin);if(table.length===256)break;
  }
 }
 const index=new Map(table.map((c,i)=>[c,i])),near=new Map();
 function lookup(key){
  if(index.has(key))return index.get(key);
  const bin=key&0xf8f8f8;
  if(near.has(bin))return near.get(bin);
  let min=Infinity,best=0;
  for(let i=0;i<table.length;i++){
   const k=table[i],dist=((key>>16)-(k>>16))**2+((key>>8&255)-(k>>8&255))**2+((key&255)-(k&255))**2;
   if(dist<min){min=dist;best=i}
  }
  near.set(bin,best);return best;
 }
 const result=[33,249,4,4,delay&255,delay>>8,0,0,44,0,0,0,0,w&255,w>>8,h&255,h>>8,135];
 for(let i=0;i<256;i++){const c=table[i]||0;result.push(c>>16,c>>8&255,c&255)}
 result.push(8);
 const codes=new Map();
 let next=258,width=9,bits=0,count=0,block=[];
 function flush(){if(block.length)result.push(block.length,...block);block=[]}
 function write(code){
  bits|=code<<count;count+=width;
  while(count>=8){block.push(bits&255);if(block.length===255)flush();bits>>>=8;count-=8}
  if(next===(1<<width)&&width<12)width++;
 }
 write(256);
 let prefix=lookup(keys[0]);
 for(let i=1;i<keys.length;i++){
  const letter=lookup(keys[i]),key=prefix*256+letter;
  if(codes.has(key)){prefix=codes.get(key);continue}
  write(prefix);
  if(next<4096)codes.set(key,next++);
  else{write(256);codes.clear();next=258;width=9}
  prefix=letter;
 }
 write(prefix);write(257);if(count)block.push(bits&255);flush();result.push(0);
 return Uint8Array.from(result);
}
let gifJob=null;
const gifButton=proButton(motionActions,'GIF','GIF',async()=>{
 if(gifJob){gifJob.cancel=true;return}
 if(recording)return;
 const job=gifJob={cancel:false},w=240,h=280,frames=36;
 const output=[Uint8Array.from([71,73,70,56,57,97,w&255,w>>8,h&255,h>>8,112,0,0,33,255,11,78,69,84,83,67,65,80,69,50,46,48,3,1,0,0,0])];
 const frameCanvas=element('canvas');frameCanvas.width=w;frameCanvas.height=h;
 const g=frameCanvas.getContext('2d',{willReadFrequently:true});
 const wasPlaying=playing,yaw=motionCam.yaw,t=cycle,spin=rotating,pose=poseIndex;
 const period=1/[.32,1.08,1.63,.69][pose]/Number($('speed').value);
 const loops=spin?Math.max(1,Math.round(5/period)):1;
 const delay=Math.max(2,Math.round((spin?5:period)*100/frames));
 const controls=Array.from($('motionDialog').querySelectorAll('button:not([data-close]),select,input')).filter(b=>b!==gifButton&&!b.disabled);
 controls.forEach(b=>b.disabled=true);scene.style.pointerEvents='none';playback(false);
 let worker,url;
 try{
  try{
   url=URL.createObjectURL(new Blob([gifFrame.toString(),'\nself.onmessage=e=>{const out=gifFrame(...e.data);postMessage(out,[out.buffer])}'],{type:'text/javascript'}));
   worker=new Worker(url);
  }catch{}
  for(let i=0;i<frames;i++){
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(job.cancel||!$('motionDialog').open)return;
   gifButton.textContent=bi('Отмена','Cancel')+' · '+Math.round(i/frames*100)+'%';
   cycle=(t+i*loops/frames)%1;motionCam.yaw=yaw+(spin?2*Math.PI*i/frames:0);
   frameMotion(performance.now());captureFrame();
   g.fillStyle='#252333';g.fillRect(0,0,w,h);g.drawImage(capture,0,0,w,h);
   const pixels=g.getImageData(0,0,w,h).data;
   let encoded;
   if(worker){
    try{encoded=await new Promise((resolve,reject)=>{
     worker.onmessage=e=>resolve(e.data);worker.onerror=reject;worker.postMessage([pixels,w,h,delay]);
    })}catch{worker.terminate();worker=null}
   }
   output.push(encoded||gifFrame(pixels,w,h,delay));
  }
  if(!job.cancel){output.push(Uint8Array.of(59));downloadFile(new Blob(output,{type:'image/gif'}),'VoxelSeam.gif')}
 }catch{gifButton.title=bi('Не удалось создать GIF','GIF export failed');message(gifButton.title)}
 finally{
  worker?.terminate();if(url)URL.revokeObjectURL(url);
  controls.forEach(b=>b.disabled=false);scene.style.pointerEvents='';
  gifButton.textContent='GIF';gifJob=null;cycle=t;motionCam.yaw=yaw;
  if($('motionDialog').open)playback(wasPlaying);
 }
});
$('motionDialog').addEventListener('close',()=>{if(gifJob)gifJob.cancel=true});
localized.push(()=>gifButton.title=bi('Скачать зацикленную анимацию с текущим фоном','Download a looping animation with this background'));
