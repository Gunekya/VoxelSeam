'use strict';
// A non-modal editor panel. The canvas remains a sibling, so even the mobile drawer
// reserves its own space instead of covering the face being edited.
const materials={
 plain:['Обычная','Plain'],noise:['Шум','Noise'],check:['Дизеринг','Dither'],
 cloth:['Ткань','Fabric'],metal:['Металл','Metal'],leather:['Кожа','Leather']
};
const toolArt={
 line:'<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.7"/><circle cx="19" cy="5" r="1.7"/>',
 box:'<rect x="3" y="5" width="18" height="14" rx="1"/>',
 solid:'<rect x="3" y="5" width="18" height="14" rx="1" fill="currentColor"/>',
 oval:'<ellipse cx="12" cy="12" rx="10" ry="7"/>',
 disk:'<ellipse cx="12" cy="12" rx="10" ry="7" fill="currentColor"/>',
 linear:'<path d="M3 4v16m3-16v16m4-16v16m5-16v16m6-16v16" stroke-width="2.2"/>',
 radial:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 seamFill:'<path d="m3 8 9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/><path d="m3 8 9 5v9l-9-5z" fill="currentColor"/>',
 allFill:'<path d="M4 8h16l-4-4M20 16H4l4 4"/><path d="M20 8v3M4 16v-3"/>',
 rect:'<rect x="3" y="4" width="18" height="16" stroke-dasharray="4 3"/>',
 lasso:'<path d="M7 16C-3 10 5 3 12 3s12 6 8 10-13 6-14 3c-1-4 5-5 5 0s-1 5-4 6"/>',
 wand:'<path d="m3 19 12-12 3 3L6 22zM12 10l3 3M5 3v5M2.5 5.5h5M19 15v5M16.5 17.5h5M19 2l1 2"/>',
 paste:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1" fill="var(--panel)"/>',
 star:'<path d="m12 2 3 6.5 7 .9-5.2 5 1.5 7.1L12 18l-6.3 3.5 1.5-7.1-5.2-5 7-.9z"/>',
 space:'<path d="M3 6h5m5 0h8M3 18h10m5 0h3"/><circle cx="10.5" cy="6" r="2.5"/><circle cx="15.5" cy="18" r="2.5"/>'
};
Object.assign(icons,toolArt);
const tabArt={draw:'pencil',layers:'layers-2',select:'rect',inspect:'scan-line',space:'space'};
const compactNames={
 draw:['Кисти','Draw'],select:['Выбор','Select'],space:['Вид','View'],
 box:['Контур','Box'],solid:['Залитый','Solid box'],oval:['Эллипс','Ellipse'],disk:['Овал','Solid oval'],
 linear:['Градиент','Gradient'],radial:['По кругу','Radial'],seamFill:['По швам','Seams'],allFill:['Замена','Replace']
};
function materialColor(c,pattern,x,y,random=Math.random){
 const tile=plugins.tiles.get(pattern);
 if(tile)return pluginAPI.stamp(c,tile,x,y,prefs.intensity);
 if(pattern==='check'&&(x+y)%2)return prefs.second;
 const delta=pattern==='noise'?random()*2-1:pattern==='cloth'?((x+y)%2?.5:-.5):
  pattern==='leather'?random()*.6-(y%4===0?.8:.2):pattern==='metal'?[.9,.2,-.4,-.7,.1][(x+y)%5]:0;
 return delta?tint(c,Math.round(prefs.intensity*delta)):c;
}
function paintSamples(){
 // Keep the noise pattern stable while dragging the color picker.
 for(const cv of document.querySelectorAll('canvas.materialSample')){
  let seed=438;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);
  for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){
   const ink=materialColor(color,cv.dataset.material,x,y,random);
   g.fillStyle=nearestInk(ink);g.fillRect(x,y,1,1);
  }
 }
}
function materialButton(root,key,search=false){
 const b=proButton(root,...materials[key],()=>{
  prefs.texture=key;remember();activate('',root!==dock&&!search,root===dock);
 });
 b.classList.add('materialChoice');b.dataset.material=key;
 const cv=element('canvas','materialSample');cv.dataset.material=key;
 cv.width=root===dock?6:14;cv.height=6;cv.setAttribute('aria-hidden','true');b.prepend(cv);
 press(b,!special&&tool===0&&prefs.texture===key);
 return b;
}
function commandButton(root,key){
 const persistent=root.matches('.toolGrid,.selectionCommands');
 const b=proButton(root,...actionsPro[key],()=>activate(key,persistent,root===dock));
 const label=compactNames[key];
 if(label&&root.classList.contains('toolGrid'))b.textContent=bi(...label);
 b.insertAdjacentHTML('afterbegin',icon(key));b.dataset.action=key;
 press(b,special===key);
 if(key==='paste'&&!clip){b.disabled=true;b.title=bi('Сначала скопируй выделение','Copy a selection first')}
 if(key==='move'&&!mask){b.disabled=true;b.title=bi('Сначала выдели пиксели','Select some pixels first')}
 return b;
}
function activate(key,stay=false,viaDock=false){
 if(moving)return;
 choose(0);special=key;press($('tools').firstChild,!key);updateDock();tips();
 if(viaDock&&proDialog.open){
  const next=['rect','lasso','wand'].includes(key)?'select':'draw';
  if(proTab!==next||proDialog.querySelector('input[type=search]').value)showPro(next);
  canvas.focus({preventScroll:true});
 }else if(!stay){
  proDialog.close();
  canvas.focus({preventScroll:true});
 }
}
function currentAction(){
 if(['move','paste'].includes(special))return '';
 return special||(tool===0?prefs.texture:'');
}
function pinButton(root){
 const b=proButton(root,'Закрепить','Pin',()=>{
  const key=currentAction();if(!key)return;
  prefs.pins=prefs.pins.includes(key)?prefs.pins.filter(k=>k!==key):[...prefs.pins,key];
  remember();updateDock();
 });
 b.className='pinAction';
}
function syncWorkbench(){
 if(!proDialog.open)return;
 const body=proDialog.querySelector('.proBody');
 if(proTab==='select'&&(body.selection!==mask||body.clipboard!==clip)){
  body.replaceChildren();selectionControls(body);
 }
 for(const b of proDialog.querySelectorAll('button[data-action]'))press(b,b.dataset.action===special&&tool===0);
 for(const b of proDialog.querySelectorAll('button[data-material]'))press(b,!special&&tool===0&&prefs.texture===b.dataset.material);
 const eraser=proDialog.querySelector('.quickEraser');
 if(eraser)press(eraser,tool===1);
 const key=currentAction(),pinned=prefs.pins.includes(key);
 const pin=proDialog.querySelector('.pinAction');
 if(pin){
  pin.hidden=!key||proTab==='select'&&!['rect','lasso','wand'].includes(key);
  if(key){
   const label=bi(...(materials[key]||actionsPro[key]));
   const title=(pinned?bi('Открепить','Unpin'):bi('Закрепить','Pin'))+' · '+label;
   if(pin.title!==title){
    pin.title=title;pin.setAttribute('aria-label',title);pin.innerHTML=icon('star');
    pin.append(element('span','',pinned?bi('Открепить','Unpin'):bi('Закрепить','Pin')));press(pin,pinned);
   }
  }
 }
 const options=proDialog.querySelector('.brushOptions');
 if(options&&options.dataset.key!==key+tool){
  const expanded=options.querySelector('details')?.open;
  options.dataset.key=key+tool;options.replaceChildren();
  drawOptions(options);
  if(!special&&expanded)options.querySelector('details')?.setAttribute('open','');
  const container=options.parentElement;
  if(special)container.querySelector('.toolGrid').after(options);
  else container.querySelector('.materialGrid').after(options);
 }
}
function refreshWorkbench(){
 if(!proDialog.open)return;
 const body=proDialog.querySelector('.proBody');
 if(proTab==='inspect')body.rescan?.();
 // Structural undo, imports and tab switches replace the layer objects.
 // Rebuild only the affected controls, leaving canvas and search focus intact.
 if(proTab==='select'){
  body.replaceChildren();selectionControls(body);
 }
 if(proTab==='layers'){
  if(body.currentSheet!==sheets[activeSheet]){
   body.replaceChildren();sheetControls(body);
  }
  if($('layerUndo'))$('layerUndo').disabled=!undo.length;
  if($('layerRedo'))$('layerRedo').disabled=!redo.length;
 }
}
function showPro(tab=proTab,search=false){
 if(moving)return;
 closePanels();space=false;proTab=tab;proDialog.replaceChildren();
 const head=proRow(proDialog);head.classList.add('proHead');
 const find=element('input');find.type='search';find.placeholder=bi('Найти инструмент','Find a tool');find.setAttribute('aria-label',find.placeholder);head.append(find);
 libButton(head,'',bi('Плагины','Plugins'),plugins.open,'plugin').className='pluginButton';
 proButton(head,'Готово','Done',()=>proDialog.close()).className='primary';
 const tabs=proRow(proDialog);tabs.classList.add('proTabs');
 for(const [key,labels] of Object.entries(proTabs)){
  const b=proButton(tabs,...labels,()=>showPro(key));
  b.textContent=bi(...(compactNames[key]||labels));b.insertAdjacentHTML('afterbegin',icon(tabArt[key]));
  press(b,key===tab);
 }
 const content=element('div','proBody');proDialog.append(content);
 const results=proRow(proDialog);results.classList.add('proResults');results.hidden=true;
 find.oninput=()=>{
  const text=find.value.toLowerCase().trim();
  content.hidden=!!text;results.hidden=!text;results.replaceChildren();
  if(!text)return;
  for(const [key,labels] of Object.entries(proTabs))if((labels.join(' ')+(key==='layers'?' слой layer':'' )).toLowerCase().includes(text))proButton(results,...labels,()=>showPro(key));
  for(const [key,labels] of Object.entries(actionsPro))if(labels.join(' ').toLowerCase().includes(text))commandButton(results,key);
  for(const [key,labels] of Object.entries(materials))if((labels.join(' ')+' текстура кисть brush texture').toLowerCase().includes(text))materialButton(results,key,true);
  plugins.search(results,text);
  toolDefs.forEach(([,label],i)=>{if((label+tr(label)).toLowerCase().includes(text))libButton(results,tr(label),tr(label),()=>{choose(i);proDialog.close()})});
  if(!results.childElementCount)results.append(element('p','',bi('Ничего не найдено. Попробуй «слой» или «лассо».','No matches. Try “layer” or “lasso”.')));
  paintSamples();
 };
 find.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){
   e.preventDefault();e.stopPropagation();
   if(!e.repeat){
    results.querySelector('button:not(:disabled)')?.click();
    if(!proDialog.open)canvas.focus({preventScroll:true});
   }
  }
 };
 ({layers:sheetControls,draw:brushControls,select:selectionControls,inspect:inspectionControls,space:workspaceControls})[tab](content);
 if(!proDialog.open)proDialog.show();
 placeFloating();$('mobilePro').setAttribute('aria-expanded','true');press($('mobilePro'),true);
 syncWorkbench();paintSamples();proDialog.scrollTop=0;
 (search?find:tabs.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
}
proDialog.addEventListener('close',()=>{
 if(proDialog.open)return;
 if(document.activeElement===document.body){
  const btn=narrowEditor.matches?$('mobilePro'):$('pro');
  (btn.offsetWidth?btn:canvas).focus({preventScroll:true});
 }
 placeFloating();$('mobilePro').setAttribute('aria-expanded','false');press($('mobilePro'),false);
});
action('pro',()=>showPro());
action('mobilePro',()=>proDialog.open?proDialog.close():showPro());
function brushControls(root){
 root.classList.add('drawingPanel');
 const active=element('div','activeTools');
 root.append(active);
 const brush=proButton(active,'Кисть','Brush',()=>activate('',true));
 brush.dataset.action='';brush.insertAdjacentHTML('afterbegin',icon('pencil'));
 const eraser=proButton(active,'Ластик','Eraser',()=>choose(1));
 eraser.className='quickEraser';eraser.insertAdjacentHTML('afterbegin',icon('eraser'));
 pinButton(active);
 const grid=element('div','toolGrid');root.append(grid);
 const jump=proButton(active,'Текстуры','Textures',()=>{
  const target=root.scrollTop>grid.offsetHeight/2?grid:root.querySelector('.materialGrid');
  root.scrollTop=target===grid?0:target.offsetTop-active.offsetHeight-7;
 });
 jump.className='jumpMaterials';
 root.onscroll=()=>{
  const back=root.scrollTop>grid.offsetHeight/2;
  const name=back?bi('Фигуры','Shapes'):bi('Текстуры','Textures');
  if(jump.textContent!==name){jump.textContent=name;jump.title=name;jump.setAttribute('aria-label',name)}
 };
 grid.setAttribute('role','group');grid.setAttribute('aria-label',bi('Фигуры, градиенты и заливка','Shapes, gradients and fills'));
 for(const key of ['line','linear','radial','box','solid','oval','disk','seamFill','allFill'])commandButton(grid,key);
 const options=element('div','brushOptions');
 const caption=element('h3','',bi('Текстуры кисти','Brush textures'));
 const titleRow=element('div','materialTitle');titleRow.append(caption);
 libButton(titleRow,bi('Плагины','Plugins'),bi('Плагины','Plugins'),plugins.open,'plugin');
 root.append(titleRow);
 const tiles=element('div','materialGrid');root.append(tiles);
 for(const key of Object.keys(materials))materialButton(tiles,key);
 root.append(options);
 const saved=element('details','presetList');saved.append(element('summary','',bi('Мои кисти и палитра','My brushes and palette')));
 root.append(saved);presetControls(saved);
}
function drawOptions(root){
 const gradient=['linear','radial'].includes(special),brush=!special&&[0,1].includes(tool);
 if(!brush&&!['line','box','solid','oval','disk','linear','radial','seamFill','allFill'].includes(special))return;
 const details=element('details','optionList');details.open=gradient;
 const fill=['allFill','seamFill'].includes(special);
 const title=gradient?bi('Настройки градиента','Gradient settings'):tool===1?bi('Настройки ластика','Eraser settings'):
  brush?bi('Настройки кисти','Brush settings'):fill?bi('Настройки заливки','Fill settings'):bi('Настройки фигуры','Shape settings');
 details.append(element('summary','',title));root.append(details);
 const grid=element('div','proGrid');details.append(grid);
 if(gradient||brush&&tool===0&&prefs.texture==='check'){
  const second=proField(grid,'Второй цвет','Second color','color',prefs.second);
  second.oninput=()=>{prefs.second=second.value;remember();paintSamples()};
 }
 if(gradient)setting(grid,'steps','Ступени (0 — плавно)','Steps (0 smooth)',0,32);
 if(brush){
  if(!tool&&!['plain','check'].includes(prefs.texture))setting(grid,'intensity','Сила текстуры','Intensity',0,100);
  const sizeField=proField(grid,'Размер кисти','Brush size','number',size);sizeField.id='proSize';
  sizeField.min=1;sizeField.max=8;sizeField.onchange=()=>{
   $('size').value=sizeField.value;$('size').dispatchEvent(new Event('input'));sizeField.value=size;
  };
 }
 setting(grid,'opacity','Непрозрачность %','Opacity %',1,100);
 if(brush){
  setting(grid,'spacing','Интервал','Spacing',1,8);
  setting(grid,'round','Круглая кисть','Round brush');setting(grid,'flow','Накопление','Build up');
  setting(grid,'pressure','Нажим пера','Pen pressure');
 }
 if(tool!==1)setting(grid,'lock','Только палитра','Palette lock');
 if(brush){
  for(const [id,value,ru,en] of [['mirror',mirror,'Симметрия','Mirror'],['seam',wrapBrush,'Через шов','Wrap seams']]){
   const field=proField(grid,ru,en,'checkbox',value);field.dataset.toggle=id;
   field.onchange=()=>$(id).click();
  }
 }
}
function syncToggles(){
 for(const field of proDialog.querySelectorAll('[data-toggle]'))field.checked=$(field.dataset.toggle).getAttribute('aria-pressed')==='true';
}
