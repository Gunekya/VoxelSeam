import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
const {atlas,acrossEdge,reflect,starter,changeArms}=runInNewContext(read('model.js')+';({atlas,acrossEdge,reflect,starter,changeArms})');
for(const slim of [true,false]){
 const model=atlas(slim);
 test((slim?'Slim':'Classic')+' has unambiguous UVs, reversible edges and mirrors',()=>{
  const keys=new Set();
  for(const f of model.all)for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++){
   const k=f.at(x,y);assert.ok(k>=0&&k<4096&&!keys.has(k));keys.add(k);
   assert.equal(reflect(reflect(k,model),model),k);
   for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
    const {face:g,i,j}=model.map[acrossEdge(model,f,a,b)];
    assert.equal(g.part,f.part);assert.equal(g.layer,f.layer);
    assert.ok([[i-1,j],[i+1,j],[i,j-1],[i,j+1]].some(([u,v])=>acrossEdge(model,g,u,v)===k));
   }
  }
 });
 test('arm conversion preserves the face and body '+slim,()=>{
  const old=starter('purple',slim),next=changeArms(old,model,atlas(!slim));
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
