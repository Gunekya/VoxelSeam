'use strict';
(()=>{
 const dialog=$('catalog'),detail=$('skinDetail'),query=$('query'),results=$('skinResults'),status=$('resultStatus');
 const aliases={худи:'hoodie',толстовка:'hoodie',кот:'cat',кошка:'cat',котик:'cat',котёнок:'kitten',аниме:'anime',маска:'mask',костюм:'suit',лиса:'fox',лис:'fox',зелёный:'green',зеленый:'green',голубой:'blue',синий:'blue',розовый:'pink',фиолетовый:'purple',чёрный:'black',черный:'black',белый:'white',красный:'red',мальчик:'boy',девочка:'girl',парень:'boy',девушка:'girl',робот:'robot',панда:'panda',цветы:'flowers',лягушка:'frog',зима:'winter',лето:'summer',ночь:'night',дракон:'dragon',рыцарь:'knight',ниндзя:'ninja',шапка:'hat',доспехи:'armor',волк:'wolf',маг:'wizard',пират:'pirate',акула:'shark',утка:'duck',собака:'dog',космос:'space',милый:'cute',новый:'new',год:'year'};
 const cam={zoom:1,dx:0,dy:0,previewScale:9.2};
 let request,after='',term='',selected,forSuit=false,localJob=0,first=true,lastLanguage;
 const known=new Set();
 const tag=()=>query.value.trim().toLowerCase().split(/\s+/).map(w=>Object.hasOwn(aliases,w)?aliases[w]:w).join(' ');
 function links(){
  const q=tag().replace(/\s+/g,'-');
  $('nameMC').href='https://namemc.com/minecraft-skins'+(q?'/tag/'+encodeURIComponent(q):'');
  [...$('searchTags').children].forEach(b=>press(b,b.dataset.tag===tag()));
  $('moreSkins').hidden=!!request||!after||tag()!==term;
 }
 query.oninput=links;
 function drawDetail(){
  const el=$('detailModel');
  paintModel(el.getContext('2d'),project(atlas(selected.narrow,skinSize(selected.pixels)),el.width,el.height,cam,allParts),selected.pixels,cam,[true,true],allParts);
 }
 function preview(item){
  selected=item;cam.yaw=-.4;cam.pitch=.15;
  $('detailTitle').textContent=item.name;
  $('detailType').textContent=tr(item.narrow?'Узкие руки (Slim)':'Широкие руки');
  $('detailOpen').hidden=forSuit;
  detail.showModal();drawDetail();
 }
 draggableView($('detailModel'),cam,drawDetail);
 action('detailTurn',()=>{cam.yaw+=Math.PI;drawDetail()});
 action('detailOpen',()=>{detail.close();dialog.close();loadSkin(selected.pixels,selected.narrow,selected.name)});
 action('detailSuit',()=>{
  detail.close();dialog.close();
  if(!forSuit)$('transfer').click();
  loadingId++;setSuit(selected.pixels,selected.narrow,selected.name);
 });
 function applyFilter(){
  const slimOnly=$('onlySlim').getAttribute('aria-pressed')==='true';
  let matches=0;
  for(const node of results.children){
   node.hidden=slimOnly&&!node.classList.contains('slim');
   if(!node.hidden)matches++;
  }
  $('filterEmpty').hidden=!!matches||!results.childElementCount||!!request;
 }
 action('onlySlim',()=>{
  press($('onlySlim'),$('onlySlim').getAttribute('aria-pressed')!=='true');
  applyFilter();
 });
 function card(item){
  const button=element('button','catalogCard'),thumb=element('canvas');
  thumb.width=130;thumb.height=160;
  renderThumb(thumb,item.pixels,item.narrow);
  // Some public entries contain a head or sleeve alone. Keep them after complete skins.
  const geometry=atlas(item.narrow,skinSize(item.pixels));
  const partial=partNames.some((_,part)=>!geometry.map.some((hit,i)=>hit.face.part===part&&item.pixels[i]));
  button.classList.toggle('partial',partial);button.classList.toggle('slim',item.narrow);
  button.hidden=!item.narrow&&$('onlySlim').getAttribute('aria-pressed')==='true';
  button.append(thumb,element('strong','',item.name),element('small','',partial?tr('Деталь'):item.narrow?'Slim':tr('Широкие руки')));
  button.title=item.name;button.onclick=()=>preview(item);results.append(button);
 }
 async function search(more=false){
  request?.abort();
  const controller=request=new AbortController(),signal=controller.signal;
  const timer=setTimeout(()=>controller.abort(),30000);
  const options={signal,credentials:'omit',referrerPolicy:'no-referrer'};
  if(!more){results.replaceChildren();known.clear();after='';term=tag()}
  links();applyFilter();
  status.textContent=tr('Ищем скины…');
  const params=new URLSearchParams({size:'12'});
  if(term)params.set('filter',term);
  if(after)params.set('after',after);
  try{
   const response=await fetch('https://api.mineskin.org/v2/skins?'+params,{...options,headers:{'MineSkin-User-Agent':'VoxelSeam/'+document.querySelector('meta[name=application-version]').content}});
   if(response.status===429){status.textContent=tr('Лимит MineSkin. Попробуй позже или открой NameMC.');return}
   if(!response.ok)throw Error();
   const page=await response.json();
   if(request!==controller)return;
   if(!Array.isArray(page.skins))throw Error();
   const cursor=page.pagination?.next?.after;
   const pending=page.skins.slice(0,12).filter(s=>/^[a-f0-9]{32,64}$/i.test(s.texture)&&!known.has(s.texture));
   let failures=0;
   async function loadNext(){
    while(pending.length&&!signal.aborted){
     const s=pending.shift();
     try{
      const res=await fetch('https://textures.minecraft.net/texture/'+s.texture,options);
      if(!res.ok)throw Error();
      const img=await readSkin(await res.blob());
      if(request!==controller||signal.aborted)return;
      if(known.has(s.texture))continue;
      known.add(s.texture);
      const name=(typeof s.name==='string'?s.name.trim().slice(0,48):'')||((term||'Skin')+' · '+s.texture.slice(0,6));
      card({...img,name});
     }catch{failures++}
    }
   }
   await Promise.all([loadNext(),loadNext(),loadNext(),loadNext()]);
   if(request!==controller)return;
   if(signal.aborted)throw Error();
   after=page.skins.length&&typeof cursor==='string'&&cursor!==after?cursor:'';
   status.textContent=failures?tr('Некоторые скины не загрузились. Повтори поиск или открой NameMC.'):results.childElementCount?'':tr('Ничего не найдено. Попробуй другой тег по-английски.');
  }catch{
   if(request===controller)status.textContent=tr('MineSkin недоступен. Проверь интернет или загрузи PNG.');
  }finally{
   clearTimeout(timer);
   if(request===controller){request=null;links();applyFilter()}
  }
 }
 function open(fromSuit){
  closePanels();hideAngles();forSuit=fromSuit;
  $('searchTags').replaceChildren();
  for(const label of ['Худи','Кот','Костюм','Маска','Робот','Лиса','Все']){
   const b=element('button','',tr(label)),key=aliases[label.toLowerCase()]||'';
   b.dataset.tag=key;
   b.onclick=()=>{query.value=key?tr(label).toLowerCase():'';search()};
   $('searchTags').append(b);
  }
  dialog.showModal();dialog.scrollTop=0;
  if(first){query.value=tr('Худи').toLowerCase();first=false}
  else if(language!==lastLanguage){
   const chip=[...$('searchTags').children].find(b=>b.dataset.tag===tag());
   if(chip&&chip.dataset.tag)query.value=chip.textContent.toLowerCase();
  }
  lastLanguage=language;
  if(!results.childElementCount||term!==tag())search();
  else{
   links();applyFilter();
   for(const node of results.children)node.lastChild.textContent=node.classList.contains('partial')?tr('Деталь'):node.classList.contains('slim')?'Slim':tr('Широкие руки');
  }
 }
 dialog.onclose=()=>{request?.abort();request=null;localJob++;status.textContent=''};
 action('browse',()=>open(false));action('searchSuit',()=>open(true));
 $('catalogForm').onsubmit=e=>{e.preventDefault();search()};
 action('moreSkins',()=>search(true));
 action('browseFile',()=>$('catalogInput').click());
 async function importPng(file){
  if(!file)return;
  const job=++localJob;
  try{
   const img=await readSkin(file);
   if(job===localJob&&dialog.open&&!detail.open)preview({...img,name:file.name.replace(/\.png$/i,'')});
  }catch{if(job===localJob)status.textContent=tr('Нужен скин PNG 64 × 64, 128 × 128 или 64 × 32 до 5 МБ.')}
 }
 $('catalogInput').onchange=e=>{importPng(e.target.files[0]);e.target.value=''};
 dialog.ondragover=e=>{e.preventDefault();e.stopPropagation()};
 dialog.ondrop=e=>{e.preventDefault();e.stopPropagation();importPng(e.dataTransfer.files[0])};
})();
