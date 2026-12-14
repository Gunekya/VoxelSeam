import './site.mjs';
// Bundle local assets so the editor also runs by opening a single HTML file.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const path = name => new URL('./dist/'+name, import.meta.url);
const read = name => readFileSync(path(name),'utf8');
const embed = (name,type) => 'data:'+type+';base64,'+readFileSync(path(name)).toString('base64');
const css = read('style.css').replace(/url\((.*?woff2)\)/g,(_,name)=>'url('+embed(name,'font/woff2')+')');
const doc = read('index.html')
 .replaceAll('logo.svg',embed('logo.svg','image/svg+xml'))
 .replace(/src="([\w-]+\.webp)"/g,(_,name)=>'src="'+embed(name,'image/webp')+'"')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace(/<script src="(.*?\.js)"><\/script>/g,(_,name)=>'<script>'+read(name)+'</script>');
const licenses='\n<!--\n'+read('manrope-license.txt')+'\n'+read('lucide-license.txt')+'\n-->';
writeFileSync(new URL('./VoxelSeam.html',import.meta.url),doc+licenses);

// Keep the offline cache in sync with the same files shipped to Pages.
const assets=readdirSync(path('')).filter(file=>file!=='sw.js'&&/\.(?:html|css|js|webmanifest|svg|png|woff2|webp)$/.test(file)).sort();
const hash=createHash('sha256');
for(const file of assets)hash.update(file).update('\0').update(readFileSync(path(file)));
const version=hash.digest('hex').slice(0,16);
const worker=read('sw.js');
const next=worker.replace(/const cacheName=prefix\+'[^']+';/, "const cacheName=prefix+'"+version+"';")
 .replace(/const files=\[[\s\S]*?\];/, 'const files='+JSON.stringify(assets,null,1)+';');
if(next!==worker)writeFileSync(path('sw.js'),next);
