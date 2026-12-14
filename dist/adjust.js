'use strict';
const sample=$('sample'),sampleCam={yaw:-.38,pitch:.14,zoom:1,dx:0,dy:0,previewScale:10};
let adjusted,shadowMode=false,compareOriginal=false,sampleGeom,sourceColors=[];
partNames.forEach((name,i)=>$('area').add(new Option(name,String(i))));
function hsl(c){
 const [r,g,b]=rgba(c).map(n=>n/255),hi=Math.max(r,g,b),lo=Math.min(r,g,b),delta=hi-lo,l=(hi+lo)/2;
 if(!delta)return [0,0,l];
 const h=(hi===r?(g-b)/delta:hi===g?(b-r)/delta+2:(r-g)/delta+4);
 return [(h+6)%6,delta/(1-Math.abs(2*l-1)),l];
}
function fromHsl(h,s,l){
 l=clamp(l,0,1);s=clamp(s,0,1);
 return '#'+[0,8,4].map(n=>{
  const k=(n+2*h+12)%12;
  const v=l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1));
  return Math.round(v*255).toString(16).padStart(2,'0');
 }).join('');
}
function tintGroup(c,src,dst,tolerance,keep){
 const current=c.slice(0,7);
 if(current===src)return dst+c.slice(7);
 if(!tolerance)return c;
 const [h,s,l]=hsl(c),[h0,s0,l0]=hsl(src);
 const dh=(h-h0+9)%6-3;
 const distance=Math.hypot(dh*Math.min(s,s0)*.95,(s-s0)*.59,(l-l0)*.75);
 if(distance>tolerance/100)return c;
 if(!keep)return dst+c.slice(7);
 const [ht,st,lt]=hsl(dst);
 return fromHsl(ht+(s0>.1?dh:0),st+(s-s0)*.5,lt+l-l0)+c.slice(7);
}
const styles={
 soft:'Плавные переходы света и лёгкие тени под головой и рукавами.',
 classic:'Ступенчатые оттенки по краям и на сгибах одежды.',
 joints:'Затемняются только места соединения частей тела. Середина граней остаётся прежней.',
 anime:'Тёмный контур, чёткие полосы теней и яркие блики на сгибах.'
};
let shadeStyle='soft';
function selectShade(style){
 shadeStyle=style;
 document.querySelectorAll('[data-shade]').forEach(btn=>press(btn,btn.dataset.shade===style));
 $('presetExplanation').textContent=tr(styles[style]);

 if(shadowMode)adjustPreview();
}
document.querySelectorAll('[data-shade]').forEach(btn=>btn.onclick=()=>selectShade(btn.dataset.shade));
selectShade('soft');
function jointMask({i,j,face:{width:w,height:h,side:s,part:p}}){
 // Atlas coordinates are local to each face, including three-pixel sleeves.
 const front=s===0||s===2,inner=(p===2||p===4)?3:1;
 if(s===4)return p===1||p>=4?.74:0;
 if(s===5)return p===0&&i>=2&&i<w-2&&j>=2&&j<h-2?.6:p===1?.7:0;
 if(p===0)return 0;
 if(p===1){
  if(j===0)return 1;
  if(!front)return .8;
  if(i===0||i===w-1)return .65;
  if(j===h-1)return .47;
  return 0;
 }
 if(p>=4&&j===0)return .9;
 if(s===inner)return .78;
 if(front){
  const innerEdge=((s===0)===(inner===3))?w-1:0;
  if(i===innerEdge)return p>=4?.52:.4;
 }
 return 0;
}
function shaded(c,hit,{style,guard,strength}){
 let amount=strength/100;
 if(!amount)return c;
 const [r,g,b]=rgba(c);
 const brightness=(.2126*r+.7152*g+.0722*b)/255;
 if(guard){
  if(brightness<=.15)return c;
  const t=clamp((brightness-.15)/.17,0,1);
  amount*=t*t*(3-2*t);
 }
 const {i,j,face:{side,width:w,height:h,part}}=hit;
 const seam=jointMask(hit),edge=Math.min(i,j,w-1-i,h-1-j);
 const rim=edge===0,band=side<4&&part!==0&&j===h-3;
 // Symmetric masks in the local pixel coordinates of each face.
 let value;
 if(style==='joints')value=-seam*.53;
 else if(style==='soft'){
  value=.04-.12/(1+edge)-.22*seam-(part===1&&side<4&&j===1?.06:0);
 }else if(style==='classic'){
  value=(rim?-.17:band?-.12:edge===1?.065:0)-.26*seam;
 }else{
  value=seam>.6?-.52:rim?-.32:band?-.26:edge===1?.21:.02;
 }
 if(!value)return c;
 const [hue,s,l]=hsl(c),delta=clamp(amount*value,-.72,.7);
 return fromHsl(hue,s*(1-delta*.22),l+delta*(delta>0?1-l:l))+c.slice(7);
}
function inArea(f,area,which){
 if(which!=='both'&&+which!==f.layer)return false;
 return area==='all'||area==='suit'&&f.part>0||area==='upper'&&f.part>=1&&f.part<=3||
  area==='arms'&&(f.part===2||f.part===3)||area==='legs'&&f.part>=4||f.part===+area;
}
function displayPixels(pixels=composite(),fx=shadowEffect,model=layout){
 if(!fx?.enabled)return pixels;
 const result=pixels.slice();
 model.map.forEach((hit,i)=>{
  if(pixels[i]&&inArea(hit.face,fx.area,fx.layer))result[i]=shaded(pixels[i],hit,fx);
 });
 return result;
}
function effectOptions(){
 return {enabled:true,style:shadeStyle,strength:+$('intensity').value,guard:$('guardDark').checked,area:$('area').value,layer:$('adjustLayer').value};
}
function updateEffectRow(){
 $('effectRow').hidden=!shadowEffect;
 if(!shadowEffect)return;
 $('editEffect').querySelector('span').textContent=tr('Тени · ')+shadowEffect.strength+'%';
 $('toggleEffect').innerHTML=icon(shadowEffect.enabled?'eye':'eye-off');
 $('toggleEffect').title=shadowEffect.enabled?tr('Скрыть тени'):tr('Показать тени');
 $('toggleEffect').setAttribute('aria-label',$('toggleEffect').title);
}
action('toggleEffect',()=>{begin();shadowEffect={...shadowEffect,enabled:!shadowEffect.enabled};commit()});
action('editEffect',()=>showAdjust(true));
action('removeEffect',()=>{begin();shadowEffect=null;commit();$('adjust').close()});
function sampleDraw(){
 sampleGeom=project(layout,sample.width,sample.height,sampleCam,allParts);
 paintModel(sample.getContext('2d'),sampleGeom,compareOriginal?(shadowMode?composite():displayPixels()):(shadowMode?adjusted:displayPixels(composite(null,adjusted))),sampleCam,[true,true],allParts);
}
function adjustPreview(){
 const selected=$('area').value,which=$('adjustLayer').value;
 const a=$('fromColor').value,b=$('toColor').value,percent=+$('tolerance').value,keep=$('preserve').checked;
 const effect=effectOptions(),intensity=effect.strength;
 $('tolLabel').value=percent?percent+'%':tr('Точно');$('intLabel').value=intensity+'%';
 const source=shadowMode?composite():data;adjusted=source.slice();let count=0;
 layout.map.forEach((hit,i)=>{
  const {face:f}=hit,c=source[i];
  if(!c||!shadowMode&&mask&&!mask.has(i)||!inArea(f,selected,which))return;
  adjusted[i]=shadowMode?shaded(c,hit,effect):tintGroup(c,a,b,percent,keep);
  if(adjusted[i]!==c)count++;
 });
 $('applyAdjust').disabled=!count&&!shadowMode;
 $('changeCount').textContent=count?tr('Изменится пикселей: ')+count:tr('Нет изменений');
 [...$('skinColors').children].forEach((el,i)=>press(el,sourceColors[i]===a));
 compareOriginal=false;press($('showBase'),false);$('showBase').textContent=tr('Показать до');sampleDraw();
}
function adjustTab(shade){
 if(shadowMode!==shade){$('area').value=shade&&shadowEffect?shadowEffect.area:'all';$('adjustLayer').value=shade&&shadowEffect?shadowEffect.layer:'both'}
 $('removeEffect').hidden=!shade||!shadowEffect;
 shadowMode=shade;press($('replaceTab'),!shade);press($('shadowTab'),shade);
 $('paintSettings').hidden=shade;$('shadeSettings').hidden=!shade;adjustPreview();
}
function showAdjust(shade){
 closePanels();hideAngles();const freq=new Map();
 layout.map.forEach((hit,i)=>{const c=data[i]?.slice(0,7);if(c)freq.set(c,(freq.get(c)||0)+1)});
 sourceColors=[...freq].sort((a,b)=>b[1]-a[1]).slice(0,14).map(([c])=>c);
 $('skinColors').replaceChildren();
 for(const c of sourceColors){
  const btn=element('button');btn.style.background=c;btn.title=c;btn.setAttribute('aria-label',c);
  btn.onclick=()=>{$('fromColor').value=c;adjustPreview()};$('skinColors').append(btn);
 }
 $('fromColor').value=sourceColors.find(c=>hsl(c)[1]>.5&&c!==color)||sourceColors[0]||'#ffffff';
 $('toColor').value=color.slice(0,7);$('area').value='all';$('adjustLayer').value='both';
 shadowMode=false;
 $('intensity').value=shadowEffect?.strength??65;
 $('guardDark').checked=shadowEffect?.guard??true;
 selectShade(shadowEffect?.style||'soft');
 sampleCam.yaw=-.38;sampleCam.pitch=.14;
 $('adjust').showModal();adjustTab(shade);
}
action('recolor',()=>showAdjust(false));action('shade',()=>showAdjust(true));
action('shadowTab',()=>adjustTab(true));action('replaceTab',()=>adjustTab(false));
action('turnSample',()=>{sampleCam.yaw+=Math.PI;sampleDraw()});
action('showBase',()=>{
 compareOriginal=!compareOriginal;press($('showBase'),compareOriginal);
 $('showBase').textContent=compareOriginal?tr('Показать после'):tr('Показать до');sampleDraw();
});
$('adjust').oninput=adjustPreview;
draggableView(sample,sampleCam,sampleDraw);
let sampleDown;
sample.addEventListener('pointerdown',e=>sampleDown=[e.clientX,e.clientY]);
sample.onpointerup=e=>{
 if(shadowMode||!sampleDown||Math.hypot(e.clientX-sampleDown[0],e.clientY-sampleDown[1])>4)return;
 const rect=sample.getBoundingClientRect();
 const k=Math.floor((e.clientY-rect.top)*sample.height/rect.height)*sample.width+Math.floor((e.clientX-rect.left)*sample.width/rect.width);
 const [base,outer]=sampleGeom.planes.map(p=>p.uv[k]);
 const c=data[outer]||data[base];
 if(c){$('fromColor').value=c.slice(0,7);adjustPreview()}
};
action('applyAdjust',()=>{
 if(!adjusted)return;
 if(!shadowMode&&!writable())return;begin();if(shadowMode)shadowEffect=effectOptions();else data=adjusted;commit();$('adjust').close();message(tr(view.touch?'Готово · Отмена стрелкой вверху слева':'Готово · Ctrl + Z для отмены'));
});
