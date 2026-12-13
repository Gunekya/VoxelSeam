'use strict';
// Compact voxel stage for the turntable. Each unit is half a character high.
const voxelStage=(()=>{
 const N=64,H=28,S=N*N,blocks=new Uint8Array(H*S);
 const colors=[0,0x82bd45,0x875735,0x7991a2,0x674832,0x448542,0x3e97c4,0xf6d88c,0x586884,0x69f5ee,0x9d7fc4,0xe5906b,0x285e55,0xfaf1da,0xffac47,0x65a238];
 const rgb=colors.map(c=>[c>>16,(c>>8)&255,c&255]);
 let active;
 const glow=new Float32Array(S*H);
 function noise(x,z,seed=0){
  let n=Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(seed,2246822519);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
 }
 function put(x,y,z,c){
  if(x>=0&&x<N&&y>=0&&y<H&&z>=0&&z<N)blocks[x+z*N+y*S]=c;
 }
 function build(kind){
  if(kind===active)return;
  active=kind;blocks.fill(0);
  const cave=kind===6,coast=kind===7,trees=[];
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){
   const X=x-32,Z=z-32,r=Math.hypot(X,Z),n=noise(x,z);
   const hills=Math.sin(.35*X)+Math.cos(.42*Z)+Math.cos(.25*(Z-X));
   let top=6,material=1;
   if(cave){
    const ceiling=Math.floor(15+hills+n*2);
    for(let y=ceiling;y<H;y++)put(x,y,z,8);
    material=n<.28?3:8;
    if(r>4.6){
     top+=Math.floor(Math.max(0,hills+.4+n*.8));
     if(r>10+hills||n<.044)top=ceiling;
     else if(n>.87)put(x,top+1,z,n>.97?9:10);
     if(n<.14)put(x,ceiling-1,z,n<.07?9:8);
    }
   }else if(coast){
    material=7;
    const edge=5.1+Math.sin(.44*X)+Math.cos(.48*Z);
    if(r>Math.max(4.5,edge)){top=5;material=6}
    if(r>18+hills*1.6){
     top=6+Math.floor(Math.max(0,(hills+1.9)*2+n*1.5));
     material=top>13?13:top>8?3:1;
    }
   }else if(r>4.5){
    top+=Math.floor(Math.max(0,(hills+.3)*Math.min(1,(r-4.5)/4)+n*.42));
    if(r>16)top+=Math.floor((r-16)*(.28+.14*hills));
    if(top>11)material=3;
   }
   for(let y=0;y<=top;y++)put(x,y,z,y===top?material:cave?8:material===7?7:y<top-2?3:2);
   if(!cave&&top>=6&&r>5&&n<.047&&(material===1||material===7))trees.push([x,top+1,z]);
   else if(!cave&&material===1&&r>3&&n>.76)put(x,top+1,z,15);
  }
  for(const [x,y,z] of trees){
   const h=3+Math.floor(noise(x,z,20)*4);
   for(let j=0;j<h;j++)put(x,y+j,z,4);
   for(let j=-1;j<3;j++){
    const d=j<=0?2:1;
    for(let i=-d;i<=d;i++)for(let k=-d;k<=d;k++){
     if((!i&&!k&&j<0)||Math.abs(i)+Math.abs(k)>d+1||Math.hypot(x+i-32,z+k-32)<4.4)continue;
     put(x+i,y+h+j,z+k,coast?12:noise(x,z,2)<.24?12:5);
    }
   }
  }
  if(cave){
   // Embedded luminous mineral veins and light falloff on nearby rock.
   for(const [x,z] of [[27,29],[32,26],[37,32],[30,37],[36,36]])put(x,7,z,9);
   glow.fill(0);
   blocks.forEach((id,index)=>{
    if(id!==9)return;
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
     const target=index+i+j*N+k*S;
     glow[target]=Math.max(glow[target],1/(1+(i*i+j*j+k*k)*.4));
    }
   });
  }
 }
 function render(el,cam,kind,light,quality=1){
  build(kind);
  const W=el.clientWidth||126,Ht=el.clientHeight||66;
  const scale=Math.min(1,Math.sqrt(100000/(W*Ht)))*quality;
  const w=el.width=Math.round(W*scale),h=el.height=Math.round(Ht*scale);
  const ctx=el.getContext('2d'),image=ctx.createImageData(w,h),out=image.data;
  const cave=kind===6,coast=kind===7;
  const angle=cam.yaw,pitch=clamp(cam.pitch,-.16,1.52);
  const sy=Math.sin(angle),cy=Math.cos(angle),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const camH=cam.previewScale?(cam===worldCam?$('worldAvatar'):$('player')).clientHeight:Ht;
  const unit=cam.previewScale?cam.previewScale*camH/(cam===worldCam?250:420):Math.max(1,cam.zoom*Math.min((Ht-(Ht<620?130:185))/34,W/22));
  const size=cam.thumb?h*.24:unit*16*scale;
  const f=Math.max(h*.73,w*.52),radius=clamp(f/size,1.4,4);
  const ox=32.5-sy*cp*radius,oy=8+sp*radius,oz=32.5+cy*cp*radius;
  const cx=w/2+(cam.dx||0)*scale,gy=Ht>=620&&!cam.previewScale?-10:0;
  const centerY=h/2+((cam.dy||0)+gy)*scale;
  const horizon=coast?[255,185,131]:cave?[28,29,60]:[200,235,249];
  for(let y=0,p=0;y<h;y++){
   const dy=(y-centerY)/f;
   const vy=-sp-cp*dy,forward=cp-sp*dy;
   for(let x=0;x<w;x++,p+=4){
    const u=(x-cx)/f,dx=forward*sy+u*cy,dz=-forward*cy+u*sy;
    let a=ox|0,b=oy|0,c=oz|0;
    const sx=dx<0?-1:1,sz=dz<0?-1:1,sv=vy<0?-1:1;
    const ix=1/Math.abs(dx),iz=1/Math.abs(dz),iy=1/Math.abs(vy);
    let tx=(sx<0?ox-a:a+1-ox)*ix,ty=(sv<0?oy-b:b+1-oy)*iy,tz=(sz<0?oz-c:c+1-oz)*iz;
    let axis=0,t=0,id=0,U,V;
    for(let j=0;j<90;j++){
     if(tx<ty&&tx<tz){a+=sx;t=tx;tx+=ix;axis=0}
     else if(ty<tz){b+=sv;t=ty;ty+=iy;axis=1}
     else{c+=sz;t=tz;tz+=iz;axis=2}
     if(a<0||b<0||c<0||a>=N||b>=H||c>=N)break;
     id=blocks[a+c*N+b*S];if(!id)continue;
     U=(Math.floor((axis===0?oz+dz*t:ox+dx*t)*16))&15;
     V=(Math.floor((axis===1?oz+dz*t:oy+vy*t)*16))&15;
     if(id===15){
      const bloom=noise(a,c,99);
      if(axis===1||V>10||Math.abs(U-8)>(V>5?2:0)){id=0;continue}
      id=V>5?(bloom>.66?13:bloom>.36?14:11):5;
     }
     break;
    }
    let r,g,blue;
    if(!id){
     const height=clamp(vy*1.65,0,1),sky=coast?[114,84,171]:[61,153,232];
     let cloud=vy>.04&&noise(Math.floor(dx*2/vy),Math.floor(dz*3/vy),15)>.69;
     const sun=coast&&Math.abs(dx+.13)<.12&&dz<0&&Math.abs(vy-.16)<.115;
     if(sun){r=255;g=247;blue=177}
     else{
      const k=cloud?.1:height;
      r=horizon[0]+(sky[0]-horizon[0])*k;g=horizon[1]+(sky[1]-horizon[1])*k;blue=horizon[2]+(sky[2]-horizon[2])*k;
      if(cloud){r+=32;g+=14;blue+=8}
     }
    }else{
     const speck=noise(U,V,id),grain=noise(U>>1,V>>1,id);
     if(id===1&&axis!==1&&V<11+grain*3)id=2;
     let mul=(axis===1?(sv<0?1:.64):axis===0?.73:.86)*(.86+.19*grain+.13*speck);
     if(id===4)mul*=.85+noise(U,1)*.34;
     if(id===6)mul=.85+noise(U>>2,V,3)*.26;
     if((id===8||id===10||id===3)&&(U===0||V===0))mul*=.84;
     if(id===9){
      const veins=noise(U>>2,V>>2,12)+speck*.22;
      if(veins<.66)id=8;
      else mul*=grain>.6?1.17:.86;
     }
     if(axis===1&&sv<0&&blocks[a+c*N+(b+1)*S+1]&&U>12)mul*=.84;
     const fog=clamp((t-(cave?3:6))/(cave?17:34),0,.87);
     const col=rgb[id];
     r=col[0]*mul;g=col[1]*mul;blue=col[2]*mul;
     if(coast){r=r*1.05+25;g*=.89;blue=blue*.86+20}
     if(cave&&id!==9){
      const local=glow[a+c*N+b*S];
      r=r*.61+local*9;g=g*.70+local*87;blue=blue*.86+local*83;
     }
     r+=(horizon[0]-r)*fog;g+=(horizon[1]-g)*fog;blue+=(horizon[2]-blue)*fog;
    }
    out[p]=r;out[p+1]=g;out[p+2]=blue;out[p+3]=255;
    if(light)for(let k=0;k<3;k++)out[p+k]=light[k][out[p+k]];
   }
  }
  ctx.putImageData(image,0,0);
 }
 return render;
})();
