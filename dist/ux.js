'use strict';
action('jumpToCanvas',()=>{closePanels();canvas.focus()});
let firstMark=true;
try{firstMark=!localStorage.getItem('voxelseam.painted')}catch{}
function finishIntro(){
 if(!firstMark)return;
 firstMark=false;try{localStorage.setItem('voxelseam.painted','1')}catch{}
 editorTips();
}
function historyEntry(old,structural){
 // Use reversible pixel patches for small strokes. Structural changes need a complete state.
 if(structural||old.data.length!==data.length||old.slim!==slim||old.shadowEffect!==shadowEffect||old.name!==$('name').value)return old;
 const changes=[];
 for(let i=0;i<data.length;i++)if(data[i]!==old.data[i]){
  changes.push([i,old.data[i]]);if(changes.length>384)return old;
 }
 return {changes,sheet:old.activeSheet};
}
function editorTips(){
 const touch=narrowEditor.matches||matchMedia('(pointer:coarse)').matches;
 const name=special?bi(...actionsPro[special]):tr(toolDefs[tool][1]);
 const surface=layer?bi('Одежда','Outer'):bi('Основа','Base');
 const tip=$('tips');
 tip.classList.toggle('first',firstMark&&tool===0&&!special);
 tip.textContent=firstMark&&tool===0&&!special?
  bi(touch?'Выбери цвет и коснись скина':'Выбери цвет справа и рисуй прямо на модели',touch?'Pick a color and tap the skin':'Choose a color on the right, then draw on the model'):
  touch?bi('Два пальца — масштаб и сдвиг','Pinch to zoom, drag with two fingers'):
  view.flat?bi('Левая кнопка — рисовать · Правая — сдвиг','Left click to paint · Right drag to pan'):
  bi('Левая кнопка — рисовать · Правая — вращать','Left click to paint · Right drag to rotate');
 $('canvasHelp').textContent=special==='rect'?bi('Пробел — первый угол, стрелки — размер, пробел — второй угол','Space starts a rectangle, arrows resize it, Space finishes it'):view.flat?bi('Стрелки — курсор · Пробел — рисовать · Shift + стрелки — сдвиг','Arrows move · Space paints · Shift + arrows pan'):bi('Стрелки — курсор · Пробел — рисовать · Shift + стрелки — поворот','Arrows move · Space paints · Shift + arrows rotate');
 if(document.activeElement===canvas&&canvas.matches(':focus-visible'))tip.textContent=$('canvasHelp').textContent;
 for(const [id,title,sub] of [['mobileTools',tr('Инструменты'),name],['mobileColor',tr('Цвет и слои'),surface]]){
  const btn=$(id);if(!btn.querySelector('.mobileLabel'))continue;
  // Keep the touch target alive when the canvas blurs between pointerdown and click.
  const label=btn.querySelector('.mobileLabel'),detail=btn.querySelector('small');
  if(label.textContent!==title)label.textContent=title;
  if(detail.textContent!==sub)detail.textContent=sub;
  btn.setAttribute('aria-label',title+' '+sub);
 }
 for(const [i,b] of Array.from($('quickSurface').children).entries())press(b,i===layer);
}
function chooseSurface(i){
 if(!view.flat){
  layers[1]=!!i;
  if(!i)message(narrowEditor.matches?bi('Одежда скрыта. Нажми «Одежда», чтобы вернуть её.','Outer layer hidden. Choose Outer to show it again.'):bi('Одежда скрыта. Нажми «Верхний», чтобы вернуть её.','Outer layer hidden. Choose Outer to show it again.'));
 }
 chooseLayer(i);
}
let keyAnchor=null;
function keyboardCanvas(e){
 if(e.key==='Escape')keyAnchor=null;
 const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
 const dir=arrows[e.key];
 if(!dir&&!['Space','Enter'].includes(e.code))return false;
 e.preventDefault();
 if(dir&&e.shiftKey){
  if(view.flat){view.dx-=dir[0]*12;view.dy-=dir[1]*12}
  else{view.yaw+=dir[0]*Math.PI/8;view.pitch=clamp(view.pitch+dir[1]*Math.PI/8,-halfPi,halfPi)}
  invalidate();return true;
 }
 if(!cache)render();
 if(!cache)return true;
 const center=cache.centers.get(hover),[x,y]=center||[cache.cx,cache.cy];
 let best=Infinity,idx=-1;
 for(const [k,[u,v]] of cache.centers){
  if(pixel(u,v)!==k)continue;
  const dx=u-x,dy=v-y;
  let score=dx*dx+dy*dy;
  if(dir&&center){
   if(dx*dir[0]+dy*dir[1]<=.05)continue;
   score+=5*(dx*dir[1]-dy*dir[0])**2;
  }
  if(score<best){best=score;idx=k}
 }
 if(idx<0)return true;
 hover=idx;draw();
 if(dir)return true;
 if(special==='rect'){
  if(e.repeat)return true;
  const [endX,endY]=cache.centers.get(idx);
  if(!keyAnchor){keyAnchor=[endX,endY];message(bi('Выбери второй угол стрелками и нажми пробел','Use arrows and Space for the other corner'));return true}
  const [u,v]=keyAnchor;keyAnchor=null;
  const next=new Set(prefs.extend&&mask||[]);
  for(const [k,[a,b]] of cache.centers)if((a-endX)*(a-u)<=.01&&(b-endY)*(b-v)<=.01&&pixel(a,b)===k)next.add(k);
  mask=next.size?next:null;draw();updateDock();return true;
 }
 if(tool===3){const c=composite()[idx];if(c)setColor(c);return true}
 if(tool===5||!writable())return true;
 const [u,v]=cache.centers.get(idx);
 if(view.flat)chooseLayer(layout.map[idx].face.layer);
 moving={step:0,seen:new Set(),kind:'paint'};
 begin();if(special)specialStart(idx,u,v);else dab(idx,e.shiftKey);
 moving=null;commit();updateDock();return true;
}
canvas.addEventListener('focus',()=>{tips();if(hover<0&&canvas.matches(':focus-visible'))keyboardCanvas({key:'ArrowRight',preventDefault(){}})});
canvas.addEventListener('blur',()=>{keyAnchor=null;tips();hover=-1;draw()});
function updateArmSizes(){
 const hd=$('newSize').value==='128';
 $('newModel').options[0].textContent=hd?bi('Slim · 6 пикселей','Slim · 6 pixels'):tr('Slim · 3 пикселя');
 $('newModel').options[1].textContent=hd?bi('Classic · 8 пикселей','Classic · 8 pixels'):tr('Classic · 4 пикселя');
}
$('newSize').onchange=updateArmSizes;
$('newModel').onchange=newPreview;
action('openProject',()=>{lookup.close();$('projectFile').click()});
action('saveEditable',()=>{portable(false);$('exportDialog').close()});
$('fitLayerSlot').append($('suitLayer').parentElement);
$('fitMore').before($('fitPresets').previousElementSibling,$('fitPresets'));
$('fitMore').before($('keepHands').parentElement,$('preserveMaskLabel'));
$('fitMore').after($('fitNote'));
const fitHint=element('p');$('fitCancel').before(fitHint);
$('fitMore').ontoggle=fitDraw;
for(const id of ['mobileTools','mobileColor']){
 const btn=$(id),label=element('span');
 for(const n of [...btn.childNodes])if(n.nodeType===3)n.remove();
 label.append(element('span','mobileLabel'),' ',element('small'));btn.append(label);
}
const quickSurface=element('div');quickSurface.id='quickSurface';
$('right').prepend(quickSurface);
proButton(quickSurface,'Основа','Base',()=>{chooseSurface(0);closePanels()});
proButton(quickSurface,'Одежда','Outer',()=>{chooseSurface(1);closePanels()});
const quickTools=element('dialog','studio');quickTools.id='moreDialog';
const more=element('button');more.id='moreActions';more.textContent='•••';
document.querySelector('.libraryActions').prepend(more);
document.body.append(quickTools);
more.onclick=()=>{
 closePanels();quickTools.replaceChildren();
 const header=proRow(quickTools);header.classList.add('proHead');
 header.append(element('strong','','VoxelSeam'));
 proButton(header,'Закрыть','Close',()=>quickTools.close());
 for(const [id,ru,en] of [['gallery','Галерея','Gallery'],['transfer','Перенести костюм','Transfer outfit'],['browse','Поиск скинов','Search skins'],['historyBtn','История и контрольные точки','History and checkpoints'],['settingsBtn','Настройки','Settings'],['help','Как рисовать','Drawing help']]){
  const b=proButton(quickTools,ru,en,()=>{quickTools.close();$(id).click()});
  const svg=$(id).querySelector('svg');if(svg)b.prepend(svg.cloneNode(true));
 }
 quickTools.append(element('p','note',$('gallery').title));
 quickTools.showModal();
};
localized.push(()=>{
 more.textContent=bi('Меню','Menu');more.title=bi('Меню VoxelSeam','VoxelSeam menu');more.setAttribute('aria-label',more.title);
 quickTools.setAttribute('aria-label',more.title);
 $('new').setAttribute('aria-label',bi('Создать скин','New skin'));
 $('mobilePro').title=bi('Pro · Инструменты и кисти','Pro · Tools and brushes');
 if(proDialog.open)showPro();
 proDialog.setAttribute('aria-label',bi('Дополнительные инструменты','Advanced tools'));
 quickSurface.children[0].textContent=bi('Основа','Base');quickSurface.children[1].textContent=bi('Одежда','Outer');
 $('suitLayer').options[0].textContent=bi('Всё на выбранных частях','All details on selected parts');
 $('suitLayer').options[1].textContent=bi('Только верхняя одежда','Outer clothing only');
 $('suitLayer').options[2].textContent=bi('Только основа','Base only');
 if(book)editorTips();
});
const disabledHints={
 undo:['Пока нечего отменять','Nothing to undo yet'],redo:['Сначала отмени правку','Undo an edit first'],
 original:['Сначала выбери одежду','Choose an outfit first'],result:['Сначала выбери одежду','Choose an outfit first'],
 applyAdjust:['Выбери другой цвет или область','Select another color or area'],
 downloadPng:['Исправь имя файла','Correct the file name'],
 keepHands:['Сначала выбери руки','Select arms first'],out:['Минимальный масштаб','Minimum zoom'],in:['Максимальный масштаб','Maximum zoom']
};
function describeButton(btn){
 const caption=btn.textContent.trim().replace(/\s+/g,' ');
 if(btn.disabled&&disabledHints[btn.id]){
  if(!btn.dataset.enabledTitle)btn.dataset.enabledTitle=btn.title||caption;
  btn.title=bi(...disabledHints[btn.id]);
 }else if(btn.dataset.enabledTitle){
  btn.title=btn.dataset.enabledTitle;delete btn.dataset.enabledTitle;
 }else if(!btn.title)btn.title=btn.getAttribute('aria-label')||caption;
 if(!caption&&btn.title&&!btn.hasAttribute('aria-label'))btn.setAttribute('aria-label',btn.title);
}
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelectorAll('button').forEach(describeButton);
 new MutationObserver(list=>{
  for(const entry of list){
   if(entry.type==='attributes'){if(entry.target.matches('button'))describeButton(entry.target);continue}
   for(const node of entry.addedNodes)if(node.nodeType===1){
    if(node.matches('button'))describeButton(node);
    node.querySelectorAll('button').forEach(describeButton);
   }
  }
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled']});
});

// Optional detached panels keep their positions on large screens.
function placeFloating(){
 for(const id of ['left','right']){
  const panel=$(id),pos=prefs.positions?.[id];
  const floating=!proDialog.open&&!!prefs.floating&&innerWidth>=1061&&!document.body.classList.contains('focus');
  panel.classList.toggle('floatingPanel',floating);
  if(!floating){panel.style.removeProperty('left');panel.style.removeProperty('top');continue}
  const startLeft=(id==='left')!==!!prefs.swap;
  const header=document.querySelector('header').getBoundingClientRect();
  const top=Math.max(0,header.bottom);
  panel.style.setProperty('--topBound',top+'px');
  panel.style.left=clamp(pos?.x??(startLeft?12:innerWidth-panel.offsetWidth-12),0,Math.max(0,innerWidth-panel.offsetWidth))+'px';
  panel.style.top=clamp(pos?.y??top+12,top,Math.max(top,innerHeight-panel.offsetHeight))+'px';
 }
}
for(const id of ['left','right']){
 const panel=$(id),handle=element('div','floatGrip');
 handle.innerHTML=icon('grip-horizontal');panel.prepend(handle);
 const dockButton=proButton(handle,'Закрепить','Dock',()=>{prefs.floating=false;remember();applyWorkspace()});
 localized.push(()=>{dockButton.textContent=bi('Закрепить','Dock');handle.title=bi('Перетащи панель','Drag panel')});
 dragHandle(handle,(dx,dy)=>{
  const rect=panel.getBoundingClientRect();
  prefs.positions??={};prefs.positions[id]={x:rect.left+dx,y:rect.top+dy};
  placeFloating();
 });
 handle.addEventListener('lostpointercapture',remember);
}
window.addEventListener('resize',placeFloating);
$('focus').addEventListener('click',placeFloating);
new ResizeObserver(placeFloating).observe($('installBar'));
function compareWith(record){
 const img=unpack(record.image||record.current),dlg=element('dialog','studio variantCompare');
 const heading=bi('Сравнить с текущим скином','Compare with current skin');
 dlg.setAttribute('aria-label',heading);document.body.append(dlg);
 const top=proRow(dlg);top.classList.add('proHead');top.append(element('strong','',heading));
 proButton(top,'Закрыть','Close',()=>dlg.close());
 const pair=element('div','comparePair');dlg.append(pair);
 const images=[snapshot(),img];
 const canvases=images.map((s,i)=>{
  const item=element('div'),c=element('canvas');c.width=276;c.height=340;
  item.append(element('strong','',i?(record.title||s.name):bi('Сейчас','Current')),c);
  pair.append(item);return c;
 });
 const cam={yaw:-.34,pitch:.1,dx:0,dy:0,zoom:1,previewScale:9.1};
 const resolution=Math.max(...images.map(s=>skinSize(s.data)));
 const models=images.map(s=>atlas(s.slim,resolution));
 const pixels=images.map((s,i)=>displayPixels(resizeSkin(composite(s),resolution),s.shadowEffect,models[i]));
 const changed=pixels[0].reduce((n,c,i)=>n+(c!==pixels[1][i]),0);
 dlg.append(element('p','note',bi('Различий на развёртке · ','Different texture pixels · ')+changed));
 let highlight=false;
 function preview(){
  const marks=new Set();
  if(highlight)pixels[0].forEach((c,i)=>{if(c!==pixels[1][i])marks.add(i)});
  canvases.forEach((c,i)=>{
   const model=models[i],geometry=project(model,c.width,c.height,cam,allParts);
   if(highlight)for(const k of [...marks]){
    const p=model.map[k];if(p&&!p.face.layer)marks.add(model.face(p.face.part,1,p.face.side).at(p.i,p.j));
   }
   paintModel(c.getContext('2d'),geometry,pixels[i],cam,[true,true],allParts,1,marks);
  });
 }
 for(const c of canvases)draggableView(c,cam,preview);
 const actions=proRow(dlg);
 proButton(actions,'Повернуть','Rotate',()=>{cam.yaw+=Math.PI/2;preview()});
 const toggle=proButton(actions,'Подсветить отличия','Highlight changes',()=>{press(toggle,highlight=!highlight);preview()});
 press(toggle,false);toggle.disabled=!changed;
 if(!changed)toggle.title=bi('Нет отличий между скинами','The two skins are identical');
 proButton(actions,'Создать вариант','Create variant',()=>{
  dlg.close();
  selectProject(record.current?record:{...book,current:record.image},true);
 });
 dlg.onclose=()=>dlg.remove();dlg.showModal();preview();
}
