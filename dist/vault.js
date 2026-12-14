'use strict';
const bi=(ru,en)=>language==='en'?en:ru;
const vault=(()=>{
 const records=new Map(),dirty=new Map();
 let db,channel,pending=0,unsafe=false;
 const mark=()=>{
  const flag=unsafe||(dirty.size&&!pending)?'error':pending?'pending':'done';
  const label=flag==='error'?bi('Нет записи на диск. Скачай проект через галерею','Storage failed. Download the project from Gallery'):
   pending?bi('Сохранение…','Saving…'):bi('Сохранено','Saved');
  $('gallery').dataset.state=flag;
  $('gallery').title=tr('Галерея')+' · '+label;
  $('gallery').setAttribute('aria-label',$('gallery').title);
  $('saved').textContent=label;
  if(flag==='error')$('libStatus').textContent=label;
  $('storageAlert').hidden=flag!=='error';$('storageAlert').textContent=label;
 };
 function legacy(){
  const entries=[];
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(/^skinlab\.(project\.|patch\.|current$|draft\.v1$|ref\.)/.test(k))entries.push([k,localStorage.getItem(k)]);
  }
  return entries;
 }
 function load(){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
   tx.oncomplete=resolve;tx.onabort=reject;
   const cursor=store.openCursor();
   cursor.onsuccess=()=>{
    const row=cursor.result;
    if(row){records.set(row.key,row.value);row.continue();return}
    if(records.has('v1'))return;
    try{
     for(const [k,v] of legacy())if(!records.has(k)){store.put(v,k);records.set(k,v)}
     store.put('ok','v1');
    }catch{unsafe=true}
   };
  });
 }
 async function open(){
  try{
   db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('VoxelSeam',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('records');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=req.onblocked=reject;
   });
   await load();
   db.onversionchange=()=>{db.close();unsafe=true;mark()};
  }catch{
   db?.close();db=null;
   try{for(const [k,v] of legacy())records.set(k,v)}catch{}
   unsafe=true;
  }
  if(db&&typeof BroadcastChannel==='function'){
   channel=new BroadcastChannel('voxelseam-vault');
   channel.onmessage=({data:key})=>{
    if(typeof key!=='string'||dirty.has(key))return;
    const r=db.transaction('records').objectStore('records').get(key);
    r.onsuccess=()=>{if(!dirty.has(key))r.result==null?records.delete(key):records.set(key,r.result)};
   };
  }
  mark();
 }
 function write(k,v){
  const prev=records.get(k);
  if(prev===v&&!dirty.has(k))return;
  if(v===null)records.delete(k);else records.set(k,v);
  dirty.set(k,v);
  if(!db){mark();return}
  let tx;
  try{tx=db.transaction('records','readwrite')}catch{unsafe=true;mark();return}
  pending++;
  const store=tx.objectStore('records');
  const put=()=>v===null?store.delete(k):store.put(v,k);
  // Compare revisions inside the same transaction, including simultaneous tabs.
  if(k.startsWith('skinlab.project.')){
   const check=store.get(k);
   check.onsuccess=()=>{
    if(check.result!==prev){tx.abort();return}
    put();
   };
  }else put();
  tx.oncomplete=()=>{
   pending--;if(dirty.get(k)===v)dirty.delete(k);
   channel?.postMessage(k);mark();
  };
  tx.onabort=()=>{pending--;unsafe=true;mark()};
  mark();
 }
 window.addEventListener('beforeunload',e=>{if(dirty.size||pending){e.preventDefault();e.returnValue=true}});
 return {open,mark,keys:()=>Array.from(records.keys()),getItem:k=>records.get(k)??null,setItem:write,removeItem:k=>write(k,null)};
})();

function downloadFile(blob,name){
 const link=element('a'),url=URL.createObjectURL(blob);
 link.download=name;link.href=url;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const refKey=id=>'skinlab.ref.'+id;
const patchKey='skinlab.patch.';
function portable(all){
 save();
 const keys=vault.keys(),books=all?keys.filter(k=>k.startsWith(projectsPrefix)).map(k=>JSON.parse(vault.getItem(k))):[book];
 const ids=new Set(books.flatMap(b=>b.patches||[]));
 const patches=keys.filter(k=>k.startsWith(patchKey)&&(all||ids.has(k))).map(k=>[k,JSON.parse(vault.getItem(k))]);
 const projects=books.map(b=>({...b,reference:vault.getItem(refKey(b.id))}));
 const file=new Blob([JSON.stringify({format:'VoxelSeam',version:1,projects,patches})],{type:'application/json'});
 if(file.size>128*1024*1024){
  $('libStatus').textContent=bi('Больше 128 МБ. Скачай проекты отдельно.','Over 128 MB. Export individual projects.');return;
 }
 const stem=all?'VoxelSeam-library':$('name').value.replace(/[^\p{L}\d._ -]/gu,'_').slice(0,55);
 downloadFile(file,stem+'.voxelseam');
}
const validColor=c=>typeof c==='string'&&/^#[a-f\d]{6}([a-f\d]{2})?$/i.test(c);
function check(ok){if(!ok)throw Error('Invalid project')}
async function importProjects(file){
 if(!file)return;
 try{
  check(file.size<=128*1024*1024);
  const pkg=JSON.parse(await file.text());
  check(pkg.format==='VoxelSeam'&&pkg.version===1&&Array.isArray(pkg.projects)&&pkg.projects.length&&Array.isArray(pkg.patches));
  const map=new Map();
  for(const [k,p] of pkg.patches){
   check(typeof k==='string'&&k.startsWith(patchKey)&&typeof p.name==='string'&&Array.isArray(p.pixels)&&p.pixels.every(c=>c===null||validColor(c)));
   check(Number.isInteger(p.part)&&p.part>=0&&p.part<=5);
   if(p.whole)check(typeof p.slim==='boolean'&&p.pixels.length===atlas(p.slim,p.resolution).map.filter(h=>h?.face.part===p.part).length);
   else check([p.w,p.h].every(n=>Number.isInteger(n)&&n>=1&&n<=24)&&p.w*p.h===p.pixels.length&&[0,1].includes(p.layer)&&Number.isInteger(p.side)&&p.side>=0&&p.side<6);
   map.set(k,patchKey+uid());
  }
  for(const b of pkg.projects){
   check(Array.isArray(b.points)&&Array.isArray(b.custom)&&b.custom.every(validColor)&&typeof b.exportName==='string'&&Number.isFinite(b.updated));
   unpack(b.current);
   for(const p of b.points){check(typeof p.title==='string'&&typeof p.id==='string'&&Number.isFinite(p.created));unpack(p.image)}
   if(b.reference){
    check(typeof b.reference==='string'&&/^data:image\/png;base64,[\w+/=]+$/.test(b.reference));
    const blob=await (await fetch(b.reference)).blob();
    (await boundedBitmap(blob)).close();
   }
   b.id=uid();b.revision=uid();b.patches=(b.patches||[]).map(k=>map.get(k)).filter(Boolean);
   b.quick=null;
  }
  for(const [k,p] of pkg.patches)vault.setItem(map.get(k),JSON.stringify(p));
  for(const b of pkg.projects){
   if(b.reference)vault.setItem(refKey(b.id),b.reference);
   delete b.reference;vault.setItem(projectsPrefix+b.id,JSON.stringify(b));
  }
  if(pkg.projects.length===1&&!pkg.projects[0].deletedAt){selectSuit=false;selectProject(pkg.projects[0],false)}
  else openLibrary('gallery');
  message(bi('Импортировано копий · ','Imported copies · ')+pkg.projects.length);
 }catch{
  const msg=bi('Проверь формат .voxelseam, версию и размер до 128 МБ','Check .voxelseam format, version and size up to 128 MB');
  $('libStatus').textContent=msg;message(msg);
 }
}
function projectActions(bar,page){
 const trash=page==='trash';
 const btn=(ru,en,fn)=>libButton(bar,bi(ru,en),bi(ru,en),fn);
 btn('Скачать проект','Download project',()=>portable(false));
 btn('Скачать всю библиотеку','Back up library',()=>portable(true));
 btn('Открыть проект','Open project',()=>$('projectFile').click());
 btn(trash?'Галерея':'Корзина',trash?'Gallery':'Trash',()=>openLibrary(trash?'gallery':'trash'));
}
$('projectFile').onchange=e=>{importProjects(e.target.files[0]);e.target.value=''};
