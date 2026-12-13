// Bundle local assets so the editor also runs by opening a single HTML file.
import {readFileSync, writeFileSync} from 'node:fs';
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
