'use strict';
const $=id=>document.getElementById(id);
const icon=name=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-i]').forEach(el=>{
 el.insertAdjacentHTML('afterbegin',icon(el.dataset.i));
 if(el.title)el.setAttribute('aria-label',el.title);
});
function press(el,val){el.setAttribute('aria-pressed',String(val))}
function action(el,fn){$(el).onclick=fn}
let timer;
function message(text){clearTimeout(timer);$('toast').textContent=text;$('toast').style.opacity=1;timer=setTimeout(()=>$('toast').style.opacity=0,2600)}
const canvas=$('canvas'),ctx=canvas.getContext('2d'),png=document.createElement('canvas');
png.width=png.height=64;
const tex=png.getContext('2d',{willReadFrequently:true});
let data=starter(),slim=true,layout=atlas(slim),parts=Array(6).fill(true),layers=[true,true],layer=1;
let view={trackCenters:true,flat:false,grid:false},cache,frame,hover=-1,moving=null,space=false;
let color='#9664ff',hue=260,sat=.6,val=1,tool=0,prevTool=0,mirror=false,size=1,custom=[];
let undo=[],redo=[],before=null,exportName='';
const storageKey='skinlab.draft.v1';
let shadowEffect=null;
const snapshot=()=>({...stackSnapshot(),shadowEffect,data:data.slice(),slim,name:$('name').value});
function fitName(){ctx.font='700 16px Manrope, sans-serif';$('name').style.width=Math.ceil(ctx.measureText($('name').value).width+7)+'px'}
function save(){return saveProject()}
function syncModel(){
 const resolution=skinSize(data);
 layout=atlas(slim,resolution);$('projectSize').value=resolution;
 if(png.width!==resolution)png.width=png.height=resolution;
 $('type').value=slim?'slim':'wide';hover=-1;fitName();cache=null;
}
function restore(s){resetStack(s);if($('name').value!==s.name)exportName='';shadowEffect=s.shadowEffect||null;data=s.data.slice();slim=s.slim;$('name').value=s.name;syncModel();refresh()}
function begin(){before=snapshot()}
function commit(force=false){
 if(!before)return;
 if(force||before.shadowEffect!==shadowEffect||before.slim!==slim||before.name!==$('name').value||data.some((c,i)=>c!==before.data[i])){
  finishIntro();countEdit();undo.push(historyEntry(before,force));if(undo.length>80)undo.shift();redo=[];refresh();
 }
 before=null;
}
function historyMove(src,dest){
 if(!src.length||moving)return;
 const entry=src.pop();
 const surface=entry.surface&&{layer,layers:layers.slice()};
 if(surface){layer=entry.surface.layer;layers=entry.surface.layers.slice();showLayers()}
 if(entry.changes){
  const pixels=entry.sheet===activeSheet?data:sheets[entry.sheet].pixels;
  dest.push({...entry,surface,changes:entry.changes.map(([k])=>[k,pixels[k]])});
  if(entry.sheet!==activeSheet){
   sheets[activeSheet].pixels=data;activeSheet=entry.sheet;data=pixels.slice();sheets[activeSheet].pixels=null;
  }
  for(const [k,c] of entry.changes)data[k]=c;
  updateDock();refresh();return;
 }
 dest.push({...snapshot(),surface});restore(entry);
}
action('undo',()=>historyMove(undo,redo));action('redo',()=>historyMove(redo,undo));
function rgba(c){
 if(!c)return [0,0,0,0];
 return [1,3,5,7].map(k=>k>=c.length?255:parseInt(c.slice(k,k+2),16));
}
function texture(){
 let img=tex.createImageData(layout.resolution,layout.resolution);
 displayPixels().forEach((c,i)=>img.data.set(rgba(c),4*i));tex.putImageData(img,0,0);
}
function refresh(){
 if($('proDialog')?.open)refreshWorkbench();
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 updateEffectRow();texture();save();if(prefs.tabs)updateDock();draw();
 document.querySelectorAll('.layer img').forEach((img,l)=>{
  let thumb=document.createElement('canvas');const edge=8*layout.density;thumb.width=thumb.height=edge;
  thumb.getContext('2d').drawImage(png,edge*(1+l*4),edge,edge,edge,0,0,edge,edge);
  img.src=thumb.toDataURL();
 });
}
function home(){
 Object.assign(view,{yaw:view.flat?0:-.43,pitch:view.flat?0:.18,zoom:1,dx:0,dy:0});
 invalidate();
}
function invalidate(){cache=null;hover=-1;draw()}
function draw(){if(!frame)frame=requestAnimationFrame(render)}
function render(){
 frame=0;
 const W=canvas.width,H=canvas.height;
 if(!book||!W||!H)return;
 cache??=project(layout,W,H,view,parts);
 const hilite=new Set(hover>=0?brush(hover):[]);
 if(mirror)for(let k of [...hilite])hilite.add(reflect(k,layout));
 if(mask)for(const k of mask)hilite.add(k);
 if(!view.flat&&typeof paintWorld==='function')paintWorld($('worldMain'),view);
 paintModel(ctx,cache,displayPixels(),view,layers,parts,layer,hilite);
 if(view.flat)updateGuide();
 $('percent').textContent=Math.round(100*view.zoom)+'%';
 $('out').disabled=view.zoom<=.45;$('in').disabled=view.zoom>=6;
}
function paintModel(ctx,cache,data,view,layers,parts,layer=1,hilite=new Set()){
 const {width:W,height:H}=ctx.canvas;
 const {planes:[base,outer],lights,scale,cx,cy}=cache;
 let {xmin,xmax,ymin,ymax}=cache;
 // Restrict repaint to changed texels while the 3D camera and visibility stay fixed.
 const state=[view.grid,layer,...layers].join('/');
 const partial=view.trackCenters&&!view.flat&&cache.painted===state&&cache.lut===view.lightTable;
 cache.painted=state;cache.lut=view.lightTable;
 const affected=partial?new Set():null;
 if(partial){
  for(const k of cache.marks)if(!hilite.has(k))affected.add(k);
  for(const k of hilite)if(!cache.marks.has(k))affected.add(k);
 }
 cache.marks=hilite;
 // Reuse the canvas-sized pixel buffer and parse only changed texture colors.
 if(view.frameImage?.width!==W||view.frameImage.height!==H)view.frameImage=ctx.createImageData(W,H);
 const im=view.frameImage,pix=im.data;
 if(!partial)pix.fill(0);
 let colors=view.colors;
 if(!colors){
  const prev=view.lastPixels??=[];
  colors=view.rgbaPixels??=[];
  for(let i=0;i<data.length;i++){
   if(prev[i]!==data[i]||!colors[i]){
    prev[i]=data[i];colors[i]=rgba(data[i]);affected?.add(i);
   }
  }
 }
 if(partial){
  let x0=W,y0=H,x1=0,y1=0;
  const pad=Math.ceil(scale*1.25)+2;
  for(const idx of affected){
   const point=cache.centers.get(idx);if(!point)continue;
   const [x,y]=point;
   x0=Math.min(x0,Math.floor(x)-pad);x1=Math.max(x1,Math.ceil(x)+pad);
   y0=Math.min(y0,Math.floor(y)-pad);y1=Math.max(y1,Math.ceil(y)+pad);
  }
  xmin=Math.max(xmin,x0);xmax=Math.min(xmax,x1);ymin=Math.max(ymin,y0);ymax=Math.min(ymax,y1);
  if(xmin>=xmax||ymin>=ymax)return;
 }
 const grid=view.grid&&scale>4;
 const lut=!view.flat&&view.lightTable;
 for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
  const k=y*W+x,p=k*4,A=base.uv[k],B=outer.uv[k];
  if(A<0&&B<0)continue;
  let a=A>=0&&layers[0]?colors[A]:null,b=B>=0&&layers[1]&&(!view.pose||outer.depth[k]>=base.depth[k])?colors[B]:null;
  if(!a&&!b)continue;
  const idx=layer===1&&b?B:a?A:B;
  const line=grid&&(idx===B?outer.grid[k]:base.grid[k]);
  let checker=(((x>>3)+(y>>3))%2)*20+66;
  const alpha=b?b[3]/255:0;
  let marked=hilite.has(idx);
  for(let n=0;n<3;n++){
   let v=a&&a[3]?a[n]*lights[A]:checker;
   if(alpha)v=v*(1-alpha)+b[n]*lights[B]*alpha;
   if(line)v=v*.48+30;
   pix[p+n]=marked?v*.45+135:lut?lut[n][clamp(Math.round(v),0,255)]:v;
  }
  pix[p+3]=alpha||a?.[3]?255:marked?185:line?145:view.flat?190:92;
 }
 if(partial)ctx.putImageData(im,0,0,xmin,ymin,xmax-xmin,ymax-ymin);
 else ctx.putImageData(im,0,0);
 ctx.save();
 if(partial){ctx.beginPath();ctx.rect(xmin,ymin,xmax-xmin,ymax-ymin);ctx.clip()}
 ctx.globalCompositeOperation='destination-over';
 if(!view.flat&&(parts[4]||parts[5])){
  ctx.translate(cx,cy+scale*16*Math.cos(view.pitch));ctx.scale(scale,scale*.23);
  let glow=ctx.createRadialGradient(0,0,0,0,0,8.5);glow.addColorStop(0,'#090712b0');glow.addColorStop(1,'#0d0a1a00');ctx.fillStyle=glow;ctx.fillRect(-9,-9,18,18);
 }
 ctx.restore();
}
function resizeStage(turn=false){
 view.touch=matchMedia('(pointer:coarse)').matches;
 view.compact=matchMedia('(min-width:560px) and (max-width:910px) and (max-height:500px)').matches||!!$('proDialog')?.open&&innerWidth<600;
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const limit=turn?560000:view.touch?1150000:2100000;
 const ratio=Math.min(1,Math.sqrt(limit/Math.max(1,w*h)));
 const scale=ratio/(view.resolution||1);view.resolution=ratio;
 view.dx*=scale;view.dy*=scale;
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);invalidate();fitName();
}
new ResizeObserver(()=>resizeStage()).observe(canvas);
function pointerPos(e){
 return [e.offsetX*canvas.width/canvas.clientWidth,e.offsetY*canvas.height/canvas.clientHeight];
}
function pixel(x,y,picking=false){
 if(!cache||x<0||y<0||x>=canvas.width||y>=canvas.height)return -1;
 let k=(y|0)*canvas.width+(x|0),[a,b]=cache.planes.map(p=>p.uv[k]);
 if(view.flat)return a>=0&&layers[0]?a:b>=0&&layers[1]?b:-1;
 if(picking)return b>=0&&layers[1]&&composite()[b]?b:layers[0]?a:-1;
 return layer?b:a;
}
function zoom(f,x=canvas.width/2,y=canvas.height/2){
 let z=clamp(view.zoom*f,.45,6),ratio=z/view.zoom;
 view.dx=(view.dx+canvas.width/2-x)*ratio+x-canvas.width/2;
 view.dy=(view.dy+canvas.height/2-y)*ratio+y-canvas.height/2;
 view.zoom=z;invalidate();
}
action('out',()=>zoom(1/1.2));action('in',()=>zoom(1.2));action('percent',()=>{view.dx=view.dy=0;zoom(1/view.zoom)});
action('reset',home);
function hideAngles(){$('angles').hidden=true;$('angle').setAttribute('aria-expanded','false')}
action('angle',()=>{
 $('angles').hidden=!$('angles').hidden;
 $('angle').setAttribute('aria-expanded',!$('angles').hidden);
});
const halfPi=Math.PI/2;
[[0,0],[halfPi,0],[Math.PI,0],[-halfPi,0],[0,halfPi],[0,-halfPi]].forEach(([yaw,pitch],i)=>{
 const btn=document.createElement('button');btn.textContent=tr(sideNames[i]);
 btn.onclick=()=>{Object.assign(view,{yaw,pitch,dx:0,dy:0});hideAngles();invalidate()};
 $('angles').append(btn);
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#angles,#angle'))hideAngles()});
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0018),...pointerPos(e))};
function mode(flat){
 $('stage').classList.toggle('split',flat);$('guide').hidden=!flat;
 hideAngles();$('angle').hidden=flat;view.flat=flat;press($('flat'),flat);press($('three'),!flat);home();tips();
}
function tips(){editorTips()}
action('flat',()=>mode(true));action('three',()=>mode(false));
action('grid',()=>{press($('grid'),view.grid=!view.grid);draw()});
action('focus',()=>{proDialog.close();let on=document.body.classList.toggle('focus');$('focus').innerHTML=icon(on?'minimize':'maximize');$('focus').title=on?tr('Вернуть панели'):tr('Скрыть панели');updateDock()});
const toolDefs=[['pencil','Карандаш','B','Рисовать выбранным цветом'],['eraser','Ластик','E','Стирать пиксели'],['paint-bucket','Заливка','F','Залить область одного цвета или всю сторону'],['pipette','Пипетка','I','Взять цвет со скина · Ctrl + ЛКМ'],['sun-medium','Свет и тень','D','Выбери свет или тень. Shift затемняет'],['hand','Перемещение','H','Перетащить скин по холсту']];
$('focus').title='Скрыть панели';
const brushModes=$('brushModes'),fileControls=$('name').parentElement;
const narrowEditor=matchMedia('(max-width:910px)');
function placeControls(){
 if(narrowEditor.matches){
  $('mobilePro').before(brushModes);
  $('left').prepend(fileControls);
 }else{
  document.querySelector('.settings').prepend(brushModes);
  $('saved').before(fileControls);
 }
 closePanels();
}
narrowEditor.addEventListener('change',placeControls);
placeControls();
let darkBrush=false,fillFace=false;
function setBrushMode(shade,second){
 if(shade)darkBrush=second;else fillFace=second;
 press($(shade?'lightBrush':'fillColor'),!second);
 press($(shade?'darkBrush':'fillFace'),second);
 closePanels();draw();
}
action('lightBrush',()=>setBrushMode(true,false));
action('darkBrush',()=>setBrushMode(true,true));
action('fillColor',()=>setBrushMode(false,false));
action('fillFace',()=>setBrushMode(false,true));
function choose(t){
 special='';
 if(t===3&&tool!==3)prevTool=tool===2?2:0;
 brushModes.hidden=t!==2&&t!==4;
 $('lightBrush').hidden=$('darkBrush').hidden=t!==4;
 $('fillColor').hidden=$('fillFace').hidden=t!==2;
 tool=t;updateDock();[...$('tools').children].forEach((el,i)=>press(el,i===t));
 hover=-1;draw();closePanels();tips();
 if(proDialog.open&&t>1)proDialog.close();
}
toolDefs.forEach(([i,title,key,hint],t)=>{
 let b=document.createElement('button');b.innerHTML=icon(i)+title+'<kbd>'+key+'</kbd>';b.title=hint+' ('+key+')';
 b.onclick=()=>choose(t);$('tools').append(b);
});
action('pick',()=>choose(3));
$('size').oninput=e=>{
 size=+e.target.value;if($('proSize'))$('proSize').value=size;$('sizeVal').value=size+' px';$('size').style.setProperty('--amount',(size-1)/7*100+'%');draw()
};
action('mirror',()=>{press($('mirror'),mirror=!mirror);syncToggles();draw()});
let wrapBrush=false;
action('seam',()=>{
 press($('seam'),wrapBrush=!wrapBrush);syncToggles();draw();
 message(wrapBrush?tr('Веди кисть за край грани · Работает в 2D и 3D'):tr('Обычная кисть'));
});
function canWrap(){return wrapBrush&&(tool===0||tool===1||tool===4)}
function facePixels(index){
 const {face}=layout.map[index],pixels=[];
 for(let y=0;y<face.height;y++)for(let x=0;x<face.width;x++)pixels.push(face.at(x,y));
 return pixels;
}
function brush(index){
 if(tool===2&&fillFace)return facePixels(index);
 let {face:f,i,j}=layout.map[index],out=[];
 let n=tool===2||tool===3?1:size,start=-Math.floor((n-1)/2);
 const fold=canWrap();
 for(let y=start;y<start+n;y++)for(let x=start;x<start+n;x++){
  if(n>1&&prefs.round&&Math.hypot(x-start-(n-1)/2,y-start-(n-1)/2)>n/2)continue;
  if(i+x>=0&&j+y>=0&&i+x<f.width&&j+y<f.height)out.push(f.at(i+x,j+y));
  else if(fold){
   const wrapped=acrossEdge(layout,f,i+x,j+y);
   if(wrapped>=0)out.push(wrapped);
  }
 }
 return out;
}
function flood(index,wrap=false){
 let matching=data[index],q=[index],seen=new Set(q);
 for(let k=0;k<q.length;k++){
  let {face:f,i,j}=layout.map[q[k]];
  for(let [x,y] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
   const p=wrap?acrossEdge(layout,f,x,y):f.at(x,y);if(p<0||!wrap&&(x<0||y<0||x>=f.width||y>=f.height)||seen.has(p)||mask&&!wrap&&!mask.has(p)||matching!==data[p])continue;
   q.push(p);seen.add(p);
  }
 }
 return q;
}
function dab(idx,dark){
 if(idx<0)return;
 if(moving.last===idx)return;
 moving.last=idx;if(moving.step++%prefs.spacing)return;
 let list=tool===2&&!fillFace?flood(idx):brush(idx);
 if(mirror)list.push(...list.map(i=>reflect(i,layout)));
 for(let i of list){
  if(!prefs.flow&&moving.seen.has(i))continue;
  moving.seen.add(i);
  ink(i,tool===1?null:tool===4?tint(data[i],dark||darkBrush?-18:18):color,tool!==0);
 }
 draw();
}
function strokePixel(x,y){
 const idx=pixel(x,y);
 if(!moving.face||!cache)return idx;
 const hit=layout.map[idx]?.face;
 // Use real visible surfaces in 3D. Beyond the silhouette, extend the last
 // visible plane. In 2D, ignore unrelated neighbours in the packed PNG.
 if(!view.flat&&hit?.part===moving.face.part&&hit.layer===moving.face.layer){
  moving.face=hit;return idx;
 }
 const local=cache.faceCoords.get(moving.face);
 if(!local)return -1;
 const [i,j]=local(x,y);
 return acrossEdge(layout,moving.face,i,j);
}
function stroke(x,y,dark){
 const {x:ox,y:oy}=moving;
 let steps=Math.ceil(Math.hypot(x-ox,y-oy))||1,prev=-1;
 for(let s=1;s<=steps;s++){
  let idx=strokePixel(ox+(x-ox)*s/steps,oy+(y-oy)*s/steps);
  if(idx===prev||idx<0)continue;
  if(view.flat&&layout.map[idx].face.layer!==layer)continue;
  dab(idx,dark);prev=idx;
 }
}
canvas.oncontextmenu=e=>e.preventDefault();
// Wait for a tap or an intentional drag before marking the first pixel.
const fingers=new Map();
let firstTouch=null,pinching=false;
function span(){
 const [a,b]=fingers.values();
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
}
canvas.onpointerdown=e=>{
 if(moving?.mini||closePanels()||e.button===2&&mask&&!e.ctrlKey)return;
 if(e.pointerType!=='touch'){
  if(!moving&&!fingers.size)startStroke(e);
  return;
 }
 if(moving&&!fingers.has(moving.id))return;
 canvas.setPointerCapture(e.pointerId);
 const [x,y]=pointerPos(e);fingers.set(e.pointerId,{x,y});
 if(fingers.size===1){
  firstTouch={pointerId:e.pointerId,offsetX:e.offsetX,offsetY:e.offsetY,button:0,pointerType:'touch'};
  return;
 }
 pinching=true;firstTouch=null;
 // A second finger can arrive after a short drag. Cancel that draft without adding an undo.
 if(moving?.kind==='paint'&&before){
  data=before.data;if(special)mask=moving.prior;before=null;updateDock();
  layer=moving.startLayer;layers=moving.startLayers;showLayers();
 }
 moving=null;hover=-1;$('strokeFace').hidden=true;draw();
};
function startStroke(e){
 if(e.ctrlKey&&e.button===2){e.preventDefault();historyMove(undo,redo);return}
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 if(!cache)render();
 const [x,y]=pointerPos(e),dropper=tool===3||e.altKey||(e.ctrlKey&&e.button===0);
 let idx=pixel(x,y,dropper);
 let kind=e.button===1||space?'pan':e.button===2||idx<0?(view.flat?'pan':'turn'):tool===5&&!dropper?'pan':'paint';
 if(e.pointerType==='touch'&&prefs.penOnly)kind=view.flat?'pan':'turn';
 if(kind==='paint'&&dropper){
  const sampled=composite()[idx];if(sampled){setColor(sampled);if(tool===3&&!e.ctrlKey&&!e.altKey)choose(prevTool)}
  else message(tr('Здесь прозрачный пиксель'));
  return;
 }
 if(kind==='paint'&&!['wand','rect','lasso'].includes(special)&&!writable())return;
 if(e.pointerType!=='touch')canvas.setPointerCapture(e.pointerId);
 moving={id:e.pointerId,x,y,kind,step:0,pen:e.pointerType==='pen',pressure:e.pressure||1,seen:new Set(),startLayer:layer,startLayers:layers.slice()};
 if(kind==='paint'){
  hover=idx;
  let f=layout.map[idx].face;
  if(canWrap())moving.face=f;
  if(view.flat&&layer!==f.layer)chooseLayer(f.layer);
  if(!view.flat&&layer===0&&layers[1]){
   const above=cache.planes[1].uv[Math.floor(y)*canvas.width+Math.floor(x)];
   if(composite()[above]){layers[1]=false;showLayers();message(tr('Верхний слой скрыт, чтобы видеть основу'))}
  }
  begin();if(special)specialStart(idx,x,y);else dab(idx,e.shiftKey);
 }else{canvas.style.cursor='grabbing';hover=-1;draw()}
};
canvas.onpointermove=e=>{
 const [x,y]=pointerPos(e);
 if(fingers.has(e.pointerId)){
  const prev=fingers.size===2?span():null;
  fingers.set(e.pointerId,{x,y});
  if(pinching){
   if(prev){
    const next=span();
    zoom(next.d/prev.d,prev.x,prev.y);
    view.dx+=next.x-prev.x;view.dy+=next.y-prev.y;
   }
   return;
  }
  if(firstTouch){
   if(Math.hypot(e.offsetX-firstTouch.offsetX,e.offsetY-firstTouch.offsetY)<4)return;
   startStroke(firstTouch);firstTouch=null;
  }
 }
 if(!moving){
  let idx=pixel(x,y,tool===3||e.altKey||e.ctrlKey);
  canvas.style.cursor=space||tool===5||idx<0?'grab':'crosshair';
  if(idx!==hover){hover=idx;draw()}
  return;
 }
 if(moving.mini||e.pointerId!==moving.id)return;
 let dx=x-moving.x,dy=y-moving.y;
 if(moving.kind==='pan'){view.dx+=dx;view.dy+=dy;invalidate()}
 else if(moving.kind==='turn'){
  view.yaw+=dx*.012/view.resolution;view.pitch=clamp(view.pitch+dy*.012/view.resolution,-Math.PI/2,Math.PI/2);invalidate();
  scheduleResolution();
  }else if(tool!==2){
  moving.pressure=e.pressure||1;
  if(special)specialDrag(x,y);else stroke(x,y,e.shiftKey);hover=strokePixel(x,y);
  if(moving.face){
   const f=layout.map[hover]?.face;
   $('strokeFace').hidden=!f;
   if(f)$('strokeFace').textContent=tr(partNames[f.part])+' · '+tr(sideNames[f.side]);
  }
 }
 moving.x=x;moving.y=y;
};
function release(e){
 if(fingers.delete(e.pointerId)){
  if(pinching){
   if(!fingers.size)pinching=false;
   return;
  }
  if(firstTouch&&e.type==='pointerup')startStroke(firstTouch);
  firstTouch=null;
 }
 if(!moving||moving.mini||e.pointerId!==moving.id)return;
 if(moving.kind==='paint'){
  if(tool===4&&![...moving.seen].some(i=>data[i])){
   message(tr(layer===1?'Здесь прозрачно. Выбери основной слой в панели цвета.':'На прозрачном пикселе нет цвета для изменения.'));
  }
  if(e.type==='pointercancel'&&before){data=before.data;before=null;if(special)mask=moving.prior}
  if(moving.invalid)message(bi('За пределами развёртки','Outside the UV map'));
  commit();updateDock();
 }
 $('strokeFace').hidden=true;
 moving=null;hover=view.flat&&(tool!==2||!fillFace)?pixel(...pointerPos(e)):-1;canvas.style.cursor='grab';draw();
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
canvas.onpointerleave=e=>{
 if(view.flat&&e.pointerType==='touch')return;
 hover=-1;draw();
};
partNames.forEach((name,i)=>{
 let b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);press(b,true);
 b.onclick=()=>{parts[i]=!parts[i];press(b,parts[i]);invalidate()};$('parts').append(b);
});
function reveal(){parts.fill(true);[...$('parts').children].forEach(b=>press(b,true));invalidate()}
action('reveal',reveal);
$('type').onchange=()=>{
 const next=$('type').value==='slim';if(next===slim)return;
 begin();convertStack(next);data=changeArms(data,layout,atlas(next,layout.resolution));slim=next;syncModel();commit();
 message(tr('Рукава подогнаны под модель. Можно отменить'));
};
['Основной','Верхний'].forEach((label,i)=>{
 let row=document.createElement('div');row.className='layer';row.innerHTML='<button><img alt="">'+label+'</button><button></button>';
 row.firstChild.title=i?'Аксессуары, одежда и волосы':'Основа скина';
 row.firstChild.onclick=()=>{chooseSurface(i);closePanels()};
 row.lastChild.onclick=()=>{
  layers[i]=!layers[i];
  if(!layers[i]&&layer===i){layer=1-i;layers[layer]=true}
  showLayers()
 };
 $('layerList').append(row);
});
function chooseLayer(i){layer=i;layers[i]=true;showLayers()}
function showLayers(){
 [...$('layerList').children].forEach((row,i)=>{
  row.classList.toggle('active',i===layer);
  row.firstChild.setAttribute('aria-current',i===layer);
  row.lastChild.innerHTML=icon(layers[i]?'eye':'eye-off');
  row.lastChild.title=(layers[i]?tr('Скрыть '):tr('Показать '))+(i?tr('верхний слой'):tr('основной слой'));
  row.lastChild.setAttribute('aria-label',row.lastChild.title);
 });draw();tips();
}
const swatches=['#fffaff','#c8c8d8','#88899f','#53556b','#343345','#242330','#11111b',
 '#ff6b79','#ff9952','#ffda5f','#73df88','#4bded5','#649bff','#9664ff',
 '#ff9aca','#ffcdad','#e99b7c','#bc765c','#824945','#593847','#352537',
 '#e24063','#f56d33','#d69b30','#36aa77','#249ba6','#4166e8','#6737cd'];
function palette(){
 $('palette').replaceChildren();
 $('palette').scrollTop=0;
 for(let c of new Set([...custom,...swatches])){
  let b=document.createElement('button');b.style.backgroundColor=c;b.title=c.toUpperCase();b.setAttribute('aria-label',tr('Цвет ')+c);press(b,color===c);
  b.onclick=()=>{setColor(c);if(tool!==0&&tool!==2)choose(0);closePanels()};$('palette').append(b);
 }
}
action('add',()=>{
 if([...custom,...swatches].includes(color))return message(tr('Цвет уже в палитре'));
 custom.unshift(color);palette();save();message(tr('Цвет добавлен в палитру'));
});
function syncColor(){
 let f=n=>{let k=(n+hue/60)%6;return Math.round(255*val*(1-sat*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};
 color='#'+f(5)+f(3)+f(1)+color.slice(7);
 document.body.style.setProperty('--color',color);document.body.style.setProperty('--hue','hsl('+hue+',100%,50%)');
 $('native').value=color.slice(0,7);$('hex').value=color.slice(1).toUpperCase();
 let mark=$('sv').firstChild;mark.style.left=sat*100+'%';mark.style.top=(1-val)*100+'%';
 $('hue').firstChild.style.left=hue/3.6+'%';$('hue').setAttribute('aria-valuenow',Math.round(hue));
 [...$('palette').children].forEach(b=>press(b,b.title===color.toUpperCase()));
 if($('proDialog')?.open||document.querySelector('#proDock canvas'))paintSamples();
}
function setColor(c){
 color=c;
 let [r,g,b]=rgba(c).map(n=>n/255),max=Math.max(r,g,b),dif=max-Math.min(r,g,b);
 val=max;sat=max?dif/max:0;
 if(dif)hue=(((max===r?(g-b)/dif:max===g?(b-r)/dif+2:(r-g)/dif+4)*60)+360)%360;
 syncColor();
}
$('native').oninput=e=>setColor(e.target.value);
$('hex').onchange=e=>{
 let str=e.target.value.trim().replace(/^#/,'');if(str.length===3)str=[...str].map(x=>x+x).join('');
 if(validColor("#"+str))setColor('#'+str.toLowerCase());else{message(tr('Пример цвета — #9664FF'));syncColor()}
};
for(let id of ['sv','hue']){
 let el=$(id);
 function change(e){
  let rect=el.getBoundingClientRect(),x=clamp((e.clientX-rect.left)/rect.width,0,1),y=clamp((e.clientY-rect.top)/rect.height,0,1);
  if(id==='sv'){sat=x;val=1-y}else hue=x*360;
  syncColor()
 }
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);change(e)};
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))change(e)};
 el.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;e.preventDefault();
  let dir=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
  if(id==='hue')hue=clamp(hue+dir,0,360);
  else if(['ArrowUp','ArrowDown'].includes(e.key))val=clamp(val+dir*.01,0,1);
  else sat=clamp(sat+dir*.01,0,1);
  syncColor();
 };
}
function loadSkin(pixels,isSlim,name,colors=custom){
 save();
 book=newBook();resetStack();restoreReference();shadowEffect=null;custom=colors.slice();palette();undo=[];redo=[];before=null;exportName=name;data=pixels;slim=isSlim;$('name').value=name.slice(0,84)||tr('Мой скин');syncModel();
 reveal();layers=[true,true];chooseLayer(1);choose(0);mode(false);refresh();
}
async function readSkin(file){
  if(file.size>5*1024*1024)throw Error();
  const scratch=document.createElement('canvas');

  const tex=scratch.getContext('2d');
  let head=new DataView(await file.slice(0,24).arrayBuffer());
  if(head.getUint32(0)!==0x89504e47||head.getUint32(4)!==0x0d0a1a0a||!skinDimensions(head.getUint32(16),head.getUint32(20)))throw Error();
  const resolution=head.getUint32(16);
  scratch.width=scratch.height=resolution;
  let img=await createImageBitmap(file);
  if(img.width!==resolution||img.height!==head.getUint32(20)){img.close();throw Error()}
  tex.drawImage(img,0,0);
  let bytes=tex.getImageData(0,0,resolution,resolution).data,pixels=blanks(resolution);
  for(let i=0;i<pixels.length;i++){
   let alpha=bytes[4*i+3];
   if(alpha)pixels[i]='#'+Array.from(bytes.slice(4*i,4*i+(alpha===255?3:4)),n=>n.toString(16).padStart(2,'0')).join('');
  }
  let narrow=img.height===resolution;
  if(narrow){
   const wide=atlas(false,resolution),thin=atlas(true,resolution);
   narrow=!pixels.some((c,i)=>c&&wide.map[i]?.face.layer===0&&!thin.map[i]);
  }else{
   const wide=atlas(false);
   wide.map.forEach(({face},i)=>{if(!face.layer&&[3,5].includes(face.part))pixels[i]=pixels[reflect(i,wide)]});
  }
  img.close();
  return {pixels,narrow};
}
async function openFile(file){
 if(!file)return;
 try{
  const {pixels,narrow}=await readSkin(file);
  if(document.querySelector('dialog[open]:not(#proDialog)'))return;
  loadSkin(pixels,narrow,file.name.replace(/\.png$/i,''));
  message(narrow?tr('Открыто · Узкие руки (Slim)'):tr('Открыто · Широкие руки'));
 }catch{message(tr('Открой PNG со скином 64 × 64, 128 × 128 или 64 × 32'))}
}
action('open',()=>openLookup(false));
$('file').onchange=e=>{openFile(e.target.files[0]);e.target.value=''};
window.ondragover=e=>{
 e.preventDefault();
 if(!document.querySelector('dialog[open]:not(#proDialog)'))$('drop').style.display='block';
};
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').style.display='none'};
window.ondrop=e=>{
 e.preventDefault();$('drop').style.display='none';
 if($('fitting').open)readSuit(e.dataTransfer.files[0]);
 else if(!document.querySelector('dialog[open]:not(#proDialog)')){
  const file=e.dataTransfer.files[0];
  if(file?.name.toLowerCase().endsWith('.voxelseam'))importProjects(file);
  else if(file?.type.startsWith('image/')&&file.type!=='image/png')loadReference(file);
  else if(file?.type==='image/png'&&file.size<=5*1024*1024){
   file.slice(0,24).arrayBuffer().then(buffer=>{
    const h=new DataView(buffer);
    if(buffer.byteLength>=24&&(!skinDimensions(h.getUint32(16),h.getUint32(20))))loadReference(file);
    else openFile(file);
   });
  }else openFile(file);
 }
};
function cleanStem(input){
 return input.trim().replace(/[. ]+$/,'').replace(/(?:\.png\s*)+$/i,'').trim().replace(/[. ]+$/,'');
}
function validateName(){
 const stem=cleanStem($('filename').value);
 let issue='';
 if(!stem)issue=tr('Введи имя файла.');
 else if(/[\\/:*?"<>|\x00-\x1f]/.test(stem))issue=tr('Убери символы \\ / : * ? " < > | из имени.');
 else if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stem)||stem.startsWith('.'))issue=tr('Выбери другое имя, например «Мой скин».');
 else if(new TextEncoder().encode(stem).length>245)issue=tr('Сократи имя файла.');
 $('filenameNote').hidden=!issue;$('filenameNote').textContent=issue;
 $('filename').setAttribute('aria-invalid',String(!!issue));
 $('downloadPng').disabled=!!issue;
 return issue?null:stem;
}
function showExport(){
 if(moving||document.querySelector('dialog[open]:not(#proDialog)'))return;
 closePanels();hideAngles();space=false;
 $('pngSize').value=layout.resolution;updateSizeHint();
 $('exportModel').textContent=slim?tr('Узкие руки (Slim)'):tr('Широкие руки');
 $('exportHidden').hidden=parts.every(Boolean)&&layers.every(Boolean);
 const merged=composite();$('exportWarning').hidden=!layout.map.some(({face},i)=>face.layer===0&&rgba(merged[i])[3]!==255);
 $('filename').value=cleanStem(exportName||$('name').value)||tr('Мой скин');
 validateName();$('exportDialog').showModal();$('filename').focus();$('filename').select();
}
function updateSizeHint(){
 const size=+$('pngSize').value,output=resizeSkin(displayPixels(),size);
 const geometryModel=size===layout.resolution?layout:atlas(slim,size);
 const full=Array(6).fill(true);
 for(const [id,yaw] of [['exportFront',-.26],['exportBack',Math.PI-.26]]){
  const el=$(id),camera={flat:false,grid:false,zoom:1,dx:0,dy:0,previewScale:4.6,pitch:.1,yaw};
  const geometry=project(geometryModel,el.width,el.height,camera,full);
  paintModel(el.getContext('2d'),geometry,output,camera,[true,true],full);
 }
 const hint=$('resolutionHint'),hd=$('pngSize').value==='128';
 hint.hidden=!hd&&layout.resolution===64;
 hint.textContent=hd?bi('Для Java выбери 64 × 64. Размер проекта останется прежним.','Choose 64 × 64 for Java. Project resolution stays unchanged.'):
  bi('Уменьшится только PNG. Проект сохранит все детали 128 × 128.','Only the PNG is reduced. Your project keeps all 128 × 128 details.');
}
$('pngSize').onchange=updateSizeHint;
$('projectSize').onchange=e=>{
 const next=+e.target.value;
 if(moving||layout.resolution===next){e.target.value=layout.resolution;return}
 begin();
 data=resizeSkin(data,next);
 for(const sheet of sheets)if(sheet.pixels)sheet.pixels=resizeSkin(sheet.pixels,next);
 mask=null;special='';syncModel();choose(0);commit(true);
};
action('export',showExport);
action('exportClose',()=>$('exportDialog').close());
action('cancelExport',()=>$('exportDialog').close());
$('filename').oninput=()=>{
 const input=$('filename');
 if(/\.png\s*$/i.test(input.value)&&input.selectionStart===input.value.length)input.value=cleanStem(input.value);
 validateName();
};
$('exportForm').onsubmit=e=>{
 e.preventDefault();
 const stem=validateName();
 if(!stem)return;
 texture();
 const link=document.createElement('a');
 const size=+$('pngSize').value;
 let output=png;
 if(size!==layout.resolution){
  output=document.createElement('canvas');output.width=output.height=size;
  const g=output.getContext('2d'),image=g.createImageData(size,size);
  resizeSkin(displayPixels(),size).forEach((c,i)=>image.data.set(rgba(c),4*i));g.putImageData(image,0,0);
 }
 link.download=stem+'.png';link.href=output.toDataURL('image/png');
 document.body.append(link);link.click();link.remove();
 exportName=stem;save();$('exportDialog').close();
 message(tr('В игре выбери ')+(slim?tr('узкие руки (Slim)'):tr('широкие руки')));
};
action('rename',()=>{$('name').focus();$('name').select()});
$('name').oninput=()=>{exportName='';fitName()};
$('name').onblur=()=>{$('name').value=$('name').value.trim()||tr('Мой скин');fitName();save()};
function modal(html){closePanels();$('content').innerHTML=html;$('dialog').showModal()}
action('new',()=>createSkinDialog());
action('help',()=>modal(helpText()));
function closePanels(){
 let open=document.querySelectorAll('aside.show');open.forEach(p=>p.classList.remove('show'));
 for(const id of ['mobileTools','mobileColor']){press($(id),false);$(id).setAttribute('aria-expanded','false')}
 if(open.length&&narrowEditor.matches)$(open[0].id==='left'?'mobileTools':'mobileColor').focus({preventScroll:true});
 return open.length>0;
}
for(let [id,panel] of [['mobileTools','left'],['mobileColor','right']])action(id,()=>{
 if(proDialog.open)proDialog.close();
 const show=!$(panel).classList.contains('show');closePanels();
 if(show){
  $(panel).classList.add('show');press($(id),true);$(id).setAttribute('aria-expanded','true');
  $(panel).scrollTop=0;$(panel).querySelector(panel==='left'?'#tools button':'#quickSurface button').focus({preventScroll:true});
 }
});

window.onkeydown=e=>{
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyS'){
  e.preventDefault();
  if(!e.repeat&&!e.isComposing&&!document.querySelector('dialog[open]:not(#proDialog)')){
   if(e.shiftKey)openLibrary('history');else showExport();
  }
  return;
 }
 if(document.querySelector('dialog[open]:not(#proDialog)'))return;
 if(proDialog.open&&e.key==='Escape'){
  e.preventDefault();
  const search=proDialog.querySelector('input[type=search]');
  if(search.value){search.value='';search.oninput();search.focus()}else proDialog.close();
  return;
 }
 if(e.key==='Escape'&&document.querySelector('aside.show')){closePanels();return}
 if(['INPUT','SELECT'].includes(e.target.tagName)){
  if(e.key==='Enter'||e.key==='Escape')e.target.blur();return;
 }
 if(moving)return;
 if(e.target===canvas&&keyboardCanvas(e))return;
 if(e.ctrlKey||e.metaKey){
  if(e.code==='KeyK'){e.preventDefault();showPro(proTab,true);return}
  if(e.code==='KeyC'&&mask){e.preventDefault();clip=selectedPixels();syncWorkbench();message(bi('Скопировано','Copied'));return}
  if(e.code==='KeyV'&&clip){e.preventDefault();activate('paste');return}
  if(['KeyZ','KeyY','KeyO'].includes(e.code)){
   e.preventDefault();$(e.code==='KeyO'?'open':e.code==='KeyY'||e.shiftKey?'redo':'undo').click();
  }
  return;
 }
 if(e.key==='Escape'){if(mask||special){mask=null;choose(0);return}hideAngles();closePanels();if(document.body.classList.contains('focus'))$('focus').click()}
 if(e.code==='Space'&&e.target===document.body){space=true;e.preventDefault()}
 if(e.repeat)return;
 if(e.key==='?'){$('help').click();return}
 let t=prefs.keys.findIndex(key=>'Key'+key===e.code);
 if(t>=0)$('tools').children[t].click();
 let id={KeyG:'grid',KeyM:'mirror',KeyR:'reset',Digit2:'flat',Digit3:'three',Equal:'in',Minus:'out',Slash:'help'}[e.code];
 if(id)$(id).click();
};
window.onkeyup=e=>{if(e.code==='Space')space=false};
window.onblur=()=>space=false;
document.addEventListener('DOMContentLoaded',async()=>{
try{await vault.open()}finally{document.body.inert=false}
if(language==='en')$('name').value=tr('Мой скин');
initLibrary();
document.fonts.ready.then(fitName);
syncModel();palette();setColor(color);showLayers();choose(0);mode(false);refresh();applyWorkspace();
});
