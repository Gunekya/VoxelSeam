import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const version=JSON.parse(readFileSync(new URL('./package.json',import.meta.url))).version;
const site='https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/';
const repo='https://github.com/Gunekya/VoxelSeam-Minecraft-Skin-Editor';
const dir=new URL('./dist/',import.meta.url);
const description='Free Minecraft skin maker for 64x64 and 128x128 PNGs. Paint across seams in 3D or 2D, transfer outfits and save layered projects offline.';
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
 const title=ru?'Редактор скинов Майнкрафт онлайн бесплатно — VoxelSeam':'Free Online Minecraft Skin Maker – VoxelSeam Guide';
 const desc=ru?'Создай скин Майнкрафт онлайн бесплатно на телефоне или ПК: рисование в 3D, HD 128×128, перенос одежды и экспорт PNG для Java.':'Create and edit Minecraft skins online for free on desktop or mobile. Learn 3D painting, HD 128×128 skins, outfit transfer and Java PNG export.';
 const tips=ru?[
  ['Выбери модель','Выбери Slim для узких рук или Classic для широких. При загрузке скина в игру укажи ту же модель. Можно открыть и старый PNG 64 × 32.'],
  ['64 × 64 или 128 × 128?','Для Minecraft Java выбери 64 × 64. Для тонких деталей открой «Создать» → «Размер скина» → 128 × 128 или перетащи HD-скин. У рукава Slim будет 6 пикселей по ширине вместо 3.'],
  ['Подготовь копию для Java','Открой «Скачать», выбери PNG 64 × 64 и проверь рисунок спереди и сзади. Тонкие линии могут исчезнуть. В проекте останется исходная детализация. Чтобы изменить все слои, открой «Настройки» → «Размер проекта».'],
  ['Проведи полосу через шов','Включи «Через шов» и проведи кистью за край рукава. Разверни модель и проверь полосу. В Pro → Швы можно увидеть контрастные стыки, проверить прозрачность основы и посмотреть результат сглаживания.'],
  ['Примерь костюм','Нажми «Перенести костюм», выбери второй PNG или образец, отметь нужные части и сохрани кисти рук. Чтобы оставить свой значок на куртке, заранее выдели его в Pro. Сравни оба варианта перед переносом.'],
  ['Сохрани исходник','В меню «Скачать» выбери проект .voxelseam со слоями, фото и контрольными точками. Для игры скачай PNG 64 × 64. В архиве для автономной работы открой VoxelSeam.html.']
 ]:[
  ['Choose the right arms','Pick Slim for narrow arms or Classic for wide arms. Choose the same model when you equip your skin. You can also drop a legacy 64 × 32 PNG into the editor.'],
  ['64 × 64 or 128 × 128?','Choose 64 × 64 for Minecraft Java. For finer details, choose New → Skin resolution → 128 × 128 or drop an HD skin into the editor. Each Slim sleeve is now six pixels wide instead of three.'],
  ['Export a Java copy','Select Download → PNG → 64 × 64 and inspect the front and back previews. Thin lines can disappear. The HD project keeps every detail. To resize all layers, choose Settings → Project resolution.'],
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
<main><section><small>MINECRAFT SKINS　 /　 V${version}</small>
<h1>${ru?'Бесплатный 3D-редактор скинов Майнкрафт онлайн':'Free online 3D Minecraft skin maker'}</h1>
<p>${desc}</p>
<a class="go" href="../?lang=${lang}">${ru?'Открыть редактор':'Launch editor'} →</a>
<a href="${repo}/releases/latest/download/VoxelSeam.zip">${ru?'Скачать ZIP':'Download ZIP'}</a></section>
<img class="hero" src="../media/voxelseam.png" width="1366" height="860" alt="${ru?'Модель Slim в сиреневом худи, инструменты рисования и палитра':'Slim model wearing a purple hoodie with brush tools and color palette'}">
<article>${tips.map(([heading,body],i)=>`<div><small>0${i+1}</small><h2>${heading}</h2><p>${body}</p></div>`).join('')}</article>
${ru?`<section><h2>Как создать скин Майнкрафт на телефоне</h2><p>Открой редактор в мобильном браузере, выбери «Создать» и модель Slim или Classic. Рисуй одним пальцем, вращай модель перетаскиванием фона, масштабируй двумя пальцами. Открой «Цвет и слои», чтобы переключаться между основой и одеждой. Скачай PNG через меню «Скачать».</p><h2>Как редактировать HD-скин 128×128</h2><p>Открой PNG или создай проект 128×128. Сохрани исходник в формате .voxelseam со слоями. Для Minecraft Java экспортируй отдельную копию 64×64 и проверь мелкие детали. Поддержка HD-скинов в игре зависит от конкретной версии и способа импорта.</p><h2>Можно ли пользоваться редактором без интернета?</h2><p>Да. Открой сайт онлайн для кеширования или скачай портативный ZIP. Поиск скинов и импорт по нику требуют подключения.</p><a class="go" href="../?lang=ru">Создать свой скин →</a></section>`:`<section><h2>How to make a Minecraft skin on your phone</h2><p>Open the editor in your mobile browser, choose New and select Slim or Classic arms. Paint with one finger, drag the background to rotate and pinch to zoom. Use Color &amp; layers to switch between the base and clothing. Download your PNG from the Download menu.</p><h2>How to edit an HD 128×128 Minecraft skin</h2><p>Open a PNG or start a 128×128 project. Save a .voxelseam project to preserve editable layers. Export a separate 64×64 PNG for Minecraft Java and inspect fine details. HD skin compatibility depends on the game edition and import method.</p><h2>Can I edit skins offline?</h2><p>Yes. Open the site online to cache it, or download the portable ZIP. Online skin search and username lookup still require a connection.</p><a class="go" href="../?lang=en">Create your skin →</a></section>`}
${ru?`<section id="layers-and-outfits"><h2>Редактор скинов Майнкрафт со слоями и симметрией</h2><p>Рисуй прямо на 3D-модели игрока или редактируй плоскую 2D-развёртку. Используй отдельные слои для волос, одежды и теней: их можно перемещать, блокировать, дублировать и объединять. Зеркальное рисование, выделение, градиенты и текстурные кисти помогают создавать аккуратный пиксель-арт.</p><h2>Как поменять одежду на скине Майнкрафт</h2><p>Открой свой скин и выбери «Перенести костюм». Выбери второй скин или готовый образец, отметь нужные части, сравни результат и примени перенос. Защити выделением детали, которые хочешь сохранить, например значок или кисти рук. Часто используемые детали можно сохранять как патчи.</p><h2>Как изменить готовый скин Майнкрафт</h2><p>Импортируй PNG или найди скин по нику игрока Java Edition через меню «Открыть». Выбери Classic (Steve) или Slim (Alex), отредактируй основу и внешний слой, затем скачай PNG. Проект .voxelseam сохраняет редактируемые слои и контрольные точки. Для Minecraft Java используй PNG 64×64; поддержка HD-скинов в Bedrock зависит от платформы и способа импорта.</p><h2>Как проверить стыки скина перед экспортом</h2><p>Включи рисование через шов, чтобы продолжить линию на соседней грани. В Pro → Швы проверь прозрачность основы и резкие перепады цвета, а затем посмотри на скин в движении.</p><a class="go" href="../?lang=ru">Открыть бесплатный редактор скинов →</a></section>`:`<section id="layers-and-outfits"><h2>Minecraft skin editor with layers and symmetry</h2><p>Paint directly on the 3D player model or edit the flat 2D texture. Use separate paint layers for hair, clothing and shading, then reorder, lock, duplicate or merge them. Mirror painting, selections, gradients and textured brushes help you make consistent pixel art without repainting the entire skin.</p><h2>How to change clothes on a Minecraft skin</h2><p>Open your skin and choose Transfer outfit. Select a second skin or a sample outfit, choose the parts to transfer, compare the result and apply it. Use a protected selection to preserve details such as a badge or hands. Save frequently used designs as reusable patches.</p><h2>How to edit an existing Minecraft skin</h2><p>Import a PNG or use Open to look up a Java Edition username. Choose Classic (Steve) or Slim (Alex), edit the base and outer layers, and export the finished PNG. Your saved .voxelseam project keeps editable layers and checkpoints. For Minecraft Java use a 64×64 PNG; HD skin import support in Bedrock depends on the platform and import method.</p><h2>How to check skin seams before exporting</h2><p>Enable Wrap seams to continue a stroke across adjacent faces. Open Pro → Seams to inspect transparent base pixels and abrupt color changes, then use the motion preview to check how the design looks while the model moves.</p><a class="go" href="../?lang=en">Open the free Minecraft skin editor →</a></section>`}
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
