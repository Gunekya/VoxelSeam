'use strict';
(()=>{
 const dialog=$('patches'),grid=$('patchGrid'),avatar=$('patchAvatar'),info=$('patchInfo');
 const prefix='skinlab.patch.',cell=32,cam={zoom:1,dx:0,dy:0,previewScale:7.8};
 let face,patch,selection,masking,skipped,drag,output,next,clipped,whole;
 const detail=$('partZoom');
 // Save the twelve faces in atlas order, without the rest of the skin.
 function partPixels(item,model){
  const pixels=blanks(model.resolution);let k=0;
  model.map.forEach(({face},i)=>{if(face.part===item.part)pixels[i]=item.pixels[k++]});
  return k===item.pixels.length?pixels:null;
 }
 function drawDetail(el,model,pixels,part,rotation){
  const front=model.face(part,0,0),center=front.o.map((v,k)=>v+(front.du[k]+front.dv[k])/2);
  center[2]=0;
  const faces=model.all.filter(f=>f.part===part).map(f=>({...f,o:f.o.map((v,i)=>v-center[i])}));
  const camera={yaw:rotation.yaw,pitch:rotation.pitch,dx:0,dy:0,zoom:1,previewScale:Math.min(el.width,el.height)/16};
  const geometry=project({all:faces,resolution:model.resolution},el.width,el.height,camera,allParts);
  paintModel(el.getContext('2d'),geometry,pixels,camera,[true,true],allParts);
 }
 partNames.forEach((v,i)=>$('patchPart').add(new Option(v,i)));
 sideNames.forEach((v,i)=>$('patchSide').add(new Option(v,i)));
 function openShelf(){
  $('patchTitle').textContent=tr('Мои нашивки');
  $('patchShelf').hidden=false;$('patchDesk').hidden=true;
  const list=$('patchCards');list.replaceChildren();
  try{
   const keys=vault.keys().filter(k=>k.startsWith(prefix)).sort().reverse();
   for(const key of keys){
    let item;
    try{item={...JSON.parse(vault.getItem(key)),key}}catch{continue}
    if(!item||!Array.isArray(item.pixels)||!Number.isInteger(item.part)||!partNames[item.part])continue;
    const card=element('div','patchCard'),button=element('button'),cv=element('canvas'),box=element('div','patchArt');
    if(item.whole){
     const model=atlas(item.slim,item.resolution),pixels=partPixels(item,model);
     if(!pixels)continue;
     cv.width=cv.height=100;
     drawDetail(cv,model,pixels,item.part,{yaw:-.47,pitch:.25});
    }else{
     if(item.w*item.h!==item.pixels.length||item.w>24||item.h>24)continue;
     cv.width=item.w;cv.height=item.h;
     const g=cv.getContext('2d');
     item.pixels.forEach((c,i)=>{if(c){g.fillStyle=c;g.fillRect(i%item.w,Math.floor(i/item.w),1,1)}});
     cv.style.width=80*item.w/Math.max(item.w,item.h)+'px';
    }
    box.append(cv);button.append(box,element('strong','',item.name));button.onclick=()=>edit(item);
    const remove=element('button');remove.title=tr('Удалить нашивку');remove.innerHTML=icon('trash-2');
    remove.onclick=()=>{if(confirm(tr('Удалить «')+item.name+tr('» из нашивок?'))){vault.removeItem(key);openShelf()}};
    const footer=element('div','row');footer.append(element('span','',item.whole?tr(partNames[item.part]):item.w+' × '+item.h+' px'),remove);
    card.append(button,footer);list.append(card);
   }
   if(!list.children.length)list.append(element('p','noPoints',tr('Нажми «Из скина», чтобы сохранить узор или целую часть тела, например голову.')));
  }catch{list.textContent=tr('Браузер ограничил доступ к хранилищу.')}
 }
 function edit(item){
  patch=item;$('patchShelf').hidden=true;$('patchDesk').hidden=false;
  $('patchSource').hidden=!!item;$('patchTransform').hidden=!item;
  $('patchTitle').textContent=item?tr('Примерка · ')+item.name:tr('Нашивка из скина');
  $('patchName').value='';$('patchPart').value=item?.part??0;$('patchSide').value=item?.side??0;
  $('patchLayer').value=item?.layer??0;
  $('wholeLayers').value='both';
  $('patchModes').hidden=!!item;
  setMode(!!item?.whole);
 }
 function setMode(full){
  whole=full;
  press($('patchArea'),!whole);press($('patchWhole'),whole);
  $('patchDesk').classList.toggle('whole',whole);
  $('patchSide').parentElement.hidden=$('patchLayer').parentElement.hidden=grid.parentElement.hidden=whole;
  $('wholeLayers').parentElement.hidden=!whole||!patch;
  $('patchPart').disabled=whole&&!!patch;
  $('patchMask').hidden=whole;$('patchTransform').hidden=whole||!patch;
  detail.parentElement.hidden=!whole;
  resetGrid();
 }
 action('patchArea',()=>setMode(false));action('patchWhole',()=>setMode(true));
 function wholePreview(){
  const part=+$('patchPart').value,which=$('wholeLayers').value;
  face=layout.face(part,which==='0'?0:1,0);
  info.classList.remove('warn');
  next=data;
  if(!patch){
   const pixels=data.filter((c,i)=>layout.map[i]?.face.part===part);
   output={whole:true,part,slim,resolution:layout.resolution,pixels};
   $('patchHint').textContent=tr('Сохранятся все шесть граней и оба слоя. Потяни за модель или деталь, чтобы рассмотреть её со всех сторон.');
   const ink=pixels.some(Boolean);
   info.textContent=ink?tr(partNames[part])+tr(' · 6 граней · 2 слоя'):tr('На этой части нет рисунка.');
   $('confirmPatch').disabled=!ink;
  }else{
   const source=atlas(patch.slim,layout.resolution);
   let pixels=resizeSkin(partPixels(patch,atlas(patch.slim,patch.resolution)),layout.resolution);
   const fit=(part===2||part===3)&&patch.slim!==slim;
   if(fit)pixels=changeArms(pixels,source,layout);
   next=transferPixels(data,pixels,layout,[part],which,false);
   const changed=next.some((c,i)=>c!==data[i]);
   $('patchHint').textContent=tr('Выбранные слои этой части заменятся целиком, включая прозрачные пиксели. Остальной скин не изменится.');
   info.textContent=!changed?tr('Эта часть уже совпадает.'):fit?tr('Ширина рукава подогнана под текущую модель.'):tr(view.touch?'Отменить можно стрелкой вверху слева.':'Можно отменить через Ctrl + Z.');
   $('confirmPatch').disabled=!changed;
  }
  $('confirmPatch').querySelector('span').textContent=patch?tr('Вставить'):tr('Сохранить');
  modelPreview();
 }
 $('wholeLayers').onchange=wholePreview;
 function resetGrid(){
  if(whole){cam.yaw=-.48;cam.pitch=.21;wholePreview();return}
  face=layout.face(+$('patchPart').value,+$('patchLayer').value,+$('patchSide').value);
  [cam.yaw,cam.pitch]=angles[face.side];
  masking=false;skipped=new Set();drag=null;
  const x=patch?clamp(patch.x,0,Math.max(0,face.width-patch.w)):0;
  const y=patch?clamp(patch.y,0,Math.max(0,face.height-patch.h)):0;
  selection={x,y,w:patch?.w||face.width,h:patch?.h||face.height};
  grid.width=face.width*cell;grid.height=face.height*cell;
  renderPatch();
 }
 function modelPreview(){
  const geom=project(layout,avatar.width,avatar.height,cam,allParts);
  const shown=displayPixels(composite(null,next));
  paintModel(avatar.getContext('2d'),geom,shown,cam,[true,true],allParts);
  if(whole)drawDetail(detail,layout,shown,face.part,cam);
 }
 function renderPatch(){
  const {x,y,w,h}=selection;
  const pixels=[],g=grid.getContext('2d');
  next=data.slice();clipped=0;
  let changed=0,ink=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=x+i,v=y+j;
   if(patch){
    const c=patch.pixels[j*w+i];
    if(!c)continue;
    if(u<0||v<0||u>=face.width||v>=face.height){clipped++;continue}
    const k=face.at(u,v);
    if(next[k]!==c)changed++;
    next[k]=c;
   }else{
    const k=face.at(u,v),c=skipped.has(k)?null:data[k];
    if(c)ink++;pixels.push(c);
   }
  }
  output={...selection,pixels,part:face.part,side:face.side,layer:face.layer};
  g.clearRect(0,0,grid.width,grid.height);
  for(let j=0;j<face.height;j++)for(let i=0;i<face.width;i++){
   const idx=face.at(i,j),c=next[idx],a=i*cell,b=j*cell;
   const inside=i>=x&&i<x+w&&j>=y&&j<y+h;
   if(c){g.fillStyle=c;g.fillRect(a,b,cell,cell)}
   if(!patch&&(!inside||skipped.has(idx))){g.fillStyle='#10101bbb';g.fillRect(a,b,cell,cell)}
   g.strokeStyle='#19162665';g.lineWidth=1;g.strokeRect(a+.5,b+.5,cell-1,cell-1);
  }
  g.strokeStyle='#271838';g.lineWidth=5;g.strokeRect(cell*x+2.5,cell*y+2.5,w*cell-5,h*cell-5);
  g.strokeStyle=clipped?'#ffb56a':'#d7c1ff';g.lineWidth=3;g.strokeRect(cell*x+1.5,cell*y+1.5,w*cell-3,h*cell-3);
  $('patchHint').textContent=patch?tr('Нажми на сетку или потяни нашивку. Прозрачные места останутся без изменений.'):masking?tr('Проведи по лишним пикселям внутри рамки. Повторный мазок вернёт их.'):tr('Выдели прямоугольник на сетке. Кнопка «Исключить» убирает лишние пиксели из нашивки.');
  press($('patchMask'),masking);
  info.classList.toggle('warn',!!clipped);
  info.textContent=patch?(clipped?tr('За краем грани останется пикселей: ')+clipped:changed?tr('Размер нашивки ')+w+' × '+h+' px':tr('Совпадает с текущим рисунком.')):(ink?w+' × '+h+tr(' px · Выбрано пикселей: ')+ink:tr('Выбрана пустая область. Попробуй другую грань или слой.'));
  $('confirmPatch').querySelector('span').textContent=patch?(clipped?tr('Обрезать и вставить'):tr('Вставить')):tr('Сохранить');
  $('confirmPatch').disabled=patch?!changed:!ink;
  modelPreview();
 }
 function coord(e){
  const r=grid.getBoundingClientRect();
  return [clamp(Math.floor((e.clientX-r.left)*face.width/r.width),0,face.width-1),clamp(Math.floor((e.clientY-r.top)*face.height/r.height),0,face.height-1)];
 }
 function update(e){
  if(e.pointerId!==drag?.id)return;
  const [x,y]=coord(e),s=selection;
  if(patch){
   s.x=x-drag.dx;s.y=y-drag.dy;
  }else if(masking){
   if(x<s.x||y<s.y||x>=s.x+s.w||y>=s.y+s.h)return;
   const k=face.at(x,y);if(drag.erase)skipped.add(k);else skipped.delete(k);
  }else selection={x:Math.min(drag.x,x),y:Math.min(drag.y,y),w:Math.abs(drag.x-x)+1,h:Math.abs(drag.y-y)+1};
  renderPatch();
 }
 grid.onpointerdown=e=>{
  grid.setPointerCapture(e.pointerId);
  const [x,y]=coord(e),s=selection;
  const on=x>=s.x&&x<s.x+s.w&&y>=s.y&&y<s.y+s.h;
  drag={x,y,id:e.pointerId,dx:on?x-s.x:Math.floor((s.w-1)/2),dy:on?y-s.y:Math.floor((s.h-1)/2),erase:!skipped.has(face.at(x,y))};
  if(!patch&&!masking)skipped.clear();
  update(e);
 };
 grid.onpointermove=update;grid.onlostpointercapture=()=>drag=null;
 action('patchMask',()=>{masking=!masking;renderPatch()});
 function transform(turn){
  const {w,h,pixels}=patch,arr=[];
  pixels.forEach((c,i)=>{
   const x=i%w,y=Math.floor(i/w);
   arr[turn?(w-1-x)*h+y:y*w+w-1-x]=c;
  });
  patch={...patch,pixels:arr,w:turn?h:w,h:turn?w:h};
  selection.w=patch.w;selection.h=patch.h;
  selection.x=clamp(selection.x,0,Math.max(0,face.width-patch.w));
  selection.y=clamp(selection.y,0,Math.max(0,face.height-patch.h));renderPatch();
 }
 action('rotatePatch',()=>transform(true));action('flipPatch',()=>transform(false));
 action('confirmPatch',()=>{
  if(patch){
   if(!writable())return;begin();book.patches=[...new Set([...(book.patches||[]),patch.key])];data=next;commit();if(whole)layers=[true,true];chooseLayer(face.layer);parts[face.part]=true;press($('parts').children[face.part],true);invalidate();dialog.close();message(tr(view.touch?'Готово · Отмена стрелкой вверху слева':'Нашивка добавлена · Ctrl + Z для отмены'));
  }else{
   const name=$('patchName').value.trim()||tr(partNames[face.part])+(whole?'':' · '+tr(sideNames[face.side]));
   try{vault.setItem(prefix+uid(),JSON.stringify({...output,name}))}
   catch{info.textContent=tr('Не удалось сохранить. Проверь свободное место в браузере.');return}
   openShelf();
  }
 });
 for(const key of ['patchPart','patchSide','patchLayer'])$(key).onchange=resetGrid;
 draggableView(avatar,cam,modelPreview);draggableView(detail,cam,modelPreview);
 action('patchBtn',()=>{closePanels();openShelf();dialog.showModal()});
 action('cutPatch',()=>edit(null));action('backShelf',openShelf);
})();
