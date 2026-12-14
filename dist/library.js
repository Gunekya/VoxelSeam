'use strict';
// Each project is an independent, atomic IndexedDB entry. Palette indices keep versions small.
const projectsPrefix='skinlab.project.',lastProject='skinlab.current';
let book,libraryPage,selectSuit=false;
const temporaryBooks=new Map();
function uid(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)}
function newBook(){return {id:uid(),points:[],quick:null}}
function pack(s){
 const dict=[],seen=new Map();
 let indices='';
 for(const c of s.data){
  if(!seen.has(c)){seen.set(c,dict.length);dict.push(c)}
  indices+=String.fromCharCode(64+seen.get(c));
 }
 return {indices,dict,...packStack(s),shadowEffect:s.shadowEffect||null,slim:s.slim,name:s.name};
}
function unpack(s){
 if(![4096,16384].includes(s.indices?.length)||!Array.isArray(s.dict))throw Error('Invalid project');
 check(typeof s.slim==='boolean'&&typeof s.name==='string'&&s.name.length<=256&&typeof s.indices==='string'&&s.dict.length<=s.indices.length);
 if(s.shadowEffect){
  const fx=s.shadowEffect;
  check(['soft','classic','joints','anime'].includes(fx.style)&&Number.isFinite(fx.strength)&&fx.strength>=0&&fx.strength<=100&&typeof fx.area==='string'&&typeof fx.layer==='string');
 }
 const pixels=Array.from(s.indices,i=>s.dict[i.charCodeAt(0)-64]);
 if(!pixels.every(c=>c===null||validColor(c)))throw Error('Invalid pixels');
 return {...unpackStack(s),slim:s.slim,name:s.name,data:pixels,shadowEffect:s.shadowEffect||null};
}
function getBook(id){return JSON.parse(vault.getItem(projectsPrefix+id))}
function saveProject(){
 const next={...book,current:pack(snapshot()),exportName,custom};
 if(JSON.stringify(next.current)!==JSON.stringify(book.current)||!next.updated)next.updated=Date.now();
 try{
  const saved=getBook(book.id);
  if(saved&&saved.revision!==book.revision){
   next.id=uid();
   const ref=vault.getItem(refKey(book.id));if(ref)vault.setItem(refKey(next.id),ref);
   next.current.name=$('name').value+tr(' (копия)');$('name').value=next.current.name;fitName();
   message(tr('Проект изменён в другой вкладке. Создана копия.'));
  }
  if(saved&&saved.revision===next.revision&&JSON.stringify(saved)===JSON.stringify(next)){
   vault.setItem(lastProject,next.id);
   $('saved').innerHTML=icon('check')+tr('В галерее');vault.mark();updateQuick();return true;
  }
  next.revision=uid();
  vault.setItem(projectsPrefix+next.id,JSON.stringify(next));
  book=next;temporaryBooks.delete(next.id);vault.setItem(lastProject,book.id);
  $('saved').innerHTML=icon('check')+tr('В галерее');
  $('saved').title=tr('Сохранено в этом браузере');
  vault.mark();updateQuick();return true;
 }catch{
  next.revision=book.revision;book=next;
  temporaryBooks.set(book.id,next);
  $('saved').textContent=tr('Скачай PNG');
  $('saved').title=tr('Хранилище недоступно или заполнено');
  message(tr('Сохранено только до закрытия вкладки. Скачай PNG.'));
  updateQuick();return false;
 }
}
function initLibrary(){
 try{
  const active=getBook(vault.getItem(lastProject));
  if(active&&!active.deletedAt){
   const image=unpack(active.current);
   book=active;resetStack(image);shadowEffect=image.shadowEffect;data=image.data;slim=image.slim;$('name').value=image.name;
   custom=active.custom||[];exportName=active.exportName||'';
  }else{
   const prev=JSON.parse(vault.getItem(storageKey));
   if(prev?.data?.length===4096){
    const legacy=unpack(pack(prev));
    data=legacy.data;slim=legacy.slim;$('name').value=legacy.name;custom=prev.custom||[];exportName=prev.exportName||'';
   }
  }
 }catch{}
 book??=newBook();restoreReference();
 action('storageAlert',()=>openLibrary('gallery'));
 action('gallery',()=>openLibrary('gallery'));
 action('historyBtn',()=>openLibrary('history'));
 action('galleryTab',()=>openLibrary('gallery',selectSuit));
 action('historyTab',()=>openLibrary('history'));
 action('gallerySuit',()=>openLibrary('gallery',true));
 action('quickBack',()=>{if(book.quick)goBack(book.quick.id)});
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
}
function updateQuick(){
 const q=book.quick,b=$('quickBack');
 b.hidden=!q;
 if(q){b.innerHTML=icon('undo-2')+tr('Вернуть до отката · ')+q.left;b.title=tr('Быстрый возврат. Осталось правок: ')+q.left}
}
function countEdit(){
 if(book.quick&&--book.quick.left<=0)book.quick=null;
}
function makePoint(title){
 return {id:uid(),title,created:Date.now(),image:pack(snapshot())};
}
function goBack(id){
 const point=book.points.find(p=>p.id===id);
 if(!point)return;
 const image=unpack(point.image);
 const previous=makePoint(tr('До отката №')+(book.points.length+1));
 const oldQuick=book.quick;
 book.points.unshift(previous);book.quick={id:previous.id,left:3};
 if(!save()){
  book.points.shift();book.quick=oldQuick;updateQuick();$('libStatus').textContent=tr('Нет места для резервной версии. Скачай PNG.');return;
 }
 undo.push(snapshot());redo=[];before=null;
 $('library').close();restore(image);reveal();layers=[true,true];showLayers();
 message(tr('Предыдущая версия осталась в истории'));
}
function element(tag,cls,txt){
 const item=document.createElement(tag);if(cls)item.className=cls;if(txt)item.textContent=txt;return item;
}
function libButton(parent,text,label,fn,ico){
 const btn=element('button','',text);btn.type='button';btn.title=label;btn.setAttribute('aria-label',label);
 if(ico)btn.insertAdjacentHTML('afterbegin',icon(ico));
 btn.onclick=fn;parent.append(btn);return btn;
}
function selectProject(item,copy){
 const img=unpack(item.current);
 if(selectSuit){
  loadingId++;setSuit(displayPixels(composite(img),img.shadowEffect,atlas(img.slim,skinSize(img.indices||img.data))),img.slim,img.name);$('library').close();return;
 }
 save();
 $('library').close();
 custom=(item.custom||[]).slice();palette();
 if(copy){
  const source=item;item={...newBook(),patches:source.patches||[]};
  const ref=vault.getItem(refKey(source.id));if(ref)vault.setItem(refKey(item.id),ref);
 img.name=img.name.slice(0,74)+tr(' · копия')}
 book=item;restoreReference();resetStack(img);exportName=item.exportName||'';undo=[];redo=[];before=null;
 shadowEffect=img.shadowEffect;data=img.data;slim=img.slim;$('name').value=img.name;
 syncModel();reveal();layers=[true,true];chooseLayer(1);choose(0);mode(false);refresh();
}
const thumbObserver=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){
  thumbObserver.unobserve(target);
  try{target.paint()}catch{$('libStatus').textContent=tr('Не удалось прочитать один из проектов.')}
 }
});
function makeCard(record,history){
 const item=history?record.image:record.current;
 const img=item,active=!history&&record.id===book.id;
 const card=element('div','skinCard'+(active?' current':''));
 const preview=element('canvas');preview.width=156;preview.height=158;
 const cam={flat:false,grid:false,zoom:1,dx:0,dy:0,previewScale:4.35,pitch:.16,yaw:-.42};
 const full=Array(6).fill(true);
 const renderThumb=()=>paintModel(preview.getContext('2d'),project(atlas(img.slim,skinSize(img.indices||img.data)),156,158,cam,full),displayPixels(composite(unpack(img)),img.shadowEffect,atlas(img.slim,skinSize(img.indices||img.data))),cam,[true,true],full);
 preview.paint=renderThumb;thumbObserver.observe(preview);
 const trashed=!!record.deletedAt;
 const open=()=>trashed?toggleTrash(record,false):history?goBack(record.id):active&&!selectSuit?$('library').close():selectProject(record,false);
 const title=history?record.title:img.name;
 const face=libButton(card,'',title,open);face.className='skinThumb';face.append(preview);
 const label=element('strong','cardLabel',title);label.title=title;card.append(label);
 const time=new Date(history?record.created:record.updated).toLocaleString(language==='en'?'en-US':'ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 if(!history&&!trashed){
  const label=bi('В гардероб','Save as outfit');
  const star=libButton(card,record.outfit?'★':'☆',label,()=>{
   if(active){book.outfit=!book.outfit;save()}
   else{
    const latest=getBook(record.id);if(!latest)return;
    latest.outfit=!latest.outfit;latest.revision=uid();vault.setItem(projectsPrefix+latest.id,JSON.stringify(latest));
   }
   openLibrary(libraryPage,selectSuit);
  });star.className='outfitStar';press(star,!!record.outfit);
 }
 card.append(element('small','',time+' · '+(img.slim?'Slim':tr('Широкие'))));
 const controls=element('div','cardActions');card.append(controls);
 const verb=trashed?bi('Вернуть','Restore'):history?tr('Вернуться'):selectSuit?tr('Примерить'):active?tr('Текущий'):tr('Открыть');
 libButton(controls,verb,verb+' · '+title,open);
 if(!selectSuit&&!history&&!trashed)libButton(controls,'',tr('Создать копию'),()=>selectProject(record,true),'copy');
 if(!selectSuit&&!active)libButton(controls,'',tr('Удалить'),()=>{
  if(!history&&!trashed)return toggleTrash(record,true);
  if(!confirm((history?tr('Удалить контрольную точку'):tr('Удалить скин и всю его историю'))+' «'+title+'»?'))return;
  if(history){
   const old=book;
   book={...book,points:book.points.filter(p=>p.id!==record.id),quick:book.quick?.id===record.id?null:book.quick};
   if(!save()){book=old;temporaryBooks.set(book.id,book);updateQuick();return}
  }else{
   temporaryBooks.delete(record.id);
   try{vault.removeItem(projectsPrefix+record.id);vault.removeItem(refKey(record.id))}catch{}
  }
  openLibrary(libraryPage);
 },'trash-2');
 if(!selectSuit&&!active&&!trashed)proButton(card,'Сравнить','Compare',()=>compareWith(record)).className='compareSkin';
 $('cards').append(card);
}
function toggleTrash(record,trash){
 record.deletedAt=trash?Date.now():null;record.revision=uid();
 vault.setItem(projectsPrefix+record.id,JSON.stringify(record));openLibrary(libraryPage);
}
function openLibrary(page,suit=false){
 thumbObserver.disconnect();
 if(moving)return;
 closePanels();hideAngles();selectSuit=suit;libraryPage=page;
 const history=page==='history',bar=$('libraryBar');
 $('historyTab').hidden=suit;
 press($('galleryTab'),!history);press($('historyTab'),history);
 $('cards').replaceChildren();bar.replaceChildren();$('libStatus').textContent='';
 $('libraryIntro').textContent=history?tr('История · ')+$('name').value:suit?tr('Выбери скин, чтобы примерить его одежду'):tr('Скины в этом браузере');
 if(!$('library').open)$('library').showModal();
 if(history){
  const input=element('input');input.placeholder=tr('Название точки');input.maxLength=60;
  input.setAttribute('aria-label',tr('Название контрольной точки'));bar.append(input);
  const add=libButton(bar,tr('Создать точку'),tr('Создать контрольную точку'),()=>{
   const p=makePoint(input.value.trim()||tr('Контрольная точка ')+(book.points.length+1));
   book.points.unshift(p);
   if(!save()){book.points.shift();$('libStatus').textContent=tr('Не удалось сохранить точку. Проверь место в браузере.');return}
   openLibrary('history');$('libStatus').textContent=tr('Точка сохранена · ')+p.title;
  },'bookmark-plus');add.className='primary';
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)add.click()};
  $('libStatus').textContent=tr('Перед возвратом сохраним текущую версию. Быстрый возврат доступен до третьей правки, история остаётся.');
  for(const p of book.points)makeCard(p,true);
  if(!book.points.length)$('cards').append(element('p','noPoints',tr('Здесь появятся твои контрольные точки.')));
  input.focus();
 }else{
  const items=[];
  try{
   for(const key of vault.keys()){
    if(key?.startsWith(projectsPrefix))try{items.push(JSON.parse(vault.getItem(key)))}catch{}
   }
  }catch{}
  if(!suit){
   libButton(bar,tr('Новый скин'),tr('Создать скин'),()=>{$('library').close();$('new').click()},'file-plus-2').className='primary';
   libButton(bar,tr('По нику'),tr('Импорт по нику'),()=>{$('library').close();openLookup(false)},'user-round');
   libButton(bar,tr('Открыть PNG'),tr('Импорт PNG'),()=>{$('library').close();$('file').click()},'folder-open');
  }
  for(const entry of temporaryBooks.values()){
   const index=items.findIndex(b=>b.id===entry.id);
   if(index!==-1)items.splice(index,1);
   items.push(entry);
   $('libStatus').textContent=tr('Есть временные проекты. Скачай их до закрытия вкладки.');
  }
  if(!suit)projectActions(bar,page);
  if(page!=='trash'){
   const label=page==='outfits'?bi('Все скины','All skins'):bi('★ Гардероб','★ Outfits');
   libButton(bar,label,label,()=>openLibrary(page==='outfits'?'gallery':'outfits',suit));
   if(page==='outfits')$('libraryIntro').textContent=bi('Отмечай комплекты звёздочкой в галерее','Star outfits in Gallery to keep them here');
  }
  if(page==='trash')$('libraryIntro').textContent=bi('Корзина','Trash');
  for(const item of items.filter(b=>!!b.deletedAt===(page==='trash')&&(page!=='outfits'||b.outfit)).sort((a,b)=>b.updated-a.updated))try{makeCard(item,false)}catch{$('libStatus').textContent=tr('Не удалось прочитать один из проектов.')}
  if(!items.length)$('libStatus').textContent=tr('Галерея недоступна. Сохраняй скины через «Скачать PNG».');
 }
 $('library').scrollTop=0;
}
