'use strict';
// Match the source to the target first, then replace only selected face pixels.
function transferPixels(target,source,model,selected,which,keepHands){
 const next=target.slice();
 model.map.forEach(({face:f,j},index)=>{
  if(!selected.includes(f.part)||(which!=='both'&&f.layer!==Number(which)))return;
  if(keepHands&&(f.part===2||f.part===3)&&(f.side===5||(f.side<4&&j>=f.height-2)))return;
  next[index]=source[index];
 });
 return next;
}
const fitting=$('fitting'),preview=$('tryOn'),previewCtx=preview.getContext('2d');
const presets=[[1,2,3,4,5],[1,2,3],[4,5]],allParts=Array(6).fill(true);
let donor=null,proposed=null,loadingId=0,showBefore=false,turning,fitFrame=0;
const fitView={yaw:-.43,pitch:.16,zoom:1,dx:0,dy:0,flat:false};
const boxes=partNames.map((name,i)=>{
 const label=document.createElement('label'),input=document.createElement('input');
 input.type='checkbox';input.value=i;input.onchange=updateFit;
 label.append(input,name);$('fitParts').append(label);return input;
});
function preset(i){
 boxes.forEach((box,p)=>box.checked=presets[i].includes(p));
 updateFit();
}
[...$('fitPresets').children].forEach((b,i)=>b.onclick=()=>preset(i));
function fitDraw(){
 if(fitFrame)return;
 fitFrame=requestAnimationFrame(()=>{
  fitFrame=0;
  if(!fitting.open)return;
  const w=preview.clientWidth,h=preview.clientHeight;
  if(w<1||h<1)return;
  if(preview.width!==w||preview.height!==h){preview.width=w;preview.height=h}
  const camera={...fitView,previewScale:Math.min((h-24)/34,(w-14)/20)};
  const geometry=project(layout,w,h,camera,allParts);
  paintModel(previewCtx,geometry,displayPixels(composite(null,showBefore||!proposed?data:proposed)),camera,[true,true],allParts);
 });
}
new ResizeObserver(fitDraw).observe(preview);
function compare(before){
 showBefore=before;press($('original'),before);press($('result'),!before);fitDraw();
}
function updateFit(){
 const selected=boxes.flatMap((b,i)=>b.checked?[i]:[]);
 [...$('fitPresets').children].forEach((b,i)=>press(b,selected.join()===presets[i].join()));
 const arms=boxes[2].checked||boxes[3].checked;
 $('keepHands').disabled=!arms;
 const narrow=$('donorType').value==='slim';
 const resize=arms&&narrow!==slim;
 const donorPixels=donor&&resize?changeArms(donor,atlas(narrow),layout):donor;
 proposed=donor?transferPixels(data,donorPixels,layout,selected,$('suitLayer').value,$('keepHands').checked):null;
 if(proposed&&mask&&$('preserveMask').checked)for(const k of mask)proposed[k]=data[k];
 const changed=proposed?.some((pixel,i)=>pixel!==data[i]);
 $('applySuit').disabled=!changed;
 $('original').disabled=$('result').disabled=!donor;
 $('fitNote').textContent=!selected.length?tr('Выбери хотя бы одну часть.'):
  !donor?tr('Сейчас показан твой скин.'):!changed?tr('Выбранные части совпадают.'):
  (boxes[0].checked?tr('Голова тоже изменится. '):tr('Голова останется твоей. '))+
  (resize?tr('Рукава подогнаны под ')+(slim?'Slim.':tr('широкие руки.')):'');
 compare(false);
}
function setSuit(pixels,narrow,name){
 donor=pixels;
 $('suitName').textContent=name;
 $('donorType').value=narrow?'slim':'wide';
 $('fitModel').hidden=!pixels;
 $('demoSuit').hidden=!!pixels;
 $('fitWarning').hidden=true;
 $('pickSuit').lastChild.textContent=pixels?tr('Другой PNG'):tr('Выбрать второй скин');
 updateFit();
}
async function readSuit(file){
 if(!file)return;
 const request=++loadingId;
 $('applySuit').disabled=true;
 try{
  const {pixels,narrow}=await readSkin(file);
  if(request===loadingId&&fitting.open)setSuit(pixels,narrow,file.name);
 }catch{
  if(request!==loadingId||!fitting.open)return;
  setSuit(null,true,tr('Выбери другой файл'));
  $('fitWarning').hidden=false;
  $('fitWarning').textContent=tr('Нужен скин PNG 64 × 64 или 64 × 32 до 5 МБ.');
 }
}
action('transfer',()=>{
 closePanels();hideAngles();space=false;
 fitView.yaw=-.43;fitView.pitch=.16;turning=null;
 $('suitLayer').value='both';$('keepHands').checked=false;
 $('preserveMaskLabel').hidden=!mask;fitting.showModal();fitting.scrollTop=0;
 preset(0);setSuit(null,true,tr('Перетащи сюда PNG 64 × 64 или 64 × 32'));
 $('pickSuit').focus();
});
fitting.onclose=()=>{loadingId++;donor=proposed=null;turning=null};
action('fitCancel',()=>fitting.close());
action('fitClose',()=>fitting.close());
action('pickSuit',()=>$('suitFile').click());
$('suitFile').onchange=e=>{readSuit(e.target.files[0]);e.target.value=''};
action('demoSuit',()=>{loadingId++;setSuit(starter('mint',slim),slim,tr('Образец · Мятный худи'))});
for(const id of ['suitLayer','keepHands','donorType','preserveMask'])$(id).onchange=updateFit;
action('original',()=>compare(true));
action('result',()=>compare(false));
action('turnAround',()=>{fitView.yaw+=Math.PI;fitDraw()});
preview.onpointerdown=e=>{
 preview.setPointerCapture(e.pointerId);turning={x:e.clientX,y:e.clientY,id:e.pointerId};
};
preview.onpointermove=e=>{
 if(turning?.id!==e.pointerId)return;
 fitView.yaw+=(e.clientX-turning.x)*.02;
 fitView.pitch=clamp(fitView.pitch+(e.clientY-turning.y)*.015,-halfPi,halfPi);
 turning.x=e.clientX;turning.y=e.clientY;fitDraw();
};
preview.onlostpointercapture=()=>turning=null;
action('applySuit',()=>{
 if(!proposed||$('applySuit').disabled)return;
 if(!writable())return;begin();data=proposed;commit();fitting.close();
 reveal();layers=[true,true];showLayers();mode(false);
 message(tr(view.touch?'Готово · Отмена стрелкой вверху слева':'Готово! Отменить перенос — Ctrl + Z'));
});
