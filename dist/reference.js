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
  let bitmap=await boundedBitmap(file);
  const c=element('canvas'),s=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));
  c.width=Math.max(1,Math.round(bitmap.width*s));c.height=Math.max(1,Math.round(bitmap.height*s));
  c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
  bitmap=await createImageBitmap(c);
  if(request!==refRequest){bitmap.close();return}
  vault.setItem(refKey(book.id),c.toDataURL());refImage?.close();refImage=bitmap;
  $('emptyRef').hidden=true;refCanvas.hidden=false;showReference(true);refFit();
 }catch{message(bi('PNG, JPEG или WebP до 16 МБ и 16 Мп','PNG, JPEG or WebP up to 16 MB and 16 MP'))}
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
  setColor('#'+[...bytes.slice(0,bytes[3]===255?3:4)].map(n=>n.toString(16).padStart(2,'0')).join(''));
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
 if(document.querySelector('dialog[open]:not(#proDialog)')||e.target.tagName==='INPUT')return;
 const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
 if(file){e.preventDefault();loadReference(file)}
});
window.addEventListener('resize',adjustReference);
new ResizeObserver(drawReference).observe($('refBody'));
action('refBtn',()=>showReference(refWindow.hidden));
action('removeRef',()=>{
 if(!refImage||!confirm(bi('Удалить фото из проекта?','Remove this image from the project?')))return;
 vault.removeItem(refKey(book.id));restoreReference();
});
action('hideRef',()=>showReference(false));
action('emptyRef',()=>$('refFile').click());action('changeRef',()=>$('refFile').click());
$('refFile').onchange=e=>{loadReference(e.target.files[0]);e.target.value=''};
action('refPlus',()=>refMagnify(1.25));action('refMinus',()=>refMagnify(.8));action('refReset',refFit);
action('refPick',()=>{press($('refPick'),pickRef=!pickRef);refCanvas.style.cursor=pickRef?'crosshair':'grab'});

// Read encoded dimensions before asking the browser to allocate the decoded image.
async function boundedBitmap(file){
 check(file.size>0&&file.size<=16*1024*1024);
 const d=new DataView(await file.slice(0,512*1024).arrayBuffer());
 const byte=i=>d.getUint8(i),tag=i=>d.getUint32(i);
 let w,h;
 if(tag(0)===0x89504e47&&tag(4)===0x0d0a1a0a&&tag(12)===0x49484452){
  w=tag(16);h=tag(20);
 }else if(d.getUint16(0)===0xffd8){
  for(let i=2;i+9<d.byteLength;){
   check(byte(i++)===255);while(byte(i)===255)i++;
   const t=byte(i++),size=d.getUint16(i);check(size>=2);
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(t)){
    h=d.getUint16(i+3);w=d.getUint16(i+5);break;
   }
   i+=size;
  }
 }else if(tag(0)===0x52494646&&tag(8)===0x57454250){
  if(tag(12)===0x56503858){
   check(!(byte(20)&2));
   w=(d.getUint32(24,true)&0xffffff)+1;h=(d.getUint32(26,true)>>>8)+1;
  }else if(tag(12)===0x5650384c){
   const bits=d.getUint32(21,true);w=(bits&16383)+1;h=((bits>>>14)&16383)+1;
  }else if(tag(12)===0x56503820){w=d.getUint16(26,true)&16383;h=d.getUint16(28,true)&16383}
 }
 check(w&&h&&w<=8192&&h<=8192&&w*h<=16777216);
 const bmp=await createImageBitmap(file);
 if(bmp.width*bmp.height!==w*h){bmp.close();throw Error('Size mismatch')}
 return bmp;
}
async function restoreReference(){
 const request=++refRequest;
 showReference(false);refImage?.close();refImage=null;
 refCanvas.hidden=true;$('emptyRef').hidden=false;
 const url=vault.getItem(refKey(book.id));
 if(!url)return;
 try{
  const bitmap=await boundedBitmap(await (await fetch(url)).blob());
  if(request!==refRequest){bitmap.close();return}
  refImage=bitmap;refCanvas.hidden=false;$('emptyRef').hidden=true;refFit();
 }catch{message(bi('Не удалось восстановить фото','Cannot restore reference'))}
}
