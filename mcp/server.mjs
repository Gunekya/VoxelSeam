// VoxelSeam MCP over stdio. The browser only connects after an explicit pairing.
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline';
const token=()=>randomBytes(16).toString('hex');
const object=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const tools=[
 ['voxelseam_connect','Start pairing. Give the user the single-use code for Settings → MCP in VoxelSeam on this computer. Never send the code to a website or a third party.',object()],
 ['voxelseam_inspect','Read the paired skin summary, most frequent colors, alpha gaps and seam contrast count. Optional front/back 3D image. No gallery or file access.',object({image:{type:'boolean',description:'Include front and back PNG preview'}})],
 ['voxelseam_propose_effect','Offer a reversible color effect on the active work layer and selection. Requires user review in VoxelSeam. Steps run in order. Hue is degrees (-180 to 180), other values are integers from -100 to 100. Gradient takes 2 to 8 colors.',object({
  steps:{type:'array',minItems:1,maxItems:8,items:object({op:{type:'string',enum:['hue','saturation','brightness','contrast','gradient']},value:{anyOf:[{type:'integer',minimum:-180,maximum:180},{type:'array',minItems:2,maxItems:8,items:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'}}]}},['op','value'])},
  area:{type:'string',enum:['all','outfit','head','torso','rightArm','leftArm','rightLeg','leftLeg'],description:'outfit excludes the head'},
  surface:{type:'string',enum:['both','base','outer']}
 },['steps'])],
 ['voxelseam_propose_plugin','Offer a JSON plugin for manual install. Include format "VoxelSeamPlugin", api 1, id (lowercase slug), name, version "1.0.0" and at least one of brush {name,tile: rectangular integer matrix up to 16x16, -100 to 100}, palette (2-32 #RRGGBB colors), effect {name,steps} using the effect schema. No scripts.',object({json:{type:'string',maxLength:32768}},['json'])],
 ['voxelseam_disconnect','End this pairing and discard queued requests.',object()]
].map(([name,description,inputSchema])=>({name,description,inputSchema}));
const result=(text,isError=false)=>({content:[{type:'text',text}],isError});
let server,port,code,session,origin,expires=0,lastSeen=0;
const requests=new Map();
function stop(){
 const closing=server;
 server=code=session=origin=null;port=0;
 closing?.close();closing?.closeAllConnections();
 for(const req of requests.values())req.finish(result('Disconnected.',true));
}
setInterval(()=>{
 if(server&&(Date.now()>expires||session&&Date.now()-lastSeen>90000))stop();
},2000).unref();
function allowed(o){
 return o==='null'||o==='https://gunekya.github.io'||/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/.test(o);
}
async function bridge(req,res){
 const o=req.headers.origin;
 const send=(status,body={})=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
 };
 if(!server||req.socket.localPort!==port||req.headers.host!=='127.0.0.1:'+port||!allowed(o)||origin&&o!==origin)return send(403);
 res.setHeader('Access-Control-Allow-Origin',o);
 res.setHeader('Vary','Origin');
 if(req.method==='OPTIONS'){
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods','POST');
  res.setHeader('Access-Control-Max-Age','120');
  return send(204);
 }
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||Date.now()>expires)return send(403);
 if(req.url==='/pair'){
  if(!code||req.headers.authorization!=='Bearer '+code)return send(403);
  origin=o;code=null;session=token();lastSeen=Date.now();expires=lastSeen+30*60000;
  return send(200,{session,expires});
 }
 if(!session||req.headers.authorization!=='Bearer '+session)return send(403);
 lastSeen=Date.now();
 if(req.url==='/disconnect'){send(200);setImmediate(stop);return}
 if(req.url==='/next'){
  const task=[...requests.values()].find(r=>!r.sent);
  if(task)task.sent=true;
  return send(200,task?.message||{});
 }
 if(req.url!=='/reply')return send(404);
 try{
  let body='';req.setEncoding('utf8');
  for await(const part of req){
   body+=part;if(body.length>800000)return send(413);
  }
  const {id,text,image,error}=JSON.parse(body),task=requests.get(id);
  if(!task?.sent||typeof text!=='string'||text.length>4096)return send(400);
  const reply=result(text,!!error);
  if(task.message.name==='voxelseam_inspect'&&task.message.args.image&&typeof image==='string'&&/^[a-zA-Z0-9+/]+=*$/.test(image))
   reply.content.push({type:'image',mimeType:'image/png',data:image});
  task.finish(reply);send(200);
 }catch{send(400)}
}
async function pair(){
 if(session)return result('Already connected. Disconnect before pairing a different editor.');
 if(!server){
  const next=createServer({requestTimeout:10000,headersTimeout:5000},bridge);
  server=next;expires=Date.now()+300000;
  await new Promise((resolve,reject)=>{
   next.once('error',reject);next.listen(0,'127.0.0.1',resolve);
  });
  if(server!==next)return result('Pairing cancelled.',true);
  port=next.address().port;
 }
 if(!port)return result('Pairing in progress. Try again.',true);
 if(!code)code=token();
 return result('On this computer open VoxelSeam → Settings → MCP. Paste this one-time code and click Connect within five minutes: VS-'+port+'-'+code);
}
async function call({name,arguments:args={}},rpcId){
 const tool=tools.find(t=>t.name===name);
 if(!tool||!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(tool.inputSchema.properties,k))||
  tool.inputSchema.required.some(k=>!Object.hasOwn(args,k)))return result('Unknown tool or invalid arguments.',true);
 if(name==='voxelseam_connect')return pair();
 if(name==='voxelseam_disconnect'){stop();return result('Disconnected.')}
 if(!session)return result('Pair using voxelseam_connect first.',true);
 if(requests.size>=4)return result('Editor busy. Try again later.',true);
 if('image' in args&&typeof args.image!=='boolean'||'json' in args&&(typeof args.json!=='string'||Buffer.byteLength(args.json)>32768)||
  'steps' in args&&(!Array.isArray(args.steps)||JSON.stringify(args).length>4096))return result('Invalid arguments.',true);
 for(const k of ['area','surface'])if(k in args&&!tool.inputSchema.properties[k].enum.includes(args[k]))return result('Invalid '+k,true);
 return new Promise(resolve=>{
  const id=token();
  const finish=value=>{clearTimeout(timer);requests.delete(id);resolve(value)};
  const timer=setTimeout(()=>finish(result('Editor unavailable. Bring the paired tab to the foreground.',true)),12000);
  requests.set(id,{message:{id,name,args},rpcId,finish});
 });
}
const write=msg=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...msg})+'\n');
let ready=false,initialized=false;
async function handle(line){
 let msg;
 try{msg=JSON.parse(line)}catch{return write({id:null,error:{code:-32700,message:'Parse error'}})}
 const {id,method,params={}}=msg||{};
 const fail=(code,message)=>write({id:id??null,error:{code,message}});
 if(msg?.jsonrpc!=='2.0'||typeof method!=='string')return fail(-32600,'Invalid request');
 if(id===undefined){
  if(method==='notifications/initialized'&&initialized)ready=true;
  if(method==='notifications/cancelled')for(const q of requests.values())if(q.rpcId===params?.requestId)q.finish(null);
  return;
 }
 const reply=result=>write({id,result});
 if(method==='ping')return reply({});
 if(method==='initialize'){
  if(!params?.protocolVersion)return fail(-32602,'Missing protocol version');
  initialized=true;
  const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
  return reply({protocolVersion:versions.includes(params.protocolVersion)?params.protocolVersion:versions[0],
   capabilities:{tools:{}},serverInfo:{name:'voxelseam',version:'0.1.1'}});
 }
 if(!ready)return fail(-32002,'Initialize first');
 if(method==='tools/list')return reply({tools});
 if(method!=='tools/call')return fail(-32601,'Method not found');
 try{
  const output=await call(params,id);
  if(output)reply(output);
 }catch{stop();fail(-32603,'Cannot start local bridge')}
}
const input=createInterface({input:process.stdin,crlfDelay:Infinity});
input.on('line',line=>{if(line.trim())void handle(line)});
input.on('close',stop);
