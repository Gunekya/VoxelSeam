'use strict';
// A paint layer spans both Minecraft UV sets. Only the active buffer is mutable.
function newSheet(pixels=null){return {name:bi('Слой','Layer'),group:'',opacity:100,hidden:false,locked:false,pixels}}
let sheets=[newSheet()],activeSheet=0,mask=null,clip=null,special='';
function stackSnapshot(){
 return {sheets:sheets.map((s,i)=>({...s,pixels:i===activeSheet?null:s.pixels})),activeSheet};
}
function packStack(s){
 if(!s.sheets)return {};
 return {activeSheet:s.activeSheet,sheets:s.sheets.map(l=>({...l,pixels:l.pixels?pack({data:l.pixels,slim:s.slim,name:''}):null}))};
}
function unpackStack(s){
 if(!s.sheets)return {};
 check(Array.isArray(s.sheets)&&Number.isInteger(s.activeSheet)&&s.sheets[s.activeSheet]);
 return {activeSheet:s.activeSheet,sheets:s.sheets.map((l,i)=>{
  check(typeof l.name==='string'&&typeof l.group==='string'&&typeof l.hidden==='boolean'&&typeof l.locked==='boolean'&&Number.isInteger(l.opacity)&&l.opacity>=0&&l.opacity<=100);
  if(i===s.activeSheet)check(l.pixels===null);
  else check(l.pixels&&!l.pixels.sheets);
  return {...l,pixels:l.pixels?unpack(l.pixels).data:null};
 })};
}
function resetStack(image){
 sheets=image?.sheets?.map(l=>({...l}))||[newSheet()];
 activeSheet=image?.activeSheet||0;mask=null;special='';updateDock();
}
function convertStack(next){
 for(const l of sheets)if(l.pixels)l.pixels=changeArms(l.pixels,layout,atlas(next));
 mask=null;updateDock();
}
function writable(){
 const l=sheets[activeSheet];
 if(!l.locked&&!l.hidden)return true;
 message(bi('Слой скрыт или заблокирован','Layer hidden or locked'));return false;
}
function hexPixel(arr){
 const a=arr.map(n=>clamp(Math.round(n),0,255));
 return a[3]===0?null:'#'+a.slice(0,a[3]===255?3:4).map(n=>n.toString(16).padStart(2,'0')).join('');
}
function over(bg,fg,opacity=1){
 if(!fg||!opacity)return bg;
 if(opacity===1&&fg.length===7)return fg;
 const a=rgba(bg),b=rgba(fg),top=b[3]/255*opacity,bottom=a[3]/255*(1-top),alpha=top+bottom;
 return alpha?hexPixel([0,1,2].map(n=>(b[n]*top+a[n]*bottom)/alpha).concat(255*alpha)):null;
}
function composite(image=null,replacement=data){
 const list=image?image.sheets:sheets,base=image?image.data:replacement;
 if(!list||list.length===1&&!list[0].hidden&&list[0].opacity===100)return base;
 const output=blanks();
 for(const l of list)if(!l.hidden){
  const pixels=l.pixels||base;
  for(let i=0;i<4096;i++)if(pixels[i])output[i]=over(output[i],pixels[i],l.opacity/100);
 }
 return output;
}
function sheetChange(fn,history=true){
 begin();const current=sheets[activeSheet];current.pixels=data.slice();
 const next=fn(current)||current;
 activeSheet=sheets.indexOf(next);data=next.pixels.slice();next.pixels=null;
 if(history)commit(true);else{before=null;save();draw()}
 showPro('layers');updateDock();
}
function sheetControls(root){
 const i=activeSheet,l=sheets[i];
 const insert=p=>sheetChange(()=>{sheets.splice(i+1,0,p);return p});
 const bar=proRow(root);
 proButton(bar,'+ Слой','+ Layer',()=>insert(newSheet(blanks())));
 proButton(bar,'Копия','Duplicate',()=>insert({...l,pixels:data.slice(),locked:false,name:l.name+' +'}));
 proButton(bar,'↑','↑',()=>sheetChange(()=>{sheets.splice(i+1,0,...sheets.splice(i,1))})).disabled=i===sheets.length-1;
 proButton(bar,'↓','↓',()=>sheetChange(()=>{sheets.splice(i-1,0,...sheets.splice(i,1))})).disabled=!i;
 const lower=sheets[i-1];
 proButton(bar,'Объединить вниз','Merge down',()=>sheetChange(()=>{
  lower.pixels=composite({sheets:[lower,l]});lower.opacity=100;sheets.splice(i,1);return lower;
 })).disabled=!lower||l.locked||lower.locked||lower.hidden||l.hidden;
 proButton(bar,'Удалить','Delete',()=>sheetChange(()=>{sheets.splice(i,1);return sheets[i]||lower})).disabled=sheets.length===1||l.locked;
 for(let k=sheets.length-1;k>=0;k--){
  const s=sheets[k],row=proRow(root);row.classList.add('sheet');
  const label=(s.group?s.group+' / ':'')+s.name+' · '+s.opacity+'%';
  press(libButton(row,label,label,()=>sheetChange(()=>s,false)),k===i);
  proButton(row,s.hidden?'Показать':'Скрыть',s.hidden?'Show':'Hide',()=>sheetChange(()=>{s.hidden=!s.hidden}));
  proButton(row,s.locked?'Открыть':'Замок',s.locked?'Unlock':'Lock',()=>sheetChange(()=>{s.locked=!s.locked}));
 }
 for(const [key,ru,en] of [['name','Имя','Name'],['group','Группа','Group'],['opacity','Непрозрачность %','Opacity %']]){
  const input=proField(root,ru,en,key==='opacity'?'number':'text',l[key]);
  input.maxLength=42;input.min=0;input.max=100;
  input.onchange=()=>sheetChange(()=>{l[key]=key==='opacity'?clamp(Math.round(+input.value),0,100):input.value.trim()|| (key==='group'?'':bi('Слой','Layer'))});
 }
 if(l.group){
  const group=sheets.filter(s=>s.group===l.group);
  proButton(root,'Видимость группы','Group visibility',()=>sheetChange(()=>{const hide=!l.hidden;for(const s of group)s.hidden=hide}));
  proButton(root,'Замок группы','Group lock',()=>sheetChange(()=>{const lock=!l.locked;for(const s of group)s.locked=lock}));
 }
 root.append(element('p','',bi('Слои рисования охватывают основу и одежду. PNG объединяет видимые слои. Файл .voxelseam сохраняет все.','Each layer covers both base and clothing. PNG flattens visible layers. A .voxelseam file keeps them all.')));
}
const prefsKey='voxelseam.workspace';
let prefs={opacity:100,intensity:24,spacing:1,texture:'plain',second:'#ffb464',steps:0,keys:toolDefs.map(d=>d[2]),pins:[],presets:[],width:246,right:295,scale:100};
try{Object.assign(prefs,JSON.parse(localStorage.getItem(prefsKey)))}catch{}
function remember(){try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}}
function proButton(root,ru,en,fn){return libButton(root,bi(ru,en),bi(ru,en),fn)}
function proRow(root){const r=element('div','proRow');root.append(r);return r}
function proField(root,ru,en,type,value){
 const row=element('label','proField',bi(ru,en)),el=element('input');el.type=type;
 if(type==='checkbox')el.checked=value;else el.value=value;
 row.append(el);root.append(row);return el;
}
function setting(root,key,ru,en,min,max){
 const box=proField(root,ru,en,min==null?'checkbox':'number',prefs[key]);
 if(min!=null){box.min=min;box.max=max}
 box.onchange=()=>{
  prefs[key]=min==null?box.checked:clamp(Math.round(+box.value),min,max);
  if(min!=null)box.value=prefs[key];applyWorkspace();remember();
 };
}
const proDialog=element('dialog','studio'),dock=element('div','float');
proDialog.id='proDialog';dock.id='proDock';dock.hidden=true;
document.body.append(proDialog);$('stage').append(dock);
const proTabs={draw:['Рисование','Draw'],layers:['Слои','Layers'],select:['Выделение','Select'],inspect:['Швы','Seams'],space:['Панели','Workspace']};
let proTab='draw';
function showPro(tab=proTab,search=false){
 if(moving)return;
 closePanels();space=false;proTab=tab;proDialog.replaceChildren();
 const head=proRow(proDialog);head.classList.add('proHead');
 const find=element('input');find.type='search';find.placeholder=bi('Найти инструмент','Find a tool');head.append(find);
 proButton(head,'Готово','Done',()=>proDialog.close()).className='primary';
 const tabs=proRow(proDialog);
 for(const [key,labels] of Object.entries(proTabs))press(proButton(tabs,...labels,()=>showPro(key)),key===tab);
 const content=element('div','proBody');proDialog.append(content);
 const results=proRow(proDialog);
 find.oninput=()=>{
  const text=find.value.toLowerCase().trim();
  content.hidden=!!text;results.replaceChildren();
  if(!text)return;
  for(const [key,labels] of Object.entries(proTabs))if(labels.join(' ').toLowerCase().includes(text))proButton(results,...labels,()=>showPro(key));
  for(const [key,labels] of Object.entries(actionsPro))if(labels.join(' ').toLowerCase().includes(text))commandButton(results,key);
  toolDefs.forEach(([,label],i)=>{if((label+tr(label)).toLowerCase().includes(text))libButton(results,tr(label),tr(label),()=>{choose(i);proDialog.close()})});
 };
 find.onkeydown=e=>{if(e.key==='Enter')results.firstChild?.click()};
 ({layers:sheetControls,draw:brushControls,select:selectionControls,inspect:inspectionControls,space:workspaceControls})[tab](content);
 if(!proDialog.open)proDialog.showModal();
 proDialog.scrollTop=0;
 if(search)find.focus();else head.lastChild.focus({preventScroll:true});
}
action('pro',()=>showPro());
const actionsPro={
 line:['Линия','Line'],box:['Прямоугольник','Rectangle'],solid:['Прямоугольник ■','Solid rectangle'],oval:['Эллипс','Ellipse'],disk:['Эллипс ●','Solid ellipse'],
 linear:['Градиент','Gradient'],radial:['Радиальный','Radial'],seamFill:['Залить через швы','Seam fill'],allFill:['Заменить везде','Replace all'],
 rect:['Выделить','Select rectangle'],lasso:['Лассо','Lasso'],wand:['Волшебная палочка','Magic wand'],move:['Переместить','Move'],paste:['Вставить','Paste']
};
function activate(key){
 choose(0);special=key;updateDock();proDialog.close();
}
function commandButton(root,key){
 const b=proButton(root,...actionsPro[key],()=>activate(key));press(b,special===key);
 if(key==='paste')b.disabled=!clip;
 if(key==='move')b.disabled=!mask;
 return b;
}
function updateDock(){
 dock.replaceChildren();
 dock.hidden=!(special||mask||sheets.length>1||prefs.tabs||prefs.pins.length||document.body.classList.contains('focus'));
 if(dock.hidden)return;
 if(prefs.tabs){
  const tabs=element('div','projectTabs');tabs.setAttribute('aria-label',bi('Проекты','Projects'));
  for(const k of vault.keys())if(k.startsWith(projectsPrefix)){
   try{const b=JSON.parse(vault.getItem(k));if(!b.deletedAt){
    const tab=libButton(tabs,b.current.name,b.current.name,()=>{selectSuit=false;const item=getBook(b.id);if(item&&!item.deletedAt&&b.id!==book.id)selectProject(item,false)});
    press(tab,b.id===book.id);
   }}catch{}
  }
  dock.append(tabs);
 }
 const lbl=special?bi(...actionsPro[special]):mask?bi('Выделено','Selected')+' '+mask.size:sheets.length>1?sheets[activeSheet].name:'Pro';
 libButton(dock,lbl,lbl,()=>showPro(mask?'select':sheets.length>1?'layers':proTab));
 for(const k of prefs.pins)if(!['move','paste'].includes(k))commandButton(dock,k);
 if(mask||special)proButton(dock,'×','×',()=>{mask=null;choose(0);draw()}).title=bi('Снять выделение','Deselect');
}
function brushControls(root){
 const fav=proRow(root);
 proButton(fav,'Кисть','Brush',()=>activate(''));
 for(const key of Object.keys(actionsPro).slice(0,9))commandButton(fav,key);
 const row=proRow(root);
 for(const [key,ru,en] of [['plain','Обычная','Plain'],['noise','Шум','Noise'],['check','Дизеринг','Dither'],['cloth','Ткань','Fabric'],['metal','Металл','Metal'],['leather','Кожа','Leather']]){
  press(proButton(row,ru,en,()=>{prefs.texture=key;remember();showPro()}),prefs.texture===key);
 }
 const grid=element('div','proGrid');root.append(grid);
 setting(grid,'opacity','Непрозрачность %','Opacity %',1,100);
 setting(grid,'intensity','Сила текстуры','Intensity',0,100);
 setting(grid,'spacing','Интервал','Spacing',1,8);
 setting(grid,'steps','Ступени (0 — плавно)','Steps (0 smooth)',0,32);
 const second=proField(grid,'Второй цвет','Second color','color',prefs.second);
 second.oninput=()=>{prefs.second=second.value;remember()};
 setting(grid,'round','Круглая кисть','Round brush');setting(grid,'flow','Накопление','Build up');
 setting(grid,'lock','Только палитра','Palette lock');setting(grid,'pressure','Нажим пера','Pen pressure');
 const saved=proRow(root);
 proButton(saved,'+ Пресет','+ Preset',()=>{
  const name=prompt(bi('Имя кисти','Brush name'));if(!name?.trim())return;
  const settings={size,color};
  for(const key of ['opacity','texture','intensity','spacing','steps','second','round','flow','lock','pressure'])settings[key]=prefs[key];
  prefs.presets.push({name,settings});remember();showPro();
 });
 for(const preset of prefs.presets){
  const {name,settings}=preset;
  libButton(saved,name,name,()=>{
   const {size,color,...opts}=settings;Object.assign(prefs,opts);remember();
   setColor(color);$('size').value=size;$('size').dispatchEvent(new Event('input'));activate('');
  });
  const remove=proButton(saved,'×','×',()=>{prefs.presets=prefs.presets.filter(item=>item!==preset);remember();showPro()});
  remove.setAttribute('aria-label',bi('Удалить ','Delete ')+name);
 }
 proButton(saved,'Гармония','Harmony',()=>{
  const [h,s,l]=hsl(color);
  custom=[...new Set([color,...[-.5,.5,2,3,4].map(d=>fromHsl(h+d,s,l)),...[-.15,.15].map(d=>fromHsl(h,s,l+d)),...custom])];palette();save();proDialog.close();
 });
 if(special&&!['paste','move'].includes(special))proButton(saved,'★ '+bi(...actionsPro[special]),'★ '+bi(...actionsPro[special]),()=>{
  prefs.pins=prefs.pins.includes(special)?prefs.pins.filter(k=>k!==special):[...prefs.pins,special];remember();updateDock();showPro();
 });
 root.append(element('p','',bi('Потяни от начала до конца фигуры. Отпусти, чтобы применить. Для градиента выбери второй цвет.','Drag to preview a shape. Release to apply. Choose the second color for gradients.')));
}

function nearestInk(c){
 if(!prefs.lock||!c)return c;
 const palette=custom.length?custom:swatches,r=rgba(c);
 let result,dist=Infinity;
 for(const p of palette){
  const v=rgba(p),d=(r[0]-v[0])**2+(r[1]-v[1])**2+(r[2]-v[2])**2;
  if(d<dist){dist=d;result=p}
 }
 return result.slice(0,7)+c.slice(7);
}
function ink(i,c,plain=false){
 if(mask&&!mask.has(i))return;
 const {i:x,j:y}=layout.map[i];
 let opacity=prefs.opacity/100*(prefs.pressure&&moving?.pen?moving.pressure:1);
 if(!plain&&c){
  const pattern=prefs.texture;
  if(pattern==='check'&&(x+y)%2)c=prefs.second;
  const delta=pattern==='noise'?Math.random()*2-1:pattern==='cloth'?((x+y)%2?.5:-.5):
   pattern==='leather'?Math.random()*.6-(y%4===0?.8:.2):pattern==='metal'?[.9,.2,-.4,-.7,.1][(x+y)%5]:0;
  if(delta)c=tint(c,Math.round(prefs.intensity*delta));
 }
 if(!c){
  const a=rgba(data[i]);a[3]*=1-opacity;data[i]=hexPixel(a);
 }else data[i]=nearestInk(opacity===1?c:over(data[i],c,opacity));
}
function selectedPixels(){
 if(!mask?.size)return null;
 const x=Math.min(...Array.from(mask,k=>k%64)),y=Math.min(...Array.from(mask,k=>k>>6));
 const pixels=Array.from(mask,k=>[k%64-x,(k>>6)-y,data[k]]);
 return {x,y,pixels,w:1+Math.max(...pixels.map(p=>p[0])),h:1+Math.max(...pixels.map(p=>p[1]))};
}
function stamp(sel,x,y,remove,turn=''){
 const next=[];
 for(const [a,b,c] of sel.pixels){
  const u=x+(turn==='rotate'?sel.h-1-b:turn==='flip'?sel.w-1-a:a);
  const v=y+(turn==='rotate'?a:turn==='vertical'?sel.h-1-b:b);
  const k=v*64+u;
  if(u<0||u>=64||!layout.map[k])return false;
  next.push([k,c]);
 }
 if(remove)for(const k of mask)data[k]=null;
 mask=new Set();
 for(const [k,c] of next){mask.add(k);if(c)data[k]=c}
 return true;
}
function selectionControls(root){
 const bar=proRow(root);
 for(const key of ['rect','lasso','wand','move','paste'])commandButton(bar,key);
 const row=proRow(root);
 proButton(row,'Копировать','Copy',()=>{clip=selectedPixels();showPro()}).disabled=!mask;
 proButton(row,'Инверсия','Invert',()=>{
  const inverse=new Set();layout.map.forEach(({face},i)=>{if(parts[face.part]&&layers[face.layer]&&!mask?.has(i))inverse.add(i)});
  mask=inverse.size?inverse:null;updateDock();draw();showPro();
 });
 for(const [key,ru,en] of [['rotate','Повернуть','Rotate'],['flip','Отразить ↔','Flip ↔'],['vertical','Отразить ↕','Flip ↕'],['clear','Стереть','Erase'],['mirror','Симметрия','Mirror to opposite side']]){
  proButton(row,ru,en,()=>{
   if(!writable())return;
   const sel=selectedPixels();begin();
   if(key==='clear')for(const i of mask)data[i]=null;
   else if(key==='mirror')for(const i of mask)data[reflect(i,layout)]=before.data[i];
   else if(!stamp(sel,sel.x,sel.y,true,key)){before=null;root.append(element('p','',bi('Нет места для поворота','No space to rotate')));return}
   commit();updateDock();draw();
  }).disabled=!mask;
 }
 proButton(row,'Снять','Deselect',()=>{mask=null;activate('')});
 proButton(row,'Рисовать внутри','Paint inside',()=>activate('')).disabled=!mask;
 setting(root,'extend','Добавлять к выделению','Add to selection');
 root.append(element('p','',bi('Обведи пиксели на видимых гранях. Перемещение и поворот работают по сетке PNG. Вставка начинается с левого верхнего угла.','Outline pixels on visible faces. Move and rotate use PNG coordinates. Paste starts at the top left.')));
}
function mixPixel(a,b,t){
 const rgb=rgba(a),end=rgba(b);
 return hexPixel(rgb.map((v,i)=>v+(end[i]-v)*t));
}
function specialStart(idx,x,y){
 Object.assign(moving,{origin:idx,sx:x,sy:y,prior:mask,path:[[x,y]]});
 if(special==='move')moving.chunk=selectedPixels();
 if(special==='seamFill'||special==='allFill'||special==='wand'){
  const group=special==='allFill'?layout.map.flatMap((h,k)=>data[k]===data[idx]?[k]:[]):flood(idx,true);
  if(special==='wand')mask=new Set([...(prefs.extend&&mask||[]),...group]);
  else for(const i of group)ink(i,color,true);
 }else specialDrag(x,y);
 draw();
}
function insidePath(points,x,y){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[c,d]=points[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
function specialDrag(x,y){
 if(['wand','seamFill','allFill'].includes(special))return;
 const {origin,sx,sy,prior,path,chunk}=moving;
 const end=pixel(x,y);
 data=before.data.slice();
 if(special==='move'||special==='paste'){
  mask=prior;
  const move=special==='move';
  moving.invalid=end<0||!stamp(move?chunk:clip,end%64+(move?chunk.x-origin%64:0),(end>>6)+(move?chunk.y-(origin>>6):0),move);
 }else if(['rect','lasso','linear','radial'].includes(special)){
  const gradient=special==='linear'||special==='radial';
  const dx=x-sx,dy=y-sy,len=Math.max(1,dx*dx+dy*dy);
  if(!gradient)mask=new Set(prefs.extend&&prior||[]);
  if(special==='lasso')path.push([x,y]);
  const start=layout.map[origin].face;
  for(const [k,[u,v]] of cache.centers){
   if(pixel(u,v)!==k)continue;
   if(gradient){
    const f=layout.map[k].face;
    if(!mask&&(f.part!==start.part||f.layer!==start.layer))continue;
    let t=clamp(special==='linear'?((u-sx)*dx+(v-sy)*dy)/len:Math.hypot(u-sx,v-sy)/Math.sqrt(len),0,1);
    if(prefs.steps>1)t=Math.round(t*(prefs.steps-1))/(prefs.steps-1);
    ink(k,mixPixel(color,prefs.second,t),true);
   }else if(k===origin||k===end||(special==='lasso'?insidePath(path,u,v):(u-sx)*(u-x)<=0&&(v-sy)*(v-y)<=0))mask.add(k);
  }
 }else{
  const {face:f,i,j}=layout.map[origin];
  const [a,b]=cache.faceCoords.get(f)(x,y);
  const u=clamp(a,0,f.width-1),v=clamp(b,0,f.height-1);
  const w=Math.abs(u-i),h=Math.abs(v-j),sx=Math.min(i,u),sy=Math.min(j,v);
  const points=new Set(),add=(p,q)=>points.add(f.at(p,q));
  if(special==='line'){
   const n=Math.max(1,w,h);
   for(let k=0;k<=n;k++)add(Math.round(i+(u-i)*k/n),Math.round(j+(v-j)*k/n));
  }else{
   const circle=(p,q)=>((2*p-w)/(w+1))**2+((2*q-h)/(h+1))**2<=1;
   for(let p=0;p<=w;p++)for(let q=0;q<=h;q++){
    const edge=!p||!q||p===w||q===h;
    if(special==='solid'||(special==='box'?edge:circle(p,q)&&(special==='disk'||!circle(p-1,q)||!circle(p+1,q)||!circle(p,q-1)||!circle(p,q+1))))add(sx+p,sy+q);
   }
  }
  for(const k of points){ink(k,color,true);if(mirror)ink(reflect(k,layout),color,true)}
 }
 draw();
}

function inspectSkin(pixels,threshold){
 const gaps=new Set(),pairs=[];
 layout.map.forEach(({face:f,i,j},k)=>{
  if(!f.layer&&rgba(pixels[k])[3]<255)gaps.add(k);
  for(const [x,y] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
   if(x>=0&&y>=0&&x<f.width&&y<f.height)continue;
   const other=acrossEdge(layout,f,x,y);
   if(other<=k||mask&&(!mask.has(k)||!mask.has(other)))continue;
   const a=rgba(pixels[k]),b=rgba(pixels[other]);
   if(Math.max(...a.map((v,n)=>Math.abs(v-b[n])))>=threshold)pairs.push([k,other]);
  }
 });
 return {gaps,pairs};
}
function inspectionControls(root){
 const limit=proField(root,'Порог контраста','Contrast threshold','range',prefs.threshold||85);
 limit.min=1;limit.max=255;
 const panel=element('div');root.append(panel);
 function scan(){
  panel.replaceChildren();
  const pixels=composite(),{gaps,pairs}=inspectSkin(pixels,+limit.value);
  const repaired=data.slice(),edges=new Set(pairs.flat());
  let changes=0;
  for(const [a,b] of pairs){
   if(!data[a]||!data[b])continue;
   const c=mixPixel(data[a],data[b],.5);
   repaired[a]=repaired[b]=c;changes++;
  }
  panel.append(element('p','',bi('Прозрачные пиксели основы · ','Transparent base pixels · ')+gaps.size+'   /   '+bi('Контрастные стыки · ','High contrast edges · ')+pairs.length));
  const row=proRow(panel);row.classList.add('inspectPair');
  for(const [img,ru,en] of [[pixels,'Карта стыков','Seam map'],[composite(null,repaired),'После сглаживания','After blending']]){
   const figure=element('div','',bi(ru,en)),cv=element('canvas');cv.width=cv.height=64;
   const g=cv.getContext('2d');
   layout.map.forEach((h,k)=>{
    g.fillStyle=img===pixels&&gaps.has(k)?'#ff5577':img===pixels&&edges.has(k)?'#ffdf51':img[k]||'#282637';
    g.fillRect(k%64,k>>6,1,1);
   });
   figure.append(cv);row.append(figure);
  }
  panel.append(element('p','',bi('Жёлтый — контраст, розовый — прозрачная основа. Резкая граница может быть частью рисунка. Сглаживание смешивает только окрашенные пары текущего слоя.','Yellow marks contrast, pink marks transparent base pixels. Sharp edges can be intentional. Blend only painted pairs of the active layer.')));
  const controls=proRow(panel);
  for(const [set,ru,en] of [[edges,'Выделить швы','Select edges'],[gaps,'Выделить пропуски','Select gaps']]){
   proButton(controls,ru,en,()=>{mask=set;activate('');mode(true)}).disabled=!set.size;
  }
  proButton(controls,'Сгладить','Blend',()=>{if(!writable())return;begin();data=repaired;commit();proDialog.close()}).disabled=!changes;
 }
 limit.oninput=scan;limit.onchange=()=>{prefs.threshold=+limit.value;remember()};scan();
}
function workspaceControls(root){
 const grid=element('div','proGrid');root.append(grid);
 for(const args of [
  ['tabs','Вкладки проектов','Project tabs'],['dual','Широкий 3D рядом с 2D','Wide 3D beside 2D'],
  ['swap','Панели для левшей','Left-handed layout'],['navTop','Инструменты сверху','Top mobile toolbar'],
  ['penOnly','Палец только вращает','Finger rotates only'],['light','Светлая тема','Light theme'],
  ['width','Панель кистей','Tools width',220,330],['right','Панель цвета','Colors width',265,360],
  ['scale','Размер кнопок %','Button scale %',85,115]
 ])setting(grid,...args);
 root.append(element('h2','',bi('Горячие клавиши','Keyboard shortcuts')));
 const keys=element('div','proGrid');root.append(keys);
 toolDefs.forEach(([,label],i)=>{
  const input=proField(keys,label,tr(label),'text',prefs.keys[i]);input.maxLength=1;
  input.onfocus=()=>input.select();
  input.onchange=()=>{
   const letter=input.value.toUpperCase();
   if(/^[A-Z]$/.test(letter)&&!['G','M','R'].includes(letter)){
    const old=prefs.keys.indexOf(letter);if(old>=0)prefs.keys[old]=prefs.keys[i];
    prefs.keys[i]=letter;remember();applyWorkspace();
   }
   showPro();
  };
 });
 proButton(root,'Фокус','Focus',()=>{proDialog.close();$('focus').click()});
 proButton(root,'Создать вариант скина','Create skin variant',()=>{proDialog.close();selectSuit=false;selectProject(book,true)});
}
function applyWorkspace(){
 const body=document.body;
 for(const key of ['dual','swap','navTop','light'])body.classList.toggle(key,!!prefs[key]);
 body.style.setProperty('--ui-scale',prefs.scale/100);
 body.style.setProperty('--panel-tools',prefs.width+'px');body.style.setProperty('--panel-colors',prefs.right+'px');
 [...$('tools').children].forEach((b,i)=>{
  b.querySelector('kbd').textContent=prefs.keys[i];b.title=tr(toolDefs[i][3])+' ('+prefs.keys[i]+')';
 });
 updateDock();
}
localized.push(()=>{if(book)applyWorkspace()});
for(const [id,key,min,max] of [['left','width',220,330],['right','right',265,360]]){
 const grip=element('div','panelGrip');grip.dataset.side=id;$('stage').append(grip);
 grip.title=bi('Потяни за край панели','Drag to resize panel');
 dragHandle(grip,dx=>{prefs[key]=clamp(prefs[key]+(!!prefs.swap!==(id==='left')?dx:-dx),min,max);applyWorkspace();remember()});
}
let qualityTimer;
function scheduleResolution(){
 if(!qualityTimer&&canvas.width*canvas.height>600000)resizeStage(true);
 clearTimeout(qualityTimer);
 qualityTimer=setTimeout(()=>{qualityTimer=null;if(!moving)resizeStage()},175);
}
canvas.addEventListener('lostpointercapture',()=>{if(view.resolution<1)resizeStage()});
canvas.addEventListener('contextmenu',e=>{
 if(mask&&!e.ctrlKey&&!moving){e.preventDefault();showPro('select')}
});
const motionActions=proRow($('motionDialog'));
let rotating=false,recording;
const turnBtn=proButton(motionActions,'Вращение','Turntable',()=>{press(turnBtn,rotating=!rotating);if(rotating)playback(true)});
const capture=element('canvas');capture.width=scene.width;capture.height=scene.height;
function captureFrame(){
 const ctx=capture.getContext('2d'),world=$('worldMotion');
 ctx.clearRect(0,0,capture.width,capture.height);
 if(!world.hidden)ctx.drawImage(world,0,0,capture.width,capture.height);
 ctx.drawImage(scene,0,0);
}
proButton(motionActions,'Кадр PNG','Frame PNG',()=>{
 captureFrame();capture.toBlob(blob=>downloadFile(blob,'VoxelSeam-preview.png'));
});
const videoButton=proButton(motionActions,'WebM · 5 с','WebM · 5 s',()=>{
 if(recording)return;
 captureFrame();const stream=capture.captureStream(24),chunks=[];
 const rec=new MediaRecorder(stream,{mimeType:'video/webm'});
 recording=rec;videoButton.disabled=true;
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 rec.onstop=()=>{
  stream.getTracks().forEach(t=>t.stop());
  if(chunks.length)downloadFile(new Blob(chunks,{type:'video/webm'}),'VoxelSeam-preview.webm');
  recording=null;videoButton.disabled=false;
 };
 rec.start();playback(true);setTimeout(()=>{if(rec.state==='recording')rec.stop()},5000);
});
videoButton.hidden=!(capture.captureStream&&window.MediaRecorder?.isTypeSupported('video/webm'));
$('motionDialog').addEventListener('close',()=>{if(recording?.state==='recording')recording.stop()});
localized.push(()=>{
 turnBtn.textContent=bi('Вращение','Turntable');motionActions.children[1].textContent=bi('Кадр PNG','Frame PNG');
 videoButton.textContent=bi('WebM · 5 с','WebM · 5 s');
});
