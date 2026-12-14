import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
const {atlas,acrossEdge,reflect,starter,changeArms,resizeSkin,skinDimensions}=runInNewContext(read('model.js')+';({atlas,acrossEdge,reflect,starter,changeArms,resizeSkin,skinDimensions})');
for(const size of [64,128])for(const slim of [true,false]){
 const model=atlas(slim,size);
 test(size+' '+(slim?'Slim':'Classic')+' has unambiguous UVs, reversible edges and mirrors',()=>{
  const keys=new Set();
  for(const f of model.all)for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++){
   const k=f.at(x,y);assert.ok(k>=0&&k<size*size&&!keys.has(k));keys.add(k);
   assert.equal(reflect(reflect(k,model),model),k);
   for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
    const {face:g,i,j}=model.map[acrossEdge(model,f,a,b)];
    assert.equal(g.part,f.part);assert.equal(g.layer,f.layer);
    assert.ok([[i-1,j],[i+1,j],[i,j-1],[i,j+1]].some(([u,v])=>acrossEdge(model,g,u,v)===k));
   }
  }
 });
 test('arm conversion preserves the face and body '+slim+' '+size,()=>{
  const old=resizeSkin(starter('purple',slim),size),next=changeArms(old,model,atlas(!slim,size));
  model.map.forEach(({face},i)=>{if(![2,3].includes(face.part))assert.equal(old[i],next[i])});
 });
}
test('offline shell covers the editor without remote requests',()=>{
 const html=read('index.html'),sw=read('sw.js');
 const files=JSON.parse(sw.match(/const files=(\[[\s\S]*?\]);/)[1]);
 for(const [,file] of html.matchAll(/src="([^"]+)"/g))assert.ok(files.includes(file),file);
 for(const file of files)assert.ok(read(file).length);
 assert.match(html,/VoxelSeam-Minecraft-Skin-Editor\//);
 assert.ok(!read('pwa.js').includes('/VoxelSeam/'));
 assert.doesNotMatch(read('../VoxelSeam.html'),/<script src=|<link rel="stylesheet"/);
});
test('HD conversion keeps every original texel and restricts supported formats',()=>{
 const pixels=Array.from({length:4096},(_,i)=>i%5?i:null);
 const hd=resizeSkin(pixels,128);
 assert.equal(hd.length,16384);
 for(let i=0;i<hd.length;i++)assert.equal(hd[i],pixels[Math.floor(i/256)*64+Math.floor(i%128/2)]);
 assert.deepEqual([...resizeSkin(hd,64)],pixels);
 assert.throws(()=>resizeSkin(pixels,512));
 for(const [w,h,ok] of [[64,32,true],[64,64,true],[128,128,true],[128,64,false],[64,128,false],[256,256,false]])assert.equal(skinDimensions(w,h),ok);
});

const {pluginAPI,pluginSamples}=runInNewContext(read('model.js')+'\n'+read('plugin-api.js')+'\n'+read('plugin-samples.js')+';({pluginAPI,pluginSamples})');
test('plugins accept bounded versioned recipes and reject unsupported data',()=>{
 const parse=value=>pluginAPI.parse(JSON.stringify(value));
 assert.equal(pluginAPI.parse(read('../docs/prism.json')).id,'prism');
 for(const sample of pluginSamples)assert.equal(parse(sample).id,sample.id);
 const p={format:'VoxelSeamPlugin',api:1,id:'example',name:'Example',version:'1.0.0',palette:['#123456','#abcdef']};
 assert.equal(parse(p).id,'example');
 for(const patch of [{api:2},{id:'../test'},{script:'unused'},{palette:['red']},{version:'1'},
  {brush:{name:'bad',tile:[[1],[1,2]]}},{brush:{name:'bad',tile:[[101]]}},
  {effect:{name:'bad',steps:[{op:'extra',value:1}]}},{effect:{name:'bad',steps:[{op:'gradient',value:['#abcdef']}]}}]){
  assert.throws(()=>parse({...p,...patch}));
 }
 assert.throws(()=>pluginAPI.parse(' '.repeat(32769)),/size/);
 assert.throws(()=>pluginAPI.parse('{'),/json/);
});
test('plugin effects skip transparent pixels, unused areas, excluded parts and surfaces',()=>{
 for(const size of [64,128]){
  const model=atlas(true,size),pixels=Array(size*size).fill('#01020380');
  const pick=model.face(1,1,0).at(0,0),empty=pick+1;pixels[empty]=null;
  const mask=new Set([pick,empty,model.face(0,1,0).at(0,0),model.face(1,0,0).at(0,0),0]);
  const result=pluginAPI.transform(pixels,model,[{op:'brightness',value:30}],100,'outfit','1',mask);
  assert.equal(result[pick],'#1f202180');
  assert.equal(result.filter((c,i)=>c!==pixels[i]).length,1);
  assert.deepEqual(pluginAPI.transform(pixels,model,[{op:'brightness',value:30}],0,'all','both',null),pixels);
 }
});
