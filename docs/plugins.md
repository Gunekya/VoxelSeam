# VoxelSeam plugins · API 1

[По-русски](#по-русски) · [Try the editor](https://gunekya.github.io/VoxelSeam-Minecraft-Skin-Editor/) · [Example JSON](prism.json)

## Try a plugin

1. Open **Pro → Plugins** using the puzzle button, or open **Settings → Plugins**. Choose **Install** on Aurora.
2. Select **Scales** and paint with your own color. Find this brush again in Pro under **Brush textures**. Change its intensity in Brush settings. **Plain** returns to solid color.
3. Choose **Polar glow** and drag the model to rotate it. Try **Except head**, adjust strength and compare **Before** with **After**. Apply once. Ctrl + Z undoes the entire effect.
4. **Add colors** puts the palette at the front of the current project's colors and selects the first shade. It leaves artwork unchanged.

Plugins are local to this browser and origin. They need no network. Use the download arrow beside the plugin name to keep a JSON copy for other devices. Project and library exports preserve pixels and saved colors. They do not install plugins. Other open tabs load changed plugins on refresh.

## Make your own

Download [prism.json](prism.json) or either sample from the plugin manager. Change its ID, edit the recipe in a text editor, then drop the JSON into the manager. Review the name, version and tools before installing. An existing ID prompts for replacement, including when importing an earlier version. **Off** hides the plugin's tools. Removing a plugin leaves existing artwork intact.

### File format

UTF-8 JSON, up to 32 KiB and 24 installed plugins. Every field is validated. API 1 accepts declarative data only. It has no scripts, external URLs to load, permissions, executable hooks or access to project files. Use at least one of `brush`, `effect` or `palette`. Each may occur once.

| Field | Accepted value |
| --- | --- |
| `format`, `api` | `"VoxelSeamPlugin"`, number `1` |
| `id` | 1–40 lowercase ASCII letters, digits or hyphens, starting with a letter |
| `version` | Three dot-separated numbers of 1–5 digits each |
| `name`, `author` | Name up to 40 characters, optional author up to 48 |
| `brush` | Name up to 22 characters and a rectangular `tile` of 1–16 rows and 1–16 columns. Each integer from −100 to 100 darkens or lightens the current color by that percentage of brush intensity. Repeats from the top left of each face. |
| `effect` | Name up to 32 characters and 1–8 ordered `steps`, each with `op` and `value` |
| `palette` | 2–32 hex colors such as `"#53c1aa"` |

Every name can be a string or a pair of strings in Russian, English order. Effects operate on painted pixels in the active work layer, respect the selection and preserve alpha. They work with Slim and Classic in both resolutions. Strength mixes the final result with the original.

| Operation | Value |
| --- | --- |
| `brightness` | Integer −100…100 added to each RGB channel |
| `contrast` | Integer −100…100 percent around mid-gray |
| `saturation` | Integer −100…100 percent relative to current saturation |
| `hue` | Integer −180…180 degrees |
| `gradient` | 2–8 hex colors ordered from darkest to lightest. The editor maps weighted RGB brightness onto this ramp. |

## По-русски

Открой **Pro → Плагины** через значок пазла или **Настройки → Плагины**. Установи «Северное сияние». Выбери «Чешуя» и проведи кистью по модели. Силу узора можно менять в настройках кисти. Чтобы рисовать сплошным цветом, выбери «Обычная».

Нажми «Полярный свет», выбери область и силу эффекта. Потяни за модель, чтобы повернуть её. Кнопки «До» и «После» показывают разницу. Эффект меняет только закрашенные пиксели активного рабочего слоя и учитывает выделение. Прозрачность сохраняется. Ctrl + Z отменяет весь эффект за один шаг.

**Как создать свой плагин**

1. Скачай [пример Prism](prism.json) или нажми стрелку рядом с названием плагина. Открой JSON в текстовом редакторе.
2. Дай плагину новый `id` из строчных латинских букв, цифр и дефисов. Начни с буквы. Замени название `name`. Можно указать два названия в порядке «русское, английское».
3. В `brush.tile` задай прямоугольный узор размером до 16 × 16. Положительные числа осветляют цвет, отрицательные затемняют. Числа от −100 до 100 задают долю силы кисти. Узор повторяется на каждой грани.
4. В `effect.steps` задай до восьми операций. Яркость, контраст и насыщенность принимают целые от −100 до 100, поворот оттенка от −180 до 180 градусов. Для градиента укажи от двух до восьми цветов. В `palette` можно задать от двух до 32 цветов. Можно оставить только один раздел, например кисть.
5. Сохрани файл в UTF-8 размером до 32 КБ. Перетащи его в окно плагинов и подтверди установку. При совпадении ID редактор предложит заменить установленный плагин.

До 24 плагинов хранятся в этом браузере. Для другого устройства сохрани JSON отдельно. После отключения или удаления плагина рисунки и добавленные цвета останутся в проекте. Сторонние скрипты не запускаются.
