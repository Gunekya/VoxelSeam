# VoxelSeam — Free 3D Minecraft Skin Editor

**Draw a skin, try on an outfit, and check the seams while the model walks.** VoxelSeam is a free, open-source Minecraft skin maker for desktop and mobile browsers. Paint in 3D or on the 2D layout, reuse patches and transfer outfits, even offline. Open 64×64, 128×128 HD and legacy 64×32 skins. Export PNGs at 64×64 for Java Edition or 128×128 for HD workflows.

[Minecraft skin editing guide](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/about/) · [Quick start](#quick-start) · [Controls](#controls) · [Development](#development) · [Редактор скинов Майнкрафт — инструкция](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/ru/) · [Russian README](#по-русски)

[**Open VoxelSeam in your browser**](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/) · [Download the portable ZIP](https://github.com/Gunekya/VoxelSeam-Minecraft-Skin-Editor/releases/latest/download/VoxelSeam.zip)

> ⭐ I’ll release the next VoxelSeam update when this repository reaches **100 stars** on GitHub.

![VoxelSeam showing a purple hoodie on a slim 3D model, drawing tools and a color palette](docs/voxelseam.png)

## What makes VoxelSeam different?

- **3D and 2D skin painting:** edit Classic (Steve) and Slim (Alex) player models directly, with mirror painting, gradients and textured brushes.
- **Layers and selections:** organize hair, clothes and shading on separate paint layers, with selection and transformation tools.
- **Outfit transfer and reusable patches:** change clothes on an existing Minecraft skin without redrawing the whole character.
- **Seam-aware painting:** draw across adjacent faces, inspect seam warnings and preview your skin in motion.
- **Desktop and mobile:** free browser-based editing, offline use and PNG export; no account needed for drawing.

Read the [layer, outfit and seam editing guide](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/about/#layers-and-outfits) for examples. For Java Edition, export a 64×64 PNG; HD skin compatibility depends on the edition, platform and import method.

## Skin sizes

- **New → Skin resolution** starts a 64×64 or 128×128 skin. Slim arms are 3 or 6 pixels wide, Classic arms are 4 or 8.
- **Settings → Project resolution** resizes all layers. Undo immediately to recover fine detail after downsizing. Save a .voxelseam file before changing resolution if you plan to keep both versions.
- **Download → PNG → 64 × 64** creates a Java copy without resizing your HD project. Check the front and back previews for missing one-pixel details.

## Quick start

1. Open the editor in your browser, or unzip the portable package and open **VoxelSeam.html** in a modern browser. If you have the source code only, see [Development](#development).
2. Pick **New** for a template, **Open** for a file or Java username, or **Search** to browse public skins.
3. Choose **Slim** or **Classic** arms. Use the same model when equipping the exported skin.
4. Pick a color and draw directly on the model. On a phone, use **Color & layers**. Select **Base** to see under the clothing. Choose **Outer** to bring it back.
5. For Minecraft, choose **Download → Download PNG**. To keep editing later, choose **Download → Download .voxelseam project**. The editor works offline. Online search requires a connection.

To try on clothes, choose **Transfer outfit → Try a sample** or select another skin. On a phone, start in **Menu**. Compare **Before** and **After**, then choose **Apply outfit**. Undo restores your previous look.

Use the gear in the header to switch between English and Russian. Pick one of eight colors or enter a custom hex value. The theme changes the interface only.

## Technical Update · 0.1.1

**Pro** opens beside the model on desktop. On phones, tap **Pro** on the toolbar. The panel sits below the canvas in portrait and beside it on wider screens. You can draw, erase and switch tools without closing the panel.

- **Draw** shows shapes and six brush textures. Choose a sample to activate its brush. On phones, **Textures** jumps to the samples and **Shapes** takes you back.
- Open the settings for the current tool to change brush size, opacity, gradient steps or the second color. Use the star to pin the current command or texture beside the canvas.
- Press **Ctrl + K**, type a tool or material name such as **Fabric**, then press Enter. Escape clears a query first, then closes the panel. **B** selects the pencil with its last texture. Pick **Plain** to paint solid colors.

| Workspace | Try this |
| --- | --- |
| Draw | Pick a second color for a linear or radial gradient. Try fabric, metal, leather, noise or dithering. Save a brush preset or pin the active drawing command with ★. |
| Layers | Add, rename, lock, duplicate, reorder or merge paint layers. Give layers the same group name to toggle visibility or lock together. Collapse, duplicate, move or merge a group from its row. Each paint layer covers both Minecraft texture layers. |
| Select | Outline visible pixels with a rectangle or lasso, or use the wand. Copy with Ctrl + C and paste with Ctrl + V, then click the destination. Preview the size, offset, rotation and reflection on the PNG grid. Protect the selection when transferring an outfit. |
| Seams | Check for transparent base pixels and contrast across face boundaries. Preview the blend before applying it to painted pairs. Intentional stripes can trigger warnings. |
| Workspace | Toggle project tabs, a wide 3D view beside 2D, a left-handed layout, finger rotation while using a pen, or the light theme. Reassign the six main tools and resize desktop panels. Enable Floating panels on wide screens to drag them. |

Use **Gallery → ★ Outfits** to find starred skins. Choose **Compare** on another skin in Gallery or a saved checkpoint to rotate both looks together, highlight changes or create a variant. **Motion** can rotate the model, export a PNG frame, create a looping GIF or record a five-second WebM in compatible browsers.

## Plugins

Choose **Pro → Plugins** (the puzzle button) or **Settings → Plugins**. Install Aurora or Sandstone to try a patterned brush, a color effect and a palette. Effects have an interactive preview and respect the current selection. Press Ctrl + Z to undo an applied effect.

Import, export, disable or remove local JSON plugins. API 1 accepts data only and works offline. Save each plugin separately to transfer it to another browser. [Create a plugin](docs/plugins.md) · [Prism example](docs/prism.json)

## MCP integration

Use **Settings → MCP** to pair a local AI client with the current skin. Ask for a 3D preview, an analysis of colors and seams, an effect or a JSON plugin. Review proposals before applying them. The optional [stdio server](mcp/server.mjs) runs on the same computer. [Setup and privacy](docs/mcp.md)

## Three things to try

| Wrap a sleeve | Transfer an outfit | Preview motion |
| --- | --- | --- |
| ![Painting across a sleeve seam and rotating the model](docs/seam.gif) | ![Before and after transferring a mint hoodie](docs/suit.gif) | ![Walking preview of the mint hoodie](docs/motion.gif) |


- **Move a face to a new outfit.** Choose **My patches → From skin → Whole part → Head**. Save it, open another skin, then apply your patch. You can transfer both layers or only the hair and accessories on the outer layer.
- **Draw a stripe around a sleeve.** Turn on **Wrap seams** and drag past a face edge. The stroke stays on the same arm. Switch to **2D layout** to see how the pixels meet, then use **Motion** to check the moving model.
- **Build a palette from a photo.** Drop a reference into the editor and select **From photo**. Choose 3–14 colors, recolor the outfit, then try the four editable shading presets. The dark-tone guard protects pixels up to 15% brightness.

## Install VoxelSeam

On [GitHub Pages](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/), choose **Install VoxelSeam** at the top of the editor. Your browser will open an installation prompt or the editor will show instructions for your device. If you dismiss the strip with ×, you can still install from **Settings**.

Open the editor online once to cache the editor and its scenes. Online searches still need a connection.

Draw with one finger. Drag the background to rotate the model. Pinch to zoom or move two fingers together to pan in 3D and 2D.

## Controls

On a phone, open **Tools** and pick **Fill** or **Light & shade**. The mode buttons appear at the bottom of the screen. On a computer, they appear under the tools.

- **Color** fills connected pixels of the same color on one face. **Face** fills that entire face on the selected layer, including transparent pixels. Mirror also applies the fill to the reflected area.
- **Light** brightens painted pixels. **Shade** darkens them. For an empty outer layer, select **Base** in the color panel first.
- Tap the name at the top of **Tools** to rename your skin on a phone.

| Action | Shortcut |
| --- | --- |
| Pencil, eraser, fill, eyedropper | B, E, F, I |
| Lighten or darken | D, then choose Light or Shade. Hold Shift to darken temporarily |
| Pick a color | Ctrl + click or Alt + click |
| Rotate, pan, zoom | Right drag in 3D, Space + drag, scroll |
| Mirror, grid, reset view | M, G, R |
| Undo, redo | Ctrl + Z or Ctrl + right-click, Ctrl + Y |
| Open History to create a checkpoint | Ctrl + Shift + S |
| Open Download | Ctrl + S |
| Jump to drawing on first launch | Tab, then Enter |
| Move the cursor and paint | Arrow keys, then Space |
| Rotate in 3D or pan in 2D | Shift + arrow keys |
| Select a rectangle with the Rectangle selection tool | Space, arrow keys, Space |

## Storage and online features

**Download → Download .voxelseam project** saves a versioned `.voxelseam` file with paint layers, model type, editable shading, custom colors, checkpoints, linked patches and the current reference image. Remove private photos before sharing. **Gallery → Back up library** also includes unused patches and projects in Trash. Opening a file creates copies. Import is limited to 128 MiB. Checkpoints store art, model and shading. The undo stack lasts for the current editing session.

The gallery uses IndexedDB. On first launch the editor copies legacy projects and patches from localStorage on the same origin. It leaves the old records intact. Settings stay in localStorage. Green on the gallery button means saved, amber means writing. A red warning means you should download your work before leaving. References accept PNG, JPEG or WebP up to 16 MiB, 16 megapixels and 8192 pixels per side. The stored reference is scaled to at most 1280 pixels on its longest side.

A different browser, profile, site or file location can have a separate library. Clearing browser data can remove saved work. Keep a project backup.

A PNG includes the pixel layers and enabled shading. It does not carry project history, the patch library or editable shading settings. Scene lighting and backgrounds are preview effects.

| Feature | What leaves the browser |
| --- | --- |
| Drawing and photo palettes | Nothing is uploaded |
| Search | The tag goes to [MineSkin](https://docs.mineskin.org/docs/mineskin-api/get-a-list-of-skins/). The browser fetches public PNGs from textures.minecraft.net. |
| Search NameMC | Opens the matching [NameMC tag page](https://namemc.com/minecraft-skins/tag) in a new tab. Download a PNG there and drop it into Search. |
| Username lookup | [MineTools](https://minetools.eu/) receives the username and [MCHeads](https://mc-heads.net/) receives the player ID. |

Public results are supplied by third parties. Availability and rate limits vary. Check the original creator’s permissions before reusing or sharing skins.

[Проверка интерфейса 0.1.1 и результаты повторных прогонов](docs/ux-review-ru.md)

## Development

VoxelSeam uses HTML, CSS, JavaScript and Canvas. Running and building the editor require no npm dependencies. Serve the static files locally from the project root with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost:8080](http://127.0.0.1:8080/). To rebuild the standalone HTML with Node.js, run the following command from the project root. It replaces the generated file.

```sh
node build.mjs
```

For tests and browser setup see [Contributing](CONTRIBUTING.md). The build uses the version in `package.json` for metadata and the English and Russian guides.

For GitHub Pages, publish the contents of `dist/` at `https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/`. The installation prompt and service worker only start on that URL or its `index.html`. Before pushing changes, run `node build.mjs` and commit the generated HTML, guides and `dist/sw.js`. The build updates the offline asset list and cache version from the file contents. Close old editor tabs to let a waiting worker activate.

- `dist/model.js` and `dist/editor.js` handle face coordinates, projection and drawing.
- `dist/library.js`, `dist/patches.js` and `dist/transfer.js` handle local projects and reusable artwork.
- `dist/catalog.js` connects public search. `dist/language.js` and `dist/settings.js` provide translation and theme controls.
- `dist/adjust.js`, `dist/motion.js`, `dist/blocks.js` and `dist/worlds.js` implement shading, motion and scenes.

## Credits

[Manrope](dist/manrope-license.txt) · [Lucide](dist/lucide-license.txt) · [Small Cave](https://polyhaven.com/a/small_cave), [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) and [Sunset Forest](https://polyhaven.com/a/sunset_forest) from [Poly Haven](https://polyhaven.com/license) (CC0).

The city panorama uses [Littlest Tokyo](https://sketchfab.com/models/94b24a60dc1b48248de50bf087c0f042) by Glen Fox (glenatron), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The buildings were duplicated, rotated and rendered as a panoramic streetscape.

VoxelSeam is an independent project. It is not affiliated with Mojang or Microsoft.

## По-русски

VoxelSeam — бесплатный редактор скинов Майнкрафт для компьютера и телефона. Рисуй прямо на модели или на развёртке, переноси одежду между скинами и сохраняй проекты со слоями без регистрации.

> ⭐ Когда репозиторий наберёт **100 звёзд** на GitHub, я выпущу следующее обновление VoxelSeam.

**Создать → Размер скина** позволяет выбрать 64 × 64 или 128 × 128. Для готового скина есть **Настройки → Размер проекта**. Если нужна только копия для Java, выбери **Скачать → PNG → 64 × 64**. Проверь тонкие линии на предпросмотре. HD-проект сохранит все детали.

[**Открыть VoxelSeam в браузере**](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/) · [Скачать ZIP](https://github.com/Gunekya/VoxelSeam-Minecraft-Skin-Editor/releases/latest/download/VoxelSeam.zip)

[Краткое руководство](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/ru/)

**Настройки → MCP** подключает локальный ИИ-клиент к открытому скину. Можно запросить анализ цветов и швов, вид спереди и сзади, эффект или плагин. Ты решаешь, принимать ли предложение. [Установка и доступ к данным](docs/mcp.md#по-русски)

**Плагины** доступны через значок пазла в Pro и через настройки. Установи «Северное сияние» или «Песчаник», попробуй текстурную кисть, примерь эффект на модели и добавь палитру. Свой JSON можно перетащить в окно плагинов. [Как создать плагин](docs/plugins.md#по-русски) · [Пример «Призма»](docs/prism.json)

Открой **Инструменты → Pro** или нажми **Ctrl + K**. На телефоне выбери **Pro** на панели. Рисовать и стирать можно прямо при открытой панели. Нажми «Текстуры», чтобы перейти к образцам, или найди «Ткань» через Ctrl + K. Звёздочка закрепляет выбранный инструмент или текстуру рядом с холстом. Там доступны рабочие слои, выделение, градиенты, кисти и проверка швов. В разделе **Панели** можно включить вкладки проектов, широкий 3D-вид, режим для левшей и настройку клавиш.

В браузере можно рисовать сразу. Для работы без интернета распакуй архив и открой **VoxelSeam.html**. В шестерёнке справа вверху можно сменить язык и цвет интерфейса. Для запуска из исходников см. [Development](#development).

- **На телефоне** рисуй одним пальцем. Двумя пальцами можно сдвигать и масштабировать вид. Нажми «Установить VoxelSeam» вверху страницы. Откроется окно установки или инструкция для твоего устройства. Если ты скрыл кнопку крестиком, она останется в настройках.
- **Заливка** → «Цвет» меняет соседние пиксели одного цвета. «Сторона» закрашивает всю выбранную грань текущего слоя, включая прозрачные пиксели.
- **Свет и тень** → «Свет» осветляет, «Тень» затемняет. На телефоне переключатели находятся внизу экрана. Чтобы переименовать скин, нажми на имя вверху панели инструментов.
- **Поиск** показывает общедоступные скины MineSkin. Попробуй «худи» или «кот». Переключатель **Только Slim** оставит загруженные модели с узкими руками. NameMC открывается отдельно, скачанный PNG можно перетащить в поиск.
- **Мои нашивки** сохраняют выделенный узор или часть тела целиком. В «Перенести костюм» нажми «Примерить образец» или открой второй PNG. Сравни «До» и «После», затем нажми «Надеть костюм». На телефоне начни с «Меню».
- В галерее нажми **Сравнить** на другом скине, чтобы подсветить отличия или сделать отдельный вариант. Во вкладке движения можно сохранить GIF.
- Включи **Через шов**, чтобы провести линию вокруг рукава. В **Движении** проверь, как выглядит скин при ходьбе или беге.
- **Ctrl + Shift + S** открывает историю, где можно создать контрольную точку. **Ctrl + S** открывает окно скачивания. Выбери **Скачать → Скачать проект .voxelseam**, чтобы сохранить слои, палитру, тени, нашивки, фото и контрольные точки в файле `.voxelseam`. Перед отправкой удали личные фото из проекта. **Вся библиотека ↓** включает и корзину. При импорте создаются копии.
