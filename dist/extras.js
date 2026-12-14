'use strict';
// Only a nickname and a public profile ID leave the browser. Always confirm the result.
const lookup=$('lookup');
let suitLookup=false,foundPlayer=null,searchController;
function clearPlayer(){
 searchController?.abort();searchController=null;foundPlayer=null;
 $('nickMsg').textContent='';$('nickFound').hidden=true;$('searchNick').disabled=false;
}
function openLookup(suit){
 closePanels();clearPlayer();suitLookup=suit;
 $('lookupTitle').textContent=suit?tr('Примерить по нику'):tr('Открыть скин');
 $('takeNick').textContent=suit?tr('Примерить'):tr('Открыть в редакторе');
 $('openPng').hidden=false;
 $('openProject').hidden=suit;lookup.showModal();(suit?$('nick'):$('openPng')).focus();
}
action('nickSuit',()=>openLookup(true));
action('openPng',()=>{lookup.close();$(suitLookup?'suitFile':'file').click()});
lookup.onclose=clearPlayer;
$('nick').oninput=clearPlayer;
function renderThumb(el,pixels,narrow,yaw=-.3){
 const cam={flat:false,grid:false,zoom:1,dx:0,dy:0,previewScale:Math.min((el.height-9)/34,(el.width-6)/20),pitch:.12,yaw};
 paintModel(el.getContext('2d'),project(atlas(narrow,skinSize(pixels)),el.width,el.height,cam,allParts),pixels,cam,[true,true],allParts);
}
$('lookupForm').onsubmit=async e=>{
 e.preventDefault();clearPlayer();
 const nickname=$('nick').value.trim(),status=$('nickMsg');
 if(!/^[a-zA-Z0-9_]{1,16}$/.test(nickname)){
  status.textContent=tr('Используй латинские буквы, цифры и знак _.');return;
 }
 const current=searchController=new AbortController();
 const timeout=setTimeout(()=>current.abort(),15000);
 const options={signal:current.signal,credentials:'omit',referrerPolicy:'no-referrer'};
 $('searchNick').disabled=true;status.textContent=tr('Проверяем ник…');
 try{
  const response=await fetch('https://api.minetools.eu/uuid/'+nickname,options);
  if(!response.ok)throw Error();
  const person=await response.json();
  if(current!==searchController)return;
  if(person.status==='ERR'&&!person.id){status.textContent=tr('Игрок не найден. Проверь ник или выбери PNG.');return}
  if(!/^[a-f0-9]{32}$/i.test(person.id)||person.name?.toLowerCase()!==nickname.toLowerCase())throw Error();
  status.textContent=tr('Загружаем публичный скин…');
  const skin=await fetch('https://mc-heads.net/skin/'+person.id,options);
  if(!skin.ok||skin.headers.get('x-account-valid')==='false')throw Error();
  const {pixels,narrow}=await readSkin(await skin.blob());
  if(current!==searchController)return;
  foundPlayer={pixels,narrow,name:person.name};
  renderThumb($('nickFront'),pixels,narrow);renderThumb($('nickBack'),pixels,narrow,Math.PI-.3);
  $('nickLabel').textContent=person.name+' · '+(narrow?'Slim':tr('Широкие руки'));
  status.textContent='';$('nickFound').hidden=false;
 }catch{
  if(searchController===current)status.textContent=tr('Не удалось получить скин. Проверь интернет, повтори поиск позже или открой PNG.');
 }finally{
  clearTimeout(timeout);
  if(searchController===current)$('searchNick').disabled=false;
 }
};
action('takeNick',()=>{
 if(!foundPlayer)return;
 const {pixels,narrow,name}=foundPlayer;lookup.close();
 if(suitLookup){loadingId++;setSuit(pixels,narrow,name)}
 else loadSkin(pixels,narrow,name);
});

// Cluster downsampled opaque colours and select the nearest actual colour in each group.
const luminance=rgb=>.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
const hexColor=v=>'#'+v.slice(0,3).map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
const distRGB=(a,b)=>.3*(a[0]-b[0])**2+.55*(a[1]-b[1])**2+.15*(a[2]-b[2])**2;
function photoPalette(list,n){
 if(!list.length)return [];
 const centers=[list[0]],distance=list.map(()=>Infinity);
 while(centers.length<n){
  let top=-1,score=0;
  list.forEach((v,i)=>{
   distance[i]=Math.min(distance[i],distRGB(v,centers.at(-1)));
   const weight=distance[i]*Math.sqrt(v[3]);
   if(weight>score){top=i;score=weight}
  });
  if(top<0)break;
  centers.push(list[top]);
 }
 const clusters=list.map(()=>0);
 for(let pass=0;pass<8;pass++){
  const sums=centers.map(()=>[0,0,0,0]);
  list.forEach((v,i)=>{
   let best=Infinity;
   centers.forEach((m,k)=>{const d=distRGB(m,v);if(d<best){best=d;clusters[i]=k}});
   const sum=sums[clusters[i]];
   for(let j=0;j<3;j++)sum[j]+=v[j]*v[3];
   sum[3]+=v[3];
  });
  sums.forEach(([r,g,b,count],k)=>{if(count)centers[k]=[r/count,g/count,b/count]});
 }
 const closest=centers.map(()=>Infinity),picked=centers.slice();
 list.forEach((v,i)=>{const k=clusters[i],d=distRGB(centers[k],v);if(d<closest[k]){closest[k]=d;picked[k]=v}});
 return [...new Set(picked.sort((a,b)=>luminance(a)-luminance(b)).map(hexColor))];
}
let samples=[],extracted=[],photoForNew=false,imageJob=0;
function chips(colors){
 const strip=element('span','strip');
 for(const hex of colors){const chip=element('i');chip.style.background=hex;chip.title=hex;strip.append(chip)}
 return strip;
}
function readSamples(image){
 const cv=$('photoSample'),g=cv.getContext('2d',{willReadFrequently:true});
 const factor=Math.min(cv.width/image.width,cv.height/image.height);
 const w=Math.max(1,Math.round(image.width*factor)),h=Math.max(1,Math.round(image.height*factor));
 g.clearRect(0,0,cv.width,cv.height);g.imageSmoothingEnabled=factor<1;
 g.drawImage(image,Math.floor((cv.width-w)/2),Math.floor((cv.height-h)/2),w,h);
 const pixels=g.getImageData(0,0,cv.width,cv.height).data;
 const hist=new Map();
 for(let i=0;i<pixels.length;i+=4){
  if(pixels[i+3]<100)continue;
  const r=pixels[i],b=pixels[i+2],green=pixels[i+1];
  const key=(r>>3)*1024+(green>>3)*32+(b>>3);
  if(!hist.has(key))hist.set(key,[r,green,b,0]);
  hist.get(key)[3]++;
 }
 samples=[...hist.values()].sort((a,b)=>b[3]-a[3]);
 cv.hidden=false;$('dropInfo').hidden=true;updateExtracted();
}
function updateExtracted(){
 const n=+$('numColors').value;
 extracted=photoPalette(samples,n);
 $('howMany').value=n;
 $('foundColors').replaceChildren(chips(extracted));$('takePalette').disabled=!extracted.length;
 $('photoMsg').textContent=$('photoSample').hidden?'':(!samples.length?tr('На изображении нет видимых цветов.'):extracted.length<n?tr('Различимых цветов меньше, чем выбрано.'):'');
}
async function fromPhoto(file){
 if(!file)return;
 const job=++imageJob;
 samples=[];$('photoSample').hidden=true;$('dropInfo').hidden=false;updateExtracted();
 $('photoMsg').textContent=tr('Загружаем изображение…');
 try{
  const bitmap=await boundedBitmap(file);
  if(job===imageJob)readSamples(bitmap);bitmap.close();
 }catch{if(job===imageJob)$('photoMsg').textContent=tr('Не удалось прочитать изображение. Выбери PNG, JPEG или WebP.')}
}
const photoWindow=$('colorsDialog');
function openExtractor(forNew,reference=false){
 photoForNew=forNew;samples=[];$('photoSample').hidden=true;$('dropInfo').hidden=false;
 $('takePalette').textContent=forNew?tr('Выбрать палитру'):tr('Добавить в палитру');
 $('useRef').hidden=!refImage;updateExtracted();photoWindow.showModal();
 if(reference&&refImage)readSamples(refImage);
}
photoWindow.onclose=()=>imageJob++;
photoWindow.ondragover=e=>{e.preventDefault();e.stopPropagation()};
photoWindow.ondrop=e=>{e.preventDefault();e.stopPropagation();fromPhoto(e.dataTransfer.files[0])};
photoWindow.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();fromPhoto(e.clipboardData.files[0])}};
$('numColors').oninput=updateExtracted;
action('useRef',()=>{imageJob++;readSamples(refImage)});
action('loadColors',()=>$('colorsFile').click());
$('colorsFile').onchange=e=>{fromPhoto(e.target.files[0]);e.target.value=''};
action('extractRef',()=>openExtractor(false,true));
action('extractBtn',()=>openExtractor(false,!!refImage));
action('newPhoto',()=>openExtractor(true,!!refImage));
function addSwatches(colors){return [...new Set([...colors,...custom])]}
action('takePalette',()=>{
 if(!extracted.length)return;
 photoWindow.close();
 if(photoForNew){fromPicture=extracted.slice();chosenPalette='Из фото';newPreview()}
 else{custom=addSwatches(extracted);palette();save();$('right').scrollTop=0;message(tr('Цвета добавлены в начало палитры'))}
});

const templateTypes=[['purple','Фиолетовый'],['mint','Мятный'],['orange','Оранжевый'],['blank','Чистая основа']];
const suggested={
 'Сумерки':['#241e42','#473179','#71439f','#ac6ddb','#fa91be','#ffd5cf'],
 'Океан':['#132342','#154c77','#18749c','#16a6b0','#77d8cc','#e2f9d1'],
 'Вишня':['#3d172e','#77203d','#ad3452','#e5586c','#ff9290','#ffe3bd']
};
let chosenTemplate='purple',chosenPalette='',fromPicture=[];
function baseRamp(){return (templateRamps[chosenTemplate]||templateRamps.purple).map(c=>'#'+c)}
function chosenRamp(){return chosenPalette==='Из фото'?fromPicture:suggested[chosenPalette]}
function previewTemplate(){
 const base=starter(chosenTemplate,$("newModel").value==="slim"),ramp=chosenRamp();
 if(!ramp||chosenTemplate==='blank')return base;
 return base.map(c=>{
  const rank=c?templateRamps[chosenTemplate].indexOf(c.slice(1)):-1;
  return rank<0?c:ramp[Math.round(rank*(ramp.length-1)/5)];
 });
}
function newPreview(){
 [...$('templates').children].forEach((el,i)=>{
  const kind=templateTypes[i][0];
  press(el,kind===chosenTemplate);
  el.lastChild.textContent=kind===chosenTemplate&&kind!=="blank"&&chosenPalette?tr(chosenPalette):tr(templateTypes[i][1]);
  renderThumb(el.firstChild,kind===chosenTemplate?previewTemplate():starter(kind,$('newModel').value==='slim'),$('newModel').value==='slim');
 });
 const group=$('startPalettes');group.replaceChildren();
 const options={'':baseRamp(),...suggested};
 if(fromPicture.length)options['Из фото']=fromPicture;
 for(const [name,ramp] of Object.entries(options)){
  const b=element('button','palettePreset',tr(name)||tr('Исходная'));
  b.setAttribute('aria-label',b.textContent);b.append(chips(ramp));press(b,chosenPalette===name);
  b.onclick=()=>{
   chosenPalette=name;newPreview();
   group.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };group.append(b);
 }
}
function createSkinDialog(){
 closePanels();$('newSize').value='64';$('newModel').value='slim';updateArmSizes();chosenTemplate='purple';chosenPalette='';fromPicture=[];
 const group=$('templates');group.replaceChildren();
 for(const [kind,title] of templateTypes){
  const button=element('button','templateOption',tr(title)),thumbnail=element('canvas');
  thumbnail.width=96;thumbnail.height=132;button.prepend(thumbnail);
  button.onclick=()=>{if(kind!=='blank'&&chosenTemplate!=='blank')chosenPalette='';chosenTemplate=kind;newPreview()};group.append(button);
 }
 $('newSkin').showModal();newPreview();
}
action('makeSkin',()=>{
 const name=templateTypes.find(([k])=>k===chosenTemplate)[1];
 $('newSkin').close();
 loadSkin(resizeSkin(previewTemplate(),+$('newSize').value),$('newModel').value==='slim',chosenTemplate==='blank'?tr(name):tr(chosenPalette||name)+tr(' · худи'),addSwatches(chosenRamp()||baseRamp()));
});
