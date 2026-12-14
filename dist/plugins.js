'use strict';
const plugins=(()=>{
 const key='voxelseam.plugin.',installed=new Map(),tiles=new Map();
 const labels=s=>Array.isArray(s)?s:[s,s],name=s=>bi(...labels(s));
 const brushId=p=>'plugin-'+p.id;
 const dialog=element('dialog','studio extraDialog');
 dialog.id='plugins';dialog.setAttribute('aria-labelledby','pluginTitle');document.body.append(dialog);
 const file=element('input');file.type='file';file.accept='.json,application/json';file.hidden=true;file.id='pluginFile';
 const examples=pluginSamples.map(p=>pluginAPI.parse(JSON.stringify(p)));
 let ticket=0,dirty=false;
 function sync(){
  for(const id of tiles.keys())delete materials[id];
  tiles.clear();
  for(const {plugin:p,enabled} of installed.values())if(enabled&&p.brush){
   const id=brushId(p);
   tiles.set(id,p.brush.tile);materials[id]=labels(p.brush.name);
  }
  if(!Object.hasOwn(materials,prefs.texture))prefs.texture='plain';
 }
 function init(){
  for(const k of vault.keys()){
   if(!k.startsWith(key)||installed.size>=pluginAPI.limit)continue;
   try{
    const item=JSON.parse(vault.getItem(k)),p=pluginAPI.parse(JSON.stringify(item.plugin));
    if(k===key+p.id&&typeof item.enabled==='boolean')installed.set(p.id,{plugin:p,enabled:item.enabled});
   }catch{/* A broken record must not prevent startup. */}
  }
  sync();
 }
 function change(p,enabled){
  const k=key+p.id;
  if(enabled===null){
   installed.delete(p.id);vault.removeItem(k);
   prefs.pins=prefs.pins.filter(id=>id!==brushId(p));
  }else{
   const item={plugin:p,enabled};
   installed.set(p.id,item);vault.setItem(k,JSON.stringify(item));
  }
  sync();remember();dirty=true;
 }
 function text(parent,tag,cls,value){
  const node=element(tag,cls,value);parent.append(node);return node;
 }
 function button(parent,title,fn,art,cls=''){
  const b=libButton(parent,title,title,fn,art);b.className=cls;return b;
 }
 function head(title,back=false){
  ticket++;dialog.replaceChildren();dialog.scrollTop=0;
  const row=proRow(dialog);row.classList.add('pluginHead');
  if(back)button(row,bi('Назад','Back'),()=>list());
  const h=text(row,'h2','',title);h.id='pluginTitle';h.tabIndex=-1;
  const close=libButton(row,'',bi('Закрыть','Close'),()=>dialog.close(),'x');
  close.className='closePlugin';
  if(!dialog.open){closePanels();hideAngles();space=false;dialog.showModal()}
  h.focus({preventScroll:true});
 }
 function summary(root,p){
  const row=text(root,'div','pluginSummary');
  const cv=text(row,'canvas','pluginArt');cv.width=cv.height=16;
  cv.setAttribute('aria-hidden','true');
  const g=cv.getContext('2d'),colors=p.palette||['#60468f','#aa90ff','#ffd9fa'];
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const c=colors[Math.floor((15+x-y)*colors.length/31)];
   g.fillStyle=p.brush?pluginAPI.stamp(c,p.brush.tile,x,y,40):c;
   g.fillRect(x,y,1,1);
  }
  const info=text(row,'div','pluginInfo');
  text(info,'strong','',name(p.name));
  text(info,'div','note',[p.author,'v'+p.version,p.id].filter(Boolean).join(' · '));
  const dl=libButton(row,'',bi('Скачать JSON · ','Download JSON · ')+name(p.name),()=>{
   downloadFile(new Blob([JSON.stringify(p,null,2)+'\n'],{type:'application/json'}),p.id+'.json');
  },'download');dl.className='pluginDownload';
  return row;
 }
 function capabilities(p){
  return [p.brush&&bi('Кисть «'+name(p.brush.name)+'»','Brush “'+name(p.brush.name)+'”'),
   p.effect&&bi('Эффект «'+name(p.effect.name)+'»','Effect “'+name(p.effect.name)+'”'),
   p.palette&&bi('Цветов в палитре · ','Palette colors · ')+p.palette.length].filter(Boolean).join(' · ');
 }
 function install(p){
  if(!installed.has(p.id)&&installed.size>=pluginAPI.limit){
   list(bi('Установлено 24 плагина. Удали один, чтобы добавить новый.','24 plugins installed. Remove one to add another.'));return;
  }
  change(p,true);list(bi('Установлен плагин «','Installed “')+name(p.name)+bi('». Выбери инструмент ниже.','”. Choose a tool below.'),p.id);
 }
 function review(p){
  const prev=installed.get(p.id)?.plugin;
  head(bi('Установка плагина','Install plugin'),true);
  summary(dialog,p);text(dialog,'p','note',capabilities(p));
  if(prev)text(dialog,'p','pluginNotice',bi('Уже установлен ','Already installed · ')+name(prev.name)+' v'+prev.version+
   bi('. Замена обновит инструменты и включит плагин.','. Replacing it updates its tools and enables it.'));
  text(dialog,'p','note',bi('Установка не меняет скин. Плагин хранится в этом браузере.','Installing leaves the skin unchanged. The plugin stays in this browser.'));
  const bar=proRow(dialog);
  button(bar,bi('Отмена','Cancel'),()=>list());
  button(bar,prev?bi('Заменить','Replace'):bi('Установить','Install'),()=>install(p),null,'primary');
 }
 const errors={
  size:['Файл больше 32 КБ.','The file exceeds 32 KB.'],
  json:['Не удалось прочитать JSON. Проверь файл.','Cannot read JSON. Check your file.'],
  format:['Нужен файл VoxelSeamPlugin для API 1.','Choose a VoxelSeamPlugin file for API 1.'],
  manifest:['Проверь ID, имя, версию и набор полей плагина.','Check the plugin ID, name, version and fields.'],
  brush:['Проверь имя и прямоугольный узор кисти до 16 × 16.','Check the brush name and rectangular tile up to 16 × 16.'],
  effect:['Проверь имя и шаги эффекта. Допустимо от 1 до 8 шагов.','Check the effect name and its 1 to 8 steps.'],
  palette:['Нужно от 2 до 32 цветов в формате #RRGGBB.','Use 2 to 32 #RRGGBB palette colors.']
 };
 async function read(f){
  if(!f)return;
  head(bi('Проверка файла…','Checking file…'));
  const job=++ticket;
  try{
   if(f.size>pluginAPI.maxBytes)throw Error('size');
   const p=pluginAPI.parse(await f.text());
   if(dialog.open&&job===ticket)review(p);
  }catch(e){if(dialog.open&&job===ticket)list(bi(...(Object.hasOwn(errors,e.message)?errors[e.message]:errors.json)))}
 }
 file.onchange=()=>{read(file.files[0]);file.value=''};
 dialog.ondrop=e=>{e.preventDefault();e.stopPropagation();read(e.dataTransfer.files[0])};
 function remove(p){
  head(bi('Удалить плагин?','Remove plugin?'),true);
  summary(dialog,p);
  text(dialog,'p','note',bi('Рисунки и добавленные цвета сохранятся. Для повторной установки сохрани JSON.','Painted pixels and added colors stay. Save the JSON to reinstall later.'));
  const bar=proRow(dialog);
  button(bar,bi('Отмена','Cancel'),()=>list());
  button(bar,bi('Удалить','Remove'),()=>{change(p,null);list(bi('Плагин удалён','Plugin removed'))},'trash-2');
 }
 function useBrush(p){
  prefs.texture=brushId(p);remember();dialog.close();activate('');
  message(bi('Кисть · ','Brush · ')+name(p.brush.name));
 }
 function addColors(p){
  custom=[...new Set([...p.palette.map(c=>c.toLowerCase()),...custom])];palette();save();setColor(custom[0]);
  dialog.close();canvas.focus({preventScroll:true});message(bi('Палитра добавлена в проект','Palette added to project'));
 }
 function list(status='',first=''){
  if(moving)return;
  head(bi('Плагины','Plugins'));
  const load=button(dialog,bi('Выбрать файл плагина','Choose plugin file'),()=>file.click(),'folder-open','pluginLoad');
  load.append(element('span','','JSON'));
  dialog.append(file);
  text(dialog,'p','note',bi('Можно перетащить JSON сюда. Плагины работают офлайн, без запуска скриптов.','Drop a JSON file here. Plugins work offline without running scripts.'));
  if(status)text(dialog,'div','pluginNotice',status).setAttribute('role','status');
  if(installed.size)text(dialog,'h3','',bi('Мои плагины','My plugins'));
  const entries=[...installed.values()].sort((a,b)=>Number(b.plugin.id===first)-Number(a.plugin.id===first));
  for(const {plugin:p,enabled} of entries){
   const item=text(dialog,'div','pluginItem');
   const row=summary(item,p);
   const toggle=button(row,enabled?bi('Вкл','On'):bi('Выкл','Off'),()=>{
    change(p,!enabled);list('',p.id);dialog.querySelector('.pluginToggle').focus();
   },null,'pluginToggle');
   press(toggle,enabled);
   toggle.title=bi(enabled?'Выключить ':'Включить ',enabled?'Disable ':'Enable ')+name(p.name);
   toggle.setAttribute('aria-label',toggle.textContent+' · '+toggle.title);
   const del=libButton(row,'',bi('Удалить · ','Remove · ')+name(p.name),()=>remove(p),'trash-2');
   del.className='pluginDelete';
   if(!enabled){text(item,'div','note',bi('Включи плагин, чтобы использовать его инструменты.','Enable the plugin to use its tools.'));continue}
   const bar=proRow(item);bar.classList.add('pluginActions');
   if(p.brush)button(bar,name(p.brush.name),()=>useBrush(p),'pencil').title=bi('Выбрать кисть','Choose brush');
   if(p.effect)button(bar,name(p.effect.name),()=>effect(p),'scan-line').title=bi('Примерить эффект','Preview effect');
   if(p.palette){
    const pal=button(bar,bi('Добавить цвета','Add colors'),()=>addColors(p));
    const sw=element('span','pluginSwatches');
    for(const c of p.palette.slice(0,8))text(sw,'i','').style.background=c;
    pal.prepend(sw);
   }
  }
  const available=examples.filter(p=>!installed.has(p.id));
  if(available.length)text(dialog,'h3','',bi('Попробуй готовые','Try a sample'));
  for(const p of available){
   const item=text(dialog,'div','pluginItem'),row=summary(item,p);
   button(row,bi('Установить','Install'),()=>install(p),null,'primary');
   text(item,'div','note',capabilities(p));
  }
  text(dialog,'p','note',bi('Хочешь сделать свой плагин? Скачай JSON рядом с названием, измени id и параметры, затем открой файл здесь.','To create a plugin, download a sample JSON, change its id and settings, then open it here.'));
 }

 function effect(p,defaults={}){
  head(name(p.effect.name),true);
  const panel=text(dialog,'div','pluginPreview');
  const viewer=text(panel,'div','pluginViewer');
  const camera={yaw:-.38,pitch:.16,zoom:1,dx:0,dy:0,previewScale:10};
  const cv=text(viewer,'canvas','');cv.width=248;cv.height=370;
  cv.setAttribute('aria-label',bi('Модель скина. Потяни для поворота','Skin preview. Drag to rotate'));
  const opts=text(panel,'div','pluginOptions');
  text(opts,'strong','',sheets[activeSheet].name);
  text(opts,'p','note',mask?bi('Только выделенные пиксели активного слоя.','Only selected pixels on the active layer.'):
   bi('Изменится только активный рабочий слой.','Only the active work layer will change.'));
  const select=(title,choices)=>{
   const label=text(opts,'label','',title),s=text(label,'select','');
   for(const [id,value] of choices)s.add(new Option(value,id));
   s.onchange=update;return s;
  };
  const area=select(bi('Часть тела','Body part'),[['all',bi('Весь скин','Entire skin')],['outfit',bi('Всё, кроме головы','Except head')],...partNames.map((n,i)=>[i,tr(n)])]);
  const surface=select(bi('Где применить','Apply to'),[['both',bi('Основа и одежда','Base and outer')],[0,bi('Основа','Base')],[1,bi('Одежда','Outer')]]);
  if(defaults.area)area.value=defaults.area;
  if(defaults.surface)surface.value=defaults.surface;
  const strength=proField(opts,'Сила','Strength','range',100);strength.min=0;strength.max=100;
  const amount=text(strength.parentElement,'output','');strength.oninput=update;
  const compare=proRow(viewer);
  let result,original=false;
  const old=button(compare,bi('До','Before'),()=>{original=true;render()});
  const after=button(compare,bi('После','After'),()=>{original=false;render()});
  const note=text(opts,'div','note','');note.setAttribute('role','status');
  const apply=button(opts,bi('Применить','Apply'),()=>{
   if(!writable()||moving)return;
   begin();data=result;commit();dialog.close();canvas.focus({preventScroll:true});message(bi('Эффект применён. Можно отменить.','Effect applied. Undo is available.'));
  },'check','primary');
  function render(){
   const pixels=displayPixels(composite(null,original?data:result));
   paintModel(cv.getContext('2d'),project(layout,cv.width,cv.height,camera,allParts),pixels,camera,[true,true],allParts);
   press(old,original);press(after,!original);
  }
  function update(){
   amount.textContent=strength.value+'%';
   result=pluginAPI.transform(data,layout,p.effect.steps,+strength.value,area.value,surface.value,mask);
   const count=result.reduce((n,c,i)=>n+(c!==data[i]),0),sheet=sheets[activeSheet];
   apply.disabled=sheet.locked||sheet.hidden||!count;
   note.textContent=sheet.locked||sheet.hidden?bi('Сначала покажи и разблокируй слой в Pro → Слои.','Show and unlock the layer in Pro → Layers first.'):
    !count?bi('Нет изменений. Проверь область и силу эффекта.','No changes. Check the area and strength.'):
    bi('Изменится пикселей · ','Pixels changed · ')+count;
   original=false;render();
  }
  draggableView(cv,camera,render);update();
 }
 function search(root,query){
  if('mcp мсп'.includes(query))button(root,'MCP',mcpEditor.open);
  if('плагины расширения json plugins extensions'.includes(query))button(root,bi('Плагины','Plugins'),()=>list(),'plugin');
  for(const {plugin:p,enabled} of installed.values())if(enabled&&p.effect){
   const words=[...labels(p.name),...labels(p.effect.name),'эффект effect'].join(' ').toLowerCase();
   if(words.includes(query))button(root,name(p.effect.name),()=>effect(p),'scan-line');
  }
 }
 dialog.addEventListener('close',()=>{
  ticket++;
  if(!dirty)return;
  dirty=false;
  const painting=document.activeElement===canvas;
  if(proDialog.open)showPro();
  if(painting)canvas.focus({preventScroll:true});
  updateDock();tips();
 });
 icons.plugin='<path d="M4 4h5a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 1 0-6z"/>';
 $('pluginSettings').insertAdjacentHTML('afterbegin',icon('plugin'));
 action('pluginSettings',()=>{$('preferences').close();list()});
 return {init,tiles,search,review,effect,open:()=>list()};
})();
