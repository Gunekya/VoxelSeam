import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const version=JSON.parse(readFileSync(new URL('./package.json',import.meta.url))).version;
const site='https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/';
const repo='https://github.com/Gunekya/VoxelSeam-Minecraft-Skin-Editor';
const dir=new URL('./dist/',import.meta.url);
const description='Create Minecraft Java skins in 3D and 2D with a free, open-source editor. Paint across seams, transfer outfits, preview animations and save projects offline.';
function metadata(path='',title='VoxelSeam — Free 3D Minecraft Skin Editor',text=description){
 const link=site+path;
 const schema={'@context':'https://schema.org','@type':'WebApplication',name:'VoxelSeam',
  alternateName:'VoxelSeam Minecraft Skin Editor',url:site,description,applicationCategory:'DesignApplication',
  operatingSystem:'Any',browserRequirements:'JavaScript enabled',softwareVersion:version,
  isAccessibleForFree:true,inLanguage:['en','ru'],license:repo+'/blob/main/LICENSE',
  screenshot:site+'media/voxelseam.png',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}};
 return `<title>${title}</title>
<meta name="description" content="${text}">
<meta name="application-version" content="${version}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${link}">
<meta property="og:url" content="${link}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:image" content="${site}media/voxelseam.png">
<meta name="twitter:card" content="summary_large_image">
${path?`<link rel="alternate" hreflang="en" href="${site}about/">
<link rel="alternate" hreflang="ru" href="${site}ru/">
<link rel="alternate" hreflang="x-default" href="${site}about/">`:`<script type="application/ld+json">${JSON.stringify(schema)}</script>`}`;
}
const home=new URL('index.html',dir);
const html=readFileSync(home,'utf8').replace(/<!-- metadata -->[\s\S]*?<!-- \/metadata -->/,'<!-- metadata -->\n'+metadata()+'\n<!-- /metadata -->');
writeFileSync(home,html);
for(const ru of [false,true]){
 const path=ru?'ru/':'about/',lang=ru?'ru':'en';
 const title=ru?'VoxelSeam — бесплатный 3D-редактор скинов Minecraft':'Make a Minecraft skin in VoxelSeam — Editor guide';
 const desc=ru?'Рисуй прямо на модели, переноси одежду, сохраняй скины Minecraft Java со слоями и работай без интернета. Без регистрации.':description;
 const tips=ru?[
  ['Выбери модель','Начни с шаблона или перетащи PNG размером 64 × 64 или 64 × 32. У Slim рукав шириной в три пикселя, у Classic — в четыре. Выбери тот же тип при загрузке скина в игру.'],
  ['Проведи полосу через шов','Включи «Через шов» и проведи кистью за край рукава. Разверни модель и проверь полосу. В Pro → Швы можно увидеть контрастные стыки, проверить прозрачность основы и посмотреть результат сглаживания.'],
  ['Примерь костюм','Нажми «Перенести костюм», выбери второй PNG или образец, отметь нужные части и сохрани кисти рук. Чтобы оставить свой значок на куртке, заранее выдели его в Pro. Сравни оба варианта перед переносом.'],
  ['Сохрани исходник','В меню «Скачать» выбери проект .voxelseam со слоями, фото и контрольными точками. Для игры скачай PNG 64 × 64. В архиве для автономной работы открой VoxelSeam.html.']
 ]:[
  ['Choose the right arms','Start from a template or drop a 64 × 64 or legacy 64 × 32 PNG. Slim arms are three pixels wide and Classic arms are four. Pick the same model in Minecraft Java Edition.'],
  ['Wrap a stripe around a sleeve','Turn on Wrap seams and drag the brush past the edge. Rotate the model to check the stripe. Pro → Seams highlights high contrast edges and transparent base pixels. Preview blending before you apply it.'],
  ['Try on an outfit','Open Transfer outfit, choose a sample or another PNG and select the parts to bring over. Keep your hands or protect a badge by selecting it in Pro first. Compare both looks before applying.'],
  ['Keep an editable copy','Choose Download → Download .voxelseam project to keep layers, photo and checkpoints. Export a 64 × 64 PNG for the game. For a portable offline editor, unzip the archive and open VoxelSeam.html.']
 ];
 mkdirSync(new URL(path,dir),{recursive:true});
 writeFileSync(new URL(path+'index.html',dir),`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${metadata(path,title,desc)}
<link rel="icon" href="../logo.svg"><link rel="stylesheet" href="../media/guide.css"></head>
<body><header><img src="../logo.svg" width="36" height="36" alt=""><b>VoxelSeam</b>
<a href="../${ru?'about':'ru'}/" lang="${ru?'en':'ru'}">${ru?'English':'Русский'}</a><a href="${repo}">GitHub ↗</a></header>
<main><section><small>MINECRAFT JAVA EDITION　 /　 V${version}</small>
<h1>${ru?'Редактор скинов Minecraft в 3D':'Paint your Minecraft skin in 3D'}</h1>
<p>${desc}</p>
<a class="go" href="../?lang=${lang}">${ru?'Открыть редактор':'Launch editor'} →</a>
<a href="${repo}/releases/latest/download/VoxelSeam.zip">${ru?'Скачать ZIP':'Download ZIP'}</a></section>
<img class="hero" src="../media/voxelseam.png" width="1366" height="860" alt="${ru?'Модель Slim в сиреневом худи, инструменты рисования и палитра':'Slim model wearing a purple hoodie with brush tools and color palette'}">
<article>${tips.map(([heading,body],i)=>`<div><small>0${i+1}</small><h2>${heading}</h2><p>${body}</p></div>`).join('')}</article>
<footer>${ru?'Рисунки и фото обрабатываются на устройстве. Поиск и импорт по нику обращаются к сторонним сервисам.':'Artwork and reference images stay on your device. Online search and username lookup use external services.'} <a href="${repo}#storage-and-online-features">${ru?'Подробнее':'Privacy details'}</a> · MIT</footer></main></body></html>\n`);
}
writeFileSync(new URL('sitemap.xml',dir),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['','about/','ru/'].map(path=>'<url><loc>'+site+path+'</loc></url>').join('\n')}
</urlset>\n`);
writeFileSync(new URL('llms.txt',dir),`# VoxelSeam

> ${description}

- [Editor](${site})
- [Quick start](${site}about/)
- [Инструкция](${site}ru/)
- [Code and privacy](${repo})
- [Releases](${repo}/releases)
`);
