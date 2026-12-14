'use strict';
// A user-paired, single-project bridge. Session secrets stay in this document's memory.
const mcpEditor=(()=>{
 const dialog=element('dialog','studio extraDialog');
 dialog.id='mcpDialog';dialog.setAttribute('aria-labelledby','mcpTitle');
 const badge=libButton($('stage'),'MCP','MCP',open);badge.id='mcpBadge';badge.hidden=true;
 document.body.append(dialog);
 let session=null,proposal=null,attempt=0,connecting=false,notice='';
 const intro=()=>bi('Подключение MCP','MCP connection');
 function status(){
  badge.hidden=!session;
  badge.textContent=proposal?'MCP · 1':'MCP';
  badge.title=proposal?bi('Посмотреть предложение MCP','Review MCP proposal'):bi('MCP подключён. Управление и отключение','MCP connected. Manage or disconnect');
  badge.setAttribute('aria-label',badge.title);
  badge.classList.toggle('hasOffer',!!proposal);
 }
 async function request(s,path,payload={}){
  const res=await fetch('http://127.0.0.1:'+s.port+'/'+path,{
   method:'POST',headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},
   body:JSON.stringify(payload),keepalive:path==='disconnect',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
   signal:AbortSignal.timeout(6000)
  });
  if(!res.ok)throw Error('Bridge unavailable');
  return res.json();
 }
 function end(reason,notify=true){
  const old=session;session=null;proposal=null;attempt++;connecting=false;notice=reason;status();
  if(old){
   clearTimeout(old.timer);clearTimeout(old.expiry);
   if(notify)request(old,'disconnect').catch(()=>{});
  }
  if(dialog.open)open();
  else if(reason)message(reason);
 }
 function checkProject(){
  if(session&&session.project!==book?.id)end(bi('Проект изменился. MCP отключён.','Project changed. MCP disconnected.'));
 }
 function preview(pixels){
  const output=element('canvas');output.width=448;output.height=336;
  const g=output.getContext('2d');g.fillStyle='#242432';g.fillRect(0,0,448,336);
  for(let i=0;i<2;i++){
   const cv=element('canvas');cv.width=224;cv.height=336;
   const cam={yaw:i?Math.PI-.3:-.3,pitch:.1,zoom:1,dx:0,dy:0,previewScale:9.2};
   paintModel(cv.getContext('2d'),project(layout,224,336,cam,allParts),pixels,cam,[true,true],allParts);
   g.drawImage(cv,i*224,0);
  }
  return output.toDataURL('image/png').split(',')[1];
 }
 function inspect(image){
  const pixels=displayPixels(),counts=new Map();
  layout.map.forEach((f,i)=>{
   const c=pixels[i];if(c)counts.set(c,(counts.get(c)||0)+1);
  });
  const {gaps,pairs}=inspectSkin(pixels,85);
  const summary={resolution:layout.resolution,model:slim?'Slim':'Classic',workLayers:sheets.length,
   activeLayerLocked:sheets[activeSheet].locked,activeLayerHidden:sheets[activeSheet].hidden,
   selectedPixels:mask?.size||0,basePixelsBelowFullOpacity:gaps.size,contrastPairsInSelectionOrSkin:pairs.length,
   contrastThreshold:85,topColors:[...counts].sort((a,b)=>b[1]-a[1]).slice(0,12),pendingReview:!!proposal};
  return {text:JSON.stringify(summary),image:image?preview(pixels):undefined};
 }
 function handle({name,args}){
  if(moving)return {error:true,text:'A stroke is in progress. Try again.'};
  if(name==='voxelseam_inspect')return inspect(args.image===true);
  if(proposal)return {error:true,text:'A proposal is awaiting review. Ask the user to open MCP in the editor.'};
  if(name==='voxelseam_propose_plugin'){
   if(typeof args.json!=='string')throw Error('format');
   const p=pluginAPI.parse(args.json);
   proposal={p,install:true};
  }else if(name==='voxelseam_propose_effect'){
   const p=pluginAPI.parse(JSON.stringify({format:'VoxelSeamPlugin',api:1,id:'mcp-preview',name:'MCP',version:'1.0.0',
    effect:{name:['Эффект MCP','MCP effect'],steps:args.steps}}));
   const areas=['all','outfit','head','torso','rightArm','leftArm','rightLeg','leftLeg'];
   const i=areas.indexOf(args.area??'all'),surface=['both','base','outer'].indexOf(args.surface??'both');
   if(i<0||surface<0)throw Error('area');
   proposal={p,area:i<2?areas[i]:String(i-2),surface:surface?String(surface-1):'both'};
  }else throw Error('tool');
  status();
  if(dialog.open)open();
  message(bi('Новое предложение. Нажми MCP для просмотра.','New proposal. Choose MCP to review.'));
  return {text:'Offered for review. Nothing has been installed or applied. Ask the user to choose MCP → Review in VoxelSeam.'};
 }
 async function poll(s){
  if(session!==s)return;
  checkProject();if(session!==s)return;
  try{
   const job=await request(s,'next');
   checkProject();if(session!==s)return;
   if(job.id){
    let result;
    try{result=handle(job)}catch{result={error:true,text:'Invalid proposal. Check the VoxelSeam API 1 format, steps and ranges.'}}
    await request(s,'reply',{id:job.id,...result});
   }
   if(session===s)s.timer=setTimeout(()=>poll(s),job.id?100:1250);
  }catch{
   if(session===s)end(bi('Связь с MCP потеряна. Запроси новый код.','MCP connection lost. Request a new code.'),false);
  }
 }
 function open(){
  if(moving||connecting)return;
  if(!dialog.open){closePanels();hideAngles();space=false}
  dialog.replaceChildren();
  const head=proRow(dialog);
  const title=element('h2','',intro());title.id='mcpTitle';head.append(title);
  libButton(head,'',bi('Закрыть','Close'),()=>dialog.close(),'x');
  const note=s=>dialog.append(element('p','note',s));
  if(notice)dialog.append(element('p','mcpNotice',notice));
  if(session){
   const minutes=Math.max(1,Math.ceil((session.expires-Date.now())/60000));
   note(bi('Осталось до '+minutes+' мин. Смена проекта отключит MCP.','Up to '+minutes+' min left. Switching projects disconnects MCP.'));
   if(proposal){
    const item=proposal;
    const label=item.install?bi('Плагин','Plugin'):bi('Цветовой эффект','Color effect');
    dialog.append(element('h3','',label));
    if(item.install)note((Array.isArray(item.p.name)?bi(...item.p.name):item.p.name)+' · '+item.p.id+' v'+item.p.version);
    else{
     const operations={hue:bi('Оттенок','Hue'),gradient:bi('Градиент','Gradient'),contrast:bi('Контраст','Contrast'),brightness:bi('Яркость','Brightness'),saturation:bi('Насыщенность','Saturation')};
     note(item.p.effect.steps.map(s=>operations[s.op]+' '+s.value+(s.op==='hue'?'°':'')).join(' · '));
    }
    const actions=proRow(dialog);
    proButton(actions,'Посмотреть','Review',()=>{
     checkProject();if(proposal!==item)return;
     proposal=null;dialog.close();status();
     if(item.install)plugins.review(item.p);else plugins.effect(item.p,item);
    }).className='primary';
    proButton(actions,'Отклонить','Decline',()=>{proposal=null;status();open()});
   }else note(bi('Предложения появятся здесь. Изменения требуют твоего подтверждения.','Proposals will appear here. Changes need your confirmation.'));
   proButton(dialog,'Отключить MCP','Disconnect MCP',()=>end(bi('MCP отключён','MCP disconnected'))).className='mcpStop';
  }else{
   note(bi('На этом компьютере попроси Codex или другой MCP-клиент вызвать voxelseam_connect. Вставь одноразовый код в течение 5 минут.','On this computer ask Codex or another MCP client to call voxelseam_connect. Paste the one-time code within 5 minutes.'));
   const input=proField(dialog,'Код подключения','Pairing code','text','');
   input.id='mcpCode';input.placeholder='VS-…';input.autocomplete='off';input.spellcheck=false;input.maxLength=60;
   const info=element('p','note',bi('Клиент сможет получить вид всего скина спереди и сзади, цвета и сводку по открытому проекту. Клиент может отправлять данные своему ИИ-сервису. Фото и галерея недоступны.','Your client can read full front and back skin previews, colors and a summary of this project. It may send this data to its AI provider. Photos and gallery stay private.'));
   dialog.append(info);
   const err=element('p','mcpNotice');err.setAttribute('role','alert');dialog.append(err);
   const connect=proButton(dialog,'Подключить','Connect',async()=>{
    const match=/^VS-(\d{4,5})-([a-f0-9]{32})$/.exec(input.value.trim());
    if(!match||+match[1]<1024||+match[1]>65535){err.textContent=bi('Вставь код целиком, начиная с VS-.','Paste the complete code starting with VS-.');return}
    const s={port:+match[1],token:match[2],project:book.id},job=++attempt;
    connecting=true;connect.disabled=true;err.textContent=bi('Подключение…','Connecting…');
    try{
     const answer=await request(s,'pair');
     if(!/^[a-f0-9]{32}$/.test(answer.session))throw Error();
     s.token=answer.session;
     if(!dialog.open||job!==attempt||s.project!==book.id){request(s,'disconnect').catch(()=>{});return}
     s.expires=Date.now()+1800000;
     session=s;notice='';input.value='';dialog.close();status();
     if(proDialog.open)proDialog.close();
     canvas.focus({preventScroll:true});
     s.expiry=setTimeout(()=>{if(session===s)end(bi('Сеанс MCP завершён','MCP session expired'))},1800000);
     message(bi('MCP подключён','MCP connected'));poll(s);
    }catch{err.textContent=bi('Не удалось подключиться. Проверь код и разрешение браузера на доступ к локальной сети.','Connection failed. Check your code and browser permission for local network access.')}
    finally{if(attempt===job)connecting=false;connect.disabled=false}
   });
   connect.className='primary';
   const guide=element('a','',bi('Настройка MCP','MCP setup'));guide.href='https://github.com/Gunekya/VoxelSeam-Minecraft-Skin-Editor/blob/main/docs/mcp.md';
   guide.target='_blank';guide.rel='noopener noreferrer';dialog.append(guide);
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();connect.click()}};
  }
  if(!dialog.open)dialog.showModal();
  (dialog.querySelector('input')||dialog.querySelector('button.primary')||head.querySelector('button')).focus();
 }
 dialog.onclose=()=>{if(!dialog.open){attempt++;connecting=false;dialog.replaceChildren()}};
 action('mcpSettings',()=>{$('preferences').close();open()});
 window.addEventListener('pagehide',()=>{if(session)end('',true)});
 return {open,checkProject};
})();
