'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const partNames=['Голова','Туловище','Правая рука','Левая рука','Правая нога','Левая нога'];
const sideNames=['Спереди','Справа','Сзади','Слева','Сверху','Снизу'];
const blanks=(resolution=64)=>Array(resolution*resolution).fill(null);
function skinSize(pixels){
 const size=Math.sqrt(pixels.length);
 if(size!==64&&size!==128)throw Error('Unsupported skin resolution');
 return size;
}
function resizeSkin(pixels,size){
 const source=skinSize(pixels);
 if(source===size)return pixels;
 if(size!==64&&size!==128)throw Error('Unsupported skin resolution');
 // Sample the centre of each destination texel. UV boundaries stay aligned.
 const step=source/size,at=n=>Math.floor((n+.5)*step);
 return Array.from({length:size*size},(_,i)=>pixels[at(Math.floor(i/size))*source+at(i%size)]);
}
function skinDimensions(width,height){
 return width===64&&(height===64||height===32)||width===128&&height===128;
}
const mirrorPart=[0,1,3,2,5,4],mirrorSide=[0,3,2,1,4,5];
function atlas(slim,resolution=64){
 if(resolution!==64&&resolution!==128)throw Error('Unsupported skin resolution');
 const density=resolution/64;
 const a=slim?3:4;
 const body=[
  [0,-12,8,8,8,0,0,32,0],
  [0,-2,8,12,4,16,16,16,32],
  [-4-a/2,-2,a,12,4,40,16,40,32],
  [4+a/2,-2,a,12,4,32,48,48,48],
  [-2,10,4,12,4,0,16,0,32],
  [2,10,4,12,4,16,48,0,48]
 ];
 let all=[],map=[];
 for(let layer=0;layer<2;layer++)body.forEach(([cx,cy,w,h,d,...uv],part)=>{
  let [u,v]=uv.slice(layer*2),pad=layer*(part===0?.5:.25);
  let x=w/2+pad,y=h/2+pad,z=d/2+pad;
  // Each face starts in its top left corner. U and V follow the PNG layout.
  let faces=[
   [u+d,v+d,w,h,[-x,-y,z],[2*x,0,0],[0,2*y,0]],
   [u,v+d,d,h,[-x,-y,-z],[0,0,2*z],[0,2*y,0]],
   [u+d+w+d,v+d,w,h,[x,-y,-z],[-2*x,0,0],[0,2*y,0]],
   [u+d+w,v+d,d,h,[x,-y,z],[0,0,-2*z],[0,2*y,0]],
   [u+d,v,w,d,[-x,-y,-z],[2*x,0,0],[0,0,2*z]],
   [u+d+w,v,w,d,[-x,y,z],[2*x,0,0],[0,0,-2*z]]
  ];
  faces.forEach(([left,top,width,height,o,du,dv],side)=>{
   o[0]+=cx;o[1]+=cy;
   left*=density;top*=density;width*=density;height*=density;
   let face={part,layer,side,width,height,left,top,o,du,dv,at:(i,j)=>left+i+resolution*(top+j)};
   all.push(face);
   for(let j=0;j<height;j++)for(let i=0;i<width;i++)map[face.at(i,j)]={face,i,j};
  });
 });
 return {all,map,resolution,density,face:(p,l,s)=>all[36*l+6*p+s]};
}
// Each edge maps to [adjacent face, entry edge, reverse along the edge].
// Edges are left, right, top, bottom. The underside is flipped in the PNG.
const seams=[
 [[1,1],[3,0],[4,3],[5,3]],
 [[2,1],[0,0],[4,0],[5,0]],
 [[3,1],[1,0],[4,2,true],[5,2,true]],
 [[0,1],[2,0],[4,1,true],[5,1,true]],
 [[1,2],[3,2,true],[2,2,true],[0,2]],
 [[1,3],[3,3,true],[2,3,true],[0,3]]
];
function acrossEdge(model,f,x,y){
 // At a corner, fold over the edge with the greater overhang first.
 for(let step=0;step<8;step++){
  const horizontal=Math.max(-x,x-f.width+1),vertical=Math.max(-y,y-f.height+1);
  if(horizontal<=0&&vertical<=0)return f.at(x,y);
  const edge=horizontal>=vertical?(x<0?0:1):(y<0?2:3);
  const [side,entry,reverse]=seams[f.side][edge];
  const depth=Math.max(horizontal,vertical)-1;
  let along=edge<2?y:x;
  if(reverse)along=(edge<2?f.height:f.width)-1-along;
  f=model.face(f.part,f.layer,side);
  x=entry<2?(entry===0?depth:f.width-1-depth):along;
  y=entry>=2?(entry===2?depth:f.height-1-depth):along;
 }
 return -1;
}
function reflect(index,layout){
 let {face:f,i,j}=layout.map[index];
 return layout.face(mirrorPart[f.part],f.layer,mirrorSide[f.side]).at(f.width-1-i,j);
}
function changeArms(data,from,to){
 let next=data.slice();
 for(let f of from.all)if(f.part===2||f.part===3){
  for(let j=0;j<f.height;j++)for(let i=0;i<f.width;i++)next[f.at(i,j)]=null;
 }
 for(let f of to.all)if(f.part===2||f.part===3){
  let old=from.face(f.part,f.layer,f.side);
  for(let j=0;j<f.height;j++)for(let i=0;i<f.width;i++)
   next[f.at(i,j)]=data[old.at(Math.round(i*(old.width-1)/(f.width-1)),j)];
 }
 return next;
}
function rgba(c){
 if(!c)return [0,0,0,0];
 return [1,3,5,7].map(k=>k>=c.length?255:parseInt(c.slice(k,k+2),16));
}
function hexPixel(arr){
 const a=arr.map(n=>clamp(Math.round(n),0,255));
 return a[3]===0?null:'#'+a.slice(0,a[3]===255?3:4).map(n=>n.toString(16).padStart(2,'0')).join('');
}
function tint(col,delta){
 if(!col)return null;
 return '#'+[1,3,5].map(k=>clamp(parseInt(col.slice(k,k+2),16)+delta,0,255).toString(16).padStart(2,'0')).join('')+col.slice(7);
}
// Original 64x64 skin. Letters are pixels on the face, rather than a flattened preview.
const templateRamps={purple:['43238b','5b33b5','7348df','8c5afb','a77bff','caabff'],mint:['135462','116977','138998','28b5b0','5bdacd','99f6dc'],orange:['923331','b6472f','da592d','f47936','ff9c52','ffc07a']};
function starter(kind='purple',slim=true){
 let data=blanks(),layout=atlas(slim);
 const [q,r,s,t,u,v]=templateRamps[kind]||templateRamps.purple;
 const pal={q,r,s,t,u,v,a:'20192e',b:'33243a',c:'473047',d:'623d4c',e:'79505b',
  f:'b36761',g:'df8b70',h:'f9ac85',i:'ffc39b',j:'ffd3af',k:'f99684',
  w:'fffbff',m:'decef8',n:'b19cdb',l:'60597e',x:'171629',y:'26253e',z:'35334f',o:'454261',p:'54ffec',B:'227d98'};
 const color=c=>c==='.'?null:'#'+pal[c];
 for(let F of layout.all){
  let {part:P,layer:L,side:S,width:W,height:H}=F;
  const set=(x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<H)data[F.at(x,y)]=color(c)};
  const rows=list=>list.forEach((row,y)=>[...row].forEach((c,x)=>set(x,y,c)));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   let c='.',rand=(i*17+j*31+j*i*21+P*15+S*5)%13;
   if(!L){
    if(P===0)c=S===5?'a':rand<4?'c':'b';
    if(P===1)c=j===11?'r':j===10?'s':rand<2?'s':'t';
    if(P===2||P===3)c=j===11?'g':j===10?'h':j===9?'r':j===8?'s':j===5?'m':j===4?'w':rand<3?'s':'t';
    if(P>=4)c=j===11?'m':j===10?'w':j===9?'r':j===8?'t':j===0?'x':rand<2?'z':'y';
    if(S===4)c=P===0?'c':P>=4?'y':'u';
    if(S===5)c=P===0?'g':P===1?'x':P>=4?'l':'g';
   }
   if(L&&P===0){
    c=S===4?(rand<3?'u':'t'):S===5?'.':j===0?'u':j===7?'r':rand<3?'s':'t';
    if(S===1||S===3){
     let a=S===1?i:7-i;
     c=['uuuvuuuu','ttuuuttu','stttttts','sttsttts','sttttsst','rsttttss','rssttsrr','qrrssrrq'][j][a];
    }
    if(S===2&&j>=5&&i>=2&&i<=5)c=j===5?'s':'r';
   }
   if(L&&P>=2&&P<4&&S<4)c=j===0?'u':j===1&&rand<5?'t':j===4?'w':j===5?'m':j===9?'r':'.';
   if(L&&P>=4&&S<4&&j>=10)c=j===10?'w':'m';
   set(i,j,c);
  }
  if(P===0&&S===0&&!L)rows(['bccccdcb','cddcecdc','bcdcbdcb','abchgbca','wBhhhhBw','wphhhhpw','gkihhhkg','fghiiihf']);
  if(P===0&&S===0&&L)rows(['uvuuuuuu','utsssstu','scddcdcs','rcb.ccbr','s......s','r......r','s......s','rs....sr']);
  if(P===0&&(S===1||S===3)&&!L)rows(['cbdccbcb','cccbdbbc','ccbdccbc','bcccbabc','bbacbccb','abgggbba','abghgbba','aabggbaa']);
  if(P===1&&S===0&&!L)rows(['rqghhgqr','srqggqrs','tsrrrrst','ttsttstt','tttmmttt','stwwwwts','ttwxwxtt','ttwwwwtt','tswmwmst','ststtsts','rssssssr','qrrrrrrq']);
  if(P===1&&S===0&&L)rows(['utt..ttu','stuttuts','.m....m.','.w....w.','.w....w.','.n....n.','........','........','........','..ssss..','.s....s.']);
  if(P===1&&S===2&&L)rows(['rrrrrrrr','ssttttss','.ssttss.','..ssss..','...rr...']);
  if((P===2||P===3)&&S===0&&!L){
   let edge=P===2?W-1:0;
   for(let y of [1,2,3,6,7,8,10,11])set(edge,y,y===11?'f':y===10?'g':'s');
   set(P===2?0:W-1,2,'u');set(P===2?0:W-1,7,'u');
  }
  if(P>=4&&S===0&&!L){
   const lines=['xxxy','zzyx','zyyx','yyzx','yxyx','xxyy','zyyx','yyyx','ustr','smmq','wwww','mmmm'];
   rows(P===4?lines:lines.map(row=>[...row].reverse().join('')));
  }
  if(P>=4&&S===0&&L)rows(['....','....','....','....','....','....','....','....','....','....',P===4?'wwwm':'mwww',P===4?'mmmn':'nmmm']);
  if(kind==='blank')for(let j=0;j<H;j++)for(let i=0;i<W;i++)data[F.at(i,j)]=L?null:'#c5c6db';
 }
 return data;
}

// Orthographic projection and texture picking share exactly the same lookup table.
function project(layout,W,H,view,visible){
 const {yaw,pitch,zoom,dx,dy,flat}=view;
 const resolution=layout.resolution||64;
 let cx=W/2+dx,cy=H/2+dy+(flat||H<620||view.previewScale?0:-10);
 const margin=view.compact?28:H>=620?185:view.touch?158:130;
 let scale=zoom*(flat?(Math.min(H,W)-24)/resolution:Math.min((H-margin)/34,W/22));
 scale=view.previewScale??Math.max(scale,1);
 let co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const turn=([x,y,z])=>[(x*co+z*si)*scale,(y*cp+(z*co-x*si)*sp)*scale,(z*co-x*si)*cp-y*sp];
 const faceCoords=new Map(),centers=new Map();
 // Keep one set of depth and picking buffers per camera, even while rotating.
 const count=W*H;
 if(view.buffers?.[0].uv.length!==count){
  view.buffers=[0,1].map(()=>({uv:new Int16Array(count),grid:new Uint8Array(count),depth:new Float32Array(count)}));
 }
 const planes=view.buffers;
 // Grid entries are only read where a face wrote a new UV this frame.
 for(const p of planes){p.uv.fill(-1);p.depth.fill(-Infinity)}
 if(view.lights?.length!==resolution*resolution)view.lights=new Float32Array(resolution*resolution);
 const lights=view.lights;
 let xmin=W,xmax=0,ymin=H,ymax=0;
 for(let f of layout.all){
  if(!visible[f.part])continue;
  const {width:w,height:h}=f;
  const transform=view.pose?.[f.part];
  const spatial=(point,isVector)=>turn(transform?transform(point,isVector):point);
  let [x,y,z]=flat?[(f.left-resolution/2)*scale,(f.top-resolution/2)*scale,0]:spatial(f.o,false);
  let [a,b,c]=flat?[w*scale,0,0]:spatial(f.du,true);
  let [d,e,g]=flat?[0,h*scale,0]:spatial(f.dv,true);
  let det=a*e-b*d;
  if(det<.001)continue;
  x+=cx;y+=cy;
  if(view.trackCenters)for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const u=(i+.5)/w,v=(j+.5)/h;
   centers.set(f.at(i,!flat&&f.side===5?h-1-j:j),[x+a*u+d*v,y+b*u+e*v]);
  }
  if(!view.pose)faceCoords.set(f,(px,py)=>{
   const X=Math.floor(px)+.5-x,Y=Math.floor(py)+.5-y;
   const i=Math.floor((X*e-Y*d)*w/det),j=Math.floor((Y*a-X*b)*h/det);
   return [i,!flat&&f.side===5?h-1-j:j];
  });
  let left=Math.max(0,Math.floor(x+Math.min(a,0)+Math.min(d,0))),right=Math.min(W,Math.ceil(x+Math.max(a,0)+Math.max(d,0)));
  let top=Math.max(0,Math.floor(y+Math.min(b,0)+Math.min(e,0))),bottom=Math.min(H,Math.ceil(y+Math.max(b,0)+Math.max(e,0)));
  xmin=Math.min(xmin,left);xmax=Math.max(xmax,right);ymin=Math.min(ymin,top);ymax=Math.max(ymax,bottom);
  let {uv,grid,depth}=planes[f.layer];
  let light=flat?1:[1,.77,.91,.84,1.1,.64][f.side];
  for(let j=0;j<h;j++)lights.fill(light,f.at(0,j),f.at(w,j));
  let du=Math.min(.09,.55*w*Math.hypot(e,d)/det),dv=Math.min(.09,.55*h*Math.hypot(a,b)/det);
  for(let Y=top;Y<bottom;Y++)for(let X=left;X<right;X++){
   let u=((X+.5-x)*e-(Y+.5-y)*d)/det,v=((Y+.5-y)*a-(X+.5-x)*b)/det;
   if(u<0||u>=1||v<0||v>=1)continue;
   let k=Y*W+X,Z=z+c*u+g*v;
   if(Z<=depth[k]+.00001)continue;
   depth[k]=Z;
   let U=u*w,V=v*h;
   uv[k]=f.at(U|0,!flat&&f.side===5?h-1-(V|0):V|0);
   grid[k]=Math.abs(U-Math.round(U))<du||Math.abs(V-Math.round(V))<dv;
  }
 }
 return {planes,centers,faceCoords,lights,scale,cx,cy,xmin,xmax,ymin,ymax};
}
