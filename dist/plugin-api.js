'use strict';
// A versioned data format. No plugin code, external resources or dynamic expressions.
const pluginAPI=(()=>{
 const maxBytes=32768,limit=24;
 const text=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s);
 const label=(s,n)=>text(s,n)||Array.isArray(s)&&s.length===2&&s.every(v=>text(v,n));
 const fields=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
 const colors=(v,n)=>Array.isArray(v)&&v.length>=2&&v.length<=n&&v.every(c=>typeof c==='string'&&/^#[a-fA-F0-9]{6}$/.test(c));
 const ranges={brightness:[-100,100],contrast:[-100,100],hue:[-180,180],saturation:[-100,100]};
 const step=s=>fields(s,['op','value'])&&typeof s.op==='string'&&(s.op==='gradient'?colors(s.value,8):
  Object.hasOwn(ranges,s.op)&&Number.isInteger(s.value)&&s.value>=ranges[s.op][0]&&s.value<=ranges[s.op][1]);
 function parse(source){
  if(typeof source!=='string'||source.length>maxBytes)throw Error('size');
  let p;
  try{p=JSON.parse(source)}catch{throw Error('json')}
  if(p?.format!=='VoxelSeamPlugin'||p.api!==1)throw Error('format');
  if(!fields(p,['format','api','id','name','version','author','brush','effect','palette'])||
   !text(p.id,40)||!/^[a-z][a-z0-9-]*$/.test(p.id)||!text(p.version,17)||!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(p.version)||
   !label(p.name,40)||('author' in p&&!text(p.author,48))||!(p.brush||p.effect||p.palette))throw Error('manifest');
  if('brush' in p){
   const b=p.brush,t=b?.tile;
   if(!fields(b,['name','tile'])||!label(b.name,22)||!Array.isArray(t)||!t.length||t.length>16||
    !t.every(row=>Array.isArray(row)&&row.length>0&&row.length<=16&&row.length===t[0].length&&
     row.every(x=>Number.isInteger(x)&&Math.abs(x)<=100)))throw Error('brush');
  }
  if('effect' in p){
   const e=p.effect;
   if(!fields(e,['name','steps'])||!label(e.name,32)||!Array.isArray(e.steps)||!e.steps.length||e.steps.length>8||!e.steps.every(step))throw Error('effect');
  }
  if('palette' in p&&!colors(p.palette,32))throw Error('palette');
  return p;
 }
 function stamp(c,tile,x,y,intensity){
  const row=tile[y%tile.length];
  return tint(c,Math.round(row[x%row.length]*intensity/100));
 }
 function adjust(c,{op,value}){
  if(op==='brightness')return tint(c,value);
  if(op==='contrast')return hexPixel(rgba(c).map((v,i)=>i===3?v:128+(v-128)*(1+value/100)));
  if(op==='gradient'){
   const [r,g,b,a]=rgba(c);
   const pos=(.2126*r+.7152*g+.0722*b)*(value.length-1)/255;
   const i=Math.min(value.length-2,Math.floor(pos)),lo=rgba(value[i]),hi=rgba(value[i+1]);
   return hexPixel(lo.map((v,k)=>k===3?a:v+(hi[k]-v)*(pos-i)));
  }
  const [h,s,l]=hsl(c);
  return fromHsl(h+(op==='hue'?value/60:0),s*(op==='saturation'?1+value/100:1),l)+c.slice(7);
 }
 function transform(pixels,model,steps,strength,area,surface,selection){
  const memo=new Map();
  return pixels.map((c,i)=>{
   const f=model.map[i]?.face;
   if(!c||!f||!strength||selection&&!selection.has(i))return c;
   if(surface!=='both'&&f.layer!==Number(surface))return c;
   if(area==='outfit'?f.part===0:area!=='all'&&f.part!==Number(area))return c;
   if(!memo.has(c)){
    const target=rgba(steps.reduce(adjust,c));
    memo.set(c,hexPixel(rgba(c).map((v,k)=>k===3?v:v+(target[k]-v)*strength/100)));
   }
   return memo.get(c);
  });
 }
 return {parse,stamp,transform,maxBytes,limit};
})();
