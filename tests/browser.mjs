import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium,firefox,webkit} from 'playwright';
const server=createServer(async(req,res)=>{
 const path=req.url.split('?')[0].slice(1)||'index.html';
 if(!/^[\w.-]+$/.test(path)){res.writeHead(404).end();return}
 try{
  const file=await readFile(new URL('../dist/'+path,import.meta.url));
  const types={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',svg:'image/svg+xml',webp:'image/webp',woff2:'font/woff2'};
  res.setHeader('Content-Type',types[path.split('.').pop()]||'application/octet-stream');res.end(file);
 }catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const engine=process.env.BROWSER||'chromium';
const browser=await ({chromium,firefox,webkit})[engine].launch({executablePath:process.env.BROWSER_PATH||undefined});
const errors=[];
async function open(width=1366,height=850,init=null,path=url){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<920});
 p.setDefaultTimeout(15000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{try{localStorage.setItem('skinlab.lang','en')}catch{}});
 if(init)await p.addInitScript(init);
 await p.goto(path);await p.waitForFunction(()=>!document.body.inert&&!!cache&&!!book);
 return p;
}
async function point(p,part,x,y,side=0){
 return p.evaluate(([part,x,y,side])=>{
  if(!cache)render();
  const idx=layout.face(part,layer,side).at(x,y);
  const [u,v]=cache.centers.get(idx);
  if(pixel(u,v)!==idx)throw Error('Invisible test pixel');
  const box=canvas.getBoundingClientRect();
  return [box.x+u*box.width/canvas.width,box.y+v*box.height/canvas.height];
 },[part,x,y,side]);
}
async function stored(p){await p.waitForFunction(()=>$('gallery').dataset.state==='done')}
async function download(p,fn){
 const [file]=await Promise.all([p.waitForEvent('download'),fn()]);
 return readFile(await file.path());
}
try{
 for(const [w,h] of [[1366,768],[390,844],[320,568],[800,360]]){
  const page=await open(w,h);
  if(await page.isVisible('#settingsBtn'))await page.click('#settingsBtn');
  else{
   await page.click('#moreActions');
   await page.locator('#moreDialog').getByRole('button',{name:'Settings',exact:true}).click();
  }
  // Check before clicking. Playwright would scroll a clipped button into view.
  const fits=await page.locator('#preferences').evaluate(d=>{
   const box=d.getBoundingClientRect();
   return d.scrollWidth<=d.clientWidth+1&&['pluginSettings','mcpSettings'].every(id=>{
    const button=document.getElementById(id),b=button.getBoundingClientRect();
    return b.left>=box.left&&b.right<=box.right&&b.top>=box.top&&b.bottom<=box.bottom&&
     button.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
   });
  });
  assert.ok(fits,'Plugins and MCP must both be in view at '+w+'×'+h);
  await page.click('#mcpSettings');await page.waitForSelector('#mcpCode');
  await page.close();
 }
 console.log(engine,'MCP and Plugins visible in settings before scrolling');
 const p=await open(1366,850,()=>{
  const current={dict:['#aabbcc'],indices:'@'.repeat(4096),name:'v0.1',slim:true};
  const b={id:'legacy',current,points:[{id:'cp',image:current,title:'original',created:1}],updated:1,revision:'old',custom:['#aabbcc']};
  localStorage.setItem('skinlab.project.legacy',JSON.stringify(b));
  localStorage.setItem('skinlab.current','legacy');
  localStorage.setItem('skinlab.patch.old',JSON.stringify({name:'test',part:0,w:1,h:1,layer:0,side:0,pixels:['#111111']}));
 });
 assert.deepEqual(await p.evaluate(()=>[book.id,book.points.length,custom[0],!!vault.getItem('skinlab.patch.old'),JSON.parse(localStorage.getItem('skinlab.project.legacy')).revision]),['legacy',1,'#aabbcc',true,'old']);
 await p.keyboard.press('Control+k');
 const btn=label=>p.locator('#proDialog').getByRole('button',{name:label,exact:true});
 await btn('Layers').click();await btn('+ Layer').click();await btn('Done').click();
 await p.evaluate(()=>setColor('#ff000080'));
 const start=await point(p,1,1,4),end=await point(p,1,5,7);
 await p.mouse.click(...start);
 assert.equal(await p.evaluate(()=>data[layout.face(1,1,0).at(1,4)]),'#ff000080');
 await p.keyboard.press('Control+z');assert.equal(await p.evaluate(()=>data.filter(Boolean).length),0);
 await p.keyboard.press('Control+y');
 assert.equal(await p.evaluate(()=>data.filter(Boolean).length),1);
 await p.evaluate(()=>chooseLayer(1));
 await p.keyboard.press('Control+k');await btn('Draw').click();await btn('Line').click();
 await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(...end,{steps:5});await p.mouse.up();
 assert.equal(await p.evaluate(()=>data.filter(Boolean).length),5);
 await p.evaluate(()=>activate('rect'));await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(...end);await p.mouse.up();
 assert.ok(await p.evaluate(()=>mask.size>=4));
 await p.keyboard.press('Control+c');await p.keyboard.press('Control+v');assert.equal(await p.evaluate(()=>special),'paste');
 await p.keyboard.press('Escape');
 await p.evaluate(()=>{book.patches=['skinlab.patch.old'];shadowEffect={enabled:true,style:'soft',strength:50,guard:true,area:'all',layer:'both'};save()});
 const project=await download(p,()=>p.evaluate(()=>portable(false)));
 const backup=await download(p,()=>p.evaluate(()=>portable(true)));
 assert.equal(JSON.parse(backup).patches.length,1);
 await p.setInputFiles('#projectFile',{name:'copy.voxelseam',mimeType:'application/json',buffer:project});
 await p.waitForFunction(()=>book.id!=='legacy');await stored(p);
 await p.reload();await p.waitForFunction(()=>!document.body.inert&&!!cache&&!!book);
 assert.deepEqual(await p.evaluate(()=>[sheets.length,activeSheet,data.filter(Boolean).length,shadowEffect.strength,book.points.length,!!vault.getItem(book.patches[0])]),[2,1,5,50,1,true]);
 await p.evaluate(()=>{toggleTrash(getBook('legacy'),true);toggleTrash(getBook('legacy'),false);$('library').close()});
 assert.equal(await p.evaluate(()=>getBook('legacy').deletedAt),null);
 await p.evaluate(()=>{loadSkin(blanks(),true,'test');setColor('#00ff0080')});
 await p.waitForFunction(()=>cache);const spot=await point(p,1,3,4);await p.mouse.click(...spot);
 await p.evaluate(()=>setColor('#000000'));await p.keyboard.down('Control');await p.mouse.click(...spot);await p.keyboard.up('Control');
 assert.equal(await p.evaluate(()=>color),'#00ff0080');
 await p.click('#export');
 const png=await download(p,()=>p.click('#downloadPng'));
 assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),64);
 await p.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:png});
 await p.waitForFunction(()=>data.includes('#00ff0080')&&!undo.length);
 await p.setInputFiles('#refFile',{name:'r.png',mimeType:'image/png',buffer:png});
 await p.waitForFunction(()=>refImage&&vault.getItem(refKey(book.id)));
 await stored(p);await p.reload();await p.waitForFunction(()=>refImage);
 assert.equal(await p.evaluate(()=>refImage.width),64);
 assert.ok(await p.evaluate(async()=>{
  const buf=new ArrayBuffer(24),d=new DataView(buf);
  [0x89504e47,0x0d0a1a0a,13,0x49484452,65535,65535].forEach((v,i)=>d.setUint32(i*4,v));
  try{await boundedBitmap(new Blob([buf]));return false}catch{return true}
 }));
 await p.evaluate(()=>{chooseLayer(1);activate('seamFill');setColor('#113355')});await p.waitForFunction(()=>cache);
 await p.mouse.click(...await point(p,0,3,4));
 assert.equal(await p.evaluate(()=>data.filter(c=>c==='#113355').length),384);
 await p.evaluate(()=>showPro('inspect'));await btn('Done').click();
 const beforeBackup=await p.evaluate(()=>vault.keys().filter(k=>k.startsWith(projectsPrefix)).length);
 await p.setInputFiles('#projectFile',{name:'library.voxelseam',mimeType:'application/json',buffer:backup});
 await p.waitForFunction(count=>vault.keys().filter(k=>k.startsWith(projectsPrefix)).length>count,beforeBackup);
 await stored(p);
 assert.equal(await p.evaluate(()=>vault.keys().filter(k=>k.startsWith(projectsPrefix)).length),beforeBackup+JSON.parse(backup).projects.length);
 const numSheets=await p.evaluate(()=>{showPro('layers');return sheets.length});
 await btn('Duplicate').click();await btn('Merge down').click();await btn('Done').click();
 assert.equal(await p.evaluate(()=>sheets.length),numSheets);
 await p.evaluate(()=>{prefs.dual=true;applyWorkspace();mode(true);setColor('#aabbcc');choose(0)});
 await p.waitForFunction(()=>!!miniGeom);
 const box=await p.locator('#mini').boundingBox();
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 assert.ok(await p.evaluate(()=>data.includes('#aabbcc')));
 await p.click('#three');
 await p.setViewportSize({width:3840,height:2160});await p.waitForFunction(()=>canvas.clientWidth>2500&&canvas.width*canvas.height<2110000);
 await p.close();console.log(engine,'migration, layers, selection, files, trash, references, seams and 4K passed');
 for(const [w,h] of [[360,740],[850,390]]){
  const mobile=await open(w,h);
  const tap=selector=>mobile.locator(selector).tap();
  const tapTool=async n=>{await tap('#mobileTools');await tap('#tools button:nth-child('+n+')')};
  await mobile.evaluate(()=>{data.fill('#888888');refresh()});
  const xy=await point(mobile,1,3,4);
  await tapTool(5);await tap('#darkBrush');await mobile.touchscreen.tap(...xy);
  assert.ok(await mobile.evaluate(()=>data.includes('#767676')));
  await tap('#lightBrush');await mobile.touchscreen.tap(...xy);
  assert.ok(await mobile.evaluate(()=>data.every(c=>c==='#888888')));
  await tapTool(3);await tap('#fillFace');await mobile.touchscreen.tap(...xy);
  assert.equal(await mobile.evaluate(()=>data.filter(c=>c===color).length),96);
  await tap('#undo');await tap('#redo');await tap('#fillColor');await tap('#flat');await tap('#three');
  await tap('#mobileTools');await tap('#pro');assert.ok(await mobile.locator('#proDialog').isVisible());
  assert.equal(await mobile.evaluate(()=>proDialog.scrollWidth<=proDialog.clientWidth+1),true);
  await mobile.close();console.log(engine,w,h,'touch passed');
 }
 {
 const start=await open(1024,720);
 await start.focus('#jumpToCanvas');
 await start.keyboard.press('Enter');
 assert.ok(await start.locator('#canvas').evaluate(el=>el===document.activeElement));
 const pixels=()=>start.evaluate(()=>data.slice());
 const initial=await pixels();
 await start.keyboard.press('Space');
 assert.notDeepEqual(await pixels(),initial);
 await start.click('#undo');
 assert.deepEqual(await pixels(),initial);
 assert.ok(await start.isVisible('#transfer span'));
 await start.click('#transfer');
 assert.ok(await start.isDisabled('#applySuit'));
 await start.click('#demoSuit');await start.click('#original');
 await start.setInputFiles('#suitFile',{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')});
 await start.waitForSelector('#fitWarning');
 assert.equal(await start.getAttribute('#original','aria-pressed'),'true');
 await start.click('#result');await start.click('#applySuit');
 const changed=await pixels();
 assert.notDeepEqual(changed,initial);
 await start.click('#undo');assert.deepEqual(await pixels(),initial);
 await start.click('#redo');assert.deepEqual(await pixels(),changed);
 await start.click('#motion');
 const gif=await download(start,()=>start.locator('#motionDialog').getByRole('button',{name:'GIF',exact:true}).click());
 assert.equal(gif.subarray(0,6).toString(),'GIF89a');
 assert.equal(gif.readUInt16LE(6),240);assert.equal(gif.readUInt16LE(8),280);
 assert.equal(gif.at(-1),59);
 await start.close();console.log(engine,'keyboard, outfit recovery and GIF export passed');
 }
 // Pro stays beside the canvas. Check real interactions, including undo outside the panel.
 for(const [w,h] of [[1366,850],[320,568],[360,800],[800,360]]){
  const page=await open(w,h),mobile=w<911;
  const panel=page.locator('#proDialog');
  const use=locator=>mobile?locator.tap():locator.click();
  const cmd=name=>panel.getByRole('button',{name,exact:true});
  await use(page.locator(mobile?'#mobilePro':'#pro'));
  await page.waitForFunction(()=>proDialog.open&&!!cache&&canvas.width===canvas.clientWidth);
  const a=await panel.boundingBox(),b=await page.locator('#canvas').boundingBox();
  assert.ok(a.x+a.width<=b.x+1||b.x+b.width<=a.x+1||b.y+b.height<=a.y+1);
  assert.equal(await panel.locator('.materialSample').count(),6);
  assert.ok(await panel.evaluate(el=>!el.matches(':modal')&&el.scrollWidth<=el.clientWidth+1));
  assert.equal(await panel.locator('.toolGrid svg').count(),9);
  if(mobile)await use(cmd('Textures'));
  await use(cmd('Fabric'));
  assert.ok(await panel.isVisible());
  assert.equal(await page.evaluate(()=>prefs.texture),'cloth');
  const origin=await page.evaluate(()=>data.slice());
  const xy=await point(page,1,3,4);
  if(mobile)await page.touchscreen.tap(...xy);else await page.mouse.click(...xy);
  assert.notDeepEqual(await page.evaluate(()=>data.slice()),origin);
  await use(page.locator('#undo'));assert.deepEqual(await page.evaluate(()=>data.slice()),origin);
  if(mobile)await use(cmd('Shapes'));
  await use(cmd('Line'));await use(panel.locator('.pinAction'));await use(cmd('Gradient'));
  await use(page.locator('#proDock [data-action=line]'));
  assert.ok(await panel.isVisible());
  assert.equal(await page.evaluate(()=>special),'line');
  if(!mobile){
   await cmd('Brush').click();
   await panel.locator('.brushOptions summary').click();
   await page.keyboard.press('f');assert.ok(await panel.isHidden());
   await page.keyboard.press('b');await page.click('#pro');
   await cmd('Layers').click();await cmd('+ Layer').click();
   await page.focus('#canvas');await page.keyboard.press('Control+z');
   assert.equal(await panel.locator('.sheet').count(),1);
   await panel.locator('.sheet button').first().click();
   assert.equal(await page.evaluate(()=>activeSheet),0);
   await page.click('#redo');assert.equal(await panel.locator('.sheet').count(),2);
   await cmd('Select').click();await cmd('Select rectangle').click();
   assert.ok(await panel.isVisible());await page.waitForFunction(()=>!!cache);
   const p1=await point(page,1,2,4),p2=await point(page,1,5,7);
   await page.mouse.move(...p1);await page.mouse.down();await page.mouse.move(...p2,{steps:5});await page.mouse.up();
   assert.ok(await cmd('Copy').isEnabled());assert.ok(await cmd('Move').isEnabled());
   await cmd('Done').click();
   for(const [query,key] of [['line','line'],['ткань','cloth']]){
    await page.focus('#pro');await page.keyboard.press('Control+k');
    await panel.locator('input[type=search]').fill(query);await page.keyboard.press('Enter');
    assert.ok(await panel.isHidden());
    assert.equal(await page.evaluate(()=>special||prefs.texture),key);
   }
  }
  await page.close();
 }
 console.log(engine,'Pro panel, materials, shortcuts, pinning and non-modal undo passed');
 {
 const page=await open();
 const manager=page.locator('#plugins');
 const button=name=>manager.getByRole('button',{name,exact:true});
 const load=buffer=>page.setInputFiles('#pluginFile',{name:'plugin.json',mimeType:'application/json',buffer});
 const show=async()=>{await page.keyboard.press('Control+k');await page.click('.pluginButton')};
 await show();
 const file=await download(page,()=>manager.locator('.pluginDownload').first().click());
 const plugin=JSON.parse(file);assert.equal(plugin.id,'aurora');
 await load(Buffer.from(JSON.stringify({...plugin,unknown:'unsupported'})));
 await manager.locator('.pluginNotice').waitFor();
 assert.equal(await manager.locator('.pluginToggle').count(),0);
 await load(file);
 await manager.getByRole('heading',{name:'Install plugin',exact:true}).waitFor();
 await button('Install').click();await stored(page);
 await button('Scales').click();
 await page.waitForFunction(()=>cache&&!proDialog.open);
 await page.evaluate(()=>setColor('#70707080'));
 await page.mouse.click(...await point(page,1,1,3));
 assert.equal(await page.evaluate(()=>data[layout.face(1,1,0).at(1,3)]),'#86868680');
 await stored(page);await page.reload();await page.waitForFunction(()=>!!cache&&!document.body.inert);
 assert.ok(await page.evaluate(()=>prefs.texture==='plugin-aurora'&&plugins.tiles.has(prefs.texture)));
 await page.keyboard.press('Control+k');await page.fill('#proDialog input[type=search]','polar glow');await page.keyboard.press('Enter');
 await manager.locator('.pluginViewer').waitFor();
 const pixels=()=>page.evaluate(()=>data.join());
 const original=await pixels();
 await button('Before').click();await button('After').click();
 assert.equal(await pixels(),original);
 await button('Apply').click();assert.notEqual(await pixels(),original);
 await page.keyboard.press('Control+z');assert.equal(await pixels(),original);
 await page.click('.pluginButton');
 await load(file);await button('Cancel').click();
 await button('Add colors').click();
 assert.equal(await page.evaluate(()=>custom[0]),plugin.palette[0]);
 await page.click('.pluginButton');await manager.locator('.pluginToggle').click();
 assert.equal(await page.evaluate(()=>prefs.texture),'plain');
 await stored(page);await page.reload();await page.waitForFunction(()=>!!cache&&!document.body.inert);
 await page.click('#settingsBtn');await page.click('#pluginSettings');
 assert.equal(await manager.locator('.pluginToggle').getAttribute('aria-pressed'),'false');
 await manager.locator('.pluginToggle').click();
 assert.equal(await button('Scales').count(),1);
 await manager.locator('.pluginDelete').click();await button('Remove').click();
 assert.equal(await manager.locator('.pluginToggle').count(),0);
 assert.equal(await pixels(),original);
 await page.close();
 const mobile=await open(360,740);
 await mobile.tap('#mobilePro');await mobile.tap('.pluginButton');
 await mobile.locator('#plugins .primary').first().tap();
 await mobile.locator('.pluginActions button').nth(1).tap();
 assert.ok(await mobile.evaluate(()=>$('plugins').scrollWidth<=$('plugins').clientWidth));
 await mobile.tap('.pluginOptions .primary');
 assert.ok(await mobile.evaluate(()=>undo.length===1));
 await mobile.close();console.log(engine,'plugin import, brush, preview, undo, persistence, controls and touch passed');
 }
 const hd=await open();
 await hd.click('#new');await hd.selectOption('#newSize','128');
 assert.equal(await hd.inputValue('#newModel'),'slim');
 await hd.click('#makeSkin');await hd.waitForFunction(()=>cache&&layout.resolution===128);
 assert.deepEqual(await hd.evaluate(()=>[data.length,layout.face(2,1,0).width]),[16384,6]);
 await hd.evaluate(()=>setColor('#00ff0080'));
 await hd.mouse.click(...await point(hd,1,5,11));
 await hd.click('#flat');await hd.waitForFunction(()=>cache);
 await hd.evaluate(()=>setColor('#cc11aa'));
 await hd.mouse.click(...await point(hd,3,3,15));
 const hdPixels=()=>hd.evaluate(()=>[layout.resolution,data[layout.face(1,1,0).at(5,11)],data[layout.face(3,1,0).at(3,15)],data.filter(x=>x==='#cc11aa').length]);
 const expectedHD=[128,'#00ff0080','#cc11aa',1];
 assert.deepEqual(await hdPixels(),expectedHD);
 await stored(hd);await hd.reload();await hd.waitForFunction(()=>!document.body.inert&&!!cache&&!!book);
 assert.deepEqual(await hdPixels(),expectedHD);
 const hdProject=await download(hd,()=>hd.evaluate(()=>portable(false)));
 await hd.click('#export');
 const hdPng=await download(hd,()=>hd.click('#downloadPng'));
 assert.deepEqual([hdPng.readUInt32BE(16),hdPng.readUInt32BE(20)],[128,128]);
 await hd.click('#export');await hd.selectOption('#pngSize','64');
 const java=await download(hd,()=>hd.click('#downloadPng'));
 assert.deepEqual([java.readUInt32BE(16),java.readUInt32BE(20)],[64,64]);
 assert.deepEqual(await hdPixels(),expectedHD);
 await hd.click('#settingsBtn');await hd.selectOption('#projectSize','64');await hd.keyboard.press('Escape');
 assert.equal(await hd.evaluate(()=>data.length),4096);
 await hd.keyboard.press('Control+z');assert.deepEqual(await hdPixels(),expectedHD);
 for(const [selector,name,mimeType,buffer] of [['#file','hd.png','image/png',hdPng],['#projectFile','hd.voxelseam','application/json',hdProject]]){
  await hd.evaluate(()=>loadSkin(blanks(),true,'empty'));
  await hd.setInputFiles(selector,{name,mimeType,buffer});
  await hd.waitForFunction(()=>layout.resolution===128&&cache);
  assert.deepEqual(await hdPixels(),expectedHD);
 }
 await hd.close();console.log(engine,'128px editing, persistence, resize, PNG and project round trips passed');
 const full=await open(1250,800,()=>{
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(String(key).startsWith('skinlab.project.')){this.transaction.abort();return}
   return put.call(this,value,key);
  };
 });
 await full.waitForFunction(()=>$('gallery').dataset.state==='error');
 assert.ok(await full.isVisible('#storageAlert'));
 await full.close();
 const fallback=await open(1250,800,()=>{Object.defineProperty(window,'indexedDB',{value:undefined})});
 assert.ok(await fallback.isVisible('#storageAlert'));
 assert.ok(JSON.parse(await download(fallback,()=>fallback.evaluate(()=>portable(false)))).projects.length);
 await fallback.close();
 const file=await open(1280,800,null,new URL('../VoxelSeam.html',import.meta.url).href);
 assert.ok(await file.isHidden('#installBar'));
 assert.equal(await file.evaluate(()=>displayPixels().length),4096);
 await file.close();
 assert.deepEqual(errors,[]);console.log(engine,'storage fallback and portable HTML passed');
}finally{await browser.close();server.close()}
