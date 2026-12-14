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
