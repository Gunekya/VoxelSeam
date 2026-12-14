# VoxelSeam — Minecraft Skin Editor

**Draw a skin, try on an outfit, and check the seams while the model walks.** VoxelSeam is a browser-based pixel editor for Minecraft Java skins. It opens modern 64 × 64 and legacy 64 × 32 PNGs and exports a 64 × 64 PNG.

[Quick start](#quick-start) · [Controls](#controls) · [Development](#development) · [Russian](#по-русски)

[**Open VoxelSeam in your browser**](https://gunekya.github.io/VoxelSeam/) · [Download the portable ZIP](https://github.com/Gunekya/VoxelSeam/releases/latest/download/VoxelSeam.zip)

![VoxelSeam showing a purple hoodie on a slim 3D model, drawing tools and a color palette](docs/voxelseam.png)

## Quick start

1. Unzip the portable package and open **VoxelSeam.html** in a modern browser. If you have the source code only, see [Development](#development).
2. Pick **New** for a template, **Open** for a file or Java username, or **Search** to browse public skins.
3. Choose **Slim** or **Classic** arms. Use the same model when equipping the exported skin.
4. Save your work with **Download PNG**. The editor runs offline. Online search requires a connection.

Use the gear in the header to switch between English and Russian. Pick one of eight colors or enter a custom hex value. The theme changes the interface only.

## Three things to try

- **Move a face to a new outfit.** Choose **My patches → From skin → Whole part → Head**. Save it, open another skin, then apply your patch. You can transfer both layers or only the hair and accessories on the outer layer.
- **Draw a stripe around a sleeve.** Turn on **Wrap seams** and drag past a face edge. The stroke stays on the same arm. Switch to **2D layout** to see how the pixels meet, then use **Motion** to check the moving model.
- **Build a palette from a photo.** Drop a reference into the editor and select **From photo**. Choose 3–14 colors, recolor the outfit, then try the four editable shading presets. The dark-tone guard protects pixels up to 15% brightness.

## Install VoxelSeam

On [GitHub Pages](https://gunekya.github.io/VoxelSeam/), choose **Install VoxelSeam** at the top of the editor. Your browser will open an installation prompt or the editor will show instructions for your device. If you dismiss the strip with ×, you can still install from **Settings**.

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
| Create a checkpoint | Ctrl + Shift + S |
| Download PNG | Ctrl + S |

## Storage and online features

The gallery, checkpoints, palettes, patches and preferences live in browser storage. A different browser, profile, site or file location can have a separate library. Clearing browser data can remove saved work. Keep a PNG backup.

A PNG includes the pixel layers and enabled shading. It does not carry project history, the patch library or editable shading settings. Scene lighting and backgrounds are preview effects.

| Feature | What leaves the browser |
| --- | --- |
| Drawing and photo palettes | Nothing is uploaded |
| Search | The tag goes to [MineSkin](https://docs.mineskin.org/docs/mineskin-api/get-a-list-of-skins/). The browser fetches public PNGs from textures.minecraft.net. |
| Search NameMC | Opens the matching [NameMC tag page](https://namemc.com/minecraft-skins/tag) in a new tab. Download a PNG there and drop it into Search. |
| Username lookup | [MineTools](https://minetools.eu/) receives the username and [MCHeads](https://mc-heads.net/) receives the player ID. |

Public results are supplied by third parties. Availability and rate limits vary. Check the original creator’s permissions before reusing or sharing skins.

## Development

VoxelSeam uses HTML, CSS, JavaScript and Canvas. No package installation is required. Serve the static files locally from the project root with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost:8080](http://127.0.0.1:8080/). To rebuild the standalone HTML with Node.js, run the following command from the project root. It replaces the generated file.

```sh
node build.mjs
```

For GitHub Pages, publish the contents of `dist/` at `https://gunekya.github.io/VoxelSeam/`. The installation prompt and service worker only start on that URL or its `index.html`. Before pushing changes, run `node build.mjs` and commit the generated `VoxelSeam.html` and `dist/sw.js`. The build updates the offline asset list and cache version from the file contents. Close old editor tabs to let a waiting worker activate.

- `dist/model.js` and `dist/editor.js` handle face coordinates, projection and drawing.
- `dist/library.js`, `dist/patches.js` and `dist/transfer.js` handle local projects and reusable artwork.
- `dist/catalog.js` connects public search. `dist/language.js` and `dist/settings.js` provide translation and theme controls.
- `dist/adjust.js`, `dist/motion.js`, `dist/blocks.js` and `dist/worlds.js` implement shading, motion and scenes.

## Credits

[Manrope](dist/manrope-license.txt) · [Lucide](dist/lucide-license.txt) · [Small Cave](https://polyhaven.com/a/small_cave), [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) and [Sunset Forest](https://polyhaven.com/a/sunset_forest) from [Poly Haven](https://polyhaven.com/license) (CC0).

The city panorama uses [Littlest Tokyo](https://sketchfab.com/models/94b24a60dc1b48248de50bf087c0f042) by Glen Fox (glenatron), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The buildings were duplicated, rotated and rendered as a panoramic streetscape.

VoxelSeam is an independent project. It is not affiliated with Mojang or Microsoft.

## По-русски

[**Открыть VoxelSeam в браузере**](https://gunekya.github.io/VoxelSeam/) · [Скачать ZIP](https://github.com/Gunekya/VoxelSeam/releases/latest/download/VoxelSeam.zip)

В браузере можно рисовать сразу. Для работы без интернета распакуй архив и открой **VoxelSeam.html**. В шестерёнке справа вверху можно сменить язык и цвет интерфейса. Для запуска из исходников см. [Development](#development).

- **На телефоне** рисуй одним пальцем. Двумя пальцами можно сдвигать и масштабировать вид. Нажми «Установить VoxelSeam» вверху страницы. Откроется окно установки или инструкция для твоего устройства. Если ты скрыл кнопку крестиком, она останется в настройках.
- **Заливка** → «Цвет» меняет соседние пиксели одного цвета. «Сторона» закрашивает всю выбранную грань текущего слоя, включая прозрачные пиксели.
- **Свет и тень** → «Свет» осветляет, «Тень» затемняет. На телефоне переключатели находятся внизу экрана. Чтобы переименовать скин, нажми на имя вверху панели инструментов.
- **Поиск** показывает общедоступные скины MineSkin. Попробуй «худи» или «кот». Переключатель **Только Slim** оставит загруженные модели с узкими руками. NameMC открывается отдельно, скачанный PNG можно перетащить в поиск.
- **Мои нашивки** сохраняют выделенный узор или часть тела целиком. **Перенос тела** позволяет примерить чужой костюм на свой скин.
- Включи **Через шов**, чтобы провести линию вокруг рукава. В **Движении** проверь, как выглядит скин при ходьбе или беге.
- **Ctrl + Shift + S** создаёт контрольную точку. **Ctrl + S** сохраняет PNG. История и нашивки остаются в текущем браузере, поэтому для переноса рисунка на другой компьютер сохрани PNG.
