'use strict';
const refWindow=$('refWindow'),refCanvas=$('refCanvas'),refCtx=refCanvas.getContext('2d',{willReadFrequently:true});
let refImage=null,refZoom=1,panX=0,panY=0,pickRef=false,refRequest=0;
function referenceLayout(x,y,w,h){
 w=clamp(w,244,innerWidth-8);h=clamp(h,218,innerHeight-8);
 Object.assign(refWindow.style,{width:w+'px',height:h+'px',left:clamp(x,4,innerWidth-w-4)+'px',top:clamp(y,4,innerHeight-h-4)+'px'});
}
function showReference(show){
 refWindow.hidden=!show;press($('refBtn'),show);
 if(show){
  closePanels();
  if(!refWindow.style.width){
   const b=$('stage').getBoundingClientRect();
   referenceLayout(b.left+12,b.top+76,Math.min(310,b.width*.4),Math.min(350,b.height*.66));
  }else adjustReference();
  drawReference();
 }
}
function adjustReference(){
 if(refWindow.hidden)return;
 const b=refWindow.getBoundingClientRect();referenceLayout(b.x,b.y,b.width,b.height);
}
function refScale(){return refZoom*Math.min(refCanvas.width/refImage.width,refCanvas.height/refImage.height)}
function drawReference(){
 if(!refImage||refWindow.hidden)return;
 const w=refCanvas.clientWidth,h=refCanvas.clientHeight;
 if(!w||!h)return;
 refCanvas.width=w;refCanvas.height=h;
 const scale=refScale(),iw=refImage.width*scale,ih=refImage.height*scale;
 const edgeX=(iw+w)/2-Math.min(iw/2,24),edgeY=(ih+h)/2-Math.min(ih/2,24);
 panX=clamp(panX,-edgeX,edgeX);panY=clamp(panY,-edgeY,edgeY);
 refCtx.imageSmoothingEnabled=scale<2;
 refCtx.drawImage(refImage,(w-iw)/2+panX,(h-ih)/2+panY,iw,ih);
}
function refFit(){refZoom=1;panX=panY=0;drawReference()}
function refMagnify(f,x=0,y=0){
 const next=clamp(refZoom*f,.25,20),ratio=next/refZoom;
 panX=x+(panX-x)*ratio;panY=y+(panY-y)*ratio;refZoom=next;drawReference();
}
async function loadReference(file){
 if(!file)return;
 const request=++refRequest;
 try{
  if(!file.type.startsWith('image/'))throw Error();
  const bitmap=await createImageBitmap(file);
  if(request!==refRequest){bitmap.close();return}
  refImage?.close();refImage=bitmap;
  $('emptyRef').hidden=true;refCanvas.hidden=false;showReference(true);refFit();
 }catch{message(tr('Не удалось открыть фото. Попробуй PNG, JPEG или WebP.'))}
}
function dragHandle(el,move,start=()=>true){
 let last;
 el.onpointerdown=e=>{
  if(e.target.closest('button')||!start(e))return;
  el.setPointerCapture(e.pointerId);last={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 el.onpointermove=e=>{
  if(last?.id!==e.pointerId)return;
  move(e.clientX-last.x,e.clientY-last.y);last.x=e.clientX;last.y=e.clientY;
 };
 el.onlostpointercapture=()=>last=null;
}
dragHandle($('refHandle'),(dx,dy)=>referenceLayout(refWindow.offsetLeft+dx,refWindow.offsetTop+dy,refWindow.offsetWidth,refWindow.offsetHeight));
dragHandle($('refResize'),(dx,dy)=>referenceLayout(refWindow.offsetLeft,refWindow.offsetTop,refWindow.offsetWidth+dx,refWindow.offsetHeight+dy));
dragHandle(refCanvas,(dx,dy)=>{panX+=dx;panY+=dy;drawReference()},e=>{
 if(!pickRef&&!e.ctrlKey&&!e.altKey)return true;
 const bytes=refCtx.getImageData(e.offsetX,e.offsetY,1,1).data;
 if(bytes[3]){
  setColor('#'+[...bytes.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join(''));
  if(tool!==2)choose(0);
  if(pickRef)$('refPick').click();
 }
 return false;
});
refCanvas.onwheel=e=>{e.preventDefault();refMagnify(Math.exp(-clamp(e.deltaY,-150,150)*.002),e.offsetX-refCanvas.width/2,e.offsetY-refCanvas.height/2)};
refWindow.ondragover=e=>{e.preventDefault();e.stopPropagation();$('drop').style.display='none';refWindow.classList.add('receiving')};
refWindow.ondragleave=e=>{if(!refWindow.contains(e.relatedTarget))refWindow.classList.remove('receiving')};
refWindow.ondrop=e=>{e.stopPropagation();e.preventDefault();refWindow.classList.remove('receiving');$('drop').style.display='none';loadReference(e.dataTransfer.files[0])};
window.addEventListener('paste',e=>{
 if(document.querySelector('dialog[open]')||e.target.tagName==='INPUT')return;
 const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
 if(file){e.preventDefault();loadReference(file)}
});
window.addEventListener('resize',adjustReference);
new ResizeObserver(drawReference).observe($('refBody'));
action('refBtn',()=>showReference(refWindow.hidden));
action('hideRef',()=>showReference(false));
action('emptyRef',()=>$('refFile').click());action('changeRef',()=>$('refFile').click());
$('refFile').onchange=e=>{loadReference(e.target.files[0]);e.target.value=''};
action('refPlus',()=>refMagnify(1.25));action('refMinus',()=>refMagnify(.8));action('refReset',refFit);
action('refPick',()=>{press($('refPick'),pickRef=!pickRef);refCanvas.style.cursor=pickRef?'crosshair':'grab'});
