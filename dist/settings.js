'use strict';
(()=>{
 const choices=[
  ['#ad93ff','Сирень'],['#80baff','Небо'],['#5edbc9','Мята'],['#b9df73','Лайм'],
  ['#ffcc6d','Мёд'],['#ff936b','Персик'],['#ff8cb4','Роза'],['#c2c9db','Графит']
 ];
 const key='skinlab.theme';
 let color='#ad93ff',tint=true;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(/^#[a-f0-9]{6}$/i.test(saved?.color)){color=saved.color;tint=saved.tint!==false}
 }catch{}
 function persist(){
  try{localStorage.setItem(key,JSON.stringify({color,tint}));localStorage.setItem('skinlab.lang',language)}
  catch{$('prefMsg').textContent=tr('Настройки действуют до закрытия вкладки.')}
 }
 for(const [hex,name] of choices){
  const button=element('button');
  button.title=name;button.setAttribute('aria-label',name);
  button.style.backgroundColor=hex;button.onclick=()=>change(hex);
  $('themes').append(button);
 }
 function apply(){
  $('accent').value=color;$('themeHex').value=color.toUpperCase();$('tintPanels').checked=tint;
  [...$('themes').children].forEach((el,i)=>press(el,choices[i][0]===color));
  const style=document.documentElement.style;
  const [r,g,b]=rgba(color),brightness=(.213*r+.715*g+.072*b)/255;
  // Lift low-luminance choices for legible button text while retaining the selected hue.
  const blend=(base,amount)=>'rgb('+rgba(base).slice(0,3).map((v,i)=>Math.round(v+(rgba(color)[i]-v)*amount)).join(',')+')';
  const white=clamp(.65/(1-brightness+.0001),0,1);
  const accent=brightness<.6?blend('#ffffff',.40/(1-brightness)):color;
  const vars={'--purple':accent,'--accent-text':blend('#ffffff',.57*white),'--active':blend('#201e2b',.26),'--accent-soft':blend('#201f29',.16),'--accent-hover':blend('#302d3b',.27),'--accent-border':blend('#ffffff',.86*white),'--accent-strong':blend('#ffffff',.70*white)};
  if(tint)Object.assign(vars,{'--bg':blend('#131318',.075),'--panel':blend('#19191f',.09),'--line':blend('#292930',.13),'--stage-core':blend('#252631',.20),'--stage-edge':blend('#191921',.085),'--field':blend('#22222b',.10),'--float':blend('#14141b',.09)});
  else Object.assign(vars,{'--bg':'#19191c','--panel':'#202023','--line':'#38383d','--stage-core':'#38383d','--stage-edge':'#242429','--field':'#2a2a2f','--float':'#1c1c20'});
  for(const name of ['--purple','--accent-text','--active','--accent-soft','--accent-hover','--accent-border','--accent-strong','--bg','--panel','--line','--stage-core','--stage-edge','--field','--float']){
   if(color===choices[0][0]&&tint||!vars[name])style.removeProperty(name);
   else style.setProperty(name,vars[name]);
  }
 }
 function change(hex){color=hex.toLowerCase();apply();persist()}
 $('accent').oninput=e=>change(e.target.value);
 $('themeHex').onchange=e=>{
  const hex=e.target.value.trim().replace(/^#/,'');
  if(/^[a-f0-9]{6}$/i.test(hex))change('#'+hex);else apply();
 };
 $('themeHex').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
 $('tintPanels').onchange=e=>{tint=e.target.checked;apply();persist()};
 action('themeReset',()=>{tint=true;change(choices[0][0])});
 $('language').onchange=e=>{
  language=e.target.value;persist();renderLanguage();
  tips();updateEffectRow();updateQuick();showLayers();palette();fitName();draw();
  vault.mark();if($('saved').querySelector('svg')){
   $('saved').innerHTML=icon('check')+tr('В галерее');
   $('saved').title=tr('Сохранено в этом браузере');
  }
  $('toast').style.opacity=0;
 };
 action('settingsBtn',()=>{closePanels();hideAngles();$('preferences').showModal()});
 apply();
})();
